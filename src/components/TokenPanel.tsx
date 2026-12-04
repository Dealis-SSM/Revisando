import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldAlert,
  X,
} from 'lucide-react';

// [S7] The MCP write token lives in localStorage and is used ONLY for
// Authorization headers. Human-only usage never needs it (S1).
export const MCP_WRITE_TOKEN_STORAGE_KEY = 'plant_mcp_write_token';

export const readMcpWriteToken = (): string => {
  try {
    return localStorage.getItem(MCP_WRITE_TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
};

export const writeMcpWriteToken = (token: string): void => {
  try {
    if (token) {
      localStorage.setItem(MCP_WRITE_TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(MCP_WRITE_TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore quota / privacy-mode errors
  }
};

type TokenCheckState = 'idle' | 'checking' | 'valid' | 'invalid' | 'error';

interface TokenPanelProps {
  token: string;
  onChangeToken: (token: string) => void;
  onClose: () => void;
}

export function TokenPanel({ token, onChangeToken, onClose }: TokenPanelProps) {
  const [tokenDraft, setTokenDraft] = useState<string>(token);
  const [checkState, setCheckState] = useState<TokenCheckState>('idle');
  const [statusDetail, setStatusDetail] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);

  const checkStatus = useCallback(async (candidate: string) => {
    const current = candidate.trim();
    if (!current) {
      setCheckState('idle');
      setStatusDetail(
        'Sin token configurado: la app funciona solo-local (lectura MCP libre, escritura del asistente deshabilitada).'
      );
      return;
    }
    setCheckState('checking');
    setStatusDetail('');
    try {
      const res = await fetch('/api/v1/admin/token/status', {
        headers: { Authorization: `Bearer ${current}` },
      });
      if (res.ok) {
        setCheckState('valid');
        setStatusDetail('Token aceptado por el ERP (POST /state/push habilitado).');
      } else if (res.status === 401) {
        setCheckState('invalid');
        setStatusDetail('Token inválido, pegá el vigente.');
      } else {
        setCheckState('error');
        setStatusDetail(`Error HTTP ${res.status} verificando el token.`);
      }
    } catch {
      setCheckState('error');
      setStatusDetail(
        'No se pudo contactar al backend Go (¿está corriendo estrumetal-erp.exe?).'
      );
    }
  }, []);

  useEffect(() => {
    void checkStatus(token);
  }, [checkStatus, token]);

  const handleSave = () => {
    const next = tokenDraft.trim();
    writeMcpWriteToken(next);
    onChangeToken(next);
    void checkStatus(next);
  };

  const handleRotate = async () => {
    const current = tokenDraft.trim() || token.trim();
    if (!current || busy) return;
    setBusy(true);
    try {
      const res = await fetch('/api/v1/admin/token/rotate', {
        method: 'POST',
        headers: { Authorization: `Bearer ${current}` },
      });
      const data = await res.json().catch(() => null);
      if (
        res.ok &&
        data &&
        typeof data.token === 'string' &&
        data.token.length > 0
      ) {
        writeMcpWriteToken(data.token);
        setTokenDraft(data.token);
        onChangeToken(data.token);
        setCheckState('valid');
        setStatusDetail(
          'Token rotado. El nuevo token quedó guardado localmente (no se volverá a mostrar).'
        );
      } else if (res.status === 401) {
        setCheckState('invalid');
        setStatusDetail('Token inválido, pegá el vigente antes de rotar.');
      } else {
        setCheckState('error');
        setStatusDetail(`No se pudo rotar el token (HTTP ${res.status}).`);
      }
    } catch {
      setCheckState('error');
      setStatusDetail('No se pudo contactar al backend Go para rotar el token.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-lg rounded border border-slate-300 bg-white p-5 shadow-xl space-y-4">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
          <div>
            <div className="text-[11px] font-mono uppercase text-slate-500">
              Sincronización con el Backend Go (verdad única)
            </div>
            <h2 className="text-base font-bold text-slate-900 mt-0.5 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-slate-700" />
              Token de Escritura del Asistente MCP
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-slate-100 text-slate-500 cursor-pointer"
            title="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          className={`rounded p-3 text-xs flex items-start gap-2 border ${
            checkState === 'valid'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : checkState === 'invalid'
              ? 'bg-red-50 border-red-300 text-red-800'
              : checkState === 'error'
              ? 'bg-amber-50 border-amber-300 text-amber-800'
              : 'bg-slate-50 border-slate-300 text-slate-700'
          }`}
        >
          {checkState === 'checking' ? (
            <Loader2 className="w-4 h-4 mt-0.5 animate-spin shrink-0" />
          ) : checkState === 'valid' ? (
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          ) : checkState === 'invalid' || checkState === 'error' ? (
            <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
          ) : (
            <KeyRound className="w-4 h-4 mt-0.5 shrink-0" />
          )}
          <span>
            {checkState === 'checking'
              ? 'Verificando token contra /api/v1/admin/token/status...'
              : statusDetail}
          </span>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="mcp-write-token-input"
            className="text-[11px] font-mono uppercase text-slate-500"
          >
            Token local (se guarda en este navegador, solo para Authorization)
          </label>
          <input
            id="mcp-write-token-input"
            type="password"
            value={tokenDraft}
            onChange={(e) => setTokenDraft(e.target.value)}
            placeholder="Pegá el token vigente (ver docs/mcp.md)"
            className="w-full erp-input font-mono text-xs"
            spellCheck={false}
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={busy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-900 hover:bg-slate-700 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Guardar token</span>
          </button>
          <button
            type="button"
            onClick={() => void handleRotate()}
            disabled={busy || !(tokenDraft.trim() || token.trim())}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed text-slate-700 border border-slate-300 text-xs font-medium cursor-pointer"
            title="Rota el token en el ERP (POST /api/v1/admin/token/rotate) y guarda el nuevo localmente"
          >
            {busy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>Rotar token</span>
          </button>
        </div>
      </div>
    </div>
  );
}
