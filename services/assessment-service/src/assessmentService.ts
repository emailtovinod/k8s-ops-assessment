import pool from './db';

interface Question {
  id: string;
  categoryId: string;
  categoryName?: string;
  categorySlug?: string;
  questionText: string;
  description?: string;
  helpText?: string;
  displayOrder: number;
  options: QuestionOption[];
}

interface QuestionOption {
  id: string;
  questionId: string;
  optionText: string;
  maturityLevel: number;
  score: number;
  description?: string;
  displayOrder: number;
}

export class AssessmentService {
  async createAssessment(userId: string, organizationId: string) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Check if user has an in-progress assessment
      const existing = await client.query(
        `SELECT id FROM assessments 
         WHERE user_id = $1 AND status = 'draft'
         ORDER BY started_at DESC LIMIT 1`,
        [userId]
      );

      if (existing.rows.length > 0) {
        // Return existing assessment
        const assessment = await this.getAssessment(existing.rows[0].id);
        return assessment;
      }

      // Create new assessment
      const result = await client.query(
        `INSERT INTO assessments (user_id, organization_id, status, progress_percentage)
         VALUES ($1, $2, 'draft', 0)
         RETURNING id, user_id, organization_id, status, progress_percentage, started_at`,
        [userId, organizationId]
      );

      await client.query('COMMIT');

      const assessment = result.rows[0];

      // Get first question
      const firstQuestion = await this.getNextQuestion(assessment.id);

      return {
        assessment: {
          id: assessment.id,
          userId: assessment.user_id,
          organizationId: assessment.organization_id,
          status: assessment.status,
          progressPercentage: assessment.progress_percentage,
          startedAt: assessment.started_at,
        },
        currentQuestion: firstQuestion,
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async getAssessment(assessmentId: string) {
    const result = await pool.query(
      `SELECT id, user_id, organization_id, status, progress_percentage, 
              started_at, submitted_at, completed_at
       FROM assessments WHERE id = $1`,
      [assessmentId]
    );

    if (result.rows.length === 0) {
      throw new Error('Assessment not found');
    }

    return {
      id: result.rows[0].id,
      userId: result.rows[0].user_id,
      organizationId: result.rows[0].organization_id,
      status: result.rows[0].status,
      progressPercentage: result.rows[0].progress_percentage,
      startedAt: result.rows[0].started_at,
      submittedAt: result.rows[0].submitted_at,
      completedAt: result.rows[0].completed_at,
    };
  }

  async getCurrentQuestion(assessmentId: string, userId: string) {
    // Verify assessment belongs to user
    const assessment = await pool.query(
      'SELECT user_id FROM assessments WHERE id = $1',
      [assessmentId]
    );

    if (assessment.rows.length === 0 || assessment.rows[0].user_id !== userId) {
      throw new Error('Assessment not found or unauthorized');
    }

    const question = await this.getNextQuestion(assessmentId);
    const progress = await this.calculateProgress(assessmentId);

    return {
      question,
      progress,
    };
  }

  async submitAnswer(
    assessmentId: string,
    userId: string,
    questionId: string,
    selectedOptionId: string
  ) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Verify assessment belongs to user
      const assessment = await client.query(
        'SELECT user_id, status FROM assessments WHERE id = $1',
        [assessmentId]
      );

      if (assessment.rows.length === 0 || assessment.rows[0].user_id !== userId) {
        throw new Error('Assessment not found or unauthorized');
      }

      if (assessment.rows[0].status !== 'draft') {
        throw new Error('Cannot modify completed assessment');
      }

      // Verify question and option exist
      const option = await client.query(
        `SELECT qo.id, qo.score, qo.maturity_level, q.category_id
         FROM question_options qo
         JOIN questions q ON qo.question_id = q.id
         WHERE qo.id = $1 AND qo.question_id = $2`,
        [selectedOptionId, questionId]
      );

      if (option.rows.length === 0) {
        throw new Error('Invalid question or option');
      }

      const optionData = option.rows[0];

      // Insert or update answer
      await client.query(
        `INSERT INTO assessment_responses (assessment_id, question_id, selected_option_id, score, answered_at)
         VALUES ($1, $2, $3, $4, NOW())
         ON CONFLICT (assessment_id, question_id)
         DO UPDATE SET selected_option_id = $3, score = $4, updated_at = NOW()`,
        [assessmentId, questionId, selectedOptionId, optionData.score]
      );

      // Update progress
      const progress = await this.calculateProgress(assessmentId);
      await client.query(
        `UPDATE assessments 
         SET progress_percentage = $1, last_modified_at = NOW()
         WHERE id = $2`,
        [progress.percentage, assessmentId]
      );

      await client.query('COMMIT');

      // Get next question
      const nextQuestion = await this.getNextQuestion(assessmentId);

      return {
        success: true,
        progress,
        nextQuestion,
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async completeAssessment(assessmentId: string, userId: string) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Verify assessment belongs to user
      const assessment = await client.query(
        'SELECT user_id, status FROM assessments WHERE id = $1',
        [assessmentId]
      );

      if (assessment.rows.length === 0 || assessment.rows[0].user_id !== userId) {
        throw new Error('Assessment not found or unauthorized');
      }

      if (assessment.rows[0].status !== 'draft') {
        throw new Error('Assessment already completed');
      }

      // Check if all questions are answered
      const progress = await this.calculateProgress(assessmentId);
      if (progress.percentage < 100) {
        throw new Error('Not all questions have been answered');
      }

      // Update assessment status
      await client.query(
        `UPDATE assessments 
         SET status = 'submitted', submitted_at = NOW(), completed_at = NOW()
         WHERE id = $1`,
        [assessmentId]
      );

      await client.query('COMMIT');

      return { success: true, assessmentId };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async getInProgressAssessment(userId: string) {
    const result = await pool.query(
      `SELECT id, user_id, organization_id, status, progress_percentage, started_at
       FROM assessments
       WHERE user_id = $1 AND status = 'draft'
       ORDER BY last_modified_at DESC
       LIMIT 1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const assessment = result.rows[0];
    const currentQuestion = await this.getNextQuestion(assessment.id);
    const progress = await this.calculateProgress(assessment.id);

    return {
      assessment: {
        id: assessment.id,
        userId: assessment.user_id,
        organizationId: assessment.organization_id,
        status: assessment.status,
        progressPercentage: assessment.progress_percentage,
        startedAt: assessment.started_at,
      },
      currentQuestion,
      progress,
    };
  }

  private async getNextQuestion(assessmentId: string): Promise<Question | null> {
    // Get unanswered questions
    const result = await pool.query(
      `SELECT q.id, q.category_id, q.question_text, q.description, q.help_text, q.display_order,
              c.name as category_name, c.slug as category_slug
       FROM questions q
       JOIN categories c ON q.category_id = c.id
       WHERE q.is_active = true
       AND q.id NOT IN (
         SELECT question_id FROM assessment_responses WHERE assessment_id = $1
       )
       ORDER BY c.display_order, q.display_order
       LIMIT 1`,
      [assessmentId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const question = result.rows[0];

    // Get options for this question
    const options = await pool.query(
      `SELECT id, question_id, option_text, maturity_level, score, description, display_order
       FROM question_options
       WHERE question_id = $1
       ORDER BY display_order`,
      [question.id]
    );

    return {
      id: question.id,
      categoryId: question.category_id,
      categoryName: question.category_name,
      categorySlug: question.category_slug,
      questionText: question.question_text,
      description: question.description,
      helpText: question.help_text,
      displayOrder: question.display_order,
      options: options.rows.map((opt: any) => ({
        id: opt.id,
        questionId: opt.question_id,
        optionText: opt.option_text,
        maturityLevel: opt.maturity_level,
        score: opt.score,
        description: opt.description,
        displayOrder: opt.display_order,
      })),
    };
  }

  private async calculateProgress(assessmentId: string) {
    const result = await pool.query(
      `SELECT 
         (SELECT COUNT(*) FROM questions WHERE is_active = true) as total_questions,
         (SELECT COUNT(*) FROM assessment_responses WHERE assessment_id = $1) as answered_questions`,
      [assessmentId]
    );

    const { total_questions, answered_questions } = result.rows[0];
    const percentage = total_questions > 0 
      ? Math.round((answered_questions / total_questions) * 100) 
      : 0;

    return {
      totalQuestions: parseInt(total_questions),
      answeredQuestions: parseInt(answered_questions),
      percentage,
    };
  }

  async getCategories() {
    const result = await pool.query(
      `SELECT id, name, slug, description, weight, display_order, icon, color
       FROM categories
       WHERE is_active = true
       ORDER BY display_order`
    );

    return result.rows;
  }

  async getQuestionsByCategory(categoryId: string) {
    const questions = await pool.query(
      `SELECT id, category_id, question_text, description, help_text, display_order
       FROM questions
       WHERE category_id = $1 AND is_active = true
       ORDER BY display_order`,
      [categoryId]
    );

    // Get options for all questions
    const questionsWithOptions = await Promise.all(
      questions.rows.map(async (question: any) => {
        const options = await pool.query(
          `SELECT id, question_id, option_text, maturity_level, score, description, display_order
           FROM question_options
           WHERE question_id = $1
           ORDER BY display_order`,
          [question.id]
        );

        return {
          ...question,
          options: options.rows,
        };
      })
    );

    return questionsWithOptions;
  }
}

export const assessmentService = new AssessmentService();
