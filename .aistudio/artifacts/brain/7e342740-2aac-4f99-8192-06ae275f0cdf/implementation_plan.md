# Cotizador Industrial COT-257-2026 — 30 Lockers para Colegio (Shop Smart)

Incorpora una nueva pestaña interactiva **COT-257 · Lockers Colegio (30 u)** dentro del espacio de **Shop Smart** para costear, auditar y cotizar el lote piloto de 30 lockers con todos sus materiales, procesos reales de planta, doblez desglosado en Plegadora JFY, pintura al horno Celindi y estrategia financiera de amortización de electrodos punta y reactivación de tinas químicas frente a la serie confirmada de 230 unidades.

---

## Decisiones Confirmadas y Puntos Críticos a Validar

> [!IMPORTANT]
> Estas decisiones guían el cálculo exacto del lote piloto (`30 und`) y la proyección de la serie confirmada (`+200 und` en 2 meses = `230 und`). Todos los valores quedan editables en pantalla.

- **Suministro de Materiales (Confirmado)**: Estrumetal compra el 100% del BOM editable:
  - `33` Planchas LAF `1.0 mm` × `S/ 72.30` (`S/ 2,385.90`)
  - `1/4` Plancha LAF `0.6 mm` × `S/ 17.81` *(se modela como `1` fracción de `1/4` plancha a `S/ 17.81`, equivalente a `0.25 × S/ 71.24`, editable si el precio fuera por plancha entera)*
  - `30` Bisagras `1" 1/2` × `S/ 3.90` (`S/ 117.00`)
  - `2` Cajas de pintura en polvo **RAL 7035 Gofrado** × `S/ 370.00` (`S/ 740.00`, reemplaza el cálculo genérico por kilo para no duplicar polvo)
  - `10` Balones de oxígeno láser *(default editable `S/ 60.00/balón` sin IGV)* + `4` Discos flap × `S/ 5.20` (`S/ 20.80`)
- **Setup de Doblez JFY — Rubén (Confirmado)**: Se suman **10 minutos de setup fijos** a cada uno de los **10 sub-procesos de doblez** (`+1.67 h` fijas), elevando el tiempo de JFY de `16.17 h` a **`17.83 h`** para 30 lockers. Al simular lotes mayores (ej. `200 und`), el tiempo operativo escala proporcionalmente mientras el setup permanece constante.
- **Pintura al Horno Celindi (Confirmado)**: En una horneada completa entran **60 lockers**, por lo que 30 lockers ocupan **0.50 horneadas (mitad de horno)**. Incluye un selector para evaluar si el costo de GLP/horno se prorratea al `50%` (compartiendo horneada con otros trabajos) o al `100%` (si el horno corre exclusivo para los 30 lockers).
- **Amortización de Habilitaciones de Serie vs. Desembolso Inicial de Caja (Recomendación)**:
  - **3 Electrodos de Punta (`3 × S/ 450 = S/ 1,350`)**: por defecto se amortizan sobre la serie confirmada de **`230` lockers** (`30 piloto + 200 confirmados` → `S/ 5.87/locker`), con selector en 1 clic para cargar el `100%` al piloto (`S/ 45.00/locker`).
  - **Reactivación de 3 Tinas Químicas PT-0201 y PT-0301 (`USD $1,664 ≈ S/ 6,240` al TC de planta)**: por defecto se amortiza sobre la vida útil del baño en horneadas o sobre la serie de `230` lockers (configurable en 3 modos: *Vida útil de tinas*, *Serie 230 lockers*, o *100% al piloto*).
  - **Alerta de Flujo de Caja de Arranque**: Independientemente del método de amortización elegido para el precio unitario, un panel dedicado muestra el **desembolso efectivo inmediato** (`Materiales + Electrodos + Tinas PT-0201/0301`) y calcula el **adelanto mínimo sugerido** para cubrir caja antes de producir, considerando el historial crediticio de Shop Smart.
- **Ubicación en el ERP (Confirmado)**: Nueva pestaña **`COT-257 · Lockers Colegio (30 u)`** dentro del switcher principal de **Shop Smart**, compartiendo la barra de parámetros globales (Base Económica/Caja, Margen s/Venta, Horneadas/Mes, Crédito Shop Smart, Recargo Financiero y Supervisión MOI).

---

## 1. Visión General y Concepto Central

- **Qué Hace**: Centraliza el costeo completo de la cotización **COT-257-2026** (30 lockers escolares para Shop Smart Retail Supply S.A.C.), uniendo en una sola pantalla el BOM real de planchas/ferretería/pintura RAL 7035, la ruta completa de 7 estaciones de planta (Guillotina, Láser Juggernaut + ayudante opcional + 10 balones O₂, Prensa Excéntrica, 10 dobleces JFY de Rubén con setup fijo, Soldadura Punto 3 operarios, Pulido 2 operarios y Pintura Celindi a mitad de horno) y el tratamiento financiero de los gastos de habilitación (`S/ 1,350` electrodos + `USD $1,664` tinas químicas).
- **Usuario Objetivo**: Gerencia Comercial y Jefatura de Planta de Estrumetal al cerrar la cotización piloto (`30 und`) y proyectar el contrato posterior (`200 und`) sin perder margen ni quedarse sin liquidez para reactivar las tinas.
- **Valor Principal**: Elimina la brecha entre **precio competitivo de serie** (amortizando electrodos y tinas) y **realidad de caja inmediata**, evitando que un error de prorrateo haga perder el pedido piloto o desfinancie el mes.

---

## 2. Experiencia de Usuario y Diseño Visual

### Flujo Principal del Usuario
1. **Selección de Pestaña**: Al entrar a **Shop Smart**, el usuario hace clic en **`COT-257 · Lockers Colegio (30 u)`** en el selector superior.
2. **Resumen Ejecutivo y Simulador Piloto vs. Serie**: En la parte superior aparecen **4 KPIs clave** (Precio Unitario y Total Lote sin/con IGV, Costo Económico vs. Piso de Caja, Carga Total de Planta en HH y Jornadas, y Desembolso Inicial de Arranque vs. Adelanto Sugerido) junto a un interruptor rápido **Lote Piloto (30 u) ↔ Serie Confirmada (200 u)**.
3. **Configuración de Habilitaciones Especiales (Electrodos + Tinas PT-0201/PT-0301)**: Panel claro con controles de modo de amortización, tipo de cambio USD/PEN editable y toggle de **Ayudante en Láser con José** (para medir al instante cuánto impacta poner un ayudante durante los 2 días de láser).
4. **Matriz Editable en 3 Secciones Limpias**:
   - **BOM de Materiales y Consumibles**: Tabla editable por línea (Plancha LAF 1.0mm, 0.6mm, Bisagras 1"1/2, Pintura RAL 7035 Gofrado, 10 balones O₂, 4 discos flap) con recargo de merma y Almacén 1 (en modo Económico).
   - **Desglose de 10 Piezas de Doblez — Rubén (Plegadora JFY)**: Tabla dedicada con las 10 piezas (Puerta, Omega, Cerrojo, Lateral Der., Lateral Izq., Superior, División, Espaldar, Base, ContraCerrojo), cantidad de dobleces, tiempo de doblado, setup fijo de 10 min y subtotal escalable por lote.
   - **Ruta Completa de 7 Procesos (Caja vs. Económico)**: Tabla consolidada de las 7 etapas + Supervisión MOI + Habilitaciones, mostrando HH, horas máquina, costo de operación, posesión de maquinaria real, alquiler de planta VES y costo unitario por locker.
5. **Acciones de Salida**: Botones directos para **Abrir en Excel 3 Zonas**, **Emitir Cotización PDF** (vía Emisor Directo precargado con `COT-257-2026`) y **Exportar PDF / CSV de Sustento**.

### Identidad Visual y Tema (Dashboard Industrial)
- **Dirección Estética**: Utilitario industrial de alta densidad informativa, totalmente coherente con el resto del módulo Shop Smart y ForjaERP.
- **Paleta y Contraste (60–30–10 + Dual Light/Dark)**:
  - **60% Lienzo Neutro**: `bg-slate-50` / `dark:bg-slate-950` y superficies `bg-white` / `dark:bg-slate-900`.
  - **30% Estructura**: Bordes finos de 1px (`border-slate-200 dark:border-slate-800`), divisores suaves sin tarjetas anidadas ni barras laterales gruesas (`border-l-4` prohibido).
  - **10% Acento Funcional**: `sky-600` para pestaña activa y CTA principal; semántica estricta con texto explícito (`emerald` para caja/margen saludable, `amber` para alertas de desembolso de caja/tinas, `rose` para déficit de liquidez).
- **Tipografía y Disciplina Tabular**: Titulares con la fuente display del proyecto (`font-display`), cuerpo escaneable de 12–13px y **monoespaciado tabular estricto (`font-mono tabular-nums`)** en todos los montos S/, USD, horas, dobleces y porcentajes. Cero pills decorativos en metadatos (separación limpia con `·`), controles de una sola línea (`whitespace-nowrap shrink-0`).
- **Retroalimentación Interactiva**: Recálculo instantáneo (<16 ms) en cada cambio de cantidad, ayudante láser, precio de balón de oxígeno o regla de amortización, con notificaciones discretas de confirmación al exportar o enviar al Emisor.

---

## 3. Decisiones Clave de Producto y Trade-Offs

- **Decisión 1 — Separación entre Costo Amortizado (Precio Competitivo) y Flujo de Caja de Arranque**:
  - *Enfoque elegido*: Calcular simultáneamente el **Costo Económico Unitario** (con electrodos y tinas amortizados según la política seleccionada) y el **Desembolso Real de Arranque** (`BOM + S/ 1,350 electrodos + $1,664 tinas`), sugiriendo el porcentaje de adelanto comercial para no financiar la reactivación con capital propio.
  - *Por qué*: Si se carga el 100% de las tinas (`S/ 6,240`) a 30 lockers (`+S/ 208/locker`), el precio queda fuera de mercado y se pierde el contrato de 200 unidades; pero si se ignora el desembolso inicial, planta se queda sin caja este mes. Mostrar ambos mundos protege tanto la venta como la liquidez.
  - *Alternativa descartada*: Mezclar las tinas como un gasto fijo invisible o forzar el 100% dentro de los 30 lockers.

- **Decisión 2 — Escalado Paramétrico Fijo vs. Variable en Doblez JFY (30 u → 200 u)**:
  - *Enfoque elegido*: Mantener el setup de `10 min` por pieza (`1.67 h` en las 10 piezas) como componente **fijo por corrida**, y escalar los tiempos productivos de Rubén (`16.17 h` base para `30 und`) linealmente según la cantidad del lote.
  - *Por qué*: Respeta fielmente la regla de planta ("sin importar la cantidad a producir, todos los procesos de doblez tardan 10 min de setup") y permite cuantificar con exactitud el ahorro unitario al pasar del piloto de `30 und` al lote de `200 und`.

- **Decisión 3 — Pintura Celindi sin Doble Conteo de Polvo y con Mitad de Horno Configurable**:
  - *Enfoque elegido*: Usar las `2 cajas × S/ 370` (`S/ 740`) de RAL 7035 Gofrado como costo directo de polvo (escalando proporcionalmente en lotes de 200 u), y calcular el horno Celindi con el motor unificado existente multiplicado por `qty / 60` (`0.50 horneadas` para 30 u), con opción de activar *Mínimo 1 horneada completa* si no se comparte carga en el horno.
  - *Por qué*: Evita sumar dos veces el polvo de pintura y refleja fielmente la capacidad de 60 lockers/horneada confirmada por planta.

- **Decisión 4 — Persistencia Local Independiente**:
  - *Enfoque elegido*: Guardar automáticamente el estado editable de `COT-257-2026` en `localStorage` con botón de *Restaurar valores COT-257*.
  - *Por qué*: Permite ajustar precios de balones de oxígeno, ayudante de láser o planchas y volver más tarde sin perder el avance.

---

## 4. Arquitectura Técnica y Estrategia de Datos

### Diagrama de Arquitectura y Flujo de Datos

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Parámetros Globales de Planta (Grist / ERP)                               │
│  • Tarifas reales operarios (Rubén, José/Láser, Armadores, Pintor, Ayud.)  │
│  • Costo Posesión + Operación máquinas (Durma, Juggernaut, Prensa, JFY,    │
│    Soldadora Punto) y Motor Unificado Horno Celindi + Alquiler VES         │
└────────────────────────────────────┬───────────────────────────────────────┘
                                     ▼
┌────────────────────────────────────────────────────────────────────────────┐
│  Motor Económico COT-257 Lockers (Puro, Determinista y Testeado)           │
│  ┌──────────────────────┐  ┌─────────────────────┐  ┌───────────────────┐  │
│  │ BOM + Consumibles    │  │ Ruta 7 Procesos     │  │ Habilitaciones    │  │
│  │ • LAF 1mm / 0.6mm    │  │ • Guillotina 1d     │  │ • 3 Electrodos    │  │
│  │ • Bisagras 1"1/2     │  │ • Láser 2d + 10 O₂  │  │   (S/ 1,350)      │  │
│  │ • RAL 7035 (2 cajas) │  │   (+ ayudante opt.) │  │ • Tinas PT-0201 / │  │
│  │ • 4 Discos Flap      │  │ • Prensa Exc. 3h    │  │   PT-0301 ($1,664)│  │
│  │                      │  │ • JFY 10 piezas +   │  │ • Modos: 230 u /  │  │
│  │                      │  │   10m setup fijo    │  │   Vida útil /100% │  │
│  │                      │  │ • Sold. Punto 2d×3p │  │ • Caja Arranque & │  │
│  │                      │  │ • Pulido 2p×2h      │  │   Adelanto Mín.   │  │
│  │                      │  │ • Celindi (qty/60)  │  └───────────────────┘  │
│  └──────────────────────┘  └─────────────────────┘                         │
│                                     │                                      │
│           Genera Resumen Caja vs. Económico + Comparativa 30u vs 200u      │
└───────────────────┬──────────────────────────────────┬─────────────────────┘
                    ▼                                  ▼
┌────────────────────────────────────┐  ┌────────────────────────────────────┐
│  Vista Shop Smart (Pestaña COT-257)│  │  Integraciones de Salida ERP       │
│  • Switcher: 003 | 002 | COT-257   │  │  • Conversor → Excel 3 Zonas       │
│    | Cronograma Gantt              │  │  • Envío → Emisor Directo PDF      │
│  • Panel Habilitaciones & Caja     │  │  • Exportación PDF (Comercial +    │
│  • Tablas editables BOM, Doblez    │  │    Hoja Interna de Sustento)       │
│    10 piezas y Ruta 7 procesos     │  │  • Exportación CSV de auditoría    │
└────────────────────────────────────┘  └────────────────────────────────────┘
```

### Modelo de Datos y Estado
- **Configuración Persistida (`COT-257`)**: Almacena cantidad del lote (`30` por defecto), tamaño de serie confirmada (`230` = `30 + 200`), horas por jornada (`8.5 h`), filas editables del BOM de materiales, precio unitario de oxígeno y discos flap, toggle de ayudante en láser, arreglo editable de las 10 operaciones de doblez JFY (nombre, cantidad de dobleces, minutos/horas para lote base de 30, minutos de setup fijos, nota operativa), parámetros de horno Celindi (`60` lockers/horneada, política de fracción de horneada) y reglas de amortización para electrodos punta y tinas químicas (`USD` y tipo de cambio).
- **Resultado Evaluado en Tiempo Real**: Calcula en memoria sin latencia:
  1. Costo **Piso de Caja** vs. **Costo Económico Completo** (incluyendo posesión de máquinas, Almacén 1 y alquiler VES por HH y horneada).
  2. Precio sugerido con margen sobre venta + recargo financiero por crédito Shop Smart (`0 / 15 / 30 / 45 días`) + IGV `18%` + referencia de Detracción SUNAT (`10%` si se factura como fabricación por encargo o `0%` como venta de bienes fabricados, con nota clara).
  3. **Comparativa instantánea 30 u vs. 200 u** ejecutando el mismo motor sobre `qty = 200` para mostrar la caída del costo unitario por dilución de setup y aprovechamiento de horno.
  4. **Resumen de Tesorería de Arranque**: desembolso directo inmediato vs. ingreso proyectado y adelanto requerido para flujo de caja neutro/positivo.

### Mapeo de Interacciones y Verificación
- Cada control de la interfaz (cantidad de lote, botón rápido `30 u / 200 u`, checkbox de ayudante en láser, inputs inline de precios/cantidades del BOM, tabla de 10 dobleces, selector de amortización de electrodos y tinas, modo de horneada `0.5` vs `1.0`, y botones de exportación a Excel/Emisor/PDF/CSV) actualiza el estado de forma controlada y recalcula los totales al instante.
- Se incluirán pruebas unitarias verificando: exactitud de horas de los 7 procesos (incluyendo `16.17 h + 1.67 h = 17.83 h` en JFY y el setup invariante al escalar a `200 und`), exactitud del BOM (`33 × 72.30`, `17.81`, `30 × 3.90`, `2 × 370`, `4 × 5.20`), cálculo de `0.50 horneadas` para 30 lockers (`60 u/horneada`), separación correcta entre costo amortizado y desembolso inicial de caja, e incremento exacto al activar el ayudante en láser.
