import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Ban,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  DollarSign,
  FileCheck2,
  FileClock,
  FilePlus2,
  FileSpreadsheet,
  Filter,
  Receipt,
  Search,
  ShieldAlert,
  Unlock,
  X,
} from 'lucide-react';
import {
  CondicionPagoRecord,
  EstrumetalCliente,
  FacturaEmitidaRecord,
  FacturaPendienteEmitirRecord,
} from '../utils/gristDataLoader';
import {
  FrameworkContractRecord,
  GristContractOrderRecord,
  REAL_FRAMEWORK_CONTRACTS,
  REAL_GRIST_CONTRACTS,
} from '../data/gristRealData';
import { ContractsMarcoModuleView } from './ContractsMarcoModuleView';
import { ActiveContractsCalendarView } from './ActiveContractsCalendarView';

interface FacturacionYCreditoPanelProps {
  clientes: EstrumetalCliente[];
  condicionesPago: CondicionPagoRecord[];
  facturasPendientes: FacturaPendienteEmitirRecord[];
  facturasEmitidas: FacturaEmitidaRecord[];
  onEmitirFactura: (
    pendienteId: string,
    nuevaFactura: FacturaEmitidaRecord,
    condicionSeleccionada: string,
    diasCredito: number
  ) => void;
  onCrearPreFactura: (nuevaPendiente: FacturaPendienteEmitirRecord) => void;
  onDesbloquearRucCliente: (
    pendienteId: string,
    clienteId: number,
    nuevoRuc: string,
    nuevaRazonSocial: string,
    nuevaDireccion: string
  ) => void;
  onRegistrarPagoFactura: (
    facturaId: string,
    montoPagado: number,
    fechaPago: string,
    medioPago: string,
    nroOperacion: string
  ) => void;
  onExportCsv: () => void;
}

function formatUnixDate(tsSeconds: number | null): string {
  if (!tsSeconds || tsSeconds <= 0) return '—';
  const d = new Date(tsSeconds * 1000);
  if (isNaN(d.getTime())) return '—';
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = d.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export default function FacturacionYCreditoPanel({
  clientes,
  condicionesPago,
  facturasPendientes,
  facturasEmitidas,
  onEmitirFactura,
  onCrearPreFactura,
  onDesbloquearRucCliente,
  onRegistrarPagoFactura,
  onExportCsv,
}: FacturacionYCreditoPanelProps) {
  const [subTab, setSubTab] = useState<
    | 'pendientes_emitir'
    | 'por_cobrar'
    | 'pagadas_historial'
    | 'deudores_credito'
    | 'contrato_marco_001'
    | 'contratos_activos_grist'
  >('pendientes_emitir');

  const [frameworkContracts, setFrameworkContracts] = useState<FrameworkContractRecord[]>(
    REAL_FRAMEWORK_CONTRACTS
  );
  const [activeContracts, setActiveContracts] = useState<GristContractOrderRecord[]>(
    REAL_GRIST_CONTRACTS
  );

  // Sub-tab 1: Pendientes de Emitir filters
  const [pendSearch, setPendSearch] = useState<string>('');
  const [pendStatusFilter, setPendStatusFilter] = useState<
    'todas' | 'listas' | 'bloqueadas_ruc' | 'alerta_deuda'
  >('todas');

  // Sub-tab 2: Por Cobrar (88 Facturas) filters
  const [cobrarSearch, setCobrarSearch] = useState<string>('');
  const [agingFilter, setAgingFilter] = useState<
    'todas' | '1_60' | '61_180' | '181_365' | 'mas_365'
  >('todas');
  const [clienteCobrarFilter, setClienteCobrarFilter] = useState<string>('Todos');

  // Sub-tab 3: Pagadas filters
  const [pagadasSearch, setPagadasSearch] = useState<string>('');
  const [pagadasClienteFilter, setPagadasClienteFilter] = useState<string>('Todos');

  // Sub-tab 4: Ranking Deudores filters
  const [deudorSearch, setDeudorSearch] = useState<string>('');
  const [deudorFilter, setDeudorFilter] = useState<'todos' | 'con_deuda' | 'al_dia' | 'sin_ruc'>('con_deuda');
  const [selectedDeudorId, setSelectedDeudorId] = useState<number>(8); // Avícola Ponce de León by default

  // Modals State
  const [emitModalItem, setEmitModalItem] = useState<FacturaPendienteEmitirRecord | null>(null);
  const [emitForm, setEmitForm] = useState({
    serieNumero: 'E001-826',
    fechaEmision: '2026-11-09',
    condicionPago: 'Credito a 30 dias',
    diasCredito: 30,
    observaciones: 'Comprobante electrónico emitido con crédito comercial supervisado.',
  });

  const [unlockModalItem, setUnlockModalItem] = useState<FacturaPendienteEmitirRecord | null>(null);
  const [unlockForm, setUnlockForm] = useState({
    ruc: '',
    razonSocial: '',
    direccion: '',
  });

  const [payModalInvoice, setPayModalInvoice] = useState<FacturaEmitidaRecord | null>(null);
  const [payForm, setPayForm] = useState({
    montoAbono: 0,
    fechaPago: '2026-11-09',
    medioPago: 'Transferencia BCP Cta. Cte.',
    nroOperacion: 'BCP-9981204',
  });

  const [isNewPreInvoiceModalOpen, setIsNewPreInvoiceModalOpen] = useState<boolean>(false);
  const [newPreForm, setNewPreForm] = useState({
    clienteId: 1,
    codigoOrdenCotiz: 'COT-2026-0042',
    conceptoProducto: 'Fabricación estructuras metálicas en alambre y pintura electrostática',
    origen: 'Cotización Ganada' as FacturaPendienteEmitirRecord['origen'],
    condicionPago: '50% adelanto / 50% contraentrega',
    diasCredito: 30,
    porcentajeAdelanto: 50,
    adelantoRecibidoPEN: 0,
    totalFacturarPEN: 12500,
    detraccionPct: 10,
    fechacompromisoEntrega: '2026-11-20',
  });

  // Global KPIs
  const kpis = useMemo(() => {
    const totalPorEmitirPEN = facturasPendientes.reduce((acc, f) => acc + f.totalFacturarPEN, 0);
    const bloqueadasSinRucCount = facturasPendientes.filter((f) => !f.puedeEmitir).length;
    const listasEmitirCount = facturasPendientes.filter((f) => f.puedeEmitir).length;

    const facturasPorCobrar = facturasEmitidas.filter(
      (f) => f.estado === 'Vencida' || f.estado === 'Por Vencer' || f.estado === 'Pago Parcial'
    );
    const totalPorCobrarNetoPEN = facturasPorCobrar.reduce((acc, f) => acc + f.saldoDebePEN, 0);

    const facturasPagadasList = facturasEmitidas.filter((f) => f.estado === 'Pagada');
    const totalFacturadoHistClientes = clientes.reduce((acc, c) => acc + (c.Facturado_hist || 0), 0);
    const totalSaldoHistClientes = clientes.reduce((acc, c) => acc + (c.Saldo_hist || 0), 0);
    const totalPagadoHistPEN = Math.max(
      totalFacturadoHistClientes - totalSaldoHistClientes,
      facturasPagadasList.reduce((acc, f) => acc + f.montoPagadoPEN, 0)
    );

    const clientesConDeuda = clientes.filter((c) => (c.Vencido_hoy || 0) > 0).length;

    // Next correlative E001-XXX
    let maxNum = 825;
    facturasEmitidas.forEach((f) => {
      const m = f.serieNumero.match(/E001-(\d+)/);
      if (m) {
        const n = Number(m[1]);
        if (n > maxNum) maxNum = n;
      }
    });

    return {
      totalPorEmitirPEN,
      bloqueadasSinRucCount,
      listasEmitirCount,
      facturasPorCobrarCount: facturasPorCobrar.length,
      totalPorCobrarNetoPEN,
      facturasPagadasCount: facturasPagadasList.length,
      totalPagadoHistPEN,
      totalFacturadoHistClientes,
      clientesConDeuda,
      nextSerieNumero: `E001-${maxNum + 1}`,
    };
  }, [facturasPendientes, facturasEmitidas, clientes]);

  // Filtered Pendientes de Emitir
  const filteredPendientesEmitir = useMemo(() => {
    const q = pendSearch.toLowerCase().trim();
    return facturasPendientes.filter((f) => {
      if (pendStatusFilter === 'listas' && !f.puedeEmitir) return false;
      if (pendStatusFilter === 'bloqueadas_ruc' && f.puedeEmitir) return false;
      if (pendStatusFilter === 'alerta_deuda' && f.deudaVencidaClientePEN <= 0) return false;
      if (q) {
        const hay = `${f.codigoOrdenCotiz} ${f.razonSocial} ${f.ruc} ${f.conceptoProducto} ${f.condicionPago}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [facturasPendientes, pendSearch, pendStatusFilter]);

  // Unpaid Invoices & Aging Counts
  const unpaidInvoices = useMemo(() => {
    return facturasEmitidas
      .filter((f) => f.estado !== 'Pagada' && f.saldoDebePEN > 0)
      .sort((a, b) => b.diasVencidoHoy - a.diasVencidoHoy);
  }, [facturasEmitidas]);

  const agingSummary = useMemo(() => {
    let b1_60 = { count: 0, total: 0 };
    let b61_180 = { count: 0, total: 0 };
    let b181_365 = { count: 0, total: 0 };
    let bMas365 = { count: 0, total: 0 };

    for (const inv of unpaidInvoices) {
      const d = inv.diasVencidoHoy;
      if (d <= 60) {
        b1_60.count++;
        b1_60.total += inv.saldoDebePEN;
      } else if (d <= 180) {
        b61_180.count++;
        b61_180.total += inv.saldoDebePEN;
      } else if (d <= 365) {
        b181_365.count++;
        b181_365.total += inv.saldoDebePEN;
      } else {
        bMas365.count++;
        bMas365.total += inv.saldoDebePEN;
      }
    }
    return { b1_60, b61_180, b181_365, bMas365 };
  }, [unpaidInvoices]);

  const filteredPorCobrar = useMemo(() => {
    const q = cobrarSearch.toLowerCase().trim();
    return unpaidInvoices.filter((inv) => {
      if (clienteCobrarFilter !== 'Todos' && inv.razonSocial !== clienteCobrarFilter) return false;
      if (agingFilter === '1_60' && inv.diasVencidoHoy > 60) return false;
      if (agingFilter === '61_180' && (inv.diasVencidoHoy <= 60 || inv.diasVencidoHoy > 180)) return false;
      if (agingFilter === '181_365' && (inv.diasVencidoHoy <= 180 || inv.diasVencidoHoy > 365)) return false;
      if (agingFilter === 'mas_365' && inv.diasVencidoHoy <= 365) return false;
      if (q) {
        const hay = `${inv.serieNumero} ${inv.razonSocial} ${inv.ruc} ${inv.concepto} ${inv.fechaVencimiento}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [unpaidInvoices, cobrarSearch, agingFilter, clienteCobrarFilter]);

  // Paid Invoices
  const paidInvoices = useMemo(() => {
    const q = pagadasSearch.toLowerCase().trim();
    return facturasEmitidas
      .filter((f) => f.estado === 'Pagada')
      .filter((f) => {
        if (pagadasClienteFilter !== 'Todos' && f.razonSocial !== pagadasClienteFilter) return false;
        if (q) {
          const hay = `${f.serieNumero} ${f.razonSocial} ${f.ruc} ${f.concepto} ${f.medioPago} ${f.nroOperacion}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.fechaPagoReal || '').localeCompare(a.fechaPagoReal || ''));
  }, [facturasEmitidas, pagadasSearch, pagadasClienteFilter]);

  // Deudores & Credit Ranking
  const clientesRanked = useMemo(() => {
    const q = deudorSearch.toLowerCase().trim();
    return [...clientes]
      .filter((c) => {
        if (deudorFilter === 'con_deuda' && (c.Vencido_hoy || 0) <= 0) return false;
        if (deudorFilter === 'al_dia' && ((c.Vencido_hoy || 0) > 0 || !c.RUC)) return false;
        if (deudorFilter === 'sin_ruc' && c.RUC) return false;
        if (q) {
          const hay = `${c.Razon_social} ${c.RUC} ${c.Avisos} ${c.Notas}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.Vencido_hoy || 0) - (a.Vencido_hoy || 0));
  }, [clientes, deudorSearch, deudorFilter]);

  const selectedDeudor = useMemo(() => {
    return (
      clientes.find((c) => c.id === selectedDeudorId) ||
      clientesRanked[0] ||
      clientes[0]
    );
  }, [clientes, clientesRanked, selectedDeudorId]);

  const selectedDeudorInvoices = useMemo(() => {
    if (!selectedDeudor) return [];
    return facturasEmitidas.filter((f) => f.clienteId === selectedDeudor.id);
  }, [facturasEmitidas, selectedDeudor]);

  // Distinct Client Names with Unpaid Invoices
  const distinctDeudorNames = useMemo(() => {
    const set = new Set<string>();
    unpaidInvoices.forEach((i) => set.add(i.razonSocial));
    return Array.from(set);
  }, [unpaidInvoices]);

  // Open Emit Modal
  const handleOpenEmitModal = (item: FacturaPendienteEmitirRecord) => {
    setEmitModalItem(item);
    setEmitForm({
      serieNumero: kpis.nextSerieNumero,
      fechaEmision: '2026-11-09',
      condicionPago: item.condicionPago,
      diasCredito: item.diasCredito,
      observaciones:
        item.deudaVencidaClientePEN > 0
          ? `Emitida bajo seguimiento de cobranza (Cliente mantiene S/ ${item.deudaVencidaClientePEN.toLocaleString('es-PE')} vencidos).`
          : 'Comprobante electrónico SUNAT emitido conforme a orden.',
    });
  };

  const handleConfirmEmitirFactura = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emitModalItem) return;

    const emisionObj = new Date(`${emitForm.fechaEmision}T12:00:00Z`);
    const vencObj = new Date(emisionObj.getTime() + Number(emitForm.diasCredito) * 86400 * 1000);
    const fechaVencimiento = !isNaN(vencObj.getTime())
      ? vencObj.toISOString().slice(0, 10)
      : emitForm.fechaEmision;

    const detraccionMonto =
      Math.round(emitModalItem.totalFacturarPEN * (emitModalItem.detraccionPct / 100) * 100) / 100;
    const netoMonto =
      Math.round((emitModalItem.totalFacturarPEN - detraccionMonto - emitModalItem.adelantoRecibidoPEN) * 100) /
      100;

    const esContado = Number(emitForm.diasCredito) === 0;

    const nuevaFactura: FacturaEmitidaRecord = {
      id: `inv-emit-${Date.now()}`,
      serieNumero: emitForm.serieNumero,
      clienteId: emitModalItem.clienteId,
      razonSocial: emitModalItem.razonSocial,
      ruc: emitModalItem.ruc,
      concepto: `${emitModalItem.conceptoProducto} (${emitModalItem.codigoOrdenCotiz})`,
      fechaEmision: emitForm.fechaEmision,
      fechaVencimiento,
      fechaPagoReal: esContado ? emitForm.fechaEmision : null,
      condicionCredito: emitForm.condicionPago,
      diasCreditoPactado: Number(emitForm.diasCredito),
      diasDemoraPago: esContado ? 0 : null,
      diasVencidoHoy: 0,
      importeTotalPEN: emitModalItem.totalFacturarPEN,
      detraccionPEN: detraccionMonto,
      importeNetoPEN: emitModalItem.totalFacturarPEN - detraccionMonto,
      montoPagadoPEN: esContado
        ? emitModalItem.totalFacturarPEN - detraccionMonto
        : emitModalItem.adelantoRecibidoPEN,
      saldoDebePEN: esContado ? 0 : Math.max(0, netoMonto),
      estado: esContado ? 'Pagada' : 'Por Vencer',
      medioPago: esContado ? 'Contado contraentrega' : 'Crédito comercial activo',
      nroOperacion: esContado ? 'CONTADO-VES' : '—',
      observaciones: emitForm.observaciones,
    };

    onEmitirFactura(
      emitModalItem.id,
      nuevaFactura,
      emitForm.condicionPago,
      Number(emitForm.diasCredito)
    );
    setEmitModalItem(null);
  };

  // Open Unlock RUC Modal
  const handleOpenUnlockModal = (item: FacturaPendienteEmitirRecord) => {
    const cli = clientes.find((c) => c.id === item.clienteId);
    setUnlockModalItem(item);
    setUnlockForm({
      ruc: item.ruc || (cli?.RUC ?? '20609481023'),
      razonSocial: item.razonSocial.includes('por confirmar')
        ? 'INDUSTRIAS METALMECANICAS DEL SUR S.A.C.'
        : item.razonSocial,
      direccion: cli?.Direccion || 'Av. Separadora Industrial, Villa El Salvador, Lima',
    });
  };

  const handleConfirmUnlockRuc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockModalItem || !unlockForm.ruc.trim()) return;
    onDesbloquearRucCliente(
      unlockModalItem.id,
      unlockModalItem.clienteId,
      unlockForm.ruc.trim(),
      unlockForm.razonSocial.trim(),
      unlockForm.direccion.trim()
    );
    setUnlockModalItem(null);
  };

  // Open Payment Registration Modal
  const handleOpenPayModal = (inv: FacturaEmitidaRecord) => {
    setPayModalInvoice(inv);
    setPayForm({
      montoAbono: inv.saldoDebePEN,
      fechaPago: '2026-11-09',
      medioPago: 'Transferencia BCP Cta. Cte.',
      nroOperacion: `BCP-${Math.floor(1000000 + Math.random() * 9000000)}`,
    });
  };

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalInvoice) return;
    const monto = Number(payForm.montoAbono) || 0;
    if (monto <= 0) return;
    onRegistrarPagoFactura(
      payModalInvoice.id,
      monto,
      payForm.fechaPago,
      payForm.medioPago,
      payForm.nroOperacion
    );
    setPayModalInvoice(null);
  };

  // Create New Pre-Invoice
  const handleConfirmNewPreInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const cli = clientes.find((c) => c.id === Number(newPreForm.clienteId)) || clientes[0];
    const total = Number(newPreForm.totalFacturarPEN) || 1000;
    const subtotal = Math.round((total / 1.18) * 100) / 100;
    const igv = Math.round((total - subtotal) * 100) / 100;
    const detraccionMonto = Math.round(total * (Number(newPreForm.detraccionPct) / 100) * 100) / 100;
    const neto = Math.round((total - detraccionMonto) * 100) / 100;
    const tieneRuc = Boolean(cli.RUC && cli.RUC.trim().length >= 8 && !cli.Razon_social.includes('por confirmar'));

    const created: FacturaPendienteEmitirRecord = {
      id: `pend-emit-${Date.now()}`,
      codigoOrdenCotiz: newPreForm.codigoOrdenCotiz,
      clienteId: cli.id,
      razonSocial: cli.Razon_social,
      ruc: cli.RUC,
      conceptoProducto: newPreForm.conceptoProducto,
      origen: newPreForm.origen,
      condicionPago: newPreForm.condicionPago,
      diasCredito: Number(newPreForm.diasCredito),
      porcentajeAdelanto: Number(newPreForm.porcentajeAdelanto),
      adelantoRecibidoPEN: Number(newPreForm.adelantoRecibidoPEN),
      subtotalPEN: subtotal,
      igvPEN: igv,
      totalFacturarPEN: total,
      detraccionPct: Number(newPreForm.detraccionPct),
      netoCobrarPEN: neto,
      fechacompromisoEntrega: newPreForm.fechacompromisoEntrega,
      bloqueoMotivo: tieneRuc
        ? ''
        : 'SIN RUC VALIDADO EN SUNAT: Completa el RUC y dirección fiscal antes de emitir.',
      puedeEmitir: tieneRuc,
      alertaCredito:
        cli.Vencido_hoy > 0
          ? `ALERTA CRÉDITO: Cliente debe S/ ${cli.Vencido_hoy.toLocaleString('es-PE')} vencidos.`
          : 'Cliente sin deuda vencida registrada.',
      deudaVencidaClientePEN: cli.Vencido_hoy || 0,
    };

    onCrearPreFactura(created);
    setIsNewPreInvoiceModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* =====================================================================
          1. TOP KPI SUMMARY STRIP (CRÉDITO, PRE-FACTURACIÓN Y COBRANZAS)
         ===================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Card 1: Pendientes de Emitir */}
        <div
          onClick={() => setSubTab('pendientes_emitir')}
          className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
            subTab === 'pendientes_emitir'
              ? 'bg-sky-500/10 border-sky-500/50 dark:bg-sky-500/15'
              : 'bg-slate-50 dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
              <FileClock className="w-4 h-4 text-sky-500" />
              <span>1. Pendientes de Emitir</span>
            </span>
            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-600 dark:text-sky-300 font-semibold">
              {facturasPendientes.length} órdenes
            </span>
          </div>
          <div className="mt-2 text-lg font-mono font-bold tabular-nums text-slate-900 dark:text-white">
            S/ {kpis.totalPorEmitirPEN.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">
              ✓ {kpis.listasEmitirCount} listas (Próxima: {kpis.nextSerieNumero})
            </span>
            {kpis.bloqueadasSinRucCount > 0 && (
              <span className="text-amber-600 dark:text-amber-400 font-medium">
                ⚠ {kpis.bloqueadasSinRucCount} sin RUC
              </span>
            )}
          </div>
        </div>

        {/* Card 2: Cartera a Crédito por Cobrar (88 Facturas) */}
        <div
          onClick={() => setSubTab('por_cobrar')}
          className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
            subTab === 'por_cobrar'
              ? 'bg-red-500/10 border-red-500/50 dark:bg-red-500/15'
              : 'bg-slate-50 dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              <span>2. Facturas por Cobrar</span>
            </span>
            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-red-500/20 text-red-600 dark:text-red-300 font-semibold">
              {kpis.facturasPorCobrarCount} fact.
            </span>
          </div>
          <div className="mt-2 text-lg font-mono font-bold tabular-nums text-red-600 dark:text-red-400">
            S/ {kpis.totalPorCobrarNetoPEN.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Neto de detracción SPOT</span>
            <span className="font-medium text-red-600 dark:text-red-400">
              {kpis.clientesConDeuda} clientes deben
            </span>
          </div>
        </div>

        {/* Card 3: Facturas Pagadas e Historial de Cobros */}
        <div
          onClick={() => setSubTab('pagadas_historial')}
          className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
            subTab === 'pagadas_historial'
              ? 'bg-emerald-500/10 border-emerald-500/50 dark:bg-emerald-500/15'
              : 'bg-slate-50 dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
              <FileCheck2 className="w-4 h-4 text-emerald-500" />
              <span>3. Facturas Pagadas</span>
            </span>
            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 font-semibold">
              Cobrado
            </span>
          </div>
          <div className="mt-2 text-lg font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            S/ {kpis.totalPagadoHistPEN.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>De S/ {kpis.totalFacturadoHistClientes.toLocaleString('es-PE', { maximumFractionDigits: 0 })} facturados</span>
            <span>Últ. cobro: 23/07/2026</span>
          </div>
        </div>

        {/* Card 4: Ranking Deudores & Meta Kit P4 (<= 45 dias) */}
        <div
          onClick={() => setSubTab('deudores_credito')}
          className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
            subTab === 'deudores_credito'
              ? 'bg-amber-500/10 border-amber-500/50 dark:bg-amber-500/15'
              : 'bg-slate-50 dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
              <CreditCard className="w-4 h-4 text-amber-500" />
              <span>4. Clientes y Crédito</span>
            </span>
            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-600 dark:text-amber-300 font-semibold">
              Meta ≤ 45d
            </span>
          </div>
          <div className="mt-2 text-lg font-mono font-bold tabular-nums text-slate-900 dark:text-white">
            44.7d – 65.3d <span className="text-xs font-normal text-slate-500">pago real</span>
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Howell: 4d · ShopSmart: 44.7d</span>
            <span className="text-amber-600 dark:text-amber-400 font-medium">Mobilia: 64.7d</span>
          </div>
        </div>
      </div>

      {/* =====================================================================
          2. SUB-NAVIGATION BAR & QUICK ACTIONS
         ===================================================================== */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setSubTab('pendientes_emitir')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 ${
              subTab === 'pendientes_emitir'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <FileClock className="w-3.5 h-3.5" />
            <span>1. Pendientes de Emitir ({facturasPendientes.length})</span>
          </button>

          <button
            onClick={() => setSubTab('por_cobrar')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 ${
              subTab === 'por_cobrar'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>2. Facturas por Cobrar a Crédito ({unpaidInvoices.length})</span>
          </button>

          <button
            onClick={() => setSubTab('pagadas_historial')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 ${
              subTab === 'pagadas_historial'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>3. Facturas Pagadas y Cuándo Pagaron ({paidInvoices.length})</span>
          </button>

          <button
            onClick={() => setSubTab('deudores_credito')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 ${
              subTab === 'deudores_credito'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>4. ¿Quiénes Deben? · Control de Crédito ({kpis.clientesConDeuda} Deudores)</span>
          </button>

          <button
            onClick={() => setSubTab('contrato_marco_001')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 ${
              subTab === 'contrato_marco_001'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>5. Contrato Marco 001-2026-SS (Shop Smart)</span>
          </button>

          <button
            onClick={() => setSubTab('contratos_activos_grist')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 ${
              subTab === 'contratos_activos_grist'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>6. Pedidos & Contratos Activos ({activeContracts.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsNewPreInvoiceModalOpen(true)}
            className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded text-xs font-medium flex items-center gap-1.5 transition-colors"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>+ Nueva Orden por Facturar</span>
          </button>

          <button
            onClick={onExportCsv}
            className="px-2.5 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded text-xs font-medium flex items-center gap-1.5 transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Exportar Reporte Cobranzas</span>
          </button>
        </div>
      </div>

      {/* =====================================================================
          TAB 1: FACTURAS PENDIENTES DE EMITIR (PRE-FACTURACIÓN & BLOQUEOS SUNAT)
         ===================================================================== */}
      {subTab === 'pendientes_emitir' && (
        <div className="space-y-3">
          {/* Condiciones de Pago Estándar de Estrumetal Banner */}
          <div className="p-3 rounded bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Condiciones de Pago configuradas (Grist):
              </span>
              {condicionesPago.map((cp) => (
                <span
                  key={cp.id}
                  className={`px-2 py-0.5 rounded font-mono text-[11px] border ${
                    cp.Predeterminada
                      ? 'bg-sky-500/15 border-sky-500/40 text-sky-700 dark:text-sky-300 font-semibold'
                      : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {cp.Nombre} ({cp.Dias_exposicion}d exposición){cp.Predeterminada ? ' ★ Predet.' : ''}
                </span>
              ))}
            </div>
            <div className="text-[11px] font-mono text-slate-500">
              Correlativo SUNAT activo: <strong className="text-sky-600 dark:text-sky-400">{kpis.nextSerieNumero}</strong>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[260px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={pendSearch}
                onChange={(e) => setPendSearch(e.target.value)}
                placeholder="Buscar orden, cotización (COT-2026), cliente, RUC o producto por facturar..."
                className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {[
                { id: 'todas', label: `Todas (${facturasPendientes.length})` },
                { id: 'listas', label: `✓ Listas para Emitir (${kpis.listasEmitirCount})` },
                { id: 'bloqueadas_ruc', label: `⚠ Bloqueadas sin RUC (${kpis.bloqueadasSinRucCount})` },
                {
                  id: 'alerta_deuda',
                  label: `🔴 Clientes con Deuda Vencida (${
                    facturasPendientes.filter((f) => f.deudaVencidaClientePEN > 0).length
                  })`,
                },
              ].map((btn) => (
                <button
                  key={btn.id}
                  onClick={() => setPendStatusFilter(btn.id as typeof pendStatusFilter)}
                  className={`px-2.5 py-1.5 rounded font-medium transition-colors ${
                    pendStatusFilter === btn.id
                      ? 'bg-sky-600 text-white'
                      : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          {/* Table of Pending Emission Invoices */}
          <div className="border border-slate-200 dark:border-slate-800 rounded overflow-x-auto bg-white dark:bg-slate-900">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2.5 px-3 font-semibold">Orden / Cotización</th>
                  <th className="py-2.5 px-3 font-semibold">Cliente · RUC</th>
                  <th className="py-2.5 px-3 font-semibold">Concepto / Producto a Facturar</th>
                  <th className="py-2.5 px-3 font-semibold">Condición Crédito</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Total (IGV inc.)</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Adelanto / Neto</th>
                  <th className="py-2.5 px-3 font-semibold">Diagnóstico Crédito / SUNAT</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Acción Emisión</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredPendientesEmitir.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 align-top transition-colors"
                  >
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-mono font-bold text-sky-600 dark:text-sky-400">
                        {item.codigoOrdenCotiz}
                      </div>
                      <span
                        className={`inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                          item.origen === 'Cotización Ganada'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : item.origen === 'Orden Entregada (Sin Cotizar)'
                            ? 'bg-purple-500/15 text-purple-700 dark:text-purple-300'
                            : item.origen === 'Servicio Horno Celindi'
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {item.origen}
                      </span>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                        Entrega: {item.fechacompromisoEntrega}
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {item.razonSocial}
                      </div>
                      {item.ruc ? (
                        <div className="font-mono text-[11px] text-slate-500">RUC {item.ruc}</div>
                      ) : (
                        <span className="inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded bg-red-500/15 text-red-600 dark:text-red-400 font-mono text-[10px] font-bold">
                          <Ban className="w-3 h-3" /> SIN RUC REGISTRADO
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-3 max-w-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      {item.conceptoProducto}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {item.condicionPago}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        Plazo: {item.diasCredito === 0 ? 'Contado (0d)' : `${item.diasCredito} días crédito`}
                      </div>
                    </td>

                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      <div className="font-bold text-slate-900 dark:text-white">
                        S/ {item.totalFacturarPEN.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Base S/ {item.subtotalPEN.toLocaleString('es-PE', { maximumFractionDigits: 0 })} + IGV
                      </div>
                    </td>

                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {item.adelantoRecibidoPEN > 0 ? (
                        <div className="text-emerald-600 dark:text-emerald-400 font-semibold text-[11px]">
                          Adelanto: S/ {item.adelantoRecibidoPEN.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                        </div>
                      ) : (
                        <div className="text-slate-400 text-[11px]">Adelanto: S/ 0.00</div>
                      )}
                      <div className="font-semibold text-slate-700 dark:text-slate-200 mt-0.5">
                        Neto: S/ {item.netoCobrarPEN.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                      {item.detraccionPct > 0 && (
                        <div className="text-[10px] text-slate-400">Detracción {item.detraccionPct}%</div>
                      )}
                    </td>

                    <td className="py-3 px-3 max-w-xs">
                      {!item.puedeEmitir ? (
                        <div className="p-2 rounded bg-red-500/10 border border-red-500/30 text-[11px] text-red-700 dark:text-red-300">
                          <div className="font-bold flex items-center gap-1">
                            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                            <span>Bloqueado en SUNAT</span>
                          </div>
                          <p className="mt-0.5 leading-snug">{item.bloqueoMotivo}</p>
                        </div>
                      ) : item.deudaVencidaClientePEN > 0 ? (
                        <div className="p-2 rounded bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-300">
                          <div className="font-bold flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                            <span>
                              Debe S/{' '}
                              {item.deudaVencidaClientePEN.toLocaleString('es-PE', {
                                minimumFractionDigits: 2,
                              })}{' '}
                              vencido
                            </span>
                          </div>
                          <p className="mt-0.5 leading-snug">{item.alertaCredito}</p>
                        </div>
                      ) : (
                        <div className="p-2 rounded bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-800 dark:text-emerald-300">
                          <div className="font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                            <span>Crédito Aprobado</span>
                          </div>
                          <p className="mt-0.5 leading-snug">{item.alertaCredito}</p>
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      {item.puedeEmitir ? (
                        <button
                          onClick={() => handleOpenEmitModal(item)}
                          className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          <span>Emitir {kpis.nextSerieNumero}</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => handleOpenUnlockModal(item)}
                          className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors"
                        >
                          <Unlock className="w-3.5 h-3.5" />
                          <span>Completar RUC</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: FACTURAS POR COBRAR & CONTROL DE CRÉDITO (88 FACTURAS REALES)
         ===================================================================== */}
      {subTab === 'por_cobrar' && (
        <div className="space-y-3">
          {/* Aging Bucket Selector Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <button
              onClick={() => setAgingFilter('todas')}
              className={`p-2.5 rounded border text-left transition-all ${
                agingFilter === 'todas'
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
              }`}
            >
              <div className="text-[11px] font-medium opacity-85">Todas por Cobrar</div>
              <div className="text-base font-mono font-bold mt-0.5">{unpaidInvoices.length} fact.</div>
              <div className="text-[11px] font-mono opacity-90">
                S/ {kpis.totalPorCobrarNetoPEN.toLocaleString('es-PE', { maximumFractionDigits: 0 })}
              </div>
            </button>

            <button
              onClick={() => setAgingFilter('1_60')}
              className={`p-2.5 rounded border text-left transition-all ${
                agingFilter === '1_60'
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
              }`}
            >
              <div className="text-[11px] font-medium opacity-85">0 – 60 días vencido</div>
              <div className="text-base font-mono font-bold mt-0.5">{agingSummary.b1_60.count} fact.</div>
              <div className="text-[11px] font-mono opacity-90">
                S/ {agingSummary.b1_60.total.toLocaleString('es-PE', { maximumFractionDigits: 0 })}
              </div>
            </button>

            <button
              onClick={() => setAgingFilter('61_180')}
              className={`p-2.5 rounded border text-left transition-all ${
                agingFilter === '61_180'
                  ? 'bg-orange-600 text-white border-orange-600'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
              }`}
            >
              <div className="text-[11px] font-medium opacity-85">61 – 180 días vencido</div>
              <div className="text-base font-mono font-bold mt-0.5">{agingSummary.b61_180.count} fact.</div>
              <div className="text-[11px] font-mono opacity-90">
                S/ {agingSummary.b61_180.total.toLocaleString('es-PE', { maximumFractionDigits: 0 })}
              </div>
            </button>

            <button
              onClick={() => setAgingFilter('181_365')}
              className={`p-2.5 rounded border text-left transition-all ${
                agingFilter === '181_365'
                  ? 'bg-red-600 text-white border-red-600'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
              }`}
            >
              <div className="text-[11px] font-medium opacity-85">181 – 365 días vencido</div>
              <div className="text-base font-mono font-bold mt-0.5">{agingSummary.b181_365.count} fact.</div>
              <div className="text-[11px] font-mono opacity-90">
                S/ {agingSummary.b181_365.total.toLocaleString('es-PE', { maximumFractionDigits: 0 })}
              </div>
            </button>

            <button
              onClick={() => setAgingFilter('mas_365')}
              className={`p-2.5 rounded border text-left transition-all ${
                agingFilter === 'mas_365'
                  ? 'bg-rose-700 text-white border-rose-700'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
              }`}
            >
              <div className="text-[11px] font-medium opacity-85">+365 días (Crítico 2025)</div>
              <div className="text-base font-mono font-bold mt-0.5">{agingSummary.bMas365.count} fact.</div>
              <div className="text-[11px] font-mono opacity-90">
                S/ {agingSummary.bMas365.total.toLocaleString('es-PE', { maximumFractionDigits: 0 })}
              </div>
            </button>
          </div>

          {/* Search & Client Filter */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[260px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={cobrarSearch}
                onChange={(e) => setCobrarSearch(e.target.value)}
                placeholder="Buscar por N° Factura (ej. E001-804, E001-802), Razón Social, RUC o fecha..."
                className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={clienteCobrarFilter}
                onChange={(e) => setClienteCobrarFilter(e.target.value)}
                className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs"
              >
                <option value="Todos">Todos los clientes con saldo ({distinctDeudorNames.length})</option>
                {distinctDeudorNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Table of 88 Real Overdue Invoices */}
          <div className="border border-slate-200 dark:border-slate-800 rounded overflow-x-auto bg-white dark:bg-slate-900">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Factura SUNAT</th>
                  <th className="py-2.5 px-3 font-semibold">Cliente Deudor · RUC</th>
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Emisión</th>
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Vencimiento</th>
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Condición Crédito</th>
                  <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Días Vencido</th>
                  <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Debe Neto (S/)</th>
                  <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Registrar Cobro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
                {filteredPorCobrar.map((inv) => (
                  <tr
                    key={inv.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 px-3 font-bold text-sky-600 dark:text-sky-400 whitespace-nowrap">
                      {inv.serieNumero}
                    </td>
                    <td className="py-2.5 px-3 font-sans">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {inv.razonSocial}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        RUC {inv.ruc || '—'} · {inv.observaciones}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">{inv.fechaEmision}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {inv.fechaVencimiento}
                    </td>
                    <td className="py-2.5 px-3 font-sans whitespace-nowrap text-slate-600 dark:text-slate-300">
                      {inv.condicionCredito}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                          inv.diasVencidoHoy > 365
                            ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                            : inv.diasVencidoHoy > 180
                            ? 'bg-red-500/20 text-red-700 dark:text-red-300'
                            : inv.diasVencidoHoy > 60
                            ? 'bg-orange-500/20 text-orange-700 dark:text-orange-300'
                            : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {inv.diasVencidoHoy} días
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-red-600 dark:text-red-400 whitespace-nowrap">
                      S/ {inv.saldoDebePEN.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 px-3 text-right font-sans whitespace-nowrap">
                      <button
                        onClick={() => handleOpenPayModal(inv)}
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        <DollarSign className="w-3 h-3" />
                        <span>Registrar Pago</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: FACTURAS PAGADAS Y CUÁNDO SE COBRARON (HISTORIAL DE PAGOS)
         ===================================================================== */}
      {subTab === 'pagadas_historial' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[260px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={pagadasSearch}
                onChange={(e) => setPagadasSearch(e.target.value)}
                placeholder="Buscar factura pagada (E001-XXX), cliente, banco o número de operación..."
                className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs"
              />
            </div>

            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Total Histórico Cobrado:{' '}
              <strong className="text-emerald-600 dark:text-emerald-400">
                S/ {kpis.totalPagadoHistPEN.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
              </strong>{' '}
              · Meta Kit P4: Demostrar cobranza promedio ≤ 45 días
            </div>
          </div>

          <div className="border border-slate-200 dark:border-slate-800 rounded overflow-x-auto bg-white dark:bg-slate-900">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2.5 px-3 font-semibold">Factura</th>
                  <th className="py-2.5 px-3 font-semibold">Cliente · RUC</th>
                  <th className="py-2.5 px-3 font-semibold">Fecha Emisión</th>
                  <th className="py-2.5 px-3 font-semibold">Vencimiento</th>
                  <th className="py-2.5 px-3 font-semibold">¿Cuándo Pagó?</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Demora Real vs Crédito</th>
                  <th className="py-2.5 px-3 font-semibold">Medio de Pago · Operación</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Importe Pagado (S/)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
                {paidInvoices.map((inv) => {
                  const demora = inv.diasDemoraPago ?? 0;
                  const atrasoSobrePacto = demora - inv.diasCreditoPactado;
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-3 font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        {inv.serieNumero}
                      </td>
                      <td className="py-2.5 px-3 font-sans">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {inv.razonSocial}
                        </div>
                        <div className="text-[11px] text-slate-500">{inv.concepto}</div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">{inv.fechaEmision}</td>
                      <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                        {inv.fechaVencimiento}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        {inv.fechaPagoReal || '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            demora <= 45
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          Pagó en {demora} días{' '}
                          {atrasoSobrePacto > 0
                            ? `(+${atrasoSobrePacto}d atraso)`
                            : '(En plazo)'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-sans whitespace-nowrap">
                        <div className="font-medium text-slate-800 dark:text-slate-200">
                          {inv.medioPago}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">Op: {inv.nroOperacion}</div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        S/{' '}
                        {inv.montoPagadoPEN.toLocaleString('es-PE', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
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
          TAB 4: RANKING DE DEUDORES Y COMPORTAMIENTO DE CRÉDITO POR CLIENTE
         ===================================================================== */}
      {subTab === 'deudores_credito' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Left 2 Columns: Credit Behavior & Debt Table */}
          <div className="lg:col-span-2 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={deudorSearch}
                  onChange={(e) => setDeudorSearch(e.target.value)}
                  placeholder="Buscar cliente deudor, RUC o comportamiento de pago..."
                  className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs"
                />
              </div>

              <div className="flex items-center gap-1.5 text-xs">
                {[
                  { id: 'con_deuda', label: `Con Deuda Vencida (${kpis.clientesConDeuda})` },
                  { id: 'al_dia', label: 'Al Día / Pagaron Todo' },
                  { id: 'sin_ruc', label: 'Sin RUC (Bloqueados)' },
                  { id: 'todos', label: `Todos (${clientes.length})` },
                ].map((b) => (
                  <button
                    key={b.id}
                    onClick={() => setDeudorFilter(b.id as typeof deudorFilter)}
                    className={`px-2.5 py-1.5 rounded font-medium transition-colors ${
                      deudorFilter === b.id
                        ? 'bg-sky-600 text-white'
                        : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border border-slate-200 dark:border-slate-800 rounded overflow-x-auto bg-white dark:bg-slate-900">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                    <th className="py-2.5 px-3 font-semibold">Cliente · RUC</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Facturado Hist.</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Ya Pagado (S/)</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Debe Hoy (S/)</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Pacto vs Real</th>
                    <th className="py-2.5 px-3 font-semibold">Últ. Cobro</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
                  {clientesRanked.map((c) => {
                    const pagado = Math.max(0, (c.Facturado_hist || 0) - (c.Saldo_hist || 0));
                    const isSelected = selectedDeudor?.id === c.id;
                    return (
                      <tr
                        key={c.id}
                        onClick={() => setSelectedDeudorId(c.id)}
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
                            RUC {c.RUC || 'SIN RUC'} · {c.Facturas_n} fact.
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          S/ {c.Facturado_hist.toLocaleString('es-PE', { maximumFractionDigits: 0 })}
                        </td>
                        <td className="py-2.5 px-3 text-right text-emerald-600 dark:text-emerald-400 font-medium">
                          S/ {pagado.toLocaleString('es-PE', { maximumFractionDigits: 0 })}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-bold ${
                            c.Vencido_hoy > 0
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-slate-400'
                          }`}
                        >
                          S/{' '}
                          {c.Vencido_hoy.toLocaleString('es-PE', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          {c.Dias_pago_prom != null ? (
                            <span
                              className={
                                c.Dias_pago_prom > 45
                                  ? 'text-amber-600 dark:text-amber-400 font-semibold'
                                  : 'text-emerald-600 dark:text-emerald-400 font-semibold'
                              }
                            >
                              {c.Dias_pago_real || 30}d → {c.Dias_pago_prom.toFixed(1)}d
                            </span>
                          ) : (
                            <span className="text-slate-400">{c.Dias_pago_real || 30}d pacto</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                          {formatUnixDate(c.Ultimo_cobro)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Column: Detailed Credit Dossier of Selected Client */}
          {selectedDeudor && (
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3 text-xs">
              <div className="border-b border-slate-200 dark:border-slate-800 pb-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-sky-600 dark:text-sky-400">
                    RUC {selectedDeudor.RUC || 'SIN RUC'}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                      selectedDeudor.Vencido_hoy > 0
                        ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                        : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {selectedDeudor.Estado_cuenta || selectedDeudor.Semaforo}
                  </span>
                </div>
                <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100 mt-1">
                  {selectedDeudor.Razon_social}
                </h3>
                {selectedDeudor.Direccion && (
                  <p className="text-[11px] text-slate-500 mt-0.5">{selectedDeudor.Direccion}</p>
                )}
              </div>

              {/* Credit Metrics Grid */}
              <div className="grid grid-cols-2 gap-2 font-mono">
                <div className="p-2 rounded bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                  <div className="text-[10px] font-sans text-slate-500">Deuda Vencida Hoy</div>
                  <div className="text-sm font-bold text-red-600 dark:text-red-400">
                    S/ {selectedDeudor.Vencido_hoy.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div className="p-2 rounded bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                  <div className="text-[10px] font-sans text-slate-500">Total Ya Cobrado</div>
                  <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    S/{' '}
                    {Math.max(
                      0,
                      selectedDeudor.Facturado_hist - selectedDeudor.Saldo_hist
                    ).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div className="p-2 rounded bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                  <div className="text-[10px] font-sans text-slate-500">Días Pago Prom. / Peor</div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {selectedDeudor.Dias_pago_prom != null
                      ? `${selectedDeudor.Dias_pago_prom}d (Peor: ${selectedDeudor.Dias_pago_peor}d)`
                      : 'Sin cobros registrados'}
                  </div>
                </div>
                <div className="p-2 rounded bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                  <div className="text-[10px] font-sans text-slate-500">Últ. Factura / Últ. Cobro</div>
                  <div className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                    F: {formatUnixDate(selectedDeudor.Ultima_factura)} · C:{' '}
                    {formatUnixDate(selectedDeudor.Ultimo_cobro)}
                  </div>
                </div>
              </div>

              {selectedDeudor.Avisos && (
                <div className="p-2.5 rounded bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-300 font-medium">
                  <strong>Diagnóstico Automático:</strong> {selectedDeudor.Avisos}
                </div>
              )}

              {selectedDeudor.Historico_anual && (
                <div className="p-2.5 rounded bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-[11px] space-y-1">
                  <div className="font-semibold text-slate-700 dark:text-slate-200">
                    Resumen Anual de Facturación y Saldos:
                  </div>
                  <div className="whitespace-pre-line font-mono text-slate-600 dark:text-slate-300">
                    {selectedDeudor.Historico_anual.replace(/\*\*/g, '')}
                  </div>
                </div>
              )}

              {/* Quick Interactive List of Unpaid Invoices of this Client */}
              <div className="space-y-1.5">
                <div className="font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span>Comprobantes del Cliente ({selectedDeudorInvoices.length})</span>
                </div>
                <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                  {selectedDeudorInvoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="p-2 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between gap-2 font-mono text-[11px]"
                    >
                      <div>
                        <span className="font-bold text-sky-600 dark:text-sky-400">
                          {inv.serieNumero}
                        </span>{' '}
                        · Vence: {inv.fechaVencimiento}
                        <div className="text-[10px] text-slate-500">
                          {inv.estado === 'Pagada'
                            ? `Pagada el ${inv.fechaPagoReal} (${inv.diasDemoraPago}d)`
                            : `${inv.diasVencidoHoy} días vencido · Debe S/ ${inv.saldoDebePEN.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`}
                        </div>
                      </div>
                      {inv.estado !== 'Pagada' ? (
                        <button
                          onClick={() => handleOpenPayModal(inv)}
                          className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-sans text-[10px] font-semibold shrink-0"
                        >
                          Cobrar
                        </button>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 text-[10px] font-bold">
                          PAGADA
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          TAB 5: CONTRATO MARCO 001-2026-SS (SHOP SMART · INTERES MORATORIO & PENALIDADES)
         ===================================================================== */}
      {subTab === 'contrato_marco_001' && (
        <ContractsMarcoModuleView
          frameworkContracts={frameworkContracts}
          onChangeFrameworkContracts={setFrameworkContracts}
        />
      )}

      {/* =====================================================================
          TAB 6: CALENDARIO DE PEDIDOS Y CONTRATOS ACTIVOS (S02653..S02761, PRODAC, SHOP SMART)
         ===================================================================== */}
      {subTab === 'contratos_activos_grist' && (
        <ActiveContractsCalendarView
          contracts={activeContracts}
          onChangeContracts={setActiveContracts}
        />
      )}

      {/* =====================================================================
          MODAL 1: EMITIR FACTURA ELECTRÓNICA SUNAT (CON CRÉDITO / PLAZO)
         ===================================================================== */}
      {emitModalItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg shadow-2xl overflow-hidden text-xs">
            <div className="px-4 py-3 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-2 font-display font-bold text-sm text-slate-900 dark:text-white">
                <Receipt className="w-4 h-4 text-sky-500" />
                <span>Emitir Factura Electrónica SUNAT ({emitForm.serieNumero})</span>
              </div>
              <button
                onClick={() => setEmitModalItem(null)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmEmitirFactura} className="p-4 space-y-3">
              <div className="p-3 rounded bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1">
                <div className="font-mono text-[11px] text-sky-600 dark:text-sky-400">
                  {emitModalItem.codigoOrdenCotiz} · RUC {emitModalItem.ruc}
                </div>
                <div className="font-bold text-sm text-slate-900 dark:text-white">
                  {emitModalItem.razonSocial}
                </div>
                <div className="text-slate-600 dark:text-slate-300">{emitModalItem.conceptoProducto}</div>
              </div>

              {emitModalItem.deudaVencidaClientePEN > 0 && (
                <div className="p-2.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-[11px]">
                  <strong>Aviso de Crédito:</strong> Este cliente mantiene{' '}
                  <strong>
                    S/ {emitModalItem.deudaVencidaClientePEN.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                  </strong>{' '}
                  en facturas vencidas. Verifica la condición de pago antes de emitir.
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Serie y Correlativo CPE
                  </label>
                  <input
                    type="text"
                    value={emitForm.serieNumero}
                    onChange={(e) => setEmitForm({ ...emitForm, serieNumero: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Fecha de Emisión
                  </label>
                  <input
                    type="date"
                    value={emitForm.fechaEmision}
                    onChange={(e) => setEmitForm({ ...emitForm, fechaEmision: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Condición de Pago / Crédito
                  </label>
                  <select
                    value={emitForm.condicionPago}
                    onChange={(e) => {
                      const val = e.target.value;
                      let dias = emitForm.diasCredito;
                      if (val.includes('contado')) dias = 0;
                      else if (val.includes('30')) dias = 30;
                      else if (val.includes('45')) dias = 45;
                      else if (val.includes('50%') || val.includes('60%')) dias = 15;
                      setEmitForm({ ...emitForm, condicionPago: val, diasCredito: dias });
                    }}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  >
                    <option value="Al contado">Al contado (0 días)</option>
                    <option value="50% adelanto / 50% contraentrega">50% adelanto / 50% contraentrega</option>
                    <option value="60% adelanto / 40% contraentrega">60% adelanto / 40% contraentrega</option>
                    <option value="Credito a 15 dias">Crédito a 15 días</option>
                    <option value="Credito a 30 dias">Crédito a 30 días</option>
                    <option value="Credito a 45 dias">Crédito a 45 días</option>
                    <option value="Credito a 60 dias">Crédito a 60 días</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Plazo de Crédito (Días hasta Vencimiento)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={180}
                    value={emitForm.diasCredito}
                    onChange={(e) =>
                      setEmitForm({ ...emitForm, diasCredito: Number(e.target.value) || 0 })
                    }
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono"
                  />
                </div>
              </div>

              <div className="p-3 rounded bg-slate-950 text-slate-200 font-mono text-[11px] space-y-1">
                <div className="flex justify-between">
                  <span>Importe Total Factura (IGV 18% inc.):</span>
                  <span className="font-bold">
                    S/ {emitModalItem.totalFacturarPEN.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Detracción SPOT SUNAT ({emitModalItem.detraccionPct}%):</span>
                  <span>
                    - S/{' '}
                    {(
                      emitModalItem.totalFacturarPEN *
                      (emitModalItem.detraccionPct / 100)
                    ).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                {emitModalItem.adelantoRecibidoPEN > 0 && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Adelanto previo aplicado:</span>
                    <span>
                      - S/ {emitModalItem.adelantoRecibidoPEN.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
                <div className="border-t border-slate-800 pt-1 flex justify-between text-sky-400 font-bold text-xs">
                  <span>Saldo Neto a Cobrar ({emitForm.diasCredito} días):</span>
                  <span>
                    S/{' '}
                    {Math.max(
                      0,
                      emitModalItem.netoCobrarPEN - emitModalItem.adelantoRecibidoPEN
                    ).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEmitModalItem(null)}
                  className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-semibold"
                >
                  Confirmar y Emitir {emitForm.serieNumero}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL 2: COMPLETAR RUC Y DESBLOQUEAR EMISIÓN SUNAT
         ===================================================================== */}
      {unlockModalItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg shadow-2xl overflow-hidden text-xs">
            <div className="px-4 py-3 bg-amber-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2 font-display font-bold text-sm">
                <Unlock className="w-4 h-4" />
                <span>Completar RUC / Razón Social para Emitir CPE</span>
              </div>
              <button onClick={() => setUnlockModalItem(null)} className="p-1 text-white/80 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmUnlockRuc} className="p-4 space-y-3">
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                En Grist este pedido tenía la alerta:{' '}
                <strong className="text-red-600 dark:text-red-400">{unlockModalItem.bloqueoMotivo}</strong>.
                Ingresa el RUC y Razón Social verificados en SUNAT para habilitar la facturación.
              </p>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Número de RUC (11 dígitos) o DNI
                </label>
                <input
                  type="text"
                  value={unlockForm.ruc}
                  onChange={(e) => setUnlockForm({ ...unlockForm, ruc: e.target.value })}
                  placeholder="Ej. 20609481023"
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono font-bold"
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Razón Social / Nombre Completo SUNAT
                </label>
                <input
                  type="text"
                  value={unlockForm.razonSocial}
                  onChange={(e) => setUnlockForm({ ...unlockForm, razonSocial: e.target.value })}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Domicilio Fiscal (Para Factura y Guía de Remisión)
                </label>
                <input
                  type="text"
                  value={unlockForm.direccion}
                  onChange={(e) => setUnlockForm({ ...unlockForm, direccion: e.target.value })}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUnlockModalItem(null)}
                  className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-white font-semibold"
                >
                  Guardar RUC y Desbloquear Factura
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL 3: REGISTRAR PAGO TOTAL O ABONO PARCIAL DE FACTURA A CRÉDITO
         ===================================================================== */}
      {payModalInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg shadow-2xl overflow-hidden text-xs">
            <div className="px-4 py-3 bg-emerald-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2 font-display font-bold text-sm">
                <DollarSign className="w-4 h-4" />
                <span>Registrar Cobro de Factura {payModalInvoice.serieNumero}</span>
              </div>
              <button onClick={() => setPayModalInvoice(null)} className="p-1 text-white/80 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmPayment} className="p-4 space-y-3">
              <div className="p-3 rounded bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1">
                <div className="font-bold text-slate-900 dark:text-white">
                  {payModalInvoice.razonSocial}
                </div>
                <div className="font-mono text-[11px] text-slate-500">
                  Factura {payModalInvoice.serieNumero} · Venció el {payModalInvoice.fechaVencimiento} (
                  {payModalInvoice.diasVencidoHoy} días de atraso)
                </div>
                <div className="font-mono text-xs font-bold text-red-600 dark:text-red-400">
                  Saldo Pendiente Neto: S/{' '}
                  {payModalInvoice.saldoDebePEN.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Monto Pagado / Abonado (S/)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={1}
                    max={payModalInvoice.saldoDebePEN}
                    value={payForm.montoAbono}
                    onChange={(e) => setPayForm({ ...payForm, montoAbono: Number(e.target.value) })}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Fecha Real de Pago
                  </label>
                  <input
                    type="date"
                    value={payForm.fechaPago}
                    onChange={(e) => setPayForm({ ...payForm, fechaPago: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Banco / Medio de Pago
                  </label>
                  <select
                    value={payForm.medioPago}
                    onChange={(e) => setPayForm({ ...payForm, medioPago: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  >
                    <option value="Transferencia BCP Cta. Cte.">Transferencia BCP Cta. Cte.</option>
                    <option value="Transferencia BBVA Continental">Transferencia BBVA Continental</option>
                    <option value="Transferencia Interbancaria CCI">Transferencia Interbancaria CCI</option>
                    <option value="Cheque de Gerencia">Cheque de Gerencia</option>
                    <option value="Canje Material / Factura Proveedor">Canje Material / Factura Proveedor</option>
                    <option value="Efectivo Caja Planta VES">Efectivo Caja Planta VES</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    N° Operación Bancaria
                  </label>
                  <input
                    type="text"
                    value={payForm.nroOperacion}
                    onChange={(e) => setPayForm({ ...payForm, nroOperacion: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayModalInvoice(null)}
                  className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                >
                  Confirmar Cobro en SQLite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL 4: NUEVA ORDEN / PRE-FACTURA PENDIENTE DE EMITIR
         ===================================================================== */}
      {isNewPreInvoiceModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg shadow-2xl overflow-hidden text-xs">
            <div className="px-4 py-3 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-2 font-display font-bold text-sm text-slate-900 dark:text-white">
                <FilePlus2 className="w-4 h-4 text-sky-500" />
                <span>Agregar Pedido / Cotización a Cola de Facturación</span>
              </div>
              <button
                onClick={() => setIsNewPreInvoiceModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmNewPreInvoice} className="p-4 space-y-3">
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Cliente (38 Clientes SUNAT de Grist)
                </label>
                <select
                  value={newPreForm.clienteId}
                  onChange={(e) =>
                    setNewPreForm({ ...newPreForm, clienteId: Number(e.target.value) })
                  }
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                >
                  {clientes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.Razon_social} ({c.RUC ? `RUC ${c.RUC}` : 'SIN RUC'}) —{' '}
                      {c.Vencido_hoy > 0
                        ? `Debe S/ ${c.Vencido_hoy.toLocaleString('es-PE')}`
                        : 'Al día'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Código Cotización / Guía
                  </label>
                  <input
                    type="text"
                    value={newPreForm.codigoOrdenCotiz}
                    onChange={(e) =>
                      setNewPreForm({ ...newPreForm, codigoOrdenCotiz: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Origen del Pedido
                  </label>
                  <select
                    value={newPreForm.origen}
                    onChange={(e) =>
                      setNewPreForm({
                        ...newPreForm,
                        origen: e.target.value as FacturaPendienteEmitirRecord['origen'],
                      })
                    }
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  >
                    <option value="Cotización Ganada">Cotización Ganada</option>
                    <option value="Orden Entregada (Sin Cotizar)">Orden Entregada (Sin Cotizar)</option>
                    <option value="Cotización Enviada">Cotización Enviada</option>
                    <option value="Servicio Horno Celindi">Servicio Horno Celindi</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Descripción de Productos / Servicio a Facturar
                </label>
                <input
                  type="text"
                  value={newPreForm.conceptoProducto}
                  onChange={(e) =>
                    setNewPreForm({ ...newPreForm, conceptoProducto: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Total con IGV (S/)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={newPreForm.totalFacturarPEN}
                    onChange={(e) =>
                      setNewPreForm({ ...newPreForm, totalFacturarPEN: Number(e.target.value) })
                    }
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Condición Crédito
                  </label>
                  <select
                    value={newPreForm.condicionPago}
                    onChange={(e) =>
                      setNewPreForm({ ...newPreForm, condicionPago: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  >
                    <option value="50% adelanto / 50% contraentrega">50% adelanto / 50% contraentrega</option>
                    <option value="60% adelanto / 40% contraentrega">60% adelanto / 40% contraentrega</option>
                    <option value="Credito a 30 dias">Crédito a 30 días</option>
                    <option value="Credito a 45 dias">Crédito a 45 días</option>
                    <option value="Al contado">Al contado</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Días de Crédito
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newPreForm.diasCredito}
                    onChange={(e) =>
                      setNewPreForm({ ...newPreForm, diasCredito: Number(e.target.value) })
                    }
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsNewPreInvoiceModalOpen(false)}
                  className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-semibold"
                >
                  Agregar a Pendientes de Emitir
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
