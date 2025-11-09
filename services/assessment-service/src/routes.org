import { Router, Request, Response } from 'express';
import { assessmentService } from './assessmentService';
import { submitAnswerSchema } from './validation';
import { ZodError } from 'zod';

const router = Router();

// Middleware to extract user from token (simplified - in production use proper auth middleware)
interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    organizationId: string;
    role: string;
  };
}

// Create new assessment or get existing draft
router.post('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    // In production, get from auth middleware
    const userId = req.body.userId || req.user?.userId;
    const organizationId = req.body.organizationId || req.user?.organizationId;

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
router.get('/in-progress', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.query.userId as string || req.user?.userId;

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
router.get('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const assessment = await assessmentService.getAssessment(id);

    return res.status(200).json({
      success: true,
      data: assessment,
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'Assessment not found') {
      return res.status(404).json({
        success: false,
        error: error.message,
      });
    }

    console.error('Get assessment error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve assessment',
    });
  }
});

// Get current question for assessment
router.get('/:id/current', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.query.userId as string || req.user?.userId;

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
    if (error instanceof Error && 
        (error.message.includes('not found') || error.message.includes('unauthorized'))) {
      return res.status(404).json({
        success: false,
        error: error.message,
      });
    }

    console.error('Get current question error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve question',
    });
  }
});

// Submit answer
router.post('/:id/answer', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.body.userId || req.user?.userId;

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
router.post('/:id/complete', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.body.userId || req.user?.userId;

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

// Get all categories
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

// Get questions by category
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

export default router;
