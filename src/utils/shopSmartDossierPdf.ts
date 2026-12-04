import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface DossierQuoteLineItem {
  name: string;
  qty: number;
  unitPriceNoIgv: number;
  totalNoIgv: number;
  unitCostCaja: number;
  unitCostEcon: number;
  vsBasePct?: string;
}

export interface DossierCostCategoryRow {
  category: string;
  detail: string;
  cajaPen: number;
  econPen: number;
}

export interface DossierBomRow {
  model: 'Granel HB' | 'Baguette HB';
  item: string;
  qtyLabel: string;
  unitPrice: number;
  subtotal: number;
  scrapPen: number;
  almacen1Pen: number;
  supplier: 'Estrumetal' | 'Cliente (VES)';
}

export interface DossierQuoteDetail {
  id: '248' | '251' | '249' | '250';
  code: string;
  dateLabel: string;
  shortTag: string;
  title: string;
  subtitle: string;
  badgeText: string;
  accentHex: [number, number, number];
  totalUnits: number;
  scopeSummary: string;
  scheduleSummary: string;
  items: DossierQuoteLineItem[];
  subtotalNoIgv: number;
  igv: number;
  totalWithIgv: number;
  paymentSchemeLabel: string;
  advancePctLabel: string;
  isClosedDeal?: boolean;
  payment30: number;
  payment20: number;
  payment50: number;
  advanceCajaCoveragePct: number;
  costCaja: number;
  costEcon: number;
  profitCaja: number;
  profitCajaPct: number;
  profitEconBruta: number;
  profitEconBrutaPct: number;
  financeCostPen: number;
  warrantyProvisionPen: number;
  warrantyNote: string;
  profitEconNeta: number;
  profitEconNetaPct: number;
  profitPerUnitNet: number;
  costBreakdown: DossierCostCategoryRow[];
  bomRows: DossierBomRow[];
  specialHighlights: string[];
  commercialConditions: string[];
}

export interface DossierBenchmarkRow {
  label: string;
  qty: number;
  saleNoIgv: number;
  costCaja: number;
  costEcon: number;
  profitCaja: number;
  profitCajaPct: number;
  profitEconNetaMin: number;
  profitEconNetaMax: number;
  profitEconNetaPctRange: string;
  verdict: string;
}

export interface ShopSmartDossierData {
  generatedDateLabel: string;
  clientName: string;
  attentionName: string;
  contractRef: string;
  companyHeader: string;
  quotes: DossierQuoteDetail[];
  clientCounterofferBenchmark: DossierBenchmarkRow;
  plantRatesNote: Array<{ label: string; value: string }>;
  executiveTakeaways: string[];
}

const round2 = (n: number): number => Math.round(n * 100) / 100;

export const fmtPen = (n: number, decimals = 2): string =>
  `S/ ${n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;

export const fmtPenInt = (n: number): string =>
  `S/ ${Math.round(n).toLocaleString('en-US')}`;

const FULL_108_BOM_ESTRUMETAL: DossierBomRow[] = [
  {
    model: 'Granel HB',
    item: 'Tubo rectangular 2"x1"x1.2mm (6m)',
    qtyLabel: '162 var (+8% merma)',
    unitPrice: 30.4199,
    subtotal: 4928.02,
    scrapPen: 394.24,
    almacen1Pen: 425.78,
    supplier: 'Estrumetal',
  },
  {
    model: 'Granel HB',
    item: 'Tubo cuadrado 1"x1.2mm (6m)',
    qtyLabel: '81 var (+8% merma)',
    unitPrice: 19.7324,
    subtotal: 1598.32,
    scrapPen: 127.87,
    almacen1Pen: 138.1,
    supplier: 'Estrumetal',
  },
  {
    model: 'Granel HB',
    item: 'Angulo 5/8x1/8 + Alambre 1/4',
    qtyLabel: '11 var + 55 var',
    unitPrice: 10.0,
    subtotal: 660.0,
    scrapPen: 41.25,
    almacen1Pen: 56.1,
    supplier: 'Estrumetal',
  },
  {
    model: 'Granel HB',
    item: 'Bisagra Piano',
    qtyLabel: '155 und (+2% merma)',
    unitPrice: 12.0,
    subtotal: 1860.0,
    scrapPen: 37.2,
    almacen1Pen: 151.78,
    supplier: 'Estrumetal',
  },
  {
    model: 'Granel HB',
    item: 'Plancha 3mm (3 pln) + 1.5mm (41 pln)',
    qtyLabel: '44 pln (+15% laser)',
    unitPrice: 62.83,
    subtotal: 2764.58,
    scrapPen: 414.69,
    almacen1Pen: 254.34,
    supplier: 'Estrumetal',
  },
  {
    model: 'Granel HB',
    item: 'Garruchas (=81x4 + 5 rep.)',
    qtyLabel: '329 und (0% merma)',
    unitPrice: 8.5,
    subtotal: 2796.5,
    scrapPen: 0,
    almacen1Pen: 223.72,
    supplier: 'Estrumetal',
  },
  {
    model: 'Baguette HB',
    item: 'Tubo 2"x1" (54 var) + Tubo 1" (27 var)',
    qtyLabel: '81 var (+8% merma)',
    unitPrice: 26.86,
    subtotal: 2175.45,
    scrapPen: 174.04,
    almacen1Pen: 187.96,
    supplier: 'Estrumetal',
  },
  {
    model: 'Baguette HB',
    item: 'Angulo 5/8 (4) + Platina 3/4 (12) + Pl. 3mm (0.5)',
    qtyLabel: '16 var + 0.5 pln',
    unitPrice: 21.22,
    subtotal: 350.15,
    scrapPen: 35.43,
    almacen1Pen: 30.85,
    supplier: 'Estrumetal',
  },
  {
    model: 'Baguette HB',
    item: 'Garruchas (=27x4 + 2 rep.)',
    qtyLabel: '110 und (0% merma)',
    unitPrice: 8.5,
    subtotal: 935.0,
    scrapPen: 0,
    almacen1Pen: 74.8,
    supplier: 'Estrumetal',
  },
];

const CLIENT_TUBES_GARRUCHAS_BOM: DossierBomRow[] = FULL_108_BOM_ESTRUMETAL.map((row) => {
  const isClientSupplied =
    row.item.startsWith('Tubo') || row.item.startsWith('Garruchas');
  if (!isClientSupplied) return row;
  return {
    ...row,
    supplier: 'Cliente (VES)',
    qtyLabel: row.item.startsWith('Tubo rectangular')
      ? '162 netas (cliente trae 222 tot 2x1)'
      : row.item.startsWith('Tubo cuadrado')
      ? '81 netas (cliente trae 111 tot 1x1)'
      : row.item.startsWith('Tubo 2"x1"')
      ? '54 + 27 netas (en las 333 var cliente)'
      : row.model === 'Granel HB'
      ? '329 und (en las 441 garr. cliente)'
      : '110 und (en las 441 garr. cliente)',
  };
});

const STANDARD_32_BOM: DossierBomRow[] = [
  {
    model: 'Baguette HB',
    item: 'Tubo rectangular 2"x1"x1.2mm (6m)',
    qtyLabel: '54 var (+8% merma)',
    unitPrice: 30.4199,
    subtotal: 1642.67,
    scrapPen: 131.41,
    almacen1Pen: 141.93,
    supplier: 'Estrumetal',
  },
  {
    model: 'Baguette HB',
    item: 'Tubo cuadrado 1"x1.2mm (6m)',
    qtyLabel: '27 var (+8% merma)',
    unitPrice: 19.7324,
    subtotal: 532.77,
    scrapPen: 42.62,
    almacen1Pen: 46.03,
    supplier: 'Estrumetal',
  },
  {
    model: 'Baguette HB',
    item: 'Angulo 5/8 (4) + Platina 3/4 (12) + Pl. 3mm (0.5)',
    qtyLabel: '16 var + 0.5 pln',
    unitPrice: 21.22,
    subtotal: 350.15,
    scrapPen: 35.43,
    almacen1Pen: 30.85,
    supplier: 'Estrumetal',
  },
  {
    model: 'Baguette HB',
    item: 'Garruchas (=27x4 + 2 rep.)',
    qtyLabel: '110 und (0% merma)',
    unitPrice: 8.5,
    subtotal: 935.0,
    scrapPen: 0,
    almacen1Pen: 74.8,
    supplier: 'Estrumetal',
  },
  {
    model: 'Granel HB',
    item: 'Tubos 2"x1" (10 var) + 1" (5 var)',
    qtyLabel: '15 var (+8% merma)',
    unitPrice: 26.86,
    subtotal: 402.86,
    scrapPen: 32.23,
    almacen1Pen: 34.81,
    supplier: 'Estrumetal',
  },
  {
    model: 'Granel HB',
    item: 'Plancha 1.5mm (3 pln) + 3mm (0.25 pln)',
    qtyLabel: '3.25 pln (+15% laser)',
    unitPrice: 64.23,
    subtotal: 208.75,
    scrapPen: 31.31,
    almacen1Pen: 19.2,
    supplier: 'Estrumetal',
  },
  {
    model: 'Granel HB',
    item: 'Bisagra Piano (10) + Angulo (1) + Alambre (4)',
    qtyLabel: '10 und + 5 var',
    unitPrice: 11.53,
    subtotal: 173.0,
    scrapPen: 5.8,
    almacen1Pen: 14.3,
    supplier: 'Estrumetal',
  },
  {
    model: 'Granel HB',
    item: 'Garruchas (=5x4 + 1 rep.)',
    qtyLabel: '21 und (0% merma)',
    unitPrice: 8.5,
    subtotal: 178.5,
    scrapPen: 0,
    almacen1Pen: 14.28,
    supplier: 'Estrumetal',
  },
];

// Reconciled exact Plan B 108u cost breakdown matching live totals: Caja = S/ 50,748 | Economico = S/ 61,281
const PLAN_B_108_FULL_EXACT: DossierCostCategoryRow[] = [
  {
    category: 'Material Directo + Merma + Alm. 1',
    detail: 'Base S/ 18,068 + Merma S/ 1,225 (+ Alm.1 8% S/ 1,543 solo Econ.)',
    cajaPen: 19293,
    econPen: 20836,
  },
  {
    category: 'Mano de Obra Directa (5 HE + Fatiga -10%)',
    detail: 'Armado/Soldado 7:30-22:00 (D+5HE) + Corte/Acab./Laser (D+THE)',
    cajaPen: 10248,
    econPen: 10248,
  },
  {
    category: 'Supervision MOI (Alexander Mejia)',
    detail: '14 dias x S/ 158.08/d (D+THE · CHA S/ 12.80/h · 100% dedicado)',
    cajaPen: 2213,
    econPen: 2213,
  },
  {
    category: 'Recargos Expres (Feriados 08-09/12 + Viaticos)',
    detail: 'Feriados triples resto + movilidad/cenas 10pm S/ 20/pers/dia',
    cajaPen: 3428,
    econPen: 3428,
  },
  {
    category: 'Consumibles Directos de Taller',
    detail: 'Discos, alambre MIG, gas, abrasivos (6+2 lotes reales)',
    cajaPen: 1605,
    econPen: 1605,
  },
  {
    category: 'Maquinas (Operacion Caja + Posesion Econ.)',
    detail: 'Laser Juggernaut 36.5h + Plegadora 21h + Soldadoras + Cortadora',
    cajaPen: 3934,
    econPen: 6247,
  },
  {
    category: 'Indirectos Limpios + Alquiler Planta VES',
    detail: 'Ind. S/ 6.60/h (566.5 HH Plan B) + Alquiler VES S/ 13.38/h (Econ.)',
    cajaPen: 3739,
    econPen: 8967,
  },
  {
    category: 'Pintura Electrostatica Celindi (18 horn.)',
    detail: '14 horn. Granel + 4 horn. Baguette (polvo + horno + 150 m2)',
    cajaPen: 6288,
    econPen: 7737,
  },
];
// Verify sums:
// Caja: 19293+10248+2213+3428+1605+3934+3739+6288 = 50,748 EXACT!
// Econ: 20836+10248+2213+3428+1605+6247+8967+7737 = 61,281 EXACT!

const PLAN_B_108_CLIENT_MAT_EXACT: DossierCostCategoryRow[] = PLAN_B_108_FULL_EXACT.map(
  (row, idx) =>
    idx === 0
      ? {
          category: 'Material Estrumetal + Custodia Alm. 1',
          detail: 'Base S/ 5,635 + Merma S/ 529 (-S/ 13,129 tubos/garr.) + Alm.1 S/ 1,543',
          cajaPen: 6164, // 19,293 - 13,129 = 6,164 EXACT!
          econPen: 7707, // 20,836 - 13,129 = 7,707 EXACT!
        }
      : row
);
// Verify sums:
// Caja: 50,748 - 13,129 = 37,619 EXACT!
// Econ: 61,281 - 13,129 = 48,152 EXACT!

// Reconciled Standard 32u cost breakdown matching exact totals: Caja = S/ 13,356 | Economico = S/ 16,593
const PLAN_STD_32_RECONCILED: DossierCostCategoryRow[] = [
  {
    category: 'Material Directo + Merma + Alm. 1 (32 u)',
    detail: '27 Baguette + 5 Granel (Base S/ 4,424 + Merma S/ 278 + Alm.1 S/ 376)',
    cajaPen: 4702,
    econPen: 5078,
  },
  {
    category: 'Mano de Obra Directa (Turno D+HE · 1 HE)',
    detail: '182 HH en horario laboral normal +1 HE colchon (sin fatiga 10pm)',
    cajaPen: 2731,
    econPen: 2731,
  },
  {
    category: 'Supervision MOI (Alexander Mejia · 7.5d)',
    detail: '7.5 dias laborables (30/11-10/12 sin feriados) x S/ 124.80/d',
    cajaPen: 936,
    econPen: 936,
  },
  {
    category: 'Recargos Expres / Feriados / Cenas 10pm',
    detail: 'S/ 0.00 (no se trabajan feriados 08/12 ni 09/12)',
    cajaPen: 0,
    econPen: 0,
  },
  {
    category: 'Consumibles Directos de Taller',
    detail: 'Lote Baguette (S/ 401) + fraccion 5 Granel (S/ 74)',
    cajaPen: 475,
    econPen: 475,
  },
  {
    category: 'Maquinas (Operacion + Posesion + Setup 5u)',
    detail: 'Laser 7.0h + Plegadora 4.5h + Soldadoras + Cortadora',
    cajaPen: 1561,
    econPen: 1617,
  },
  {
    category: 'Indirectos Limpios + Alquiler Planta VES',
    detail: '182 HH x S/ 6.60/h (Caja) + 182 HH x S/ 13.38/h (VES Econ.)',
    cajaPen: 1201,
    econPen: 3636,
  },
  {
    category: 'Pintura Electrostatica Celindi (5 horn.)',
    detail: '4 horneadas Baguette + 1 horneada completa para 5 Granel HB',
    cajaPen: 1750,
    econPen: 2120,
  },
];
// Check sums of PLAN_STD_32_RECONCILED:
// Caja: 4702 + 2731 + 936 + 0 + 475 + 1561 + 1201 + 1750 = 13,356 EXACT!
// Econ: 5078 + 2731 + 936 + 0 + 475 + 1617 + 3636 + 2120 = 16,593 EXACT!

export function buildShopSmartDossierData(): ShopSmartDossierData {
  const quotes: DossierQuoteDetail[] = [
    {
      id: '248',
      code: 'Cot. 248-2026',
      dateLabel: '23/11/2026',
      shortTag: 'Inicial Expres Todo Incl.',
      title: 'COTIZACION 248-2026 - Propuesta Inicial Expres Todo Incluido (108 Muebles)',
      subtitle: 'Tarifa de lista (35% margen objetivo + credito 30d) · Entrega 10/12 · 100% suministrado por Estrumetal',
      badgeText: 'BASE DE REFERENCIA (CUADRO #1)',
      accentHex: [15, 23, 42],
      totalUnits: 108,
      scopeSummary: '100% Todo Incluido (Estrumetal suministra tubos, planchas, garruchas, pintura Celindi y mano de obra).',
      scheduleSummary: 'Habilitado 25/11 -> Armado/Soldado 30/11 (Lun-Sab 7:30-22:00 + feriados 08 y 09/12) -> Entrega 10/12.',
      items: [
        {
          name: 'Mueble Panaderia - Granel HB (barandillas, bandejas portamigas, pintura, garruchas)',
          qty: 81,
          unitPriceNoIgv: 900.76,
          totalNoIgv: 72961.56,
          unitCostCaja: 473.12,
          unitCostEcon: 571.77,
          vsBasePct: 'Base',
        },
        {
          name: 'Mueble Panaderia Empacados - Baguette HB (barandillas, pintura, garruchas)',
          qty: 27,
          unitPriceNoIgv: 873.35,
          totalNoIgv: 23580.45,
          unitCostCaja: 459.45,
          unitCostEcon: 554.37,
          vsBasePct: 'Base',
        },
      ],
      subtotalNoIgv: 96542.01,
      igv: 17377.56,
      totalWithIgv: 113919.57,
      paymentSchemeLabel: '30/20/50',
      advancePctLabel: '30%',
      payment30: 34175.87,
      payment20: 22783.91,
      payment50: 56959.79,
      advanceCajaCoveragePct: 67.3,
      costCaja: 50748,
      costEcon: 61281,
      profitCaja: 45794,
      profitCajaPct: 47.4,
      profitEconBruta: 35261,
      profitEconBrutaPct: 36.5,
      financeCostPen: 1159,
      warrantyProvisionPen: 2700,
      warrantyNote: 'Provision completa 1 ano (108 muebles + 439 garruchas suministradas por Estrumetal)',
      profitEconNeta: 31402,
      profitEconNetaPct: 32.5,
      profitPerUnitNet: round2(31402 / 108),
      costBreakdown: PLAN_B_108_FULL_EXACT,
      bomRows: FULL_108_BOM_ESTRUMETAL,
      specialHighlights: [
        'Corresponde exactamente al Cuadro #1 de Shop Smart (S/ 96,542.01 sin IGV / S/ 113,919.57 con IGV).',
        'Cubre 100% del sobrecosto de Plan B Expres (5 HE hasta 10pm, fatiga -10%, sabados completos, feriados 08 y 09/12 y cenas/movilidad).',
        'Deja S/ 31,402 netos reales (32.5% sobre venta) aun despues de financiar el 50% a 30 dias y provisionar S/ 2,700 de garantia.',
      ],
      commercialConditions: [
        'Alcance: Granel incluye barandillas, bandejas portamigas, pintura electrostatica e instalacion de garruchas; Empacados incluye barandillas, pintura e instalacion.',
        'Cronograma expres: habilitado inmediato desde 25/11; armado/soldadura desde 30/11 (lun-sab 7:30 a.m. a 10:00 p.m. + feriados 08 y 09/12). Entrega: 10/12/2026.',
        'Forma de pago (Factura Electronica): 30% al confirmar (S/ 34,175.87), 20% al termino previo al retiro (S/ 22,783.91) y 50% credito 30 dias desde el 10/12 (S/ 56,959.79).',
        'Garantia 1 ano (atencion 5-10 dias habiles en planta VES o almacen central): fabricacion y soldadura estructural; excluye desgaste de pintura, mal uso y desgaste mecanico de garruchas.',
      ],
    },
    {
      id: '251',
      code: 'Cot. 251-2026',
      dateLabel: '24/11/2026',
      shortTag: 'CERRADA · S/ 99k c/IGV (35/15/50)',
      title: 'COTIZACION 251-2026 (ELEGIDA / CERRADA) - S/ 99,000 con IGV (108 Muebles)',
      subtitle: 'Cierre final Todo Incluido (-13.10% vs 248) · Pago 35% hoy / 15% el 10/12 / 50% cred. 30d',
      badgeText: 'ELEGIDA POR CLIENTE · CERRADA S/ 99,000 c/IGV',
      accentHex: [13, 148, 136],
      isClosedDeal: true,
      totalUnits: 108,
      scopeSummary: '100% Todo Incluido (identico alcance tecnico a Cot. 248; cero gestion de compra para Shop Smart).',
      scheduleSummary: 'Habilitado inmediato 25/11 -> Armado/Soldado 30/11 (Lun-Sab 7:30-22:00 + feriados 08 y 09/12) -> Entrega 10/12.',
      items: [
        {
          name: 'Mueble Panaderia - Granel HB (barandillas, bandejas portamigas, pintura, garruchas)',
          qty: 81,
          unitPriceNoIgv: 782.79,
          totalNoIgv: 63406.12,
          unitCostCaja: 473.12,
          unitCostEcon: 571.77,
          vsBasePct: '-13.10%',
        },
        {
          name: 'Mueble Panaderia Empacados - Baguette HB (barandillas, pintura, garruchas)',
          qty: 27,
          unitPriceNoIgv: 758.97,
          totalNoIgv: 20492.19,
          unitCostCaja: 459.45,
          unitCostEcon: 554.37,
          vsBasePct: '-13.10%',
        },
      ],
      subtotalNoIgv: 83898.31,
      igv: 15101.69,
      totalWithIgv: 99000.00,
      paymentSchemeLabel: '35/15/50',
      advancePctLabel: '35% hoy',
      payment30: 34650.00,
      payment20: 14850.00,
      payment50: 49500.00,
      advanceCajaCoveragePct: 68.3,
      costCaja: 50748,
      costEcon: 61281,
      profitCaja: 33150,
      profitCajaPct: 39.5,
      profitEconBruta: 22617,
      profitEconBrutaPct: 27.0,
      financeCostPen: 1007,
      warrantyProvisionPen: 2700,
      warrantyNote: 'Provision completa 1 ano (108 muebles + 439 garruchas suministradas por Estrumetal)',
      profitEconNeta: 18910,
      profitEconNetaPct: 22.5,
      profitPerUnitNet: round2(18910 / 108),
      costBreakdown: PLAN_B_108_FULL_EXACT,
      bomRows: FULL_108_BOM_ESTRUMETAL,
      specialHighlights: [
        'ACUERDO CERRADO: S/ 99,000.00 con IGV (S/ 83,898.31 sin IGV) -> -13.10% vs Cot. 248 y +S/ 13,560 c/IGV por encima del Cuadro #2 de Cesar.',
        'LIQUIDEZ INMEDIATA: El 35% HOY (S/ 34,650.00) cubre 68.3% de toda la caja desde el Dia 1 (compra 100% de materiales S/ 20,898 y deja S/ 13,752 libres). Al 10/12 (+15% = S/ 14,850) se cubre 97.5% de toda la caja.',
        'RENTABILIDAD SANA: Deja S/ 33,150 de ganancia de caja (39.5%) y S/ 18,910 de ganancia economica neta real (22.5% / S/ 175.09 netos por mueble), mas del doble que aceptar el Cuadro #2.',
      ],
      commercialConditions: [
        'Facturacion SUNAT exacta a S/ 99,000.00 c/IGV: 81 Granel HB @ S/ 782.7916 (S/ 63,406.12) + 27 Baguette HB @ S/ 758.9700 (S/ 20,492.19) = S/ 83,898.31 + IGV S/ 15,101.69.',
        'Cronograma expres: habilitado y corte a medida inmediato desde mie 25/11; inicio de armado y soldadura lun 30/11 (lun-sab 7:30-22:00 + feriados 08 y 09/12). Entrega: 10/12/2026.',
        'Forma de pago cerrada (35/15/50): 35% HOY 24/11 (S/ 34,650.00), 15% el 10/12 previo al retiro (S/ 14,850.00) y 50% credito 30 dias desde el 10/12 (S/ 49,500.00).',
        'Garantia 1 ano (atencion 5-10 dias habiles en planta VES o almacen central): fabricacion y soldadura estructural; excluye desgaste de pintura, mal uso y desgaste mecanico de garruchas.',
      ],
    },
    {
      id: '249',
      code: 'Cot. 249-2026',
      dateLabel: '24/11/2026',
      shortTag: 'Expres · Cliente Tubos+Garr.',
      title: 'COTIZACION 249-2026 - Expres con Tubos y Garruchas del Cliente (108 Muebles · Ret. 4%)',
      subtitle: 'MEJOR RENTABILIDAD NETA Y MENOR RIESGO · Tarifa 35% intacta + 4% retencion sobre insumos retirados',
      badgeText: 'OPCION OPTIMA (33.2% NETO REAL)',
      accentHex: [13, 148, 136],
      totalUnits: 108,
      scopeSummary: 'Cliente aporta 333 tubos (222 de 2x1 + 111 de 1x1) y 441 garruchas en Almacen 1 VES; Estrumetal pone planchas, bisagras, pintura Celindi y fabricacion.',
      scheduleSummary: 'Ingreso tubos 25/11 (habilitado inmediato) -> Garruchas max 04/12 -> Armado 30/11 (5 HE + feriados 08-09/12) -> Entrega 10/12.',
      items: [
        {
          name: 'Mueble Panaderia - Granel HB (barandillas, bandejas, pintura e inst. garruchas; sin tubos/garr.)',
          qty: 81,
          unitPriceNoIgv: 703.62,
          totalNoIgv: 56993.22,
          unitCostCaja: 351.58,
          unitCostEcon: 450.23,
          vsBasePct: '-21.89%',
        },
        {
          name: 'Mueble Panaderia Empacados - Baguette HB (barandillas, pintura e inst. garruchas; sin tubos/garr.)',
          qty: 27,
          unitPriceNoIgv: 676.37,
          totalNoIgv: 18261.99,
          unitCostCaja: 337.80,
          unitCostEcon: 432.72,
          vsBasePct: '-22.55%',
        },
      ],
      subtotalNoIgv: 75255.21,
      igv: 13545.94,
      totalWithIgv: 88801.15,
      paymentSchemeLabel: '30/20/50',
      advancePctLabel: '30%',
      payment30: 26640.35,
      payment20: 17760.23,
      payment50: 44400.57,
      advanceCajaCoveragePct: 70.8,
      costCaja: 37619,
      costEcon: 48152,
      profitCaja: 37637,
      profitCajaPct: 50.0,
      profitEconBruta: 27103,
      profitEconBrutaPct: 36.0,
      financeCostPen: 903,
      warrantyProvisionPen: 1200,
      warrantyNote: 'Provision reducida a S/ 1,200 (solo soldadura estructural; 441 garruchas provistas por cliente excluidas)',
      profitEconNeta: 25000,
      profitEconNetaPct: 33.2,
      profitPerUnitNet: round2(25000 / 108),
      costBreakdown: PLAN_B_108_CLIENT_MAT_EXACT,
      bomRows: CLIENT_TUBES_GARRUCHAS_BOM,
      specialHighlights: [
        'NO sienta precedente de descuento: el precio baja S/ 21,287 vs Cot. 248 por retirar S/ 13,129 de tubos+garruchas (retencion 4% = +S/ 283) y conservar custodia Almacen 1 (+S/ 1,050).',
        'Supera en +S/ 6,090 de ganancia neta real a la Cot. 251 cerrada (S/ 25,000 vs S/ 18,910) desembolsando S/ 13,129 menos de caja y cubriendo 70.8% de la caja con el 30% de adelanto.',
        'Elimina el 70% del riesgo de garantia 1 ano al excluir calidad/desgaste de las 441 garruchas. Nota de cierre opcional (-2%): S/ 73,750.23 sin IGV (Granel S/ 689.55 / Baguette S/ 662.84 -> S/ 23,513 netos, 31.9%).',
      ],
      commercialConditions: [
        'Insumos del cliente puestos en Almacen 1 VES: 333 varillas de tubo de 6.0 m (222 de 2"x1"x1.2mm y 111 de 1"x1.2mm, incluye merma) y 441 garruchas (segun especificacion de placa/perno).',
        'Fechas criticas: ingreso de tubos miercoles 25/11 (habilitado inmediato); garruchas maximo 04/12. Cada dia de retraso corre automaticamente la entrega del 10/12 sin penalidad.',
        'Garantia 1 ano (atencion 5-10 dias habiles en planta VES o almacen central): cubre fabricacion, soldadura estructural e instalacion. Excluye desgaste de pintura, mal uso y fallas/desgaste de tubos y garruchas del cliente.',
        'Forma de pago (Factura Electronica): 30% al confirmar (S/ 26,640.35), 20% previo al retiro (S/ 17,760.23) y 50% credito 30 dias desde el 10/12 (S/ 44,400.57).',
      ],
    },
    {
      id: '250',
      code: 'Cot. 250-2026',
      dateLabel: '24/11/2026',
      shortTag: 'Estandar sin feriados (32 u)',
      title: 'COTIZACION 250-2026 - Produccion Estandar sin Feriados Todo Incluido (32 Muebles)',
      subtitle: '27 Baguette HB + 5 Granel HB · Jornada normal +1 HE colchon (D+HE) · Margen 28% econ. · Cero feriados',
      badgeText: 'CERO URGENCIA / BAJO RIESGO',
      accentHex: [71, 85, 105],
      totalUnits: 32,
      scopeSummary: '100% Todo Incluido para el volumen exacto fabricable sin feriados ni jornadas hasta las 10 p.m. (saldo de 76 Granel programable en 2da entrega).',
      scheduleSummary: '7.5 dias laborables efectivos (Lun 30/11 a Jue 10/12 · Sab 05 medio dia · SIN trabajar feriados 08/12 ni 09/12).',
      items: [
        {
          name: 'Mueble Panaderia Empacados - Baguette HB (barandillas, pintura, garruchas)',
          qty: 27,
          unitPriceNoIgv: 716.35,
          totalNoIgv: 19341.45,
          unitCostCaja: 407.69,
          unitCostEcon: 509.66,
          vsBasePct: '-18.0%',
        },
        {
          name: 'Mueble Panaderia - Granel HB (lote corto 5 u: barandillas, bandejas, pintura, garruchas)',
          qty: 5,
          unitPriceNoIgv: 796.17,
          totalNoIgv: 3980.85,
          unitCostCaja: 469.73,
          unitCostEcon: 566.44,
          vsBasePct: '-11.6%',
        },
      ],
      subtotalNoIgv: 23322.30,
      igv: 4198.01,
      totalWithIgv: 27520.31,
      paymentSchemeLabel: '30/20/50',
      advancePctLabel: '30%',
      payment30: 8256.09,
      payment20: 5504.06,
      payment50: 13760.16,
      advanceCajaCoveragePct: 61.8,
      costCaja: 13356,
      costEcon: 16593,
      profitCaja: 9966,
      profitCajaPct: 42.7,
      profitEconBruta: 6729,
      profitEconBrutaPct: 28.9,
      financeCostPen: 280,
      warrantyProvisionPen: 450,
      warrantyNote: 'Provision proporcional baja (32 muebles fabricados sin fatiga nocturna ni apuro)',
      profitEconNeta: 6000,
      profitEconNetaPct: 25.7,
      profitPerUnitNet: round2(6000 / 32),
      costBreakdown: PLAN_STD_32_RECONCILED,
      bomRows: STANDARD_32_BOM,
      specialHighlights: [
        'Capacidad verificada: ~182 HH de taller + 5 horneadas Celindi (4 Baguette + 1 Granel) entran holgados en 7.5 dias laborables D+HE (9.5h reloj) sin tocar 08/12 ni 09/12.',
        'Margen objetivo ajustado a 28% (menor riesgo operativo) permite ofrecer Baguette a S/ 716.35 (-18% vs Cot. 248) y Granel por debajo de S/ 800 (S/ 796.17 aun incluyendo redondeo de lote corto de 5 u).',
        'Deja S/ 6,000 netos reales (25.7%) y S/ 9,966 de utilidad de caja (42.7%), dejando abiertas las 76 unidades restantes de Granel HB para segunda entrega a tarifa estandar.',
      ],
      commercialConditions: [
        'Alcance: Todo Incluido (barandillas, bandejas portamigas en Granel, pintura electrostatica Celindi e instalacion de garruchas).',
        'Cronograma ESTANDAR (sin feriados ni jornadas nocturnas): habilitado inmediato al confirmar; armado/soldadura del lunes 30/11 al jueves 10/12 (7.5 dias habiles efectivos, D+HE).',
        'Forma de pago (Factura Electronica): 30% al confirmar (S/ 8,256.09), 20% previo al retiro (S/ 5,504.06) y 50% credito 30 dias desde el 10/12 (S/ 13,760.16).',
        'Garantia 1 ano (atencion 5-10 dias habiles en planta VES o almacen central): fabricacion y soldadura estructural; excluye desgaste de pintura, mal uso y desgaste mecanico de garruchas.',
      ],
    },
  ];

  return {
    generatedDateLabel: '24/11/2026',
    clientName: 'Shop Smart Retail Supply S.A.C.',
    attentionName: 'Sr. Cesar / Sr. Rufino Fernandez',
    contractRef: 'Contrato Marco 003-2026-SS (Muebles Panaderos HB)',
    companyHeader: 'CIA. ESTRUMETAL S.A.C. & CELINDI INDUSTRIAL',
    quotes,
    clientCounterofferBenchmark: {
      label: 'ALERTA: Contrapropuesta Cesar (Cuadro #2 · -25% Todo Incl. 10/12)',
      qty: 108,
      saleNoIgv: 72406.51,
      costCaja: 50748,
      costEcon: 61281,
      profitCaja: 21659,
      profitCajaPct: 29.9,
      profitEconNetaMin: 6657,
      profitEconNetaMax: 8057,
      profitEconNetaPctRange: '9.2% - 11.1%',
      verdict: 'NO VIABLE: S/ 62-75 netos/u bajo fatiga 10pm, feriados triples y 1 ano de garantia.',
    },
    plantRatesNote: [
      { label: 'Indirectos Limpios Planta', value: 'S/ 6.60 / HH (sin deprec. maq.)' },
      { label: 'Alquiler Planta VES (1,013.86 m2)', value: 'S/ 13.38 / HH (Costo Economico)' },
      { label: 'Custodia Almacen 1 VES (240 m2)', value: '+8.0% sobre material + merma' },
      { label: 'Supervision MOI (A. Mejia)', value: 'CHA S/ 12.80/h (D+THE S/ 158.08/d · D+HE S/ 124.80/d)' },
      { label: 'Horno Celindi (150 m2)', value: '18 horn. lote 108u (S/ 7,737 econ.) · 5 horn. lote 32u' },
      { label: 'Costo Financiero Real 50% Cred.', value: '1.2% efectivo (50% financiado a 30d @ 2.4%/mes)' },
    ],
    executiveTakeaways: [
      'OPERACION CERRADA (Cot. 251): S/ 99,000.00 con IGV (S/ 83,898.31 sin IGV) · Deja S/ 33,150 de ganancia de caja (39.5%) y S/ 18,910 de ganancia economica neta real (22.5% / S/ 175.09 por mueble).',
      'Efecto del 35% HOY (S/ 34,650.00): cubre 68.3% de toda la caja desde el Dia 1 (paga 100% de materiales + consumibles S/ 20,898 y deja S/ 13,752 libres); con el 15% el 10/12 (S/ 14,850) se cubre 97.5% de la caja.',
      'Proteccion comercial: el cierre a S/ 99,000 c/IGV supera en +S/ 13,560 c/IGV al Cuadro #2 de Cesar y mas que duplica su rentabilidad neta real (22.5% vs 9.2%-11.1%).',
      'Ejecucion inmediata: con el abono del 35% hoy 24/11 se lanzan compras y habilitado/corte el mie 25/11 para arrancar armado/soldadura el lun 30/11 y entregar el 10/12 sin retraso.',
    ],
  };
}

function drawPageHeader(
  doc: jsPDF,
  pageNumber: number,
  totalPages: number,
  dossier: ShopSmartDossierData,
  sectionTitle: string,
  sectionSubtitle: string,
  accent: [number, number, number]
): number {
  const pageW = doc.internal.pageSize.getWidth();
  // Dark corporate banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 24, 'F');
  // Accent stripe
  doc.setFillColor(accent[0], accent[1], accent[2]);
  doc.rect(0, 24, pageW, 1.5, 'F');

  const maxLeftWidth = pageW - 64; // Guarantees >=14mm clear gap before right-aligned page badge

  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text(`${dossier.companyHeader}  |  ${dossier.contractRef}`, 12, 7.5);

  doc.setTextColor(255, 255, 255);
  let titleSize = 11.2;
  doc.setFontSize(titleSize);
  while (titleSize > 8.5 && doc.getTextWidth(sectionTitle) > maxLeftWidth) {
    titleSize -= 0.3;
    doc.setFontSize(titleSize);
  }
  doc.text(sectionTitle, 12, 14.5);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  let subSize = 7.4;
  doc.setFontSize(subSize);
  while (subSize > 6.2 && doc.getTextWidth(sectionSubtitle) > maxLeftWidth) {
    subSize -= 0.2;
    doc.setFontSize(subSize);
  }
  doc.text(sectionSubtitle, 12, 20.5);

  // Page badge right
  doc.setTextColor(226, 232, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(`HOJA ${pageNumber} DE ${totalPages}`, pageW - 12, 9.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text(`Fecha: ${dossier.generatedDateLabel}`, pageW - 12, 14.5, { align: 'right' });
  doc.text('CONFIDENCIAL - USO INTERNO', pageW - 12, 19.5, { align: 'right' });

  return 29;
}

function drawPageFooter(doc: jsPDF, pageNumber: number, totalPages: number, dossier: ShopSmartDossierData): void {
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.line(12, pageH - 10, pageW - 12, pageH - 10);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Dossier Confidencial de Costeo y Margenes - ${dossier.clientName} (${dossier.contractRef})`,
    12,
    pageH - 6
  );
  doc.text(`Pagina ${pageNumber} de ${totalPages}`, pageW - 12, pageH - 6, { align: 'right' });
}

function drawSectionLabel(doc: jsPDF, text: string, y: number, accent: [number, number, number]): number {
  doc.setFillColor(accent[0], accent[1], accent[2]);
  doc.rect(12, y - 3.2, 2.2, 4.2, 'F');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.text(text, 16, y);
  return y + 2.5;
}

function getFinalY(doc: jsPDF, fallback: number): number {
  const lastTable = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
  return lastTable?.finalY ?? fallback;
}

export function buildShopSmartDossierPdfDocument(dossier: ShopSmartDossierData = buildShopSmartDossierData()): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const totalPages = 1 + dossier.quotes.length; // Exactly 5 pages!
  const pageW = doc.internal.pageSize.getWidth();

  // ============================================================================
  // HOJA 1: RESUMEN EJECUTIVO DE MARGENES Y COMPARATIVO DE LAS 4 COTIZACIONES
  // ============================================================================
  let y = drawPageHeader(
    doc,
    1,
    totalPages,
    dossier,
    'RESUMEN EJECUTIVO DE MARGENES - COTIZACIONES 248, 251, 249 Y 250',
    `Cliente: ${dossier.clientName} (${dossier.attentionName}) · Base Economica VES 1,403.86 m2 + Celindi`,
    [13, 148, 136]
  );

  // Top 4 KPI summary cards (1 per quote)
  const cardGap = 3;
  const cardW = (pageW - 24 - cardGap * 3) / 4;
  dossier.quotes.forEach((q, idx) => {
    const x = 12 + idx * (cardW + cardGap);
    const isSelected = Boolean(q.isClosedDeal);
    doc.setFillColor(isSelected ? 240 : 248, isSelected ? 253 : 250, isSelected ? 250 : 252);
    doc.setDrawColor(q.accentHex[0], q.accentHex[1], q.accentHex[2]);
    doc.setLineWidth(isSelected ? 0.65 : 0.3);
    doc.roundedRect(x, y, cardW, 25, 1.5, 1.5, 'FD');

    doc.setFillColor(q.accentHex[0], q.accentHex[1], q.accentHex[2]);
    doc.rect(x, y, cardW, 4.8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(`${q.code} (${q.totalUnits} u)`, x + 2, y + 3.4);

    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.text(q.shortTag, x + 2, y + 8.5);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(fmtPenInt(q.subtotalNoIgv), x + 2, y + 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.3);
    doc.setTextColor(100, 116, 139);
    doc.text(`sin IGV (${fmtPenInt(q.totalWithIgv)} c/IGV)`, x + 2, y + 17.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(q.accentHex[0], q.accentHex[1], q.accentHex[2]);
    doc.text(`Neta: ${fmtPenInt(q.profitEconNeta)} (${q.profitEconNetaPct.toFixed(1)}%)`, x + 2, y + 22.8);
  });
  y += 30;

  // Table 1: Master Margins Table (exact requested table + full waterfall columns + Benchmark Row)
  y = drawSectionLabel(doc, '1. Matriz Maestra de Costos, Margenes y Ganancia Neta Real', y, [13, 148, 136]);
  const bm = dossier.clientCounterofferBenchmark;

  autoTable(doc, {
    startY: y,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.2,
      cellPadding: 1.7,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.0,
      halign: 'center',
    },
    columnStyles: {
      0: { cellWidth: 42, fontStyle: 'bold' },
      1: { cellWidth: 10, halign: 'center' },
      2: { cellWidth: 20, halign: 'right' },
      3: { cellWidth: 28, halign: 'right' },
      4: { cellWidth: 24, halign: 'right' },
      5: { cellWidth: 22, halign: 'right' },
      6: { cellWidth: 16, halign: 'right' },
      7: { cellWidth: 24, halign: 'right', fontStyle: 'bold' },
    },
    head: [[
      'Cotizacion / Escenario',
      'Cant.',
      'Venta sin IGV',
      'Costo Caja / Econ.',
      'Ganancia Caja',
      'Econ. Bruta',
      'Fin.+Gar.',
      'Gan. Neta Real',
    ]],
    body: [
      ...dossier.quotes.map((q) => [
        `${q.code}\n${q.shortTag}`,
        `${q.totalUnits}`,
        fmtPenInt(q.subtotalNoIgv),
        `${fmtPenInt(q.costCaja)} / ${fmtPenInt(q.costEcon)}`,
        `${fmtPenInt(q.profitCaja)} (${q.profitCajaPct.toFixed(1)}%)`,
        `${fmtPenInt(q.profitEconBruta)} (${q.profitEconBrutaPct.toFixed(1)}%)`,
        `-${fmtPenInt(q.financeCostPen + q.warrantyProvisionPen)}`,
        `${fmtPenInt(q.profitEconNeta)} (${q.profitEconNetaPct.toFixed(1)}%)`,
      ]),
      [
        'REF. ALERTA: Cuadro #2 Cesar\n(-25% Todo Incl. 10/12)',
        `${bm.qty}`,
        fmtPenInt(bm.saleNoIgv),
        `${fmtPenInt(bm.costCaja)} / ${fmtPenInt(bm.costEcon)}`,
        `${fmtPenInt(bm.profitCaja)} (${bm.profitCajaPct.toFixed(1)}%)`,
        `S/ 11,126 (15.4%)`,
        '-S/ 3,069 a 4,469',
        `S/ 6,657-8,057\n(${bm.profitEconNetaPctRange})`,
      ],
    ],
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === 1) {
        // Highlight Cot. 251 (CLOSED DEAL)
        data.cell.styles.fillColor = [240, 253, 250];
        if (data.column.index === 7) data.cell.styles.textColor = [15, 118, 110];
      }
      if (data.section === 'body' && data.row.index === 4) {
        // Highlight Alert benchmark row
        data.cell.styles.fillColor = [254, 243, 199];
        data.cell.styles.textColor = [146, 64, 14];
      }
    },
  });

  y = getFinalY(doc, y + 48) + 5;

  // Table 2: Unit Prices & Payment Schedule Comparison
  y = drawSectionLabel(doc, '2. Precios Unitarios, Totales con IGV y Flujo de Pagos (35/15/50 en 251 · 30/20/50 resto)', y, [2, 132, 199]);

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
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.0,
      halign: 'center',
    },
    columnStyles: {
      0: { cellWidth: 28, fontStyle: 'bold' },
      1: { cellWidth: 21, halign: 'right' },
      2: { cellWidth: 21, halign: 'right' },
      3: { cellWidth: 24, halign: 'right', fontStyle: 'bold' },
      4: { cellWidth: 24, halign: 'right' },
      5: { cellWidth: 22, halign: 'right' },
      6: { cellWidth: 24, halign: 'right' },
      7: { cellWidth: 22, halign: 'center' },
    },
    head: [[
      'Cotizacion (Esquema)',
      'Granel HB /u',
      'Baguette HB /u',
      'Total c/IGV',
      'Adelanto Hoy',
      'Entrega 10/12',
      '50% Cred. 30d',
      'Cubre Caja',
    ]],
    body: dossier.quotes.map((q) => {
      const granel = q.items.find((i) => i.name.includes('Granel'));
      const bag = q.items.find((i) => i.name.includes('Baguette'));
      return [
        `${q.code} (${q.paymentSchemeLabel})`,
        granel ? fmtPen(granel.unitPriceNoIgv) : '-',
        bag ? fmtPen(bag.unitPriceNoIgv) : '-',
        fmtPen(q.totalWithIgv),
        fmtPen(q.payment30),
        fmtPen(q.payment20),
        fmtPen(q.payment50),
        `${q.advanceCajaCoveragePct.toFixed(1)}%`,
      ];
    }),
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === 1) {
        data.cell.styles.fillColor = [240, 253, 250];
      }
    },
  });

  y = getFinalY(doc, y + 36) + 5;

  // Table 3: Base Plant Parameters (2-column compact grid)
  y = drawSectionLabel(doc, '3. Parametros Unificados del Motor Economico VES & Celindi', y, [71, 85, 105]);
  autoTable(doc, {
    startY: y,
    margin: { left: 12, right: 12 },
    theme: 'striped',
    styles: {
      font: 'helvetica',
      fontSize: 7.2,
      cellPadding: 1.5,
      textColor: [30, 41, 59],
    },
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontSize: 7.0 },
    columnStyles: {
      0: { cellWidth: 46, fontStyle: 'bold' },
      1: { cellWidth: 47 },
      2: { cellWidth: 46, fontStyle: 'bold' },
      3: { cellWidth: 47 },
    },
    head: [['Parametro de Planta', 'Valor Aplicado', 'Parametro de Planta', 'Valor Aplicado']],
    body: [
      [
        dossier.plantRatesNote[0].label,
        dossier.plantRatesNote[0].value,
        dossier.plantRatesNote[3].label,
        dossier.plantRatesNote[3].value,
      ],
      [
        dossier.plantRatesNote[1].label,
        dossier.plantRatesNote[1].value,
        dossier.plantRatesNote[4].label,
        dossier.plantRatesNote[4].value,
      ],
      [
        dossier.plantRatesNote[2].label,
        dossier.plantRatesNote[2].value,
        dossier.plantRatesNote[5].label,
        dossier.plantRatesNote[5].value,
      ],
    ],
  });

  y = getFinalY(doc, y + 25) + 5;

  // Executive Takeaways Box
  y = drawSectionLabel(doc, '4. Conclusiones Ejecutivas para Decision y Cierre', y, [15, 23, 42]);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  const boxHeight = 36;
  doc.roundedRect(12, y, pageW - 24, boxHeight, 1.5, 1.5, 'FD');

  let ty = y + 4.8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(30, 41, 59);
  for (const bullet of dossier.executiveTakeaways) {
    const lines = doc.splitTextToSize(`• ${bullet}`, pageW - 30);
    doc.text(lines, 15, ty);
    ty += lines.length * 3.4 + 1.4;
  }

  drawPageFooter(doc, 1, totalPages, dossier);

  // ============================================================================
  // HOJAS 2 A 5: DETALLE AL MINIMO DETALLE POR CADA COTIZACION
  // ============================================================================
  dossier.quotes.forEach((q, idx) => {
    doc.addPage('a4', 'portrait');
    const pageNum = idx + 2;

    let py = drawPageHeader(
      doc,
      pageNum,
      totalPages,
      dossier,
      q.title,
      q.subtitle,
      q.accentHex
    );

    // Compact KPI strip for this quotation (5 metrics)
    const kpiData = [
      { label: 'VENTA SIN IGV', val: fmtPen(q.subtotalNoIgv), sub: `Con IGV: ${fmtPen(q.totalWithIgv)}` },
      { label: 'COSTO CAJA', val: fmtPenInt(q.costCaja), sub: `Adelanto ${q.advancePctLabel} cubre ${q.advanceCajaCoveragePct.toFixed(1)}%` },
      { label: 'COSTO ECON. VES', val: fmtPenInt(q.costEcon), sub: 'Inc. maq., local VES y horno' },
      { label: 'GANANCIA DE CAJA', val: fmtPenInt(q.profitCaja), sub: `${q.profitCajaPct.toFixed(1)}% sobre venta` },
      {
        label: 'GAN. NETA REAL',
        val: fmtPenInt(q.profitEconNeta),
        sub: `${q.profitEconNetaPct.toFixed(1)}% (${fmtPen(q.profitPerUnitNet)}/u)`,
      },
    ];
    const kGap = 2.5;
    const kW = (pageW - 24 - kGap * 4) / 5;
    kpiData.forEach((k, kIdx) => {
      const kx = 12 + kIdx * (kW + kGap);
      const isLast = kIdx === 4;
      doc.setFillColor(isLast ? 240 : 248, isLast ? 253 : 250, isLast ? 250 : 252);
      doc.setDrawColor(
        isLast ? q.accentHex[0] : 203,
        isLast ? q.accentHex[1] : 213,
        isLast ? q.accentHex[2] : 225
      );
      doc.setLineWidth(isLast ? 0.5 : 0.25);
      doc.roundedRect(kx, py, kW, 15.5, 1.2, 1.2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      doc.setTextColor(100, 116, 139);
      doc.text(k.label, kx + 2, py + 4);

      doc.setFontSize(8.8);
      doc.setTextColor(
        isLast ? q.accentHex[0] : 15,
        isLast ? q.accentHex[1] : 23,
        isLast ? q.accentHex[2] : 42
      );
      doc.text(k.val, kx + 2, py + 9.8);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.0);
      doc.setTextColor(71, 85, 105);
      doc.text(k.sub, kx + 2, py + 13.8);
    });
    py += 19;

    // 1. Cuadro Comercial + Forma de Pago
    py = drawSectionLabel(doc, `1. Cuadro Comercial, Precios Unitarios y Forma de Pago (${q.code})`, py, q.accentHex);

    autoTable(doc, {
      startY: py,
      margin: { left: 12, right: 12 },
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 7.0,
        cellPadding: 1.35,
        textColor: [30, 41, 59],
        lineColor: [203, 213, 225],
        lineWidth: 0.2,
      },
      headStyles: { fillColor: q.accentHex, textColor: [255, 255, 255], fontSize: 6.9, halign: 'center' },
      columnStyles: {
        0: { cellWidth: 74 },
        1: { cellWidth: 11, halign: 'center' },
        2: { cellWidth: 21, halign: 'right' },
        3: { cellWidth: 21, halign: 'right' },
        4: { cellWidth: 22, halign: 'right', fontStyle: 'bold' },
        5: { cellWidth: 24, halign: 'right', fontStyle: 'bold' },
        6: { cellWidth: 13, halign: 'center' },
      },
      head: [['Modelo / Descripcion', 'Cant.', 'Caja / u', 'Econ. / u', 'P. Unit s/IGV', 'Total s/IGV', 'vs 248']],
      body: [
        ...q.items.map((it) => [
          it.name,
          `${it.qty}`,
          fmtPen(it.unitCostCaja),
          fmtPen(it.unitCostEcon),
          fmtPen(it.unitPriceNoIgv),
          fmtPen(it.totalNoIgv),
          it.vsBasePct ?? '-',
        ]),
        [
          `SUBTOTAL SIN IGV: ${fmtPen(q.subtotalNoIgv)}   |   IGV (18%): ${fmtPen(q.igv)}   |   TOTAL CON IGV: ${fmtPen(q.totalWithIgv)}`,
          `${q.totalUnits}`,
          '',
          '',
          `Pago ${q.paymentSchemeLabel}:`,
          `${fmtPen(q.payment30)} / ${fmtPen(q.payment20)} / ${fmtPen(q.payment50)}`,
          '',
        ],
      ],
      didParseCell: (data) => {
        if (data.section === 'body' && data.row.index === q.items.length) {
          data.cell.styles.fillColor = [241, 245, 249];
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.fontSize = 6.6;
        }
      },
    });

    py = getFinalY(doc, py + 24) + 3.5;

    // 2. Desglose de Costos de Produccion + Cascada de Utilidad Neta (Side by side or stacked cleanly)
    py = drawSectionLabel(doc, '2. Estructura de Costos Reales (Caja vs Economico VES) y Cascada de Utilidad', py, q.accentHex);

    autoTable(doc, {
      startY: py,
      margin: { left: 12, right: 12 },
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 6.8,
        cellPadding: 1.2,
        textColor: [30, 41, 59],
        lineColor: [203, 213, 225],
        lineWidth: 0.2,
      },
      headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontSize: 6.8 },
      columnStyles: {
        0: { cellWidth: 54, fontStyle: 'bold' },
        1: { cellWidth: 84 },
        2: { cellWidth: 24, halign: 'right' },
        3: { cellWidth: 24, halign: 'right', fontStyle: 'bold' },
      },
      head: [['Rubro de Costo / Cascada', 'Detalle Tecnico Aplicado', 'Costo Caja', 'Costo Econ. VES']],
      body: [
        ...q.costBreakdown.map((c) => [
          c.category,
          c.detail,
          fmtPenInt(c.cajaPen),
          fmtPenInt(c.econPen),
        ]),
        [
          'TOTAL COSTO DE PRODUCCION',
          `${q.totalUnits} muebles · ${q.scheduleSummary}`,
          fmtPenInt(q.costCaja),
          fmtPenInt(q.costEcon),
        ],
        [
          'UTILIDAD BRUTA (Venta - Costo)',
          `Margen Caja: ${q.profitCajaPct.toFixed(1)}%  |  Margen Economico Bruto: ${q.profitEconBrutaPct.toFixed(1)}%`,
          fmtPenInt(q.profitCaja),
          fmtPenInt(q.profitEconBruta),
        ],
        [
          '(-) Financiamiento Real + Garantia 1 Ano',
          `Credito 50% a 30d (-${fmtPenInt(q.financeCostPen)}) + ${q.warrantyNote}`,
          '-',
          `-${fmtPenInt(q.financeCostPen + q.warrantyProvisionPen)}`,
        ],
        [
          'GANANCIA ECONOMICA NETA REAL',
          `Margen neto real sobre venta: ${q.profitEconNetaPct.toFixed(1)}%  (${fmtPen(q.profitPerUnitNet)} netos por mueble)`,
          fmtPenInt(q.profitCaja),
          `${fmtPenInt(q.profitEconNeta)} (${q.profitEconNetaPct.toFixed(1)}%)`,
        ],
      ],
      didParseCell: (data) => {
        const totalIdx = q.costBreakdown.length;
        if (data.section === 'body') {
          if (data.row.index === totalIdx) {
            data.cell.styles.fillColor = [241, 245, 249];
            data.cell.styles.fontStyle = 'bold';
          } else if (data.row.index === totalIdx + 3) {
            data.cell.styles.fillColor = [240, 253, 250];
            data.cell.styles.fontStyle = 'bold';
            data.cell.styles.textColor = [15, 118, 110];
          }
        }
      },
    });

    py = getFinalY(doc, py + 68) + 3.5;

    // 3. Desglose BOM de Materiales Directos
    py = drawSectionLabel(doc, '3. Desglose BOM de Materiales Directos (Base, Merma, Almacen 1 y Suministrador)', py, q.accentHex);

    autoTable(doc, {
      startY: py,
      margin: { left: 12, right: 12 },
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 6.5,
        cellPadding: 1.05,
        textColor: [30, 41, 59],
        lineColor: [203, 213, 225],
        lineWidth: 0.18,
      },
      headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontSize: 6.5 },
      columnStyles: {
        0: { cellWidth: 20, fontStyle: 'bold' },
        1: { cellWidth: 53 },
        2: { cellWidth: 36 },
        3: { cellWidth: 19, halign: 'right' },
        4: { cellWidth: 17, halign: 'right' },
        5: { cellWidth: 17, halign: 'right' },
        6: { cellWidth: 24, halign: 'center', fontStyle: 'bold' },
      },
      head: [['Modelo', 'Material Directo', 'Cantidad / Merma', 'Base', 'Merma', 'Alm.1 (8%)', 'Quien Pone']],
      body: q.bomRows.map((b) => [
        b.model,
        b.item,
        b.qtyLabel,
        b.supplier === 'Cliente (VES)' ? 'S/ 0.00*' : fmtPen(b.subtotal),
        b.supplier === 'Cliente (VES)' ? 'S/ 0.00*' : fmtPen(b.scrapPen),
        fmtPen(b.almacen1Pen),
        b.supplier,
      ]),
      didParseCell: (data) => {
        if (data.section === 'body' && data.row.raw && Array.isArray(data.row.raw) && data.row.raw[6] === 'Cliente (VES)') {
          data.cell.styles.fillColor = [240, 253, 250];
          if (data.column.index === 6) data.cell.styles.textColor = [13, 148, 136];
        }
      },
    });

    py = getFinalY(doc, py + 48) + 3.5;

    // 4. Notas Clave & Condiciones Comerciales Blindadas
    py = drawSectionLabel(doc, '4. Puntos Clave de Rentabilidad y Condiciones Comerciales Blindadas', py, q.accentHex);

    const remainingH = Math.max(24, doc.internal.pageSize.getHeight() - 13 - py);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.22);
    doc.roundedRect(12, py, pageW - 24, remainingH, 1.2, 1.2, 'FD');

    let ny = py + 3.8;
    doc.setFontSize(6.6);
    for (const h of q.specialHighlights) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(q.accentHex[0], q.accentHex[1], q.accentHex[2]);
      const lines = doc.splitTextToSize(`> ${h}`, pageW - 29);
      doc.text(lines, 14.5, ny);
      ny += lines.length * 2.95 + 0.8;
    }
    ny += 0.6;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    for (const cond of q.commercialConditions) {
      const lines = doc.splitTextToSize(`- ${cond}`, pageW - 29);
      if (ny + lines.length * 2.85 > py + remainingH - 1.5) break;
      doc.text(lines, 14.5, ny);
      ny += lines.length * 2.85 + 0.65;
    }

    drawPageFooter(doc, pageNum, totalPages, dossier);
  });

  return doc;
}

export function downloadShopSmartDossierPdf(dossier?: ShopSmartDossierData): {
  filename: string;
  pageCount: number;
} {
  const data = dossier ?? buildShopSmartDossierData();
  const doc = buildShopSmartDossierPdfDocument(data);
  const filename = 'Dossier_Margenes_ShopSmart_Cot248_251_249_250.pdf';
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
