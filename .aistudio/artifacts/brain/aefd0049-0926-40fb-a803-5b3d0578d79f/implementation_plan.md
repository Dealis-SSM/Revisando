# Cotizador de Servicio de Fabricación de Mallas Avícolas (Pisos y Techos)

Incorpora un módulo reutilizable de costeo y cotización para servicios de maquila de mallas (pisos y techos para jaulas de ponedoras y levante) dentro de **Costeo & Cotizaciones**, precargado con el pedido actual de **484 pisos y 484 techos**, cronometraje real de planta, costeo **Económico Completo vs. Piso de Caja** para las tejedoras hechizas de 2011 y comparador de subida de tarifas frente al precio actual.

---

## Revisión del Usuario y Decisiones Clave

> [!IMPORTANT]
> Todas las decisiones de negocio y horario fueron confirmadas en la entrevista inicial. Revisa las cifras calculadas y la estructura propuesta antes de aprobar la implementación.

- **Horario de turno confirmado (48 h/sem)**: Lunes a Viernes `08:00 – 17:30` (con `1 h` de almuerzo = `8.5 h/día`) y Sábado `08:00 – 13:30` (`5.5 h/día`). Con este horario, el registro real de Geiser (Jueves `10:30` → Lunes `15:30`, sin horas extra) equivale exactamente a **`26.50 horas`** para `250 pisos` (`9.43 pisos/hora` ≈ `80.2 pisos/jornada`), proyectando **`51.30 horas`** para los `484 pisos` y **`31.65 horas`** para los `484 techos` (a `130 techos/día`).
- **Estructura en el ERP**: Módulo reutilizable como nueva sub-pestaña **`8. Servicio de Mallas (Pisos & Techos)`** dentro de **Costeo & Cotizaciones**, con switches por etapa del proceso y dos configuraciones rápidas: *Pedido Actual (484 pisos + 484 techos · Solo Tejido)* precargado por defecto y *Servicio Completo Estándar (con Enderezado + Recorte/Pulido)* para futuros clientes.
- **Criterio de costeo (Económico Completo vs. Piso de Caja)**: Se calculan y comparan en paralelo ambos pisos para las tejedoras hechizas de 2011 — el **Piso de Caja** (planilla/pozo caja, energía eléctrica penalizada por baja eficiencia, desgaste de barras de cobre `20 × 2.5 × 2.5 cm`, mantenimiento y precintos) y el **Costo Económico Completo** (suma alquiler imputado de planta VES `S/ 22/m²`, estadía real del material del cliente en m² × días, y reserva de reposición/modernización de tejedoras).
- **Enfoque comercial**: Motor de margen objetivo editable entre **`35%` y `50%`** sobre venta, enfrentado lado a lado contra una **Tarifa Actual Editable** (S/ por piso y S/ por techo) para evidenciar la brecha real, el porcentaje de subida recomendado y la utilidad protegida del pedido completo.

---

## 1. Visión General y Concepto Operativo

- **Qué resuelve**: Permite costear con precisión industrial tanto el pedido en curso de `484 pisos (1.20 × 2.40 m)` + `484 techos (0.84 × 2.40 m)` —donde el cliente entrega varillas ya enderezadas/cortadas y asume su propio recorte y pulido— como cualquier futuro servicio completo de maquila de mallas para terceros.
- **Quién lo usa**: Gerencia / Costos y Jefatura de Planta (Jorge Torres) al cotizar servicios de maquila avícola, sustentar técnicamente una subida de precios frente a clientes recurrentes y controlar estadías prolongadas de material en Villa El Salvador.
- **Valor principal**: Convierte tiempos reales medidos en taller (descarga, enderezado `100 kg / 3.5 h`, tejido en dos máquinas hechizas, recorte/pulido Ismael + Gilberto, carga `≤250 = 3 personas` / `>250 = 4 personas` y días de ocupación de piso) en una tarifa defendible con margen real entre `35%` y `50%`, separando el piso de caja mínimo del costo económico real.

---

## 2. Experiencia de Usuario y Diseño Visual

### Flujo Principal del Usuario

1. **Cabecera del Pedido y Presets de Maquila**: El usuario entra a la sub-pestaña `8. Servicio de Mallas (Pisos & Techos)` y ve precargado el pedido actual (`484 pisos` con `250 ya entregados / 234 saldo` + `484 techos de 0.84 × 2.40 m`), el selector de cliente SUNAT y un selector de preset (`Pedido Actual: Solo Tejido + Logística` vs. `Servicio Completo: Rollos + Enderezado + Pulido`).
2. **Cadena de Procesos con Switches Interactivos**: Una barra de etapas horizontales refleja el flujo físico real de planta. Cada proceso se enciende o apaga con un clic y despliega sus parámetros editables al instante:
   - `1. Descarga` (ON · 2 viajes × 10 min × 3 personas)
   - `2. Almacenaje y Estadía` (ON · m² ocupados × días en planta + cláusula por día extra)
   - `3. Enderezado y Corte · Jorge` (OFF en este pedido · 1 rollo 100 kg / 3.5 h + traslado 5 m)
   - `4. Tejido Pisos · Tejedora Grande 2011` (ON · Geiser/Gustavo, cronometraje Jue 10:30 → Lun 15:30 = 26.5 h / 250 u)
   - `5. Tejido Techos · Tejedora Pequeña 2011` (ON · Geiser, 130 u/día, 0.84 × 2.40 m)
   - `6. Recorte Cizalla + Pulido Flap · Ismael & Gilberto` (OFF en este pedido · traslado 7 m + discos flap)
   - `7. Precintos y Empaque` (ON · 4–6 precintos por paquete de 10, editable)
   - `8. Traslado 45 m y Carga Camión` (ON · regla automática 1 min/paq., 3 pers. si ≤250 u / 4 pers. si >250 u)
3. **Panel de Cronometraje y Tejedoras Hechizas (2011)**: Muestra el desglose horario verificado del lote de 250 pisos (Jue `6.0 h` + Vie `8.5 h` + Sáb `5.5 h` + Lun `6.5 h` = `26.5 h`) y los parámetros editables de ambas máquinas (potencia kW, factor de baja eficiencia energética hechiza, juego de barras de cobre `20 × 2.5 × 2.5 cm` y vida útil, reserva de reposición y mantenimiento).
4. **Tabla Comparativa de Costos (Caja vs. Económico) y Decisión Comercial**:
   - Desglose línea por línea asignado a **Pisos** y **Techos** (Mano de obra/Supervisión Jorge + Geiser, Energía alta de tejedoras, Barras de cobre y pallets, Reserva de máquina, Estadía en planta m², Descarga/Carga y Precintos).
   - **Simulador de Subida de Precio (`35% – 50%` Margen)**: Control deslizante + botones rápidos (`35%`, `40%`, `45%`, `50%`) y campos editables de **Tarifa Actual Cobrada (S/ piso y S/ techo)** que muestran la brecha monetaria, el `% de subida sugerida`, el margen real que deja la tarifa actual (con alerta si está por debajo del costo económico o bajo el objetivo) y el resumen financiero del pedido completo de `968 mallas`.
5. **Acciones de Salida (Cotización Lista para Enviar)**:
   - **Enviar al Emisor de Cotización (Sub-pestaña 4)** con ítems, precios unitarios y alcance/exclusiones redactados automáticamente.
   - **Descargar Cotización PDF** (genera hoja comercial limpia para el cliente + hoja técnica interna opcional de sustento de costos y tiempos).
   - **Exportar Desglose CSV** para archivo o auditoría en Excel.

### Identidad Visual y Tema

- **Dirección Estética**: Industrial técnico de alta densidad, integrado de forma nativa en la interfaz existente de ForjaERP (soporte completo Light y Dark mode sincronizado con `.dark`).
- **Paleta de Colores (Disciplina 60-30-10)**: Superficie neutra dominante (`bg-white` / `dark:bg-slate-900`), planos estructurales con bordes hairline (`border-slate-200 dark:border-slate-800`, sin tarjetas anidadas ni barras gruesas laterales `border-l-4`), acento principal técnico `sky-600` para controles activos y semántica estricta con texto explícito (`emerald` para margen sano / ahorro, `amber` para advertencia de tarifa baja o estadía, `rose` para pérdida económica).
- **Tipografía y Números Tabulares**: Mantiene el sistema tipográfico del ERP (`Plus Jakarta Sans` en títulos, `Public Sans` en etiquetas y controles densos, `JetBrains Mono` con `tabular-nums` obligatorio en toda cifra de soles, horas, kW, m² y porcentajes).
- **Disciplina de Metadatos y Controles**: Sin cápsulas/pills decorativas ni puntos pulsantes; metadatos separados con `·`, botones y pestañas en una sola línea (`whitespace-nowrap shrink-0`), y tablas compactas alineadas a la derecha en columnas numéricas.

---

## 3. Decisiones Clave de Producto y Trade-offs

- **Motor de Costeo Integrado a la Fuente Única de Verdad**
  - *Enfoque elegido*: Consumir directamente `calculateUnifiedPlantRates` (`Tarifa HH Caja`, `Tarifa HH Económica`, `Tarifa_alquiler_m2_pen = S/ 22/m²`, `Tarifa_energia_kwh = S/ 0.65/kWh`) y los costos reales de planilla (`Geiser`, `Jorge Torres`, `Gustavo`, `Ismael`, `Gilberto`) para evitar contradicciones con el resto del ERP.
  - *Por qué*: Cualquier cambio en alquiler VES, tarifa de luz o eficiencia de planta (`82%`) actualiza automáticamente las tarifas de mallas sin duplicar parámetros.
  - *Alternativa descartada*: Crear un cotizador aislado con tarifas fijas desconectadas de la planilla y del inmueble de 1,403.86 m².
- **Tratamiento de Máquinas Hechizas (2011) sin Doble Conteo**
  - *Enfoque elegido*: En **Piso de Caja** la depreciación contable es `S/ 0` (máquinas amortizadas desde 2011), pero se cobran íntegramente energía penalizada por baja eficiencia, desgaste de barras de cobre (`20 × 2.5 × 2.5 cm`) y mantenimiento correctivo. En **Costo Económico** se añade una reserva editable de reposición/modernización de tejedora + alquiler de piso ocupado.
  - *Por qué*: Permite saber exactamente desde qué sol se cubre caja en una negociación difícil y cuánto debe cobrarse realmente para financiar la futura renovación tecnológica y el costo de oportunidad del terreno.
- **Separación Explícita de Despachos (Lote 1 Entregado vs. Saldo Pendiente)**
  - *Enfoque elegido*: Modelar explícitamente el avance actual (`250 pisos ya producidos y despachados` + `234 pisos y 484 techos pendientes`) permitiendo elegir si el saldo se despacha en 1 camión grande (`718 u > 250` → 4 personas) o 2 camiones separados (`234 u` con 3 personas + `484 u` con 4 personas).
  - *Por qué*: Refleja fielmente la realidad operativa que reportaste y ajusta el costo de carga automáticamente según la regla de 250 unidades.
- **Cláusula Monetizable de Estadía en Planta**
  - *Enfoque elegido*: Incluir días incluidos de estadía en el costo económico (por ocupación de m² en VES) y una tarifa explícita de **sobre-estadía diaria por pallet/lote** visible tanto en el simulador como en las condiciones comerciales de la cotización PDF.
  - *Por qué*: Ataca directamente el problema histórico de que el material de terceros se quede semanas ocupando espacio valioso en planta sin compensación.

---

## 4. Arquitectura Técnica y Estrategia de Datos *(Referencia Técnica)*

### Diagrama de Arquitectura y Flujo de Datos

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                FUENTE ÚNICA DEL ERP (Estrumetal / Planilla)                  │
│  • Parámetros Planta (S/ 22/m², kWh S/ 0.65, Eficiencia 82%, Pozo Caja/Econ) │
│  • Planilla Real (Geiser, Gustavo, Jorge Torres, Ismael, Gilberto)           │
│  • Catálogo de Clientes SUNAT y Historial de Crédito                         │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│            MOTOR DE COSTEO MAQUILA DE MALLAS (Puro y Testeable)              │
│  ┌──────────────────────────────┐   ┌─────────────────────────────────────┐  │
│  │ Calculadora Horario & Ritmos │   │ Evaluador de 8 Procesos (Switches)  │  │
│  │ • Turno L-V 8.5h + Sáb 5.5h  │   │ • Descarga · Estadía m² · Enderez.  │  │
│  │ • Jue 10:30→Lun 15:30 = 26.5h│   │ • Tejedora Grande / Pequeña (2011)  │  │
│  │ • Pisos: 9.43 u/h · Techos:  │   │ • Barras Cobre · Energía Ineficiente│  │
│  │   130 u/día (15.29 u/h)      │   │ • Recorte/Pulido · Precintos · Carga│  │
│  └──────────────┬───────────────┘   └──────────────────┬──────────────────┘  │
│                 └──────────────────┬───────────────────┘                     │
│                                    ▼                                         │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │ Doble Contabilidad (Caja vs. Económico) + Comparador Comercial 35%-50% │  │
│  │ • Costo Unitario y Lote por Modelo (Piso 1.20×2.40 / Techo 0.84×2.40)  │  │
│  │ • Brecha vs. Tarifa Actual Editable (% Subida, Utilidad Ganada/Perdida)│  │
│  └────────────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │
          ┌────────────────────────────┼────────────────────────────┐
          ▼                            ▼                            ▼
┌───────────────────┐      ┌───────────────────────┐      ┌───────────────────┐
│ Panel Interactivo │      │ Emisor de Cotización  │      │ Exportador PDF &  │
│ Sub-pestaña 8     │      │ (Sub-pestaña 4 ERP)   │      │ CSV (jsPDF)       │
│ • Switches & KPIs │      │ • Precarga ítems,     │      │ • Hoja Cliente    │
│ • Comparador %    │      │   precios y exclusión │      │ • Hoja Interna de │
│ • LocalStorage    │      │   de pulido/estadía   │      │   Sustento Costos │
└───────────────────┘      └───────────────────────┘      └───────────────────┘
```

### Modelo de Datos y Estado

- **Configuración del Pedido (`MeshServiceOrderConfig`)**: Almacenada en estado React con persistencia automática en `localStorage` (y botón para restaurar el pedido precargado de 484 pisos + 484 techos). Contiene cantidades de pisos y techos, avance ya entregado (`250 pisos`), medidas (`1.20×2.40 m` y `0.84×2.40 m`), cliente seleccionado, margen objetivo (`35%–50%`), tarifas actuales de referencia por piso y por techo, y días de estadía en planta.
- **Switches y Parámetros de Proceso (`MeshProcessToggles & Specs`)**: Flags booleanos independientes para cada una de las 8 etapas más parámetros editables de turno (L–V / Sábado), parámetros de las dos tejedoras hechizas 2011 (kW nominal, factor de ineficiencia, valor/vida de barras de cobre `20 × 2.5 × 2.5 cm`, reserva mensual de reposición), rendimiento de enderezadora (`100 kg / 3.5 h`), discos flap, precintos por paquete de 10 y despachos.
- **Resultado Calculado (`MeshServiceEconomicsResult`)**: Objeto inmutable derivado en tiempo real con el desglose completo en `S/` (Piso de Caja y Costo Económico) por proceso, por modelo (Piso vs. Techo) y por pedido total, más el comparativo contra tarifa actual y los textos de alcance/exclusiones listos para cotizar.

### Mapeo de Interacciones y Validación

- **Edición en vivo sin latencia**: Cambiar cualquier cantidad, switch de proceso, hora de turno, días de estadía, factor eléctrico, tarifa actual o slider de margen recalcula toda la tabla de costos, las brechas de subida y el resumen de utilidad instantáneamente.
- **Validaciones de borde**: Impide márgenes inválidos o cantidades negativas, bloquea división por cero cuando un modelo tiene cantidad `0` o un proceso está apagado, y alerta visualmente cuando la tarifa actual queda por debajo del Costo Económico o del Piso de Caja.
- **Pruebas unitarias automatizadas**: Suite de tests dedicada verificando la aritmética exacta de horas (`26.5 h` para 250 pisos, `51.30 h` para 484 pisos, `31.65 h` para 484 techos), la regla de carga (`≤250 = 3 personas` vs. `>250 = 4 personas`), el encendido/apagado de switches (Enderezadora y Pulido en `S/ 0` cuando están OFF) y la coherencia entre Piso de Caja, Costo Económico y Margen `35%–50%`.
