import { Router, Request, Response } from 'express';
import { ZodError } from 'zod';
import { assessmentService } from './assessmentService';
import { submitAnswerSchema } from './validation';
import { authMiddleware, JWTPayload } from './middleware/authMiddleware';

const router = Router();

// Public metadata endpoints
router.get('/meta/categories', async (_req: Request, res: Response) => {
  try {
    const categories = await assessmentService.getCategories();

    return res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    console.error('Get categories error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve categories',
    });
  }
});

router.get('/meta/categories/:categoryId/questions', async (req: Request, res: Response) => {
  try {
    const { categoryId } = req.params;
    const questions = await assessmentService.getQuestionsByCategory(categoryId);

    return res.status(200).json({
      success: true,
      data: questions,
    });
  } catch (error) {
    console.error('Get questions error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve questions',
    });
  }
});

interface AuthenticatedRequest extends Request {
  user?: JWTPayload;
}

// Create new assessment or get existing draft
router.post('/', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    const organizationId = req.user?.organizationId;

    if (!userId || !organizationId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    const result = await assessmentService.createAssessment(userId, organizationId);

    return res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Create assessment error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to create assessment',
    });
  }
});

// Get in-progress assessment
router.get('/in-progress', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    const assessment = await assessmentService.getInProgressAssessment(userId);

    if (!assessment) {
      return res.status(404).json({
        success: false,
        error: 'No in-progress assessment found',
      });
    }

    return res.status(200).json({
      success: true,
      data: assessment,
    });
  } catch (error) {
    console.error('Get in-progress assessment error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve assessment',
    });
  }
});

// Get assessment by ID
router.get('/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    const assessment = await assessmentService.getAssessment(id, userId);

    return res.status(200).json({
      success: true,
      data: assessment,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'Assessment not found') {
        return res.status(404).json({
          success: false,
          error: error.message,
        });
      }

      if (error.message === 'Unauthorized access to assessment') {
        return res.status(403).json({
          success: false,
          error: error.message,
        });
      }
    }

    console.error('Get assessment error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve assessment',
    });
  }
});

// Get current question for assessment
router.get('/:id/current', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    const result = await assessmentService.getCurrentQuestion(id, userId);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('not found')) {
        return res.status(404).json({
          success: false,
          error: error.message,
        });
      }

      if (error.message.includes('unauthorized')) {
        return res.status(403).json({
          success: false,
          error: error.message,
        });
      }
    }

    console.error('Get current question error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve question',
    });
  }
});

// Submit answer
router.post('/:id/answer', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    const data = submitAnswerSchema.parse(req.body);

    const result = await assessmentService.submitAnswer(
      id,
      userId,
      data.questionId,
      data.selectedOptionId
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors,
      });
    }

    if (error instanceof Error) {
      if (error.message === 'Assessment not found or unauthorized' || error.message.includes('unauthorized')) {
        return res.status(403).json({
          success: false,
          error: error.message,
        });
      }

      return res.status(400).json({
        success: false,
        error: error.message,
      });
    }

    console.error('Submit answer error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to submit answer',
    });
  }
});

// Complete assessment
router.post('/:id/complete', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    const result = await assessmentService.completeAssessment(id, userId);

    return res.status(200).json({
      success: true,
      data: result,
      message: 'Assessment completed successfully',
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('unauthorized')) {
        return res.status(403).json({
          success: false,
          error: error.message,
        });
      }

      return res.status(400).json({
        success: false,
        error: error.message,
      });
    }

    console.error('Complete assessment error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to complete assessment',
    });
  }
});

export default router;
