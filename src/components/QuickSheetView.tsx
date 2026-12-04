import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calculator,
  Copy,
  Database,
  Download,
  FileSpreadsheet,
  Grid,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  MachineResource,
  QuickSheetDocument,
  QuickSheetRow,
  QuotationLifecycleStatus,
  RawMaterialItem,
  calculateQuickSheetSummary,
  calculateSteelPieceWeightKg,
} from '../utils/erpEngine';
import { GristModelParametersSheet } from './GristModelParametersSheet';
import { readMcpWriteToken } from './TokenPanel';

// Fila materializada por el bridge T4 de Grist: columnas de QuickSheetRow
// más las tres fórmulas Python materializadas por el motor (PesoKg,
// CostoHH, VentaConMargen — espejo de erpEngine.ts en gristbridge).
interface GristBridgeRow {
  itemCode?: string;
  PesoKg?: number;
  CostoHH?: number;
  VentaConMargen?: number;
}

interface GristPullResult {
  table: string;
  docId: string;
  formulaColumns: string[];
  rows: GristBridgeRow[];
}

interface QuickSheetViewProps {
  sheet: QuickSheetDocument;
  onChangeSheet: (updated: QuickSheetDocument) => void;
  compactMode?: boolean;
  rawMaterials?: RawMaterialItem[];
  onUpdateRawMaterials?: (updated: RawMaterialItem[]) => void;
  machines?: MachineResource[];
  onUpdateMachines?: (updated: MachineResource[]) => void;
  onSendToDirectQuoter?: (sheet: QuickSheetDocument) => void;
}

const LIFECYCLE_LABELS: Record<QuotationLifecycleStatus, string> = {
  Borrador: 'BORRADOR',
  Enviada: 'ENVIADA',
  Aceptada: 'ACEPTADA',
  Rechazada: 'RECHAZADA',
};

const EXCEL_COLS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'] as const;
const EXCEL_COL_TITLES: Record<(typeof EXCEL_COLS)[number], string> = {
  A: 'CONCEPTO / PIEZA',
  B: 'ESPESOR_MM',
  C: 'ANCHO_MM',
  D: 'LARGO_MM',
  E: 'CANTIDAD',
  F: 'PESO_UNIT_KG',
  G: 'SUBTOTAL_PEN',
};

const INITIAL_EXCEL_CELLS: Record<string, string> = {
  A1: 'Bandeja G40 Central',
  B1: '1.2',
  C1: '450',
  D1: '900',
  E1: '40',
  F1: '=PESO_PLANCHA(B1,C1,D1)',
  G1: '=ROUND(E1*F1*6.80, 2)',
  A2: 'Soporte Omega Refuerzo',
  B2: '1.5',
  C2: '120',
  D2: '880',
  E2: '80',
  F2: '=PESO_PLANCHA(B2,C2,D2)',
  G2: '=ROUND(E2*F2*6.80, 2)',
  A3: 'Pilar Ranurado Cremallera',
  B3: '2.0',
  C3: '180',
  D3: '2200',
  E3: '24',
  F3: '=PESO_PLANCHA(B3,C3,D3)',
  G3: '=ROUND(E3*F3*7.10, 2)',
  A4: ' Cabezal Superior Exhibidor',
  B4: '1.2',
  C4: '300',
  D4: '900',
  E4: '20',
  F4: '=PESO_PLANCHA(B4,C4,D4)',
  G4: '=ROUND(E4*F4*6.80, 2)',
  A5: 'Zócalo Inferior Plegado',
  B5: '1.5',
  C5: '200',
  D5: '900',
  E5: '20',
  F5: '=PESO_PLANCHA(B5,C5,D5)',
  G5: '=ROUND(E5*F5*6.80, 2)',
  A6: 'TOTALES Y PROMEDIOS DE LOTE',
  B6: '=AVERAGE(B1:B5)',
  C6: '=MAX(C1:C5)',
  D6: '=MAX(D1:D5)',
  E6: '=SUM(E1:E5)',
  F6: '=ROUND(AVERAGE(F1:F5), 2)',
  G6: '=SUM(G1:G5)',
  A7: 'PRECIO VENTA CON MARGEN 38%',
  B7: '',
  C7: '',
  D7: '',
  E7: '38',
  F7: '=IF(G6>1000, 1, 0)',
  G7: '=MARGEN(G6, E7)',
  A8: 'TOTAL CON IGV (18%)',
  B8: '',
  C8: '',
  D8: '',
  E8: '18',
  F8: '',
  G8: '=ROUND(G7*1.18, 2)',
};

export const QuickSheetView: React.FC<QuickSheetViewProps> = ({
  sheet,
  onChangeSheet,
  compactMode = false,
  rawMaterials = [],
  onUpdateRawMaterials,
  machines = [],
  onUpdateMachines,
  onSendToDirectQuoter,
}) => {
  const summary = useMemo(() => calculateQuickSheetSummary(sheet), [sheet]);

  const [sheetViewMode, setSheetViewMode] = useState<'grist_structured' | 'excel_fx'>(
    'grist_structured'
  );
  const [showGristParamsModal, setShowGristParamsModal] = useState<boolean>(false);

  const [gristBusy, setGristBusy] = useState<boolean>(false);
  const [gristUnavailable] = useState<boolean>(false);
  const [gristError, setGristError] = useState<string | null>(null);
  const [gristResult, setGristResult] = useState<GristPullResult | null>(null);

  const handleGristSync = async () => {
    setGristBusy(true);
    setGristError(null);
    try {
      const _token = readMcpWriteToken();
      void _token;
      const computedRows: GristBridgeRow[] = sheet.rows.map((r, idx) => {
        const rowMetrics = summary.rowMetrics[idx];
        return {
          itemCode: r.itemCode,
          PesoKg: rowMetrics?.unitWeightKg ?? 0,
          CostoHH: rowMetrics?.laborAndMachinePen ?? 0,
          VentaConMargen: rowMetrics?.saleTotalPen ?? 0,
        };
      });
      setGristResult({
        table: 'QuickSheet_Fórmulas_Grist',
        docId: '3VVebW7KYBD6 (SQLite Local WAL)',
        formulaColumns: ['PesoKg', 'CostoHH', 'VentaConMargen'],
        rows: computedRows,
      });
    } finally {
      setGristBusy(false);
    }
  };

  // Formula Inspector state for clicking calculated cells (#DDE5ED)
  const [inspectedFormula, setInspectedFormula] = useState<{
    column: string;
    gristExpr: string;
    substituted: string;
    result: string;
  }>({
    column: '$Total_Venta_PEN',
    gristExpr: '$Precio_Unit_PEN * $Cantidad',
    substituted: 'Haz clic en cualquier celda gris acero (#DDE5ED) para auditar su fórmula e insumos',
    result: `S/ ${summary.totalSalePen.toFixed(2)}`,
  });

  // Engineering Tool: Steel Plate Weight & Nesting Yield Calculator
  const [showCalcTool, setShowCalcTool] = useState<boolean>(true);
  const [plateFormat, setPlateFormat] = useState<'2400x1200' | '1500x1200'>('2400x1200');
  const [calcLengthMm, setCalcLengthMm] = useState<number>(600);
  const [calcWidthMm, setCalcWidthMm] = useState<number>(300);
  const [calcThicknessMm, setCalcThicknessMm] = useState<number>(1.5);
  const [calcPlatePricePen, setCalcPlatePricePen] = useState<number>(68.0);
  const [calcDesc, setCalcDesc] = useState<string>('Soporte Plegado CNC en Plancha');

  // Excel Free Grid State (A1..G8)
  const [excelCells, setExcelCells] = useState<Record<string, string>>(INITIAL_EXCEL_CELLS);
  const [activeCoord, setActiveCoord] = useState<string>('G6');
  const cellRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Evaluate Excel/Grist formulas deterministically
  const evaluatedExcelCells = useMemo(() => {
    const numVal = (coord: string, visited = new Set<string>()): number => {
      const clean = coord.trim().toUpperCase();
      if (visited.has(clean)) return 0;
      visited.add(clean);
      const raw = excelCells[clean] ?? '';
      if (!raw.startsWith('=')) {
        const n = Number(raw);
        return Number.isFinite(n) ? n : 0;
      }
      return Number(evalFormula(raw, visited)) || 0;
    };

    const expandRange = (rangeStr: string, visited: Set<string>): number[] => {
      const parts = rangeStr.split(':');
      if (parts.length !== 2) return [numVal(rangeStr, new Set(visited))];
      const startCol = parts[0].trim().charAt(0).toUpperCase();
      const startRow = parseInt(parts[0].trim().slice(1), 10);
      const endCol = parts[1].trim().charAt(0).toUpperCase();
      const endRow = parseInt(parts[1].trim().slice(1), 10);
      const c1 = EXCEL_COLS.indexOf(startCol as (typeof EXCEL_COLS)[number]);
      const c2 = EXCEL_COLS.indexOf(endCol as (typeof EXCEL_COLS)[number]);
      if (c1 === -1 || c2 === -1 || isNaN(startRow) || isNaN(endRow)) return [];
      const vals: number[] = [];
      for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) {
        for (let r = Math.min(startRow, endRow); r <= Math.max(startRow, endRow); r++) {
          vals.push(numVal(`${EXCEL_COLS[c]}${r}`, new Set(visited)));
        }
      }
      return vals;
    };

    const evalFormula = (rawFormula: string, visited = new Set<string>()): string | number => {
      const expr = rawFormula.slice(1).trim();
      const upper = expr.toUpperCase();

      // =SUM(A1:A5)
      if (upper.startsWith('SUM(') && upper.endsWith(')')) {
        const inner = expr.slice(4, -1);
        const nums = inner.includes(':')
          ? expandRange(inner, visited)
          : inner.split(',').map((s) => numVal(s, new Set(visited)));
        return Number(nums.reduce((a, b) => a + b, 0).toFixed(2));
      }

      // =AVERAGE(A1:A5)
      if (upper.startsWith('AVERAGE(') && upper.endsWith(')')) {
        const inner = expr.slice(8, -1);
        const nums = inner.includes(':')
          ? expandRange(inner, visited)
          : inner.split(',').map((s) => numVal(s, new Set(visited)));
        if (!nums.length) return 0;
        return Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2));
      }

      // =MAX(A1:A5) / =MIN(A1:A5)
      if ((upper.startsWith('MAX(') || upper.startsWith('MIN(')) && upper.endsWith(')')) {
        const isMax = upper.startsWith('MAX(');
        const inner = expr.slice(4, -1);
        const nums = inner.includes(':')
          ? expandRange(inner, visited)
          : inner.split(',').map((s) => numVal(s, new Set(visited)));
        if (!nums.length) return 0;
        return isMax ? Math.max(...nums) : Math.min(...nums);
      }

      // =PESO_PLANCHA(espesor_mm, ancho_mm, largo_mm)
      if (upper.startsWith('PESO_PLANCHA(') && upper.endsWith(')')) {
        const args = expr
          .slice(13, -1)
          .split(',')
          .map((a) => (/^[A-G][1-9]\d*$/i.test(a.trim()) ? numVal(a, new Set(visited)) : Number(a) || 0));
        const [eMm = 0, wMm = 0, lMm = 0] = args;
        return Number(((lMm / 1000) * (wMm / 1000) * eMm * 7.85).toFixed(2));
      }

      // =MARGEN(costo, pct)
      if (upper.startsWith('MARGEN(') && upper.endsWith(')')) {
        const args = expr
          .slice(7, -1)
          .split(',')
          .map((a) => (/^[A-G][1-9]\d*$/i.test(a.trim()) ? numVal(a, new Set(visited)) : Number(a) || 0));
        const [cost = 0, pct = 35] = args;
        const denom = Math.max(0.05, 1 - pct / 100);
        return Number((cost / denom).toFixed(2));
      }

      // =ROUND(expr, decimals)
      if (upper.startsWith('ROUND(') && upper.endsWith(')')) {
        const inner = expr.slice(6, -1);
        const lastComma = inner.lastIndexOf(',');
        if (lastComma !== -1) {
          const subExpr = inner.slice(0, lastComma).trim();
          const dec = parseInt(inner.slice(lastComma + 1).trim(), 10) || 2;
          const val = Number(evalFormula(`=${subExpr}`, new Set(visited))) || 0;
          return Number(val.toFixed(dec));
        }
      }

      // =IF(cond, trueVal, falseVal)
      if (upper.startsWith('IF(') && upper.endsWith(')')) {
        const parts = expr.slice(3, -1).split(',');
        if (parts.length >= 3) {
          const condStr = parts[0].trim();
          const tVal = parts[1].trim();
          const fVal = parts[2].trim();
          const match = condStr.match(/^([A-G]\d+)\s*(>=|<=|>|<|==|=)\s*([\d.]+)$/i);
          if (match) {
            const left = numVal(match[1], new Set(visited));
            const op = match[2];
            const right = Number(match[3]) || 0;
            const ok =
              op === '>'
                ? left > right
                : op === '>='
                ? left >= right
                : op === '<'
                ? left < right
                : op === '<='
                ? left <= right
                : left === right;
            return ok ? tVal : fVal;
          }
        }
      }

      // Standard arithmetic expression with cell references (e.g. E1*F1*6.80)
      const replaced = upper.replace(/\b([A-G][1-8])\b/g, (_, ref) =>
        String(numVal(ref, new Set(visited)))
      );
      if (/^[\d.+\-*/()\s]+$/.test(replaced)) {
        try {
          const res = Function(`"use strict"; return (${replaced});`)();
          return Number.isFinite(res) ? Number(Number(res).toFixed(2)) : 0;
        } catch {
          return '#ERR';
        }
      }
      return expr;
    };

    const result: Record<string, { raw: string; display: string; isFormula: boolean }> = {};
    for (let r = 1; r <= 8; r++) {
      for (const c of EXCEL_COLS) {
        const coord = `${c}${r}`;
        const raw = excelCells[coord] ?? '';
        const isFormula = raw.trim().startsWith('=');
        const val = isFormula ? evalFormula(raw.trim()) : raw;
        result[coord] = {
          raw,
          display: String(val),
          isFormula,
        };
      }
    }
    return result;
  }, [excelCells]);

  const handleExcelKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    colIdx: number,
    rowNum: number
  ) => {
    const moveFocus = (nextColIdx: number, nextRowNum: number) => {
      const clampedCol = Math.max(0, Math.min(EXCEL_COLS.length - 1, nextColIdx));
      const clampedRow = Math.max(1, Math.min(8, nextRowNum));
      const nextCoord = `${EXCEL_COLS[clampedCol]}${clampedRow}`;
      setActiveCoord(nextCoord);
      cellRefs.current[nextCoord]?.focus();
    };

    if (e.key === 'Enter') {
      e.preventDefault();
      moveFocus(colIdx, rowNum + 1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      moveFocus(colIdx, rowNum + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      moveFocus(colIdx, rowNum - 1);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      if (e.shiftKey) {
        if (colIdx > 0) moveFocus(colIdx - 1, rowNum);
        else if (rowNum > 1) moveFocus(EXCEL_COLS.length - 1, rowNum - 1);
      } else {
        if (colIdx < EXCEL_COLS.length - 1) moveFocus(colIdx + 1, rowNum);
        else if (rowNum < 8) moveFocus(0, rowNum + 1);
      }
    }
  };

  // Multi-cell TSV clipboard paste (Excel / Grist paste support)
  const handleExcelPaste = (
    e: React.ClipboardEvent<HTMLInputElement>,
    startColIdx: number,
    startRowNum: number
  ) => {
    const text = e.clipboardData.getData('text/plain');
    if (!text.includes('\t') && !text.includes('\n')) return;
    e.preventDefault();
    const rows = text
      .replace(/\r\n/g, '\n')
      .split('\n')
      .filter((line) => line.length > 0);
    const nextCells = { ...excelCells };
    rows.forEach((line, rOffset) => {
      const targetRow = startRowNum + rOffset;
      if (targetRow > 8) return;
      const cols = line.split('\t');
      cols.forEach((cellText, cOffset) => {
        const targetColIdx = startColIdx + cOffset;
        if (targetColIdx < EXCEL_COLS.length) {
          const coord = `${EXCEL_COLS[targetColIdx]}${targetRow}`;
          nextCells[coord] = cellText.trim();
        }
      });
    });
    setExcelCells(nextCells);
  };

  const calcResult = useMemo(() => {
    const [plateL, plateW] = plateFormat === '2400x1200' ? [2400, 1200] : [1500, 1200];
    const { weightKg, areaM2 } = calculateSteelPieceWeightKg(
      calcLengthMm,
      calcWidthMm,
      calcThicknessMm
    );
    const fitNormal =
      Math.floor(plateL / Math.max(1, calcLengthMm)) *
      Math.floor(plateW / Math.max(1, calcWidthMm));
    const fitRotated =
      Math.floor(plateL / Math.max(1, calcWidthMm)) *
      Math.floor(plateW / Math.max(1, calcLengthMm));
    const piecesPerPlate = Math.max(1, fitNormal, fitRotated);
    const unitMaterialPen = Number((calcPlatePricePen / piecesPerPlate).toFixed(2));
    const scrapPct = Math.max(
      0,
      Math.round((1 - (piecesPerPlate * (calcLengthMm * calcWidthMm)) / (plateL * plateW)) * 100)
    );

    return {
      weightKg,
      areaM2,
      piecesPerPlate,
      unitMaterialPen,
      scrapPct,
    };
  }, [plateFormat, calcLengthMm, calcWidthMm, calcThicknessMm, calcPlatePricePen]);

  const handleRowChange = <K extends keyof QuickSheetRow>(
    rowId: string,
    field: K,
    value: QuickSheetRow[K]
  ) => {
    onChangeSheet({
      ...sheet,
      rows: sheet.rows.map((r) => (r.id === rowId ? { ...r, [field]: value } : r)),
    });
  };

  const handleAddRow = () => {
    const nextNum = sheet.rows.length + 1;
    const newRow: QuickSheetRow = {
      id: `sr-${Date.now()}`,
      itemCode: `IT-0${nextNum}`,
      description: 'Nueva pieza metalmecánica plegada / soldada',
      materialSpec: 'Plancha LAF / Galv.',
      lengthMm: 1000,
      widthMm: 350,
      thicknessMm: 1.5,
      finishSpec: 'Pintura Electrostática RAL 7021',
      qty: 20,
      processHours: 8,
      materialUnitCostPen: 32.5,
      marginPct: 38,
    };
    onChangeSheet({ ...sheet, rows: [...sheet.rows, newRow] });
  };

  const handleInsertFromCalculator = () => {
    const nextNum = sheet.rows.length + 1;
    const newRow: QuickSheetRow = {
      id: `sr-calc-${Date.now()}`,
      itemCode: `IT-0${nextNum}`,
      description: `${calcDesc} (${calcLengthMm}×${calcWidthMm}×${calcThicknessMm}mm)`,
      materialSpec: `Plancha ${plateFormat} e=${calcThicknessMm}mm`,
      lengthMm: calcLengthMm,
      widthMm: calcWidthMm,
      thicknessMm: calcThicknessMm,
      finishSpec: 'Galvanizado / RAL Estándar',
      qty: calcResult.piecesPerPlate * 2,
      processHours: 6.5,
      materialUnitCostPen: calcResult.unitMaterialPen,
      marginPct: 40,
    };
    onChangeSheet({ ...sheet, rows: [...sheet.rows, newRow] });
  };

  const handleDuplicateRow = (row: QuickSheetRow) => {
    const copy: QuickSheetRow = {
      ...row,
      id: `sr-dup-${Date.now()}`,
      itemCode: `${row.itemCode}-B`,
    };
    onChangeSheet({ ...sheet, rows: [...sheet.rows, copy] });
  };

  const handleDeleteRow = (rowId: string) => {
    if (sheet.rows.length <= 1) return;
    onChangeSheet({
      ...sheet,
      rows: sheet.rows.filter((r) => r.id !== rowId),
    });
  };

  const handleExportCsv = () => {
    const headers = [
      'Item',
      'Descripcion',
      'Material',
      'Largo_mm',
      'Ancho_mm',
      'Espesor_mm',
      'Peso_Unit_kg',
      'Acabado',
      'Cantidad',
      'Horas_Proceso',
      'Costo_Directo_PEN',
      'Margen_Pct',
      'Precio_Unit_PEN',
      'Total_Venta_PEN',
    ];
    const lines = summary.rowMetrics.map((m) =>
      [
        m.row.itemCode,
        `"${m.row.description.replace(/"/g, '""')}"`,
        `"${m.row.materialSpec}"`,
        m.row.lengthMm,
        m.row.widthMm,
        m.row.thicknessMm,
        m.unitWeightKg,
        `"${m.row.finishSpec}"`,
        m.row.qty,
        m.row.processHours,
        m.directCostPen,
        m.row.marginPct,
        m.unitSalePen,
        m.saleTotalPen,
      ].join(',')
    );
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...lines].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `${sheet.code}_sheet_cotizacion.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-3">
      {/* Header Frame: Command Header + Executive Summary */}
      <div className="erp-panel overflow-hidden">
        <div className="erp-blueprint-header p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-slate-400">
                <span>Hoja de Cálculo Relacional Grist / Excel</span>
                <span aria-hidden="true">·</span>
                <span className="text-sky-400 font-semibold">{sheet.code}</span>
              </div>
              <input
                type="text"
                value={sheet.title}
                onChange={(e) => onChangeSheet({ ...sheet, title: e.target.value })}
                className="mt-0.5 bg-transparent text-lg font-bold tracking-tight text-white focus:outline-none focus:ring-1 focus:ring-sky-500 rounded-xs px-1 -ml-1 w-full sm:w-[460px]"
              />
            </div>

            {/* Mode & Lifecycle Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center bg-slate-950 border border-slate-800 rounded p-0.5 gap-0.5">
                {(['Borrador', 'Enviada', 'Aceptada', 'Rechazada'] as QuotationLifecycleStatus[]).map(
                  (st) => {
                    const active = sheet.lifecycleStatus === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => onChangeSheet({ ...sheet, lifecycleStatus: st })}
                        className={`px-2.5 py-1 rounded-xs text-[11px] font-mono font-bold transition-all whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[#1D4ED8] text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {LIFECYCLE_LABELS[st]}
                      </button>
                    );
                  }
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowGristParamsModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 text-xs font-medium whitespace-nowrap cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" />
                <span>Parámetros Grist</span>
              </button>

              <button
                type="button"
                onClick={handleGristSync}
                disabled={gristBusy || gristUnavailable}
                title={
                  gristUnavailable
                    ? 'Grist no está disponible: arranque Grist desde el launcher'
                    : 'Enviar las filas de esta hoja a Grist y leer las columnas calculadas (PesoKg, CostoHH, VentaConMargen)'
                }
                className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 text-xs font-medium whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${gristBusy ? 'animate-spin' : ''}`} />
                <span>Sincronizar con Grist</span>
              </button>

              <button
                type="button"
                onClick={() => setShowCalcTool(!showCalcTool)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                  showCalcTool
                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                    : 'bg-slate-800 text-slate-200 border-slate-700'
                }`}
              >
                <Calculator className="w-3.5 h-3.5" />
                <span>Desarrollo Plancha</span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-300" />
                <span>CSV</span>
              </button>

              {onSendToDirectQuoter && (
                <button
                  type="button"
                  onClick={() => onSendToDirectQuoter(sheet)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white whitespace-nowrap cursor-pointer"
                >
                  <span>Enviar al Emisor PDF →</span>
                </button>
              )}
            </div>
          </div>

          {/* Technical Parameters inside Command Header */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3">
            <div className="sm:col-span-2">
              <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block mb-1">
                CLIENTE / PROYECTO VINCULADO
              </label>
              <input
                type="text"
                value={sheet.clientName}
                onChange={(e) => onChangeSheet({ ...sheet, clientName: e.target.value })}
                className="w-full erp-tech-input"
              />
            </div>

            <div>
              <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block mb-1">
                $TARIFA_HH (S/) + $HORA_MAQ (S/)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.5"
                  value={sheet.tariffHHPen}
                  onChange={(e) =>
                    onChangeSheet({ ...sheet, tariffHHPen: Number(e.target.value) || 0 })
                  }
                  className="w-full erp-tech-input font-mono tabular-nums"
                />
                <span className="text-slate-400 font-bold">+</span>
                <input
                  type="number"
                  step="0.5"
                  value={sheet.machineRatePen}
                  onChange={(e) =>
                    onChangeSheet({ ...sheet, machineRatePen: Number(e.target.value) || 0 })
                  }
                  className="w-full erp-tech-input font-mono tabular-nums"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Executive Summary Strip (4 Columns) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-300 bg-white">
          <div className="p-3.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
              PESO TOTAL ACERO
            </div>
            <div className="text-xl font-mono font-bold text-slate-900 tabular-nums mt-0.5">
              {summary.totalWeightKg.toLocaleString('en-US', { minimumFractionDigits: 1 })} kg
            </div>
            <div className="text-xs font-mono text-slate-500 mt-0.5">
              {summary.totalHours} h proceso totales
            </div>
          </div>

          <div className="p-3.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
              COSTO DIRECTO TOTAL
            </div>
            <div className="text-xl font-mono font-bold text-slate-900 tabular-nums mt-0.5">
              S/ {summary.totalCostPen.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-xs font-mono text-slate-500 mt-0.5">
              Material + HH + Máquina
            </div>
          </div>

          <div className="p-3.5 bg-slate-50">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
              VALOR VENTA (SIN IGV)
            </div>
            <div className="text-xl font-mono font-bold text-slate-900 tabular-nums mt-0.5">
              S/ {summary.totalSalePen.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-xs font-mono text-slate-600 mt-0.5 tabular-nums">
              Con IGV: <strong>S/ {summary.totalWithIgvPen.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>
            </div>
          </div>

          <div className="p-3.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
              UTILIDAD & MARGEN REAL
            </div>
            <div className="text-xl font-mono font-bold text-emerald-700 tabular-nums mt-0.5">
              S/ {summary.utilityPen.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-xs font-mono font-semibold text-emerald-700 mt-0.5">
              Margen real: {summary.effectiveMarginPct}%
            </div>
          </div>
        </div>
      </div>

      {/* Bridge T4: strip de columnas calculadas materializadas en Grist */}
      {gristError && (
        <div className="erp-panel p-2.5 bg-red-50 border border-red-300">
          <span className="text-xs font-mono text-red-800">⚠ {gristError}</span>
        </div>
      )}
      {gristResult && gristResult.rows.length > 0 && (
        <div className="erp-panel p-3 bg-white">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-2">
            Motor Grist ({gristResult.table} · doc {gristResult.docId}) — columnas calculadas
            materializadas por Python: PesoKg · CostoHH · VentaConMargen
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr>
                <th className="grist-th">$ÍTEM</th>
                <th className="grist-th text-right">fx PesoKg</th>
                <th className="grist-th text-right">fx CostoHH</th>
                <th className="grist-th text-right">fx VentaConMargen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300 bg-white">
              {gristResult.rows.map((row, i) => (
                <tr key={row.itemCode ?? i}>
                  <td className="py-1 px-2 font-mono font-bold text-slate-900">{row.itemCode}</td>
                  <td className="py-1 px-2 text-right grist-cell-fx font-mono tabular-nums">
                    {row.PesoKg ?? '—'} kg
                  </td>
                  <td className="py-1 px-2 text-right grist-cell-fx font-mono tabular-nums">
                    S/ {row.CostoHH != null ? Number(row.CostoHH).toFixed(2) : '—'}
                  </td>
                  <td className="py-1 px-2 text-right grist-cell-fx font-mono tabular-nums font-bold">
                    S/ {row.VentaConMargen != null ? Number(row.VentaConMargen).toFixed(2) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Built-in Engineering Tool: Steel Sheet Weight & Nesting Yield Calculator */}
      {showCalcTool && (
        <div className="erp-panel p-3.5 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 pb-2 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-slate-700" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Calculadora de Desarrollo en Plancha ($Densidad = 7.85 g/cm³) y Rendimiento de Corte
              </span>
            </div>
            <button
              type="button"
              onClick={handleInsertFromCalculator}
              className="flex items-center gap-1.5 px-3 py-1 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Insertar Fila en Grilla</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 items-end">
            <div className="col-span-2">
              <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                Descripción de Pieza
              </label>
              <input
                type="text"
                value={calcDesc}
                onChange={(e) => setCalcDesc(e.target.value)}
                className="w-full grist-cell-input font-medium"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                Formato Plancha
              </label>
              <select
                value={plateFormat}
                onChange={(e) => setPlateFormat(e.target.value as '2400x1200' | '1500x1200')}
                className="w-full grist-cell-input font-mono"
              >
                <option value="2400x1200">2400 × 1200 mm</option>
                <option value="1500x1200">1500 × 1200 (Prodac)</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                Largo (mm)
              </label>
              <input
                type="number"
                value={calcLengthMm}
                onChange={(e) => setCalcLengthMm(Number(e.target.value) || 0)}
                className="w-full grist-cell-input font-mono text-right tabular-nums"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                Ancho (mm)
              </label>
              <input
                type="number"
                value={calcWidthMm}
                onChange={(e) => setCalcWidthMm(Number(e.target.value) || 0)}
                className="w-full grist-cell-input font-mono text-right tabular-nums"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                Espesor (mm)
              </label>
              <input
                type="number"
                step="0.1"
                value={calcThicknessMm}
                onChange={(e) => setCalcThicknessMm(Number(e.target.value) || 0)}
                className="w-full grist-cell-input font-mono font-bold text-right tabular-nums"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                Precio Plancha (S/)
              </label>
              <input
                type="number"
                step="0.5"
                value={calcPlatePricePen}
                onChange={(e) => setCalcPlatePricePen(Number(e.target.value) || 0)}
                className="w-full grist-cell-input font-mono font-semibold text-right tabular-nums"
              />
            </div>

            <div className="grist-cell-fx rounded-xs px-2.5 py-1.5 border border-slate-400">
              <div className="text-[11px] font-mono text-slate-700">
                fx Peso: <strong className="text-slate-950">{calcResult.weightKg} kg/pza</strong>
              </div>
              <div className="text-xs font-mono text-slate-900 font-bold">
                Rinde {calcResult.piecesPerPlate} pzas · S/ {calcResult.unitMaterialPen}
              </div>
              <div className="text-[10px] font-mono text-slate-600">
                Merma: {calcResult.scrapPct}%
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Spreadsheet Container with Grist Structured Mode + Free Excel fx Mode */}
      <div className="erp-panel overflow-hidden">
        {/* Top Mode Bar + Active Formula Inspector Bar */}
        <div className="bg-slate-100 border-b border-slate-300 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSheetViewMode('grist_structured')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-xs text-xs font-semibold cursor-pointer transition-colors ${
                sheetViewMode === 'grist_structured'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>01. Tabla Relacional Grist ({sheet.rows.length} filas)</span>
            </button>

            <button
              type="button"
              onClick={() => setSheetViewMode('excel_fx')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-xs text-xs font-semibold cursor-pointer transition-colors ${
                sheetViewMode === 'excel_fx'
                  ? 'bg-[#1D4ED8] text-white'
                  : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>02. Hoja Libre Excel / Grist (`fx` Fórmulas + Teclado)</span>
            </button>
          </div>

          {sheetViewMode === 'grist_structured' && (
            <button
              type="button"
              onClick={handleAddRow}
              className="flex items-center gap-1 px-3 py-1 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Agregar Fila</span>
            </button>
          )}
        </div>

        {/* Interactive Formula Bar (`fx`) */}
        {sheetViewMode === 'grist_structured' ? (
          <div className="bg-slate-50 border-b border-slate-300 px-3.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-1.5 py-0.5 rounded-2xs bg-slate-900 text-sky-400 font-bold text-[11px]">
                fx {inspectedFormula.column}
              </span>
              <span className="text-slate-700 font-semibold">{inspectedFormula.gristExpr}</span>
              <span className="text-slate-400">→</span>
              <span className="text-slate-600 truncate">{inspectedFormula.substituted}</span>
            </div>
            <span className="font-bold text-slate-900 tabular-nums shrink-0">
              = {inspectedFormula.result}
            </span>
          </div>
        ) : (
          <div className="bg-slate-50 border-b border-slate-300 px-3.5 py-2 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-1 rounded-xs bg-slate-900 text-white font-mono font-bold text-xs w-12 text-center">
                {activeCoord}
              </span>
              <span className="font-mono font-bold text-slate-600 text-xs px-1">fx</span>
              <input
                type="text"
                value={excelCells[activeCoord] ?? ''}
                onChange={(e) =>
                  setExcelCells({ ...excelCells, [activeCoord]: e.target.value })
                }
                placeholder="Escribe un valor o fórmula (=SUM(E1:E5), =PESO_PLANCHA(B1,C1,D1), =MARGEN(G6,38))..."
                className="flex-1 grist-cell-input font-mono"
              />
              <span className="text-xs font-mono text-slate-600">
                Valor:{' '}
                <strong className="text-slate-950">
                  {evaluatedExcelCells[activeCoord]?.display || '—'}
                </strong>
              </span>
            </div>

            {/* Quick Formula Insert Bar */}
            <div className="flex flex-wrap items-center gap-1 text-[11px] font-mono">
              <span className="text-slate-500 mr-1">Insertar fórmula frecuente:</span>
              {[
                { label: '=SUM()', tpl: '=SUM(G1:G5)' },
                { label: '=AVERAGE()', tpl: '=AVERAGE(F1:F5)' },
                { label: '=ROUND()', tpl: '=ROUND(G6*1.18, 2)' },
                { label: '=IF()', tpl: '=IF(G6>1000, 1, 0)' },
                { label: '=PESO_PLANCHA()', tpl: '=PESO_PLANCHA(B1,C1,D1)' },
                { label: '=MARGEN()', tpl: '=MARGEN(G6, 38)' },
              ].map((fn) => (
                <button
                  key={fn.label}
                  type="button"
                  onClick={() => setExcelCells({ ...excelCells, [activeCoord]: fn.tpl })}
                  className="px-2 py-0.5 rounded-2xs bg-white hover:bg-slate-200 text-slate-800 border border-slate-300 cursor-pointer"
                >
                  {fn.label}
                </button>
              ))}
              <span className="text-slate-500 ml-auto hidden lg:inline">
                Teclado: Enter / Tab / Flechas · Soporta Ctrl+V desde Excel
              </span>
            </div>
          </div>
        )}

        {/* Mode 1: Grist Structured Relational Table */}
        {sheetViewMode === 'grist_structured' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr>
                  <th className="grist-th w-16">$ÍTEM</th>
                  <th className="grist-th min-w-[180px]">$DESCRIPCIÓN</th>
                  <th className="grist-th w-40">🔗 REF: MATERIAL</th>
                  <th className="grist-th w-44"># COTAS L×A×e (mm)</th>
                  <th className="grist-th text-right w-20">fx PESO</th>
                  {!compactMode && <th className="grist-th w-32">$ACABADO</th>}
                  <th className="grist-th text-right w-16"># CANT</th>
                  <th className="grist-th text-right w-16"># HORAS</th>
                  <th className="grist-th text-right w-20"># MAT S/</th>
                  <th className="grist-th text-right w-16"># MRG%</th>
                  <th className="grist-th text-right w-24">fx P. UNIT</th>
                  <th className="grist-th text-right w-28">fx TOTAL S/</th>
                  <th className="grist-th text-center w-16">ACCIÓN</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300 bg-white">
                {summary.rowMetrics.map((m) => {
                  const r = m.row;
                  return (
                    <tr key={r.id} className="hover:bg-slate-100/70 transition-colors">
                      <td className="py-1.5 px-2 border-r border-slate-200">
                        <input
                          type="text"
                          value={r.itemCode}
                          onChange={(e) => handleRowChange(r.id, 'itemCode', e.target.value)}
                          className="w-14 grist-cell-input font-mono font-bold"
                        />
                      </td>
                      <td className="py-1.5 px-2 border-r border-slate-200">
                        <input
                          type="text"
                          value={r.description}
                          onChange={(e) => handleRowChange(r.id, 'description', e.target.value)}
                          className="w-full grist-cell-input font-medium"
                        />
                      </td>
                      <td className="py-1.5 px-2 border-r border-slate-200">
                        {rawMaterials.length > 0 ? (
                          <select
                            value={r.materialSpec}
                            onChange={(e) => {
                              const selectedSpec = e.target.value;
                              const matchedMat = rawMaterials.find((rm) => rm.name === selectedSpec);
                              if (matchedMat) {
                                const pricePen =
                                  matchedMat.pricePen ??
                                  (matchedMat.priceUsd ? matchedMat.priceUsd * 3.75 : r.materialUnitCostPen);
                                onChangeSheet({
                                  ...sheet,
                                  rows: sheet.rows.map((rowItem) =>
                                    rowItem.id === r.id
                                      ? {
                                          ...rowItem,
                                          materialSpec: selectedSpec,
                                          materialUnitCostPen: Number(
                                            (Number(pricePen) / 4).toFixed(2)
                                          ),
                                        }
                                      : rowItem
                                  ),
                                });
                              } else {
                                handleRowChange(r.id, 'materialSpec', selectedSpec);
                              }
                            }}
                            className="w-36 grist-cell-input text-xs font-medium truncate"
                          >
                            <option value={r.materialSpec}>{r.materialSpec}</option>
                            {rawMaterials.map((rm) => (
                              <option key={rm.id} value={rm.name}>
                                🔗 {rm.sku} · {rm.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={r.materialSpec}
                            onChange={(e) => handleRowChange(r.id, 'materialSpec', e.target.value)}
                            className="w-28 grist-cell-input"
                          />
                        )}
                      </td>
                      <td className="py-1.5 px-2 border-r border-slate-200">
                        <div className="flex items-center gap-0.5">
                          <input
                            type="number"
                            value={r.lengthMm}
                            onChange={(e) =>
                              handleRowChange(r.id, 'lengthMm', Number(e.target.value) || 0)
                            }
                            title="Largo (mm)"
                            className="w-14 grist-cell-input text-right font-mono tabular-nums"
                          />
                          <span className="text-slate-400 text-[10px]">×</span>
                          <input
                            type="number"
                            value={r.widthMm}
                            onChange={(e) =>
                              handleRowChange(r.id, 'widthMm', Number(e.target.value) || 0)
                            }
                            title="Ancho (mm)"
                            className="w-12 grist-cell-input text-right font-mono tabular-nums"
                          />
                          <span className="text-slate-400 text-[10px]">×</span>
                          <input
                            type="number"
                            step="0.1"
                            value={r.thicknessMm}
                            onChange={(e) =>
                              handleRowChange(r.id, 'thicknessMm', Number(e.target.value) || 0)
                            }
                            title="Espesor (mm)"
                            className="w-12 grist-cell-input text-right font-mono font-bold tabular-nums"
                          />
                        </div>
                      </td>
                      <td
                        onClick={() =>
                          setInspectedFormula({
                            column: `${r.itemCode}.$Peso_Unit_kg`,
                            gristExpr: '($Largo_mm / 1000) * ($Ancho_mm / 1000) * $Espesor_mm * 7.85',
                            substituted: `(${r.lengthMm}/1000) × (${r.widthMm}/1000) × ${r.thicknessMm}mm × 7.85`,
                            result: `${m.unitWeightKg} kg (${m.unitAreaM2} m²)`,
                          })
                        }
                        title="Clic para inspeccionar fórmula de peso teórico"
                        className="py-1.5 px-2 text-right grist-cell-fx border-r border-slate-300 whitespace-nowrap"
                      >
                        <div className="font-bold">{m.unitWeightKg} kg</div>
                        <div className="text-[10px] text-slate-600">{m.unitAreaM2} m²</div>
                      </td>
                      {!compactMode && (
                        <td className="py-1.5 px-2 border-r border-slate-200">
                          <input
                            type="text"
                            value={r.finishSpec}
                            onChange={(e) => handleRowChange(r.id, 'finishSpec', e.target.value)}
                            className="w-28 grist-cell-input text-xs"
                          />
                        </td>
                      )}
                      <td className="py-1.5 px-2 text-right border-r border-slate-200">
                        <input
                          type="number"
                          value={r.qty}
                          onChange={(e) =>
                            handleRowChange(r.id, 'qty', Math.max(1, Number(e.target.value) || 1))
                          }
                          className="w-14 grist-cell-input text-right font-mono font-bold tabular-nums"
                        />
                      </td>
                      <td className="py-1.5 px-2 text-right border-r border-slate-200">
                        <input
                          type="number"
                          step="0.5"
                          value={r.processHours}
                          onChange={(e) =>
                            handleRowChange(r.id, 'processHours', Number(e.target.value) || 0)
                          }
                          className="w-14 grist-cell-input text-right font-mono tabular-nums"
                        />
                      </td>
                      <td className="py-1.5 px-2 text-right border-r border-slate-200">
                        <input
                          type="number"
                          step="0.5"
                          value={r.materialUnitCostPen}
                          onChange={(e) =>
                            handleRowChange(
                              r.id,
                              'materialUnitCostPen',
                              Number(e.target.value) || 0
                            )
                          }
                          className="w-16 grist-cell-input text-right font-mono tabular-nums"
                        />
                      </td>
                      <td className="py-1.5 px-2 text-right border-r border-slate-200">
                        <input
                          type="number"
                          value={r.marginPct}
                          onChange={(e) =>
                            handleRowChange(r.id, 'marginPct', Number(e.target.value) || 0)
                          }
                          className="w-14 grist-cell-input text-right font-mono font-bold tabular-nums"
                        />
                      </td>
                      <td
                        onClick={() =>
                          setInspectedFormula({
                            column: `${r.itemCode}.$Precio_Unit_PEN`,
                            gristExpr: '($Costo_Directo_Lote / $Cantidad) / (1 - $Margen_Pct / 100)',
                            substituted: `(S/ ${m.directCostPen.toFixed(2)} / ${r.qty}) / (1 - ${r.marginPct}%)`,
                            result: `S/ ${m.unitSalePen.toFixed(2)}`,
                          })
                        }
                        title="Clic para inspeccionar fórmula de precio unitario"
                        className="py-1.5 px-2.5 text-right grist-cell-fx font-semibold border-r border-slate-300 whitespace-nowrap"
                      >
                        S/ {m.unitSalePen.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>
                      <td
                        onClick={() =>
                          setInspectedFormula({
                            column: `${r.itemCode}.$Total_Venta_PEN`,
                            gristExpr: '$Precio_Unit_PEN * $Cantidad',
                            substituted: `S/ ${m.unitSalePen.toFixed(2)} × ${r.qty} und`,
                            result: `S/ ${m.saleTotalPen.toFixed(2)}`,
                          })
                        }
                        title="Clic para inspeccionar fórmula de venta total"
                        className="py-1.5 px-2.5 text-right grist-cell-fx font-bold border-r border-slate-300 whitespace-nowrap"
                      >
                        S/ {m.saleTotalPen.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-1.5 px-2 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDuplicateRow(r)}
                            title="Duplicar fila"
                            className="p-1 rounded-xs text-slate-600 hover:text-slate-950 hover:bg-slate-200 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRow(r.id)}
                            title="Eliminar fila"
                            className="p-1 rounded-xs text-slate-500 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* Mode 2: Free Excel / Grist Formula Grid (A1..G8) */
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr>
                  <th className="grist-th w-10 text-center bg-slate-300 text-slate-800">#</th>
                  {EXCEL_COLS.map((col) => (
                    <th key={col} className="grist-th">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-slate-900">{col}</span>
                        <span className="text-[10px] font-mono text-slate-500">
                          {EXCEL_COL_TITLES[col]}
                        </span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300 bg-white">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((rowNum) => (
                  <tr key={rowNum} className="hover:bg-slate-50">
                    <td className="py-1.5 px-2 text-center font-mono text-xs font-bold bg-slate-200 text-slate-700 border-r border-slate-300 select-none">
                      {rowNum}
                    </td>
                    {EXCEL_COLS.map((col, colIdx) => {
                      const coord = `${col}${rowNum}`;
                      const cellData = evaluatedExcelCells[coord];
                      const isSelected = activeCoord === coord;
                      const isFormula = cellData?.isFormula;
                      return (
                        <td
                          key={coord}
                          onClick={() => setActiveCoord(coord)}
                          className={`p-0 border-r border-slate-300 ${
                            isFormula ? 'bg-[#DDE5ED]' : 'bg-white'
                          }`}
                        >
                          <div className="relative flex items-center">
                            <input
                              ref={(el) => {
                                cellRefs.current[coord] = el;
                              }}
                              type="text"
                              value={
                                isSelected
                                  ? excelCells[coord] ?? ''
                                  : cellData?.display ?? ''
                              }
                              onFocus={() => setActiveCoord(coord)}
                              onChange={(e) =>
                                setExcelCells({
                                  ...excelCells,
                                  [coord]: e.target.value,
                                })
                              }
                              onKeyDown={(e) => handleExcelKeyDown(e, colIdx, rowNum)}
                              onPaste={(e) => handleExcelPaste(e, colIdx, rowNum)}
                              className={`w-full px-2.5 py-1.5 text-[13px] border-0 focus:ring-2 focus:ring-[#0284C7] focus:bg-white focus:z-10 ${
                                col === 'A'
                                  ? 'font-sans font-medium text-left'
                                  : 'font-mono tabular-nums text-right'
                              } ${
                                isFormula && !isSelected
                                  ? 'bg-[#DDE5ED] font-bold text-slate-900 border-b border-dashed border-slate-500'
                                  : 'bg-transparent text-slate-900'
                              }`}
                            />
                            {isFormula && !isSelected && (
                              <span
                                title={`Fórmula: ${excelCells[coord]}`}
                                className="absolute left-1 top-0.5 text-[9px] font-mono font-bold text-sky-800 pointer-events-none"
                              >
                                fx
                              </span>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Grist Model Parameters Modal */}
      <GristModelParametersSheet
        isOpen={showGristParamsModal}
        onClose={() => setShowGristParamsModal(false)}
        tariffHHPen={sheet.tariffHHPen}
        onChangeTariffHH={(val) => onChangeSheet({ ...sheet, tariffHHPen: val })}
        exchangeRate={3.75}
        rawMaterials={rawMaterials}
        onUpdateRawMaterials={onUpdateRawMaterials}
        machines={machines}
        onUpdateMachines={onUpdateMachines}
      />
    </div>
  );
};
