export interface OpActualItem {
  item: number;
  producto: string;
  um: string;
  cantidad: number | null;
  notas: string[];
}

export interface OpActualNotaSuelta {
  fila: number;
  celda: string;
  texto: string;
}

export type OpEstadoOperativo =
  | 'En Producción'
  | 'En Pintura'
  | 'Entregada'
  | 'Pendiente Inicio';

export interface OpActualRecord {
  hoja: string;
  numero_op: string;
  anio: number;
  titulo: string;
  cliente: string;
  emision: string;
  trabajo: string;
  pedido: string | null;
  area: string;
  detalle_area: string | null;
  entrega: string | null;
  inicio: string | null;
  items: OpActualItem[];
  notas_sueltas: OpActualNotaSuelta[];
  observaciones: string | null;
  observaciones_extra: string[];
  firmas: string[];
  rotulo: string;
  // Campos enriquecidos de control de piso y tareo
  estadoOperativo?: OpEstadoOperativo;
  hhEstimadas?: number;
  hhRealesImputadas?: number;
  operarioAsignado?: string;
}

export interface OpLibroMeta {
  archivo_origen: string;
  generado: string;
  hojas: string[];
  cantidad_ops: number;
  cantidad_items_total: number;
  numeracion_faltante: string[];
  criterio: string;
  convenciones?: Record<string, string>;
}

export interface OpLibroPayload {
  meta: OpLibroMeta;
  ops: OpActualRecord[];
}

export interface OpLibroSummary {
  totalOps: number;
  totalItems: number;
  totalUnidades: number;
  numeracionFaltante: string[];
  porArea: {
    mallas: number;
    pintura: number;
    corteSoldaduraPintura: number;
  };
  porTrabajo: {
    fabricacion: number;
    pinturaElectrostatica: number;
  };
  conPedidoVinculado: number;
}

const DEFAULT_OPERARIOS_ROTACION = [
  'Jorge Torres (Jefe Planta)',
  'Alexander Mejía (Supervisor)',
  'Carlos Quispe (Soldadura MIG/Punto)',
  'Luis Huamán (Doblado y Mallas)',
  'Miguel Condori (Horno Pintura Celindi)',
  'Pedro Mamani (Corte y Plegado Durma)',
];

export function isPinturaWork(trabajo: string, area: string): boolean {
  const t = (trabajo || '').toUpperCase();
  const a = (area || '').toUpperCase();
  return t.includes('PINTURA') || a === 'PINTURA' || (a.includes('PINTURA') && !a.includes('CORTE'));
}

export function normalizeOpLibroPayload(payload: OpLibroPayload): OpActualRecord[] {
  if (!payload || !Array.isArray(payload.ops)) return [];
  return payload.ops.map((op, idx) => {
    const totalUnits = op.items.reduce((acc, it) => acc + (typeof it.cantidad === 'number' ? it.cantidad : 0), 0);
    const numOp = Number(op.numero_op) || 97 + idx;
    const esPintura = isPinturaWork(op.trabajo, op.area);

    let estadoOperativo: OpEstadoOperativo = 'En Producción';
    if (numOp <= 108) {
      estadoOperativo = 'Entregada';
    } else if (esPintura) {
      estadoOperativo = 'En Pintura';
    } else if (!op.inicio || op.inicio.startsWith('AT ')) {
      estadoOperativo = 'Pendiente Inicio';
    }

    const hhEstimadas = Math.max(4, Math.round((op.items.length * 5.5 + Math.min(totalUnits, 600) * 0.08) * 10) / 10);
    const hhRealesImputadas =
      estadoOperativo === 'Entregada'
        ? Math.round(hhEstimadas * 0.96 * 10) / 10
        : estadoOperativo === 'Pendiente Inicio'
          ? 0
          : Math.round(hhEstimadas * 0.55 * 10) / 10;

    return {
      ...op,
      estadoOperativo: op.estadoOperativo || estadoOperativo,
      hhEstimadas: op.hhEstimadas ?? hhEstimadas,
      hhRealesImputadas: op.hhRealesImputadas ?? hhRealesImputadas,
      operarioAsignado:
        op.operarioAsignado || DEFAULT_OPERARIOS_ROTACION[idx % DEFAULT_OPERARIOS_ROTACION.length],
    };
  });
}

export function summarizeOpLibro(
  ops: OpActualRecord[],
  numeracionFaltante: string[] = ['099', '104']
): OpLibroSummary {
  let totalItems = 0;
  let totalUnidades = 0;
  let mallas = 0;
  let pintura = 0;
  let corteSoldaduraPintura = 0;
  let fabricacion = 0;
  let pinturaElectrostatica = 0;
  let conPedidoVinculado = 0;

  for (const op of ops) {
    totalItems += op.items.length;
    for (const it of op.items) {
      if (typeof it.cantidad === 'number' && !Number.isNaN(it.cantidad)) {
        totalUnidades += it.cantidad;
      }
    }

    const areaUpper = (op.area || '').toUpperCase();
    if (areaUpper.includes('CORTE')) {
      corteSoldaduraPintura += 1;
    } else if (areaUpper.includes('PINTURA') || (op.detalle_area || '').toUpperCase().includes('PINTURA')) {
      pintura += 1;
    } else {
      mallas += 1;
    }

    if ((op.trabajo || '').toUpperCase().includes('PINTURA')) {
      pinturaElectrostatica += 1;
    } else {
      fabricacion += 1;
    }

    if (op.pedido && op.pedido.trim().length > 0) {
      conPedidoVinculado += 1;
    }
  }

  return {
    totalOps: ops.length,
    totalItems,
    totalUnidades,
    numeracionFaltante,
    porArea: {
      mallas,
      pintura,
      corteSoldaduraPintura,
    },
    porTrabajo: {
      fabricacion,
      pinturaElectrostatica,
    },
    conPedidoVinculado,
  };
}

export interface OpFilterCriteria {
  search?: string;
  area?: string;
  trabajo?: string;
  cliente?: string;
  estado?: string;
}

export function filterOpActuales(
  ops: OpActualRecord[],
  criteria: OpFilterCriteria
): OpActualRecord[] {
  const q = (criteria.search || '').trim().toLowerCase();
  const areaFilter = (criteria.area || 'TODAS').toUpperCase();
  const trabajoFilter = (criteria.trabajo || 'TODOS').toUpperCase();
  const clienteFilter = (criteria.cliente || 'TODOS').toUpperCase();
  const estadoFilter = criteria.estado || 'TODOS';

  return ops.filter((op) => {
    if (areaFilter !== 'TODAS') {
      const a = (op.area || '').toUpperCase();
      const da = (op.detalle_area || '').toUpperCase();
      if (areaFilter === 'CORTE_SOLDADURA_PINTURA' && !a.includes('CORTE')) return false;
      if (areaFilter === 'PINTURA' && !a.includes('PINTURA') && !da.includes('PINTURA')) return false;
      if (areaFilter === 'MALLAS' && (a.includes('CORTE') || a.includes('PINTURA') || da.includes('PINTURA'))) {
        return false;
      }
    }

    if (trabajoFilter !== 'TODOS') {
      const t = (op.trabajo || '').toUpperCase();
      if (trabajoFilter === 'PINTURA' && !t.includes('PINTURA')) return false;
      if (trabajoFilter === 'FABRICACION' && t.includes('PINTURA')) return false;
    }

    if (clienteFilter !== 'TODOS') {
      if (!(op.cliente || '').toUpperCase().includes(clienteFilter)) return false;
    }

    if (estadoFilter !== 'TODOS' && op.estadoOperativo !== estadoFilter) {
      return false;
    }

    if (q.length > 0) {
      const itemsText = op.items
        .map((it) => `${it.producto} ${(it.notas || []).join(' ')}`)
        .join(' ');
      const notasText = (op.notas_sueltas || []).map((n) => n.texto).join(' ');
      const hay = `${op.hoja} ${op.numero_op} ${op.titulo} ${op.cliente} ${op.pedido || ''} ${op.area} ${op.detalle_area || ''} ${op.trabajo} ${itemsText} ${notasText}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });
}

export function createNextOpRecord(
  existingOps: OpActualRecord[],
  draft: {
    cliente: string;
    trabajo: 'FABRICACIÓN' | 'PINTURA ELECTROSTÁTICA';
    pedido?: string | null;
    area: string;
    detalle_area?: string | null;
    emision: string;
    inicio?: string | null;
    entrega?: string | null;
    items: OpActualItem[];
    notas_sueltas?: OpActualNotaSuelta[];
    observaciones?: string | null;
  }
): OpActualRecord {
  const maxNum = existingOps.reduce((max, op) => {
    const n = parseInt(op.numero_op, 10);
    return Number.isFinite(n) && n > max ? n : max;
  }, 123);
  const nextNum = maxNum + 1;
  const numStr = String(nextNum).padStart(3, '0');

  return {
    hoja: `OP ${numStr}`,
    numero_op: String(nextNum),
    anio: 2026,
    titulo: `ORDEN DE PRODUCCIÓN N° ${numStr}-2026`,
    cliente: draft.cliente.trim() || 'CLIENTE PLANTA',
    emision: draft.emision || '2026-11-12',
    trabajo: draft.trabajo,
    pedido: draft.pedido?.trim() || null,
    area: draft.area || 'Corte, Soldadura y Pintura',
    detalle_area: draft.detalle_area || null,
    entrega: draft.entrega || null,
    inicio: draft.inicio || draft.emision || '2026-11-12',
    items: draft.items.map((it, idx) => ({
      item: idx + 1,
      producto: it.producto,
      um: it.um || 'UND',
      cantidad: it.cantidad,
      notas: it.notas || [],
    })),
    notas_sueltas: draft.notas_sueltas || [],
    observaciones: draft.observaciones || null,
    observaciones_extra: [],
    firmas: [
      'JORGE TORRES / ALEXANDER MEJÍA',
      'JOSUE CIEZA',
      'Jefe de Producción',
      'Administración',
    ],
    rotulo: 'ORIGINAL · ADMINISTRACIÓN',
    estadoOperativo: draft.trabajo.includes('PINTURA') ? 'En Pintura' : 'En Producción',
    hhEstimadas: Math.max(6, draft.items.length * 6),
    hhRealesImputadas: 0,
    operarioAsignado: 'Jorge Torres (Jefe Planta)',
  };
}
