import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Lockers257Config,
  Lockers257EvaluationResult,
} from './shopSmartLockers257Engine';

const fmtPen = (n: number): string =>
  `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function exportLockers257Pdf(
  config: Lockers257Config,
  result: Lockers257EvaluationResult,
  creditDays: number,
  includeInternalSheet: boolean = true
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;
  const todayStr = new Date().toLocaleDateString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  // =========================================================================
  // HOJA 1: COTIZACIÓN COMERCIAL COT-257-2026
  // =========================================================================
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 26, 'F');

  doc.setTextColor(248, 250, 252);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('CÍA. ESTRUMETAL S.A.C.', marginX, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text('Planta Villa El Salvador · Fabricación Metalmecánica & Pintura Electrostática', marginX, 16.5);
  doc.text('RUC: 20506910324 · Corte Láser CNC, Plegado JFY y Horno Celindi', marginX, 21);

  doc.setTextColor(248, 250, 252);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(config.quoteCode || 'COT-257-2026', pageWidth - marginX, 11.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(186, 230, 253);
  doc.text(`Fecha: ${todayStr}`, pageWidth - marginX, 17, { align: 'right' });
  doc.text('Moneda: Soles (PEN) · Sin IGV', pageWidth - marginX, 21.5, { align: 'right' });

  let y = 33;
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(marginX, y, pageWidth - marginX * 2, 22, 1.5, 1.5, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('CLIENTE:', marginX + 3, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.text(config.clientName, marginX + 22, y + 6);

  doc.setFont('helvetica', 'bold');
  doc.text('RUC:', marginX + 125, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.text(config.clientRuc, marginX + 137, y + 6);

  doc.setFont('helvetica', 'bold');
  doc.text('CONCEPTO:', marginX + 3, y + 12);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Fabricación de ${result.qty} Lockers Metálicos para Colegio (Lote Piloto · Serie ${result.totalConfirmedSeriesQty} und)`,
    marginX + 24,
    y + 12
  );

  doc.setFont('helvetica', 'bold');
  doc.text('CONDICIÓN:', marginX + 3, y + 18);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Adelanto sugerido ${result.recommendedAdvancePct}% (${fmtPen(result.recommendedAdvancePen)}) · Saldo ${creditDays === 0 ? 'contra entrega' : `crédito ${creditDays} días`}`,
    marginX + 26,
    y + 18
  );

  y += 28;

  const itemDesc = [
    `${config.productName}`,
    '• Estructura y cuerpo en plancha LAF 1.0 mm y detalles en LAF 0.6 mm, corte en guillotina y láser CNC.',
    '• Troquelado de tarjetero y bisagras de plancha en prensa excéntrica + plegado de precisión en JFY (10 componentes).',
    '• Armado y ensamble con soldadura por punto, bisagras de 1" 1/2 y pulido de acabado.',
    '• Acabado con pretratamiento químico y pintura electrostática al horno color RAL 7035 Gofrado.',
  ].join('\n');

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Ítem', 'Descripción Técnica del Producto', 'Cant.', 'P. Unit. (S/)', 'Subtotal (S/)']],
    body: [
      [
        '1',
        itemDesc,
        `${result.qty} und`,
        fmtPen(result.unitPriceFinalPen),
        fmtPen(result.lotSaleNoIgvPen),
      ],
    ],
    theme: 'grid',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [248, 250, 252],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    styles: {
      fontSize: 8.2,
      cellPadding: 3,
      textColor: [15, 23, 42],
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 11 },
      1: { cellWidth: 100 },
      2: { halign: 'right', cellWidth: 19 },
      3: { halign: 'right', cellWidth: 26 },
      4: { halign: 'right', cellWidth: 26, fontStyle: 'bold' },
    },
  });

  const afterTableY =
    ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? y + 50) + 5;
  const totalsX = pageWidth - marginX - 66;
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(totalsX, afterTableY, 66, 22, 1.5, 1.5, 'FD');

  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'normal');
  doc.text('Sub-Total (Sin IGV):', totalsX + 3, afterTableY + 6);
  doc.text(fmtPen(result.lotSaleNoIgvPen), totalsX + 63, afterTableY + 6, { align: 'right' });

  doc.text('IGV (18%):', totalsX + 3, afterTableY + 12);
  doc.text(fmtPen(result.igvPen), totalsX + 63, afterTableY + 12, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('TOTAL CON IGV:', totalsX + 3, afterTableY + 18.5);
  doc.text(fmtPen(result.lotSaleWithIgvPen), totalsX + 63, afterTableY + 18.5, { align: 'right' });

  let noteY = afterTableY + 30;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('CONDICIONES COMERCIALES Y ALCANCE', marginX, noteY);
  noteY += 5;

  const bullets = [
    `Suministro integral de materiales (plancha LAF 1.0 mm, LAF 0.6 mm, bisagras 1" 1/2 y pintura RAL 7035 Gofrado) a cargo de Cía. Estrumetal S.A.C.`,
    `Precio preferencial considerando serie confirmada de ${result.totalConfirmedSeriesQty} unidades (lote piloto de ${result.qty} und + ${config.confirmedFutureQty} und en 2 meses).`,
    `Adelanto requerido para inicio de producción y habilitación de insumos/tinas: ${result.recommendedAdvancePct}% (${fmtPen(result.recommendedAdvancePen)}).`,
    'Entrega en planta Villa El Salvador. Precios expresados en Soles (PEN), no incluyen flete ni instalación en colegio.',
    'Validez de la oferta: 15 días calendario.',
  ];
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  for (const b of bullets) {
    const wrapped = doc.splitTextToSize(`• ${b}`, pageWidth - marginX * 2);
    doc.text(wrapped, marginX + 2, noteY);
    noteY += wrapped.length * 4 + 1.5;
  }

  // =========================================================================
  // HOJA 2: SUSTENTO INTERNO (BOM, 7 PROCESOS, 10 DOBLECES JFY Y CAJA ARRANQUE)
  // =========================================================================
  if (includeInternalSheet) {
    doc.addPage();
    doc.setFillColor(30, 41, 59);
    doc.rect(0, 0, pageWidth, 20, 'F');
    doc.setTextColor(248, 250, 252);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(`SUSTENTO INTERNO ${config.quoteCode} — USO EXCLUSIVO GERENCIA / PLANTA`, marginX, 9.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(186, 230, 253);
    doc.text(
      `Lote: ${result.qty} u · Caja: ${fmtPen(result.unitCostCajaPen)}/u · Económico: ${fmtPen(result.unitCostEconPen)}/u · Precio Final: ${fmtPen(result.unitPriceFinalPen)}/u · Desembolso Arranque: ${fmtPen(result.upfrontDirectCashOutlayPen)}`,
      marginX,
      15.5
    );

    autoTable(doc, {
      startY: 25,
      margin: { left: marginX, right: marginX },
      head: [['Paso', 'Proceso / Rubro', 'HH', 'Máq. h', 'Caja (S/)', 'Económico (S/)', 'Unit. Econ.']],
      body: [
        [
          'BOM',
          `Materiales Directos (${result.bomLines.length} ítems · incl. RAL 7035)`,
          '—',
          '—',
          fmtPen(result.bomDirectTotalPen),
          fmtPen(result.bomEconTotalPen),
          fmtPen(result.bomEconTotalPen / result.qty),
        ],
        ...result.processRows.map((row) => [
          row.stepNumber,
          row.label,
          row.hhTotal > 0 ? row.hhTotal.toFixed(2) : '—',
          row.machineHours > 0 ? row.machineHours.toFixed(2) : '—',
          fmtPen(row.cajaTotalPen),
          fmtPen(row.econTotalPen),
          fmtPen(row.econTotalPen / result.qty),
        ]),
      ],
      foot: [
        [
          'TOT',
          `TOTAL LOTE (${result.qty} lockers)`,
          result.totalDirectHh.toFixed(2),
          result.totalMachineHours.toFixed(2),
          fmtPen(result.totalCostCajaPen),
          fmtPen(result.totalCostEconPen),
          fmtPen(result.unitCostEconPen),
        ],
      ],
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 7.4 },
      footStyles: { fillColor: [226, 232, 240], textColor: [15, 23, 42], fontStyle: 'bold', fontSize: 7.4 },
      styles: { fontSize: 7.2, cellPadding: 2 },
      columnStyles: {
        0: { cellWidth: 12, halign: 'center' },
        1: { cellWidth: 68 },
        2: { halign: 'right', cellWidth: 15 },
        3: { halign: 'right', cellWidth: 15 },
        4: { halign: 'right', cellWidth: 24 },
        5: { halign: 'right', cellWidth: 26, fontStyle: 'bold' },
        6: { halign: 'right', cellWidth: 22 },
      },
    });

    const y2 =
      ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 130) + 6;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `DESGLOSE DOBLEZ JFY — RUBÉN (${result.bendingRunHoursTotal.toFixed(2)} h doblado + ${result.bendingSetupHoursTotal.toFixed(2)} h setup fijo = ${result.bendingTotalHours.toFixed(2)} h)`,
      marginX,
      y2
    );

    autoTable(doc, {
      startY: y2 + 3,
      margin: { left: marginX, right: marginX },
      head: [['Pieza', 'Dob./u', 'Doblado (min)', 'Setup fijo (min)', 'Total (h)', 'Econ. (S/)']],
      body: result.bendingOps.map((op) => [
        op.partName,
        String(op.bendsPerUnit),
        op.scaledRunMinutes.toFixed(0),
        op.setupMinutesFixed.toFixed(0),
        op.totalHours.toFixed(2),
        fmtPen(op.econCostPen),
      ]),
      theme: 'grid',
      headStyles: { fillColor: [2, 132, 199], textColor: [255, 255, 255], fontSize: 7.2 },
      styles: { fontSize: 7.1, cellPadding: 1.8 },
      columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right' },
        3: { halign: 'right' },
        4: { halign: 'right', fontStyle: 'bold' },
        5: { halign: 'right' },
      },
    });

    const y3 =
      ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 220) + 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(180, 83, 9);
    doc.text('AUDITORÍA DE LIQUIDEZ DE ARRANQUE (ELECTRODOS + TINAS PT-0201/PT-0301)', marginX, y3);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(51, 65, 85);
    const cashLines = [
      `• 3 Electrodos Punta: Desembolso real ${fmtPen(result.electrodesUpfrontPen)} · Imputado a este lote: ${fmtPen(result.electrodesAllocatedPen)} (${result.electrodesAllocationLabel}).`,
      `• Reactivación 3 Tinas Químicas PT-0201 y PT-0301: USD ${config.tinasReactivationUsd.toLocaleString('en-US')} × TC ${config.exchangeRateUsdPen.toFixed(2)} = ${fmtPen(result.tinasUpfrontPen)} · Imputado: ${fmtPen(result.tinasAllocatedPen)} (${result.tinasAllocationLabel}).`,
      `• Desembolso Directo Inicial Total (BOM + O2 + Flap + Electrodos + Tinas): ${fmtPen(result.upfrontDirectCashOutlayPen)} → Adelanto mínimo sugerido: ${result.recommendedAdvancePct}% (${fmtPen(result.recommendedAdvancePen)}).`,
    ];
    let cy = y3 + 4.5;
    for (const line of cashLines) {
      const wrapped = doc.splitTextToSize(line, pageWidth - marginX * 2);
      doc.text(wrapped, marginX, cy);
      cy += wrapped.length * 3.8 + 1;
    }
  }

  doc.save(`${config.quoteCode || 'COT-257-2026'}_ShopSmart_${result.qty}Lockers.pdf`);
}
