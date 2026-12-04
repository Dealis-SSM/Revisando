import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  Filter,
  MapPin,
  Plus,
  Search,
  Star,
  X,
} from 'lucide-react';
import { FeriaPeruRecord, getFeriaMonthInfo } from '../utils/gristDataLoader';

interface FeriasPeruFinderProps {
  ferias: FeriaPeruRecord[];
  onUpdateFeria: (updated: FeriaPeruRecord) => void;
  onAddFeria: (created: FeriaPeruRecord) => void;
  onExportCsv: (filtered: FeriaPeruRecord[]) => void;
}

type PeriodFilterKey = 'proximas_2026' | 'pasadas_2026' | '2027_adelante' | 'recurrentes' | 'todas';

const ALL_SECTORS_ORDER = [
  'Charlas CCL',
  'Agro y ganadería',
  'Industria y construcción',
  'Energía y minería',
  'Avícola y porcino',
  'Tecnología',
  'Educación',
  'Emprendedores y consumo',
  'Alimentos y gastronomía',
  'Negocios y emprendimiento',
  'Pesca y acuicultura',
  'Comercio exterior',
  'Salud y belleza',
  'Entretenimiento',
  'Libros, arte y artesanía',
  'Navidad y regalos',
  'Automotriz',
  'Inmobiliario',
  'Textil y confección',
  'Turismo',
];

export default function FeriasPeruFinder({
  ferias,
  onUpdateFeria,
  onAddFeria,
  onExportCsv,
}: FeriasPeruFinderProps) {
  // Primary Period Filter (matches "Agenda ferial Perú" screenshot)
  const [periodTab, setPeriodTab] = useState<PeriodFilterKey>('proximas_2026');
  // Selected Month Card Key (e.g. "2026-10" for Octubre 2026, or null for all months in period)
  const [selectedMonthKey, setSelectedMonthKey] = useState<string | null>(null);

  // Search & Dropdown Filters
  const [searchText, setSearchText] = useState<string>('');
  const [cityFilter, setCityFilter] = useState<string>('Todas');
  const [encajeFilter, setEncajeFilter] = useState<string>('Todos');
  const [dispFilter, setDispFilter] = useState<string>('Todas');
  const [estadoFilter, setEstadoFilter] = useState<string>('Todos');
  const [rolFilter, setRolFilter] = useState<string>('Todos');

  // Quick Toggle Filters
  const [onlyHighFit, setOnlyHighFit] = useState<boolean>(false);
  const [onlyCanAttend, setOnlyCanAttend] = useState<boolean>(false);
  const [onlyConfirmedDate, setOnlyConfirmedDate] = useState<boolean>(false);
  const [selectedSector, setSelectedSector] = useState<string | null>(null);

  // Modal for adding a new trade fair
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [newFeriaForm, setNewFeriaForm] = useState({
    Evento: '',
    Fechas_Dias: 'vie 13 y SÁBADO 14 de noviembre 2026',
    Ciudad: 'Lima',
    Sede: 'Centro de Exposiciones Jockey, Surco',
    Sector: 'Industria y construcción',
    Encaje: 'Alto',
    Disponibilidad: 'SÍ — cae sábado o domingo',
    Organizador: 'Cámara de Comercio / Organizador Ferial',
    Rol: 'Visitante',
    Estado: 'Por confirmar',
    Fecha_Verificada: 'Confirmada',
    Objetivo: 'Prospección de clientes de estructuras metálicas y servicio de horno de pintura electrostática.',
    Fuente: 'https://www.camaralima.org.pe/',
  });

  // Helper to match PeriodTab
  const matchesPeriod = (f: FeriaPeruRecord, tab: PeriodFilterKey): boolean => {
    const p = (f.Periodo || '').toLowerCase();
    if (tab === 'todas') return true;
    if (tab === 'proximas_2026') return p.includes('próxima') || p.includes('proxima');
    if (tab === 'pasadas_2026') return p.includes('ya pasó') || p.includes('ya paso');
    if (tab === '2027_adelante') return p.includes('2027');
    if (tab === 'recurrentes') return p.includes('recurrente') || p.includes('permanente');
    return true;
  };

  // Helper to check if user can attend without missing work
  const canAttendWithoutMissingWork = (disp: string): boolean => {
    const d = (disp || '').toUpperCase();
    return d.startsWith('SÍ') || d.startsWith('SI') || d.startsWith('PARCIAL');
  };

  // Period Tab Counts
  const periodCounts = useMemo(() => {
    let prox = 0;
    let pasadas = 0;
    let f2027 = 0;
    let rec = 0;
    for (const f of ferias) {
      if (matchesPeriod(f, 'proximas_2026')) prox++;
      else if (matchesPeriod(f, 'pasadas_2026')) pasadas++;
      else if (matchesPeriod(f, '2027_adelante')) f2027++;
      else if (matchesPeriod(f, 'recurrentes')) rec++;
    }
    return {
      proximas_2026: prox,
      pasadas_2026: pasadas,
      '2027_adelante': f2027,
      recurrentes: rec,
      todas: ferias.length,
    };
  }, [ferias]);

  // Events in the active Period Tab (used to compute the Month Cards)
  const periodFilteredFerias = useMemo(() => {
    return ferias.filter((f) => matchesPeriod(f, periodTab));
  }, [ferias, periodTab]);

  // Month Summary Cards for the active Period Tab
  const monthSummaryCards = useMemo(() => {
    const map = new Map<
      string,
      {
        monthKey: string;
        monthUpperLabel: string;
        monthTitleLabel: string;
        sortOrder: number;
        total: number;
        highFitCount: number;
      }
    >();

    for (const f of periodFilteredFerias) {
      const info = getFeriaMonthInfo(f.Fecha_Inicio, f.Periodo);
      const existing = map.get(info.monthKey);
      const isAlto = f.Encaje === 'Alto';
      if (existing) {
        existing.total += 1;
        if (isAlto) existing.highFitCount += 1;
      } else {
        map.set(info.monthKey, {
          monthKey: info.monthKey,
          monthUpperLabel: info.monthUpperLabel,
          monthTitleLabel: info.monthTitleLabel,
          sortOrder: info.sortOrder,
          total: 1,
          highFitCount: isAlto ? 1 : 0,
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => a.sortOrder - b.sortOrder);
  }, [periodFilteredFerias]);

  // Distinct dropdown options
  const distinctCities = useMemo(() => {
    const set = new Set<string>();
    ferias.forEach((f) => {
      if (f.Ciudad && f.Ciudad.trim()) set.add(f.Ciudad.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
  }, [ferias]);

  const distinctDisponibilidad = useMemo(() => {
    const set = new Set<string>();
    ferias.forEach((f) => {
      if (f.Disponibilidad && f.Disponibilidad.trim()) set.add(f.Disponibilidad.trim());
    });
    return Array.from(set).sort();
  }, [ferias]);

  // Base filtered list BEFORE sector filter (so sector chips show live counts for the current month/search/filters!)
  const preSectorFiltered = useMemo(() => {
    const q = searchText.toLowerCase().trim();
    return periodFilteredFerias.filter((f) => {
      if (selectedMonthKey) {
        const mInfo = getFeriaMonthInfo(f.Fecha_Inicio, f.Periodo);
        if (mInfo.monthKey !== selectedMonthKey) return false;
      }
      if (cityFilter !== 'Todas' && f.Ciudad !== cityFilter) return false;
      if (encajeFilter !== 'Todos' && f.Encaje !== encajeFilter) return false;
      if (dispFilter !== 'Todas' && f.Disponibilidad !== dispFilter) return false;
      if (estadoFilter !== 'Todos' && (f.Estado || 'Sin estado') !== estadoFilter) return false;
      if (rolFilter !== 'Todos' && (f.Rol || 'Sin rol') !== rolFilter) return false;
      if (onlyHighFit && f.Encaje !== 'Alto') return false;
      if (onlyCanAttend && !canAttendWithoutMissingWork(f.Disponibilidad)) return false;
      if (onlyConfirmedDate && f.Fecha_Verificada !== 'Confirmada') return false;

      if (q) {
        const hay = `${f.Evento} ${f.Sede} ${f.Ciudad} ${f.Organizador} ${f.Objetivo} ${f.Sector} ${f.Fechas_Dias}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    periodFilteredFerias,
    selectedMonthKey,
    cityFilter,
    encajeFilter,
    dispFilter,
    estadoFilter,
    rolFilter,
    onlyHighFit,
    onlyCanAttend,
    onlyConfirmedDate,
    searchText,
  ]);

  // Sector Chip Counts
  const sectorChips = useMemo(() => {
    const counts = new Map<string, number>();
    ALL_SECTORS_ORDER.forEach((s) => counts.set(s, 0));
    for (const f of preSectorFiltered) {
      const sec = f.Sector || 'Otros';
      counts.set(sec, (counts.get(sec) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([sector, count]) => ({ sector, count }))
      .sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        return a.sector.localeCompare(b.sector, 'es');
      });
  }, [preSectorFiltered]);

  // Final filtered events (including Sector filter)
  const finalFilteredFerias = useMemo(() => {
    if (!selectedSector) return preSectorFiltered;
    return preSectorFiltered.filter((f) => f.Sector === selectedSector);
  }, [preSectorFiltered, selectedSector]);

  // Summary counters
  const summaryStats = useMemo(() => {
    let highFit = 0;
    let canGo = 0;
    for (const f of finalFilteredFerias) {
      if (f.Encaje === 'Alto') highFit++;
      if (canAttendWithoutMissingWork(f.Disponibilidad)) canGo++;
    }
    return {
      total: finalFilteredFerias.length,
      highFit,
      canGo,
    };
  }, [finalFilteredFerias]);

  // Group events by Month for display
  const groupedByMonth = useMemo(() => {
    const groups = new Map<
      string,
      {
        monthKey: string;
        monthTitleLabel: string;
        sortOrder: number;
        highFitCount: number;
        events: FeriaPeruRecord[];
      }
    >();

    const sortedEvents = [...finalFilteredFerias].sort(
      (a, b) => (a.Fecha_Inicio || 9999999999) - (b.Fecha_Inicio || 9999999999)
    );

    for (const f of sortedEvents) {
      const info = getFeriaMonthInfo(f.Fecha_Inicio, f.Periodo);
      const existing = groups.get(info.monthKey);
      if (existing) {
        existing.events.push(f);
        if (f.Encaje === 'Alto') existing.highFitCount++;
      } else {
        groups.set(info.monthKey, {
          monthKey: info.monthKey,
          monthTitleLabel: info.monthTitleLabel,
          sortOrder: info.sortOrder,
          highFitCount: f.Encaje === 'Alto' ? 1 : 0,
          events: [f],
        });
      }
    }

    return Array.from(groups.values()).sort((a, b) => a.sortOrder - b.sortOrder);
  }, [finalFilteredFerias]);

  const handleClearAllFilters = () => {
    setSelectedMonthKey(null);
    setSearchText('');
    setCityFilter('Todas');
    setEncajeFilter('Todos');
    setDispFilter('Todas');
    setEstadoFilter('Todos');
    setRolFilter('Todos');
    setOnlyHighFit(false);
    setOnlyCanAttend(false);
    setOnlyConfirmedDate(false);
    setSelectedSector(null);
  };

  const handleCreateFeriaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFeriaForm.Evento.trim()) return;
    const created: FeriaPeruRecord = {
      id: Date.now(),
      Evento: newFeriaForm.Evento.trim(),
      Fecha_Inicio: 1794528000, // Nov 2026
      Fecha_Fin: 1794614400,
      Fechas_Dias: newFeriaForm.Fechas_Dias,
      Periodo: '2026 — próxima',
      Disponibilidad: newFeriaForm.Disponibilidad,
      Ciudad: newFeriaForm.Ciudad,
      Sede: newFeriaForm.Sede,
      Sector: newFeriaForm.Sector,
      Encaje: newFeriaForm.Encaje,
      Rol: newFeriaForm.Rol,
      Objetivo: newFeriaForm.Objetivo,
      Organizador: newFeriaForm.Organizador,
      Costo_Acceso: 'Libre / Pre-registro',
      Estado: newFeriaForm.Estado,
      Fecha_Verificada: newFeriaForm.Fecha_Verificada,
      Fuente: newFeriaForm.Fuente,
    };
    onAddFeria(created);
    setIsAddModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* HEADER BAR: Agenda ferial Perú */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-display font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Agenda ferial <span className="text-sky-600 dark:text-sky-400">Perú</span>
            </h2>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {ferias.length} eventos en Calendario_Ferias (SQLite Local)
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Buscador comercial e industrial para prospección de clientes de fabricación metálica (Estrumetal) y pintura electrostática en polvo (Celindi).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onExportCsv(finalFilteredFerias)}
            className="px-3 py-1.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded text-xs font-medium flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-sky-500" />
            <span>Exportar Selección ({finalFilteredFerias.length})</span>
          </button>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-3.5 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded text-xs font-medium flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Agregar Feria / Evento</span>
          </button>
        </div>
      </div>

      {/* 1. PERIOD TABS (Exact match to Agenda ferial Perú screenshot) */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'proximas_2026' as PeriodFilterKey, label: 'Próximas 2026', count: periodCounts.proximas_2026 },
          {
            id: 'pasadas_2026' as PeriodFilterKey,
            label: 'Ya pasaron (mapear 2027)',
            count: periodCounts.pasadas_2026,
          },
          { id: '2027_adelante' as PeriodFilterKey, label: '2027 en adelante', count: periodCounts['2027_adelante'] },
          { id: 'recurrentes' as PeriodFilterKey, label: 'Recurrentes', count: periodCounts.recurrentes },
          { id: 'todas' as PeriodFilterKey, label: 'Todas', count: periodCounts.todas },
        ].map((tab) => {
          const active = periodTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setPeriodTab(tab.id);
                setSelectedMonthKey(null);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors flex items-center gap-1.5 ${
                active
                  ? 'bg-sky-700 dark:bg-sky-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`font-mono font-bold tabular-nums ${active ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'}`}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* 2. CLICKABLE MONTH SUMMARY CARDS (SEPTIEMBRE 2026, OCTUBRE 2026, NOVIEMBRE 2026, DICIEMBRE 2026...) */}
      {monthSummaryCards.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {monthSummaryCards.slice(0, 12).map((mc) => {
            const isSelected = selectedMonthKey === mc.monthKey;
            return (
              <button
                key={mc.monthKey}
                onClick={() => setSelectedMonthKey(isSelected ? null : mc.monthKey)}
                className={`text-left p-3 rounded-lg border transition-all ${
                  isSelected
                    ? 'bg-sky-50/90 dark:bg-sky-950/50 border-2 border-sky-600 dark:border-sky-400 shadow-xs'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                  {mc.monthUpperLabel}
                </div>
                <div className="text-2xl font-display font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                  {mc.total}
                </div>
                <div className="text-[11px] font-medium text-amber-600 dark:text-amber-400 mt-0.5 flex items-center gap-1">
                  <span>★ {mc.highFitCount} encaje alto</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* 3. MULTI-FILTER BAR: Search + Dropdowns + Quick Toggle Pills */}
      <div className="p-3.5 bg-slate-50/90 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          {/* Search Input */}
          <div className="md:col-span-4 relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Buscar evento, sede, organizador, objetivo..."
              className="w-full pl-8 pr-7 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-sky-500"
            />
            {searchText && (
              <button
                onClick={() => setSearchText('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Ciudad Dropdown */}
          <div className="md:col-span-3">
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs text-slate-800 dark:text-slate-200"
            >
              <option value="Todas">Todas las ciudades ({distinctCities.length})</option>
              {distinctCities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Encaje Dropdown */}
          <div className="md:col-span-2">
            <select
              value={encajeFilter}
              onChange={(e) => setEncajeFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs text-slate-800 dark:text-slate-200"
            >
              <option value="Todos">Encaje: todos</option>
              <option value="Alto">★ Encaje Alto</option>
              <option value="Medio">Encaje Medio</option>
              <option value="Bajo">Encaje Bajo</option>
            </select>
          </div>

          {/* Disponibilidad Dropdown */}
          <div className="md:col-span-3">
            <select
              value={dispFilter}
              onChange={(e) => setDispFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs text-slate-800 dark:text-slate-200"
            >
              <option value="Todas">Disponibilidad: todas</option>
              {distinctDisponibilidad.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Second Filter Row: Estado, Rol & Quick Toggle Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={estadoFilter}
            onChange={(e) => setEstadoFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="Todos">Estado: todos</option>
            <option value="Por confirmar">Por confirmar</option>
            <option value="Confirmado">Confirmado / Asistiré</option>
            <option value="Sin estado">Sin estado asignado</option>
          </select>

          <select
            value={rolFilter}
            onChange={(e) => setRolFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="Todos">Rol: todos</option>
            <option value="Visitante">Visitante</option>
            <option value="Por decidir">Por decidir</option>
            <option value="Mandar a alguien">Mandar a alguien</option>
            <option value="Expositor">Expositor</option>
          </select>

          <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-1 hidden sm:block" />

          <button
            onClick={() => setOnlyHighFit((prev) => !prev)}
            className={`px-3 py-1.5 rounded border text-xs font-medium transition-colors flex items-center gap-1.5 ${
              onlyHighFit
                ? 'bg-amber-500/20 border-amber-500 text-amber-800 dark:text-amber-300'
                : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <span>★ Solo encaje alto</span>
          </button>

          <button
            onClick={() => setOnlyCanAttend((prev) => !prev)}
            className={`px-3 py-1.5 rounded border text-xs font-medium transition-colors flex items-center gap-1.5 ${
              onlyCanAttend
                ? 'bg-emerald-500/20 border-emerald-500 text-emerald-800 dark:text-emerald-300'
                : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <span>Solo puedo ir (Sáb/Dom/Vie/Virtual)</span>
          </button>

          <button
            onClick={() => setOnlyConfirmedDate((prev) => !prev)}
            className={`px-3 py-1.5 rounded border text-xs font-medium transition-colors flex items-center gap-1.5 ${
              onlyConfirmedDate
                ? 'bg-sky-500/20 border-sky-500 text-sky-800 dark:text-sky-300'
                : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <span>Solo fecha confirmada</span>
          </button>

          <button
            onClick={handleClearAllFilters}
            className="px-2.5 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
          >
            Limpiar filtros
          </button>
        </div>

        {/* Third Row: Interactive Sector Chips with Live Counters */}
        <div className="pt-1 flex flex-wrap items-center gap-1.5">
          {sectorChips.map(({ sector, count }) => {
            const isSelected = selectedSector === sector;
            const isZero = count === 0;
            return (
              <button
                key={sector}
                onClick={() => setSelectedSector(isSelected ? null : sector)}
                disabled={isZero && !isSelected}
                className={`px-2.5 py-1 rounded border text-[11px] transition-colors flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-sky-600 border-sky-600 text-white font-semibold'
                    : isZero
                    ? 'bg-slate-100/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800/70 text-slate-400 dark:text-slate-600 cursor-not-allowed'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span>{sector}</span>
                <span
                  className={`font-mono tabular-nums ${
                    isSelected ? 'text-sky-100' : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. RESULTS SUMMARY LINE */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 px-1">
        <div className="flex items-center gap-1.5">
          <span className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {summaryStats.total}
          </span>
          <span>eventos</span>
          <span>·</span>
          <span className="font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums">
            {summaryStats.highFit} ★
          </span>
          <span>encaje alto</span>
          <span>·</span>
          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {summaryStats.canGo}
          </span>
          <span>puedes ir sin faltar al trabajo</span>
        </div>

        {(selectedMonthKey || selectedSector || searchText || onlyHighFit || onlyCanAttend || onlyConfirmedDate) && (
          <div className="flex items-center gap-2 text-[11px]">
            <Filter className="w-3.5 h-3.5 text-sky-500" />
            <span>Filtros activos aplicados</span>
          </div>
        )}
      </div>

      {/* 5. GROUPED MONTH SECTIONS & EVENT CARDS */}
      {groupedByMonth.length === 0 ? (
        <div className="p-10 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          <Calendar className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <div className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
            No se encontraron ferias ni eventos con los filtros actuales
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Prueba limpiar los filtros o cambiar de periodo (Próximas 2026 / Ya pasaron / 2027 / Todas).
          </p>
          <button
            onClick={handleClearAllFilters}
            className="mt-3 px-3.5 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded text-xs font-medium"
          >
            Restablecer todos los filtros
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByMonth.map((group) => (
            <div key={group.monthKey} className="space-y-2.5">
              {/* Month Section Header with Accent Bottom Line */}
              <div className="pb-1.5 border-b-2 border-sky-700 dark:border-sky-500 flex items-baseline justify-between">
                <div className="flex items-baseline gap-2.5">
                  <h3 className="text-base font-display font-bold text-slate-900 dark:text-slate-100">
                    {group.monthTitleLabel}
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {group.events.length} eventos · ★ {group.highFitCount}
                  </span>
                </div>
              </div>

              {/* Event Cards List */}
              <div className="space-y-2.5">
                {group.events.map((ev) => {
                  const mInfo = getFeriaMonthInfo(ev.Fecha_Inicio, ev.Periodo);
                  const isAlto = ev.Encaje === 'Alto';
                  const isMedio = ev.Encaje === 'Medio';
                  const canGo = canAttendWithoutMissingWork(ev.Disponibilidad);

                  return (
                    <div
                      key={ev.id}
                      className={`bg-white dark:bg-slate-900 border rounded-lg p-3.5 transition-colors flex flex-col md:flex-row items-start justify-between gap-4 ${
                        isAlto
                          ? 'border-l-4 border-l-amber-500 border-slate-200 dark:border-slate-800'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {/* Left: Calendar Day Badge + Event Details */}
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        {/* Date Box (Matches screenshot JUE · OCT / 1) */}
                        <div className="w-16 shrink-0 text-center py-1.5 px-1 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/70 rounded">
                          <div className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400">
                            {mInfo.weekdayShort} · {mInfo.monthShort}
                          </div>
                          <div className="text-xl font-display font-bold font-mono tabular-nums text-sky-700 dark:text-sky-400 leading-tight mt-0.5">
                            {mInfo.dayNumber}
                          </div>
                        </div>

                        {/* Main Event Text */}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
                              {ev.Evento}
                            </h4>
                            {isAlto && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[11px] font-semibold">
                                <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                                <span>Encaje Alto</span>
                              </span>
                            )}
                            {!isAlto && isMedio && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-medium">
                                Encaje Medio
                              </span>
                            )}
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-sky-500/10 text-sky-700 dark:text-sky-300">
                              {ev.Sector || 'General'}
                            </span>
                          </div>

                          {/* Venue · City · Organizer */}
                          <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{ev.Sede || ev.Ciudad || 'Sede por confirmar'}</span>
                            {ev.Ciudad && ev.Sede !== ev.Ciudad && (
                              <>
                                <span className="text-slate-400">·</span>
                                <span className="font-medium">{ev.Ciudad}</span>
                              </>
                            )}
                            {ev.Organizador && (
                              <>
                                <span className="text-slate-400">·</span>
                                <span className="text-slate-500 dark:text-slate-400">
                                  Organiza: {ev.Organizador}
                                </span>
                              </>
                            )}
                          </div>

                          {/* Dates & Availability Line */}
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs pt-0.5">
                            <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                              {ev.Fechas_Dias}
                            </span>
                            <span className="text-slate-300 dark:text-slate-700">·</span>
                            <span
                              className={`font-medium text-[11px] ${
                                canGo
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-rose-600 dark:text-rose-400'
                              }`}
                            >
                              {ev.Disponibilidad}
                            </span>
                            {ev.Fecha_Verificada === 'Confirmada' && (
                              <>
                                <span className="text-slate-300 dark:text-slate-700">·</span>
                                <span className="inline-flex items-center gap-1 text-[11px] text-sky-600 dark:text-sky-400">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Fecha confirmada</span>
                                </span>
                              </>
                            )}
                            {ev.Costo_Acceso && (
                              <>
                                <span className="text-slate-300 dark:text-slate-700">·</span>
                                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                  Acceso: {ev.Costo_Acceso}
                                </span>
                              </>
                            )}
                          </div>

                          {/* Strategic Objective Note */}
                          {ev.Objetivo && (
                            <div className="text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 rounded px-2.5 py-1.5 mt-1">
                              <span className="font-semibold text-slate-700 dark:text-slate-300">Objetivo: </span>
                              {ev.Objetivo}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Right: Action Controls (Rol, Estado, Fuente Link) */}
                      <div className="flex sm:flex-row md:flex-col items-end justify-between gap-2 shrink-0 w-full md:w-auto border-t md:border-t-0 pt-2 md:pt-0 border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-1.5">
                          <select
                            value={ev.Rol || ''}
                            onChange={(e) => onUpdateFeria({ ...ev, Rol: e.target.value })}
                            title="Asignar Rol en la Feria"
                            className="px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded text-[11px] text-slate-800 dark:text-slate-200"
                          >
                            <option value="">Rol: Sin asignar</option>
                            <option value="Visitante">Rol: Visitante</option>
                            <option value="Por decidir">Rol: Por decidir</option>
                            <option value="Mandar a alguien">Rol: Mandar a alguien</option>
                            <option value="Expositor">Rol: Expositor</option>
                          </select>

                          <select
                            value={ev.Encaje || 'Medio'}
                            onChange={(e) => onUpdateFeria({ ...ev, Encaje: e.target.value })}
                            title="Cambiar Nivel de Encaje Comercial"
                            className="px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded text-[11px] text-slate-800 dark:text-slate-200"
                          >
                            <option value="Alto">★ Alto</option>
                            <option value="Medio">Medio</option>
                            <option value="Bajo">Bajo</option>
                          </select>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono text-slate-400">#{ev.id}</span>
                          {ev.Fuente && ev.Fuente.startsWith('http') && (
                            <a
                              href={ev.Fuente}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-600 dark:text-sky-400 hover:underline"
                            >
                              <span>Fuente oficial</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL: Agregar Nueva Feria / Evento */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50"
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg shadow-2xl max-w-lg w-full overflow-hidden"
          >
            <div className="px-4 py-3 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div className="text-xs font-display font-semibold">
                Registrar Feria o Evento en Calendario_Ferias (SQLite)
              </div>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateFeriaSubmit} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Nombre del Evento / Feria</label>
                <input
                  type="text"
                  required
                  value={newFeriaForm.Evento}
                  onChange={(e) => setNewFeriaForm({ ...newFeriaForm, Evento: e.target.value })}
                  placeholder="Ej. Expo Metalmecánica y Recubrimientos Lima 2026"
                  className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Fechas y Días</label>
                  <input
                    type="text"
                    value={newFeriaForm.Fechas_Dias}
                    onChange={(e) => setNewFeriaForm({ ...newFeriaForm, Fechas_Dias: e.target.value })}
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Ciudad</label>
                  <input
                    type="text"
                    value={newFeriaForm.Ciudad}
                    onChange={(e) => setNewFeriaForm({ ...newFeriaForm, Ciudad: e.target.value })}
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Sector</label>
                  <select
                    value={newFeriaForm.Sector}
                    onChange={(e) => setNewFeriaForm({ ...newFeriaForm, Sector: e.target.value })}
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                  >
                    {ALL_SECTORS_ORDER.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Encaje Comercial</label>
                  <select
                    value={newFeriaForm.Encaje}
                    onChange={(e) => setNewFeriaForm({ ...newFeriaForm, Encaje: e.target.value })}
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                  >
                    <option value="Alto">★ Alto</option>
                    <option value="Medio">Medio</option>
                    <option value="Bajo">Bajo</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium mb-1">Sede y Organizador</label>
                <input
                  type="text"
                  value={newFeriaForm.Sede}
                  onChange={(e) => setNewFeriaForm({ ...newFeriaForm, Sede: e.target.value })}
                  className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>

              <div>
                <label className="block font-medium mb-1">Objetivo Concreto (Estrumetal / Celindi)</label>
                <textarea
                  rows={2}
                  value={newFeriaForm.Objetivo}
                  onChange={(e) => setNewFeriaForm({ ...newFeriaForm, Objetivo: e.target.value })}
                  className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-sky-600 hover:bg-sky-500 text-white font-medium rounded"
                >
                  Guardar en SQLite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
