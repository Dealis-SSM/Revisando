import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  FileSpreadsheet,
  Layers,
  Plus,
  Printer,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  GristAccidentAbsenceRecord,
  GristWorkerRecord,
  REAL_GRIST_ACCIDENTS,
  REAL_GRIST_RAW_MATERIALS,
  REAL_GRIST_WORKERS,
} from '../data/gristRealData';
import {
  INITIAL_MACHINES,
  INITIAL_OPERATORS,
  INITIAL_TIME_MATERIAL_LOGS,
} from '../data/estrumetalSeed';
import {
  OpActualItem,
  OpActualRecord,
  OpEstadoOperativo,
  createNextOpRecord,
  filterOpActuales,
  summarizeOpLibro,
} from '../utils/currentOpsEngine';
import {
  MachineResource,
  PlantOperator,
  ProductionOrder,
  ProductionTimeMaterialLog,
  RawMaterialItem,
} from '../utils/erpEngine';
import { PayrollAccidentsModuleView } from './PayrollAccidentsModuleView';
import { PayrollTareoView } from './PayrollTareoView';

interface OrdenesProduccionYPlanillaPanelProps {
  currentOps: OpActualRecord[];
  numeracionFaltante: string[];
  onChangeCurrentOps: (updated: OpActualRecord[]) => void;
  onApplyPlantTariffToQuoters?: (newTariffPen: number) => void;
}

export default function OrdenesProduccionYPlanillaPanel({
  currentOps,
  numeracionFaltante,
  onChangeCurrentOps,
  onApplyPlantTariffToQuoters = () => {},
}: OrdenesProduccionYPlanillaPanelProps) {
  const [workers15, onChangeWorkers15] = useState<GristWorkerRecord[]>(REAL_GRIST_WORKERS);
  const [accidents, onChangeAccidents] =
    useState<GristAccidentAbsenceRecord[]>(REAL_GRIST_ACCIDENTS);
  const [operators, onChangeOperators] = useState<PlantOperator[]>(INITIAL_OPERATORS);
  const [machines] = useState<MachineResource[]>(INITIAL_MACHINES);
  const [rawMaterials] = useState<RawMaterialItem[]>(REAL_GRIST_RAW_MATERIALS);
  const [timeMaterialLogs, onChangeTimeMaterialLogs] = useState<ProductionTimeMaterialLog[]>(
    INITIAL_TIME_MATERIAL_LOGS
  );

  const [activeSubTab, setActiveSubTab] = useState<
    'libro_op_actuales' | 'tareo_planta' | 'planilla_15_sctr'
  >('libro_op_actuales');

  // Filters for the 25 current OPs (OP 097 - OP 123)
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [areaFilter, setAreaFilter] = useState<string>('TODAS');
  const [trabajoFilter, setTrabajoFilter] = useState<string>('TODOS');
  const [estadoFilter, setEstadoFilter] = useState<string>('TODOS');

  // Selected OP for official B-F "ORIGINAL · ADMINISTRACIÓN" modal
  const [selectedOpSheet, setSelectedOpSheet] = useState<OpActualRecord | null>(null);

  // New OP Modal State (OP 124+)
  const [showNewOpModal, setShowNewOpModal] = useState<boolean>(false);
  const [newCliente, setNewCliente] = useState<string>('MOBILIA INDUSTRIAL S.A.C.');
  const [newTrabajo, setNewTrabajo] = useState<'FABRICACIÓN' | 'PINTURA ELECTROSTÁTICA'>('FABRICACIÓN');
  const [newPedido, setNewPedido] = useState<string>('S02770');
  const [newArea, setNewArea] = useState<string>('Corte, Soldadura y Pintura');
  const [newDetalleArea, setNewDetalleArea] = useState<string>('');
  const [newEmision, setNewEmision] = useState<string>('2026-11-12');
  const [newInicio, setNewInicio] = useState<string>('2026-11-13');
  const [newEntrega, setNewEntrega] = useState<string>('2026-11-20');
  const [newNotaSuelta, setNewNotaSuelta] = useState<string>('');
  const [newItems, setNewItems] = useState<OpActualItem[]>([
    {
      item: 1,
      producto: 'CANASTILLA CHECKOUT ALTA CON SEPARADOR',
      um: 'UND',
      cantidad: 50,
      notas: [],
    },
  ]);

  const libroSummary = useMemo(
    () => summarizeOpLibro(currentOps, numeracionFaltante),
    [currentOps, numeracionFaltante]
  );

  const filteredOps = useMemo(
    () =>
      filterOpActuales(currentOps, {
        search: searchQuery,
        area: areaFilter,
        trabajo: trabajoFilter,
        estado: estadoFilter,
      }),
    [currentOps, searchQuery, areaFilter, trabajoFilter, estadoFilter]
  );

  // Map the 25 current OPs from OP.xlsx into ProductionOrder[] so PayrollTareoView
  // operates directly on OP 097..OP 123 instead of old Grist OPs.
  const mappedProductionsForTareo: ProductionOrder[] = useMemo(() => {
    return currentOps.map((op) => {
      const totalUnits = op.items.reduce(
        (acc, it) => acc + (typeof it.cantidad === 'number' ? it.cantidad : 0),
        0
      );
      const hhEst = op.hhEstimadas || Math.max(6, op.items.length * 6);
      const hhReal = op.hhRealesImputadas ?? Math.round(hhEst * 0.8 * 10) / 10;
      const matEstPen = Math.max(380, totalUnits * 14.5);
      const salePen = Math.round((matEstPen + hhEst * 28.06) * 1.42 * 100) / 100;

      return {
        id: `op-xlsx-${op.numero_op}`,
        code: `OP-${op.numero_op.padStart(3, '0')}-${op.anio}`,
        name:
          op.items.length === 1
            ? op.items[0].producto
            : `${op.items[0]?.producto || op.trabajo} (+${op.items.length - 1} ítems)`,
        hasClient: true,
        clientName: op.cliente,
        orderCodes: op.pedido ? [op.pedido] : [],
        specialty: op.trabajo.toUpperCase().includes('PINTURA')
          ? 'Pintura'
          : 'Retail',
        status: op.estadoOperativo === 'Entregada' ? 'Cerrada' : 'En producción',
        operationalState:
          op.estadoOperativo === 'Entregada' ? 'Completada' : 'En curso',
        startDate: op.inicio || op.emision,
        dueDate: op.entrega || '2026-11-20',
        itemsCount: Math.max(1, totalUnits || op.items.length),
        currency: 'PEN',
        quotedSalePen: salePen,
        quotedMaterialCostPen: matEstPen,
        actualMaterialCostPen: Math.round(matEstPen * 0.98 * 100) / 100,
        quotedHH: hhEst,
        actualHH: hhReal,
        wearAndMachineCostPen: 120,
        tariffHHPen: 28.06,
        occupancyPct: 75,
        marginTargetPct: 30,
        stageProgress: {
          corte: 100,
          punzonado: 100,
          doblez: 80,
          soldadura: 70,
          pintura: 50,
          despacho: op.estadoOperativo === 'Entregada' ? 100 : 20,
        },
        assignedMachineIds: ['m-1'],
      };
    });
  }, [currentOps]);

  const handleUpdateOpStatus = (hoja: string, nextStatus: OpEstadoOperativo) => {
    onChangeCurrentOps(
      currentOps.map((op) => (op.hoja === hoja ? { ...op, estadoOperativo: nextStatus } : op))
    );
  };

  const handleCreateNewOp = (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = newItems.filter((it) => it.producto.trim().length > 0);
    if (validItems.length === 0) return;

    const created = createNextOpRecord(currentOps, {
      cliente: newCliente,
      trabajo: newTrabajo,
      pedido: newPedido || null,
      area: newArea,
      detalle_area: newDetalleArea || null,
      emision: newEmision,
      inicio: newInicio || null,
      entrega: newEntrega || null,
      items: validItems,
      notas_sueltas: newNotaSuelta.trim()
        ? [{ fila: 10 + validItems.length, celda: `C${10 + validItems.length}`, texto: newNotaSuelta.trim() }]
        : [],
    });

    onChangeCurrentOps([created, ...currentOps]);
    setShowNewOpModal(false);
    setSelectedOpSheet(created);
  };

  return (
    <div className="space-y-4">
      {/* Sub-navigation bar inside 05. Órdenes Producción */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5 rounded-lg">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveSubTab('libro_op_actuales')}
            className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeSubTab === 'libro_op_actuales'
                ? 'bg-sky-600 text-white'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>1. Libro OP Actuales (OP 097 – OP 123 · {currentOps.length} Hojas)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('tareo_planta')}
            className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeSubTab === 'tareo_planta'
                ? 'bg-sky-600 text-white'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>2. Tareo de Planta &amp; HH Reales por OP</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('planilla_15_sctr')}
            className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeSubTab === 'planilla_15_sctr'
                ? 'bg-sky-600 text-white'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>3. Planilla 15 Operarios REMYPE &amp; SCTR Ley 26790 ({workers15.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
          <span>Origen: OP.xlsx (ORIGINAL · ADMINISTRACIÓN)</span>
          <span>·</span>
          <span>Faltantes en libro: {numeracionFaltante.join(', ')}</span>
        </div>
      </div>

      {/* =====================================================================
          SUB-TAB 1: LIBRO OP ACTUALES (OP 097 A OP 123 · 25 HOJAS REALES)
         ===================================================================== */}
      {activeSubTab === 'libro_op_actuales' && (
        <div className="space-y-4">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 font-mono tabular-nums">
            <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
              <div className="text-[11px] font-sans text-slate-500">Hojas Activas en OP.xlsx</div>
              <div className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                {libroSummary.totalOps} OPs
              </div>
              <div className="text-[10px] font-sans text-slate-400 mt-0.5">
                OP 097 a OP 123 (Sin {libroSummary.numeracionFaltante.join(', ')})
              </div>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
              <div className="text-[11px] font-sans text-slate-500">Ítems y Unidades</div>
              <div className="text-lg font-bold text-sky-600 dark:text-sky-400 mt-0.5">
                {libroSummary.totalItems} ítems
              </div>
              <div className="text-[10px] font-sans text-slate-400 mt-0.5">
                {libroSummary.totalUnidades.toLocaleString('es-PE')} unid. programadas
              </div>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
              <div className="text-[11px] font-sans text-slate-500">Área Mallas</div>
              <div className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                {libroSummary.porArea.mallas} OPs
              </div>
              <div className="text-[10px] font-sans text-slate-400 mt-0.5">
                Canastillas, ganchos, mallas cross
              </div>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
              <div className="text-[11px] font-sans text-slate-500">Corte, Soldadura y Pintura</div>
              <div className="text-lg font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                {libroSummary.porArea.corteSoldaduraPintura} OPs
              </div>
              <div className="text-[10px] font-sans text-slate-400 mt-0.5">
                OP 117, 118, 120, 121, 123
              </div>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
              <div className="text-[11px] font-sans text-slate-500">Pintura Electrostática</div>
              <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                {libroSummary.porTrabajo.pinturaElectrostatica} OPs
              </div>
              <div className="text-[10px] font-sans text-slate-400 mt-0.5">
                OP 111 (Punchin), 114, 119, 122
              </div>
            </div>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 rounded-lg text-xs">
            <div className="relative flex-1 min-w-[250px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por OP (097..123), cliente (Mobilia, Shop Smart, Renzo), pedido (S02653, COT-130#) o ítem..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={areaFilter}
                onChange={(e) => setAreaFilter(e.target.value)}
                aria-label="Filtrar por Área de Planta"
                className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-medium"
              >
                <option value="TODAS">Área: Todas ({currentOps.length})</option>
                <option value="MALLAS">Área: MALLAS</option>
                <option value="CORTE_SOLDADURA_PINTURA">Área: Corte, Soldadura y Pintura</option>
                <option value="PINTURA">Área: PINTURA / Horno</option>
              </select>

              <select
                value={trabajoFilter}
                onChange={(e) => setTrabajoFilter(e.target.value)}
                aria-label="Filtrar por Tipo de Trabajo"
                className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-medium"
              >
                <option value="TODOS">Trabajo: Todos</option>
                <option value="FABRICACION">FABRICACIÓN</option>
                <option value="PINTURA">PINTURA ELECTROSTÁTICA</option>
              </select>

              <select
                value={estadoFilter}
                onChange={(e) => setEstadoFilter(e.target.value)}
                aria-label="Filtrar por Estado Operativo"
                className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-medium"
              >
                <option value="TODOS">Estado: Todos</option>
                <option value="En Producción">En Producción</option>
                <option value="En Pintura">En Pintura</option>
                <option value="Pendiente Inicio">Pendiente Inicio</option>
                <option value="Entregada">Entregada</option>
              </select>

              <button
                type="button"
                onClick={() => setShowNewOpModal(true)}
                className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Nueva Hoja OP (OP 124+)</span>
              </button>
            </div>
          </div>

          {/* Table of the 25 Current OPs */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2.5 px-2.5 font-semibold">Hoja / N° OP</th>
                  <th className="py-2.5 px-2.5 font-semibold">Cliente · Pedido</th>
                  <th className="py-2.5 px-2.5 font-semibold">Trabajo · Área</th>
                  <th className="py-2.5 px-2.5 font-semibold">Emisión · Inicio · Entrega</th>
                  <th className="py-2.5 px-2.5 font-semibold">Ítems y Notas de Hoja</th>
                  <th className="py-2.5 px-2.5 font-semibold">Estado &amp; HH</th>
                  <th className="py-2.5 px-2.5 font-semibold text-right">Hoja B–F</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredOps.map((op) => {
                  const totalUnits = op.items.reduce(
                    (acc, it) => acc + (typeof it.cantidad === 'number' ? it.cantidad : 0),
                    0
                  );
                  return (
                    <tr
                      key={op.hoja}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 align-top transition-colors"
                    >
                      <td className="py-2.5 px-2.5 font-mono whitespace-nowrap">
                        <div className="font-bold text-sky-600 dark:text-sky-400">{op.hoja}</div>
                        <div className="text-[10px] text-slate-500">
                          N° {op.numero_op.padStart(3, '0')}-{op.anio}
                        </div>
                      </td>

                      <td className="py-2.5 px-2.5 max-w-[180px]">
                        <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {op.cliente}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {op.pedido ? `Pedido: ${op.pedido}` : 'Sin código de pedido'}
                        </div>
                      </td>

                      <td className="py-2.5 px-2.5 whitespace-nowrap">
                        <div className="font-medium text-slate-800 dark:text-slate-200">
                          {op.trabajo}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          Área: {op.area}
                          {op.detalle_area ? ` (${op.detalle_area})` : ''}
                        </div>
                      </td>

                      <td className="py-2.5 px-2.5 font-mono text-[11px] whitespace-nowrap">
                        <div>Emi: {op.emision || '—'}</div>
                        <div className="text-slate-500">
                          Ini: {op.inicio || '—'} · Ent: {op.entrega || 'Por definir'}
                        </div>
                      </td>

                      <td className="py-2.5 px-2.5 max-w-[260px]">
                        <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                          {op.items.length} ítem(s) ·{' '}
                          {totalUnits > 0 ? `${totalUnits} ${op.items[0]?.um || 'UND'}` : 'Cant. por definir'}
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                          {op.items
                            .slice(0, 2)
                            .map((it) => `${it.producto} (${it.cantidad ?? 's/c'})`)
                            .join(' · ')}
                          {op.items.length > 2 ? ` +${op.items.length - 2} más` : ''}
                        </div>
                        {op.notas_sueltas.length > 0 && (
                          <div className="text-[10px] font-mono text-amber-600 dark:text-amber-400 mt-0.5 truncate">
                            [{op.notas_sueltas[0].celda}] {op.notas_sueltas[0].texto}
                          </div>
                        )}
                      </td>

                      <td className="py-2.5 px-2.5 whitespace-nowrap">
                        <select
                          value={op.estadoOperativo || 'En Producción'}
                          onChange={(e) =>
                            handleUpdateOpStatus(op.hoja, e.target.value as OpEstadoOperativo)
                          }
                          aria-label={`Estado operativo de ${op.hoja}`}
                          className="px-1.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded text-[11px] font-medium"
                        >
                          <option value="En Producción">En Producción</option>
                          <option value="En Pintura">En Pintura</option>
                          <option value="Pendiente Inicio">Pendiente Inicio</option>
                          <option value="Entregada">Entregada</option>
                        </select>
                        <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                          HH: {op.hhRealesImputadas ?? 0} / {op.hhEstimadas ?? 8} hh
                        </div>
                      </td>

                      <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedOpSheet(op)}
                          className="px-2.5 py-1 bg-sky-600 hover:bg-sky-500 text-white rounded font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Ver Hoja OP</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 2: TAREO DE PLANTA & CONSUMO REAL POR OP (OP 097 - OP 123)
         ===================================================================== */}
      {activeSubTab === 'tareo_planta' && (
        <PayrollTareoView
          operators={operators}
          onChangeOperators={onChangeOperators}
          productions={mappedProductionsForTareo}
          machines={machines}
          rawMaterials={rawMaterials}
          timeMaterialLogs={timeMaterialLogs}
          onChangeTimeMaterialLogs={onChangeTimeMaterialLogs}
          onApplyPlantTariffToQuoters={onApplyPlantTariffToQuoters}
        />
      )}

      {/* =====================================================================
          SUB-TAB 3: PLANILLA 15 OPERARIOS REMYPE & SCTR LEY 26790
         ===================================================================== */}
      {activeSubTab === 'planilla_15_sctr' && (
        <PayrollAccidentsModuleView
          workers={workers15}
          onChangeWorkers={onChangeWorkers15}
          accidents={accidents}
          onChangeAccidents={onChangeAccidents}
        />
      )}

      {/* =====================================================================
          MODAL 1: HOJA OFICIAL DE ORDEN DE PRODUCCIÓN (BLOQUE B-F: ORIGINAL · ADMINISTRACIÓN)
         ===================================================================== */}
      {selectedOpSheet && (
        <div
          className="fixed inset-0 bg-black/65 flex items-center justify-center p-4 z-50"
          onClick={() => setSelectedOpSheet(null)}
        >
          <div
            role="dialog"
            aria-label={`Hoja Oficial ${selectedOpSheet.titulo}`}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg max-w-3xl w-full max-h-[90vh] shadow-2xl flex flex-col overflow-hidden text-xs"
          >
            <div className="bg-slate-100 dark:bg-slate-950 px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-sky-500" />
                <span className="font-display font-bold text-sm">
                  Hoja de Libro OP.xlsx · Pestaña `{selectedOpSheet.hoja}` ({selectedOpSheet.rotulo})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1 bg-sky-600 hover:bg-sky-500 text-white rounded font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir Hoja OP (Ctrl+P)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOpSheet(null)}
                  aria-label="Cerrar hoja OP"
                  className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* White Paper Sheet replicating Excel B-F Block "ORIGINAL · ADMINISTRACIÓN" */}
            <div className="p-6 overflow-y-auto bg-slate-200/70 dark:bg-slate-950 flex-1">
              <div className="bg-white text-slate-950 border-2 border-slate-900 p-6 max-w-2xl mx-auto shadow-md font-sans">
                {/* Top Rótulo B1 */}
                <div className="flex items-center justify-between border-b-2 border-slate-900 pb-2 mb-3">
                  <div>
                    <div className="text-[11px] font-mono font-bold tracking-wider text-slate-600">
                      CÍA. ESTRUMETAL S.A.C. · PLANTA VILLA EL SALVADOR
                    </div>
                    <h3 className="text-base font-extrabold tracking-tight text-slate-950 mt-0.5">
                      {selectedOpSheet.titulo}
                    </h3>
                  </div>
                  <div className="text-right font-mono">
                    <div className="px-2 py-0.5 border border-slate-900 text-[11px] font-bold">
                      {selectedOpSheet.rotulo}
                    </div>
                    <div className="text-[10px] text-slate-600 mt-1">
                      Hoja Excel: {selectedOpSheet.hoja}
                    </div>
                  </div>
                </div>

                {/* Metadata Grid (Cliente, Emisión, Trabajo, Pedido, Área, Entrega, Inicio) */}
                <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs border-b border-slate-400 pb-3 mb-3 font-mono">
                  <div className="flex justify-between border-b border-dotted border-slate-300 py-0.5">
                    <span className="font-bold text-slate-600">CLIENTE:</span>
                    <span className="font-bold text-slate-950">{selectedOpSheet.cliente}</span>
                  </div>
                  <div className="flex justify-between border-b border-dotted border-slate-300 py-0.5">
                    <span className="font-bold text-slate-600">EMISIÓN:</span>
                    <span>{selectedOpSheet.emision || '—'}</span>
                  </div>
                  <div className="flex justify-between border-b border-dotted border-slate-300 py-0.5">
                    <span className="font-bold text-slate-600">TRABAJO:</span>
                    <span className="font-semibold">{selectedOpSheet.trabajo}</span>
                  </div>
                  <div className="flex justify-between border-b border-dotted border-slate-300 py-0.5">
                    <span className="font-bold text-slate-600">PEDIDO / COT:</span>
                    <span className="font-bold">{selectedOpSheet.pedido || '—'}</span>
                  </div>
                  <div className="flex justify-between border-b border-dotted border-slate-300 py-0.5">
                    <span className="font-bold text-slate-600">ÁREA:</span>
                    <span>
                      {selectedOpSheet.area}
                      {selectedOpSheet.detalle_area ? ` (${selectedOpSheet.detalle_area})` : ''}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-dotted border-slate-300 py-0.5">
                    <span className="font-bold text-slate-600">ENTREGA:</span>
                    <span className="font-bold">{selectedOpSheet.entrega || 'Por confirmar'}</span>
                  </div>
                  <div className="flex justify-between border-b border-dotted border-slate-300 py-0.5 col-span-2">
                    <span className="font-bold text-slate-600">INICIO PROGRAMADO:</span>
                    <span>{selectedOpSheet.inicio || 'Inmediato / Según cola de planta'}</span>
                  </div>
                </div>

                {/* Items Table */}
                <table className="w-full border-collapse border border-slate-900 text-xs mb-4">
                  <thead>
                    <tr className="bg-slate-900 text-white font-mono">
                      <th className="py-1.5 px-2 border border-slate-900 w-12 text-center">ITEM</th>
                      <th className="py-1.5 px-2.5 border border-slate-900 text-left">
                        PRODUCTO / DESCRIPCIÓN DE FABRICACIÓN O PINTURA
                      </th>
                      <th className="py-1.5 px-2 border border-slate-900 w-16 text-center">U.M.</th>
                      <th className="py-1.5 px-2.5 border border-slate-900 w-24 text-right">
                        CANTIDAD
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedOpSheet.items.map((it) => (
                      <React.Fragment key={it.item}>
                        <tr className="border-b border-slate-300">
                          <td className="py-1.5 px-2 border-x border-slate-900 font-mono text-center font-semibold">
                            {it.item}
                          </td>
                          <td className="py-1.5 px-2.5 border-x border-slate-900 font-semibold">
                            {it.producto}
                          </td>
                          <td className="py-1.5 px-2 border-x border-slate-900 font-mono text-center">
                            {it.um}
                          </td>
                          <td className="py-1.5 px-2.5 border-x border-slate-900 font-mono text-right font-bold">
                            {it.cantidad !== null ? it.cantidad : '—'}
                          </td>
                        </tr>
                        {it.notas &&
                          it.notas.map((nota, nIdx) => (
                            <tr key={`${it.item}-nota-${nIdx}`} className="bg-amber-50/80">
                              <td className="border-x border-slate-900" />
                              <td
                                colSpan={3}
                                className="py-1 px-2.5 border-x border-slate-900 font-mono text-[11px] text-amber-900 italic"
                              >
                                ↳ {nota}
                              </td>
                            </tr>
                          ))}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>

                {/* Notas Sueltas de Celda (si existen) */}
                {selectedOpSheet.notas_sueltas.length > 0 && (
                  <div className="mb-4 p-2.5 border border-slate-400 bg-slate-50 font-mono text-[11px]">
                    <div className="font-bold text-slate-700 mb-1">
                      NOTAS EN HOJA EXCEL (`notas_sueltas`):
                    </div>
                    {selectedOpSheet.notas_sueltas.map((ns, idx) => (
                      <div key={idx} className="text-slate-900">
                        • Celda {ns.celda} (Fila {ns.fila}): <strong>{ns.texto}</strong>
                      </div>
                    ))}
                  </div>
                )}

                {/* Signatures Footer */}
                <div className="grid grid-cols-2 gap-8 pt-10 mt-6 border-t border-slate-300 text-center font-mono text-xs">
                  <div>
                    <div className="border-t border-slate-900 pt-1.5 font-bold">
                      {selectedOpSheet.firmas[0] || 'JORGE TORRES / ALEXANDER MEJÍA'}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      {selectedOpSheet.firmas[2] || 'Jefe de Producción'}
                    </div>
                  </div>
                  <div>
                    <div className="border-t border-slate-900 pt-1.5 font-bold">
                      {selectedOpSheet.firmas[1] || 'JOSUE CIEZA'}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      {selectedOpSheet.firmas[3] || 'Administración'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL 2: CREAR NUEVA HOJA DE ORDEN DE PRODUCCIÓN (OP 124+)
         ===================================================================== */}
      {showNewOpModal && (
        <div
          className="fixed inset-0 bg-black/65 flex items-center justify-center p-4 z-50"
          onClick={() => setShowNewOpModal(false)}
        >
          <div
            role="dialog"
            aria-label="Emitir Nueva Hoja de Orden de Producción"
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg max-w-2xl w-full shadow-2xl overflow-hidden text-xs"
          >
            <div className="bg-slate-100 dark:bg-slate-950 px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="font-display font-bold text-sm">
                Emitir Nueva Hoja en Libro OP (`ORIGINAL · ADMINISTRACIÓN`)
              </span>
              <button
                type="button"
                onClick={() => setShowNewOpModal(false)}
                className="text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateNewOp} className="p-4 space-y-3 max-h-[82vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Cliente (`cliente`)
                  </label>
                  <input
                    type="text"
                    required
                    value={newCliente}
                    onChange={(e) => setNewCliente(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Pedido / Cotización (`pedido`)
                  </label>
                  <input
                    type="text"
                    value={newPedido}
                    onChange={(e) => setNewPedido(e.target.value)}
                    placeholder="Ej. S02770 o COT-241"
                    className="w-full px-2.5 py-1.5 font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Tipo de Trabajo (`trabajo`)
                  </label>
                  <select
                    value={newTrabajo}
                    onChange={(e) =>
                      setNewTrabajo(e.target.value as 'FABRICACIÓN' | 'PINTURA ELECTROSTÁTICA')
                    }
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  >
                    <option value="FABRICACIÓN">FABRICACIÓN</option>
                    <option value="PINTURA ELECTROSTÁTICA">PINTURA ELECTROSTÁTICA</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Área (`area`)
                  </label>
                  <select
                    value={newArea}
                    onChange={(e) => setNewArea(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  >
                    <option value="MALLAS">MALLAS</option>
                    <option value="Corte, Soldadura y Pintura">Corte, Soldadura y Pintura</option>
                    <option value="PINTURA">PINTURA</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Detalle Área (Opcional)
                  </label>
                  <input
                    type="text"
                    value={newDetalleArea}
                    onChange={(e) => setNewDetalleArea(e.target.value)}
                    placeholder="Ej. Horno/Cabina Pintura"
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Fecha Emisión
                  </label>
                  <input
                    type="date"
                    value={newEmision}
                    onChange={(e) => setNewEmision(e.target.value)}
                    className="w-full px-2.5 py-1.5 font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Inicio (Fecha o `AT OP`)
                  </label>
                  <input
                    type="text"
                    value={newInicio}
                    onChange={(e) => setNewInicio(e.target.value)}
                    placeholder="2026-11-13 o AT OP 121"
                    className="w-full px-2.5 py-1.5 font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Fecha Entrega
                  </label>
                  <input
                    type="date"
                    value={newEntrega}
                    onChange={(e) => setNewEntrega(e.target.value)}
                    className="w-full px-2.5 py-1.5 font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
              </div>

              {/* Items list */}
              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Ítems de la Orden de Producción
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setNewItems((prev) => [
                        ...prev,
                        {
                          item: prev.length + 1,
                          producto: '',
                          um: 'UND',
                          cantidad: 10,
                          notas: [],
                        },
                      ])
                    }
                    className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-sky-600 hover:text-white rounded font-medium"
                  >
                    + Agregar Ítem
                  </button>
                </div>

                {newItems.map((it, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-7">
                      <input
                        type="text"
                        required
                        value={it.producto}
                        onChange={(e) =>
                          setNewItems((prev) =>
                            prev.map((row, rIdx) =>
                              rIdx === idx ? { ...row, producto: e.target.value } : row
                            )
                          )
                        }
                        placeholder="Producto / Descripción..."
                        className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="text"
                        value={it.um}
                        onChange={(e) =>
                          setNewItems((prev) =>
                            prev.map((row, rIdx) =>
                              rIdx === idx ? { ...row, um: e.target.value } : row
                            )
                          )
                        }
                        className="w-full px-2 py-1.5 font-mono text-center bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        min={1}
                        value={it.cantidad ?? ''}
                        onChange={(e) =>
                          setNewItems((prev) =>
                            prev.map((row, rIdx) =>
                              rIdx === idx
                                ? { ...row, cantidad: e.target.value ? Number(e.target.value) : null }
                                : row
                            )
                          )
                        }
                        className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                      />
                    </div>
                    <div className="col-span-1 text-right">
                      {newItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setNewItems((prev) => prev.filter((_, rIdx) => rIdx !== idx))
                          }
                          className="text-slate-400 hover:text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Nota suelta al pie de tabla (ej. `RAL 7004`, `Negro Satinado`, `4 FILAS`)
                </label>
                <input
                  type="text"
                  value={newNotaSuelta}
                  onChange={(e) => setNewNotaSuelta(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowNewOpModal(false)}
                  className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded font-semibold"
                >
                  Guardar y Abrir Hoja OP
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
