export type QuotationMode = 'tabla' | 'descriptivo';

export type PaymentConditionKey = 'contado' | 'credito30' | '50_50' | 'personalizado';

export type QuotationCommercialStatus = 'Borrador' | 'Enviada' | 'Aceptada' | 'Rechazada';

export type QuotationEmissionState =
  | 'EN_PROCESO_AGENTE'
  | 'EMITIDA_OK'
  | 'EMITIDA_DIVIDIDA'
  | 'EMITIDA_V2'
  | 'CANCELADA_KILL'
  | 'ERROR_SKILL';

export type GentleShellAgentStatus = 'PROCESANDO' | 'DORMIDO_IDLE' | 'MATADO' | 'ERROR';

export type SkillErrorType = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface SkillErrorContract {
  sistema: 'forjaERP';
  skill: 'skill-forjaERP-EmitirCotizacion-v1';
  tipo: SkillErrorType;
  tipo_nombre:
    | 'DATOS_INVALIDOS'
    | 'CORRELATIVO_AGOTADO'
    | 'PLANTILLA_AUSENTE'
    | 'DEPENDENCIA_FALTANTE'
    | 'SALIDA_BLOQUEADA'
    | 'ERROR_SCRIPT'
    | 'ERROR_DESCONOCIDO';
  mensaje: string;
  detalle: string;
  archivo_entrada: string;
  salida_esperada: string;
  paso: '1' | '2' | '3' | '4' | '5';
  timestamp: string;
}

export interface QuotationLineItem {
  id: string;
  cantidad: number;
  precio: number;
  nombre: string;
  detalle: string[];
  familia?: string;
}

export interface DescriptiveBlockLine {
  id: string;
  t: string;
  b?: boolean;
  u?: boolean;
  c?: 'navy' | 'black';
  i?: number;
}

export interface ForjaQuotationRecord {
  id: string;
  agentUid: string;
  numero: string;
  numeroSolicitado?: string;
  fecha: string;
  lugar: string;
  cliente: {
    clienteId?: number;
    ruc?: string;
    nombre: string;
    direccion?: string;
    atencion?: string;
  };
  concepto: string;
  modo: QuotationMode;
  items: QuotationLineItem[];
  cuerpo: DescriptiveBlockLine[];
  resumen: [string, string][];
  totalDescriptivo: number;
  totalLabel: string;
  forma_pago: PaymentConditionKey;
  texto_pago?: string;
  validez_dias: number;
  mostrar_igv: boolean;
  condiciones_extra: string[];
  cierre: string;
  origen: 'Directa (Sin Costear)' | 'Costeo Estrumetal' | 'Horno Celindi';
  subtotalPEN: number;
  igvPEN: number;
  totalConIgvPEN: number;
  estadoEmision: QuotationEmissionState;
  estadoComercial: QuotationCommercialStatus;
  partesGeneradas: string[];
  advertenciasSkill: string[];
  versionSuffix?: string;
  errorContrato?: SkillErrorContract;
  enviadaAFacturacion?: boolean;
  createdAt: string;
}

export interface GentleShellAgentInstance {
  uid: string;
  pid: number;
  quotationId: string;
  quotationNumero: string;
  clientName: string;
  concepto: string;
  status: GentleShellAgentStatus;
  currentStep: 1 | 2 | 3 | 4 | 5;
  stepLabel: string;
  runCount: number;
  commandLine: string;
  startedAt: string;
  lastActivityAt: string;
  killedAt?: string;
  memoryKb: number;
  errorContract?: SkillErrorContract;
}

export const CONDICIONES_PAGO_TEXTO: Record<Exclude<PaymentConditionKey, 'personalizado'>, string> = {
  contado: 'Forma de Pago: Al contado contra entrega.',
  credito30: 'Forma de Pago: Crédito a 30 días.',
  '50_50': 'Forma de Pago: 50% de adelanto a la firma de la OC y 50% contra entrega.',
};

export const PIE_CORPORATIVO_ESTRUMETAL = {
  razon_social: 'Cía. ESTRUMETAL S.A.C.',
  ruc: '20555485019',
  atencion: 'Lun. a Vie. 8am - 5pm / Sáb. 8am - 1pm',
  direccion1: 'Parque Industrial Parcela II Mz. G2 Lt. 20',
  direccion2: 'Villa El Salvador - Lima',
  web: 'www.estrumetal.com',
  telefono: '(01) 287-3490 / 998-114-205',
  correo: 'ventas@estrumetal.com',
};

const SKILL_ERROR_CATALOG: Record<
  SkillErrorType,
  {
    tipo_nombre: SkillErrorContract['tipo_nombre'];
    mensaje: string;
  }
> = {
  1: {
    tipo_nombre: 'DATOS_INVALIDOS',
    mensaje: 'Datos de la cotización incompletos o mal formados.',
  },
  2: {
    tipo_nombre: 'CORRELATIVO_AGOTADO',
    mensaje: 'Número de cotización en conflicto; revisar correlativos.',
  },
  3: {
    tipo_nombre: 'PLANTILLA_AUSENTE',
    mensaje: 'Plantilla corporativa no encontrada en la instalación.',
  },
  4: {
    tipo_nombre: 'DEPENDENCIA_FALTANTE',
    mensaje: 'Faltan componentes técnicos para generar el PDF.',
  },
  5: {
    tipo_nombre: 'SALIDA_BLOQUEADA',
    mensaje: 'El archivo de salida está bloqueado por otro programa.',
  },
  6: {
    tipo_nombre: 'ERROR_SCRIPT',
    mensaje: 'Error interno al generar la cotización.',
  },
  7: {
    tipo_nombre: 'ERROR_DESCONOCIDO',
    mensaje: 'Error inesperado; se registró el detalle técnico.',
  },
};

export function calculateQuotationTotals(
  modo: QuotationMode,
  items: QuotationLineItem[],
  totalDescriptivo: number,
  mostrarIgv: boolean,
  igvRate: number = 0.18
): { subtotalPEN: number; igvPEN: number; totalConIgvPEN: number } {
  const rawSubtotal =
    modo === 'descriptivo'
      ? Math.max(0, Number(totalDescriptivo) || 0)
      : items.reduce((acc, it) => acc + Math.max(0, it.cantidad) * Math.max(0, it.precio), 0);

  const subtotalPEN = Math.round(rawSubtotal * 100) / 100;
  const igvPEN = mostrarIgv ? Math.round(subtotalPEN * igvRate * 100) / 100 : 0;
  const totalConIgvPEN = Math.round((subtotalPEN + igvPEN) * 100) / 100;

  return { subtotalPEN, igvPEN, totalConIgvPEN };
}

export interface TableGeometryDiagnostic {
  itemCount: number;
  filaH: number;
  detSize: number;
  maxLineasDetalle: number;
  requiresFamilySplit: boolean;
  truncatedItemNames: string[];
  warnings: string[];
}

export function computeTableGeometryAndDetailWarnings(
  items: QuotationLineItem[]
): TableGeometryDiagnostic {
  const n = items.length;
  const TABLA_Y0 = 468.0;
  const TABLA_Y_MAX = 900.0;
  const ENCABEZADO_H = 22.0;
  const disponible = TABLA_Y_MAX - (TABLA_Y0 + ENCABEZADO_H); // 410 pt

  const effectiveN = Math.max(1, Math.min(n, 16));
  const filaH = Math.min(66.0, disponible / effectiveN);
  const detSize = filaH >= 45 ? 7.8 : 7.0;
  const maxLineasDetalle = Math.max(1, Math.floor((filaH - 11.0) / (detSize + 1.8)));
  const requiresFamilySplit = n > 16;

  const truncatedItemNames: string[] = [];
  for (const it of items) {
    const nonEmptyDetails = (it.detalle || []).filter((d) => d.trim().length > 0);
    if (nonEmptyDetails.length > maxLineasDetalle) {
      truncatedItemNames.push(it.nombre || 'Ítem sin nombre');
    }
  }

  const warnings: string[] = [];
  if (n >= 10 && n <= 16) {
    warnings.push(
      `Cotización con ${n} ítems (10+): altura de fila ${filaH.toFixed(1)} pt permite máx. ${maxLineasDetalle} línea(s) de detalle por ítem.`
    );
  }
  if (truncatedItemNames.length > 0) {
    warnings.push(
      `Alerta de recorte silencioso (datos.md §2): ${truncatedItemNames.length} ítem(s) tienen más de ${maxLineasDetalle} línea(s) de detalle y se recortarán en el PDF (${truncatedItemNames.slice(0, 3).join(', ')}).`
    );
  }
  if (requiresFamilySplit) {
    warnings.push(
      `Más de 16 ítems (${n}): la skill aplicará automáticamente el protocolo de división por familia (datos.md §4) en múltiples partes.`
    );
  }

  return {
    itemCount: n,
    filaH: Math.round(filaH * 10) / 10,
    detSize,
    maxLineasDetalle,
    requiresFamilySplit,
    truncatedItemNames,
    warnings,
  };
}

export interface SplitQuotationPart {
  partIndex: number;
  totalParts: number;
  familyLabel: string;
  concepto: string;
  pdfFilename: string;
  items: QuotationLineItem[];
  subtotalPEN: number;
}

export function splitItemsByFamilyForHeadless(
  items: QuotationLineItem[],
  baseConcepto: string,
  numero: string,
  clientName: string
): SplitQuotationPart[] {
  const cleanClient = (clientName || 'Cliente').replace(/[\\/:*?"<>|]/g, '').trim();
  if (items.length <= 16) {
    const subtotalPEN =
      Math.round(items.reduce((acc, i) => acc + i.cantidad * i.precio, 0) * 100) / 100;
    return [
      {
        partIndex: 1,
        totalParts: 1,
        familyLabel: 'General',
        concepto: baseConcepto,
        pdfFilename: `Cotizacion ${numero} - ${cleanClient}.pdf`,
        items,
        subtotalPEN,
      },
    ];
  }

  // Group by family first to keep families coherent as required by datos.md §4
  const familyBuckets = new Map<string, QuotationLineItem[]>();
  for (const item of items) {
    const fam = (item.familia || inferProductFamily(item.nombre)).trim();
    const list = familyBuckets.get(fam) || [];
    list.push(item);
    familyBuckets.set(fam, list);
  }

  const orderedItems: { item: QuotationLineItem; fam: string }[] = [];
  for (const [fam, list] of familyBuckets.entries()) {
    for (const item of list) {
      orderedItems.push({ item, fam });
    }
  }

  const rawChunks: { items: QuotationLineItem[]; families: Set<string> }[] = [];
  for (let i = 0; i < orderedItems.length; i += 16) {
    const slice = orderedItems.slice(i, i + 16);
    rawChunks.push({
      items: slice.map((s) => s.item),
      families: new Set(slice.map((s) => s.fam)),
    });
  }

  const totalParts = rawChunks.length;
  return rawChunks.map((chunk, idx) => {
    const partIndex = idx + 1;
    const subtotalPEN =
      Math.round(chunk.items.reduce((acc, i) => acc + i.cantidad * i.precio, 0) * 100) / 100;
    return {
      partIndex,
      totalParts,
      familyLabel: Array.from(chunk.families).join(' + '),
      concepto: `${baseConcepto} (${partIndex}/${totalParts})`,
      pdfFilename: `Cotizacion ${numero} - ${cleanClient} (${partIndex} de ${totalParts}).pdf`,
      items: chunk.items,
      subtotalPEN,
    };
  });
}

function inferProductFamily(nombre: string): string {
  const up = nombre.toUpperCase();
  if (up.includes('GANCHERA') || up.includes('GANCHO')) return 'Gancheras y Colgado';
  if (up.includes('CANASTILLA') || up.includes('CESTO')) return 'Canastillas Retail';
  if (up.includes('BARANDILLA') || up.includes('DEFENSA')) return 'Barandillas y Defensas';
  if (up.includes('PINTURA') || up.includes('HORNEADA') || up.includes('DECAPADO'))
    return 'Pintura Electrostática';
  if (up.includes('MALLA') || up.includes('JAULA') || up.includes('REJILLA'))
    return 'Mallas y Jaulas';
  return 'Estructuras Metálicas';
}

export function resolveAvailableCorrelativo(
  requestedNumero: string,
  existingNumbers: string[],
  isReemissionOnSameQuote: boolean = false
): {
  finalNumero: string;
  wasChanged: boolean;
  versionSuffix?: string;
  note?: string;
} {
  const cleanReq = (requestedNumero || '241-2026').trim();
  const existingSet = new Set(existingNumbers.map((n) => n.trim().toUpperCase()));

  if (isReemissionOnSameQuote) {
    return {
      finalNumero: cleanReq,
      wasChanged: false,
      versionSuffix: 'v2',
      note: `Reemisión sobre el mismo agente: emitido como "${cleanReq} v2.pdf" para evitar bloqueo de visor (SKILL.md).`,
    };
  }

  if (!existingSet.has(cleanReq.toUpperCase())) {
    return { finalNumero: cleanReq, wasChanged: false };
  }

  const match = cleanReq.match(/^(\d+)-(\d{4})$/);
  const year = match ? match[2] : '2026';
  let seq = match ? Number(match[1]) + 1 : 242;

  while (existingSet.has(`${seq}-${year}`.toUpperCase())) {
    seq++;
  }

  const nextFree = `${seq}-${year}`;
  return {
    finalNumero: nextFree,
    wasChanged: true,
    note: `Correlativo ${cleanReq} ya estaba usado; la skill asignó automáticamente el siguiente libre: ${nextFree}.`,
  };
}

export function buildSkillErrorContract(
  tipo: SkillErrorType,
  detalle: string,
  paso: SkillErrorContract['paso'],
  numero: string,
  clientName: string
): SkillErrorContract {
  const meta = SKILL_ERROR_CATALOG[tipo] || SKILL_ERROR_CATALOG[7];
  const cleanClient = (clientName || 'Cliente').replace(/[\\/:*?"<>|]/g, '').trim();
  const safeNum = (numero || 'sinnumero').trim();
  return {
    sistema: 'forjaERP',
    skill: 'skill-forjaERP-EmitirCotizacion-v1',
    tipo,
    tipo_nombre: meta.tipo_nombre,
    mensaje: meta.mensaje,
    detalle,
    archivo_entrada: `C:/ForjaERP/cotizaciones/tmp/datos_${safeNum}.json`,
    salida_esperada: `C:/ForjaERP/cotizaciones/salida/Cotizacion ${safeNum} - ${cleanClient}.pdf`,
    paso,
    timestamp: new Date().toISOString().slice(0, 19),
  };
}

export function buildCotizadorJsonPayload(quote: ForjaQuotationRecord): Record<string, unknown> {
  const base: Record<string, unknown> = {
    numero: quote.numero,
    fecha: quote.fecha,
    lugar: quote.lugar || 'Villa El Salvador',
    cliente: {
      nombre: quote.cliente.nombre,
      ...(quote.cliente.direccion ? { direccion: quote.cliente.direccion } : {}),
      ...(quote.cliente.atencion ? { atencion: quote.cliente.atencion } : {}),
    },
    concepto: quote.concepto,
    forma_pago: quote.forma_pago === 'personalizado' ? 'contado' : quote.forma_pago,
    ...(quote.forma_pago === 'personalizado' && quote.texto_pago
      ? { texto_pago: quote.texto_pago }
      : {}),
    validez_dias: quote.validez_dias || 15,
    mostrar_igv: quote.mostrar_igv,
    ...(quote.condiciones_extra.length > 0 ? { condiciones_extra: quote.condiciones_extra } : {}),
    ...(quote.cierre ? { cierre: quote.cierre } : {}),
  };

  if (quote.modo === 'descriptivo') {
    base.cuerpo = quote.cuerpo.map((ln) => {
      if (!ln.b && !ln.u && (!ln.c || ln.c === 'black') && !ln.i) {
        return ln.t;
      }
      return {
        t: ln.t,
        ...(ln.b ? { b: true } : {}),
        ...(ln.u ? { u: true } : {}),
        ...(ln.c === 'navy' ? { c: 'navy' } : {}),
        ...(ln.i ? { i: ln.i } : {}),
      };
    });
    if (quote.resumen.length > 0) {
      base.resumen = quote.resumen;
    }
    base.total = quote.subtotalPEN;
    base.total_label = quote.totalLabel || 'IMPORTE TOTAL:';
  } else {
    base.items = quote.items.map((it) => ({
      cantidad: it.cantidad,
      precio: it.precio,
      nombre: it.nombre,
      detalle: it.detalle.filter((d) => d.trim().length > 0),
    }));
  }

  return base;
}

export function buildGentleShellCommand(
  agentUid: string,
  quoteNumero: string,
  clientName: string,
  isReemission: boolean
): string {
  const cleanClient = (clientName || 'Cliente').replace(/"/g, '').trim();
  const suffix = isReemission ? ' v2' : '';
  const resumeFlag = isReemission
    ? `--resume-agent ${agentUid}`
    : `--spawn-agent ${agentUid} --isolated-context`;
  return `gentle-shell run ${resumeFlag} --skill skill-forjaERP-EmitirCotizacion-v1 --cp1252 "datos_${quoteNumero}.json" --out "Cotizacion ${quoteNumero} - ${cleanClient}${suffix}.pdf"`;
}

export function createOrReuseAgentForQuotation(
  existingAgents: GentleShellAgentInstance[],
  quotation: ForjaQuotationRecord,
  isReemission: boolean
): {
  updatedAgents: GentleShellAgentInstance[];
  targetAgent: GentleShellAgentInstance;
} {
  const nowTime = new Date().toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  if (isReemission) {
    const existing = existingAgents.find(
      (a) => a.uid === quotation.agentUid || a.quotationId === quotation.id
    );
    if (existing) {
      const nextRunCount = existing.runCount + 1;
      const updatedAgent: GentleShellAgentInstance = {
        ...existing,
        quotationNumero: quotation.numero,
        clientName: quotation.cliente.nombre,
        concepto: quotation.concepto,
        status: 'PROCESANDO',
        currentStep: 1,
        stepLabel: `Reemisión #${nextRunCount} en el mismo agente (contexto preservado)`,
        runCount: nextRunCount,
        commandLine: buildGentleShellCommand(
          existing.uid,
          quotation.numero,
          quotation.cliente.nombre,
          true
        ),
        lastActivityAt: nowTime,
        killedAt: undefined,
        errorContract: undefined,
      };
      return {
        updatedAgents: existingAgents.map((a) => (a.uid === existing.uid ? updatedAgent : a)),
        targetAgent: updatedAgent,
      };
    }
  }

  // New quotation -> Always spawn a brand-new gentle-shell agent with fresh UID so context never saturates
  const shortHash = Math.random().toString(16).slice(2, 6);
  const cleanNum = quotation.numero.replace(/[^0-9A-Za-z]/g, '').slice(0, 7);
  const newUid = `gs-${cleanNum}-${shortHash}`;
  const newPid = 6100 + existingAgents.length * 37 + Math.floor(Math.random() * 25);

  const newAgent: GentleShellAgentInstance = {
    uid: newUid,
    pid: newPid,
    quotationId: quotation.id,
    quotationNumero: quotation.numero,
    clientName: quotation.cliente.nombre,
    concepto: quotation.concepto,
    status: 'PROCESANDO',
    currentStep: 1,
    stepLabel: 'Paso 1/5: Validando datos y correlativo libre',
    runCount: 1,
    commandLine: buildGentleShellCommand(
      newUid,
      quotation.numero,
      quotation.cliente.nombre,
      false
    ),
    startedAt: nowTime,
    lastActivityAt: nowTime,
    memoryKb: 18420,
  };

  return {
    updatedAgents: [newAgent, ...existingAgents],
    targetAgent: newAgent,
  };
}

export function killAgentByUid(
  agents: GentleShellAgentInstance[],
  quotations: ForjaQuotationRecord[],
  targetUid: string
): {
  agents: GentleShellAgentInstance[];
  quotations: ForjaQuotationRecord[];
  killedAgent?: GentleShellAgentInstance;
} {
  const nowTime = new Date().toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  let killedAgent: GentleShellAgentInstance | undefined;

  const nextAgents = agents.map((a) => {
    if (a.uid !== targetUid) return a;
    killedAgent = {
      ...a,
      status: 'MATADO',
      stepLabel: `Proceso terminado manualmente (kill UID ${a.uid})`,
      lastActivityAt: nowTime,
      killedAt: nowTime,
      memoryKb: 0,
    };
    return killedAgent;
  });

  const nextQuotations = quotations.map((q) => {
    if (q.agentUid !== targetUid) return q;
    if (q.estadoEmision === 'EN_PROCESO_AGENTE') {
      return {
        ...q,
        estadoEmision: 'CANCELADA_KILL' as const,
        advertenciasSkill: [
          ...q.advertenciasSkill,
          `Tarea cancelada: el agente ${targetUid} fue terminado manualmente a las ${nowTime}.`,
        ],
      };
    }
    return q;
  });

  return { agents: nextAgents, quotations: nextQuotations, killedAgent };
}

export function killAllAgents(
  agents: GentleShellAgentInstance[],
  quotations: ForjaQuotationRecord[]
): {
  agents: GentleShellAgentInstance[];
  quotations: ForjaQuotationRecord[];
  killedCount: number;
} {
  const nowTime = new Date().toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  let killedCount = 0;

  const nextAgents = agents.map((a) => {
    if (a.status === 'MATADO') return a;
    killedCount++;
    return {
      ...a,
      status: 'MATADO' as const,
      stepLabel: 'Terminado por comando global (Kill All Agents)',
      lastActivityAt: nowTime,
      killedAt: nowTime,
      memoryKb: 0,
    };
  });

  const nextQuotations = quotations.map((q) => {
    if (q.estadoEmision === 'EN_PROCESO_AGENTE') {
      return {
        ...q,
        estadoEmision: 'CANCELADA_KILL' as const,
        advertenciasSkill: [
          ...q.advertenciasSkill,
          `Tarea abortada por Kill All Agents a las ${nowTime}.`,
        ],
      };
    }
    return q;
  });

  return { agents: nextAgents, quotations: nextQuotations, killedCount };
}

export const INITIAL_FORJA_QUOTATIONS: ForjaQuotationRecord[] = [
  {
    id: 'cot-230-2026',
    agentUid: 'gs-2302026-a41c',
    numero: '230-2026',
    fecha: '2026-10-18',
    lugar: 'Villa El Salvador',
    cliente: {
      clienteId: 1,
      ruc: '20601928371',
      nombre: 'SHOP SMART PERU S.A.C.',
      direccion: 'Av. Los Frutales 450, Ate - Lima',
      atencion: 'Jefatura de Compras y Equipamiento Retail',
    },
    concepto: 'FABRICACION DE CANASTILLAS DE CHECKOUT Y BARANDILLAS GD',
    modo: 'tabla',
    items: [
      {
        id: 'it-230-1',
        cantidad: 150,
        precio: 185.0,
        nombre: 'CANASTILLA DE CHECKOUT DOBLE NIVEL',
        detalle: [
          'Estructura fabricada en alambre brillante de 4 mm y 3 mm con refuerzo perimetral.',
          'Acabado en pintura electrostática al horno color gris texturizado.',
        ],
        familia: 'Canastillas Retail',
      },
      {
        id: 'it-230-2',
        cantidad: 60,
        precio: 235.95,
        nombre: 'BARANDILLA 300 DEFENSA DE GONDOLA',
        detalle: [
          'Tubo estructural y varilla lisa de 6 mm según plano aprobado por Shop Smart.',
        ],
        familia: 'Barandillas y Defensas',
      },
    ],
    cuerpo: [],
    resumen: [],
    totalDescriptivo: 0,
    totalLabel: 'IMPORTE TOTAL:',
    forma_pago: '50_50',
    validez_dias: 15,
    mostrar_igv: true,
    condiciones_extra: [
      'Entrega parcial en 2 lotes según cronograma de tienda.',
      'Documento sustentatorio: Factura Electrónica.',
    ],
    cierre: 'A la espera de su pronta comunicación quedamos a su servicio.',
    origen: 'Costeo Estrumetal',
    subtotalPEN: 41907.0,
    igvPEN: 7543.26,
    totalConIgvPEN: 49450.26,
    estadoEmision: 'EMITIDA_OK',
    estadoComercial: 'Aceptada',
    partesGeneradas: ['Cotizacion 230-2026 - SHOP SMART PERU S.A.C..pdf'],
    advertenciasSkill: [],
    enviadaAFacturacion: true,
    createdAt: '18/10/2026 11:20',
  },
  {
    id: 'cot-239-2026',
    agentUid: 'gs-2392026-b82d',
    numero: '239-2026',
    fecha: '2026-11-05',
    lugar: 'Villa El Salvador',
    cliente: {
      clienteId: 5,
      ruc: '20100025345',
      nombre: 'PRODAC BEKAERT S.A.',
      direccion: 'Av. Néstor Gambetta Km 6.5, Callao',
      atencion: 'Ing. Carlos Mendoza · División Agroindustrial',
    },
    concepto: 'SERVICIO DE FABRICACION DE GANCHERAS GIRATORIAS Y PINTURA ELECTROSTATICA',
    modo: 'tabla',
    items: [
      {
        id: 'it-239-1',
        cantidad: 500,
        precio: 10.5,
        nombre: 'GANCHERA GIRATORIA TIPO PULPO',
        detalle: [
          'Estructura fabricada en alambre de 4 mm y 2 mm con cabezal rotativo.',
          'Pintado al horno electrostático color azul corporativo.',
        ],
        familia: 'Gancheras y Colgado',
      },
      {
        id: 'it-239-2',
        cantidad: 6,
        precio: 480.0,
        nombre: 'SERVICIO DE HORNEADO ELECTROSTATICO EN POLVO (LOTE BASTIDORES)',
        detalle: [
          'Horno estacionario 6.0m x 2.4m x 2.5m con pretratamiento químico Pharus.',
        ],
        familia: 'Pintura Electrostática',
      },
    ],
    cuerpo: [],
    resumen: [],
    totalDescriptivo: 0,
    totalLabel: 'IMPORTE TOTAL:',
    forma_pago: 'credito30',
    validez_dias: 15,
    mostrar_igv: true,
    condiciones_extra: [
      'No incluye traslado de mercadería.',
      'Documento sustentatorio: Factura Electrónica.',
    ],
    cierre: 'A la espera de su pronta comunicación quedamos a su servicio.',
    origen: 'Directa (Sin Costear)',
    subtotalPEN: 8130.0,
    igvPEN: 1463.4,
    totalConIgvPEN: 9593.4,
    estadoEmision: 'EMITIDA_OK',
    estadoComercial: 'Enviada',
    partesGeneradas: ['Cotizacion 239-2026 - PRODAC BEKAERT S.A..pdf'],
    advertenciasSkill: [],
    enviadaAFacturacion: false,
    createdAt: '05/11/2026 16:40',
  },
  {
    id: 'cot-240-2026',
    agentUid: 'gs-2402026-c19f',
    numero: '240-2026',
    fecha: '2026-11-10',
    lugar: 'Villa El Salvador',
    cliente: {
      clienteId: 3,
      ruc: '20518293011',
      nombre: 'MOBILIA INDUSTRIAL S.A.C.',
      direccion: 'Calle Los Talleres 240, Independencia - Lima',
      atencion: 'Área de Proyectos',
    },
    concepto: 'MODULOS METALICOS DE EXHIBICION CON RECUBRIMIENTO EN POLVO',
    modo: 'descriptivo',
    items: [],
    cuerpo: [
      {
        id: 'c-1',
        t: 'ESPECIFICACIÓN TÉCNICA DEL LOTE DE MÓDULOS:',
        b: true,
        u: true,
        c: 'navy',
      },
      {
        id: 'c-2',
        t: 'Fabricación integral de 8 módulos exhibidores en tubo cuadrado de 1" y parrillas en alambre de 4 mm y 6 mm.',
        i: 1,
      },
      {
        id: 'c-3',
        t: 'Incluye desengrase, fosfatizado y aplicación de pintura electrostática en polvo poliéster negro mate.',
        i: 1,
      },
    ],
    resumen: [
      ['Precio x Módulo:', 'S/. 1,650.00'],
      ['Cantidad Total:', '8 Módulos'],
    ],
    totalDescriptivo: 13200.0,
    totalLabel: 'IMPORTE TOTAL (SIN IGV):',
    forma_pago: '50_50',
    validez_dias: 15,
    mostrar_igv: true,
    condiciones_extra: ['No incluye ningún accesorio o suministro que no se detalle en la Cotización.'],
    cierre: 'A la espera de su pronta comunicación quedamos a su servicio.',
    origen: 'Directa (Sin Costear)',
    subtotalPEN: 13200.0,
    igvPEN: 2376.0,
    totalConIgvPEN: 15576.0,
    estadoEmision: 'EMITIDA_V2',
    versionSuffix: 'v2',
    estadoComercial: 'Aceptada',
    partesGeneradas: ['Cotizacion 240-2026 - MOBILIA INDUSTRIAL S.A.C. v2.pdf'],
    advertenciasSkill: [
      'Emitida como v2 en el mismo agente (gs-2402026-c19f) tras ajuste de precio por módulo.',
    ],
    enviadaAFacturacion: false,
    createdAt: '10/11/2026 09:15',
  },
];

export const INITIAL_GENTLE_SHELL_AGENTS: GentleShellAgentInstance[] = [
  {
    uid: 'gs-2402026-c19f',
    pid: 6248,
    quotationId: 'cot-240-2026',
    quotationNumero: '240-2026',
    clientName: 'MOBILIA INDUSTRIAL S.A.C.',
    concepto: 'MODULOS METALICOS DE EXHIBICION CON RECUBRIMIENTO EN POLVO',
    status: 'DORMIDO_IDLE',
    currentStep: 5,
    stepLabel: 'Dormido (Idle) · Listo para reemisión en el mismo contexto (2 ejecuciones)',
    runCount: 2,
    commandLine:
      'gentle-shell run --resume-agent gs-2402026-c19f --skill skill-forjaERP-EmitirCotizacion-v1 --cp1252 "datos_240-2026.json" --out "Cotizacion 240-2026 - MOBILIA INDUSTRIAL S.A.C. v2.pdf"',
    startedAt: '09:15:12',
    lastActivityAt: '09:42:08',
    memoryKb: 14200,
  },
  {
    uid: 'gs-2392026-b82d',
    pid: 6190,
    quotationId: 'cot-239-2026',
    quotationNumero: '239-2026',
    clientName: 'PRODAC BEKAERT S.A.',
    concepto: 'SERVICIO DE FABRICACION DE GANCHERAS GIRATORIAS Y PINTURA ELECTROSTATICA',
    status: 'DORMIDO_IDLE',
    currentStep: 5,
    stepLabel: 'Dormido (Idle) · PDF verificado sin recorte de detalle (1 ejecución)',
    runCount: 1,
    commandLine:
      'gentle-shell run --spawn-agent gs-2392026-b82d --isolated-context --skill skill-forjaERP-EmitirCotizacion-v1 --cp1252 "datos_239-2026.json" --out "Cotizacion 239-2026 - PRODAC BEKAERT S.A..pdf"',
    startedAt: '16:40:05',
    lastActivityAt: '16:40:19',
    memoryKb: 12850,
  },
  {
    uid: 'gs-2302026-a41c',
    pid: 6112,
    quotationId: 'cot-230-2026',
    quotationNumero: '230-2026',
    clientName: 'SHOP SMART PERU S.A.C.',
    concepto: 'FABRICACION DE CANASTILLAS DE CHECKOUT Y BARANDILLAS GD',
    status: 'MATADO',
    currentStep: 5,
    stepLabel: 'Proceso terminado tras pasar a Facturación SUNAT (Contexto liberado)',
    runCount: 1,
    commandLine:
      'gentle-shell run --spawn-agent gs-2302026-a41c --isolated-context --skill skill-forjaERP-EmitirCotizacion-v1 --cp1252 "datos_230-2026.json" --out "Cotizacion 230-2026 - SHOP SMART PERU S.A.C..pdf"',
    startedAt: '11:20:00',
    lastActivityAt: '11:25:30',
    killedAt: '11:25:30',
    memoryKb: 0,
  },
];
