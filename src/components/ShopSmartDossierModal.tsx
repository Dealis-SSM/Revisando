import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Layers,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  buildShopSmartDossierData,
  downloadShopSmartDossierPdf,
  fmtPen,
  fmtPenInt,
  ShopSmartDossierData,
} from '../utils/shopSmartDossierPdf';

interface ShopSmartDossierModalProps {
  open: boolean;
  onClose: () => void;
}

type DossierTabId = 'resumen' | '248' | '251' | '249' | '250';

export const ShopSmartDossierModal: React.FC<ShopSmartDossierModalProps> = ({
  open,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<DossierTabId>('resumen');
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null);

  const dossier: ShopSmartDossierData = useMemo(() => buildShopSmartDossierData(), []);

  if (!open) return null;

  const activeQuote = dossier.quotes.find((q) => q.id === activeTab);

  const handleDownloadPdf = () => {
    const res = downloadShopSmartDossierPdf(dossier);
    setDownloadStatus(`PDF descargado: ${res.filename} (${res.pageCount} hojas A4)`);
  };

  const tabs: Array<{ id: DossierTabId; label: string; badge: string }> = [
    { id: 'resumen', label: 'Hoja 1 · Márgenes', badge: 'Resumen' },
    { id: '248', label: 'Hoja 2 · Cot. 248', badge: 'S/ 96.5k' },
    { id: '251', label: 'Hoja 3 · Cot. 251', badge: 'CERRADA ★' },
    { id: '249', label: 'Hoja 4 · Cot. 249', badge: '33.2%' },
    { id: '250', label: 'Hoja 5 · Cot. 250', badge: '32 u' },
  ];

  return (
    <div
      data-testid="dossier-pdf-modal"
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Dossier Ejecutivo de Márgenes PDF"
    >
      <div className="w-full max-w-6xl max-h-[92vh] bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg shadow-2xl flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className="px-4 py-3 bg-slate-900 text-white border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-1.5 rounded bg-teal-600/20 border border-teal-500/40 text-teal-400 shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10.5px] font-mono text-teal-400 uppercase tracking-wide truncate">
                {dossier.companyHeader} · {dossier.contractRef}
              </div>
              <h3 className="text-sm sm:text-base font-display font-bold truncate">
                Dossier Confidencial de Márgenes &amp; Costeo Detallado (5 Hojas A4 · Cot. 248, 251, 249 y 250)
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="btn-download-dossier-pdf"
              onClick={handleDownloadPdf}
              className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded font-semibold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Descargar PDF (5 Hojas A4)</span>
            </button>
            <button
              type="button"
              aria-label="Cerrar dossier PDF"
              onClick={onClose}
              className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Download Confirmation Banner */}
        {downloadStatus && (
          <div
            data-testid="dossier-download-status"
            className="px-4 py-2 bg-emerald-50 dark:bg-emerald-950/50 border-b border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-medium flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{downloadStatus}</span>
          </div>
        )}

        {/* 5-Page Tab Bar */}
        <div className="px-4 py-2 bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-1.5 text-xs">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`dossier-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded font-semibold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap border ${
                  isActive
                    ? tab.id === '251'
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-slate-900 dark:bg-sky-600 text-white border-slate-900 dark:border-sky-600'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {tab.badge}
                </span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs text-slate-800 dark:text-slate-200">
          {activeTab === 'resumen' && (
            <>
              {/* 4 Quote Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {dossier.quotes.map((q) => {
                  const isSelected = Boolean(q.isClosedDeal);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setActiveTab(q.id)}
                      className={`text-left p-3 rounded border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-teal-50/70 dark:bg-teal-950/30 border-teal-500/70'
                          : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-sky-500/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-slate-900 dark:text-slate-100">
                          {q.code}
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">{q.totalUnits} u</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{q.shortTag}</div>
                      <div className="mt-2 font-mono font-bold text-base tabular-nums text-slate-900 dark:text-slate-100">
                        {fmtPen(q.subtotalNoIgv)}
                      </div>
                      <div className="font-mono text-[10.5px] text-slate-500 tabular-nums">
                        Con IGV: {fmtPen(q.totalWithIgv)}
                      </div>
                      <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between font-mono text-[11px] tabular-nums">
                        <span className="font-sans text-slate-500">Neta Real:</span>
                        <span
                          className={`font-bold ${
                            isSelected
                              ? 'text-teal-700 dark:text-teal-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {fmtPenInt(q.profitEconNeta)} ({q.profitEconNetaPct.toFixed(1)}%)
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Master Margin Table */}
              <div className="border border-slate-200 dark:border-slate-800 rounded overflow-hidden">
                <div className="px-3 py-2 bg-slate-900 text-white font-display font-bold text-xs flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-teal-400" />
                    <span>Hoja 1 · Matriz Maestra de Márgenes y Ganancia Económica Neta Real</span>
                  </span>
                  <span className="font-mono text-[10.5px] text-slate-400">
                    Incluye crédito 50% a 30d + provisión garantía 1 año
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse font-mono tabular-nums text-[11px]">
                    <thead>
                      <tr className="bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 font-sans text-[10.5px] text-slate-600 dark:text-slate-300">
                        <th className="py-2 px-3">Cotización / Escenario</th>
                        <th className="py-2 px-2 text-center">Cant.</th>
                        <th className="py-2 px-2 text-right">Venta sin IGV</th>
                        <th className="py-2 px-2 text-right">Costo Caja / Econ.</th>
                        <th className="py-2 px-2 text-right">Ganancia Caja</th>
                        <th className="py-2 px-2 text-right">Econ. Bruta</th>
                        <th className="py-2 px-2 text-right">Fin. + Gar.</th>
                        <th className="py-2 px-3 text-right">Ganancia Neta Real</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {dossier.quotes.map((q) => (
                        <tr
                          key={q.id}
                          onClick={() => setActiveTab(q.id)}
                          className={`cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                            q.isClosedDeal ? 'bg-teal-50/60 dark:bg-teal-950/25' : ''
                          }`}
                        >
                          <td className="py-2 px-3 font-sans">
                            <div className="font-bold text-slate-900 dark:text-slate-100">{q.code}</div>
                            <div className="text-[10.5px] text-slate-500">{q.shortTag}</div>
                          </td>
                          <td className="py-2 px-2 text-center">{q.totalUnits}</td>
                          <td className="py-2 px-2 text-right font-bold text-slate-900 dark:text-slate-100">
                            {fmtPen(q.subtotalNoIgv)}
                          </td>
                          <td className="py-2 px-2 text-right text-slate-600 dark:text-slate-400">
                            {fmtPenInt(q.costCaja)} / {fmtPenInt(q.costEcon)}
                          </td>
                          <td className="py-2 px-2 text-right text-amber-700 dark:text-amber-400">
                            {fmtPenInt(q.profitCaja)} ({q.profitCajaPct.toFixed(1)}%)
                          </td>
                          <td className="py-2 px-2 text-right text-sky-700 dark:text-sky-400">
                            {fmtPenInt(q.profitEconBruta)} ({q.profitEconBrutaPct.toFixed(1)}%)
                          </td>
                          <td className="py-2 px-2 text-right text-rose-600 dark:text-rose-400">
                            -{fmtPenInt(q.financeCostPen + q.warrantyProvisionPen)}
                          </td>
                          <td className="py-2 px-3 text-right font-bold text-teal-700 dark:text-teal-400">
                            {fmtPenInt(q.profitEconNeta)} ({q.profitEconNetaPct.toFixed(1)}%)
                          </td>
                        </tr>
                      ))}
                      {/* Benchmark warning row */}
                      <tr className="bg-amber-50/90 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300">
                        <td className="py-2 px-3 font-sans">
                          <div className="font-bold flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>Ref. Alerta: Cuadro #2 César</span>
                          </div>
                          <div className="text-[10.5px] opacity-85">-25% Todo Incluido · Entrega 10/12</div>
                        </td>
                        <td className="py-2 px-2 text-center">{dossier.clientCounterofferBenchmark.qty}</td>
                        <td className="py-2 px-2 text-right font-bold">
                          {fmtPen(dossier.clientCounterofferBenchmark.saleNoIgv)}
                        </td>
                        <td className="py-2 px-2 text-right">
                          {fmtPenInt(dossier.clientCounterofferBenchmark.costCaja)} /{' '}
                          {fmtPenInt(dossier.clientCounterofferBenchmark.costEcon)}
                        </td>
                        <td className="py-2 px-2 text-right">
                          {fmtPenInt(dossier.clientCounterofferBenchmark.profitCaja)} (
                          {dossier.clientCounterofferBenchmark.profitCajaPct.toFixed(1)}%)
                        </td>
                        <td className="py-2 px-2 text-right">S/ 11,126 (15.4%)</td>
                        <td className="py-2 px-2 text-right">-S/ 3,069 a 4,469</td>
                        <td className="py-2 px-3 text-right font-bold">
                          S/ 6,657 – 8,057 ({dossier.clientCounterofferBenchmark.profitEconNetaPctRange})
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Payment Schedule + Plant Rates */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                <div className="lg:col-span-7 border border-slate-200 dark:border-slate-800 rounded p-3 bg-slate-50/70 dark:bg-slate-950/50">
                  <div className="font-display font-bold text-slate-900 dark:text-slate-100 mb-2">
                    Flujo de Pagos (35/15/50 en Cot. 251 Cerrada · 30/20/50 resto · Con IGV)
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full font-mono tabular-nums text-[11px] border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 font-sans text-[10px] text-slate-500">
                          <th className="py-1 text-left">Cot.</th>
                          <th className="py-1 text-right">Total c/IGV</th>
                          <th className="py-1 text-right">Adelanto Hoy</th>
                          <th className="py-1 text-right">Entrega 10/12</th>
                          <th className="py-1 text-right">50% Créd. 30d</th>
                          <th className="py-1 text-right">Cubre Caja</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                        {dossier.quotes.map((q) => (
                          <tr key={q.id} className={q.isClosedDeal ? 'bg-teal-50/50 dark:bg-teal-950/25' : ''}>
                            <td className="py-1.5 font-sans font-bold text-slate-900 dark:text-slate-100">
                              {q.code} <span className="font-mono text-[9.5px] text-slate-500">({q.paymentSchemeLabel})</span>
                            </td>
                            <td className="py-1.5 text-right font-semibold">{fmtPen(q.totalWithIgv)}</td>
                            <td className="py-1.5 text-right text-emerald-700 dark:text-emerald-400">
                              {fmtPen(q.payment30)}
                            </td>
                            <td className="py-1.5 text-right">{fmtPen(q.payment20)}</td>
                            <td className="py-1.5 text-right">{fmtPen(q.payment50)}</td>
                            <td className="py-1.5 text-right font-bold text-sky-700 dark:text-sky-400">
                              {q.advanceCajaCoveragePct.toFixed(1)}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="lg:col-span-5 border border-slate-200 dark:border-slate-800 rounded p-3 bg-slate-50/70 dark:bg-slate-950/50 space-y-1.5">
                  <div className="font-display font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    <span>Conclusiones Ejecutivas</span>
                  </div>
                  <ul className="space-y-1.5 text-[11px] text-slate-700 dark:text-slate-300 list-disc pl-4">
                    {dossier.executiveTakeaways.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          )}

          {activeQuote && (
            <div className="space-y-4">
              {/* Quote Detail Banner */}
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[10.5px] font-mono text-teal-700 dark:text-teal-400 font-semibold">
                    {activeQuote.badgeText} · Emisión: {activeQuote.dateLabel}
                  </div>
                  <h4 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
                    {activeQuote.title}
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">{activeQuote.subtitle}</p>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <div className="text-[10.5px] text-slate-500">Ganancia Económica Neta Real</div>
                  <div className="text-lg font-bold text-teal-700 dark:text-teal-400">
                    {fmtPenInt(activeQuote.profitEconNeta)} ({activeQuote.profitEconNetaPct.toFixed(1)}%)
                  </div>
                  <div className="text-[10.5px] text-slate-500">
                    {fmtPen(activeQuote.profitPerUnitNet)} netos/mueble · Caja: {fmtPenInt(activeQuote.profitCaja)}
                  </div>
                </div>
              </div>

              {/* 1. Commercial Items Table */}
              <div className="border border-slate-200 dark:border-slate-800 rounded overflow-hidden">
                <div className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800/80 font-display font-bold text-xs text-slate-900 dark:text-slate-100">
                  1. Cuadro Comercial y Precios Unitarios ({activeQuote.code})
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full font-mono tabular-nums text-[11px] border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 font-sans text-[10px] text-slate-500">
                        <th className="py-1.5 px-3 text-left">Modelo / Alcance</th>
                        <th className="py-1.5 px-2 text-center">Cant.</th>
                        <th className="py-1.5 px-2 text-right">Caja / u</th>
                        <th className="py-1.5 px-2 text-right">Econ. / u</th>
                        <th className="py-1.5 px-2 text-right">P. Unit sin IGV</th>
                        <th className="py-1.5 px-3 text-right">Total sin IGV</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {activeQuote.items.map((it, i) => (
                        <tr key={i}>
                          <td className="py-1.5 px-3 font-sans text-slate-800 dark:text-slate-200">{it.name}</td>
                          <td className="py-1.5 px-2 text-center">{it.qty}</td>
                          <td className="py-1.5 px-2 text-right text-amber-700 dark:text-amber-400">
                            {fmtPen(it.unitCostCaja)}
                          </td>
                          <td className="py-1.5 px-2 text-right text-sky-700 dark:text-sky-400">
                            {fmtPen(it.unitCostEcon)}
                          </td>
                          <td className="py-1.5 px-2 text-right font-bold">{fmtPen(it.unitPriceNoIgv)}</td>
                          <td className="py-1.5 px-3 text-right font-bold text-emerald-700 dark:text-emerald-400">
                            {fmtPen(it.totalNoIgv)}
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-slate-50 dark:bg-slate-800/50 font-bold">
                        <td colSpan={4} className="py-1.5 px-3 font-sans text-[11px]">
                          Subtotal: {fmtPen(activeQuote.subtotalNoIgv)} · IGV (18%): {fmtPen(activeQuote.igv)} ·{' '}
                          Total Con IGV: {fmtPen(activeQuote.totalWithIgv)}
                        </td>
                        <td colSpan={2} className="py-1.5 px-3 text-right text-[10.5px] text-slate-600 dark:text-slate-300">
                          {activeQuote.paymentSchemeLabel}: {fmtPen(activeQuote.payment30)} / {fmtPen(activeQuote.payment20)} /{' '}
                          {fmtPen(activeQuote.payment50)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 2. Cost Breakdown + 3. BOM */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                <div className="lg:col-span-6 border border-slate-200 dark:border-slate-800 rounded overflow-hidden">
                  <div className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800/80 font-display font-bold text-xs">
                    2. Estructura de Costos y Cascada Neta
                  </div>
                  <table className="w-full font-mono tabular-nums text-[10.5px] border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 font-sans text-[10px] text-slate-500">
                        <th className="py-1.5 px-2.5 text-left">Rubro</th>
                        <th className="py-1.5 px-2 text-right">Caja</th>
                        <th className="py-1.5 px-2.5 text-right">Econ. VES</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                      {activeQuote.costBreakdown.map((c, idx) => (
                        <tr key={idx}>
                          <td className="py-1 px-2.5 font-sans">
                            <div className="font-semibold text-slate-800 dark:text-slate-200">{c.category}</div>
                            <div className="text-[9.5px] text-slate-500">{c.detail}</div>
                          </td>
                          <td className="py-1 px-2 text-right whitespace-nowrap">{fmtPenInt(c.cajaPen)}</td>
                          <td className="py-1 px-2.5 text-right font-semibold whitespace-nowrap">
                            {fmtPenInt(c.econPen)}
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-slate-100 dark:bg-slate-800/70 font-bold">
                        <td className="py-1.5 px-2.5 font-sans">Total Costo Producción</td>
                        <td className="py-1.5 px-2 text-right">{fmtPenInt(activeQuote.costCaja)}</td>
                        <td className="py-1.5 px-2.5 text-right">{fmtPenInt(activeQuote.costEcon)}</td>
                      </tr>
                      <tr className="text-rose-600 dark:text-rose-400">
                        <td className="py-1 px-2.5 font-sans">
                          (-) Crédito 50% a 30d + Garantía 1 año
                        </td>
                        <td className="py-1 px-2 text-right">-</td>
                        <td className="py-1 px-2.5 text-right font-semibold">
                          -{fmtPenInt(activeQuote.financeCostPen + activeQuote.warrantyProvisionPen)}
                        </td>
                      </tr>
                      <tr className="bg-teal-50 dark:bg-teal-950/40 font-bold text-teal-800 dark:text-teal-300">
                        <td className="py-1.5 px-2.5 font-sans">GANANCIA ECONÓMICA NETA REAL</td>
                        <td className="py-1.5 px-2 text-right">{fmtPenInt(activeQuote.profitCaja)}</td>
                        <td className="py-1.5 px-2.5 text-right">
                          {fmtPenInt(activeQuote.profitEconNeta)} ({activeQuote.profitEconNetaPct.toFixed(1)}%)
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="lg:col-span-6 border border-slate-200 dark:border-slate-800 rounded overflow-hidden flex flex-col">
                  <div className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800/80 font-display font-bold text-xs">
                    3. Desglose BOM Material Directo
                  </div>
                  <div className="overflow-x-auto flex-1">
                    <table className="w-full font-mono tabular-nums text-[10.5px] border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 font-sans text-[10px] text-slate-500">
                          <th className="py-1.5 px-2 text-left">Material</th>
                          <th className="py-1.5 px-1.5 text-right">Base</th>
                          <th className="py-1.5 px-1.5 text-right">Alm.1</th>
                          <th className="py-1.5 px-2 text-center">Pone</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                        {activeQuote.bomRows.map((b, idx) => (
                          <tr
                            key={idx}
                            className={
                              b.supplier === 'Cliente (VES)'
                                ? 'bg-teal-50/70 dark:bg-teal-950/30 text-teal-800 dark:text-teal-300'
                                : ''
                            }
                          >
                            <td className="py-1 px-2 font-sans">
                              <span className="font-semibold">{b.model}:</span> {b.item}
                              <div className="text-[9.5px] opacity-75">{b.qtyLabel}</div>
                            </td>
                            <td className="py-1 px-1.5 text-right whitespace-nowrap">
                              {b.supplier === 'Cliente (VES)' ? 'S/ 0.00*' : fmtPen(b.subtotal)}
                            </td>
                            <td className="py-1 px-1.5 text-right whitespace-nowrap">
                              {fmtPen(b.almacen1Pen)}
                            </td>
                            <td className="py-1 px-2 text-center font-sans font-semibold whitespace-nowrap">
                              {b.supplier}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* 4. Highlights & Conditions */}
              <div className="border border-slate-200 dark:border-slate-800 rounded p-3 bg-slate-50/70 dark:bg-slate-950/60 space-y-2">
                <div className="font-display font-bold text-xs text-slate-900 dark:text-slate-100">
                  4. Puntos Clave de Rentabilidad y Condiciones Comerciales Blindadas
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-[11px]">
                  <ul className="space-y-1 text-teal-800 dark:text-teal-300 font-medium list-disc pl-4">
                    {activeQuote.specialHighlights.map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                  <ul className="space-y-1 text-slate-700 dark:text-slate-300 list-disc pl-4">
                    {activeQuote.commercialConditions.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
