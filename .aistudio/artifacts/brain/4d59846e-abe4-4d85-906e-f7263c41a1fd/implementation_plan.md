# Reingeniería Integral del Sistema de Costeo Económico — Estrumetal S.A.C. & Celindi Industrial (Planta 1,403.86 m² VES)

Transformación completa del motor de costeo industrial y comercial para pasar de un cálculo parcial de caja (4.8/10 en auditoría) a un modelo económico auditable de fuente única de verdad, integrando el costo de oportunidad del inmueble propio de **1,403.86 m² en Villa El Salvador**, la limpieza de doble conteo eléctrico, la eficiencia productiva real del **82%**, la unificación de las **15 máquinas** (incluyendo las 2 Excéntricas separadas), el setup por lote con mermas diferenciadas, el recargo financiero por crédito real y la unificación del horno Celindi sobre **23 horneadas reales/mes**.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Todas las decisiones estructurales clave fueron confirmadas en la entrevista inicial y rigen este diseño. Revisa los parámetros por defecto propuestos abajo antes de proceder a la implementación.

* **Distribución del Inmueble Propio (`1,403.86 m²`) [Confirmado]:** Separación estricta en dos centros inmobiliarios: **`240.00 m²` (Almacén 1)** imputados como recargo de almacenaje y manejo sobre la Materia Prima, y **`1,163.86 m²` (Planta)** imputados al costo de conversión productivo.
* **Valorización de Mercado VES [Confirmado]:** Tarifa de mercado editable con valor inicial **`USD 6.00 / m²` (`≈ S/ 22.00 / m²`)** equivalente a **`S/ 30,884.92 / mes`** totales (`S/ 5,280.00/mes` Almacén 1 + `S/ 25,604.92/mes` Planta).
* **Eficiencia Real y Unificación Global [Confirmado]:** Fuente Única de Verdad en todos los módulos (Costeo Estrumetal, QuickSheet, Cotizador Excel y Pintura Celindi) con **eficiencia facturable real del `82%`** y **recargo financiero automático** vinculado al plazo histórico de cobro del cliente.
* **Alcance Completo (5 Pilares) [Confirmado]:** Inmueble + Limpieza de Luz en `Fijos_mes`, Fuente Única HH + 15 Máquinas, Setup fijo por lote + Merma diferenciada, Recargo Financiero por Cliente y Unificación de Celindi sobre 23 horneadas reales.
* **Subdivisión de Planta entre Metalmecánica y Pintura [Default Recomendado]:** Dentro de los `1,163.86 m²` de Planta, asignar por defecto **`150.00 m²` editables** a la Línea de Pintura Electrostática / Horno Celindi (`S/ 3,300/mes`) y **`1,013.86 m²`** a Planta Metalmecánica Estrumetal (`S/ 22,304.92/mes`), evitando que el área de soldadura/corte subsidie el espacio del horno o viceversa.
* **Doble Visibilidad (Caja vs. Económico) [Default Recomendado]:** Toda cotización y resumen mostrará el **Costo Económico Completo** (incluyendo alquiler imputado de Almacén 1 y Planta) como base de precio sugerido, junto con un indicador comparativo del **Piso de Caja Real** (sin alquiler imputado) para negociaciones tácticas en meses de baja carga sin perder dinero efectivo.

---

## 1. Overview & Core Concept

* **Qué hace:** Centraliza todas las variables económicas de Estrumetal S.A.C. y Celindi Industrial en un **Motor Económico Unificado** que calcula en vivo cinco capas de costo real sin duplicaciones ni puntos ciegos:
  1. **Capa Inmobiliaria (`1,403.86 m²` VES):** Separa el alquiler de oportunidad de **Almacén 1 (`240 m²`)** sobre los materiales y el de **Planta (`1,163.86 m²`)** sobre las horas productivas y horneadas.
  2. **Capa de Conversión Limpia (`Tarifa HH Única` al `82%`):** Retira la depreciación de máquinas y la energía de fuerza motriz de `Fijos_mes`, y divide el pozo real sobre horas facturables reales (`1,666.9 HH/mes` en vez de `2,032.8 HH` teóricas).
  3. **Capa de Maquinaria Unificada (`15 Máquinas`):** Elimina la divergencia entre la tabla Grist y la tabla FROR, unificando las 15 máquinas (incluyendo `Prensa Excéntrica #1` y `Prensa Excéntrica #2` independientes) con su **Costo de Posesión** (`% encendido real < 100%`) + **Costo de Operación** (`kW` + consumibles/gases/mant.) + **Amortización de Matriz por lote**.
  4. **Capa de Ingeniería de Lote (`Setup Fijo` + `Merma por Familia`):** Prorratea el `Setup_hh` entre la cantidad real cotizada (protegiendo lotes pequeños) y aplica mermas diferenciadas (`4.5%` alambre, `15%` plancha/láser, `8%` tubos/perfiles, `12%` pintura polvo).
  5. **Capa Financiera y Celindi Unificado:** Calcula automáticamente el recargo financiero según el historial real de pago del cliente (`Dias_pago_prom`) + efecto detracción, y alinea el cotizador de Pintura Electrostática sobre **23 horneadas reales/mes** incluyendo la posesión del horno (`S/ 57.37/horneada`) y etiquetas explícitas de `Dato Medido` vs. `Supuesto`.
* **Audiencia Objetivo:** Gerencia General, Jefatura de Costos e Ingeniería de Planta y Equipo Comercial de Estrumetal S.A.C. y Celindi Industrial en Villa El Salvador.
* **Valor Principal:** Elimina la ilusión contable de "35% de margen" que hoy esconde ~12%–20% de costos reales omitidos (alquiler de terreno propio, ociosidad laboral, setup en lotes chicos, merma de plancha y financiación gratuita de 45–65 días a clientes).

---

## 2. User Experience & Visual Design

### Flujos Principales de Usuario

1. **Configuración Maestra del Inmueble y Pozo Limpio (Sub-pestaña `Parámetros, 15 Máquinas & Alambres`):**
   * El usuario abre el bloque **Centro de Costos Inmobiliarios (`1,403.86 m²` VES)**, donde ve la barra proporcional del terreno (`240 m² Almacén 1` | `1,013.86 m² Planta Metalmecánica` | `150 m² Zona Pintura Celindi`) y puede ajustar en vivo la tarifa VES (`S/ 22/m²` o `USD 6/m² × TC`), el volumen mensual de compras de material (para derivar el `% Recargo Almacén 1`) y la deducción eléctrica de fuerza motriz sobre `Fijos_mes`.
   * Justo al lado, el bloque **Eficiencia Productiva y Tarifa HH Única** permite ajustar el `% de Eficiencia Facturable` (`82%` por defecto) y ver instantáneamente la **Tarifa HH de Caja** vs. la **Tarifa HH Económica Completa**, sabiendo que ese único número se propaga automáticamente a los 4 cotizadores.
2. **Cotización con Protección Económica Completa (Sub-pestaña `Costeo Estrumetal` y `Cotizador Excel`):**
   * Al seleccionar un producto, cantidad del lote (ej. `25 u` vs. `500 u`) y un cliente real del padrón SUNAT, el simulador desglosa las 6 capas: `Material + Merma por Familia + Almacén 1`, `Setup Fijo del Lote`, `Mano de Obra + CI Limpio + Planta (82% efic.)`, `Posesión + Operación de Máquinas`, `Recargo Financiero por Días Reales de Cobro` y `Margen Neto sobre Venta` (contrastado explícitamente contra Markup).
   * Si el cliente tiene saldo vencido o historial de pago mayor a la condición pactada (ej. paga en `65 días` aunque pida `30 días`), aparece una advertencia financiera inline con el recargo exacto requerido para no erosionar el margen.
3. **Cotización Unificada de Pintura Electrostática (Sub-pestaña `Cotizador Pintura Celindi`):**
   * Muestra en un solo motor sincronizado el **Costo Marginal Directo (`S/ 72.70`)**, el **Costo de Posesión Real del Horno (`S/ 57.37` a `23 horneadas/mes`)** y el **Alquiler Imputado de Zona Pintura (`S/ 143.48` a `23 horneadas/mes`)**, junto con un deslizador interactivo de meta comercial (`23 → 50 → 80 → 104 horneadas/mes`) que demuestra en vivo cómo cae el costo unitario al elevar la ocupación del horno.
   * Cada parámetro operativo (GLP, kWh, rendimientos `G0–G4`) muestra un indicador limpio de texto (`Medido` vs. `Supuesto`) y un botón rápido para registrar mediciones reales de planta y convertir supuestos en datos duros.

### Identidad Visual, Tipografía y Disciplina de Interfaz

* **Dirección Estética:** Consola de Ingeniería Financiera e Industrial de alta densidad (Windows 11 Fluent Industrial), manteniendo la coherencia con el tema dual Claro/Oscuro ya existente en ForjaERP.
* **Paleta 60-30-10 y Semántica de Datos:**
  * *60% Lienzo Neutro:* `#020617` / `#0F172A` en modo oscuro; `#F8FAFC` / `#FFFFFF` en modo claro.
  * *30% Superficies Estructurales:* Elevación de un solo nivel con bordes finos de `1px` (`border-slate-200 dark:border-slate-800`), sin tarjetas anidadas dentro de tarjetas ni barras laterales gruesas de acento (`border-l-4`).
  * *10% Acentos y Semántica:* Azul técnico (`#0284C7` / `#1D4ED8`) estrictamente para acciones primarias y pestañas activas; Verde (`#16A34A`) para métricas saneadas/medidas; Ámbar (`#D97706`) para supuestos pendientes o crédito extendido; Rojo (`#DC2626`) para morosidad crítica o precio por debajo del piso de caja. Ningún estado depende solo del color (siempre acompañado de texto explícito).
* **Tipografía y Disciplina Tabular:** Se preservan las fuentes ya configuradas (`Plus Jakarta Sans` para títulos/navegación, `Public Sans` para etiquetas y prosa densa, `JetBrains Mono` con `tabular-nums` obligatorio en todas las cifras monetarias, áreas en `m²`, tasas `%` y fórmulas `fx`).
* **Cero Ruido Visual (Zero-Pill & Anti-Slop):** Metadatos informativos renderizados como texto plano con separadores `·` (sin cápsulas/pills decorativas ni puntos pulsantes), encabezados en lenguaje natural en español sin prefijos de código, y controles interactivos de una sola línea (`whitespace-nowrap shrink-0`).
* **Retroalimentación Interactiva:** Recálculo reactivo en `< 50ms` al editar cualquier parámetro de m², eficiencia, máquina o días de crédito, con celdas calculadas (`fx`) clicables que abren el Inspector de Fórmulas mostrando el desglose matemático exacto.

---

## 3. Key Product Decisions & Trade-Offs

* **Decisión 1: Imputación separada de Almacén 1 (`240 m²`) sobre Materia Prima y Planta (`1,163.86 m²`) sobre Conversión**
  * *Enfoque Elegido:* El alquiler de oportunidad de `240 m²` (`S/ 5,280/mes`) se convierte en un `% de Almacenaje y Manejo de Material` (`Alquiler Almacén 1 ÷ Compra Mensual de Material`) sumado al costo del material directo; los `1,163.86 m²` restantes se asignan a Planta Metalmecánica (`1,013.86 m²`) y Zona Pintura Celindi (`150 m²`).
  * *Por qué:* Los pedidos con mucho acero o alambre consumen patio y racks de Almacén 1 aunque requieran pocas horas-hombre; los trabajos de alto valor agregado manual o de pintura consumen área de planta. Separarlos evita distorsiones cruzadas.
  * *Alternativa Descartada:* Meter los `1,403.86 m²` en una sola bolsa sobre Hora-Hombre castigaba injustamente trabajos de servicio/maquila donde el cliente trae su propio material y no ocupa Almacén 1.

* **Decisión 2: Doble Referencia Visible (`Costo Económico Completo` vs. `Piso de Caja`)**
  * *Enfoque Elegido:* El precio de lista y el margen objetivo se calculan siempre sobre el **Costo Económico Completo** (con alquiler imputado, eficiencia `82%` y posesión de máquinas), pero se muestra simultáneamente el **Piso de Caja Real** (desembolso efectivo sin alquiler de oportunidad).
  * *Por qué:* Comercialmente, el gerente necesita saber dos fronteras distintas: (1) el precio sano que remunera el inmueble y el capital, y (2) el piso mínimo de emergencia para aceptar un pedido estratégico sin perder dinero en caja.
  * *Alternativa Descartada:* Ocultar el costo de caja haría que el equipo comercial rechace pedidos rentables en efectivo en temporadas bajas por creer que están "a pérdida".

* **Decisión 3: Deducción Explícita de Fuerza Motriz en `Fijos_mes` para Eliminar Doble Conteo**
  * *Enfoque Elegido:* En `Parámetros`, se separa `Fijos_mes` (`S/ 7,132`) en `Energía Fuerza Motriz ya cobrada en Máquinas` (calculable desde el parque de 15 máquinas o editable manualmente) y `Fijos Estructurales Netos` (alumbrado, oficinas, vigilancia, arbitrios, seguros).
  * *Por qué:* Desde que cada máquina cobra su propio consumo `kW × S//kWh` en `Costo de Operación`, mantener la factura completa de luz dentro de `Fijos_mes` inflaría los precios artificialmente.
  * *Alternativa Descartada:* Quitar energía de las máquinas regresaría al subsidio cruzado donde trabajos manuales pagan la luz del Láser de `28 kW`.

* **Decisión 4: Recargo Financiero Basado en el Máximo entre Condición Pactada y Comportamiento Histórico Real**
  * *Enfoque Elegido:* Al seleccionar un cliente en cualquier cotizador, el motor toma `max(Días Pactados, Dias_pago_prom histórico del cliente)` y aplica la tasa mensual de capital de trabajo (`2.0%/mes` editable) + ajuste de caja por detracción SUNAT (`10%`/`12%`).
  * *Por qué:* Con `S/ 898k` vencidos y clientes grandes que pactan 30 días pero pagan en 65 días, cotizar con el plazo "en papel" destruye la rentabilidad real.
  * *Alternativa Descartada:* Aplicar una tasa fija plana a todos los clientes penalizaría a clientes puntuales al contado (como los que pagan en 4 días).

* **Decisión 5: Unificación Total de Máquinas (15 Equipos) y Motores de Pintura (Celindi)**
  * *Enfoque Elegido:* Convertir el modelo unificado de **15 máquinas** (con `Posesión + Operación`) y la **Tarifa HH Única (82%)** en el único origen de datos consumido por todos los módulos de cotización, eliminando constantes paralelas (`S/ 21.41`, `S/ 21.81`, `S/ 28.06`, `US$ 14/h` fijo, y los dos costos de GLP distintos en pintura).
  * *Por qué:* Garantiza que un mismo pedido cotizado en Estrumetal, QuickSheet, Excel o Celindi produzca costos base 100% consistentes y auditables.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Diagrama de Arquitectura y Flujo del Motor Económico Unificado

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│               FUENTE ÚNICA DE VERDAD ECONÓMICA (Estado Maestro)              │
├───────────────────────────┬──────────────────────────┬───────────────────────┤
│ 1. Inmueble 1,403.86 m²   │ 2. Pozo Limpio & HH (82%)│ 3. Parque 15 Máquinas │
│ • Tarifa VES (S/ 22/m²)   │ • Planilla + CIF + Ofic. │ • 2 Excéntricas indep.│
│ • Almacén 1: 240.00 m²    │ • Fijos_mes - Luz Maq.   │ • Costo Posesión (<100│
│   └─► % Recargo Material  │ • HH Facturable = 82%    │   % encendido real)   │
│ • Planta Metal: 1,013.86  │ • Tarifa HH Caja         │ • Costo Operación     │
│ • Zona Pintura: 150.00 m² │ • Tarifa HH Económica    │   (kW + Gases/Mant.)  │
├───────────────────────────┴──────────────────────────┴───────────────────────┤
│ 4. Reglas de Lote & Finanzas                                                 │
│ • Mermas por Familia (Alambre 4.5% | Plancha 15% | Tubo 8% | Polvo 12%)      │
│ • Setup Fijo por Lote (Setup_hh / Cantidad_Pedido) + Amort. Matriz           │
│ • Finanzas: max(Pactado, Dias_pago_prom Cliente) × Tasa Capital + Detracción │
└───────────────────┬───────────────────────────┬──────────────────────────────┘
                    │                           │
       ┌────────────▼────────────┐ ┌────────────▼────────────────────────┐
       │   COTIZADORES METAL     │ │   COTIZADOR PINTURA CELINDI         │
       │ • Costeo Estrumetal     │ │ • Motor Único Sincronizado          │
       │ • Cotizador Excel       │ │ • 23 Horneadas Reales / Mes         │
       │ • Hojas Rápidas (Sheet) │ │ • Marginal (S/ 72.70) + Posesión    │
       │ • Emisor PDF Comercial  │ │   Horno (S/ 57.37) + Alquiler Zona  │
       └────────────┬────────────┘ └────────────┬────────────────────────┘
                    │                           │
                    └─────────────┬─────────────┘
                                  ▼
              ┌───────────────────────────────────────┐
              │  INSPECTOR DE FÓRMULAS (fx) + PRUEBAS │
              │ • Auditoría celda a celda Caja vs Eco │
              │ • Suite determinística (node:test)    │
              └───────────────────────────────────────┘
```

### Modelo de Datos y Estado Compartido

* **Configuración Inmobiliaria y Financiera (`PlantEconomicsConfig` dentro de `EstrumetalParametros`):**
  * *Terreno:* `Area_total_m2 (1403.86)`, `Area_almacen1_m2 (240)`, `Area_pintura_m2 (150)`, `Area_planta_metal_m2 (1013.86 derivado)`, `Tarifa_alquiler_m2_pen (22.00)`, `Tarifa_alquiler_m2_usd (6.00)`, `Compra_material_mensual_est (66000)`.
  * *Limpieza Eléctrica y Eficiencia:* `Luz_maquinas_deducible_mes` (calculable automáticamente desde las 15 máquinas o editable manual), `Eficiencia_hh_pct (0.82)`, `Modo_costo_activo ('economico' | 'caja')`.
  * *Mermas por Familia:* `Merma_alambre (0.045)`, `Merma_plancha_laser (0.15)`, `Merma_tubo_perfil (0.08)`, `Merma_pintura_polvo (0.12)`.
  * *Finanzas y Crédito:* `Tasa_capital_trabajo_mensual (0.02)`, `Incluir_impacto_detraccion (true)`, `Tasa_detraccion_default (0.10)`.
* **Catálogo Único de 15 Máquinas (`EstrumetalMaquina`):**
  * Consolida todas las máquinas (incluidas `Prensa Excéntrica #1` y `#2`, `Perforadora` con valor real y el `Horno Electrostático`) agregando soporte de `Amortizacion_matriz_lote` y sincronizando el adaptador hacia los componentes que antes leían una lista separada de FROR.
* **Motor Unificado Celindi (`CelindiUnifiedOvenModel`):**
  * Enlaza `Param_pintura` con el equipo `Horno Electrostático` del catálogo de máquinas, el área asignada de `150 m²` del inmueble y las `Horneadas_actuales_mes (23)`, guardando para cada insumo/grado de oxidación su estatus de verificación (`medido` vs. `supuesto`).

### Mapeo de Componentes Interactivos y Mutaciones de Estado

* **Panel Inmobiliario & Pozo Limpio:** Al editar `Tarifa_alquiler_m2_pen`, `Area_almacen1_m2`, `Area_pintura_m2`, `Luz_maquinas_deducible_mes` o `Eficiencia_hh_pct`, se recalculan en cascada: `% Recargo Almacén 1`, `Tarifa HH Caja`, `Tarifa HH Económica`, los 39 productos de Estrumetal, el costo por horneada de Celindi, el Cotizador Excel y las Hojas Rápidas, con validación numérica estricta (no permitir áreas negativas ni `Almacén + Pintura > 1,403.86 m²`).
* **Selector de Cliente + Condición de Pago en Cotizadores:** Al elegir un cliente existente, se consulta automáticamente su `Dias_pago_prom` y `Vencido_hoy`, se calcula el recargo financiero real (permitiendo override manual justificado) y se actualiza el precio sugerido y el desglose de margen neto.
* **Controles de Lote (`Cantidad`, `Setup_hh`, `Familia Material`, `Modo Caja/Económico`):** Al cambiar la cantidad de pedido (ej. de `100` a `20` unidades), el costo unitario refleja inmediatamente el mayor peso del `Setup_hh` fijo por lote y el ajuste por familia de material.
* **Simulador de Ocupación del Horno Celindi + Registro de Mediciones:** Un control deslizante de horneadas mensuales (`10` a `104`) recalcula al instante el costo de posesión y alquiler por horneada, y un botón por parámetro permite alternar o registrar lecturas reales de balón GLP / medidor kWh cambiando el estado de `Supuesto` a `Medido`.

### Estrategia de Verificación Post-Implementación

1. **Pruebas Unitarias Determinísticas (`node:test` vía `tsx`):** Validar exactamente la aritmética del terreno `1,403.86 m²` (`240 m²` a material + `1,013.86 m²` a metal + `150 m²` a pintura), la deducción sin doble conteo de energía en `Fijos_mes`, la `Tarifa HH Única` al `82%` de eficiencia, la dilución de `Setup_hh` por tamaño de lote, las mermas diferenciadas, el recargo financiero por historial real de cobro (`0d`, `45d`, `65d`) y el costo por horneada Celindi a `23` vs. `50` vs. `104` horneadas.
2. **Verificación Visual y Funcional en Navegador Real:** Comprobar el flujo completo desde la edición de `m²` y eficiencia en `Parámetros` hasta el impacto inmediato en `Costeo Estrumetal`, `Cotizador Pintura Celindi`, `Cotizador Excel` e `Inspector de Fórmulas (fx)`, verificando contraste en modo oscuro/claro y cero errores de consola.
