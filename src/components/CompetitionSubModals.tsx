import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  RotateCcw, AlertTriangle, X, Shield as ShieldIcon, Trophy, ArrowRight, Check
} from 'lucide-react';
import { generateLeagueSchedule, sortStandings } from '@/lib/leagueEngine';
import { getAutoFillData } from '@/lib/knockoutEngine';
import { generateNews } from '@/lib/newsGenerator';
import { resolveKnockoutMatchWinnerId } from '@/lib/cupResolution';
import { isWorldCupActive } from '@/lib/seasonSync';
import { getAuthenticTeamStats } from '@/lib/teamStats';
import {
  generateSwissPots,
  getSwissStandingsMeta,
  isSwissCustomComp,
  isSwissTwoLeggedRound
} from '@/lib/swissEngine';
import { getLeagueZoneMeta, getLeagueZoneLegend } from '@/lib/careerStandingsView';
import { Shield, FormBadges, getLast5, GameModal, NewsIcon } from './ui/GameUI';
import { FmPressIcon } from './ui/FmIcons';
import { ChampionsHistoryModal } from './ChampionsHistoryModal';
import { ConfigPanel } from './ConfigPanel';
import { CompetitionLogo } from './CompetitionLogo';
import { CompetitionFinalizationModal } from './CompetitionFinalizationModal';
import { ModalBackgroundLayer } from './ui/ModalBackgroundLayer';

export interface CompetitionSubModalsProps {
  activeComp: any;
  activeCompId: string;
  isLeague: boolean;
  isDiv2: boolean;
  viewDiv?: 1 | 2 | 3;
  compView: string;
  setCompView: (v: string) => void;
  setView: (v: string) => void;
  setViewDiv: (d: 1 | 2 | 3) => void;
  setActiveCompId: (id: any) => void;
  currentTeams: any[];
  sortedTeams: any[];
  currentMatchday: number;
  currentHistory: any[];
  currentShowWinner: boolean;
  currentUserTeamId: any;
  winner: any;
  cupTournamentEnded: boolean;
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
  closeChampionModal: () => void;
  readyForPromotion: boolean;
  seasonReadyForNewSeason: boolean;
  startNewGlobalSeason: (origin?: string) => void;
  handlePromotionAndNewSeason: () => void;
  handleTotalReset: (compId?: string) => void;
  updateActiveComp: (draft: any) => void;
  setMatchState: (ms: any) => void;
  allLeaguesFinished: boolean;
  uelFinished: boolean;
  championsFinished: boolean;
  comps: Record<string, any>;
  setComps: React.Dispatch<React.SetStateAction<Record<string, any>>>;
  archive: any[];
  career: any;
  careerTeam: any;
  gameMode: string;
  clubBank?: any;
  onSaveClubBank?: (next: any) => void;
}

export const CompetitionSubModals: React.FC<CompetitionSubModalsProps> = ({
  activeComp,
  activeCompId,
  isLeague,
  isDiv2,
  viewDiv,
  compView,
  setCompView,
  setView,
  setViewDiv,
  setActiveCompId,
  currentTeams,
  sortedTeams,
  currentMatchday,
  currentHistory,
  currentShowWinner,
  currentUserTeamId,
  winner,
  cupTournamentEnded,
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
  closeChampionModal,
  readyForPromotion,
  seasonReadyForNewSeason,
  startNewGlobalSeason,
  handlePromotionAndNewSeason,
  handleTotalReset,
  updateActiveComp,
  setMatchState,
  allLeaguesFinished,
  uelFinished,
  championsFinished,
  comps,
  setComps,
  archive,
  career,
  careerTeam,
  gameMode,
  clubBank,
  onSaveClubBank
}) => {
  const currentDiv: 1 | 2 | 3 = isLeague ? (viewDiv ?? (isDiv2 ? 2 : 1)) : 1;
  const isCustomTournament = Boolean(activeComp?.isCustomTournament || activeCompId === 'CUSTOM');
  const isSwissComp = isSwissCustomComp(activeComp);
  const hasDiv3 = !isCustomTournament && isLeague && Array.isArray(activeComp?.teams3) && activeComp.teams3.length > 0;
  const statsTableScrollRef = useRef<HTMLDivElement | null>(null);
  const [swissStatsTab, setSwissStatsTab] = useState<'table' | 'pots'>('table');

  useEffect(() => {
    if (statsTableScrollRef.current) {
      statsTableScrollRef.current.scrollTop = 0;
      statsTableScrollRef.current.scrollLeft = 0;
    }
  }, [compView, activeCompId, currentDiv, standingsView, swissStatsTab]);

  return (
    <>
      {/* ELIMINATED & REPESCA MODAL - Switch team or jump to Europa League */}
      <AnimatePresence>
        {eliminatedModal && activeComp && activeComp.type !== 'league' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }} className='fixed inset-0 z-[70] flex items-center justify-center p-2.5 sm:p-4 bg-black/55'>
            <motion.div initial={{ scale: 0.97, y: 8 }} animate={{ scale: 1, y: 0 }} transition={{ duration: 0.12 }} className={`bg-[#06180d]/84 sim-modal-shell w-full max-w-sm land:max-w-md rounded-md border shadow-2xl relative overflow-hidden max-h-[94dvh] flex flex-col ${eliminatedModal.isRepesca ? 'border-amber-500/45 shadow-amber-500/20' : 'border-red-500/40'}`}>
              <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent ${eliminatedModal.isRepesca ? 'via-amber-500' : 'via-red-500'} to-transparent`} />
              <div className='p-3.5 text-center shrink-0 border-b border-white/10'>
                {eliminatedModal.isRepesca ? (
                  <>
                    <div className='flex items-center justify-center gap-2.5 mb-1.5'>
                      <div className='w-10 h-10 rounded-sm bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0'>
                        <CompetitionLogo compId='C3' size={26} />
                      </div>
                      <div className='text-left'>
                        <h2 className='text-base font-black italic uppercase text-amber-400 leading-tight'>¡Repesca a Europa League!</h2>
                        <p className='text-[10.5px] font-bold text-slate-200'>
                          <span className='text-amber-300 uppercase font-black'>{eliminatedModal.userTeam?.name || 'tu club'}</span> · 3.º en Champions
                        </p>
                      </div>
                    </div>
                    <p className='text-[9.5px] font-medium text-amber-200/85 bg-amber-950/40 p-2 rounded-sm border border-amber-500/25'>
                      {isSwissCustomComp(activeComp)
                        ? 'Fin de la participación europea esta temporada.'
                        : <>🛡️ Obtienes plaza de repesca para disputar la <span className='font-black text-amber-300'>UEFA Europa League</span>.</>}
                    </p>
                  </>
                ) : (
                  <>
                    <div className='flex items-center justify-center gap-2 mb-1'>
                      <AlertTriangle size={22} className='text-red-400 shrink-0' />
                      <h2 className='text-base font-black italic uppercase text-red-400'>¡Eliminado!</h2>
                    </div>
                    <p className='text-[10.5px] font-bold text-slate-300'>Eliminado en <span className='text-red-300 uppercase'>{eliminatedModal.phase}</span> · Elige un club para seguir.</p>
                  </>
                )}
              </div>
              <div className='overflow-y-auto flex-1 min-h-0 p-3 custom-scrollbar'>
                {eliminatedModal.isRepesca && (
                  <div className='mb-4 space-y-2'>
                    <button
                      onClick={() => {
                        const uTeam = eliminatedModal.userTeam;
                        setComps(prev => {
                          const next = { ...prev };
                          let uel = next['C3'];
                          if (!uel || !Array.isArray(uel.teams) || uel.teams.length === 0) {
                            uel = getAutoFillData('C3', next, uTeam?.name ? [uTeam.name] : []);
                          }
                          let uelTeams = [...(uel.teams || [])];
                          const found = uelTeams.find((t: any) => t.name === uTeam?.name || t.id === uTeam?.id);
                          let targetUserTeamId = found ? found.id : 1;
                          if (!found && uTeam) {
                            if (uelTeams.length > 0) {
                              uelTeams[0] = { ...uTeam, id: uelTeams[0].id, clOrigin: 'Champions League (3º Repesca)' };
                              targetUserTeamId = uelTeams[0].id;
                            } else {
                              uelTeams = [{ ...uTeam, id: 1, clOrigin: 'Champions League (3º Repesca)' }];
                              targetUserTeamId = 1;
                            }
                          }
                          next['C3'] = {
                            ...uel,
                            teams: uelTeams,
                            userTeamId: targetUserTeamId
                          };
                          return next;
                        });
                        setEliminatedModal(null);
                        setActiveCompId('C3');
                        setCompView('main');
                        setView('competition');
                      }}
                      className='w-full flex items-center justify-center gap-2 p-2.5 rounded-sm cn-primary-cta font-black uppercase text-[10.5px] tracking-wider shadow-lg active:scale-95 transition-all cursor-pointer'
                    >
                      <CompetitionLogo compId='C3' size={16} />
                      <span>Jugar Europa League con {eliminatedModal.userTeam?.name}</span>
                    </button>
                    <div className='flex items-center gap-2 my-2'>
                      <div className='h-px bg-white/10 flex-grow' />
                      <span className='text-[8px] font-black uppercase text-slate-400 tracking-wider'>O continuar en Champions</span>
                      <div className='h-px bg-white/10 flex-grow' />
                    </div>
                  </div>
                )}

                <div className='grid gap-1.5'>
                  {(() => {
                    const bracket = activeComp.bracket;
                    const nextPhase = activeComp.phase;
                    let remainingTeams: any[] = [];

                    if (bracket && bracket[nextPhase]) {
                      const nextMatches = Array.isArray(bracket[nextPhase]) ? bracket[nextPhase] : [bracket[nextPhase]];
                      const remainingIds = new Set<number>();
                      nextMatches.forEach((m: any) => { if (m?.hId) remainingIds.add(m.hId); if (m?.aId) remainingIds.add(m.aId); });
                      if (isSwissComp && Array.isArray(bracket.swissTopSeedIds) && nextPhase === 'Dieciseisavos') {
                        bracket.swissTopSeedIds.forEach((sid: any) => { if (sid != null) remainingIds.add(sid); });
                      }
                      remainingTeams = (activeComp.teams || []).filter((t: any) => remainingIds.has(t.id));
                    } else if (bracket) {
                      const allIds = new Set<number>();
                      ['Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'Final'].forEach(p => {
                        const matches = bracket[p];
                        if (matches) {
                          const arr = Array.isArray(matches) ? matches : [matches];
                          arr.forEach((m: any) => { if (m?.hId) allIds.add(m.hId); if (m?.aId) allIds.add(m.aId); });
                        }
                      });
                      remainingTeams = (activeComp.teams || []).filter((t: any) => allIds.has(t.id));
                    }

                    return remainingTeams.map((t: any) => (
                      <button key={t.id} onClick={() => {
                        updateActiveComp({ userTeamId: t.id });
                        setEliminatedModal(null);
                      }} className='flex items-center gap-2.5 p-2 rounded-sm border border-white/10 bg-slate-800/50 hover:bg-blue-600/30 hover:border-blue-400/50 active:scale-95 transition-all cursor-pointer'>
                        <Shield color1={t.color1} color2={t.color2} initial={t.name} size='sm' isFlag={t.isFlag} />
                        <div className='text-left'>
                          <p className='text-[10px] font-black uppercase italic text-white'>{t.name}</p>
                          <p className='text-[8px] font-bold text-slate-300'>{t.att}/{t.opp}/{t.def}</p>
                        </div>
                      </button>
                    ));
                  })()}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* RESET CONFIRM MODAL */}
      <AnimatePresence>
        {resetConfirmModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }} className='fixed inset-0 z-[70] flex items-center justify-center p-2.5 sm:p-4 bg-black/55'>
            <motion.div initial={{ scale: 0.97, y: 8 }} animate={{ scale: 1, y: 0 }} transition={{ duration: 0.12 }} className='bg-[#06180d]/84 sim-modal-shell w-full max-w-sm rounded-md border border-red-500/40 shadow-2xl relative overflow-hidden p-4 text-center space-y-3'>
              <div className='absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-red-500 to-transparent' />
              <div className='flex items-center justify-center gap-2.5'>
                <div className='w-9 h-9 bg-red-500/20 border border-red-500/35 rounded-sm flex items-center justify-center shrink-0'>
                  <RotateCcw size={18} className='text-red-400' />
                </div>
                <h2 className='text-base font-black italic uppercase text-red-400'>¿Reiniciar Temporada?</h2>
              </div>
              {isLeague && !isCustomTournament ? (
                <div className='space-y-2'>
                  <p className='text-[11px] font-bold text-slate-200'>Se reiniciarán <span className='text-white'>{hasDiv3 ? 'las tres divisiones' : 'ambas divisiones'}</span> de {activeComp.name}:</p>
                  <div className={`grid ${hasDiv3 ? 'grid-cols-3' : 'grid-cols-2'} gap-2`}>
                    <div className='bg-blue-900/30 border border-blue-500/25 px-2.5 py-1.5 rounded-sm'>
                      <p className='text-[9px] font-black text-blue-400 uppercase'>1ª División</p>
                      <p className='text-[8.5px] text-slate-300 font-bold'>Jornada {activeComp.matchday}</p>
                    </div>
                    <div className='bg-emerald-900/30 border border-emerald-500/25 px-2.5 py-1.5 rounded-sm'>
                      <p className='text-[9px] font-black text-emerald-400 uppercase'>2ª División</p>
                      <p className='text-[8.5px] text-slate-300 font-bold'>Jornada {activeComp.matchday2 || 0}</p>
                    </div>
                    {hasDiv3 && (
                      <div className='bg-amber-900/30 border border-amber-500/25 px-2.5 py-1.5 rounded-sm'>
                        <p className='text-[9px] font-black text-amber-400 uppercase'>3ª División</p>
                        <p className='text-[8.5px] text-slate-300 font-bold'>Jornada {activeComp.matchday3 || 0}</p>
                      </div>
                    )}
                  </div>
                  <p className='text-[9px] font-bold text-red-400/90'>⚠️ Todo el progreso y resultados se perderán.</p>
                </div>
              ) : (
                <div>
                  <p className='text-[11px] font-bold text-slate-200'>Se reiniciará todo el torneo de <span className='text-white'>{activeComp.name}</span>.</p>
                  <p className='text-[9px] font-bold text-red-400/90 mt-1'>⚠️ Equipos, grupos y resultados se restaurarán.</p>
                </div>
              )}
              <div className='grid grid-cols-2 gap-2 pt-0.5'>
                <button type='button' onClick={() => setResetConfirmModal(false)} className='bg-slate-800/90 hover:bg-slate-700 border border-white/15 text-slate-200 py-2.5 rounded-sm text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer'>Cancelar</button>
                <button type='button' onClick={() => { handleTotalReset(activeCompId); setResetConfirmModal(false); }} className='bg-gradient-to-r from-red-700 to-red-600 border border-red-400/50 text-white py-2.5 rounded-sm text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-all shadow-lg flex items-center justify-center gap-1.5 cursor-pointer'>
                  <RotateCcw size={13} className='text-red-200'/> Reiniciar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {showChampionsHistory && (
        <ChampionsHistoryModal
          championsHistory={(isLeague ? (currentDiv === 3 ? activeComp?.championsHistory3 : currentDiv === 2 ? activeComp?.championsHistory2 : activeComp?.championsHistory) : activeComp?.championsHistory) || []}
          archive={archive}
          comps={comps}
          title={`Palmarés · ${activeComp?.name || 'Competición'}${isLeague ? ` · ${currentDiv}ª Div.` : ''}`}
          compId={activeCompId}
          div={isLeague ? currentDiv : 1}
          showTopWinners={true}
          onClose={() => setShowChampionsHistory(false)}
        />
      )}

      {/* NEWS MODAL */}
      <AnimatePresence>
        {showNewsModal && (() => {
          const currentMd = currentDiv === 3 ? (activeComp.matchday3 || 0) : currentDiv === 2 ? (activeComp.matchday2 || 0) : (activeComp.matchday || 0);
          const currentTms = currentDiv === 3 ? (activeComp.teams3 || []) : currentDiv === 2 ? (activeComp.teams2 || []) : (activeComp.teams || []);
          const currentHist = currentDiv === 3 ? (activeComp.history3 || []) : currentDiv === 2 ? (activeComp.history2 || []) : (activeComp.history || []);
          const currentSched = currentTms.length > 0 ? generateLeagueSchedule(currentTms) : [];
          const newsItems = generateNews(
            currentTms,
            activeComp.teams2 || [],
            currentMd,
            activeComp.type,
            activeComp.name,
            currentHist,
            currentSched,
            activeComp.phase,
            activeComp.teams3 || [],
            currentDiv
          );
          return (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }} className='fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4 bg-black/55' onClick={() => setShowNewsModal(false)}>
              <motion.div initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 12, opacity: 0 }} transition={{ duration: 0.12 }} onClick={e => e.stopPropagation()} className='bg-[#06180d]/84 sim-modal-shell w-full max-w-2xl rounded-md border border-amber-500/30 shadow-2xl relative overflow-hidden max-h-[90dvh] shortland:max-h-[96dvh] flex flex-col'>
                <ModalBackgroundLayer kind='press' />
                <div className='relative z-10 top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-amber-500 to-transparent shrink-0' />
                <div className='relative z-10 p-3 sm:p-4 shortland:p-2.5 flex flex-col flex-1 min-h-0'>
                  <div className='flex items-center justify-between mb-2.5 shortland:mb-1.5 shrink-0'>
                    <div className='flex items-center gap-2'>
                      <div className='w-8 h-8 bg-amber-500/20 rounded-sm border border-amber-400/35 flex items-center justify-center'>
                        <FmPressIcon size={17} className='text-amber-300' />
                      </div>
                      <div>
                        <h2 className='text-sm sm:text-base font-black italic uppercase text-white'>Noticias</h2>
                        <p className='text-[8.5px] font-bold text-slate-400 uppercase tracking-widest'>Jornada {currentMd} · {activeComp.name}{isLeague ? ` · ${currentDiv}ª Div` : ''}</p>
                      </div>
                    </div>
                    <button type='button' onClick={() => setShowNewsModal(false)} aria-label='Cerrar noticias' className='p-1.5 bg-slate-800/80 hover:bg-slate-700 rounded-sm border border-white/10 active:scale-95 transition-all cursor-pointer'>
                      <X size={15} className='text-slate-300' />
                    </button>
                  </div>

                  <div className='grid grid-cols-1 md:grid-cols-2 gap-2 overflow-y-auto overscroll-y-contain touch-pan-y flex-1 min-h-0 pr-1 custom-scrollbar'>
                    {newsItems.length === 0 ? (
                      <div className='md:col-span-2 text-center py-8'>
                        <FmPressIcon size={26} className='text-slate-500 mx-auto mb-2' />
                        <p className='text-[11px] font-bold text-slate-400 uppercase italic'>No hay noticias aún. ¡Juega algunas jornadas!</p>
                      </div>
                    ) : (
                      newsItems.map((news, i) => (
                        <div
                          key={i}
                          className='bg-black/45 rounded-sm p-2.5 border transition-all hover:border-opacity-60'
                          style={{ borderColor: news.team?.color1 || '#ffffff', borderWidth: '1px', borderLeftWidth: '3px' }}
                        >
                          <div className='flex items-start gap-2'>
                            <div className='mt-0.5 shrink-0'>
                              <NewsIcon type={news.type} />
                            </div>
                            <div className='flex-grow min-w-0'>
                              <h3 className='text-[11px] font-black italic text-white leading-snug mb-0.5'>{news.title}</h3>
                              <p className='text-[10px] font-semibold text-slate-300 leading-snug'>{news.desc}</p>
                              {news.team && (
                                <div className='flex items-center gap-1.5 mt-1'>
                                  <div className='w-2.5 h-2.5 rounded-xs' style={{ background: `linear-gradient(135deg, ${news.team.color1}, ${news.team.color2})` }} />
                                  <span className='text-[8.5px] font-black text-slate-400 uppercase tracking-wider'>{news.team.name}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <button type='button' onClick={() => setShowNewsModal(false)} className='w-full mt-2.5 shortland:hidden shrink-0 bg-slate-800/90 hover:bg-slate-700 border border-white/15 text-slate-100 py-2.5 rounded-sm text-[10px] font-black uppercase italic tracking-widest active:scale-95 transition-all cursor-pointer'>
                    Cerrar
                  </button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      <AnimatePresence>
        {currentShowWinner && compView === 'main' && (
          <CompetitionFinalizationModal
            activeComp={activeComp}
            activeCompId={activeCompId}
            isLeague={isLeague}
            winner={winner}
            currentUserTeamId={currentUserTeamId}
            championModalDiv={championModalDiv}
            setChampionModalDiv={setChampionModalDiv}
            championModalTab={championModalTab}
            setChampionModalTab={setChampionModalTab}
            championModalBracketFilter={championModalBracketFilter}
            setChampionModalBracketFilter={setChampionModalBracketFilter}
            closeChampionModal={closeChampionModal}
            setShowChampionsHistory={setShowChampionsHistory}
            readyForPromotion={readyForPromotion}
            seasonReadyForNewSeason={seasonReadyForNewSeason}
            startNewGlobalSeason={startNewGlobalSeason}
            handlePromotionAndNewSeason={handlePromotionAndNewSeason}
            handleTotalReset={handleTotalReset}
            updateActiveComp={updateActiveComp}
            setMatchState={setMatchState}
            setActiveCompId={setActiveCompId}
            setCompView={setCompView}
            setView={setView}
            allLeaguesFinished={allLeaguesFinished}
            uelFinished={uelFinished}
            championsFinished={championsFinished}
            comps={comps}
            career={career}
            careerTeam={careerTeam}
            isWorldCupActive={isWorldCupActive}
            isStandaloneWorldCup={gameMode === 'worldcup' && activeCompId === 'C2'}
            sortStandings={sortStandings}
            getAuthenticTeamStats={getAuthenticTeamStats}
            ui={{ Shield, FormBadges, getLast5 }}
          />
        )}
      </AnimatePresence>

      {/* SUBVISTAS EN VENTANA MODAL CON SCROLL INTERNO */}
      <AnimatePresence>
        {compView === 'stats' && (
          <GameModal
            title={`Estadísticas ${isLeague && !isCustomTournament ? `(${currentDiv}ª Div)` : ''}`}
            subtitle={activeComp?.name}
            onClose={() => setCompView('main')}
            maxWidth='max-w-4xl'
            scrollBody={!isLeague}
            headerRight={
              isLeague && !isCustomTournament ? (() => {
                const showingPrev = standingsView === 'previous';
                return (
                  <div className='flex gap-1 bg-[#041109]/90 p-0.5 rounded-sm border border-white/10'>
                    <button onClick={() => setStandingsView('current')} className={`px-2 py-1 text-[8.5px] font-black uppercase italic rounded-xs transition-all cursor-pointer border ${!showingPrev ? 'bg-[#0c321c] text-white border-emerald-400/50 shadow-sm' : 'text-slate-400 hover:text-white border-transparent'}`}>Actual</button>
                    <button onClick={() => setStandingsView('previous')} className={`px-2 py-1 text-[8.5px] font-black uppercase italic rounded-xs transition-all cursor-pointer border ${showingPrev ? 'bg-[#241c09] text-amber-200 border-amber-400/50 shadow-sm' : 'text-slate-400 hover:text-white border-transparent'}`}>Anterior</button>
                  </div>
                );
              })() : isSwissComp ? (
                <div className='flex gap-1 bg-[#041109]/90 p-0.5 rounded-sm border border-white/10'>
                  <button
                    type='button'
                    onClick={() => setSwissStatsTab('table')}
                    className={`px-2 py-1 text-[8.5px] font-black uppercase italic rounded-xs transition-all cursor-pointer border ${swissStatsTab === 'table' ? 'bg-[#0c321c] text-white border-emerald-400/50 shadow-sm' : 'text-slate-400 hover:text-white border-transparent'}`}
                  >
                    Tabla
                  </button>
                  <button
                    type='button'
                    onClick={() => setSwissStatsTab('pots')}
                    className={`px-2 py-1 text-[8.5px] font-black uppercase italic rounded-xs transition-all cursor-pointer border ${swissStatsTab === 'pots' ? 'bg-[#241c09] text-amber-200 border-amber-400/50 shadow-sm' : 'text-slate-400 hover:text-white border-transparent'}`}
                  >
                    Bombos
                  </button>
                </div>
              ) : undefined
            }
          >

            {isLeague && standingsView === 'previous' && !((currentDiv === 3 ? activeComp.previousStandings3 : currentDiv === 2 ? activeComp.previousStandings2 : activeComp.previousStandings) || []).length && (
              <div className='bg-[#06180d]/54 border border-white/10 rounded-md p-4 text-center text-[10px] font-bold uppercase italic text-slate-400'>No hay una competición anterior disponible.</div>
            )}

            {isLeague ? (
              (standingsView === 'previous' && !((currentDiv === 3 ? activeComp.previousStandings3 : currentDiv === 2 ? activeComp.previousStandings2 : activeComp.previousStandings) || []).length) ? null :
              <div className='flex-1 min-h-0 flex flex-col space-y-1.5'>
                <div className='shrink-0 flex items-center justify-between gap-2 text-[9.5px] font-semibold text-slate-300 sm:hidden px-0.5'>
                  <span>Tabla completa</span>
                  <span className='text-sky-300'>Desliza → Racha (Últ. 5)</span>
                </div>
                <div ref={statsTableScrollRef} className='flex-1 min-h-0 bg-[#06180d]/62 rounded-md border border-emerald-400/20 overflow-auto overscroll-x-contain [touch-action:pan-x_pan-y] custom-scrollbar relative shadow-lg pb-1'>
                  <table className='w-full text-left border-collapse min-w-[404px] sm:min-w-[640px]'>
                    <thead className='bg-[#092214] sticky top-0 z-30'>
                      <tr className='text-[9px] sm:text-[9.5px] font-black uppercase italic text-slate-300 border-b border-emerald-400/25'>
                        <th className='px-1 sm:px-2 py-2 sticky top-0 left-0 z-50 bg-[#092214] text-center w-[26px] min-w-[26px] sm:w-[36px] sm:min-w-[36px]'>#</th>
                        <th className='px-1.5 sm:px-2.5 py-2 sticky top-0 left-[26px] sm:left-[36px] z-50 bg-[#092214] w-[98px] min-w-[98px] max-w-[98px] sm:w-auto sm:min-w-[184px] sm:max-w-none border-r border-white/10'>Club</th>
                        <th className='px-0.5 sm:px-2 py-2 sticky top-0 z-30 bg-[#092214] text-center w-[22px] sm:w-[36px]'>PJ</th>
                        <th className='px-0.5 sm:px-2 py-2 sticky top-0 z-30 bg-[#092214] text-center w-[21px] sm:w-[32px] text-emerald-300'>G</th>
                        <th className='px-0.5 sm:px-2 py-2 sticky top-0 z-30 bg-[#092214] text-center w-[21px] sm:w-[32px]'>E</th>
                        <th className='px-0.5 sm:px-2 py-2 sticky top-0 z-30 bg-[#092214] text-center w-[21px] sm:w-[32px] text-rose-300'>P</th>
                        <th className='px-0.5 sm:px-2 py-2 sticky top-0 z-30 bg-[#092214] text-center w-[24px] sm:w-[34px]'>GF</th>
                        <th className='px-0.5 sm:px-2 py-2 sticky top-0 z-30 bg-[#092214] text-center w-[24px] sm:w-[34px]'>GC</th>
                        <th className='px-0.5 sm:px-2 py-2 sticky top-0 z-30 bg-[#092214] text-center w-[26px] sm:w-[36px]'>DG</th>
                        <th className='px-1 sm:px-2.5 py-2 sticky top-0 z-30 bg-[#092214] text-center w-[29px] sm:w-[40px] text-emerald-400'>Pts</th>
                        <th className='px-1.5 sm:px-2.5 py-2 sticky top-0 z-30 bg-[#092214] text-center min-w-[88px] sm:min-w-[110px]'>Últ. 5</th>
                      </tr>
                    </thead>
                    <tbody className='divide-y divide-white/5'>
                      {(() => {
                        const prevTable = (currentDiv === 3 ? activeComp.previousStandings3 : currentDiv === 2 ? activeComp.previousStandings2 : activeComp.previousStandings) || [];
                        const rows = standingsView === 'previous' ? prevTable : sortedTeams;
                        return Array.isArray(rows) && rows.map((t, i) => {
                          const rank = i + 1;
                          const isUser = standingsView !== 'previous' && t.id === currentUserTeamId;
                          const zoneMeta = !isCustomTournament
                            ? getLeagueZoneMeta(rank, rows.length, currentDiv, activeCompId)
                            : null;
                          const stickyBg = isUser
                            ? 'bg-[#123354]'
                            : zoneMeta?.stickyBgClass
                              ? zoneMeta.stickyBgClass
                              : i % 2 === 1
                                ? 'bg-[#0b1f14]'
                                : 'bg-[#07190f]';
                          const rowBg = isUser
                            ? 'bg-blue-600/30'
                            : zoneMeta?.rowBgClass
                              ? zoneMeta.rowBgClass
                              : i % 2 === 1
                                ? 'bg-white/[0.02]'
                                : '';
                          const gd = (t.gf || 0) - (t.ga || 0);

                          return (
                            <tr key={t.id} className={rowBg}>
                              <td className={`px-1 sm:px-2 py-1.5 sm:py-2 text-[9.5px] sm:text-[10.5px] font-black italic text-center sticky left-0 z-20 w-[26px] min-w-[26px] sm:w-[36px] sm:min-w-[36px] tabular-nums ${stickyBg} ${zoneMeta?.rankClass || 'text-slate-300'}`}>
                                <div className='flex items-center justify-center gap-0.5 sm:gap-1'>
                                  {zoneMeta && zoneMeta.zone !== 'mid' && (
                                    <span className={`w-[2.5px] h-3.5 rounded-full shrink-0 ${zoneMeta.markerClass}`} title={zoneMeta.label} />
                                  )}
                                  <span>{rank}</span>
                                </div>
                              </td>
                              <td className={`px-1 sm:px-2.5 py-1.5 sm:py-2 sticky left-[26px] sm:left-[36px] z-20 w-[98px] min-w-[98px] max-w-[98px] sm:w-auto sm:min-w-[184px] sm:max-w-none border-r border-white/10 ${stickyBg}`}>
                                <div className='flex items-center gap-1 sm:gap-2 min-w-0'>
                                  <Shield color1={t?.color1} color2={t?.color2} initial={t?.name} size='xs' isFlag={t?.isFlag} />
                                  <span className={`text-[9.5px] sm:text-[10.5px] font-bold uppercase italic leading-[1.1] break-words sm:whitespace-nowrap ${isUser ? 'text-amber-300' : 'text-white'}`}>
                                    {t?.name}
                                  </span>
                                </div>
                              </td>
                              <td className='px-0.5 sm:px-2 py-1.5 sm:py-2 text-center text-[9.5px] sm:text-[10.5px] font-bold tabular-nums text-slate-200'>{t.p}</td>
                              <td className='px-0.5 sm:px-2 py-1.5 sm:py-2 text-center text-[9.5px] sm:text-[10.5px] font-bold tabular-nums text-emerald-300'>{t.w}</td>
                              <td className='px-0.5 sm:px-2 py-1.5 sm:py-2 text-center text-[9.5px] sm:text-[10.5px] font-bold tabular-nums text-slate-300'>{t.d}</td>
                              <td className='px-0.5 sm:px-2 py-1.5 sm:py-2 text-center text-[9.5px] sm:text-[10.5px] font-bold tabular-nums text-rose-300'>{t.l}</td>
                              <td className='px-0.5 sm:px-2 py-1.5 sm:py-2 text-center text-[9.5px] sm:text-[10.5px] font-bold tabular-nums text-slate-300'>{t.gf}</td>
                              <td className='px-0.5 sm:px-2 py-1.5 sm:py-2 text-center text-[9.5px] sm:text-[10.5px] font-bold tabular-nums text-slate-400'>{t.ga}</td>
                              <td className={`px-0.5 sm:px-2 py-1.5 sm:py-2 text-center text-[9.5px] sm:text-[10.5px] font-bold tabular-nums ${gd > 0 ? 'text-emerald-300' : gd < 0 ? 'text-rose-300' : 'text-slate-400'}`}>{gd > 0 ? `+${gd}` : gd}</td>
                              <td className='px-1 sm:px-2.5 py-1.5 sm:py-2 text-center text-[10px] sm:text-[10.5px] font-black text-emerald-400 tabular-nums'>{t.pts}</td>
                              <td className='px-1.5 sm:px-2.5 py-1.5 sm:py-2'><FormBadges form={standingsView === 'previous' ? [] : getLast5(t.id, currentHistory)} /></td>
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>
                {!isCustomTournament && (() => {
                  const prevTable = (currentDiv === 3 ? activeComp.previousStandings3 : currentDiv === 2 ? activeComp.previousStandings2 : activeComp.previousStandings) || [];
                  const rows = standingsView === 'previous' ? prevTable : sortedTeams;
                  const legendItems = getLeagueZoneLegend(rows.length || 20, currentDiv, activeCompId);
                  if (!legendItems.length) return null;
                  return (
                    <div className='shrink-0 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1 pt-0.5 text-[9.5px] font-semibold text-slate-300'>
                      <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
                        {legendItems.map(item => (
                          <div key={item.zone} className='flex items-center gap-1.5'>
                            <span className={`w-2 h-2 rounded-xs shrink-0 ${item.dotClass}`} />
                            <span className='font-bold text-white tabular-nums'>{item.range}</span>
                            <span className='text-slate-400'>{item.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : isSwissComp ? (() => {
              const ranked = sortStandings(activeComp.teams || []);
              const meta = getSwissStandingsMeta(ranked.length);
              const pots = Array.isArray(activeComp.swissPots) && activeComp.swissPots.length === 4
                ? activeComp.swissPots
                : generateSwissPots(activeComp.teams || []);
              const teamsById = new Map<any, any>();
              (activeComp.teams || []).forEach((t: any) => teamsById.set(t.id, t));
              const maxMd = Number(activeComp.swissRules?.matchdays || activeComp.groupMatchdays || activeComp.swissSchedule?.length || 8);

              if (swissStatsTab === 'pots') {
                const potStyles = [
                  'border-amber-400/45 bg-amber-950/20 text-amber-200',
                  'border-sky-400/45 bg-sky-950/20 text-sky-200',
                  'border-emerald-400/45 bg-emerald-950/20 text-emerald-200',
                  'border-slate-400/35 bg-slate-900/40 text-slate-200'
                ];
                return (
                  <div className='space-y-2.5'>
                    <div className='bg-[#06180d]/56 rounded-md p-2.5 border border-amber-400/30 flex flex-wrap items-center justify-between gap-2'>
                      <div>
                        <p className='text-[8px] font-black uppercase tracking-widest text-amber-300'>Bombos de Sorteo</p>
                        <h3 className='text-xs font-black uppercase italic text-white'>
                          {ranked.length} Clubes · {maxMd} Jornadas ({maxMd / 2}L/{maxMd / 2}V)
                        </h3>
                      </div>
                      <button
                        type='button'
                        onClick={() => setCompView('calendar')}
                        className='px-2 py-1 rounded-sm bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 text-[8.5px] font-black uppercase border border-sky-400/35 cursor-pointer'
                      >
                        Ver Calendario
                      </button>
                    </div>
                    <div className='grid grid-cols-1 sm:grid-cols-2 gap-2'>
                      {pots.map((pot: any, pi: number) => (
                        <div key={pot.name || pi} className={`rounded-md border p-2 space-y-1.5 ${potStyles[pi] || potStyles[3]}`}>
                          <div className='text-[9.5px] font-black uppercase tracking-wider'>
                            {pot.name || `Bombo ${pi + 1}`} ({(pot.teamIds || []).length})
                          </div>
                          <div className='space-y-1'>
                            {(pot.teamIds || []).map((tid: any) => {
                              const t = teamsById.get(tid);
                              if (!t) return null;
                              return (
                                <div key={tid} className={`flex items-center justify-between gap-2 px-1.5 py-1 rounded-sm bg-black/35 ${t.id === currentUserTeamId ? 'ring-1 ring-sky-300' : ''}`}>
                                  <div className='flex items-center gap-1.5 min-w-0'>
                                    <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' logoUrl={t.logoUrl || null} crestStyle={t.crestStyle || null} />
                                    <span className='text-[9.5px] font-bold uppercase italic text-white truncate'>{t.name}</span>
                                  </div>
                                  <span className='text-[8px] font-black text-slate-300 tabular-nums shrink-0'>
                                    {t.att}/{t.opp}/{t.def}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }

              return (
                <div className='space-y-2'>
                  <div className='bg-[#06180d]/56 rounded-md p-2 border border-amber-400/30 flex flex-wrap items-center justify-between gap-2'>
                    <div className='flex flex-wrap items-center gap-2 text-[8.5px] font-black uppercase'>
                      <span className='px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300'>
                        1º–{meta.directSlots}º {meta.directTargetLabel}
                      </span>
                      <span className='px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300'>
                        {meta.playoffStart}º–{meta.playoffEnd}º Play-offs
                      </span>
                      <span className='px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-rose-300'>
                        {meta.playoffEnd + 1}º+ Elim.
                      </span>
                    </div>
                    <span className='text-[8.5px] font-bold text-slate-300'>
                      {activeComp.swissRules?.twoLegged === false ? 'Elim. a 1 partido' : 'Elim. ida y vuelta'}
                    </span>
                  </div>

                  <div ref={statsTableScrollRef} className='bg-[#06180d]/62 rounded-md border border-emerald-400/20 overflow-auto overscroll-x-contain [touch-action:pan-x_pan-y] custom-scrollbar relative shadow-lg pb-1'>
                    <table className='w-full text-left border-collapse min-w-[430px] sm:min-w-[660px]'>
                      <thead className='bg-[#092214] sticky top-0 z-30'>
                        <tr className='text-[9px] sm:text-[9.5px] font-black uppercase italic text-slate-300 border-b border-emerald-400/25'>
                          <th className='px-1 sm:px-2 py-2 sticky top-0 left-0 z-50 bg-[#092214] text-center w-[26px] min-w-[26px] sm:w-[36px] sm:min-w-[36px]'>#</th>
                          <th className='px-1.5 sm:px-2.5 py-2 sticky top-0 left-[26px] sm:left-[36px] z-50 bg-[#092214] w-[108px] min-w-[108px] max-w-[108px] sm:w-auto sm:min-w-[190px] sm:max-w-none border-r border-white/10'>Club</th>
                          <th className='px-0.5 sm:px-2 py-2 sticky top-0 z-30 bg-[#092214] text-center w-[22px] sm:w-[34px]'>PJ</th>
                          <th className='px-0.5 sm:px-2 py-2 sticky top-0 z-30 bg-[#092214] text-center w-[21px] sm:w-[30px] text-emerald-300'>G</th>
                          <th className='px-0.5 sm:px-2 py-2 sticky top-0 z-30 bg-[#092214] text-center w-[21px] sm:w-[30px]'>E</th>
                          <th className='px-0.5 sm:px-2 py-2 sticky top-0 z-30 bg-[#092214] text-center w-[21px] sm:w-[30px] text-rose-300'>P</th>
                          <th className='px-0.5 sm:px-2 py-2 sticky top-0 z-30 bg-[#092214] text-center w-[24px] sm:w-[34px]'>GF</th>
                          <th className='px-0.5 sm:px-2 py-2 sticky top-0 z-30 bg-[#092214] text-center w-[24px] sm:w-[34px]'>GC</th>
                          <th className='px-0.5 sm:px-2 py-2 sticky top-0 z-30 bg-[#092214] text-center w-[26px] sm:w-[36px]'>DG</th>
                          <th className='px-1 sm:px-2.5 py-2 sticky top-0 z-30 bg-[#092214] text-center w-[29px] sm:w-[40px] text-emerald-400'>Pts</th>
                          <th className='px-1.5 sm:px-2.5 py-2 sticky top-0 z-30 bg-[#092214] text-center min-w-[88px] sm:min-w-[110px]'>Últ. 5</th>
                        </tr>
                      </thead>
                      <tbody className='divide-y divide-white/5'>
                        {ranked.map((t: any, i: number) => {
                          const pos = i + 1;
                          const isUser = t.id === currentUserTeamId;
                          const isDirect = pos <= meta.directSlots;
                          const isPlayoff = pos >= meta.playoffStart && pos <= meta.playoffEnd;
                          const stickyBg = isUser ? 'bg-[#123354]' : isDirect ? 'bg-[#082c1a]' : isPlayoff ? 'bg-[#2a2109]' : 'bg-[#271117]';
                          const rowBg = isUser ? 'bg-blue-600/30' : isDirect ? 'bg-emerald-900/20' : isPlayoff ? 'bg-amber-900/15' : 'bg-rose-950/15';
                          const gd = (t.gf || 0) - (t.ga || 0);
                          return (
                            <tr key={t.id} className={rowBg}>
                              <td className={`px-1 sm:px-2 py-1.5 text-[9.5px] sm:text-[10.5px] font-black italic text-center sticky left-0 z-20 tabular-nums ${stickyBg} ${isDirect ? 'text-emerald-300' : isPlayoff ? 'text-amber-300' : 'text-rose-400'}`}>
                                {pos}
                              </td>
                              <td className={`px-1 sm:px-2.5 py-1.5 sticky left-[26px] sm:left-[36px] z-20 border-r border-white/10 ${stickyBg}`}>
                                <div className='flex items-center gap-1 sm:gap-2 min-w-0'>
                                  <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' logoUrl={t.logoUrl || null} crestStyle={t.crestStyle || null} />
                                  <span className={`text-[9.5px] sm:text-[10.5px] font-bold uppercase italic leading-[1.1] break-words sm:whitespace-nowrap ${isUser ? 'text-amber-300' : 'text-white'}`}>
                                    {t.name}
                                  </span>
                                </div>
                              </td>
                              <td className='px-0.5 sm:px-2 py-1.5 text-center text-[9.5px] sm:text-[10px] font-bold tabular-nums text-slate-200'>{t.p || 0}</td>
                              <td className='px-0.5 sm:px-2 py-1.5 text-center text-[9.5px] sm:text-[10px] font-bold tabular-nums text-emerald-300'>{t.w || 0}</td>
                              <td className='px-0.5 sm:px-2 py-1.5 text-center text-[9.5px] sm:text-[10px] font-bold tabular-nums text-slate-300'>{t.d || 0}</td>
                              <td className='px-0.5 sm:px-2 py-1.5 text-center text-[9.5px] sm:text-[10px] font-bold tabular-nums text-rose-300'>{t.l || 0}</td>
                              <td className='px-0.5 sm:px-2 py-1.5 text-center text-[9.5px] sm:text-[10px] font-bold tabular-nums text-slate-300'>{t.gf || 0}</td>
                              <td className='px-0.5 sm:px-2 py-1.5 text-center text-[9.5px] sm:text-[10px] font-bold tabular-nums text-slate-400'>{t.ga || 0}</td>
                              <td className={`px-0.5 sm:px-2 py-1.5 text-center text-[9.5px] sm:text-[10px] font-bold tabular-nums ${gd > 0 ? 'text-emerald-300' : gd < 0 ? 'text-rose-300' : 'text-slate-400'}`}>{gd > 0 ? `+${gd}` : gd}</td>
                              <td className='px-1 sm:px-2.5 py-1.5 text-center text-[10px] sm:text-[10.5px] font-black text-emerald-400 tabular-nums'>{t.pts || 0}</td>
                              <td className='px-1.5 sm:px-2.5 py-1.5'><FormBadges form={getLast5(t.id, currentHistory)} /></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })() : activeCompId === 'C3' ? (
              /* VISTA EXCLUSIVA DE PARTICIPANTES UEFA EUROPA LEAGUE */
              <div className='space-y-3'>
                {/* Banner de formato */}
                <div className='bg-[#06180d]/56 rounded-md p-2.5 sm:p-3 shortland:p-2 border border-amber-500/35 shadow-md flex items-center justify-between gap-2'>
                  <div className='min-w-0'>
                    <span className='text-[8px] font-black uppercase tracking-widest text-amber-400 flex items-center gap-1'>
                      <CompetitionLogo compId='C3' size={12} showBackground={false} /> UEFA Europa League
                    </span>
                    <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-0.5 leading-tight break-words'>24 Clubes en Eliminatoria Directa</h3>
                  </div>
                  <button
                    onClick={() => setCompView('bracket')}
                    className='px-2.5 py-1.5 rounded-sm bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[8.5px] font-black uppercase tracking-wider border border-amber-400/35 transition-colors duration-150 flex items-center gap-1 shrink-0 cursor-pointer'
                  >
                    <span>Ver Llaves</span>
                    <ArrowRight size={11} />
                  </button>
                </div>

                {/* 16 CLUBES DE LIGA (DISPUTAN DIECISEISAVOS) */}
                <div className='bg-[#06180d]/56 rounded-md border border-emerald-400/20 p-2.5 sm:p-3 shortland:p-2 shadow-md'>
                  <div className='flex items-center justify-between mb-2 pb-1.5 border-b border-white/10'>
                    <h3 className='text-[10.5px] font-black uppercase text-amber-300 flex items-center gap-1.5'>
                      <ShieldIcon size={13} /> 16 Clubes de Liga (Dieciseisavos de Final)
                    </h3>
                    <span className='text-[7px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-amber-500/20 text-amber-300 border border-amber-400/30 shrink-0'>
                      5.º - 8.º Puestos
                    </span>
                  </div>
                  <div className='grid grid-cols-1 sm:grid-cols-2 land:grid-cols-3 gap-1.5'>
                    {(activeComp.teams || []).slice(0, 16).map((t: any, idx: number) => {
                      const isUser = t.id === activeComp.userTeamId;
                      return (
                        <div key={t.id || idx} className={`flex items-center justify-between p-2 rounded-sm border ${isUser ? 'bg-[#082012]/95 border-amber-400/60' : 'bg-[#041109]/85 border-white/10'}`}>
                          <div className='flex items-center gap-1.5 min-w-0 flex-1'>
                            <span className='text-[8.5px] font-black text-slate-500 w-3.5 tabular-nums'>{idx + 1}</span>
                            <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' isFlag={t.isFlag} />
                            <div className='min-w-0 flex-1'>
                              <span className={`text-[9.5px] font-bold uppercase leading-tight break-words block ${isUser ? 'text-amber-300 font-black' : 'text-white'}`}>{t.name}</span>
                              <span className='text-[7px] text-slate-400 uppercase font-medium block leading-tight break-words'>{t.clOrigin || 'Liga Nacional'}</span>
                            </div>
                          </div>
                          <div className='flex items-center gap-1 shrink-0 text-[7.5px] font-black text-slate-300 bg-black/50 px-1.5 py-0.5 rounded-xs border border-white/10 tabular-nums'>
                            <span className='text-red-400'>{t.att}A</span>
                            <span className='text-amber-400'>{t.opp}T</span>
                            <span className='text-blue-400'>{t.def}D</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 8 CLUBES REPESCADOS DE CHAMPIONS (ENTRAN EN OCTAVOS) */}
                <div className='bg-[#06180d]/56 rounded-md border border-emerald-400/20 p-2.5 sm:p-3 shortland:p-2 shadow-md'>
                  <div className='flex items-center justify-between mb-2 pb-1.5 border-b border-white/10'>
                    <h3 className='text-[10.5px] font-black uppercase text-blue-300 flex items-center gap-1.5'>
                      <Trophy size={13} className='text-blue-400' /> 8 Repescados de Champions League (Octavos)
                    </h3>
                    <span className='text-[7px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-blue-500/20 text-blue-300 border border-blue-400/30 shrink-0'>
                      3.º de Grupo UCL
                    </span>
                  </div>
                  <div className='grid grid-cols-1 sm:grid-cols-2 land:grid-cols-3 gap-1.5'>
                    {(activeComp.teams || []).slice(16, 24).map((t: any, idx: number) => {
                      const isUser = t.id === activeComp.userTeamId;
                      return (
                        <div key={t.id || idx} className={`flex items-center justify-between p-2 rounded-sm border ${isUser ? 'bg-[#082012]/95 border-blue-400/60' : 'bg-[#041109]/85 border-white/10'}`}>
                          <div className='flex items-center gap-1.5 min-w-0 flex-1'>
                            <span className='text-[8.5px] font-black text-blue-400 w-3.5 tabular-nums'>{idx + 1}</span>
                            <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' isFlag={t.isFlag} />
                            <div className='min-w-0 flex-1'>
                              <span className={`text-[9.5px] font-bold uppercase leading-tight break-words block ${isUser ? 'text-blue-300 font-black' : 'text-white'}`}>{t.name}</span>
                              <span className='text-[7px] text-blue-300/80 uppercase font-medium block leading-tight break-words'>{t.clOrigin || 'Champions League (3.º)'}</span>
                            </div>
                          </div>
                          <div className='flex items-center gap-1 shrink-0 text-[7.5px] font-black text-slate-300 bg-black/50 px-1.5 py-0.5 rounded-xs border border-white/10 tabular-nums'>
                            <span className='text-red-400'>{t.att}A</span>
                            <span className='text-amber-400'>{t.opp}T</span>
                            <span className='text-blue-400'>{t.def}D</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className='grid grid-cols-1 lg:grid-cols-2 gap-2.5'>
                {/* Lógica original de Copas y Eliminatorias */}
                {(activeComp.groups || []).map((group: any, gi: number) => (
                  <div key={gi} className='bg-[#06180d]/56 rounded-md border border-emerald-400/20 overflow-x-auto custom-scrollbar relative shadow-lg'>
                    <div className='bg-[#092214] px-2.5 py-1.5 border-b border-white/10 sticky left-0 z-50'><h3 className='text-[10px] font-black uppercase text-blue-400 flex items-center gap-1.5'><ShieldIcon size={11} /> {group.name}</h3></div>
                    <table className='w-full text-left border-collapse min-w-[404px] sm:min-w-[620px]'>
                      <thead className='bg-[#092214] sticky top-0 z-50'>
                        <tr className='text-[8.5px] sm:text-[9px] font-black uppercase italic text-slate-300 border-b border-emerald-400/20'>
                          <th className='px-1 sm:px-2 py-1.5 sticky left-0 z-50 bg-[#092214] text-center w-[26px] min-w-[26px] sm:w-[34px] sm:min-w-[34px]'>#</th>
                          <th className='px-1.5 sm:px-2 py-1.5 sticky left-[26px] sm:left-[34px] z-50 bg-[#092214] w-[98px] min-w-[98px] max-w-[98px] sm:w-auto sm:min-w-[170px] sm:max-w-none border-r border-white/10'>Equipo</th>
                          <th className='px-0.5 sm:px-2 py-1.5 text-center w-[22px] sm:w-[34px]'>PJ</th>
                          <th className='px-0.5 sm:px-2 py-1.5 text-center w-[21px] sm:w-[30px] text-emerald-300'>G</th>
                          <th className='px-0.5 sm:px-2 py-1.5 text-center w-[21px] sm:w-[30px]'>E</th>
                          <th className='px-0.5 sm:px-2 py-1.5 text-center w-[21px] sm:w-[30px] text-rose-300'>P</th>
                          <th className='px-0.5 sm:px-2 py-1.5 text-center w-[24px] sm:w-[32px]'>GF</th>
                          <th className='px-0.5 sm:px-2 py-1.5 text-center w-[24px] sm:w-[32px]'>GC</th>
                          <th className='px-0.5 sm:px-2 py-1.5 text-center w-[26px] sm:w-[34px]'>DG</th>
                          <th className='px-1 sm:px-2 py-1.5 text-center w-[29px] sm:w-[38px] text-emerald-400'>Pts</th>
                          <th className='px-1.5 sm:px-2 py-1.5 text-center min-w-[88px] sm:min-w-[110px]'>Últ. 5</th>
                        </tr>
                      </thead>
                      <tbody className='divide-y divide-white/5'>
                        {Array.isArray(activeComp.teams) && sortStandings(activeComp.teams.filter((t: any) => Array.isArray(group?.teamIds) && group.teamIds.includes(t.id))).map((t, i) => {
                          const isCL = activeCompId === 'C1';
                          const isUEL = activeCompId === 'C3';
                          const isFirstTwo = i < 2;
                          const isThirdCL = isCL && i === 2;
                          const isUser = t.id === activeComp.userTeamId;
                          const stickyBg = isUser ? 'bg-[#123354]' : i % 2 === 1 ? 'bg-[#0b1f14]' : 'bg-[#07190f]';
                          const gd = (t.gf || 0) - (t.ga || 0);
                          return (
                            <tr key={t.id} className={isUser ? 'bg-blue-600/30' : ''}>
                              <td className={`px-1 sm:px-2 py-1.5 text-[9.5px] font-black italic text-center sticky left-0 z-40 w-[26px] min-w-[26px] sm:w-[34px] sm:min-w-[34px] tabular-nums ${stickyBg}`}>
                                <span className={isFirstTwo ? 'text-emerald-400' : isThirdCL ? 'text-amber-400' : 'text-slate-500'}>{i+1}</span>
                              </td>
                              <td className={`px-1 sm:px-2 py-1.5 sticky left-[26px] sm:left-[34px] z-40 w-[98px] min-w-[98px] max-w-[98px] sm:w-auto sm:min-w-[170px] sm:max-w-none border-r border-white/10 ${stickyBg}`}>
                                <div className='flex items-center gap-1 sm:gap-1.5 min-w-0'>
                                  <Shield color1={t?.color1} color2={t?.color2} initial={t?.name} size='xs' isFlag={t?.isFlag} />
                                  <div className='flex items-center gap-1 min-w-0 flex-wrap'>
                                    <span className={`text-[9px] sm:text-[9.5px] font-bold uppercase italic leading-[1.1] break-words sm:whitespace-nowrap ${isUser ? 'text-amber-300' : 'text-white'}`}>{t?.name}</span>
                                    {isThirdCL && (
                                      <span className='text-[6px] font-black uppercase px-1 py-0.2 rounded-xs bg-amber-500/25 text-amber-300 border border-amber-400/30 shrink-0'>
                                        Repesca
                                      </span>
                                    )}
                                    {isFirstTwo && (
                                      <span className={`text-[6px] font-black uppercase px-1 py-0.2 rounded-xs shrink-0 ${isCL ? 'bg-blue-500/25 text-blue-300 border border-blue-400/30' : isUEL ? 'bg-amber-500/25 text-amber-300 border border-amber-400/30' : 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/30'}`}>
                                        {(activeComp.groups || []).length === 2 ? 'Semis' : (activeComp.groups || []).length === 4 ? 'Cuartos' : 'Octavos'}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className='px-0.5 sm:px-2 py-1.5 text-center text-[9.5px] font-bold tabular-nums text-slate-200'>{t.p}</td>
                              <td className='px-0.5 sm:px-2 py-1.5 text-center text-[9.5px] font-bold tabular-nums text-emerald-300'>{t.w}</td>
                              <td className='px-0.5 sm:px-2 py-1.5 text-center text-[9.5px] font-bold tabular-nums text-slate-300'>{t.d}</td>
                              <td className='px-0.5 sm:px-2 py-1.5 text-center text-[9.5px] font-bold tabular-nums text-rose-300'>{t.l}</td>
                              <td className='px-0.5 sm:px-2 py-1.5 text-center text-[9.5px] font-bold tabular-nums text-slate-300'>{t.gf}</td>
                              <td className='px-0.5 sm:px-2 py-1.5 text-center text-[9.5px] font-bold tabular-nums text-slate-400'>{t.ga}</td>
                              <td className={`px-0.5 sm:px-2 py-1.5 text-center text-[9.5px] font-bold tabular-nums ${gd > 0 ? 'text-emerald-300' : gd < 0 ? 'text-rose-300' : 'text-slate-400'}`}>{gd > 0 ? `+${gd}` : gd}</td>
                              <td className='px-1 sm:px-2 py-1.5 text-center text-[9.5px] font-black text-emerald-400 tabular-nums'>{t.pts}</td>
                              <td className='px-1.5 sm:px-2 py-1.5'><FormBadges form={getLast5(t.id, currentHistory)} /></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            )}
          </GameModal>
        )}
        {compView === 'results' && (
          <GameModal title={`Resultados ${isLeague && !isCustomTournament ? `(${currentDiv}ª Div)` : ''}`} subtitle={activeComp?.name} onClose={() => setCompView('main')} maxWidth='max-w-3xl'>
            {(!Array.isArray(currentHistory) || currentHistory.length === 0) ? (
              <div className='text-center py-10 text-slate-300 bg-[#06180d]/45 rounded-lg border border-emerald-400/15 italic font-bold uppercase text-[11px] shadow-lg'>No hay partidos jugados aún.</div>
            ) : (
              <div className='grid grid-cols-1 land:grid-cols-2 gap-2.5'>
                {currentHistory.map((h, i) => (
                  <div key={i} className='bg-[#06180d]/50 rounded-lg p-2.5 border border-emerald-400/20 shadow-lg'>
                    <h3 className='text-[10px] font-black uppercase text-blue-300 mb-2 drop-shadow-md'>
                      {typeof h.day === 'number' || /^\d+$/.test(String(h.day)) ? `Jornada ${h.day}` : h.day}
                    </h3>
                    <div className='space-y-1.5'>
                      {Array.isArray(h.results) && h.results.map((r: any, ri: number) => {
                        const home = Array.isArray(currentTeams) ? currentTeams.find(t => t.id === r.hId) : null;
                        const away = Array.isArray(currentTeams) ? currentTeams.find(t => t.id === r.aId) : null;
                        return (
                          <div key={ri} className='flex items-center justify-between bg-[#041109]/85 px-2 py-1.5 rounded-sm border border-white/10'>
                            <div className='flex items-center gap-1.5 flex-1 min-w-0'><Shield color1={home?.color1} color2={home?.color2} initial={home?.name} size='xs' isFlag={home?.isFlag} /><span className='text-[9.5px] font-bold uppercase italic leading-tight break-words'>{home?.name}</span></div>
                            <div className='bg-black/60 px-2 py-0.5 rounded-xs text-[10px] font-black italic tabular-nums flex flex-col items-center border border-white/10 shrink-0 mx-1.5'>
                              <span>{r.sh} - {r.sa}</span>
                              {r.penH != null && r.penA != null && <span className='text-[7.5px] text-blue-300'>(pen {r.penH}-{r.penA})</span>}
                            </div>
                            <div className='flex items-center gap-1.5 flex-1 min-w-0 justify-end'><span className='text-[9.5px] font-bold uppercase italic text-right leading-tight break-words'>{away?.name}</span><Shield color1={away?.color1} color2={away?.color2} initial={away?.name} size='xs' isFlag={away?.isFlag} /></div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GameModal>
        )}
        {compView === 'calendar' && (
          <GameModal title={`Calendario ${isLeague && !isCustomTournament ? `(${currentDiv}ª Div)` : ''}`} subtitle={activeComp?.name} onClose={() => setCompView('main')} maxWidth='max-w-3xl'>
            <div className='space-y-2.5'>
              {isLeague ? (
                <div className='grid grid-cols-1 land:grid-cols-2 gap-2'>
                  {(() => {
                    const rounds = generateLeagueSchedule(currentTeams).map((round, ri) => ({ round, ri }));
                    return [...rounds.filter(r => r.ri === currentMatchday), ...rounds.filter(r => r.ri > currentMatchday), ...rounds.filter(r => r.ri < currentMatchday).reverse()];
                  })().map(({ round, ri }) => (
                    <div key={ri} className={'bg-[#06180d]/55 rounded-md p-2.5 border border-emerald-400/20 shadow-md ' + (ri === currentMatchday ? 'ring-1 ring-blue-500/60' : 'opacity-90')}>
                      <div className='flex justify-between items-center mb-2'>
                        <h3 className='text-[9px] font-black uppercase text-slate-300'>Jornada {ri + 1} {ri === currentMatchday && '(Actual)'}</h3>
                        <span className={'text-[7px] font-black uppercase px-1.5 py-0.5 rounded-xs ' + (ri < currentMatchday ? 'bg-emerald-500/25 text-emerald-300' : ri === currentMatchday ? 'bg-blue-500/35 text-blue-200' : 'bg-[#041109] text-slate-300')}>{ri < currentMatchday ? 'Finalizado' : ri === currentMatchday ? 'En Curso' : 'Próximo'}</span>
                      </div>
                      <div className='space-y-1'>
                        {round.map((m, mi) => {
                          const home = currentTeams.find(t => t.id === m.homeId); const away = currentTeams.find(t => t.id === m.awayId);
                          const dayRecord = Array.isArray(currentHistory) ? currentHistory.find(h => h.day === (ri + 1)) : null;
                          const result = Array.isArray(dayRecord?.results) ? dayRecord.results.find((r: any) => (r.hId === m.homeId && r.aId === m.awayId) || (r.hId === m.awayId && r.aId === m.homeId)) : undefined;
                          return (
                            <div key={mi} className='flex items-center justify-between bg-[#041109]/85 px-2 py-1.5 rounded-sm border border-white/10'>
                              <div className='flex items-center gap-1.5 flex-1 min-w-0'><Shield color1={home?.color1} color2={home?.color2} initial={home?.name} size='xs' isFlag={home?.isFlag} /><span className='text-[9px] font-bold uppercase italic leading-tight break-words'>{home?.name}</span></div>
                              <div className='flex flex-col items-center shrink-0 mx-1.5'>{result ? <span className='text-[9.5px] font-black tabular-nums bg-black/50 px-1.5 py-0.5 rounded-xs border border-white/10'>{result.sh} - {result.sa}</span> : <span className='text-[8px] font-black text-slate-400 italic'>VS</span>}</div>
                              <div className='flex items-center gap-1.5 flex-1 min-w-0 justify-end'><span className='text-[9px] font-bold uppercase italic text-right leading-tight break-words'>{away?.name}</span><Shield color1={away?.color1} color2={away?.color2} initial={away?.name} size='xs' isFlag={away?.isFlag} /></div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className='space-y-3'>
                  {isSwissComp && Array.isArray(activeComp.swissSchedule) && activeComp.swissSchedule.length > 0 && (
                    <div className='space-y-2.5'>
                      <h2 className='text-[11px] font-black uppercase text-amber-200 border-b border-amber-400/25 pb-1'>
                        Fase de Liga · {activeComp.swissSchedule.length} Jornadas
                      </h2>
                      <div className='grid grid-cols-1 land:grid-cols-2 gap-1.5'>
                        {(() => {
                          const rounds = activeComp.swissSchedule.map((round: any[], ri: number) => ({ round, ri }));
                          if (activeComp.phase !== 'swiss') return [...rounds].reverse();
                          const curIdx = Number(activeComp.matchday) || 0;
                          return [...rounds.filter((r: any) => r.ri === curIdx), ...rounds.filter((r: any) => r.ri > curIdx), ...rounds.filter((r: any) => r.ri < curIdx).reverse()];
                        })().map(({ round, ri }: { round: any[]; ri: number }) => {
                          const isCur = activeComp.phase === 'swiss' && ri === (Number(activeComp.matchday) || 0);
                          const isPast = activeComp.phase !== 'swiss' || ri < (Number(activeComp.matchday) || 0);
                          const dayRecord = Array.isArray(activeComp.history)
                            ? activeComp.history.find((h: any) => h.day === 'Jornada ' + (ri + 1))
                            : null;
                          return (
                            <div key={ri} className={'p-2 rounded-sm bg-[#041109]/85 border border-white/10 ' + (isCur ? 'border-amber-400/55 ring-1 ring-amber-400/30' : 'opacity-90')}>
                              <div className='flex justify-between items-center mb-1.5'>
                                <span className='text-[8.5px] font-black uppercase text-slate-200 italic'>Jornada {ri + 1}</span>
                                <span className={'text-[7px] font-black uppercase px-1.5 py-0.5 rounded-xs ' + (isPast ? 'bg-emerald-500/25 text-emerald-300' : isCur ? 'bg-amber-500/30 text-amber-200' : 'bg-black/50 text-slate-300')}>
                                  {isPast ? 'Finalizado' : isCur ? 'En Curso' : 'Próximo'}
                                </span>
                              </div>
                              <div className='space-y-0.5'>
                                {round.map((m: any, mi: number) => {
                                  const home = (activeComp.teams || []).find((t: any) => t.id === m.homeId);
                                  const away = (activeComp.teams || []).find((t: any) => t.id === m.awayId);
                                  const result = Array.isArray(dayRecord?.results)
                                    ? dayRecord.results.find((r: any) => (r.hId === m.homeId && r.aId === m.awayId) || (r.hId === m.awayId && r.aId === m.homeId))
                                    : undefined;
                                  return (
                                    <div key={mi} className='flex items-center justify-between py-0.5 border-b border-white/5 last:border-0'>
                                      <div className='flex items-center gap-1 flex-1 min-w-0'>
                                        <Shield color1={home?.color1} color2={home?.color2} initial={home?.name} size='xs' logoUrl={home?.logoUrl || null} crestStyle={home?.crestStyle || null} />
                                        <span className='text-[8px] font-bold uppercase italic leading-tight truncate'>{home?.name}</span>
                                      </div>
                                      <div className='shrink-0 mx-1'>
                                        {result ? (
                                          <span className='text-[8.5px] font-black tabular-nums bg-black/50 px-1 rounded-xs border border-white/10'>{result.sh} - {result.sa}</span>
                                        ) : (
                                          <span className='text-[7px] font-black text-slate-400 italic'>VS</span>
                                        )}
                                      </div>
                                      <div className='flex items-center gap-1 flex-1 min-w-0 justify-end'>
                                        <span className='text-[8px] font-bold uppercase italic text-right leading-tight truncate'>{away?.name}</span>
                                        <Shield color1={away?.color1} color2={away?.color2} initial={away?.name} size='xs' logoUrl={away?.logoUrl || null} crestStyle={away?.crestStyle || null} />
                                      </div>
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

                  {activeCompId !== 'C3' && activeCompId !== 'C4' && (activeComp.groups || []).length > 0 && (
                    <div className='space-y-2.5'>
                      <h2 className='text-[11px] font-black uppercase text-slate-200 border-b border-white/15 pb-1'>Fase de Grupos</h2>
                      {(activeComp.groups || []).map((group: any, gi: number) => {
                        const groupTeams = (activeComp.teams || []).filter((t: any) => Array.isArray(group?.teamIds) && group.teamIds.includes(t.id));
                        const isWorldCup = activeCompId === 'C2';
                        const maxMatchdays = Number(activeComp.groupMatchdays) || (isWorldCup ? 3 : 6);
                        const groupSchedule = generateLeagueSchedule(groupTeams, maxMatchdays > 3);
                        return (
                          <div key={gi} className='bg-[#06180d]/55 rounded-md p-2.5 border border-emerald-400/20 shadow-md'>
                            <h3 className='text-[9.5px] font-black uppercase text-blue-400 mb-2 flex items-center gap-1.5'><ShieldIcon size={11} /> {group.name}</h3>
                            <div className='grid grid-cols-1 land:grid-cols-2 gap-1.5'>
                              {(() => {
                                const rounds = groupSchedule.map((round, ri) => ({ round, ri }));
                                const curIdx = activeComp.matchday % maxMatchdays;
                                if (activeComp.phase !== 'groups') return [...rounds].reverse();
                                return [...rounds.filter(r => r.ri === curIdx), ...rounds.filter(r => r.ri > curIdx), ...rounds.filter(r => r.ri < curIdx).reverse()];
                              })().map(({ round, ri }) => {
                                const isCur = activeComp.phase === 'groups' && ri === (activeComp.matchday % maxMatchdays);
                                const isPast = activeComp.phase !== 'groups' || (activeComp.phase === 'groups' && ri < (activeComp.matchday % maxMatchdays));

                                return (
                                  <div key={ri} className={'p-2 rounded-sm bg-[#041109]/85 border border-white/10 ' + (isCur ? 'border-blue-400/50' : 'opacity-85')}>
                                    <div className='flex justify-between items-center mb-1.5'>
                                      <span className='text-[8px] font-black uppercase text-slate-300 italic'>Jornada {ri + 1}</span>
                                      <span className={'text-[7px] font-black uppercase px-1.5 py-0.5 rounded-xs ' + (isPast ? 'bg-emerald-500/25 text-emerald-300' : isCur ? 'bg-blue-500/35 text-blue-200' : 'bg-black/50 text-slate-300')}>{isPast ? 'Finalizado' : isCur ? 'En Curso' : 'Próximo'}</span>
                                    </div>
                                    {round.map((m, mi) => {
                                      const home = (activeComp.teams || []).find((t: any) => t.id === m.homeId); const away = (activeComp.teams || []).find((t: any) => t.id === m.awayId);
                                      const cupDayRecord = Array.isArray(activeComp.history) ? activeComp.history.find((h: any) => h.day === 'Jornada ' + (ri + 1)) : null;
                                      const result = Array.isArray(cupDayRecord?.results) ? cupDayRecord.results.find((r: any) => (r.hId === m.homeId && r.aId === m.awayId) || (r.hId === m.awayId && r.aId === m.homeId)) : undefined;

                                      return (
                                        <div key={mi} className='flex items-center justify-between py-1 border-b border-white/10 last:border-0'>
                                          <div className='flex items-center gap-1.5 flex-1 min-w-0'><Shield color1={home?.color1} color2={home?.color2} initial={home?.name} size='xs' isFlag={home?.isFlag} /><span className='text-[8.5px] font-bold uppercase italic leading-tight break-words'>{home?.name}</span></div>
                                          <div className='flex flex-col items-center shrink-0 mx-1'>
                                            {result ? (
                                              <div className='flex flex-col items-center'>
                                                <span className='text-[9.5px] font-black tabular-nums bg-black/50 px-1.5 rounded-xs border border-white/10'>{result.sh} - {result.sa}</span>
                                                {result.penH != null && result.penA != null && <span className='text-[7px] text-blue-300 font-bold'>(pen {result.penH}-{result.penA})</span>}
                                              </div>
                                            ) : <span className='text-[7.5px] font-black text-slate-400 italic'>VS</span>}
                                          </div>
                                          <div className='flex items-center gap-1.5 flex-1 min-w-0 justify-end'><span className='text-[8.5px] font-bold uppercase italic text-right leading-tight break-words'>{away?.name}</span><Shield color1={away?.color1} color2={away?.color2} initial={away?.name} size='xs' isFlag={away?.isFlag} /></div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {activeComp.bracket && (
                    <div className='space-y-2.5'>
                      <h2 className='text-[11px] font-black uppercase text-slate-200 border-b border-white/15 pb-1'>Eliminatorias</h2>
                      {(() => {
                        const po = ['Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'TercerPuesto', 'Final'];
                        if (cupTournamentEnded || activeComp.phase === 'Terminado') return [...po].reverse();
                        const curIdx = po.indexOf(activeComp.phase);
                        if (curIdx === -1) return po;
                        return [...po.slice(curIdx, curIdx + 1), ...po.slice(curIdx + 1), ...po.slice(0, curIdx).reverse()];
                      })().map(phase => {
                        const matches = activeComp.bracket[phase];
                        if (!matches || (Array.isArray(matches) && matches.length === 0)) return null;
                        const matchArray = Array.isArray(matches) ? matches : [matches];
                        const phases = [isSwissComp ? 'swiss' : 'groups', 'Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'TercerPuesto', 'Final'];
                        const isCupDone = cupTournamentEnded || activeComp.phase === 'Terminado';
                        const currentPhaseIdx = phases.indexOf(activeComp.phase);
                        const phaseIdx = phases.indexOf(phase);
                        const status = isCupDone ? 'Finalizado' : phaseIdx < currentPhaseIdx ? 'Finalizado' : phaseIdx === currentPhaseIdx ? 'En Curso' : 'Próximo';

                        return (
                          <div key={phase} className={'bg-[#06180d]/55 rounded-md p-2.5 border border-emerald-400/20 shadow-md ' + (status === 'En Curso' ? 'ring-1 ring-blue-500/60' : 'opacity-90')}>
                            <div className='flex justify-between items-center mb-2'>
                              <h3 className='text-[9.5px] font-black uppercase text-slate-200'>{phase === 'Dieciseisavos' ? (isSwissComp ? 'Play-offs (1/16)' : 'Dieciseisavos (1/16)') : phase === 'TercerPuesto' ? '3º Puesto' : phase}</h3>
                              <span className={'text-[7px] font-black uppercase px-1.5 py-0.5 rounded-xs ' + (status === 'Finalizado' ? 'bg-emerald-500/25 text-emerald-300' : status === 'En Curso' ? 'bg-blue-500/35 text-blue-200' : 'bg-[#041109] text-slate-300')}>{status}</span>
                            </div>
                            <div className='grid grid-cols-1 land:grid-cols-2 gap-1.5'>
                              {matchArray.map((m: any, mi: number) => {
                                if (!m) return null;
                                const home = (activeComp.teams || []).find((t: any) => t.id === m.hId); const away = (activeComp.teams || []).find((t: any) => t.id === m.aId);
                                const isChampions = activeCompId === 'C1' || activeCompId === 'C3' || activeCompId === 'C4';
                                const isTwoLegged = (isChampions || isSwissTwoLeggedRound(activeComp, phase)) && phase !== 'Final' && phase !== 'TercerPuesto';
                                const isPlayedIda = m.sh !== null && m.sh !== undefined;
                                const isPlayedVuelta = isTwoLegged && m.sh2 !== null && m.sh2 !== undefined;
                                const totH = (m.sh || 0) + (m.sh2 || 0);
                                const totA = (m.sa || 0) + (m.sa2 || 0);

                                const passWinnerId = resolveKnockoutMatchWinnerId(m, isTwoLegged);
                                const passWinner = passWinnerId != null ? (activeComp.teams || []).find((t: any) => t.id === passWinnerId) || null : null;

                                return (
                                  <div key={mi} className='flex flex-col bg-[#041109]/85 p-2 rounded-sm gap-1.5 border border-white/10'>
                                    <div className='flex items-center justify-between'>
                                      <div className='flex items-center gap-1.5 flex-1 min-w-0'><Shield color1={home?.color1} color2={home?.color2} initial={home?.name || '?'} size='xs' isFlag={home?.isFlag} /><span className={`text-[8.5px] font-bold uppercase italic leading-tight break-words ${passWinner?.id === home?.id ? 'text-amber-300 font-black' : home ? 'text-slate-200' : 'text-slate-500'}`}>{home?.name || 'Por definir'}</span></div>
                                      <div className='flex flex-col items-center shrink-0 mx-1.5'>
                                        {isPlayedIda ? (
                                          <div className='flex flex-col items-center gap-0.5'>
                                            <div className='flex items-center gap-1 bg-black/50 px-1.5 py-0.5 rounded-xs border border-white/10'>
                                              <span className='text-[9.5px] font-black tabular-nums'>{m.sh} - {m.sa}</span>
                                              {isTwoLegged && <span className='text-[6.5px] font-bold text-slate-400 uppercase italic'>Ida</span>}
                                            </div>
                                            {!isTwoLegged && m.penH !== null && m.penH !== undefined && (
                                              <span className='text-[7px] text-amber-300 font-black'>({m.penH}-{m.penA} pen)</span>
                                            )}
                                          </div>
                                        ) : (
                                          <span className='text-[7.5px] font-black text-slate-500 italic'>{isTwoLegged ? 'VS (Ida)' : 'VS'}</span>
                                        )}
                                      </div>
                                      <div className='flex items-center gap-1.5 flex-1 min-w-0 justify-end'><span className={`text-[8.5px] font-bold uppercase italic text-right leading-tight break-words ${passWinner?.id === away?.id ? 'text-amber-300 font-black' : away ? 'text-slate-200' : 'text-slate-500'}`}>{away?.name || 'Por definir'}</span><Shield color1={away?.color1} color2={away?.color2} initial={away?.name || '?'} size='xs' isFlag={away?.isFlag} /></div>
                                    </div>

                                    {isTwoLegged && (
                                      <div className='flex items-center justify-between border-t border-white/10 pt-1.5'>
                                        <div className='flex items-center gap-1.5 flex-1 min-w-0'><Shield color1={away?.color1} color2={away?.color2} initial={away?.name || '?'} size='xs' isFlag={away?.isFlag} /><span className={`text-[8.5px] font-bold uppercase italic leading-tight break-words ${passWinner?.id === away?.id ? 'text-amber-300 font-black' : away ? 'text-slate-200' : 'text-slate-500'}`}>{away?.name || 'Por definir'}</span></div>
                                        <div className='flex flex-col items-center shrink-0 mx-1.5'>
                                          {isPlayedVuelta ? (
                                            <div className='flex flex-col items-center'>
                                              <div className='flex items-center gap-1 bg-black/50 px-1.5 py-0.5 rounded-xs border border-white/10'><span className='text-[9.5px] font-black tabular-nums'>{m.sh2} - {m.sa2}</span><span className='text-[6.5px] font-bold text-slate-400 uppercase italic'>Vuelta</span></div>
                                              <div className='flex items-center gap-1 mt-0.5'>
                                                <span className='text-[7.5px] font-black text-amber-300 uppercase italic bg-amber-500/20 border border-amber-500/30 px-1 rounded-xs'>Global: {totH} - {totA}</span>
                                                {m.penH !== undefined && m.penH !== null && <span className='text-[6.5px] text-blue-200 font-bold'>(pen {m.penH}-{m.penA})</span>}
                                              </div>
                                            </div>
                                          ) : <span className='text-[7.5px] font-black text-slate-500 italic'>VS (Vuelta)</span>}
                                        </div>
                                        <div className='flex items-center gap-1.5 flex-1 min-w-0 justify-end'><span className={`text-[8.5px] font-bold uppercase italic text-right leading-tight break-words ${passWinner?.id === home?.id ? 'text-amber-300 font-black' : home ? 'text-slate-200' : 'text-slate-500'}`}>{home?.name || 'Por definir'}</span><Shield color1={home?.color1} color2={home?.color2} initial={home?.name || '?'} size='xs' isFlag={home?.isFlag} /></div>
                                      </div>
                                    )}

                                    {passWinner && (
                                      <div className='mt-0.5 pt-1 border-t border-white/10 flex items-center justify-center gap-1.5 bg-emerald-900/30 rounded-xs py-0.5 px-1.5'>
                                        <span className='text-[7px] font-black uppercase text-emerald-300 italic shrink-0'>{phase === 'Final' ? '🏆 Campeón:' : 'Pasa:'}</span>
                                        <Shield color1={passWinner.color1} color2={passWinner.color2} initial={passWinner.name} size='xs' isFlag={passWinner.isFlag} />
                                        <span className='text-[8px] font-black uppercase italic text-white leading-tight break-words'>{passWinner.name}</span>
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
                  )}
                </div>
              )}
            </div>
          </GameModal>
        )}
        {compView === 'bracket' && (
          <GameModal title='Eliminatorias' subtitle={activeComp?.name} onClose={() => setCompView('main')} maxWidth='max-w-4xl'>
            {!activeComp.bracket ? (
              <div className='text-center py-8 text-slate-300 font-black bg-[#06180d]/55 rounded-md border border-emerald-400/20 uppercase italic text-[10px] shadow-md'>
                {isSwissComp
                  ? 'El cuadro de Play-offs y Eliminatorias se generará al finalizar la Fase de Liga.'
                  : 'Las eliminatorias se generarán al finalizar la fase de grupos.'}
              </div>
            ) : (
              <div className='space-y-2.5'>
                {/* SELECTOR DE RONDA EN CHIPS */}
                <div className='flex items-center gap-1 overflow-x-auto pb-1 custom-scrollbar -mx-1 px-1 touch-auto'>
                  {['ALL', 'Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'TercerPuesto', 'Final']
                    .filter(p => p === 'ALL' || activeComp.bracket[p])
                    .map(rk => (
                      <button
                        key={rk}
                        type='button'
                        onClick={() => setBracketRoundFilter(rk)}
                        className={`px-2.5 py-1 rounded-sm text-[8.5px] font-black uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                          bracketRoundFilter === rk
                            ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-sm border border-purple-400/50'
                            : 'bg-[#041109]/85 text-slate-400 hover:text-white border border-white/10'
                        }`}
                      >
                        {rk === 'ALL' ? 'Todas las Rondas' : rk === 'Dieciseisavos' ? (isSwissComp ? 'Play-offs (1/16)' : 'Dieciseisavos') : rk === 'TercerPuesto' ? '3º Puesto' : rk}
                      </button>
                    ))}
                </div>

                <div className='flex items-center justify-between px-0.5 text-[7.5px] font-black uppercase text-slate-400'>
                  <span>Rondas Eliminatorias</span>
                  <span className='bg-[#041109]/85 px-1.5 py-0.5 rounded-xs border border-white/10 text-slate-300'>
                    {bracketRoundFilter === 'ALL' ? '← Desliza lateral y verticalmente →' : 'Vista de Ronda'}
                  </span>
                </div>

                <div className={`${
                  bracketRoundFilter === 'ALL'
                    ? 'flex gap-2.5 overflow-x-auto custom-scrollbar pb-3 scroll-smooth -mx-1 px-1 touch-auto'
                    : 'grid grid-cols-1 land:grid-cols-2 gap-2'
                }`}>
                  {['Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'TercerPuesto', 'Final']
                    .filter(p => activeComp.bracket[p] && (bracketRoundFilter === 'ALL' || bracketRoundFilter === p))
                    .map(phase => {
                    const isChampions = activeCompId === 'C1' || activeCompId === 'C3' || activeCompId === 'C4';
                    const isTwoLegged = (isChampions || isSwissTwoLeggedRound(activeComp, phase)) && phase !== 'Final' && phase !== 'TercerPuesto';
                    return (
                      <div key={phase} className={`${bracketRoundFilter === 'ALL' ? 'min-w-[240px] sm:min-w-[265px] flex-shrink-0' : 'w-full'} space-y-1.5`}>
                        <div className='flex items-center justify-between bg-[#06180d]/56 px-2.5 py-1.5 rounded-sm border border-white/10'>
                          <h3 className='text-[9.5px] font-black uppercase text-blue-300'>{phase === 'Dieciseisavos' ? (isSwissComp ? 'Play-offs (1/16)' : 'Dieciseisavos (1/16)') : phase === 'TercerPuesto' ? '3º Puesto' : phase}</h3>
                          {isTwoLegged ? (
                            <div className='flex items-center gap-1.5 text-[7px] font-black uppercase tracking-wider text-slate-400'>
                              <span className='w-4.5 text-center'>Ida</span>
                              <span className='w-4.5 text-center'>Vta</span>
                              <span className='w-5.5 text-center text-amber-300'>Glob</span>
                            </div>
                          ) : (
                            <span className='text-[7px] font-bold text-amber-300 uppercase'>{phase === 'Final' ? 'Final' : phase === 'TercerPuesto' ? '3º Puesto' : '1 Partido'}</span>
                          )}
                        </div>
                        <div className='grid grid-cols-1 gap-1.5'>
                          {(Array.isArray(activeComp.bracket[phase]) ? activeComp.bracket[phase] : [activeComp.bracket[phase]]).filter((m: any) => m !== null).map((m: any, mi: number) => {
                            const h = (activeComp.teams || []).find((t: any) => t.id === m.hId);
                            const a = (activeComp.teams || []).find((t: any) => t.id === m.aId);
                            const hasIda = m.sh !== null && m.sh !== undefined;
                            const hasVuelta = isTwoLegged && m.sh2 !== null && m.sh2 !== undefined;
                            const totH = (m.sh || 0) + (m.sh2 || 0);
                            const totA = (m.sa || 0) + (m.sa2 || 0);
                            const winnerId = resolveKnockoutMatchWinnerId(m, isTwoLegged);
                            const matchWinner = winnerId != null ? (activeComp.teams || []).find((t: any) => t.id === winnerId) || null : null;

                            return (
                              <div key={mi} className='bg-[#041109]/85 rounded-sm p-2 border border-white/10 flex flex-col gap-1 shadow-sm'>
                                {/* Fila Equipo 1 */}
                                <div className='flex justify-between items-center py-0.5'>
                                  <div className='flex items-center gap-1.5 flex-1 min-w-0 pr-1'>
                                    <Shield color1={h?.color1} color2={h?.color2} initial={h?.name || '?'} size='xs' isFlag={h?.isFlag} />
                                    <span className={`text-[8.5px] font-black uppercase italic leading-tight break-words ${matchWinner?.id === h?.id ? 'text-amber-300 font-black' : h ? 'text-slate-200' : 'text-slate-500'}`}>
                                      {h?.name || 'Por definir'}
                                    </span>
                                  </div>
                                  {isTwoLegged ? (
                                    <div className='flex items-center gap-1 tabular-nums text-[8.5px] shrink-0 font-bold'>
                                      <span className={`w-4.5 text-center py-0.5 rounded-xs ${hasIda ? 'bg-black/50 text-slate-200' : 'text-slate-600'}`}>{hasIda ? m.sh : '—'}</span>
                                      <span className={`w-4.5 text-center py-0.5 rounded-xs ${hasVuelta ? 'bg-black/50 text-slate-200' : 'text-slate-600'}`}>{hasVuelta ? m.sh2 : '—'}</span>
                                      <span className={`w-5.5 text-center py-0.5 rounded-xs font-black ${hasVuelta ? (matchWinner?.id === h?.id ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300') : 'text-slate-600'}`}>
                                        {hasVuelta ? totH : '—'}
                                      </span>
                                      {hasVuelta && m.penH !== null && m.penH !== undefined && (
                                        <span className='text-amber-400 text-[7px] font-black'>({m.penH})</span>
                                      )}
                                    </div>
                                  ) : (
                                    <div className='flex items-center gap-1 tabular-nums text-[9px] font-black'>
                                      <span className={`px-2 py-0.5 rounded-xs ${hasIda ? (matchWinner?.id === h?.id ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-200') : 'text-slate-600'}`}>
                                        {hasIda ? m.sh : '—'}
                                      </span>
                                      {m.penH !== null && m.penH !== undefined && <span className='text-amber-400 text-[7px]'>({m.penH})</span>}
                                    </div>
                                  )}
                                </div>

                                {/* Fila Equipo 2 */}
                                <div className='flex justify-between items-center py-0.5 border-t border-white/10'>
                                  <div className='flex items-center gap-1.5 flex-1 min-w-0 pr-1'>
                                    <Shield color1={a?.color1} color2={a?.color2} initial={a?.name || '?'} size='xs' isFlag={a?.isFlag} />
                                    <span className={`text-[8.5px] font-black uppercase italic leading-tight break-words ${matchWinner?.id === a?.id ? 'text-amber-300 font-black' : a ? 'text-slate-200' : 'text-slate-500'}`}>
                                      {a?.name || 'Por definir'}
                                    </span>
                                  </div>
                                  {isTwoLegged ? (
                                    <div className='flex items-center gap-1 tabular-nums text-[8.5px] shrink-0 font-bold'>
                                      <span className={`w-4.5 text-center py-0.5 rounded-xs ${hasIda ? 'bg-black/50 text-slate-200' : 'text-slate-600'}`}>{hasIda ? m.sa : '—'}</span>
                                      <span className={`w-4.5 text-center py-0.5 rounded-xs ${hasVuelta ? 'bg-black/50 text-slate-200' : 'text-slate-600'}`}>{hasVuelta ? m.sa2 : '—'}</span>
                                      <span className={`w-5.5 text-center py-0.5 rounded-xs font-black ${hasVuelta ? (matchWinner?.id === a?.id ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300') : 'text-slate-600'}`}>
                                        {hasVuelta ? totA : '—'}
                                      </span>
                                      {hasVuelta && m.penA !== null && m.penA !== undefined && (
                                        <span className='text-amber-400 text-[7px] font-black'>({m.penA})</span>
                                      )}
                                    </div>
                                  ) : (
                                    <div className='flex items-center gap-1 tabular-nums text-[9px] font-black'>
                                      <span className={`px-2 py-0.5 rounded-xs ${hasIda ? (matchWinner?.id === a?.id ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-200') : 'text-slate-600'}`}>
                                        {hasIda ? m.sa : '—'}
                                      </span>
                                      {m.penA !== null && m.penA !== undefined && <span className='text-amber-400 text-[7px]'>({m.penA})</span>}
                                    </div>
                                  )}
                                </div>

                                {/* Indicador de Ganador / Clasificado */}
                                {matchWinner ? (
                                  <div className='mt-0.5 pt-1 border-t border-white/10 flex items-center justify-between gap-2 text-[7.5px] font-black uppercase text-emerald-400'>
                                    <span className='shrink-0'>{phase === 'Final' ? '🏆 Campeón:' : phase === 'TercerPuesto' ? '🥉 3º Puesto:' : 'Pasa:'}</span>
                                    <span className='text-amber-300 leading-tight break-words text-right'>{matchWinner.name}</span>
                                  </div>
                                ) : null}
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
          </GameModal>
        )}
        {compView === 'teamSelect' && (
          <GameModal
            title={`Seleccionar Equipo ${isLeague && !isCustomTournament ? `(${currentDiv}ª Div)` : ''}`}
            subtitle={activeComp?.name}
            onClose={() => setCompView('main')}
            maxWidth='max-w-3xl'
            headerRight={isLeague && !isCustomTournament ? (
              <div className='flex bg-[#041109]/90 p-0.5 rounded-sm border border-white/10'>
                <button onClick={() => setViewDiv(1)} className={`px-2 py-1 text-[8.5px] font-black uppercase italic rounded-xs transition-all cursor-pointer border ${currentDiv === 1 ? 'bg-[#0c321c] text-white border-emerald-400/50 shadow-sm' : 'text-slate-300 hover:text-white border-transparent'}`}>1ª Div</button>
                <button onClick={() => setViewDiv(2)} className={`px-2 py-1 text-[8.5px] font-black uppercase italic rounded-xs transition-all cursor-pointer border ${currentDiv === 2 ? 'bg-[#08262e] text-cyan-200 border-cyan-400/50 shadow-sm' : 'text-slate-300 hover:text-white border-transparent'}`}>2ª Div</button>
                {hasDiv3 && (
                  <button onClick={() => setViewDiv(3)} className={`px-2 py-1 text-[8.5px] font-black uppercase italic rounded-xs transition-all cursor-pointer border ${currentDiv === 3 ? 'bg-[#261a08] text-amber-200 border-amber-400/50 shadow-sm' : 'text-slate-300 hover:text-white border-transparent'}`}>3ª Div</button>
                )}
              </div>
            ) : undefined}
          >
            <div className='grid grid-cols-1 sm:grid-cols-2 land:grid-cols-3 gap-1.5'>
              {Array.isArray(currentTeams) && currentTeams.map(t => (
                <button key={t.id} onClick={() => { updateActiveComp(currentDiv === 3 ? { userTeamId3: t.id } : currentDiv === 2 ? { userTeamId2: t.id } : { userTeamId: t.id }); setCompView('main'); }} className={'flex items-center gap-2 p-2 rounded-sm border transition-colors duration-150 active:scale-95 cursor-pointer ' + (t.id === currentUserTeamId ? 'bg-[#0a233d] border-blue-400/55 shadow-sm' : 'bg-[#041109]/55 border-white/15 hover:border-white/35')}>
                  <Shield color1={t?.color1} color2={t?.color2} initial={t?.name} size='xs' isFlag={t?.isFlag} />
                  <div className='text-left min-w-0'>
                    <p className='text-[10px] font-black uppercase italic text-white leading-tight break-words'>{t?.name}</p>
                    <p className='text-[8px] font-bold text-slate-300 uppercase bg-black/40 px-1 py-0.2 rounded-xs inline-block mt-0.5 tabular-nums'>{t?.att + '/' + t?.opp + '/' + t?.def}</p>
                  </div>
                  {t.id === currentUserTeamId && <div className='ml-auto bg-blue-500/30 border border-blue-400/50 p-1 rounded-xs shrink-0'><Check size={11} className="text-white"/></div>}
                </button>
              ))}
            </div>
          </GameModal>
        )}
        {compView === 'config' && (
          <GameModal title='Ajustes y Equipos' subtitle={activeComp?.name} onClose={() => setCompView('main')} maxWidth='max-w-3xl'>
            <ConfigPanel
              embedded={true}
              initialComp={activeComp}
              compId={activeCompId}
              allComps={comps}
              careerActive={Boolean(career?.active)}
              clubBank={clubBank}
              onSaveClubBank={onSaveClubBank}
              onSave={(draftData) => { updateActiveComp(draftData); setCompView('main'); }}
              onCancel={() => setCompView('main')}
              onTotalReset={handleTotalReset}
            />
          </GameModal>
        )}
      </AnimatePresence>
    </>
  );
};
