import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  fmtPen0,
  fmtPen2,
  PoultryMeshEvaluationResult,
} from './poultryMeshServiceEngine';

function asciiSafe(text: string): string {
  return text
    .replace(/—/g, '-')
    .replace(/–/g, '-')
    .replace(/→/g, '->')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/≈/g, '~')
    .replace(/²/g, '2')
    .replace(/×/g, 'x');
}

function drawBanner(
  doc: jsPDF,
  pageNumber: number,
  totalPages: number,
  title: string,
  subtitle: string
): number {
  const pageW = doc.internal.pageSize.getWidth();
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 24, 'F');
  doc.setFillColor(13, 148, 136);
  doc.rect(0, 24, pageW, 1.5, 'F');

  const maxLeftWidth = pageW - 62;
  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.text('CIA. ESTRUMETAL S.A.C.  |  LINEA DE MALLAS AVICOLAS (PONEDORAS & LEVANTE)', 12, 7.5);

  doc.setTextColor(255, 255, 255);
  let titleSize = 11.2;
  doc.setFontSize(titleSize);
  const safeTitle = asciiSafe(title);
  while (titleSize > 8.4 && doc.getTextWidth(safeTitle) > maxLeftWidth) {
    titleSize -= 0.3;
    doc.setFontSize(titleSize);
  }
  doc.text(safeTitle, 12, 14.5);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  let subSize = 7.4;
  doc.setFontSize(subSize);
  const safeSub = asciiSafe(subtitle);
  while (subSize > 6.2 && doc.getTextWidth(safeSub) > maxLeftWidth) {
    subSize -= 0.2;
    doc.setFontSize(subSize);
  }
  doc.text(safeSub, 12, 20.5);

  doc.setTextColor(226, 232, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(`HOJA ${pageNumber} DE ${totalPages}`, pageW - 12, 9.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text('Planta VES · 1,403.86 m2', pageW - 12, 14.5, { align: 'right' });
  doc.text('ESTUDIO DE COSTEO & TARIFA', pageW - 12, 19.5, { align: 'right' });

  return 29;
}

function drawSection(doc: jsPDF, label: string, y: number): number {
  doc.setFillColor(13, 148, 136);
  doc.rect(12, y - 3.1, 2.2, 4.1, 'F');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.text(asciiSafe(label), 16, y);
  return y + 2.5;
}

function drawFooter(doc: jsPDF, pageNumber: number, totalPages: number): void {
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.line(12, pageH - 10, pageW - 12, pageH - 10);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Cia. Estrumetal S.A.C. - Costeo Real de Maquila de Mallas Avicolas (Pisos y Techos) · Base Economica VES',
    12,
    pageH - 6
  );
  doc.text(`Pagina ${pageNumber} de ${totalPages}`, pageW - 12, pageH - 6, { align: 'right' });
}

function getLastY(doc: jsPDF, fallback: number): number {
  const lastTable = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
  return lastTable?.finalY ?? fallback;
}

export function buildPoultryMeshPdfDocument(res: PoultryMeshEvaluationResult): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const totalPages = 2;
  const pageW = doc.internal.pageSize.getWidth();
  const { config, pisos, techos, totals, tiers, chronometer, rates } = res;

  // ============================================================================
  // HOJA 1: RESUMEN EJECUTIVO, TARIFAS RECOMENDADAS Y FLUJO COMERCIAL
  // ============================================================================
  let y = drawBanner(
    doc,
    1,
    totalPages,
    `COTIZACION & MARGENES: SERVICIO DE MALLAS AVICOLAS (${pisos.qty} PISOS + ${techos.qty} TECHOS)`,
    `Cliente: ${config.clientName} · Operario: ${rates.operarioActivoNombre} · Sup.: Jorge Torres`
  );

  // 4 Top KPI Boxes
  const kpiCards = [
    {
      title: 'PISO 1.20x2.40m (RECOM.)',
      val: `${fmtPen2(pisos.recommendedUnitNoIgv)} /u`,
      sub: `Caja: ${fmtPen2(pisos.unitCajaPen)} | Econ: ${fmtPen2(pisos.unitEconPen)}`,
      highlight: true,
    },
    {
      title: 'TECHO 0.84x2.40m (RECOM.)',
      val: `${fmtPen2(techos.recommendedUnitNoIgv)} /u`,
      sub: `Caja: ${fmtPen2(techos.unitCajaPen)} | Econ: ${fmtPen2(techos.unitEconPen)}`,
      highlight: true,
    },
    {
      title: `TOTAL PEDIDO (${totals.totalUnits} u)`,
      val: fmtPen2(totals.recommendedSubtotalNoIgv),
      sub: `Con IGV: ${fmtPen2(totals.recommendedTotalWithIgv)}`,
      highlight: false,
    },
    {
      title: 'GANANCIA NETA ECONOMICA',
      val: `${fmtPen0(totals.recommendedProfitEconPen)} (${totals.recommendedProfitEconPct.toFixed(1)}%)`,
      sub: `Caja: ${fmtPen0(totals.recommendedProfitCajaPen)} (${totals.recommendedProfitCajaPct.toFixed(1)}%)`,
      highlight: false,
    },
  ];
  const gap = 3;
  const cardW = (pageW - 24 - gap * 3) / 4;
  kpiCards.forEach((k, idx) => {
    const x = 12 + idx * (cardW + gap);
    doc.setFillColor(k.highlight ? 240 : 248, k.highlight ? 253 : 250, k.highlight ? 250 : 252);
    doc.setDrawColor(k.highlight ? 13 : 203, k.highlight ? 148 : 213, k.highlight ? 136 : 225);
    doc.setLineWidth(k.highlight ? 0.45 : 0.25);
    doc.roundedRect(x, y, cardW, 19, 1.3, 1.3, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(71, 85, 105);
    doc.text(k.title, x + 2, y + 4.5);

    doc.setFontSize(9.5);
    doc.setTextColor(k.highlight ? 15 : 15, k.highlight ? 118 : 23, k.highlight ? 110 : 42);
    doc.text(k.val, x + 2, y + 11.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(100, 116, 139);
    doc.text(k.sub, x + 2, y + 16.2);
  });
  y += 23.5;

  // Table 1: Commercial Quotation Breakdown (Pisos + Techos + Partial Delivery)
  y = drawSection(doc, '1. Cuadro Comercial Recomendado (Pisos + Techos · Sin Material del Cliente)', y);
  autoTable(doc, {
    startY: y,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.2,
      cellPadding: 1.6,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 7.0, halign: 'center' },
    columnStyles: {
      0: { cellWidth: 52, fontStyle: 'bold' },
      1: { cellWidth: 14, halign: 'center' },
      2: { cellWidth: 22, halign: 'right' },
      3: { cellWidth: 22, halign: 'right' },
      4: { cellWidth: 24, halign: 'right', fontStyle: 'bold' },
      5: { cellWidth: 26, halign: 'right', fontStyle: 'bold' },
      6: { cellWidth: 26, halign: 'right' },
    },
    head: [[
      'Servicio / Modelo',
      'Cant.',
      'Costo Caja/u',
      'Costo Econ/u',
      'P. Unit s/IGV',
      'Total s/IGV',
      'Total c/IGV',
    ]],
    body: [
      [
        asciiSafe(`${pisos.label} (${pisos.dimensionsLabel})\n${pisos.deliveredQty} retirados + ${pisos.pendingQty} pendientes`),
        `${pisos.qty}`,
        fmtPen2(pisos.unitCajaPen),
        fmtPen2(pisos.unitEconPen),
        fmtPen2(pisos.recommendedUnitNoIgv),
        fmtPen2(pisos.recommendedTotalNoIgv),
        fmtPen2(pisos.recommendedTotalWithIgv),
      ],
      [
        asciiSafe(`${techos.label} (${techos.dimensionsLabel})\nRitmo: ${techos.ratePerDay.toFixed(0)} u/dia (${techos.weavingDays.toFixed(1)} dias)`),
        `${techos.qty}`,
        fmtPen2(techos.unitCajaPen),
        fmtPen2(techos.unitEconPen),
        fmtPen2(techos.recommendedUnitNoIgv),
        fmtPen2(techos.recommendedTotalNoIgv),
        fmtPen2(techos.recommendedTotalWithIgv),
      ],
      [
        asciiSafe(`TOTAL SERVICIO (${totals.totalWeavingDays.toFixed(1)} dias tejido) | Detraccion 12%: S/ ${totals.detraccion12Pen.toLocaleString('en-US')}`),
        `${totals.totalUnits}`,
        fmtPen2(totals.totalCajaPen / Math.max(1, totals.totalUnits)),
        fmtPen2(totals.totalEconPen / Math.max(1, totals.totalUnits)),
        'SUBTOTAL:',
        fmtPen2(totals.recommendedSubtotalNoIgv),
        fmtPen2(totals.recommendedTotalWithIgv),
      ],
    ],
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === 2) {
        data.cell.styles.fillColor = [240, 253, 250];
        data.cell.styles.fontStyle = 'bold';
      }
    },
  });

  y = getLastY(doc, y + 36) + 5;

  // Table 2: 3 Strategic Pricing Tiers
  y = drawSection(doc, '2. Matriz Estrategica de Tarifas (Por Que Conviene Subir el Precio de Maquila)', y);
  autoTable(doc, {
    startY: y,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.1,
      cellPadding: 1.5,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontSize: 6.9, halign: 'center' },
    columnStyles: {
      0: { cellWidth: 50, fontStyle: 'bold' },
      1: { cellWidth: 19, halign: 'right' },
      2: { cellWidth: 19, halign: 'right' },
      3: { cellWidth: 23, halign: 'right', fontStyle: 'bold' },
      4: { cellWidth: 23, halign: 'right' },
      5: { cellWidth: 26, halign: 'right' },
      6: { cellWidth: 26, halign: 'right', fontStyle: 'bold' },
    },
    head: [[
      'Nivel de Tarifa',
      'Piso s/IGV',
      'Techo s/IGV',
      'Venta s/IGV',
      'Total c/IGV',
      'Ganancia Caja',
      'Gan. Economica',
    ]],
    body: [
      ...tiers.map((t) => [
        asciiSafe(`${t.name}\n${t.subtitle}`),
        fmtPen2(t.pisoUnitNoIgv),
        fmtPen2(t.techoUnitNoIgv),
        fmtPen2(t.subtotalNoIgv),
        fmtPen2(t.totalWithIgv),
        `${fmtPen0(t.profitCajaPen)} (${t.profitCajaPct.toFixed(1)}%)`,
        `${fmtPen0(t.profitEconPen)} (${t.profitEconPct.toFixed(1)}%)`,
      ]),
      [
        asciiSafe(`REF. PRECIO ANTERIOR / BAJO\nSi no subes tarifa (S/ ${config.precioActualClientePisoPen.toFixed(2)} piso / S/ ${config.precioActualClienteTechoPen.toFixed(2)} techo)`),
        fmtPen2(config.precioActualClientePisoPen),
        fmtPen2(config.precioActualClienteTechoPen),
        fmtPen2(totals.legacySubtotalNoIgv),
        fmtPen2(totals.legacySubtotalNoIgv * 1.18),
        `${fmtPen0(totals.legacySubtotalNoIgv - totals.totalCajaPen)}`,
        `${fmtPen0(totals.legacyProfitEconPen)} (${totals.legacyProfitEconPct.toFixed(1)}%)`,
      ],
    ],
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === 1) {
        data.cell.styles.fillColor = [240, 253, 250];
        if (data.column.index === 6) data.cell.styles.textColor = [15, 118, 110];
      }
      if (data.section === 'body' && data.row.index === 3) {
        data.cell.styles.fillColor = [254, 243, 199];
        data.cell.styles.textColor = [146, 64, 14];
      }
    },
  });

  y = getLastY(doc, y + 48) + 5;

  // Table 3: Billing Split (250 already delivered vs remaining) + Chronometer Proof
  y = drawSection(doc, '3. Liquidacion por Entregas y Cronometro Real Medido en Planta', y);
  autoTable(doc, {
    startY: y,
    margin: { left: 12, right: 12 },
    theme: 'striped',
    styles: { font: 'helvetica', fontSize: 7.1, cellPadding: 1.5, textColor: [30, 41, 59] },
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontSize: 6.9 },
    columnStyles: {
      0: { cellWidth: 46, fontStyle: 'bold' },
      1: { cellWidth: 47 },
      2: { cellWidth: 46, fontStyle: 'bold' },
      3: { cellWidth: 47 },
    },
    head: [['Hito / Medicion Real', 'Detalle', 'Hito / Medicion Real', 'Detalle']],
    body: [
      [
        'Lote 1 Ya Retirado',
        `${pisos.deliveredQty} pisos -> ${fmtPen2(totals.entregadoSubtotalNoIgv)} s/IGV (${fmtPen2(totals.entregadoTotalWithIgv)} c/IGV)`,
        'Cronometro Pisos (250 u)',
        `Jue ${config.pisosMuestraJuevesH}h + Vie ${config.pisosMuestraViernesH}h + Sab ${config.pisosMuestraSabadoH}h + Lun ${config.pisosMuestraLunesH}h = ${chronometer.measuredHours}h`,
      ],
      [
        'Saldo Pendiente de Entrega',
        `${pisos.pendingQty} pisos + ${techos.qty} techos -> ${fmtPen2(totals.pendienteSubtotalNoIgv)} s/IGV (${fmtPen2(totals.pendienteTotalWithIgv)} c/IGV)`,
        'Rendimiento Real Medido',
        `Pisos: ${chronometer.pisosPerDay.toFixed(1)}/dia (${chronometer.minutesPerPiso.toFixed(1)} min/u) | Techos: ${techos.ratePerDay.toFixed(0)}/dia (${chronometer.minutesPerTecho.toFixed(1)} min/u)`,
      ],
      [
        'Carga Total de Planta',
        `${totals.totalWeavingHours.toFixed(1)} h tejido (${totals.totalWeavingDays.toFixed(1)} dias) + ${totals.totalSupervisionHh.toFixed(1)} h Jorge`,
        'Barras Cobre + Baja Efic.',
        `Cu 20x2.5x2.5cm (${rates.pesoBarraCobreKg} kg/u) | ${config.tejedoraPisosKw} kW pisos / ${config.tejedoraTechosKw} kW techos`,
      ],
    ],
  });

  y = getLastY(doc, y + 32) + 5;

  // Box 4: Commercial Clauses
  y = drawSection(doc, '4. Condiciones Comerciales, Estadia en Planta y Detraccion SUNAT', y);
  const remH = Math.max(30, doc.internal.pageSize.getHeight() - 13 - y);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.22);
  doc.roundedRect(12, y, pageW - 24, remH, 1.3, 1.3, 'FD');

  let cy = y + 4.2;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(30, 41, 59);
  for (const clause of res.commercialClauses) {
    const lines = doc.splitTextToSize(`- ${asciiSafe(clause)}`, pageW - 29);
    if (cy + lines.length * 3.05 > y + remH - 1.5) break;
    doc.text(lines, 14.5, cy);
    cy += lines.length * 3.05 + 1.0;
  }

  drawFooter(doc, 1, totalPages);

  // ============================================================================
  // HOJA 2: AUDITORIA PROCESO POR PROCESO (PISOS VS TECHOS · CAJA VS ECONOMICO)
  // ============================================================================
  doc.addPage('a4', 'portrait');
  let y2 = drawBanner(
    doc,
    2,
    totalPages,
    'AUDITORIA TECNICA POR PROCESO: PISOS (1.20x2.40m) Y TECHOS (0.84x2.40m)',
    'Desglose al detalle de HH, maquinas hechizas 2011, energia, cobre, descarga/carga y estadia VES'
  );

  const renderStageTable = (model: typeof pisos, sectionTitle: string, startY: number): number => {
    const sy = drawSection(doc, sectionTitle, startY);
    autoTable(doc, {
      startY: sy,
      margin: { left: 12, right: 12 },
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 6.4,
        cellPadding: 0.95,
        textColor: [30, 41, 59],
        lineColor: [203, 213, 225],
        lineWidth: 0.2,
      },
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 6.5 },
      columnStyles: {
        0: { cellWidth: 48, fontStyle: 'bold' },
        1: { cellWidth: 56 },
        2: { cellWidth: 16, halign: 'center' },
        3: { cellWidth: 16, halign: 'right' },
        4: { cellWidth: 24, halign: 'right' },
        5: { cellWidth: 26, halign: 'right', fontStyle: 'bold' },
      },
      head: [['Etapa del Proceso', 'Responsable / Base de Calculo', 'Estado', 'Horas', 'Costo Caja', 'Costo Econ. VES']],
      body: [
        ...model.stages.map((s) => [
          asciiSafe(s.stage),
          asciiSafe(`${s.responsible}\n${s.note}`),
          s.active ? 'INCLUIDO' : 'EXCLUIDO',
          s.hours > 0 ? `${s.hours.toFixed(2)} h` : '-',
          fmtPen2(s.cajaPen),
          fmtPen2(s.econPen),
        ]),
        [
          `TOTAL ${model.key.toUpperCase()} (${model.qty} u)`,
          `Unitario Caja: ${fmtPen2(model.unitCajaPen)}/u  |  Unitario Economico VES: ${fmtPen2(model.unitEconPen)}/u  |  Sugerido: ${fmtPen2(model.recommendedUnitNoIgv)}/u`,
          `${model.qty} u`,
          `${model.directLaborHoursTotal.toFixed(1)} HH`,
          fmtPen2(model.totalCajaPen),
          fmtPen2(model.totalEconPen),
        ],
      ],
      didParseCell: (data) => {
        if (data.section === 'body') {
          if (data.row.index === model.stages.length) {
            data.cell.styles.fillColor = [240, 253, 250];
            data.cell.styles.fontStyle = 'bold';
          } else if (data.row.raw && Array.isArray(data.row.raw) && data.row.raw[2] === 'EXCLUIDO') {
            data.cell.styles.fillColor = [248, 250, 252];
            data.cell.styles.textColor = [148, 163, 184];
          }
        }
      },
    });
    return getLastY(doc, sy + 95);
  };

  y2 = renderStageTable(
    pisos,
    `1. Desglose al Detalle: Mallas de Piso (${pisos.qty} u · ${pisos.dimensionsLabel})`,
    y2
  );
  y2 += 3.5;

  y2 = renderStageTable(
    techos,
    `2. Desglose al Detalle: Mallas de Techo (${techos.qty} u · ${techos.dimensionsLabel})`,
    y2
  );

  drawFooter(doc, 2, totalPages);
  return doc;
}

export function downloadPoultryMeshPdf(res: PoultryMeshEvaluationResult): {
  filename: string;
  pageCount: number;
} {
  const doc = buildPoultryMeshPdfDocument(res);
  const filename = `Costeo_Mallas_Avicolas_${res.pisos.qty}Pisos_${res.techos.qty}Techos.pdf`;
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
