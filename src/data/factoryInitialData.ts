export type WorkOrderStatus = 'En Cola' | 'En Proceso' | 'Pausada' | 'Control Calidad' | 'Completada';

export interface WorkOrder {
  id: string;
  code: string;
  productSku: string;
  productName: string;
  clientName: string;
  machineId: string;
  machineName: string;
  batchCode: string;
  targetQty: number;
  producedQty: number;
  scrapQty: number;
  priority: 'Urgente' | 'Alta' | 'Normal';
  status: WorkOrderStatus;
  dueDate: string;
}

export type InventoryCategory = 'Materia Prima' | 'Subensamble' | 'Producto Terminado' | 'Herramental';

export interface InventoryItem {
  sku: string;
  name: string;
  category: InventoryCategory;
  stockCurrent: number;
  stockMin: number;
  unit: string;
  location: string;
  unitCostUsd: number;
  supplier: string;
  updatedAt: string;
}

export interface BOMComponent {
  parentProductSku: string;
  parentProductName: string;
  componentSku: string;
  componentName: string;
  qtyPerUnit: number;
  unit: string;
  scrapFactorPct: number;
}

export interface MachineTelemetry {
  id: string;
  code: string;
  name: string;
  lineArea: string;
  protocol: 'Modbus TCP' | 'OPC-UA' | 'Profinet';
  endpointAddress: string;
  state: 'Operando' | 'Cambio de Molde' | 'Alarma Parada' | 'En Espera';
  activeOrderCode: string;
  oee: number;
  availability: number;
  performance: number;
  qualityRate: number;
  temperatureC: number;
  spindleRpm: number;
  cyclesPerMin: number;
  powerKw: number;
  lastHeartbeat: string;
  alarmDescription: string;
  holdingRegisters: { address: string; label: string; rawHex: string; value: string }[];
}

export interface QualityBatch {
  batchCode: string;
  orderCode: string;
  productName: string;
  inspector: string;
  sampleSize: number;
  toleranceMeasured: number;
  hardnessHrc: number;
  pressureBar: number;
  result: 'Aprobado' | 'Cuarentena' | 'Rechazado';
  notes: string;
  inspectedAt: string;
}

export interface KardexMovement {
  id: string;
  timestamp: string;
  sku: string;
  itemName: string;
  type: 'SALIDA_PRODUCCION' | 'ENTRADA_COMPRA' | 'ENTRADA_PT' | 'AJUSTE_INVENTARIO';
  quantity: number;
  reference: string;
  operator: string;
}

export interface ImportedZipModule {
  id: string;
  name: string;
  sourcePath: string;
  detectedType: 'Tabla SQL' | 'Módulo / Controlador' | 'Configuración / JSON' | 'Vista / UI';
  symbols: string[];
  generatedGoFile: string;
  generatedGoCode: string;
  lineCount: number;
}

export const INITIAL_WORK_ORDERS: WorkOrder[] = [
  {
    id: 'wo-1',
    code: 'OP-2026-0841',
    productSku: 'PT-BAR-300',
    productName: 'BARANDILLA 300 (Defensa GD Alambre 3mm y 5mm)',
    clientName: 'MOBILIA INDUSTRIAL S.A.C.',
    machineId: 'M-02',
    machineName: 'SOLD-PUNTO-02 (Soldadura por Punto)',
    batchCode: 'LT-2611-E01',
    targetQty: 300,
    producedQty: 210,
    scrapQty: 4,
    priority: 'Urgente',
    status: 'En Proceso',
    dueDate: '2026-11-12',
  },
  {
    id: 'wo-2',
    code: 'OP-2026-0842',
    productSku: 'PT-CAN-CHK',
    productName: 'CANASTILLA DE CHECKOUT (1500×500×850mm)',
    clientName: 'SHOP SMART RETAIL SUPPLY S.A.C.',
    machineId: 'M-05',
    machineName: 'HORNO-CELINDI-05 (Pintura Electrostática 6m)',
    batchCode: 'LT-2611-E02',
    targetQty: 100,
    producedQty: 75,
    scrapQty: 1,
    priority: 'Alta',
    status: 'En Proceso',
    dueDate: '2026-11-14',
  },
  {
    id: 'wo-3',
    code: 'OP-2026-0843',
    productSku: 'PT-GAN-ESP',
    productName: 'GANCHERA ESPINA DE PESCADO DOBLE',
    clientName: 'ESTRUMETAL COMPANY E.I.R.L.',
    machineId: 'M-06',
    machineName: 'PLEG-JFY-06 (Plegadora CNC JFY)',
    batchCode: 'LT-2611-E03',
    targetQty: 200,
    producedQty: 200,
    scrapQty: 3,
    priority: 'Normal',
    status: 'Control Calidad',
    dueDate: '2026-11-10',
  },
  {
    id: 'wo-4',
    code: 'OP-2026-0844',
    productSku: 'PT-MAQ-PRODAC',
    productName: 'JAULAS AVÍCOLAS BC GD3 (Galv #8, #10 y #12)',
    clientName: 'PRODAC S.A. / AVICOLA PONCE DE LEON',
    machineId: 'M-11',
    machineName: 'MALLA-SEMI-11 (Semiautomática Mallas)',
    batchCode: 'LT-2611-E04',
    targetQty: 500,
    producedQty: 320,
    scrapQty: 6,
    priority: 'Urgente',
    status: 'En Proceso',
    dueDate: '2026-11-15',
  },
  {
    id: 'wo-5',
    code: 'OP-2026-0845',
    productSku: 'PT-EXH-PILAS',
    productName: 'MUEBLE EXHIBIDOR DE PILAS 1.20 (Varilla 6mm)',
    clientName: 'DISPLam S.A.C.',
    machineId: 'M-01',
    machineName: 'LASER-JUGG-01 (Corte Láser Juggernaut)',
    batchCode: 'LT-2611-E05',
    targetQty: 150,
    producedQty: 0,
    scrapQty: 0,
    priority: 'Normal',
    status: 'En Cola',
    dueDate: '2026-11-18',
  },
  {
    id: 'wo-6',
    code: 'OP-2026-0839',
    productSku: 'PT-BAR-600',
    productName: 'BARANDILLA 600 (Defensa GD Alambre 3mm y 5mm)',
    clientName: 'MOBILIA INDUSTRIAL S.A.C.',
    machineId: 'M-07',
    machineName: 'PLEG-DURMA-07 (Plegadora Durma)',
    batchCode: 'LT-2611-E00',
    targetQty: 250,
    producedQty: 250,
    scrapQty: 2,
    priority: 'Normal',
    status: 'Completada',
    dueDate: '2026-11-08',
  },
];

export const INITIAL_INVENTORY: InventoryItem[] = [
  {
    sku: 'MP-ALAM-3MM',
    name: 'Alambre Brillante Trefilado Ø3.0mm (Rollos)',
    category: 'Materia Prima',
    stockCurrent: 2450.0,
    stockMin: 800.0,
    unit: 'kg',
    location: 'Planta VES · Zona Alambres A-01',
    unitCostUsd: 4.10,
    supplier: 'PTP - Productos Transformados Perú S.A.C.',
    updatedAt: '2026-11-09 17:40',
  },
  {
    sku: 'MP-ALAM-4MM',
    name: 'Alambre Brillante Trefilado Ø4.0mm (Rollos)',
    category: 'Materia Prima',
    stockCurrent: 1820.0,
    stockMin: 750.0,
    unit: 'kg',
    location: 'Planta VES · Zona Alambres A-02',
    unitCostUsd: 4.10,
    supplier: 'PTP - Productos Transformados Perú S.A.C.',
    updatedAt: '2026-11-09 18:00',
  },
  {
    sku: 'MP-ALAM-5MM',
    name: 'Alambre Brillante Trefilado Ø5.0mm (Rollos)',
    category: 'Materia Prima',
    stockCurrent: 540.0,
    stockMin: 700.0,
    unit: 'kg',
    location: 'Planta VES · Zona Alambres A-03',
    unitCostUsd: 4.10,
    supplier: 'PTP - Productos Transformados Perú S.A.C.',
    updatedAt: '2026-11-09 18:10',
  },
  {
    sku: 'MP-VAR-6MM',
    name: 'Varilla Lisa Trefilada Ø6.0mm (Barra 6 metros)',
    category: 'Materia Prima',
    stockCurrent: 390,
    stockMin: 300,
    unit: 'barra 6m',
    location: 'Planta VES · Rack Varillas V-01',
    unitCostUsd: 6.97,
    supplier: 'PTP - Productos Transformados Perú S.A.C.',
    updatedAt: '2026-11-09 16:55',
  },
  {
    sku: 'MP-GALV-10',
    name: 'Alambre Galvanizado p/Jaulas BC GD3 #10 (Ø3.4mm)',
    category: 'Materia Prima',
    stockCurrent: 480.0,
    stockMin: 600.0,
    unit: 'kg',
    location: 'Planta VES · Zona Prodac G-02',
    unitCostUsd: 5.24,
    supplier: 'PRODAC S.A. - Productos de Acero Cassado',
    updatedAt: '2026-11-09 17:20',
  },
  {
    sku: 'MP-QUIM-PHARUS',
    name: 'Insumos Desengrase / Fosfatizado y Pintura Electrostática',
    category: 'Subensamble',
    stockCurrent: 18,
    stockMin: 25,
    unit: 'lote horneada',
    location: 'Área Pintura Celindi · Almacén Químico',
    unitCostUsd: 32.00,
    supplier: 'Pharus / Proveedor Recubrimientos Polvo',
    updatedAt: '2026-11-09 15:00',
  },
  {
    sku: 'PT-BAR-300',
    name: 'BARANDILLA 300 (Defensa GD Alambre 3mm y 5mm)',
    category: 'Producto Terminado',
    stockCurrent: 310,
    stockMin: 100,
    unit: 'unid',
    location: 'Despacho VES · Bahía P-01',
    unitCostUsd: 3.63,
    supplier: 'Planta Cía. Estrumetal S.A.C.',
    updatedAt: '2026-11-09 18:05',
  },
  {
    sku: 'PT-CAN-CHK',
    name: 'CANASTILLA DE CHECKOUT (1500×500×850mm)',
    category: 'Producto Terminado',
    stockCurrent: 45,
    stockMin: 20,
    unit: 'unid',
    location: 'Despacho VES · Bahía P-03',
    unitCostUsd: 78.69,
    supplier: 'Planta Cía. Estrumetal S.A.C.',
    updatedAt: '2026-11-09 18:12',
  },
];

export const INITIAL_BOM: BOMComponent[] = [
  {
    parentProductSku: 'PT-BAR-300',
    parentProductName: 'BARANDILLA 300 (Defensa GD)',
    componentSku: 'MP-ALAM-3MM',
    componentName: 'Alambre Brillante Trefilado Ø3.0mm (600mm)',
    qtyPerUnit: 0.033,
    unit: 'kg',
    scrapFactorPct: 4.5,
  },
  {
    parentProductSku: 'PT-BAR-300',
    parentProductName: 'BARANDILLA 300 (Defensa GD)',
    componentSku: 'MP-ALAM-5MM',
    componentName: 'Alambre Brillante Trefilado Ø5.0mm (700mm)',
    qtyPerUnit: 0.106,
    unit: 'kg',
    scrapFactorPct: 4.5,
  },
  {
    parentProductSku: 'PT-CAN-CHK',
    parentProductName: 'CANASTILLA DE CHECKOUT',
    componentSku: 'MP-ALAM-3MM',
    componentName: 'Alambre Brillante Trefilado Ø3.0mm (29,634mm)',
    qtyPerUnit: 1.622,
    unit: 'kg',
    scrapFactorPct: 4.5,
  },
  {
    parentProductSku: 'PT-CAN-CHK',
    parentProductName: 'CANASTILLA DE CHECKOUT',
    componentSku: 'MP-VAR-6MM',
    componentName: 'Varilla Lisa Trefilada Ø6.0mm (13,800mm)',
    qtyPerUnit: 2.3,
    unit: 'barra 6m',
    scrapFactorPct: 4.5,
  },
  {
    parentProductSku: 'PT-MAQ-PRODAC',
    parentProductName: 'JAULAS AVÍCOLAS BC GD3',
    componentSku: 'MP-GALV-10',
    componentName: 'Alambre Galvanizado p/Jaulas BC GD3 #10',
    qtyPerUnit: 1.85,
    unit: 'kg',
    scrapFactorPct: 4.5,
  },
];

export const INITIAL_MACHINES: MachineTelemetry[] = [
  {
    id: 'M-01',
    code: 'LASER-JUGG-01',
    name: 'Cortadora Láser Fibra Juggernaut (S/ 456,000)',
    lineArea: 'Planta VES · Corte y Habilitado',
    protocol: 'Modbus TCP',
    endpointAddress: '192.168.10.21:502',
    state: 'Operando',
    activeOrderCode: 'OP-2026-0845',
    oee: 89.4,
    availability: 95.0,
    performance: 96.2,
    qualityRate: 97.8,
    temperatureC: 34.2,
    spindleRpm: 0,
    cyclesPerMin: 5.4,
    powerKw: 24.6,
    lastHeartbeat: '18:58:20',
    alarmDescription: '',
    holdingRegisters: [
      { address: '40001', label: 'Tarifa Uso Hora', rawHex: '0x02DB', value: 'S/ 7.31 / hh' },
      { address: '40002', label: 'Depreciación Tiempo', rawHex: '0x08E8', value: 'S/ 2,280 / mes' },
      { address: '40003', label: 'Temp. Resonador Fibra', rawHex: '0x0156', value: '34.2 °C' },
      { address: '40004', label: 'Presión Gas Asistencia', rawHex: '0x000E', value: '14.0 bar' },
    ],
  },
  {
    id: 'M-06',
    code: 'PLEG-JFY-06',
    name: 'Plegadora Hidráulica CNC JFY (S/ 570,000)',
    lineArea: 'Planta VES · Conformado Chapa',
    protocol: 'OPC-UA',
    endpointAddress: 'opc.tcp://192.168.10.34:4840',
    state: 'Operando',
    activeOrderCode: 'OP-2026-0843',
    oee: 86.1,
    availability: 92.5,
    performance: 94.8,
    qualityRate: 98.2,
    temperatureC: 52.5,
    spindleRpm: 1450,
    cyclesPerMin: 6.8,
    powerKw: 16.4,
    lastHeartbeat: '18:58:20',
    alarmDescription: '',
    holdingRegisters: [
      { address: '40010', label: 'Tarifa Uso Hora', rawHex: '0x0330', value: 'S/ 8.16 / hh' },
      { address: '40011', label: 'Depreciación Tiempo', rawHex: '0x06A0', value: 'S/ 1,696 / mes' },
      { address: '40012', label: 'Contador Dobleces Lote', rawHex: '0x0320', value: '800 golpes' },
      { address: '40013', label: 'Temp. Aceite Hidráulico', rawHex: '0x020D', value: '52.5 °C' },
    ],
  },
  {
    id: 'M-05',
    code: 'HORNO-CELINDI-05',
    name: 'Horno Pintura Electrostática Estacionario 6.0×2.4×2.5m',
    lineArea: 'Planta VES · Área Pintura Celindi Industrial',
    protocol: 'Modbus TCP',
    endpointAddress: '192.168.10.50:502',
    state: 'Operando',
    activeOrderCode: 'OP-2026-0842',
    oee: 82.4,
    availability: 91.0,
    performance: 92.0,
    qualityRate: 98.5,
    temperatureC: 198.4,
    spindleRpm: 1800,
    cyclesPerMin: 0.5,
    powerKw: 14.2,
    lastHeartbeat: '18:58:18',
    alarmDescription: '',
    holdingRegisters: [
      { address: '40020', label: 'Costo Marginal Horneada', rawHex: '0x02D7', value: 'S/ 72.70 / horn.' },
      { address: '40021', label: 'Precio Piso Horneada', rawHex: '0x0140', value: 'S/ 320.00 / horn.' },
      { address: '40022', label: 'Temp. Polimerizado GLP', rawHex: '0x07C0', value: '198.4 °C' },
      { address: '40023', label: 'Capacidad Libre Mes', rawHex: '0x0051', value: '81 / 104 horn.' },
    ],
  },
  {
    id: 'M-02',
    code: 'SOLD-PUNTO-02',
    name: 'Estación Soldadura por Punto & Semiauto Mallas',
    lineArea: 'Planta VES · Armado de Alambre y Varilla',
    protocol: 'Modbus TCP',
    endpointAddress: '192.168.10.60:502',
    state: 'Operando',
    activeOrderCode: 'OP-2026-0841',
    oee: 91.2,
    availability: 96.5,
    performance: 95.0,
    qualityRate: 99.5,
    temperatureC: 61.4,
    spindleRpm: 0,
    cyclesPerMin: 18.5,
    powerKw: 38.0,
    lastHeartbeat: '18:58:20',
    alarmDescription: '',
    holdingRegisters: [
      { address: '40030', label: 'Tarifa Uso Sold. Punto', rawHex: '0x0092', value: 'S/ 1.46 / hh' },
      { address: '40031', label: 'Tarifa Uso Malla Semi', rawHex: '0x0098', value: 'S/ 1.52 / hh' },
      { address: '40032', label: 'Tarifa CI Fija Planta', rawHex: '0x08DB', value: 'S/ 22.67 / hh' },
      { address: '40033', label: 'Temp. Electrodo Cobre', rawHex: '0x0266', value: '61.4 °C' },
    ],
  },
];

export const INITIAL_QUALITY_BATCHES: QualityBatch[] = [
  {
    batchCode: 'LT-2611-E01',
    orderCode: 'OP-2026-0841',
    productName: 'BARANDILLA 300 (Defensa GD)',
    inspector: 'Jorge / Control Planta VES',
    sampleSize: 20,
    toleranceMeasured: 0.45,
    hardnessHrc: 42.0,
    pressureBar: 180,
    result: 'Aprobado',
    notes: 'Desarrollo de alambre 3mm (600mm) y 5mm (700mm) verificado en matriz. Soldadura por punto sin desprendimiento.',
    inspectedAt: '2026-11-09 16:30',
  },
  {
    batchCode: 'LT-2611-E02',
    orderCode: 'OP-2026-0842',
    productName: 'CANASTILLA DE CHECKOUT (1500×500×850mm)',
    inspector: 'Dealis / Área Pintura Celindi',
    sampleSize: 10,
    toleranceMeasured: 0.80,
    hardnessHrc: 40.0,
    pressureBar: 195,
    result: 'Aprobado',
    notes: 'Recubrimiento electrostático curado a 200°C. Adherencia reticular 5B tras pretratamiento químico Pharus.',
    inspectedAt: '2026-11-09 17:45',
  },
  {
    batchCode: 'LT-2611-E04',
    orderCode: 'OP-2026-0844',
    productName: 'JAULAS AVÍCOLAS BC GD3 (Galv #8, #10 y #12)',
    inspector: 'Ruben / Línea Mallas',
    sampleSize: 25,
    toleranceMeasured: 1.15,
    hardnessHrc: 38.5,
    pressureBar: 160,
    result: 'Cuarentena',
    notes: 'Revisar lote con alambre Galv #12 (Ø2.769mm) vs alternativa Ø3.00mm Prodac antes de despacho.',
    inspectedAt: '2026-11-09 18:15',
  },
];

export const INITIAL_KARDEX: KardexMovement[] = [
  {
    id: 'KDX-9012',
    timestamp: '2026-11-09 18:10:04',
    sku: 'MP-ALAM-3MM',
    itemName: 'Alambre Brillante Trefilado Ø3.0mm (PTP)',
    type: 'SALIDA_PRODUCCION',
    quantity: -82.4,
    reference: 'OP-2026-0841',
    operator: 'Habilitado Alambre · Planta VES',
  },
  {
    id: 'KDX-9011',
    timestamp: '2026-11-09 17:52:19',
    sku: 'MP-VAR-6MM',
    itemName: 'Varilla Lisa Trefilada Ø6.0mm (Barra 6m)',
    type: 'SALIDA_PRODUCCION',
    quantity: -46.0,
    reference: 'OP-2026-0842',
    operator: 'Cizalla y Doblez · Planta VES',
  },
  {
    id: 'KDX-9010',
    timestamp: '2026-11-09 14:20:00',
    sku: 'MP-GALV-10',
    itemName: 'Alambre Galvanizado p/Jaulas BC GD3 #10 (Prodac)',
    type: 'ENTRADA_COMPRA',
    quantity: 1000.0,
    reference: 'PV-547316-PRODAC',
    operator: 'Recepción Almacén VES',
  },
];
