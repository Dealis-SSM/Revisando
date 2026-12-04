import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  MachineResource,
  PlantOperator,
  ProductionOrder,
  ProductionTimeMaterialLog,
  RawMaterialItem,
  calculatePayrollSummary,
  calculateTimeMaterialLogMetrics,
} from '../utils/erpEngine';

interface PayrollTareoViewProps {
  operators: PlantOperator[];
  onChangeOperators: (updated: PlantOperator[]) => void;
  productions: ProductionOrder[];
  machines: MachineResource[];
  rawMaterials: RawMaterialItem[];
  timeMaterialLogs: ProductionTimeMaterialLog[];
  onChangeTimeMaterialLogs: (updated: ProductionTimeMaterialLog[]) => void;
  onApplyPlantTariffToQuoters: (newTariffPen: number) => void;
}

export const PayrollTareoView: React.FC<PayrollTareoViewProps> = ({
  operators,
  onChangeOperators,
  productions,
  machines,
  rawMaterials,
  timeMaterialLogs,
  onChangeTimeMaterialLogs,
  onApplyPlantTariffToQuoters,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'tiempos_materiales' | 'planilla_hh'>(
    'tiempos_materiales'
  );
  const [filterOpId, setFilterOpId] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<
    'ALL' | 'Pendiente' | 'Validado' | 'Observado'
  >('ALL');
  const [occupancyPct, setOccupancyPct] = useState<number>(85);
  const [appliedToast, setAppliedToast] = useState<boolean>(false);

  // Formula Audit Inspector State
  const [inspectedFx, setInspectedFx] = useState<{
    label: string;
    formula: string;
    operands: string;
  }>({
    label: 'Tarifa HH Planta',
    formula: '= Costo_Mensual_Planilla / (Horas_Disponibles * $Ocupacion_Pct)',
    operands: 'Régimen General Perú + ESSALUD 9% + SCTR 1.53% + CTS/Gratif/Vac',
  });

  // Quick Entry Form State for Floor PC
  const [newProdId, setNewProdId] = useState<string>(
    productions[0]?.id || 'prod-mobilia-sep'
  );
  const [newOperatorId, setNewOperatorId] = useState<string>(
    operators[0]?.id || 'op-01'
  );
  const [newMachineId, setNewMachineId] = useState<string>(
    machines[1]?.id || 'mach-anupress'
  );
  const [newStage, setNewStage] =
    useState<ProductionTimeMaterialLog['processStage']>('Punzonado');
  const [newStartTime, setNewStartTime] = useState<string>('07:30');
  const [newEndTime, setNewEndTime] = useState<string>('16:45');
  const [newBreakMin, setNewBreakMin] = useState<number>(45);
  const [newPieces, setNewPieces] = useState<number>(120);
  const [newMaterialId, setNewMaterialId] = useState<string>(
    rawMaterials[0]?.id || 'mat-plancha-08-g40'
  );
  const [newMaterialQty, setNewMaterialQty] = useState<number>(25);
  const [newNotes, setNewNotes] = useState<string>(
    'Lote procesado según plano DXF sin incidencias.'
  );

  const payrollSummary = useMemo(
    () => calculatePayrollSummary(operators, occupancyPct),
    [operators, occupancyPct]
  );

  const enrichedLogs = useMemo(() => {
    return timeMaterialLogs
      .filter((log) => {
        if (filterOpId !== 'ALL' && log.productionId !== filterOpId) return false;
        if (filterStatus !== 'ALL' && log.validationStatus !== filterStatus)
          return false;
        return true;
      })
      .map((log) => {
        const metrics = calculateTimeMaterialLogMetrics(
          log,
          machines,
          rawMaterials,
          payrollSummary.calculatedPlantTariffHHPen,
          3.75
        );
        const prod = productions.find((p) => p.id === log.productionId);
        const operator = operators.find((o) => o.id === log.operatorId);
        const machine = machines.find((m) => m.id === log.machineId);
        const material = rawMaterials.find((r) => r.id === log.materialId);
        return {
          log,
          metrics,
          prod,
          operator,
          machine,
          material,
        };
      });
  }, [
    timeMaterialLogs,
    filterOpId,
    filterStatus,
    machines,
    rawMaterials,
    productions,
    operators,
    payrollSummary.calculatedPlantTariffHHPen,
  ]);

  const logsTotals = useMemo(() => {
    let totalNetHours = 0;
    let totalPieces = 0;
    let totalCostPen = 0;
    let pendingCount = 0;
    let validatedCount = 0;

    for (const item of enrichedLogs) {
      totalNetHours += item.metrics.netHours;
      totalPieces += item.log.piecesCompleted;
      totalCostPen += item.metrics.totalLogCostPen;
      if (item.log.validationStatus === 'Pendiente') pendingCount++;
      if (item.log.validationStatus === 'Validado') validatedCount++;
    }

    return {
      totalNetHours: Number(totalNetHours.toFixed(2)),
      totalPieces,
      totalCostPen: Number(totalCostPen.toFixed(2)),
      pendingCount,
      validatedCount,
    };
  }, [enrichedLogs]);

  const handleAddLog = (e: React.FormEvent) => {
    e.preventDefault();
    const nextCode = `REG-2026-04${15 + timeMaterialLogs.length}`;
    const newEntry: ProductionTimeMaterialLog = {
      id: `tml-${Date.now()}`,
      code: nextCode,
      date: new Date().toISOString().slice(0, 10),
      productionId: newProdId,
      operatorId: newOperatorId,
      machineId: newMachineId,
      processStage: newStage,
      startTime: newStartTime,
      endTime: newEndTime,
      breakMinutes: newBreakMin,
      piecesCompleted: newPieces,
      scrapPieces: 0,
      materialId: newMaterialId,
      materialQtyUsed: newMaterialQty,
      validationStatus: 'Pendiente',
      notes: newNotes,
    };
    onChangeTimeMaterialLogs([newEntry, ...timeMaterialLogs]);
  };

  const handleUpdateLogField = <K extends keyof ProductionTimeMaterialLog>(
    logId: string,
    field: K,
    value: ProductionTimeMaterialLog[K]
  ) => {
    onChangeTimeMaterialLogs(
      timeMaterialLogs.map((l) =>
        l.id === logId ? { ...l, [field]: value } : l
      )
    );
  };

  const handleValidateAllPending = () => {
    onChangeTimeMaterialLogs(
      timeMaterialLogs.map((l) =>
        l.validationStatus === 'Pendiente'
          ? {
              ...l,
              validationStatus: 'Validado',
              validatedBy: 'Ing. H. Salazar',
            }
          : l
      )
    );
  };

  const handleDeleteLog = (logId: string) => {
    if (timeMaterialLogs.length <= 1) return;
    onChangeTimeMaterialLogs(timeMaterialLogs.filter((l) => l.id !== logId));
  };

  const handleExportLogsCsv = () => {
    const headers = [
      'Codigo_Parte',
      'Fecha',
      'OP',
      'Operario',
      'Maquina',
      'Proceso',
      'Hora_Inicio',
      'Hora_Fin',
      'Refrigerio_Min',
      'Horas_Netas',
      'Piezas_Producidas',
      'Material_Consumido',
      'Cant_Material',
      'Costo_Total_PEN',
      'Estado_Validacion',
    ];
    const rows = enrichedLogs.map((item) =>
      [
        item.log.code,
        item.log.date,
        item.prod?.code || item.log.productionId,
        `"${item.operator?.fullName || ''}"`,
        `"${item.machine?.name || ''}"`,
        item.log.processStage,
        item.log.startTime,
        item.log.endTime,
        item.log.breakMinutes,
        item.metrics.netHours,
        item.log.piecesCompleted,
        `"${item.material?.name || ''}"`,
        item.log.materialQtyUsed,
        item.metrics.totalLogCostPen,
        item.log.validationStatus,
      ].join(',')
    );
    const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const a = document.createElement('a');
    a.href = encodeURI(csv);
    a.download = 'planilla_tiempos_y_materiales_estrumetal.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-3">
      {/* Header Frame: Command Header + Executive KPI Strip */}
      <div className="erp-panel overflow-hidden">
        <div className="erp-blueprint-header px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 uppercase tracking-wider">
                <span>Control de Tiempos y Mano de Obra</span>
                <span aria-hidden="true">·</span>
                <span className="text-slate-200 font-semibold">
                  Tarifa Vigente S/ {payrollSummary.calculatedPlantTariffHHPen}/HH
                </span>
              </div>
              <h1 className="text-base font-bold tracking-tight text-white uppercase mt-0.5">
                Planilla de Tiempos, Materiales y Costo HH de Planta
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center bg-slate-950 border border-slate-800 rounded p-0.5 gap-0.5">
                <button
                  type="button"
                  onClick={() => setActiveSubTab('tiempos_materiales')}
                  className={`px-3 py-1 rounded-xs text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    activeSubTab === 'tiempos_materiales'
                      ? 'bg-[#1D4ED8] text-white font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  01. Registro de Tiempos y Materiales (Piso)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('planilla_hh')}
                  className={`px-3 py-1 rounded-xs text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    activeSubTab === 'planilla_hh'
                      ? 'bg-[#1D4ED8] text-white font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  02. Planilla Salarial y Tarifa HH (S/ {payrollSummary.calculatedPlantTariffHHPen})
                </button>
              </div>

              <button
                type="button"
                onClick={handleExportLogsCsv}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-white whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-300" />
                <span>Exportar CSV</span>
              </button>
            </div>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-white">
          <div className="p-3.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
              HORAS NETAS REGISTRADAS
            </div>
            <div className="text-xl font-mono font-bold text-slate-900 tabular-nums mt-0.5">
              {logsTotals.totalNetHours} HH
            </div>
            <div className="text-xs font-mono text-slate-500 mt-0.5">
              Descontando minutos de refrigerio
            </div>
          </div>

          <div className="p-3.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
              PIEZAS COMPLETADAS EN TURNO
            </div>
            <div className="text-xl font-mono font-bold text-slate-900 tabular-nums mt-0.5">
              {logsTotals.totalPieces.toLocaleString()} pzas
            </div>
            <div className="text-xs font-mono text-slate-600 mt-0.5">
              Trazabilidad por máquina y operario
            </div>
          </div>

          <div className="p-3.5 bg-[#DDE5ED]/45">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-600">
              COSTO IMPUTADO (HH + MÁQ + MAT)
            </div>
            <div className="text-xl font-mono font-bold text-slate-900 tabular-nums mt-0.5">
              S/ {logsTotals.totalCostPen.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-xs font-mono text-slate-600 mt-0.5">
              Tarifa planta: <strong>S/ {payrollSummary.calculatedPlantTariffHHPen}/HH</strong>
            </div>
          </div>

          <div className="p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                VALIDACIÓN DE SUPERVISIÓN
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {logsTotals.validatedCount} validados
              </span>
            </div>
            <div className="flex items-center justify-between mt-1.5">
              <span className="text-xl font-mono font-bold text-slate-900 tabular-nums">
                {logsTotals.pendingCount} Pendientes
              </span>
              {logsTotals.pendingCount > 0 && (
                <button
                  type="button"
                  onClick={handleValidateAllPending}
                  className="px-3 py-1 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-xs whitespace-nowrap cursor-pointer"
                >
                  Validar Todos
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Formula Audit Bar */}
        <div className="px-4 py-1.5 bg-slate-900 text-white border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-1.5 py-0.5 rounded-xs bg-[#0284C7] text-white font-bold text-[10px]">
              fx
            </span>
            <span className="text-slate-300 font-semibold shrink-0">
              {inspectedFx.label}:
            </span>
            <span className="text-emerald-300 truncate">{inspectedFx.formula}</span>
          </div>
          <div className="text-slate-400 text-[11px] truncate">
            Insumos: <strong className="text-slate-200">{inspectedFx.operands}</strong>
          </div>
        </div>
      </div>

      {activeSubTab === 'tiempos_materiales' ? (
        <>
          {/* Fast Floor PC Registration Panel */}
          <form
            onSubmit={handleAddLog}
            className="erp-panel p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#1D4ED8]" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Nuevo Registro de Tiempo y Consumo de Material en Planta (Terminal PC)
                </h2>
              </div>
              <button
                type="submit"
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Registrar Parte en OP</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-9 gap-2.5 items-end">
              <div className="col-span-2">
                <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                  1. Orden de Producción (OP)
                </label>
                <select
                  value={newProdId}
                  onChange={(e) => setNewProdId(e.target.value)}
                  className="w-full grist-cell-input font-semibold"
                >
                  {productions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} · {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-span-2">
                <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                  2. Operario Asignado
                </label>
                <select
                  value={newOperatorId}
                  onChange={(e) => setNewOperatorId(e.target.value)}
                  className="w-full grist-cell-input font-medium"
                >
                  {operators.map((op) => (
                    <option key={op.id} value={op.id}>
                      {op.fullName} ({op.area})
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-span-2">
                <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                  3. Máquina / Estación Utilizada
                </label>
                <select
                  value={newMachineId}
                  onChange={(e) => setNewMachineId(e.target.value)}
                  className="w-full grist-cell-input"
                >
                  {machines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.code} · {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                  4. Hora Inicio
                </label>
                <input
                  type="time"
                  value={newStartTime}
                  onChange={(e) => setNewStartTime(e.target.value)}
                  className="w-full grist-cell-input font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                  5. Hora Fin
                </label>
                <input
                  type="time"
                  value={newEndTime}
                  onChange={(e) => setNewEndTime(e.target.value)}
                  className="w-full grist-cell-input font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                  Refrig. (min)
                </label>
                <input
                  type="number"
                  value={newBreakMin}
                  onChange={(e) => setNewBreakMin(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full grist-cell-input font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 lg:grid-cols-9 gap-2.5 items-end pt-1">
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                  Etapa Proceso
                </label>
                <select
                  value={newStage}
                  onChange={(e) =>
                    setNewStage(
                      e.target.value as ProductionTimeMaterialLog['processStage']
                    )
                  }
                  className="w-full grist-cell-input font-medium"
                >
                  <option value="Corte">Corte</option>
                  <option value="Punzonado">Punzonado</option>
                  <option value="Doblez">Doblez</option>
                  <option value="Soldadura">Soldadura</option>
                  <option value="Pintura y Decapado">Pintura y Decapado</option>
                  <option value="Armado">Armado</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                  Piezas Buenas
                </label>
                <input
                  type="number"
                  value={newPieces}
                  onChange={(e) => setNewPieces(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full grist-cell-input font-mono font-bold tabular-nums"
                />
              </div>

              <div className="col-span-3">
                <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                  6. Material / Plancha / Químico Consumido
                </label>
                <select
                  value={newMaterialId}
                  onChange={(e) => setNewMaterialId(e.target.value)}
                  className="w-full grist-cell-input"
                >
                  {rawMaterials.map((rm) => (
                    <option key={rm.id} value={rm.id}>
                      {rm.sku} · {rm.name} ({rm.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                  Cant. Material
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={newMaterialQty}
                  onChange={(e) =>
                    setNewMaterialQty(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full grist-cell-input font-mono font-bold tabular-nums"
                />
              </div>

              <div className="col-span-3">
                <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                  Observaciones de Operación / Control Calidad
                </label>
                <input
                  type="text"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full grist-cell-input"
                />
              </div>
            </div>
          </form>

          {/* Interactive Table: Planilla de Registro de Tiempos y Materiales */}
          <div className="erp-panel overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-100 border-b border-slate-300">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-slate-700" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Registros de Tiempos y Materiales ({enrichedLogs.length})
                </span>
                <span className="text-xs text-slate-500 hidden md:inline">
                  · Blanco = editable · Gris acero (#DDE5ED) = clic para auditar fórmula fx
                </span>
              </div>

              {/* Filter Bar */}
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={filterOpId}
                  onChange={(e) => setFilterOpId(e.target.value)}
                  className="grist-cell-input text-xs font-medium"
                >
                  <option value="ALL">Todas las OPs</option>
                  {productions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} · {p.name}
                    </option>
                  ))}
                </select>

                <div className="flex items-center bg-slate-200 border border-slate-300 rounded p-0.5">
                  {(['ALL', 'Pendiente', 'Validado', 'Observado'] as const).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setFilterStatus(st)}
                        className={`px-2.5 py-0.5 rounded-xs text-xs font-semibold transition-colors cursor-pointer ${
                          filterStatus === st
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {st === 'ALL' ? 'Todos' : st}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="grist-th">
                    <th className="py-2 px-2.5">PARTE / FECHA</th>
                    <th className="py-2 px-2">ORDEN PRODUCCIÓN (OP)</th>
                    <th className="py-2 px-2">OPERARIO</th>
                    <th className="py-2 px-2">MÁQUINA UTILIZADA</th>
                    <th className="py-2 px-2">INICIO – FIN (REF.)</th>
                    <th className="py-2 px-2 text-right">H. NETAS (fx)</th>
                    <th className="py-2 px-1.5 text-right">PZAS</th>
                    <th className="py-2 px-2">MATERIAL CONSUMIDO</th>
                    <th className="py-2 px-1.5 text-right">CANT.</th>
                    <th className="py-2 px-2 text-right">COSTO TOTAL (fx)</th>
                    <th className="py-2 px-2 text-center">VALIDACIÓN</th>
                    <th className="py-2 px-1.5 text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {enrichedLogs.map(({ log, metrics, material }) => (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-1.5 px-2.5 font-mono whitespace-nowrap border-r border-slate-200">
                        <div className="font-bold text-slate-900 text-xs">{log.code}</div>
                        <div className="text-[11px] text-slate-500">{log.date}</div>
                      </td>

                      {/* Editable OP selector */}
                      <td className="py-1.5 px-1.5 border-r border-slate-200">
                        <select
                          value={log.productionId}
                          onChange={(e) =>
                            handleUpdateLogField(log.id, 'productionId', e.target.value)
                          }
                          className="w-36 grist-cell-input font-semibold"
                        >
                          {productions.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.code} · {p.name.slice(0, 18)}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Editable Operator selector */}
                      <td className="py-1.5 px-1.5 border-r border-slate-200">
                        <select
                          value={log.operatorId}
                          onChange={(e) =>
                            handleUpdateLogField(log.id, 'operatorId', e.target.value)
                          }
                          className="w-36 grist-cell-input font-medium"
                        >
                          {operators.map((op) => (
                            <option key={op.id} value={op.id}>
                              {op.fullName}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Editable Machine selector */}
                      <td className="py-1.5 px-1.5 border-r border-slate-200">
                        <select
                          value={log.machineId}
                          onChange={(e) =>
                            handleUpdateLogField(log.id, 'machineId', e.target.value)
                          }
                          className="w-36 grist-cell-input"
                        >
                          {machines.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.code} · {m.name}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Editable Start & End Time */}
                      <td className="py-1.5 px-2 whitespace-nowrap border-r border-slate-200">
                        <div className="flex items-center gap-1 font-mono">
                          <input
                            type="time"
                            value={log.startTime}
                            onChange={(e) =>
                              handleUpdateLogField(log.id, 'startTime', e.target.value)
                            }
                            className="grist-cell-input px-1 py-0.5 text-xs tabular-nums"
                          />
                          <span className="text-slate-400">–</span>
                          <input
                            type="time"
                            value={log.endTime}
                            onChange={(e) =>
                              handleUpdateLogField(log.id, 'endTime', e.target.value)
                            }
                            className="grist-cell-input px-1 py-0.5 text-xs tabular-nums"
                          />
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                          Refrig: {log.breakMinutes}m · {log.processStage}
                        </div>
                      </td>

                      {/* Calculated Net Hours (fx) */}
                      <td
                        onClick={() =>
                          setInspectedFx({
                            label: `${log.code} · Horas Netas`,
                            formula: '= ($Hora_Fin - $Hora_Inicio) - ($Refrigerio_Min / 60)',
                            operands: `(${log.endTime} - ${log.startTime}) - (${log.breakMinutes}m / 60) = ${metrics.netHours} HH`,
                          })
                        }
                        className="py-1.5 px-2 text-right whitespace-nowrap border-r border-slate-200 bg-[#DDE5ED]/45 cursor-pointer"
                      >
                        <span className="grist-cell-fx">{metrics.netHours} h</span>
                        {metrics.overtimeHours > 0 && (
                          <div className="text-[11px] text-amber-800 font-mono font-semibold mt-0.5">
                            +{metrics.overtimeHours}h ext
                          </div>
                        )}
                      </td>

                      {/* Editable Pieces Completed */}
                      <td className="py-1.5 px-1.5 text-right border-r border-slate-200">
                        <input
                          type="number"
                          value={log.piecesCompleted}
                          onChange={(e) =>
                            handleUpdateLogField(
                              log.id,
                              'piecesCompleted',
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          className="w-16 grist-cell-input text-right font-mono font-bold tabular-nums"
                        />
                      </td>

                      {/* Editable Material Consumed */}
                      <td className="py-1.5 px-1.5 border-r border-slate-200">
                        <select
                          value={log.materialId}
                          onChange={(e) =>
                            handleUpdateLogField(log.id, 'materialId', e.target.value)
                          }
                          className="w-40 grist-cell-input"
                        >
                          {rawMaterials.map((rm) => (
                            <option key={rm.id} value={rm.id}>
                              {rm.name}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Editable Material Qty */}
                      <td className="py-1.5 px-1.5 text-right whitespace-nowrap border-r border-slate-200">
                        <div className="flex items-center justify-end gap-1">
                          <input
                            type="number"
                            step="0.5"
                            value={log.materialQtyUsed}
                            onChange={(e) =>
                              handleUpdateLogField(
                                log.id,
                                'materialQtyUsed',
                                Math.max(0, Number(e.target.value) || 0)
                              )
                            }
                            className="w-16 grist-cell-input text-right font-mono font-semibold tabular-nums"
                          />
                          <span className="text-[11px] font-mono text-slate-500">
                            {material?.unit || 'und'}
                          </span>
                        </div>
                      </td>

                      {/* Calculated Total Cost of Log (fx) */}
                      <td
                        onClick={() =>
                          setInspectedFx({
                            label: `${log.code} · Costo Total Parte`,
                            formula: '= $Costo_MO + $Costo_Maquina_FROR + $Costo_Material',
                            operands: `S/ ${metrics.laborCostPen} (HH) + S/ ${metrics.machineCostPen} (Máq) + S/ ${metrics.materialCostPen} (Mat) = S/ ${metrics.totalLogCostPen.toFixed(2)}`,
                          })
                        }
                        className="py-1.5 px-2.5 text-right font-mono tabular-nums border-r border-slate-200 bg-[#DDE5ED]/60 cursor-pointer"
                      >
                        <span className="grist-cell-fx">
                          S/ {metrics.totalLogCostPen.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </span>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          Mat S/ {metrics.materialCostPen} · HH S/ {metrics.laborCostPen}
                        </div>
                      </td>

                      {/* Supervisor Validation Status Selector */}
                      <td className="py-1.5 px-2 text-center border-r border-slate-200">
                        <select
                          value={log.validationStatus}
                          onChange={(e) =>
                            handleUpdateLogField(
                              log.id,
                              'validationStatus',
                              e.target.value as ProductionTimeMaterialLog['validationStatus']
                            )
                          }
                          className={`px-2 py-1 rounded text-xs font-mono font-semibold border cursor-pointer ${
                            log.validationStatus === 'Validado'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : log.validationStatus === 'Observado'
                              ? 'bg-red-50 text-red-800 border-red-300'
                              : 'bg-slate-100 text-slate-800 border-slate-300'
                          }`}
                        >
                          <option value="Pendiente" className="bg-white text-slate-800">
                            Pendiente
                          </option>
                          <option value="Validado" className="bg-white text-emerald-800">
                            Validado
                          </option>
                          <option value="Observado" className="bg-white text-red-800">
                            Observado
                          </option>
                        </select>
                      </td>

                      <td className="py-1.5 px-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleDeleteLog(log.id)}
                          className="p-1 rounded text-slate-400 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                          title="Eliminar registro"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* Sub-Tab 2: Planilla Salarial Mensual y Cálculo de Tarifa Real HH */
        <div className="erp-panel p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                Planilla de Operarios Metalmecánicos (Régimen General Perú + SCTR)
              </h2>
              <p className="text-xs text-slate-500">
                Calcula el costo real por Hora-Hombre productiva al {occupancyPct}% de ocupación de planta
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-xs font-mono text-slate-600">
                <span>Ocupación Planta:</span>
                <input
                  type="range"
                  min={60}
                  max={100}
                  value={occupancyPct}
                  onChange={(e) => setOccupancyPct(Number(e.target.value))}
                  className="w-24 accent-[#1D4ED8] cursor-pointer"
                />
                <span className="text-[#1D4ED8] font-bold tabular-nums">{occupancyPct}%</span>
              </div>

              <button
                type="button"
                onClick={() => {
                  onApplyPlantTariffToQuoters(payrollSummary.calculatedPlantTariffHHPen);
                  setAppliedToast(true);
                  setTimeout(() => setAppliedToast(false), 3000);
                }}
                className="px-3.5 py-1.5 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-xs whitespace-nowrap cursor-pointer"
              >
                Sincronizar Tarifa (S/ {payrollSummary.calculatedPlantTariffHHPen}/HH) a Cotizadores
              </button>
            </div>
          </div>

          {appliedToast && (
            <div className="px-3.5 py-2 rounded bg-emerald-50 border border-emerald-300 text-xs font-semibold text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              <span>
                Tarifa de S/ {payrollSummary.calculatedPlantTariffHHPen}/HH aplicada a todos los cotizadores activos.
              </span>
            </div>
          )}

          <div className="overflow-x-auto border border-slate-300 rounded">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="grist-th">
                  <th className="py-2 px-3">DNI / OPERARIO</th>
                  <th className="py-2 px-2.5">ESPECIALIDAD</th>
                  <th className="py-2 px-2.5 text-right">SUELDO BASE S/</th>
                  <th className="py-2 px-2.5 text-right">ESSALUD + SCTR (fx)</th>
                  <th className="py-2 px-2.5 text-right">CTS + GRATIF. + VAC. (fx)</th>
                  <th className="py-2 px-2.5 text-right">COSTO EMPRESA MES (fx)</th>
                  <th className="py-2 px-3 text-right">COSTO HH REAL (fx)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono bg-white">
                {payrollSummary.operatorRows.map((row) => (
                  <tr key={row.operator.id} className="hover:bg-slate-50/80">
                    <td className="py-2 px-3 font-sans border-r border-slate-200">
                      <div className="font-bold text-slate-900">{row.operator.fullName}</div>
                      <div className="text-xs font-mono text-slate-500">
                        DNI {row.operator.dni} · {row.operator.area}
                      </div>
                    </td>
                    <td className="py-2 px-2.5 font-sans text-slate-600 border-r border-slate-200">
                      {row.operator.role}
                    </td>
                    <td className="py-2 px-2.5 text-right tabular-nums border-r border-slate-200">
                      <input
                        type="number"
                        value={row.operator.baseMonthlySalaryPen}
                        onChange={(e) => {
                          const val = Number(e.target.value) || 0;
                          onChangeOperators(
                            operators.map((o) =>
                              o.id === row.operator.id
                                ? { ...o, baseMonthlySalaryPen: val }
                                : o
                            )
                          );
                        }}
                        className="w-24 grist-cell-input text-right font-mono font-semibold tabular-nums"
                      />
                    </td>
                    <td
                      onClick={() =>
                        setInspectedFx({
                          label: `${row.operator.fullName} · ESSALUD + SCTR`,
                          formula: '= ($Sueldo_Base + $Asig_Familiar) * (9% ESSALUD + 1.53% SCTR)',
                          operands: `ESSALUD S/ ${row.essaludPen.toFixed(2)} + SCTR S/ ${row.sctrPen.toFixed(2)}`,
                        })
                      }
                      className="py-2 px-2.5 text-right tabular-nums border-r border-slate-200 bg-[#DDE5ED]/35 cursor-pointer"
                    >
                      <span className="grist-cell-fx">
                        S/ {(row.essaludPen + row.sctrPen).toFixed(2)}
                      </span>
                    </td>
                    <td
                      onClick={() =>
                        setInspectedFx({
                          label: `${row.operator.fullName} · Beneficios Sociales`,
                          formula: '= $CTS_Mensual + $Gratificacion_Mensual + $Vacaciones_Mensual',
                          operands: `CTS S/ ${row.ctsPen.toFixed(2)} + Gratif S/ ${row.gratificacionPen.toFixed(2)} + Vac S/ ${row.vacacionesPen.toFixed(2)}`,
                        })
                      }
                      className="py-2 px-2.5 text-right tabular-nums border-r border-slate-200 bg-[#DDE5ED]/35 cursor-pointer"
                    >
                      <span className="grist-cell-fx">
                        S/ {(row.ctsPen + row.gratificacionPen + row.vacacionesPen).toFixed(2)}
                      </span>
                    </td>
                    <td
                      onClick={() =>
                        setInspectedFx({
                          label: `${row.operator.fullName} · Costo Mensual Empresa`,
                          formula: '= $Remuneracion + $Aportes + $Provisiones + $EPP_Senati',
                          operands: `Total mensual = S/ ${row.totalMonthlyEmployerCostPen.toFixed(2)}`,
                        })
                      }
                      className="py-2 px-2.5 text-right tabular-nums border-r border-slate-200 bg-[#DDE5ED]/45 cursor-pointer"
                    >
                      <span className="grist-cell-fx">
                        S/ {row.totalMonthlyEmployerCostPen.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </span>
                    </td>
                    <td
                      onClick={() =>
                        setInspectedFx({
                          label: `${row.operator.fullName} · Costo HH Efectivo`,
                          formula: '= $Costo_Mensual_Empresa / ($Horas_Disponibles_Mes * $Ocupacion_Pct)',
                          operands: `S/ ${row.totalMonthlyEmployerCostPen.toFixed(2)} / (${row.productiveHoursMonth.toFixed(1)} HH prod. al ${occupancyPct}%) = S/ ${row.effectiveHourlyCostPen.toFixed(2)}/HH`,
                        })
                      }
                      className="py-2 px-3 text-right tabular-nums bg-[#DDE5ED]/65 cursor-pointer"
                    >
                      <span className="grist-cell-fx">
                        S/ {row.effectiveHourlyCostPen.toFixed(2)} / HH
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
