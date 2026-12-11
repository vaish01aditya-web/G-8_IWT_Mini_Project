import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export function formatCurrency(amount) {
  return `₹${Number(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export function formatPdfCurrency(amount) {
  return `Rs. ${Number(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function downloadOrderInvoicePdf(order) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const subtotal = Number(order.subtotalInr ?? order.subtotal ?? 0);
  const gst = Number(order.gstInr ?? order.gst ?? 0);
  const grandTotal = Number(order.grandTotalInr ?? order.grandTotal ?? 0);
  const paymentStatus = order.paymentStatus || 'PENDING';
  const transactionRef = order.transactionRef || order.transactionId || 'N/A';
  const receiptNumber = order.receiptNumber || `ORD-${order.id}`;
  const issuedDate = order.issuedAt || order.createdAt || new Date().toISOString();

  // Header Banner (Forest Green)
  doc.setFillColor(26, 67, 49);
  doc.rect(0, 0, pageWidth, 40, 'F');

  // Orange couch accent stripe
  doc.setFillColor(217, 107, 39);
  doc.rect(0, 40, pageWidth, 2.5, 'F');

  doc.setTextColor(250, 245, 238);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('CENTRAL PERK', 14, 17);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('The One Where You Order Online  |  Artisanal Cafe & Kitchen', 14, 24);
  doc.text('90 Bedford Street, West Village  •  GSTIN: 27AABCC1994F1Z5', 14, 30);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('TAX INVOICE', pageWidth - 14, 17, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    `Date: ${new Date(issuedDate).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    })}`,
    pageWidth - 14,
    24,
    { align: 'right' }
  );
  doc.text(`Receipt No: ${receiptNumber}`, pageWidth - 14, 30, { align: 'right' });

  // Token & Table Highlight Box
  doc.setFillColor(243, 232, 216);
  doc.setDrawColor(200, 150, 62);
  doc.roundedRect(14, 49, pageWidth - 28, 25, 3, 3, 'FD');

  doc.setTextColor(43, 29, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('COMMON TOKEN NO.', 20, 57);
  doc.setFontSize(16);
  doc.setTextColor(217, 107, 39);
  doc.text(`Token #${order.tokenNumber}`, 20, 66);

  doc.setTextColor(43, 29, 20);
  doc.setFontSize(10);
  doc.text('TABLE NUMBER', 85, 57);
  doc.setFontSize(14);
  doc.setTextColor(26, 67, 49);
  doc.text(`Table #${order.tableNumber}`, 85, 66);

  doc.setTextColor(43, 29, 20);
  doc.setFontSize(9.5);
  doc.text('PAYMENT DETAILS', pageWidth - 20, 57, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    `${order.paymentMethod} (${paymentStatus === 'PAID' ? 'PAID' : 'PENDING STAFF CONFIRMATION'})`,
    pageWidth - 20,
    63,
    { align: 'right' }
  );
  doc.text(`Ref: ${transactionRef}`, pageWidth - 20, 68.5, {
    align: 'right',
  });

  // Itemized Table
  const tableRows = (order.items || []).map((item, idx) => {
    const itemName = item.itemName || item.name;
    const dietary = item.dietaryType || item.dietary || 'Veg';
    const unitPrice = Number(item.unitPriceInr ?? item.unitPrice ?? 0);
    const lineTotal = Number(item.lineTotalInr ?? unitPrice * item.quantity);
    return [
      String(idx + 1),
      `${itemName}\n[${dietary}]`,
      item.variant,
      String(item.quantity),
      formatPdfCurrency(unitPrice),
      formatPdfCurrency(lineTotal),
    ];
  });

  autoTable(doc, {
    startY: 81,
    head: [['#', 'Item Description', 'Portion / Size', 'Qty', 'Unit Price', 'Amount']],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [26, 67, 49],
      textColor: [250, 245, 238],
      fontStyle: 'bold',
      fontSize: 9.5,
    },
    bodyStyles: {
      textColor: [43, 29, 20],
      fontSize: 9,
      cellPadding: 3.5,
    },
    alternateRowStyles: {
      fillColor: [250, 245, 238],
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 72 },
      2: { cellWidth: 28, halign: 'center' },
      3: { cellWidth: 14, halign: 'center' },
      4: { cellWidth: 28, halign: 'right' },
      5: { cellWidth: 30, halign: 'right' },
    },
  });

  const finalY = doc.lastAutoTable.finalY + 8;

  // Totals Summary Box
  const summaryX = pageWidth - 88;
  doc.setFillColor(250, 245, 238);
  doc.setDrawColor(210, 195, 175);
  doc.roundedRect(summaryX, finalY, 74, 34, 2, 2, 'FD');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(70, 50, 40);
  doc.text('Subtotal:', summaryX + 5, finalY + 8);
  doc.text(formatPdfCurrency(subtotal), pageWidth - 19, finalY + 8, { align: 'right' });

  doc.text('CGST (2.5%):', summaryX + 5, finalY + 14.5);
  doc.text(formatPdfCurrency(gst / 2), pageWidth - 19, finalY + 14.5, { align: 'right' });

  doc.text('SGST (2.5%):', summaryX + 5, finalY + 21);
  doc.text(formatPdfCurrency(gst / 2), pageWidth - 19, finalY + 21, { align: 'right' });

  doc.setDrawColor(200, 150, 62);
  doc.line(summaryX + 4, finalY + 24.5, pageWidth - 18, finalY + 24.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(26, 67, 49);
  doc.text('Grand Total:', summaryX + 5, finalY + 30.5);
  doc.text(formatPdfCurrency(grandTotal), pageWidth - 19, finalY + 30.5, {
    align: 'right',
  });

  // Footer
  const footerY = finalY + 48;
  doc.setDrawColor(220, 205, 185);
  doc.line(14, footerY, pageWidth - 14, footerY);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9.5);
  doc.setTextColor(120, 85, 60);
  doc.text(
    'Thank you for ordering at Central Perk! Grab a seat on the orange couch while we brew & plate your order.',
    pageWidth / 2,
    footerY + 7,
    { align: 'center' }
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    `Keep Token #${order.tokenNumber} handy for table service or counter pickup.`,
    pageWidth / 2,
    footerY + 13,
    { align: 'center' }
  );

  doc.save(`CentralPerk_Invoice_${order.tokenNumber}.pdf`);
}
