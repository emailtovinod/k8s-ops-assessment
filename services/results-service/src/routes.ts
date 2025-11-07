import { Router, Request, Response } from 'express';
import { resultsService } from './resultsService';
import { generatePDFReport } from './pdfGenerator';

const router = Router();

// Calculate and store scores for a completed assessment
router.post('/:assessmentId/calculate', async (req: Request, res: Response) => {
  try {
    const { assessmentId } = req.params;
    const scores = await resultsService.calculateScores(assessmentId);

    return res.status(200).json({
      success: true,
      data: scores,
    });
  } catch (error) {
    if (error instanceof Error) {
      return res.status(400).json({
        success: false,
        error: error.message,
      });
    }

    console.error('Calculate scores error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to calculate scores',
    });
  }
});

// Get assessment report (JSON)
router.get('/:assessmentId/report', async (req: Request, res: Response) => {
  try {
    const { assessmentId } = req.params;
    const report = await resultsService.getReport(assessmentId);

    return res.status(200).json({
      success: true,
      data: report,
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'Assessment not found') {
      return res.status(404).json({
        success: false,
        error: error.message,
      });
    }

    console.error('Get report error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve report',
    });
  }
});

// Generate and download PDF report
router.get('/:assessmentId/report/pdf', async (req: Request, res: Response) => {
  try {
    const { assessmentId } = req.params;
    const report = await resultsService.getReport(assessmentId);
    
    let pdfBuffer: Buffer;
    try {
      pdfBuffer = await generatePDFReport(report);
    } catch (pdfError) {
      console.error('PDF generation error:', pdfError);
      return res.status(500).json({
        success: false,
        error: 'Failed to generate PDF document. Please try again or contact support.',
      });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="assessment-${assessmentId}.pdf"`
    );
    res.setHeader('Content-Length', pdfBuffer.length);

    return res.send(pdfBuffer);
  } catch (error) {
    if (error instanceof Error && error.message === 'Assessment not found') {
      return res.status(404).json({
        success: false,
        error: error.message,
      });
    }

    console.error('Get report error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve assessment report',
    });
  }
});

// Get recommendations for an assessment
router.get('/:assessmentId/recommendations', async (req: Request, res: Response) => {
  try {
    const { assessmentId } = req.params;
    const recommendations = await resultsService.getRecommendations(assessmentId);

    return res.status(200).json({
      success: true,
      data: recommendations,
    });
  } catch (error) {
    console.error('Get recommendations error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve recommendations',
    });
  }
});

export default router;
