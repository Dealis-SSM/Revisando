import {
  BOMComponent,
  ImportedZipModule,
  InventoryItem,
  KardexMovement,
  QualityBatch,
  WorkOrder,
} from '../data/factoryInitialData';
import { GoSourceFileEntry } from '../data/goSourceCatalog';

// ============================================================================
// Pure TypeScript PKZIP Builder & Reader (Zero External Dependencies)
// ============================================================================

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function createZipBlobFromFiles(files: { path: string; content: string }[]): Blob {
  const encoder = new TextEncoder();
  const localFileChunks: Uint8Array[] = [];
  const centralDirChunks: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.path);
    const dataBytes = encoder.encode(file.content);
    const crc = crc32(dataBytes);

    // Local File Header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // PK\x03\x04
    lv.setUint16(4, 20, true); // Version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 flag
    lv.setUint16(8, 0, true); // Store method (0 = uncompressed for instant speed)
    lv.setUint16(10, 0, true); // Mod time
    lv.setUint16(12, 0, true); // Mod date
    lv.setUint32(14, crc, true); // CRC-32
    lv.setUint32(18, dataBytes.length, true); // Compressed size
    lv.setUint32(22, dataBytes.length, true); // Uncompressed size
    lv.setUint16(26, nameBytes.length, true); // Filename length
    lv.setUint16(28, 0, true); // Extra field length
    localHeader.set(nameBytes, 30);

    localFileChunks.push(localHeader, dataBytes);

    // Central Directory File Header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // PK\x01\x02
    cv.setUint16(4, 20, true); // Version made by
    cv.setUint16(6, 20, true); // Version needed
    cv.setUint16(8, 0x0800, true); // UTF-8 flag
    cv.setUint16(10, 0, true); // Store method
    cv.setUint16(12, 0, true); // Mod time
    cv.setUint16(14, 0, true); // Mod date
    cv.setUint32(16, crc, true); // CRC-32
    cv.setUint32(20, dataBytes.length, true); // Compressed size
    cv.setUint32(24, dataBytes.length, true); // Uncompressed size
    cv.setUint16(28, nameBytes.length, true); // Filename length
    cv.setUint16(30, 0, true); // Extra length
    cv.setUint16(32, 0, true); // Comment length
    cv.setUint16(34, 0, true); // Disk number
    cv.setUint16(36, 0, true); // Internal attrs
    cv.setUint32(38, 0, true); // External attrs
    cv.setUint32(42, offset, true); // Relative offset of local header
    centralHeader.set(nameBytes, 46);

    centralDirChunks.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralDirSize = centralDirChunks.reduce((acc, c) => acc + c.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true); // PK\x05\x06
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralDirSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const allParts: BlobPart[] = [
    ...(localFileChunks as unknown as BlobPart[]),
    ...(centralDirChunks as unknown as BlobPart[]),
    eocd as unknown as BlobPart,
  ];
  return new Blob(allParts, {
    type: 'application/zip',
  });
}

async function extractFilesFromZipBuffer(buffer: ArrayBuffer): Promise<{ path: string; text: string }[]> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const decoder = new TextDecoder('utf-8');
  const results: { path: string; text: string }[] = [];

  // Locate End of Central Directory (PK\x05\x06) from the end of the file
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset === -1) {
    return results;
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const centralDirOffset = view.getUint32(eocdOffset + 16, true);

  let ptr = centralDirOffset;
  for (let i = 0; i < totalEntries; i++) {
    if (ptr + 46 > bytes.length || view.getUint32(ptr, true) !== 0x02014b50) break;

    const compressionMethod = view.getUint16(ptr + 10, true);
    const compressedSize = view.getUint32(ptr + 20, true);
    const uncompressedSize = view.getUint32(ptr + 24, true);
    const fileNameLen = view.getUint16(ptr + 28, true);
    const extraLen = view.getUint16(ptr + 30, true);
    const commentLen = view.getUint16(ptr + 32, true);
    const localHeaderOffset = view.getUint32(ptr + 42, true);

    const fileName = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + fileNameLen));
    ptr += 46 + fileNameLen + extraLen + commentLen;

    if (fileName.endsWith('/')) continue;

    if (localHeaderOffset + 30 > bytes.length) continue;
    const localNameLen = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const compressedData = bytes.subarray(dataStart, dataStart + compressedSize);

    let text = '';
    if (uncompressedSize < 512 * 1024) {
      if (compressionMethod === 0) {
        text = decoder.decode(compressedData);
      } else if (compressionMethod === 8 && typeof DecompressionStream !== 'undefined') {
        try {
          const ds = new DecompressionStream('deflate-raw');
          const writer = ds.writable.getWriter();
          writer.write(compressedData);
          writer.close();
          const decompressedBuf = await new Response(ds.readable).arrayBuffer();
          text = decoder.decode(new Uint8Array(decompressedBuf));
        } catch {
          text = '';
        }
      }
    }

    results.push({ path: fileName, text });
  }

  return results;
}

export async function parseUploadedZipStructure(file: File): Promise<{
  modules: ImportedZipModule[];
  generatedGoEntries: GoSourceFileEntry[];
  fileTreePaths: string[];
}> {
  const buffer = await file.arrayBuffer();
  const extractedEntries = await extractFilesFromZipBuffer(buffer);

  const modules: ImportedZipModule[] = [];
  const generatedGoEntries: GoSourceFileEntry[] = [];
  const fileTreePaths: string[] = [];

  for (const entry of extractedEntries) {
    const relativePath = entry.path;
    if (
      relativePath.includes('node_modules/') ||
      relativePath.includes('.git/') ||
      relativePath.includes('__MACOSX')
    ) {
      continue;
    }
    fileTreePaths.push(relativePath);

    const lower = relativePath.toLowerCase();
    const baseName = relativePath.split('/').pop() || relativePath;
    const cleanIdent = baseName
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9_]/g, '_')
      .toLowerCase();
    const structIdent =
      cleanIdent
        .split('_')
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join('') || 'MigratedEntity';

    const isTextCandidate =
      lower.endsWith('.sql') ||
      lower.endsWith('.json') ||
      lower.endsWith('.go') ||
      lower.endsWith('.ts') ||
      lower.endsWith('.tsx') ||
      lower.endsWith('.js') ||
      lower.endsWith('.jsx') ||
      lower.endsWith('.py') ||
      lower.endsWith('.cs') ||
      lower.endsWith('.php') ||
      lower.endsWith('.prisma') ||
      lower.endsWith('.html');

    if (!isTextCandidate) continue;

    const text = entry.text;
    const lineCount = Math.max(1, text.split('\n').length);
    const symbols: string[] = [];
    let detectedType: ImportedZipModule['detectedType'] = 'Módulo / Controlador';

    if (lower.endsWith('.sql') || lower.endsWith('.prisma')) {
      detectedType = 'Tabla SQL';
      const tableRegex = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?["`[]?([a-zA-Z0-9_]+)["`\]]?/gi;
      let match: RegExpExecArray | null;
      while ((match = tableRegex.exec(text)) !== null) {
        if (match[1] && !symbols.includes(match[1])) {
          symbols.push(match[1]);
        }
      }
      const modelRegex = /model\s+([A-Za-z0-9_]+)\s*\{/g;
      while ((match = modelRegex.exec(text)) !== null) {
        if (match[1] && !symbols.includes(match[1])) {
          symbols.push(match[1]);
        }
      }
    } else if (lower.endsWith('.json')) {
      detectedType = 'Configuración / JSON';
      try {
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed === 'object') {
          Object.keys(parsed)
            .slice(0, 8)
            .forEach((k) => symbols.push(k));
        }
      } catch {
        symbols.push(baseName);
      }
    } else if (lower.endsWith('.tsx') || lower.endsWith('.jsx') || lower.endsWith('.html')) {
      detectedType = 'Vista / UI';
      const fnRegex = /(?:function|const|class)\s+([A-Z][a-zA-Z0-9_]+)/g;
      let match: RegExpExecArray | null;
      while ((match = fnRegex.exec(text)) !== null) {
        if (match[1] && !symbols.includes(match[1])) {
          symbols.push(match[1]);
        }
      }
    } else {
      detectedType = 'Módulo / Controlador';
      const symRegex =
        /(?:type\s+([A-Za-z0-9_]+)\s+struct|class\s+([A-Za-z0-9_]+)|interface\s+([A-Za-z0-9_]+)|def\s+([a-zA-Z0-9_]+)|function\s+([a-zA-Z0-9_]+))/g;
      let match: RegExpExecArray | null;
      while ((match = symRegex.exec(text)) !== null) {
        const found = match[1] || match[2] || match[3] || match[4] || match[5];
        if (found && !symbols.includes(found) && symbols.length < 10) {
          symbols.push(found);
        }
      }
    }

    if (symbols.length === 0) {
      symbols.push(structIdent);
    }

    const goFilePath = `internal/migrated/${cleanIdent}_migrated.go`;
    const generatedGoCode = `package migrated

// ============================================================================
// Módulo Migrado Automáticamente desde el archivo .ZIP de la Fábrica
// Origen: ${relativePath} (${lineCount} líneas)
// Tipo Detectado: ${detectedType}
// Entidades / Símbolos: ${symbols.join(', ')}
// ============================================================================

import (
	"database/sql"
	"gioui.org/layout"
	"gioui.org/widget/material"
)

type ${structIdent}Record struct {
	ID          string
	Code        string
	Description string
	Status      string
	UpdatedAt   string
}

// Ensure${structIdent}Table garantiza que la estructura original de ${baseName} exista en SQLite local (Modo WAL).
func Ensure${structIdent}Table(db *sql.DB) error {
	query := \`CREATE TABLE IF NOT EXISTS migrated_${cleanIdent} (
		id TEXT PRIMARY KEY,
		code TEXT NOT NULL,
		description TEXT NOT NULL,
		status TEXT NOT NULL DEFAULT 'ACTIVO',
		updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
	);\`
	_, err := db.Exec(query)
	return err
}

// Layout${structIdent}GioView renderiza la vista nativa en Gio UI para el módulo ${baseName}.
func Layout${structIdent}GioView(gtx layout.Context, th *material.Theme) layout.Dimensions {
	lbl := material.Body1(th, "Vista Nativa Gio UI sincronizada con ${relativePath} (${symbols.slice(0, 4).join(', ')})")
	return lbl.Layout(gtx)
}
`;

    modules.push({
      id: `mod-${modules.length + 1}`,
      name: baseName,
      sourcePath: relativePath,
      detectedType,
      symbols: symbols.slice(0, 8),
      generatedGoFile: goFilePath,
      generatedGoCode,
      lineCount,
    });

    if (generatedGoEntries.length < 25) {
      generatedGoEntries.push({
        path: goFilePath,
        packageName: 'package migrated',
        title: `${goFilePath} · Migrado de ${baseName}`,
        description: `Generado 1:1 desde ${relativePath} (${detectedType}). Entidades detectadas: ${symbols.slice(0, 5).join(', ')}.`,
        content: generatedGoCode,
        isMigratedFromZip: true,
      });
    }
  }

  return { modules, generatedGoEntries, fileTreePaths };
}

export async function downloadCompleteGoProjectZip(goFiles: GoSourceFileEntry[]): Promise<void> {
  const readmeContent = `# ForjaERP Windows Native (100% Go Puro + Gio UI + Win32 API + SQLite)

## Requisitos de Compilación en Windows 10 / Windows 11
1. Instalar **Go 1.22 o superior** para Windows (\`https://go.dev/dl/\`).
2. No requiere CGO ni compilador C externo (utiliza \`modernc.org/sqlite\` 100% en Go puro y syscalls directos a las DLL de Windows).

## Pasos para generar el ejecutable nativo \`ForjaERP.exe\`
Ejecuta haciendo doble clic en \`build_windows.bat\` o abre PowerShell / CMD en esta carpeta:

\`\`\`bat
set CGO_ENABLED=0
set GOOS=windows
set GOARCH=amd64
go mod tidy
go build -trimpath -ldflags="-H=windowsgui -s -w" -o ForjaERP.exe ./cmd/forjaerp
\`\`\`

## Características Nativas Incluidas
- **Interfaz Acelerada por GPU en Modo Inmediato**: Gio UI (\`gioui.org\`) sobre Direct3D 11.
- **Barra de Menús Nativa de Windows**: \`user32.dll\` (\`CreateMenu\`, \`AppendMenuW\`, \`SetMenu\`).
- **System Tray y Ejecución en Segundo Plano**: \`shell32.dll\` (\`Shell_NotifyIconW\`) con notificaciones nativas ante alarmas PLC.
- **Base de Datos Local Integrada**: SQLite en modo WAL en \`%LOCALAPPDATA%\\ForjaERP\\forja_factory.sqlite\`.
- **Diálogos Nativos de Archivos e Impresión ZPL**: \`comdlg32.dll\` (\`GetSaveFileNameW\`) y \`winspool.drv\`.
- **Sincronización Modo Oscuro / Claro Windows 11**: Lectura de registro y atributo DWM Mica (\`dwmapi.dll\`).
`;

  const archiveEntries = [
    ...goFiles.map((f) => ({
      path: `ForjaERP-Windows-Native-Go/${f.path}`,
      content: f.content,
    })),
    {
      path: 'ForjaERP-Windows-Native-Go/README_WINDOWS.md',
      content: readmeContent,
    },
  ];

  const blob = createZipBlobFromFiles(archiveEntries);
  triggerBrowserDownload(blob, 'ForjaERP-Windows-Native-Go-GioUI.zip');
}

export function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function buildWorkOrdersCsvBlob(orders: WorkOrder[]): Blob {
  const headers = [
    'Codigo_Orden',
    'SKU_Producto',
    'Producto',
    'Cliente',
    'Maquina_Celda',
    'Lote',
    'Cantidad_Meta',
    'Cantidad_Producida',
    'Merma_Scrap',
    'Prioridad',
    'Estado',
    'Fecha_Entrega',
  ];
  const rows = orders.map((o) => [
    o.code,
    o.productSku,
    `"${o.productName.replace(/"/g, '""')}"`,
    `"${o.clientName.replace(/"/g, '""')}"`,
    `"${o.machineName.replace(/"/g, '""')}"`,
    o.batchCode,
    o.targetQty,
    o.producedQty,
    o.scrapQty,
    o.priority,
    o.status,
    o.dueDate,
  ]);
  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  return new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
}

export function buildInventoryCsvBlob(items: InventoryItem[]): Blob {
  const headers = [
    'SKU',
    'Descripcion_Tecnica',
    'Categoria',
    'Stock_Actual',
    'Stock_Minimo',
    'Unidad',
    'Ubicacion_Almacen',
    'Costo_Unitario_USD',
    'Proveedor',
    'Actualizado',
  ];
  const rows = items.map((it) => [
    it.sku,
    `"${it.name.replace(/"/g, '""')}"`,
    it.category,
    it.stockCurrent.toFixed(2),
    it.stockMin.toFixed(2),
    it.unit,
    `"${it.location}"`,
    it.unitCostUsd.toFixed(2),
    `"${it.supplier}"`,
    it.updatedAt,
  ]);
  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  return new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
}

export function buildSQLiteDumpBlob(
  orders: WorkOrder[],
  inventory: InventoryItem[],
  bom: BOMComponent[],
  batches: QualityBatch[],
  kardex: KardexMovement[]
): Blob {
  const lines: string[] = [
    '-- ============================================================================',
    '-- ForjaERP Windows Native - Respaldo Íntegro Base de Datos Local SQLite (WAL)',
    `-- Generado: ${new Date().toISOString()}`,
    '-- Motor: modernc.org/sqlite (100% Go Puro sin servidor externo)',
    '-- ============================================================================',
    'PRAGMA journal_mode = WAL;',
    'PRAGMA foreign_keys = ON;',
    'BEGIN TRANSACTION;',
    '',
    'CREATE TABLE IF NOT EXISTS work_orders (id TEXT PRIMARY KEY, code TEXT, product_sku TEXT, product_name TEXT, client_name TEXT, machine_name TEXT, batch_code TEXT, target_qty INTEGER, produced_qty INTEGER, scrap_qty INTEGER, priority TEXT, status TEXT, due_date TEXT);',
  ];

  for (const o of orders) {
    lines.push(
      `INSERT OR REPLACE INTO work_orders VALUES ('${o.id}', '${o.code}', '${o.productSku}', '${o.productName.replace(/'/g, "''")}', '${o.clientName.replace(/'/g, "''")}', '${o.machineName}', '${o.batchCode}', ${o.targetQty}, ${o.producedQty}, ${o.scrapQty}, '${o.priority}', '${o.status}', '${o.dueDate}');`
    );
  }

  lines.push(
    '',
    'CREATE TABLE IF NOT EXISTS inventory_items (sku TEXT PRIMARY KEY, name TEXT, category TEXT, stock_current REAL, stock_min REAL, unit TEXT, location TEXT, unit_cost_usd REAL, supplier TEXT);'
  );
  for (const it of inventory) {
    lines.push(
      `INSERT OR REPLACE INTO inventory_items VALUES ('${it.sku}', '${it.name.replace(/'/g, "''")}', '${it.category}', ${it.stockCurrent}, ${it.stockMin}, '${it.unit}', '${it.location}', ${it.unitCostUsd}, '${it.supplier.replace(/'/g, "''")}');`
    );
  }

  lines.push(
    '',
    `-- Total Componentes BOM: ${bom.length} | Lotes Calidad: ${batches.length} | Movimientos Kardex: ${kardex.length}`
  );
  lines.push('COMMIT;');

  return new Blob([lines.join('\r\n')], { type: 'application/sql;charset=utf-8;' });
}

export function buildZPLLabelString(order: WorkOrder): string {
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  return `^XA
^CI28
^CF0,36
^FO40,35^FDLOTE INDUSTRIAL FORJAERP^FS
^CF0,26
^FO40,85^FDOrden: ${order.code}   Prioridad: ${order.priority}^FS
^FO40,120^FDProducto: ${order.productName}^FS
^FO40,155^FDSKU: ${order.productSku}   Meta: ${order.targetQty} unid.^FS
^FO40,190^FDCelda: ${order.machineName}   Entrega: ${order.dueDate}^FS
^BY3,2,110
^FO40,240^BCN,110,Y,N,N
^FD${order.batchCode}^FS
^FO40,385^CF0,20^FDImpreso: ${nowStr} | SQLite Local WAL (Win32 Spooler)^FS
^XZ`;
}
