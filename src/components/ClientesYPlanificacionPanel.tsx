import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ClipboardList,
  Compass,
  Phone,
  Search,
} from 'lucide-react';
import {
  CelindiPendiente,
  CelindiProspectoMineria,
  EstrumetalCliente,
  EstrumetalContacto,
} from '../utils/gristDataLoader';

interface ClientesYPlanificacionPanelProps {
  clientes: EstrumetalCliente[];
  contactos: EstrumetalContacto[];
  pendientes: CelindiPendiente[];
  prospectos: CelindiProspectoMineria[];
  onUpdatePendiente: (updated: CelindiPendiente) => void;
  onOpenFacturacion?: () => void;
}

export default function ClientesYPlanificacionPanel({
  clientes,
  contactos,
  pendientes,
  prospectos,
  onUpdatePendiente,
  onOpenFacturacion,
}: ClientesYPlanificacionPanelProps) {
  const [subTab, setSubTab] = useState<'clientes_sunat' | 'pendientes' | 'prospectos'>('clientes_sunat');

  // Clientes SUNAT state
  const [clientSearch, setClientSearch] = useState<string>('');
  const [semaforoFilter, setSemaforoFilter] = useState<string>('Todos');
  const [selectedClientId, setSelectedClientId] = useState<number>(1);

  // Pendientes state
  const [pendienteSearch, setPendienteSearch] = useState<string>('');
  const [areaFilter, setAreaFilter] = useState<string>('Todas');
  const [prioFilter, setPrioFilter] = useState<string>('Todas');
  const [estadoPendFilter, setEstadoPendFilter] = useState<string>('Todos');

  // Prospectos state
  const [prospectoSearch, setProspectoSearch] = useState<string>('');

  // Filtered Clientes
  const filteredClientes = useMemo(() => {
    const q = clientSearch.toLowerCase().trim();
    return clientes.filter((c) => {
      if (semaforoFilter !== 'Todos' && c.Semaforo !== semaforoFilter) return false;
      if (q) {
        const hay = `${c.Razon_social} ${c.RUC} ${c.Notas} ${c.Avisos}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [clientes, clientSearch, semaforoFilter]);

  const selectedClient = useMemo(() => {
    return clientes.find((c) => c.id === selectedClientId) || filteredClientes[0] || clientes[0];
  }, [clientes, filteredClientes, selectedClientId]);

  const selectedClientContacts = useMemo(() => {
    if (!selectedClient) return [];
    return contactos.filter((ct) => ct.Cliente === selectedClient.id);
  }, [contactos, selectedClient]);

  // Summary of Overdue Debt
  const cobranzaSummary = useMemo(() => {
    let totalVencidoPEN = 0;
    let countVencidos = 0;
    let totalFacturadoHist = 0;
    for (const c of clientes) {
      totalVencidoPEN += c.Vencido_hoy || 0;
      totalFacturadoHist += c.Facturado_hist || 0;
      if (c.Semaforo === 'VENCIDO') countVencidos++;
    }
    return { totalVencidoPEN, countVencidos, totalFacturadoHist };
  }, [clientes]);

  // Distinct Areas in Pendientes
  const distinctAreas = useMemo(() => {
    const set = new Set<string>();
    pendientes.forEach((p) => {
      if (p.Area) set.add(p.Area);
    });
    return Array.from(set);
  }, [pendientes]);

  const filteredPendientes = useMemo(() => {
    const q = pendienteSearch.toLowerCase().trim();
    return pendientes.filter((p) => {
      if (areaFilter !== 'Todas' && p.Area !== areaFilter) return false;
      if (prioFilter !== 'Todas' && p.Prioridad !== prioFilter) return false;
      if (estadoPendFilter !== 'Todos' && p.Estado !== estadoPendFilter) return false;
      if (q) {
        const hay = `${p.Pendiente} ${p.Area} ${p.Notas} ${p.Fuente}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [pendientes, pendienteSearch, areaFilter, prioFilter, estadoPendFilter]);

  const filteredProspectos = useMemo(() => {
    const q = prospectoSearch.toLowerCase().trim();
    if (!q) return prospectos;
    return prospectos.filter((pr) =>
      `${pr.Empresa} ${pr.Rubro} ${pr.Notas} ${pr.Proxima_Accion}`.toLowerCase().includes(q)
    );
  }, [prospectos, prospectoSearch]);

  return (
    <div className="space-y-4">
      {/* Sub-navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setSubTab('clientes_sunat')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 ${
              subTab === 'clientes_sunat'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Clientes & Cobranza SUNAT ({clientes.length} Empresas)</span>
          </button>

          <button
            onClick={() => setSubTab('pendientes')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 ${
              subTab === 'pendientes'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Planificación & Pendientes Celindi ({pendientes.length} Tareas)</span>
          </button>

          <button
            onClick={() => setSubTab('prospectos')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 ${
              subTab === 'prospectos'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Prospección Minería & Metalmecánica ({prospectos.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          {onOpenFacturacion && (
            <button
              onClick={onOpenFacturacion}
              className="px-2.5 py-1 bg-sky-600 hover:bg-sky-500 text-white rounded text-xs font-semibold transition-colors"
            >
              Ir a Facturas por Emitir, Pagadas y Crédito →
            </button>
          )}
          <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            Cartera Vencida SUNAT:{' '}
            <span className="font-bold text-red-600 dark:text-red-400">
              S/ {cobranzaSummary.totalVencidoPEN.toLocaleString('es-PE', { maximumFractionDigits: 2 })}
            </span>{' '}
            ({cobranzaSummary.countVencidos} clientes en rojo)
          </div>
        </div>
      </div>

      {/* =====================================================================
          SUB-TAB 1: CLIENTES & ESTADO DE CUENTA SUNAT (38 EMPRESAS)
         ===================================================================== */}
      {subTab === 'clientes_sunat' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Left 2 Columns: Clients Table */}
          <div className="lg:col-span-2 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[240px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                  placeholder="Buscar cliente por Razón Social, RUC o alerta..."
                  className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs"
                />
              </div>

              <div className="flex items-center gap-1.5 text-xs">
                {['Todos', 'VENCIDO', 'AL DIA', 'SIN FACTURAS'].map((sem) => (
                  <button
                    key={sem}
                    onClick={() => setSemaforoFilter(sem)}
                    className={`px-2.5 py-1.5 rounded font-medium transition-colors ${
                      semaforoFilter === sem
                        ? 'bg-sky-600 text-white'
                        : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {sem}
                  </button>
                ))}
              </div>
            </div>

            <div className="border border-slate-200 dark:border-slate-800 rounded overflow-x-auto bg-white dark:bg-slate-900">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                    <th className="py-2.5 px-3 font-semibold">Razón Social · RUC</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Facturas</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Facturado Hist.</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Vencido Hoy (S/)</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Pago Prom.</th>
                    <th className="py-2.5 px-3 font-semibold">Semáforo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
                  {filteredClientes.map((c) => {
                    const isSelected = selectedClient?.id === c.id;
                    const isVencido = c.Semaforo === 'VENCIDO';
                    return (
                      <tr
                        key={c.id}
                        onClick={() => setSelectedClientId(c.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-sky-500/10 dark:bg-sky-500/15'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="py-2.5 px-3 font-sans">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {c.Razon_social}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500">
                            RUC {c.RUC || '—'} {c.Otras_monedas ? `· ${c.Otras_monedas}` : ''}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right">{c.Facturas_n}</td>
                        <td className="py-2.5 px-3 text-right">
                          S/ {c.Facturado_hist.toLocaleString('es-PE', { maximumFractionDigits: 0 })}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-bold ${
                            c.Vencido_hoy > 0
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          S/ {c.Vencido_hoy.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          {c.Dias_pago_prom != null ? `${c.Dias_pago_prom.toFixed(1)} d` : '—'}
                        </td>
                        <td className="py-2.5 px-3 font-sans whitespace-nowrap">
                          {isVencido ? (
                            <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-semibold">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>VENCIDO</span>
                            </span>
                          ) : c.Semaforo === 'AL DIA' ? (
                            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>AL DÍA</span>
                            </span>
                          ) : (
                            <span className="text-slate-400">SIN FACTURAS</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Column: Selected Client Account Statement & Overdue Invoices */}
          {selectedClient && (
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3 text-xs">
              <div className="border-b border-slate-200 dark:border-slate-800 pb-2.5">
                <div className="text-[11px] font-mono text-sky-600 dark:text-sky-400">
                  RUC {selectedClient.RUC || 'Sin RUC'} · {selectedClient.Relacion.toUpperCase()}
                </div>
                <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {selectedClient.Razon_social}
                </h3>
                {selectedClient.Direccion && (
                  <p className="text-[11px] text-slate-500 mt-0.5">{selectedClient.Direccion}</p>
                )}
              </div>

              {selectedClient.Avisos && (
                <div className="p-2.5 bg-red-500/10 border border-red-500/30 rounded text-[11px] text-red-700 dark:text-red-300 font-medium">
                  Alerta SUNAT: {selectedClient.Avisos}
                </div>
              )}

              {selectedClient.Notas && (
                <div className="p-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded text-[11px] text-slate-600 dark:text-slate-300">
                  <span className="font-semibold">Notas comerciales: </span>
                  {selectedClient.Notas}
                </div>
              )}

              {/* Contacts */}
              {selectedClientContacts.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-semibold text-slate-700 dark:text-slate-300">
                    Contactos Registrados
                  </div>
                  {selectedClientContacts.map((ct) => (
                    <div
                      key={ct.id}
                      className="p-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded flex items-center justify-between"
                    >
                      <div>
                        <div className="font-medium text-slate-900 dark:text-slate-100">{ct.Nombre}</div>
                        <div className="text-[11px] text-slate-500">
                          {ct.Cargo} {ct.Email ? `· ${ct.Email}` : ''}
                        </div>
                      </div>
                      {ct.Telefono && (
                        <span className="font-mono text-[11px] text-sky-600 dark:text-sky-400 flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          {ct.Telefono}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Full Account Statement (Ficha) */}
              <div className="space-y-1">
                <div className="font-semibold text-slate-700 dark:text-slate-300">
                  Detalle de Comprobantes y Estado de Cuenta SUNAT
                </div>
                <pre className="p-3 bg-slate-950 text-slate-200 font-mono text-[11px] leading-relaxed rounded overflow-x-auto max-h-80 whitespace-pre-wrap select-text">
                  {selectedClient.Ficha || 'Sin detalle de facturas vencidas.'}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 2: PLANIFICACION & PENDIENTES CELINDI (61 TAREAS)
         ===================================================================== */}
      {subTab === 'pendientes' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={pendienteSearch}
                onChange={(e) => setPendienteSearch(e.target.value)}
                placeholder="Buscar tarea, área, Ley 27806, ubigeo 150142, Pedido A..."
                className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs"
              />
            </div>

            <select
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs"
            >
              <option value="Todas">Todas las áreas ({distinctAreas.length})</option>
              {distinctAreas.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>

            <select
              value={prioFilter}
              onChange={(e) => setPrioFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs"
            >
              <option value="Todas">Prioridad: Todas</option>
              <option value="Crítica">Crítica</option>
              <option value="Alta">Alta</option>
              <option value="Media">Media</option>
              <option value="Baja">Baja</option>
            </select>

            <select
              value={estadoPendFilter}
              onChange={(e) => setEstadoPendFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs"
            >
              <option value="Todos">Estado: Todos</option>
              <option value="Pendiente">Pendiente</option>
              <option value="En curso">En curso</option>
              <option value="Hecho">Hecho</option>
              <option value="Descartado">Descartado</option>
            </select>
          </div>

          <div className="border border-slate-200 dark:border-slate-800 rounded overflow-x-auto bg-white dark:bg-slate-900">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2.5 px-3 font-semibold">ID · Tarea / Pendiente Estratégico</th>
                  <th className="py-2.5 px-3 font-semibold">Área</th>
                  <th className="py-2.5 px-3 font-semibold">Prioridad</th>
                  <th className="py-2.5 px-3 font-semibold">Estado</th>
                  <th className="py-2.5 px-3 font-semibold">Notas de Seguimiento y Ejecución</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredPendientes.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 align-top">
                    <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-slate-100 max-w-md">
                      <span className="font-mono text-sky-600 dark:text-sky-400 mr-1.5">#{p.id}</span>
                      {p.Pendiente}
                      {p.Fuente && (
                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">Fuente: {p.Fuente}</div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                      {p.Area}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          p.Prioridad === 'Crítica'
                            ? 'text-red-600 dark:text-red-400'
                            : p.Prioridad === 'Alta'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {p.Prioridad}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <select
                        value={p.Estado}
                        onChange={(e) => onUpdatePendiente({ ...p, Estado: e.target.value })}
                        className="px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded text-[11px] font-medium"
                      >
                        <option value="Pendiente">Pendiente</option>
                        <option value="En curso">En curso</option>
                        <option value="Hecho">Hecho</option>
                        <option value="Descartado">Descartado</option>
                      </select>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
                      {p.Notas || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 3: PROSPECCION MINERIA E INDUSTRIA (30 EMPRESAS)
         ===================================================================== */}
      {subTab === 'prospectos' && (
        <div className="space-y-3">
          <div className="relative max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={prospectoSearch}
              onChange={(e) => setProspectoSearch(e.target.value)}
              placeholder="Buscar prospecto minero o industrial (ej. ECN, ETAC, FLSmidth)..."
              className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs"
            />
          </div>

          <div className="border border-slate-200 dark:border-slate-800 rounded overflow-x-auto bg-white dark:bg-slate-900">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2.5 px-3 font-semibold">Empresa Prospecto</th>
                  <th className="py-2.5 px-3 font-semibold">Rubro</th>
                  <th className="py-2.5 px-3 font-semibold">Prioridad Pintura</th>
                  <th className="py-2.5 px-3 font-semibold">Fuente</th>
                  <th className="py-2.5 px-3 font-semibold">Próxima Acción Comercial</th>
                  <th className="py-2.5 px-3 font-semibold">Notas Técnicas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredProspectos.map((pr) => (
                  <tr key={pr.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-slate-100">
                      {pr.Empresa}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">{pr.Rubro}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`font-semibold ${
                          pr.Prioridad_Pintura === 'Alta'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : pr.Prioridad_Pintura === 'Media'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {pr.Prioridad_Pintura}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-500">{pr.Fuente}</td>
                    <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">{pr.Proxima_Accion}</td>
                    <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400">{pr.Notas}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
