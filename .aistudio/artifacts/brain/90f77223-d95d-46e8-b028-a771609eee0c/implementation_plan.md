# Plan de Implementación — COT-257-2026: Lockers para Colegio (Shop Smart)

Módulo interactivo de costeo industrial, análisis de rentabilidad (Piloto 30 und vs. Serie 200 und), generador de reporte PDF A4 de 2 páginas y puente directo hacia la Hoja Excel 3-Zonas y el Cotizador PDF para el proyecto **COT-257-2026 — Lockers para Colegio (Shop Smart)**.

---

## Decisiones Confirmadas y Supuestos de Diseño

Todas las reglas de negocio confirmadas durante el levantamiento quedan integradas desde el inicio:

- **Amortización de Inversiones (Capex / Reactivación)**:
  - **3 Electrodos Punta** (`S/ 1,350.00` s/IGV): amortizados sobre el programa total confirmado de **230 lockers** (`30` piloto + `200` en 2 meses) → **`S/ 5.87/locker`** (`S/ 176.09` asignados al lote piloto).
  - **Cambio de Químicos en 3 Tinas Inactivas (`PT-0201` y `PT-0301`)** (`US$ 1,664.00` s/IGV): amortizados sobre el **uso anual de la planta Celindi** (`23 horneadas/mes × 12 = 276 horneadas/año`, editable) y prorrateados a la **media horneada (`0.5`)** que consumen los 30 lockers.
  - **Transparencia de Tesorería (Caja Día 1)**: Además del costo amortizado por locker, el panel mostrará una tarjeta dedicada de **Desembolso Inicial de Caja** (`S/ 1,350` + `US$ 1,664` + materiales piloto) para no perder visibilidad del capital de trabajo requerido antes de cobrar el piloto.
- **Base Tributaria**: Todos los precios de materiales, consumibles, electrodos y químicos se trabajan **SIN IGV**; el IGV (`18%`) se agrega únicamente en el resumen comercial final de venta.
- **Láser con Ayudante Opcional**: El corte láser de 2 días (`17.0 h` + `10 balones de oxígeno` a `S/ 60.00` s/IGV c/u) inicia con **José + 1 Ayudante ACTIVADO** por defecto, con un interruptor inmediato para desactivar al ayudante y ver el impacto en HH y costo unitario al instante.
- **Capacidad Corregida de Horno Celindi**: **60 lockers por horneada completa**, por lo que 30 lockers consumen **0.5 horneada** (con opción de comparar media horneada compartida vs. horneada dedicada si no hay otra carga para acompañar).
- **Supuestos editables que puedes ajustar en vivo**:
  - **Plancha LAF 0.6 mm (`1/4 und`)**: Cargada por defecto como `S/ 17.81` por el cuarto de plancha utilizado (con cantidad y precio editables).
  - **Tarifa horaria de José en Láser**: Editable con selector rápido entre su CHA base en Grist (`S/ 7.48/h`) y tarifa de operario especialista láser (`S/ 12.80/h`).
  - **Tipo de cambio USD → PEN** para los `US$ 1,664`: Sincronizado con los parámetros de Celindi/VES y editable directamente en la ficha.

---

## 1. Visión General y Flujo de Usuario

El nuevo módulo se integrará como la **5.ª vista (`5. Lockers COT-257`)** dentro del espacio **Cotizar como Excel**, manteniendo coherencia visual y operativa con los módulos de Carros Panaderos y Servicio de Mallas Avícolas.

- **Selector de Escenario Piloto vs. Serie**: Un conmutador principal permite alternar instantáneamente entre:
  - **Piloto 30 und (COT-257-2026)**: Tiempos exactos medidos en planta, `0.5` horneada, amortización proporcional de electrodos y químicos.
  - **Serie Confirmada 200 und (+2 meses)**: Escala linealmente materiales, consumibles y tiempos de corrida, **manteniendo fijos los 10 min de setup por cada una de las 10 piezas en la JFY** (`1.67 h` total que se diluye `6.67×`), y ajustando la carga del horno a `3.33 / 3.5` horneadas.
  - **Programa Consolidado 230 und**: Vista acumulada de ingresos, margen bruto, recuperación total de los `S/ 1,350` en electrodos y contribución a la reactivación de tinas.
- **Motor Económico Dual (Caja vs. Económico VES)**:
  - **Costo Caja (Salida directa)**: Materiales + consumibles (oxígeno + discos flap) + MOD real + operación directa de máquinas + media horneada marginal/caja + amortizaciones.
  - **Costo Económico Completo VES**: Suma posesión/depreciación horaria de máquinas (Durma, Juggernaut, Excéntrica, JFY, Punto), indirectos limpios de planta (`S/ 6.60/HH`), alquiler productivo metalmecánica VES (`S/ 13.38/HH`), custodia de materiales Almacén 1 (`+8%` configurable) y alquiler de zona de pintura Celindi.
- **Escalera de Precios y Márgenes**: Matriz interactiva con niveles de margen (`20%`, `25%`, `30%`, `35%`, `40%`) + margen personalizado editable, mostrando precio unitario s/IGV, total lote s/IGV, total c/IGV, utilidad en soles y payback de inversiones.

---

## 2. Diseño Visual e Interacción (UX)

Siguiendo la estética industrial de alta densidad del sistema (soporte nativo para **modo claro y modo oscuro**):

- **Jerarquía Limpia sin Ruido Visual**:
  - Superficies planas de elevación única con bordes hairline (`1px`), cero barras laterales gruesas y metadatos sin cápsulas repetitivas (separadores limpios con punto medio `·`).
  - Todas las cifras financieras, horas y cantidades en tipografía monoespaciada tabular (`tabular-nums`, sin saltos de línea) para lectura rápida columna a columna.
- **Franja Superior de 4 KPIs Críticos**:
  1. **Costo Unitario Económico VES** (vs. Costo Caja por locker).
  2. **Precio Sugerido de Venta s/IGV** (unitario y total del lote seleccionado, más c/IGV en subtítulo).
  3. **Carga de Planta y Cuello de Botella** (HH totales, días en JFY con Rubén y días en Soldadura Punto).
  4. **Tesorería Día 1 vs. Amortización** (desembolso inicial requerido de electrodos + tinas vs. cuota cargada al lote).
- **Disposición en Dos Columnas**:
  - **Columna Izquierda (Parámetros y Control)**: Selector de escenario (`30` / `200` / `230`), interruptor **Ayudante en Láser (ON/OFF)**, interruptor **Media horneada compartida vs. dedicada**, margen objetivo, tipo de cambio USD y base anual de horneadas Celindi.
  - **Columna Derecha (Auditoría por Pestañas)**:
    - *Resumen Ejecutivo y Matriz de Márgenes*: Tabla comparativa Piloto 30 vs. Serie 200 y cascada de costos (Materiales, MOD, Máquinas, Pintura, Amortizaciones, VES).
    - *Ruta de Procesos (7 Etapas)*: Guillotina (`8.5 h`), Láser (`17 h` + `10 O₂`), Prensa Excéntrica (`1 h` tarjetero + `2 h` bisagras), Doblez JFY (`17.83 h`), Soldadura Punto (`51 HH`), Pulido (`4 HH` + `4 discos flap`) y Pintura Celindi (`0.5` horneada).
    - *Desglose JFY — 10 Piezas (Rubén)*: Tabla editable con las 10 piezas exactas (Puerta, Omega, Cerrojo, Lat. Der., Lat. Izq., Superior, División, Espaldar, Base, ContraCerrojo), cantidad de dobleces, nota de doblado 2-en-2 del contracerrojo, setup fijo de `10 min/pieza` y tiempo de corrida escalable.
    - *Materiales (BOM) e Inversiones*: Listado editable de los 4 materiales directos SIN IGV + cuadro de amortización de los 3 electrodos (`S/ 1,350 / 230`) y las 3 tinas `PT-0201 / PT-0301` (`US$ 1,664 / horneadas anuales`).

---

## 3. Decisiones Clave de Producto y Trade-Offs

| Tema | Decisión | Motivo y Trade-Off |
| :--- | :--- | :--- |
| **Electrodos (`S/ 1,350`)** | Amortizar en `230` lockers (`S/ 5.87/und`) y mostrar alerta de caja Día 1. | Evita inflar en `S/ 45/und` el piloto de 30 lockers y perder la licitación contra Shop Smart, manteniendo visible el desembolso inicial real. |
| **Tinas `PT-0201 / PT-0301` (`US$ 1,664`)** | Amortizar en uso anual Celindi (`276 horneadas/año` editable) × `0.5` horneada. | Reactivar las tinas beneficia a toda la planta de pintura durante el año; cargar US$ 1,664 a 30 lockers distorsionaría el precio unitario en `~S/ 200/und`. |
| **Setup JFY (`10 min × 10 piezas`)** | Separar estrictamente `1.67 h` fijas de setup vs. `16.17 h` variables de corrida. | Permite proyectar el ahorro real en el lote de 200 und sin sobreestimar horas de Rubén ni perder precisión en el piloto de 30 und. |
| **Media horneada (`0.5`)** | Default `0.5` horneada (`30 / 60` lockers), con opción a `1.0` horneada dedicada. | Refleja la corrección de capacidad real (`60/horneada`), pero permite simular si el horno debiera prenderse exclusivamente para Shop Smart. |
| **Puente Excel y Cotizador** | Exportación en 1 clic a Hoja Excel 3-Zonas, Cotizador PDF y PDF A4 propio de 2 páginas. | Elimina doble digitación: la gerencia valida ingeniería en COT-257 y genera la proforma comercial al cliente sin copiar números manualmente. |

---

## 4. Arquitectura Técnica y Estrategia de Datos

Toda la lógica de cálculo vive en un motor puro y determinista de TypeScript, alimentado por las tarifas reales ya existentes en planta (Grist + Parámetros VES + Horno Celindi), sin duplicar constantes ni depender de servicios externos.

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                    FUENTES REALES DE PLANTA (EXISTENTES)                │
│  Tarifas Máquinas (Grist) · Planilla CHA · Indirectos VES · Celindi     │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                   MOTOR DE COSTEO COT-257-2026 (PURO)                   │
│  • BOM Directo s/IGV (Planchas LAF 1mm/0.6mm, Bisagras, RAL 7035)       │
│  • Ruta 7 Procesos + Submotor JFY (10 piezas × 10 min setup fijo)       │
│  • Modelo Escenarios (Piloto 30 · Serie 200 · Programa 230)             │
│  • Amortización (Electrodos / 230 · Químicos PT-0201/0301 / Año)        │
│  • Dualidad Costo Caja vs. Económico VES + Tesorería Día 1              │
└──────────┬────────────────────────┬────────────────────────┬────────────┘
           │                        │                        │
           ▼                        ▼                        ▼
┌─────────────────────┐  ┌─────────────────────┐  ┌───────────────────────┐
│  VISTA INTERACTIVA  │  │  GENERADOR PDF A4   │  │   PUENTES DE SISTEMA  │
│  Tab 5 en Cotizar   │  │  (Strict 2 Páginas) │  │                       │
│  como Excel:        │  │  • Hoja 1: Resumen, │  │ • Preset 3-Zonas      │
│  • KPIs + Escenarios│  │    Márgenes y Caja  │  │   → Hoja Excel        │
│  • Toggles en vivo  │  │  • Hoja 2: Ruta,    │  │ • Ítem Comercial      │
│  • Tablas editables │  │    10 pzs JFY y BOM │  │   → Cotizador PDF     │
└─────────────────────┘  └─────────────────────┘  └───────────────────────┘
```

### Entregables de Verificación y Calidad

1. **Suite de Pruebas Unitarias Automatizadas**: Validación exacta de los totales de materiales s/IGV, suma de las 10 piezas JFY (`16.17 h` corrida + `1.67 h` setup = `17.83 h`), efecto del toggle de ayudante en láser, capacidad `60 lockers/horneada` (`0.5` bake para 30 und), dilución de setup en 200 und, amortización de electrodos y tinas, validez del preset Excel 3-Zonas y verificación estricta de **2 páginas A4** en el PDF generado.
2. **Inspección Visual del PDF A4 y UI en Navegador**: Revisión visual directa de ambas páginas del PDF generado (cero cortes de tabla, cero superposición de texto) y prueba interactiva en navegador del flujo completo (Piloto 30 ↔ Serie 200, toggle ayudante láser, envío a Hoja Excel y envío a Cotizador PDF).
