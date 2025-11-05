import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'

/**
 * Export a section of the page to PDF
 * @param elementId - ID of the element to export
 * @param filename - Name of the PDF file (without extension)
 */
export async function exportSectionToPDF(elementId: string, filename: string): Promise<void> {
  const element = document.getElementById(elementId)
  
  if (!element) {
    console.error(`Element with ID "${elementId}" not found`)
    return
  }

  try {
    // Capture the element as an image
    const canvas = await html2canvas(element, {
      scale: 2, // Higher quality
      useCORS: true,
      logging: false,
      backgroundColor: null,
    })

    const imgData = canvas.toDataURL('image/png')
    
    // Calculate PDF dimensions
    const imgWidth = 210 // A4 width in mm
    const pageHeight = 297 // A4 height in mm
    const imgHeight = (canvas.height * imgWidth) / canvas.width
    
    // Create PDF
    const pdf = new jsPDF('p', 'mm', 'a4')
    let heightLeft = imgHeight
    let position = 0

    // Add first page
    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight)
    heightLeft -= pageHeight

    // Add additional pages if content exceeds one page
    while (heightLeft > 0) {
      position = heightLeft - imgHeight
      pdf.addPage()
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight)
      heightLeft -= pageHeight
    }

    // Save the PDF
    pdf.save(`${filename}.pdf`)
  } catch (error) {
    console.error('Error generating PDF:', error)
    throw error
  }
}
