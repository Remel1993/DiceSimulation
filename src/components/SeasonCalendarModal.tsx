// Season Calendar Modal
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  X, Calendar, Trophy, Shield as ShieldIcon, Sparkles, 
  CheckCircle, Clock, ChevronRight, AlertCircle, Flame, Layers, Globe, Navigation
} from 'lucide-react';
import {
  getCalendarForSeason,
  isWorldCupSeason,
  getNextWorldCupSeason,
  SemanaCalendario,
  Fixture,
  Competicion,
  Slot,
  TRANSFER_WINDOWS
} from '../lib/seasonCalendar';
import { findSeasonModalAnchorWeek } from '../lib/calendarNavigation';
import { CompetitionLogo } from './CompetitionLogo';
import { FmLeagueTrophyIcon, FmTransferArrowsIcon } from './ui/FmIcons';
import championsBgLandscape from '../assets/images/champions_bg_landscape_1796278991377.webp';
import europaBgLandscape from '../assets/images/europa_bg_landscape_1796279232285.webp';

import conferenceBgLandscape from '../assets/images/conference_bg_landscape_1798413877816.webp';

interface SeasonCalendarModalProps {
  currentWeek: number;
  isOpen: boolean;
  onClose: () => void;
  onSimulateWeek?: () => void;
  userTeamName?: string;
  userEuropeanComp?: 'CHAMPIONS' | 'EUROPA_LEAGUE' | 'CONFERENCE_LEAGUE' | 'NONE';
  seasonNumber?: number;
}

export const SeasonCalendarModal: React.FC<SeasonCalendarModalProps> = ({
  currentWeek,
  isOpen,
  onClose,
  onSimulateWeek,
  userTeamName,
  userEuropeanComp = 'CHAMPIONS',
  seasonNumber = 1
}) => {
  const [activeFilter, setActiveFilter] = useState<'ALL' | Competicion>('ALL');
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const weekRefs = useRef<Record<number, HTMLDivElement | null>>({});

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const months = ['ALL', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre', 'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio'];
  const isWcSeason = isWorldCupSeason(seasonNumber);
  const nextWcSeason = getNextWorldCupSeason(seasonNumber);
  const seasonWeeks = getCalendarForSeason(seasonNumber);

  const filteredWeeks = seasonWeeks.filter(week => {
    if (selectedMonth !== 'ALL' && week.mes !== selectedMonth) return false;
    if (activeFilter === 'ALL') return true;
    return week.fixtures.some(f => f.competicion === activeFilter);
  });

  const scrollToAnchorWeek = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const anchorWeek = findSeasonModalAnchorWeek(filteredWeeks, currentWeek);
    if (!anchorWeek) return;
    const targetEl = weekRefs.current[anchorWeek];
    if (!targetEl) return;
    const containerRect = container.getBoundingClientRect();
    const targetRect = targetEl.getBoundingClientRect();
    const nextTop = Math.max(0, container.scrollTop + (targetRect.top - containerRect.top) - 8);
    container.scrollTop = nextTop;
  }, [filteredWeeks, currentWeek]);

  useEffect(() => {
    if (!isOpen) return;
    const raf = window.requestAnimationFrame(() => {
      scrollToAnchorWeek();
    });
    const timer = window.setTimeout(() => {
      scrollToAnchorWeek();
    }, 60);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [isOpen, activeFilter, selectedMonth, currentWeek, scrollToAnchorWeek]);

  if (!isOpen) return null;

  const getCompBadge = (comp: Competicion) => {
    switch (comp) {
      case 'CHAMPIONS':
        return {
          label: 'Champions League',
          bg: 'bg-blue-950/70 border-blue-500/40 text-blue-300',
          icon: <CompetitionLogo compId="C1" size={13} showBackground={false} />
        };
      case 'EUROPA_LEAGUE':
        return {
          label: 'Europa League',
          bg: 'bg-amber-950/70 border-amber-500/40 text-amber-300',
          icon: <CompetitionLogo compId="C3" size={13} showBackground={false} />
        };
      case 'CONFERENCE_LEAGUE':
        return {
          label: 'Conference League',
          bg: 'bg-emerald-950/80 border-emerald-400/50 text-emerald-300',
          icon: <CompetitionLogo compId="C4" size={13} showBackground={false} />
        };
      case 'COPA_NACIONAL':
        return {
          label: 'Copa Nacional',
          bg: 'bg-rose-950/70 border-rose-500/40 text-rose-300',
          icon: <Trophy size={11} className="text-rose-300" />
        };
      case 'MUNDIAL':
        return {
          label: 'Copa Mundial',
          bg: 'bg-sky-950/70 border-sky-500/40 text-sky-300',
          icon: <Globe size={11} className="text-sky-400" />
        };
      case 'LIGA':
      default:
        return {
          label: 'Liga Regular',
          bg: 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300',
          icon: <FmLeagueTrophyIcon size={11} className="text-amber-300" />
        };
    }
  };

  const getSlotBadge = (slot: Slot) => {
    switch (slot) {
      case 'FINDE':
        return <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-slate-800 text-slate-300 border border-slate-700">Finde</span>;
      case 'MITAD':
        return <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-indigo-950/80 text-indigo-300 border border-indigo-500/30">Mitad de Semana</span>;
      case 'UNICO':
        return <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-400/40">Partido Único</span>;
    }
  };

  const modalBgImage = activeFilter === 'CHAMPIONS'
    ? championsBgLandscape
    : activeFilter === 'EUROPA_LEAGUE'
    ? europaBgLandscape
    : activeFilter === 'CONFERENCE_LEAGUE'
    ? conferenceBgLandscape
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 shortland:p-1.5 bg-[#030c06]/55">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Calendario de la Temporada"
        className="relative bg-[#06180d]/88 sim-modal-shell sim-view-enter border border-emerald-400/30 rounded-md w-full max-w-4xl max-h-[94dvh] shortland:max-h-[96dvh] flex flex-col shadow-[0_24px_64px_rgba(4,17,9,0.75)] overflow-hidden"
      >
        {modalBgImage && (
          <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
            <img
              src={modalBgImage}
              alt=""
              aria-hidden="true"
              className={`w-full h-full object-cover ${activeFilter === 'CONFERENCE_LEAGUE' ? 'opacity-32 object-center' : 'opacity-22'}`}
            />
            <div className={`absolute inset-0 ${
              activeFilter === 'CHAMPIONS'
                ? 'bg-gradient-to-b from-[#041024]/75 via-[#041024]/82 to-[#040d1a]/92'
                : activeFilter === 'CONFERENCE_LEAGUE'
                  ? 'bg-gradient-to-b from-[#020c06]/60 via-[#031409]/74 to-[#020a05]/88'
                  : 'bg-gradient-to-b from-[#1f1304]/75 via-[#181006]/84 to-[#0d0a04]/92'
            }`} />
          </div>
        )}
        
        {/* HEADER */}
        <div className="relative z-10 p-3 sm:p-4 shortland:p-2 border-b border-emerald-400/20 flex items-center justify-between bg-[#0b2817]/72 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 shortland:w-7 shortland:h-7 rounded-sm bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-300">
              <Calendar size={17} />
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-[9.5px] font-black uppercase tracking-wider">
                <span className="text-sky-300">Temp. {seasonNumber}</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-slate-300">42 Semanas</span>
              </div>
              <h2 className="text-sm sm:text-base font-black uppercase italic text-white tracking-tight mt-0.5">
                Calendario
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar calendario"
            className="p-1.5 rounded-sm bg-white/10 hover:bg-sky-500/25 text-slate-300 hover:text-white flex items-center justify-center transition-colors border border-white/10 cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        {/* CONTROLES / FILTROS */}
        <div className="relative z-10 p-2.5 sm:px-4 sm:py-2.5 bg-slate-900/60 border-b border-white/10 flex flex-col gap-1.5 shrink-0">
          {/* Filtro por competición */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none text-[9.5px] font-black uppercase">
            <button
              type="button"
              onClick={() => setActiveFilter('ALL')}
              className={`px-2.5 py-1 rounded-sm border transition-all shrink-0 cursor-pointer ${
                activeFilter === 'ALL'
                  ? 'bg-[#0a233d] border-blue-400/50 text-blue-100 shadow-sm'
                  : 'bg-slate-900/60 border-white/10 text-slate-400 hover:text-slate-200'
              }`}
            >
              Todas
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('LIGA')}
              className={`px-2.5 py-1 rounded-sm border transition-all shrink-0 flex items-center gap-1 cursor-pointer ${
                activeFilter === 'LIGA'
                  ? 'bg-[#08262e] border-cyan-400/50 text-cyan-200 shadow-sm'
                  : 'bg-slate-900/60 border-white/10 text-slate-400 hover:text-slate-200'
              }`}
            >
              <ShieldIcon size={11} /> Liga
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('CHAMPIONS')}
              className={`px-2.5 py-1 rounded-sm border transition-all shrink-0 flex items-center gap-1 cursor-pointer ${
                activeFilter === 'CHAMPIONS'
                  ? 'bg-[#0a233d] border-blue-400/50 text-blue-100 shadow-sm'
                  : 'bg-slate-900/60 border-white/10 text-slate-400 hover:text-slate-200'
              }`}
            >
              <CompetitionLogo compId="C1" size={11} showBackground={false} /> Champions
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('EUROPA_LEAGUE')}
              className={`px-2.5 py-1 rounded-sm border transition-all shrink-0 flex items-center gap-1 cursor-pointer ${
                activeFilter === 'EUROPA_LEAGUE'
                  ? 'bg-[#241c09] border-amber-400/50 text-amber-200 shadow-sm'
                  : 'bg-slate-900/60 border-white/10 text-slate-400 hover:text-slate-200'
              }`}
            >
              <CompetitionLogo compId="C3" size={11} showBackground={false} /> Europa League
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('CONFERENCE_LEAGUE')}
              className={`px-2.5 py-1 rounded-sm border transition-all shrink-0 flex items-center gap-1 cursor-pointer ${
                activeFilter === 'CONFERENCE_LEAGUE'
                  ? 'bg-[#052914] border-emerald-400/55 text-emerald-200 shadow-sm'
                  : 'bg-slate-900/60 border-white/10 text-slate-400 hover:text-slate-200'
              }`}
            >
              <CompetitionLogo compId="C4" size={11} showBackground={false} /> Conference
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('MUNDIAL')}
              className={`px-2.5 py-1 rounded-sm border transition-all shrink-0 flex items-center gap-1 cursor-pointer ${
                activeFilter === 'MUNDIAL'
                  ? 'bg-[#08262e] border-cyan-400/50 text-cyan-200 shadow-sm'
                  : 'bg-slate-900/60 border-white/10 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Globe size={11} /> Mundial {!isWcSeason && `(T.${nextWcSeason})`}
            </button>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap text-[9px] font-bold uppercase text-slate-300">
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs bg-sky-500/15 border border-sky-500/30 text-sky-300">
              <FmTransferArrowsIcon size={11} className="text-sky-300" /> Mercado 1: {TRANSFER_WINDOWS.SUMMER.label} (Sem. {TRANSFER_WINDOWS.SUMMER.startWeek}-{TRANSFER_WINDOWS.SUMMER.endWeek})
            </span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs bg-indigo-500/15 border border-indigo-500/30 text-indigo-300">
              <FmTransferArrowsIcon size={11} className="text-indigo-300" /> Mercado 2: {TRANSFER_WINDOWS.WINTER.label} (Sem. {TRANSFER_WINDOWS.WINTER.startWeek}-{TRANSFER_WINDOWS.WINTER.endWeek})
            </span>
            <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs border ${
              isWcSeason
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                : 'bg-slate-800/70 border-white/10 text-slate-300'
            }`}>
              <Globe size={10} /> {isWcSeason ? `Año Mundialista (Temp. ${seasonNumber})` : `Mundial cada 4 temp. · Próx. Temp. ${nextWcSeason}`}
            </span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs bg-blue-500/15 border border-blue-400/30 text-blue-200">
              <Layers size={10} /> UCL / UEL (J1–J8) · UECL (J1–J6) · 36 Clubes · Play-offs 9º–24º
            </span>
          </div>

          {/* Filtro por Mes */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-none text-[9px] font-bold uppercase">
            <span className="text-slate-500 font-black mr-1">Mes:</span>
            {months.map(m => (
              <button
                key={m}
                type="button"
                onClick={() => setSelectedMonth(m)}
                className={`px-2 py-0.5 rounded-xs border transition-all shrink-0 cursor-pointer ${
                  selectedMonth === m
                    ? 'bg-[#0c321c] text-white font-black border-emerald-400/50'
                    : 'bg-black/30 text-slate-400 border-white/5 hover:text-slate-200'
                }`}
              >
                {m === 'ALL' ? 'Todos' : m}
              </button>
            ))}
          </div>
        </div>

        {/* LISTADO DE SEMANAS */}
        <div
          ref={scrollContainerRef}
          data-testid='season-calendar-scroll'
          className="relative z-10 flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-2.5 divide-y divide-white/5 custom-scrollbar"
        >
          {filteredWeeks.length === 0 ? (
            <div className="p-6 text-center rounded-md bg-slate-900/60 border border-sky-400/25 space-y-2">
              <div className="w-10 h-10 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-300 flex items-center justify-center mx-auto">
                <Globe size={20} />
              </div>
              <p className="text-xs font-black uppercase italic text-white">
                {activeFilter === 'MUNDIAL' && !isWcSeason
                  ? `Sin Copa del Mundo en la Temporada ${seasonNumber}`
                  : 'Sin fechas para el filtro seleccionado'}
              </p>
              <p className="text-[10px] font-medium text-slate-300 max-w-md mx-auto">
                {activeFilter === 'MUNDIAL' && !isWcSeason
                  ? `El Mundial se juega cada 4 temporadas (4, 8, 12...). Próxima edición: Temp. ${nextWcSeason}.`
                  : 'Elige otro mes o vuelve a "Todas".'}
              </p>
            </div>
          ) : filteredWeeks.map(week => {
            const isCurrent = week.weekIndex === currentWeek;
            const isCompleted = week.weekIndex < currentWeek;
            const isFuture = week.weekIndex > currentWeek;

            return (
              <div
                key={week.weekIndex}
                ref={(el) => { weekRefs.current[week.weekIndex] = el; }}
                data-week-index={week.weekIndex}
                className={`pt-2.5 first:pt-0 rounded-sm transition-all ${
                  isCurrent
                    ? 'p-2.5 bg-blue-950/35 border border-blue-500/55 shadow-lg shadow-blue-500/10'
                    : 'bg-transparent'
                }`}
              >
                {/* Header de la semana */}
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-xs text-[9.5px] font-black uppercase ${
                      isCurrent
                        ? 'bg-blue-500 text-white shadow-md'
                        : isCompleted
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}>
                      Semana {week.weekIndex}
                    </span>
                    <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wide">
                      {week.mes}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {isCompleted && (
                      <span className="flex items-center gap-1 text-[9px] font-bold uppercase text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-xs border border-emerald-500/30">
                        <CheckCircle size={10} /> Disputada
                      </span>
                    )}
                    {isCurrent && (
                      <span className="flex items-center gap-1 text-[9px] font-black uppercase text-blue-300 bg-blue-950/80 px-2 py-0.5 rounded-xs border border-blue-400/40">
                        <Clock size={10} /> Actual
                      </span>
                    )}
                    {isFuture && (
                      <span className="text-[9px] font-bold uppercase text-slate-400 bg-slate-900 px-2 py-0.5 rounded-xs border border-white/10">
                        Pendiente
                      </span>
                    )}
                  </div>
                </div>

                {/* Fixtures de la semana */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {week.fixtures.map((fix: Fixture) => {
                    const badge = getCompBadge(fix.competicion);
                    return (
                      <div
                        key={fix.id}
                        className={`p-2.5 rounded-sm border flex flex-col justify-between gap-1.5 ${
                          fix.esPartido
                            ? 'bg-slate-900/60 border-white/10'
                            : 'bg-slate-950/50 border-dashed border-white/15'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`px-1.5 py-0.5 rounded-xs text-[9px] font-black uppercase border flex items-center gap-1 ${badge.bg}`}>
                              {badge.icon}
                              {badge.label}
                            </span>
                            {getSlotBadge(fix.slot)}
                          </div>
                          {!fix.esPartido && (
                            <span className="px-1.5 py-0.5 rounded-xs bg-purple-950/80 text-purple-300 border border-purple-500/30 text-[9px] font-black uppercase">
                              Hito
                            </span>
                          )}
                        </div>

                        <div>
                          <p className="text-[11px] font-black text-white uppercase italic tracking-tight">
                            {fix.title || fix.ronda}
                          </p>
                          {fix.desc && (
                            <p className="text-[9.5px] text-slate-300 font-medium leading-snug mt-0.5">
                              {fix.desc}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* FOOTER */}
        <div className="relative z-10 p-2.5 sm:p-3 bg-slate-900 border-t border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 text-[9.5px] text-slate-300 font-bold uppercase">
            <span>
              Activa: <strong className="text-white">Semana {currentWeek}/42</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                if (activeFilter !== 'ALL' || selectedMonth !== 'ALL') {
                  setActiveFilter('ALL');
                  setSelectedMonth('ALL');
                } else {
                  scrollToAnchorWeek();
                }
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-xs bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-sky-300 text-[9.5px] font-black uppercase tracking-wide cursor-pointer transition-colors"
            >
              <Navigation size={10} />
              <span>Ir a actual</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-sm bg-slate-800 hover:bg-slate-700 text-slate-200 text-[9.5px] font-black uppercase tracking-wider transition-colors border border-white/10 cursor-pointer"
            >
              Cerrar
            </button>
            {onSimulateWeek && currentWeek <= 42 && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSimulateWeek();
                }}
                className="px-3.5 py-1.5 rounded-sm cn-primary-cta text-[9.5px] font-black uppercase italic tracking-wider transition-all shadow-md active:scale-95 flex items-center gap-1 cursor-pointer"
              >
                <span>Simular Semana {currentWeek}</span>
                <ChevronRight size={13} className="stroke-[3]" />
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
