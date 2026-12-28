import React, { useEffect, useRef, useState } from 'react';
import {
  Pause, RotateCcw, FastForward, Trophy, Shield as ShieldIcon, Settings,
  ChevronLeft, ChevronRight, Dices, FolderOpen, History, ArrowRight, Globe, Sparkles,
  Swords, Calendar, BarChart3, Users, Shuffle
} from 'lucide-react';
import {
  divTotalRounds, leaguePendingAt, leagueProgressLabel, generateLeagueSchedule
} from '@/lib/leagueEngine';
import { getAutoFillData, getDefaultComps } from '@/lib/knockoutEngine';
import { getNextWorldCupSeason, isWorldCupSeason, getCompetitionWeekStatus } from '@/lib/seasonCalendar';
import {
  formatCupPhaseLabel, isCupTournamentFinished, isGlobalSeasonComplete, isWorldCupActive
} from '@/lib/seasonSync';
import { buildInlineRoundResultView } from '@/lib/customTournament';
import {
  getSwissStandingsMeta,
  isSwissCustomComp,
  isSwissTwoLeggedRound
} from '@/lib/swissEngine';
import { getLeagueZoneMeta, getLeagueZoneLegend } from '@/lib/careerStandingsView';
import { Shield, PenaltyDots } from './ui/GameUI';
import { LiveDice3D } from './ui/LiveDice3D';
import {
  FmFinishFlagIcon, FmGoalkeeperSaveIcon, FmMatchBallIcon, FmMatchLogIcon,
  FmPenaltyTargetIcon, FmPressIcon, FmTrophyLaurelIcon, stripLeadingLogEmoji
} from './ui/FmIcons';
import { MusicTriggerButton } from './MusicPlayer';
import { CompetitionLogo } from './CompetitionLogo';
import { CompetitionSubModals } from './CompetitionSubModals';

export interface CompetitionScreenProps {
  activeComp: any;
  activeCompId: string;
  setActiveCompId: (id: any) => void;
  compIsLeague: boolean;
  compIsDiv2: boolean;
  viewDiv?: 1 | 2 | 3;
  compCurrentTeams: any[];
  compSortedTeams: any[];
  compWinner: any;
  resolvedCareerCompTeamId: any;
  comps: Record<string, any>;
  setComps: React.Dispatch<React.SetStateAction<Record<string, any>>>;
  seasonState: any;
  globalMatchday: number;
  pendingLeagueIds: string[];
  allLeaguesFinished: boolean;
  championsFinished: boolean;
  uelFinished: boolean;
  compView: string;
  setCompView: (v: string) => void;
  setView: (v: string) => void;
  setViewDiv: (d: 1 | 2 | 3) => void;
  gameMode: 'technical' | 'worldcup' | 'custom';
  career: any;
  setCareer: React.Dispatch<React.SetStateAction<any>>;
  careerTeam: any;
  matchState: any;
  setMatchState: (ms: any) => void;
  rolling: boolean;
  handleRoll: () => void;
  processMatchday: () => void;
  cancelActiveMatch: () => void;
  startMatch: (homeId: any, awayId: any, divOrIsDiv2?: boolean | 1 | 2 | 3) => void;
  simulateLeagueToGlobal: (compId?: string) => void;
  processCupRound: (override?: any) => void;
  cupAutoSim: boolean;
  setCupAutoSim: React.Dispatch<React.SetStateAction<boolean>>;
  updateActiveComp: (draft: any) => void;
  handleOpenWelcome: () => void;
  setIsSeasonCalendarOpen: (open: boolean) => void;
  openChampionModal: (divOverride?: number) => void;
  closeChampionModal: () => void;
  handlePromotionAndNewSeason: () => void;
  startNewGlobalSeason: (origin?: string) => void;
  handleTotalReset: (compId?: string) => void;
  eliminatedModal: { compId: string; phase: string; isRepesca?: boolean; userTeam?: any } | null;
  setEliminatedModal: (val: any) => void;
  resetConfirmModal: boolean;
  setResetConfirmModal: (open: boolean) => void;
  showChampionsHistory: boolean;
  setShowChampionsHistory: (open: boolean) => void;
  showNewsModal: boolean;
  setShowNewsModal: (open: boolean) => void;
  standingsView: 'current' | 'previous';
  setStandingsView: (v: 'current' | 'previous') => void;
  bracketRoundFilter: string;
  setBracketRoundFilter: (rk: string) => void;
  championModalDiv: 1 | 2 | 3;
  setChampionModalDiv: (d: 1 | 2 | 3) => void;
  championModalTab: 'stats' | 'results' | 'promotions' | 'bracket';
  setChampionModalTab: (tab: 'stats' | 'results' | 'promotions' | 'bracket') => void;
  championModalBracketFilter: string;
  setChampionModalBracketFilter: (rk: string) => void;
  archive: any[];
  sortStandings: (teams: any[]) => any[];
  clubBank?: any;
  onSaveClubBank?: (next: any) => void;
}

export const CompetitionScreen: React.FC<CompetitionScreenProps> = ({
  activeComp,
  activeCompId,
  setActiveCompId,
  compIsLeague,
  compIsDiv2,
  viewDiv,
  compCurrentTeams,
  compSortedTeams,
  compWinner,
  resolvedCareerCompTeamId,
  comps,
  setComps,
  seasonState,
  globalMatchday,
  pendingLeagueIds,
  allLeaguesFinished,
  championsFinished,
  uelFinished,
  compView,
  setCompView,
  setView,
  setViewDiv,
  gameMode,
  career,
  setCareer,
  careerTeam,
  matchState,
  setMatchState,
  rolling,
  handleRoll,
  processMatchday,
  cancelActiveMatch,
  startMatch,
  simulateLeagueToGlobal,
  processCupRound,
  cupAutoSim,
  setCupAutoSim,
  updateActiveComp,
  handleOpenWelcome,
  setIsSeasonCalendarOpen,
  openChampionModal,
  closeChampionModal,
  handlePromotionAndNewSeason,
  startNewGlobalSeason,
  handleTotalReset,
  eliminatedModal,
  setEliminatedModal,
  resetConfirmModal,
  setResetConfirmModal,
  showChampionsHistory,
  setShowChampionsHistory,
  showNewsModal,
  setShowNewsModal,
  standingsView,
  setStandingsView,
  bracketRoundFilter,
  setBracketRoundFilter,
  championModalDiv,
  setChampionModalDiv,
  championModalTab,
  setChampionModalTab,
  championModalBracketFilter,
  setChampionModalBracketFilter,
  archive,
  sortStandings,
  clubBank,
  onSaveClubBank
}) => {
  const [inlineHistoryOffset, setInlineHistoryOffset] = useState(0);
  const hookIsCustom = Boolean(activeComp?.isCustomTournament || activeCompId === 'CUSTOM');
  const hookDiv: 1 | 2 | 3 = compIsLeague && !hookIsCustom ? (viewDiv ?? (compIsDiv2 ? 2 : 1)) : 1;
  const hookHistory = hookDiv === 3 ? (activeComp?.history3 || []) : hookDiv === 2 ? (activeComp?.history2 || []) : (activeComp?.history || []);
  const hookMatchday = hookDiv === 3 ? (activeComp?.matchday3 || 0) : hookDiv === 2 ? (activeComp?.matchday2 || 0) : (activeComp?.matchday || 0);
  const hookHistoryLen = Array.isArray(hookHistory) ? hookHistory.length : 0;
  const hookHistoryHeadDay = hookHistoryLen > 0 ? String(hookHistory[0]?.day ?? '') : '';

  const standingsListRef = useRef<HTMLDivElement | null>(null);
  const groupsScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setInlineHistoryOffset(0);
  }, [activeCompId, hookDiv, hookMatchday, hookHistoryLen, hookHistoryHeadDay]);

  useEffect(() => {
    if (standingsListRef.current) {
      standingsListRef.current.scrollTop = 0;
      standingsListRef.current.scrollLeft = 0;
    }
    if (groupsScrollRef.current) {
      groupsScrollRef.current.scrollTop = 0;
      groupsScrollRef.current.scrollLeft = 0;
    }
  }, [activeCompId, hookDiv, compView, activeComp?.phase]);

  if (!activeComp) {
    return (
      <div className='flex-grow flex flex-col items-center justify-center text-center p-4'>
        <div className='w-14 h-14 bg-[#06180d]/58 rounded-md flex items-center justify-center mb-3 border border-white/10 shadow-lg'>
          <Trophy size={28} className='text-slate-400' />
        </div>
        <h2 className='text-sm sm:text-base font-black italic uppercase mb-1 text-white'>Competición no disponible</h2>
        <p className='text-[9.5px] font-bold text-slate-300 uppercase tracking-wider mb-4'>Vuelve al menú principal para seleccionar una competición.</p>
        <button data-sfx='back' onClick={() => (gameMode === 'worldcup' || gameMode === 'custom' ? handleOpenWelcome() : setView('hub'))} className='w-full max-w-xs bg-[#06180d]/58 hover:bg-slate-800/80 border border-white/15 text-slate-100 py-2 rounded-sm text-[10px] font-black uppercase italic tracking-widest active:scale-95 transition-transform cursor-pointer'>
          {gameMode === 'worldcup' || gameMode === 'custom' ? 'Volver al Menú Inicial' : 'Volver al Inicio'}
        </button>
      </div>
    );
  }

  const currentWeek = seasonState?.currentWeek || 1;
  const isLeague = compIsLeague;
  const isCustomTournament = Boolean(activeComp?.isCustomTournament || activeCompId === 'CUSTOM');
  const hasDiv3 = !isCustomTournament && isLeague && Array.isArray(activeComp?.teams3) && activeComp.teams3.length > 0;
  const currentDiv: 1 | 2 | 3 = isLeague && !isCustomTournament ? (viewDiv ?? (compIsDiv2 ? 2 : 1)) : 1;
  const isDiv2 = currentDiv === 2;

  const currentTeams = compCurrentTeams;
  const currentMatchday = currentDiv === 3 ? (activeComp.matchday3 || 0) : currentDiv === 2 ? (activeComp.matchday2 || 0) : (activeComp.matchday || 0);
  const currentHistory = currentDiv === 3 ? (activeComp.history3 || []) : currentDiv === 2 ? (activeComp.history2 || []) : (activeComp.history || []);
  const currentShowWinner = currentDiv === 3 ? activeComp.showWinner3 : currentDiv === 2 ? activeComp.showWinner2 : activeComp.showWinner;

  const sortedTeams = compSortedTeams;

  const currentUserTeamId = resolvedCareerCompTeamId ?? (
    currentDiv === 3
      ? (activeComp.userTeamId3 || activeComp.teams3?.[0]?.id)
      : currentDiv === 2
        ? (activeComp.userTeamId2 || activeComp.teams2?.[0]?.id)
        : activeComp.userTeamId
  );
  const userTeam = (currentTeams && currentTeams.length > 0) ? (currentTeams.find(t => t.id === currentUserTeamId) || (career.active ? null : currentTeams[0])) : null;

  const winner = compWinner;
  const cupTournamentEnded = !isLeague && isCupTournamentFinished(activeComp);
  const cupChampionTeam = cupTournamentEnded ? winner : null;

  if (!currentTeams || currentTeams.length === 0) {
    const isWorldCupLoad = activeCompId === 'C2' || Boolean(activeComp?.isWorldCup);
    const seasonNow = seasonState?.season || 1;
    const isDormantWcOffYear = isWorldCupLoad && gameMode !== 'worldcup' && (Boolean(activeComp?.inactiveForSeason) || !isWorldCupSeason(seasonNow));
    const nextWcSeason = getNextWorldCupSeason(seasonNow);
    return (
      <div className='flex-1 min-h-0 flex items-center justify-center p-2.5 sm:p-4 shortland:p-2 overflow-hidden'>
        <div
          role='dialog'
          aria-label={activeComp?.name || 'Cargar competición'}
          className='w-full max-w-md bg-[#06180d]/76 sim-modal-shell border border-emerald-400/35 rounded-md shadow-[0_24px_70px_rgba(0,0,0,0.85)] overflow-hidden relative sim-view-enter'
        >
          <div className={`h-1 w-full bg-gradient-to-r from-transparent ${isWorldCupLoad ? 'via-cyan-400' : 'via-amber-400'} to-transparent`} />

          <div className='flex items-center justify-between gap-2 px-3 py-2 shortland:px-2.5 shortland:py-1.5 bg-[#092815]/68 border-b border-emerald-400/20'>
            <div className='flex items-center gap-2 min-w-0'>
              <button
                type='button'
                data-sfx='back'
                onClick={() => (gameMode === 'worldcup' || gameMode === 'custom' ? handleOpenWelcome() : setView('hub'))}
                aria-label={gameMode === 'worldcup' || gameMode === 'custom' ? 'Volver al Menú Inicial' : 'Volver al Inicio'}
                className='p-1.5 bg-[#041109]/90 hover:bg-slate-800 rounded-sm text-amber-300 hover:text-white active:scale-95 transition-all border border-amber-400/35 shrink-0 cursor-pointer'
              >
                <ChevronLeft size={14} />
              </button>
              <div className='min-w-0'>
                <h2 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>
                  {activeComp?.name}
                </h2>
                <p className='text-[8.5px] font-bold uppercase tracking-wider text-emerald-300/90 leading-tight break-words mt-0.5'>
                  {isDormantWcOffYear
                    ? `Cada 4 temp. · Próx. T.${nextWcSeason}`
                    : isWorldCupLoad
                    ? 'Edición Oficial · Sin Sorteo'
                    : 'Configuración'}
                </p>
              </div>
            </div>
            <span className={`shrink-0 px-2 py-0.5 rounded-sm text-[8.5px] font-black uppercase tracking-wider border ${
              isDormantWcOffYear
                ? 'bg-slate-800/90 text-slate-300 border-white/15'
                : isWorldCupLoad
                ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                : 'bg-amber-500/20 text-amber-200 border-amber-400/40'
            }`}>
              {isDormantWcOffYear ? `T.${nextWcSeason}` : isWorldCupLoad ? '32 Sel.' : 'Oficial'}
            </span>
          </div>

          <div className='p-3 sm:p-4 shortland:p-2.5 space-y-2.5 shortland:space-y-2'>
            <div className='flex items-center gap-3 bg-[#041109]/85 border border-emerald-400/20 rounded-sm p-2.5 shortland:p-2'>
              <div className='w-11 h-11 shortland:w-9 shortland:h-9 rounded-sm bg-white border border-slate-200/90 p-1 flex items-center justify-center shrink-0 shadow-sm'>
                {activeCompId ? (
                  <CompetitionLogo compId={activeCompId} size={30} showBackground={false} />
                ) : (
                  <Trophy size={22} className='text-slate-800' />
                )}
              </div>
              <div className='min-w-0 flex-1'>
                <p className='text-[11px] sm:text-xs font-black uppercase italic text-white leading-tight break-words'>
                  {isDormantWcOffYear
                    ? `Próximo Mundial: Temp. ${nextWcSeason}`
                    : isWorldCupLoad
                    ? 'Copa del Mundo'
                    : 'Participantes Oficiales'}
                </p>
                <p className='text-[9.5px] font-bold text-slate-300 leading-snug mt-0.5'>
                  {isDormantWcOffYear
                    ? `Se disputa cada 4 temporadas (T.4, T.8, T.12...). Actual: Temp. ${seasonNow}.`
                    : isWorldCupLoad
                    ? '32 selecciones oficiales en 8 grupos (A–H).'
                    : activeCompId === 'C3' || activeCompId === 'C4'
                    ? '24 clubes en Fase de Liga (6 jornadas) + Play-offs 5º–12º.'
                    : activeCompId === 'C1'
                    ? '36 clubes en Fase de Liga (8 jornadas) + Play-offs 9º–24º.'
                    : 'Sorteo automático con clubes oficiales.'}
                </p>
              </div>
            </div>

            <div className='grid grid-cols-3 gap-1.5'>
              <div className='bg-black/45 border border-white/10 rounded-sm px-2 py-1.5 shortland:py-1 text-center'>
                <p className='text-xs font-black italic text-white tabular-nums leading-none'>
                  {isWorldCupLoad ? '32' : activeCompId === 'C1' ? '36' : activeCompId === 'C3' || activeCompId === 'C4' ? '24' : '32'}
                </p>
                <p className='text-[7.5px] font-bold uppercase tracking-wider text-slate-400 mt-1'>
                  {isWorldCupLoad ? 'Selecciones' : 'Clubes'}
                </p>
              </div>
              <div className='bg-black/45 border border-white/10 rounded-sm px-2 py-1.5 shortland:py-1 text-center'>
                <p className='text-xs font-black italic text-cyan-300 tabular-nums leading-none'>
                  {isDormantWcOffYear ? `T.${nextWcSeason}` : isWorldCupLoad ? '8' : activeCompId === 'C3' || activeCompId === 'C4' ? '6 J.' : activeCompId === 'C1' ? '8 J.' : '8'}
                </p>
                <p className='text-[7.5px] font-bold uppercase tracking-wider text-slate-400 mt-1'>
                  {isDormantWcOffYear ? 'Próx. Sede' : isWorldCupLoad ? 'Grupos A–H' : activeCompId === 'C1' || activeCompId === 'C3' || activeCompId === 'C4' ? 'Fase Liga' : 'Grupos'}
                </p>
              </div>
              <div className='bg-black/45 border border-white/10 rounded-sm px-2 py-1.5 shortland:py-1 text-center'>
                <p className='text-xs font-black italic text-amber-300 leading-none'>
                  {isWorldCupLoad ? 'FIFA' : 'UEFA'}
                </p>
                <p className='text-[7.5px] font-bold uppercase tracking-wider text-slate-400 mt-1'>
                  {isDormantWcOffYear ? 'Cada 4 Temp.' : 'Sorteo Auto'}
                </p>
              </div>
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 land:grid-cols-2 gap-1.5 pt-0.5'>
              <button
                type='button'
                data-sfx='back'
                onClick={() => (gameMode === 'worldcup' || gameMode === 'custom' ? handleOpenWelcome() : setView('hub'))}
                className='order-2 sm:order-1 land:order-1 bg-slate-900/90 hover:bg-slate-800 border border-white/15 text-slate-200 py-2.5 shortland:py-2 px-3 rounded-sm text-[10.5px] font-black uppercase italic tracking-wider transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer'
              >
                <ChevronLeft size={14} className='shrink-0' /> {gameMode === 'worldcup' || gameMode === 'custom' ? 'Menú Inicial' : 'Volver al Inicio'}
              </button>
              {isDormantWcOffYear ? (
                <button
                  type='button'
                  onClick={() => setIsSeasonCalendarOpen(true)}
                  className='order-1 sm:order-2 land:order-2 bg-[#0a1f36]/90 hover:bg-[#102d4d] text-blue-100 border border-blue-400/40 py-2.5 shortland:py-2 px-3 rounded-sm text-[10.5px] font-black uppercase italic tracking-wider shadow-lg transition-all active:scale-95 flex justify-center items-center gap-1.5 cursor-pointer'
                >
                  <Calendar size={14} className='shrink-0 text-blue-300' /> Ver Calendario
                </button>
              ) : !isLeague && (
                <button
                  type='button'
                  onClick={() => {
                    updateActiveComp({ ...getAutoFillData(activeCompId, comps || getDefaultComps()), inactiveForSeason: false });
                  }}
                  className='order-1 sm:order-2 land:order-2 cn-primary-cta py-2.5 shortland:py-2 px-3 rounded-sm text-[10.5px] font-black uppercase italic tracking-wider shadow-lg transition-all active:scale-95 flex justify-center items-center gap-1.5 cursor-pointer'
                >
                  <Shuffle size={14} className='shrink-0' /> Cargar Equipos Oficiales
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const getGroupMatch = () => {
    if (!currentTeams || currentTeams.length === 0) return null;
    const safeUserId = userTeam?.id;
    const safeCompTeams = Array.isArray(activeComp.teams) ? activeComp.teams : [];
    if (isLeague) {
      const round = generateLeagueSchedule(currentTeams)[currentMatchday] || [];
      return (safeUserId != null ? round.find(m => m.homeId === safeUserId || m.awayId === safeUserId) : null) || round[0] || null;
    }

    if (activeComp.phase === 'swiss' && Array.isArray(activeComp.swissSchedule)) {
      const round = activeComp.swissSchedule[activeComp.matchday] || [];
      return (safeUserId != null ? round.find((m: any) => m.homeId === safeUserId || m.awayId === safeUserId) : null) || round[0] || null;
    }

    if (activeComp.phase === 'groups' && Array.isArray(activeComp.groups)) {
      const isWC = activeCompId === 'C2' && !isCustomTournament;
      const maxGroupMd = Number(activeComp.groupMatchdays) || (isWC ? 3 : 6);
      const twoLeggedGroups = maxGroupMd > 3;
      const group = safeUserId != null
        ? activeComp.groups.find((g: any) => Array.isArray(g?.teamIds) && g.teamIds.includes(safeUserId))
        : null;
      if (group) {
        const round = generateLeagueSchedule(safeCompTeams.filter((t: any) => Array.isArray(group.teamIds) && group.teamIds.includes(t.id)), twoLeggedGroups)[activeComp.matchday % maxGroupMd] || [];
        return round.find(m => m.homeId === safeUserId || m.awayId === safeUserId) || round[0] || null;
      }
      for (const g of activeComp.groups) {
        if (!Array.isArray(g?.teamIds)) continue;
        const m = (generateLeagueSchedule(safeCompTeams.filter((t: any) => g.teamIds.includes(t.id)), twoLeggedGroups)[activeComp.matchday % maxGroupMd] || [])[0];
        if (m) return m;
      }
    } else if (activeComp.bracket) {
      const phaseRaw = activeComp.bracket[activeComp.phase];
      const matchArray = (Array.isArray(phaseRaw) ? phaseRaw : [phaseRaw]).filter(Boolean);
      const isTwoLegged =
        activeCompId === 'C1' ||
        activeCompId === 'C3' ||
        activeCompId === 'C4' ||
        isSwissTwoLeggedRound(activeComp, activeComp.phase);
      const isVuelta = isTwoLegged && activeComp.matchday % 2 !== 0 && activeComp.phase !== 'Final' && activeComp.phase !== 'TercerPuesto';
      const userMatch = safeUserId != null
        ? matchArray.find((m: any) => m && (m.hId === safeUserId || m.aId === safeUserId))
        : null;
      if (userMatch) return (isVuelta && userMatch.sh2 === null) || (!isVuelta && userMatch.sh === null) ? userMatch : null;
      return matchArray.find((m: any) => m && (isVuelta ? m.sh2 === null : m.sh === null)) || null;
    }
    return null;
  };

  const currentMatch: any = getGroupMatch();
  let homeId = currentMatch?.homeId || currentMatch?.hId;
  let awayId = currentMatch?.awayId || currentMatch?.aId;

  const isActiveTwoLegged =
    activeCompId === 'C1' ||
    activeCompId === 'C3' ||
    activeCompId === 'C4' ||
    isSwissTwoLeggedRound(activeComp, activeComp.phase);
  if (
    isActiveTwoLegged &&
    activeComp.matchday % 2 !== 0 &&
    activeComp.phase !== 'Final' &&
    activeComp.phase !== 'TercerPuesto' &&
    activeComp.phase !== 'groups' &&
    activeComp.phase !== 'swiss' &&
    currentMatch?.hId
  ) {
    const temp = homeId; homeId = awayId; awayId = temp;
  }

  const homeTeam = currentTeams.find(t => t.id === homeId);
  const awayTeam = currentTeams.find(t => t.id === awayId);

  const isMax1 = isLeague && activeComp.teams && activeComp.matchday >= generateLeagueSchedule(activeComp.teams).length;
  const isMax2 = isLeague && activeComp.teams2 && activeComp.matchday2 >= generateLeagueSchedule(activeComp.teams2).length;
  const isMax3 = isLeague && Array.isArray(activeComp.teams3) && activeComp.teams3.length > 0 && (activeComp.matchday3 || 0) >= generateLeagueSchedule(activeComp.teams3).length;
  const readyForPromotion = isLeague && (isMax1 || isMax2 || isMax3);
  const seasonReadyForNewSeason = isGlobalSeasonComplete({
    currentWeek,
    comps,
    allLeaguesFinished,
    gameMode
  }) || (allLeaguesFinished && championsFinished && uelFinished && !isWorldCupActive(comps?.['C2']));
  const leagueTotal = isLeague ? divTotalRounds(currentTeams) : 0;
  const leagueDivDone = isLeague && leagueTotal > 0 && currentMatchday >= leagueTotal;
  const compWeekStatus = getCompetitionWeekStatus(activeComp, currentWeek, currentDiv, comps, {
    seasonNumber: seasonState?.season || 1,
    ignoreCalendarSchedule: (gameMode === 'worldcup' && activeCompId === 'C2') || isCustomTournament
  });
  const leaguePendingNow = isLeague && (isCustomTournament ? !leagueDivDone : (leaguePendingAt(activeComp, globalMatchday) && compWeekStatus.canPlayOrSimulate));

  if (compView === 'playing') {
    if (!matchState) return null;
    return (
      <div className='h-full min-h-0 flex flex-col px-2 sm:px-3 py-1.5 shortland:py-1 gap-1.5 shortland:gap-1 overflow-hidden'>
        <div className='flex justify-between items-center shrink-0'>
          <button
            data-sfx='back'
            onClick={cancelActiveMatch}
            aria-label='Atrás'
            className='min-h-[32px] px-2.5 py-1 bg-[#082012]/65 hover:bg-slate-800/80 border border-amber-400/35 rounded-md text-amber-200 hover:text-white active:scale-95 transition-colors duration-150 flex items-center gap-1 text-[10px] font-black uppercase italic tracking-wider'
          >
            <ChevronLeft size={14} />
            <span>Atrás</span>
          </button>
          <div className='flex items-center gap-2 min-w-0'>
            <div className='px-2 py-0.5 bg-red-900/65 rounded-sm text-[9px] font-black uppercase italic border border-red-500/40 text-red-200 shadow-sm shrink-0'>En Vivo</div>
            <span className='text-[9.5px] font-black uppercase italic text-slate-200 tracking-wider leading-tight break-words'>
              {activeComp.phase === 'Final'
                ? '🏆 Gran Final'
                : activeComp.phase === 'TercerPuesto'
                  ? '🥉 3º Puesto'
                  : isLeague || activeComp.phase === 'groups' || activeComp.phase === 'swiss'
                    ? `📅 Jornada ${currentMatchday + 1}`
                    : `⚔️ ${isSwissCustomComp(activeComp) && activeComp.phase === 'Dieciseisavos' ? 'Play-offs (1/16)' : activeComp.phase}${isActiveTwoLegged ? (activeComp.matchday % 2 === 0 ? ' — Ida' : ' — Vuelta') : ''}`}
            </span>
          </div>
          <div className='w-14 shrink-0' />
        </div>

        {/* MARCADOR HORIZONTAL COMPACTO */}
        <div className='cn-stadium-panel rounded-lg px-2.5 sm:px-4 py-1.5 shortland:py-1 shortland:px-2 border border-emerald-400/25 relative shadow-xl shrink-0'>
          {matchState.aggregate && (
            <div className='absolute -top-2 left-1/2 -translate-x-1/2 bg-blue-600/95 px-2.5 py-0.5 rounded-sm border border-blue-400 shadow z-10'>
              <span className='text-[8.5px] font-black uppercase italic text-white tracking-wider whitespace-nowrap'>Global: {matchState.aggregate.sh + matchState.scoreH} - {matchState.aggregate.sa + matchState.scoreA}</span>
            </div>
          )}
          <div className='flex items-center justify-between gap-2'>
            <div className='flex-1 flex items-center gap-2 min-w-0'>
              <Shield color1={matchState.home?.color1} color2={matchState.home?.color2} initial={matchState.home?.name} size='sm' isFlag={matchState.home?.isFlag} />
              <div className='min-w-0'>
                {matchState.phase === 'penalties' && <PenaltyDots history={matchState.penalties?.historyH} />}
                <p className='text-xs sm:text-sm font-black uppercase italic leading-tight break-words text-white'>{matchState.home?.name}</p>
                <p className='text-[8.5px] font-bold text-slate-300 bg-black/45 inline-block px-1.5 rounded-sm'>{(matchState.home?.att ?? 3) + '/' + (matchState.home?.opp ?? 3) + '/' + (matchState.home?.def ?? 3)}</p>
              </div>
            </div>

            <div className='px-2 sm:px-3 flex flex-col items-center shrink-0'>
              <div className='text-2xl sm:text-3xl shortland:text-xl font-black italic tracking-tight flex gap-2 tabular-nums text-white leading-none'><span>{matchState.scoreH}</span><span className='text-slate-400'>-</span><span>{matchState.scoreA}</span></div>
              {!matchState.finished && matchState.phase !== 'penalties' && <div className='text-[8.5px] font-black text-amber-300 uppercase italic mt-0.5 bg-black/45 px-2 py-0.5 rounded-sm'>{matchState.oppH} vs {matchState.oppA} tiros</div>}
              {matchState.phase === 'penalties' && (
                <div className='mt-0.5 flex flex-col items-center'>
                  <span className='text-[8.5px] font-black text-rose-400 uppercase italic inline-flex items-center gap-1'>
                    <FmPenaltyTargetIcon size={10} className='text-rose-400' />
                    Penaltis ({matchState.penalties.scoreH}-{matchState.penalties.scoreA})
                  </span>
                  <div className='text-[8px] font-bold text-slate-200 uppercase bg-black/50 px-1.5 rounded-sm inline-flex items-center gap-1'>
                    {matchState.penalties.phase === 'att' ? (
                      <>
                        <FmMatchBallIcon size={10} className='text-emerald-400' />
                        <span>Disparo</span>
                      </>
                    ) : (
                      <>
                        <FmGoalkeeperSaveIcon size={10} className='text-amber-300' />
                        <span>Portero</span>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className='flex-1 flex items-center justify-end gap-2 min-w-0 text-right'>
              <div className='min-w-0'>
                {matchState.phase === 'penalties' && <PenaltyDots history={matchState.penalties?.historyA} />}
                <p className='text-xs sm:text-sm font-black uppercase italic leading-tight break-words text-white'>{matchState.away?.name}</p>
                <p className='text-[8.5px] font-bold text-slate-300 bg-black/45 inline-block px-1.5 rounded-sm'>{(matchState.away?.att ?? 3) + '/' + (matchState.away?.opp ?? 3) + '/' + (matchState.away?.def ?? 3)}</p>
              </div>
              <Shield color1={matchState.away?.color1} color2={matchState.away?.color2} initial={matchState.away?.name} size='sm' isFlag={matchState.away?.isFlag} />
            </div>
          </div>
        </div>

        {/* CAMPO + DADO (IZQ) Y CRÓNICA EN VIVO (DER) */}
        <div className='flex-1 min-h-0 flex flex-col land:grid land:grid-cols-12 land:grid-rows-[minmax(0,1fr)] gap-1.5 overflow-hidden'>
          <div className='flex-1 min-h-[150px] land:h-full land:col-span-7 bg-[#166534]/38 rounded-lg border border-emerald-300/30 relative overflow-hidden flex flex-col items-center justify-center shadow-[inset_0_0_28px_rgba(0,0,0,0.65)] land:min-h-0 p-2.5 shortland:p-1.5'>
            <div className='absolute top-1/2 left-0 w-full h-[2px] bg-white/25 -translate-y-1/2'></div>
            <div className='absolute top-1/2 left-1/2 w-24 h-24 sm:w-32 sm:h-32 border-[2px] border-white/25 rounded-full -translate-x-1/2 -translate-y-1/2'></div>
            <div className='absolute top-1/2 left-1/2 w-2 h-2 bg-white/25 rounded-full -translate-x-1/2 -translate-y-1/2'></div>

            {!matchState.finished ? (
              <div className='z-10 flex flex-col items-center gap-2 shortland:gap-1.5'>
                <LiveDice3D
                  value={matchState.lastDie}
                  rolling={rolling}
                  rollSeq={matchState.rollSeq || 0}
                  latestLog={matchState.logs?.[0]}
                />
                <button data-sfx='action' data-running={rolling ? 'true' : undefined} onClick={handleRoll} disabled={rolling} className='cn-primary-cta px-6 sm:px-8 shortland:px-5 py-2 shortland:py-1.5 rounded-md text-xs font-black uppercase italic tracking-widest shadow-[0_10px_20px_rgba(0,0,0,0.45)] active:scale-90 transition-transform duration-150 disabled:opacity-50 cursor-pointer'>{rolling ? 'Lanzando...' : 'Lanzar Dado'}</button>
              </div>
            ) : (
              <div className='z-10 text-center p-3.5 shortland:p-2.5 bg-[#04140a]/72 rounded-lg border border-emerald-400/35 max-w-xs w-full shadow-2xl'>
                <FmFinishFlagIcon size={28} className='text-emerald-300 mx-auto mb-1 drop-shadow-[0_0_10px_rgba(16,185,129,0.5)]' />
                <h3 className='text-sm font-black uppercase italic mb-2 text-white'>¡Fin del Partido!</h3>
                <button onClick={processMatchday} className='w-full cn-primary-cta py-2 rounded-md text-xs font-black uppercase italic tracking-widest active:scale-95 transition-transform duration-150 shadow-md'>Finalizar</button>
              </div>
            )}
          </div>

          <div className='shrink-0 h-[135px] land:h-full land:col-span-5 cn-stadium-panel rounded-lg p-2.5 shortland:p-2 flex flex-col shadow-lg land:min-h-0 overflow-hidden'>
            <p className='text-[9px] font-black uppercase tracking-widest text-amber-300 mb-1 pb-1 border-b border-white/10 shrink-0'>Crónica del Partido</p>
            <div className='space-y-1.5 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar pr-1 flex-1 min-h-0'>
              {matchState.logs.map((log: string, i: number) => (
                <div key={i} className={'text-[10px] font-semibold italic flex gap-2 leading-snug ' + (i === 0 ? 'text-white font-bold' : 'text-slate-300')}>
                  <FmMatchLogIcon log={log} size={12} className='mt-0.5 shrink-0' />
                  <p>{stripLeadingLogEmoji(log)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className='h-full min-h-0 flex flex-col px-2 sm:px-3 py-1.5 sm:py-2 gap-1.5 sm:gap-2 overflow-hidden relative'>
      {/* HEADER RESPONSIVE: 2 filas limpias en móvil vertical, 1 fila panorámica en horizontal/tablet/escritorio */}
      <header className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2 cn-stadium-panel px-2.5 py-2 sm:py-1.5 shortland:px-2 shortland:py-1 rounded-lg shrink-0'>
        <div className='flex items-center justify-between gap-2 min-w-0 flex-1'>
          <div className='flex items-center gap-2 min-w-0 flex-1'>
            <button
              type='button'
              data-sfx='back'
              onClick={() => {
                setCupAutoSim(false);
                if (gameMode === 'worldcup' || gameMode === 'custom') {
                  handleOpenWelcome();
                } else {
                  setView('hub');
                }
              }}
              aria-label={gameMode === 'worldcup' || gameMode === 'custom' ? 'Volver al menú inicial' : 'Volver al menú principal'}
              className='p-1.5 bg-[#0b1511] hover:bg-[#1d2924] rounded-md text-amber-300 hover:text-white border border-amber-400/35 active:scale-95 transition-all shrink-0 cursor-pointer'
              title={gameMode === 'worldcup' || gameMode === 'custom' ? 'Volver al Menú Inicial' : 'Volver al Menú Principal'}
            ><ChevronLeft size={15} /></button>
            {activeCompId && (
              <div
                className='w-8 h-8 rounded-md bg-white border border-slate-200/90 shadow-md p-0.5 flex items-center justify-center shrink-0'
                title={activeComp?.name || 'Competición'}
                aria-label={activeComp?.name || 'Competición'}
              >
                <CompetitionLogo compId={activeCompId} size={24} showBackground={false} />
              </div>
            )}
            <div className='min-w-0 flex-1'>
              <h2 className='text-xs sm:text-sm font-black italic uppercase text-white leading-tight [overflow-wrap:normal]'>{activeComp?.name}</h2>
              <span className='text-[9.5px] sm:text-[10px] font-bold text-[#22c55e] uppercase tracking-wide block leading-tight'>
                {isCustomTournament
                  ? (isLeague
                      ? `Edición ${activeComp?.season || 1} · ${leagueDivDone ? 'Liga Finalizada' : `Jornada ${Math.min(currentMatchday + 1, leagueTotal || 1)}/${leagueTotal}`}`
                      : `Edición ${activeComp?.season || 1} · ${cupTournamentEnded ? 'Torneo Finalizado' : formatCupPhaseLabel(activeComp.phase)}`)
                  : isLeague
                    ? `T.${seasonState.season} · J.${globalMatchday} · ${currentDiv}ª Div`
                    : gameMode === 'worldcup' && activeCompId === 'C2'
                      ? `Edición ${Math.max(1, seasonState.season || 1, activeComp?.season || 1)} · ${cupTournamentEnded ? 'Torneo Finalizado' : formatCupPhaseLabel(activeComp.phase)}`
                      : (cupTournamentEnded ? 'Torneo Finalizado' : formatCupPhaseLabel(activeComp.phase))}
              </span>
            </div>
          </div>

          {/* Utilidades compactas alineadas a la derecha en la fila superior en móvil */}
          <div className='flex sm:hidden items-center gap-1 shrink-0'>
            <MusicTriggerButton compact />
            <button
              type='button'
              onClick={() => setShowChampionsHistory(true)}
              aria-label='Palmarés e Historial'
              className='flex items-center justify-center p-1.5 bg-amber-400/15 text-amber-300 rounded-md border border-amber-300/35 active:scale-95 transition-all shrink-0 cursor-pointer'
              title='Palmarés e Historial'
            >
              <FmTrophyLaurelIcon size={14} className='text-amber-300' />
            </button>
            <button
              type='button'
              onClick={handleOpenWelcome}
              aria-label='Ranuras de guardado'
              className='p-1.5 bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/35 rounded-md border border-cyan-400/35 active:scale-95 shrink-0 cursor-pointer'
              title='Ranuras de guardado (Auto-guardado activo)'
            >
              <FolderOpen size={14}/>
            </button>
          </div>
        </div>

        {/* Selector de división (fila dedicada ancho completo en móvil; inline en horizontal/tablet/escritorio) */}
        <div className='flex items-center gap-1.5 shrink-0'>
          {isLeague && !isCustomTournament && (
            <div className={`grid ${hasDiv3 ? 'grid-cols-3' : 'grid-cols-2'} sm:flex w-full sm:w-auto bg-[#0b1511] p-0.5 rounded-md border border-white/12 sm:mr-0.5 gap-0.5`}>
              <button
                type='button'
                onClick={() => setViewDiv(1)}
                className={`px-2 py-1 text-[10px] font-black uppercase italic rounded-sm transition-all border cursor-pointer whitespace-nowrap text-center ${currentDiv === 1 ? 'bg-[#064e3b] text-white border-[#22c55e]/60 shadow-sm' : 'text-[#c6d0ca] hover:text-white border-transparent'}`}
              >1ª Div</button>
              <button
                type='button'
                onClick={() => setViewDiv(2)}
                className={`px-2 py-1 text-[10px] font-black uppercase italic rounded-sm transition-all border cursor-pointer whitespace-nowrap text-center ${currentDiv === 2 ? 'bg-[#08262e] text-cyan-200 border-cyan-400/50 shadow-sm' : 'text-[#c6d0ca] hover:text-white border-transparent'}`}
              >2ª Div</button>
              {hasDiv3 && (
                <button
                  type='button'
                  onClick={() => setViewDiv(3)}
                  className={`px-2 py-1 text-[10px] font-black uppercase italic rounded-sm transition-all border cursor-pointer whitespace-nowrap text-center ${currentDiv === 3 ? 'bg-[#261a08] text-amber-200 border-amber-400/50 shadow-sm' : 'text-[#c6d0ca] hover:text-white border-transparent'}`}
                >3ª Div</button>
              )}
            </div>
          )}
          <div className='hidden sm:flex items-center gap-1.5 shrink-0'>
            <MusicTriggerButton compact />
            <button
              type='button'
              onClick={() => setShowChampionsHistory(true)}
              className='flex items-center gap-1 px-2 py-1.5 bg-amber-400/15 text-amber-300 rounded-md border border-amber-300/35 text-[10px] font-black uppercase tracking-wider active:scale-95 transition-all shadow shrink-0 cursor-pointer whitespace-nowrap'
              title='Palmarés e Historial'
            >
              <FmTrophyLaurelIcon size={14} className='text-amber-300' /> <span className='hidden md:inline'>Palmarés</span>
            </button>
            <button
              type='button'
              onClick={handleOpenWelcome}
              aria-label='Ranuras de guardado'
              className='p-1.5 bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/35 rounded-md border border-cyan-400/35 active:scale-95 shrink-0 cursor-pointer'
              title='Ranuras de guardado (Auto-guardado activo)'
            >
              <FolderOpen size={14}/>
            </button>
          </div>
        </div>
      </header>

      {/* WORKSPACE FTS / FM FIJO: RAIL LATERAL IZQUIERDO EN HORIZONTAL (land:) + DOCK INFERIOR EN VERTICAL */}
      <div className='flex-1 min-h-0 flex flex-col land:flex-row gap-1.5 overflow-hidden'>

        {/* RAIL DE NAVEGACIÓN LATERAL FTS */}
        <nav className='order-last land:order-first land:w-[132px] shortland:w-[108px] lg:w-[152px] shrink-0 land:h-full land:min-h-0 land:overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar cn-stadium-panel p-1 sm:p-1.5 shortland:p-1 rounded-lg'>
          <div className={`grid ${activeComp.type !== 'league' ? 'grid-cols-7' : 'grid-cols-6'} land:grid-cols-1 gap-1`}>
            <button type='button' onClick={() => setCompView('stats')} className='flex land:flex-row flex-col items-center land:justify-start justify-center gap-0.5 land:gap-2 px-1 land:px-2.5 shortland:px-1.5 py-1.5 shortland:py-1 rounded-md bg-[#0b1511]/85 hover:bg-[#1d2924] border border-white/10 hover:border-[#22c55e]/50 text-white transition-colors duration-150 active:scale-95 cursor-pointer'>
              <BarChart3 size={13} className='text-amber-400 shrink-0' />
              <span className='text-[9.5px] land:text-[10.5px] shortland:text-[9.5px] font-bold uppercase tracking-wide whitespace-nowrap'>Tabla</span>
            </button>
            <button type='button' onClick={() => setCompView('calendar')} className='flex land:flex-row flex-col items-center land:justify-start justify-center gap-0.5 land:gap-2 px-1 land:px-2.5 shortland:px-1.5 py-1.5 shortland:py-1 rounded-md bg-[#0b1511]/85 hover:bg-[#1d2924] border border-white/10 hover:border-[#22c55e]/50 text-white transition-colors duration-150 active:scale-95 cursor-pointer'>
              <Calendar size={13} className='text-blue-400 shrink-0' />
              <span className='text-[9.5px] land:text-[10.5px] shortland:text-[9.5px] font-bold uppercase tracking-wide whitespace-nowrap'>Fechas</span>
            </button>
            <button type='button' onClick={() => setCompView('results')} className='flex land:flex-row flex-col items-center land:justify-start justify-center gap-0.5 land:gap-2 px-1 land:px-2.5 shortland:px-1.5 py-1.5 shortland:py-1 rounded-md bg-[#0b1511]/85 hover:bg-[#1d2924] border border-white/10 hover:border-[#22c55e]/50 text-white transition-colors duration-150 active:scale-95 cursor-pointer'>
              <History size={13} className='text-yellow-400 shrink-0' />
              <span className='text-[9.5px] land:text-[10.5px] shortland:text-[9.5px] font-bold uppercase tracking-wide whitespace-nowrap'>Result.</span>
            </button>
            {activeComp.type !== 'league' && (
              <button type='button' onClick={() => setCompView('bracket')} className='flex land:flex-row flex-col items-center land:justify-start justify-center gap-0.5 land:gap-2 px-1 land:px-2.5 shortland:px-1.5 py-1.5 shortland:py-1 rounded-md bg-[#0b1511]/85 hover:bg-[#1d2924] border border-white/10 hover:border-[#22c55e]/50 text-white transition-colors duration-150 active:scale-95 cursor-pointer'>
                <Swords size={13} className='text-purple-400 shrink-0' />
                <span className='text-[9.5px] land:text-[10.5px] shortland:text-[9.5px] font-bold uppercase tracking-wide whitespace-nowrap'>Llaves</span>
              </button>
            )}
            <button type='button' onClick={() => setCompView('teamSelect')} className='flex land:flex-row flex-col items-center land:justify-start justify-center gap-0.5 land:gap-2 px-1 land:px-2.5 shortland:px-1.5 py-1.5 shortland:py-1 rounded-md bg-[#0b1511]/85 hover:bg-[#1d2924] border border-white/10 hover:border-[#22c55e]/50 text-white transition-colors duration-150 active:scale-95 cursor-pointer'>
              <Users size={13} className='text-cyan-400 shrink-0' />
              <span className='text-[9.5px] land:text-[10.5px] shortland:text-[9.5px] font-bold uppercase tracking-wide whitespace-nowrap'>Club</span>
            </button>
            <button type='button' onClick={() => setShowNewsModal(true)} className='flex land:flex-row flex-col items-center land:justify-start justify-center gap-0.5 land:gap-2 px-1 land:px-2.5 shortland:px-1.5 py-1.5 shortland:py-1 rounded-md bg-[#0b1511]/85 hover:bg-[#1d2924] border border-white/10 hover:border-[#22c55e]/50 text-white transition-colors duration-150 active:scale-95 cursor-pointer'>
              <FmPressIcon size={14} className='text-orange-300' />
              <span className='text-[9.5px] land:text-[10.5px] shortland:text-[9.5px] font-bold uppercase tracking-wide whitespace-nowrap'>Prensa</span>
            </button>
            <button type='button' onClick={() => setCompView('config')} className='flex land:flex-row flex-col items-center land:justify-start justify-center gap-0.5 land:gap-2 px-1 land:px-2.5 shortland:px-1.5 py-1.5 shortland:py-1 rounded-md bg-[#0b1511]/85 hover:bg-[#1d2924] border border-white/10 hover:border-[#22c55e]/50 text-white transition-colors duration-150 active:scale-95 cursor-pointer'>
              <Settings size={13} className='text-indigo-300 shrink-0' />
              <span className='text-[9.5px] land:text-[10.5px] shortland:text-[9.5px] font-bold uppercase tracking-wide whitespace-nowrap'>Ajustes</span>
            </button>
          </div>
        </nav>

        {/* ÁREA PRINCIPAL EN 2 COLUMNAS (3 ESCALAS VERTICALES EN HORIZONTAL CON SCROLL INDEPENDIENTE) */}
        <div className='flex-1 min-h-0 flex flex-col land:grid land:grid-cols-12 land:grid-rows-[minmax(0,1fr)] gap-1.5 overflow-hidden'>
          {/* COLUMNA CENTRAL: PROGRESO Y PRÓXIMO PARTIDO / FIN DE TORNEO */}
          <div className='shrink-0 max-h-[54dvh] overflow-y-auto overscroll-y-contain touch-pan-y land:max-h-none land:h-full land:min-h-0 custom-scrollbar land:col-span-6 space-y-1.5 pr-0.5'>
            {isLeague && (
              <section className='cn-stadium-panel rounded-lg p-2 shadow-lg'>
                <div className='flex items-center justify-between gap-2'>
                  <div className='min-w-0'>
                    {isCustomTournament ? (
                      <>
                        <div className='flex items-center gap-1.5 flex-wrap'>
                          <p className='text-[10px] font-bold uppercase tracking-wider text-[#22c55e]'>Torneo Personalizado · Ed.{activeComp?.season || 1}</p>
                          <span className='text-[10px] font-black uppercase italic text-white leading-tight'>
                            · {leagueDivDone ? 'Finalizada' : `Jornada ${Math.min(currentMatchday + 1, leagueTotal || 1)}/${leagueTotal}`}
                          </span>
                        </div>
                        <p className='text-[10px] font-semibold uppercase tracking-wide text-[#c6d0ca] mt-0.5 leading-tight'>
                          {currentTeams.length} clubes · Ida y vuelta
                        </p>
                      </>
                    ) : (
                      <>
                        <div className='flex items-center gap-1.5 flex-wrap'>
                          <p className='text-[10px] font-bold uppercase tracking-wider text-[#22c55e] tabular-nums'>T.{seasonState.season} · J.Global {globalMatchday}</p>
                          <span className='text-[10px] font-black uppercase italic text-white leading-tight tabular-nums'>· {leagueProgressLabel(activeComp, globalMatchday)}</span>
                        </div>
                        <p className='text-[10px] font-semibold uppercase tracking-wide text-[#c6d0ca] mt-0.5 leading-tight tabular-nums'>
                          {leagueDivDone ? `${currentDiv}ª Div. finalizada` : `${currentDiv}ª Div: Jornada ${Math.min(currentMatchday + 1, leagueTotal || 1)}/${leagueTotal}`}
                          {!leaguePendingNow && !allLeaguesFinished && (
                            <span className='text-[#22c55e] ml-1.5'>
                              · {pendingLeagueIds.length === 0 ? `J.${globalMatchday - 1} ok` : `J.${globalMatchday} resuelta`}
                            </span>
                          )}
                        </p>
                      </>
                    )}
                  </div>
                  {leaguePendingNow && (
                    <button data-sfx='action' onClick={() => simulateLeagueToGlobal(activeCompId)} className='bg-slate-800/90 hover:bg-slate-700/90 px-2.5 py-1 rounded-md text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center gap-1 border border-white/15 text-slate-200 shrink-0 cursor-pointer'>
                      <Dices size={12} className='text-slate-300' /> Simular
                    </button>
                  )}
                </div>
                {readyForPromotion && !isCustomTournament && !leagueDivDone && !currentShowWinner && (() => {
                  const finishedDiv = isMax1 ? 1 : isMax2 ? 2 : 3;
                  return (
                    <button
                      type='button'
                      onClick={() => openChampionModal(finishedDiv)}
                      className='mt-1.5 w-full py-1.5 px-2.5 rounded-md bg-yellow-500/15 hover:bg-yellow-500/25 border border-yellow-400/35 text-yellow-200 text-[10.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                    >
                      <Trophy size={12} className='text-yellow-400' /> Ver Campeón de {finishedDiv}ª División
                    </button>
                  );
                })()}
              </section>
            )}

            {/* BANNER INFORMATIVO UEFA EUROPA LEAGUE */}
            {activeCompId === 'C3' && !cupTournamentEnded && (
              <div className='bg-gradient-to-r from-amber-950/65 via-[#061d10]/72 to-orange-950/65 rounded-lg p-2.5 border border-amber-500/35 shadow-lg flex items-center gap-2.5'>
                <div className='w-7 h-7 rounded-md bg-amber-500/20 flex items-center justify-center border border-amber-500/40 text-amber-300 shrink-0'>
                  <CompetitionLogo compId='C3' size={16} showBackground={false} />
                </div>
                <div className='min-w-0 flex-1 text-[10.5px] text-slate-200 leading-snug'>
                  <p className='text-amber-300 font-black uppercase text-[10.5px]'>Eliminatoria Directa</p>
                  <p className='leading-snug break-words'>
                    {activeComp.phase === 'Dieciseisavos'
                      ? '16 clubes a ida y vuelta; los 8 ganadores pasan ante repescados UCL.'
                      : activeComp.phase === 'Octavos'
                      ? 'Octavos: 8 clasificados vs 8 repescados de UCL.'
                      : 'Ronda final a eliminatoria directa.'}
                  </p>
                </div>
              </div>
            )}

            {/* AVISO DE SORTEO AUTOMÁTICO COPA DEL MUNDO Y ACCESO DIRECTO PARA ANEXAR PAÍSES (solo fuera de Carrera activa) */}
            {activeCompId === 'C2' && !cupTournamentEnded && (activeComp.matchday || 0) === 0 && !career?.active && (
              <div
                data-testid='wc-autodraw-notice'
                className='bg-gradient-to-r from-cyan-950/50 via-[#061d10]/52 to-emerald-950/48 rounded-lg p-2.5 border border-cyan-400/40 shadow-lg flex flex-col gap-2'
              >
                <div className='flex items-start gap-2.5 min-w-0'>
                  <div className='w-7 h-7 rounded-md bg-white/95 flex items-center justify-center border border-cyan-300/60 shadow-sm shrink-0 mt-0.5 p-0.5'>
                    <CompetitionLogo compId='C2' size={18} showBackground={false} />
                  </div>
                  <div className='min-w-0 flex-1 text-[9.5px] text-slate-300 leading-snug'>
                    <p className='text-cyan-300 font-black uppercase text-[9.5px] leading-tight'>Sorteo Completado</p>
                    <p className='leading-snug break-words mt-0.5'>
                      32 selecciones en 8 grupos (A–H). Edita o anexa países antes del debut.
                    </p>
                  </div>
                </div>
                <div className='grid grid-cols-2 gap-1.5 w-full'>
                  <button
                    type='button'
                    data-testid='wc-open-config-btn'
                    onClick={() => setCompView('config')}
                    className='w-full px-2 py-1.5 rounded-md cn-primary-cta text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
                  >
                    <Shuffle size={11} className='shrink-0 text-emerald-300' /> <span className='leading-tight'>Sorteo / Anexar</span>
                  </button>
                  <button
                    type='button'
                    data-testid='wc-reroll-draw-btn'
                    onClick={() => {
                      const isWcCareer = Boolean(career?.active && career.compId === 'C2' && careerTeam?.name);
                      const wcProtected = isWcCareer ? [careerTeam.name] : [];
                      const redrawn = getAutoFillData('C2', comps, wcProtected);
                      if (redrawn) {
                        const protectedMatch = isWcCareer
                          ? (redrawn.teams || []).find((t: any) => t.name === careerTeam.name) || null
                          : null;
                        updateActiveComp({
                          ...redrawn,
                          matchday: 0,
                          phase: 'groups',
                          history: [],
                          bracket: null,
                          showWinner: false,
                          careerTeamId: protectedMatch ? protectedMatch.id : null,
                          careerTeamName: protectedMatch ? protectedMatch.name : null,
                          userTeamId: protectedMatch ? protectedMatch.id : (redrawn.teams?.[0]?.id || 1)
                        });
                        if (protectedMatch) {
                          setCareer((c: any) => (c.active && c.compId === 'C2'
                            ? { ...c, teamId: protectedMatch.id, teamName: protectedMatch.name }
                            : c));
                        }
                      }
                    }}
                    className='w-full px-2 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-cyan-200 border border-cyan-400/30 text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
                  >
                    <Dices size={11} className='shrink-0' /> <span className='leading-tight'>Resortear</span>
                  </button>
                </div>
              </div>
            )}

            {/* TARJETA DE LIGA FINALIZADA */}
            {isLeague && leagueDivDone && !currentShowWinner && (() => {
              const divChampion = sortedTeams[0];
              return (
                <section className='bg-gradient-to-br from-amber-950/48 via-[#061c10]/58 to-emerald-950/48 rounded-lg p-3 shadow-xl relative overflow-hidden border border-yellow-500/40 space-y-2 text-center'>
                  <div className='inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-sm bg-yellow-500/20 border border-yellow-500/40 text-yellow-300 text-[9px] font-black uppercase tracking-wider'>
                    <Trophy size={11} className='text-yellow-400' /> {isCustomTournament ? 'Liga Personalizada Finalizada' : `Liga Finalizada · ${currentDiv}ª Div`}
                  </div>

                  {divChampion && (
                    <div className='flex items-center justify-center gap-2.5 text-left bg-black/35 p-2 rounded-md border border-white/10'>
                      <Shield color1={divChampion.color1} color2={divChampion.color2} initial={divChampion.name} size='sm' isFlag={divChampion.isFlag} />
                      <div className='min-w-0'>
                        <h3 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>{divChampion.name}</h3>
                        <p className='text-[9.5px] font-black uppercase tracking-wider text-amber-400'>¡Campeón de {activeComp.name}!</p>
                        <p className='text-[9.5px] font-bold text-emerald-300'>{divChampion.pts} PTS · {divChampion.w}G {divChampion.d}E {divChampion.l}P</p>
                      </div>
                    </div>
                  )}

                  <button
                    type='button'
                    onClick={() => openChampionModal(currentDiv)}
                    className='w-full py-2 px-3 rounded-md bg-gradient-to-r from-yellow-500/25 to-amber-500/25 hover:from-yellow-500/35 hover:to-amber-500/35 border border-yellow-400/50 text-yellow-200 text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-2 shadow'
                  >
                    <Sparkles size={13} className='text-yellow-300' /> {isCustomTournament ? 'Ver Campeón y Clasificación' : 'Ver Campeón y Ascensos'}
                  </button>

                  <div className='grid grid-cols-3 gap-1.5'>
                    <button type='button' onClick={() => setCompView('stats')} className='py-1.5 px-2 rounded-md bg-slate-800/80 hover:bg-slate-700/80 border border-white/10 text-slate-200 text-[9px] font-black uppercase italic active:scale-95 flex items-center justify-center gap-1'>
                      <BarChart3 size={12} className='text-emerald-400' /> Tabla
                    </button>
                    <button type='button' onClick={() => setCompView('results')} className='py-1.5 px-2 rounded-md bg-slate-800/80 hover:bg-slate-700/80 border border-white/10 text-slate-200 text-[9px] font-black uppercase italic active:scale-95 flex items-center justify-center gap-1'>
                      <History size={12} className='text-yellow-400' /> Result.
                    </button>
                    <button type='button' onClick={() => setShowChampionsHistory(true)} className='py-1.5 px-2 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-300 text-[9px] font-black uppercase italic active:scale-95 flex items-center justify-center gap-1'>
                      <Trophy size={12} className='text-amber-400' /> Palmarés
                    </button>
                  </div>

                  {isCustomTournament ? (
                    <button
                      type='button'
                      onClick={() => handleTotalReset(activeCompId)}
                      className='w-full py-2 rounded-md cn-primary-cta font-black uppercase italic tracking-wider text-[10px] shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5'
                    >
                      <RotateCcw size={13} className='text-emerald-300' /> Iniciar Nueva Edición
                    </button>
                  ) : readyForPromotion && (
                    seasonReadyForNewSeason ? (
                      <div className='space-y-1.5'>
                        <button
                          type='button'
                          onClick={() => {
                            setChampionModalTab('stats');
                            setChampionModalDiv(1);
                            startNewGlobalSeason();
                          }}
                          className='w-full py-2 rounded-md cn-primary-cta font-black uppercase italic tracking-wider text-[10px] shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5'
                        >
                          <RotateCcw size={13} className='text-emerald-300' /> Iniciar Nueva Temporada Global
                        </button>
                      </div>
                    ) : (
                      <div className='space-y-1.5'>
                        {!career.active && (
                          <button
                            type='button'
                            onClick={() => {
                              setChampionModalTab('stats');
                              setChampionModalDiv(1);
                              handlePromotionAndNewSeason();
                            }}
                            className='w-full py-2 rounded-md cn-primary-cta font-black uppercase italic tracking-wider text-[10px] shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5'
                          >
                            <RotateCcw size={13} /> Aplicar Ascensos y Nueva Temporada
                          </button>
                        )}
                        {allLeaguesFinished && !uelFinished && (
                          <button
                            type='button'
                            onClick={() => {
                              setChampionModalTab('stats');
                              setChampionModalDiv(1);
                              setMatchState(null);
                              updateActiveComp({ showWinner: false, showWinner2: false, showWinner3: false });
                              setActiveCompId('C3');
                              setCompView('main');
                              setView('competition');
                            }}
                            className='w-full bg-slate-900/60 hover:bg-slate-800/70 text-white py-1.5 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 border border-amber-500/30'
                          >
                            <Trophy size={13} className='text-amber-300' /> Ir a Europa League
                          </button>
                        )}
                        {allLeaguesFinished && !championsFinished && (
                          <button
                            type='button'
                            onClick={() => {
                              setChampionModalTab('stats');
                              setChampionModalDiv(1);
                              setMatchState(null);
                              updateActiveComp({ showWinner: false, showWinner2: false, showWinner3: false });
                              setActiveCompId('C1');
                              setCompView('main');
                              setView('competition');
                            }}
                            className='w-full bg-slate-900/60 hover:bg-slate-800/70 text-white py-1.5 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 border border-blue-500/30'
                          >
                            <Trophy size={13} className='text-amber-300' /> Ir a Champions League
                          </button>
                        )}
                        {allLeaguesFinished && isWorldCupActive(comps?.['C2']) && (
                          <button
                            type='button'
                            onClick={() => {
                              setChampionModalTab('stats');
                              setChampionModalDiv(1);
                              setMatchState(null);
                              updateActiveComp({ showWinner: false, showWinner2: false, showWinner3: false });
                              setActiveCompId('C2');
                              setCompView('main');
                              setView('competition');
                            }}
                            className='w-full bg-slate-900/60 hover:bg-slate-800/70 text-white py-1.5 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 border border-sky-500/30'
                          >
                            <Globe size={13} className='text-sky-300' /> Ir a Copa Mundial
                          </button>
                        )}
                      </div>
                    )
                  )}
                </section>
              );
            })()}

            {/* TARJETA DE TORNEO CONCLUIDO */}
            {!isLeague && cupTournamentEnded && !currentShowWinner && (
              <section className='bg-gradient-to-br from-amber-950/48 via-[#061c10]/58 to-yellow-950/48 rounded-lg p-3 shadow-xl relative overflow-hidden border border-yellow-500/40 space-y-2 text-center'>
                <div className='inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-sm bg-yellow-500/20 border border-yellow-500/40 text-yellow-300 text-[9px] font-black uppercase tracking-wider'>
                  <Trophy size={11} className='text-yellow-400' /> Torneo Concluido
                </div>

                {cupChampionTeam && (
                  <div className='flex items-center justify-center gap-2.5 text-left bg-black/35 p-2 rounded-md border border-white/10'>
                    <Shield color1={cupChampionTeam.color1} color2={cupChampionTeam.color2} initial={cupChampionTeam.name} size='sm' isFlag={cupChampionTeam.isFlag} />
                    <div className='min-w-0'>
                      <h3 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>{cupChampionTeam.name}</h3>
                      <p className='text-[9.5px] font-black uppercase tracking-wider text-amber-400'>¡Campeón de {activeComp.name}!</p>
                    </div>
                  </div>
                )}

                <div className='grid grid-cols-3 gap-1.5'>
                  <button type='button' onClick={() => openChampionModal()} className='py-1.5 px-2 rounded-md bg-yellow-500/20 hover:bg-yellow-500/30 border border-yellow-400/45 text-yellow-200 text-[9px] font-black uppercase italic active:scale-95 flex items-center justify-center gap-1'>
                    <Sparkles size={12} className='text-yellow-300' /> Resumen
                  </button>
                  <button type='button' onClick={() => setCompView('bracket')} className='py-1.5 px-2 rounded-md bg-slate-800/80 hover:bg-slate-700/80 border border-white/10 text-slate-200 text-[9px] font-black uppercase italic active:scale-95 flex items-center justify-center gap-1'>
                    <Swords size={12} className='text-purple-400' /> Llaves
                  </button>
                  <button onClick={() => setShowChampionsHistory(true)} className='py-1.5 px-2 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-300 text-[9px] font-black uppercase italic active:scale-95 flex items-center justify-center gap-1'>
                    <Trophy size={12} className='text-amber-400' /> Palmarés
                  </button>
                </div>

                {(() => {
                  const canStartGlobalSeason = Boolean(
                    gameMode !== 'worldcup' &&
                    (activeCompId === 'C1' || activeCompId === 'C3' || activeCompId === 'C4' || activeCompId === 'C2') &&
                    seasonReadyForNewSeason
                  );
                  const blockedByCareer = Boolean(career?.active && !canStartGlobalSeason);
                  return (
                    <button
                      disabled={blockedByCareer}
                      title={blockedByCareer ? 'Bloqueado durante el Modo Carrera activo: completa la temporada para iniciar la siguiente.' : undefined}
                      onClick={() => {
                        if (blockedByCareer) return;
                        if (canStartGlobalSeason) {
                          startNewGlobalSeason();
                        } else {
                          handleTotalReset(activeCompId);
                        }
                      }}
                      className={`w-full py-2 rounded-md font-black uppercase italic tracking-wider text-[10px] shadow-lg transition-all flex items-center justify-center gap-1.5 ${
                        blockedByCareer
                          ? 'bg-slate-800/70 text-slate-400 border border-white/10 cursor-not-allowed opacity-65'
                          : 'cn-primary-cta active:scale-95 cursor-pointer'
                      }`}
                    >
                      <RotateCcw size={13} className={blockedByCareer ? 'text-slate-400' : 'text-emerald-300'} />{' '}
                      {canStartGlobalSeason
                        ? 'Iniciar Nueva Temporada Global'
                        : blockedByCareer
                          ? 'Carrera Activa · Bloqueado'
                          : activeCompId === 'C2'
                            ? 'Iniciar Nueva Copa del Mundo'
                            : 'Iniciar Nueva Edición'}
                    </button>
                  );
                })()}
              </section>
            )}

            {/* PRÓXIMO PARTIDO ACTIVO */}
            {!currentShowWinner && !cupTournamentEnded && !leagueDivDone && currentMatch && (
              <section className='cn-stadium-panel rounded-lg p-2 sm:p-2.5 shadow-[0_12px_28px_rgba(4,20,10,0.45)] relative overflow-hidden border-amber-400/35'>
                <div className='flex items-center justify-between gap-2 bg-black/30 rounded-md px-2.5 py-1.5 border border-white/10 mb-1.5'>
                  <div className='flex items-center gap-2 min-w-0 flex-1'>
                    <Shield color1={homeTeam?.color1} color2={homeTeam?.color2} initial={homeTeam?.name} size='sm' isFlag={homeTeam?.isFlag} />
                    <div className='min-w-0'>
                      <p className='text-[10px] font-black uppercase italic leading-tight break-words text-white'>{homeTeam?.name}</p>
                      <div className='flex items-center gap-1'>
                        <span className='text-[8px] font-bold text-slate-400 tabular-nums'>{homeTeam?.att}/{homeTeam?.opp}/{homeTeam?.def}</span>
                        {homeTeam?.id === userTeam?.id && <span className='text-[7px] font-black bg-sky-500/30 px-1 rounded-sm uppercase text-sky-200'>Tú</span>}
                      </div>
                    </div>
                  </div>
                  <div className='flex flex-col items-center shrink-0 px-1'>
                    <span className='text-[10px] font-black text-sky-300 italic leading-none'>VS</span>
                  </div>
                  <div className='flex items-center justify-end gap-2 min-w-0 flex-1 text-right'>
                    <div className='min-w-0'>
                      <p className='text-[10px] font-black uppercase italic leading-tight break-words text-white'>{awayTeam?.name}</p>
                      <div className='flex items-center justify-end gap-1'>
                        {awayTeam?.id === userTeam?.id && <span className='text-[7px] font-black bg-sky-500/30 px-1 rounded-sm uppercase text-sky-200'>Tú</span>}
                        <span className='text-[8px] font-bold text-slate-400 tabular-nums'>{awayTeam?.att}/{awayTeam?.opp}/{awayTeam?.def}</span>
                      </div>
                    </div>
                    <Shield color1={awayTeam?.color1} color2={awayTeam?.color2} initial={awayTeam?.name} size='sm' isFlag={awayTeam?.isFlag} />
                  </div>
                </div>

                {(() => {
                  if (!compWeekStatus.canPlayOrSimulate) {
                    return (
                      <div className='p-2 rounded-md bg-gradient-to-br from-slate-900/95 via-slate-900/80 to-amber-950/40 border border-amber-500/40 text-center space-y-1.5'>
                        <div className='flex items-center justify-between gap-2'>
                          <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-sm border ${
                            compWeekStatus.badgeColor === 'emerald' ? 'bg-emerald-950/60 border-emerald-400/40 text-emerald-300' :
                            compWeekStatus.badgeColor === 'blue' ? 'bg-blue-950/60 border-blue-400/40 text-blue-300' :
                            compWeekStatus.badgeColor === 'amber' ? 'bg-amber-950/60 border-amber-400/40 text-amber-300' :
                            'bg-slate-800/80 border-white/20 text-slate-300'
                          }`}>
                            {compWeekStatus.badge}
                          </span>
                          <span className='text-[8px] font-black uppercase text-slate-300 bg-black/40 px-2 py-0.5 rounded-sm border border-white/5'>
                            Semana {currentWeek}
                          </span>
                        </div>

                        <div className='space-y-0.5 text-left bg-black/40 px-2 py-1.5 rounded-md border border-white/10'>
                          <div className='flex items-center gap-1.5 text-[9.5px] font-black uppercase italic text-white'>
                            <Calendar size={11} className='text-amber-400 shrink-0' />
                            <span className='leading-tight break-words'>{compWeekStatus.title}</span>
                          </div>
                          <p className='text-[8.5px] text-slate-300 font-medium leading-snug break-words'>
                            {compWeekStatus.message}
                          </p>
                        </div>

                        <div className='flex items-center justify-between gap-2 text-[8px] font-bold text-slate-300 px-0.5'>
                          <span className='shrink-0'>Próxima:</span>
                          <span className='text-amber-300 font-black uppercase leading-tight break-words text-right'>
                            {compWeekStatus.targetWeek ? `Sem. ${compWeekStatus.targetWeek} · ${compWeekStatus.scheduledRoundName}` : compWeekStatus.scheduledRoundName}
                          </span>
                        </div>

                        <div className='flex gap-1.5'>
                          <button
                            data-sfx='back'
                            onClick={() => setView('hub')}
                            className='flex-1 bg-slate-800 hover:bg-slate-700 text-white py-1.5 rounded-md text-[9px] font-black uppercase italic tracking-wider border border-white/15 active:scale-95 transition-all flex items-center justify-center gap-1'
                          >
                            <ChevronLeft size={11} /> Hub Temp.
                          </button>
                          <button
                            onClick={() => setIsSeasonCalendarOpen(true)}
                            className='flex-1 bg-[#0a1f36]/90 hover:bg-[#102d4d] text-blue-100 py-1.5 rounded-md text-[9px] font-black uppercase italic tracking-wider border border-blue-400/40 active:scale-95 transition-all flex items-center justify-center gap-1'
                          >
                            <Calendar size={11} className='text-blue-300' /> Calendario
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div className='space-y-1.5'>
                      <div className='px-2 py-1 rounded-sm bg-emerald-950/60 border border-emerald-400/30 flex items-center justify-between text-left'>
                        <span className='text-[8.5px] font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1'>
                          <Sparkles size={10} className='text-amber-400' /> {compWeekStatus.badge}
                        </span>
                        <span className='text-[8.5px] font-bold text-slate-300'>
                          {isCustomTournament
                            ? 'Torneo Personalizado · Directo'
                            : (activeCompId === 'C2' || activeComp.isWorldCup
                                ? (gameMode === 'worldcup' ? 'Copa del Mundo · Directa' : '32 Selecciones')
                                : `Sem. ${currentWeek}/42`)}
                        </span>
                      </div>

                      <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5'>
                        <button onClick={() => startMatch(homeId, awayId, currentDiv)} className='cn-primary-cta py-2 px-2.5 rounded-md text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-colors flex flex-col items-center justify-center'>
                          <span className='leading-tight break-words max-w-full'>
                            {activeComp.phase === 'Final'
                              ? 'Gran Final'
                              : activeComp.phase === 'TercerPuesto'
                                ? 'Partido por 3º Puesto'
                                : 'Jugar ' + (
                                    isLeague || activeComp.phase === 'groups' || activeComp.phase === 'swiss'
                                      ? `Jornada ${currentMatchday + 1}`
                                      : `${isSwissCustomComp(activeComp) && activeComp.phase === 'Dieciseisavos' ? 'Play-offs' : activeComp.phase}${isActiveTwoLegged ? (activeComp.matchday % 2 === 0 ? ' (Ida)' : ' (Vuelta)') : ''}`
                                  )}
                          </span>
                          <span className='text-[7.5px] opacity-80 tracking-normal'>{homeTeam?.opp} vs {awayTeam?.opp} tiros</span>
                        </button>

                        {isLeague && leaguePendingNow && (
                          <button data-sfx='action' onClick={() => simulateLeagueToGlobal(activeCompId)} className='bg-slate-800/90 hover:bg-slate-700/90 border border-white/15 text-slate-200 py-2 px-2.5 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-colors flex items-center justify-center gap-1.5'>
                            <Dices size={13} className='text-slate-300' /> Simular J.{currentMatchday + 1}
                          </button>
                        )}

                        {!isLeague && (
                          <button
                            data-sfx='action'
                            disabled={cupAutoSim}
                            onClick={() => processCupRound(null)}
                            className='w-full bg-slate-800/90 hover:bg-slate-700/90 disabled:opacity-50 border border-white/15 text-slate-200 py-2 px-2.5 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-colors flex items-center justify-center gap-1.5'
                          >
                            <Dices size={13} className='text-slate-300' /> Simular {activeComp.phase === 'groups' || activeComp.phase === 'swiss' ? 'Jornada' : 'Ronda'}
                          </button>
                        )}

                        {((!isLeague && activeCompId === 'C2' && gameMode === 'worldcup') || (!isLeague && isCustomTournament)) && (
                          <button
                            type='button'
                            data-testid='wc-sim-all-btn'
                            data-sfx='action'
                            data-running={cupAutoSim ? 'true' : undefined}
                            onClick={() => setCupAutoSim(v => !v)}
                            className={`sm:col-span-2 w-full py-2 px-3 rounded-md text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 border ${
                              cupAutoSim
                                ? 'bg-rose-900/90 hover:bg-rose-800 text-rose-100 border-rose-400/50 shadow-lg'
                                : 'bg-[#07242c]/90 hover:bg-[#0b3540] text-cyan-200 border-cyan-400/40 shadow'
                            }`}
                          >
                            {cupAutoSim ? (
                              <>
                                <Pause size={13} /> Parar Simulación
                              </>
                            ) : (
                              <>
                                <FastForward size={13} /> Simular Todo
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </section>
            )}

            {/* RESULTADOS RECIENTES ABAJO DE LA PREVIA EN TORNEOS PERSONALIZADOS */}
            {isCustomTournament && (() => {
              const historyList = Array.isArray(currentHistory) ? currentHistory : [];
              const totalRounds = historyList.length;
              const safeOffset = totalRounds > 0 ? Math.max(0, Math.min(totalRounds - 1, inlineHistoryOffset)) : 0;
              const inlineSummary = buildInlineRoundResultView(historyList, safeOffset, currentUserTeamId);
              const findCustomTeam = (id: any) =>
                currentTeams.find((t: any) => t.id === id) || activeComp?.teams?.find((t: any) => t.id === id) || null;
              const outcomeMeta = inlineSummary?.userOutcome === 'W'
                ? { label: 'Victoria', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/45' }
                : inlineSummary?.userOutcome === 'D'
                  ? { label: 'Empate', cls: 'bg-amber-500/20 text-amber-300 border-amber-400/45' }
                  : inlineSummary?.userOutcome === 'L'
                    ? { label: 'Derrota', cls: 'bg-rose-500/20 text-rose-300 border-rose-400/45' }
                    : null;

              return (
                <section
                  data-testid='custom-latest-results'
                  className='cn-stadium-panel rounded-lg p-2 sm:p-2.5 shadow-lg border border-emerald-400/25 space-y-1.5'
                >
                  <div className='flex items-center justify-between gap-2 pb-1 border-b border-white/10'>
                    <div className='flex items-center gap-1.5 min-w-0'>
                      <h3 className='text-[10.5px] font-bold uppercase tracking-wider text-white break-words leading-tight'>
                        {inlineSummary ? `Resultados · ${inlineSummary.roundLabel}` : 'Último Resultado'}
                      </h3>
                    </div>
                    <div className='flex items-center gap-1 shrink-0'>
                      {totalRounds > 1 && (
                        <div className='flex items-center gap-0.5 bg-black/40 rounded-sm border border-white/10 px-0.5 py-0.5'>
                          <button
                            type='button'
                            aria-label='Ronda más reciente'
                            disabled={safeOffset <= 0}
                            onClick={() => setInlineHistoryOffset(v => Math.max(0, v - 1))}
                            className='p-0.5 text-slate-200 hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-default'
                          >
                            <ChevronLeft size={11} />
                          </button>
                          <span className='text-[8.5px] font-black text-slate-300 tabular-nums px-1'>
                            {safeOffset + 1}/{totalRounds}
                          </span>
                          <button
                            type='button'
                            aria-label='Ronda anterior'
                            disabled={safeOffset >= totalRounds - 1}
                            onClick={() => setInlineHistoryOffset(v => Math.min(totalRounds - 1, v + 1))}
                            className='p-0.5 text-slate-200 hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-default'
                          >
                            <ChevronRight size={11} />
                          </button>
                        </div>
                      )}
                      <button
                        type='button'
                        onClick={() => setCompView('results')}
                        className='rounded-sm border border-yellow-400/35 bg-yellow-500/15 hover:bg-yellow-500/25 px-2 py-0.5 text-[8.5px] font-black uppercase tracking-wider text-yellow-200 active:scale-95 transition-colors cursor-pointer'
                      >
                        Todos
                      </button>
                    </div>
                  </div>

                  {!inlineSummary || inlineSummary.allMatches.length === 0 ? (
                    <p className='text-[9.5px] font-semibold text-slate-300/90 italic text-center py-1.5 px-2 bg-black/30 rounded-md border border-white/10'>
                      Sin partidos jugados aún. Simula o juega el encuentro para ver el marcador aquí.
                    </p>
                  ) : (
                    <div className='space-y-1.5'>
                      {inlineSummary.userMatch && (() => {
                        const um = inlineSummary.userMatch;
                        const home = findCustomTeam(um.hId);
                        const away = findCustomTeam(um.aId);
                        const userIsHome = um.hId === currentUserTeamId;
                        const userIsAway = um.aId === currentUserTeamId;
                        return (
                          <div className='bg-gradient-to-r from-[#072615]/85 via-[#051a0f]/90 to-[#072615]/85 rounded-md p-2 border border-emerald-400/35 shadow-sm space-y-1'>
                            <div className='flex items-center justify-between gap-2'>
                              <span className='text-[8px] font-black uppercase tracking-wider text-sky-300'>Tu Partido</span>
                              {outcomeMeta && (
                                <span className={`text-[8px] font-black uppercase px-1.5 py-0.2 rounded-xs border ${outcomeMeta.cls}`}>
                                  {outcomeMeta.label}
                                </span>
                              )}
                            </div>
                            <div className='flex items-center justify-between gap-1.5'>
                              <div className='flex items-center gap-1.5 flex-1 min-w-0'>
                                <Shield
                                  color1={home?.color1}
                                  color2={home?.color2}
                                  initial={home?.name}
                                  size='xs'
                                  isFlag={home?.isFlag}
                                  logoUrl={home?.logoUrl || null}
                                  crestStyle={home?.crestStyle || null}
                                />
                                <span className={`text-[10px] font-black uppercase italic leading-tight break-words ${userIsHome ? 'text-amber-300' : 'text-white'}`}>
                                  {home?.name || 'Local'}
                                </span>
                              </div>
                              <div className='bg-black/70 px-2 py-0.5 rounded-sm border border-white/15 shrink-0 flex flex-col items-center'>
                                <span className='text-[11px] font-black italic text-white tabular-nums leading-none'>
                                  {um.sh} - {um.sa}
                                </span>
                                {um.penH != null && um.penA != null && (
                                  <span className='text-[7.5px] font-black text-blue-300 leading-tight mt-0.5'>
                                    pen {um.penH}-{um.penA}
                                  </span>
                                )}
                              </div>
                              <div className='flex items-center gap-1.5 flex-1 min-w-0 justify-end text-right'>
                                <span className={`text-[10px] font-black uppercase italic leading-tight break-words ${userIsAway ? 'text-amber-300' : 'text-white'}`}>
                                  {away?.name || 'Visitante'}
                                </span>
                                <Shield
                                  color1={away?.color1}
                                  color2={away?.color2}
                                  initial={away?.name}
                                  size='xs'
                                  isFlag={away?.isFlag}
                                  logoUrl={away?.logoUrl || null}
                                  crestStyle={away?.crestStyle || null}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {inlineSummary.otherMatches.length > 0 && (
                        <div className='space-y-1'>
                          {inlineSummary.userMatch && (
                            <p className='text-[8px] font-black uppercase tracking-wider text-slate-400 px-0.5'>
                              Resto de la jornada ({inlineSummary.otherMatches.length})
                            </p>
                          )}
                          <div className='space-y-1 max-h-[125px] land:max-h-[175px] overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar pr-0.5'>
                            {inlineSummary.otherMatches.map((r, ri) => {
                              const home = findCustomTeam(r.hId);
                              const away = findCustomTeam(r.aId);
                              return (
                                <div
                                  key={`${r.hId}-${r.aId}-${ri}`}
                                  className='flex items-center justify-between gap-1.5 bg-[#041109]/80 px-2 py-1 rounded-sm border border-white/10'
                                >
                                  <div className='flex items-center gap-1.5 flex-1 min-w-0'>
                                    <Shield
                                      color1={home?.color1}
                                      color2={home?.color2}
                                      initial={home?.name}
                                      size='xs'
                                      isFlag={home?.isFlag}
                                      logoUrl={home?.logoUrl || null}
                                      crestStyle={home?.crestStyle || null}
                                    />
                                    <span className='text-[9px] font-bold uppercase italic text-slate-100 leading-tight break-words'>
                                      {home?.name || 'Local'}
                                    </span>
                                  </div>
                                  <div className='bg-black/60 px-1.5 py-0.5 rounded-xs border border-white/10 shrink-0 flex flex-col items-center'>
                                    <span className='text-[9.5px] font-black italic text-white tabular-nums leading-none'>
                                      {r.sh} - {r.sa}
                                    </span>
                                    {r.penH != null && r.penA != null && (
                                      <span className='text-[7px] font-bold text-blue-300 leading-tight'>
                                        pen {r.penH}-{r.penA}
                                      </span>
                                    )}
                                  </div>
                                  <div className='flex items-center gap-1.5 flex-1 min-w-0 justify-end text-right'>
                                    <span className='text-[9px] font-bold uppercase italic text-slate-100 leading-tight break-words'>
                                      {away?.name || 'Visitante'}
                                    </span>
                                    <Shield
                                      color1={away?.color1}
                                      color2={away?.color2}
                                      initial={away?.name}
                                      size='xs'
                                      isFlag={away?.isFlag}
                                      logoUrl={away?.logoUrl || null}
                                      crestStyle={away?.crestStyle || null}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              );
            })()}
          </div>

          {/* COLUMNA DERECHA: CLASIFICACIÓN EN VIVO / GRUPOS / ELIMINATORIAS */}
          <div className='flex-1 min-h-0 flex flex-col overflow-hidden land:col-span-6 land:h-full'>
            {isLeague && (
              <section className='flex-1 min-h-0 flex flex-col cn-stadium-panel rounded-lg p-2.5 shortland:p-2 shadow-lg overflow-hidden'>
                <div className='flex items-center justify-between gap-2 mb-1.5 pb-1 border-b border-white/10 shrink-0'>
                  <h3 className='text-[10px] font-black uppercase text-slate-100 flex items-center gap-1.5 leading-tight break-words'><BarChart3 size={13} className='text-emerald-400 shrink-0' /> {isCustomTournament ? 'Clasificación' : `Clasificación ${currentDiv}ª Div.`}</h3>
                  <button onClick={() => setCompView('stats')} className='shrink-0 rounded-sm border border-sky-400/30 bg-sky-500/15 px-2 py-0.5 text-[8.5px] font-black uppercase tracking-wider text-sky-300 active:scale-95'>
                    Tabla Completa
                  </button>
                </div>

                <div className='grid grid-cols-[20px_1fr_28px_32px_36px] gap-1.5 px-2 pb-1 mb-1 text-[8.5px] font-black uppercase text-slate-300 border-b border-white/10 shrink-0'>
                  <span>#</span>
                  <span>Club</span>
                  <span className='text-center'>PJ</span>
                  <span className='text-center'>DG</span>
                  <span className='text-right text-emerald-400'>PTS</span>
                </div>

                <div ref={standingsListRef} className='space-y-1 flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar pr-0.5 pb-1'>
                  {sortedTeams.map((t, i) => {
                    const rank = i + 1;
                    const zoneMeta = !isCustomTournament
                      ? getLeagueZoneMeta(rank, sortedTeams.length, currentDiv, activeCompId)
                      : null;
                    const isUser = t.id === currentUserTeamId;
                    const rowClass = isUser
                      ? 'bg-blue-600/35 border border-blue-400/45'
                      : zoneMeta?.zone === 'ucl'
                        ? 'bg-sky-950/30 border border-sky-400/25'
                        : zoneMeta?.zone === 'uel'
                          ? 'bg-amber-950/28 border border-amber-400/25'
                          : zoneMeta?.zone === 'uecl'
                            ? 'bg-emerald-950/28 border border-emerald-400/25'
                            : zoneMeta?.zone === 'promotion'
                              ? 'bg-emerald-900/25 border border-emerald-500/20'
                              : zoneMeta?.zone === 'relegation'
                                ? 'bg-rose-900/20 border border-rose-500/20'
                                : 'bg-black/30 border border-transparent';
                    return (
                      <div key={t.id} className={`grid grid-cols-[20px_1fr_28px_32px_36px] items-center gap-1.5 px-2 py-1 rounded-sm ${rowClass}`}>
                        <div className='flex items-center gap-1'>
                          {zoneMeta && zoneMeta.zone !== 'mid' && (
                            <span className={`w-[2.5px] h-3.5 rounded-full shrink-0 ${zoneMeta.markerClass}`} title={zoneMeta.label} />
                          )}
                          <span className={`text-[9.5px] font-black italic tabular-nums ${zoneMeta?.rankClass || 'text-slate-300'}`}>{rank}</span>
                        </div>
                        <div className='flex items-center gap-1.5 min-w-0'>
                          <Shield color1={t?.color1} color2={t?.color2} initial={t?.name} size='xs' isFlag={t?.isFlag} />
                          <span className={`text-[10px] font-bold uppercase italic leading-tight break-words ${isUser ? 'text-amber-300' : 'text-white'}`}>{t?.name}</span>
                        </div>
                        <span className='text-[9.5px] font-bold text-slate-300 text-center tabular-nums'>{t.p}</span>
                        <span className='text-[9.5px] font-bold text-slate-300 text-center tabular-nums'>{t.gf - t.ga}</span>
                        <span className='text-[9.5px] font-black text-emerald-400 text-right tabular-nums'>{t.pts}</span>
                      </div>
                    );
                  })}
                </div>

                {!isCustomTournament && (() => {
                  const legend = getLeagueZoneLegend(sortedTeams.length || 20, currentDiv, activeCompId);
                  if (!legend.length) return null;
                  return (
                    <div className='shrink-0 flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1.5 mt-1 border-t border-white/10 text-[8.5px] font-bold'>
                      {legend.map((item) => (
                        <span key={item.zone} className='flex items-center gap-1 whitespace-nowrap'>
                          <span className={`w-2 h-2 rounded-xs shrink-0 ${item.dotClass}`} />
                          <span className='text-white tabular-nums'>{item.range}</span>
                          <span className='text-slate-300'>
                            {item.zone === 'ucl'
                              ? 'UCL'
                              : item.zone === 'uel'
                                ? 'UEL'
                                : item.zone === 'uecl'
                                  ? 'UECL'
                                  : item.zone === 'promotion'
                                    ? 'Asc.'
                                    : 'Desc.'}
                          </span>
                        </span>
                      ))}
                    </div>
                  );
                })()}
              </section>
            )}

            {activeComp.type !== 'league' && activeComp.phase === 'swiss' && (() => {
              const swissRanked = sortStandings(activeComp.teams || []);
              const meta = getSwissStandingsMeta(swissRanked.length);
              const isCLSwiss = activeCompId === 'C1';
              const isUELSwiss = activeCompId === 'C3';
              const isUECLSwiss = activeCompId === 'C4';
              return (
                <section className='flex-1 min-h-0 flex flex-col cn-stadium-panel rounded-lg p-2.5 shortland:p-2 shadow-lg overflow-hidden'>
                  <div className='flex items-center justify-between gap-2 mb-1.5 pb-1 border-b border-white/10 shrink-0'>
                    <div className='min-w-0'>
                      <h3 className={`text-[10px] font-black uppercase flex items-center gap-1.5 ${isCLSwiss ? 'text-blue-300' : isUECLSwiss ? 'text-emerald-300' : 'text-amber-300'}`}>
                        <ShieldIcon size={12} /> {isCLSwiss ? 'UCL · Fase de Liga' : isUELSwiss ? 'UEL · Fase de Liga' : isUECLSwiss ? 'UECL · Fase de Liga' : 'Fase de Liga · Clasificación Única'}
                      </h3>
                      <p className='text-[8px] font-bold text-slate-300/85 leading-tight'>
                        1º–{meta.directSlots}º {meta.directTargetLabel} · {meta.playoffStart}º–{meta.playoffEnd}º Play-offs · {meta.playoffEnd + 1}º+ Eliminados
                      </p>
                    </div>
                    <div className='flex items-center gap-1 shrink-0'>
                      <button onClick={() => setCompView('calendar')} className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded-sm border cursor-pointer ${isCLSwiss ? 'text-blue-200 bg-blue-500/15 border-blue-400/30' : isUECLSwiss ? 'text-emerald-200 bg-emerald-500/15 border-emerald-400/30' : 'text-amber-200 bg-amber-500/15 border-amber-400/30'}`}>
                        Cal.
                      </button>
                      <button onClick={() => setCompView('stats')} className='text-[8.5px] font-black uppercase text-sky-300 bg-sky-500/15 px-2 py-0.5 rounded-sm border border-sky-400/30 cursor-pointer'>
                        Detalle
                      </button>
                    </div>
                  </div>
                  <div className='grid grid-cols-[20px_1fr_24px_28px_28px] gap-1 px-1.5 pb-1 text-[8px] font-black uppercase text-slate-400 shrink-0'>
                    <span>#</span>
                    <span>Club</span>
                    <span className='text-center'>PJ</span>
                    <span className='text-center'>DG</span>
                    <span className='text-right'>Pts</span>
                  </div>
                  <div ref={groupsScrollRef} className='flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar space-y-0.5 pr-0.5'>
                    {swissRanked.map((t: any, i: number) => {
                      const pos = i + 1;
                      const isDirect = pos <= meta.directSlots;
                      const isPlayoff = pos >= meta.playoffStart && pos <= meta.playoffEnd;
                      const isUser = t.id === activeComp.userTeamId;
                      return (
                        <div
                          key={t.id}
                          className={`grid grid-cols-[20px_1fr_24px_28px_28px] gap-1 items-center px-1.5 py-1 rounded-sm border-l-2 ${
                            isUser
                              ? 'bg-sky-600/35 border-l-sky-300'
                              : isDirect
                                ? 'bg-emerald-950/35 border-l-emerald-400'
                                : isPlayoff
                                  ? 'bg-amber-950/25 border-l-amber-400'
                                  : 'bg-black/25 border-l-rose-500/60'
                          }`}
                        >
                          <span className={`text-[9px] font-black tabular-nums ${isDirect ? 'text-emerald-300' : isPlayoff ? 'text-amber-300' : 'text-rose-400/85'}`}>
                            {pos}
                          </span>
                          <div className='flex items-center gap-1.5 min-w-0'>
                            <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' logoUrl={t.logoUrl || null} crestStyle={t.crestStyle || null} />
                            <span className='text-[9.5px] font-bold uppercase italic text-white leading-tight break-words truncate'>
                              {t.name}
                            </span>
                          </div>
                          <span className='text-[9px] font-bold text-slate-300 text-center tabular-nums'>{t.p || 0}</span>
                          <span className='text-[9px] font-bold text-slate-300 text-center tabular-nums'>{(t.gf || 0) - (t.ga || 0) > 0 ? `+${(t.gf || 0) - (t.ga || 0)}` : (t.gf || 0) - (t.ga || 0)}</span>
                          <span className='text-[9.5px] font-black text-emerald-300 text-right tabular-nums'>{t.pts || 0}</span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })()}

            {activeComp.type !== 'league' && activeComp.phase === 'groups' && Array.isArray(activeComp.groups) && activeCompId !== 'C3' && activeCompId !== 'C4' && (
              <div className='flex-1 min-h-0 flex flex-col cn-stadium-panel rounded-lg p-2.5 shortland:p-2 shadow-lg overflow-hidden'>
                <div className='flex items-center justify-between mb-1.5 pb-1 border-b border-white/10 shrink-0'>
                  <h3 className='text-[10px] font-black uppercase text-blue-300 flex items-center gap-1.5'><ShieldIcon size={12} /> Grupos en Vivo</h3>
                  <button onClick={() => setCompView('stats')} className='text-[8.5px] font-black uppercase text-sky-300 bg-sky-500/15 px-2 py-0.5 rounded-sm border border-sky-400/30'>Detalle</button>
                </div>
                <div ref={groupsScrollRef} className='grid grid-cols-1 sm:grid-cols-2 land:grid-cols-1 xl:grid-cols-2 gap-1.5 flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar pr-0.5'>
                  {activeComp.groups.map((group: any, gi: number) => {
                    const isCL = activeCompId === 'C1' && !isSwissCustomComp(activeComp);
                    const sortedGroupTeams = sortStandings((activeComp.teams || []).filter((t: any) => Array.isArray(group?.teamIds) && group.teamIds.includes(t.id)));
                    return (
                      <section key={gi} className='bg-black/35 rounded-md p-2 border border-white/10'>
                        <div className='flex items-center justify-between mb-1'>
                          <h4 className='text-[9.5px] font-black uppercase text-blue-400 leading-tight break-words'>{group?.name}</h4>
                          {isCL && <span className='text-[8px] font-black uppercase text-amber-300 shrink-0'>3º→UEL</span>}
                        </div>
                        <div className='space-y-1'>
                          {sortedGroupTeams.map((t, i) => {
                            const isFirstTwo = i < 2;
                            const isThirdCL = isCL && i === 2;
                            return (
                              <div key={t.id} className={'flex items-center gap-1.5 px-1.5 py-0.5 rounded-sm ' + (t.id === activeComp.userTeamId ? 'bg-blue-600/40 border border-blue-400/50' : 'bg-black/30')}>
                                <span className={`text-[9px] font-black italic w-3 shrink-0 ${isFirstTwo ? 'text-emerald-400' : isThirdCL ? 'text-amber-400' : 'text-slate-500'}`}>{i+1}</span>
                                <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' isFlag={t.isFlag} />
                                <span className='text-[9.5px] font-bold uppercase italic text-white flex-grow leading-tight break-words'>{t.name}</span>
                                <span className='text-[9px] font-black text-emerald-400 tabular-nums shrink-0'>{t.pts}</span>
                              </div>
                            );
                          })}
                        </div>
                      </section>
                    );
                  })}
                </div>
              </div>
            )}

            {activeComp.type !== 'league' && activeComp.phase !== 'groups' && activeComp.phase !== 'swiss' && activeComp.bracket && (() => {
              const bracketPhaseKey = cupTournamentEnded || activeComp.phase === 'Terminado' ? 'Final' : activeComp.phase;
              const phaseMatches = activeComp.bracket[bracketPhaseKey];
              const isSwissComp = isSwissCustomComp(activeComp);
              return (
                <section className='flex-1 min-h-0 flex flex-col cn-stadium-panel rounded-lg p-2.5 shortland:p-2 shadow-lg overflow-hidden'>
                  <div className='flex items-center justify-between mb-1.5 shrink-0'>
                    <div>
                      <p className={`text-[8.5px] font-black uppercase tracking-widest ${activeCompId === 'C1' ? 'text-blue-300' : activeCompId === 'C4' ? 'text-emerald-300' : 'text-amber-400'}`}>
                        {activeCompId === 'C1'
                          ? 'UEFA Champions League · Eliminatorias'
                          : activeCompId === 'C3'
                          ? 'UEFA Europa League · Eliminatorias'
                          : activeCompId === 'C4'
                          ? 'UEFA Conference League · Eliminatorias'
                          : cupTournamentEnded
                          ? 'Cuadro Final'
                          : isSwissComp
                          ? 'Formato Suizo · Eliminatorias'
                          : 'Eliminatorias'}
                      </p>
                      <h3 className='text-xs font-black uppercase italic text-white flex items-center gap-1.5'>
                        <Swords size={12} className='text-amber-400' />
                        {cupTournamentEnded
                          ? 'Final · Torneo Concluido'
                          : bracketPhaseKey === 'RondaPreliminar' ? 'Ronda Preliminar' :
                            bracketPhaseKey === 'PrimeraRonda' ? '1ª Ronda' :
                            bracketPhaseKey === 'Dieciseisavos' ? (isSwissComp ? 'Play-offs (1/16)' : 'Dieciseisavos (1/16)') :
                            bracketPhaseKey === 'Octavos' ? 'Octavos de Final' :
                            bracketPhaseKey === 'Cuartos' ? 'Cuartos de Final' :
                            bracketPhaseKey === 'Semis' ? 'Semifinales' :
                            bracketPhaseKey === 'TercerPuesto' ? '3º Puesto' : 'Gran Final'}
                      </h3>
                    </div>
                    <button
                      onClick={() => setCompView('bracket')}
                      className='px-2 py-1 rounded-sm bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[8.5px] font-black uppercase tracking-wider border border-amber-400/30 transition-all flex items-center gap-1'
                    >
                      <span>Ver Llaves</span>
                      <ArrowRight size={10} />
                    </button>
                  </div>

                  {phaseMatches && (
                    <div className='space-y-1 flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar pr-0.5'>
                      {(Array.isArray(phaseMatches) ? phaseMatches : [phaseMatches]).map((m: any, mi: number) => {
                        if (!m) return null;
                        const h = activeComp.teams?.find((t: any) => t.id === m.hId);
                        const a = activeComp.teams?.find((t: any) => t.id === m.aId);
                        const isTwoLegged =
                          (activeCompId === 'C1' || activeCompId === 'C3' || activeCompId === 'C4' || isSwissTwoLeggedRound(activeComp, bracketPhaseKey)) &&
                          bracketPhaseKey !== 'Final' &&
                          bracketPhaseKey !== 'TercerPuesto';
                        const hasIda = m.sh !== null && m.sh !== undefined;
                        const hasVuelta = isTwoLegged && m.sh2 !== null && m.sh2 !== undefined;
                        const isUserMatch = h?.id === activeComp.userTeamId || a?.id === activeComp.userTeamId;

                        return (
                          <div key={mi} className={`p-1.5 rounded-md border transition-all ${isUserMatch ? 'bg-amber-950/35 border-amber-500/50' : 'bg-slate-900/65 border-white/10'}`}>
                            {m.label && (
                              <p className='text-[8px] font-bold text-amber-300/80 uppercase tracking-wider mb-0.5 leading-tight break-words'>{m.label}</p>
                            )}
                            <div className='flex items-center justify-between gap-2'>
                              <div className='flex items-center gap-1.5 min-w-0 flex-1'>
                                <Shield color1={h?.color1} color2={h?.color2} initial={h?.name} size='xs' isFlag={h?.isFlag} />
                                <span className={`text-[9.5px] font-black uppercase leading-tight break-words ${h?.id === activeComp.userTeamId ? 'text-amber-300' : 'text-slate-200'}`}>{h?.name || 'TBD'}</span>
                              </div>
                              <div className='text-[9.5px] font-black text-white tabular-nums shrink-0 px-1.5 py-0.5 bg-black/45 rounded-sm'>
                                {hasIda ? (isTwoLegged ? `${m.sh}-${m.sa}${hasVuelta ? ` (${m.sh + m.sh2}-${m.sa + m.sa2})` : ''}` : `${m.sh}-${m.sa}`) : 'VS'}
                              </div>
                              <div className='flex items-center gap-1.5 min-w-0 flex-1 justify-end'>
                                <span className={`text-[9.5px] font-black uppercase leading-tight break-words text-right ${a?.id === activeComp.userTeamId ? 'text-amber-300' : 'text-slate-200'}`}>{a?.name || 'TBD'}</span>
                                <Shield color1={a?.color1} color2={a?.color2} initial={a?.name} size='xs' isFlag={a?.isFlag} />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })()}
          </div>
        </div>
      </div>

      <CompetitionSubModals
        activeComp={activeComp}
        activeCompId={activeCompId}
        isLeague={isLeague}
        isDiv2={isDiv2}
        viewDiv={currentDiv}
        compView={compView}
        setCompView={setCompView}
        setView={setView}
        setViewDiv={setViewDiv}
        setActiveCompId={setActiveCompId}
        currentTeams={currentTeams}
        sortedTeams={sortedTeams}
        currentMatchday={currentMatchday}
        currentHistory={currentHistory}
        currentShowWinner={currentShowWinner}
        currentUserTeamId={currentUserTeamId}
        winner={winner}
        cupTournamentEnded={cupTournamentEnded}
        eliminatedModal={eliminatedModal}
        setEliminatedModal={setEliminatedModal}
        resetConfirmModal={resetConfirmModal}
        setResetConfirmModal={setResetConfirmModal}
        showChampionsHistory={showChampionsHistory}
        setShowChampionsHistory={setShowChampionsHistory}
        showNewsModal={showNewsModal}
        setShowNewsModal={setShowNewsModal}
        standingsView={standingsView}
        setStandingsView={setStandingsView}
        bracketRoundFilter={bracketRoundFilter}
        setBracketRoundFilter={setBracketRoundFilter}
        championModalDiv={championModalDiv}
        setChampionModalDiv={setChampionModalDiv}
        championModalTab={championModalTab}
        setChampionModalTab={setChampionModalTab}
        championModalBracketFilter={championModalBracketFilter}
        setChampionModalBracketFilter={setChampionModalBracketFilter}
        closeChampionModal={closeChampionModal}
        readyForPromotion={readyForPromotion}
        seasonReadyForNewSeason={seasonReadyForNewSeason}
        startNewGlobalSeason={startNewGlobalSeason}
        handlePromotionAndNewSeason={handlePromotionAndNewSeason}
        handleTotalReset={handleTotalReset}
        updateActiveComp={updateActiveComp}
        setMatchState={setMatchState}
        allLeaguesFinished={allLeaguesFinished}
        uelFinished={uelFinished}
        championsFinished={championsFinished}
        comps={comps}
        setComps={setComps}
        archive={archive}
        career={career}
        careerTeam={careerTeam}
        gameMode={gameMode}
        clubBank={clubBank}
        onSaveClubBank={onSaveClubBank}
      />
    </div>
  );
};
