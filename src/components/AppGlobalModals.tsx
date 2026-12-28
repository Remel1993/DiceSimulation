import React, { useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle } from 'lucide-react';
import { sortStandings } from '@/lib/leagueEngine';
import { expectedPosition, resolveCareerBoardState, resolveCupSummaryForTeam } from '@/lib/career';
import { isWorldCupSeason } from '@/lib/seasonCalendar';
import { GameModal } from './ui/GameUI';
import { WelcomeRulesModal } from './WelcomeRulesModal';
import { ArchiveView } from './ArchiveView';
import { CareerSeasonReviewModal } from './career/CareerSeasonReviewModal';
import { WorldCupPlayoffModal } from './WorldCupPlayoffModal';
import { SimulationInjuryAlertModal } from './SimulationInjuryAlertModal';
import { CareerUltimatumModal } from './CareerUltimatumModal';
import { CareerDismissalModal } from './CareerDismissalModal';
import { SeasonCalendarModal } from './SeasonCalendarModal';
import { NationalCupsModal } from './NationalCupsModal';
import {
  NationalCupId,
  getNationalCupIdForLeague,
  resolveNationalCupMatchForTeam
} from '@/lib/nationalCups';
import { isDetachedFromCurrentClub, isGlobalSeasonComplete } from '@/lib/seasonSync';
import { applyCareerDilemmaChoice, extractDilemmaTablePosition } from '@/lib/careerDilemmas';
import { applyCareerBoardEventChoice, dismissCareerBoardEvent } from '@/lib/careerBoardEvents';
import { CareerDilemmaModal, preloadDilemmaSceneImages } from './career/CareerDilemmaModal';
import { CareerBoardEventModal } from './career/CareerBoardEventModal';

export interface AppGlobalModalsProps {
  view: string;
  setView: (v: string) => void;
  selectedArchiveEntry: any;
  setSelectedArchiveEntry: (entry: any) => void;
  archive: any[];
  comps: Record<string, any>;
  seasonState: any;
  career: any;
  setCareer: React.Dispatch<React.SetStateAction<any>>;
  careerTeam: any;
  careerWcTeam: any;
  careerReview: any;
  setCareerReview: (review: any) => void;
  pendingNewSeasonAfterReview: boolean;
  acceptCareerOffer: (offer: any) => void;
  renewCareerContract: () => void;
  closeCareerReview: () => void;
  finishWorldCupCareer: () => void;
  continueWorldCupCareer: () => void;
  proceedNewSeasonAfterReview: () => void;
  playWorldCupPlayoffMatch: (round?: any) => void;
  skipWorldCupPlayoffToOffers: () => void;
  confirmWorldCupPlayoffWin: () => void;
  handleArchiveAndResetCareer: () => void;
  simulationInjuryAlert: any;
  setSimulationInjuryAlert: (val: any) => void;
  handleSimulationInjuryChoice: (option: any) => void;
  setCareerTab: React.Dispatch<React.SetStateAction<'main' | 'squad' | 'competitions' | 'market' | 'career'>>;
  setCareerMarketSubTab: React.Dispatch<React.SetStateAction<'jobs' | 'inbox'>>;
  isSeasonCalendarOpen: boolean;
  setIsSeasonCalendarOpen: (open: boolean) => void;
  isNationalCupsOpen: boolean;
  setIsNationalCupsOpen: (open: boolean) => void;
  careerNcId?: string | null;
  onOpenNationalCup?: (cupId: NationalCupId) => void;
  showExitConfirmModal: boolean;
  setShowExitConfirmModal: (open: boolean) => void;
  confirmExitApp: () => void;
  exitReadyNotice: boolean;
  allLeaguesFinished?: boolean;
  gameMode?: 'technical' | 'worldcup' | 'custom';
  careerUi: any;
}

export const AppGlobalModals: React.FC<AppGlobalModalsProps> = ({
  view,
  setView,
  selectedArchiveEntry,
  setSelectedArchiveEntry,
  archive,
  comps,
  seasonState,
  career,
  setCareer,
  careerTeam,
  careerWcTeam,
  careerReview,
  setCareerReview,
  pendingNewSeasonAfterReview,
  acceptCareerOffer,
  renewCareerContract,
  closeCareerReview,
  finishWorldCupCareer,
  continueWorldCupCareer,
  proceedNewSeasonAfterReview,
  playWorldCupPlayoffMatch,
  skipWorldCupPlayoffToOffers,
  confirmWorldCupPlayoffWin,
  handleArchiveAndResetCareer,
  simulationInjuryAlert,
  setSimulationInjuryAlert,
  handleSimulationInjuryChoice,
  setCareerTab,
  setCareerMarketSubTab,
  isSeasonCalendarOpen,
  setIsSeasonCalendarOpen,
  isNationalCupsOpen,
  setIsNationalCupsOpen,
  careerNcId,
  onOpenNationalCup,
  showExitConfirmModal,
  setShowExitConfirmModal,
  confirmExitApp,
  exitReadyNotice,
  allLeaguesFinished = false,
  gameMode = 'technical',
  careerUi
}) => {
  useEffect(() => {
    if (!career?.active) return;
    if (typeof window === 'undefined') return;
    const win = window as any;
    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(() => preloadDilemmaSceneImages(), { timeout: 1500 });
      return () => win.cancelIdleCallback?.(idleId);
    }
    const timerId = window.setTimeout(() => preloadDilemmaSceneImages(), 350);
    return () => window.clearTimeout(timerId);
  }, [career?.active]);

  const currentBoardConfidenceScore = useMemo(() => {
    if (!career?.active || (!career?.activeDilemma && !career?.pendingBoardEvent)) {
      return null;
    }
    const isNational = career.compId === 'C2';
    const comp = career.compId ? comps?.[career.compId] : null;
    const rawTeams = isNational
      ? (comp?.teams || [])
      : ((career.div === 3 ? comp?.teams3 : career.div === 2 ? comp?.teams2 : comp?.teams) || []);
    const standings = sortStandings(rawTeams);
    const team = isNational ? (careerWcTeam || careerTeam) : careerTeam;
    const posIdx = standings.findIndex((t: any) => t?.id === career.teamId);
    const position = posIdx >= 0 ? posIdx + 1 : null;
    const expected = expectedPosition(standings, career.teamId);
    const log = Array.isArray(career.seasonLog) ? career.seasonLog : [];
    const wcOnlyLog = log.filter((l: any) => l?.isWorldCup);
    const leagueOnlyLog = log.filter(
      (l: any) => l && !l.isChampions && !l.isEuropaLeague && !l.isUel && !l.isConferenceLeague && !l.isUecl && !l.isNationalCup && !l.isNc && !l.isWorldCup
    );
    const played = isNational ? (team?.p ?? wcOnlyLog.length) : (team?.p ?? leagueOnlyLog.length);
    const teamName = team?.name || career.teamName;
    const clInfo = !isNational && comps?.C1 ? resolveCupSummaryForTeam(comps.C1, teamName, 'C1') : null;
    const uelInfo = !isNational && comps?.C3 ? resolveCupSummaryForTeam(comps.C3, teamName, 'C3') : null;
    const ueclInfo = !isNational && comps?.C4 ? resolveCupSummaryForTeam(comps.C4, teamName, 'C4') : null;
    const ncId = !isNational && career.compId ? getNationalCupIdForLeague(career.compId) : null;
    const ncInfo = !isNational && ncId && comps?.[ncId]
      ? resolveNationalCupMatchForTeam(comps[ncId], teamName, career.teamId)
      : null;
    const wcInfo = isNational && comps?.C2 ? resolveCupSummaryForTeam(comps.C2, teamName, 'C2') : null;
    const boardState = resolveCareerBoardState({
      career,
      teams: standings,
      team,
      position,
      expected,
      reputation: career.reputation,
      pe: career.pe,
      seasonLog: log,
      played,
      totalRounds: Math.max(0, ((standings?.length || 20) - 1) * 2),
      season: seasonState?.season,
      clInfo,
      uelInfo,
      ueclInfo,
      ncInfo,
      wcInfo,
      respectFrozenDismissal: true
    });
    return boardState?.boardConfidence?.score ?? null;
  }, [career, comps, careerTeam, careerWcTeam, seasonState?.season]);

  const currentDilemmaTablePosition = useMemo(() => {
    if (!career?.active || !career?.activeDilemma) return null;
    return extractDilemmaTablePosition({ career, comps });
  }, [career, comps]);

  return (
    <>
      <AnimatePresence>
        {view === 'rules' && (
          <WelcomeRulesModal isOpen={true} onClose={() => setView('hub')} />
        )}
        {view === 'archive' && (
          <GameModal
            title='Archivo Histórico'
            subtitle='Campeones y palmarés'
            onClose={() => { setSelectedArchiveEntry(null); setView('hub'); }}
            maxWidth='max-w-3xl'
          >
            <ArchiveView selectedArchiveEntry={selectedArchiveEntry} setSelectedArchiveEntry={setSelectedArchiveEntry} setView={setView} archive={archive} comps={comps} embedded={true} />
          </GameModal>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {careerReview && (
          <CareerSeasonReviewModal
            review={careerReview}
            onAcceptOffer={acceptCareerOffer}
            onRenew={renewCareerContract}
            onStay={closeCareerReview}
            onDeclineFired={finishWorldCupCareer}
            pendingNewSeason={pendingNewSeasonAfterReview}
            isGlobalSeasonOver={isGlobalSeasonComplete({
              currentWeek: seasonState?.currentWeek || 1,
              comps,
              allLeaguesFinished: Boolean(allLeaguesFinished),
              careerWorldCupEliminated: Boolean(
                career?.compId === 'C2' &&
                careerWcTeam &&
                resolveCupSummaryForTeam(comps?.C2, careerWcTeam?.name, 'C2')?.eliminated
              ),
              gameMode
            })}
            onProceedNewSeason={proceedNewSeasonAfterReview}
            onFinishWorldCup={finishWorldCupCareer}
            onContinueWorldCup={(career?.signedForSeason === (seasonState?.season || 1) || Boolean(career?.pendingNextSeasonContract) || !isWorldCupSeason((seasonState?.season || 1) + 1)) ? undefined : continueWorldCupCareer}
            standings={career?.compId && career.compId !== 'C2' && comps?.[career.compId] ? sortStandings((career.div === 3 ? comps[career.compId]?.teams3 : career.div === 2 ? comps[career.compId]?.teams2 : comps[career.compId]?.teams) || []) : []}
            wcTeam={careerWcTeam || careerTeam}
            teamId={career?.teamId}
            isDiv2={career?.div === 2}
            div={career?.div}
            compName={career?.compId ? comps?.[career.compId]?.name : ''}
            allComps={comps}
            currentWeek={seasonState?.currentWeek || 1}
            allLeaguesFinished={allLeaguesFinished}
            gameMode={gameMode}
            ui={careerUi}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {career?.active && career?.pendingWcPlayoff && view === 'career' && (
          <WorldCupPlayoffModal
            isOpen={Boolean(career?.active && career?.pendingWcPlayoff && view === 'career')}
            playoff={career.pendingWcPlayoff}
            onPlayMatch={playWorldCupPlayoffMatch}
            onSkipToOffers={skipWorldCupPlayoffToOffers}
            onConfirmWin={confirmWorldCupPlayoffWin}
            onAcceptOffer={(offer) => acceptCareerOffer(offer)}
            onExitToSelector={handleArchiveAndResetCareer}
            ui={careerUi}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {simulationInjuryAlert && view === 'career' && (
          <SimulationInjuryAlertModal
            isOpen={!!simulationInjuryAlert && view === 'career'}
            affectedAttr={simulationInjuryAlert.affectedAttr}
            attrLabel={simulationInjuryAlert.attrLabel}
            die={simulationInjuryAlert.die}
            physioCost={simulationInjuryAlert.physioCost}
            categoryLabel={simulationInjuryAlert.categoryLabel}
            career={career}
            team={careerTeam}
            onSelectOption={handleSimulationInjuryChoice}
            onCancel={() => setSimulationInjuryAlert(null)}
            ui={careerUi}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {career?.pendingUltimatumModal && !career?.pendingDismissalModal && (view === 'career' || view === 'hub') && (
          <CareerUltimatumModal
            isOpen={!!career?.pendingUltimatumModal && !career?.pendingDismissalModal && (view === 'career' || view === 'hub')}
            ultimatum={career.pendingUltimatumModal}
            onDismiss={() => setCareer((c: any) => ({ ...c, pendingUltimatumModal: null }))}
            ui={careerUi}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {career?.pendingDismissalModal && (view === 'career' || view === 'hub') && (
          <CareerDismissalModal
            isOpen={!!career?.pendingDismissalModal && (view === 'career' || view === 'hub')}
            dismissal={career.pendingDismissalModal}
            onViewRescueOffers={() => {
              setCareer((c: any) => ({ ...c, pendingDismissalModal: null }));
              setCareerReview(null);
              setCareerTab('market');
              setCareerMarketSubTab('inbox');
              setView('career');
            }}
            onViewSeasonReview={careerReview ? () => {
              setCareer((c: any) => ({ ...c, pendingDismissalModal: null }));
            } : undefined}
            onDeclineAndArchive={handleArchiveAndResetCareer}
            onDismiss={() => setCareer((c: any) => ({ ...c, pendingDismissalModal: null }))}
            ui={careerUi}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {career?.active &&
          career?.activeDilemma &&
          !career?.pendingDismissalModal &&
          !career?.pendingUltimatumModal &&
          !career?.pendingWcPlayoff &&
          !careerReview &&
          !simulationInjuryAlert &&
          view === 'career' && (
            <CareerDilemmaModal
              isOpen={true}
              dilemma={career.activeDilemma}
              career={career}
              boardConfidenceScore={currentBoardConfidenceScore}
              tablePosition={currentDilemmaTablePosition}
              currentSeason={seasonState?.season}
              onSelectChoice={(choice) =>
                setCareer((c: any) => applyCareerDilemmaChoice(c, choice))
              }
              onDismissResolved={() =>
                setCareer((c: any) => ({ ...c, activeDilemma: null }))
              }
              onSkipDilemma={() =>
                setCareer((c: any) => ({
                  ...c,
                  activeDilemma: null,
                  nextDilemmaWeek: Math.max(
                    typeof c?.nextDilemmaWeek === 'number' ? c.nextDilemmaWeek : 6,
                    (seasonState?.currentWeek || 1) + 4
                  )
                }))
              }
            />
          )}
      </AnimatePresence>
      <AnimatePresence>
        {career?.active &&
          career?.pendingBoardEvent &&
          !career?.activeDilemma &&
          !career?.pendingDismissalModal &&
          !career?.pendingUltimatumModal &&
          !career?.pendingWcPlayoff &&
          !careerReview &&
          !simulationInjuryAlert &&
          view === 'career' && (
            <CareerBoardEventModal
              isOpen={true}
              event={career.pendingBoardEvent}
              career={career}
              boardConfidenceScore={currentBoardConfidenceScore}
              onSelectChoice={(choice) =>
                setCareer((c: any) => applyCareerBoardEventChoice(c, choice))
              }
              onDismiss={(wasSkipped) =>
                setCareer((c: any) =>
                  dismissCareerBoardEvent(c, seasonState?.currentWeek || 1, wasSkipped)
                )
              }
            />
          )}
      </AnimatePresence>
      <AnimatePresence>
        {isSeasonCalendarOpen && (
          <SeasonCalendarModal
            isOpen={isSeasonCalendarOpen}
            onClose={() => setIsSeasonCalendarOpen(false)}
            currentWeek={seasonState?.currentWeek || 1}
            seasonNumber={seasonState?.season || 1}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {isNationalCupsOpen && (
          <NationalCupsModal
            isOpen={isNationalCupsOpen}
            onClose={() => setIsNationalCupsOpen(false)}
            comps={comps}
            currentWeek={seasonState?.currentWeek || 1}
            seasonNumber={seasonState?.season || 1}
            careerActive={Boolean(career?.active && !isDetachedFromCurrentClub(career))}
            careerNcId={careerNcId}
            careerTeamName={careerTeam?.name || null}
            careerTeamId={career?.teamId ?? null}
            onOpenCup={onOpenNationalCup}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {showExitConfirmModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className='fixed inset-0 z-[160] flex items-center justify-center p-4 bg-black/55'
            onClick={() => setShowExitConfirmModal(false)}
          >
            <motion.div
              initial={{ scale: 0.97, y: 8, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.97, y: 8, opacity: 0 }}
              transition={{ duration: 0.12 }}
              role='dialog'
              aria-modal='true'
              aria-labelledby='exit-confirm-title'
              onClick={(e) => e.stopPropagation()}
              className='w-full max-w-sm bg-[#06180d]/84 sim-modal-shell rounded-md border border-sky-400/35 shadow-[0_24px_60px_rgba(0,0,0,0.85)] overflow-hidden relative'
            >
              <div className='absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-sky-400 to-transparent' />
              <div className='p-4 text-center space-y-3'>
                <div className='flex items-center justify-center gap-2.5'>
                  <div className='w-9 h-9 rounded-sm bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-300 shrink-0'>
                    <AlertCircle size={20} />
                  </div>
                  <h2 id='exit-confirm-title' className='text-base font-black uppercase italic text-white'>
                    ¿Salir de Dice Simulation?
                  </h2>
                </div>
                <p className='text-xs font-medium text-slate-200 leading-snug'>
                  Tu progreso y partidas guardadas permanecen seguros en tu dispositivo.
                </p>
                <div className='grid grid-cols-2 gap-2 pt-1'>
                  <button
                    type='button'
                    onClick={() => setShowExitConfirmModal(false)}
                    className='py-2.5 px-3 rounded-sm bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-100 text-[10.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer'
                  >
                    Cancelar
                  </button>
                  <button
                    type='button'
                    data-exit-confirm='true'
                    onClick={confirmExitApp}
                    className='py-2.5 px-3 rounded-sm bg-[#320a10] hover:bg-[#490f18] border border-rose-400/45 text-rose-100 text-[10.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer'
                  >
                    Sí, salir
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {exitReadyNotice && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className='fixed bottom-4 left-1/2 -translate-x-1/2 z-[155] px-3 py-1.5 rounded-md bg-[#06180d]/82 sim-modal-shell border border-sky-400/40 text-slate-100 text-[10px] font-bold shadow-2xl pointer-events-none whitespace-nowrap'
          >
            Pulsa atrás de nuevo o cierra la pestaña para salir
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
