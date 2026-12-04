# Arquitectura de Almacenamiento Local + Nube (Facturas 2013–2026 + Decenas de Miles de Planos Pesados) — ForjaERP

Definición de arquitectura de persistencia híbrida para **Cía. Estrumetal S.A.C.**, manteniendo el 100% de los cálculos en local y resolviendo de forma ultra-económica el almacenamiento de:
1. **Base de datos operativa e índices de búsqueda (`Cloudflare D1` — SQLite FTS5)**.
2. **Facturas en PDF desde 2013–2026 fuera de SUNAT (`Cloudflare R2`)**.
3. **Decenas de miles de planos pesados de varias hojas (PDFs multipágina / CAD `.dwg` / escaneos)** sin que la factura mensual de nube se dispare (**sin modificar el código actual del sistema**).

---

## User Review & Critical Decisions

> [!IMPORTANT]
> **¿Por qué decenas de miles de planos cambian la estrategia de archivos?**
> Mientras que 40,000 facturas PDF pesan apenas **~15 GB** (~S/ 0.40/mes), **30,000 a 50,000 planos de varias hojas** (de 5 MB a 20 MB cada uno) pueden sumar entre **200 GB y 1,000 GB (1 TB)**.
> Para no pagar de más, la recomendación se divide en **3 niveles de ahorro** que puedes combinar.

- **Decisión Confirmada 1**: Mantener el código actual intacto (`Solo era consulta de arquitectura, no modificar codigo`).
- **Decisión Confirmada 2**: Usar **`Cloudflare D1` (S/ 0.00/mes)** para todos los índices relacionales y búsqueda `FTS5` (incluyendo el texto de los cajetines de los planos, códigos de pieza, cliente, OP y facturas 2013–2026).
- **Decisión Confirmada 3**: Usar **`Cloudflare R2`** para las facturas PDF (2013–2026) y cotizaciones, y aplicar la **Estrategia de Planos Pesados** (compresión vectorial sin pérdida + **Backblaze B2 / Hetzner Storage Box / R2 selectivo**) explicada abajo.

---

## 1. ¿Cuánto pesan realmente "Decenas de Miles de Planos" y cuánto cuestan en cada nube?

Calculando entre **25,000 y 50,000 planos multipágina**:
- **Caso A (200 GB)**: ej. 25,000 planos de ~8 MB promedio.
- **Caso B (500 GB)**: ej. 35,000 planos de ~14 MB promedio.
- **Caso C (1,000 GB = 1 TB)**: ej. 50,000 planos de ~20 MB promedio.

### Tabla Comparativa de Precios Mensuales para Alojar los Planos Pesados (1 USD = S/ 3.75)

| Opción para Guardar los Planos en la Nube | Costo por **200 GB** de Planos | Costo por **500 GB** de Planos | Costo por **1 TB (1,000 GB)** de Planos | Costo por Descargar / Ver Planos | Ventaja Principal para tus Planos |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Estrategia Inteligente: Compresión Local (reduce ~70%) + `Cloudflare R2` 🏆** | Baja a ~60 GB → **~S/ 2.80 / mes** ($0.75) | Baja a ~150 GB → **~S/ 7.90 / mes** ($2.10) | Baja a ~300 GB → **~S/ 16.30 / mes** ($4.35) | **S/ 0.00** ($0 ilimitado) | Todo queda en la misma cuenta de Cloudflare, abres cualquier hoja en `< 150 ms` y reduces el peso antes de subir sin perder calidad. |
| **2. `Backblaze B2` conectado a Cloudflare** *($0.006 / GB-mes — 60% más barato que R2)* | **~S/ 4.50 / mes** ($1.20) | **~S/ 11.25 / mes** ($3.00) | **~S/ 22.50 / mes** ($6.00) | **S/ 0.00** *(Gratis vía Cloudflare CDN)* | Es el Object Storage compatible con S3 más barato del mercado cuando pasas de 300 GB sin comprimir. |
| **3. `Hetzner Storage Box BX11`** *(Disco de Red en la Nube de 1 TB fijo)* | **~S/ 13.50 / mes** (€3.20 fijos hasta 1 TB) | **~S/ 13.50 / mes** (€3.20 fijos hasta 1 TB) | **~S/ 13.50 / mes** (€3.20 fijos hasta 1 TB) | **S/ 0.00** (Tráfico ilimitado) | Lo puedes montar en Windows como una unidad de red **`Z:\Planos`** (SMB/SFTP) y meter ahí 1 TB entero por S/ 13.50 fijos al mes. |
| **4. `Cloudflare R2` en Bruto** *(Subiendo los planos sin comprimir nada, $0.015/GB)* | **~S/ 10.70 / mes** ($2.85) | **~S/ 27.55 / mes** ($7.35) | **~S/ 55.70 / mes** ($14.85) | **S/ 0.00** ($0 ilimitado) | Cero configuración extra, pero pagas por bytes inflados que tienen los PDFs salidos de CAD. |
| **5. `Google Firebase Storage` / `AWS S3`** *(Descartados)* | ~S/ 20 a S/ 35 / mes + descargas | ~S/ 50 a S/ 90 / mes + descargas | **~S/ 110 a S/ 220 / mes** + descargas | **Caro** ($0.09–$0.12 por GB visto) | Si en planta abren planos pesados todos los días, el cobro por descarga (egress) dispara la factura. |

---

## 2. Mis 3 Recomendaciones Prácticas para tus Decenas de Miles de Planos

### Recomendación 1: Desinflar los Planos en Local antes de Subirlos (Ahorra 65% a 80% de espacio gratis)
Los planos de varias hojas pesan tanto no por las líneas del dibujo, sino porque los programas CAD (AutoCAD, Inventor, SolidWorks) o los escáneres guardan flujos sin comprimir, fuentes repetidas en cada hoja o imágenes TIFF crudas:
- **Si tus planos son PDFs exportados de CAD (vectoriales)**:
  - Tu programa en Go los pasa automáticamente en tu PC por **`qpdf --stream-data=compress --object-streams=generate`** o **`pdfcpu optimize`** antes de subirlos a la nube.
  - **Resultado**: Un PDF de 15 páginas que pesaba **18 MB baja a ~3.5 MB** en 0.5 segundos, **100% sin pérdida (lossless)**: las cotas, capas, vectores y el zoom infinito al 1,600% quedan exactamente idénticos.
- **Si tus planos son archivos `.DWG` / `.DXF` nativos**:
  - Al comprimirlos con **`Zstandard (zstd -19)`** en Go antes de subirlos, pesan **70% menos**.
- **Si tienes planos antiguos escaneados (imagen)**:
  - Se convierten en local a **PDF con compresión JBIG2 (blanco y negro técnico) o WebP a 300 DPI**, bajando de **25 MB a ~2 MB** por plano multipágina sin perder legibilidad en medidas ni tolerancias.

---

### Recomendación 2: Separar "Vista Previa Instantánea por Hoja" del "Archivo Maestro Pesado"
Cuando un ingeniero, cotizador u operario busca un plano entre 40,000 archivos, **en el 90% de los casos primero necesita encontrar el plano correcto y ver las hojas en pantalla** antes de descargar el archivo pesado:
1. **En `Cloudflare D1` (Gratis, S/ 0/mes)**:
   - Se indexa automáticamente el **texto de todas las hojas del plano** (título del cajetín, cliente, código de pieza, espesor `1.5 mm`, material `LAF`, número de OP o pedido) usando **`SQLite FTS5`**.
2. **En `Cloudflare R2` (Casi gratis, < S/ 2/mes)**:
   - Se guarda una **vista rápida en WebP de alta definición (150 KB por hoja)** para que desde el ERP puedas pasar las páginas del plano en **50 milisegundos** sin esperar a que baje un archivo de 20 MB.
3. **El archivo original completo (PDF pesado / DWG)**:
   - Solo se descarga cuando haces clic en **"Abrir PDF Original / Imprimir a Escala / Descargar CAD"**.

---

### Recomendación 3: ¿Qué combinación elegir según cómo quieras trabajar?

* **Opción Ganadora A — Todo en Cloudflare (`D1 + R2`) con Optimización Local de PDFs (~S/ 8 a S/ 16 / mes en total con Facturas + 50,000 Planos)**:
  - Ideal si quieres **un solo proveedor para absolutamente todo** (Base de datos SQLite en D1 + Facturas 2013–2026 en R2 + Planos optimizados en R2).
  - Al pasar los planos por optimización sin pérdida (`qpdf`/`zstd`) antes de subirlos, incluso **500 GB de planos reales bajan a ~150 GB en R2**, por lo que pagas solo **~S/ 7.90 al mes** por los planos + **~S/ 1.15 al mes** por los 13 años de facturas (**~S/ 9.00 / mes en total**).

* **Opción Ganadora B — Híbrida Ultra-Barata si superas 1 TB sin comprimir (`Cloudflare D1 + R2` para Facturas/Índices + `Hetzner Storage Box 1 TB` o `Backblaze B2` para Planos Brutos)**:
  - Guardas la Base de Datos, las Facturas 2013–2026 y las miniaturas rápidas de los planos en **Cloudflare (pagando ~S/ 1.50/mes)**.
  - Guardas el **1 TB (1,000 GB) de planos pesados originales** en **Hetzner Storage Box BX11 (~S/ 13.50/mes fijos)** o **Backblaze B2 (~S/ 22.50/mes por 1 TB)**.

---

## 3. Resumen del Presupuesto Total Mensual (Toda la Empresa en la Nube)

| Qué estás guardando en la Nube | Volumen Bruto en tu PC | Volumen Optimizado en Nube | Dónde se guarda | Costo Mensual Aproximado |
| :--- | :--- | :--- | :--- | :--- |
| **1. Base de Datos + Índices FTS5** *(OPs, Cotizaciones, 50,000 Facturas y Cajetines de 40,000 Planos)* | ~180 MB de texto e índices | ~180 MB | **Cloudflare D1** *(Gratis hasta 500 MB)* | **S/ 0.00 / mes** |
| **2. Todas las Facturas en PDF (2013–2026) + Cotizaciones + Fotos OP** *(Disponibles fuera de SUNAT)* | ~25 GB (unos 50,000 PDFs) | ~20 GB | **Cloudflare R2** *(10 GB gratis + 10 GB pagos)* | **~S/ 0.56 / mes** ($0.15) |
| **3. Decenas de Miles de Planos de Varias Hojas** *(Ej. 35,000 planos multipágina)* | ~450 GB en bruto | **~135 GB** *(con optimización vectorial sin pérdida)* | **Cloudflare R2** *(o Backblaze B2 / Hetzner)* | **~S/ 7.60 / mes** ($2.02) |
| **4. Descargas y Visualizaciones en Oficina/Planta** *(Egress de PDFs y Planos)* | Ilimitadas | Ilimitadas | **CDN Cloudflare** | **S/ 0.00 / mes** ($0.00) |
| **TOTAL MENSUAL POR TODO EL HISTÓRICO (2013–2026 + PLANOS + ERP)** | **~475 GB brutos** | **~155 GB en nube** | **100% en Cloudflare** | **~S/ 8.15 / mes** (~$2.17 USD/mes) |

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                 PC DE OFICINA / PLANTA (Windows + Go + React)                │
│                                                                              │
│  ┌────────────────────────────────────┐    ┌──────────────────────────────┐  │
│  │  Optimizador Local en Go (Subida)  │    │  Buscador Instantáneo (0.1ms)│  │
│  │  • Extrae texto de Facturas y      │    │  • Busca planos por cliente, │  │
│  │    cajetines de Planos → FTS5      │    │    medida, código u OP       │  │
│  │  • Optimiza PDF multipágina (-70%  │    │  • Abre hoja en <150 ms sin  │  │
│  │    peso sin perder vectores CAD)   │    │    bajar 20 MB cada vez      │  │
│  └─────────────────┬──────────────────┘    └──────────────▲───────────────┘  │
└────────────────────┼──────────────────────────────────────┼──────────────────┘
                     │                                      │
                     ▼                                      │ $0 por Descargar
┌───────────────────────────────────────────────────────────┼──────────────────┐
│             CUENTA ÚNICA CLOUDFLARE ( ~S/ 8.15 / mes por TODO )              │
│                                                           │                  │
│  ┌────────────────────────────────────┐  ┌────────────────┴───────────────┐  │
│  │   Cloudflare D1 (SQLite Cloud)     │  │  Cloudflare R2 (Archivos)      │  │
│  │  • Tablas OPs, Facturas, Cotiz.    │  │  • /facturas-2013-2026/*.pdf   │  │
│  │  • Catálogo de 40,000+ Planos      │─►│  • /planos-multipagina/*.pdf   │  │
│  │  • Índice FTS5 (Texto de todas las │  │  • /planos-preview-hojas/*.webp│  │
│  │    hojas de planos y facturas)     │  │  • /op-imagenes/*.webp         │  │
│  │  • Costo: S/ 0.00 / mes            │  │  • Costo: ~S/ 8.15 / mes       │  │
│  └────────────────────────────────────┘  └────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────────┘
```
