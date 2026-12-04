import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Moon,
  RefreshCw,
  Search,
  Skull,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import { GentleShellAgentInstance, GentleShellAgentStatus } from '../utils/quotationSkillEngine';

interface GentleShellDebugModalProps {
  isOpen: boolean;
  onClose: () => void;
  agents: GentleShellAgentInstance[];
  onKillAgentByUid: (uid: string) => void;
  onKillAllAgents: () => void;
  onReemitWithSameAgent: (quotationId: string) => void;
}

export default function GentleShellDebugModal({
  isOpen,
  onClose,
  agents,
  onKillAgentByUid,
  onKillAllAgents,
  onReemitWithSameAgent,
}: GentleShellDebugModalProps) {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'TODOS' | GentleShellAgentStatus>('TODOS');
  const [selectedCmdUid, setSelectedCmdUid] = useState<string | null>(null);

  const summary = useMemo(() => {
    const procesando = agents.filter((a) => a.status === 'PROCESANDO').length;
    const dormidos = agents.filter((a) => a.status === 'DORMIDO_IDLE').length;
    const matados = agents.filter((a) => a.status === 'MATADO').length;
    const errores = agents.filter((a) => a.status === 'ERROR').length;
    const totalVivos = procesando + dormidos;
    return { procesando, dormidos, matados, errores, totalVivos };
  }, [agents]);

  const filteredAgents = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return agents.filter((a) => {
      if (statusFilter !== 'TODOS' && a.status !== statusFilter) return false;
      if (q) {
        const hay = `${a.uid} ${a.quotationNumero} ${a.clientName} ${a.concepto} ${a.status}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [agents, searchQuery, statusFilter]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/65 flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="Monitor Debug de Agentes gentle-shell"
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg max-w-6xl w-full max-h-[88vh] shadow-2xl flex flex-col overflow-hidden text-xs"
      >
        {/* Header */}
        <div className="bg-slate-100 dark:bg-slate-950 px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-4 h-4 text-sky-500 shrink-0" />
            <div>
              <h2 className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                Vista de Debug · Monitor de Agentes en Segundo Plano (gentle-shell)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Cada cotización nueva crea un agente independiente (UID propio) para no saturar contexto. Las reemisiones reutilizan el mismo UID.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onKillAllAgents}
              disabled={summary.totalVivos === 0}
              className={`px-3 py-1.5 rounded font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                summary.totalVivos > 0
                  ? 'bg-red-600 hover:bg-red-500 text-white cursor-pointer'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Matar Todos los Agentes ({summary.totalVivos})</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar Monitor Debug de Agentes"
              className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Summary Counters + Filter Bar */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-3 shrink-0">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono tabular-nums">
            <div className="p-2.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
              <div className="text-[11px] font-sans text-slate-500">Procesando Ahora</div>
              <div className="text-base font-bold text-sky-600 dark:text-sky-400 mt-0.5">
                {summary.procesando} agente(s)
              </div>
              <div className="text-[10px] font-sans text-slate-400">Ejecutando cotizador.py</div>
            </div>

            <div className="p-2.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
              <div className="text-[11px] font-sans text-slate-500">Vivos / Dormidos (Idle)</div>
              <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                {summary.dormidos} agente(s)
              </div>
              <div className="text-[10px] font-sans text-slate-400">Listos por si se reemite</div>
            </div>

            <div className="p-2.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
              <div className="text-[11px] font-sans text-slate-500">Matados / Terminados</div>
              <div className="text-base font-bold text-slate-700 dark:text-slate-300 mt-0.5">
                {summary.matados} agente(s)
              </div>
              <div className="text-[10px] font-sans text-slate-400">Contexto liberado (0 KB)</div>
            </div>

            <div className="p-2.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
              <div className="text-[11px] font-sans text-slate-500">Con Error Skill (1-7)</div>
              <div className="text-base font-bold text-red-600 dark:text-red-400 mt-0.5">
                {summary.errores} agente(s)
              </div>
              <div className="text-[10px] font-sans text-slate-400">Dejó error-&lt;num&gt;.json</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar agente por UID (ej. gs-240), N° cotización o cliente..."
                className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  { id: 'TODOS', label: `Todos (${agents.length})` },
                  { id: 'PROCESANDO', label: `Procesando (${summary.procesando})` },
                  { id: 'DORMIDO_IDLE', label: `Dormidos / Vivos (${summary.dormidos})` },
                  { id: 'MATADO', label: `Matados (${summary.matados})` },
                  { id: 'ERROR', label: `Errores (${summary.errores})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-2.5 py-1.5 rounded font-medium transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === tab.id
                      ? 'bg-sky-600 text-white'
                      : 'bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Agents Table */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="border border-slate-200 dark:border-slate-800 rounded overflow-x-auto bg-white dark:bg-slate-950">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2.5 px-2.5 font-semibold">UID Agente · PID</th>
                  <th className="py-2.5 px-2.5 font-semibold">Cotización Asignada</th>
                  <th className="py-2.5 px-2.5 font-semibold">Estado del Proceso</th>
                  <th className="py-2.5 px-2.5 font-semibold">Paso Actual / Diagnóstico</th>
                  <th className="py-2.5 px-2.5 font-semibold text-right">Reuso Contexto</th>
                  <th className="py-2.5 px-2.5 font-semibold text-right">Acciones por UID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredAgents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      No hay agentes que coincidan con el filtro seleccionado.
                    </td>
                  </tr>
                ) : (
                  filteredAgents.map((agent) => {
                    const isExpanded = selectedCmdUid === agent.uid;
                    return (
                      <React.Fragment key={agent.uid}>
                        <tr className="hover:bg-slate-50 dark:hover:bg-slate-900/60 align-top">
                          <td className="py-2.5 px-2.5 font-mono whitespace-nowrap">
                            <div className="font-bold text-sky-600 dark:text-sky-400">{agent.uid}</div>
                            <div className="text-[11px] text-slate-500">
                              PID {agent.pid} · {agent.memoryKb > 0 ? `${(agent.memoryKb / 1024).toFixed(1)} MB` : '0 MB'}
                            </div>
                          </td>

                          <td className="py-2.5 px-2.5 max-w-[200px]">
                            <div className="font-mono font-bold text-slate-900 dark:text-slate-100">
                              COT-{agent.quotationNumero}
                            </div>
                            <div className="font-medium text-slate-700 dark:text-slate-300 truncate">
                              {agent.clientName}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {agent.concepto}
                            </div>
                          </td>

                          <td className="py-2.5 px-2.5 whitespace-nowrap">
                            {agent.status === 'PROCESANDO' && (
                              <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-semibold">
                                <Activity className="w-3.5 h-3.5" />
                                <span>PROCESANDO (VIVO)</span>
                              </span>
                            )}
                            {agent.status === 'DORMIDO_IDLE' && (
                              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                                <Moon className="w-3.5 h-3.5" />
                                <span>VIVO / DORMIDO</span>
                              </span>
                            )}
                            {agent.status === 'MATADO' && (
                              <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 font-semibold">
                                <Skull className="w-3.5 h-3.5" />
                                <span>MATADO (KILLED)</span>
                              </span>
                            )}
                            {agent.status === 'ERROR' && (
                              <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-semibold">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                <span>ERROR SKILL</span>
                              </span>
                            )}
                            <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                              Últ. act: {agent.lastActivityAt}
                            </div>
                          </td>

                          <td className="py-2.5 px-2.5 max-w-[220px]">
                            <div className="text-slate-800 dark:text-slate-200 font-medium leading-snug">
                              {agent.stepLabel}
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedCmdUid(isExpanded ? null : agent.uid)}
                              className="text-[11px] font-mono text-sky-600 dark:text-sky-400 hover:underline mt-0.5"
                            >
                              {isExpanded ? 'Ocultar comando ▲' : 'Ver comando gentle-shell ▼'}
                            </button>
                          </td>

                          <td className="py-2.5 px-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                            <div className="font-semibold text-slate-900 dark:text-slate-100">
                              {agent.runCount === 1
                                ? '1ª Emisión (Nuevo)'
                                : `Reemitido (${agent.runCount}x)`}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {agent.runCount > 1 ? 'Mismo UID reusado' : 'Contexto limpio'}
                            </div>
                          </td>

                          <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onReemitWithSameAgent(agent.quotationId)}
                                title="Reemitir esta cotización reutilizando este mismo UID de agente"
                                className="px-2 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-sky-600 hover:text-white text-slate-700 dark:text-slate-200 rounded font-medium inline-flex items-center gap-1 transition-colors"
                              >
                                <RefreshCw className="w-3 h-3" />
                                <span>Reemitir</span>
                              </button>

                              {agent.status !== 'MATADO' ? (
                                <button
                                  type="button"
                                  onClick={() => onKillAgentByUid(agent.uid)}
                                  aria-label={`Matar agente ${agent.uid}`}
                                  className="px-2 py-1 bg-red-600 hover:bg-red-500 text-white rounded font-medium inline-flex items-center gap-1 transition-colors"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Matar UID</span>
                                </button>
                              ) : (
                                <span className="px-1.5 py-1 text-[11px] font-mono text-slate-400">
                                  Terminado
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="bg-slate-950 text-slate-200">
                            <td colSpan={6} className="p-3 font-mono text-[11px]">
                              <div className="text-slate-400 mb-1">
                                Comando de invocación en backend (gentle-shell + skill-forjaERP-EmitirCotizacion-v1):
                              </div>
                              <div className="p-2 bg-slate-900 border border-slate-800 rounded text-emerald-400 break-all select-text">
                                {agent.commandLine}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-100 dark:bg-slate-950 px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
          <span>
            Política de memoria: Cada nueva cotización ejecuta <code className="font-mono">--spawn-agent &lt;uid&gt; --isolated-context</code>; las reemisiones usan <code className="font-mono">--resume-agent &lt;uid&gt;</code>.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded font-medium"
          >
            Cerrar Vista de Debug
          </button>
        </div>
      </div>
    </div>
  );
}
