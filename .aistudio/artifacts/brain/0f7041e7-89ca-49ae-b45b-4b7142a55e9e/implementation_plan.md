# Modalidad "Cliente Aporta Tubos" (Opción 3 · Maquila Parcial) para Contrato Marco 003-2026-SS

Agrega un conmutador comercial de **Aporte de Tubos por el Cliente** aplicable tanto al **Plan A (Entrega 23/12)** como al **Plan B Exprés (Entrega 10/12 · 5 HE)**, permitiendo retirar únicamente la compra y merma de los tubos `2"×1"×1.2mm` y `1"×1.2mm` mientras se mantiene la custodia en Almacén 1 (8%) y se retiene un porcentaje editable de la ganancia que generaban esos tubos (`50%` por defecto, ajustable de `0%` a `100%`).

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Todas las reglas comerciales y de costeo fueron confirmadas en la entrevista previa y quedan fijadas como valores por defecto editables en vivo dentro del simulador de `003-2026-SS`.

- **Aplicación transversal sobre ambos calendarios (Confirmado)**: Switch **"Cliente aporta tubos (2×1 y 1×1)"** combinable libremente con **Plan A (`23/12`)** y **Plan B Exprés (`10/12`)**, desplegando una **Matriz Comercial de 4 Opciones** lista para negociar con Shop Smart.
- **Retención parcial de la ganancia del tubo (Confirmado)**: Retención del **`50%`** de la utilidad que generaban los tubos antes de retirarlos *(editable de `0%` a `100%` con accesos rápidos `0%` / `50%` / `100%`)*. Así el cliente ahorra el `100%` del costo del tubo más el `50%` del margen que iba sobre ese tubo, mientras Estrumetal protege su rentabilidad por hora de planta ocupada.
- **Merma física (`+6%`) y Custodia Almacén 1 (`8%`) (Confirmado)**: El costo de compra (`S/ 8,701.80`) y la merma (`+6%` = `S/ 522.11`, total retirado **`S/ 9,223.91`**) salen de nuestra estructura de compra porque Shop Smart entrega físicamente las varillas con su merma (`229` varillas de `2×1` + `115` varillas de `1×1` = **`344 varillas`**). El cargo económico de **Custodia Almacén 1 (`8%` = `S/ 737.91`)** se mantiene intacto porque esas 344 varillas igual se descargan, contabilizan, almacenan y custodian en los `240 m²` de Almacén 1 VES.
- **Alcance exacto del BOM aportado (Confirmado)**: Únicamente los tubos estructurales `Tubo rectangular 2"×1"×1.2mm` (`216 var` netas) y `Tubo cuadrado 1"×1.2mm` (`108 var` netas). Ángulos, platinas, bisagras piano, planchas de `3mm` y `1.5mm`, alambre `1/4` y garruchas siguen siendo suministrados por Estrumetal.

---

## 1. Overview & Core Concept

- **Qué resuelve**: Cuando un cliente corporativo como Shop Smart consigue mejor precio de acero directo con distribuidora, quitar simplemente el tubo del costo y mantener el mismo porcentaje de margen sobre el resto destruye `~S/ 4,967` de ganancia (al 35%) aun cuando Estrumetal sigue destinando las mismas `525–564 HH` de planta, maquinaria, pintura Celindi, supervisión y espacio de almacén. Esta funcionalidad modela exactamente el **reparto justo de esa ganancia**, cuantifica el **punto de equilibrio de compra para el cliente** y genera automáticamente las **cantidades físicas de entrega de tubos con merma (+6%)**.
- **Público objetivo**: Gerencia comercial y de costos de Cía. Estrumetal S.A.C. durante la negociación de precios y condiciones del **Contrato Marco `003-2026-SS`** (108 muebles: 81 Granel HB + 27 Baguette HB).
- **Valor estratégico clave**: Permite presentar hasta **4 propuestas coherentes** en una misma pantalla (y descubrir combinaciones ganadoras como **Plan B `10/12` + Tubos del Cliente**, que reduce el precio total frente a Plan A Todo Incluido entregando 13 días antes sin sacrificar la utilidad real por hora-hombre).

---

## 2. User Experience & Visual Design

### Flujo de Usuario Paso a Paso
1. **Activación directa en el panel de escenarios de `003-2026-SS`**: Junto al selector `Plan A (23/12)` / `Plan B Exprés (10/12)`, aparece el conmutador claro **`Material: Todo Incluido` / `Cliente aporta tubos (2×1 y 1×1)`** que opera de forma ortogonal con ambos calendarios.
2. **Controles de Maquila Parcial (visibles al activar "Cliente aporta tubos")**:
   - **Retención de ganancia del tubo (`%`)**: Control numérico + slider fino (`0%`–`100%`, por defecto `50%`) con 3 botones de referencia rápida (`0% Ceder toda`, `50% Reparto justo`, `100% Retener utilidad S/`).
   - **Resumen de Recepción Física en Planta VES**: Bloque limpio de una franja que muestra las cantidades exactas que Shop Smart debe ingresar a Almacén 1 incluyendo `+6%` de merma: **`229 varillas` Tubo `2"×1"×1.2mm`** (`216` netas + `13` merma) y **`115 varillas` Tubo `1"×1.2mm`** (`108` netas + `7` merma) = **`344 varillas totales`**, indicando además el **margen efectivo sobre la factura reducida** y el **techo de compra conveniente para el cliente** (en soles totales y promedio por varilla).
3. **Matriz Comparativa Comercial (4 Escenarios en Vivo)**:
   - Tabla de alta densidad financiera con columnas alineadas en fuente monoespaciada tabular (`font-mono tabular-nums whitespace-nowrap`) comparando en paralelo:
     1. **Plan A (`23/12`) · Todo Incluido**
     2. **Plan B (`10/12`) · Todo Incluido**
     3. **Plan A (`23/12`) · Cliente pone tubos**
     4. **Plan B (`10/12`) · Cliente pone tubos**
   - Filas clave: **Precio/u Granel HB (81 u)**, **Precio/u Baguette HB (27 u)**, **Costo Caja (108 u)**, **Costo Económico VES (108 u)**, **Venta Lote Sin IGV**, **Venta Con IGV**, **Utilidad Económica (S/ y % efectivo)** y **Δ vs Plan A Todo Incluido**.
   - La columna del escenario actualmente activo queda destacada con acento sutil (`bg-amber-500/10` / `bg-sky-500/10`) y clicable para alternar instantáneamente entre cualquiera de las 4 opciones.
4. **Transparencia en el Desglose de Materiales (BOM) y Costo Unitario**:
   - Al expandir Granel HB o Baguette HB, las 2 filas de tubos (`2"×1"` y `1"×1"`) se muestran atenuadas con etiqueta de texto limpio **`Aportado por cliente (+6% merma)`**, valor de compra `S/ 0.00`, y una nota clara confirmando que **`Custodia Almacén 1 (+8% = S/ 553.43 / S/ 184.48)`** se mantiene activa en el costo económico.
   - El panel de desglose unitario muestra la línea explícita **`Retención de ganancia por tubos aportados (50%)`** para que el origen del precio unitario sea 100% auditable.
5. **Sincronización con Exportaciones (Excel 3 Zonas y Cotización PDF)**:
   - **Abrir en Excel 3 Zonas**: Excluye automáticamente los 2 tubos del bloque de compra de materiales (manteniendo el resto del BOM intacto) e incorpora la línea de **Custodia Almacén 1 + Ajuste Retención de Conversión** con fórmulas verificadas.
   - **Emitir Cotización PDF**: Agrega en el concepto y descripción de partidas la modalidad *"Tubos 2×1 y 1×1 suministrados por cliente (entrega en planta VES: 229 varillas 2×1×1.2mm + 115 varillas 1×1×1.2mm incl. 6% merma de corte)"*.

### Identidad Visual & Reglas de Diseño (SaaS Industrial Dashboard)
- **Estética y Superficies**: Continúa el lenguaje industrial de alta densidad de ForjaERP (superficie única plana con bordes hairline `1px` `border-slate-200 dark:border-slate-800`, sin tarjetas anidadas con sombra, soporte completo Light/Dark).
- **Disciplina Tipográfica y Cero Píldoras**: Encabezados limpios en fuente display, cifras financieras estrictamente en `font-mono tabular-nums whitespace-nowrap` para evitar saltos de línea en montos `S/`. Los metadatos de estado (merma, custodia, retención) se presentan como texto sobrio con separadores `·`, nunca en cápsulas decorativas.
- **Paleta Semántica 60-30-10**: Superficie neutra oscura/clara (`60%`), divisores y encabezados de tabla (`30%`), acentos semánticos estrictos (`10%`: `sky` para Plan A, `amber` para Plan B Exprés, `emerald` para utilidad / ahorro neto del cliente, `teal` para modalidad tubos del cliente).

---

## 3. Key Product Decisions & Trade-Offs

### Decisión 1: Fórmula Exacta de Retención de Ganancia sobre Material Aportado
- **Enfoque elegido**:
  - Costo de tubos retirado por modelo: $C_{\text{tubos}} = \text{Base tubos} \times (1 + 0.06)$ (`S/ 6,917.93` Granel + `S/ 2,305.98` Baguette = **`S/ 9,223.91`** total lote).
  - Custodia Almacén 1 VES retenida en Económico: $C_{\text{custodia}} = C_{\text{tubos}} \times 0.08$ (**`S/ 737.91`** total lote).
  - Ganancia original que aportaban esos tubos al margen objetivo $m$: $G_{\text{tubos}} = C_{\text{tubos}} \times \frac{m}{1 - m}$ (`S/ 4,966.72` al `35%`; `S/ 3,074.64` al `25%`).
  - Ajuste de retención con parámetro editable $\alpha \in [0, 1]$ (default `50%`):
    $$P_{\text{sinCrédito}} = \frac{C_{\text{activo}} - C_{\text{tubos}}}{1 - m} + \alpha \cdot C_{\text{tubos}} \cdot \frac{m}{1 - m}$$
    $$P_{\text{final}} = P_{\text{sinCrédito}} \times (1 + r_{\text{crédito}})$$
- **Por qué**: Garantiza continuidad exacta en todos los extremos (`α = 0%` cede toda la ganancia del tubo; `α = 50%` parte la diferencia 50/50 reduciendo la factura en ~`S/ 11,988` al `35%` mientras retiene `S/ 2,483` de utilidad y eleva el margen efectivo sobre venta de `35.0%` a `~38.0%`; `α = 100%` descuenta estrictamente el costo del tubo preservando el 100% de los soles de utilidad).
- **Alternativa descartada**: Subir arbitrariamente el porcentaje de margen global (por ej. de `35%` a `40%`), porque mezcla el efecto de los tubos con el resto de materiales y mano de obra y dificulta explicar al equipo comercial cuánto de la ganancia del tubo se cedió.

### Decisión 2: Impacto Estimado en Cifras (Margen 35% · Crédito 30d · Base Económico VES)

> [!NOTE]
> Cifras estimadas de referencia con la configuración actual de 15 máquinas unificadas (`VES S/ 22/m²`, `Pintura 41 horn.`, `Sup. Alexander Mejía`, `Retención 50%`):

| Escenario Comercial (`003-2026-SS` · 108 u) | Entrega | Granel HB (81 u) | Baguette HB (27 u) | Venta Lote Sin IGV | Δ vs Plan A Todo Incl. | Utilidad Econ. (S/ · %) |
|---|---|---:|---:|---:|---:|---:|
| **1. Plan A · Todo Incluido** | Mié 23/12 | S/ 863.78 | S/ 819.05 | S/ 92,080.53 | Base | S/ 33,631 · 36.5% |
| **2. Plan B Exprés · Todo Incluido** *(Dual FM+3×)* | Jue 10/12 | S/ 900.76 | S/ 873.35 | S/ 96,542.01 | +S/ 4,461 (+4.8%) | S/ 35,261 · 36.5% |
| **3. Plan A · Cliente pone tubos** *(Ret. 50%)* | Mié 23/12 | ~S/ 752.78 | ~S/ 708.05 | ~S/ 80,092.29 | **-S/ 11,988 (-13.0%)** | ~S/ 30,866 · ~38.5% |
| **4. Plan B Exprés · Cliente pone tubos** *(Ret. 50%)* | Jue 10/12 | ~S/ 789.76 | ~S/ 762.35 | ~S/ 84,553.77 | **-S/ 7,527 (-8.2%)** | ~S/ 32,496 · ~38.4% |

*(Nota: Al incluir recargo financiero de crédito 30d `+2.4%`, la utilidad económica sobre venta refleja el margen neto más la compensación financiera. Con Margen `25%`, el descuento por tubos con retención `50%` es de `~S/ 11,020` totales / `-S/ 102.03/u` promedio.)*

### Decisión 3: Custodia Almacén 1 (`8%`) Activa Aun Sin Compra de Tubos
- **Enfoque elegido**: Separar el cálculo de `Almacén 1` del costo de compra de los tubos aportados, de modo que aunque `Base tubos` y `Merma tubos` pasen a `S/ 0.00` en Caja y Económico, la custodia (`S/ 553.43` Granel + `S/ 184.48` Baguette = `S/ 737.91`) permanezca imputada al espacio de `240 m²` ocupado en VES (con opción informativa transparente en el desglose).
- **Por qué**: Evita subsidiar gratis el bodegaje, descarga y custodia de 344 varillas de 6 metros en Villa El Salvador.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Diagrama de Arquitectura y Flujo de Datos

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                   Estado Reactivo de Contrato 003-2026-SS                  │
│  planMode (A 23/12 | B 10/12)  ×  clientSuppliedTubesConfig                │
│  { enabled: bool, profitRetentionPct: 50, keepAlmacen1Custody: true }      │
└───────────────────────────────┬────────────────────────────────────────────┘
                                │
                                ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                  Motor Puro de Costeo (Evaluación 003-SS)                  │
│                                                                            │
│  1. Clasificación BOM por modelo:                                          │
│     • Tubos 2×1 y 1×1 -> suppliedByClient = true (Base=0, Merma=0 en caja) │
│     • Custodia Almacén 1 (+8% sobre valor ref. tubos c/merma) -> SE QUEDA  │
│     • Resto BOM (ángulos, platinas, planchas, bisagras, garruchas) -> FULL │
│                                                                            │
│  2. Motor de Retención de Ganancia:                                        │
│     • G_tubos = C_tubos_retirado × (m / (1 - m))                           │
│     • Retención = (profitRetentionPct / 100) × G_tubos                     │
│     • Cede al cliente = (1 - α) × G_tubos + C_tubos_retirado               │
│     • Calcula techo de compra conveniente para Shop Smart (S/ y S//var)    │
│                                                                            │
│  3. Evaluador Matriz 4 Escenarios (A-Full, B-Full, A-Tubos, B-Tubos):      │
│     • Ejecuta los 4 puntos en paralelo para comparativo exacto en 1 clic   │
└───────────────┬───────────────────────────────┬────────────────────────────┘
                │                               │
                ▼                               ▼
┌─────────────────────────────────┐  ┌───────────────────────────────────────┐
│ Panel de Escenarios & Matriz 4× │  │  Vista Principal 003-SS & Exportación │
│ • Switch Material (Full/Tubos)  │  │  • KPIs dinámicos + Desglose BOM      │
│ • Control Retención 0–100%      │  │    ("Aportado por cliente" en tubos)  │
│ • Guía Recepción 344 varillas   │  │  • Excel 3 Zonas (tubos en 0 + fee    │
│ • Tabla 4 Escenarios clicable   │  │    custodia/retención formulado)      │
│ • Punto de equilibrio cliente   │  │  • Cotización PDF con cláusula de     │
│                                 │  │    entrega física 229+115 varillas    │
└─────────────────────────────────┘  └───────────────────────────────────────┘
```

### Modelo de Datos y Estado
- **`Contrato003ClientTubesConfig`**:
  - `enabled`: booleano que activa/desactiva el aporte de tubos `2"×1"` y `1"×1"` por el cliente.
  - `profitRetentionPct`: número `0..100` (por defecto `50`) indicando qué porcentaje de la ganancia original del tubo retiene Estrumetal.
  - `keepAlmacen1Custody`: booleano (`true` por defecto) que conserva el `8%` de Almacén 1 VES por recepción y almacenaje de las 344 varillas.
- **`ClientTubesComparisonSummary`** (adjunto al resultado del contrato `003-2026-SS`):
  - Cantidades físicas a exigir al cliente (`229` varillas `2×1` + `115` varillas `1×1` = `344 varillas`), costo retirado (`S/ 9,223.91`), custodia Almacén 1 mantenida (`S/ 737.91`), ganancia original del tubo, ganancia retenida, ganancia cedida, ahorro total para el cliente (sin/con crédito), margen efectivo resultante, precio techo por varilla para Shop Smart y la **matriz precalculada de los 4 escenarios** (`planA_full`, `planB_full`, `planA_tubes`, `planB_tubes`).

### Mapeo de Interacciones y Validaciones
- **Conmutador de Material (`Todo Incluido` ↔ `Cliente aporta tubos`)**: Recalcula inmediatamente KPIs, tabla de modelos, desglose BOM, matriz de 4 escenarios y botones de exportación sin perder los ajustes de Plan B ni Supervisión.
- **Control de Retención (`0%`–`100%`) + presets `0% / 50% / 100%`**: Acota valores entre `0` y `100`, actualiza en vivo la ganancia retenida, el ahorro para Shop Smart y el margen efectivo de conversión.
- **Clic en cualquier columna de la Matriz 4 Escenarios**: Sincroniza automáticamente `planMode` (`Plan A` / `Plan B`) y `clientTubes.enabled` (`false` / `true`), ajustando también los días de supervisión (`20.5d` ↔ `14.0d`).
- **Pruebas unitarias y verificación**: Cobertura completa en `node:test` validando extremos `0%`, `50%` y `100%` de retención, conservación de custodia Almacén 1 (`S/ 737.91`), conteo físico exacto de `344 varillas`, matriz de 4 escenarios, fórmulas de Excel 3 Zonas y recorrido visual en Chromium (`1440×900`).
