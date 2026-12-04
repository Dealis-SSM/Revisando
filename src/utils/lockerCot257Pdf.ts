import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  fmtPen0,
  fmtPen2,
  LockerCot257EvaluationResult,
} from './lockerCot257Engine';

function asciiSafe(text: string): string {
  return text
    .replace(/—/g, '-')
    .replace(/–/g, '-')
    .replace(/→/g, '->')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/≈/g, '~')
    .replace(/²/g, '2')
    .replace(/₂/g, '2')
    .replace(/×/g, 'x')
    .replace(/·/g, '|')
    .replace(/[áàä]/g, 'a')
    .replace(/[éèë]/g, 'e')
    .replace(/[íìï]/g, 'i')
    .replace(/[óòö]/g, 'o')
    .replace(/[úùü]/g, 'u')
    .replace(/[ÁÀÄ]/g, 'A')
    .replace(/[ÉÈË]/g, 'E')
    .replace(/[ÍÌÏ]/g, 'I')
    .replace(/[ÓÒÖ]/g, 'O')
    .replace(/[ÚÙÜ]/g, 'U')
    .replace(/ñ/g, 'n')
    .replace(/Ñ/g, 'N');
}

function drawBanner(
  doc: jsPDF,
  pageNumber: number,
  totalPages: number,
  title: string,
  subtitle: string,
  quoteCode: string
): number {
  const pageW = doc.internal.pageSize.getWidth();
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 23, 'F');
  doc.setFillColor(2, 132, 199);
  doc.rect(0, 23, pageW, 1.4, 'F');

  const maxLeftWidth = pageW - 60;
  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.text(`CIA. ESTRUMETAL S.A.C.  |  ${asciiSafe(quoteCode)}  |  ESTUDIO DE COSTEO INDUSTRIAL`, 12, 7.2);

  doc.setTextColor(255, 255, 255);
  let titleSize = 11;
  doc.setFontSize(titleSize);
  const safeTitle = asciiSafe(title);
  while (titleSize > 8.2 && doc.getTextWidth(safeTitle) > maxLeftWidth) {
    titleSize -= 0.3;
    doc.setFontSize(titleSize);
  }
  doc.text(safeTitle, 12, 14);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  let subSize = 7.1;
  doc.setFontSize(subSize);
  const safeSub = asciiSafe(subtitle);
  while (subSize > 6 && doc.getTextWidth(safeSub) > maxLeftWidth) {
    subSize -= 0.2;
    doc.setFontSize(subSize);
  }
  doc.text(safeSub, 12, 19.6);

  doc.setTextColor(226, 232, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.text(`HOJA ${pageNumber} DE ${totalPages}`, pageW - 12, 9.2, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(148, 163, 184);
  doc.text('Planta VES | Horno Celindi', pageW - 12, 14.2, { align: 'right' });
  doc.text('PRECIOS BASE SIN IGV', pageW - 12, 19, { align: 'right' });

  return 28;
}

function drawSection(doc: jsPDF, label: string, y: number): number {
  doc.setFillColor(2, 132, 199);
  doc.rect(12, y - 3, 2, 3.8, 'F');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.4);
  doc.text(asciiSafe(label), 15.8, y);
  return y + 2.2;
}

function drawFooter(doc: jsPDF, pageNumber: number, totalPages: number, quoteCode: string): void {
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.line(12, pageH - 9.5, pageW - 12, pageH - 9.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    asciiSafe(`Cia. Estrumetal S.A.C. - ${quoteCode} Lockers para Colegio (Shop Smart) | Base Economica VES + Celindi`),
    12,
    pageH - 5.6
  );
  doc.text(`Pagina ${pageNumber} de ${totalPages}`, pageW - 12, pageH - 5.6, { align: 'right' });
}

function getLastY(doc: jsPDF, fallback: number): number {
  const lastTable = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
  return lastTable?.finalY ?? fallback;
}

export function buildLockerCot257PdfDocument(res: LockerCot257EvaluationResult): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const totalPages = 2;
  const pageW = doc.internal.pageSize.getWidth();
  const { config, active, piloto30, serie200, programa230, investments } = res;

  // ============================================================================
  // HOJA 1: RESUMEN EJECUTIVO, PILOTO 30 VS SERIE 200, MARGENES Y TESORERIA DIA 1
  // ============================================================================
  let y = drawBanner(
    doc,
    1,
    totalPages,
    `${config.quoteCode}: LOCKERS PARA COLEGIO - ${config.clientName.toUpperCase()} (${active.label})`,
    `Escenario activo: ${active.qty} und | Laser: ${config.incluirAyudanteLaser ? 'Jose + 1 Ayudante' : 'Solo Jose'} | Horno: ${active.bakesUsed} horn. (60/horn.)`,
    config.quoteCode
  );

  // 4 Executive KPI Cards
  const kpiCards = [
    {
      title: `PRECIO UNIT. s/IGV (${Math.round(config.margenObjetivoEconomicoPct * 100)}%)`,
      val: `${fmtPen2(active.recommendedUnitSinIgvPen)} /u`,
      sub: `Con IGV: ${fmtPen2(active.recommendedUnitSinIgvPen * 1.18)} /u`,
      highlight: true,
    },
    {
      title: `TOTAL LOTE (${active.qty} UND)`,
      val: fmtPen2(active.recommendedSubtotalSinIgvPen),
      sub: `Con IGV: ${fmtPen2(active.recommendedTotalConIgvPen)}`,
      highlight: true,
    },
    {
      title: 'COSTO ECONOMICO VES / CAJA',
      val: `${fmtPen2(active.unitEconPen)} /u`,
      sub: `Caja: ${fmtPen2(active.unitCajaPen)}/u | Util.: ${fmtPen0(active.recommendedProfitEconPen)}`,
      highlight: false,
    },
    {
      title: 'TESORERIA DIA 1 (CAPEX + PILOTO)',
      val: fmtPen0(investments.day1CashRequiredPen),
      sub: `Capex: ${fmtPen0(investments.capexUpfrontTotalPen)} | Mat.: ${fmtPen0(investments.pilotDirectPurchasesPen)}`,
      highlight: false,
    },
  ];
  const gap = 3;
  const cardW = (pageW - 24 - gap * 3) / 4;
  kpiCards.forEach((k, idx) => {
    const x = 12 + idx * (cardW + gap);
    doc.setFillColor(k.highlight ? 240 : 248, k.highlight ? 249 : 250, k.highlight ? 255 : 252);
    doc.setDrawColor(k.highlight ? 2 : 203, k.highlight ? 132 : 213, k.highlight ? 199 : 225);
    doc.setLineWidth(k.highlight ? 0.42 : 0.22);
    doc.roundedRect(x, y, cardW, 18.2, 1.2, 1.2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.9);
    doc.setTextColor(71, 85, 105);
    doc.text(asciiSafe(k.title), x + 2, y + 4.3);

    doc.setFontSize(9.2);
    doc.setTextColor(k.highlight ? 3 : 15, k.highlight ? 105 : 23, k.highlight ? 161 : 42);
    doc.text(asciiSafe(k.val), x + 2, y + 10.8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.9);
    doc.setTextColor(100, 116, 139);
    doc.text(asciiSafe(k.sub), x + 2, y + 15.6);
  });
  y += 22;

  // Table 1: Scenario Comparison (Piloto 30 vs Serie 200 vs Programa 230)
  y = drawSection(doc, '1. Comparativa de Escenarios: Piloto 30 und vs. Serie Confirmada 200 und vs. Programa 230 und', y);
  const scenarios = [piloto30, serie200, programa230];
  autoTable(doc, {
    startY: y,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 6.9,
      cellPadding: 1.4,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 6.7, halign: 'center' },
    columnStyles: {
      0: { cellWidth: 46, fontStyle: 'bold' },
      1: { cellWidth: 13, halign: 'center' },
      2: { cellWidth: 16, halign: 'right' },
      3: { cellWidth: 18, halign: 'right' },
      4: { cellWidth: 21, halign: 'right' },
      5: { cellWidth: 22, halign: 'right', fontStyle: 'bold' },
      6: { cellWidth: 23, halign: 'right', fontStyle: 'bold' },
      7: { cellWidth: 27, halign: 'right', fontStyle: 'bold' },
    },
    head: [[
      'Escenario Comercial',
      'Cant.',
      'Horn.',
      'HH Planta',
      'Costo Caja/u',
      'Costo Econ/u',
      'P. Unit s/IGV',
      'Venta Total s/IGV',
    ]],
    body: scenarios.map((sc) => [
      asciiSafe(sc.label),
      `${sc.qty}`,
      `${sc.bakesUsed.toFixed(2)}`,
      `${sc.totalDirectHh.toFixed(1)} h`,
      fmtPen2(sc.unitCajaPen),
      fmtPen2(sc.unitEconPen),
      fmtPen2(sc.recommendedUnitSinIgvPen),
      fmtPen2(sc.recommendedSubtotalSinIgvPen),
    ]),
    didParseCell: (data) => {
      if (data.section === 'body' && scenarios[data.row.index]?.scenarioId === active.scenarioId) {
        data.cell.styles.fillColor = [240, 249, 255];
        if (data.column.index >= 6) data.cell.styles.textColor = [3, 105, 161];
      }
    },
  });

  y = getLastY(doc, y + 30) + 4.5;

  // Table 2: Pricing & Margin Matrix for Active Scenario
  y = drawSection(doc, `2. Matriz de Precios y Margenes (${active.label} - Base Economica VES)`, y);
  autoTable(doc, {
    startY: y,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 6.9,
      cellPadding: 1.35,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontSize: 6.7, halign: 'center' },
    columnStyles: {
      0: { cellWidth: 52, fontStyle: 'bold' },
      1: { cellWidth: 23, halign: 'right', fontStyle: 'bold' },
      2: { cellWidth: 27, halign: 'right' },
      3: { cellWidth: 27, halign: 'right' },
      4: { cellWidth: 28, halign: 'right' },
      5: { cellWidth: 29, halign: 'right', fontStyle: 'bold' },
    },
    head: [[
      'Nivel de Margen Economico',
      'Unit. s/IGV',
      'Total s/IGV',
      'Total c/IGV',
      'Utilidad Caja',
      'Utilidad Econ. VES',
    ]],
    body: active.tiers.map((t) => [
      asciiSafe(`${t.label}\n${t.subtitle}`),
      fmtPen2(t.unitPriceSinIgvPen),
      fmtPen2(t.lotSubtotalSinIgvPen),
      fmtPen2(t.lotTotalConIgvPen),
      `${fmtPen0(t.profitCajaPen)} (${t.profitCajaPct.toFixed(1)}%)`,
      `${fmtPen0(t.profitEconPen)} (${t.profitEconPct.toFixed(1)}%)`,
    ]),
    didParseCell: (data) => {
      if (data.section === 'body' && active.tiers[data.row.index]?.isSelectedTarget) {
        data.cell.styles.fillColor = [240, 249, 255];
        if (data.column.index === 1 || data.column.index === 5) {
          data.cell.styles.textColor = [3, 105, 161];
        }
      }
    },
  });

  y = getLastY(doc, y + 48) + 4.5;

  // Table 3: Capex Amortization & Day-1 Cashflow
  y = drawSection(doc, '3. Inversiones Iniciales, Criterio de Amortizacion y Flujo de Caja Dia 1 (Sin IGV)', y);
  autoTable(doc, {
    startY: y,
    margin: { left: 12, right: 12 },
    theme: 'striped',
    styles: { font: 'helvetica', fontSize: 6.8, cellPadding: 1.35, textColor: [30, 41, 59] },
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontSize: 6.7 },
    columnStyles: {
      0: { cellWidth: 54, fontStyle: 'bold' },
      1: { cellWidth: 28, halign: 'right', fontStyle: 'bold' },
      2: { cellWidth: 52 },
      3: { cellWidth: 26, halign: 'right' },
      4: { cellWidth: 26, halign: 'right', fontStyle: 'bold' },
    },
    head: [[
      'Concepto de Inversion / Desembolso',
      'Desembolso Dia 1',
      'Base de Amortizacion Confirmada',
      'Cuota Unitaria',
      `Cargo ${active.qty} u`,
    ]],
    body: [
      [
        `Electrodos Punta (${config.electrodosQty} und x ${fmtPen2(config.electrodoPrecioSinIgvPen)})`,
        fmtPen2(investments.electrodosTotalSinIgvPen),
        `${config.electrodosAmortizarEnLockers} lockers (30 piloto + 200 confirmados)`,
        `${fmtPen2(investments.electrodosAmortUnitPen)} /locker`,
        fmtPen2(active.electrodosAmortPen),
      ],
      [
        `Quimicos 3 Tinas PT-0201 y PT-0301 (US$ ${investments.tinasTotalUsdSinIgv.toLocaleString('en-US')})`,
        fmtPen2(investments.tinasTotalPenSinIgv),
        `Uso anual Celindi (${config.horneadasAnualesCelindi} horn./ano @ TC ${config.tipoCambioUsd.toFixed(2)})`,
        `${fmtPen2(investments.tinasAmortPerBakePen)} /horn.`,
        fmtPen2(active.tinasQuimicosAmortPen),
      ],
      [
        'Compras Directas Piloto 30 u (Materiales + O2 + Flap)',
        fmtPen2(investments.pilotDirectPurchasesPen),
        'Desembolso de capital de trabajo antes de facturar piloto',
        `${fmtPen2(investments.pilotDirectPurchasesPen / Math.max(1, config.pilotQty))} /locker`,
        fmtPen2(active.materialsCajaPen + active.totalConsumablesPen),
      ],
      [
        'TOTAL CAJA DIA 1 REQUERIDA (CAPEX + PILOTO)',
        fmtPen2(investments.day1CashRequiredPen),
        `La venta del piloto s/IGV cubre el ${investments.pilotRevenueRecoversPctOfDay1.toFixed(1)}% del desembolso Dia 1`,
        'Amort. Activa:',
        fmtPen2(active.electrodosAmortPen + active.tinasQuimicosAmortPen),
      ],
    ],
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === 3) {
        data.cell.styles.fillColor = [254, 243, 199];
        data.cell.styles.textColor = [146, 64, 14];
        data.cell.styles.fontStyle = 'bold';
      }
    },
  });

  y = getLastY(doc, y + 34) + 4.5;

  // Box 4: Technical & Commercial Notes
  y = drawSection(doc, '4. Criterios Tecnicos, Tributarios y Notas de Produccion', y);
  const remH = Math.max(24, doc.internal.pageSize.getHeight() - 12.5 - y);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.22);
  doc.roundedRect(12, y, pageW - 24, remH, 1.2, 1.2, 'FD');

  let cy = y + 3.8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(30, 41, 59);
  for (const note of res.commercialNotes) {
    const lines = doc.splitTextToSize(`- ${asciiSafe(note)}`, pageW - 29);
    if (cy + lines.length * 2.85 > y + remH - 1.2) break;
    doc.text(lines, 14.5, cy);
    cy += lines.length * 2.85 + 0.85;
  }

  drawFooter(doc, 1, totalPages, config.quoteCode);

  // ============================================================================
  // HOJA 2: AUDITORIA DE 7 PROCESOS, DESGLOSE JFY (10 PIEZAS) Y BOM DIRECTO
  // ============================================================================
  doc.addPage('a4', 'portrait');
  let y2 = drawBanner(
    doc,
    2,
    totalPages,
    `AUDITORIA TECNICA (${active.label}): RUTA 7 PROCESOS, DOBLEZ JFY (10 PZAS) Y BOM`,
    'Desglose al detalle de HH, maquinas Grist (Op + Pos), setup fijo JFY 10 min/pza y materiales sin IGV',
    config.quoteCode
  );

  // Table 1: 7 Production Processes + Plant Indirects + Amortizations
  y2 = drawSection(doc, `1. Ruta de Produccion, Indirectos VES y Amortizaciones (${active.qty} und)`, y2);
  const procRows: string[][] = [
    ...active.stages.map((st) => [
      `${st.stepNumber}`,
      asciiSafe(st.stage),
      asciiSafe(`${st.crewLabel} | ${st.note}`),
      st.machineHours > 0 ? `${st.machineHours.toFixed(1)} h` : '-',
      `${st.laborHh.toFixed(1)} h`,
      fmtPen2(st.totalCajaPen),
      fmtPen2(st.totalEconPen),
    ]),
    [
      '8',
      'Indirectos Limpios + Alquiler Planta VES',
      asciiSafe(`Ind. S/ ${res.rates.indirectosLimpiosHh.toFixed(2)}/HH + Alq. Metal VES S/ ${res.rates.alquilerPlantaMetalHh.toFixed(2)}/HH`),
      '-',
      `${active.totalDirectHh.toFixed(1)} h`,
      fmtPen2(active.indirectosCajaPen),
      fmtPen2(active.indirectosCajaPen + active.alquilerPlantaMetalEconPen),
    ],
    [
      '9',
      'Amortizacion Electrodos + Quimicos Tinas',
      asciiSafe(`Electrodos ${fmtPen2(active.electrodosAmortPen)} + Tinas PT-0201/0301 ${fmtPen2(active.tinasQuimicosAmortPen)}`),
      '-',
      '-',
      fmtPen2(active.electrodosAmortPen + active.tinasQuimicosAmortPen),
      fmtPen2(active.electrodosAmortPen + active.tinasQuimicosAmortPen),
    ],
    [
      '10',
      'Materiales Directos + Almacen 1 VES',
      asciiSafe(`BOM s/IGV ${fmtPen2(active.materialsCajaPen)} + Custodia Almacen 1 ${fmtPen2(active.almacen1SurchargePen)}`),
      '-',
      '-',
      fmtPen2(active.materialsCajaPen),
      fmtPen2(active.materialsEconPen),
    ],
    [
      'TOT',
      `TOTAL COSTO LOTE (${active.qty} LOCKERS)`,
      `Unitario Caja: ${fmtPen2(active.unitCajaPen)}/u  |  Unitario Economico VES: ${fmtPen2(active.unitEconPen)}/u`,
      `${active.totalMachineHours.toFixed(1)} h`,
      `${active.totalDirectHh.toFixed(1)} h`,
      fmtPen2(active.totalCajaPen),
      fmtPen2(active.totalEconPen),
    ],
  ];

  autoTable(doc, {
    startY: y2,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 6.2,
      cellPadding: 0.9,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 6.3 },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 46, fontStyle: 'bold' },
      2: { cellWidth: 66 },
      3: { cellWidth: 13, halign: 'right' },
      4: { cellWidth: 13, halign: 'right' },
      5: { cellWidth: 20, halign: 'right' },
      6: { cellWidth: 20, halign: 'right', fontStyle: 'bold' },
    },
    head: [['#', 'Etapa / Rubro', 'Cuadrilla, Consumibles y Base de Calculo', 'H. Maq.', 'HH', 'Caja', 'Econ. VES']],
    body: procRows,
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === procRows.length - 1) {
        data.cell.styles.fillColor = [240, 249, 255];
        data.cell.styles.fontStyle = 'bold';
      }
    },
  });

  y2 = getLastY(doc, y2 + 78) + 4;

  // Table 2: JFY 10-part Breakdown (Rubén)
  y2 = drawSection(
    doc,
    `2. Desglose Doblez CNC JFY - Solo Ruben (${active.jfyRunHours.toFixed(2)}h corrida + ${active.jfySetupHours.toFixed(2)}h setup = ${active.jfyTotalHours.toFixed(2)}h | ${active.jfyDaysEquiv.toFixed(2)} dias)`,
    y2
  );
  const jfyRows = [
    ...active.jfyParts.map((p, i) => [
      `${i + 1}`,
      asciiSafe(p.name),
      p.bendsPerPiece !== null ? `${p.bendsPerPiece} dob` : '-',
      asciiSafe(p.note),
      `${p.setupHours.toFixed(2)} h`,
      `${p.runHours.toFixed(2)} h`,
      `${p.totalHours.toFixed(2)} h`,
      fmtPen2(p.totalEconPen),
    ]),
    [
      'TOT',
      `10 PIEZAS JFY (${active.qty} u)`,
      '37+ dob',
      `10 min setup fijo x 10 pzas x ${active.lotRunsCount} corr.`,
      `${active.jfySetupHours.toFixed(2)} h`,
      `${active.jfyRunHours.toFixed(2)} h`,
      `${active.jfyTotalHours.toFixed(2)} h`,
      fmtPen2(active.jfyParts.reduce((s, x) => s + x.totalEconPen, 0)),
    ],
  ];

  autoTable(doc, {
    startY: y2,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 6.1,
      cellPadding: 0.85,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontSize: 6.2 },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 32, fontStyle: 'bold' },
      2: { cellWidth: 16, halign: 'center' },
      3: { cellWidth: 52 },
      4: { cellWidth: 17, halign: 'right' },
      5: { cellWidth: 18, halign: 'right' },
      6: { cellWidth: 19, halign: 'right', fontStyle: 'bold' },
      7: { cellWidth: 24, halign: 'right', fontStyle: 'bold' },
    },
    head: [['#', 'Pieza Locker', 'Dobleces', 'Observacion Tecnica', 'Setup Fijo', 'Corrida', 'Total H.', 'Econ. JFY']],
    body: jfyRows,
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === jfyRows.length - 1) {
        data.cell.styles.fillColor = [240, 249, 255];
        data.cell.styles.fontStyle = 'bold';
      }
    },
  });

  y2 = getLastY(doc, y2 + 65) + 4;

  // Table 3: Direct Materials BOM (SIN IGV)
  y2 = drawSection(doc, `3. Lista de Materiales Directos (BOM s/IGV para ${active.qty} Lockers)`, y2);
  const bomRows = [
    ...active.bomLines.map((b) => [
      asciiSafe(b.name),
      asciiSafe(b.unitLabel),
      `${b.qtyLot.toFixed(2)}`,
      fmtPen2(b.unitPriceSinIgvPen),
      fmtPen2(b.subtotalCajaPen),
      fmtPen2(b.almacenSurchargePen),
      fmtPen2(b.subtotalEconPen),
    ]),
    [
      `TOTAL MATERIALES (${active.qty} LOCKERS)`,
      'SIN IGV',
      `${fmtPen2(active.materialsCajaPen / active.qty)}/u`,
      '-',
      fmtPen2(active.materialsCajaPen),
      fmtPen2(active.almacen1SurchargePen),
      fmtPen2(active.materialsEconPen),
    ],
  ];

  autoTable(doc, {
    startY: y2,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 6.3,
      cellPadding: 0.9,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontSize: 6.3 },
    columnStyles: {
      0: { cellWidth: 62, fontStyle: 'bold' },
      1: { cellWidth: 18, halign: 'center' },
      2: { cellWidth: 20, halign: 'right' },
      3: { cellWidth: 22, halign: 'right' },
      4: { cellWidth: 22, halign: 'right' },
      5: { cellWidth: 20, halign: 'right' },
      6: { cellWidth: 22, halign: 'right', fontStyle: 'bold' },
    },
    head: [['Material Directo (s/IGV)', 'Unidad', 'Cant. Lote', 'P. Unit s/IGV', 'Subt. Caja', 'Alm.1 VES', 'Total Econ.']],
    body: bomRows,
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === bomRows.length - 1) {
        data.cell.styles.fillColor = [240, 249, 255];
        data.cell.styles.fontStyle = 'bold';
      }
    },
  });

  drawFooter(doc, 2, totalPages, config.quoteCode);
  return doc;
}

export function downloadLockerCot257Pdf(res: LockerCot257EvaluationResult): {
  filename: string;
  pageCount: number;
} {
  const doc = buildLockerCot257PdfDocument(res);
  const filename = `${res.config.quoteCode}_Lockers_ShopSmart_${res.active.qty}u.pdf`;
  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return { filename, pageCount: doc.getNumberOfPages() };
}
