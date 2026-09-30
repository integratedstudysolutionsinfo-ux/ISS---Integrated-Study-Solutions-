import { jsPDF } from 'jspdf';
import { getSettings } from '../services/db';

export interface PDFInvoiceData {
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  studentName: string;
  rollNo: string;
  courseTitle: string;
  items: { name: string; amount: number; type?: string }[];
  subtotal: number;
  concessionAmount?: number;
  concessionReason?: string;
  totalAmount: number;
  amountPaid: number;
  balance: number;
  status: string;
}

export interface PDFPaymentData {
  receiptNumber: string;
  paidAt: string;
  studentName: string;
  rollNo: string;
  invoiceNumber: string;
  amount: number;
  method: string;
  transactionRef: string;
  receivedByName: string;
  balanceAfter: number;
  remarks?: string;
}

/**
 * Converts image URL into a Base64 data string using crossOrigin anonymous canvas and fetch blob fallbacks
 */
export async function getBase64ImageFromUrl(imageUrl: string): Promise<string | null> {
  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';

      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || img.width || 120;
          canvas.height = img.naturalHeight || img.height || 120;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            const dataURL = canvas.toDataURL('image/png');
            resolve(dataURL);
            return;
          }
        } catch (canvasErr) {
          console.warn('Canvas export failed, falling back to fetch blob:', canvasErr);
        }

        // Fallback to fetch
        fetch(imageUrl, { mode: 'cors' })
          .then((res) => (res.ok ? res.blob() : Promise.reject('fetch error')))
          .then((blob) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(blob);
          })
          .catch(() => resolve(null));
      };

      img.onerror = () => {
        // Direct fetch fallback
        fetch(imageUrl, { mode: 'cors' })
          .then((res) => (res.ok ? res.blob() : Promise.reject('fetch error')))
          .then((blob) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(blob);
          })
          .catch((err) => {
            console.warn('Could not convert logo to base64:', err);
            resolve(null);
          });
      };

      img.src = imageUrl;
    } catch (err) {
      console.warn('Error in getBase64ImageFromUrl:', err);
      resolve(null);
    }
  });
}

export async function generateInvoicePDF(data: PDFInvoiceData) {
  const settings = await getSettings();
  const doc = new jsPDF({
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  
  // Header Dark Navy Banner (#0a0e1a)
  doc.setFillColor(10, 14, 26); // #0a0e1a
  doc.rect(0, 0, pageWidth, 100, 'F');

  // Attempt to load Base64 logo from official URL
  const primaryLogoUrl = settings.logoUrl || 'https://i.imgur.com/uchKZQE.png';
  let logoBase64 = await getBase64ImageFromUrl(primaryLogoUrl);
  if (!logoBase64 && primaryLogoUrl !== '/iss-full-logo.png') {
    logoBase64 = await getBase64ImageFromUrl('/iss-full-logo.png');
  }

  let textStartX = 40;
  if (logoBase64) {
    try {
      doc.addImage(logoBase64, 'PNG', 35, 16, 68, 68);
      textStartX = 115;
    } catch (e) {
      console.warn('Error adding image to PDF:', e);
      textStartX = 40;
    }
  }

  // Academy Name & Tagline from settings/academy
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(settings.name || 'INTEGRATED STUDY SOLUTIONS (ISS)', textStartX, 40);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(251, 191, 36); // Amber
  doc.text((settings.tagline || 'OFFICIAL FEE INVOICE & VOUCHER').toUpperCase(), textStartX, 56);

  doc.setTextColor(226, 232, 240);
  doc.setFontSize(7.5);
  doc.text(`Address: ${settings.address}`, textStartX, 72);
  doc.text(`Phone: ${settings.phone}  |  Email: ${settings.supportEmail || settings.email}`, textStartX, 84);

  // Status Stamp on Top Right
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(pageWidth - 160, 22, 120, 42, 6, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  if (data.status === 'PAID') {
    doc.setTextColor(22, 163, 74); // Green
  } else if (data.status === 'PARTIALLY_PAID') {
    doc.setTextColor(202, 138, 4); // Yellow
  } else {
    doc.setTextColor(220, 38, 38); // Red
  }
  doc.text(`STATUS: ${data.status}`, pageWidth - 150, 48);

  // Invoice & Student Meta Grid
  doc.setTextColor(51, 65, 85);
  doc.setFontSize(10);
  
  let y = 130;
  // Left Box: Student details
  doc.setFont('helvetica', 'bold');
  doc.text('BILLED TO:', 40, y);
  doc.setFont('helvetica', 'normal');
  doc.text(`Student: ${data.studentName}`, 40, y + 16);
  doc.text(`Roll No: ${data.rollNo}`, 40, y + 32);
  doc.text(`Course Batch: ${data.courseTitle}`, 40, y + 48);

  // Right Box: Invoice details
  doc.setFont('helvetica', 'bold');
  doc.text('INVOICE DETAILS:', pageWidth - 220, y);
  doc.setFont('helvetica', 'normal');
  doc.text(`Invoice No: ${data.invoiceNumber}`, pageWidth - 220, y + 16);
  doc.text(`Issue Date: ${data.issueDate}`, pageWidth - 220, y + 32);
  doc.text(`Due Date: ${data.dueDate}`, pageWidth - 220, y + 48);

  // Table Header
  y = 205;
  doc.setFillColor(241, 245, 249);
  doc.rect(40, y, pageWidth - 80, 24, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.line(40, y + 24, pageWidth - 40, y + 24);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  doc.text('SR.', 50, y + 16);
  doc.text('FEE HEAD / DESCRIPTION', 100, y + 16);
  doc.text('SCHEDULE / TYPE', 340, y + 16);
  doc.text('AMOUNT (PKR)', pageWidth - 40, y + 16, { align: 'right' });

  // Table Rows
  y += 38;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);

  data.items.forEach((item, index) => {
    doc.text(`${index + 1}`, 50, y);
    doc.text(item.name, 100, y);
    doc.text(item.type || 'Standard', 340, y);
    doc.text(`PKR ${item.amount.toLocaleString()}`, pageWidth - 40, y, { align: 'right' });
    y += 20;
  });

  // Concession / Discount line if present
  if (data.concessionAmount && data.concessionAmount > 0) {
    doc.setTextColor(22, 101, 52); // Green
    doc.text('*', 50, y);
    doc.text(`Concession / Fee Waiver (${data.concessionReason || 'Approved Scholarship'})`, 100, y);
    doc.text('Deduction', 340, y);
    doc.text(`- PKR ${data.concessionAmount.toLocaleString()}`, pageWidth - 40, y, { align: 'right' });
    y += 20;
  }

  // Divider
  doc.setDrawColor(203, 213, 225);
  doc.line(40, y + 5, pageWidth - 40, y + 5);

  // Totals Area: Left-aligned labels and right-aligned monetary values
  y += 25;
  const totalsLabelX = pageWidth - 230;
  const totalsAmountX = pageWidth - 40;

  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);

  doc.text('Gross Total:', totalsLabelX, y);
  doc.text(`PKR ${data.subtotal.toLocaleString()}`, totalsAmountX, y, { align: 'right' });
  y += 18;

  if (data.concessionAmount && data.concessionAmount > 0) {
    doc.text('Total Concession:', totalsLabelX, y);
    doc.text(`- PKR ${data.concessionAmount.toLocaleString()}`, totalsAmountX, y, { align: 'right' });
    y += 18;
  }

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Net Invoiced Payable:', totalsLabelX, y);
  doc.text(`PKR ${data.totalAmount.toLocaleString()}`, totalsAmountX, y, { align: 'right' });
  y += 18;

  doc.setTextColor(22, 101, 52);
  doc.text('Amount Paid to Date:', totalsLabelX, y);
  doc.text(`PKR ${data.amountPaid.toLocaleString()}`, totalsAmountX, y, { align: 'right' });
  y += 22;

  // Outstanding Balance Box
  doc.setFillColor(254, 242, 242);
  doc.roundedRect(totalsLabelX - 10, y - 12, 200, 28, 4, 4, 'F');
  doc.setTextColor(185, 28, 28);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('Net Outstanding Balance:', totalsLabelX, y + 5);
  doc.text(`PKR ${data.balance.toLocaleString()}`, totalsAmountX, y + 5, { align: 'right' });

  // Bank & Payment Instructions - Fully dynamic from settings/academy
  y += 50;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(40, y, pageWidth - 80, 85, 6, 6, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.rect(40, y, pageWidth - 80, 85);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30, 58, 138);
  doc.text('BANK DEPOSIT / ONLINE PAYMENT INSTRUCTIONS:', 50, y + 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  
  const bankName = settings.bankName || 'Bank Al Habib Limited';
  const accountTitle = settings.accountTitle || settings.name || 'Integrated Study Solutions';
  const accountNumber = settings.accountNumber || '00920084329101';
  const iban = settings.iban || 'PK65BAHL00920084329101';
  const jazzCash = settings.jazzCashNumber || settings.phone || '03005020980';
  const supportEmail = settings.supportEmail || settings.email || 'integratedstudysolutionsinfo@gmail.com';

  doc.text(`1. ${bankName}: Title: ${accountTitle} | Account: ${accountNumber} | IBAN: ${iban}`, 50, y + 34);
  doc.text(`2. JazzCash / EasyPaisa Till Code & Helpline: ${jazzCash} (Mention Student Roll Number in reference)`, 50, y + 48);
  doc.text(`Note: Overdue fees result in automated test portal lock. Please email deposit receipt to ${supportEmail} after transfer.`, 50, y + 62);

  // Footer Note
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(`This is a computer-generated invoice from ${settings.name}. No physical signature required.`, pageWidth / 2, 790, { align: 'center' });

  doc.save(`Invoice_${data.invoiceNumber}.pdf`);
}

export async function generateReceiptPDF(data: PDFPaymentData) {
  const settings = await getSettings();
  const doc = new jsPDF({
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Dark Navy Banner (#0a0e1a)
  doc.setFillColor(10, 14, 26); // #0a0e1a
  doc.rect(0, 0, pageWidth, 100, 'F');

  // Attempt to load Base64 logo from official URL
  const primaryLogoUrl = settings.logoUrl || 'https://i.imgur.com/uchKZQE.png';
  let logoBase64 = await getBase64ImageFromUrl(primaryLogoUrl);
  if (!logoBase64 && primaryLogoUrl !== '/iss-full-logo.png') {
    logoBase64 = await getBase64ImageFromUrl('/iss-full-logo.png');
  }

  let textStartX = 40;
  if (logoBase64) {
    try {
      doc.addImage(logoBase64, 'PNG', 35, 16, 68, 68);
      textStartX = 115;
    } catch (e) {
      console.warn('Error adding image to PDF:', e);
      textStartX = 40;
    }
  }

  // Academy Name & Tagline from settings/academy
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(settings.name || 'INTEGRATED STUDY SOLUTIONS (ISS)', textStartX, 40);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(251, 191, 36); // Amber
  doc.text('OFFICIAL PAYMENT RECEIPT & ACKNOWLEDGEMENT', textStartX, 56);

  doc.setTextColor(240, 253, 250);
  doc.setFontSize(7.5);
  doc.text(`Address: ${settings.address}`, textStartX, 72);
  doc.text(`Phone: ${settings.phone}  |  Email: ${settings.supportEmail || settings.email}`, textStartX, 84);

  // Receipt Number Stamp
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(pageWidth - 170, 22, 130, 42, 6, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 118, 110);
  doc.text('OFFICIAL RECEIPT', pageWidth - 160, 40);
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text(data.receiptNumber, pageWidth - 160, 55);

  // Receipt Content
  let y = 135;
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);

  doc.setFont('helvetica', 'bold');
  doc.text('RECEIPT INFORMATION:', 40, y);
  doc.setFont('helvetica', 'normal');
  doc.text(`Receipt Date: ${data.paidAt}`, 40, y + 18);
  doc.text(`Received From: ${data.studentName} (Roll No: ${data.rollNo})`, 40, y + 36);
  doc.text(`Linked Invoice No: ${data.invoiceNumber}`, 40, y + 54);

  // Amount Paid Highlight Card
  y += 85;
  doc.setFillColor(240, 253, 244);
  doc.roundedRect(40, y, pageWidth - 80, 75, 8, 8, 'F');
  doc.setDrawColor(187, 247, 208);
  doc.rect(40, y, pageWidth - 80, 75);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(22, 101, 52);
  doc.text('AMOUNT RECEIVED:', 60, y + 28);
  doc.setFontSize(22);
  doc.text(`PKR ${data.amount.toLocaleString()}/-`, 60, y + 56);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Payment Method: ${data.method}`, pageWidth - 240, y + 28);
  doc.text(`Transaction / Cheque Ref: ${data.transactionRef || 'N/A (Cash)'}`, pageWidth - 240, y + 46);
  doc.text(`Remaining Balance: PKR ${data.balanceAfter.toLocaleString()}`, pageWidth - 240, y + 64);

  // Verification & Remarks
  y += 105;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.text('TRANSACTION REMARKS & AUDIT LOG:', 40, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`Remarks: ${data.remarks || 'Standard tuition installment acknowledged and entered into ledger.'}`, 40, y + 18);
  doc.text(`Cashier / Officer: ${data.receivedByName}`, 40, y + 36);
  doc.text(`Audit Status: Verified & Recorded in Ledger`, 40, y + 54);

  // Signature Line
  y += 110;
  doc.setDrawColor(148, 163, 184);
  doc.line(pageWidth - 200, y, pageWidth - 50, y);
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Authorized Finance Signatory', pageWidth - 180, y + 14);
  doc.text(settings.name || 'Integrated Study Solutions', pageWidth - 180, y + 26);

  // Bottom Notice
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(`Thank you for your payment to ${settings.name}. Please retain this receipt for official academic and examination eligibility verification.`, pageWidth / 2, 780, { align: 'center' });

  doc.save(`Receipt_${data.receiptNumber}.pdf`);
}
