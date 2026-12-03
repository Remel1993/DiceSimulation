import React from 'react';
import {
  Trophy,
  Flame,
  Globe,
  BarChart3,
  Calendar,
  Swords,
  Sparkles,
  Plane,
  Navigation,
  Clock
} from 'lucide-react';
import { sortStandings } from '@/lib/leagueEngine';
import { formatGoalDiff } from '@/lib/careerStandingsView';
import { getCareerCalendarItemKey } from '@/lib/calendarNavigation';
import {
  FmGlobeIcon,
  FmTrophyLaurelIcon,
  FmFlameIcon,
  FmLeagueTrophyIcon,
  FmVictoryHandshakeIcon,
  FmDrawEqualsIcon,
  FmLossCrossIcon
} from '@/components/ui/FmIcons';
import { CareerChampionsHub } from '@/components/CareerChampionsHub';
import { CareerUELHub } from '@/components/CareerUELHub';
import { CareerWorldCupBracket, ProjectedOctavosCard } from '@/components/CareerWorldCupBracket';
import { CareerStandingsTable } from '@/components/CareerStandingsTable';
import { Panel } from './CareerSharedUI';

export interface CareerCompetitionsTabProps {
  isNationalCareer: boolean;
  compSubTab: 'table' | 'calendar' | 'cl' | 'uel' | 'wc' | 'wcBracket';
  setCompSubTab: (sub: 'table' | 'calendar' | 'cl' | 'uel' | 'wc' | 'wcBracket') => void;
  wcInfo: any;
  wcBracketData: any;
  wcComp: any;
  wcGroup: any;
  wcGroupStandings: any[];
  hasLeagueStarted: boolean;
  position: number;
  isClQualified: boolean;
  clPhaseText: string | null;
  isUelQualified: boolean;
  uelPhaseText: string | null;
  comp: any;
  career: any;
  calendarMonths: any[];
  filteredCalendarMonths: any[];
  calendarFilter: string;
  setCalendarFilter: (filter: string) => void;
  log: any[];
  matchCounts: {
    wins: number;
    draws: number;
    losses: number;
    pending: number;
    clMatches: number;
    uelMatches: number;
    wcMatches: number;
    leagueMatches: number;
  };
  totalRoundsCount: number;
  calendarAnchor: {
    anchorKey: string | null;
    lastPlayedKey: string | null;
    nextPendingKey: string | null;
    recentPlayed: any[];
  };
  scrollCalendarToKey: (key: string | null) => void;
  calendarScrollRef: React.RefObject<HTMLDivElement | null>;
  calendarItemRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  team: any;
  Shield: React.ComponentType<any>;
  FormBadges: React.ComponentType<any>;
  clComp: any;
  clInfo: any;
  uelComp: any;
  uelInfo: any;
  isGlobalSeasonOver: boolean;
  onNewSeason?: () => void;
  onBackToMain: () => void;
  onOpenDrillModal: () => void;
  onOpenTrainingModal: () => void;
  onSetTactic: (dist: { att: number; opp: number; def: number }) => void;
  isChampionsDate: boolean;
  isClDrawWeek: boolean;
  careerCurrentWeek: number;
  nextClWeek: number | null;
  isEuropaDate: boolean;
  nextUelWeek: number | null;
  standings: any[];
  currentMatchday: number;
  ui: any;
}

export const CareerCompetitionsTab: React.FC<CareerCompetitionsTabProps> = ({
  isNationalCareer,
  compSubTab,
  setCompSubTab,
  wcInfo,
  wcBracketData,
  wcComp,
  wcGroup,
  wcGroupStandings,
  hasLeagueStarted,
  position,
  isClQualified,
  clPhaseText,
  isUelQualified,
  uelPhaseText,
  comp,
  career,
  calendarMonths,
  filteredCalendarMonths,
  calendarFilter,
  setCalendarFilter,
  log,
  matchCounts,
  totalRoundsCount,
  calendarAnchor,
  scrollCalendarToKey,
  calendarScrollRef,
  calendarItemRefs,
  team,
  Shield,
  FormBadges,
  clComp,
  clInfo,
  uelComp,
  uelInfo,
  isGlobalSeasonOver,
  onNewSeason,
  onBackToMain,
  onOpenDrillModal,
  onOpenTrainingModal,
  onSetTactic,
  isChampionsDate,
  isClDrawWeek,
  careerCurrentWeek,
  nextClWeek,
  isEuropaDate,
  nextUelWeek,
  standings,
  currentMatchday,
  ui
}) => (
  <div className='space-y-2.5 shortland:space-y-1.5'>
    <div className='flex items-center gap-1 p-1 shortland:p-0.5 bg-[#041109]/90 rounded-md border border-emerald-400/20 overflow-x-auto no-scrollbar'>
      {isNationalCareer ? (
        <>
          <button
            onClick={() => setCompSubTab('wc')}
            className={`flex-1 py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer border ${
              compSubTab === 'wc' || compSubTab === 'table'
                ? 'bg-[#08262e] text-cyan-200 border-cyan-400/45 shadow-sm'
                : 'text-slate-300 border-transparent hover:bg-white/5'
            }`}
          >
            <FmGlobeIcon size={13} className='text-cyan-300' /> Grupos ({wcInfo?.phaseLabel || 'Grupos'})
          </button>
          <button
            onClick={() => setCompSubTab('wcBracket')}
            className={`flex-1 py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer border ${
              compSubTab === 'wcBracket'
                ? 'bg-[#241c09] text-amber-200 border-amber-400/45 shadow-sm'
                : 'text-cyan-200 border-transparent hover:bg-cyan-500/10'
            }`}
          >
            <Swords size={12} /> Llaves {wcBracketData?.isProjected ? '· Octavos' : wcComp?.phase ? `· ${wcComp.phase}` : ''}
          </button>
        </>
      ) : (
        <button
          onClick={() => setCompSubTab('table')}
          className={`flex-1 py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer border ${
            compSubTab === 'table'
              ? 'bg-[#08262e] text-cyan-200 border-cyan-400/45 shadow-sm'
              : 'text-slate-300 border-transparent hover:bg-white/5'
          }`}
        >
          <BarChart3 size={12} /> Tabla ({hasLeagueStarted && position ? `${position}º` : '—'})
        </button>
      )}
      <button
        onClick={() => setCompSubTab('calendar')}
        className={`flex-1 py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer border ${
          compSubTab === 'calendar'
            ? 'bg-[#241c09] text-amber-200 border-amber-400/45 shadow-sm'
            : 'text-slate-300 border-transparent hover:bg-white/5'
        }`}
      >
        <Calendar size={12} /> Calendario
      </button>
      {isClQualified && (
        <button
          onClick={() => setCompSubTab('cl')}
          className={`flex-1 py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer border ${
            compSubTab === 'cl'
              ? 'bg-[#0a233d] text-blue-100 border-blue-400/45 shadow-sm'
              : 'text-blue-300 border-transparent hover:bg-blue-500/10'
          }`}
        >
          <FmTrophyLaurelIcon size={14} className='text-blue-300' /> UCL {clPhaseText ? `· ${clPhaseText}` : ''}
        </button>
      )}
      {isUelQualified && (
        <button
          onClick={() => setCompSubTab('uel')}
          className={`flex-1 py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer border ${
            compSubTab === 'uel'
              ? 'bg-[#241c09] text-amber-200 border-amber-400/45 shadow-sm'
              : 'text-amber-300 border-transparent hover:bg-amber-500/10'
          }`}
        >
          <FmFlameIcon size={13} className='text-amber-300' /> UEL {uelPhaseText ? `· ${uelPhaseText}` : ''}
        </button>
      )}
    </div>

    {compSubTab === 'calendar' && (
      <Panel className='p-2.5 sm:p-3 shortland:p-2 space-y-2.5 shortland:space-y-1.5'>
        <div className='flex items-center justify-between gap-2'>
          <div className='min-w-0'>
            <p className={`text-[8.5px] font-black uppercase tracking-widest leading-tight break-words ${isNationalCareer ? 'text-cyan-300' : 'text-amber-400'}`}>
              {isNationalCareer
                ? `${wcComp?.name || 'Copa del Mundo'} · Fechas Oficiales FIFA`
                : `${comp?.name} · ${career.div || 1}ª División`}
            </p>
            <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-0.5'>
              {isNationalCareer ? 'Calendario Mundialista' : 'Calendario de la Temporada'}
            </h3>
          </div>
          <div className={`w-8 h-8 rounded-sm flex items-center justify-center shrink-0 border ${isNationalCareer ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/35' : 'bg-amber-500/20 text-amber-400 border-amber-500/30'}`}>
            {isNationalCareer ? <Globe size={15} /> : <Calendar size={15} />}
          </div>
        </div>

        {/* FILTROS RÁPIDOS CON CONTADORES */}
        <div className='flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5'>
          {(isNationalCareer
            ? [
                { key: 'TODOS', label: 'Todos', count: calendarMonths.reduce((acc, m) => acc + m.items.length, 0), color: 'bg-slate-800 text-slate-200 border-white/10' },
                { key: 'GRUPOS', label: 'Grupos', count: 3, color: 'bg-cyan-950/60 text-cyan-300 border-cyan-500/30' },
                { key: 'ELIMINATORIAS', label: 'Eliminatorias', count: 4, color: 'bg-amber-950/60 text-amber-300 border-amber-500/30' },
                { key: 'VICTORIA', label: 'Victorias', count: matchCounts.wins, color: 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30' },
                { key: 'EMPATE', label: 'Empates', count: matchCounts.draws, color: 'bg-slate-900/80 text-slate-300 border-slate-700/50' },
                { key: 'DERROTA', label: 'Derrotas', count: matchCounts.losses, color: 'bg-red-950/60 text-red-300 border-red-500/30' },
                { key: 'PENDIENTE', label: 'Pendientes', count: matchCounts.pending, color: 'bg-sky-950/60 text-sky-300 border-sky-500/30' }
              ]
            : [
                { key: 'TODOS', label: 'Todos', count: log.length + matchCounts.pending, color: 'bg-slate-800 text-slate-200 border-white/10' },
                { key: 'LIGA', label: 'Liga', count: matchCounts.leagueMatches || totalRoundsCount, color: 'bg-amber-950/60 text-amber-300 border-amber-500/30' },
                { key: 'CHAMPIONS', label: 'Champions', count: matchCounts.clMatches || 0, color: 'bg-blue-950/60 text-blue-300 border-blue-500/30' },
                ...((isUelQualified || (matchCounts.uelMatches || 0) > 0) ? [{ key: 'EUROPA', label: 'Europa League', count: matchCounts.uelMatches || 0, color: 'bg-amber-950/60 text-amber-300 border-amber-500/30' }] : []),
                { key: 'VICTORIA', label: 'Victorias', count: matchCounts.wins, color: 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30' },
                { key: 'EMPATE', label: 'Empates', count: matchCounts.draws, color: 'bg-slate-900/80 text-slate-300 border-slate-700/50' },
                { key: 'DERROTA', label: 'Derrotas', count: matchCounts.losses, color: 'bg-red-950/60 text-red-300 border-red-500/30' },
                { key: 'PENDIENTE', label: 'Pendientes', count: matchCounts.pending, color: 'bg-sky-950/60 text-sky-300 border-sky-500/30' }
              ]
          ).map(f => (
            <button
              key={f.key}
              onClick={() => setCalendarFilter(f.key)}
              className={`px-2 py-1 rounded-sm text-[8.5px] font-black uppercase tracking-wider shrink-0 border flex items-center gap-1 transition-all active:scale-95 cursor-pointer ${
                calendarFilter === f.key
                  ? 'bg-[#241c09] text-amber-200 border-amber-400/50 shadow-sm'
                  : f.color
              }`}
            >
              <span className='inline-flex items-center'>
                {f.key === 'LIGA' && (
                  <FmLeagueTrophyIcon size={10} className='mr-1 text-amber-300' />
                )}
                {f.key === 'VICTORIA' && (
                  <FmVictoryHandshakeIcon size={10} className='mr-1 text-emerald-300' />
                )}
                {f.key === 'EMPATE' && (
                  <FmDrawEqualsIcon size={10} className='mr-1 text-amber-300' />
                )}
                {f.key === 'DERROTA' && (
                  <FmLossCrossIcon size={10} className='mr-1 text-rose-400' />
                )}
                {f.label}
              </span>
              <span className={`px-1 rounded-xs text-[7.5px] font-black ${calendarFilter === f.key ? 'bg-black/40 text-amber-200' : 'bg-black/40 text-slate-300'}`}>
                {f.count}
              </span>
            </button>
          ))}
        </div>

        {/* BARRA RÁPIDA: ÚLTIMOS JUGADOS Y SALTO A POSICIÓN ACTUAL */}
        {(calendarAnchor.recentPlayed.length > 0 || calendarAnchor.nextPendingKey) && (
          <div className='bg-[#041109]/85 rounded-sm px-2 py-1.5 border border-emerald-400/20 flex flex-wrap items-center justify-between gap-1.5'>
            <div className='flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0 flex-1'>
              <span className='text-[8px] font-black uppercase tracking-wider text-slate-400 shrink-0 mr-0.5'>
                Últimos:
              </span>
              {calendarAnchor.recentPlayed.map((rp: any, rIdx: number) => {
                const rpKey = getCareerCalendarItemKey(rp, rIdx);
                const rColor = rp.result === 'W'
                  ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                  : rp.result === 'D'
                    ? 'bg-slate-800/80 border-slate-600/60 text-slate-200'
                    : 'bg-red-500/20 border-red-400/45 text-red-200';
                return (
                  <button
                    key={rpKey}
                    type='button'
                    onClick={() => scrollCalendarToKey(rpKey)}
                    className={`px-1.5 py-0.5 rounded-xs border text-[8px] font-black uppercase tabular-nums shrink-0 flex items-center gap-1 cursor-pointer hover:brightness-110 transition-all ${rColor}`}
                    title={`${rp.rival?.name || 'Rival'} (${rp.scoreText || ''})`}
                  >
                    <span>{rp.isWorldCup ? (rp.shortLabel || 'WC') : rp.isChampions ? 'UCL' : rp.isEuropaLeague ? 'UEL' : `J${rp.matchday}`}</span>
                    <span className='text-white'>{rp.scoreText}</span>
                  </button>
                );
              })}
            </div>
            <div className='flex items-center gap-1 shrink-0'>
              {calendarAnchor.anchorKey && (
                <button
                  type='button'
                  onClick={() => scrollCalendarToKey(calendarAnchor.anchorKey)}
                  className='px-2 py-0.5 rounded-xs bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 text-[8px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors'
                >
                  <Navigation size={9} />
                  <span>Por donde voy</span>
                </button>
              )}
              {calendarAnchor.nextPendingKey && calendarAnchor.nextPendingKey !== calendarAnchor.anchorKey && (
                <button
                  type='button'
                  onClick={() => scrollCalendarToKey(calendarAnchor.nextPendingKey)}
                  className='px-2 py-0.5 rounded-xs bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-[8px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors'
                >
                  <Clock size={9} />
                  <span>Próximo</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* CUADRÍCULA DE MESES CON SCROLL PROPIO AUTO-UBICADO */}
        <div
          ref={calendarScrollRef}
          data-testid='career-calendar-scroll'
          className='max-h-[56dvh] shortland:max-h-[48dvh] overflow-y-auto overscroll-y-contain custom-scrollbar pr-1 space-y-3'
        >
          {filteredCalendarMonths.map(month => {
            const filteredItems = month.filteredItems;

            return (
              <div key={month.monthName} className='space-y-2'>
                <div className='flex items-center gap-2 px-0.5'>
                  <span className='w-1.5 h-1.5 rounded-full bg-amber-400' />
                  <h4 className='text-[10.5px] font-black uppercase italic tracking-widest text-slate-300'>
                    {month.monthName}
                  </h4>
                  <div className='h-px flex-grow bg-white/10' />
                  <span className='text-[8px] font-bold uppercase text-slate-400'>
                    {filteredItems.length} eventos
                  </span>
                </div>

                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5'>
                  {filteredItems.map((item: any, idx: number) => {
                    const itemKey = getCareerCalendarItemKey(item, idx);
                    const isLastPlayedItem = calendarAnchor.lastPlayedKey === itemKey;
                    const isNextPendingItem = calendarAnchor.nextPendingKey === itemKey;

                    if (item.isSpecial) {
                      const isMarket = item.type === 'market';
                      return (
                        <div
                          key={itemKey}
                          ref={(el) => { calendarItemRefs.current[itemKey] = el; }}
                          data-calendar-item-key={itemKey}
                          className={`rounded-sm p-2 border flex items-center gap-2 ${
                            isMarket
                              ? 'bg-gradient-to-r from-amber-950/35 to-[#041109] border-amber-500/30 text-amber-300'
                              : 'bg-gradient-to-r from-sky-950/35 to-[#041109] border-sky-500/30 text-sky-300'
                          }`}
                        >
                          <div className={`w-7 h-7 rounded-sm flex items-center justify-center shrink-0 ${
                            isMarket ? 'bg-amber-500/20 text-amber-400' : 'bg-sky-500/20 text-sky-400'
                          }`}>
                            {isMarket ? <Sparkles size={13} /> : <Plane size={13} />}
                          </div>
                          <div className='min-w-0'>
                            <p className='text-[7.5px] font-black uppercase tracking-wider text-slate-400'>
                              Semana {item.weekNum}
                            </p>
                            <p className='text-[9.5px] font-black uppercase italic leading-tight break-words'>
                              {item.title}
                            </p>
                          </div>
                        </div>
                      );
                    }

                    const isW = item.result === 'W';
                    const isD = item.result === 'D';
                    const isUCL = !!item.isChampions;
                    const isUEL = !!item.isEuropaLeague;
                    const isWC = !!item.isWorldCup;
                    const isContinental = isUCL || isUEL;
                    const isSpecialTournament = isContinental || isWC;
                    const isEliminated = isSpecialTournament && item.isEliminated;
                    const isProbable = isSpecialTournament && item.isProbable && !item.played;

                    if (isEliminated) {
                      return (
                        <div
                          key={itemKey}
                          ref={(el) => { calendarItemRefs.current[itemKey] = el; }}
                          data-calendar-item-key={itemKey}
                          className='rounded-sm p-2 border border-red-500/25 bg-[#041109]/80 space-y-1 opacity-80'
                        >
                          <div className='flex items-center justify-between'>
                            <span className='text-[7.5px] font-black uppercase tracking-wider flex items-center gap-1 text-slate-400'>
                              {isWC ? <Globe size={10} className='text-slate-500' /> : isUEL ? <Flame size={10} className='text-slate-500' /> : <Trophy size={10} className='text-slate-500' />}
                              {isWC ? `Sem. ${item.weekNum} · ${item.shortLabel}` : (item.shortLabel || (isUEL ? 'Europa League' : 'Champions League'))}
                            </span>
                            <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-red-500/15 text-red-400 border border-red-500/25'>
                              Eliminado
                            </span>
                          </div>
                          <div className='flex items-center justify-between gap-2'>
                            <div>
                              <p className='text-[7.5px] font-bold text-slate-500 uppercase'>
                                {isWC ? 'Fase Mundialista' : 'Semana Continental'}
                              </p>
                              <h5 className='text-[10.5px] font-bold italic text-slate-400'>
                                {item.eliminatedPhase ? `Eliminado en ${item.eliminatedPhase}` : 'Sin participación'}
                              </h5>
                            </div>
                            <span className='text-[7.5px] font-bold text-slate-500 uppercase bg-black/40 px-1.5 py-0.5 rounded-xs border border-white/10'>
                              Descanso
                            </span>
                          </div>
                        </div>
                      );
                    }

                    if (isProbable) {
                      return (
                        <div
                          key={itemKey}
                          ref={(el) => { calendarItemRefs.current[itemKey] = el; }}
                          data-calendar-item-key={itemKey}
                          className={`rounded-sm p-2 border space-y-1 ${
                            isWC
                              ? 'border-cyan-500/25 bg-gradient-to-br from-cyan-950/20 to-[#041109]'
                              : isUEL
                                ? 'border-amber-500/25 bg-gradient-to-br from-amber-950/20 to-[#041109]'
                                : 'border-blue-500/25 bg-gradient-to-br from-blue-950/20 to-[#041109]'
                          }`}
                        >
                          <div className='flex items-center justify-between'>
                            <span className={`text-[7.5px] font-black uppercase tracking-wider flex items-center gap-1 ${isWC ? 'text-cyan-300' : isUEL ? 'text-amber-300' : 'text-blue-300'}`}>
                              {isWC ? <Globe size={10} className='text-cyan-400' /> : isUEL ? <Flame size={10} className='text-amber-400' /> : <Trophy size={10} className='text-yellow-400' />}
                              {isWC ? `Sem. ${item.weekNum} · ${item.shortLabel}` : (item.shortLabel || (isUEL ? 'Europa League' : 'Champions League'))}
                            </span>
                            <span className={`text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs border ${
                              isWC
                                ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/25'
                                : isUEL
                                  ? 'bg-amber-500/10 text-amber-300 border-amber-500/25'
                                  : 'bg-blue-500/10 text-blue-300 border-blue-500/25'
                            }`}>
                              Fecha Probable
                            </span>
                          </div>
                          <div className='flex items-center justify-between gap-2'>
                            <div>
                              <p className='text-[7.5px] font-bold text-slate-400 uppercase'>
                                {isWC ? 'Ronda Mundialista' : 'Ronda Continental'}
                              </p>
                              <h5 className='text-[10.5px] font-bold italic text-slate-300'>
                                Sujeto a Clasificación
                              </h5>
                            </div>
                            <span className={`text-[7.5px] font-bold uppercase px-1.5 py-0.5 rounded-xs border ${
                              isWC
                                ? 'text-cyan-300 bg-cyan-500/10 border-cyan-500/25'
                                : isUEL
                                  ? 'text-amber-400 bg-amber-500/10 border-amber-500/25'
                                  : 'text-blue-400 bg-blue-500/10 border-blue-500/25'
                            }`}>
                              Pendiente
                            </span>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={itemKey}
                        ref={(el) => { calendarItemRefs.current[itemKey] = el; }}
                        data-calendar-item-key={itemKey}
                        className={`rounded-sm p-2 border transition-all space-y-1.5 ${
                          isNextPendingItem
                            ? 'ring-1 ring-amber-400/70 shadow-md shadow-amber-500/10 '
                            : isLastPlayedItem
                              ? 'ring-1 ring-sky-400/65 shadow-md shadow-sky-500/10 '
                              : ''
                        }${
                          isWC
                            ? item.played
                              ? isW
                                ? 'bg-gradient-to-br from-cyan-950/40 via-emerald-950/30 to-[#041109] border-emerald-500/40'
                                : isD
                                ? 'bg-gradient-to-br from-cyan-950/40 to-[#041109] border-slate-700/50'
                                : 'bg-gradient-to-br from-cyan-950/40 via-red-950/30 to-[#041109] border-red-500/40'
                              : 'bg-gradient-to-br from-cyan-950/40 to-[#041109] border-cyan-500/30'
                            : isUCL
                              ? item.played
                                ? isW
                                  ? 'bg-gradient-to-br from-blue-950/40 via-emerald-950/30 to-[#041109] border-emerald-500/40'
                                  : isD
                                  ? 'bg-gradient-to-br from-blue-950/40 to-[#041109] border-slate-700/50'
                                  : 'bg-gradient-to-br from-blue-950/40 via-red-950/30 to-[#041109] border-red-500/40'
                                : 'bg-gradient-to-br from-blue-950/40 to-[#041109] border-blue-500/30'
                              : isUEL
                                ? item.played
                                  ? isW
                                    ? 'bg-gradient-to-br from-amber-950/40 via-emerald-950/30 to-[#041109] border-emerald-500/40'
                                    : isD
                                    ? 'bg-gradient-to-br from-amber-950/40 to-[#041109] border-slate-700/50'
                                    : 'bg-gradient-to-br from-amber-950/40 via-red-950/30 to-[#041109] border-red-500/40'
                                  : 'bg-gradient-to-br from-amber-950/40 to-[#041109] border-amber-500/30'
                                : item.played
                                  ? isW
                                    ? 'bg-emerald-950/30 border-emerald-500/35'
                                    : isD
                                    ? 'bg-slate-900/60 border-slate-700/45'
                                    : 'bg-red-950/30 border-red-500/35'
                                  : 'bg-[#041109]/70 border-white/10'
                        }`}
                      >
                        <div className='flex items-center justify-between gap-1'>
                          <span className={`text-[7.5px] font-black uppercase tracking-wider flex items-center gap-1 min-w-0 leading-tight break-words ${isWC ? 'text-cyan-300' : isUCL ? 'text-blue-300' : isUEL ? 'text-amber-300' : 'text-slate-400'}`}>
                            {isWC ? (
                              <>
                                <Globe size={10} className='text-cyan-400 shrink-0' />
                                <span className='leading-tight break-words'>Sem. {item.weekNum} · {item.shortLabel || 'Mundial'}</span>
                              </>
                            ) : isUCL ? (
                              <>
                                <Trophy size={10} className='text-yellow-400 shrink-0' />
                                <span className='leading-tight break-words'>{item.shortLabel || 'Champions League'}</span>
                              </>
                            ) : isUEL ? (
                              <>
                                <Flame size={10} className='text-amber-400 shrink-0' />
                                <span className='leading-tight break-words'>{item.shortLabel || 'Europa League'}</span>
                              </>
                            ) : (
                              `Sem. ${item.weekNum} · J${item.matchday}`
                            )}
                          </span>
                          <div className='flex items-center gap-1 shrink-0'>
                            {isLastPlayedItem && (
                              <span className='text-[6.5px] font-black uppercase px-1 py-0.5 rounded-xs bg-sky-500/25 text-sky-200 border border-sky-400/45'>
                                Último
                              </span>
                            )}
                            {isNextPendingItem && (
                              <span className='text-[6.5px] font-black uppercase px-1 py-0.5 rounded-xs bg-amber-500/25 text-amber-200 border border-amber-400/50'>
                                Actual
                              </span>
                            )}
                            <span className={`text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs ${
                              isWC
                                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                                : isUCL
                                  ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                                  : isUEL
                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                    : item.isHome
                                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                      : 'bg-slate-800 text-slate-300 border border-white/10'
                            }`}>
                              {isWC ? 'Mundial' : isContinental ? 'Continental' : item.isHome ? 'Casa' : 'Fuera'}
                            </span>
                          </div>
                        </div>

                        <div className='flex items-center justify-between gap-2'>
                          <div className='flex items-center gap-2 min-w-0'>
                            <Shield
                              color1={item.rival?.color1}
                              color2={item.rival?.color2}
                              initial={item.rival?.name}
                              size='xs'
                              isFlag={item.rival?.isFlag}
                            />
                            <div className='min-w-0'>
                              <p className='text-[7.5px] font-bold text-slate-400 uppercase'>
                                {isWC ? 'Selección Rival' : isUCL ? 'Rival Champions' : isUEL ? 'Rival Europa League' : 'vs Rival'}
                              </p>
                              <h5 className='text-[10.5px] font-black uppercase italic text-white leading-tight break-words'>
                                {item.rival?.name}
                              </h5>
                            </div>
                          </div>

                          <div className='shrink-0 text-right'>
                            {item.played ? (
                              <div className='flex items-center gap-1.5'>
                                <div className='px-2 py-0.5 bg-black/50 rounded-xs border border-white/10'>
                                  <span className='text-[11px] font-black italic text-white tabular-nums'>
                                    {item.scoreText}
                                  </span>
                                </div>
                                <span className={`w-5 h-5 rounded-xs flex items-center justify-center text-[8.5px] font-black shrink-0 ${
                                  isW
                                    ? 'bg-emerald-500 text-slate-950 font-black'
                                    : isD
                                    ? 'bg-slate-700 text-slate-200'
                                    : 'bg-red-600 text-white'
                                }`}>
                                  {item.result}
                                </span>
                              </div>
                            ) : (
                              <span className={`text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs ${
                                isWC
                                  ? 'bg-cyan-900/60 text-cyan-300 border border-cyan-500/30'
                                  : isUCL
                                    ? 'bg-blue-900/60 text-blue-300 border border-blue-500/30'
                                    : 'bg-slate-800/80 text-sky-300 border border-sky-500/25'
                              }`}>
                                Por disputar
                              </span>
                            )}
                          </div>
                        </div>

                        {item.played && (
                          <div className='pt-1 border-t border-white/5 flex items-center justify-between text-[8px] font-bold'>
                            <span className={(item.repEarned || 0) > 0 ? 'text-emerald-400 font-black' : (item.repEarned || 0) < 0 ? 'text-rose-400 font-black' : 'text-slate-400 font-bold'}>
                              {(item.repEarned || 0) > 0 ? `+${item.repEarned}` : (item.repEarned || 0)} Rep
                            </span>
                            <span className='text-emerald-300'>+{item.peEarned || 0} PE</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </Panel>
    )}

    {compSubTab === 'cl' && isClQualified && (
      <CareerChampionsHub
        career={career}
        team={team}
        clComp={clComp}
        clInfo={clInfo}
        onOpenNewSeason={isGlobalSeasonOver ? onNewSeason : undefined}
        onBackToCareer={onBackToMain}
        onOpenDrill={onOpenDrillModal}
        onOpenTraining={onOpenTrainingModal}
        onSetTactic={onSetTactic}
        isChampionsDate={isChampionsDate}
        isDrawWeek={isClDrawWeek}
        currentWeek={careerCurrentWeek}
        nextClWeek={nextClWeek}
        ui={ui}
      />
    )}

    {compSubTab === 'uel' && isUelQualified && (
      <CareerUELHub
        career={career}
        team={team}
        uelComp={uelComp}
        uelInfo={uelInfo}
        clComp={clComp}
        onOpenNewSeason={isGlobalSeasonOver ? onNewSeason : undefined}
        onBackToCareer={onBackToMain}
        onOpenDrill={onOpenDrillModal}
        onOpenTraining={onOpenTrainingModal}
        onSetTactic={onSetTactic}
        isEuropaDate={isEuropaDate}
        currentWeek={careerCurrentWeek}
        nextUelWeek={nextUelWeek}
        ui={ui}
      />
    )}

    {compSubTab === 'wcBracket' && isNationalCareer && wcBracketData && (
      <Panel className='p-2.5 sm:p-3 space-y-3'>
        <CareerWorldCupBracket
          bracketData={wcBracketData}
          team={team}
          ui={{ Shield }}
        />
      </Panel>
    )}

    {(compSubTab === 'table' || compSubTab === 'wc') && (
      isNationalCareer ? (
        <Panel className='p-2.5 sm:p-3 space-y-3'>
          <div className='flex items-center justify-between gap-2'>
            <div>
              <p className='text-[8.5px] font-black uppercase tracking-widest text-cyan-400'>
                Copa del Mundo · {wcInfo?.phaseLabel || 'Fase de Grupos'}
              </p>
              <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-0.5'>
                {wcGroup?.name || 'Tu Grupo'} y Cuadro Final
              </h3>
            </div>
            <span className='px-2 py-0.5 rounded-sm bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 text-[8.5px] font-black uppercase'>
              32 Selecciones
            </span>
          </div>

          {wcGroupStandings.length > 0 && (
            <div className='bg-[#05140b] rounded-md border border-emerald-400/20 overflow-hidden'>
              <div className='grid grid-cols-[24px_1fr_28px_28px_28px_28px_36px_34px] gap-1 px-2 py-1.5 bg-[#092214] border-b border-emerald-400/20 text-[8.5px] font-black uppercase text-slate-300'>
                <span>#</span>
                <span>Selección</span>
                <span className='text-center'>PJ</span>
                <span className='text-center'>G</span>
                <span className='text-center'>E</span>
                <span className='text-center'>P</span>
                <span className='text-center'>DG</span>
                <span className='text-right text-amber-300'>Pts</span>
              </div>
              {wcGroupStandings.map((row: any, idx: number) => {
                const rank = idx + 1;
                const isMine = row.id === career.teamId || (team?.name && row.name === team.name);
                return (
                  <div
                    key={row.id}
                    className={`grid grid-cols-[24px_1fr_28px_28px_28px_28px_36px_34px] items-center gap-1 px-2 py-1.5 border-b border-white/5 last:border-b-0 ${
                      isMine ? 'bg-cyan-500/15' : idx % 2 ? 'bg-black/20' : ''
                    }`}
                  >
                    <span className={`text-[9.5px] font-black tabular-nums ${rank <= 2 ? 'text-emerald-400' : 'text-slate-400'}`}>{rank}</span>
                    <div className='flex items-center gap-1.5 min-w-0'>
                      <Shield color1={row.color1} color2={row.color2} initial={row.name} size='xs' isFlag={row.isFlag ?? true} />
                      <span className={`text-[10px] font-black uppercase italic leading-tight break-words ${isMine ? 'text-amber-300' : 'text-white'}`}>{row.name}</span>
                    </div>
                    <span className='text-[9.5px] font-bold text-slate-300 text-center tabular-nums'>{row.p || 0}</span>
                    <span className='text-[9.5px] font-bold text-emerald-300 text-center tabular-nums'>{row.w || 0}</span>
                    <span className='text-[9.5px] font-bold text-slate-300 text-center tabular-nums'>{row.d || 0}</span>
                    <span className='text-[9.5px] font-bold text-rose-300 text-center tabular-nums'>{row.l || 0}</span>
                    <span className='text-[9.5px] font-bold text-slate-300 text-center tabular-nums'>{formatGoalDiff(row.gf || 0, row.ga || 0)}</span>
                    <span className='text-[10px] font-black text-amber-300 text-right tabular-nums'>{row.pts || 0}</span>
                  </div>
                );
              })}
            </div>
          )}

          {wcBracketData && (
            <ProjectedOctavosCard
              bracketData={wcBracketData}
              team={team}
              ui={{ Shield }}
              onOpenFullBracket={() => setCompSubTab('wcBracket')}
            />
          )}

          {Array.isArray(wcComp?.groups) && wcComp.groups.length > 0 && (
            <div className='grid grid-cols-1 sm:grid-cols-2 gap-2'>
              {wcComp.groups.map((g: any) => {
                const gTeams = sortStandings((wcComp.teams || []).filter((t: any) => g.teamIds?.includes(t.id)));
                return (
                  <div key={g.name} className='bg-black/35 rounded-md p-2 border border-white/10 space-y-1'>
                    <p className='text-[8.5px] font-black uppercase tracking-wider text-cyan-300'>{g.name}</p>
                    {gTeams.map((gt: any, gIdx: number) => {
                      const isMine = gt.id === career.teamId || (team?.name && gt.name === team.name);
                      return (
                        <div key={gt.id} className='flex items-center justify-between gap-1.5 text-[9px]'>
                          <div className='flex items-center gap-1 min-w-0'>
                            <span className={`w-3 font-black tabular-nums shrink-0 ${gIdx < 2 ? 'text-emerald-400' : 'text-slate-500'}`}>{gIdx + 1}</span>
                            <Shield color1={gt.color1} color2={gt.color2} initial={gt.name} size='xs' isFlag={gt.isFlag ?? true} />
                            <span className={`leading-tight break-words font-bold uppercase ${isMine ? 'text-amber-300' : 'text-slate-200'}`}>{gt.name}</span>
                          </div>
                          <span className='font-black text-emerald-300 tabular-nums shrink-0'>{gt.pts || 0}</span>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}

          {wcBracketData && (
            <div className='pt-2 border-t border-white/10'>
              <CareerWorldCupBracket
                bracketData={wcBracketData}
                team={team}
                ui={{ Shield }}
                hideHero
              />
            </div>
          )}
        </Panel>
      ) : (
        <CareerStandingsTable
          comp={comp}
          compId={career.compId}
          standings={standings}
          teamId={career.teamId}
          isDiv2={career.div === 2}
          div={career.div}
          currentMatchday={currentMatchday}
          totalRoundsCount={totalRoundsCount}
          ui={{ Shield, FormBadges }}
        />
      )
    )}
  </div>
);
