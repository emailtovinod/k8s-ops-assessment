import pool from './db';

interface CategoryScore {
  categoryId: string;
  categoryName: string;
  categorySlug?: string;
  totalQuestions: number;
  answeredQuestions: number;
  totalScore: number;
  maxPossibleScore: number;
  weightedScore: number;
  percentage: number;
  maturityLevel: number;
}

interface AssessmentReport {
  assessmentId: string;
  userId: string;
  organizationId: string;
  overallScore: number;
  overallPercentage: number;
  overallMaturityLevel: number;
  categoryScores: CategoryScore[];
  recommendations: {
    global: any[];
    byCategory: any[];
  };
  strengths: string[];
  weaknesses: string[];
  completedAt: Date;
}

export class ResultsService {
  async calculateScores(assessmentId: string) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Get assessment
      const assessment = await client.query(
        'SELECT id, user_id, organization_id, status FROM assessments WHERE id = $1',
        [assessmentId]
      );

      if (assessment.rows.length === 0) {
        throw new Error('Assessment not found');
      }

      if (assessment.rows[0].status !== 'submitted') {
        throw new Error('Assessment not yet submitted');
      }

      // Get all categories
      const categories = await client.query(
        `SELECT id, name, slug, weight FROM categories 
         WHERE is_active = true 
         ORDER BY display_order`
      );

      const categoryScores: CategoryScore[] = [];

      for (const category of categories.rows) {
        // Get all questions in this category
        const questions = await client.query(
          'SELECT id FROM questions WHERE category_id = $1 AND is_active = true',
          [category.id]
        );

        const totalQuestions = questions.rows.length;

        // Get answered questions and scores
        const answers = await client.query(
          `SELECT ar.score, qo.maturity_level
           FROM assessment_responses ar
           JOIN question_options qo ON ar.selected_option_id = qo.id
           JOIN questions q ON ar.question_id = q.id
           WHERE ar.assessment_id = $1 AND q.category_id = $2`,
          [assessmentId, category.id]
        );

        const answeredQuestions = answers.rows.length;
        const totalScore = answers.rows.reduce((sum: number, row: any) => sum + row.score, 0);
        const maxPossibleScore = totalQuestions * 100; // Each question max score is 100
        const percentage = maxPossibleScore > 0 ? (totalScore / maxPossibleScore) * 100 : 0;
        const weightedScore = percentage * category.weight;
        const maturityLevel = this.getMaturityLevel(percentage);

        const scoreData: CategoryScore = {
          categoryId: category.id,
          categoryName: category.name,
          totalQuestions,
          answeredQuestions,
          totalScore,
          maxPossibleScore,
          weightedScore,
          percentage: Math.round(percentage * 100) / 100,
          maturityLevel,
        };

        categoryScores.push(scoreData);

        // Store category score
        await client.query(
          `INSERT INTO assessment_scores 
           (assessment_id, category_id, total_questions, answered_questions, total_score, 
            max_possible_score, weighted_score, percentage, maturity_level)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (assessment_id, category_id)
           DO UPDATE SET total_questions = $3, answered_questions = $4, total_score = $5,
                         max_possible_score = $6, weighted_score = $7, percentage = $8,
                         maturity_level = $9`,
          [
            assessmentId,
            category.id,
            totalQuestions,
            answeredQuestions,
            totalScore,
            maxPossibleScore,
            weightedScore,
            percentage,
            maturityLevel,
          ]
        );
      }

      // Calculate overall score
      const overallScore = categoryScores.reduce((sum, cs) => sum + cs.totalScore, 0);
      const overallMaxScore = categoryScores.reduce((sum, cs) => sum + cs.maxPossibleScore, 0);
      const overallPercentage = overallMaxScore > 0 ? (overallScore / overallMaxScore) * 100 : 0;
      const overallMaturityLevel = this.getMaturityLevel(overallPercentage);

      // Find strengths and weaknesses
      const sortedByPercentage = [...categoryScores].sort((a, b) => b.percentage - a.percentage);
      const strengths = sortedByPercentage
        .slice(0, 3)
        .filter(cs => cs.percentage >= 60)
        .map(cs => cs.categoryName);
      const weaknesses = sortedByPercentage
        .slice(-3)
        .filter(cs => cs.percentage < 60)
        .map(cs => cs.categoryName);

      // Store summary
      await client.query(
        `INSERT INTO assessment_summary 
         (assessment_id, overall_score, overall_percentage, overall_maturity_level, 
          strengths, weaknesses, top_category, bottom_category)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (assessment_id)
         DO UPDATE SET overall_score = $2, overall_percentage = $3, overall_maturity_level = $4,
                       strengths = $5, weaknesses = $6, top_category = $7, bottom_category = $8,
                       updated_at = NOW()`,
        [
          assessmentId,
          overallScore,
          overallPercentage,
          overallMaturityLevel,
          strengths,
          weaknesses,
          sortedByPercentage[0]?.categoryName || null,
          sortedByPercentage[sortedByPercentage.length - 1]?.categoryName || null,
        ]
      );

      await client.query('COMMIT');

      return {
        overallScore,
        overallPercentage: Math.round(overallPercentage * 100) / 100,
        overallMaturityLevel,
        categoryScores,
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async getReport(assessmentId: string) {
    const assessment = await pool.query(
      `SELECT a.id, a.user_id, a.organization_id, a.completed_at,
              s.overall_score, s.overall_percentage, s.overall_maturity_level,
              s.strengths, s.weaknesses, s.top_category, s.bottom_category
       FROM assessments a
       LEFT JOIN assessment_summary s ON a.id = s.assessment_id
       WHERE a.id = $1`,
      [assessmentId]
    );

    if (assessment.rows.length === 0) {
      throw new Error('Assessment not found');
    }

    const data = assessment.rows[0];

    // Get category scores
    const categoryScores = await pool.query(
      `SELECT cs.category_id, c.name as category_name, c.slug as category_slug,
              cs.total_questions, cs.answered_questions, cs.total_score,
              cs.max_possible_score, cs.weighted_score, cs.percentage, cs.maturity_level
       FROM assessment_scores cs
       JOIN categories c ON cs.category_id = c.id
       WHERE cs.assessment_id = $1
       ORDER BY c.display_order`,
      [assessmentId]
    );

    // Get recommendations
    const recommendations = await this.getRecommendations(assessmentId);

    const report: AssessmentReport = {
      assessmentId: data.id,
      userId: data.user_id,
      organizationId: data.organization_id,
      overallScore: data.overall_score || 0,
      overallPercentage: data.overall_percentage || 0,
      overallMaturityLevel: data.overall_maturity_level || 1,
      categoryScores: categoryScores.rows.map((row: any) => ({
        categoryId: row.category_id,
        categoryName: row.category_name,
        categorySlug: row.category_slug,
        totalQuestions: row.total_questions,
        answeredQuestions: row.answered_questions,
        totalScore: row.total_score,
        maxPossibleScore: row.max_possible_score,
        weightedScore: row.weighted_score,
        percentage: row.percentage,
        maturityLevel: row.maturity_level,
      })),
      recommendations,
      strengths: data.strengths || [],
      weaknesses: data.weaknesses || [],
      completedAt: data.completed_at,
    };

    return report;
  }

  async getRecommendations(assessmentId: string) {
    // Get overall maturity level
    const summary = await pool.query(
      'SELECT overall_maturity_level FROM assessment_summary WHERE assessment_id = $1',
      [assessmentId]
    );

    const overallLevel = summary.rows.length > 0 ? summary.rows[0].overall_maturity_level : 1;

    // Get global recommendations
    const globalRecs = await pool.query(
      `SELECT recommendation_text, priority 
       FROM recommendations 
       WHERE category_id IS NULL AND maturity_level = $1
       ORDER BY priority DESC`,
      [overallLevel]
    );

    // Get category-specific recommendations
    const categoryRecs = await pool.query(
      `SELECT r.recommendation_text, r.priority, c.name as category_name
       FROM recommendations r
       JOIN categories c ON r.category_id = c.id
       JOIN assessment_scores acs ON acs.category_id = r.category_id
       WHERE acs.assessment_id = $1 
       AND r.maturity_level = acs.maturity_level
       AND acs.percentage < 80
       ORDER BY acs.percentage ASC, r.priority DESC
       LIMIT 5`,
      [assessmentId]
    );

    return {
      global: globalRecs.rows,
      byCategory: categoryRecs.rows,
    };
  }

  private getMaturityLevel(percentage: number): number {
    if (percentage <= 20) return 1; // Initial
    if (percentage <= 40) return 2; // Developing
    if (percentage <= 60) return 3; // Defined
    if (percentage <= 80) return 4; // Managed
    return 5; // Optimizing
  }

  getMaturityLevelName(level: number): string {
    const levels: Record<number, string> = {
      1: 'Initial',
      2: 'Developing',
      3: 'Defined',
      4: 'Managed',
      5: 'Optimizing',
    };
    return levels[level] || 'Unknown';
  }
}

export const resultsService = new ResultsService();
