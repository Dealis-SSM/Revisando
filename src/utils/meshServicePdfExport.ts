import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  MeshServiceEconomicsResult,
  MeshServiceOrderConfig,
} from './meshServiceCostingEngine';

const fmtPen = (n: number): string =>
  `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function exportMeshServiceQuotationPdf(
  config: MeshServiceOrderConfig,
  result: MeshServiceEconomicsResult,
  includeInternalCostSheet: boolean = true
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
  // HOJA 1: COTIZACIÓN COMERCIAL PARA EL CLIENTE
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
  doc.text('Planta Villa El Salvador · Fabricación de Mallas y Jaulas Avícolas', marginX, 16.5);
  doc.text('RUC: 20506910324 · Servicio Especializado de Electrosoldado de Mallas', marginX, 21);

  doc.setTextColor(248, 250, 252);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('COTIZACIÓN DE SERVICIO', pageWidth - marginX, 11.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(186, 230, 253);
  doc.text(`Fecha: ${todayStr}`, pageWidth - marginX, 17, { align: 'right' });
  doc.text(`Moneda: Soles (PEN) · Sin IGV`, pageWidth - marginX, 21.5, { align: 'right' });

  // Bloque datos del cliente
  let y = 33;
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(marginX, y, pageWidth - marginX * 2, 22, 1.5, 1.5, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('CLIENTE:', marginX + 3, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.text(config.clientName || 'Cliente Tercero Avícola', marginX + 22, y + 6);

  doc.setFont('helvetica', 'bold');
  doc.text('RUC:', marginX + 120, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.text(config.clientRuc || 'Por confirmar', marginX + 132, y + 6);

  doc.setFont('helvetica', 'bold');
  doc.text('ATENCIÓN:', marginX + 3, y + 12);
  doc.setFont('helvetica', 'normal');
  doc.text(config.attention || 'Área de Producción / Compras', marginX + 22, y + 12);

  doc.setFont('helvetica', 'bold');
  doc.text('REFERENCIA:', marginX + 3, y + 18);
  doc.setFont('helvetica', 'normal');
  doc.text(config.orderTitle, marginX + 26, y + 18);

  y += 28;

  // Tabla comercial de ítems
  const commercialRows: Array<[string, string, string, string, string]> = [];
  let itemNum = 1;

  if (result.pisos.qty > 0 && config.toggles.tejidoPisos) {
    commercialRows.push([
      String(itemNum++),
      `Servicio de Fabricación / Tejido de Malla de Piso (${result.pisos.dimensionsLabel})\n` +
        `${config.toggles.enderezadoraJorge ? 'Incluye enderezado y corte de rollo.' : 'Con varillas enderezadas y cortadas provistas por el cliente.'}` +
        `${!config.toggles.recorteCizalla && !config.toggles.pulidoFlap ? ' Sin recorte ni pulido lateral.' : ''}` +
        `${config.toggles.doblezPlegadora ? ` Incluye doblez en ${result.bendingSummary.machineName} (${config.bendingBendsPerPiso} baj./piso).` : ' Entrega plana sin doblez.'}` +
        `${result.pisos.deliveredQty > 0 ? ` (${result.pisos.deliveredQty} u entregadas · ${result.pisos.pendingQty} u saldo)` : ''}`,
      `${result.pisos.qty} und`,
      fmtPen(result.pisos.suggestedPriceAtMarginPen),
      fmtPen(result.pisos.suggestedPriceAtMarginPen * result.pisos.qty),
    ]);
  }

  if (result.techos.qty > 0 && config.toggles.tejidoTechos) {
    commercialRows.push([
      String(itemNum++),
      `Servicio de Fabricación / Tejido de Malla de Techo (${result.techos.dimensionsLabel})\n` +
        `${config.toggles.enderezadoraJorge ? 'Incluye enderezado y corte de rollo.' : 'Con varillas enderezadas y cortadas provistas por el cliente.'}` +
        `${!config.toggles.recorteCizalla && !config.toggles.pulidoFlap ? ' Sin recorte ni pulido lateral.' : ''}` +
        `${config.toggles.doblezPlegadora ? ` Incluye doblez en ${result.bendingSummary.machineName} (${config.bendingBendsPerTecho} baj./techo).` : ' Entrega plana sin doblez.'}`,
      `${result.techos.qty} und`,
      fmtPen(result.techos.suggestedPriceAtMarginPen),
      fmtPen(result.techos.suggestedPriceAtMarginPen * result.techos.qty),
    ]);
  }

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Ítem', 'Descripción del Servicio', 'Cantidad', 'P. Unit. (S/)', 'Subtotal (S/)']],
    body: commercialRows,
    theme: 'grid',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [248, 250, 252],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    styles: {
      fontSize: 8.3,
      cellPadding: 3,
      textColor: [15, 23, 42],
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 12 },
      1: { cellWidth: 96 },
      2: { halign: 'right', cellWidth: 22 },
      3: { halign: 'right', cellWidth: 26 },
      4: { halign: 'right', cellWidth: 26, fontStyle: 'bold' },
    },
  });

  // Totales
  const afterTableY = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? y + 40) + 4;
  const totalsX = pageWidth - marginX - 66;
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(totalsX, afterTableY, 66, 22, 1.5, 1.5, 'FD');

  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'normal');
  doc.text('Sub-Total (Sin IGV):', totalsX + 3, afterTableY + 6);
  doc.text(fmtPen(result.totals.totalRevenueSuggestedPen), totalsX + 63, afterTableY + 6, { align: 'right' });

  doc.text('IGV (18%):', totalsX + 3, afterTableY + 12);
  doc.text(fmtPen(result.totals.igvSuggestedPen), totalsX + 63, afterTableY + 12, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('TOTAL CON IGV:', totalsX + 3, afterTableY + 18.5);
  doc.text(fmtPen(result.totals.totalWithIgvSuggestedPen), totalsX + 63, afterTableY + 18.5, { align: 'right' });

  // Alcance incluido y Exclusiones
  let condY = afterTableY + 28;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('1. ALCANCE INCLUIDO EN EL SERVICIO', marginX, condY);
  condY += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  for (const bullet of result.scopeBullets) {
    const wrapped = doc.splitTextToSize(`• ${bullet}`, pageWidth - marginX * 2);
    doc.text(wrapped, marginX + 2, condY);
    condY += wrapped.length * 4 + 1;
  }

  condY += 3;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('2. EXCLUSIONES Y CONDICIONES DE ESTADÍA EN PLANTA', marginX, condY);
  condY += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  for (const ex of result.exclusionBullets) {
    const wrapped = doc.splitTextToSize(`• ${ex}`, pageWidth - marginX * 2);
    doc.text(wrapped, marginX + 2, condY);
    condY += wrapped.length * 4 + 1;
  }

  // Pie comercial
  doc.setDrawColor(226, 232, 240);
  doc.line(marginX, 280, pageWidth - marginX, 280);
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Cía. Estrumetal S.A.C. · Validez de cotización: 15 días calendario · Tiempo estimado de producción: ' +
      `${result.totals.totalWeavingShiftDays.toFixed(1)} jornadas (sin horas extra).`,
    marginX,
    285
  );

  // =========================================================================
  // HOJA 2 (OPCIONAL): SUSTENTO INTERNO DE COSTOS Y ESTRATEGIA DE SUBIDA
  // =========================================================================
  if (includeInternalCostSheet) {
    doc.addPage();
    doc.setFillColor(30, 41, 59);
    doc.rect(0, 0, pageWidth, 20, 'F');
    doc.setTextColor(248, 250, 252);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('SUSTENTO INTERNO DE COSTOS — USO EXCLUSIVO GERENCIA / PLANTA', marginX, 9.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(186, 230, 253);
    doc.text(
      `Horario L-V ${result.weekdayNetHours}h + Sáb ${result.saturdayNetHours}h · Cronometraje Pisos: ${result.floorTiming.totalHoursMeasured} h / ${config.floorTimingSample.unitsProduced} u (${result.floorTiming.unitsPerHour.toFixed(2)} u/h) · Techos: ${config.roofUnitsPerDay} u/día`,
      marginX,
      15.5
    );

    // Tabla de procesos (Caja vs Economico)
    autoTable(doc, {
      startY: 26,
      margin: { left: marginX, right: marginX },
      head: [['Paso', 'Proceso', 'HH', 'Caja Pisos', 'Caja Techos', 'Econ. Pisos', 'Econ. Techos', 'Total Econ.']],
      body: result.processRows.map((row) => [
        row.stepNumber,
        `${row.label}${row.enabled ? '' : ' [OFF]'}`,
        row.hhTotal.toFixed(2),
        fmtPen(row.cajaPisosPen),
        fmtPen(row.cajaTechosPen),
        fmtPen(row.econPisosPen),
        fmtPen(row.econTechosPen),
        fmtPen(row.econTotalPen),
      ]),
      foot: [
        [
          'TOT',
          `TOTAL PEDIDO (${result.totals.totalUnits} mallas)`,
          result.totals.totalLaborHh.toFixed(2),
          fmtPen(result.pisos.totalCajaPen),
          fmtPen(result.techos.totalCajaPen),
          fmtPen(result.pisos.totalEconPen),
          fmtPen(result.techos.totalEconPen),
          fmtPen(result.totals.totalEconPen),
        ],
      ],
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 7.5 },
      footStyles: { fillColor: [226, 232, 240], textColor: [15, 23, 42], fontStyle: 'bold', fontSize: 7.5 },
      styles: { fontSize: 7.4, cellPadding: 2.2 },
      columnStyles: {
        0: { cellWidth: 11, halign: 'center' },
        1: { cellWidth: 53 },
        2: { halign: 'right', cellWidth: 14 },
        3: { halign: 'right', cellWidth: 20 },
        4: { halign: 'right', cellWidth: 20 },
        5: { halign: 'right', cellWidth: 20 },
        6: { halign: 'right', cellWidth: 20 },
        7: { halign: 'right', cellWidth: 24, fontStyle: 'bold' },
      },
    });

    const y2 = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 120) + 7;

    // Comparativa contra Tarifa Actual
    autoTable(doc, {
      startY: y2,
      margin: { left: marginX, right: marginX },
      head: [
        [
          'Modelo',
          'Cant.',
          'Caja / u',
          'Econ. / u',
          'Tarifa Actual',
          'Mg Econ. Actual',
          `Sugerido (${Math.round(config.targetMarginPct * 100)}%)`,
          'Subida %',
        ],
      ],
      body: [result.pisos, result.techos].map((m) => [
        `${m.label} (${m.dimensionsLabel})`,
        String(m.qty),
        fmtPen(m.unitCajaPen),
        fmtPen(m.unitEconPen),
        fmtPen(m.currentTariffPen),
        `${m.actualMarginEconAtCurrentPct.toFixed(1)}%`,
        fmtPen(m.suggestedPriceAtMarginPen),
        `${m.increasePctNeeded >= 0 ? '+' : ''}${m.increasePctNeeded.toFixed(1)}%`,
      ]),
      theme: 'grid',
      headStyles: { fillColor: [2, 132, 199], textColor: [255, 255, 255], fontSize: 7.8 },
      styles: { fontSize: 7.8, cellPadding: 2.5 },
      columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right' },
        3: { halign: 'right' },
        4: { halign: 'right' },
        5: { halign: 'right' },
        6: { halign: 'right', fontStyle: 'bold' },
        7: { halign: 'right', fontStyle: 'bold' },
      },
    });

    const y3 = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 180) + 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text('ARGUMENTARIO COMERCIAL PARA JUSTIFICAR ACTUALIZACIÓN DE TARIFA', marginX, y3);
    let argY = y3 + 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    for (const arg of result.negotiationArguments) {
      const wrapped = doc.splitTextToSize(`• ${arg}`, pageWidth - marginX * 2);
      doc.text(wrapped, marginX + 2, argY);
      argY += wrapped.length * 4 + 1.5;
    }
  }

  const slug = `${config.pisosQty}p-${config.techosQty}t`;
  doc.save(`Cotizacion_Servicio_Mallas_${slug}.pdf`);
}
