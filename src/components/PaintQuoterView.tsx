import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Plus,
} from 'lucide-react';
import {
  calculatePaintQuoteSummary,
  generatePaintQuoteCommercialText,
  MachineResource,
  OxidationGrade,
  OxidationMethodSpec,
  PaintParameters,
  PaintPieceLine,
  PaintPowderCatalogItem,
  PaintQuotation,
  RawMaterialItem,
} from '../utils/erpEngine';
import { GristModelParametersSheet } from './GristModelParametersSheet';

interface PaintQuoterViewProps {
  paintQuote: PaintQuotation;
  paintParams: PaintParameters;
  oxidationMethods: OxidationMethodSpec[];
  powderCatalog: PaintPowderCatalogItem[];
  rawMaterials: RawMaterialItem[];
  onUpdateRawMaterials?: (updated: RawMaterialItem[]) => void;
  machines?: MachineResource[];
  onUpdateMachines?: (updated: MachineResource[]) => void;
  exchangeRate: number;
  onUpdatePaintQuote: (updated: PaintQuotation) => void;
  onUpdatePaintParams: (updated: PaintParameters) => void;
  onUpdateOxidationMethods: (updated: OxidationMethodSpec[]) => void;
  onUpdatePowderCatalog: (updated: PaintPowderCatalogItem[]) => void;
  onSendPaintQuoteToDirectQuoter?: (
    paintQuote: PaintQuotation,
    commercialText: string,
    totalNoIgvPen: number
  ) => void;
}

export const PaintQuoterView: React.FC<PaintQuoterViewProps> = ({
  paintQuote,
  paintParams,
  oxidationMethods,
  powderCatalog,
  rawMaterials,
  onUpdateRawMaterials,
  machines = [],
  onUpdateMachines,
  exchangeRate,
  onUpdatePaintQuote,
  onUpdatePaintParams,
  onUpdateOxidationMethods,
  onUpdatePowderCatalog,
  onSendPaintQuoteToDirectQuoter,
}) => {
  const [subTab, setSubTab] = useState<'cotizador' | 'parametros' | 'catalogo'>(
    'cotizador'
  );
  const [expandedPieceIds, setExpandedPieceIds] = useState<string[]>([
    paintQuote.pieces[0]?.id || 'pp-1',
  ]);
  const [copiedText, setCopiedText] = useState(false);
  const [showGristParamsModal, setShowGristParamsModal] = useState(false);

  // New Powder Form
  const [newPowderName, setNewPowderName] = useState('');
  const [newPowderCode, setNewPowderCode] = useState('');
  const [newPowderRal] = useState('RAL 7035');
  const [newPowderPrice, setNewPowderPrice] = useState(18.0);

  const summary = calculatePaintQuoteSummary(
    paintQuote,
    paintParams,
    oxidationMethods,
    powderCatalog,
    rawMaterials,
    exchangeRate
  );

  // Clickable Formula Inspector (`fx`)
  const [activeFxNote, setActiveFxNote] = useState<{
    field: string;
    expr: string;
    detail: string;
    result: string;
  }>({
    field: '$Valor_Venta_Sin_IGV',
    expr: '$Costo_Absorbido_Total / (1 - $Margen_Venta_Pct / 100)',
    detail: `S/ ${summary.absorbedCostTotalPen.toFixed(2)} / (1 - ${paintQuote.marginOnSalePct}%)`,
    result: `S/ ${summary.saleValueNoIgvPen.toFixed(2)}`,
  });

  const commercialText = generatePaintQuoteCommercialText(paintQuote, summary);

  const togglePieceExpand = (id: string) => {
    setExpandedPieceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddPiece = () => {
    const newPiece: PaintPieceLine = {
      id: `pp-${Date.now()}`,
      name: `Estructura Metálica #${paintQuote.pieces.length + 1}`,
      qty: 1,
      areaM2PerUnit: 4.0,
      powderKgOverride: 0.75,
      oxidationGrade: 'G3',
      customDecapadoHH: 1.5,
      notes: 'Grado G3 desoxidado con lija P80 y químico PT-0201',
    };
    onUpdatePaintQuote({
      ...paintQuote,
      pieces: [...paintQuote.pieces, newPiece],
    });
    setExpandedPieceIds((prev) => [...prev, newPiece.id]);
  };

  const handleUpdatePiece = (updated: PaintPieceLine) => {
    onUpdatePaintQuote({
      ...paintQuote,
      pieces: paintQuote.pieces.map((p) => (p.id === updated.id ? updated : p)),
    });
  };

  const handleCopyText = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(commercialText).catch(() => {});
    }
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2500);
  };

  const handleAddPowder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPowderName.trim()) return;
    const item: PaintPowderCatalogItem = {
      id: `pow-${Date.now()}`,
      displayName: newPowderName.trim(),
      commercialCode:
        newPowderCode.trim() ||
        `PINTURA GEMA FZ ${newPowderName.trim().toUpperCase()}`,
      ralCode: newPowderRal,
      finish: 'Liso brillante',
      hexPreview: '#4B5563',
      pricePenPerKg: Number(newPowderPrice) || 18,
      updatedAt: '08/11/2026',
      active: true,
      stockKg: 25,
    };
    onUpdatePowderCatalog([item, ...powderCatalog]);
    setNewPowderName('');
    setNewPowderCode('');
  };

  // Cost distribution %
  const totalAbs = Math.max(0.01, summary.absorbedCostTotalPen);
  const pctPowder = Math.round((summary.powderCostPen / totalAbs) * 100);
  const pctDecapado = Math.round(
    (summary.decapadoAbsorbedCostPen / totalAbs) * 100
  );
  const pctPaintLabor = Math.round(
    ((summary.hangPaintPackCostPen + summary.tankHoursCostPen) / totalAbs) * 100
  );
  const pctOvenGlp = Math.max(
    0,
    100 - pctPowder - pctDecapado - pctPaintLabor
  );

  const missingConsumablesCount = rawMaterials.filter(
    (r) =>
      r.category === 'Abrasivos y Consumibles' &&
      (r.pricePen === null || r.pricePen === 0)
  ).length;

  return (
    <div className="space-y-3">
      {/* Header & Sub-Tabs Bar */}
      <div className="bg-[#0F172A] text-white border border-slate-800 rounded p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 uppercase tracking-wider">
            <span>Recubrimiento Electrostático y Tratamiento Químico</span>
            <span aria-hidden="true">·</span>
            <span className="text-sky-400 font-semibold">Norma G0–G4</span>
          </div>
          <h1 className="text-lg font-bold tracking-tight text-white uppercase mt-0.5">
            Cotizador de Pintura Electrostática y Decapado (Modelo Grist)
          </h1>
        </div>

        {/* Sub-navigation buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-0.5 p-0.5 bg-slate-950 border border-slate-800 rounded">
            <button
              type="button"
              onClick={() => setSubTab('cotizador')}
              className={`px-3 py-1 text-xs font-medium rounded-xs transition-colors cursor-pointer ${
                subTab === 'cotizador'
                  ? 'bg-[#1D4ED8] text-white font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              01. Cotizador y Desglose ({paintQuote.pieces.length} pzas)
            </button>
            <button
              type="button"
              onClick={() => setSubTab('parametros')}
              className={`px-3 py-1 text-xs font-medium rounded-xs transition-colors cursor-pointer ${
                subTab === 'parametros'
                  ? 'bg-[#1D4ED8] text-white font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              02. Parámetros Horno y Grados G0–G4
            </button>
            <button
              type="button"
              onClick={() => setSubTab('catalogo')}
              className={`px-3 py-1 text-xs font-medium rounded-xs transition-colors cursor-pointer ${
                subTab === 'catalogo'
                  ? 'bg-[#1D4ED8] text-white font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              03. Catálogo Pinturas RAL ({powderCatalog.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowGristParamsModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 text-xs font-medium cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" />
            <span>Hoja Parámetros Grist</span>
          </button>
        </div>
      </div>

      {/* Formula Inspector Bar (`fx`) */}
      <div className="erp-panel bg-slate-900 text-white px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-1.5 py-0.5 rounded-2xs bg-[#0284C7] text-white font-bold text-[11px]">
            fx PINTURA
          </span>
          <span className="text-sky-300 font-semibold">{activeFxNote.field}</span>
          <span className="text-slate-300">= {activeFxNote.expr}</span>
          <span className="text-slate-400 truncate">({activeFxNote.detail})</span>
        </div>
        <span className="font-bold text-sky-400 tabular-nums shrink-0">
          = {activeFxNote.result}
        </span>
      </div>

      {subTab === 'cotizador' && (
        <div className="space-y-3">
          {/* Work Metadata Form Card */}
          <div className="erp-panel p-4 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-5">
                <label className="block text-[11px] font-mono font-bold uppercase text-slate-600 mb-1">
                  $TRABAJO_OP
                </label>
                <input
                  type="text"
                  value={paintQuote.workName}
                  onChange={(e) =>
                    onUpdatePaintQuote({
                      ...paintQuote,
                      workName: e.target.value,
                    })
                  }
                  className="w-full grist-cell-input font-semibold"
                />
              </div>

              <div className="sm:col-span-5">
                <label className="block text-[11px] font-mono font-bold uppercase text-slate-600 mb-1">
                  $CLIENTE
                </label>
                <input
                  type="text"
                  value={paintQuote.clientName}
                  onChange={(e) =>
                    onUpdatePaintQuote({
                      ...paintQuote,
                      clientName: e.target.value,
                    })
                  }
                  className="w-full grist-cell-input font-semibold"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-mono font-bold uppercase text-slate-600 mb-1">
                  $FECHA
                </label>
                <input
                  type="date"
                  value={paintQuote.date}
                  onChange={(e) =>
                    onUpdatePaintQuote({ ...paintQuote, date: e.target.value })
                  }
                  className="w-full grist-cell-input font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-mono font-bold uppercase text-slate-600 mb-1">
                  $ESTADO
                </label>
                <select
                  value={paintQuote.status}
                  onChange={(e) =>
                    onUpdatePaintQuote({
                      ...paintQuote,
                      status: e.target.value as PaintQuotation['status'],
                    })
                  }
                  className="w-full grist-cell-input font-semibold"
                >
                  <option value="Cotizando">Cotizando</option>
                  <option value="Emitida">Emitida</option>
                  <option value="En Producción">En Producción</option>
                  <option value="Cerrada">Cerrada</option>
                </select>
              </div>

              <div className="sm:col-span-4">
                <label className="block text-[11px] font-mono font-bold uppercase text-slate-600 mb-1">
                  🔗 REF: PINTURA (CATÁLOGO RAL)
                </label>
                <select
                  aria-label="Seleccionar pintura del trabajo"
                  value={paintQuote.powderId}
                  onChange={(e) =>
                    onUpdatePaintQuote({
                      ...paintQuote,
                      powderId: e.target.value,
                    })
                  }
                  className="w-full grist-cell-input font-semibold"
                >
                  {powderCatalog.map((pw) => (
                    <option key={pw.id} value={pw.id}>
                      🔗 {pw.displayName} · S/ {pw.pricePenPerKg.toFixed(2)}/kg
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-mono font-bold uppercase text-slate-600 mb-1">
                  # $MARGEN % VENTA
                </label>
                <input
                  type="number"
                  min={5}
                  max={80}
                  value={paintQuote.marginOnSalePct}
                  onChange={(e) =>
                    onUpdatePaintQuote({
                      ...paintQuote,
                      marginOnSalePct: Math.max(5, Number(e.target.value) || 40),
                    })
                  }
                  className="w-full grist-cell-input font-mono font-bold text-right tabular-nums"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-mono font-bold uppercase text-slate-600 mb-1">
                  # $TARIFA_HH (S/)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={paintQuote.tariffHHPen}
                  onChange={(e) =>
                    onUpdatePaintQuote({
                      ...paintQuote,
                      tariffHHPen: Math.max(1, Number(e.target.value) || 28.06),
                    })
                  }
                  className="w-full grist-cell-input font-mono font-bold text-right tabular-nums"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="input-horneadas"
                  className="block text-[11px] font-mono font-bold uppercase text-slate-600 mb-1"
                >
                  # $HORNEADAS
                </label>
                <input
                  id="input-horneadas"
                  type="number"
                  min={1}
                  value={paintQuote.forcedBakesCount}
                  onChange={(e) =>
                    onUpdatePaintQuote({
                      ...paintQuote,
                      forcedBakesCount: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="w-full grist-cell-input font-mono font-bold text-right tabular-nums"
                />
              </div>
            </div>

            {/* 4 Quadrant Calculated KPI Grid (#DDE5ED clickable) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-slate-400 rounded-xs overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-slate-400 mt-2">
              <div
                onClick={() =>
                  setActiveFxNote({
                    field: '$Valor_Venta_Sin_IGV',
                    expr: '$Venta_Pintado + $Venta_Decapado',
                    detail: `S/ ${summary.salePaintPen.toFixed(2)} + S/ ${summary.saleDecapadoPen.toFixed(2)}`,
                    result: `S/ ${summary.saleValueNoIgvPen.toFixed(2)}`,
                  })
                }
                className="p-3.5 grist-cell-fx"
              >
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-600">
                  fx VALOR VENTA (SIN IGV)
                </div>
                <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-950 mt-0.5">
                  S/ {summary.saleValueNoIgvPen.toFixed(2)}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-slate-700">
                  <span>
                    Pintado <strong>S/ {summary.salePaintPen.toFixed(2)}</strong>
                  </span>
                  <span>
                    Decapado <strong>S/ {summary.saleDecapadoPen.toFixed(2)}</strong>
                  </span>
                </div>
                <div className="mt-0.5 text-xs font-mono tabular-nums text-slate-600">
                  Con IGV <strong className="text-slate-900">S/ {summary.saleValueWithIgvPen.toFixed(2)}</strong>
                </div>
              </div>

              <div
                onClick={() =>
                  setActiveFxNote({
                    field: '$Costo_Absorbido_Total',
                    expr: '$Polvo + $ManoObra_Pintado + $Tina + $GLP + $Horno + $Decapado',
                    detail: `Piso variable: S/ ${summary.variableCashFloorPen.toFixed(2)} · ${summary.totalHH.toFixed(2)} HH`,
                    result: `S/ ${summary.absorbedCostTotalPen.toFixed(2)}`,
                  })
                }
                className="p-3.5 grist-cell-fx"
              >
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-600">
                  fx COSTO ABSORBIDO
                </div>
                <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-950 mt-0.5">
                  S/ {summary.absorbedCostTotalPen.toFixed(2)}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-slate-700">
                  <span>
                    Variable: <strong>S/ {summary.variableCashFloorPen.toFixed(2)}</strong>
                  </span>
                  <span>
                    HH: <strong>{summary.totalHH.toFixed(2)}</strong>
                  </span>
                </div>
              </div>

              <div
                onClick={() =>
                  setActiveFxNote({
                    field: '$Utilidad_Neta',
                    expr: '$Valor_Venta_Sin_IGV - $Costo_Absorbido_Total',
                    detail: `Markup sobre costo: ${summary.markupPct.toFixed(1)}%`,
                    result: `S/ ${summary.utilityPen.toFixed(2)}`,
                  })
                }
                className="p-3.5 grist-cell-fx"
              >
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-600">
                  fx MARGEN SOBRE VENTA
                </div>
                <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-950 mt-0.5">
                  {paintQuote.marginOnSalePct.toFixed(1)}%
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-slate-700">
                  <span>
                    Utilidad <strong className="text-emerald-800">S/ {summary.utilityPen.toFixed(2)}</strong>
                  </span>
                  <span>
                    Markup <strong>{summary.markupPct.toFixed(1)}%</strong>
                  </span>
                </div>
              </div>

              <div className="p-3.5 bg-slate-100">
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-600">
                  DISTRIBUCIÓN DEL COSTO
                </div>
                <div className="mt-1.5 grid grid-cols-2 gap-1 text-xs font-mono text-slate-700">
                  <span>Polvo: <strong>{pctPowder}%</strong></span>
                  <span>Decapado: <strong>{pctDecapado}%</strong></span>
                  <span>HH/Tina: <strong>{pctPaintLabor}%</strong></span>
                  <span>Horno/GLP: <strong>{pctOvenGlp}%</strong></span>
                </div>
                <div className="mt-1.5 pt-1.5 border-t border-slate-300 text-[11px] font-mono tabular-nums text-slate-600">
                  Horneadas <strong>{summary.bakesCount}</strong> · Venta/horn:{' '}
                  <strong className="text-slate-900">S/ {summary.salePerBakePen.toFixed(2)}</strong>
                </div>
              </div>
            </div>

            {/* Accessible Alert Bar (Icon + Explicit Label + High Contrast) */}
            <div className="px-3.5 py-2.5 bg-amber-50 border border-amber-300 rounded flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0" />
                <span>
                  <strong className="font-bold uppercase text-[#B45309]">Verificación Tributaria y Almacén:</strong>{' '}
                  {missingConsumablesCount > 0 && (
                    <span>
                      {missingConsumablesCount} consumibles de decapado sin precio en Almacén ·{' '}
                    </span>
                  )}
                  {summary.appliesDetraccion037 ? (
                    <span>
                      Total con IGV (S/ {summary.saleValueWithIgvPen.toFixed(2)}) supera S/ 700:{' '}
                      <strong>aplica detracción SUNAT 037 (12% = S/ {summary.detraccionAmountPen.toFixed(2)})</strong>
                    </span>
                  ) : (
                    <span>Total con IGV menor a S/ 700: no aplica detracción.</span>
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* PIEZAS Table Section */}
          <div className="erp-panel overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-slate-200 border-b border-slate-300">
              <div className="flex items-center gap-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  PIEZAS Y ESTRUCTURAS A TRATAR ({paintQuote.pieces.length})
                </h2>
                <span className="text-xs font-mono text-slate-600">
                  {summary.totalPiecesCount} und · {summary.totalPowderKg.toFixed(2)} kg polvo ·{' '}
                  {summary.bakesCount} horneada(s)
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedPieceIds(paintQuote.pieces.map((p) => p.id))
                  }
                  className="px-2.5 py-1 text-xs font-medium bg-white border border-slate-300 rounded-xs hover:bg-slate-50 cursor-pointer"
                >
                  Expandir todas
                </button>
                <button
                  type="button"
                  onClick={() => setExpandedPieceIds([])}
                  className="px-2.5 py-1 text-xs font-medium bg-white border border-slate-300 rounded-xs hover:bg-slate-50 cursor-pointer"
                >
                  Contraer todas
                </button>
                <button
                  type="button"
                  onClick={handleAddPiece}
                  className="flex items-center gap-1 px-3 py-1 text-xs font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] text-white rounded-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Pieza</span>
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-300 bg-white">
              {summary.pieceResults.map((pr) => {
                const isExpanded = expandedPieceIds.includes(pr.piece.id);
                return (
                  <div key={pr.piece.id}>
                    <button
                      type="button"
                      onClick={() => togglePieceExpand(pr.piece.id)}
                      className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-mono text-slate-500">
                          {isExpanded ? '▾' : '▸'}
                        </span>
                        <span className="text-[13px] font-bold text-slate-900">
                          {pr.piece.name}
                        </span>
                        <span className="text-xs font-mono text-slate-600">
                          ({pr.piece.qty} und · {pr.powderKg} kg polvo · {pr.decapadoHH} HH decapado)
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="px-2 py-0.5 text-xs font-mono font-bold bg-slate-200 border border-slate-400 text-slate-900 rounded-xs">
                          🔗 {pr.method.codeLabel}
                        </span>
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveFxNote({
                              field: `${pr.piece.name}.$Importe_Venta`,
                              expr: '($Costo_Pintura_Pieza + $Costo_Decapado_Pieza) / (1 - $Margen_Pct / 100)',
                              detail: `${pr.powderKg} kg polvo + ${pr.decapadoHH} HH decapado (${pr.method.codeLabel})`,
                              result: `S/ ${pr.pieceTotalSalePen.toFixed(2)}`,
                            });
                          }}
                          className="grist-cell-fx px-2.5 py-1 rounded-xs text-right"
                        >
                          <span className="text-[10px] uppercase text-slate-600 mr-1.5">
                            fx IMPORTE:
                          </span>
                          <span className="text-[13px] font-bold text-slate-950">
                            S/ {pr.pieceTotalSalePen.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="px-4 py-3 bg-slate-100 border-t border-slate-300 grid grid-cols-2 sm:grid-cols-12 gap-2.5 text-[13px]">
                        <div className="sm:col-span-4">
                          <label className="block text-[10.5px] font-mono font-bold uppercase text-slate-600 mb-1">
                            $NOMBRE_PIEZA
                          </label>
                          <input
                            type="text"
                            value={pr.piece.name}
                            onChange={(e) =>
                              handleUpdatePiece({
                                ...pr.piece,
                                name: e.target.value,
                              })
                            }
                            className="w-full grist-cell-input font-semibold"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[10.5px] font-mono font-bold uppercase text-slate-600 mb-1">
                            # $CANTIDAD
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={pr.piece.qty}
                            onChange={(e) =>
                              handleUpdatePiece({
                                ...pr.piece,
                                qty: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="w-full grist-cell-input font-mono font-bold text-right tabular-nums"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[10.5px] font-mono font-bold uppercase text-slate-600 mb-1">
                            # $POLVO_KG
                          </label>
                          <input
                            type="number"
                            step="0.05"
                            value={pr.piece.powderKgOverride ?? pr.powderKg}
                            onChange={(e) =>
                              handleUpdatePiece({
                                ...pr.piece,
                                powderKgOverride: Math.max(
                                  0.05,
                                  Number(e.target.value) || 0.1
                                ),
                              })
                            }
                            className="w-full grist-cell-input font-mono font-bold text-right tabular-nums"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[10.5px] font-mono font-bold uppercase text-slate-600 mb-1">
                            🔗 GRADO OXIDACIÓN
                          </label>
                          <select
                            aria-label={`Grado de oxidación para ${pr.piece.name}`}
                            value={pr.piece.oxidationGrade}
                            onChange={(e) =>
                              handleUpdatePiece({
                                ...pr.piece,
                                oxidationGrade: e.target.value as OxidationGrade,
                              })
                            }
                            className="w-full grist-cell-input font-semibold"
                          >
                            {oxidationMethods.map((m) => (
                              <option key={m.grade} value={m.grade}>
                                {m.codeLabel} — {m.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[10.5px] font-mono font-bold uppercase text-slate-600 mb-1">
                            # $HH_DECAPADO
                          </label>
                          <input
                            type="number"
                            step="0.25"
                            value={pr.piece.customDecapadoHH ?? pr.decapadoHH}
                            onChange={(e) =>
                              handleUpdatePiece({
                                ...pr.piece,
                                customDecapadoHH: Math.max(
                                  0,
                                  Number(e.target.value) || 0
                                ),
                              })
                            }
                            className="w-full grist-cell-input font-mono font-bold text-right tabular-nums"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* DESGLOSE DEL COSTO & TEXTO COMERCIAL */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
            <div className="lg:col-span-6 erp-panel overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-200 border-b border-slate-300">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  MATRIZ DE COSTO ABSORBIDO POR RUBRO
                </h2>
              </div>

              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr>
                    <th className="grist-th">$RUBRO</th>
                    <th className="grist-th">$BASE_CALCULO</th>
                    <th className="grist-th text-right">fx IMPORTE S/</th>
                    <th className="grist-th text-right">fx %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300 font-mono tabular-nums bg-white">
                  {[
                    {
                      rubro: 'Pintura en polvo',
                      base: `${summary.totalPowderKg} kg`,
                      val: summary.powderCostPen,
                    },
                    {
                      rubro: 'Colgar, pintar y embalar',
                      base: `${(
                        summary.hangPaintPackCostPen / paintQuote.tariffHHPen
                      ).toFixed(2)} HH × S/ ${paintQuote.tariffHHPen.toFixed(2)}`,
                      val: summary.hangPaintPackCostPen,
                    },
                    {
                      rubro: 'Triple tina: horas',
                      base: `${paintQuote.useTripleTank ? summary.bakesCount : 0} HH`,
                      val: summary.tankHoursCostPen,
                    },
                    {
                      rubro: 'Triple tina: químicos',
                      base: `${paintQuote.useTripleTank ? summary.bakesCount : 0} pasadas`,
                      val: summary.tankChemCostPen,
                    },
                    {
                      rubro: 'GLP de Horno',
                      base: `${summary.bakesCount} horneada(s)`,
                      val: summary.glpTotalPen,
                    },
                    {
                      rubro: 'Horno: FROR, luz y aire',
                      base: `${summary.bakesCount} × ${paintParams.minutesPerBake} min`,
                      val: summary.ovenTotalPen,
                    },
                    {
                      rubro: 'Decapado: mano de obra',
                      base: `${(
                        summary.decapadoLaborCostPen / paintQuote.tariffHHPen
                      ).toFixed(1)} HH × S/ ${paintQuote.tariffHHPen.toFixed(2)}`,
                      val: summary.decapadoLaborCostPen,
                    },
                    {
                      rubro: 'Decapado: lija, discos, químico y trapo',
                      base: `${summary.totalAreaM2} m² tratados`,
                      val: summary.decapadoConsumablesPen,
                    },
                    {
                      rubro: 'Decapado: desgaste esmeril',
                      base: 'FROR herramienta',
                      val: summary.decapadoGrinderPen,
                    },
                  ].map((row) => {
                    const pct =
                      summary.absorbedCostTotalPen > 0
                        ? (row.val / summary.absorbedCostTotalPen) * 100
                        : 0;
                    return (
                      <tr key={row.rubro} className="hover:bg-slate-50">
                        <td className="py-1.5 px-3 font-sans font-medium text-slate-900 border-r border-slate-200">
                          {row.rubro}
                        </td>
                        <td className="py-1.5 px-3 text-xs text-slate-600 border-r border-slate-200">
                          {row.base}
                        </td>
                        <td
                          onClick={() =>
                            setActiveFxNote({
                              field: row.rubro,
                              expr: row.base,
                              detail: `${pct.toFixed(1)}% del costo absorbido total`,
                              result: `S/ ${row.val.toFixed(2)}`,
                            })
                          }
                          className="py-1.5 px-3 text-right grist-cell-fx font-semibold border-r border-slate-300"
                        >
                          S/ {row.val.toFixed(2)}
                        </td>
                        <td className="py-1.5 px-3 text-right text-xs text-slate-600">
                          {pct.toFixed(1)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="border-t-2 border-slate-800 font-mono tabular-nums font-bold text-[13px] bg-slate-100">
                  <tr>
                    <td className="py-2 px-3 font-sans" colSpan={2}>
                      Costo absorbido total
                    </td>
                    <td className="py-2 px-3 text-right">
                      S/ {summary.absorbedCostTotalPen.toFixed(2)}
                    </td>
                    <td className="py-2 px-3 text-right">100%</td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Right 6 cols: TEXTO PARA LA COTIZACIÓN */}
            <div className="lg:col-span-6 erp-panel overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-200 border-b border-slate-300">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  PROPUESTA TÉCNICA Y COMERCIAL GENERADA
                </h2>
                <div className="flex items-center gap-1.5">
                  {onSendPaintQuoteToDirectQuoter && (
                    <button
                      type="button"
                      onClick={() =>
                        onSendPaintQuoteToDirectQuoter(
                          paintQuote,
                          commercialText,
                          summary.saleValueNoIgvPen
                        )
                      }
                      className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white rounded-xs cursor-pointer"
                    >
                      <span>Enviar al Emisor PDF (Modo Descriptivo) →</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleCopyText}
                    className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-white border border-slate-300 rounded-xs hover:bg-slate-50 cursor-pointer text-slate-900"
                  >
                    {copiedText ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar Texto</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="p-4 bg-white">
                <pre className="p-3.5 bg-slate-100 border border-slate-300 rounded-xs text-[12.5px] font-mono text-slate-900 whitespace-pre-wrap leading-relaxed max-h-[380px] overflow-y-auto">
                  {commercialText}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'parametros' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="erp-panel p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-2">
                PARÁMETROS DE HORNO Y CONSUMO GLP
              </h2>
              <div className="grid grid-cols-2 gap-3 text-[13px]">
                <div>
                  <label className="block text-xs font-mono text-slate-600 mb-1">
                    # GLP: recarga (S/)
                  </label>
                  <input
                    type="number"
                    value={paintParams.glpCostPerRefillPen}
                    onChange={(e) =>
                      onUpdatePaintParams({
                        ...paintParams,
                        glpCostPerRefillPen: Number(e.target.value) || 1300,
                      })
                    }
                    className="w-full grist-cell-input font-mono font-bold text-right"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-slate-600 mb-1">
                    # Horneadas por recarga
                  </label>
                  <input
                    type="number"
                    value={paintParams.bakesPerRefill}
                    onChange={(e) =>
                      onUpdatePaintParams({
                        ...paintParams,
                        bakesPerRefill: Math.max(1, Number(e.target.value) || 60),
                      })
                    }
                    className="w-full grist-cell-input font-mono font-bold text-right"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-slate-600 mb-1">
                    # Extra arranque %
                  </label>
                  <input
                    type="number"
                    value={paintParams.startupExtraPct}
                    onChange={(e) =>
                      onUpdatePaintParams({
                        ...paintParams,
                        startupExtraPct: Number(e.target.value) || 10,
                      })
                    }
                    className="w-full grist-cell-input font-mono font-bold text-right"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-slate-600 mb-1">
                    # Minutos por horneada
                  </label>
                  <input
                    type="number"
                    value={paintParams.minutesPerBake}
                    onChange={(e) =>
                      onUpdatePaintParams({
                        ...paintParams,
                        minutesPerBake: Number(e.target.value) || 35,
                      })
                    }
                    className="w-full grist-cell-input font-mono font-bold text-right"
                  />
                </div>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between text-xs font-mono">
                <span className="grist-cell-fx px-2 py-1 rounded-xs">
                  fx GLP/horneada: <strong>S/ {summary.glpPerBakePen.toFixed(2)}</strong>
                </span>
                <span className="grist-cell-fx px-2 py-1 rounded-xs">
                  fx Horno/horneada: <strong>S/ {summary.ovenPerBakePen.toFixed(2)}</strong>
                </span>
              </div>
            </div>

            <div className="erp-panel p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-2">
                TINA QUÍMICA, RENDIMIENTO DE POLVO Y REFERENCIA MERCADO
              </h2>
              <div className="grid grid-cols-2 gap-3 text-[13px]">
                <div>
                  <label className="block text-xs font-mono text-slate-600 mb-1">
                    # Químicos tina / horn. (S/)
                  </label>
                  <input
                    type="number"
                    value={paintParams.tankChemPenPerBake}
                    onChange={(e) =>
                      onUpdatePaintParams({
                        ...paintParams,
                        tankChemPenPerBake: Number(e.target.value) || 32,
                      })
                    }
                    className="w-full grist-cell-input font-mono font-bold text-right"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-slate-600 mb-1">
                    # Polvo kg por m²
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={paintParams.powderKgPerM2}
                    onChange={(e) =>
                      onUpdatePaintParams({
                        ...paintParams,
                        powderKgPerM2: Number(e.target.value) || 0.182,
                      })
                    }
                    className="w-full grist-cell-input font-mono font-bold text-right"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-slate-600 mb-1">
                    # Mín. mercado / horn. (S/)
                  </label>
                  <input
                    type="number"
                    value={paintParams.marketMinPenPerBake}
                    onChange={(e) =>
                      onUpdatePaintParams({
                        ...paintParams,
                        marketMinPenPerBake: Number(e.target.value) || 450,
                      })
                    }
                    className="w-full grist-cell-input font-mono font-bold text-right"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-slate-600 mb-1">
                    # Máx. mercado / horn. (S/)
                  </label>
                  <input
                    type="number"
                    value={paintParams.marketMaxPenPerBake}
                    onChange={(e) =>
                      onUpdatePaintParams({
                        ...paintParams,
                        marketMaxPenPerBake: Number(e.target.value) || 650,
                      })
                    }
                    className="w-full grist-cell-input font-mono font-bold text-right"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Oxidation Methods Table G0 - G4 (Editable Grist Table) */}
          <div className="erp-panel overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-200 border-b border-slate-300">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                MATRIZ PARAMÉTRICA DE MÉTODOS DE DECAPADO SEGÚN GRADO DE OXIDACIÓN (G0 – G4)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr>
                    <th className="grist-th">$MÉTODO</th>
                    <th className="grist-th">🔗 GRADO</th>
                    <th className="grist-th text-right"># M² / HH</th>
                    <th className="grist-th text-right"># LIJA HOJAS/M²</th>
                    <th className="grist-th text-right"># DISCOS/M²</th>
                    <th className="grist-th text-right"># QUÍMICO L/M²</th>
                    <th className="grist-th text-right"># TRAPO KG/M²</th>
                    <th className="grist-th">$FUENTE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300 font-mono tabular-nums bg-white">
                  {oxidationMethods.map((m) => (
                    <tr key={m.grade} className="hover:bg-slate-50">
                      <td className="py-1.5 px-3 font-sans font-bold text-slate-900 border-r border-slate-200">
                        {m.name}
                      </td>
                      <td className="py-1.5 px-3 border-r border-slate-200">
                        <span className="px-2 py-0.5 bg-slate-200 border border-slate-400 text-slate-900 rounded-xs font-bold text-xs">
                          {m.codeLabel}
                        </span>
                      </td>
                      <td className="py-1 px-2 text-right border-r border-slate-200">
                        <input
                          type="number"
                          step="0.1"
                          value={m.m2PerHH}
                          onChange={(e) =>
                            onUpdateOxidationMethods(
                              oxidationMethods.map((ox) =>
                                ox.grade === m.grade
                                  ? { ...ox, m2PerHH: Number(e.target.value) || 0 }
                                  : ox
                              )
                            )
                          }
                          className="w-20 grist-cell-input text-right font-bold"
                        />
                      </td>
                      <td className="py-1 px-2 text-right border-r border-slate-200">
                        <input
                          type="number"
                          step="0.05"
                          value={m.sandpaperSheetsPerM2}
                          onChange={(e) =>
                            onUpdateOxidationMethods(
                              oxidationMethods.map((ox) =>
                                ox.grade === m.grade
                                  ? {
                                      ...ox,
                                      sandpaperSheetsPerM2: Number(e.target.value) || 0,
                                    }
                                  : ox
                              )
                            )
                          }
                          className="w-20 grist-cell-input text-right"
                        />
                      </td>
                      <td className="py-1 px-2 text-right border-r border-slate-200">
                        <input
                          type="number"
                          step="0.01"
                          value={m.discsPerM2}
                          onChange={(e) =>
                            onUpdateOxidationMethods(
                              oxidationMethods.map((ox) =>
                                ox.grade === m.grade
                                  ? { ...ox, discsPerM2: Number(e.target.value) || 0 }
                                  : ox
                              )
                            )
                          }
                          className="w-20 grist-cell-input text-right"
                        />
                      </td>
                      <td className="py-1 px-2 text-right border-r border-slate-200">
                        <input
                          type="number"
                          step="0.01"
                          value={m.chemicalLitersPerM2}
                          onChange={(e) =>
                            onUpdateOxidationMethods(
                              oxidationMethods.map((ox) =>
                                ox.grade === m.grade
                                  ? {
                                      ...ox,
                                      chemicalLitersPerM2: Number(e.target.value) || 0,
                                    }
                                  : ox
                              )
                            )
                          }
                          className="w-20 grist-cell-input text-right"
                        />
                      </td>
                      <td className="py-1 px-2 text-right border-r border-slate-200">
                        <input
                          type="number"
                          step="0.01"
                          value={m.ragKgPerM2}
                          onChange={(e) =>
                            onUpdateOxidationMethods(
                              oxidationMethods.map((ox) =>
                                ox.grade === m.grade
                                  ? { ...ox, ragKgPerM2: Number(e.target.value) || 0 }
                                  : ox
                              )
                            )
                          }
                          className="w-20 grist-cell-input text-right"
                        />
                      </td>
                      <td className="py-1.5 px-3 font-sans text-xs text-slate-600">
                        {m.source}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'catalogo' && (
        <div className="erp-panel overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 bg-slate-200 border-b border-slate-300">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                CATÁLOGO RELACIONAL DE PINTURAS EN POLVO (GEMA / ANDINA — CÓDIGOS RAL)
              </h2>
              <p className="text-xs text-slate-600">
                Edita el precio por kg en línea y se actualizarán las cotizaciones vinculadas.
              </p>
            </div>

            <form onSubmit={handleAddPowder} className="flex items-center gap-2">
              <input
                type="text"
                value={newPowderName}
                onChange={(e) => setNewPowderName(e.target.value)}
                placeholder="Ej. Verde RAL 6005 brillante"
                className="grist-cell-input"
              />
              <input
                type="number"
                step="0.2"
                value={newPowderPrice}
                onChange={(e) => setNewPowderPrice(Number(e.target.value))}
                placeholder="S/ por kg"
                className="w-24 grist-cell-input font-mono text-right"
              />
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] text-white rounded cursor-pointer"
              >
                + Pintura
              </button>
            </form>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr>
                  <th className="grist-th">$PINTURA_ACABADO</th>
                  <th className="grist-th">$CODIGO_COMERCIAL</th>
                  <th className="grist-th text-right"># PRECIO (S/ / KG)</th>
                  <th className="grist-th text-right"># STOCK PLANTA (KG)</th>
                  <th className="grist-th text-right">$ACTUALIZADO</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300 bg-white">
                {powderCatalog.map((pw) => (
                  <tr key={pw.id} className="hover:bg-slate-50">
                    <td className="py-1.5 px-3 font-bold text-slate-900 border-r border-slate-200">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3.5 h-3.5 rounded-2xs border border-slate-400 shrink-0"
                          style={{ backgroundColor: pw.hexPreview }}
                        />
                        <span>{pw.displayName}</span>
                      </div>
                    </td>
                    <td className="py-1.5 px-3 font-mono text-xs text-slate-600 border-r border-slate-200">
                      {pw.commercialCode}
                    </td>
                    <td className="py-1 px-2 text-right border-r border-slate-200">
                      <input
                        type="number"
                        step="0.1"
                        value={pw.pricePenPerKg}
                        onChange={(e) =>
                          onUpdatePowderCatalog(
                            powderCatalog.map((item) =>
                              item.id === pw.id
                                ? {
                                    ...item,
                                    pricePenPerKg: Number(e.target.value) || 0,
                                  }
                                : item
                            )
                          )
                        }
                        className="w-24 grist-cell-input text-right font-mono font-bold tabular-nums"
                      />
                    </td>
                    <td className="py-1 px-2 text-right border-r border-slate-200">
                      <input
                        type="number"
                        step="0.5"
                        value={pw.stockKg}
                        onChange={(e) =>
                          onUpdatePowderCatalog(
                            powderCatalog.map((item) =>
                              item.id === pw.id
                                ? { ...item, stockKg: Number(e.target.value) || 0 }
                                : item
                            )
                          )
                        }
                        className="w-24 grist-cell-input text-right font-mono tabular-nums"
                      />
                    </td>
                    <td className="py-1.5 px-3 text-right font-mono text-xs tabular-nums text-slate-500">
                      {pw.updatedAt}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Grist Model Parameters Modal */}
      <GristModelParametersSheet
        isOpen={showGristParamsModal}
        onClose={() => setShowGristParamsModal(false)}
        tariffHHPen={paintQuote.tariffHHPen}
        onChangeTariffHH={(val) =>
          onUpdatePaintQuote({ ...paintQuote, tariffHHPen: val })
        }
        exchangeRate={exchangeRate}
        defaultMarginPct={paintQuote.marginOnSalePct}
        onChangeDefaultMarginPct={(val) =>
          onUpdatePaintQuote({ ...paintQuote, marginOnSalePct: val })
        }
        rawMaterials={rawMaterials}
        onUpdateRawMaterials={onUpdateRawMaterials}
        machines={machines}
        onUpdateMachines={onUpdateMachines}
        paintParams={paintParams}
        onUpdatePaintParams={onUpdatePaintParams}
        oxidationMethods={oxidationMethods}
        onUpdateOxidationMethods={onUpdateOxidationMethods}
      />
    </div>
  );
};
