import PDFDocument from 'pdfkit';

export async function generatePDFReport(report: any): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50 });
      const buffers: Buffer[] = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => {
        resolve(Buffer.concat(buffers));
      });
      doc.on('error', reject);

      // Header
      doc
        .fontSize(24)
        .font('Helvetica-Bold')
        .text('Kubernetes Operations Maturity Assessment', { align: 'center' })
        .moveDown(0.5);

      doc
        .fontSize(12)
        .font('Helvetica')
        .text(`Assessment ID: ${report.assessmentId}`, { align: 'center' })
        .text(`Completed: ${new Date(report.completedAt).toLocaleDateString()}`, {
          align: 'center',
        })
        .moveDown(1.5);

      // Overall Score Section
      doc
        .fontSize(18)
        .font('Helvetica-Bold')
        .text('Overall Assessment Results')
        .moveDown(0.5);

      doc.fontSize(12).font('Helvetica');

      const maturityLevel = getMaturityLevelName(report.overallMaturityLevel);
      const maturityColor = getMaturityColor(report.overallMaturityLevel);

      doc
        .text(`Overall Score: ${Math.round(report.overallScore)}/${report.categoryScores.reduce((sum: number, cs: any) => sum + cs.maxPossibleScore, 0)}`)
        .text(`Overall Percentage: ${report.overallPercentage.toFixed(2)}%`)
        .fillColor(maturityColor)
        .text(`Maturity Level: ${maturityLevel} (Level ${report.overallMaturityLevel}/5)`)
        .fillColor('black')
        .moveDown(1);

      // Strengths and Weaknesses
      if (report.strengths && report.strengths.length > 0) {
        doc
          .fontSize(14)
          .font('Helvetica-Bold')
          .text('Key Strengths')
          .fontSize(12)
          .font('Helvetica')
          .moveDown(0.3);
        report.strengths.forEach((strength: string) => {
          doc.text(`• ${strength}`);
        });
        doc.moveDown(0.5);
      }

      if (report.weaknesses && report.weaknesses.length > 0) {
        doc
          .fontSize(14)
          .font('Helvetica-Bold')
          .text('Areas for Improvement')
          .fontSize(12)
          .font('Helvetica')
          .moveDown(0.3);
        report.weaknesses.forEach((weakness: string) => {
          doc.text(`• ${weakness}`);
        });
        doc.moveDown(1);
      }

      // Category Scores
      doc.addPage();
      doc
        .fontSize(18)
        .font('Helvetica-Bold')
        .text('Category Breakdown')
        .moveDown(1);

      report.categoryScores.forEach((category: any) => {
        const catMaturity = getMaturityLevelName(category.maturityLevel);
        const catColor = getMaturityColor(category.maturityLevel);

        doc
          .fontSize(14)
          .font('Helvetica-Bold')
          .text(category.categoryName)
          .fontSize(11)
          .font('Helvetica')
          .text(`Score: ${category.totalScore}/${category.maxPossibleScore} (${category.percentage.toFixed(1)}%)`)
          .fillColor(catColor)
          .text(`Maturity: ${catMaturity}`)
          .fillColor('black')
          .text(`Answered: ${category.answeredQuestions}/${category.totalQuestions} questions`)
          .moveDown(0.8);
      });

      // Recommendations
      if (report.recommendations) {
        doc.addPage();
        doc
          .fontSize(18)
          .font('Helvetica-Bold')
          .text('Recommendations')
          .moveDown(1);

        if (report.recommendations.global && report.recommendations.global.length > 0) {
          doc
            .fontSize(14)
            .font('Helvetica-Bold')
            .text('General Recommendations')
            .fontSize(11)
            .font('Helvetica')
            .moveDown(0.3);

          report.recommendations.global.forEach((rec: any) => {
            doc.text(`• ${rec.recommendation_text}`, { indent: 10 }).moveDown(0.3);
          });
          doc.moveDown(0.5);
        }

        if (report.recommendations.byCategory && report.recommendations.byCategory.length > 0) {
          doc
            .fontSize(14)
            .font('Helvetica-Bold')
            .text('Category-Specific Recommendations')
            .fontSize(11)
            .font('Helvetica')
            .moveDown(0.3);

          report.recommendations.byCategory.forEach((rec: any) => {
            doc
              .font('Helvetica-Bold')
              .text(`${rec.category_name}:`, { indent: 10 })
              .font('Helvetica')
              .text(rec.recommendation_text, { indent: 20 })
              .moveDown(0.3);
          });
        }
      }

      // Footer
      const pages = doc.bufferedPageRange();
      for (let i = 0; i < pages.count; i++) {
        doc.switchToPage(i);
        doc
          .fontSize(9)
          .font('Helvetica')
          .text(
            `Page ${i + 1} of ${pages.count}`,
            50,
            doc.page.height - 50,
            { align: 'center' }
          );
      }

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

function getMaturityLevelName(level: number): string {
  const levels: Record<number, string> = {
    1: 'Initial',
    2: 'Developing',
    3: 'Defined',
    4: 'Managed',
    5: 'Optimizing',
  };
  return levels[level] || 'Unknown';
}

function getMaturityColor(level: number): string {
  const colors: Record<number, string> = {
    1: '#D32F2F', // Red
    2: '#F57C00', // Orange
    3: '#FBC02D', // Yellow
    4: '#388E3C', // Green
    5: '#1976D2', // Blue
  };
  return colors[level] || '#000000';
}
