import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  OctagonAlert,
  Plus,
  ShieldAlert,
  Users,
} from 'lucide-react';
import {
  GristAccidentAbsenceRecord,
  GristWorkerRecord,
} from '../data/gristRealData';

interface PayrollAccidentsModuleViewProps {
  workers: GristWorkerRecord[];
  onChangeWorkers: (updated: GristWorkerRecord[]) => void;
  accidents: GristAccidentAbsenceRecord[];
  onChangeAccidents: (updated: GristAccidentAbsenceRecord[]) => void;
  onBackToLauncher?: () => void;
}

export const PayrollAccidentsModuleView: React.FC<PayrollAccidentsModuleViewProps> = ({
  workers,
  onChangeWorkers,
  accidents,
  onChangeAccidents,
  onBackToLauncher,
}) => {
  const [subTab, setSubTab] = useState<'accidentes_sst' | 'planilla_15'>('accidentes_sst');
  const [regimenFilter, setRegimenFilter] = useState<'ALL' | 'Planilla' | 'Honorarios'>('ALL');

  // New Accident / Absence Registration State
  const [selectedWorkerId, setSelectedWorkerId] = useState<number>(workers[0]?.id || 1);
  const [tipoEvento, setTipoEvento] =
    useState<GristAccidentAbsenceRecord['tipo']>('Accidente_laboral');
  const [fechaSalida, setFechaSalida] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [horaSalida, setHoraSalida] = useState<string>('14:15');
  const [diasIncapacidad, setDiasIncapacidad] = useState<number>(5);
  const [cubreSeguro, setCubreSeguro] = useState<boolean>(true);
  const [horasDebidas, setHorasDebidas] = useState<number>(0);
  const [notaEvento, setNotaEvento] = useState<string>(
    'Atención en clínica afiliada SCTR. Empleador asume primeros 20 días; SCTR subsidia desde el día 21.'
  );

  const filteredWorkers = useMemo(() => {
    return workers.filter((w) =>
      regimenFilter === 'ALL' ? true : w.regimen === regimenFilter
    );
  }, [workers, regimenFilter]);

  const totals = useMemo(() => {
    let sueldoMensualActual = 0;
    let sueldoMensualObj = 0;
    let costoAnualTotal = 0;
    let liquidacionAcumTotal = 0;
    let planillaCount = 0;
    let honorariosCount = 0;

    for (const w of workers) {
      sueldoMensualActual += w.sueldoActualPen;
      sueldoMensualObj += w.sueldoObjetivoPen;
      costoAnualTotal += w.costoAnualPen;
      liquidacionAcumTotal += w.liquidacionAcumuladaPen;
      if (w.regimen === 'Planilla') planillaCount++;
      else honorariosCount++;
    }

    const costoMensualPlanta = costoAnualTotal / 12;
    const tarifaPlenaHH = costoMensualPlanta / 1909.29;

    return {
      sueldoMensualActual,
      sueldoMensualObj,
      costoAnualTotal,
      costoMensualPlanta,
      tarifaPlenaHH,
      liquidacionAcumTotal,
      planillaCount,
      honorariosCount,
    };
  }, [workers]);

  const handleRegisterAccident = (e: React.FormEvent) => {
    e.preventDefault();
    const worker = workers.find((w) => w.id === selectedWorkerId) || workers[0];
    if (!worker) return;

    const dailyRate = worker.sueldoActualPen / 30;
    const employerDays = Math.min(20, diasIncapacidad);
    const sctrDays = Math.max(0, diasIncapacidad - 20);
    const costoEmpresa = Number((employerDays * dailyRate).toFixed(2));
    const reembolsoSctr = cubreSeguro ? Number((sctrDays * dailyRate).toFixed(2)) : 0;

    const newRecord: GristAccidentAbsenceRecord = {
      id: `aus-${Date.now()}`,
      workerId: worker.id,
      workerName: worker.nombre,
      workerDni: worker.dni,
      workerSpecialty: worker.especialidad,
      tipo: tipoEvento,
      fechaSalida,
      horaSalida,
      fechaRetorno: null,
      diasIncapacidad,
      cubreSeguroSctr: cubreSeguro,
      estadoReembolso:
        diasIncapacidad > 20
          ? 'Subsidio_SCTR_EsSalud'
          : cubreSeguro
          ? 'En_tramite'
          : 'Cubierto_Empleador_20d',
      horasDebidas,
      horasRecuperadas: 0,
      costoAsumidoEmpresaPen: costoEmpresa,
      reembolsoSctrEstimadoPen: reembolsoSctr,
      nota: notaEvento,
    };

    onChangeAccidents([newRecord, ...accidents]);
    if (tipoEvento === 'Accidente_laboral' || tipoEvento === 'Descanso_medico') {
      onChangeWorkers(
        workers.map((w) =>
          w.id === worker.id ? { ...w, estado: 'En descanso médico' } : w
        )
      );
    }
  };

  const handleUpdateWorkerSalary = (workerId: number, field: 'sueldoActualPen' | 'sueldoObjetivoPen' | 'movilidadMesPen', val: number) => {
    onChangeWorkers(
      workers.map((w) => {
        if (w.id !== workerId) return w;
        const updated = { ...w, [field]: val };
        const isPlanilla = updated.regimen === 'Planilla';
        const sueldos12 = updated.sueldoActualPen * 12;
        const grati = isPlanilla ? updated.sueldoActualPen + updated.movilidadMesPen : 0;
        const bonif9 = grati * 0.09;
        const essalud = isPlanilla ? sueldos12 * 0.09 : 0;
        const sctrSalud = isPlanilla ? sueldos12 * 0.0123 : 0;
        const sctrPension = isPlanilla ? sueldos12 * 0.01 : 0;
        const vidaLey = isPlanilla ? sueldos12 * 0.005 : 0;
        const liqAnual = isPlanilla ? updated.sueldoActualPen * 0.5 : 0;
        const movAnual = updated.movilidadMesPen * 12;
        const costoAnual =
          sueldos12 +
          movAnual +
          grati +
          bonif9 +
          essalud +
          sctrSalud +
          sctrPension +
          vidaLey +
          liqAnual +
          updated.canastaAnualPen;
        const costoHora = costoAnual / updated.horasEfectivasAnio;

        return {
          ...updated,
          gratificacionesAnualPen: Number(grati.toFixed(2)),
          essaludAnualPen: Number(essalud.toFixed(2)),
          sctrSaludAnualPen: Number(sctrSalud.toFixed(2)),
          sctrPensionAnualPen: Number(sctrPension.toFixed(2)),
          vidaLeyAnualPen: Number(vidaLey.toFixed(2)),
          liquidacionAnualPen: Number(liqAnual.toFixed(2)),
          costoAnualPen: Number(costoAnual.toFixed(2)),
          costoHoraActualPen: Number(costoHora.toFixed(2)),
        };
      })
    );
  };

  return (
    <div className="space-y-4">
      {/* Industrial Command Header */}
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
                <span>Módulo Independiente Go + Grist (3VVebW7KYBD6)</span>
                <span aria-hidden="true">·</span>
                <span className="text-sky-400 font-semibold">
                  Tablas: Trabajadores (15) + Ausencias + Rt_Tarifa
                </span>
              </div>
              <h1 className="text-lg font-bold tracking-tight text-white uppercase mt-0.5">
                Planilla Real de Planta, Control SCTR y Registro de Accidentes / Ausencias
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-slate-950 border border-slate-800 rounded p-0.5 gap-0.5">
              <button
                type="button"
                onClick={() => setSubTab('accidentes_sst')}
                className={`px-3 py-1.5 rounded-xs text-xs font-medium cursor-pointer transition-colors ${
                  subTab === 'accidentes_sst'
                    ? 'bg-[#1D4ED8] text-white font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                01. Registro de Accidentes, SCTR y Ausencias ({accidents.length})
              </button>
              <button
                type="button"
                onClick={() => setSubTab('planilla_15')}
                className={`px-3 py-1.5 rounded-xs text-xs font-medium cursor-pointer transition-colors ${
                  subTab === 'planilla_15'
                    ? 'bg-[#1D4ED8] text-white font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                02. Planilla Real Completa (15 Trabajadores · REMYPE + Honorarios)
              </button>
            </div>
          </div>
        </div>

        {/* Executive KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-white">
          <div className="p-3.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
              PERSONAL ACTIVO EN GRIST (3VVebW7KYBD6)
            </div>
            <div className="text-xl font-mono font-bold text-slate-900 tabular-nums mt-0.5">
              {workers.length} Trabajadores
            </div>
            <div className="text-xs font-mono text-slate-600 mt-0.5">
              {totals.planillaCount} en Planilla REMYPE · {totals.honorariosCount} por Honorarios
            </div>
          </div>

          <div className="p-3.5 bg-[#DDE5ED]/45">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-600">
              COSTO ANUAL / MENSUAL EMPRESA (fx)
            </div>
            <div className="mt-1">
              <span
                className="grist-cell-fx text-lg"
                data-fx-label="Costo Mensual Planilla Planta"
                data-fx-formula="# Grist (Rt_Tarifa.Planilla_planta_mes)\nreturn sum(w.Costo_anual for w in Trabajadores) / 12.0"
              >
                S/ {totals.costoMensualPlanta.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} / mes
              </span>
            </div>
            <div className="text-xs font-mono text-slate-600 mt-1">
              Anual: S/ {totals.costoAnualTotal.toLocaleString('en-US', { maximumFractionDigits: 0 })}
            </div>
          </div>

          <div className="p-3.5 bg-[#DDE5ED]/45">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-600">
              TARIFA PLENA PLANTA (Rt_Tarifa fx)
            </div>
            <div className="mt-1">
              <span
                className="grist-cell-fx text-lg"
                data-fx-label="Tarifa HH Plena Planta"
                data-fx-formula="# Grist (Rt_Tarifa.Tarifa_HH_plena)\ncosto_planta = $Planilla_planta_mes + $Oficina_mes + $Gastos_fijos_mes + $Energia_maquinas_mes\nreturn round(costo_planta / $Capacidad_HH_mes, 2)"
              >
                S/ 21.81 / HH (Obj: S/ 27.23)
              </span>
            </div>
            <div className="text-xs font-mono text-slate-600 mt-1">
              Capacidad: 1,909.29 HH/mes (11 operarios)
            </div>
          </div>

          <div className="p-3.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
              ACCIDENTES LABORALES Y SCTR
            </div>
            <div className="text-xl font-mono font-bold text-red-700 tabular-nums mt-0.5 flex items-center gap-1.5">
              <ShieldAlert className="w-5 h-5 text-red-700 shrink-0" />
              <span>
                {accidents.filter((a) => a.tipo === 'Accidente_laboral').length} Accidente Activo
              </span>
            </div>
            <div className="text-xs font-mono text-slate-600 mt-0.5">
              Regla: Días 1–20 Empleador · Día 21+ SCTR
            </div>
          </div>
        </div>
      </div>

      {subTab === 'accidentes_sst' ? (
        <div className="space-y-4">
          {/* Registration Form for Workplace Accidents / Medical Leaves */}
          <form onSubmit={handleRegisterAccident} className="erp-panel p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
              <div className="flex items-center gap-2">
                <OctagonAlert className="w-4 h-4 text-red-700" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Registrar Accidente Laboral, Descanso Médico o Ausencia (Tabla Grist: Ausencias)
                </h2>
              </div>
              <button
                type="submit"
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Registrar Evento SST / Ausencia</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-7 gap-3 items-end">
              <div className="lg:col-span-2">
                <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                  1. Trabajador Afectado
                </label>
                <select
                  value={selectedWorkerId}
                  onChange={(e) => setSelectedWorkerId(Number(e.target.value))}
                  className="w-full grist-cell-input font-semibold"
                >
                  {workers.map((w) => (
                    <option key={w.id} value={w.id}>
                      #{w.id} · {w.nombre} ({w.especialidad.slice(0, 28)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                  2. Tipo de Evento
                </label>
                <select
                  value={tipoEvento}
                  onChange={(e) =>
                    setTipoEvento(e.target.value as GristAccidentAbsenceRecord['tipo'])
                  }
                  className="w-full grist-cell-input font-medium"
                >
                  <option value="Accidente_laboral">Accidente_laboral (SCTR)</option>
                  <option value="Descanso_medico">Descanso_medico (EsSalud)</option>
                  <option value="Permiso_recuperable">Permiso_recuperable</option>
                  <option value="Falta_injustificada">Falta_injustificada</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                  3. Fecha Salida
                </label>
                <input
                  type="date"
                  value={fechaSalida}
                  onChange={(e) => setFechaSalida(e.target.value)}
                  className="w-full grist-cell-input font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                  Hora Salida
                </label>
                <input
                  type="time"
                  value={horaSalida}
                  onChange={(e) => setHoraSalida(e.target.value)}
                  className="w-full grist-cell-input font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                  Días Incapacidad
                </label>
                <input
                  type="number"
                  min={0}
                  max={365}
                  value={diasIncapacidad}
                  onChange={(e) => setDiasIncapacidad(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full grist-cell-input font-mono font-bold tabular-nums"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-slate-600 block mb-1">
                  Horas a Recuperar
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  value={horasDebidas}
                  onChange={(e) => setHorasDebidas(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full grist-cell-input font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center pt-1">
              <div className="lg:col-span-3 flex items-center gap-2 text-xs font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={cubreSeguro}
                  onChange={(e) => setCubreSeguro(e.target.checked)}
                  className="w-4 h-4 accent-[#1D4ED8]"
                />
                <span>Cubierto por póliza SCTR Salud / EsSalud</span>
              </div>
              <div className="lg:col-span-9">
                <input
                  type="text"
                  value={notaEvento}
                  onChange={(e) => setNotaEvento(e.target.value)}
                  placeholder="Detalle clínico, hora de salida, clínica SCTR y observaciones legales..."
                  className="w-full grist-cell-input"
                />
              </div>
            </div>
          </form>

          {/* Accidents & Absences Table */}
          <div className="erp-panel overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-300 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Historial de Accidentes Laborales y Ausencias (Sincronizado con Grist 3VVebW7KYBD6)
              </div>
              <span className="text-xs font-mono text-slate-500">
                Haz clic en cualquier celda #DDE5ED (.grist-cell-fx) para abrir el FormulaInspector
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="grist-th">
                    <th className="py-2 px-3">TRABAJADOR / ESPECIALIDAD</th>
                    <th className="py-2 px-2.5">TIPO EVENTO</th>
                    <th className="py-2 px-2.5">SALIDA / HORA</th>
                    <th className="py-2 px-2 text-right">DÍAS INCAP.</th>
                    <th className="py-2 px-2 text-center">SEGURO SCTR</th>
                    <th className="py-2 px-2.5 text-right">COSTO EMPLEADOR (1–20d) (fx)</th>
                    <th className="py-2 px-2.5 text-right">SUBSIDIO SCTR (&gt;20d) (fx)</th>
                    <th className="py-2 px-2 text-right">SALDO HORAS (fx)</th>
                    <th className="py-2 px-2.5">ESTADO REEMBOLSO</th>
                    <th className="py-2 px-3">NOTA OFICIAL GRIST</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {accidents.map((acc) => {
                    const saldoHoras = acc.horasDebidas - acc.horasRecuperadas;
                    return (
                      <tr key={acc.id} className="hover:bg-slate-50/80">
                        <td className="py-2 px-3 border-r border-slate-200">
                          <div className="font-bold text-slate-900">{acc.workerName}</div>
                          <div className="text-[11px] font-mono text-slate-500">
                            DNI {acc.workerDni} · {acc.workerSpecialty}
                          </div>
                        </td>
                        <td className="py-2 px-2.5 border-r border-slate-200 font-mono text-xs">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-xs font-bold border ${
                              acc.tipo === 'Accidente_laboral'
                                ? 'bg-red-50 text-red-800 border-red-300'
                                : 'bg-amber-50 text-amber-900 border-amber-300'
                            }`}
                          >
                            {acc.tipo === 'Accidente_laboral' ? (
                              <OctagonAlert className="w-3 h-3" />
                            ) : (
                              <AlertTriangle className="w-3 h-3" />
                            )}
                            {acc.tipo}
                          </span>
                        </td>
                        <td className="py-2 px-2.5 border-r border-slate-200 font-mono text-xs">
                          <div className="font-semibold text-slate-900">{acc.fechaSalida}</div>
                          <div className="text-slate-500">Hora: {acc.horaSalida}</div>
                        </td>
                        <td className="py-2 px-2 text-right border-r border-slate-200">
                          <input
                            type="number"
                            min={0}
                            value={acc.diasIncapacidad}
                            onChange={(e) => {
                              const days = Math.max(0, Number(e.target.value) || 0);
                              const w = workers.find((x) => x.id === acc.workerId);
                              const daily = (w?.sueldoActualPen || 1810) / 30;
                              const empCost = Number((Math.min(20, days) * daily).toFixed(2));
                              const sctrSub = acc.cubreSeguroSctr
                                ? Number((Math.max(0, days - 20) * daily).toFixed(2))
                                : 0;
                              onChangeAccidents(
                                accidents.map((item) =>
                                  item.id === acc.id
                                    ? {
                                        ...item,
                                        diasIncapacidad: days,
                                        costoAsumidoEmpresaPen: empCost,
                                        reembolsoSctrEstimadoPen: sctrSub,
                                      }
                                    : item
                                )
                              );
                            }}
                            className="w-16 grist-cell-input text-right font-mono font-bold tabular-nums"
                          />
                        </td>
                        <td className="py-2 px-2 text-center border-r border-slate-200 font-mono text-xs">
                          {acc.cubreSeguroSctr ? (
                            <span className="inline-flex items-center gap-1 text-emerald-800 font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5" /> SÍ
                            </span>
                          ) : (
                            <span className="text-slate-500">NO</span>
                          )}
                        </td>
                        <td className="py-2 px-2.5 text-right border-r border-slate-200 bg-[#DDE5ED]/55">
                          <span
                            className="grist-cell-fx"
                            data-fx-label="Costo Asumido Empleador (Primeros 20 días)"
                            data-fx-formula="# Grist (Ausencias)\ndias_emp = min(20, $Dias_incapacidad)\nreturn round(dias_emp * ($Trabajador.Sueldo_actual / 30.0), 2)"
                          >
                            S/ {acc.costoAsumidoEmpresaPen.toFixed(2)}
                          </span>
                        </td>
                        <td className="py-2 px-2.5 text-right border-r border-slate-200 bg-[#DDE5ED]/55">
                          <span
                            className="grist-cell-fx"
                            data-fx-label="Subsidio Reembolsable SCTR / EsSalud (Día 21+)"
                            data-fx-formula="# Grist (Ausencias)\ndias_sub = max(0, $Dias_incapacidad - 20)\nreturn round(dias_sub * ($Trabajador.Sueldo_actual / 30.0), 2) if $Cubre_seguro else 0.0"
                          >
                            S/ {acc.reembolsoSctrEstimadoPen.toFixed(2)}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-right border-r border-slate-200 bg-[#DDE5ED]/55">
                          <span
                            className="grist-cell-fx"
                            data-fx-label="Saldo de Horas por Recuperar"
                            data-fx-formula="# Grist (Ausencias.Saldo_horas)\nreturn ($Horas_debidas or 0.0) - ($Horas_recuperadas or 0.0)"
                          >
                            {saldoHoras.toFixed(1)} h
                          </span>
                        </td>
                        <td className="py-2 px-2.5 border-r border-slate-200 font-mono text-xs">
                          <span className="px-2 py-0.5 rounded-xs bg-slate-100 border border-slate-300 text-slate-800 font-semibold">
                            {acc.estadoReembolso}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-xs text-slate-700 max-w-xs">
                          {acc.nota}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Sub-Tab 2: Full 15 Real Workers Table from 3VVebW7KYBD6 */
        <div className="erp-panel overflow-hidden">
          <div className="px-4 py-3 bg-slate-100 border-b border-slate-300 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-700" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Tabla Maestra Grist: Trabajadores (15 Registros Reales · Microempresa REMYPE + Honorarios)
              </span>
            </div>

            <div className="flex items-center gap-1 bg-slate-200 border border-slate-300 rounded p-0.5">
              {(['ALL', 'Planilla', 'Honorarios'] as const).map((rf) => (
                <button
                  key={rf}
                  type="button"
                  onClick={() => setRegimenFilter(rf)}
                  className={`px-2.5 py-1 rounded-xs text-xs font-semibold cursor-pointer ${
                    regimenFilter === rf
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {rf === 'ALL' ? 'Todos (15)' : rf}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="grist-th">
                  <th className="py-2 px-2.5"># / TRABAJADOR</th>
                  <th className="py-2 px-2">RÉGIMEN</th>
                  <th className="py-2 px-2.5">ESPECIALIDAD / ROL EN PLANTA</th>
                  <th className="py-2 px-2 text-right">SUELDO ACTUAL</th>
                  <th className="py-2 px-2 text-right">SUELDO OBJ.</th>
                  <th className="py-2 px-2 text-right">MOVILIDAD MES</th>
                  <th className="py-2 px-2 text-right">ESSALUD + SCTR ANUAL (fx)</th>
                  <th className="py-2 px-2 text-right">LIQ. ACUMULADA (fx)</th>
                  <th className="py-2 px-2.5 text-right">COSTO ANUAL (fx)</th>
                  <th className="py-2 px-2.5 text-right">COSTO HORA (fx)</th>
                  <th className="py-2 px-2 text-right">HE 25% / 35% (fx)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white font-mono">
                {filteredWorkers.map((w) => (
                  <tr key={w.id} className="hover:bg-slate-50/80">
                    <td className="py-1.5 px-2.5 font-sans border-r border-slate-200">
                      <div className="font-bold text-slate-900">
                        #{w.id} · {w.nombre}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        DNI: {w.dni} · Ingreso: {w.anoIngreso}
                      </div>
                    </td>
                    <td className="py-1.5 px-2 border-r border-slate-200 text-xs">
                      <span
                        className={`px-2 py-0.5 rounded-xs font-bold border ${
                          w.regimen === 'Planilla'
                            ? 'bg-sky-50 text-sky-900 border-sky-300'
                            : 'bg-slate-100 text-slate-700 border-slate-300'
                        }`}
                      >
                        {w.regimen}
                      </span>
                    </td>
                    <td className="py-1.5 px-2.5 font-sans text-xs text-slate-700 border-r border-slate-200 max-w-[230px]">
                      <div className="font-medium text-slate-900 truncate" title={w.especialidad}>
                        {w.especialidad}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate" title={w.motivoObjetivo}>
                        {w.motivoObjetivo}
                      </div>
                    </td>
                    <td className="py-1.5 px-2 text-right border-r border-slate-200">
                      <input
                        type="number"
                        step="50"
                        value={w.sueldoActualPen}
                        onChange={(e) =>
                          handleUpdateWorkerSalary(
                            w.id,
                            'sueldoActualPen',
                            Number(e.target.value) || 0
                          )
                        }
                        className="w-20 grist-cell-input text-right font-mono font-bold tabular-nums"
                      />
                    </td>
                    <td className="py-1.5 px-2 text-right border-r border-slate-200">
                      <input
                        type="number"
                        step="50"
                        value={w.sueldoObjetivoPen}
                        onChange={(e) =>
                          handleUpdateWorkerSalary(
                            w.id,
                            'sueldoObjetivoPen',
                            Number(e.target.value) || 0
                          )
                        }
                        className="w-20 grist-cell-input text-right font-mono tabular-nums"
                      />
                    </td>
                    <td className="py-1.5 px-2 text-right border-r border-slate-200">
                      <input
                        type="number"
                        step="10"
                        value={w.movilidadMesPen}
                        onChange={(e) =>
                          handleUpdateWorkerSalary(
                            w.id,
                            'movilidadMesPen',
                            Number(e.target.value) || 0
                          )
                        }
                        className="w-18 grist-cell-input text-right font-mono tabular-nums"
                      />
                    </td>
                    <td className="py-1.5 px-2 text-right border-r border-slate-200 bg-[#DDE5ED]/40">
                      <span
                        className="grist-cell-fx"
                        data-fx-label={`${w.nombre} · EsSalud 9% + SCTR + Vida Ley`}
                        data-fx-formula="# Grist (Trabajadores)\nsueldos_anual = $Sueldo_actual * 12\nreturn round(sueldos_anual * (0.09 + $Tasa_SCTR_salud + $Tasa_SCTR_pension + $Tasa_vida_ley), 2)"
                      >
                        S/{' '}
                        {(
                          w.essaludAnualPen +
                          w.sctrSaludAnualPen +
                          w.sctrPensionAnualPen +
                          w.vidaLeyAnualPen
                        ).toFixed(2)}
                      </span>
                    </td>
                    <td className="py-1.5 px-2 text-right border-r border-slate-200 bg-[#DDE5ED]/40">
                      <span
                        className="grist-cell-fx"
                        data-fx-label={`${w.nombre} · Liquidación Voluntaria Acumulada`}
                        data-fx-formula="# Grist (Trabajadores.Liquidacion_acumulada)\nliq_anual = ($Sueldo_actual / 30.0) * $Liquidacion_dias\nreturn round(liq_anual * $Antiguedad_anios, 2)"
                      >
                        S/ {w.liquidacionAcumuladaPen.toFixed(2)}
                      </span>
                    </td>
                    <td className="py-1.5 px-2.5 text-right border-r border-slate-200 bg-[#DDE5ED]/55">
                      <span
                        className="grist-cell-fx"
                        data-fx-label={`${w.nombre} · Costo Anual Empresa`}
                        data-fx-formula="# Grist (Trabajadores.Costo_anual)\nreturn $Sueldos_anual + $Movilidad_anual + $Gratificaciones_anual + $Bonif_extraordinaria + $EsSalud_anual + $SCTR_salud_anual + $SCTR_pension_anual + $Vida_ley_anual + $Liquidacion_anual + $Canasta_anual"
                      >
                        S/ {w.costoAnualPen.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </span>
                    </td>
                    <td className="py-1.5 px-2.5 text-right border-r border-slate-200 bg-[#DDE5ED]/75">
                      <span
                        className="grist-cell-fx"
                        data-fx-label={`${w.nombre} · Costo Hora Efectivo`}
                        data-fx-formula="# Grist (Trabajadores.Costo_hora)\n# Horas efectivas año = 2,291.14 h (descontando vacaciones y feriados)\nreturn round($Costo_anual / $Horas_efectivas_anio, 2)"
                      >
                        S/ {w.costoHoraActualPen.toFixed(2)}/h
                      </span>
                    </td>
                    <td className="py-1.5 px-2 text-right bg-[#DDE5ED]/40">
                      <span
                        className="grist-cell-fx"
                        data-fx-label={`${w.nombre} · Costo Hora Extra 25% y 35%`}
                        data-fx-formula="# Grist (Trabajadores.Costo_HE_25 / Costo_HE_35)\nvalor_hora_legal = ($Sueldo_actual / 30.0) / 8.0\nreturn round(valor_hora_legal * 1.25 * (1 + $Cargas_HE), 2)"
                      >
                        S/ {w.costoHe25Pen.toFixed(2)} / {w.costoHe35Pen.toFixed(2)}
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
