import { PlantOperator, RawMaterialItem } from '../utils/erpEngine';

export interface GristWorkerRecord {
  id: number;
  nombre: string;
  dni: string;
  regimen: 'Planilla' | 'Honorarios';
  regimenLaboral: string;
  rango: string;
  especialidad: string;
  estado: 'Activo' | 'En descanso médico' | 'Inactivo';
  anoIngreso: number;
  sueldoActualPen: number;
  sueldoObjetivoPen: number;
  movilidadMesPen: number;
  canastaAnualPen: number;
  gratificacionesAnualPen: number;
  essaludAnualPen: number;
  sctrSaludAnualPen: number;
  sctrPensionAnualPen: number;
  vidaLeyAnualPen: number;
  liquidacionAnualPen: number;
  liquidacionAcumuladaPen: number;
  horasEfectivasAnio: number;
  costoAnualPen: number;
  costoHoraActualPen: number;
  costoHoraObjetivoPen: number;
  costoHe25Pen: number;
  costoHe35Pen: number;
  motivoObjetivo: string;
}

export interface GristAccidentAbsenceRecord {
  id: string;
  workerId: number;
  workerName: string;
  workerDni: string;
  workerSpecialty: string;
  tipo: 'Accidente_laboral' | 'Descanso_medico' | 'Permiso_recuperable' | 'Falta_injustificada';
  fechaSalida: string;
  horaSalida: string;
  fechaRetorno: string | null;
  diasIncapacidad: number;
  cubreSeguroSctr: boolean;
  estadoReembolso: 'En_tramite' | 'Cubierto_Empleador_20d' | 'Subsidio_SCTR_EsSalud' | 'Cerrado';
  horasDebidas: number;
  horasRecuperadas: number;
  costoAsumidoEmpresaPen: number;
  reembolsoSctrEstimadoPen: number;
  nota: string;
}

export interface GristContractOrderRecord {
  id: string;
  numeroCliente: string;
  numeroOp: string;
  cotizacionRef: string;
  cliente: string;
  ruc: string;
  especialidad: 'Retail / Alambre' | 'Avícola' | 'Pintura Electrostática';
  descripcion: string;
  fechaEmision: string;
  fechaEntrega: string;
  estado: 'Activa' | 'En Producción' | 'Por Despachar' | 'Entregada' | 'Observada';
  itemsCount: number;
  unidadesTotales: number;
  horasTrabajoEstimadas: number;
  materialTotalMetros: number;
  montoSinIgvPen: number;
  montoConIgvPen: number;
  avancePlantaPct: number;
  notas: string;
  proyeccionOct: number;
  proyeccionNov: number;
  proyeccionDic: number;
}

export interface CelindiFairRecord {
  id: number;
  evento: string;
  fechaInicioTs: number | null;
  fechaFinTs: number | null;
  fechasDias: string;
  disponibilidad: string;
  sede: string;
  ciudad: string;
  sector: string;
  encaje: 'Alto' | 'Medio' | 'Bajo' | string;
  rol: string;
  estado: string;
  periodo: string;
  costoAcceso: string;
  objetivo: string;
  organizador: string;
  fechaVerificada: string;
  fuente: string;
}

// 15 Trabajadores reales de "Estrumetal SAC - Gestion de Fabrica" (3VVebW7KYBD6 -> tabla Trabajadores)
export const REAL_GRIST_WORKERS: GristWorkerRecord[] = [
  {
    id: 1,
    nombre: 'Mejía Capiso Alexander',
    dni: '70019740',
    regimen: 'Planilla',
    regimenLaboral: 'Microempresa (REMYPE)',
    rango: 'Operario Especialista',
    especialidad: 'Láser Juggernaut + Guillotina CNC',
    estado: 'En descanso médico',
    anoIngreso: 2021,
    sueldoActualPen: 1810,
    sueldoObjetivoPen: 1950,
    movilidadMesPen: 104,
    canastaAnualPen: 180,
    gratificacionesAnualPen: 1810,
    essaludAnualPen: 1954.8,
    sctrSaludAnualPen: 267.16,
    sctrPensionAnualPen: 217.2,
    vidaLeyAnualPen: 108.6,
    liquidacionAnualPen: 905,
    liquidacionAcumuladaPen: 4525,
    horasEfectivasAnio: 2291.14,
    costoAnualPen: 29320.28,
    costoHoraActualPen: 12.80,
    costoHoraObjetivoPen: 13.72,
    costoHe25Pen: 10.48,
    costoHe35Pen: 11.32,
    motivoObjetivo: 'Operador titular de Láser Juggernaut y corte de precisión.',
  },
  {
    id: 2,
    nombre: 'Peña Borbor Eslander',
    dni: '46210098',
    regimen: 'Planilla',
    regimenLaboral: 'Microempresa (REMYPE)',
    rango: 'Maestro Armador',
    especialidad: 'Armado de jaulas y estructuras de varillas',
    estado: 'Activo',
    anoIngreso: 2019,
    sueldoActualPen: 2100,
    sueldoObjetivoPen: 2100,
    movilidadMesPen: 283.97,
    canastaAnualPen: 180,
    gratificacionesAnualPen: 2383.97,
    essaludAnualPen: 2268,
    sctrSaludAnualPen: 309.96,
    sctrPensionAnualPen: 252,
    vidaLeyAnualPen: 126,
    liquidacionAnualPen: 1050,
    liquidacionAcumuladaPen: 8050,
    horasEfectivasAnio: 2291.14,
    costoAnualPen: 35392.13,
    costoHoraActualPen: 15.45,
    costoHoraObjetivoPen: 15.45,
    costoHe25Pen: 12.17,
    costoHe35Pen: 13.14,
    motivoObjetivo: 'Sueldo objetivo alcanzado. Responsable de línea de jaulas y estructuras.',
  },
  {
    id: 3,
    nombre: 'Tejada Grandez Geiser',
    dni: '41450764',
    regimen: 'Planilla',
    regimenLaboral: 'Microempresa (REMYPE)',
    rango: 'Operario',
    especialidad: 'Tejedora de pisos de malla',
    estado: 'Activo',
    anoIngreso: 2019,
    sueldoActualPen: 1650,
    sueldoObjetivoPen: 1750,
    movilidadMesPen: 78,
    canastaAnualPen: 180,
    gratificacionesAnualPen: 1728,
    essaludAnualPen: 1782,
    sctrSaludAnualPen: 243.54,
    sctrPensionAnualPen: 198,
    vidaLeyAnualPen: 99,
    liquidacionAnualPen: 825,
    liquidacionAcumuladaPen: 5706.25,
    horasEfectivasAnio: 2291.14,
    costoAnualPen: 25947.06,
    costoHoraActualPen: 11.32,
    costoHoraObjetivoPen: 11.98,
    costoHe25Pen: 9.56,
    costoHe35Pen: 10.32,
    motivoObjetivo: 'Sube 1,650 -> 1,750. Mismo puesto que Gustavo y mayor antigüedad (dic-2019 vs nov-2020).',
  },
  {
    id: 4,
    nombre: 'Vilela Paico Gustavo',
    dni: '46703305',
    regimen: 'Planilla',
    regimenLaboral: 'Microempresa (REMYPE)',
    rango: 'Operario',
    especialidad: 'Tejedora de pisos de malla',
    estado: 'Activo',
    anoIngreso: 2020,
    sueldoActualPen: 1750,
    sueldoObjetivoPen: 1750,
    movilidadMesPen: 78,
    canastaAnualPen: 180,
    gratificacionesAnualPen: 1828,
    essaludAnualPen: 1890,
    sctrSaludAnualPen: 258.3,
    sctrPensionAnualPen: 210,
    vidaLeyAnualPen: 105,
    liquidacionAnualPen: 875,
    liquidacionAcumuladaPen: 5104.17,
    horasEfectivasAnio: 2291.14,
    costoAnualPen: 27446.82,
    costoHoraActualPen: 11.98,
    costoHoraObjetivoPen: 11.98,
    costoHe25Pen: 10.14,
    costoHe35Pen: 10.95,
    motivoObjetivo: 'Nivelado en S/ 1,750 en línea de tejedora de mallas avícolas.',
  },
  {
    id: 5,
    nombre: 'Torres Aparco Jorge',
    dni: '10229323',
    regimen: 'Planilla',
    regimenLaboral: 'Microempresa (REMYPE)',
    rango: 'Jefe de Planta',
    especialidad: 'Jefe de Planta / Supervisión General',
    estado: 'Activo',
    anoIngreso: 2018,
    sueldoActualPen: 2000,
    sueldoObjetivoPen: 2300,
    movilidadMesPen: 156,
    canastaAnualPen: 180,
    gratificacionesAnualPen: 2156,
    essaludAnualPen: 2160,
    sctrSaludAnualPen: 295.2,
    sctrPensionAnualPen: 240,
    vidaLeyAnualPen: 120,
    liquidacionAnualPen: 1000,
    liquidacionAcumuladaPen: 8333.33,
    horasEfectivasAnio: 2291.14,
    costoAnualPen: 33701.24,
    costoHoraActualPen: 14.71,
    costoHoraObjetivoPen: 16.68,
    costoHe25Pen: 11.59,
    costoHe35Pen: 12.51,
    motivoObjetivo: 'Jefatura de planta y balanceo de líneas CNC/Soldadura.',
  },
  {
    id: 6,
    nombre: 'Torres Aparco Rubén Pedro',
    dni: '10754532',
    regimen: 'Planilla',
    regimenLaboral: 'Microempresa (REMYPE)',
    rango: 'Operario CNC',
    especialidad: 'Dobladora JFY / Durma',
    estado: 'Activo',
    anoIngreso: 2020,
    sueldoActualPen: 1700,
    sueldoObjetivoPen: 1850,
    movilidadMesPen: 104,
    canastaAnualPen: 180,
    gratificacionesAnualPen: 1804,
    essaludAnualPen: 1836,
    sctrSaludAnualPen: 250.92,
    sctrPensionAnualPen: 204,
    vidaLeyAnualPen: 102,
    liquidacionAnualPen: 850,
    liquidacionAcumuladaPen: 5100,
    horasEfectivasAnio: 2291.14,
    costoAnualPen: 27514.28,
    costoHoraActualPen: 12.01,
    costoHoraObjetivoPen: 13.00,
    costoHe25Pen: 9.85,
    costoHe35Pen: 10.64,
    motivoObjetivo: 'Especialista en plegado CNC JFY y Durma.',
  },
  {
    id: 7,
    nombre: 'Litano Castillo Edi Omar',
    dni: '43656057',
    regimen: 'Planilla',
    regimenLaboral: 'Microempresa (REMYPE)',
    rango: 'Especialista Senior',
    especialidad: 'Pintor Electrostático y Soldador Homologado',
    estado: 'Activo',
    anoIngreso: 2018,
    sueldoActualPen: 2400,
    sueldoObjetivoPen: 2500,
    movilidadMesPen: 156,
    canastaAnualPen: 180,
    gratificacionesAnualPen: 2556,
    essaludAnualPen: 2592,
    sctrSaludAnualPen: 354.24,
    sctrPensionAnualPen: 288,
    vidaLeyAnualPen: 144,
    liquidacionAnualPen: 1200,
    liquidacionAcumuladaPen: 9600,
    horasEfectivasAnio: 2291.14,
    costoAnualPen: 40438.28,
    costoHoraActualPen: 17.65,
    costoHoraObjetivoPen: 18.35,
    costoHe25Pen: 13.90,
    costoHe35Pen: 15.02,
    motivoObjetivo: 'Responsable titular de cabina de pintura en polvo, horno y soldadura crítica.',
  },
  {
    id: 8,
    nombre: 'Ismael',
    dni: 'SIN-DNI-08',
    regimen: 'Honorarios',
    regimenLaboral: 'Locación / Recibo por Honorarios',
    rango: 'Ayudante',
    especialidad: 'Ayudante de Planta y Habilitado',
    estado: 'Activo',
    anoIngreso: 2024,
    sueldoActualPen: 1350,
    sueldoObjetivoPen: 1350,
    movilidadMesPen: 0,
    canastaAnualPen: 180,
    gratificacionesAnualPen: 0,
    essaludAnualPen: 0,
    sctrSaludAnualPen: 0,
    sctrPensionAnualPen: 0,
    vidaLeyAnualPen: 0,
    liquidacionAnualPen: 0,
    liquidacionAcumuladaPen: 0,
    horasEfectivasAnio: 2291.14,
    costoAnualPen: 16380,
    costoHoraActualPen: 7.15,
    costoHoraObjetivoPen: 7.15,
    costoHe25Pen: 7.82,
    costoHe35Pen: 8.45,
    motivoObjetivo: 'Apoyo en habilitado, decapado manual y despacho.',
  },
  {
    id: 9,
    nombre: 'Gilberto',
    dni: 'SIN-DNI-09',
    regimen: 'Honorarios',
    regimenLaboral: 'Locación / Recibo por Honorarios',
    rango: 'Ayudante',
    especialidad: 'Ayudante de Planta y Doblado',
    estado: 'Activo',
    anoIngreso: 2024,
    sueldoActualPen: 1350,
    sueldoObjetivoPen: 1350,
    movilidadMesPen: 0,
    canastaAnualPen: 180,
    gratificacionesAnualPen: 0,
    essaludAnualPen: 0,
    sctrSaludAnualPen: 0,
    sctrPensionAnualPen: 0,
    vidaLeyAnualPen: 0,
    liquidacionAnualPen: 0,
    liquidacionAcumuladaPen: 0,
    horasEfectivasAnio: 2291.14,
    costoAnualPen: 16380,
    costoHoraActualPen: 7.15,
    costoHoraObjetivoPen: 7.15,
    costoHe25Pen: 7.82,
    costoHe35Pen: 8.45,
    motivoObjetivo: 'Apoyo en prensa excéntrica y armado.',
  },
  {
    id: 10,
    nombre: 'Puma Toledo Mauro',
    dni: 'SIN-DNI-10',
    regimen: 'Honorarios',
    regimenLaboral: 'Locación / Recibo por Honorarios',
    rango: 'Jefe de Campo',
    especialidad: 'Jefe de campo e instalaciones in situ',
    estado: 'Activo',
    anoIngreso: 2021,
    sueldoActualPen: 1130,
    sueldoObjetivoPen: 1500,
    movilidadMesPen: 0,
    canastaAnualPen: 180,
    gratificacionesAnualPen: 0,
    essaludAnualPen: 0,
    sctrSaludAnualPen: 0,
    sctrPensionAnualPen: 0,
    vidaLeyAnualPen: 0,
    liquidacionAnualPen: 0,
    liquidacionAcumuladaPen: 0,
    horasEfectivasAnio: 2291.14,
    costoAnualPen: 13740,
    costoHoraActualPen: 6.00,
    costoHoraObjetivoPen: 7.94,
    costoHe25Pen: 6.55,
    costoHe35Pen: 7.07,
    motivoObjetivo: 'Supervisión de montaje en galpones avícolas y entregas.',
  },
  {
    id: 11,
    nombre: 'Fernando',
    dni: 'SIN-DNI-11',
    regimen: 'Honorarios',
    regimenLaboral: 'Locación / Recibo por Honorarios',
    rango: 'Ayudante',
    especialidad: 'Ayudante de Soldadura y Acabado',
    estado: 'Activo',
    anoIngreso: 2024,
    sueldoActualPen: 1350,
    sueldoObjetivoPen: 1350,
    movilidadMesPen: 0,
    canastaAnualPen: 180,
    gratificacionesAnualPen: 0,
    essaludAnualPen: 0,
    sctrSaludAnualPen: 0,
    sctrPensionAnualPen: 0,
    vidaLeyAnualPen: 0,
    liquidacionAnualPen: 0,
    liquidacionAcumuladaPen: 0,
    horasEfectivasAnio: 2291.14,
    costoAnualPen: 16380,
    costoHoraActualPen: 7.15,
    costoHoraObjetivoPen: 7.15,
    costoHe25Pen: 7.82,
    costoHe35Pen: 8.45,
    motivoObjetivo: 'Apoyo en celdas de soldadura de punto y MIG.',
  },
  {
    id: 12,
    nombre: 'Puma Toledo José Benjamín',
    dni: '72510459',
    regimen: 'Planilla',
    regimenLaboral: 'Microempresa (REMYPE)',
    rango: 'Comercial / Diseño',
    especialidad: 'Comercialización línea avícola, Gestor de cuentas, Diseñador CAD Jr.',
    estado: 'Activo',
    anoIngreso: 2021,
    sueldoActualPen: 1130,
    sueldoObjetivoPen: 1600,
    movilidadMesPen: 0,
    canastaAnualPen: 180,
    gratificacionesAnualPen: 1130,
    essaludAnualPen: 1220.4,
    sctrSaludAnualPen: 166.79,
    sctrPensionAnualPen: 135.6,
    vidaLeyAnualPen: 67.8,
    liquidacionAnualPen: 565,
    liquidacionAcumuladaPen: 2825,
    horasEfectivasAnio: 2291.14,
    costoAnualPen: 17127.29,
    costoHoraActualPen: 7.48,
    costoHoraObjetivoPen: 10.55,
    costoHe25Pen: 6.55,
    costoHe35Pen: 7.07,
    motivoObjetivo: 'Gestión comercial avícola y modelado CAD inicial.',
  },
  {
    id: 13,
    nombre: 'Puma Toledo Jorge Vidal',
    dni: '72510447',
    regimen: 'Planilla',
    regimenLaboral: 'Microempresa (REMYPE)',
    rango: 'Dirección',
    especialidad: 'Gerencia CFO / Finanzas y Administración',
    estado: 'Activo',
    anoIngreso: 2017,
    sueldoActualPen: 1130,
    sueldoObjetivoPen: 2500,
    movilidadMesPen: 0,
    canastaAnualPen: 180,
    gratificacionesAnualPen: 1130,
    essaludAnualPen: 1220.4,
    sctrSaludAnualPen: 166.79,
    sctrPensionAnualPen: 135.6,
    vidaLeyAnualPen: 67.8,
    liquidacionAnualPen: 565,
    liquidacionAcumuladaPen: 4520,
    horasEfectivasAnio: 2291.14,
    costoAnualPen: 17127.29,
    costoHoraActualPen: 7.48,
    costoHoraObjetivoPen: 16.40,
    costoHe25Pen: 6.55,
    costoHe35Pen: 7.07,
    motivoObjetivo: 'Gerencia financiera y control de tesorería.',
  },
  {
    id: 14,
    nombre: 'Cieza Luján Josué',
    dni: '76098565',
    regimen: 'Honorarios',
    regimenLaboral: 'Locación / Ingeniería & ERP',
    rango: 'Analista de Costos / IT',
    especialidad: 'Cotizador, Analista de costos y presupuesto, Proyecciones, IT/CAD, Desarrollo ERP/CRM, Analista Comercial',
    estado: 'Activo',
    anoIngreso: 2025,
    sueldoActualPen: 1300,
    sueldoObjetivoPen: 2200,
    movilidadMesPen: 0,
    canastaAnualPen: 180,
    gratificacionesAnualPen: 0,
    essaludAnualPen: 0,
    sctrSaludAnualPen: 0,
    sctrPensionAnualPen: 0,
    vidaLeyAnualPen: 0,
    liquidacionAnualPen: 0,
    liquidacionAcumuladaPen: 0,
    horasEfectivasAnio: 2291.14,
    costoAnualPen: 15780,
    costoHoraActualPen: 6.89,
    costoHoraObjetivoPen: 11.60,
    costoHe25Pen: 7.53,
    costoHe35Pen: 8.13,
    motivoObjetivo: 'Arquitecto del sistema de costeo Grist/Go, analista comercial y control de procesos.',
  },
  {
    id: 15,
    nombre: 'Puma Toledo Rafael',
    dni: 'SIN-DNI-15',
    regimen: 'Honorarios',
    regimenLaboral: 'Locación / Recibo por Honorarios',
    rango: 'Logística',
    especialidad: 'Encargado de Almacén y Despacho de Insumos',
    estado: 'Activo',
    anoIngreso: 2023,
    sueldoActualPen: 1300,
    sueldoObjetivoPen: 1500,
    movilidadMesPen: 0,
    canastaAnualPen: 180,
    gratificacionesAnualPen: 0,
    essaludAnualPen: 0,
    sctrSaludAnualPen: 0,
    sctrPensionAnualPen: 0,
    vidaLeyAnualPen: 0,
    liquidacionAnualPen: 0,
    liquidacionAcumuladaPen: 0,
    horasEfectivasAnio: 2291.14,
    costoAnualPen: 15780,
    costoHoraActualPen: 6.89,
    costoHoraObjetivoPen: 7.94,
    costoHe25Pen: 7.53,
    costoHe35Pen: 8.13,
    motivoObjetivo: 'Control de stock de alambres, planchas, discos y químicos Pharus.',
  },
];

// Adaptación directa de los operarios de planta reales para el motor PayrollTareoView
export const REAL_OPERATORS_FROM_GRIST: PlantOperator[] = REAL_GRIST_WORKERS.slice(0, 11).map(
  (w, idx) => ({
    id: `op-grist-${w.id}`,
    dni: w.dni,
    fullName: w.nombre,
    role:
      w.id === 5
        ? 'Supervisor de Planta'
        : w.id === 7
        ? 'Pintor Electrostático'
        : w.id === 2
        ? 'Soldador Homologado MIG/TIG'
        : w.id === 1 || w.id === 6
        ? 'Operador CNC Punzonadora/Plegadora'
        : 'Operario Decapado y Acabado',
    area:
      w.id === 1
        ? 'Corte y Punzonado'
        : w.id === 6
        ? 'Plegado y Prensas'
        : w.id === 7
        ? 'Pintura y Decapado'
        : w.id === 5
        ? 'Supervisión'
        : 'Soldadura y Armado',
    baseMonthlySalaryPen: w.sueldoActualPen,
    hasFamilyAllowance: false,
    sctrRiskPct: w.regimen === 'Planilla' ? 2.23 : 0,
    monthlyBaseHours: 191,
    loggedRegularHoursWeek: 48,
    loggedOvertime25HoursWeek: idx % 2 === 0 ? 4 : 2,
    loggedOvertime35HoursWeek: idx === 1 ? 2 : 0,
    activeProductionId: idx % 2 === 0 ? 'prod-mobilia-sep' : 'prod-prodac-jaulas',
    attendanceStatus: w.estado === 'En descanso médico' ? 'Licencia / Descanso' : 'En Planta',
  })
);

// Registro real de Ausencias y Accidentes de 3VVebW7KYBD6 (tabla Ausencias) + historial SST
export const REAL_GRIST_ACCIDENTS: GristAccidentAbsenceRecord[] = [
  {
    id: 'aus-grist-01',
    workerId: 1,
    workerName: 'Mejía Capiso Alexander',
    workerDni: '70019740',
    workerSpecialty: 'Láser Juggernaut + Guillotina CNC',
    tipo: 'Accidente_laboral',
    fechaSalida: '2026-06-03',
    horaSalida: '14:13',
    fechaRetorno: '2026-06-18',
    diasIncapacidad: 15,
    cubreSeguroSctr: true,
    estadoReembolso: 'En_tramite',
    horasDebidas: 0,
    horasRecuperadas: 0,
    costoAsumidoEmpresaPen: 905.0,
    reembolsoSctrEstimadoPen: 0,
    nota: 'Registro Real Grist #1: Salió 14:13. Empleador paga primeros 20 días; SCTR cubre desde día 21.',
  },
  {
    id: 'aus-grist-02',
    workerId: 6,
    workerName: 'Torres Aparco Rubén Pedro',
    workerDni: '10754532',
    workerSpecialty: 'Dobladora JFY / Durma',
    tipo: 'Permiso_recuperable',
    fechaSalida: '2026-09-14',
    horaSalida: '15:00',
    fechaRetorno: '2026-09-15',
    diasIncapacidad: 0,
    cubreSeguroSctr: false,
    estadoReembolso: 'Cerrado',
    horasDebidas: 3.5,
    horasRecuperadas: 3.5,
    costoAsumidoEmpresaPen: 0,
    reembolsoSctrEstimadoPen: 0,
    nota: 'Permiso médico personal de media tarde; horas compensadas en turno sábado.',
  },
];

// Órdenes de Producción (OP) y Pedidos de Planta (Mobilia dado por terminado/entregado; activo Shop Smart 001-2026-SS y Prodac)
export const REAL_GRIST_CONTRACTS: GristContractOrderRecord[] = [
  {
    id: 'ped-ss-230-lote1',
    numeroCliente: '001-2026-SS · LOTE 1',
    numeroOp: 'OP-2026-0230-L1',
    cotizacionRef: 'COT-230-2026 (Anexo A Lote 1)',
    cliente: 'SHOP SMART RETAIL SUPPLY S.A.C.',
    ruc: '20602582516',
    especialidad: 'Retail / Alambre',
    descripcion:
      'Contrato 001-2026-SS (Lote 1): Mesa Primer Nivel (34), Cabecera Baja (9), Cabecera Alta (9), Caballete Alto (17) — Pintura RAL 7021',
    fechaEmision: '2026-10-23',
    fechaEntrega: '2026-11-08',
    estado: 'En Producción',
    itemsCount: 4,
    unidadesTotales: 69,
    horasTrabajoEstimadas: 235.0,
    materialTotalMetros: 890.5,
    montoSinIgvPen: 25212.16,
    montoConIgvPen: 28857.84,
    avancePlantaPct: 68,
    notas:
      'Primer Lote del Contrato Marco N° 001-2026-SS (Cot. 230-2026 con 3% desc.). Recojo en planta domingo 08/11/2026 (7:30 a.m. – 5:00 p.m.).',
    proyeccionOct: 69,
    proyeccionNov: 69,
    proyeccionDic: 0,
  },
  {
    id: 'ped-ss-230-lote2',
    numeroCliente: '001-2026-SS · LOTE 2',
    numeroOp: 'OP-2026-0230-L2',
    cotizacionRef: 'COT-230-2026 (Anexo A Lote 2)',
    cliente: 'SHOP SMART RETAIL SUPPLY S.A.C.',
    ruc: '20602582516',
    especialidad: 'Retail / Alambre',
    descripcion:
      'Contrato 001-2026-SS (Lote 2 Final): Mesa Primer Nivel (20), Cabecera Baja (6), Cabecera Alta (6), Caballete Alto c/ Bandeja Superior (10)',
    fechaEmision: '2026-10-23',
    fechaEntrega: '2026-11-15',
    estado: 'Activa',
    itemsCount: 4,
    unidadesTotales: 42,
    horasTrabajoEstimadas: 150.0,
    materialTotalMetros: 560.0,
    montoSinIgvPen: 16695.13,
    montoConIgvPen: 19109.24,
    avancePlantaPct: 35,
    notas:
      'Segundo Lote y Entrega Final vinculante (Cláusula 5.3) del Contrato Marco N° 001-2026-SS. Saldo 50% (S/ 23,983.54) vence el 15/12/2026.',
    proyeccionOct: 0,
    proyeccionNov: 42,
    proyeccionDic: 0,
  },
  {
    id: 'ped-prodac-av03',
    numeroCliente: 'PRODAC-JL-500',
    numeroOp: 'OP-2026-0091',
    cotizacionRef: 'Av_Cotizaciones #3',
    cliente: 'PRODUCTOS DE ACERO CASSADO SA - PRODAC SA',
    ruc: '20254053822',
    especialidad: 'Avícola',
    descripcion: 'Prodac · Jaulas levante (500 módulos · Jaula Dos Niveles Automático)',
    fechaEmision: '2026-09-28',
    fechaEntrega: '2026-11-18',
    estado: 'En Producción',
    itemsCount: 44,
    unidadesTotales: 500,
    horasTrabajoEstimadas: 612.5,
    materialTotalMetros: 4850.0,
    montoSinIgvPen: 112200.0,
    montoConIgvPen: 132396.0,
    avancePlantaPct: 55,
    notas: '44 ítems de ingeniería avícola, 90 procesos y 148 líneas de material en Grist.',
    proyeccionOct: 150,
    proyeccionNov: 200,
    proyeccionDic: 150,
  },
  {
    id: 'ped-s02653',
    numeroCliente: 'S02653',
    numeroOp: 'OP-2026-0084-A',
    cotizacionRef: 'COT-MOB-S02653',
    cliente: 'Mobilia Industrial S.A.C.',
    ruc: '20518940211',
    especialidad: 'Retail / Alambre',
    descripcion: '[TERMINADO] Lote Exhibidores y Cestos de Alambre Retail (Septiembre - Bloque 1)',
    fechaEmision: '2026-09-18',
    fechaEntrega: '2026-10-23',
    estado: 'Entregada',
    itemsCount: 12,
    unidadesTotales: 145,
    horasTrabajoEstimadas: 186.5,
    materialTotalMetros: 1420.8,
    montoSinIgvPen: 14850.0,
    montoConIgvPen: 17523.0,
    avancePlantaPct: 100,
    notas: 'Terminado y entregado (Campaña Mobilia Septiembre cerrada).',
    proyeccionOct: 0,
    proyeccionNov: 0,
    proyeccionDic: 0,
  },
  {
    id: 'ped-s02692',
    numeroCliente: 'S02692',
    numeroOp: 'OP-2026-0084-B',
    cotizacionRef: 'COT-MOB-S02692',
    cliente: 'Mobilia Industrial S.A.C.',
    ruc: '20518940211',
    especialidad: 'Retail / Alambre',
    descripcion: '[TERMINADO] Canastillas de 450m y Ganchos Dobles para Góndola',
    fechaEmision: '2026-09-19',
    fechaEntrega: '2026-10-23',
    estado: 'Entregada',
    itemsCount: 8,
    unidadesTotales: 108,
    horasTrabajoEstimadas: 142.0,
    materialTotalMetros: 913.68,
    montoSinIgvPen: 11240.0,
    montoConIgvPen: 13263.2,
    avancePlantaPct: 100,
    notas: 'Terminado y entregado (Incluyó canastillas de 450m y separadores).',
    proyeccionOct: 0,
    proyeccionNov: 0,
    proyeccionDic: 0,
  },
  {
    id: 'ped-s02654',
    numeroCliente: 'S02654',
    numeroOp: 'OP-2026-0084-C',
    cotizacionRef: '207-2026',
    cliente: 'Mobilia Industrial S.A.C.',
    ruc: '20518940211',
    especialidad: 'Retail / Alambre',
    descripcion: '[TERMINADO] SEPARADOR C CONTINUO 0.30X1.30X0.80 + Accesorios Retail',
    fechaEmision: '2026-09-20',
    fechaEntrega: '2026-10-24',
    estado: 'Entregada',
    itemsCount: 9,
    unidadesTotales: 84,
    horasTrabajoEstimadas: 94.5,
    materialTotalMetros: 628.42,
    montoSinIgvPen: 3453.48,
    montoConIgvPen: 4075.11,
    avancePlantaPct: 100,
    notas: 'Terminado y entregado (incluyó las 4 unidades adicionales de separador C).',
    proyeccionOct: 0,
    proyeccionNov: 0,
    proyeccionDic: 0,
  },
  {
    id: 'ped-s02681',
    numeroCliente: 'S02681',
    numeroOp: 'OP-2026-0084-D',
    cotizacionRef: 'COT-MOB-S02681',
    cliente: 'Mobilia Industrial S.A.C.',
    ruc: '20518940211',
    especialidad: 'Retail / Alambre',
    descripcion: '[TERMINADO] Exhibidor de Plato Grande y Barandillas de 100x50',
    fechaEmision: '2026-09-22',
    fechaEntrega: '2026-10-29',
    estado: 'Entregada',
    itemsCount: 11,
    unidadesTotales: 126,
    horasTrabajoEstimadas: 164.0,
    materialTotalMetros: 845.2,
    montoSinIgvPen: 12680.0,
    montoConIgvPen: 14962.4,
    avancePlantaPct: 100,
    notas: 'Terminado y entregado (Campaña Mobilia cerrada).',
    proyeccionOct: 0,
    proyeccionNov: 0,
    proyeccionDic: 0,
  },
  {
    id: 'ped-s02738',
    numeroCliente: 'S02738',
    numeroOp: 'OP-2026-0084-E',
    cotizacionRef: '208-2026',
    cliente: 'Mobilia Industrial S.A.C.',
    ruc: '20518940211',
    especialidad: 'Retail / Alambre',
    descripcion: '[TERMINADO] Rejillas, Ganchos para Blister y Cestos Continuos',
    fechaEmision: '2026-09-25',
    fechaEntrega: '2026-10-25',
    estado: 'Entregada',
    itemsCount: 10,
    unidadesTotales: 96,
    horasTrabajoEstimadas: 112.0,
    materialTotalMetros: 540.0,
    montoSinIgvPen: 8920.0,
    montoConIgvPen: 10525.6,
    avancePlantaPct: 100,
    notas: 'Terminado y entregado (Campaña Mobilia cerrada).',
    proyeccionOct: 0,
    proyeccionNov: 0,
    proyeccionDic: 0,
  },
  {
    id: 'ped-s02740-46',
    numeroCliente: 'S02740-S02746',
    numeroOp: 'OP-2026-0084-F',
    cotizacionRef: 'COT-MOB-MULT',
    cliente: 'Mobilia Industrial S.A.C.',
    ruc: '20518940211',
    especialidad: 'Retail / Alambre',
    descripcion: '[TERMINADO] Consolidado S02740 al S02746 + S02756 / S02728 / S02761 / S02752',
    fechaEmision: '2026-09-28',
    fechaEntrega: '2026-11-05',
    estado: 'Entregada',
    itemsCount: 13,
    unidadesTotales: 118,
    horasTrabajoEstimadas: 158.0,
    materialTotalMetros: 790.5,
    montoSinIgvPen: 15400.0,
    montoConIgvPen: 18172.0,
    avancePlantaPct: 100,
    notas: 'Terminado y entregado (Campaña Mobilia cerrada).',
    proyeccionOct: 0,
    proyeccionNov: 0,
    proyeccionDic: 0,
  },
  {
    id: 'ped-shopsmart-186',
    numeroCliente: '186-2026 / OP-0087',
    numeroOp: 'OP-2026-0087',
    cotizacionRef: '186-2026',
    cliente: 'SHOP SMART RETAIL SUPPLY S.A.C.',
    ruc: '20602582516',
    especialidad: 'Pintura Electrostática',
    descripcion: '[TERMINADO] Shop Smart: 3 muebles (OP-2026-0087) + 4 piezas (OP-2026-0088)',
    fechaEmision: '2026-09-24',
    fechaEntrega: '2026-10-19',
    estado: 'Entregada',
    itemsCount: 7,
    unidadesTotales: 7,
    horasTrabajoEstimadas: 18.5,
    materialTotalMetros: 34.2,
    montoSinIgvPen: 1890.0,
    montoConIgvPen: 2230.2,
    avancePlantaPct: 100,
    notas: 'Servicio previo entregado y liquidado.',
    proyeccionOct: 0,
    proyeccionNov: 0,
    proyeccionDic: 0,
  },
];

// ============================================================================
// PROGRAMA 05: CONTRATOS MARCO Y LEGALES (estrumetal-contratos-marco.exe)
// Único Contrato Activo Real: CONTRATO MARCO N° 001-2026-SS (Cotización N° 230-2026)
// ============================================================================

export interface FrameworkContractLineItem {
  id: string;
  itemNumber: number;
  name: string;
  technicalSpec: string;
  dimensionsMeters: string;
  paintSpec: string;
  qtyTotal: number;
  qtyLote1: number;
  qtyLote2: number;
  unitPriceSinIgvPen: number;
  totalSinIgvPen: number;
  planoPageInAnexoC: number;
  pdfPageNumber: number;
}

export interface FrameworkContractBatchSchedule {
  batchNumber: number;
  label: string;
  pickupDateText: string;
  pickupDateIso: string;
  pickupWindow: string;
  totalUnits: number;
  itemsBreakdown: string;
  status: 'En Fabricación' | 'Programado' | 'Entregado';
}

export interface FrameworkContractClause {
  number: string;
  title: string;
  summary: string;
  keyMetric?: string;
}

export interface FrameworkContractSuccessiveOrder {
  id: string;
  orderNumber: string;
  quotationNumber: string;
  date: string;
  description: string;
  units: number;
  totalWithIgvPen: number;
  status: 'Primer Pedido (En Ejecución)' | 'Pedido Sucesivo';
}

export interface FrameworkContractRecord {
  id: string;
  contractCode: string;
  title: string;
  subtitle: string;
  status: 'ACTIVO — EN EJECUCIÓN' | 'FINALIZADO';
  signedDate: string;
  city: string;
  pdfAssetUrl: string;
  supplier: {
    razonSocial: string;
    ruc: string;
    address: string;
    legalRepName: string;
    legalRepRole: string;
    legalRepDni: string;
    commercialContact: string;
    emails: string[];
  };
  client: {
    razonSocial: string;
    ruc: string;
    address: string;
    legalRepName: string;
    legalRepRole: string;
    legalRepDni: string;
    commercialContacts: string[];
    emails: string[];
  };
  financials: {
    quotationCode: string;
    quotationDate: string;
    subtotalSinIgvPen: number;
    igvPct: number;
    totalQuotedWithIgvPen: number;
    conditionalDiscountPct: number;
    conditionalDiscountAmountPen: number;
    finalTotalWithIgvPen: number;
    advancePct: number;
    advanceAmountPen: number;
    advanceDueDate: string;
    advanceStatus: 'Recibido / Confirmado' | 'Pendiente';
    balancePct: number;
    balanceAmountPen: number;
    balanceCreditDays: number;
    balanceDueDate: string;
    balanceStatus: 'Por Vencer (15/12/2026)' | 'Pagado';
    dailyMoratoryInterestPct: number;
    dailyMoratoryInterestPen: number;
    dailyDelayPenaltyPct: number;
    maxDelayPenaltyPct: number;
    maxDelayPenaltyCapPen: number;
    freeStorageDaysAfterNotice: number;
    warrantyMonths: number;
  };
  items: FrameworkContractLineItem[];
  batches: FrameworkContractBatchSchedule[];
  clauses: FrameworkContractClause[];
  ordersUnderContract: FrameworkContractSuccessiveOrder[];
}

export const REAL_FRAMEWORK_CONTRACTS: FrameworkContractRecord[] = [
  {
    id: 'contrato-001-2026-ss',
    contractCode: '001-2026-SS',
    title: 'CONTRATO MARCO DE FABRICACIÓN Y SUMINISTRO N° 001-2026-SS',
    subtitle:
      'Primer Pedido: Mesas y Caballetes para Retail — Cotización N° 230-2026 (111 Unidades)',
    status: 'ACTIVO — EN EJECUCIÓN',
    signedDate: '2026-10-23',
    city: 'Villa El Salvador, Lima',
    pdfAssetUrl:
      '/assets/aistudio/Contrato_Marco_001-2026-SS__Cot_230__-_Cia._Estrumetal_-_Shop_Smart_Retail_Supply__3__cb2351fc.pdf',
    supplier: {
      razonSocial: 'CIA. ESTRUMETAL S.A.C.',
      ruc: '20555485019',
      address:
        'Av. Pedro Huilca – Parcela 1 Mz. G Lote 7, Parque Industrial, Villa El Salvador, Lima',
      legalRepName: 'Jorge Vidal Puma Toledo',
      legalRepRole: 'Gerente General',
      legalRepDni: '72510447',
      commercialContact: 'José Benjamín Puma Toledo (Gerente Comercial)',
      emails: [
        'dimser_sac@yahoo.es',
        'jorge.puma@ciaestrumetal.com',
        'jose.puma@ciaestrumetal.com',
        'josue.cieza@ciaestrumetal.com',
      ],
    },
    client: {
      razonSocial: 'SHOP SMART RETAIL SUPPLY S.A.C.',
      ruc: '20602582516',
      address:
        'Calle Los Cedros Mz. K Lt. 15-A, Urb. Huertos de Villena, Pachacamac, Lima',
      legalRepName: 'Nevenca Stojicic Egg',
      legalRepRole: 'Gerente General',
      legalRepDni: '04338991',
      commercialContacts: ['Sr. Rufino Fernández Salazar', 'Sra. Rocío Guzmán'],
      emails: [
        'nevenka.stojicic@srs.pe',
        'rocio.guzman@srs.pe',
        'rufino.fernandez@srs.pe',
      ],
    },
    financials: {
      quotationCode: '230-2026',
      quotationDate: '2026-10-23',
      subtotalSinIgvPen: 41907.29,
      igvPct: 18,
      totalQuotedWithIgvPen: 49450.6,
      conditionalDiscountPct: 3,
      conditionalDiscountAmountPen: 1483.52,
      finalTotalWithIgvPen: 47967.08,
      advancePct: 50,
      advanceAmountPen: 23983.54,
      advanceDueDate: '2026-10-23',
      advanceStatus: 'Recibido / Confirmado',
      balancePct: 50,
      balanceAmountPen: 23983.54,
      balanceCreditDays: 30,
      balanceDueDate: '2026-12-15',
      balanceStatus: 'Por Vencer (15/12/2026)',
      dailyMoratoryInterestPct: 0.1,
      dailyMoratoryInterestPen: 23.98,
      dailyDelayPenaltyPct: 0.5,
      maxDelayPenaltyPct: 5.0,
      maxDelayPenaltyCapPen: 2398.35,
      freeStorageDaysAfterNotice: 5,
      warrantyMonths: 12,
    },
    items: [
      {
        id: 'item-230-1',
        itemNumber: 1,
        name: 'MESA PRIMER NIVEL',
        technicalSpec:
          'Fabricada con tubo rectangular 2" x 1" x 1.2 mm y tubo cuadrado 3/4" x 1.2 mm. Tarima baja estructura con tubo rect. 2x1" y tubos centrales 3/4" x 1.5 mm. Incluye corte, armado, soldadura, acabado e instalación de regatones.',
        dimensionsMeters: '1.32 x 0.50 x 0.50 m',
        paintSpec: 'Pintura electrostática RAL 7021 (gris negro)',
        qtyTotal: 54,
        qtyLote1: 34,
        qtyLote2: 20,
        unitPriceSinIgvPen: 324.92,
        totalSinIgvPen: 17545.81,
        planoPageInAnexoC: 2,
        pdfPageNumber: 13,
      },
      {
        id: 'item-230-2',
        itemNumber: 2,
        name: 'CABECERA MESA BAJA',
        technicalSpec:
          'Fabricada con tubo rectangular 2" x 1" x 1.2 mm y tubo cuadrado 3/4" x 1.2 mm. Tarima baja con tubos centrales de 3/4" x 1.5 mm. Incluye corte, armado, soldadura, acabado e instalación de regatones.',
        dimensionsMeters: '1.32 x 0.70 x 0.50 m',
        paintSpec: 'Pintura electrostática RAL 7021 (gris negro)',
        qtyTotal: 15,
        qtyLote1: 9,
        qtyLote2: 6,
        unitPriceSinIgvPen: 396.28,
        totalSinIgvPen: 5944.17,
        planoPageInAnexoC: 4,
        pdfPageNumber: 15,
      },
      {
        id: 'item-230-3',
        itemNumber: 3,
        name: 'CABECERA MESA ALTA',
        technicalSpec:
          'Fabricada con tubo rectangular 2" x 1" x 1.2 mm con ángulos de fierro e=2 mm. Incluye proceso de corte, armado, soldadura, acabado e instalación de regatones según plano.',
        dimensionsMeters: '1.39 x 0.50 x 0.70 m',
        paintSpec: 'Pintura electrostática RAL 7021 (gris negro)',
        qtyTotal: 15,
        qtyLote1: 9,
        qtyLote2: 6,
        unitPriceSinIgvPen: 267.87,
        totalSinIgvPen: 4017.99,
        planoPageInAnexoC: 3,
        pdfPageNumber: 14,
      },
      {
        id: 'item-230-4',
        itemNumber: 4,
        name: 'CABALLETE ALTO',
        technicalSpec:
          'Fabricado con tubo rectangular 2" x 1" x 1.2 mm y plancha de fierro Ø 2 mm. Incluye proceso de corte, armado, soldadura, acabado e instalación de regatones según plano.',
        dimensionsMeters: '1.39 x 1.45 x 1.18 m',
        paintSpec: 'Pintura electrostática RAL 7021 (gris negro)',
        qtyTotal: 17,
        qtyLote1: 17,
        qtyLote2: 0,
        unitPriceSinIgvPen: 486.65,
        totalSinIgvPen: 8273.08,
        planoPageInAnexoC: 1,
        pdfPageNumber: 12,
      },
      {
        id: 'item-230-5',
        itemNumber: 5,
        name: 'CABALLETE ALTO CON BANDEJA SUPERIOR',
        technicalSpec:
          'Fabricado con tubo rectangular 2" x 1" x 1.2 mm y tubo cuadrado 3/4" x 1.2 mm. Incluye proceso de corte, armado, soldadura, acabado e instalación de regatones según plano.',
        dimensionsMeters: '1.39 x 1.45 x 1.18 m',
        paintSpec: 'Pintura electrostática RAL 7021 (gris negro)',
        qtyTotal: 10,
        qtyLote1: 0,
        qtyLote2: 10,
        unitPriceSinIgvPen: 612.62,
        totalSinIgvPen: 6126.23,
        planoPageInAnexoC: 5,
        pdfPageNumber: 16,
      },
    ],
    batches: [
      {
        batchNumber: 1,
        label: 'Lote 1 (Anexo A)',
        pickupDateText: 'Domingo 8 de noviembre de 2026, durante la jornada de recojo',
        pickupDateIso: '2026-11-08',
        pickupWindow:
          '7:30 a.m. a 5:00 p.m. (Sin atención en descanso de 12:30 p.m. a 1:30 p.m.)',
        totalUnits: 69,
        itemsBreakdown:
          'Mesa Primer Nivel (34), Cabecera Mesa Baja (9), Cabecera Mesa Alta (9), Caballete Alto (17)',
        status: 'En Fabricación',
      },
      {
        batchNumber: 2,
        label: 'Lote 2 — Entrega Final (Anexo A / Cláusula 5.3)',
        pickupDateText:
          'Domingo 15 de noviembre de 2026, al finalizar la jornada laboral',
        pickupDateIso: '2026-11-15',
        pickupWindow:
          '7:30 a.m. a 5:00 p.m. (Sin atención en descanso de 12:30 p.m. a 1:30 p.m.)',
        totalUnits: 42,
        itemsBreakdown:
          'Mesa Primer Nivel (20), Cabecera Mesa Baja (6), Cabecera Mesa Alta (6), Caballete Alto con Bandeja Superior (10)',
        status: 'Programado',
      },
    ],
    clauses: [
      {
        number: 'Cláusula 1ª y 2ª',
        title: 'Antecedentes, Objeto e Identificación Contractual (001-2026-SS)',
        summary:
          'Regula el Primer Pedido (Cotización N° 230-2026 de 23/10/2026) y establece el marco contractual para Pedidos Sucesivos. Todo documento debe citar "Contrato N° 001-2026-SS".',
        keyMetric: 'Código: 001-2026-SS',
      },
      {
        number: 'Cláusula 3ª y 8ª',
        title: 'Precio, Alcance Técnico (RAL 7021) y Descuento Condicionado (3%)',
        summary:
          'Precio cotizado con IGV S/ 49,450.60 menos 3% de descuento (S/ 1,483.52) = S/ 47,967.08. Incluye corte, armado, soldadura, pintura electrostática RAL 7021, regatones y embalaje anti-polvo. No incluye flete.',
        keyMetric: 'S/ 47,967.08 (IGV inc.)',
      },
      {
        number: 'Cláusula 4ª',
        title: 'Forma de Pago, Condición Suspensiva e Interés Moratorio (0.1% diario)',
        summary:
          'Adelanto 50% (S/ 23,983.54) hasta el 23/10/2026 y Saldo 50% (S/ 23,983.54) a 30 días de la entrega final (15/12/2026). Mora genera 0.1% diario (S/ 23.98/día sobre el saldo). Aceleración a los 30 días de mora.',
        keyMetric: '50% Adelanto / 50% a 30d',
      },
      {
        number: 'Cláusula 5ª y 7ª',
        title: 'Plazo, Cronograma en 2 Lotes, Recojo en Planta y Almacenaje (5 días)',
        summary:
          'Entrega en planta Estrumetal (Villa El Salvador) sin flete. Lote 1 (69 und): 08/11/2026; Lote 2 Final (42 und): 15/11/2026. Si el cliente no retira dentro de 5 días calendario tras aviso, aplica cobro de almacenaje.',
        keyMetric: 'Lote 1: 08/11 · Lote 2: 15/11',
      },
      {
        number: 'Cláusula 6ª y 9ª',
        title: 'Plano Aprobado (Anexo C) y Conformidad de Recepción (3 días)',
        summary:
          'Fabricación según Anexo C ("Muebles para tercerizado FyV.pdf" — 5 páginas). Firma de Guía de Remisión da conformidad visible; defectos no visibles se reportan dentro de 3 días calendario.',
        keyMetric: '5 Planos Aprobados',
      },
      {
        number: 'Cláusula 10ª',
        title: 'Garantía Estructural de 12 Meses y Remedio Escalonado',
        summary:
          '12 meses por defectos de soldadura, armado y acabado. Respuesta en 5 días hábiles y solución en 10 días calendario. No cubre desgaste de pintura por uso, químicos, humedad/salinidad ni daños de transporte del cliente.',
        keyMetric: '12 Meses Garantía',
      },
      {
        number: 'Cláusula 11ª',
        title: 'Demoras y Penalidad (0.5% diario con tope del 5%)',
        summary:
          'Penalidad por retraso imputable a Estrumetal: 0.5% diario sobre el importe de las tandas atrasadas, con tope máximo del 5% del contrato (S/ 2,398.35).',
        keyMetric: 'Tope máx: S/ 2,398.35',
      },
      {
        number: 'Cláusula 12ª a 16ª',
        title: 'Propiedad Intelectual, Confidencialidad (5 años), Resolución y Vigencia',
        summary:
          'Planos son propiedad del Cliente; utillajes y métodos son de Estrumetal. Reserva por 5 años. Resolución por falta de pago vía carta notarial (5 días) reteniendo adelanto como indemnización mínima.',
        keyMetric: 'Vigencia Marco Abierta',
      },
    ],
    ordersUnderContract: [
      {
        id: 'ord-001-2026-ss-p1',
        orderNumber: 'Primer Pedido · OC Shop Smart',
        quotationNumber: 'COT-230-2026',
        date: '2026-10-23',
        description:
          'Fabricación de 111 estructuras retail en acero con pintura electrostática RAL 7021 (54 Mesas Primer Nivel, 15 Cabeceras Bajas, 15 Cabeceras Altas, 17 Caballetes Altos, 10 Caballetes Altos c/ Bandeja)',
        units: 111,
        totalWithIgvPen: 47967.08,
        status: 'Primer Pedido (En Ejecución)',
      },
    ],
  },
];


// Curated subset of real fairs from Celindi Industrial (t7DqqgjZWW56 -> Calendario_Ferias) for immediate render
// (Full 374 records are loaded dynamically from /celindi-ferias-t7DqqgjZWW56.json)
export const INITIAL_CELINDI_FAIRS: CelindiFairRecord[] = [
  {
    id: 1,
    evento: 'FIMM 2026 — Feria Internacional de Metalmecánica / Expo Perú Industrial',
    fechaInicioTs: 1787184000,
    fechaFinTs: 1787356800,
    fechasDias: 'Jue 20, vie 21 y SÁBADO 22 de agosto · 11:00 a 19:00',
    disponibilidad: 'SÍ — cae sábado o domingo',
    sede: 'Convexia Expo Center Jockey, Lima',
    ciudad: 'Lima',
    sector: 'Industria y construcción',
    encaje: 'Alto',
    rol: 'Visitante',
    estado: 'Por confirmar',
    periodo: '2026 — ya pasó (mapear para 2027)',
    costoAcceso: 'Registro de visitantes en zappyn.com/e/expo-peru-industrial-2026-70',
    objetivo: 'LA feria clave. Tiene categoría Pintura y Recubrimiento: 300+ expositores, 20,000 visitantes (40% minería). Toda la cadena metalmecánica en un solo lugar.',
    organizador: 'FIMM Perú / Expo Perú Industrial',
    fechaVerificada: 'Confirmada',
    fuente: 'https://fimmperu.com/',
  },
  {
    id: 3,
    evento: 'EXPOMINA PERÚ 2026 (10ª edición)',
    fechaInicioTs: 1788912000,
    fechaFinTs: 1789084800,
    fechasDias: 'Mié 9, jue 10 y vie 11 de setiembre',
    disponibilidad: 'NO disponible — solo días hábiles',
    sede: 'Centro de Exposiciones Jockey, Santiago de Surco',
    ciudad: 'Lima',
    sector: 'Energía y minería',
    encaje: 'Alto',
    rol: 'Mandar a alguien',
    estado: 'Por confirmar',
    periodo: '2026 — ya pasó (mapear para 2027)',
    costoAcceso: 'Registro de visitante SIN COSTO en expominaperu.com',
    objetivo: '1,250 stands de proveedores mineros. Objetivo: 30 tarjetas de fabricantes con taller en Lima y tarifario de stand.',
    organizador: 'Expomina Perú',
    fechaVerificada: 'Confirmada',
    fuente: 'https://expominaperu.com/',
  },
  {
    id: 4,
    evento: 'Día Nacional del Cuy + ferias regionales agropecuarias',
    fechaInicioTs: 1791504000,
    fechaFinTs: 1791676800,
    fechasDias: 'Vie 9 al dom 11 de octubre',
    disponibilidad: 'Parcial — cae viernes o cierra fin de semana',
    sede: 'CaxaCuy (Cajamarca) · Expoagro (Arequipa) · De la Chacra a la Olla (Lima)',
    ciudad: 'Nacional (Lima, Cajamarca, Arequipa, Cusco)',
    sector: 'Agro y ganadería',
    encaje: 'Alto',
    rol: 'Visitante',
    estado: 'Por confirmar',
    periodo: '2026 — próxima',
    costoAcceso: 'Acceso libre en sedes locales',
    objetivo: 'Concentración de criadores organizados y asociaciones para línea de jaulas y galpones.',
    organizador: 'Asociaciones Regionales',
    fechaVerificada: 'Por confirmar',
    fuente: 'https://www.gov.br/agricultura/pt-br/assuntos/relacoes-internacionais/adidos-agricolas/peru/Feiras_Agropecuarias_Peru___Calendario.pdf',
  },
  {
    id: 5,
    evento: 'Figas & Vehigas 2026 — energía, gas e industrial',
    fechaInicioTs: 1792540800,
    fechaFinTs: 1792713600,
    fechasDias: 'Mié 21, jue 22 y vie 23 de octubre',
    disponibilidad: 'NO disponible — solo días hábiles',
    sede: 'Centro de Convenciones Jockey Plaza, Lima',
    ciudad: 'Lima',
    sector: 'Energía y minería',
    encaje: 'Bajo',
    rol: 'No asistir',
    estado: 'Por confirmar',
    periodo: '2026 — próxima',
    costoAcceso: 'Por consultar',
    objetivo: 'Sector energético y gasífero. Útil para proveedores de GLP industrial para horno electrostático.',
    organizador: 'Thais Corp',
    fechaVerificada: 'Confirmada',
    fuente: 'https://exposicionesjockey.pe/eventos/',
  },
];

// Insumos y Consumibles reales adicionales de 3VVebW7KYBD6 (tablas Insumos y Consumibles)
export const REAL_GRIST_RAW_MATERIALS: RawMaterialItem[] = [
  {
    id: 'mat-alambre-negro-3mm',
    sku: 'ALA-NEG-3MM',
    name: 'Alambre negro 3mm (rollo) — Se endereza y corta en planta',
    category: 'Tubos y Perfiles',
    unit: 'kg',
    pricePen: 3.7,
    priceUsd: 0.99,
    stockCurrent: 820,
    stockMin: 250,
    supplier: 'Industrias T&U SAC (Trefiar)',
    yieldNote: '0.0555 kg/m · Tabla Insumos Grist #1',
  },
  {
    id: 'mat-alambre-negro-4mm',
    sku: 'ALA-NEG-4MM',
    name: 'Alambre negro 4mm (rollo)',
    category: 'Tubos y Perfiles',
    unit: 'kg',
    pricePen: 3.7,
    priceUsd: 0.99,
    stockCurrent: 950,
    stockMin: 300,
    supplier: 'Industrias T&U SAC (Trefiar)',
    yieldNote: '0.0986 kg/m · Tabla Insumos Grist #2',
  },
  {
    id: 'mat-alambre-negro-5mm',
    sku: 'ALA-NEG-5MM',
    name: 'Alambre negro 5mm (rollo)',
    category: 'Tubos y Perfiles',
    unit: 'kg',
    pricePen: 3.7,
    priceUsd: 0.99,
    stockCurrent: 640,
    stockMin: 200,
    supplier: 'Industrias T&U SAC (Trefiar)',
    yieldNote: '0.1541 kg/m · Tabla Insumos Grist #3',
  },
  {
    id: 'mat-alambre-6mm-barra',
    sku: 'ALA-BAR-6MM',
    name: 'Alambre 6mm (barra 6m) — Renfer / Productos Transformados',
    category: 'Tubos y Perfiles',
    unit: 'barra 6m',
    pricePen: 6.31,
    priceUsd: 1.68,
    stockCurrent: 310,
    stockMin: 100,
    supplier: 'Productos Transformados',
    yieldNote: 'Tabla Insumos Grist #4',
  },
  {
    id: 'mat-alambre-8mm-barra',
    sku: 'ALA-BAR-8MM',
    name: 'Alambre 8mm (barra 6m)',
    category: 'Tubos y Perfiles',
    unit: 'barra 6m',
    pricePen: 16.0,
    priceUsd: 4.27,
    stockCurrent: 180,
    stockMin: 60,
    supplier: 'Productos Transformados',
    yieldNote: 'Tabla Insumos Grist #5',
  },
  {
    id: 'mat-platina-machina',
    sku: 'HER-PLAT-CESTO',
    name: 'Platina para machina de cesto (herramental base)',
    category: 'Planchas Acero',
    unit: 'unidad',
    pricePen: 20.0,
    priceUsd: 5.33,
    stockCurrent: 24,
    stockMin: 10,
    supplier: 'Habilitado Planta Estrumetal',
    yieldNote: 'Costeo pedidos Mobilia 18-set-2026 · Insumos #6',
  },
];
