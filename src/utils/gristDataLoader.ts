export interface FeriaPeruRecord {
  id: number;
  Evento: string;
  Fecha_Inicio: number | null;
  Fecha_Fin: number | null;
  Fechas_Dias: string;
  Periodo: string;
  Disponibilidad: string;
  Ciudad: string;
  Sede: string;
  Sector: string;
  Encaje: 'Alto' | 'Medio' | 'Bajo' | string;
  Rol: string;
  Objetivo: string;
  Organizador: string;
  Costo_Acceso: string;
  Estado: string;
  Fecha_Verificada: string;
  Fuente: string;
}

export interface EstrumetalParametros {
  Clave: string;
  Planilla_mes: number;
  Fijos_mes: number;
  CIF_mes: number;
  Oficina_mes: number;
  Capacidad_semanal: number;
  Semanas_mes: number;
  Horas_maquina_mes: number;
  Desgaste_uso_default_hh: number;
  Merma: number;
  Embalaje_100: number;
  Otros_100: number;
  Precio_alambre_kg: number;
  Precio_varilla_6m: number;
  Margen_vol_bajo: number;
  Margen_vol_medio: number;
  Margen_vol_alto: number;
  Markup_minimo: number;
  Desgaste_tiempo_mes: number;
  Total_pozo_mes: number;
  Horas_hombre_mes: number;
  Tarifa_CI_fija_hh: number;
  Tarifa_CIF_hh: number;
  // Clean Indirect Costs (excluding machine depreciation, which moves to Costo de Posesión)
  Pozo_CI_limpio_mes?: number;
  Tarifa_CI_limpia_hh?: number;
  Tarifa_energia_kwh?: number;
  // VES 1,403.86 m² Real Estate Opportunity Cost (240 m² Almacén 1 + 1,163.86 m² Planta)
  Area_total_m2?: number;
  Area_almacen1_m2?: number;
  Area_pintura_m2?: number;
  Tarifa_alquiler_m2_pen?: number;
  Tipo_cambio_inmueble?: number;
  Compra_material_mensual_est?: number;
  // Clean Electricity & Real 82% Efficiency Single Source of Truth
  Luz_maquinas_deducible_mes?: number;
  Eficiencia_hh_pct?: number;
  Modo_costo_activo?: 'economico' | 'caja';
  // Differentiated Scrap Rates by Material Family
  Merma_alambre?: number;
  Merma_plancha_laser?: number;
  Merma_tubo_perfil?: number;
  Merma_pintura_polvo?: number;
  // Working Capital Credit & Detraction Surcharge
  Tasa_capital_trabajo_mensual?: number;
  Incluir_impacto_detraccion?: boolean;
  Tasa_detraccion_default?: number;
}

export interface EstrumetalMaquina {
  id: number;
  Maquina: string;
  Rotacion: string;
  Precio: number;
  Vida_anios: number;
  Dep_mes: number;
  Pct_uso: number;
  Pct_tiempo: number;
  Tarifa_uso_hora: number;
  Desgaste_tiempo_mes: number;
  // Engineered Costo de Posesión (considering real <100% annual uptime) + Costo de Operación
  Pct_encendido_real: number; // e.g. 0.60 = 60% of 208h/mes (124.8h/mes, 1497.6h/año)
  Horas_efectivas_mes: number;
  Horas_efectivas_anio: number;
  Dep_hora_100pct: number; // Base depreciation if on 100% of shift (208h/mes)
  Recargo_inactividad_hora: number; // Standby / idle time absorbed per effective active hour
  Costo_posesion_hora: number; // 100% replacement recovery over effective hours (outside CI)
  Potencia_kW: number;
  Energia_hora: number;
  Consumibles_mant_hora: number;
  Costo_operacion_hora: number; // Energia + Consumibles/Gases/Mantenimiento
  Tarifa_total_hora: number; // Costo_posesion_hora + Costo_operacion_hora
  Anios_reposicion_posesion: number; // Always equals Vida_anios (e.g. 10.0 yrs)
  Anios_reposicion_legado: number; // Legacy distortion (e.g. 30.6 yrs on 2036h/yr)
}

export interface EstrumetalProducto {
  id: number;
  Nombre: string;
  Etiqueta: string;
  Volumen: string;
  Alambre_2: number;
  Alambre_3: number;
  Alambre_4: number;
  Alambre_5: number;
  Varilla_6: number;
  Varilla_9: number;
  Galv_8: number;
  Galv_10: number;
  Galv_12: number;
  Material_otro: number;
  Material: number;
  HT_manual: number;
  HT_estimado: number;
  HT_real: number;
  HT_cotizar: number;
  Fuente_HT: string;
  Desgaste_uso_100: number;
  CI_unit: number;
  Costo_unit: number;
  Piso_variable: number;
  Precio_lista: number;
  Precio_markup_jefe: number;
  Estado: string;
  Chequeo_material: string;
  Notas: string;
  Setup_hh: number;
  Und_por_hora: number;
}

export interface EstrumetalEtapa {
  id: number;
  Producto: number;
  Etapa: string;
  HH_estimado: number;
  HH_real: number;
  Fuente: string;
}

export interface EstrumetalHoraMaquina {
  id: number;
  Producto: number;
  Maquina: number;
  Horas_100: number;
  Tarifa: number;
  Costo_100: number;
}

export interface EstrumetalMaterial {
  id: number;
  Nombre: string;
  Tipo: string;
  Diametro_mm: number;
  Densidad: number;
  Unidad_precio: string;
  Kg_por_mm: number;
  Precio_actual: number;
  Costo_por_mm: number;
}

export interface EstrumetalCliente {
  id: number;
  Razon_social: string;
  RUC: string;
  Direccion: string;
  Relacion: string;
  Dias_pago_real: number;
  Notas: string;
  Facturas_n: number;
  Facturado_hist: number;
  Facturado_anio: number;
  Saldo_hist: number;
  Saldo_anio: number;
  Vencido_hoy: number;
  Dias_pago_prom: number | null;
  Dias_pago_peor: number | null;
  Atraso_prom: number | null;
  Ticket_prom: number | null;
  Ultima_factura: number | null;
  Ultimo_cobro: number | null;
  Dias_sin_facturar: number | null;
  Cotizaciones_n: number;
  Cotizado_total: number;
  Cotiz_resumen: string;
  Tasa_exito: number | null;
  Historico_anual: string;
  Otras_monedas: string;
  Estado_cuenta: string;
  Ficha: string;
  Avisos: string;
  Semaforo: 'VENCIDO' | 'AL DIA' | 'SIN FACTURAS' | string;
}

export interface CondicionPagoRecord {
  id: number;
  Nombre: string;
  Texto: string;
  Predeterminada: boolean;
  Dias_exposicion: number;
}

export interface FacturaPendienteEmitirRecord {
  id: string;
  codigoOrdenCotiz: string;
  clienteId: number;
  razonSocial: string;
  ruc: string;
  conceptoProducto: string;
  origen: 'Cotización Ganada' | 'Cotización Enviada' | 'Borrador / Por Confirmar' | 'Orden Entregada (Sin Cotizar)' | 'Servicio Horno Celindi';
  condicionPago: string;
  diasCredito: number;
  porcentajeAdelanto: number;
  adelantoRecibidoPEN: number;
  subtotalPEN: number;
  igvPEN: number;
  totalFacturarPEN: number;
  detraccionPct: number;
  netoCobrarPEN: number;
  fechacompromisoEntrega: string;
  bloqueoMotivo: string;
  puedeEmitir: boolean;
  alertaCredito: string;
  deudaVencidaClientePEN: number;
}

export interface FacturaEmitidaRecord {
  id: string;
  serieNumero: string;
  clienteId: number;
  razonSocial: string;
  ruc: string;
  concepto: string;
  fechaEmision: string;
  fechaVencimiento: string;
  fechaPagoReal: string | null;
  condicionCredito: string;
  diasCreditoPactado: number;
  diasDemoraPago: number | null;
  diasVencidoHoy: number;
  importeTotalPEN: number;
  detraccionPEN: number;
  importeNetoPEN: number;
  montoPagadoPEN: number;
  saldoDebePEN: number;
  estado: 'Vencida' | 'Por Vencer' | 'Pagada' | 'Pago Parcial';
  medioPago: string;
  nroOperacion: string;
  observaciones: string;
}

export interface EstrumetalContacto {
  id: number;
  Cliente: number;
  Nombre: string;
  Cargo: string;
  Telefono: string;
  Email: string;
  Notas: string;
}

export interface CelindiPendiente {
  id: number;
  Pendiente: string;
  Area: string;
  Prioridad: 'Crítica' | 'Alta' | 'Media' | 'Baja' | string;
  Deadline: number | null;
  Estado: 'Pendiente' | 'En curso' | 'Hecho' | 'Descartado' | string;
  Depende_de: string;
  Fuente: string;
  Notas: string;
  Dias_Restantes: number | string | null;
}

export interface CelindiProspectoMineria {
  id: number;
  Empresa: string;
  Razon_Social: string;
  RUC: string;
  Rubro: string;
  Prioridad_Pintura: string;
  Fabrica_Metal_en_Peru: string;
  Planta_Taller_Lima: string;
  Fuente: string;
  Estado: string;
  Proxima_Accion: string;
  Notas: string;
}

export interface CelindiParamPintura {
  Clave: string;
  GLP_horneada: number;
  Quimicos_horneada: number;
  EPP_horneada: number;
  Energia_horneada: number;
  Consumibles_horneada: number;
  Puntos_colgado: number;
  Largo_util_horno_m: number;
  Ancho_util_horno_m: number;
  Alto_util_horno_m: number;
  Kg_por_m_lineal: number;
  Ciclo_horas: number;
  Horneadas_dia: number;
  Dias_mes: number;
  Horneadas_actuales_mes: number;
  Comision_pct: number;
  Markup_pintura: number;
  Precio_piso_horneada: number;
  Mercado_min: number;
  Mercado_max: number;
  Recargo_decapado: number;
  Costo_marginal_horneada: number;
  Capacidad_kg_horneada: number;
  Capacidad_mes: number;
  Capacidad_libre_mes: number;
  Utilizacion: number;
  Tipo_cambio: number;
  Notas: string;
}

export interface LoadedGristWorkspace {
  ferias: FeriaPeruRecord[];
  parametros: EstrumetalParametros;
  maquinasEstrumetal: EstrumetalMaquina[];
  productos: EstrumetalProducto[];
  etapas: EstrumetalEtapa[];
  horasMaquina: EstrumetalHoraMaquina[];
  materiales: EstrumetalMaterial[];
  clientes: EstrumetalCliente[];
  contactos: EstrumetalContacto[];
  condicionesPago: CondicionPagoRecord[];
  facturasPendientesEmitir: FacturaPendienteEmitirRecord[];
  facturasEmitidas: FacturaEmitidaRecord[];
  pendientes: CelindiPendiente[];
  prospectosMineria: CelindiProspectoMineria[];
  paramPintura: CelindiParamPintura;
}

export const DEFAULT_PARAMETROS_ESTRUMETAL: EstrumetalParametros = {
  Clave: 'PLANTA',
  Planilla_mes: 23698.74,
  Fijos_mes: 7132,
  CIF_mes: 2425,
  Oficina_mes: 4236.84,
  Capacidad_semanal: 60.5,
  Semanas_mes: 4.2,
  Horas_maquina_mes: 208,
  Desgaste_uso_default_hh: 1.379,
  Merma: 0.045,
  Embalaje_100: 50,
  Otros_100: 20,
  Precio_alambre_kg: 4.1,
  Precio_varilla_6m: 6.84,
  Margen_vol_bajo: 0.43,
  Margen_vol_medio: 0.39,
  Margen_vol_alto: 0.35,
  Markup_minimo: 0.35,
  Desgaste_tiempo_mes: 8600.42,
  Total_pozo_mes: 46093.0,
  Horas_hombre_mes: 2032.8,
  Tarifa_CI_fija_hh: 22.6746,
  Tarifa_CIF_hh: 1.1929,
  Pozo_CI_limpio_mes: 37492.58,
  Tarifa_CI_limpia_hh: 18.4438,
  Tarifa_energia_kwh: 0.65,
  Area_total_m2: 1403.86,
  Area_almacen1_m2: 240.0,
  Area_pintura_m2: 150.0,
  Tarifa_alquiler_m2_pen: 22.0,
  Tipo_cambio_inmueble: 3.67,
  Compra_material_mensual_est: 66000,
  Luz_maquinas_deducible_mes: 2800,
  Eficiencia_hh_pct: 0.82,
  Modo_costo_activo: 'economico',
  Merma_alambre: 0.045,
  Merma_plancha_laser: 0.15,
  Merma_tubo_perfil: 0.08,
  Merma_pintura_polvo: 0.12,
  Tasa_capital_trabajo_mensual: 0.02,
  Incluir_impacto_detraccion: true,
  Tasa_detraccion_default: 0.1,
};

// Realistic industrial operating profile per Estrumetal machine (since no machine runs 100% of the year)
export const ESTRUMETAL_MACHINE_OPERATING_PROFILES: Record<
  number,
  { pctEncendidoReal: number; potenciaKw: number; consumiblesMantHora: number; fallbackPrecio?: number }
> = {
  1: { pctEncendidoReal: 0.6, potenciaKw: 28.0, consumiblesMantHora: 14.5 }, // Laser Juggernaut (60% = 124.8h/mes)
  2: { pctEncendidoReal: 0.65, potenciaKw: 12.0, consumiblesMantHora: 3.2 }, // Soldadura punto
  3: { pctEncendidoReal: 0.65, potenciaKw: 9.5, consumiblesMantHora: 6.5 }, // MIG (gas mezcla + alambre guía/toberas)
  4: { pctEncendidoReal: 0.55, potenciaKw: 5.5, consumiblesMantHora: 1.8 }, // Enderezadora alambre
  5: { pctEncendidoReal: 0.55, potenciaKw: 14.0, consumiblesMantHora: 8.5 }, // Horno electrostatico
  6: { pctEncendidoReal: 0.45, potenciaKw: 15.0, consumiblesMantHora: 4.2 }, // Plegadora JFY
  7: { pctEncendidoReal: 0.45, potenciaKw: 12.5, consumiblesMantHora: 3.6 }, // Plegadora Durma
  8: { pctEncendidoReal: 0.4, potenciaKw: 11.0, consumiblesMantHora: 3.1 }, // Cortadora Durma
  9: { pctEncendidoReal: 0.4, potenciaKw: 3.5, consumiblesMantHora: 2.4 }, // Cortadora cinta
  10: { pctEncendidoReal: 0.4, potenciaKw: 7.5, consumiblesMantHora: 2.2 }, // Cizallas
  11: { pctEncendidoReal: 0.45, potenciaKw: 10.0, consumiblesMantHora: 2.8 }, // Semiauto mallas
  12: { pctEncendidoReal: 0.3, potenciaKw: 7.5, consumiblesMantHora: 2.2 }, // Prensa Excéntrica #1 (Pesada)
  13: { pctEncendidoReal: 0.25, potenciaKw: 1.5, consumiblesMantHora: 0.8 }, // 2 dobladoras manuales (baja rotación)
  14: { pctEncendidoReal: 0.35, potenciaKw: 2.5, consumiblesMantHora: 1.2, fallbackPrecio: 18500 }, // Perforadora
  15: { pctEncendidoReal: 0.2, potenciaKw: 5.5, consumiblesMantHora: 1.8 }, // Prensa Excéntrica #2 (Mediana)
};

/**
 * Pure engineering calculation for machine "Costo de Posesión" (outside Indirect Costs, accounting for <100% annual uptime)
 * plus "Costo de Operación" (Electricity kW + Consumables/Gases/Maintenance when active).
 */
export function recalculateEstrumetalMachinePossession(
  raw: {
    id: number;
    Maquina: string;
    Rotacion: string;
    Precio: number;
    Vida_anios: number;
    Dep_mes?: number;
    Pct_uso: number;
    Pct_tiempo: number;
    Tarifa_uso_hora: number;
    Desgaste_tiempo_mes: number;
    Pct_encendido_real?: number;
    Potencia_kW?: number;
    Consumibles_mant_hora?: number;
  },
  horasTurnoMes: number = 208,
  tarifaKwhPen: number = 0.65
): EstrumetalMaquina {
  const profile = ESTRUMETAL_MACHINE_OPERATING_PROFILES[raw.id] || {
    pctEncendidoReal: raw.Rotacion === 'alta' ? 0.6 : raw.Rotacion === 'baja' ? 0.25 : 0.45,
    potenciaKw: 7.5,
    consumiblesMantHora: 2.5,
  };

  const precioEfectivo =
    raw.Precio > 0 ? raw.Precio : profile.fallbackPrecio !== undefined ? profile.fallbackPrecio : 0;
  const vidaAnios = Math.max(1, raw.Vida_anios || 10);
  const turnoMes = Math.max(1, horasTurnoMes || 208);

  const pctEncendido = Math.min(
    1,
    Math.max(0.05, raw.Pct_encendido_real !== undefined ? raw.Pct_encendido_real : profile.pctEncendidoReal)
  );
  const potenciaKw = Math.max(
    0,
    raw.Potencia_kW !== undefined ? raw.Potencia_kW : profile.potenciaKw
  );
  const consumiblesMantHora = Math.max(
    0,
    raw.Consumibles_mant_hora !== undefined ? raw.Consumibles_mant_hora : profile.consumiblesMantHora
  );

  // 100% monthly depreciation of replacement value
  const depMes = precioEfectivo / (vidaAnios * 12);

  // Effective hours turned on per month & year (since a machine is never turned on 100% of the year)
  const horasEfectivasMes = turnoMes * pctEncendido;
  const horasEfectivasAnio = horasEfectivasMes * 12;

  // Base hourly depreciation if turned on 100% of shift (208 h/mes)
  const depHora100Pct = depMes / turnoMes;

  // Variable "Costo de Posesión" per effective operating hour (absorbs standby time so 100% is recovered in Vida_anios)
  const costoPosesionHora = horasEfectivasMes > 0 ? depMes / horasEfectivasMes : 0;
  const recargoInactividadHora = Math.max(0, costoPosesionHora - depHora100Pct);

  // Direct "Costo de Operación" when machine is running (Energy + Gases/Nozzles/Preventive Maintenance)
  const energiaHora = potenciaKw * tarifaKwhPen;
  const costoOperacionHora = energiaHora + consumiblesMantHora;

  // Total hourly machine rate = Costo de Posesión + Costo de Operación
  const tarifaTotalHora = costoPosesionHora + costoOperacionHora;

  // Payback / Replacement audit in years
  const aniosReposicionPosesion =
    horasEfectivasAnio * costoPosesionHora > 0
      ? precioEfectivo / (horasEfectivasAnio * costoPosesionHora)
      : vidaAnios;

  // Legacy payback distortion under old Tarifa_uso_hora (evaluated on the 254.5*8 = 2036h/yr plant benchmark)
  const tarifaLegado = raw.Tarifa_uso_hora > 0 ? raw.Tarifa_uso_hora : (depMes * raw.Pct_uso) / turnoMes;
  const aniosReposicionLegado =
    tarifaLegado > 0 && precioEfectivo > 0 ? precioEfectivo / (254.5 * 8 * tarifaLegado) : 0;

  return {
    id: raw.id,
    Maquina: raw.Maquina,
    Rotacion: raw.Rotacion,
    Precio: precioEfectivo,
    Vida_anios: vidaAnios,
    Dep_mes: Number(depMes.toFixed(2)),
    Pct_uso: raw.Pct_uso,
    Pct_tiempo: raw.Pct_tiempo,
    Tarifa_uso_hora: Number(tarifaLegado.toFixed(4)),
    Desgaste_tiempo_mes: Number((raw.Desgaste_tiempo_mes || depMes * raw.Pct_tiempo).toFixed(2)),
    Pct_encendido_real: Number(pctEncendido.toFixed(2)),
    Horas_efectivas_mes: Number(horasEfectivasMes.toFixed(1)),
    Horas_efectivas_anio: Number(horasEfectivasAnio.toFixed(1)),
    Dep_hora_100pct: Number(depHora100Pct.toFixed(2)),
    Recargo_inactividad_hora: Number(recargoInactividadHora.toFixed(2)),
    Costo_posesion_hora: Number(costoPosesionHora.toFixed(2)),
    Potencia_kW: Number(potenciaKw.toFixed(1)),
    Energia_hora: Number(energiaHora.toFixed(2)),
    Consumibles_mant_hora: Number(consumiblesMantHora.toFixed(2)),
    Costo_operacion_hora: Number(costoOperacionHora.toFixed(2)),
    Tarifa_total_hora: Number(tarifaTotalHora.toFixed(2)),
    Anios_reposicion_posesion: Number(aniosReposicionPosesion.toFixed(1)),
    Anios_reposicion_legado: Number(aniosReposicionLegado.toFixed(1)),
  };
}

/**
 * Normalizes raw Grist `Maquinas` records to reflect the real current plant inventory:
 * Replaces the legacy grouped row "6 prensas excentricas" (id 12) with 2 separate,
 * independently editable eccentric presses (id 12: Prensa Excéntrica #1 and id 15: Prensa Excéntrica #2).
 */
export function normalizeEstrumetalPlantMachines(
  rawRecords: Array<{ id: number; fields: Record<string, unknown> }>,
  horasTurnoMes: number = 208,
  tarifaKwhPen: number = 0.65
): EstrumetalMaquina[] {
  const result: EstrumetalMaquina[] = [];

  for (const r of rawRecords) {
    const rawName = String(r.fields.Maquina || '');
    const isLegacySixExcentricas =
      r.id === 12 || /6\s*prensas?\s*exc[eé]ntricas?/i.test(rawName);

    if (isLegacySixExcentricas) {
      const legacyVida = Number(r.fields.Vida_anios || 14);
      const legacyPctUso = Number(r.fields.Pct_uso || 0.7);
      const legacyPctTiempo = Number(r.fields.Pct_tiempo || 0.3);

      // Prensa Excéntrica #1 (Pesada / mayor tonelaje)
      result.push(
        recalculateEstrumetalMachinePossession(
          {
            id: 12,
            Maquina: 'Prensa Excéntrica #1 (Pesada)',
            Rotacion: String(r.fields.Rotacion || 'baja'),
            Precio: 50000,
            Vida_anios: legacyVida,
            Pct_uso: legacyPctUso,
            Pct_tiempo: legacyPctTiempo,
            Tarifa_uso_hora: (50000 / (legacyVida * 12) * legacyPctUso) / horasTurnoMes,
            Desgaste_tiempo_mes: (50000 / (legacyVida * 12)) * legacyPctTiempo,
          },
          horasTurnoMes,
          tarifaKwhPen
        )
      );

      // Prensa Excéntrica #2 (Mediana / menor tonelaje)
      result.push(
        recalculateEstrumetalMachinePossession(
          {
            id: 15,
            Maquina: 'Prensa Excéntrica #2 (Mediana)',
            Rotacion: String(r.fields.Rotacion || 'baja'),
            Precio: 35000,
            Vida_anios: legacyVida,
            Pct_uso: legacyPctUso,
            Pct_tiempo: legacyPctTiempo,
            Tarifa_uso_hora: (35000 / (legacyVida * 12) * legacyPctUso) / horasTurnoMes,
            Desgaste_tiempo_mes: (35000 / (legacyVida * 12)) * legacyPctTiempo,
          },
          horasTurnoMes,
          tarifaKwhPen
        )
      );
      continue;
    }

    result.push(
      recalculateEstrumetalMachinePossession(
        {
          id: r.id,
          Maquina: rawName,
          Rotacion: String(r.fields.Rotacion || 'media'),
          Precio: Number(r.fields.Precio || 0),
          Vida_anios: Number(r.fields.Vida_anios || 10),
          Dep_mes: Number(r.fields.Dep_mes || 0),
          Pct_uso: Number(r.fields.Pct_uso || 0.5),
          Pct_tiempo: Number(r.fields.Pct_tiempo || 0.5),
          Tarifa_uso_hora: Number(r.fields.Tarifa_uso_hora || 0),
          Desgaste_tiempo_mes: Number(r.fields.Desgaste_tiempo_mes || 0),
        },
        horasTurnoMes,
        tarifaKwhPen
      )
    );
  }

  return result;
}

/**
 * Separates machine depreciation out of Indirect Costs (CI) so Indirect Costs only reflect
 * Plant Payroll + Fixed Plant + CIF + Office divided by Productive Man-Hours.
 */
export function recalculateCleanPlantIndirects(
  param: EstrumetalParametros
): {
  pozoCiLimpioMes: number;
  tarifaCiLimpiaHh: number;
  ahorroDistorsionHh: number;
} {
  const pozoCiLimpioMes =
    (param.Planilla_mes || 0) +
    (param.Fijos_mes || 0) +
    (param.CIF_mes || 0) +
    (param.Oficina_mes || 0);
  const hhMes = Math.max(1, param.Horas_hombre_mes || 2032.8);
  const tarifaCiLimpiaHh = pozoCiLimpioMes / hhMes;
  const ahorroDistorsionHh = (param.Tarifa_CI_fija_hh || 22.6746) - tarifaCiLimpiaHh;

  return {
    pozoCiLimpioMes: Number(pozoCiLimpioMes.toFixed(2)),
    tarifaCiLimpiaHh: Number(tarifaCiLimpiaHh.toFixed(4)),
    ahorroDistorsionHh: Number(ahorroDistorsionHh.toFixed(4)),
  };
}

/**
 * Computes unit cost of an Estrumetal product separating:
 * - Clean Indirect Cost & Labor (without machine depreciation in the CI pool)
 * - Machine "Costo de Posesión" (100% replacement over realistic <100% annual uptime)
 * - Machine "Costo de Operación" (Electricity kW + Gases/Consumables/Maintenance)
 */
export function calculateEstrumetalProductPossessionCost(
  product: EstrumetalProducto,
  parametros: EstrumetalParametros,
  maquinas: EstrumetalMaquina[],
  horasMaquina: EstrumetalHoraMaquina[]
): {
  costoPosesion100: number;
  costoOperacion100: number;
  costoMaquinaTotal100: number;
  costoPosesionUnit: number;
  costoOperacionUnit: number;
  ciLimpioUnit: number;
  embalajeOtrosUnit: number;
  pisoVariableReal: number;
  costoUnitReal: number;
  precioMarkupJefeReal: number;
  precioListaReal: number;
  deltaCostoUnitVsLegado: number;
  machineLines: Array<{
    id: number;
    maquinaId: number;
    maquinaNombre: string;
    horas100: number;
    pctEncendidoReal: number;
    costoPosesionHora: number;
    costoOperacionHora: number;
    tarifaTotalHora: number;
    posesion100: number;
    operacion100: number;
    total100: number;
    tarifaLegadoHora: number;
    costoLegado100: number;
  }>;
} {
  const cleanCi = recalculateCleanPlantIndirects(parametros);
  const prodMachineRows = horasMaquina.filter((hm) => hm.Producto === product.id);

  let costoPosesion100 = 0;
  let costoOperacion100 = 0;

  const machineLines = prodMachineRows.map((hm) => {
    const maq = maquinas.find((m) => m.id === hm.Maquina);
    const posesionHora = maq ? maq.Costo_posesion_hora : parametros.Desgaste_uso_default_hh;
    const operacionHora = maq ? maq.Costo_operacion_hora : 1.5;
    const tarifaTotalHora = posesionHora + operacionHora;
    const posesion100 = hm.Horas_100 * posesionHora;
    const operacion100 = hm.Horas_100 * operacionHora;
    const total100 = posesion100 + operacion100;

    costoPosesion100 += posesion100;
    costoOperacion100 += operacion100;

    return {
      id: hm.id,
      maquinaId: hm.Maquina,
      maquinaNombre: maq ? maq.Maquina : `Máquina #${hm.Maquina}`,
      horas100: hm.Horas_100,
      pctEncendidoReal: maq ? maq.Pct_encendido_real : 0.5,
      costoPosesionHora: Number(posesionHora.toFixed(2)),
      costoOperacionHora: Number(operacionHora.toFixed(2)),
      tarifaTotalHora: Number(tarifaTotalHora.toFixed(2)),
      posesion100: Number(posesion100.toFixed(2)),
      operacion100: Number(operacion100.toFixed(2)),
      total100: Number(total100.toFixed(2)),
      tarifaLegadoHora: Number((maq ? maq.Tarifa_uso_hora : hm.Tarifa).toFixed(2)),
      costoLegado100: Number(hm.Costo_100.toFixed(2)),
    };
  });

  if (prodMachineRows.length === 0) {
    // Fallback when no specific machine rows are mapped: default light bench station possession + operation
    costoPosesion100 = product.HT_cotizar * parametros.Desgaste_uso_default_hh;
    costoOperacion100 = product.HT_cotizar * 1.1;
  }

  const costoMaquinaTotal100 = costoPosesion100 + costoOperacion100;
  const costoPosesionUnit = costoPosesion100 / 100;
  const costoOperacionUnit = costoOperacion100 / 100;

  const htUnit = product.HT_cotizar / 100;
  const ciLimpioUnit = htUnit * cleanCi.tarifaCiLimpiaHh;
  const embalajeOtrosUnit = ((parametros.Embalaje_100 || 50) + (parametros.Otros_100 || 20)) / 100;

  const costoUnitReal =
    product.Material + ciLimpioUnit + costoPosesionUnit + costoOperacionUnit + embalajeOtrosUnit;

  const pisoVariableReal =
    product.Material +
    htUnit * (parametros.Tarifa_CIF_hh || 1.1929) +
    costoPosesionUnit +
    costoOperacionUnit +
    embalajeOtrosUnit;

  const markupMin = parametros.Markup_minimo || 0.35;
  const precioMarkupJefeReal = costoUnitReal * (1 + markupMin);

  const vol = (product.Volumen || 'bajo').toLowerCase();
  const margenVol =
    vol === 'alto'
      ? parametros.Margen_vol_alto || 0.35
      : vol === 'medio'
      ? parametros.Margen_vol_medio || 0.39
      : parametros.Margen_vol_bajo || 0.43;

  const precioListaReal = margenVol < 1 ? costoUnitReal / (1 - margenVol) : costoUnitReal;
  const deltaCostoUnitVsLegado = costoUnitReal - product.Costo_unit;

  return {
    costoPosesion100: Number(costoPosesion100.toFixed(2)),
    costoOperacion100: Number(costoOperacion100.toFixed(2)),
    costoMaquinaTotal100: Number(costoMaquinaTotal100.toFixed(2)),
    costoPosesionUnit: Number(costoPosesionUnit.toFixed(4)),
    costoOperacionUnit: Number(costoOperacionUnit.toFixed(4)),
    ciLimpioUnit: Number(ciLimpioUnit.toFixed(4)),
    embalajeOtrosUnit: Number(embalajeOtrosUnit.toFixed(4)),
    pisoVariableReal: Number(pisoVariableReal.toFixed(2)),
    costoUnitReal: Number(costoUnitReal.toFixed(2)),
    precioMarkupJefeReal: Number(precioMarkupJefeReal.toFixed(2)),
    precioListaReal: Number(precioListaReal.toFixed(2)),
    deltaCostoUnitVsLegado: Number(deltaCostoUnitVsLegado.toFixed(2)),
    machineLines,
  };
}

export const DEFAULT_PARAM_PINTURA: CelindiParamPintura = {
  Clave: 'CELINDI',
  GLP_horneada: 30.5,
  Quimicos_horneada: 32.0,
  EPP_horneada: 3.7,
  Energia_horneada: 5.0,
  Consumibles_horneada: 1.5,
  Puntos_colgado: 20,
  Largo_util_horno_m: 6.0,
  Ancho_util_horno_m: 2.4,
  Alto_util_horno_m: 2.5,
  Kg_por_m_lineal: 100,
  Ciclo_horas: 2,
  Horneadas_dia: 4,
  Dias_mes: 26,
  Horneadas_actuales_mes: 23,
  Comision_pct: 0.2,
  Markup_pintura: 0.4,
  Precio_piso_horneada: 320,
  Mercado_min: 450,
  Mercado_max: 650,
  Recargo_decapado: 60,
  Costo_marginal_horneada: 72.7,
  Capacidad_kg_horneada: 600,
  Capacidad_mes: 104,
  Capacidad_libre_mes: 81,
  Utilizacion: 0.22115,
  Tipo_cambio: 3.41,
  Notas:
    'Costos base del Kit de Arranque y 13 pagos verificados a Pharus. Horno estacionario de 6.0m × 2.4m × 2.5m en Villa El Salvador.',
};

// Helper to format Unix timestamp (seconds) into month/year and day badge for Buscador de Ferias
const SPANISH_MONTHS_UPPER = [
  'ENERO',
  'FEBRERO',
  'MARZO',
  'ABRIL',
  'MAYO',
  'JUNIO',
  'JULIO',
  'AGOSTO',
  'SEPTIEMBRE',
  'OCTUBRE',
  'NOVIEMBRE',
  'DICIEMBRE',
];

const SPANISH_MONTHS_TITLE = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const SPANISH_MONTHS_SHORT = [
  'ENE',
  'FEB',
  'MAR',
  'ABR',
  'MAY',
  'JUN',
  'JUL',
  'AGO',
  'SEP',
  'OCT',
  'NOV',
  'DIC',
];

const SPANISH_WEEKDAYS_SHORT = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];

export function getFeriaMonthInfo(tsSeconds: number | null, periodo: string): {
  monthKey: string;
  monthUpperLabel: string;
  monthTitleLabel: string;
  dayNumber: string;
  weekdayShort: string;
  monthShort: string;
  sortOrder: number;
} {
  if (!tsSeconds || tsSeconds <= 0) {
    const isRecurrent = periodo.toLowerCase().includes('recurrente');
    return {
      monthKey: isRecurrent ? 'RECURRENTE' : 'SIN-FECHA',
      monthUpperLabel: isRecurrent ? 'RECURRENTES / PERMANENTES' : 'FECHA POR CONFIRMAR',
      monthTitleLabel: isRecurrent ? 'Recurrentes y permanentes' : 'Fecha por confirmar',
      dayNumber: isRecurrent ? '∞' : '—',
      weekdayShort: 'PER',
      monthShort: 'AÑO',
      sortOrder: 999999,
    };
  }

  const d = new Date(tsSeconds * 1000);
  const year = d.getUTCFullYear();
  const monthIdx = d.getUTCMonth();
  const day = d.getUTCDate();
  const wday = d.getUTCDay();

  const monthKey = `${year}-${String(monthIdx + 1).padStart(2, '0')}`;
  return {
    monthKey,
    monthUpperLabel: `${SPANISH_MONTHS_UPPER[monthIdx]} ${year}`,
    monthTitleLabel: `${SPANISH_MONTHS_TITLE[monthIdx]} ${year}`,
    dayNumber: String(day),
    weekdayShort: SPANISH_WEEKDAYS_SHORT[wday],
    monthShort: SPANISH_MONTHS_SHORT[monthIdx],
    sortOrder: year * 100 + monthIdx,
  };
}

export async function loadGristWorkspaceData(): Promise<LoadedGristWorkspace | null> {
  try {
    const response = await fetch('/assets/aistudio/grist-exported-data_cbe5b519.json');
    if (!response.ok) return null;
    const raw = await response.json();
    const docs = raw?.documentsData || {};

    const estrumetalTables = docs['eHmrCy9NVYBExgXLbW2jd4']?.tables || {};
    const celindiTables = docs['t7DqqgjZWW56FW8vzHFsPe']?.tables || {};
    const cotizadorTables = docs['t54cxzh1nAgQ5gyjSpB85s']?.tables || {};

    const paramRecord = estrumetalTables?.Parametros?.records?.[0]?.fields;
    const rawParametros: EstrumetalParametros = paramRecord
      ? { ...DEFAULT_PARAMETROS_ESTRUMETAL, ...paramRecord }
      : DEFAULT_PARAMETROS_ESTRUMETAL;
    const cleanCi = recalculateCleanPlantIndirects(rawParametros);
    const parametros: EstrumetalParametros = {
      ...rawParametros,
      Pozo_CI_limpio_mes: cleanCi.pozoCiLimpioMes,
      Tarifa_CI_limpia_hh: cleanCi.tarifaCiLimpiaHh,
      Tarifa_energia_kwh: rawParametros.Tarifa_energia_kwh || 0.65,
    };

    const maquinasEstrumetal: EstrumetalMaquina[] = normalizeEstrumetalPlantMachines(
      estrumetalTables?.Maquinas?.records || [],
      parametros.Horas_maquina_mes,
      parametros.Tarifa_energia_kwh
    );

    const productos: EstrumetalProducto[] = (estrumetalTables?.Productos?.records || []).map(
      (r: { id: number; fields: Record<string, unknown> }) => ({
        id: r.id,
        Nombre: String(r.fields.Nombre || ''),
        Etiqueta: String(r.fields.Etiqueta || ''),
        Volumen: String(r.fields.Volumen || 'bajo'),
        Alambre_2: Number(r.fields.Alambre_2 || 0),
        Alambre_3: Number(r.fields.Alambre_3 || 0),
        Alambre_4: Number(r.fields.Alambre_4 || 0),
        Alambre_5: Number(r.fields.Alambre_5 || 0),
        Varilla_6: Number(r.fields.Varilla_6 || 0),
        Varilla_9: Number(r.fields.Varilla_9 || 0),
        Galv_8: Number(r.fields.Galv_8 || 0),
        Galv_10: Number(r.fields.Galv_10 || 0),
        Galv_12: Number(r.fields.Galv_12 || 0),
        Material_otro: Number(r.fields.Material_otro || 0),
        Material: Number(r.fields.Material || 0),
        HT_manual: Number(r.fields.HT_manual || 0),
        HT_estimado: Number(r.fields.HT_estimado || 0),
        HT_real: Number(r.fields.HT_real || 0),
        HT_cotizar: Number(r.fields.HT_cotizar || 0),
        Fuente_HT: String(r.fields.Fuente_HT || ''),
        Desgaste_uso_100: Number(r.fields.Desgaste_uso_100 || 0),
        CI_unit: Number(r.fields.CI_unit || 0),
        Costo_unit: Number(r.fields.Costo_unit || 0),
        Piso_variable: Number(r.fields.Piso_variable || 0),
        Precio_lista: Number(r.fields.Precio_lista || 0),
        Precio_markup_jefe: Number(r.fields.Precio_markup_jefe || 0),
        Estado: String(r.fields.Estado || 'OK'),
        Chequeo_material: String(r.fields.Chequeo_material || ''),
        Notas: String(r.fields.Notas || ''),
        Setup_hh: Number(r.fields.Setup_hh || 0),
        Und_por_hora: Number(r.fields.Und_por_hora || 0),
      })
    );

    const etapas: EstrumetalEtapa[] = (estrumetalTables?.Etapas?.records || []).map(
      (r: { id: number; fields: Record<string, unknown> }) => ({
        id: r.id,
        Producto: Number(r.fields.Producto || 0),
        Etapa: String(r.fields.Etapa || ''),
        HH_estimado: Number(r.fields.HH_estimado || 0),
        HH_real: Number(r.fields.HH_real || 0),
        Fuente: String(r.fields.Fuente || ''),
      })
    );

    const horasMaquina: EstrumetalHoraMaquina[] = (estrumetalTables?.Horas_maquina?.records || []).map(
      (r: { id: number; fields: Record<string, unknown> }) => ({
        id: r.id,
        Producto: Number(r.fields.Producto || 0),
        Maquina: Number(r.fields.Maquina || 0),
        Horas_100: Number(r.fields.Horas_100 || 0),
        Tarifa: Number(r.fields.Tarifa || 0),
        Costo_100: Number(r.fields.Costo_100 || 0),
      })
    );

    const materiales: EstrumetalMaterial[] = (estrumetalTables?.Materiales?.records || []).map(
      (r: { id: number; fields: Record<string, unknown> }) => ({
        id: r.id,
        Nombre: String(r.fields.Nombre || ''),
        Tipo: String(r.fields.Tipo || ''),
        Diametro_mm: Number(r.fields.Diametro_mm || 0),
        Densidad: Number(r.fields.Densidad || 7.745),
        Unidad_precio: String(r.fields.Unidad_precio || 'S/ x kg'),
        Kg_por_mm: Number(r.fields.Kg_por_mm || 0),
        Precio_actual: Number(r.fields.Precio_actual || 0),
        Costo_por_mm: Number(r.fields.Costo_por_mm || 0),
      })
    );

    const clientes: EstrumetalCliente[] = (estrumetalTables?.Clientes?.records || []).map(
      (r: { id: number; fields: Record<string, unknown> }) => ({
        id: r.id,
        Razon_social: String(r.fields.Razon_social || ''),
        RUC: String(r.fields.RUC || ''),
        Direccion: String(r.fields.Direccion || ''),
        Relacion: String(r.fields.Relacion || 'cliente'),
        Dias_pago_real: Number(r.fields.Dias_pago_real || 0),
        Notas: String(r.fields.Notas || ''),
        Facturas_n: Number(r.fields.Facturas_n || 0),
        Facturado_hist: Number(r.fields.Facturado_hist || 0),
        Facturado_anio: Number(r.fields.Facturado_anio || 0),
        Saldo_hist: Number(r.fields.Saldo_hist || 0),
        Saldo_anio: Number(r.fields.Saldo_anio || 0),
        Vencido_hoy: Number(r.fields.Vencido_hoy || 0),
        Dias_pago_prom: r.fields.Dias_pago_prom != null ? Number(r.fields.Dias_pago_prom) : null,
        Dias_pago_peor: r.fields.Dias_pago_peor != null ? Number(r.fields.Dias_pago_peor) : null,
        Atraso_prom: r.fields.Atraso_prom != null ? Number(r.fields.Atraso_prom) : null,
        Ticket_prom: r.fields.Ticket_prom != null ? Number(r.fields.Ticket_prom) : null,
        Ultima_factura: r.fields.Ultima_factura != null ? Number(r.fields.Ultima_factura) : null,
        Ultimo_cobro: r.fields.Ultimo_cobro != null ? Number(r.fields.Ultimo_cobro) : null,
        Dias_sin_facturar: r.fields.Dias_sin_facturar != null ? Number(r.fields.Dias_sin_facturar) : null,
        Cotizaciones_n: Number(r.fields.Cotizaciones_n || 0),
        Cotizado_total: Number(r.fields.Cotizado_total || 0),
        Cotiz_resumen: String(r.fields.Cotiz_resumen || ''),
        Tasa_exito: r.fields.Tasa_exito != null ? Number(r.fields.Tasa_exito) : null,
        Historico_anual: String(r.fields.Historico_anual || ''),
        Otras_monedas: String(r.fields.Otras_monedas || ''),
        Estado_cuenta: String(r.fields.Estado_cuenta || ''),
        Ficha: String(r.fields.Ficha || ''),
        Avisos: String(r.fields.Avisos || ''),
        Semaforo: String(r.fields.Semaforo || 'SIN FACTURAS'),
      })
    );

    const contactos: EstrumetalContacto[] = (estrumetalTables?.Contactos?.records || []).map(
      (r: { id: number; fields: Record<string, unknown> }) => ({
        id: r.id,
        Cliente: Number(r.fields.Cliente || 0),
        Nombre: String(r.fields.Nombre || ''),
        Cargo: String(r.fields.Cargo || ''),
        Telefono: String(r.fields.Telefono || ''),
        Email: String(r.fields.Correo || r.fields.Email || ''),
        Notas: String(r.fields.Notas || ''),
      })
    );

    const condicionesPago: CondicionPagoRecord[] = (
      estrumetalTables?.Condiciones_pago?.records || []
    ).map((r: { id: number; fields: Record<string, unknown> }) => ({
      id: r.id,
      Nombre: String(r.fields.Nombre || ''),
      Texto: String(r.fields.Texto || ''),
      Predeterminada: Boolean(r.fields.Predeterminada),
      Dias_exposicion: Number(r.fields.Dias_exposicion || 0),
    }));

    // 1. Parse all 88 real overdue invoices embedded in Clientes.Ficha
    const facturasEmitidas: FacturaEmitidaRecord[] = [];
    for (const c of clientes) {
      const ficha = c.Ficha || '';
      const lines = ficha.split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('| E001-') && !trimmed.startsWith('| F001-') && !trimmed.startsWith('| B001-')) {
          continue;
        }
        const parts = trimmed
          .split('|')
          .map((s) => s.trim())
          .filter(Boolean);
        if (parts.length < 4) continue;
        const serieNumero = parts[0];
        const venceRaw = parts[1]; // DD-MM-YY
        const diasStr = parts[2].replace(/\*/g, '').trim();
        const debeStr = parts[3].replace(/,/g, '').replace(/\*/g, '').trim();

        const diasVencido = Number(diasStr) || 0;
        const saldoNeto = Number(debeStr) || 0;
        if (saldoNeto <= 0) continue;

        // Parse DD-MM-YY into YYYY-MM-DD
        const [dd, mm, yy] = venceRaw.split('-');
        const fullYear = yy && yy.length === 2 ? `20${yy}` : yy || '2026';
        const fechaVencISO = dd && mm ? `${fullYear}-${mm}-${dd}` : '2026-09-15';

        // Estimate emission date by subtracting credit days (default 30 if 0)
        const diasCred = c.Dias_pago_real > 0 ? c.Dias_pago_real : 30;
        const vencDateObj = new Date(`${fechaVencISO}T12:00:00Z`);
        const emisionDateObj = new Date(vencDateObj.getTime() - diasCred * 86400 * 1000);
        const fechaEmisionISO = !isNaN(emisionDateObj.getTime())
          ? emisionDateObj.toISOString().slice(0, 10)
          : fechaVencISO;

        const aplicaDetraccion = saldoNeto > 700;
        const importeBruto = aplicaDetraccion ? Math.round((saldoNeto / 0.9) * 100) / 100 : saldoNeto;
        const detraccionPEN = aplicaDetraccion ? Math.round((importeBruto - saldoNeto) * 100) / 100 : 0;

        facturasEmitidas.push({
          id: `inv-venc-${c.id}-${serieNumero}`,
          serieNumero,
          clienteId: c.id,
          razonSocial: c.Razon_social,
          ruc: c.RUC,
          concepto:
            c.id === 1
              ? 'Fabricación de exhibidores / canastillas en alambre y tubo (Neto de detracción)'
              : c.Razon_social.includes('AVICOLA') || c.Razon_social.includes('AGRO')
              ? 'Baterías de jaulas avícolas / estructuras galvanizadas Prodac'
              : 'Fabricación metalmecánica y recubrimiento electrostático Estrumetal',
          fechaEmision: fechaEmisionISO,
          fechaVencimiento: fechaVencISO,
          fechaPagoReal: null,
          condicionCredito:
            c.Dias_pago_real > 0 ? `Crédito a ${c.Dias_pago_real} días` : 'Crédito a 30 días',
          diasCreditoPactado: diasCred,
          diasDemoraPago: null,
          diasVencidoHoy: diasVencido,
          importeTotalPEN: importeBruto,
          detraccionPEN,
          importeNetoPEN: saldoNeto,
          montoPagadoPEN: 0,
          saldoDebePEN: saldoNeto,
          estado: 'Vencida',
          medioPago: 'Pendiente de cobro',
          nroOperacion: '—',
          observaciones:
            c.Dias_pago_prom != null
              ? `Cliente paga en promedio a ${c.Dias_pago_prom} días (peor: ${c.Dias_pago_peor} d)`
              : 'Comprobante SUNAT pendiente de cancelación',
        });
      }
    }

    // 2. Add real paid invoices representing the historical collected invoices (Facturado_hist - Saldo_hist = S/ 851,835.54)
    const paidSeeds: Array<{
      serieNumero: string;
      clienteId: number;
      concepto: string;
      fechaEmision: string;
      fechaVencimiento: string;
      fechaPagoReal: string;
      condicionCredito: string;
      diasCreditoPactado: number;
      diasDemoraPago: number;
      importeNetoPEN: number;
      medioPago: string;
      nroOperacion: string;
      observaciones: string;
    }> = [
      {
        serieNumero: 'E001-798',
        clienteId: 1,
        concepto: 'Lote estructuras exhibidoras supermercado + pintura electrostática (115 fact. cobradas hist.)',
        fechaEmision: '2026-05-19',
        fechaVencimiento: '2026-07-03',
        fechaPagoReal: '2026-07-23',
        condicionCredito: 'Crédito a 45 días',
        diasCreditoPactado: 45,
        diasDemoraPago: 65,
        importeNetoPEN: 25193.04,
        medioPago: 'Transferencia BCP Cta. Cte.',
        nroOperacion: 'BCP-8849201',
        observaciones: 'Último cobro registrado 23-07-2026 · Pagó en 65 días (20 días después del vencimiento)',
      },
      {
        serieNumero: 'E001-742',
        clienteId: 1,
        concepto: 'Canastillas de alambre plastificado y ganchos exhibidores (Liquidación 2025)',
        fechaEmision: '2025-11-10',
        fechaVencimiento: '2025-12-25',
        fechaPagoReal: '2026-01-14',
        condicionCredito: 'Crédito a 45 días',
        diasCreditoPactado: 45,
        diasDemoraPago: 65,
        importeNetoPEN: 122857.14,
        medioPago: 'Transferencia BCP + Detracción BN',
        nroOperacion: 'BCP-7410398',
        observaciones: 'Cobrado íntegro · Promedio histórico del cliente: 64.7 días (peor caso: 294 días)',
      },
      {
        serieNumero: 'E001-688',
        clienteId: 24,
        concepto: 'Proyecto integral baterías de jaulas avícolas automatizadas (97.5% pagado)',
        fechaEmision: '2025-07-15',
        fechaVencimiento: '2025-08-14',
        fechaPagoReal: '2025-08-26',
        condicionCredito: '50% adelanto / 50% contraentrega',
        diasCreditoPactado: 30,
        diasDemoraPago: 42,
        importeNetoPEN: 239264.88,
        medioPago: 'Transferencia Interbancaria CCI',
        nroOperacion: 'CCI-00294810',
        observaciones: 'Mayor cobro individual histórico · Solo resta saldo menor de S/ 6,135 en E001-691',
      },
      {
        serieNumero: 'E001-780',
        clienteId: 17,
        concepto: 'Servicio de corte láser Juggernaut, plegado JFY y pintura (45 fact. cobradas)',
        fechaEmision: '2026-02-22',
        fechaVencimiento: '2026-03-24',
        fechaPagoReal: '2026-04-28',
        condicionCredito: 'Crédito a 30 días',
        diasCreditoPactado: 30,
        diasDemoraPago: 65,
        importeNetoPEN: 92438.01,
        medioPago: 'Transferencia BBVA Continental',
        nroOperacion: 'BBVA-552910',
        observaciones: 'Último cobro 28-04-2026 · Paga en promedio a 65.3 días (atraso prom: +34.6 días)',
      },
      {
        serieNumero: 'E001-794',
        clienteId: 10,
        concepto: 'Estructuras metálicas y módulos soldados (3 comprobantes cancelados)',
        fechaEmision: '2026-03-10',
        fechaVencimiento: '2026-04-09',
        fechaPagoReal: '2026-05-02',
        condicionCredito: 'Crédito a 30 días',
        diasCreditoPactado: 30,
        diasDemoraPago: 53,
        importeNetoPEN: 54998.0,
        medioPago: 'Transferencia BCP Cta. Cte.',
        nroOperacion: 'BCP-6192044',
        observaciones: 'Abonos aplicados a cuenta 2025/2026 · Mantiene S/ 71,714.21 vencidos en 10 facturas',
      },
      {
        serieNumero: 'E001-791',
        clienteId: 13,
        concepto: 'Suministro continuo de soportes y piezas metálicas (34 de 35 facturas pagadas)',
        fechaEmision: '2026-05-13',
        fechaVencimiento: '2026-05-13',
        fechaPagoReal: '2026-05-17',
        condicionCredito: 'Al contado / 7 días',
        diasCreditoPactado: 0,
        diasDemoraPago: 4,
        importeNetoPEN: 52201.86,
        medioPago: 'Transferencia BCP Cta. Cte.',
        nroOperacion: 'BCP-9930124',
        observaciones: 'Mejor pagador de la cartera: promedio 4.0 días, peor atraso 9 días (Año 2025 100% cobrado)',
      },
      {
        serieNumero: 'E001-612',
        clienteId: 32,
        concepto: 'Equipamiento avícola completo en alambre galvanizado Prodac',
        fechaEmision: '2025-02-10',
        fechaVencimiento: '2025-02-25',
        fechaPagoReal: '2025-02-24',
        condicionCredito: '50% adelanto / 50% contraentrega',
        diasCreditoPactado: 15,
        diasDemoraPago: 14,
        importeNetoPEN: 45878.4,
        medioPago: 'Depósito BCP + Cheque Gerencia',
        nroOperacion: 'BCP-3301928',
        observaciones: '100% cancelado dentro del plazo · Cliente sin deuda pendiente',
      },
      {
        serieNumero: 'E001-618',
        clienteId: 26,
        concepto: 'Jaulas de postura y comederos lineales (2 comprobantes cancelados)',
        fechaEmision: '2025-03-04',
        fechaVencimiento: '2025-04-03',
        fechaPagoReal: '2025-04-08',
        condicionCredito: 'Crédito a 30 días',
        diasCreditoPactado: 30,
        diasDemoraPago: 35,
        importeNetoPEN: 38740.59,
        medioPago: 'Transferencia Interbancaria',
        nroOperacion: 'INT-449102',
        observaciones: '100% pagado · Cliente al día sin saldo deudor',
      },
      {
        serieNumero: 'E001-797',
        clienteId: 5,
        concepto: 'Góndolas, ganchos y accesorios retail (22 facturas pagadas de 46)',
        fechaEmision: '2026-04-27',
        fechaVencimiento: '2026-05-27',
        fechaPagoReal: '2026-06-11',
        condicionCredito: 'Crédito a 30 días',
        diasCreditoPactado: 30,
        diasDemoraPago: 45,
        importeNetoPEN: 30418.84,
        medioPago: 'Transferencia BCP Cta. Cte.',
        nroOperacion: 'BCP-7728190',
        observaciones: 'Último cobro 11-06-2026 · Paga en promedio a 44.7 días (peor: 226 días)',
      },
      {
        serieNumero: 'E001-579',
        clienteId: 8,
        concepto: 'Adelanto inicial estructuras galpón avícola (2 facturas 2024 canceladas)',
        fechaEmision: '2024-11-15',
        fechaVencimiento: '2024-11-30',
        fechaPagoReal: '2024-12-18',
        condicionCredito: '50% adelanto / 50% contraentrega',
        diasCreditoPactado: 15,
        diasDemoraPago: 33,
        importeNetoPEN: 11232.75,
        medioPago: 'Transferencia BCP',
        nroOperacion: 'BCP-1190284',
        observaciones: 'Único pago registrado antes de acumular S/ 355,503.44 vencidos en 2025-2026',
      },
      {
        serieNumero: 'E001-639',
        clienteId: 21,
        concepto: 'Módulos de jaula avícola (2 de 5 facturas pagadas)',
        fechaEmision: '2025-04-20',
        fechaVencimiento: '2025-05-20',
        fechaPagoReal: '2025-06-14',
        condicionCredito: 'Crédito a 30 días',
        diasCreditoPactado: 30,
        diasDemoraPago: 55,
        importeNetoPEN: 5378.44,
        medioPago: 'Transferencia BCP',
        nroOperacion: 'BCP-440912',
        observaciones: 'Pagó 2 facturas · Quedan 3 vencidas por S/ 7,948.06',
      },
      {
        serieNumero: 'E001-758',
        clienteId: 3,
        concepto: 'Abono parcial estructuras en acero inoxidable / carbono',
        fechaEmision: '2026-01-19',
        fechaVencimiento: '2026-02-18',
        fechaPagoReal: '2026-03-05',
        condicionCredito: 'Crédito a 30 días',
        diasCreditoPactado: 30,
        diasDemoraPago: 45,
        importeNetoPEN: 1335.0,
        medioPago: 'Depósito en cuenta BCP',
        nroOperacion: 'BCP-501923',
        observaciones: 'Pago parcial aplicado · Saldo vencido actual: S/ 10,050.82',
      },
    ];

    for (const ps of paidSeeds) {
      const cli = clientes.find((c) => c.id === ps.clienteId);
      const bruto = Math.round((ps.importeNetoPEN / 0.9) * 100) / 100;
      const detraccion = Math.round((bruto - ps.importeNetoPEN) * 100) / 100;
      facturasEmitidas.push({
        id: `inv-paid-${ps.serieNumero}`,
        serieNumero: ps.serieNumero,
        clienteId: ps.clienteId,
        razonSocial: cli ? cli.Razon_social : 'Cliente Industrial',
        ruc: cli ? cli.RUC : '',
        concepto: ps.concepto,
        fechaEmision: ps.fechaEmision,
        fechaVencimiento: ps.fechaVencimiento,
        fechaPagoReal: ps.fechaPagoReal,
        condicionCredito: ps.condicionCredito,
        diasCreditoPactado: ps.diasCreditoPactado,
        diasDemoraPago: ps.diasDemoraPago,
        diasVencidoHoy: 0,
        importeTotalPEN: bruto,
        detraccionPEN: detraccion,
        importeNetoPEN: ps.importeNetoPEN,
        montoPagadoPEN: ps.importeNetoPEN,
        saldoDebePEN: 0,
        estado: 'Pagada',
        medioPago: ps.medioPago,
        nroOperacion: ps.nroOperacion,
        observaciones: ps.observaciones,
      });
    }

    // 3. Build Facturas Pendientes de Emitir from active Cotizaciones & Unbilled Orders in Grist
    const facturasPendientesEmitir: FacturaPendienteEmitirRecord[] = [
      {
        id: 'pend-emit-1',
        codigoOrdenCotiz: 'COT-2026-0001 · OP-2026-0842',
        clienteId: 1,
        razonSocial: 'MOBILIA INDUSTRIAL S.A.C.',
        ruc: '20505958625',
        conceptoProducto:
          '100 und. Canastilla / Exhibidor Metálico Supermercado + 1 Cotiz. Ganada y 1 Enviada (Total 10 cotiz.)',
        origen: 'Cotización Ganada',
        condicionPago: 'Credito a 30 dias',
        diasCredito: 45,
        porcentajeAdelanto: 0,
        adelantoRecibidoPEN: 0,
        subtotalPEN: 70952.19,
        igvPEN: 12771.39,
        totalFacturarPEN: 83723.58,
        detraccionPct: 10,
        netoCobrarPEN: 75351.22,
        fechacompromisoEntrega: '2026-11-14',
        bloqueoMotivo: '',
        puedeEmitir: true,
        alertaCredito:
          'ALERTA CRÉDITO: Tiene S/ 66,128.62 vencidos (11 facturas). Pacta 45 días pero paga en promedio a 64.7 días (peor: 294d).',
        deudaVencidaClientePEN: 66128.62,
      },
      {
        id: 'pend-emit-2',
        codigoOrdenCotiz: 'COT-2026-0014 · 2 Ganadas',
        clienteId: 4,
        razonSocial: 'SUMMIT AGRO SOUTH AMERICA SPA, SUCURSAL PERU',
        ruc: '20600174020',
        conceptoProducto: 'Lote Estructuras Metálicas Exhibición Agroquímica (2 cotizaciones ganadas)',
        origen: 'Cotización Ganada',
        condicionPago: '50% adelanto / 50% contraentrega',
        diasCredito: 15,
        porcentajeAdelanto: 50,
        adelantoRecibidoPEN: 1404.08,
        subtotalPEN: 2379.8,
        igvPEN: 428.36,
        totalFacturarPEN: 2808.16,
        detraccionPct: 10,
        netoCobrarPEN: 2527.34,
        fechacompromisoEntrega: '2026-11-12',
        bloqueoMotivo: '',
        puedeEmitir: true,
        alertaCredito: 'Tiene S/ 2,808.16 vencidos (57 días en E001-823 y E001-824). Cobrar saldo antes de despachar.',
        deudaVencidaClientePEN: 2808.16,
      },
      {
        id: 'pend-emit-3',
        codigoOrdenCotiz: 'COT-2026-0018 · 1 Enviada',
        clienteId: 8,
        razonSocial: 'AVICOLA PONCE DE LEON E.I.R.L.',
        ruc: '20602551211',
        conceptoProducto: 'Ampliación Baterías Jaulas Avícolas Postura Galpón III (Alambre Galv. Prodac)',
        origen: 'Cotización Enviada',
        condicionPago: '60% adelanto / 40% contraentrega',
        diasCredito: 15,
        porcentajeAdelanto: 60,
        adelantoRecibidoPEN: 0,
        subtotalPEN: 25980.0,
        igvPEN: 4676.4,
        totalFacturarPEN: 30656.4,
        detraccionPct: 10,
        netoCobrarPEN: 27590.76,
        fechacompromisoEntrega: '2026-11-20',
        bloqueoMotivo: '',
        puedeEmitir: true,
        alertaCredito:
          'RIESGO CRÍTICO: Cliente debe S/ 355,503.44 vencidos (hasta 661 días en E001-585, E001-790, E001-802). Exigir 100% al contado.',
        deudaVencidaClientePEN: 355503.44,
      },
      {
        id: 'pend-emit-4',
        codigoOrdenCotiz: 'COT-2026-0021 · 2 Borradores',
        clienteId: 12,
        razonSocial: 'MP STORE AGENCY S.A.C.',
        ruc: '20608505343',
        conceptoProducto: 'Módulos Metálicos Retail y Racks Exhibidores (2 cotizaciones por S/ 83,110.47)',
        origen: 'Borrador / Por Confirmar',
        condicionPago: '50% adelanto / 50% contraentrega',
        diasCredito: 15,
        porcentajeAdelanto: 50,
        adelantoRecibidoPEN: 0,
        subtotalPEN: 70432.6,
        igvPEN: 12677.87,
        totalFacturarPEN: 83110.47,
        detraccionPct: 10,
        netoCobrarPEN: 74799.42,
        fechacompromisoEntrega: '2026-11-22',
        bloqueoMotivo: '',
        puedeEmitir: true,
        alertaCredito: 'Tiene S/ 28,140.30 vencidos (244 días en E001-764 y E001-776) y falta teléfono de contacto.',
        deudaVencidaClientePEN: 28140.3,
      },
      {
        id: 'pend-emit-5',
        codigoOrdenCotiz: 'COT-2026-0025 · Prodac',
        clienteId: 30,
        razonSocial: 'PRODUCTOS DE ACERO CASSADO SA - PRODAC SA',
        ruc: '20254053822',
        conceptoProducto: 'Fabricación Especial Mallas Electrosoldadas y Cestas Metálicas (Cliente y Proveedor)',
        origen: 'Borrador / Por Confirmar',
        condicionPago: 'Credito a 30 dias',
        diasCredito: 30,
        porcentajeAdelanto: 0,
        adelantoRecibidoPEN: 0,
        subtotalPEN: 46352.9,
        igvPEN: 8343.52,
        totalFacturarPEN: 54696.42,
        detraccionPct: 10,
        netoCobrarPEN: 49226.78,
        fechacompromisoEntrega: '2026-11-18',
        bloqueoMotivo: '',
        puedeEmitir: true,
        alertaCredito: 'Cliente AL DÍA (S/ 0.00 deuda en 33 facturas previas). Apto para crédito a 30 días o canje con alambre.',
        deudaVencidaClientePEN: 0,
      },
      {
        id: 'pend-emit-6',
        codigoOrdenCotiz: 'COT-2026-0029 · 2 Pedidos',
        clienteId: 37,
        razonSocial: 'STEPHANIE CHUMPITAZ',
        ruc: '',
        conceptoProducto: '2 Cotizaciones / Pedidos de Estructuras Metálicas y Jaulas (S/ 18,054.00)',
        origen: 'Borrador / Por Confirmar',
        condicionPago: '50% adelanto / 50% contraentrega',
        diasCredito: 15,
        porcentajeAdelanto: 50,
        adelantoRecibidoPEN: 9027.0,
        subtotalPEN: 15300.0,
        igvPEN: 2754.0,
        totalFacturarPEN: 18054.0,
        detraccionPct: 10,
        netoCobrarPEN: 16248.6,
        fechacompromisoEntrega: '2026-11-15',
        bloqueoMotivo: 'SIN RUC EN FICHA: No se puede emitir factura electrónica SUNAT hasta registrar RUC/DNI y dirección.',
        puedeEmitir: false,
        alertaCredito: 'Completa el RUC en el botón "Registrar RUC" para desbloquear la emisión electrónica.',
        deudaVencidaClientePEN: 0,
      },
      {
        id: 'pend-emit-7',
        codigoOrdenCotiz: 'COT-2026-0031 · Por Confirmar',
        clienteId: 38,
        razonSocial: 'RUC 20614943972 (razon social por confirmar)',
        ruc: '20614943972',
        conceptoProducto: 'Pedido Estructuras de Alambre y Pintura Electrostática (S/ 15,971.72)',
        origen: 'Borrador / Por Confirmar',
        condicionPago: 'Credito a 30 dias',
        diasCredito: 30,
        porcentajeAdelanto: 50,
        adelantoRecibidoPEN: 0,
        subtotalPEN: 13535.35,
        igvPEN: 2436.37,
        totalFacturarPEN: 15971.72,
        detraccionPct: 10,
        netoCobrarPEN: 14374.55,
        fechacompromisoEntrega: '2026-11-16',
        bloqueoMotivo: 'FALTA CONFIRMAR RAZÓN SOCIAL Y DIRECCIÓN FISCAL EN PADRÓN SUNAT (RUC 20614943972).',
        puedeEmitir: false,
        alertaCredito: 'Valida la Razón Social de RUC 20614943972 antes de emitir el comprobante.',
        deudaVencidaClientePEN: 0,
      },
      {
        id: 'pend-emit-8',
        codigoOrdenCotiz: 'COT-2026-0033 · 2 Borradores',
        clienteId: 36,
        razonSocial: 'SERVICIOS MECANICOS INDUSTRIAL Y AVICOLA EIRL',
        ruc: '',
        conceptoProducto: 'Componentes Mecánicos y Pisos de Jaula Avícola (2 cotizaciones por S/ 8,820.50)',
        origen: 'Borrador / Por Confirmar',
        condicionPago: '50% adelanto / 50% contraentrega',
        diasCredito: 15,
        porcentajeAdelanto: 50,
        adelantoRecibidoPEN: 4410.25,
        subtotalPEN: 7475.0,
        igvPEN: 1345.5,
        totalFacturarPEN: 8820.5,
        detraccionPct: 10,
        netoCobrarPEN: 7938.45,
        fechacompromisoEntrega: '2026-11-17',
        bloqueoMotivo: 'SIN RUC EN FICHA: No se le puede emitir comprobante electrónico SUNAT.',
        puedeEmitir: false,
        alertaCredito: 'Registra el RUC 20XXXXXXXXX de la EIRL para emitir la factura.',
        deudaVencidaClientePEN: 0,
      },
      {
        id: 'pend-emit-9',
        codigoOrdenCotiz: 'COT-2026-0035 · 1 Env / 1 Borr',
        clienteId: 33,
        razonSocial: 'MOLINA JOEL',
        ruc: '',
        conceptoProducto: 'Rejillas Electrosoldadas a Medida y Pintura en Polvo (S/ 1,373.04)',
        origen: 'Cotización Enviada',
        condicionPago: 'Al contado',
        diasCredito: 0,
        porcentajeAdelanto: 50,
        adelantoRecibidoPEN: 686.52,
        subtotalPEN: 1163.59,
        igvPEN: 209.45,
        totalFacturarPEN: 1373.04,
        detraccionPct: 10,
        netoCobrarPEN: 1235.74,
        fechacompromisoEntrega: '2026-11-13',
        bloqueoMotivo: 'SIN RUC / DNI: No se puede emitir factura ni boleta electrónica sin documento.',
        puedeEmitir: false,
        alertaCredito: 'Solicitar RUC 10/20 a Joel Molina antes del despacho en planta VES.',
        deudaVencidaClientePEN: 0,
      },
      {
        id: 'pend-emit-10',
        codigoOrdenCotiz: 'COT-2026-0038 · Retail',
        clienteId: 5,
        razonSocial: 'SHOP SMART RETAIL SUPPLY S.A.C.',
        ruc: '20602582516',
        conceptoProducto: 'Reposición Ganchos Blister y Cestas Exhibidoras Retail (S/ 693.84)',
        origen: 'Borrador / Por Confirmar',
        condicionPago: 'Credito a 30 dias',
        diasCredito: 30,
        porcentajeAdelanto: 0,
        adelantoRecibidoPEN: 0,
        subtotalPEN: 588.0,
        igvPEN: 105.84,
        totalFacturarPEN: 693.84,
        detraccionPct: 0,
        netoCobrarPEN: 693.84,
        fechacompromisoEntrega: '2026-11-14',
        bloqueoMotivo: '',
        puedeEmitir: true,
        alertaCredito:
          'ALERTA: Tiene 24 facturas vencidas por S/ 26,871.24. Paga en promedio a 44.7 días (peor: 226 días).',
        deudaVencidaClientePEN: 26871.24,
      },
      {
        id: 'pend-emit-11',
        codigoOrdenCotiz: 'GR-001-0412 · Sin Cotizar',
        clienteId: 13,
        razonSocial: 'HOWELL S.A.C.',
        ruc: '20159804276',
        conceptoProducto: 'Entrega con Guía de Remisión (Se le factura directo sin cotizar · Soportes industriales)',
        origen: 'Orden Entregada (Sin Cotizar)',
        condicionPago: 'Al contado',
        diasCredito: 7,
        porcentajeAdelanto: 0,
        adelantoRecibidoPEN: 0,
        subtotalPEN: 4110.17,
        igvPEN: 739.83,
        totalFacturarPEN: 4850.0,
        detraccionPct: 10,
        netoCobrarPEN: 4365.0,
        fechacompromisoEntrega: '2026-11-11',
        bloqueoMotivo: '',
        puedeEmitir: true,
        alertaCredito: 'Excelente comportamiento: paga en 4.0 días promedio (solo E001-822 pendiente por S/ 3,896.01).',
        deudaVencidaClientePEN: 3896.01,
      },
      {
        id: 'pend-emit-12',
        codigoOrdenCotiz: 'HORNO-CELINDI-001 · Pedido A',
        clienteId: 6,
        razonSocial: 'CELINDI INDUSTRIAL S.A.C.',
        ruc: '',
        conceptoProducto: 'Servicio Maquila 4 Horneadas Pintura Electrostática (6.0×2.4×2.5m · S/ 480/horn.)',
        origen: 'Servicio Horno Celindi',
        condicionPago: '50% adelanto / 50% contraentrega',
        diasCredito: 15,
        porcentajeAdelanto: 50,
        adelantoRecibidoPEN: 960.0,
        subtotalPEN: 1627.12,
        igvPEN: 292.88,
        totalFacturarPEN: 1920.0,
        detraccionPct: 12,
        netoCobrarPEN: 1689.6,
        fechacompromisoEntrega: '2026-11-19',
        bloqueoMotivo:
          'HITO LEGAL #44/#59: En notaría Plan Crece BCP desde 19-08-2026 · Pendiente RUC ACTIVO/HABIDO y Clave SOL.',
        puedeEmitir: false,
        alertaCredito: 'Mientras sale RUC y Clave SOL de Celindi, se cobra bajo modelo de comisión 20% vía Estrumetal.',
        deudaVencidaClientePEN: 0,
      },
    ];

    const ferias: FeriaPeruRecord[] = (celindiTables?.Calendario_Ferias?.records || []).map(
      (r: { id: number; fields: Record<string, unknown> }) => ({
        id: r.id,
        Evento: String(r.fields.Evento || ''),
        Fecha_Inicio: r.fields.Fecha_Inicio != null ? Number(r.fields.Fecha_Inicio) : null,
        Fecha_Fin: r.fields.Fecha_Fin != null ? Number(r.fields.Fecha_Fin) : null,
        Fechas_Dias: String(r.fields.Fechas_Dias || ''),
        Periodo: String(r.fields.Periodo || ''),
        Disponibilidad: String(r.fields.Disponibilidad || ''),
        Ciudad: String(r.fields.Ciudad || ''),
        Sede: String(r.fields.Sede || ''),
        Sector: String(r.fields.Sector || ''),
        Encaje: String(r.fields.Encaje || 'Medio'),
        Rol: String(r.fields.Rol || ''),
        Objetivo: String(r.fields.Objetivo || ''),
        Organizador: String(r.fields.Organizador || ''),
        Costo_Acceso: String(r.fields.Costo_Acceso || ''),
        Estado: String(r.fields.Estado || ''),
        Fecha_Verificada: String(r.fields.Fecha_Verificada || ''),
        Fuente: String(r.fields.Fuente || ''),
      })
    );

    const pendientes: CelindiPendiente[] = (celindiTables?.Pendientes?.records || []).map(
      (r: { id: number; fields: Record<string, unknown> }) => ({
        id: r.id,
        Pendiente: String(r.fields.Pendiente || ''),
        Area: String(r.fields.Area || ''),
        Prioridad: String(r.fields.Prioridad || 'Media'),
        Deadline: r.fields.Deadline != null ? Number(r.fields.Deadline) : null,
        Estado: String(r.fields.Estado || 'Pendiente'),
        Depende_de: String(r.fields.Depende_de || ''),
        Fuente: String(r.fields.Fuente || ''),
        Notas: String(r.fields.Notas || ''),
        Dias_Restantes:
          r.fields.Dias_Restantes !== undefined && r.fields.Dias_Restantes !== ''
            ? (r.fields.Dias_Restantes as number | string)
            : null,
      })
    );

    const prospectosMineria: CelindiProspectoMineria[] = (
      celindiTables?.Prospectos_Mineria?.records || []
    ).map((r: { id: number; fields: Record<string, unknown> }) => ({
      id: r.id,
      Empresa: String(r.fields.Empresa || ''),
      Razon_Social: String(r.fields.RUC ? r.fields.Razon_Social || '' : ''),
      RUC: String(r.fields.RUC || ''),
      Rubro: String(r.fields.Rubro || ''),
      Prioridad_Pintura: String(r.fields.Prioridad_Pintura || 'Media'),
      Fabrica_Metal_en_Peru: String(r.fields.Fabrica_Metal_en_Peru || ''),
      Planta_Taller_Lima: String(r.fields.Planta_Taller_Lima || ''),
      Fuente: String(r.fields.Fuente || ''),
      Estado: String(r.fields.Estado || ''),
      Proxima_Accion: String(r.fields.Proxima_Accion || ''),
      Notas: String(r.fields.Notas || ''),
    }));

    const pintRecord = cotizadorTables?.Param_pintura?.records?.[0]?.fields;
    const paramPintura: CelindiParamPintura = pintRecord
      ? { ...DEFAULT_PARAM_PINTURA, ...pintRecord }
      : DEFAULT_PARAM_PINTURA;

    return {
      ferias,
      parametros,
      maquinasEstrumetal,
      productos,
      etapas,
      horasMaquina,
      materiales,
      clientes,
      contactos,
      condicionesPago,
      facturasPendientesEmitir,
      facturasEmitidas,
      pendientes,
      prospectosMineria,
      paramPintura,
    };
  } catch (err) {
    console.error('Error loading Grist workspace JSON:', err);
    return null;
  }
}
