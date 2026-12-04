import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Plus,
  Printer,
} from 'lucide-react';
import { GristContractOrderRecord } from '../data/gristRealData';

interface ActiveContractsCalendarViewProps {
  contracts: GristContractOrderRecord[];
  onChangeContracts: (updated: GristContractOrderRecord[]) => void;
  onBackToLauncher?: () => void;
}

export const ActiveContractsCalendarView: React.FC<ActiveContractsCalendarViewProps> = ({
  contracts,
  onChangeContracts,
  onBackToLauncher,
}) => {
  const [filterSpecialty, setFilterSpecialty] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ACTIVAS' | 'TERMINADAS' | 'ALL'>('ACTIVAS');
  const [showNewModal, setShowNewModal] = useState<boolean>(false);

  const [newCode, setNewCode] = useState('001-2026-SS · LOTE 3');
  const [newClient, setNewClient] = useState('SHOP SMART RETAIL SUPPLY S.A.C.');
  const [newDesc, setNewDesc] = useState('Pedido Sucesivo bajo Contrato Marco N° 001-2026-SS');
  const [newDueDate, setNewDueDate] = useState('2026-11-30');
  const [newAmountPen, setNewAmountPen] = useState(18500);

  const filteredContracts = useMemo(() => {
    return contracts.filter((c) => {
      const matchSpec =
        filterSpecialty === 'ALL' ? true : c.especialidad === filterSpecialty;
      const matchStatus =
        statusFilter === 'ALL'
          ? true
          : statusFilter === 'TERMINADAS'
          ? c.estado === 'Entregada'
          : c.estado !== 'Entregada';
      return matchSpec && matchStatus;
    });
  }, [contracts, filterSpecialty, statusFilter]);

  const summary = useMemo(() => {
    let totalSinIgv = 0;
    let totalConIgv = 0;
    let totalHoras = 0;
    let totalMetrosAlambre = 0;
    let totalOct = 0;
    let totalNov = 0;
    let totalDic = 0;

    for (const c of filteredContracts) {
      totalSinIgv += c.montoSinIgvPen;
      totalConIgv += c.montoConIgvPen;
      totalHoras += c.horasTrabajoEstimadas;
      totalMetrosAlambre += c.materialTotalMetros;
      totalOct += c.proyeccionOct;
      totalNov += c.proyeccionNov;
      totalDic += c.proyeccionDic;
    }

    return {
      totalSinIgv,
      totalConIgv,
      totalHoras,
      totalMetrosAlambre,
      totalOct,
      totalNov,
      totalDic,
    };
  }, [filteredContracts]);

  const handleExportCsvExcel = () => {
    const headers = [
      'Pedido_Cliente',
      'Numero_OP',
      'Cotizacion_Ref',
      'Cliente',
      'RUC',
      'Especialidad',
      'Descripcion',
      'Fecha_Emision',
      'Fecha_Entrega',
      'Estado',
      'Unidades',
      'HT_Estimadas',
      'Material_m',
      'Monto_Sin_IGV_PEN',
      'Monto_Con_IGV_PEN',
      'Avance_Planta_Pct',
    ];
    const rows = filteredContracts.map((c) =>
      [
        `"${c.numeroCliente}"`,
        `"${c.numeroOp}"`,
        `"${c.cotizacionRef}"`,
        `"${c.cliente}"`,
        `"${c.ruc}"`,
        `"${c.especialidad}"`,
        `"${c.descripcion.replace(/"/g, '""')}"`,
        c.fechaEmision,
        c.fechaEntrega,
        c.estado,
        c.unidadesTotales,
        c.horasTrabajoEstimadas,
        c.materialTotalMetros,
        c.montoSinIgvPen.toFixed(2),
        c.montoConIgvPen.toFixed(2),
        c.avancePlantaPct,
      ].join(',')
    );
    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `estrumetal_op_${statusFilter.toLowerCase()}_2026.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateContract = (e: React.FormEvent) => {
    e.preventDefault();
    const created: GristContractOrderRecord = {
      id: `ped-${Date.now()}`,
      numeroCliente: newCode,
      numeroOp: `OP-2026-009${contracts.length + 2}`,
      cotizacionRef: `COT-${newCode}`,
      cliente: newClient,
      ruc: '20602582516',
      especialidad: 'Retail / Alambre',
      descripcion: newDesc,
      fechaEmision: new Date().toISOString().slice(0, 10),
      fechaEntrega: newDueDate,
      estado: 'Activa',
      itemsCount: 10,
      unidadesTotales: 120,
      horasTrabajoEstimadas: 140,
      materialTotalMetros: 680,
      montoSinIgvPen: newAmountPen,
      montoConIgvPen: Number((newAmountPen * 1.18).toFixed(2)),
      avancePlantaPct: 15,
      notas: 'OP registrada en calendario de entregas.',
      proyeccionOct: 40,
      proyeccionNov: 40,
      proyeccionDic: 40,
    };
    onChangeContracts([created, ...contracts]);
    setShowNewModal(false);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="erp-panel overflow-hidden">
        <div className="bg-[#0F172A] text-white px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {onBackToLauncher && (
              <button
                type="button"
                onClick={onBackToLauncher}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Menú Inicial</span>
              </button>
            )}
            <div>
              <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 uppercase tracking-wider">
                <span>Programa 03 · estrumetal-op-activas.exe (3VVebW7KYBD6)</span>
                <span aria-hidden="true">·</span>
                <span className="text-sky-400 font-semibold">
                  OP Activas (Shop Smart 001-2026-SS / Prodac) · Mobilia Cerrado/Terminado
                </span>
              </div>
              <h1 className="text-lg font-bold tracking-tight text-white uppercase mt-0.5">
                Órdenes de Producción (OP Activas) y Calendario de Entregas en Planta
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleExportCsvExcel}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-medium text-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Guardar Excel (CSV)</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-medium text-xs cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-sky-400" />
              <span>Imprimir</span>
            </button>
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nueva OP / Lote</span>
            </button>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-white">
          <div className="p-3.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
              OP EN VISTA ({statusFilter})
            </div>
            <div className="text-xl font-mono font-bold text-slate-900 tabular-nums mt-0.5">
              {filteredContracts.length} Órdenes
            </div>
            <div className="text-xs font-mono text-slate-600 mt-0.5">
              {statusFilter === 'ACTIVAS'
                ? 'Shop Smart (Lote 1 y 2) + Prodac'
                : 'Incluye campaña Mobilia terminada'}
            </div>
          </div>

          <div className="p-3.5 bg-[#DDE5ED]/45">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-600">
              CARTERA FACTURABLE CON IGV (fx)
            </div>
            <div className="mt-1">
              <span
                className="grist-cell-fx text-lg"
                data-fx-label="Cartera Total Con IGV (18%)"
                data-fx-formula="# Grist (Cotizaciones.Con_IGV)\nreturn round(sum(c.Total * 1.18 for c in Cotizaciones), 2)"
              >
                S/ {summary.totalConIgv.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="text-xs font-mono text-slate-600 mt-1">
              Sin IGV: S/ {summary.totalSinIgv.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
          </div>

          <div className="p-3.5 bg-[#DDE5ED]/45">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-600">
              CARGA COMPROMETIDA (HT / METROS) (fx)
            </div>
            <div className="mt-1">
              <span
                className="grist-cell-fx text-lg"
                data-fx-label="Horas de Trabajo y Metros Lineales de Acero"
                data-fx-formula="# Grist (Pedido_items)\nht_total = sum(i.HT_total for i in Pedido_items)\nmat_m = sum(i.Material_total_m for i in Pedido_items)"
              >
                {summary.totalHoras.toFixed(1)} HH · {summary.totalMetrosAlambre.toFixed(0)} m
              </span>
            </div>
            <div className="text-xs font-mono text-slate-600 mt-1">
              Tubo Rect. 2x1" + Cuadrado 3/4" + Galv G40
            </div>
          </div>

          <div className="p-3.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
              PROYECCIÓN TRIMESTRAL (OCT · NOV · DIC)
            </div>
            <div className="text-lg font-mono font-bold text-slate-900 tabular-nums mt-0.5">
              Oct: {summary.totalOct} · Nov: {summary.totalNov} · Dic: {summary.totalDic}
            </div>
            <div className="text-xs font-mono text-slate-600 mt-0.5">
              Unidades en curso (Mobilia cerrado = 0)
            </div>
          </div>
        </div>
      </div>

      {/* Visual Delivery Calendar Strip (Oct - Nov 2026) */}
      <div className="erp-panel p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            <Calendar className="w-4 h-4 text-[#1D4ED8]" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Calendario de Hitos de Entrega y Compromisos de Despacho
            </h2>

            {/* Filter Active vs Completed (Mobilia) */}
            <div className="flex items-center gap-1 bg-slate-200 border border-slate-300 rounded p-0.5 ml-2">
              {(
                [
                  { id: 'ACTIVAS', label: 'Solo OP Activas (En Curso)' },
                  { id: 'TERMINADAS', label: 'Terminadas / Mobilia (Histórico)' },
                  { id: 'ALL', label: 'Ver Todas' },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id)}
                  className={`px-2.5 py-1 rounded-xs text-xs font-semibold cursor-pointer ${
                    statusFilter === st.id
                      ? 'bg-[#1D4ED8] text-white'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1 bg-slate-200 border border-slate-300 rounded p-0.5">
            {(['ALL', 'Retail / Alambre', 'Avícola', 'Pintura Electrostática'] as const).map(
              (sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setFilterSpecialty(sp)}
                  className={`px-2.5 py-1 rounded-xs text-xs font-semibold cursor-pointer ${
                    filterSpecialty === sp
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {sp === 'ALL' ? 'Todas las Líneas' : sp}
                </button>
              )
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {filteredContracts.slice(0, 4).map((c) => (
            <div
              key={c.id}
              className="rounded border border-slate-300 bg-slate-50 p-3 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="px-2 py-0.5 rounded-xs bg-[#1D4ED8] text-white font-bold">
                    ENTREGA: {c.fechaEntrega}
                  </span>
                  <span className="font-bold text-slate-700">{c.numeroCliente}</span>
                </div>
                <div className="text-xs font-bold text-slate-900 mt-2">
                  {c.cliente}
                </div>
                <div className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                  {c.descripcion}
                </div>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-200 space-y-1">
                <div className="flex justify-between text-[11px] font-mono">
                  <span className="text-slate-500">Avance Planta:</span>
                  <span className="font-bold text-slate-900">{c.avancePlantaPct}%</span>
                </div>
                <div className="h-1.5 w-full bg-slate-200 rounded-xs overflow-hidden">
                  <div
                    style={{ width: `${c.avancePlantaPct}%` }}
                    className={`h-full ${
                      c.avancePlantaPct >= 85 ? 'bg-emerald-700' : 'bg-[#1D4ED8]'
                    }`}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Contracts & Delivery Schedule Grist Table */}
      <div className="erp-panel overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-300 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-slate-700" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Matriz de Pedidos, Despiece de Materiales y Proyecciones (Grist 3VVebW7KYBD6)
            </span>
          </div>
          <span className="text-xs font-mono text-slate-500">
            Haz clic en cualquier celda #DDE5ED (.grist-cell-fx) para auditar su fórmula
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="grist-th">
                <th className="py-2 px-2.5">PEDIDO / OP</th>
                <th className="py-2 px-2.5">CLIENTE / DESCRIPCIÓN</th>
                <th className="py-2 px-2">FECHA ENTREGA</th>
                <th className="py-2 px-2 text-right">UNID.</th>
                <th className="py-2 px-2 text-right">HT EST. (fx)</th>
                <th className="py-2 px-2 text-right">MATERIAL (m) (fx)</th>
                <th className="py-2 px-2.5 text-right">MONTO SIN IGV</th>
                <th className="py-2 px-2.5 text-right">TOTAL CON IGV (fx)</th>
                <th className="py-2 px-2 text-center">OCT / NOV / DIC</th>
                <th className="py-2 px-2 text-center">ESTADO</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white font-mono">
              {filteredContracts.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/80">
                  <td className="py-2 px-2.5 border-r border-slate-200 whitespace-nowrap">
                    <div className="font-bold text-slate-900 text-xs">{c.numeroCliente}</div>
                    <div className="text-[11px] text-slate-500">
                      {c.numeroOp} · {c.cotizacionRef}
                    </div>
                  </td>
                  <td className="py-2 px-2.5 font-sans border-r border-slate-200">
                    <div className="font-bold text-slate-900 text-xs">{c.cliente}</div>
                    <div className="text-xs text-slate-700">{c.descripcion}</div>
                    {c.notas && (
                      <div className="text-[11px] text-slate-500 mt-0.5">{c.notas}</div>
                    )}
                  </td>
                  <td className="py-2 px-2 border-r border-slate-200">
                    <input
                      type="date"
                      value={c.fechaEntrega}
                      onChange={(e) =>
                        onChangeContracts(
                          contracts.map((item) =>
                            item.id === c.id
                              ? { ...item, fechaEntrega: e.target.value }
                              : item
                          )
                        )
                      }
                      className="grist-cell-input font-mono text-xs"
                    />
                  </td>
                  <td className="py-2 px-2 text-right border-r border-slate-200">
                    <input
                      type="number"
                      min={1}
                      value={c.unidadesTotales}
                      onChange={(e) => {
                        const qty = Math.max(1, Number(e.target.value) || 1);
                        const ratio = qty / (c.unidadesTotales || 1);
                        onChangeContracts(
                          contracts.map((item) =>
                            item.id === c.id
                              ? {
                                  ...item,
                                  unidadesTotales: qty,
                                  horasTrabajoEstimadas: Number(
                                    (item.horasTrabajoEstimadas * ratio).toFixed(1)
                                  ),
                                  materialTotalMetros: Number(
                                    (item.materialTotalMetros * ratio).toFixed(1)
                                  ),
                                }
                              : item
                          )
                        );
                      }}
                      className="w-16 grist-cell-input text-right font-mono font-bold tabular-nums"
                    />
                  </td>
                  <td className="py-2 px-2 text-right border-r border-slate-200 bg-[#DDE5ED]/45">
                    <span
                      className="grist-cell-fx"
                      data-fx-label={`${c.numeroCliente} · Horas Trabajo Total (HT_total)`}
                      data-fx-formula="# Grist (Pedido_items.HT_total)\nreturn round($Cantidad * $Item.HT_unitario, 2)"
                    >
                      {c.horasTrabajoEstimadas.toFixed(1)} h
                    </span>
                  </td>
                  <td className="py-2 px-2 text-right border-r border-slate-200 bg-[#DDE5ED]/45">
                    <span
                      className="grist-cell-fx"
                      data-fx-label={`${c.numeroCliente} · Material Total (m)`}
                      data-fx-formula="# Grist (Pedido_items.Material_total_m)\nreturn round($Cantidad * sum(p.Largo_mm * p.Cantidad for p in $Modelo.Piezas) / 1000.0, 2)"
                    >
                      {c.materialTotalMetros.toFixed(1)} m
                    </span>
                  </td>
                  <td className="py-2 px-2.5 text-right border-r border-slate-200">
                    <input
                      type="number"
                      step="100"
                      value={c.montoSinIgvPen}
                      onChange={(e) => {
                        const sinIgv = Math.max(0, Number(e.target.value) || 0);
                        onChangeContracts(
                          contracts.map((item) =>
                            item.id === c.id
                              ? {
                                  ...item,
                                  montoSinIgvPen: sinIgv,
                                  montoConIgvPen: Number((sinIgv * 1.18).toFixed(2)),
                                }
                              : item
                          )
                        );
                      }}
                      className="w-24 grist-cell-input text-right font-mono font-semibold tabular-nums"
                    />
                  </td>
                  <td className="py-2 px-2.5 text-right border-r border-slate-200 bg-[#DDE5ED]/65">
                    <span
                      className="grist-cell-fx"
                      data-fx-label={`${c.numeroCliente} · Total Con IGV (18%)`}
                      data-fx-formula="# Grist (Cotizaciones.Con_IGV)\nreturn round($Total * 1.18, 2)"
                    >
                      S/ {c.montoConIgvPen.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </span>
                  </td>
                  <td className="py-2 px-2 text-center border-r border-slate-200 text-xs text-slate-700">
                    {c.proyeccionOct} / {c.proyeccionNov} / {c.proyeccionDic}
                  </td>
                  <td className="py-2 px-2 text-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-xs text-xs font-bold border ${
                        c.estado === 'Entregada'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : c.estado === 'Observada'
                          ? 'bg-red-50 text-red-800 border-red-300'
                          : 'bg-sky-50 text-sky-900 border-sky-300'
                      }`}
                    >
                      {c.estado === 'Entregada' ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <AlertTriangle className="w-3 h-3" />
                      )}
                      {c.estado}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleCreateContract}
            className="w-full max-w-md rounded border border-slate-300 bg-white p-5 shadow-xl space-y-3"
          >
            <h3 className="text-sm font-bold uppercase text-slate-900 border-b border-slate-200 pb-2">
              Registrar Nuevo Contrato / Pedido en Calendario
            </h3>
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                Código de Pedido / Contrato
              </label>
              <input
                type="text"
                required
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                className="w-full grist-cell-input font-mono"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                Cliente
              </label>
              <input
                type="text"
                required
                value={newClient}
                onChange={(e) => setNewClient(e.target.value)}
                className="w-full grist-cell-input"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                Descripción Contractual
              </label>
              <input
                type="text"
                required
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="w-full grist-cell-input"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                  Fecha de Entrega
                </label>
                <input
                  type="date"
                  required
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  className="w-full grist-cell-input font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                  Monto Sin IGV (S/)
                </label>
                <input
                  type="number"
                  required
                  value={newAmountPen}
                  onChange={(e) => setNewAmountPen(Number(e.target.value) || 0)}
                  className="w-full grist-cell-input font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="px-3 py-1.5 rounded border border-slate-300 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded bg-[#1D4ED8] text-white font-semibold text-xs cursor-pointer"
              >
                Guardar Contrato
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
