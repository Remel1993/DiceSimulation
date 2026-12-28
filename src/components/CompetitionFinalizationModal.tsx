import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import {
  Trophy,
  ChevronLeft,
  X,
  Shield as ShieldIcon,
  ArrowUpCircle,
  ArrowDownCircle,
  RotateCcw,
  Globe,
  Medal,
  Award,
} from 'lucide-react';
import { CompetitionLogo } from './CompetitionLogo';
import { FmPromotionArrowIcon } from './ui/FmIcons';
import {
  computeClubTableStats,
  getLeagueZoneMeta,
  getLeagueZoneLegend,
} from '../lib/careerStandingsView';
import {
  computeCupPodium,
  computeCupTournamentStandings,
  formatSignedDiff,
} from '../lib/finalizationStandings';

interface CompetitionFinalizationModalProps {
  activeComp: any;
  activeCompId: string;
  isLeague: boolean;
  winner: any;
  currentUserTeamId?: any;
  championModalDiv: 1 | 2 | 3;
  setChampionModalDiv: (div: 1 | 2 | 3) => void;
  championModalTab: 'stats' | 'results' | 'bracket' | 'promotions';
  setChampionModalTab: (tab: 'stats' | 'results' | 'bracket' | 'promotions') => void;
  championModalBracketFilter: string;
  setChampionModalBracketFilter: (phase: string) => void;
  closeChampionModal: () => void;
  setShowChampionsHistory: (show: boolean) => void;
  readyForPromotion: boolean;
  seasonReadyForNewSeason: boolean;
  startNewGlobalSeason: () => void;
  handlePromotionAndNewSeason: () => void;
  handleTotalReset: (compId: string) => void;
  updateActiveComp: (patch: Record<string, any>) => void;
  setMatchState: (val: any) => void;
  setActiveCompId: (id: string) => void;
  setCompView: (view: string) => void;
  setView: (view: string) => void;
  allLeaguesFinished: boolean;
  uelFinished: boolean;
  championsFinished: boolean;
  comps: Record<string, any>;
  career: any;
  careerTeam: any;
  isWorldCupActive: (c2: any) => boolean;
  isStandaloneWorldCup?: boolean;
  sortStandings: (teams: any[]) => any[];
  getAuthenticTeamStats: (team: any) => any;
  ui: {
    Shield: React.ComponentType<any>;
    FormBadges: React.ComponentType<{ form: string[] }>;
    getLast5: (teamId: any, history: any[]) => string[];
  };
}

export const CompetitionFinalizationModal: React.FC<CompetitionFinalizationModalProps> = ({
  activeComp,
  activeCompId,
  isLeague,
  winner,
  currentUserTeamId,
  championModalDiv,
  setChampionModalDiv,
  championModalTab,
  setChampionModalTab,
  championModalBracketFilter,
  setChampionModalBracketFilter,
  closeChampionModal,
  setShowChampionsHistory,
  readyForPromotion,
  seasonReadyForNewSeason,
  startNewGlobalSeason,
  handlePromotionAndNewSeason,
  handleTotalReset,
  updateActiveComp,
  setMatchState,
  setActiveCompId,
  setCompView,
  setView,
  allLeaguesFinished,
  uelFinished,
  championsFinished,
  comps,
  career,
  careerTeam,
  isWorldCupActive,
  isStandaloneWorldCup = false,
  sortStandings,
  getAuthenticTeamStats,
  ui,
}) => {
  const { Shield, FormBadges, getLast5 } = ui;

  const sorted1 = activeComp?.teams ? sortStandings(activeComp.teams) : [];
  const sorted2 = activeComp?.teams2 ? sortStandings(activeComp.teams2) : [];
  const hasDiv3 = isLeague && Array.isArray(activeComp?.teams3) && activeComp.teams3.length > 0;
  const sorted3 = hasDiv3 ? sortStandings(activeComp.teams3) : [];
  const champion1 = sorted1[0];
  const champion2 = sorted2[0];
  const champion3 = sorted3[0];

  const effectiveDiv: 1 | 2 | 3 = (championModalDiv === 3 && hasDiv3) ? 3 : (championModalDiv === 2 ? 2 : 1);
  const finalBodyRef = useRef<HTMLDivElement | null>(null);
  const finalTableScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (finalBodyRef.current) {
      finalBodyRef.current.scrollTop = 0;
      finalBodyRef.current.scrollLeft = 0;
    }
    if (finalTableScrollRef.current) {
      finalTableScrollRef.current.scrollTop = 0;
      finalTableScrollRef.current.scrollLeft = 0;
    }
  }, [activeCompId, effectiveDiv, championModalTab]);

  const displayTeams = effectiveDiv === 3 ? sorted3 : effectiveDiv === 2 ? sorted2 : sorted1;
  const displayHistory = effectiveDiv === 3
    ? (activeComp?.history3 || [])
    : effectiveDiv === 2
      ? (activeComp?.history2 || [])
      : (activeComp?.history || []);
  const displayAllTeams = effectiveDiv === 3
    ? (activeComp?.teams3 || [])
    : effectiveDiv === 2
      ? (activeComp?.teams2 || [])
      : (activeComp?.teams || []);

  const relegated1 = sorted1.slice(-3);
  const promoted2 = sorted2.slice(0, 3);
  const relegated2 = sorted2.slice(-3);
  const promoted3 = sorted3.slice(0, 3);
  const newPromoted2Stats = promoted2.map((t: any) => getAuthenticTeamStats(t));
  const newRelegated1Stats = relegated1.map((t: any) => getAuthenticTeamStats(t));
  const newPromoted3Stats = promoted3.map((t: any) => getAuthenticTeamStats(t));
  const newRelegated2Stats = relegated2.map((t: any) => getAuthenticTeamStats(t));

  const modalWinner = isLeague
    ? (effectiveDiv === 3 ? champion3 : effectiveDiv === 2 ? champion2 : champion1)
    : winner;

  const isCustomTournament = Boolean(activeComp?.isCustomTournament || activeCompId === 'CUSTOM');
  const isWorldCup = !isCustomTournament && (activeCompId === 'C2' || Boolean(activeComp?.isWorldCup));
  const isCL = !isCustomTournament && activeCompId === 'C1';
  const hasGroups = !isLeague && Array.isArray(activeComp?.groups) && activeComp.groups.length > 0;
  const cupPodium = !isLeague ? computeCupPodium(activeComp, activeCompId) : null;
  const cupStandingsRows = !isLeague && !hasGroups ? computeCupTournamentStandings(activeComp, activeCompId) : [];

  const divUserId = isLeague
    ? (effectiveDiv === 3
      ? (career?.active && career?.compId === activeCompId && career?.div === 3 ? career.teamId : activeComp?.userTeamId3)
      : effectiveDiv === 2
        ? (career?.active && career?.compId === activeCompId && career?.div === 2 ? career.teamId : activeComp?.userTeamId2)
        : (career?.active && career?.compId === activeCompId && career?.div === 1 ? career.teamId : activeComp?.userTeamId))
    : (currentUserTeamId ?? activeComp?.userTeamId);

  const legendItems = isLeague && !isCustomTournament ? getLeagueZoneLegend(displayTeams.length || 20, effectiveDiv, activeCompId) : [];

  const tabs = [
    { key: 'stats', label: 'Clasificación' },
    { key: 'results', label: 'Resultados' },
    ...(!isLeague ? [{ key: 'bracket', label: 'Llaves' }] : []),
    ...(isLeague && !isCustomTournament ? [{ key: 'promotions', label: 'Asc/Desc' }] : []),
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className='fixed inset-0 z-[60] bg-[#030c06]/58 flex items-center justify-center p-1 sm:p-3 shortland:p-1'
    >
      <div
        role='dialog'
        aria-modal='true'
        aria-label={`Finalización ${activeComp?.name || 'Competición'}`}
        className='w-full max-w-5xl h-[96dvh] sm:h-[92dvh] shortland:h-[97dvh] bg-[#06180d]/82 sim-modal-shell border border-amber-400/35 rounded-md shadow-[0_24px_70px_rgba(0,0,0,0.92)] flex flex-col overflow-hidden'
      >
        {/* HEADER RESPONSIVE: 2 filas limpias en móvil vertical, 1 fila en sm+ */}
        <div className='shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2 shortland:px-2.5 shortland:py-1 bg-[#0b2817]/72 border-b border-emerald-400/20'>
          <div className='flex items-center justify-between gap-2 min-w-0 flex-1'>
            <div className='flex items-center gap-2 min-w-0 flex-1'>
              <button
                type='button'
                data-sfx='back'
                onClick={() => closeChampionModal()}
                aria-label='Atrás'
                className='px-2 py-1.5 shortland:py-1 bg-[#041109]/90 hover:bg-slate-800 text-amber-300 hover:text-white rounded-sm border border-amber-400/35 active:scale-95 transition-all flex items-center gap-1 text-[10px] font-black uppercase tracking-wider shrink-0 cursor-pointer'
                title='Cerrar ventana y volver a la competición'
              >
                <ChevronLeft size={14} />
                <span className='hidden sm:inline'>Atrás</span>
              </button>
              <div className='w-7 h-7 shortland:w-6 shortland:h-6 rounded-sm bg-white border border-slate-200/90 p-0.5 flex items-center justify-center shrink-0'>
                <CompetitionLogo compId={activeCompId} size={20} showBackground={false} />
              </div>
              <div className='min-w-0 flex-1'>
                <div className='flex items-center gap-1.5 min-w-0'>
                  <Trophy size={13} className='text-amber-400 shrink-0' />
                  <h1 className='text-xs sm:text-sm font-black italic uppercase tracking-tight text-amber-300 leading-tight break-words'>
                    ¡CAMPEÓN! · {activeComp?.name}
                  </h1>
                </div>
                <p className='text-[8.5px] font-bold uppercase tracking-widest text-emerald-300/90 leading-tight break-words shortland:hidden'>
                  {isLeague
                    ? (isCustomTournament ? 'Cuadro Final · Liga Personalizada' : `Cuadro Final · ${effectiveDiv}ª División`)
                    : isWorldCup
                      ? 'Torneo Mundial Finalizado'
                      : 'Torneo Finalizado'}
                </p>
              </div>
            </div>

            <div className='flex sm:hidden items-center gap-1 shrink-0'>
              <button
                type='button'
                onClick={() => setShowChampionsHistory(true)}
                className='p-1.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 rounded-sm text-amber-300 active:scale-95 transition-all flex items-center justify-center cursor-pointer'
                title='Ver Historial y Palmarés'
                aria-label='Ver Historial y Palmarés'
              >
                <Trophy size={12} className='text-amber-400 shrink-0' />
              </button>
              <button
                type='button'
                onClick={() => closeChampionModal()}
                aria-label='Cerrar modal de finalización'
                className='p-1.5 bg-white/5 hover:bg-rose-500/20 rounded-sm text-slate-300 hover:text-rose-200 active:scale-95 transition-all border border-white/15 hover:border-rose-400/40 cursor-pointer'
              >
                <X size={15} />
              </button>
            </div>
          </div>

          <div className={`items-center gap-1.5 shrink-0 ${isLeague && !isCustomTournament ? 'flex justify-between sm:justify-end' : 'hidden sm:flex'}`}>
            {isLeague && !isCustomTournament && (
              <div className={`grid ${hasDiv3 ? 'grid-cols-3' : 'grid-cols-2'} sm:flex w-full sm:w-auto bg-[#041109] p-0.5 rounded-sm border border-emerald-400/25 gap-0.5`}>
                <button
                  type='button'
                  onClick={() => setChampionModalDiv(1)}
                  className={`px-2 py-1 text-[9.5px] font-black uppercase italic rounded-xs transition-all cursor-pointer border text-center ${
                    effectiveDiv === 1 ? 'bg-[#0c321c] text-white border-emerald-400/50' : 'text-slate-300 hover:text-white border-transparent'
                  }`}
                >
                  1ª
                </button>
                <button
                  type='button'
                  onClick={() => setChampionModalDiv(2)}
                  className={`px-2 py-1 text-[9.5px] font-black uppercase italic rounded-xs transition-all cursor-pointer border text-center ${
                    effectiveDiv === 2 ? 'bg-[#08262e] text-cyan-200 border-cyan-400/50' : 'text-slate-300 hover:text-white border-transparent'
                  }`}
                >
                  2ª
                </button>
                {hasDiv3 && (
                  <button
                    type='button'
                    onClick={() => setChampionModalDiv(3)}
                    className={`px-2 py-1 text-[9.5px] font-black uppercase italic rounded-xs transition-all cursor-pointer border text-center ${
                      effectiveDiv === 3 ? 'bg-[#261a08] text-amber-200 border-amber-400/50' : 'text-slate-300 hover:text-white border-transparent'
                    }`}
                  >
                    3ª
                  </button>
                )}
              </div>
            )}

            <button
              type='button'
              onClick={() => setShowChampionsHistory(true)}
              className='hidden sm:flex px-2 py-1.5 shortland:py-1 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 rounded-sm text-[9.5px] font-black uppercase tracking-wider text-amber-300 active:scale-95 transition-all items-center gap-1 cursor-pointer'
              title='Ver Historial y Palmarés'
            >
              <Trophy size={12} className='text-amber-400 shrink-0' />
              <span>Palmarés</span>
            </button>

            <button
              type='button'
              onClick={() => closeChampionModal()}
              aria-label='Cerrar modal de finalización'
              className='hidden sm:flex p-1.5 shortland:p-1 bg-white/5 hover:bg-rose-500/20 rounded-sm text-slate-300 hover:text-rose-200 active:scale-95 transition-all border border-white/15 hover:border-rose-400/40 cursor-pointer'
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* BARRA COMPACTA: CAMPEÓN + TABS (EN HORIZONTAL COMPARTEN UNA FILA PARA DAR MÁXIMO ESPACIO A LAS TABLAS) */}
        <div className='shrink-0 px-2.5 sm:px-3.5 py-1.5 shortland:py-1 bg-[#041109]/95 border-b border-emerald-400/15 flex flex-col land:flex-row md:flex-row md:items-center justify-between gap-1.5'>
          {/* Champion Showcase Compacto */}
          <div className='flex items-center justify-between gap-2 bg-gradient-to-r from-amber-500/15 via-[#092214] to-[#05140b] border border-amber-400/35 rounded-sm px-2.5 py-1.5 shortland:py-1 min-w-0 flex-1'>
            <div className='flex items-center gap-2 min-w-0'>
              <Shield
                color1={modalWinner?.color1}
                color2={modalWinner?.color2}
                initial={modalWinner?.name}
                size='xs'
                isFlag={modalWinner?.isFlag}
              />
              <div className='min-w-0'>
                <div className='flex flex-wrap items-center gap-1.5'>
                  <span className='text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-xs bg-amber-400 text-[#041109] shrink-0'>
                    Campeón
                  </span>
                  <h2 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>
                    {modalWinner?.name || 'Por definir'}
                  </h2>
                </div>
              </div>
            </div>

            {modalWinner && (
              <div className='flex items-center gap-1 shrink-0 tabular-nums'>
                {isLeague || (Number(modalWinner.p) || 0) > 0 ? (
                  <>
                    <span className='text-[9.5px] font-black bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded-xs border border-amber-400/35'>
                      {modalWinner.pts} PTS
                    </span>
                    <span className='hidden sm:inline text-[9.5px] font-bold bg-[#05140b] text-slate-200 px-1.5 py-0.5 rounded-xs border border-white/10'>
                      {modalWinner.w}V-{modalWinner.d}E-{modalWinner.l}D
                    </span>
                    <span className='hidden md:inline text-[9.5px] font-bold bg-[#05140b] text-emerald-300 px-1.5 py-0.5 rounded-xs border border-white/10'>
                      {modalWinner.gf}:{modalWinner.ga}
                    </span>
                  </>
                ) : cupPodium?.finalScoreText ? (
                  <span className='text-[9.5px] font-black bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-xs border border-amber-400/35'>
                    Final {cupPodium.finalScoreText}
                  </span>
                ) : null}
              </div>
            )}
          </div>

          {/* Tabs */}
          <div
            role='tablist'
            aria-label='Vistas de finalización'
            className='flex bg-[#05140b] rounded-sm border border-emerald-400/20 p-0.5 shrink-0'
          >
            {tabs.map(tab => (
              <button
                key={tab.key}
                type='button'
                role='tab'
                aria-selected={championModalTab === tab.key}
                onClick={() => setChampionModalTab(tab.key as any)}
                className={`flex-1 land:flex-initial px-2.5 sm:px-3 py-1.5 shortland:py-1 text-[9.5px] sm:text-[10px] font-black uppercase italic tracking-wider rounded-xs transition-all whitespace-nowrap cursor-pointer border ${
                  championModalTab === tab.key
                    ? 'bg-[#241c09] text-amber-200 border-amber-400/50 shadow-sm'
                    : 'text-slate-300 hover:text-white border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* CONTENIDO PRINCIPAL SCROLLEABLE */}
        <div
          ref={finalBodyRef}
          className={
            championModalTab === 'stats' && isLeague
              ? 'flex-1 min-h-0 flex flex-col overflow-hidden p-2.5 sm:p-3.5 shortland:p-2'
              : 'flex-1 min-h-0 overflow-y-auto overscroll-y-contain [touch-action:pan-x_pan-y] custom-scrollbar p-2.5 pb-4 sm:p-3.5 sm:pb-4 shortland:p-2 shortland:pb-3'
          }
        >
          {/* TAB: CLASIFICACIÓN */}
          {championModalTab === 'stats' && (
            <div className={isLeague ? 'flex-1 min-h-0 flex flex-col space-y-2.5' : 'space-y-2.5'}>
              {isLeague ? (
                <>
                  <div className='shrink-0 flex items-center justify-between gap-2'>
                    <h3 className='text-[11px] sm:text-xs font-black uppercase italic tracking-wider text-emerald-300'>
                      Clasificación Final{isCustomTournament ? '' : ` · ${effectiveDiv}ª División`}
                    </h3>
                    <span className='text-[9.5px] font-bold text-slate-400 tabular-nums'>
                      {displayTeams.length} clubes
                    </span>
                  </div>

                  <div ref={finalTableScrollRef} className='flex-1 min-h-0 bg-[#05140b] rounded-md border border-emerald-400/25 overflow-auto overscroll-x-contain [touch-action:pan-x_pan-y] custom-scrollbar shadow-inner pb-1'>
                    <table className='w-full text-left border-collapse min-w-[404px] sm:min-w-[590px]'>
                      <thead className='sticky top-0 z-30 bg-[#092214]'>
                        <tr className='bg-[#092214] border-b border-emerald-400/20 text-[9px] sm:text-[9.5px] font-black uppercase tracking-wider text-slate-300'>
                          <th className='sticky top-0 left-0 z-50 bg-[#092214] px-1 py-2 text-center w-[28px] min-w-[28px] sm:w-[34px] sm:min-w-[34px]'>#</th>
                          <th className='sticky top-0 left-[28px] sm:left-[34px] z-50 bg-[#092214] px-1.5 sm:px-2 py-2 w-[98px] min-w-[98px] max-w-[98px] sm:w-auto sm:min-w-[204px] sm:max-w-none border-r border-emerald-400/15'>Club</th>
                          <th className='sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-2 text-center w-[22px] sm:w-[34px]'>PJ</th>
                          <th className='sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-2 text-center w-[21px] sm:w-[32px] text-emerald-300'>G</th>
                          <th className='sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-2 text-center w-[21px] sm:w-[32px]'>E</th>
                          <th className='sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-2 text-center w-[21px] sm:w-[32px] text-rose-300'>P</th>
                          <th className='sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-2 text-center w-[28px] sm:w-[40px] text-amber-300'>PTS</th>
                          <th className='sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-2 text-center w-[26px] sm:w-[38px]'>DG</th>
                          <th className='sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-2 text-center w-[23px] sm:w-[34px]'>GF</th>
                          <th className='sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-2 text-center w-[23px] sm:w-[34px]'>GC</th>
                          <th className='sticky top-0 z-30 bg-[#092214] px-1.5 sm:px-2 py-2 text-center min-w-[88px] sm:min-w-[100px]'>Últ. 5</th>
                        </tr>
                      </thead>
                      <tbody className='divide-y divide-white/[0.06]'>
                        {displayTeams.map((t: any, i: number) => {
                          const rank = i + 1;
                          const isUser = divUserId != null && t.id === divUserId;
                          const zoneMeta = isCustomTournament
                            ? {
                                markerClass: rank === 1 ? 'bg-amber-400' : 'bg-transparent',
                                rankClass: rank === 1 ? 'text-amber-300' : 'text-slate-300'
                              }
                            : getLeagueZoneMeta(rank, displayTeams.length, effectiveDiv, activeCompId);
                          const stats = computeClubTableStats(t);
                          const form = getLast5(t.id, displayHistory);

                          const stickyBg = isUser
                            ? 'bg-[#144428]'
                            : i % 2 === 1
                              ? 'bg-[#081d11]'
                              : 'bg-[#05140b]';
                          const rowBg = isUser
                            ? 'bg-[#144428]'
                            : i % 2 === 1
                              ? 'bg-[#081d11]/85 hover:bg-[#0e311d]'
                              : 'bg-transparent hover:bg-white/[0.04]';

                          return (
                            <tr key={t.id} className={`${rowBg} transition-colors`}>
                              <td className={`sticky left-0 z-20 ${stickyBg} px-0.5 sm:px-1 py-1.5 sm:py-2 text-center w-[28px] min-w-[28px] sm:w-[34px] sm:min-w-[34px]`}>
                                <div className='flex items-center justify-center gap-0.5 sm:gap-1'>
                                  <span className={`w-[2px] sm:w-[2.5px] h-3.5 rounded-xs shrink-0 ${zoneMeta.markerClass}`} />
                                  <span className={`text-[9.5px] sm:text-[10px] font-black tabular-nums ${zoneMeta.rankClass}`}>
                                    {rank}
                                  </span>
                                </div>
                              </td>
                              <td className={`sticky left-[28px] sm:left-[34px] z-20 ${stickyBg} px-1 sm:px-2 py-1.5 sm:py-2 w-[98px] min-w-[98px] max-w-[98px] sm:w-auto sm:min-w-[204px] sm:max-w-none border-r border-white/10`}>
                                <div className='flex items-center gap-1 sm:gap-1.5 min-w-0'>
                                  <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' isFlag={t.isFlag} />
                                  <span className={`text-[9.5px] sm:text-[10.5px] font-black uppercase italic break-words sm:whitespace-nowrap leading-[1.1] ${
                                    isUser ? 'text-amber-300' : rank === 1 ? 'text-yellow-200' : 'text-white'
                                  }`}>
                                    {t.name}
                                  </span>
                                  {rank === 1 && <Trophy size={9} className='text-amber-400 shrink-0 hidden sm:inline' aria-label='Campeón' />}
                                  {isUser && <span className='text-[7.5px] font-black uppercase text-sky-300 shrink-0'>TÚ</span>}
                                </div>
                              </td>
                              <td className='px-0.5 sm:px-1.5 py-1.5 sm:py-2 text-center text-[9.5px] sm:text-[10.5px] font-bold text-slate-200 tabular-nums'>
                                {stats.played}
                              </td>
                              <td className='px-0.5 sm:px-1.5 py-1.5 sm:py-2 text-center text-[9.5px] sm:text-[10.5px] font-bold text-emerald-300 tabular-nums'>
                                {stats.won}
                              </td>
                              <td className='px-0.5 sm:px-1.5 py-1.5 sm:py-2 text-center text-[9.5px] sm:text-[10.5px] font-bold text-slate-300 tabular-nums'>
                                {stats.drawn}
                              </td>
                              <td className='px-0.5 sm:px-1.5 py-1.5 sm:py-2 text-center text-[9.5px] sm:text-[10.5px] font-bold text-rose-300 tabular-nums'>
                                {stats.lost}
                              </td>
                              <td className='px-0.5 sm:px-1.5 py-1.5 sm:py-2 text-center text-[10px] sm:text-[11px] font-black text-amber-300 tabular-nums'>
                                {stats.pts}
                              </td>
                              <td className={`px-0.5 sm:px-1.5 py-1.5 sm:py-2 text-center text-[9.5px] sm:text-[10.5px] font-bold tabular-nums ${
                                stats.gd > 0 ? 'text-emerald-300' : stats.gd < 0 ? 'text-rose-300' : 'text-slate-400'
                              }`}>
                                {stats.gdText}
                              </td>
                              <td className='px-0.5 sm:px-1.5 py-1.5 sm:py-2 text-center text-[9.5px] sm:text-[10.5px] font-semibold text-slate-300 tabular-nums'>
                                {stats.gf}
                              </td>
                              <td className='px-0.5 sm:px-1.5 py-1.5 sm:py-2 text-center text-[9.5px] sm:text-[10.5px] font-semibold text-slate-400 tabular-nums'>
                                {stats.ga}
                              </td>
                              <td className='px-1.5 sm:px-2 py-1.5 sm:py-2'>
                                <FormBadges form={form} />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Leyenda de zonas */}
                  <div className='shrink-0 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[9.5px] font-semibold text-slate-300 px-0.5'>
                    <div className='flex flex-wrap items-center gap-x-3.5 gap-y-1'>
                      {legendItems.map(item => (
                        <div key={item.zone} className='flex items-center gap-1.5'>
                          <span className={`w-2 h-2 rounded-xs shrink-0 ${item.dotClass}`} />
                          <span className='font-bold text-white tabular-nums'>{item.range}</span>
                          <span className='text-slate-400'>{item.label}</span>
                        </div>
                      ))}
                    </div>
                    <span className='text-slate-400 text-[9px]'>G: Ganados · E: Empates · P: Perdidos</span>
                  </div>
                </>
              ) : (
                <>
                  {/* PODIO DEL TORNEO (COPA DEL MUNDO / CHAMPIONS / EUROPA LEAGUE) */}
                  {cupPodium && (cupPodium.champion || cupPodium.runnerUp) && (
                    <div className={`grid gap-2 ${cupPodium.thirdPlace ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'}`}>
                      {cupPodium.champion && (
                        <div className='bg-[#092214] border border-amber-400/40 rounded-sm px-2.5 py-2 flex items-center gap-2 min-w-0'>
                          <Trophy size={15} className='text-amber-400 shrink-0' />
                          <Shield
                            color1={cupPodium.champion.color1}
                            color2={cupPodium.champion.color2}
                            initial={cupPodium.champion.name}
                            size='xs'
                            isFlag={cupPodium.champion.isFlag}
                          />
                          <div className='min-w-0 flex-1'>
                            <p className='text-[8px] font-black uppercase tracking-wider text-amber-300'>1º Campeón</p>
                            <p className='text-[11px] font-black uppercase italic text-white leading-tight break-words'>{cupPodium.champion.name}</p>
                          </div>
                          {cupPodium.finalScoreText && (
                            <span className='text-[9px] font-black text-amber-200 bg-black/40 px-1.5 py-0.5 rounded-xs border border-amber-400/25 shrink-0 tabular-nums'>
                              {cupPodium.finalScoreText}
                            </span>
                          )}
                        </div>
                      )}

                      {cupPodium.runnerUp && (
                        <div className='bg-[#081d11] border border-slate-400/30 rounded-sm px-2.5 py-2 flex items-center gap-2 min-w-0'>
                          <Medal size={15} className='text-slate-300 shrink-0' />
                          <Shield
                            color1={cupPodium.runnerUp.color1}
                            color2={cupPodium.runnerUp.color2}
                            initial={cupPodium.runnerUp.name}
                            size='xs'
                            isFlag={cupPodium.runnerUp.isFlag}
                          />
                          <div className='min-w-0 flex-1'>
                            <p className='text-[8px] font-black uppercase tracking-wider text-slate-300'>2º Subcampeón</p>
                            <p className='text-[11px] font-black uppercase italic text-slate-100 leading-tight break-words'>{cupPodium.runnerUp.name}</p>
                          </div>
                        </div>
                      )}

                      {cupPodium.thirdPlace && (
                        <div className='bg-[#081d11] border border-amber-600/35 rounded-sm px-2.5 py-2 flex items-center gap-2 min-w-0'>
                          <Award size={15} className='text-amber-500 shrink-0' />
                          <Shield
                            color1={cupPodium.thirdPlace.color1}
                            color2={cupPodium.thirdPlace.color2}
                            initial={cupPodium.thirdPlace.name}
                            size='xs'
                            isFlag={cupPodium.thirdPlace.isFlag}
                          />
                          <div className='min-w-0 flex-1'>
                            <p className='text-[8px] font-black uppercase tracking-wider text-amber-400'>3º Puesto</p>
                            <p className='text-[11px] font-black uppercase italic text-slate-100 leading-tight break-words'>{cupPodium.thirdPlace.name}</p>
                          </div>
                          {cupPodium.thirdScoreText && (
                            <span className='text-[9px] font-black text-slate-200 bg-black/40 px-1.5 py-0.5 rounded-xs border border-white/10 shrink-0 tabular-nums'>
                              {cupPodium.thirdScoreText}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {hasGroups ? (
                    <>
                      <div className='flex items-center justify-between gap-2 pt-0.5'>
                        <h3 className='text-[11px] sm:text-xs font-black uppercase italic tracking-wider text-emerald-300'>
                          Fase de Grupos · {activeComp.groups.length} Grupos
                        </h3>
                        <span className='text-[9.5px] font-bold text-slate-400'>
                          {isWorldCup ? 'Selecciones' : 'Clubes'}
                        </span>
                      </div>

                      <div className='grid grid-cols-1 md:grid-cols-2 land:grid-cols-2 gap-2.5'>
                        {(activeComp.groups || []).map((group: any, gi: number) => {
                          const groupTeams = sortStandings(
                            (activeComp.teams || []).filter(
                              (t: any) => Array.isArray(group.teamIds) && group.teamIds.includes(t.id)
                            )
                          );

                          return (
                            <div
                              key={gi}
                              className='bg-[#05140b] rounded-md border border-emerald-400/25 overflow-hidden shadow-md'
                            >
                              <div className='bg-[#092214] px-2.5 py-1.5 border-b border-emerald-400/20 flex items-center justify-between gap-2'>
                                <h4 className='text-[10.5px] font-black uppercase italic text-sky-300 flex items-center gap-1.5'>
                                  <ShieldIcon size={11} className='text-emerald-400 shrink-0' />
                                  {group.name}
                                </h4>
                                <span className='text-[8px] font-bold uppercase tracking-wider text-emerald-300/80'>
                                  1º–2º {(activeComp.groups || []).length === 2 ? 'Semifinales' : (activeComp.groups || []).length === 4 ? 'Cuartos' : 'Octavos'}{isCL ? ' · 3º UEL' : ''}
                                </span>
                              </div>

                              <div className='overflow-x-auto overscroll-x-contain custom-scrollbar'>
                                <table className='w-full text-left border-collapse min-w-[390px]'>
                                  <thead>
                                    <tr className='bg-[#071b10] border-b border-white/10 text-[8.5px] font-black uppercase tracking-wider text-slate-400'>
                                      <th className='sticky left-0 z-30 bg-[#071b10] px-1.5 py-1.5 text-center w-[28px] min-w-[28px]'>#</th>
                                      <th className='sticky left-[28px] z-30 bg-[#071b10] px-2 py-1.5 min-w-[152px] sm:min-w-[176px] border-r border-emerald-400/15'>
                                        {isWorldCup ? 'Selección' : 'Club'}
                                      </th>
                                      <th className='px-1.5 py-1.5 text-center w-[26px]'>PJ</th>
                                      <th className='px-1 py-1.5 text-center w-[24px] text-emerald-300'>G</th>
                                      <th className='px-1 py-1.5 text-center w-[24px]'>E</th>
                                      <th className='px-1 py-1.5 text-center w-[24px] text-rose-300'>P</th>
                                      <th className='px-1.5 py-1.5 text-center w-[32px] text-amber-300'>PTS</th>
                                      <th className='px-1.5 py-1.5 text-center w-[30px]'>DG</th>
                                      <th className='px-1 py-1.5 text-center w-[26px]'>GF</th>
                                      <th className='px-1 py-1.5 text-center w-[26px]'>GC</th>
                                    </tr>
                                  </thead>
                                  <tbody className='divide-y divide-white/[0.06]'>
                                    {groupTeams.map((t: any, i: number) => {
                                      const rank = i + 1;
                                      const isQual = rank <= 2;
                                      const isThirdCL = isCL && rank === 3;
                                      const isUser = divUserId != null && t.id === divUserId;

                                      const markerClass = isQual
                                        ? (isCL ? 'bg-sky-400' : 'bg-emerald-400')
                                        : isThirdCL
                                          ? 'bg-amber-400'
                                          : 'bg-transparent';
                                      const rankClass = isQual
                                        ? (isCL ? 'text-sky-300' : 'text-emerald-300')
                                        : isThirdCL
                                          ? 'text-amber-300'
                                          : 'text-slate-400';

                                      const stickyBg = isUser
                                        ? 'bg-[#144428]'
                                        : i % 2 === 1
                                          ? 'bg-[#081d11]'
                                          : 'bg-[#05140b]';
                                      const rowBg = isUser
                                        ? 'bg-[#144428]'
                                        : i % 2 === 1
                                          ? 'bg-[#081d11]/85'
                                          : 'bg-transparent';

                                      const gd = (Number(t.gf) || 0) - (Number(t.ga) || 0);
                                      const gdText = formatSignedDiff(t.gf, t.ga);

                                      return (
                                        <tr key={t.id} className={rowBg}>
                                          <td className={`sticky left-0 z-20 ${stickyBg} px-1 py-1.5 text-center w-[28px] min-w-[28px]`}>
                                            <div className='flex items-center justify-center gap-1'>
                                              <span className={`w-[2.5px] h-3.5 rounded-xs shrink-0 ${markerClass}`} />
                                              <span className={`text-[9.5px] font-black tabular-nums ${rankClass}`}>
                                                {rank}
                                              </span>
                                            </div>
                                          </td>
                                          <td className={`sticky left-[28px] z-20 ${stickyBg} px-2 py-1.5 min-w-[152px] sm:min-w-[176px] border-r border-white/10`}>
                                            <div className='flex items-center gap-1.5 min-w-0'>
                                              <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' isFlag={t.isFlag} />
                                              <span className={`text-[9.5px] sm:text-[10px] font-black uppercase italic whitespace-nowrap leading-tight ${
                                                isUser ? 'text-amber-300' : isQual ? 'text-white' : 'text-slate-300'
                                              }`}>
                                                {t.name}
                                              </span>
                                              {isUser && (
                                                <span className='text-[7px] font-black uppercase text-sky-300 shrink-0'>TÚ</span>
                                              )}
                                            </div>
                                          </td>
                                          <td className='px-1.5 py-1.5 text-center text-[9.5px] font-bold text-slate-200 tabular-nums'>{t.p}</td>
                                          <td className='px-1 py-1.5 text-center text-[9.5px] font-bold text-emerald-300 tabular-nums'>{t.w}</td>
                                          <td className='px-1 py-1.5 text-center text-[9.5px] font-bold text-slate-300 tabular-nums'>{t.d}</td>
                                          <td className='px-1 py-1.5 text-center text-[9.5px] font-bold text-rose-300 tabular-nums'>{t.l}</td>
                                          <td className='px-1.5 py-1.5 text-center text-[10px] font-black text-amber-300 tabular-nums'>{t.pts}</td>
                                          <td className={`px-1.5 py-1.5 text-center text-[9.5px] font-bold tabular-nums ${
                                            gd > 0 ? 'text-emerald-300' : gd < 0 ? 'text-rose-300' : 'text-slate-400'
                                          }`}>
                                            {gdText}
                                          </td>
                                          <td className='px-1 py-1.5 text-center text-[9.5px] font-semibold text-slate-300 tabular-nums'>{t.gf}</td>
                                          <td className='px-1 py-1.5 text-center text-[9.5px] font-semibold text-slate-400 tabular-nums'>{t.ga}</td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Leyenda de grupos */}
                      <div className='flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[9.5px] font-semibold text-slate-300 px-0.5'>
                        <div className='flex flex-wrap items-center gap-x-3.5 gap-y-1'>
                          <div className='flex items-center gap-1.5'>
                            <span className={`w-2 h-2 rounded-xs shrink-0 ${isCL ? 'bg-sky-400' : 'bg-emerald-400'}`} />
                            <span className='font-bold text-white'>1º–2º</span>
                            <span className='text-slate-400'>
                              {(activeComp.groups || []).length === 2 ? 'Semifinales' : (activeComp.groups || []).length === 4 ? 'Cuartos de Final' : 'Octavos de Final'}
                            </span>
                          </div>
                          {isCL && (
                            <div className='flex items-center gap-1.5'>
                              <span className='w-2 h-2 rounded-xs shrink-0 bg-amber-400' />
                              <span className='font-bold text-white'>3º</span>
                              <span className='text-slate-400'>Repesca Europa League</span>
                            </div>
                          )}
                        </div>
                        <span className='text-slate-400 text-[9px]'>G: Ganados · E: Empates · P: Perdidos</span>
                      </div>
                    </>
                  ) : (
                    /* COPA POR ELIMINATORIA DIRECTA (EJ. EUROPA LEAGUE C3) */
                    <div className='space-y-2.5'>
                      <div className='flex items-center justify-between gap-2'>
                        <h3 className='text-[11px] sm:text-xs font-black uppercase italic tracking-wider text-amber-300'>
                          Clasificación Final del Torneo · Eliminatoria Directa
                        </h3>
                        <span className='text-[9.5px] font-bold text-slate-400 tabular-nums'>
                          {cupStandingsRows.length} clubes
                        </span>
                      </div>

                      <div className='bg-[#05140b] rounded-md border border-emerald-400/25 overflow-x-auto overscroll-x-contain custom-scrollbar shadow-inner'>
                        <table className='w-full text-left border-collapse min-w-[565px]'>
                          <thead>
                            <tr className='bg-[#092214] border-b border-emerald-400/20 text-[9px] font-black uppercase tracking-wider text-slate-300'>
                              <th className='sticky left-0 z-30 bg-[#092214] px-1.5 py-2 text-center w-[34px] min-w-[34px]'>#</th>
                              <th className='sticky left-[34px] z-30 bg-[#092214] px-2 py-2 min-w-[164px] sm:min-w-[204px] border-r border-emerald-400/15'>Club</th>
                              <th className='px-2 py-2 text-left min-w-[96px]'>Fase</th>
                              <th className='px-1.5 py-2 text-center w-[32px]'>PJ</th>
                              <th className='px-1.5 py-2 text-center w-[30px] text-emerald-300'>G</th>
                              <th className='px-1.5 py-2 text-center w-[30px]'>E</th>
                              <th className='px-1.5 py-2 text-center w-[30px] text-rose-300'>P</th>
                              <th className='px-1.5 py-2 text-center w-[38px] text-amber-300'>PTS</th>
                              <th className='px-1.5 py-2 text-center w-[36px]'>DG</th>
                              <th className='px-1.5 py-2 text-center w-[32px]'>GF</th>
                              <th className='px-1.5 py-2 text-center w-[32px]'>GC</th>
                            </tr>
                          </thead>
                          <tbody className='divide-y divide-white/[0.06]'>
                            {cupStandingsRows.map((row, idx) => {
                              const t = row.team;
                              const isUser = divUserId != null && t.id === divUserId;
                              const isTop = row.rank === 1;
                              const isFinalist = row.rank === 2;
                              const isSemi = row.stageLabel === 'Semifinales';

                              const markerClass = isTop
                                ? 'bg-amber-400'
                                : isFinalist
                                  ? 'bg-slate-300'
                                  : isSemi
                                    ? 'bg-emerald-400'
                                    : 'bg-transparent';
                              const stickyBg = isUser
                                ? 'bg-[#144428]'
                                : idx % 2 === 1
                                  ? 'bg-[#081d11]'
                                  : 'bg-[#05140b]';
                              const rowBg = isUser
                                ? 'bg-[#144428]'
                                : idx % 2 === 1
                                  ? 'bg-[#081d11]/85'
                                  : 'bg-transparent';

                              return (
                                <tr key={t.id} className={rowBg}>
                                  <td className={`sticky left-0 z-20 ${stickyBg} px-1 py-1.5 text-center w-[34px] min-w-[34px]`}>
                                    <div className='flex items-center justify-center gap-1'>
                                      <span className={`w-[2.5px] h-3.5 rounded-xs shrink-0 ${markerClass}`} />
                                      <span className={`text-[10px] font-black tabular-nums ${
                                        isTop ? 'text-amber-300' : isFinalist ? 'text-slate-200' : 'text-slate-400'
                                      }`}>
                                        {row.rank}
                                      </span>
                                    </div>
                                  </td>
                                  <td className={`sticky left-[34px] z-20 ${stickyBg} px-2 py-1.5 min-w-[164px] sm:min-w-[204px] border-r border-white/10`}>
                                    <div className='flex items-center gap-1.5 min-w-0'>
                                      <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' isFlag={t.isFlag} />
                                      <span className={`text-[10px] font-black uppercase italic whitespace-nowrap leading-tight ${
                                        isUser ? 'text-amber-300' : isTop ? 'text-yellow-200' : 'text-white'
                                      }`}>
                                        {t.name}
                                      </span>
                                      {isTop && <Trophy size={10} className='text-amber-400 shrink-0' />}
                                      {isUser && <span className='text-[7.5px] font-black uppercase text-sky-300 shrink-0'>TÚ</span>}
                                    </div>
                                  </td>
                                  <td className='px-2 py-1.5'>
                                    <span className={`inline-block text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded-xs border ${
                                      isTop
                                        ? 'bg-amber-500/20 text-amber-300 border-amber-400/35'
                                        : isFinalist
                                          ? 'bg-slate-400/15 text-slate-200 border-slate-400/30'
                                          : isSemi
                                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                                            : 'bg-black/35 text-slate-300 border-white/10'
                                    }`}>
                                      {row.stageLabel}
                                    </span>
                                  </td>
                                  <td className='px-1.5 py-1.5 text-center text-[10px] font-bold text-slate-200 tabular-nums'>{row.played}</td>
                                  <td className='px-1.5 py-1.5 text-center text-[10px] font-bold text-emerald-300 tabular-nums'>{row.won}</td>
                                  <td className='px-1.5 py-1.5 text-center text-[10px] font-bold text-slate-300 tabular-nums'>{row.drawn}</td>
                                  <td className='px-1.5 py-1.5 text-center text-[10px] font-bold text-rose-300 tabular-nums'>{row.lost}</td>
                                  <td className='px-1.5 py-1.5 text-center text-[10.5px] font-black text-amber-300 tabular-nums'>{row.pts}</td>
                                  <td className={`px-1.5 py-1.5 text-center text-[10px] font-bold tabular-nums ${
                                    row.gd > 0 ? 'text-emerald-300' : row.gd < 0 ? 'text-rose-300' : 'text-slate-400'
                                  }`}>
                                    {row.gdText}
                                  </td>
                                  <td className='px-1.5 py-1.5 text-center text-[10px] font-semibold text-slate-300 tabular-nums'>{row.gf}</td>
                                  <td className='px-1.5 py-1.5 text-center text-[10px] font-semibold text-slate-400 tabular-nums'>{row.ga}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* TAB: RESULTADOS */}
          {championModalTab === 'results' && (
            <div className='space-y-2.5'>
              <div className='flex items-center justify-between'>
                <h3 className='text-[11px] sm:text-xs font-black uppercase italic tracking-wider text-emerald-300'>
                  Historial Completo de Resultados
                </h3>
                <span className='text-[9.5px] font-bold text-slate-400 tabular-nums'>
                  {displayHistory.reduce((acc: number, h: any) => acc + (h.results?.length || 0), 0)} partidos
                </span>
              </div>

              {displayHistory.length === 0 ? (
                <div className='bg-[#05140b] rounded-md p-8 text-center text-slate-400 text-xs font-bold border border-emerald-400/20'>
                  No hay resultados registrados en esta competición.
                </div>
              ) : (
                <div className='space-y-2.5'>
                  {displayHistory.map((h: any, i: number) => {
                    const dayStr = String(h.day ?? '');
                    const isKnockoutDay = ['Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'Tercer Puesto', 'Final'].some(k => dayStr.includes(k));
                    const rawDay = dayStr.replace(/^Jornada\s+/i, '');
                    const dayTitle = isKnockoutDay
                      ? (dayStr.includes('·') ? dayStr : `Eliminatoria · ${dayStr}`)
                      : `Jornada ${rawDay}`;

                    return (
                      <div key={i} className='bg-[#05140b] rounded-md p-2.5 sm:p-3 border border-emerald-400/20 space-y-2'>
                        <div className='flex items-center justify-between pb-1.5 border-b border-white/10'>
                          <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-xs border ${
                            isKnockoutDay
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/35'
                              : 'bg-sky-500/20 text-sky-300 border-sky-500/35'
                          }`}>
                            {dayTitle}
                          </span>
                          <span className='text-[9px] font-bold text-slate-400 tabular-nums'>
                            {h.results?.length || 0} {h.results?.length === 1 ? 'partido' : 'partidos'}
                          </span>
                        </div>

                        <div className='grid grid-cols-1 md:grid-cols-2 gap-1.5'>
                          {Array.isArray(h.results) && h.results.map((r: any, ri: number) => {
                            const home = displayAllTeams.find((t: any) => t.id === r.hId);
                            const away = displayAllTeams.find((t: any) => t.id === r.aId);
                            const homeWon = r.sh > r.sa || (r.penH !== null && r.penH !== undefined && r.penH > r.penA);
                            const awayWon = r.sa > r.sh || (r.penA !== null && r.penA !== undefined && r.penA > r.penH);
                            const isTie = r.sh === r.sa && (r.penH === null || r.penH === undefined);
                            const isCareerMatchHere = activeCompId === career?.compId ? (r.hId === careerTeam?.id || r.aId === careerTeam?.id) : false;
                            const isUserMatch =
                              isCareerMatchHere ||
                              (activeCompId === 'C1' && (r.hId === activeComp?.careerTeamId || r.aId === activeComp?.careerTeamId)) ||
                              r.hId === activeComp?.userTeamId ||
                              r.aId === activeComp?.userTeamId;

                            return (
                              <div
                                key={ri}
                                className={`flex items-center justify-between px-2.5 py-2 rounded-sm border transition-all ${
                                  isUserMatch
                                    ? 'bg-[#144428]/85 border-sky-400/50'
                                    : 'bg-[#081d11]/85 border-white/10'
                                }`}
                              >
                                <div className='flex items-center gap-1.5 flex-1 min-w-0 pr-2'>
                                  <Shield color1={home?.color1} color2={home?.color2} initial={home?.name} size='xs' isFlag={home?.isFlag} />
                                  <span className={`text-[9.5px] font-black uppercase leading-tight break-words ${
                                    homeWon ? 'text-white' : isTie ? 'text-slate-300' : 'text-slate-400'
                                  }`}>
                                    {home?.name || 'Local'}
                                  </span>
                                </div>

                                <div className='shrink-0 text-center px-2 py-0.5 bg-[#041109] rounded-xs border border-white/15'>
                                  <span className='text-[11px] font-black tracking-widest text-white tabular-nums'>
                                    {r.sh} - {r.sa}
                                  </span>
                                  {r.penH !== null && r.penH !== undefined && (
                                    <span className='block text-[7.5px] font-black text-amber-400 tabular-nums'>
                                      ({r.penH}-{r.penA} pen)
                                    </span>
                                  )}
                                </div>

                                <div className='flex items-center justify-end gap-1.5 flex-1 min-w-0 pl-2 text-right'>
                                  <span className={`text-[9.5px] font-black uppercase leading-tight break-words ${
                                    awayWon ? 'text-white' : isTie ? 'text-slate-300' : 'text-slate-400'
                                  }`}>
                                    {away?.name || 'Visitante'}
                                  </span>
                                  <Shield color1={away?.color1} color2={away?.color2} initial={away?.name} size='xs' isFlag={away?.isFlag} />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB: LLAVES */}
          {championModalTab === 'bracket' && !isLeague && activeComp?.bracket && (
            <div className='space-y-2.5'>
              <div className='flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar'>
                {['ALL', 'Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'TercerPuesto', 'Final']
                  .filter(p => p === 'ALL' || activeComp.bracket[p])
                  .map(rk => (
                    <button
                      key={rk}
                      type='button'
                      onClick={() => setChampionModalBracketFilter(rk)}
                      className={`px-2.5 py-1 rounded-sm text-[9px] font-black uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                        championModalBracketFilter === rk
                          ? 'bg-[#241c09] text-amber-200 border border-amber-400/50'
                          : 'bg-[#092214] text-slate-300 hover:text-white border border-emerald-400/20'
                      }`}
                    >
                      {rk === 'ALL' ? 'Todas' : rk === 'TercerPuesto' ? '3º Puesto' : rk}
                    </button>
                  ))}
              </div>

              <div className={`${
                championModalBracketFilter === 'ALL'
                  ? 'flex gap-3 overflow-x-auto custom-scrollbar pb-2'
                  : 'grid grid-cols-1 md:grid-cols-2 gap-3'
              }`}>
                {['Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'TercerPuesto', 'Final']
                  .filter(p => activeComp.bracket[p] && (championModalBracketFilter === 'ALL' || championModalBracketFilter === p))
                  .map(phase => {
                    const isChampions = activeCompId === 'C1' || activeCompId === 'C3' || activeCompId === 'C4';
                    const isTwoLegged = isChampions && phase !== 'Final' && phase !== 'TercerPuesto';
                    return (
                      <div key={phase} className={`${championModalBracketFilter === 'ALL' ? 'min-w-[260px] sm:min-w-[285px] flex-shrink-0' : 'w-full'} space-y-2`}>
                        <div className='flex items-center justify-between bg-[#092214] px-2.5 py-1.5 rounded-sm border border-emerald-400/25'>
                          <h4 className='text-[10px] font-black uppercase text-sky-300'>
                            {phase === 'Dieciseisavos' ? 'Dieciseisavos (1/16)' : phase === 'TercerPuesto' ? 'Tercer Puesto' : phase}
                          </h4>
                          {isTwoLegged ? (
                            <div className='flex items-center gap-2 text-[7.5px] font-black uppercase tracking-wider text-slate-400'>
                              <span className='w-5 text-center'>Ida</span>
                              <span className='w-5 text-center'>Vta</span>
                              <span className='w-6 text-center text-amber-300'>Glob</span>
                            </div>
                          ) : (
                            <span className='text-[8px] font-bold text-amber-300 uppercase'>Partido Único</span>
                          )}
                        </div>

                        <div className='grid grid-cols-1 gap-2'>
                          {(Array.isArray(activeComp.bracket[phase]) ? activeComp.bracket[phase] : [activeComp.bracket[phase]])
                            .filter((m: any) => m !== null)
                            .map((m: any, mi: number) => {
                              const h = (activeComp.teams || []).find((t: any) => t.id === m.hId);
                              const a = (activeComp.teams || []).find((t: any) => t.id === m.aId);
                              let bWinner: any = null;
                              const hasIda = m.sh !== null && m.sh !== undefined;
                              const hasVuelta = isTwoLegged && m.sh2 !== null && m.sh2 !== undefined;
                              const totH = (m.sh || 0) + (m.sh2 || 0);
                              const totA = (m.sa || 0) + (m.sa2 || 0);

                              if (isTwoLegged ? hasVuelta : hasIda) {
                                if (isTwoLegged) {
                                  if (totH > totA) bWinner = h;
                                  else if (totA > totH) bWinner = a;
                                  else if (m.penH !== null && m.penH !== undefined && m.penA !== null && m.penA !== undefined && m.penH !== m.penA) bWinner = m.penH > m.penA ? h : a;
                                } else {
                                  if (m.sh > m.sa) bWinner = h;
                                  else if (m.sa > m.sh) bWinner = a;
                                  else if (m.penH !== null && m.penH !== undefined && m.penA !== null && m.penA !== undefined && m.penH !== m.penA) bWinner = m.penH > m.penA ? h : a;
                                }
                              }

                              return (
                                <div key={mi} className='bg-[#05140b] rounded-sm p-2.5 border border-emerald-400/20 flex flex-col gap-1.5'>
                                  <div className='flex justify-between items-center py-0.5'>
                                    <div className='flex items-center gap-1.5 flex-1 min-w-0 pr-1'>
                                      <Shield color1={h?.color1} color2={h?.color2} initial={h?.name} size='xs' isFlag={h?.isFlag} />
                                      <span className={`text-[9.5px] font-black uppercase italic leading-tight break-words ${bWinner?.id === h?.id ? 'text-amber-300' : h ? 'text-slate-100' : 'text-slate-500'}`}>
                                        {h?.name || 'TBD'}
                                      </span>
                                    </div>
                                    {isTwoLegged ? (
                                      <div className='flex items-center gap-1.5 tabular-nums text-[9px] shrink-0 font-bold'>
                                        <span className={`w-5 text-center py-0.5 rounded-xs ${hasIda ? 'bg-black/50 text-slate-200' : 'text-slate-600'}`}>{hasIda ? m.sh : '—'}</span>
                                        <span className={`w-5 text-center py-0.5 rounded-xs ${hasVuelta ? 'bg-black/50 text-slate-200' : 'text-slate-600'}`}>{hasVuelta ? m.sh2 : '—'}</span>
                                        <span className={`w-6 text-center py-0.5 rounded-xs font-black ${hasVuelta ? (bWinner?.id === h?.id ? 'bg-amber-400 text-[#041109]' : 'bg-[#092214] text-slate-300') : 'text-slate-600'}`}>
                                          {hasVuelta ? totH : '—'}
                                        </span>
                                        {hasVuelta && m.penH !== null && m.penH !== undefined && (
                                          <span className='text-amber-400 text-[7.5px] font-black'>({m.penH})</span>
                                        )}
                                      </div>
                                    ) : (
                                      <div className='flex items-center gap-1 tabular-nums text-[10px] font-black'>
                                        <span className={`px-2 py-0.5 rounded-xs ${hasIda ? (bWinner?.id === h?.id ? 'bg-amber-400 text-[#041109]' : 'bg-[#092214] text-slate-200') : 'text-slate-600'}`}>
                                          {hasIda ? m.sh : '—'}
                                        </span>
                                        {m.penH !== null && m.penH !== undefined && <span className='text-amber-400 text-[7.5px]'>({m.penH})</span>}
                                      </div>
                                    )}
                                  </div>

                                  <div className='flex justify-between items-center py-0.5 border-t border-white/5'>
                                    <div className='flex items-center gap-1.5 flex-1 min-w-0 pr-1'>
                                      <Shield color1={a?.color1} color2={a?.color2} initial={a?.name} size='xs' isFlag={a?.isFlag} />
                                      <span className={`text-[9.5px] font-black uppercase italic leading-tight break-words ${bWinner?.id === a?.id ? 'text-amber-300' : a ? 'text-slate-100' : 'text-slate-500'}`}>
                                        {a?.name || 'TBD'}
                                      </span>
                                    </div>
                                    {isTwoLegged ? (
                                      <div className='flex items-center gap-1.5 tabular-nums text-[9px] shrink-0 font-bold'>
                                        <span className={`w-5 text-center py-0.5 rounded-xs ${hasIda ? 'bg-black/50 text-slate-200' : 'text-slate-600'}`}>{hasIda ? m.sa : '—'}</span>
                                        <span className={`w-5 text-center py-0.5 rounded-xs ${hasVuelta ? 'bg-black/50 text-slate-200' : 'text-slate-600'}`}>{hasVuelta ? m.sa2 : '—'}</span>
                                        <span className={`w-6 text-center py-0.5 rounded-xs font-black ${hasVuelta ? (bWinner?.id === a?.id ? 'bg-amber-400 text-[#041109]' : 'bg-[#092214] text-slate-300') : 'text-slate-600'}`}>
                                          {hasVuelta ? totA : '—'}
                                        </span>
                                        {hasVuelta && m.penA !== null && m.penA !== undefined && (
                                          <span className='text-amber-400 text-[7.5px] font-black'>({m.penA})</span>
                                        )}
                                      </div>
                                    ) : (
                                      <div className='flex items-center gap-1 tabular-nums text-[10px] font-black'>
                                        <span className={`px-2 py-0.5 rounded-xs ${hasIda ? (bWinner?.id === a?.id ? 'bg-amber-400 text-[#041109]' : 'bg-[#092214] text-slate-200') : 'text-slate-600'}`}>
                                          {hasIda ? m.sa : '—'}
                                        </span>
                                        {m.penA !== null && m.penA !== undefined && <span className='text-amber-400 text-[7.5px]'>({m.penA})</span>}
                                      </div>
                                    )}
                                  </div>

                                  {bWinner && (
                                    <div className='pt-1 border-t border-white/10 flex items-center justify-between gap-2 text-[8.5px] font-black uppercase text-emerald-400'>
                                      <span className='shrink-0'>{phase === 'Final' ? '🏆 Campeón:' : phase === 'TercerPuesto' ? '🥉 3º Puesto:' : 'Avanza:'}</span>
                                      <span className='text-amber-300 text-right leading-tight break-words'>{bWinner.name}</span>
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
            </div>
          )}

          {/* TAB: ASCENSOS Y DESCENSOS */}
          {championModalTab === 'promotions' && isLeague && (
            <div className='space-y-2.5 text-left'>
              <div className='grid grid-cols-1 md:grid-cols-2 gap-2.5'>
                <div className='bg-[#05140b] border border-emerald-500/30 p-3 rounded-md'>
                  <h4 className='text-[10.5px] font-black uppercase italic text-emerald-400 mb-2 flex items-center gap-1.5'>
                    <ArrowUpCircle size={14} /> Ascienden a 1ª División
                  </h4>
                  <div className='space-y-1.5'>
                    {promoted2.map((t: any, i: number) => (
                      <div key={t.id} className='flex items-center gap-2 bg-[#081d11] p-2 rounded-sm border border-emerald-400/15'>
                        <span className='text-[10px] font-black text-emerald-300 w-3.5 tabular-nums'>{i + 1}</span>
                        <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' />
                        <span className='text-[10px] font-black uppercase italic text-white leading-tight break-words flex-1 min-w-0'>{t.name}</span>
                        <span className='text-[9px] font-bold text-slate-400 tabular-nums shrink-0'>{t.att}/{t.opp}/{t.def}</span>
                        <span className='text-[9px] text-emerald-400 shrink-0'>→</span>
                        <span className='text-[9px] font-black text-emerald-300 tabular-nums shrink-0'>
                          {newPromoted2Stats[i]?.att}/{newPromoted2Stats[i]?.opp}/{newPromoted2Stats[i]?.def}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className='bg-[#05140b] border border-rose-500/30 p-3 rounded-md'>
                  <h4 className='text-[10.5px] font-black uppercase italic text-rose-400 mb-2 flex items-center gap-1.5'>
                    <ArrowDownCircle size={14} /> Descienden a 2ª División
                  </h4>
                  <div className='space-y-1.5'>
                    {relegated1.map((t: any, i: number) => (
                      <div key={t.id} className='flex items-center gap-2 bg-[#081d11] p-2 rounded-sm border border-rose-400/15'>
                        <span className='text-[10px] font-black text-rose-300 w-3.5 shrink-0'>↓</span>
                        <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' />
                        <span className='text-[10px] font-black uppercase italic text-white leading-tight break-words flex-1 min-w-0'>{t.name}</span>
                        <span className='text-[9px] font-bold text-slate-400 tabular-nums'>{t.att}/{t.opp}/{t.def}</span>
                        <span className='text-[9px] text-rose-400'>→</span>
                        <span className='text-[9px] font-black text-rose-300 tabular-nums'>
                          {newRelegated1Stats[i]?.att}/{newRelegated1Stats[i]?.opp}/{newRelegated1Stats[i]?.def}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {hasDiv3 && (
                <div className='grid grid-cols-1 md:grid-cols-2 gap-2.5'>
                  <div className='bg-[#05140b] border border-emerald-500/30 p-3 rounded-md'>
                    <h4 className='text-[10.5px] font-black uppercase italic text-emerald-400 mb-2 flex items-center gap-1.5'>
                      <ArrowUpCircle size={14} /> Ascienden a 2ª División
                    </h4>
                    <div className='space-y-1.5'>
                      {promoted3.map((t: any, i: number) => (
                        <div key={t.id} className='flex items-center gap-2 bg-[#081d11] p-2 rounded-sm border border-emerald-400/15'>
                          <span className='text-[10px] font-black text-emerald-300 w-3.5 tabular-nums'>{i + 1}</span>
                          <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' />
                          <span className='text-[10px] font-black uppercase italic text-white leading-tight break-words flex-1 min-w-0'>{t.name}</span>
                          <span className='text-[9px] font-bold text-slate-400 tabular-nums shrink-0'>{t.att}/{t.opp}/{t.def}</span>
                          <span className='text-[9px] text-emerald-400 shrink-0'>→</span>
                          <span className='text-[9px] font-black text-emerald-300 tabular-nums shrink-0'>
                            {newPromoted3Stats[i]?.att}/{newPromoted3Stats[i]?.opp}/{newPromoted3Stats[i]?.def}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className='bg-[#05140b] border border-rose-500/30 p-3 rounded-md'>
                    <h4 className='text-[10.5px] font-black uppercase italic text-rose-400 mb-2 flex items-center gap-1.5'>
                      <ArrowDownCircle size={14} /> Descienden a 3ª División
                    </h4>
                    <div className='space-y-1.5'>
                      {relegated2.map((t: any, i: number) => (
                        <div key={t.id} className='flex items-center gap-2 bg-[#081d11] p-2 rounded-sm border border-rose-400/15'>
                          <span className='text-[10px] font-black text-rose-300 w-3.5 shrink-0'>↓</span>
                          <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' />
                          <span className='text-[10px] font-black uppercase italic text-white leading-tight break-words flex-1 min-w-0'>{t.name}</span>
                          <span className='text-[9px] font-bold text-slate-400 tabular-nums'>{t.att}/{t.opp}/{t.def}</span>
                          <span className='text-[9px] text-rose-400'>→</span>
                          <span className='text-[9px] font-black text-rose-300 tabular-nums'>
                            {newRelegated2Stats[i]?.att}/{newRelegated2Stats[i]?.opp}/{newRelegated2Stats[i]?.def}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* FOOTER COMPACTO */}
        <div className='shrink-0 px-2.5 sm:px-3.5 py-2 shortland:py-1.5 border-t border-emerald-400/20 bg-[#041109]'>
          {isCustomTournament ? (
            <div className='flex items-center gap-2'>
              <button
                type='button'
                onClick={() => closeChampionModal()}
                className='flex-1 bg-slate-800/90 hover:bg-slate-700 border border-white/15 text-slate-200 py-2 rounded-sm text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer'
              >
                Cerrar
              </button>
              <button
                type='button'
                onClick={() => {
                  setChampionModalTab('stats');
                  setChampionModalDiv(1);
                  handleTotalReset(activeCompId);
                  updateActiveComp({ showWinner: false });
                }}
                className='flex-[2] cn-primary-cta py-2 rounded-sm text-[10px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
              >
                <RotateCcw size={13} /> Nueva Edición
              </button>
            </div>
          ) : isLeague && readyForPromotion && championModalTab !== 'promotions' ? (
            <div className='flex items-center gap-2'>
              <button
                type='button'
                onClick={() => closeChampionModal()}
                className='flex-1 bg-slate-800/90 hover:bg-slate-700 border border-white/15 text-slate-200 py-2 rounded-sm text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer'
              >
                Cerrar
              </button>
              <button
                type='button'
                onClick={() => setChampionModalTab('promotions')}
                className='flex-[2] bg-[#07242c]/90 hover:bg-[#0b3540] text-cyan-200 border border-cyan-400/45 py-2 rounded-sm text-[10px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
              >
                <FmPromotionArrowIcon size={14} className='text-cyan-300' /> Ver Ascensos y Descensos
              </button>
            </div>
          ) : isLeague && readyForPromotion && championModalTab === 'promotions' ? (
            <div className='space-y-1.5'>
              {!seasonReadyForNewSeason && (
                <p className='text-[9px] font-black uppercase italic text-amber-300 text-center leading-tight'>
                  {!allLeaguesFinished
                    ? '⏳ Otras ligas siguen en juego'
                    : !uelFinished
                      ? '🏆 Resuelve la Europa League para completar la temporada global'
                      : !championsFinished
                        ? '🏆 Resuelve la Champions League para completar la temporada global'
                        : '🏆 Resuelve la Copa del Mundo en curso para cerrar la temporada'}
                </p>
              )}
              <div className='flex flex-wrap items-center gap-1.5'>
                <button
                  type='button'
                  onClick={() => closeChampionModal()}
                  className='px-3 py-2 bg-slate-800/90 hover:bg-slate-700 border border-white/15 text-slate-200 rounded-sm text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer'
                >
                  Cerrar
                </button>

                {seasonReadyForNewSeason ? (
                  <button
                    type='button'
                    onClick={() => {
                      setChampionModalTab('stats');
                      setChampionModalDiv(1);
                      startNewGlobalSeason();
                    }}
                    className='flex-1 cn-primary-cta py-2 px-3 rounded-sm text-[10px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                  >
                    <RotateCcw size={14} /> Nueva Temporada Global
                  </button>
                ) : (
                  <>
                    <button
                      type='button'
                      onClick={() => {
                        setChampionModalTab('stats');
                        setChampionModalDiv(1);
                        handlePromotionAndNewSeason();
                      }}
                      className='flex-1 cn-primary-cta py-2 px-3 rounded-sm text-[10px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                    >
                      <RotateCcw size={14} /> Aplicar Ascensos y Nueva Temporada
                    </button>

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
                        className='px-3 py-2 bg-[#092214] hover:bg-[#0e311d] text-white rounded-sm text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 border border-amber-500/35 cursor-pointer'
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
                        className='px-3 py-2 bg-[#092214] hover:bg-[#0e311d] text-white rounded-sm text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 border border-sky-500/35 cursor-pointer'
                      >
                        <Trophy size={13} className='text-sky-300' /> Ir a Champions League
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
                        className='px-3 py-2 bg-[#092214] hover:bg-[#0e311d] text-white rounded-sm text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 border border-sky-500/35 cursor-pointer'
                      >
                        <Globe size={13} className='text-sky-300' /> Ir a Copa Mundial
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          ) : !isLeague ? (
            <div className='flex items-center gap-2'>
              <button
                type='button'
                onClick={() => closeChampionModal()}
                className='flex-1 bg-slate-800/90 hover:bg-slate-700 border border-white/15 text-slate-200 py-2 rounded-sm text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer'
              >
                Cerrar
              </button>
              <button
                type='button'
                disabled={Boolean(career?.active && !(!isStandaloneWorldCup && (activeCompId === 'C1' || activeCompId === 'C3' || activeCompId === 'C4' || activeCompId === 'C2') && seasonReadyForNewSeason))}
                title={career?.active && !seasonReadyForNewSeason ? 'Bloqueado durante el Modo Carrera activo: completa la temporada para iniciar la siguiente.' : undefined}
                onClick={() => {
                  if (career?.active && !seasonReadyForNewSeason) return;
                  setChampionModalTab('stats');
                  setChampionModalDiv(1);
                  if (!isStandaloneWorldCup && (activeCompId === 'C1' || activeCompId === 'C3' || activeCompId === 'C4' || activeCompId === 'C2') && seasonReadyForNewSeason) {
                    startNewGlobalSeason();
                  } else {
                    handleTotalReset(activeCompId);
                    updateActiveComp({ showWinner: false });
                  }
                }}
                className={`flex-[2] py-2 rounded-sm text-[10px] font-black uppercase italic tracking-wider shadow-lg transition-all flex items-center justify-center gap-1.5 ${
                  career?.active && !seasonReadyForNewSeason
                    ? 'bg-slate-800/70 text-slate-400 border border-white/10 cursor-not-allowed opacity-65'
                    : 'cn-primary-cta active:scale-95 cursor-pointer'
                }`}
              >
                <RotateCcw size={13} />
                {!isStandaloneWorldCup && (activeCompId === 'C1' || activeCompId === 'C3' || activeCompId === 'C4' || activeCompId === 'C2') && seasonReadyForNewSeason
                  ? 'Nueva Temporada Global'
                  : career?.active && !seasonReadyForNewSeason
                    ? 'Carrera Activa · Bloqueado'
                    : isStandaloneWorldCup
                      ? 'Nueva Copa del Mundo'
                      : activeCompId === 'C2'
                        ? 'Nueva Edición Mundial'
                        : 'Nueva Edición'}
              </button>
            </div>
          ) : (
            <button
              type='button'
              onClick={() => closeChampionModal()}
              className='w-full cn-primary-cta py-2 rounded-sm text-[10.5px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all cursor-pointer'
            >
              Continuar
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
};
