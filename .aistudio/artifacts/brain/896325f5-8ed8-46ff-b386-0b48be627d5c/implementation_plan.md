# ForjaERP Windows Native — Migración 1:1 desde tu Estructura Actual (.ZIP) + ERP Industrial en Go (Gio UI)

Reconstrucción y migración integral de tu aplicación actual hacia un ejecutable de escritorio nativo para Windows 11 desarrollado 100% en Go puro con **Gio UI (`gioui.org`)**, conservando toda la estructura de datos, lógica de negocio, módulos e integraciones específicas de fábrica de tu proyecto original, y sumando las capacidades nativas Win32 y SQLite embebido.

## User Review & Critical Decisions

> [!WARNING]
> **Aviso sobre el archivo `.zip`:** Debido al error inesperado que ocurrió al inicio de la sesión (`There was an unexpected error`), **tu archivo `.zip` no llegó a adjuntarse al espacio de trabajo** (actualmente el contenedor sólo tiene los archivos base vacíos).
>
> **¿Cómo procedemos para leer tu `.zip` al 100%?**
> 1. **Opción recomendada ahora mismo:** Adjunta de nuevo tu archivo `.zip` (o pega el árbol de carpetas/archivos principales) en un mensaje del chat antes de aprobar el plan. En cuanto lo subas, inspeccionaré cada archivo, tabla y módulo para reflejar exactamente tus pantallas, modelos y lógica en el código Go.
> 2. **Soporte directo dentro de la aplicación:** Adicionalmente, he añadido al plan un **Motor de Importación y Adaptación de Proyecto `.ZIP` en vivo** para que también puedas arrastrar tu `.zip` directamente en la interfaz y convertir/mapear al instante tus módulos, esquemas SQL/JSON y vistas existentes hacia el código fuente nativo en Go + Gio UI.

- **Fusión de tu Estructura Actual + Capacidades Nuevas**: No se reemplazará tu lógica existente por un ERP genérico; todo lo definido en el plan (Órdenes de Producción, BOM, Inventario, Telemetría PLC/SCADA, Calidad, Lotes y Reportes) se acopla directamente sobre la estructura de módulos, tablas y flujos que ya utilizas en tu fábrica.
- **Stack Nativo Confirmado (100% Go Puro + Gio UI)**: Arquitectura en modo inmediato (`gioui.org/layout`, `gioui.org/op`, `gioui.org/widget/material`) con renderizado Direct3D 11 / OpenGL sobre Windows.
- **Integración Profunda con Windows 11 (Win32 Syscalls)**: Barra de menús nativa (`user32.dll`), icono en la bandeja del sistema (`shell32.dll`) con ejecución en segundo plano, diálogos nativos de archivos (`comdlg32.dll`), exportación PDF/Excel e impresión directa, y sincronización de tema Oscuro/Claro estilo Fluent/Mica (`dwmapi.dll`).
- **Persistencia SQLite Embebida (`modernc.org/sqlite`)**: Esquema SQLite local que migra tus tablas y entidades actuales sin requerir servidor externo.

---

## 1. Overview & Core Concept

- **What It Does**: Relanza tu ERP de fábrica actual como una aplicación nativa de Windows 11 en Go puro, preservando la estructura funcional que ya utilizas en planta e incorporando las mejoras de rendimiento, operación offline sobre SQLite local, ejecución en segundo plano en el System Tray y generación completa del código fuente en Go.
- **Target Audience / Persona**: El equipo operativo, administrativo y de planta de tu fábrica que ya conoce la estructura y nomenclatura de tu sistema actual, pero requiere la velocidad, estabilidad, atajos de teclado y experiencia de un software nativo de Windows.
- **Key Value**: Continuidad operativa total (respetando la estructura de tu `.zip` original) combinada con un salto tecnológico a Go + Gio UI sin navegadores intermedios ni latencia web.

---

## 2. User Experience & Visual Design

### Key User Flows
1. **Ingesta y Mapeo 1:1 de tu Estructura `.ZIP`**:
   - Si adjuntas el `.zip` en el chat (o lo cargas en el analizador integrado de la app), el sistema extrae e indexa tus módulos, modelos de datos, endpoints/servicios, vistas y reportes actuales, integrándolos directamente tanto en la aplicación interactiva como en los paquetes `.go` generados.
2. **Marco de Ventana Nativa Windows 11 & Barra de Menús**:
   - Barra de título estilo Windows 11 Mica, barra de menús nativa (`Archivo`, `Módulos del Sistema`, `Producción / Fábrica`, `Inventario`, `Integraciones / PLC`, `Reportes`, `Ventana`, `Ayuda`) y atajos globales (`Ctrl+N`, `Ctrl+F`, `Ctrl+E` exportar Excel/CSV, `Ctrl+P` imprimir/PDF, `Ctrl+I` importar `.zip`/datos, `Ctrl+D` alternar tema Windows, `F5` refrescar).
3. **Módulos Operativos de Fábrica (Estructura Existente + Ampliaciones)**:
   - Ejecución completa de tus flujos de negocio actuales complementados con programación de órdenes de producción, explosión de materiales (BOM), control de almacén y kardex, monitoreo de planta/máquinas, trazabilidad de lotes y facturación/despachos.
4. **System Tray en Segundo Plano y Diálogos Nativos de Windows**:
   - Minimizado a la bandeja del sistema de Windows 11 manteniendo activas las tareas de sincronización e integraciones de fábrica en segundo plano, con notificaciones nativas y exportación directa a PDF y Excel mediante diálogos del sistema.
5. **Estudio de Código Fuente Go + Gio UI (Sincronizado con tu `.ZIP`)**:
   - Visor y generador de código fuente 100% en Go donde cada módulo y entidad de tu estructura original aparece traducido a paquetes Go (`internal/domain`, `internal/storage/sqlite`, `internal/ui/gio`, `internal/win32`, `internal/integrations`), listo para descargar como proyecto compilable con `build_windows.bat`.

### Visual Identity & Theme
- **Aesthetic Direction**: Diseño industrial de alta precisión estilo Windows 11 Fluent Design (superficies Mica/Acrylic sobrias, bordes nítidos de `1px`, grillas densas y legibles).
- **Color Palette & Mood (Regla 60-30-10 con Soporte Dual Oscuro/Claro Sincronizado)**:
  - **60% Lienzo Dominante (`--background`)**: Pizarra profunda Windows 11 Dark Mica (`#0F172A` / `#111827`) en modo oscuro y gris técnico limpio (`#F8FAFC` / `#FFFFFF`) en modo claro.
  - **30% Superficies Estructurales (`--surface`)**: Paneles laterales, barras de menús y cabeceras tabulares (`#1E293B` en oscuro, `#F1F5F9` en claro) con divisores de `1px` (`#334155` / `#E2E8F0`).
  - **10% Presupuesto de Acento (`--primary` & Semánticos)**: Azul Windows Fluent (`#0284C7` / `#38BDF8`) para acciones primarias; estados semánticos con etiqueta textual e icono: Verde Operativo (`#16A34A`), Ámbar Precaución (`#D97706`) y Carmesí Alerta (`#DC2626`).
- **Typography & Hierarchy**:
  - *Encabezados y Estructura*: `Plus Jakarta Sans` (SemiBold 600 / Bold 700).
  - *Cuerpo y Controles*: `Public Sans` (Regular 400 / Medium 500) para lectura ágil en tablas de alta densidad.
  - *Datos Numéricos, Lotes, SKUs y Código Go*: `JetBrains Mono` con `font-variant-numeric: tabular-nums`.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Preservación Estructural del Proyecto Existente (`.ZIP`) + Arquitectura Modular en Go**
  - *Chosen Approach*: Mapear cada módulo, tabla y servicio del proyecto original hacia paquetes Go dedicados, sumando encima las capacidades de escritorio nativo (Gio UI, Win32 API, SQLite WAL, System Tray y exportadores PDF/Excel) sin perder ninguna funcionalidad preexistente.
  - *Why*: Garantiza que el relanzamiento en Windows conserve el 100% del conocimiento de dominio específico de tu fábrica mientras suma todas las ventajas del nuevo motor en Go.

- **Decision 2: Bucle GUI en Modo Inmediato con Gio UI (`gioui.org`) + Syscalls Win32**
  - *Chosen Approach*: Renderizado nativo por GPU en Go puro combinado con llamadas directas a las DLL de Windows (`user32.dll`, `shell32.dll`, `comdlg32.dll`, `dwmapi.dll`, `advapi32.dll`).
  - *Why*: Ofrece un binario único `.exe` ultraligero, sin dependencias de navegador y con integración real con la barra de tareas, menús y sistema de archivos de Windows 11.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Diagram

```
┌───────────────────────────────────────────────────────────────────────────────────────┐
│              ESTRUCTURA ACTUAL DE TU ERP (.ZIP) + AMPLIACIONES NATIVAS                │
└───────────────────────────────────────────┬───────────────────────────────────────────┘
                                            ▼
┌───────────────────────────────────────────────────────────────────────────────────────┐
│                   APLICACIÓN NATIVA WINDOWS 11 (Go + Gio UI + Win32)                  │
├───────────────────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────┐  ┌─────────────────────────┐  ┌───────────────────────┐  │
│  │  Puente Nativo Win32    │  │ Bucle Inmediato Gio UI  │  │ Integraciones Fábrica │  │
│  │  • System Tray (Shell32)│  │ • Vistas de tu .ZIP     │  │ • Conectores Propios  │  │
│  │  • Menú Nativo (User32) │  │ • Producción / BOM / Inv│  │ • Goroutines PLC/SCADA│  │
│  │  • Diálogos (Comdlg32)  │  │ • Fluent Dark/Light     │  │ • Importador de .ZIP  │  │
│  │  • Tema Mica (Dwmapi)   │  │ • Generador Código Go   │  │ • Exportador PDF/XLSX │  │
│  └────────────┬────────────┘  └────────────┬────────────┘  └───────────┬───────────┘  │
│               └────────────────────────────┼───────────────────────────┘              │
│                                            ▼                                          │
│  ┌─────────────────────────────────────────────────────────────────────────────────┐  │
│  │       Capa de Dominio Unificada & Base de Datos Local SQLite (Modo WAL)         │  │
│  │  [Tablas y Entidades de tu .ZIP] + [Órdenes MES] + [Inventario/BOM] + [Planta]  │  │
│  └─────────────────────────────────────────────────────────────────────────────────┘  │
└───────────────────────────────────────────────────────────────────────────────────────┘
```

### Interactive Component & State Mapping
- **Analizador e Importador de Estructura `.ZIP`**: Permite cargar cualquier archivo `.zip` del proyecto actual para inspeccionar sus archivos en árbol, extraer sus modelos/tablas/vistas y regenerar dinámicamente los paquetes `.go` y las vistas del ERP con la estructura exacta detectada.
- **Módulos del ERP (Existentes + Nuevos)**: Navegación fluida por barra lateral y barra de menús nativa de Windows con soporte completo de altas, bajas, modificaciones, filtros en tiempo real, atajos de teclado, exportación nativa Excel/CSV, impresión técnica PDF/ZPL y ejecución en segundo plano en la bandeja del sistema.
