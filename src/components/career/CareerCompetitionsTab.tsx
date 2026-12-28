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
import { NATIONAL_CUP_LIST, getNationalCupActivePhases, getNationalCupConfig, ncPhaseLabel } from '@/lib/nationalCups';
import { resolveKnockoutMatchWinnerId } from '@/lib/cupResolution';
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
import { ClubWorldCupView } from '@/components/ClubWorldCupView';
import {
  loadRestOfWorldStateAsync,
  loadRestOfWorldStateSync,
  saveRestOfWorldState,
  syncRestOfWorldToWeek,
  type RestOfWorldState
} from '@/lib/restOfWorld';
import {
  loadClubWorldCupStateAsync,
  loadClubWorldCupStateSync,
  type ClubWorldCupState
} from '@/lib/clubWorldCup';
import { Panel } from './CareerSharedUI';

const CareerClubWorldCupSection: React.FC<{
  allComps?: Record<string, any>;
  seasonNumber: number;
  currentWeek: number;
  isGlobalSeasonOver: boolean;
  onOpenRestOfWorld?: (mode?: 'confed' | 'cwc' | 'career') => void;
}> = ({ allComps, seasonNumber, currentWeek, isGlobalSeasonOver, onOpenRestOfWorld }) => {
  const [rowState, setRowState] = React.useState<RestOfWorldState>(() => loadRestOfWorldStateSync());
  const [cwcState, setCwcState] = React.useState<ClubWorldCupState>(() =>
    loadClubWorldCupStateSync(loadRestOfWorldStateSync(), allComps, seasonNumber)
  );
  const allCompsRef = React.useRef(allComps);
  allCompsRef.current = allComps;

  React.useEffect(() => {
    let cancelled = false;
    loadRestOfWorldStateAsync().then(async (loadedRow) => {
      if (cancelled) return;
      const { state: synced, changed } = syncRestOfWorldToWeek(loadedRow, Math.max(1, currentWeek), Math.max(1, seasonNumber), {
        isSeasonOver: isGlobalSeasonOver
      });
      if (changed) saveRestOfWorldState(synced);
      const loadedCwc = await loadClubWorldCupStateAsync(synced, allCompsRef.current, seasonNumber);
      if (cancelled) return;
      setRowState(synced);
      setCwcState(loadedCwc);
    });
    return () => {
      cancelled = true;
    };
  }, [seasonNumber, currentWeek, isGlobalSeasonOver]);

  return (
    <div className='space-y-2.5'>
      {onOpenRestOfWorld && (
        <div className='flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#051a0f] border border-cyan-400/30 px-3 py-2'>
          <span className='text-[10px] font-bold text-cyan-200'>
            Clasificados reales de Europa (UEFA) + CONMEBOL, CONCACAF, AFC, CAF y OFC.
          </span>
          <button
            type='button'
            onClick={() => onOpenRestOfWorld('confed')}
            className='px-2.5 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/45 text-cyan-100 text-[9.5px] font-black uppercase tracking-wider cursor-pointer'
          >
            Abrir Resto del Mundo (32 Ligas)
          </button>
        </div>
      )}
      <ClubWorldCupView
        state={cwcState}
        currentSeason={seasonNumber}
      />
    </div>
  );
};

export interface CareerCompetitionsTabProps {
  isNationalCareer: boolean;
  compSubTab: 'table' | 'calendar' | 'nc' | 'cl' | 'uel' | 'uecl' | 'cwc' | 'wc' | 'wcBracket';
  setCompSubTab: (sub: 'table' | 'calendar' | 'nc' | 'cl' | 'uel' | 'uecl' | 'cwc' | 'wc' | 'wcBracket') => void;
  seasonNumber?: number;
  onOpenRestOfWorld?: (mode?: 'confed' | 'cwc' | 'career') => void;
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
  isUeclQualified?: boolean;
  ueclPhaseText?: string | null;
  ncId?: string | null;
  ncInfo?: any;
  ncComp?: any;
  ncPhaseText?: string | null;
  allComps?: Record<string, any>;
  onOpenNc?: (() => void) | null;
  onPlayNcMatch?: (() => void) | null;
  onSimulateNcMatch?: (() => void) | null;
  isNcDate?: boolean;
  nextNcWeek?: number | null;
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
    ueclMatches?: number;
    ncMatches?: number;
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
  ueclComp?: any;
  ueclInfo?: any;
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
  isConferenceDate?: boolean;
  nextUeclWeek?: number | null;
  standings: any[];
  currentMatchday: number;
  onOpenWcHistory?: (() => void) | null;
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
  isUeclQualified = false,
  ueclPhaseText = null,
  ncId = null,
  ncInfo = null,
  ncComp = null,
  ncPhaseText = null,
  allComps = undefined,
  onOpenNc = null,
  onPlayNcMatch = null,
  onSimulateNcMatch = null,
  isNcDate = false,
  nextNcWeek = null,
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
  ueclComp = null,
  ueclInfo = null,
  isGlobalSeasonOver,
  seasonNumber = 1,
  onOpenRestOfWorld,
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
  isConferenceDate = false,
  nextUeclWeek = null,
  standings,
  currentMatchday,
  onOpenWcHistory = null,
  ui
}) => {
  const [selectedNcBrowserId, setSelectedNcBrowserId] = React.useState<string>(() => ncId || 'NC1');
  const browsedNcComp = allComps?.[selectedNcBrowserId] || (selectedNcBrowserId === ncId ? ncComp : null);
  const [selectedNcPhase, setSelectedNcPhase] = React.useState<string>(() => browsedNcComp?.phase || 'PrimeraRonda');

  React.useEffect(() => {
    if (ncId) setSelectedNcBrowserId(ncId);
  }, [ncId]);

  React.useEffect(() => {
    const activePhase = browsedNcComp?.phase;
    if (activePhase && activePhase !== 'Terminado') {
      setSelectedNcPhase(activePhase);
    } else if (activePhase === 'Terminado') {
      setSelectedNcPhase('Final');
    }
  }, [selectedNcBrowserId, browsedNcComp?.phase]);

  const activeNcCfg = getNationalCupConfig(selectedNcBrowserId);
  const ncTeamsList: any[] = Array.isArray(browsedNcComp?.teams) ? browsedNcComp.teams : [];
  const ncPrelimByeIds: number[] = Array.isArray(browsedNcComp?.bracket?.rondaPreliminarByeIds) ? browsedNcComp.bracket.rondaPreliminarByeIds : [];
  const ncByeIds: number[] = Array.isArray(browsedNcComp?.bracket?.byeTeamIds) ? browsedNcComp.bracket.byeTeamIds : [];
  const ncOctavosByeIds: number[] = Array.isArray(browsedNcComp?.bracket?.octavosByeTeamIds) ? browsedNcComp.bracket.octavosByeTeamIds : [];
  const ncPhaseMatches: any[] = Array.isArray(browsedNcComp?.bracket?.[selectedNcPhase])
    ? browsedNcComp.bracket[selectedNcPhase]
    : (browsedNcComp?.bracket?.[selectedNcPhase] ? [browsedNcComp.bracket[selectedNcPhase]] : []);

  return (
  <div className='space-y-2.5 shortland:space-y-1.5'>
    <div className='flex items-center gap-1 p-1 shortland:p-0.5 bg-[#041109]/90 rounded-md border border-emerald-400/20 overflow-x-auto no-scrollbar'>
      {isNationalCareer ? (
        <>
          <button
            onClick={() => setCompSubTab('wc')}
            className={`flex-1 py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer border ${
              compSubTab === 'wc' || compSubTab === 'table'
                ? 'bg-[#08262e] text-cyan-200 border-cyan-400/45 shadow-sm'
                : 'text-slate-300 border-transparent hover:bg-white/5'
            }`}
          >
            <FmGlobeIcon size={13} className='text-cyan-300' /> Grupos ({wcInfo?.phaseLabel || 'Grupos'})
          </button>
          <button
            onClick={() => setCompSubTab('wcBracket')}
            className={`flex-1 py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer border ${
              compSubTab === 'wcBracket'
                ? 'bg-[#241c09] text-amber-200 border-amber-400/45 shadow-sm'
                : 'text-cyan-200 border-transparent hover:bg-cyan-500/10'
            }`}
          >
            <Swords size={12} /> Llaves {wcBracketData?.isProjected ? '· Octavos' : wcComp?.phase ? `· ${wcComp.phase}` : ''}
          </button>
          {onOpenWcHistory && (
            <button
              type='button'
              onClick={onOpenWcHistory}
              className='py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer border border-amber-400/35 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200'
              title='Ver historial de campeones, grupos y llaves de ediciones anteriores'
            >
              <Trophy size={12} className='text-amber-300' /> Palmarés
            </button>
          )}
        </>
      ) : (
        <button
          onClick={() => setCompSubTab('table')}
          className={`flex-1 py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer border ${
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
        className={`flex-1 py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer border ${
          compSubTab === 'calendar'
            ? 'bg-[#241c09] text-amber-200 border-amber-400/45 shadow-sm'
            : 'text-slate-300 border-transparent hover:bg-white/5'
        }`}
      >
        <Calendar size={12} /> Calendario
      </button>
      {!isNationalCareer && (ncComp || ncInfo) && (
        <button
          onClick={() => setCompSubTab('nc')}
          className={`flex-1 py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer border ${
            compSubTab === 'nc'
              ? 'bg-[#072924] text-teal-100 border-teal-400/50 shadow-sm'
              : 'text-teal-300 border-transparent hover:bg-teal-500/10'
          }`}
        >
          <Trophy size={12} className='text-teal-300' /> {ncComp?.shortName || ncInfo?.compName || 'Copa'} {ncPhaseText ? `· ${ncPhaseText}` : ''}
        </button>
      )}
      {isClQualified && (
        <button
          onClick={() => setCompSubTab('cl')}
          className={`flex-1 py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer border ${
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
          className={`flex-1 py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer border ${
            compSubTab === 'uel'
              ? 'bg-[#241c09] text-amber-200 border-amber-400/45 shadow-sm'
              : 'text-amber-300 border-transparent hover:bg-amber-500/10'
          }`}
        >
          <FmFlameIcon size={13} className='text-amber-300' /> UEL {uelPhaseText ? `· ${uelPhaseText}` : ''}
        </button>
      )}
      {isUeclQualified && (
        <button
          onClick={() => setCompSubTab('uecl')}
          className={`flex-1 py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer border ${
            compSubTab === 'uecl'
              ? 'bg-[#082c1a] text-emerald-200 border-emerald-400/45 shadow-sm'
              : 'text-emerald-300 border-transparent hover:bg-emerald-500/10'
          }`}
        >
          <Globe size={12} className='text-emerald-300' /> UECL {ueclPhaseText ? `· ${ueclPhaseText}` : ''}
        </button>
      )}
      <button
        type='button'
        data-testid='career-comp-tab-cwc'
        onClick={() => setCompSubTab('cwc')}
        className={`flex-1 py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer border ${
          compSubTab === 'cwc'
            ? 'bg-[#0c2d3b] text-cyan-100 border-amber-400/60 shadow-sm'
            : 'text-cyan-200 border-cyan-500/20 hover:bg-cyan-500/10'
        }`}
      >
        <Trophy size={12} className='text-amber-300' /> Mundial Clubes
      </button>
    </div>

    {compSubTab === 'calendar' && (
      <Panel className='p-2.5 sm:p-3 shortland:p-2 space-y-2.5 shortland:space-y-1.5'>
        <div className='flex items-center justify-between gap-2'>
          <div className='min-w-0'>
            <p className={`text-[9.5px] font-black uppercase tracking-widest leading-tight break-words ${isNationalCareer ? 'text-cyan-300' : 'text-amber-400'}`}>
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
                { key: 'COPA', label: 'Copa Nac.', count: matchCounts.ncMatches || 0, color: 'bg-teal-950/60 text-teal-300 border-teal-500/30' },
                { key: 'CHAMPIONS', label: 'Champions', count: matchCounts.clMatches || 0, color: 'bg-blue-950/60 text-blue-300 border-blue-500/30' },
                ...((isUelQualified || (matchCounts.uelMatches || 0) > 0) ? [{ key: 'EUROPA', label: 'Europa League', count: matchCounts.uelMatches || 0, color: 'bg-amber-950/60 text-amber-300 border-amber-500/30' }] : []),
                ...((isUeclQualified || (matchCounts.ueclMatches || 0) > 0) ? [{ key: 'CONFERENCE', label: 'Conference', count: matchCounts.ueclMatches || 0, color: 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30' }] : []),
                { key: 'VICTORIA', label: 'Victorias', count: matchCounts.wins, color: 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30' },
                { key: 'EMPATE', label: 'Empates', count: matchCounts.draws, color: 'bg-slate-900/80 text-slate-300 border-slate-700/50' },
                { key: 'DERROTA', label: 'Derrotas', count: matchCounts.losses, color: 'bg-red-950/60 text-red-300 border-red-500/30' },
                { key: 'PENDIENTE', label: 'Pendientes', count: matchCounts.pending, color: 'bg-sky-950/60 text-sky-300 border-sky-500/30' }
              ]
          ).map(f => (
            <button
              key={f.key}
              onClick={() => setCalendarFilter(f.key)}
              className={`px-2 py-1 rounded-sm text-[9.5px] font-black uppercase tracking-wider shrink-0 border flex items-center gap-1 transition-all active:scale-95 cursor-pointer ${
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
              <span className={`px-1 rounded-xs text-[9px] font-black ${calendarFilter === f.key ? 'bg-black/40 text-amber-200' : 'bg-black/40 text-slate-200'}`}>
                {f.count}
              </span>
            </button>
          ))}
        </div>

        {/* BARRA RÁPIDA: ÚLTIMOS JUGADOS Y SALTO A POSICIÓN ACTUAL */}
        {(calendarAnchor.recentPlayed.length > 0 || calendarAnchor.nextPendingKey) && (
          <div className='bg-[#041109]/85 rounded-sm px-2 py-1.5 border border-emerald-400/20 flex flex-wrap items-center justify-between gap-1.5'>
            <div className='flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0 flex-1'>
              <span className='text-[9px] font-black uppercase tracking-wider text-slate-300 shrink-0 mr-0.5'>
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
                    className={`px-1.5 py-0.5 rounded-xs border text-[9px] font-black uppercase tabular-nums shrink-0 flex items-center gap-1 cursor-pointer hover:brightness-110 transition-all ${rColor}`}
                    title={`${rp.rival?.name || 'Rival'} (${rp.scoreText || ''})`}
                  >
                    <span>{rp.isWorldCup ? (rp.shortLabel || 'WC') : rp.isNationalCup ? 'Copa' : rp.isChampions ? 'UCL' : rp.isEuropaLeague ? 'UEL' : (rp.isConferenceLeague || rp.isUecl) ? 'UECL' : `J${rp.matchday}`}</span>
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
                  className='px-2 py-0.5 rounded-xs bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 text-[9px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors'
                >
                  <Navigation size={10} />
                  <span>Por donde voy</span>
                </button>
              )}
              {calendarAnchor.nextPendingKey && calendarAnchor.nextPendingKey !== calendarAnchor.anchorKey && (
                <button
                  type='button'
                  onClick={() => scrollCalendarToKey(calendarAnchor.nextPendingKey)}
                  className='px-2 py-0.5 rounded-xs bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-[9px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors'
                >
                  <Clock size={10} />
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
          className='max-h-[68dvh] land:max-h-[62dvh] shortland:max-h-[58dvh] overflow-y-auto overscroll-y-contain custom-scrollbar pr-1 space-y-3'
        >
          {filteredCalendarMonths.map(month => {
            const filteredItems = month.filteredItems;

            return (
              <div key={month.monthName} className='space-y-2'>
                <div className='flex items-center gap-2 px-0.5'>
                  <span className='w-1.5 h-1.5 rounded-full bg-amber-400' />
                  <h4 className='text-[10.5px] font-black uppercase italic tracking-widest text-slate-200'>
                    {month.monthName}
                  </h4>
                  <div className='h-px flex-grow bg-white/10' />
                  <span className='text-[9px] font-bold uppercase text-slate-300'>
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
                            <p className='text-[9px] font-black uppercase tracking-wider text-slate-300'>
                              Semana {item.weekNum}
                            </p>
                            <p className='text-[10px] font-black uppercase italic leading-tight break-words'>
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
                    const isUECL = !!(item.isConferenceLeague || item.isUecl);
                    const isWC = !!item.isWorldCup;
                    const isNC = !!item.isNationalCup;
                    const isContinental = isUCL || isUEL || isUECL;
                    const isSpecialTournament = isContinental || isWC || isNC;
                    const isEliminated = isSpecialTournament && item.isEliminated;
                    const isProbable = isSpecialTournament && item.isProbable && !item.played && !item.isNcBye;

                    if (isNC && item.isNcBye) {
                      return (
                        <div
                          key={itemKey}
                          ref={(el) => { calendarItemRefs.current[itemKey] = el; }}
                          data-calendar-item-key={itemKey}
                          className='rounded-sm p-2 border border-teal-400/35 bg-gradient-to-br from-teal-950/35 to-[#041109] space-y-1'
                        >
                          <div className='flex items-center justify-between gap-1'>
                            <span className='text-[9px] font-black uppercase tracking-wider flex items-center gap-1 text-teal-300'>
                              <Trophy size={10} className='text-teal-300 shrink-0' />
                              Sem. {item.weekNum} · {item.shortLabel || 'Copa Nacional'}
                            </span>
                            <span className='text-[9px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-teal-500/20 text-teal-200 border border-teal-400/35'>
                              Exento
                            </span>
                          </div>
                          <div>
                            <p className='text-[9px] font-bold text-slate-300 uppercase'>Copa Nacional · Clasificación directa</p>
                            <h5 className='text-[10.5px] font-black italic text-teal-100'>
                              Exento en 1ª Ronda → 1/16 de Final (Sem. 12)
                            </h5>
                          </div>
                        </div>
                      );
                    }

                    if (isEliminated) {
                      return (
                        <div
                          key={itemKey}
                          ref={(el) => { calendarItemRefs.current[itemKey] = el; }}
                          data-calendar-item-key={itemKey}
                          className='rounded-sm p-2 border border-red-500/25 bg-[#041109]/80 space-y-1 opacity-85'
                        >
                          <div className='flex items-center justify-between'>
                            <span className='text-[9px] font-black uppercase tracking-wider flex items-center gap-1 text-slate-300'>
                              {isWC ? <Globe size={10} className='text-slate-400' /> : isUECL ? <Globe size={10} className='text-slate-400' /> : isUEL ? <Flame size={10} className='text-slate-400' /> : <Trophy size={10} className='text-slate-400' />}
                              {isWC || isNC ? `Sem. ${item.weekNum} · ${item.shortLabel}` : (item.shortLabel || (isUECL ? 'Conference League' : isUEL ? 'Europa League' : 'Champions League'))}
                            </span>
                            <span className='text-[9px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-red-500/15 text-red-300 border border-red-500/25'>
                              Eliminado
                            </span>
                          </div>
                          <div className='flex items-center justify-between gap-2'>
                            <div>
                              <p className='text-[9px] font-bold text-slate-400 uppercase'>
                                {isWC ? 'Fase Mundialista' : isNC ? 'Copa Nacional' : 'Semana Continental'}
                              </p>
                              <h5 className='text-[10.5px] font-bold italic text-slate-300'>
                                {item.eliminatedPhase ? `Eliminado en ${item.eliminatedPhase}` : 'Sin participación'}
                              </h5>
                            </div>
                            <span className='text-[9px] font-bold text-slate-400 uppercase bg-black/40 px-1.5 py-0.5 rounded-xs border border-white/10'>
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
                              : isNC
                                ? 'border-teal-500/25 bg-gradient-to-br from-teal-950/20 to-[#041109]'
                                : isUECL
                                  ? 'border-emerald-500/25 bg-gradient-to-br from-emerald-950/20 to-[#041109]'
                                  : isUEL
                                    ? 'border-amber-500/25 bg-gradient-to-br from-amber-950/20 to-[#041109]'
                                    : 'border-blue-500/25 bg-gradient-to-br from-blue-950/20 to-[#041109]'
                          }`}
                        >
                          <div className='flex items-center justify-between'>
                            <span className={`text-[9px] font-black uppercase tracking-wider flex items-center gap-1 ${isWC ? 'text-cyan-300' : isNC ? 'text-teal-300' : isUECL ? 'text-emerald-300' : isUEL ? 'text-amber-300' : 'text-blue-300'}`}>
                              {isWC ? <Globe size={10} className='text-cyan-400' /> : isNC ? <Trophy size={10} className='text-teal-300' /> : isUECL ? <Globe size={10} className='text-emerald-400' /> : isUEL ? <Flame size={10} className='text-amber-400' /> : <Trophy size={10} className='text-yellow-400' />}
                              {isWC || isNC ? `Sem. ${item.weekNum} · ${item.shortLabel}` : (item.shortLabel || (isUECL ? 'Conference League' : isUEL ? 'Europa League' : 'Champions League'))}
                            </span>
                            <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-xs border ${
                              isWC
                                ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/25'
                                : isNC
                                  ? 'bg-teal-500/10 text-teal-300 border-teal-500/25'
                                  : isUECL
                                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                                    : isUEL
                                      ? 'bg-amber-500/10 text-amber-300 border-amber-500/25'
                                      : 'bg-blue-500/10 text-blue-300 border-blue-500/25'
                            }`}>
                              Fecha Probable
                            </span>
                          </div>
                          <div className='flex items-center justify-between gap-2'>
                            <div>
                              <p className='text-[9px] font-bold text-slate-300 uppercase'>
                                {isWC ? 'Ronda Mundialista' : isNC ? 'Ronda Copera' : 'Ronda Continental'}
                              </p>
                              <h5 className='text-[10.5px] font-bold italic text-slate-200'>
                                Sujeto a Clasificación
                              </h5>
                            </div>
                            <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-xs border ${
                              isWC
                                ? 'text-cyan-300 bg-cyan-500/10 border-cyan-500/25'
                                : isNC
                                  ? 'text-teal-300 bg-teal-500/10 border-teal-500/25'
                                  : isUECL
                                    ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25'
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
                            : isNC
                              ? item.played
                                ? isW
                                  ? 'bg-gradient-to-br from-teal-950/40 via-emerald-950/30 to-[#041109] border-emerald-500/40'
                                  : isD
                                  ? 'bg-gradient-to-br from-teal-950/40 to-[#041109] border-slate-700/50'
                                  : 'bg-gradient-to-br from-teal-950/40 via-red-950/30 to-[#041109] border-red-500/40'
                                : 'bg-gradient-to-br from-teal-950/40 to-[#041109] border-teal-500/35'
                            : isUCL
                              ? item.played
                                ? isW
                                  ? 'bg-gradient-to-br from-blue-950/40 via-emerald-950/30 to-[#041109] border-emerald-500/40'
                                  : isD
                                  ? 'bg-gradient-to-br from-blue-950/40 to-[#041109] border-slate-700/50'
                                  : 'bg-gradient-to-br from-blue-950/40 via-red-950/30 to-[#041109] border-red-500/40'
                                : 'bg-gradient-to-br from-blue-950/40 to-[#041109] border-blue-500/30'
                              : isUECL
                                ? item.played
                                  ? isW
                                    ? 'bg-gradient-to-br from-emerald-950/45 via-teal-950/30 to-[#041109] border-emerald-500/45'
                                    : isD
                                    ? 'bg-gradient-to-br from-emerald-950/35 to-[#041109] border-slate-700/50'
                                    : 'bg-gradient-to-br from-emerald-950/35 via-red-950/30 to-[#041109] border-red-500/40'
                                  : 'bg-gradient-to-br from-emerald-950/40 to-[#041109] border-emerald-500/35'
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
                          <span className={`text-[9px] font-black uppercase tracking-wider flex items-center gap-1 min-w-0 leading-tight break-words ${isWC ? 'text-cyan-300' : isNC ? 'text-teal-300' : isUCL ? 'text-blue-300' : isUECL ? 'text-emerald-300' : isUEL ? 'text-amber-300' : 'text-slate-300'}`}>
                            {isWC ? (
                              <>
                                <Globe size={10} className='text-cyan-400 shrink-0' />
                                <span className='leading-tight break-words'>Sem. {item.weekNum} · {item.shortLabel || 'Mundial'}</span>
                              </>
                            ) : isNC ? (
                              <>
                                <Trophy size={10} className='text-teal-300 shrink-0' />
                                <span className='leading-tight break-words'>Sem. {item.weekNum} · {item.shortLabel || 'Copa Nacional'}</span>
                              </>
                            ) : isUCL ? (
                              <>
                                <Trophy size={10} className='text-yellow-400 shrink-0' />
                                <span className='leading-tight break-words'>{item.shortLabel || 'Champions League'}</span>
                              </>
                            ) : isUECL ? (
                              <>
                                <Globe size={10} className='text-emerald-400 shrink-0' />
                                <span className='leading-tight break-words'>{item.shortLabel || 'Conference League'}</span>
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
                              <span className='text-[8.5px] font-black uppercase px-1 py-0.5 rounded-xs bg-sky-500/25 text-sky-200 border border-sky-400/45'>
                                Último
                              </span>
                            )}
                            {isNextPendingItem && (
                              <span className='text-[8.5px] font-black uppercase px-1 py-0.5 rounded-xs bg-amber-500/25 text-amber-200 border border-amber-400/50'>
                                Actual
                              </span>
                            )}
                            <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-xs ${
                              isWC
                                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                                : isNC
                                  ? 'bg-teal-500/20 text-teal-200 border border-teal-400/40'
                                  : isUCL
                                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                                    : isUECL
                                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                      : isUEL
                                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                        : item.isHome
                                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                          : 'bg-slate-800 text-slate-300 border border-white/10'
                            }`}>
                              {isWC ? 'Mundial' : isNC ? (item.isHome ? 'Copa · Casa' : 'Copa · Fuera') : isContinental ? 'Continental' : item.isHome ? 'Casa' : 'Fuera'}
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
                              <p className='text-[9px] font-bold text-slate-300 uppercase'>
                                {isWC ? 'Selección Rival' : isNC ? 'Rival Copa Nacional' : isUCL ? 'Rival Champions' : isUECL ? 'Rival Conference' : isUEL ? 'Rival Europa League' : 'vs Rival'}
                              </p>
                              <h5 className='text-[11px] font-black uppercase italic text-white leading-tight break-words'>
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
                                <span className={`w-5 h-5 rounded-xs flex items-center justify-center text-[9.5px] font-black shrink-0 ${
                                  isW || (isD && item.tieQualified === true)
                                    ? 'bg-emerald-500 text-slate-950 font-black'
                                    : isD && item.tieQualified === false
                                    ? 'bg-red-600 text-white'
                                    : isD
                                    ? 'bg-slate-700 text-slate-200'
                                    : 'bg-red-600 text-white'
                                }`}>
                                  {item.result}
                                </span>
                              </div>
                            ) : (
                              <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-xs ${
                                isWC
                                  ? 'bg-cyan-900/60 text-cyan-300 border border-cyan-500/30'
                                  : isNC
                                    ? 'bg-teal-900/60 text-teal-200 border border-teal-500/35'
                                    : isUCL
                                      ? 'bg-blue-900/60 text-blue-300 border border-blue-500/30'
                                      : 'bg-slate-800/80 text-sky-300 border border-sky-500/25'
                              }`}>
                                Por disputar
                              </span>
                            )}
                          </div>
                        </div>

                        {item.played && item.tieNote && (
                          <div className={`text-[9px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded-xs border tabular-nums text-center ${
                            item.tieQualified === true
                              ? 'bg-emerald-500/15 text-emerald-200 border-emerald-400/35'
                              : item.tieQualified === false
                                ? 'bg-rose-500/15 text-rose-200 border-rose-400/35'
                                : 'bg-white/5 text-slate-200 border-white/15'
                          }`}>
                            {item.tieNote}
                          </div>
                        )}

                        {item.played && (
                          <div className='pt-1 border-t border-white/5 flex items-center justify-between text-[9.5px] font-bold'>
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

    {compSubTab === 'nc' && !isNationalCareer && (
      <div className='space-y-2.5'>
        {(ncComp || ncInfo) && (
          <Panel className='p-2.5 sm:p-3 border-teal-500/40 bg-gradient-to-br from-teal-950/35 via-[#06180d]/95 to-emerald-950/35 space-y-2.5'>
            <div className='flex items-center justify-between gap-2 flex-wrap'>
              <div className='flex items-center gap-2 min-w-0'>
                <div className='w-8 h-8 rounded-sm bg-teal-500/20 text-teal-300 border border-teal-400/40 flex items-center justify-center shrink-0'>
                  <Trophy size={16} />
                </div>
                <div className='min-w-0'>
                  <p className='text-[9px] font-black uppercase tracking-widest text-teal-300'>
                    Copa Nacional · {ncComp?.country || ncInfo?.country || 'Torneo del K.O.'}
                  </p>
                  <h3 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>
                    {ncComp?.name || ncInfo?.compName || 'Copa Nacional'}
                  </h3>
                </div>
              </div>
              <div className='flex items-center gap-1.5 shrink-0'>
                <span className='px-2 py-0.5 rounded-sm bg-teal-500/15 border border-teal-400/35 text-teal-200 text-[9px] font-black uppercase'>
                  {ncPhaseLabel(ncComp?.phase || ncInfo?.phase)}
                </span>
                {onOpenNc && (
                  <button
                    type='button'
                    onClick={onOpenNc}
                    className='px-2 py-1 rounded-sm bg-slate-800/80 hover:bg-slate-700 text-teal-200 border border-teal-400/35 text-[9px] font-black uppercase tracking-wider active:scale-95 transition-all cursor-pointer'
                  >
                    Ver Hub Copa →
                  </button>
                )}
              </div>
            </div>

            {ncInfo?.champion ? (
              <div className='p-2.5 rounded-md bg-gradient-to-r from-amber-500/20 via-teal-500/15 to-amber-500/20 border border-amber-400/45 text-center space-y-1'>
                <p className='text-[10.5px] font-black uppercase italic text-amber-300'>
                  🏆 ¡Campeón de {ncComp?.name || 'Copa Nacional'}!
                </p>
                <p className='text-[9.5px] font-bold text-slate-200'>
                  {team?.name} levantó el trofeo copero esta temporada.
                </p>
              </div>
            ) : ncInfo?.hasByeThisRound ? (
              <div className='p-2.5 rounded-md bg-teal-950/55 border border-teal-400/35 flex items-center justify-between gap-2'>
                <div className='min-w-0'>
                  <p className='text-[10px] font-black uppercase italic text-teal-200'>
                    Exento en {ncPhaseLabel(ncInfo.phase)}
                  </p>
                  <p className='text-[9px] font-bold text-slate-300'>
                    Tu club debutará directamente en {ncPhaseLabel(ncInfo.exemptUntilPhase || 'Dieciseisavos')}.
                  </p>
                </div>
                <span className='px-2 py-0.5 rounded-sm bg-teal-500/20 text-teal-200 border border-teal-400/40 text-[9px] font-black uppercase shrink-0'>
                  {ncInfo.exemptUntilPhase === 'Octavos' ? 'Sem. 19' : ncInfo.exemptUntilPhase === 'PrimeraRonda' ? 'Sem. 6' : 'Sem. 12'}
                </span>
              </div>
            ) : ncInfo?.alive && ncInfo?.roundMatch ? (
              <div className='bg-black/40 rounded-md p-2.5 border border-teal-500/30 space-y-2'>
                <div className='flex items-center justify-between gap-2 text-[9px] font-black uppercase tracking-wider text-teal-300'>
                  <span>Tu Eliminatoria · {ncPhaseLabel(ncInfo.phase)}</span>
                  <span className='text-slate-300'>
                    {isNcDate ? `Fecha Activa · Sem. ${careerCurrentWeek}` : nextNcWeek ? `Próxima Cita · Sem. ${nextNcWeek}` : 'Partido Único'}
                  </span>
                </div>
                <div className='flex items-center justify-between gap-2'>
                  <div className='flex items-center gap-1.5 min-w-0 flex-1'>
                    <Shield color1={team?.color1} color2={team?.color2} initial={team?.name} size='xs' isFlag={team?.isFlag} />
                    <div className='min-w-0'>
                      <p className='text-[10.5px] font-black uppercase italic text-white leading-tight break-words'>{team?.name}</p>
                      <p className='text-[8.5px] font-bold text-teal-300 uppercase'>{ncInfo.isHome ? 'Local' : 'Visitante'}</p>
                    </div>
                  </div>
                  <span className='text-[10px] font-black italic text-teal-200 px-1.5 py-0.5 bg-teal-950/70 rounded-sm border border-teal-400/30 shrink-0'>VS</span>
                  <div className='flex items-center justify-end gap-1.5 min-w-0 flex-1 text-right'>
                    <div className='min-w-0'>
                      <p className='text-[10.5px] font-black uppercase italic text-slate-100 leading-tight break-words'>{ncInfo.rivalTeam?.name || 'Rival Copa'}</p>
                      <p className='text-[8.5px] font-bold text-slate-300 uppercase'>
                        {ncInfo.isHome ? 'Visitante' : 'Local'}{ncInfo.rivalTeam?.originDiv ? ` · ${ncInfo.rivalTeam.originDiv}ª Div` : ''}
                      </p>
                    </div>
                    <Shield color1={ncInfo.rivalTeam?.color1} color2={ncInfo.rivalTeam?.color2} initial={ncInfo.rivalTeam?.name} size='xs' isFlag={ncInfo.rivalTeam?.isFlag} />
                  </div>
                </div>
                {isNcDate && (onPlayNcMatch || onSimulateNcMatch) && (
                  <div className='grid grid-cols-2 gap-1.5 pt-1 border-t border-white/10'>
                    {onPlayNcMatch && (
                      <button
                        type='button'
                        onClick={onPlayNcMatch}
                        className='cn-primary-cta py-1.5 rounded-sm text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer'
                      >
                        Jugar Copa
                      </button>
                    )}
                    {onSimulateNcMatch && (
                      <button
                        type='button'
                        data-sfx='action'
                        onClick={onSimulateNcMatch}
                        className='bg-slate-800 hover:bg-slate-700 text-teal-200 border border-teal-400/35 py-1.5 rounded-sm text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer'
                      >
                        Simular Copa
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className='p-2 rounded-md bg-black/35 border border-white/10 flex items-center justify-between gap-2'>
                <span className='text-[9px] font-bold text-slate-300'>
                  {ncInfo?.eliminated ? `Participación concluida en ${ncInfo.eliminatedPhase || 'Copa Nacional'}.` : 'Sin cruce activo en esta ronda.'}
                </span>
                <span className='text-[9px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-rose-500/15 text-rose-300 border border-rose-500/30 shrink-0'>
                  {ncInfo?.runnerUp ? 'Subcampeón' : 'Eliminado'}
                </span>
              </div>
            )}
          </Panel>
        )}

        <Panel className='p-2.5 sm:p-3 space-y-2.5'>
          <div className='flex items-center justify-between gap-2 flex-wrap'>
            <div>
              <p className='text-[9px] font-black uppercase tracking-widest text-teal-300'>Todas las Ligas (Incl. Misceláneas)</p>
              <h4 className='text-xs font-black uppercase italic text-white'>Cuadro de Copas Nacionales</h4>
            </div>
            {activeNcCfg && (
              <span className='text-[9px] font-black uppercase px-2 py-0.5 rounded-sm bg-teal-500/15 text-teal-200 border border-teal-400/35'>
                {activeNcCfg.country} · {ncTeamsList.length} clubes
              </span>
            )}
          </div>

          <div className='grid grid-cols-2 sm:grid-cols-4 gap-1'>
            {NATIONAL_CUP_LIST.map((cfg) => {
              const isSelected = cfg.id === selectedNcBrowserId;
              const isMyCup = cfg.id === ncId;
              return (
                <button
                  key={cfg.id}
                  type='button'
                  onClick={() => setSelectedNcBrowserId(cfg.id)}
                  className={`px-2 py-1.5 rounded-sm border text-left transition-all active:scale-95 cursor-pointer ${
                    isSelected
                      ? 'bg-[#072924] border-teal-400/55 text-teal-100 shadow-sm'
                      : 'bg-black/35 border-white/10 text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <div className='flex items-center justify-between gap-1'>
                    <span className='text-[8.5px] font-black uppercase text-teal-300'>{cfg.tag}</span>
                    {isMyCup && (
                      <span className='text-[8px] font-black uppercase px-1 rounded-xs bg-amber-500/20 text-amber-300 border border-amber-400/35'>Tuya</span>
                    )}
                  </div>
                  <p className='text-[9.5px] font-black uppercase italic break-words leading-tight mt-0.5'>{cfg.shortName}</p>
                </button>
              );
            })}
          </div>

          <div className='flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5'>
            {getNationalCupActivePhases(selectedNcBrowserId).map((phaseKey) => {
              const matchesArr = Array.isArray(browsedNcComp?.bracket?.[phaseKey]) ? browsedNcComp.bracket[phaseKey] : [];
              const active = selectedNcPhase === phaseKey;
              return (
                <button
                  key={phaseKey}
                  type='button'
                  onClick={() => setSelectedNcPhase(phaseKey)}
                  className={`px-2 py-1 rounded-sm text-[9px] font-black uppercase tracking-wider shrink-0 border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#072924] text-teal-100 border-teal-400/50'
                      : 'bg-black/35 text-slate-300 border-white/10 hover:bg-white/5'
                  }`}
                >
                  {ncPhaseLabel(phaseKey)} ({matchesArr.length})
                </button>
              );
            })}
          </div>

          {((selectedNcPhase === 'RondaPreliminar' && ncPrelimByeIds.length > 0) ||
            (selectedNcPhase === 'PrimeraRonda' && (ncByeIds.length > 0 || ncOctavosByeIds.length > 0)) ||
            (selectedNcPhase === 'Dieciseisavos' && ncOctavosByeIds.length > 0)) && (() => {
            const byeList =
              selectedNcPhase === 'RondaPreliminar'
                ? ncPrelimByeIds
                : selectedNcPhase === 'Dieciseisavos'
                  ? ncOctavosByeIds
                  : (ncOctavosByeIds.length > 0 ? ncOctavosByeIds : ncByeIds);
            const byeLabel =
              selectedNcPhase === 'RondaPreliminar'
                ? `Exentos en Ronda Preliminar (${byeList.length})`
                : ncOctavosByeIds.length > 0
                  ? `Exentos directos a Octavos (${byeList.length})`
                  : `Exentos directos a Dieciseisavos (${byeList.length})`;
            return (
              <div className='bg-teal-950/35 border border-teal-500/25 rounded-sm p-2 space-y-1'>
                <p className='text-[9px] font-black uppercase tracking-wider text-teal-300'>
                  {byeLabel}
                </p>
                <div className='flex flex-wrap gap-1'>
                  {byeList.map((bId) => {
                    const bt = ncTeamsList.find(t => t.id === bId);
                    if (!bt) return null;
                    const isMine = team?.name && bt.name === team.name;
                    return (
                      <span
                        key={bId}
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs border text-[9px] font-black uppercase ${
                          isMine
                            ? 'bg-amber-500/20 text-amber-200 border-amber-400/45'
                            : 'bg-black/40 text-slate-200 border-white/10'
                        }`}
                      >
                        <Shield color1={bt.color1} color2={bt.color2} initial={bt.name} size='xs' />
                        <span>{bt.name}</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {ncPhaseMatches.length > 0 ? (
            <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[42dvh] overflow-y-auto custom-scrollbar pr-0.5'>
              {ncPhaseMatches.map((m: any, mIdx: number) => {
                const h = ncTeamsList.find(t => t.id === m.hId);
                const a = ncTeamsList.find(t => t.id === m.aId);
                const hasScore = m.sh !== null && m.sh !== undefined && m.sa !== null && m.sa !== undefined;
                const wId = hasScore ? resolveKnockoutMatchWinnerId(m, false) : null;
                const hMine = Boolean(team?.name && h?.name === team.name);
                const aMine = Boolean(team?.name && a?.name === team.name);
                return (
                  <div
                    key={m.id || mIdx}
                    className={`rounded-sm p-2 border space-y-1 ${
                      hMine || aMine
                        ? 'bg-teal-950/45 border-amber-400/45'
                        : 'bg-black/35 border-white/10'
                    }`}
                  >
                    <div className='flex items-center justify-between gap-2 text-[9.5px]'>
                      <div className='flex items-center gap-1.5 min-w-0 flex-1'>
                        <Shield color1={h?.color1} color2={h?.color2} initial={h?.name || '?'} size='xs' />
                        <span className={`break-words leading-tight font-black uppercase italic ${hMine ? 'text-amber-300' : wId === m.hId ? 'text-[#22c55e]' : 'text-white'}`}>
                          {h?.name || 'Por definir'}
                        </span>
                        {h?.originDiv && <span className='text-[8.5px] font-bold text-[#89938d] shrink-0'>{h.originDiv}ª</span>}
                      </div>
                      <span className='font-black tabular-nums text-white px-1.5 py-0.5 rounded bg-[#0b1511] border border-white/10 shrink-0'>
                        {hasScore ? `${m.sh}-${m.sa}` : 'vs'}
                      </span>
                      <div className='flex items-center justify-end gap-1.5 min-w-0 flex-1 text-right'>
                        {a?.originDiv && <span className='text-[8.5px] font-bold text-[#89938d] shrink-0'>{a.originDiv}ª</span>}
                        <span className={`break-words leading-tight font-black uppercase italic ${aMine ? 'text-amber-300' : wId === m.aId ? 'text-[#22c55e]' : 'text-white'}`}>
                          {a?.name || 'Por definir'}
                        </span>
                        <Shield color1={a?.color1} color2={a?.color2} initial={a?.name || '?'} size='xs' />
                      </div>
                    </div>
                    {hasScore && m.penH !== null && m.penH !== undefined && (
                      <p className='text-[8.5px] font-black text-center text-teal-300 uppercase'>
                        Penaltis: {m.penH} - {m.penA}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className='p-3 rounded-sm bg-black/30 border border-white/10 text-center text-[9px] font-bold text-slate-400'>
              Cruces pendientes de definir en esta ronda.
            </div>
          )}
        </Panel>
      </div>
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
        compId='C3'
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

    {compSubTab === 'uecl' && isUeclQualified && (
      <CareerUELHub
        compId='C4'
        career={career}
        team={team}
        uelComp={ueclComp}
        uelInfo={ueclInfo}
        clComp={clComp}
        onOpenNewSeason={isGlobalSeasonOver ? onNewSeason : undefined}
        onBackToCareer={onBackToMain}
        onOpenDrill={onOpenDrillModal}
        onOpenTraining={onOpenTrainingModal}
        onSetTactic={onSetTactic}
        isEuropaDate={isConferenceDate}
        currentWeek={careerCurrentWeek}
        nextUelWeek={nextUeclWeek}
        ui={ui}
      />
    )}

    {compSubTab === 'cwc' && (
      <CareerClubWorldCupSection
        allComps={allComps}
        seasonNumber={seasonNumber || career?.season || 1}
        currentWeek={careerCurrentWeek}
        isGlobalSeasonOver={isGlobalSeasonOver}
        onOpenRestOfWorld={onOpenRestOfWorld}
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
              <p className='text-[9.5px] font-black uppercase tracking-widest text-cyan-400'>
                Copa del Mundo · {wcInfo?.phaseLabel || 'Fase de Grupos'}
              </p>
              <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-0.5'>
                {wcGroup?.name || 'Tu Grupo'} y Cuadro Final
              </h3>
            </div>
            <div className='flex items-center gap-1.5 shrink-0'>
              {onOpenWcHistory && (
                <button
                  type='button'
                  onClick={onOpenWcHistory}
                  className='px-2 py-0.5 rounded-sm bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-[8.5px] font-black uppercase flex items-center gap-1 cursor-pointer active:scale-95 transition-all'
                >
                  <Trophy size={10} className='text-amber-300' /> Palmarés
                </button>
              )}
              <span className='px-2 py-0.5 rounded-sm bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 text-[9px] font-black uppercase'>
                32 Selecciones
              </span>
            </div>
          </div>

          {wcGroupStandings.length > 0 && (
            <div className='bg-[#05140b] rounded-md border border-emerald-400/20 overflow-hidden'>
              <div className='grid grid-cols-[24px_1fr_28px_28px_28px_28px_36px_34px] gap-1 px-2 py-1.5 bg-[#092214] border-b border-emerald-400/20 text-[9.5px] font-black uppercase text-slate-300'>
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
                    <span className={`text-[10px] font-black tabular-nums ${rank <= 2 ? 'text-emerald-400' : 'text-slate-400'}`}>{rank}</span>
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
                    <p className='text-[9.5px] font-black uppercase tracking-wider text-cyan-300'>{g.name}</p>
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
};
