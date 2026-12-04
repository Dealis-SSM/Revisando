@echo off
REM ============================================================================
REM ForjaERP Windows Native - Script de Compilacion Nativa Windows 11 (Go + Gio)
REM Genera un ejecutable .EXE 100% nativo sin ventana de consola (-H=windowsgui)
REM y sin requerir CGO (usa modernc.org/sqlite puro en Go + Win32 Syscalls).
REM ============================================================================

echo [1/4] Verificando entorno Go para Windows (GOOS=windows GOARCH=amd64)...
set CGO_ENABLED=0
set GOOS=windows
set GOARCH=amd64

echo [2/4] Descargando dependencias (gioui.org, modernc.org/sqlite, x/sys/windows)...
go mod tidy

echo [3/4] Compilando binario nativo ForjaERP.exe con optimizacion de simbolos...
go build -trimpath -ldflags="-H=windowsgui -s -w" -o ForjaERP.exe ./cmd/forjaerp

if %ERRORLEVEL% EQU 0 (
    echo [4/4] Compilacion exitosa: ForjaERP.exe generado correctamente.
    echo Puedes ejecutar ForjaERP.exe directamente en Windows 10 / Windows 11.
) else (
    echo [ERROR] Fallo la compilacion. Verifica tener Go 1.22+ instalado.
)
pause
