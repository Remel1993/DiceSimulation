// Career Mode view
import React, { useMemo, useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronLeft, ChevronRight, Trophy, Dices, Star, TrendingUp,
  Target, Sparkles, AlertTriangle, AlertOctagon, Trash2, Check, CheckCircle, X, Globe,
  FileSignature, ShieldCheck, Pencil, Dumbbell, Zap,
  Calendar, Award, ArrowRight, Lock,
  FastForward, Clock, RotateCcw, Flame, Megaphone, MessageCircle, BarChart3, Swords, BatteryCharging, RefreshCw
} from 'lucide-react';
import {
  classOf, tierCaps, tacticalOptions, sameDist, peCostFor,
  repBand, objectiveFor, expectedPosition, readPerformance,
  isSquadMaxed, careerSpells, CONTRACT_SEASONS, signingRepBonus,
  generateRumors, getRejectionReason, getMarketVacancies,
  getSpecialOfficeWeeks, calculateCurrentSeasonWeek,
  resolveCareerBoardState, clPhaseLabel, uelPhaseLabel, ueclPhaseLabel, wcPhaseLabel, getChampionsScheduledWeeks,
  getEuropaLeagueScheduledWeeks, computeWorldCupTeamMatchStats,
  hasTrainedForMatchKey,
  isInjuryValidForScope,
  type BoardStrictness
} from '../lib/career';
import {
  isChampionsWeek, isEuropaLeagueWeek, getNextChampionsWeek, getNextEuropaLeagueWeek,
  isConferenceLeagueWeek, getNextConferenceLeagueWeek, getNextConferenceLeagueMatchWeek,
  CONFERENCE_LEAGUE_MATCH_WEEKS,
  isNationalCupWeek, isNationalCupMatchWeek, getNextNationalCupMatchWeek, getNextNationalCupWeek,
  isChampionsDrawWeek, isChampionsMatchWeek, isEuropaLeagueDrawWeek, isEuropaLeagueMatchWeek,
  getNextChampionsMatchWeek, getNextEuropaLeagueMatchWeek, getExpectedCupMatchdayForWeek, getLatestExpectedCupMatchdayUpToWeek,
  getLeagueMatchdayForWeek, getSemanaCalendario, getNextWorldCupWeek,
  isWorldCupSeason, getNextWorldCupSeason,
  isTransferMarketOpen, getTransferMarketWindow, getTransferMarketNotice
} from '../lib/seasonCalendar';
import { getNationalCupActivePhases, getNationalCupMatchWeeks, ncPhaseLabel } from '../lib/nationalCups';
import { sortStandings } from '../lib/leagueEngine';
import {
  FmMatchBallIcon,
  FmTacticsIcon,
  FmTrophyLaurelIcon,
  FmTransferArrowsIcon,
  FmPressIcon,
  FmFlameIcon,
  FmGlobeIcon,
  FmLockClosedIcon,
  FmInjuryKitIcon,
  FmImmunityShieldIcon,
  FmManagerIcon,
  FmBriefcaseIcon,
  FmVictoryHandshakeIcon,
  FmDrawEqualsIcon,
  FmLossCrossIcon,
  FmDismissalWarningIcon
} from './ui/FmIcons';
import {
  canAutoOpenCareerEndSeasonModals,
  isCupDateActiveForWeek,
  isCupTournamentFinished,
  isDetachedFromCurrentClub,
  isGlobalSeasonComplete,
  isWorldCupActive,
  resolveCareerMainViewMode,
  resolveContractTakeoverTiming
} from '../lib/seasonSync';
import { TrainingModal } from './TrainingModal';
import { TrainingDrillModal } from './TrainingDrillModal';
import { CareerLiveTicker } from './CareerLiveTicker';
import { buildCareerLiveTickerItems } from '../lib/careerTicker';
import { openTeamSpotlight } from '../lib/teamSpotlight';
import { useBackHandler } from '@/lib/backNavigation';
import {
  dismissMobileKeyboard,
  isKeyboardCancelEvent,
  isKeyboardCommitEvent
} from '@/lib/mobileKeyboard';
import { CareerLegendProfile } from './CareerLegendProfile';
import { EndSeasonModal } from './EndSeasonModal';
import { ApplicationResolutionModal } from './ApplicationResolutionModal';
import { ModalBackgroundLayer } from './ui/ModalBackgroundLayer';
import { DeleteCareerModal } from './DeleteCareerModal';
import { CareerHistoryArchiveModal } from './CareerHistoryArchiveModal';
import { CareerH2HModal } from './CareerH2HModal';
import { ChampionsHistoryModal } from './ChampionsHistoryModal';
import { GameModal, NewsIcon } from './ui/GameUI';
import { getH2HSummary } from '../lib/h2h';
import { buildCareerNews, CareerNewsItem } from '../lib/careerNews';
import { extractWeeklyKeyEvents } from '../lib/weeklyKeyEvents';
import { StandingsMovementArrow } from './CareerStandingsTable';
import { formatGoalDiff, getLeagueZoneMeta, computeStandingsPositionDeltas, computeClubTableStats } from '../lib/careerStandingsView';
import { findCareerCalendarAnchor } from '../lib/calendarNavigation';
import { findDerby } from '../lib/presets';
import {
  getMoraleStatus,
  getMoraleArrow,
  resolveCareerMoraleMatchModifiers,
  type LockerRoomTalkTone
} from '../lib/careerMorale';
import {
  getFatigueStatus,
  getFatigueArrow,
  resolveCareerFatigueMatchModifiers,
  FATIGUE_REST_RECOVERY,
  FATIGUE_ROTATION_RELIEF,
  FATIGUE_EXTREME_THRESHOLD,
  getExtremeFatigueInjuryChance
} from '../lib/careerFatigue';
import { MusicTriggerButton } from './MusicPlayer';
import { computeWcBracketViewData, buildWorldCupCalendarMonths, computeWcPendingMatchesCount, resolveWcActiveUserTie } from '../lib/worldCup';

import { Panel, Stat, TabButton, strengthOf, ConfirmSignModal } from './career/CareerSharedUI';
import { CareerObjectivesTab } from './career/CareerObjectivesTab';
import { CareerSquadTab } from './career/CareerSquadTab';
import { CareerCompetitionsTab } from './career/CareerCompetitionsTab';
import { CareerMarketTab } from './career/CareerMarketTab';
import { CareerPressNewsModal, type CareerNewsFilter } from './career/CareerPressNewsModal';

export { CareerSelectView } from './career/CareerSelectView';
export { CareerSeasonReviewModal } from './career/CareerSeasonReviewModal';
export { CareerMatchView } from './career/CareerMatchView';

export interface CareerViewProps {
  career: any;
  team: any;
  comp: any;
  standings: any[];
  position: number;
  seasonState: any;
  nextFixture: any;
  rival: any;
  isHome: boolean;
  divisionFinished: boolean;
  pendingGlobal?: boolean;
  worldPending?: number;
  onBack: () => void;
  onPlayMatch: () => void;
  onSimulateWorld?: () => void;
  onSimulateGlobalMatchday?: () => void;
  onSimulateAllRemainingLeagues?: () => void;
  onSetTactic: (dist: { att: number; opp: number; def: number }) => void;
  onSpendPE: (attr: any, cost: number) => void;
  onOpenReview: () => void;
  onSimulateMatch: () => void;
  clInfo?: any;
  onOpenChampions?: () => void;
  uelInfo?: any;
  onOpenUel?: () => void;
  uelComp?: any;
  onPlayUelMatch?: () => void;
  onSimulateUelMatch?: () => void;
  ueclInfo?: any;
  onOpenUecl?: () => void;
  ueclComp?: any;
  onPlayUeclMatch?: () => void;
  onSimulateUeclMatch?: () => void;
  onRenameManager: (name: string) => void;
  reviewDone?: boolean;
  contractSigned?: boolean;
  allLeaguesFinished?: boolean;
  championsFinished?: boolean;
  onNewSeason?: () => void;
  onApplyTrainingStats?: (attr: any, cost: number) => void;
  onApplyDrillResult?: (res: any) => void;
  onAcceptOffer: (offer: any) => void;
  onRejectOffer?: (offerId: any) => void;
  onSubmitApplication?: (vacancy: any) => void;
  onAdvanceOfficeWeek?: (week: number) => void;
  onDecideLaterAppOffer?: (offer: any) => void;
  onRejectAppResolution?: (offer: any) => void;
  onDismissAppResolutionModal?: () => void;
  allComps?: Record<string, any>;
  archive?: any[];
  schedule?: any[];
  clComp?: any;
  onPlayChampionsMatch?: () => void;
  onSimulateChampionsMatch?: () => void;
  ncId?: string | null;
  ncInfo?: any;
  ncComp?: any;
  onOpenNc?: (() => void) | null;
  onPlayNcMatch?: (() => void) | null;
  onSimulateNcMatch?: (() => void) | null;
  wcInfo?: any;
  wcComp?: any;
  onPlayWcMatch?: (() => void) | null;
  onSimulateWcMatch?: (() => void) | null;
  onAdvanceToNextWcMatch?: (() => void) | null;
  onFinishWorldCup?: (() => void) | null;
  onContinueWorldCup?: (() => void) | null;
  onDeleteCareer?: () => void;
  onArchiveAndResetCareer?: () => void;
  onSetBoardStrictness?: (strictness: BoardStrictness) => void;
  onMoraleTalk?: ((tone?: LockerRoomTalkTone) => void) | null;
  onToggleRotation?: (() => void) | null;
  onRestSquad?: (() => void) | null;
  onStartPromise?: (kind: any) => void;
  onDismissResolvedPromise?: () => void;
  onToggleTrait?: (traitId: any) => void;
  pastCareers?: any[];
  onDeletePastCareer?: (idOrIndex: string | number) => void;
  tab?: 'main' | 'squad' | 'competitions' | 'market' | 'career';
  onTabChange?: (tab: 'main' | 'squad' | 'competitions' | 'market' | 'career') => void;
  marketSubTab?: 'jobs' | 'inbox';
  onMarketSubTabChange?: (sub: 'jobs' | 'inbox') => void;
  currentMatchKey?: string;
  ui: any;
}

/* ================================ CARRERA ================================= */
export const CareerView: React.FC<CareerViewProps> = ({
  career, team, comp, standings, position, seasonState, nextFixture, rival, isHome,
  divisionFinished, pendingGlobal, worldPending, onBack, onPlayMatch, onSimulateWorld,
  onSimulateGlobalMatchday, onSimulateAllRemainingLeagues,
  onSetTactic, onSpendPE, onOpenReview, onSimulateMatch, clInfo, onOpenChampions,
  uelInfo, onOpenUel, uelComp, onPlayUelMatch, onSimulateUelMatch,
  ueclInfo, onOpenUecl, ueclComp, onPlayUeclMatch, onSimulateUeclMatch,
  onRenameManager, reviewDone, contractSigned, allLeaguesFinished, championsFinished, onNewSeason,
  onApplyTrainingStats, onApplyDrillResult, onAcceptOffer, onRejectOffer, onSubmitApplication,
  onAdvanceOfficeWeek, onDecideLaterAppOffer, onRejectAppResolution, onDismissAppResolutionModal,
  allComps, archive = [], schedule, clComp, onPlayChampionsMatch,
  onSimulateChampionsMatch,
  ncId = null, ncInfo = null, ncComp = null, onOpenNc = null, onPlayNcMatch = null, onSimulateNcMatch = null,
  wcInfo = null, wcComp = null, onPlayWcMatch = null, onSimulateWcMatch = null, onAdvanceToNextWcMatch = null,
  onFinishWorldCup = null, onContinueWorldCup = null,
  onDeleteCareer, onArchiveAndResetCareer,
  onSetBoardStrictness, onMoraleTalk = null, onToggleRotation = null, onRestSquad = null,
  onStartPromise, onDismissResolvedPromise, onToggleTrait,
  pastCareers = [], onDeletePastCareer, tab: externalTab, onTabChange: onExternalTabChange,
  marketSubTab: externalMarketSubTab, onMarketSubTabChange: onExternalMarketSubTabChange,
  currentMatchKey = '', ui
}) => {
  const { Shield, FormBadges } = ui;
  const isNationalCareer = career.compId === 'C2';
  const [internalTab, setInternalTab] = useState<'main' | 'squad' | 'competitions' | 'market' | 'career'>('main');
  const [rightPanelTab, setRightPanelTab] = useState<'table' | 'board' | 'news'>('table');
  const [compSubTab, setCompSubTab] = useState<'table' | 'calendar' | 'nc' | 'cl' | 'uel' | 'uecl' | 'wc' | 'wcBracket'>('table');
  const [internalMarketSubTab, setInternalMarketSubTab] = useState<'jobs' | 'inbox'>('jobs');
  const [careerSubTab, setCareerSubTab] = useState<'objectives' | 'club' | 'legend'>('objectives');
  const marketSubTab = externalMarketSubTab !== undefined ? externalMarketSubTab : internalMarketSubTab;
  const setMarketSubTab = (sub: 'jobs' | 'inbox') => {
    setInternalMarketSubTab(sub);
    if (onExternalMarketSubTabChange) onExternalMarketSubTabChange(sub);
  };
  const tab = (externalTab !== undefined ? externalTab : internalTab) as 'main' | 'squad' | 'competitions' | 'market' | 'career';
  const setTab = (newTab: 'main' | 'squad' | 'competitions' | 'market' | 'career') => {
    setInternalTab(newTab);
    if (onExternalTabChange) onExternalTabChange(newTab);
  };
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(career.manager || '');
  const [showTrainingModal, setShowTrainingModal] = useState(false);
  const [showDrillModal, setShowDrillModal] = useState(false);
  const [showLegendModal, setShowLegendModal] = useState(false);
  const [showEndSeasonModal, setShowEndSeasonModal] = useState(false);
  const [showDeleteCareerModal, setShowDeleteCareerModal] = useState(false);
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [showWcHistoryModal, setShowWcHistoryModal] = useState(false);
  const [showCareerNewsModal, setShowCareerNewsModal] = useState(false);
  const [newsFilter, setNewsFilter] = useState<CareerNewsFilter>('ALL');
  const [pendingSigningOffer, setPendingSigningOffer] = useState<any>(null);
  const [submissionModal, setSubmissionModal] = useState<any>(null);
  const [pendingExtremeFatigueAction, setPendingExtremeFatigueAction] = useState<{
    mode: 'play' | 'sim';
    label: string;
    proceed: () => void;
  } | null>(null);
  const [h2hModalContext, setH2HModalContext] = useState<{
    rival: any;
    competitionLabel: string;
    isHome: boolean;
    rivalPosition?: number | null;
  } | null>(null);
  const [calendarFilter, setCalendarFilter] = useState('TODOS');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const calendarScrollRef = useRef<HTMLDivElement | null>(null);
  const calendarItemRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const pendingPostRotateRunRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (career?.fatigueRotationActive && pendingPostRotateRunRef.current) {
      const fn = pendingPostRotateRunRef.current;
      pendingPostRotateRunRef.current = null;
      fn();
    }
  }, [career?.fatigueRotationActive]);

  useBackHandler(editingName, () => { setNameDraft(career.manager || ''); setEditingName(false); });
  useBackHandler(showLegendModal, () => setShowLegendModal(false));
  useBackHandler(showEndSeasonModal, () => setShowEndSeasonModal(false));
  useBackHandler(showTrainingModal, () => setShowTrainingModal(false));
  useBackHandler(showDrillModal, () => setShowDrillModal(false));
  useBackHandler(showArchiveModal, () => setShowArchiveModal(false));
  useBackHandler(showWcHistoryModal, () => setShowWcHistoryModal(false));
  useBackHandler(showCareerNewsModal, () => setShowCareerNewsModal(false));
  useBackHandler(showDeleteCareerModal, () => setShowDeleteCareerModal(false));
  useBackHandler(!!submissionModal, () => setSubmissionModal(null));
  useBackHandler(!!pendingSigningOffer, () => setPendingSigningOffer(null));
  useBackHandler(!!pendingExtremeFatigueAction, () => setPendingExtremeFatigueAction(null));
  useBackHandler(!!career.pendingAppResolutionModal, () => { if (onDismissAppResolutionModal) onDismissAppResolutionModal(); });

  const tier = career.tier || 1;
  const caps = tierCaps(tier);
  const cls = classOf(career.compId);
  const band = repBand(career.reputation);
  const base = useMemo(() => ({
    att: Math.max(career.baseDist?.att || 1, team?.att || 1),
    opp: Math.max(career.baseDist?.opp || 1, team?.opp || 1),
    def: Math.max(career.baseDist?.def || 1, team?.def || 1)
  }), [career.baseDist, team?.att, team?.opp, team?.def]);
  const currentMatchday = career.div === 3 ? (comp?.matchday3 || 0) : career.div === 2 ? (comp?.matchday2 || 0) : (comp?.matchday || 0);
  const injuryScope: 'league' | 'C1' | 'C2' | 'C3' | 'C4' | 'NC' =
    currentMatchKey?.startsWith('cl-')
      ? 'C1'
      : currentMatchKey?.startsWith('uel-')
        ? 'C3'
        : currentMatchKey?.startsWith('uecl-')
          ? 'C4'
          : currentMatchKey?.startsWith('nc-')
            ? 'NC'
            : career.compId === 'C2'
              ? 'C2'
              : 'league';
  const activeInjury = isInjuryValidForScope(career.activeInjury, {
    scope: injuryScope,
    matchKey: currentMatchKey,
    careerMd: currentMatchday
  }) ? career.activeInjury : null;
  const moraleStatus = useMemo(() => getMoraleStatus(career.morale), [career.morale]);
  const moraleArrow = useMemo(() => getMoraleArrow(moraleStatus.score), [moraleStatus.score]);
  const fatigueStatus = useMemo(() => getFatigueStatus(career.fatigue), [career.fatigue]);
  const fatigueArrow = useMemo(() => getFatigueArrow(fatigueStatus.score), [fatigueStatus.score]);
  const totalTeamStrength = (base?.att || 0) + (base?.opp || 0) + (base?.def || 0);

  const maxLeagueStrength = useMemo(() => {
    const allSquads = (standings?.length ? standings : ((career.div === 3 ? comp?.teams3 : career.div === 2 ? comp?.teams2 : comp?.teams) || [])).filter(Boolean);
    if (!allSquads.length) return 14;
    return Math.max(...allSquads.map(t => ((t?.att || 0) + (t?.opp || 0) + (t?.def || 0))), 14);
  }, [standings, comp]);

  const options = useMemo(() => tacticalOptions(base, tier), [base, tier]);
  const expected = useMemo(() => expectedPosition(standings, career.teamId), [standings, career.teamId]);
  const objective = objectiveFor(tier, position || expected, {
    div: career.div,
    expected,
    totalTeams: standings?.length || 20
  });
  const perf = readPerformance(position || expected, expected);
  const log = career.seasonLog || [];
  const wins = log.filter(l => l.result === 'W').length;
  const maxed = isSquadMaxed(team, tier);
  // La Champions del modo carrera ES la Champions global ('C1') sincronizada
  const cl = clInfo;
  const isClQualified = useMemo(() => {
    if (!team?.name) return false;
    // La clasificación continental se vincula estrictamente al club actual del mánager
    return Boolean(clComp?.teams?.some((t: any) => t.name === team.name));
  }, [clComp?.teams, team?.name]);

  const clPhaseText = (championsFinished || clComp?.phase === 'Terminado' || clComp?.showWinner)
    ? 'Finalizada'
    : clComp?.phase === 'Final'
      ? 'FINAL'
      : clComp?.phase === 'groups'
        ? `Grupos (J${Math.min(6, (clComp?.matchday || 0) + 1)})`
        : clComp?.phase === 'Octavos'
          ? '1/8 Final'
          : clComp?.phase === 'Cuartos'
            ? '1/4 Final'
            : clComp?.phase === 'Semis'
              ? 'Semifinal'
              : clComp?.phase
                ? 'EN VIVO'
                : null;

  // La Europa League del modo carrera sincronizada con C3
  const isUelQualified = useMemo(() => {
    if (!team?.name) return false;
    return Boolean(uelComp?.teams?.some((t: any) => t.name === team.name));
  }, [uelComp?.teams, team?.name]);

  // La Conference League del modo carrera sincronizada con C4
  const isUeclQualified = useMemo(() => {
    if (!team?.name) return false;
    return Boolean(ueclComp?.teams?.some((t: any) => t.name === team.name));
  }, [ueclComp?.teams, team?.name]);

  useEffect(() => {
    if (
      (compSubTab === 'cl' && !isClQualified) ||
      (compSubTab === 'uel' && !isUelQualified) ||
      (compSubTab === 'uecl' && !isUeclQualified) ||
      (compSubTab === 'nc' && (isNationalCareer || (!ncComp && !ncInfo))) ||
      ((compSubTab === 'wc' || compSubTab === 'wcBracket') && !isNationalCareer)
    ) {
      setCompSubTab('table');
    }
  }, [compSubTab, isClQualified, isUelQualified, isUeclQualified, isNationalCareer, ncComp, ncInfo]);

  const ncPhaseText = (ncComp?.phase === 'Terminado' || ncComp?.showWinner)
    ? 'Finalizada'
    : ncComp?.phase === 'Final'
      ? 'FINAL'
      : ncComp?.phase
        ? ncPhaseLabel(ncComp.phase)
        : null;

  const uelPhaseText = (uelComp?.phase === 'Terminado' || uelComp?.showWinner)
    ? 'Finalizada'
    : uelComp?.phase === 'Final'
      ? 'FINAL'
      : uelComp?.phase === 'swiss'
        ? `Liga J${Math.min(8, (uelComp?.matchday || 0) + 1)}`
        : uelComp?.phase === 'Dieciseisavos'
          ? '1/16 Final'
          : uelComp?.phase === 'Octavos'
            ? '1/8 Final'
            : uelComp?.phase === 'Cuartos'
              ? '1/4 Final'
              : uelComp?.phase === 'Semis'
                ? 'Semifinal'
                : uelComp?.phase
                  ? 'EN VIVO'
                  : null;

  const ueclPhaseText = (ueclComp?.phase === 'Terminado' || ueclComp?.showWinner)
    ? 'Finalizada'
    : ueclComp?.phase === 'Final'
      ? 'FINAL'
      : ueclComp?.phase === 'swiss'
        ? `Liga J${Math.min(6, (ueclComp?.matchday || 0) + 1)}`
        : ueclComp?.phase === 'Dieciseisavos'
          ? 'Play-offs'
          : ueclComp?.phase === 'Octavos'
            ? '1/8 Final'
            : ueclComp?.phase === 'Cuartos'
              ? '1/4 Final'
              : ueclComp?.phase === 'Semis'
                ? 'Semifinal'
                : ueclComp?.phase
                  ? 'EN VIVO'
                  : null;
  const season = seasonState?.season || 1;
  const seasonsLeft = Math.max(0, (career.contractStart || season) + (career.contractSeasons || CONTRACT_SEASONS) - season);
  const hasTrainedThisMatchday = hasTrainedForMatchKey(career, currentMatchKey, currentMatchday);

  const renderH2HButton = (
    targetRival: any,
    competitionLabel: string,
    matchIsHome: boolean,
    rivalPos: number | null = null
  ) => {
    if (!targetRival?.name) return null;
    const summary = getH2HSummary(career.h2h, team?.name, targetRival.name, allComps, season);
    return (
      <button
        type='button'
        onClick={() => setH2HModalContext({
          rival: targetRival,
          competitionLabel,
          isHome: matchIsHome,
          rivalPosition: rivalPos
        })}
        title={`Consultar Cara a Cara ante ${targetRival.name}`}
        aria-label={`H2H vs ${targetRival.name}`}
        className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-sm bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border border-emerald-400/40 inline-flex items-center gap-1 shrink-0 active:scale-95 transition-colors cursor-pointer tabular-nums'
      >
        <Swords size={10} className='text-emerald-300 shrink-0' />
        <span>H2H{summary.played > 0 ? ` · ${summary.wins}-${summary.draws}-${summary.losses}` : ''}</span>
      </button>
    );
  };

  const totalRoundsCount = Math.max(0, ((standings?.length || 20) - 1) * 2);

  // Cálculo del estado del calendario de 42 semanas sincronizado (Semanas 1-2 Mercado Verano, 3-40 Ligas J1-J38, 21-24 Mercado Invierno)
  const currentWeekInfo = useMemo(() => {
    return calculateCurrentSeasonWeek(currentMatchday, career.completedOfficeWeeks || [], totalRoundsCount);
  }, [currentMatchday, career.completedOfficeWeeks, totalRoundsCount]);

  const careerCurrentWeek = seasonState?.currentWeek || currentWeekInfo?.week || 1;
  const displayCareerWeek = Math.min(42, Math.max(1, careerCurrentWeek));
  const isPreseasonWeek = careerCurrentWeek <= 2;
  const isBlockingOfficeWeek = false;
  const marketWindow = useMemo(() => getTransferMarketWindow(careerCurrentWeek), [careerCurrentWeek]);
  const marketNotice = useMemo(() => getTransferMarketNotice(careerCurrentWeek), [careerCurrentWeek]);
  const isMarketOpen = isTransferMarketOpen(careerCurrentWeek);
  const isClDrawWeek = isChampionsDrawWeek(careerCurrentWeek);
  const isClMatchWeek = isChampionsMatchWeek(careerCurrentWeek);
  const clTournamentFinished = championsFinished || isCupTournamentFinished(clComp);
  const isChampionsDate = isCupDateActiveForWeek({
    compId: 'C1',
    currentWeek: careerCurrentWeek,
    comp: clComp,
    allComps
  });
  const nextClWeek = getNextChampionsMatchWeek(careerCurrentWeek) || getNextChampionsWeek(careerCurrentWeek);

  const isUelDrawWeek = isEuropaLeagueDrawWeek(careerCurrentWeek);
  const isUelMatchWeek = isEuropaLeagueMatchWeek(careerCurrentWeek);
  const uelFinished = isCupTournamentFinished(uelComp) || !!uelInfo?.champion;
  const isUelAlive = isUelQualified && !uelInfo?.notQualified && !!uelInfo?.alive && !uelInfo?.eliminated && !uelFinished;

  // Verificación cronológica de Champions League, Europa League y Conference League (soporte formato suizo)
  const isClGroupsFinished = Boolean(!clComp || clComp.phase !== 'groups' || (clComp.matchday || 0) >= 6);
  const isUelSwissFmt = Boolean(uelComp?.format === 'swiss' || Array.isArray(uelComp?.swissSchedule));
  const uelPhase = uelComp?.phase || (isUelSwissFmt ? 'swiss' : 'Dieciseisavos');
  const uelMd = uelComp?.matchday || 0;

  // Semana esperada para la ronda actual de UEL
  const uelSwissWeeks = (uelComp?.swissRules?.matchdays === 8 || (uelComp?.teams?.length || 0) >= 36)
    ? [7, 9, 11, 14, 16, 18, 20, 22]
    : [7, 9, 11, 14, 16, 18];
  const expectedUelWeekForCurrentRound = uelPhase === 'swiss'
    ? (uelSwissWeeks[Math.min(uelMd, uelSwissWeeks.length - 1)] || 7)
    : uelPhase === 'Dieciseisavos'
      ? (isUelSwissFmt ? (uelMd % 2 === 0 ? 23 : 24) : (uelMd % 2 === 0 ? 22 : 23))
      : uelPhase === 'Octavos'
        ? (uelMd % 2 === 0 ? 25 : 27)
        : uelPhase === 'Cuartos'
          ? (uelMd % 2 === 0 ? 30 : 32)
          : uelPhase === 'Semis'
            ? (uelMd % 2 === 0 ? 34 : 36)
            : uelPhase === 'Final'
              ? 39
              : (isUelSwissFmt ? 7 : 22);

  const isRoundChronologicallyEligible = uelPhase === 'swiss'
    ? (careerCurrentWeek >= expectedUelWeekForCurrentRound)
    : uelPhase === 'Dieciseisavos'
      ? (careerCurrentWeek >= (isUelSwissFmt ? 23 : 22))
      : ((isUelSwissFmt || isClGroupsFinished) && careerCurrentWeek >= expectedUelWeekForCurrentRound);

  const expUelMd = getExpectedCupMatchdayForWeek('C3', careerCurrentWeek) ?? 99;
  const isUelPendingThisWeek = (uelMd < expUelMd);

  const isEuropaDate = !uelFinished && isUelAlive && isRoundChronologicallyEligible && isCupDateActiveForWeek({
    compId: 'C3',
    currentWeek: careerCurrentWeek,
    comp: uelComp,
    allComps: allComps || { C1: clComp, C3: uelComp, C4: ueclComp }
  });
  const nextUelWeek = expectedUelWeekForCurrentRound > careerCurrentWeek
    ? expectedUelWeekForCurrentRound
    : (getNextEuropaLeagueMatchWeek(careerCurrentWeek) || getNextEuropaLeagueWeek(careerCurrentWeek));

  // Conference League (C4)
  const ueclFinished = isCupTournamentFinished(ueclComp) || !!ueclInfo?.champion;
  const isUeclAlive = isUeclQualified && !ueclInfo?.notQualified && !!ueclInfo?.alive && !ueclInfo?.eliminated && !ueclFinished;
  const ueclPhase = ueclComp?.phase || 'swiss';
  const ueclMd = ueclComp?.matchday || 0;
  const expectedUeclWeekForCurrentRound = ueclPhase === 'swiss'
    ? ([7, 9, 11, 14, 16, 18][Math.min(ueclMd, 5)] || 7)
    : ueclPhase === 'Dieciseisavos'
      ? (ueclMd % 2 === 0 ? 23 : 24)
      : ueclPhase === 'Octavos'
        ? (ueclMd % 2 === 0 ? 25 : 27)
        : ueclPhase === 'Cuartos'
          ? (ueclMd % 2 === 0 ? 30 : 32)
          : ueclPhase === 'Semis'
            ? (ueclMd % 2 === 0 ? 34 : 36)
            : ueclPhase === 'Final'
              ? 38
              : 7;
  const isUeclRoundReady = careerCurrentWeek >= expectedUeclWeekForCurrentRound;
  const expUeclMd = getExpectedCupMatchdayForWeek('C4', careerCurrentWeek) ?? 99;
  const isUeclPendingThisWeek = (ueclMd < expUeclMd);
  const isConferenceDate = !ueclFinished && isUeclAlive && isUeclRoundReady && isCupDateActiveForWeek({
    compId: 'C4',
    currentWeek: careerCurrentWeek,
    comp: ueclComp,
    allComps: allComps || { C1: clComp, C3: uelComp, C4: ueclComp }
  });
  const nextUeclWeek = expectedUeclWeekForCurrentRound > careerCurrentWeek
    ? expectedUeclWeekForCurrentRound
    : (getNextConferenceLeagueMatchWeek(careerCurrentWeek) || getNextConferenceLeagueWeek(careerCurrentWeek));

  // Verificación precisa de partidos pendientes por disputar en la semana en curso
  const currentWeekCalendar = useMemo(() => getSemanaCalendario(careerCurrentWeek), [careerCurrentWeek]);
  const hasChampionsThisWeek = Boolean(currentWeekCalendar?.fixtures?.some(f => f.competicion === 'CHAMPIONS' && f.esPartido));
  const hasEuropaThisWeek = Boolean(currentWeekCalendar?.fixtures?.some(f => f.competicion === 'EUROPA_LEAGUE' && f.esPartido));
  const hasConferenceThisWeek = Boolean(CONFERENCE_LEAGUE_MATCH_WEEKS.includes(careerCurrentWeek));
  const hasLeagueThisWeek = Boolean(currentWeekCalendar?.fixtures?.some(f => f.competicion === 'LIGA' && f.esPartido) || !currentWeekCalendar);

  const isClAlive = isClQualified && !clInfo?.notQualified && !!clInfo?.alive && !clInfo?.eliminated && !clComp?.showWinner && clComp?.phase !== 'Terminado' && !clInfo?.champion;
  const expClMd = getExpectedCupMatchdayForWeek('C1', careerCurrentWeek) ?? 99;
  const latestExpClMd = getLatestExpectedCupMatchdayUpToWeek('C1', careerCurrentWeek);
  const isClPending = careerCurrentWeek <= 42 && isClAlive && !clInfo?.hasByeThisRound && (
    (hasChampionsThisWeek && ((clComp?.matchday || 0) < expClMd)) ||
    ((clComp?.matchday || 0) < latestExpClMd)
  );

  const latestExpUelMd = getLatestExpectedCupMatchdayUpToWeek('C3', careerCurrentWeek);
  const isUelPending = careerCurrentWeek <= 42 && isUelAlive && !uelInfo?.hasByeThisRound && isRoundChronologicallyEligible && (
    (hasEuropaThisWeek && isUelPendingThisWeek) ||
    ((uelMd || 0) < latestExpUelMd)
  );

  const latestExpUeclMd = getLatestExpectedCupMatchdayUpToWeek('C4', careerCurrentWeek);
  const isUeclPending = careerCurrentWeek <= 42 && isUeclAlive && !ueclInfo?.hasByeThisRound && isUeclRoundReady && (
    (hasConferenceThisWeek && isUeclPendingThisWeek) ||
    ((ueclMd || 0) < latestExpUeclMd)
  );

  const wcGroup = useMemo(() => {
    if (!isNationalCareer || !wcComp?.groups?.length || !team) return null;
    return wcComp.groups.find((g: any) =>
      Array.isArray(g.teamIds) && (
        g.teamIds.includes(career.teamId) ||
        (wcComp.teams || []).some((t: any) => t.name === team.name && g.teamIds.includes(t.id))
      )
    ) || null;
  }, [isNationalCareer, wcComp?.groups, wcComp?.teams, career.teamId, team]);

  const wcGroupStandings = useMemo(() => {
    if (!wcGroup || !wcComp?.teams?.length) return [];
    const groupTeams = wcComp.teams.filter((t: any) => wcGroup.teamIds.includes(t.id));
    return sortStandings(groupTeams);
  }, [wcGroup, wcComp?.teams]);

  const wcBracketData = useMemo(
    () => (isNationalCareer && wcComp ? computeWcBracketViewData(wcComp, team || career.teamId) : null),
    [isNationalCareer, wcComp, team, career.teamId]
  );

  const wcActiveTie = useMemo(
    () => (wcBracketData ? resolveWcActiveUserTie(wcBracketData) : null),
    [wcBracketData]
  );

  const wcFinished = isCupTournamentFinished(wcComp) || Boolean(wcInfo?.champion);
  const isWcAlive = isNationalCareer && !wcFinished && Boolean(wcInfo?.alive) && !wcInfo?.eliminated;
  const isWcEliminated = isNationalCareer && !isWcAlive && !wcInfo?.awaitingFinal && !wcInfo?.champion && !wcInfo?.notQualified;
  const isWcEliminatedEarly = Boolean(isWcEliminated && !wcFinished);
  const hasWorldCupThisWeek = Boolean(currentWeekCalendar?.fixtures?.some(f => f.competicion === 'MUNDIAL' && f.esPartido));
  const expWcMd = getExpectedCupMatchdayForWeek('C2', careerCurrentWeek) ?? 99;
  const latestExpWcMd = getLatestExpectedCupMatchdayUpToWeek('C2', careerCurrentWeek);
  const wcMd = wcComp?.matchday || 0;
  const isWcPending = isWcAlive && careerCurrentWeek <= 42 && (
    (hasWorldCupThisWeek && wcMd < expWcMd) ||
    wcMd < latestExpWcMd
  );
  const nextWcWeek = getNextWorldCupWeek(careerCurrentWeek);

  const ncFinished = isCupTournamentFinished(ncComp) || Boolean(ncInfo?.champion);
  const isNcAlive = !isNationalCareer && Boolean(ncComp && ncInfo && !ncInfo.notQualified && ncInfo.alive && !ncInfo.eliminated && !ncFinished);
  const isNcDate = !isNationalCareer && !ncFinished && Boolean(ncComp) && isCupDateActiveForWeek({
    compId: ncId || 'NC1',
    currentWeek: careerCurrentWeek,
    comp: ncComp,
    allComps
  });
  const hasNcThisWeek = Boolean(ncId && getExpectedCupMatchdayForWeek(ncId, careerCurrentWeek) !== null);
  const expNcMd = ncId ? (getExpectedCupMatchdayForWeek(ncId, careerCurrentWeek) ?? 0) : 0;
  const latestExpNcMd = ncId ? getLatestExpectedCupMatchdayUpToWeek(ncId, careerCurrentWeek) : 0;
  const ncMd = ncComp?.matchday || 0;
  const isNcPending = !isNationalCareer && careerCurrentWeek <= 42 && isNcAlive && !ncInfo?.hasByeThisRound && Boolean(ncInfo?.roundMatch) && (
    (hasNcThisWeek && ncMd < expNcMd) ||
    ncMd < latestExpNcMd
  );
  const nextNcWeek = getNextNationalCupMatchWeek(careerCurrentWeek, ncId) || getNextNationalCupWeek(careerCurrentWeek, ncId);

  const hasPendingEuropeanMatch = isClPending || isUelPending || isUeclPending;
  const hasPendingPriorityCupMatch = isClPending || isUelPending || isUeclPending || isNcPending;
  const priorityCupLabel = isClPending
    ? 'Champions League'
    : isUelPending
      ? 'Europa League'
      : isUeclPending
        ? 'Conference League'
        : (ncComp?.shortName || ncInfo?.compName || 'Copa Nacional');

  const expLeagueMd = getLeagueMatchdayForWeek(careerCurrentWeek);
  const careerLeagueMd = (career.div === 3 ? comp?.matchday3 : career.div === 2 ? comp?.matchday2 : comp?.matchday) || 0;
  const isLeaguePending = !isNationalCareer && careerCurrentWeek >= 3 && careerCurrentWeek <= 40 && hasLeagueThisWeek && !divisionFinished && Boolean(nextFixture) && (careerLeagueMd < (expLeagueMd ?? (careerLeagueMd + 1)));

  const totalPendingMatchesThisWeek = (isClPending ? 1 : 0) + (isUelPending ? 1 : 0) + (isUeclPending ? 1 : 0) + (isNcPending ? 1 : 0) + (isLeaguePending ? 1 : 0) + (isWcPending ? 1 : 0);

  const activeMatchRival = isWcPending
    ? wcInfo?.rivalTeam
    : isClPending
      ? clInfo?.rivalTeam
      : isUelPending
        ? uelInfo?.rivalTeam
        : isUeclPending
          ? ueclInfo?.rivalTeam
          : isNcPending
            ? ncInfo?.rivalTeam
            : isLeaguePending
              ? rival
              : null;
  const isActiveMatchDerby = Boolean(team?.name && activeMatchRival?.name && findDerby(team.name, activeMatchRival.name));
  const activeRivalStrength = activeMatchRival
    ? ((activeMatchRival.att || 0) + (activeMatchRival.opp || 0) + (activeMatchRival.def || 0))
    : 0;
  const isActiveDirectRival = Boolean(activeMatchRival && Math.abs(activeRivalStrength - totalTeamStrength) <= 1);

  const moraleMods = useMemo(
    () => resolveCareerMoraleMatchModifiers({
      morale: career.morale,
      tier,
      baseDist: base,
      ultimoAlientoCooldown: career.ultimoAlientoCooldown || 0,
      fatigueBlockedUltimoAliento: fatigueStatus.blocksUltimoAliento,
      isDerby: isActiveMatchDerby,
      isDirectRival: isActiveDirectRival
    }),
    [career.morale, tier, base, career.ultimoAlientoCooldown, fatigueStatus.blocksUltimoAliento, isActiveMatchDerby, isActiveDirectRival]
  );

  const preFatigueBase = useMemo(() => {
    const next = activeInjury ? { ...base, [activeInjury.attr]: Math.max(1, (base[activeInjury.attr] || 1) - 1) } : { ...base };
    if (moraleMods.crisisDefPenalty > 0) {
      next.def = Math.max(1, (next.def || 1) - moraleMods.crisisDefPenalty);
    }
    if (moraleMods.crisisDirectMatchOppPenalty > 0) {
      next.opp = Math.max(1, (next.opp || 1) - moraleMods.crisisDirectMatchOppPenalty);
    }
    return next;
  }, [base, activeInjury, moraleMods.crisisDefPenalty, moraleMods.crisisDirectMatchOppPenalty]);

  const preFatigueTactic = useMemo(() => {
    const t = { ...(career.tactic || base) };
    if (activeInjury) {
      t[activeInjury.attr] = Math.max(1, (t[activeInjury.attr] || base[activeInjury.attr] || 1) - 1);
    }
    if (moraleMods.crisisDefPenalty > 0) {
      t.def = Math.max(1, (t.def || 1) - moraleMods.crisisDefPenalty);
    }
    if (moraleMods.crisisDirectMatchOppPenalty > 0) {
      t.opp = Math.max(1, (t.opp || 1) - moraleMods.crisisDirectMatchOppPenalty);
    }
    return t;
  }, [career.tactic, base, activeInjury, moraleMods.crisisDefPenalty, moraleMods.crisisDirectMatchOppPenalty]);

  const fatigueMods = useMemo(
    () => resolveCareerFatigueMatchModifiers({
      fatigue: career.fatigue,
      rotationActive: career.fatigueRotationActive,
      effectiveDist: preFatigueTactic
    }),
    [career.fatigue, career.fatigueRotationActive, preFatigueTactic]
  );

  const effectiveBase = useMemo(() => {
    const next = { ...preFatigueBase };
    if (fatigueMods.fatiguePenaltyAmount > 0 && fatigueMods.fatiguePenaltyAttr) {
      next[fatigueMods.fatiguePenaltyAttr] = Math.max(1, (next[fatigueMods.fatiguePenaltyAttr] || 1) - fatigueMods.fatiguePenaltyAmount);
    }
    if (fatigueMods.rotationApplied && fatigueMods.rotationPenaltyAttr) {
      next[fatigueMods.rotationPenaltyAttr] = Math.max(1, (next[fatigueMods.rotationPenaltyAttr] || 1) - fatigueMods.rotationPenaltyAmount);
    }
    return next;
  }, [preFatigueBase, fatigueMods]);

  const effectiveTactic = useMemo(() => {
    const t = { ...preFatigueTactic };
    if (fatigueMods.fatiguePenaltyAmount > 0 && fatigueMods.fatiguePenaltyAttr) {
      t[fatigueMods.fatiguePenaltyAttr] = Math.max(1, (t[fatigueMods.fatiguePenaltyAttr] || 1) - fatigueMods.fatiguePenaltyAmount);
    }
    if (fatigueMods.rotationApplied && fatigueMods.rotationPenaltyAttr) {
      t[fatigueMods.rotationPenaltyAttr] = Math.max(1, (t[fatigueMods.rotationPenaltyAttr] || 1) - fatigueMods.rotationPenaltyAmount);
    }
    return t;
  }, [preFatigueTactic, fatigueMods]);

  const hasMatchStatPenalty = Boolean(
    activeInjury ||
    moraleMods.crisisDefPenalty > 0 ||
    moraleMods.crisisDirectMatchOppPenalty > 0 ||
    fatigueMods.fatiguePenaltyAmount > 0 ||
    fatigueMods.rotationApplied
  );

  const renderConditionAlerts = () => (
    <>
      {(moraleMods.crisisDefPenalty > 0 || moraleMods.crisisDirectMatchOppPenalty > 0 || moraleMods.protectedFromStatPenalty) && (
        <div className={`rounded-md px-2 py-1 flex items-center gap-2 border ${
          moraleMods.crisisDefPenalty > 0 || moraleMods.crisisDirectMatchOppPenalty > 0
            ? 'bg-rose-950/50 border-rose-500/45 text-rose-200'
            : 'bg-orange-950/45 border-orange-400/40 text-orange-200'
        }`}>
          <FmDismissalWarningIcon size={12} className='text-rose-300 shrink-0' />
          <p className='text-[8px] font-bold leading-tight break-words'>
            {moraleMods.crisisDefPenalty > 0
              ? 'Crisis Vestuario: -1 DEF y +4% desgaste físico hasta superar 20% moral.'
              : moraleMods.crisisDirectMatchOppPenalty > 0
              ? 'Crisis en Derbi/Duelo Directo: -1 OPP, +4% fatiga y -5 conf. directiva.'
              : 'Crisis Vestuario: +4% fatiga y -5 conf. directiva (derbis/rivales directos restan -1 OPP).'}
          </p>
        </div>
      )}

      {(fatigueMods.fatiguePenaltyAmount > 0 || moraleMods.blockedByFatigue || fatigueMods.rotationApplied) && (
        <div className={`rounded-md px-2 py-1 flex items-center gap-2 border ${
          fatigueMods.fatiguePenaltyAmount > 0
            ? 'bg-rose-950/50 border-rose-500/45 text-rose-200'
            : fatigueMods.rotationApplied
            ? 'bg-sky-950/50 border-sky-400/45 text-sky-200'
            : 'bg-amber-950/50 border-amber-400/45 text-amber-200'
        }`}>
          <BatteryCharging size={12} className={fatigueMods.fatiguePenaltyAmount > 0 ? 'text-rose-300 shrink-0' : fatigueMods.rotationApplied ? 'text-sky-300 shrink-0' : 'text-amber-300 shrink-0'} />
          <p className='text-[8px] font-bold leading-tight break-words'>
            {fatigueMods.fatiguePenaltyAmount > 0
              ? `Fatiga Crítica (${fatigueStatus.score}%): -1 ${fatigueMods.fatiguePenaltyAttr?.toUpperCase()} y Último Aliento bloqueado.`
              : moraleMods.blockedByFatigue
              ? `Plantilla cargada (${fatigueStatus.score}%): Último Aliento bloqueado hasta bajar de 66%.`
              : ''}
            {fatigueStatus.score >= FATIGUE_EXTREME_THRESHOLD && !fatigueMods.rotationApplied
              ? ` Riesgo de sobrecarga (${Math.round(getExtremeFatigueInjuryChance(fatigueStatus.score) * 100)}% lesión próximo duelo y -3% moral sin rotar ni descansar).`
              : ''}
            {fatigueMods.rotationApplied
              ? `${fatigueMods.fatiguePenaltyAmount > 0 || moraleMods.blockedByFatigue ? ' ' : ''}Rotación activa (se mantiene hasta desactivar): -1 ${fatigueMods.rotationPenaltyAttr?.toUpperCase()} para recuperar -${FATIGUE_ROTATION_RELIEF}% fatiga tras cada partido.`
              : ''}
          </p>
        </div>
      )}
    </>
  );

  const guardExtremeFatigueMatch = (mode: 'play' | 'sim', label: string, proceed?: (() => void) | null) => {
    if (!proceed) return;
    if (fatigueStatus.score >= FATIGUE_EXTREME_THRESHOLD && !career?.fatigueRotationActive) {
      setPendingExtremeFatigueAction({ mode, label, proceed });
      return;
    }
    proceed();
  };

  const renderTrainingAndFatigueBar = () => (
    <div className='bg-gradient-to-r from-cyan-950/35 via-[#082012]/90 to-amber-950/25 rounded-md px-2 py-1.5 shortland:py-1 border border-emerald-400/20 flex flex-wrap items-center justify-between gap-1.5'>
      <div className='flex items-center gap-1.5 min-w-0'>
        <Dumbbell size={12} className='text-amber-400 shrink-0' />
        <div className='min-w-0'>
          <div className='flex items-center gap-1 flex-wrap'>
            <p className='text-[8px] font-black uppercase tracking-widest text-amber-300'>Entreno y Físico</p>
            {career.medicalImmunityWeeks > 0 && (
              <span className='text-[7px] font-black uppercase px-1 rounded-sm bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-0.5'>
                <ShieldCheck size={8} /> {career.medicalImmunityWeeks}s
              </span>
            )}
            <span className={`inline-flex items-center gap-1 text-[7px] font-black uppercase px-1 rounded-sm border ${
              fatigueStatus.tier === 'critical'
                ? 'bg-rose-500/20 text-rose-200 border-rose-400/40'
                : fatigueStatus.tier === 'loaded'
                ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                : 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30'
            }`}>
              <img
                src={fatigueArrow.src}
                alt={fatigueArrow.label}
                title={`Fatiga ${fatigueStatus.score}% · ${fatigueArrow.label}`}
                className='w-2.5 h-2.5 rounded-full object-contain shrink-0 select-none'
              />
              Fat. {fatigueStatus.score}%
            </span>
          </div>
          <p className='text-[8.5px] font-bold text-slate-200 leading-tight break-words'>
            {hasTrainedThisMatchday
              ? (career.lastTrainingResult?.rested ? 'Descanso aplicado hoy' : 'Sesión completada')
              : '1D6 (+PE), PE, Descanso o Rotación'}
          </p>
        </div>
      </div>
      <div className='flex items-center gap-1 shrink-0 flex-wrap'>
        <button
          type='button'
          onClick={() => setShowDrillModal(true)}
          disabled={hasTrainedThisMatchday}
          className='px-2 py-1 rounded-sm bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-[8px] font-black uppercase italic tracking-wider disabled:opacity-30 disabled:pointer-events-none flex items-center gap-1 active:scale-95 cursor-pointer'
        >
          <Dices size={10} /> 1D6
        </button>
        <button
          type='button'
          onClick={() => setShowTrainingModal(true)}
          className='px-2 py-1 rounded-sm bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/45 text-cyan-200 text-[8px] font-black uppercase italic tracking-wider flex items-center gap-1 active:scale-95 cursor-pointer'
        >
          <Zap size={10} /> PE
        </button>
        {onRestSquad && (
          <button
            type='button'
            data-sfx='action'
            onClick={onRestSquad}
            disabled={hasTrainedThisMatchday || fatigueStatus.score <= 0}
            title={`Descansar hoy (-${FATIGUE_REST_RECOVERY}% fatiga en vez de entrenar 1D6)`}
            className='px-2 py-1 rounded-sm bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-emerald-200 text-[8px] font-black uppercase italic tracking-wider disabled:opacity-30 disabled:pointer-events-none flex items-center gap-1 active:scale-95 cursor-pointer'
          >
            <BatteryCharging size={10} /> -{FATIGUE_REST_RECOVERY}%
          </button>
        )}
        {onToggleRotation && (
          <button
            type='button'
            data-sfx='action'
            onClick={onToggleRotation}
            title={`Rotación táctica mantenible (-1 ATT y recupera -${FATIGUE_ROTATION_RELIEF}% fatiga tras cada partido hasta que la desactives)`}
            className={`px-2 py-1 rounded-sm border text-[8px] font-black uppercase italic tracking-wider flex items-center gap-1 active:scale-95 cursor-pointer transition-all ${
              career.fatigueRotationActive
                ? 'bg-sky-500/35 text-white border-sky-300/70 shadow-sm'
                : 'bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 border-white/15'
            }`}
          >
            <RefreshCw size={10} /> {career.fatigueRotationActive ? 'Rot. ON' : 'Rotar'}
          </button>
        )}
      </div>
    </div>
  );

  const renderQuickTacticsAndTrainingPanel = () => (
    <Panel className='p-2 sm:p-2.5 shortland:p-1.5 border-l-2 border-l-cyan-400/70 space-y-1.5 shortland:space-y-1'>
      <div className='bg-[#041109]/70 rounded-md p-1.5 shortland:p-1 border border-emerald-400/20 space-y-1 shortland:space-y-0.5'>
        <div className='flex items-center justify-between px-0.5'>
          <span className='text-[9px] font-black uppercase tracking-widest text-cyan-300'>Táctica Rápida</span>
          <button
            onClick={() => setTab('squad')}
            className='text-[9px] font-bold text-amber-300/95 hover:text-amber-200 uppercase cursor-pointer'
          >
            Plantilla & PE →
          </button>
        </div>
        <div className='relative'>
          <div
            data-testid='quick-tactics-strip'
            aria-label='Opciones de táctica rápida'
            className='flex flex-nowrap items-center gap-1 overflow-x-auto overscroll-x-contain touch-pan-x no-scrollbar pr-6 scroll-smooth'
          >
            {options.map(o => {
              const active = sameDist(career.tactic || base, o);
              return (
                <button
                  key={`qt-${o.att}-${o.opp}-${o.def}`}
                  onClick={() => onSetTactic(o)}
                  className={`px-2 py-0.5 rounded-sm border text-[9px] font-black italic tabular-nums shrink-0 whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                    active
                      ? 'bg-[#082c2c] text-cyan-200 border-cyan-400/55'
                      : 'bg-[#082012]/85 hover:bg-[#0e311d] text-slate-200 border-emerald-400/20'
                  }`}
                >
                  {o.att}-{o.opp}-{o.def}
                </button>
              );
            })}
          </div>
          <div
            aria-hidden='true'
            className='pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-[#041109] via-[#041109]/85 to-transparent flex items-center justify-end pr-0.5'
          >
            <ChevronRight size={11} className='text-cyan-300/85' />
          </div>
        </div>
      </div>

      {renderTrainingAndFatigueBar()}
    </Panel>
  );

  const renderLastPlayedResults = () => {
    if (lastPlayedMatchesOverall.length === 0) return null;
    return (
      <div className='space-y-1.5'>
        {lastPlayedMatchesOverall.map((match: any, idx: number) => {
          const isWin = match.result === 'W';
          const isDraw = match.result === 'D';
          const isCl = Boolean(match.isChampions);
          const isUel = Boolean(match.isEuropaLeague);
          const isUecl = Boolean(match.isConferenceLeague || match.isUecl);
          const isNc = Boolean(match.isNationalCup || match.isNc);
          const isWc = Boolean(match.isWorldCup);

          const agg = match.aggregateInfo;
          const drawWonPen = isDraw && agg?.wonOnPenalties === true;
          const drawLostPen = isDraw && agg?.wonOnPenalties === false;
          const drawQualifiedAgg = isDraw && !drawWonPen && !drawLostPen && agg?.qualified === true;
          const drawEliminatedAgg = isDraw && !drawWonPen && !drawLostPen && agg?.qualified === false;
          const outcomeTone: 'win' | 'draw' | 'loss' =
            isWin || drawWonPen || drawQualifiedAgg
              ? 'win'
              : drawLostPen || drawEliminatedAgg
                ? 'loss'
                : isDraw
                  ? 'draw'
                  : 'loss';
          const outcomeLabel = drawWonPen
            ? (agg?.isFinal ? 'Campeón (pen.)' : 'Ganó en pen.')
            : drawLostPen
              ? (agg?.isFinal ? 'Subcampeón (pen.)' : 'Perdió en pen.')
              : drawQualifiedAgg
                ? 'Empate · Clasifica'
                : drawEliminatedAgg
                  ? 'Empate · Eliminado'
                  : isWin
                    ? (agg?.isFinal ? 'Campeón' : 'Victoria')
                    : isDraw
                      ? 'Empate'
                      : 'Derrota';

          return (
            <div
              key={idx}
              data-testid={idx === 0 ? 'career-last-match-card' : undefined}
              className={`cn-stadium-panel rounded-lg p-1.5 sm:p-2 space-y-1 border-l-2 ${
                outcomeTone === 'win' ? 'border-l-emerald-400' : outcomeTone === 'draw' ? 'border-l-amber-400' : 'border-l-rose-400'
              }`}
            >
              <div className='flex items-center justify-between gap-1.5'>
                <div className='flex items-center gap-1.5 min-w-0'>
                  <span className={`text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-sm border shrink-0 ${
                    isCl
                      ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                      : isUel
                      ? 'bg-orange-500/20 text-orange-300 border-orange-500/40'
                      : isUecl
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : isNc
                      ? 'bg-teal-500/20 text-teal-300 border-teal-500/40'
                      : isWc
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                      : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  }`}>
                    Último · {isCl ? 'UCL' : isUel ? 'UEL' : isUecl ? 'UECL' : isNc ? 'Copa' : isWc ? 'Mundial' : 'Liga'}
                  </span>
                  <span className='text-[9.5px] font-bold text-[#c6d0ca] leading-tight break-words'>
                    {match.competitionLabel}
                  </span>
                </div>
                <span className={`text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded-sm shrink-0 inline-flex items-center gap-1 ${
                  outcomeTone === 'win'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : outcomeTone === 'draw'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                }`}>
                  {outcomeTone === 'win' ? (
                    <FmVictoryHandshakeIcon size={10} className='text-emerald-300' />
                  ) : outcomeTone === 'draw' ? (
                    <FmDrawEqualsIcon size={9} className='text-amber-300' />
                  ) : (
                    <FmLossCrossIcon size={9} className='text-rose-300' />
                  )}
                  <span>{outcomeLabel}</span>
                </span>
              </div>

              <div className='bg-black/40 rounded-md px-2 py-1 border border-white/5 flex items-center justify-between gap-1.5'>
                <div className='flex items-center gap-1.5 min-w-0 flex-1'>
                  <Shield
                    color1={match.homeTeam?.color1}
                    color2={match.homeTeam?.color2}
                    initial={match.homeTeam?.name}
                    size='xs'
                    isFlag={match.homeTeam?.isFlag}
                  />
                  <span className={`text-[10px] font-black uppercase leading-tight break-words ${match.isHome ? 'text-amber-300' : 'text-white'}`}>
                    {match.homeTeam?.name}
                  </span>
                </div>

                <div className='text-center shrink-0 px-2.5 py-0.5 bg-black/60 rounded-sm border border-white/10'>
                  <span className='text-xs font-black italic tabular-nums tracking-wider'>
                    <span className={match.scoreH > match.scoreA ? 'text-emerald-400' : match.scoreH < match.scoreA ? 'text-rose-400' : 'text-amber-400'}>
                      {match.scoreH}
                    </span>
                    <span className='text-slate-500 mx-1'>-</span>
                    <span className={match.scoreA > match.scoreH ? 'text-emerald-400' : match.scoreA < match.scoreH ? 'text-rose-400' : 'text-amber-400'}>
                      {match.scoreA}
                    </span>
                  </span>
                </div>

                <div className='flex items-center justify-end gap-1.5 min-w-0 flex-1 text-right'>
                  <span className={`text-[10px] font-black uppercase leading-tight break-words ${!match.isHome ? 'text-amber-300' : 'text-white'}`}>
                    {match.awayTeam?.name}
                  </span>
                  <Shield
                    color1={match.awayTeam?.color1}
                    color2={match.awayTeam?.color2}
                    initial={match.awayTeam?.name}
                    size='xs'
                    isFlag={match.awayTeam?.isFlag}
                  />
                </div>
              </div>

              {match.aggregateInfo && (
                <div className={`${
                  isCl
                    ? 'bg-blue-950/70 border-blue-400/30'
                    : isUel
                      ? 'bg-orange-950/70 border-orange-400/30'
                      : isNc
                        ? 'bg-teal-950/70 border-teal-400/30'
                        : 'bg-cyan-950/70 border-cyan-400/30'
                } rounded-md p-1.5 border flex flex-wrap items-center justify-between gap-1.5 text-[9px] font-bold text-slate-200 tabular-nums`}>
                  <span className={`${
                    isCl
                      ? 'bg-blue-600'
                      : isUel
                        ? 'bg-orange-600'
                        : isNc
                          ? 'bg-teal-600'
                          : 'bg-cyan-600'
                  } px-2 py-0.5 rounded-sm font-black text-white text-[9px] tracking-wide`}>
                    {match.aggregateInfo.isSingleLeg
                      ? `PENALTIS: ${match.aggregateInfo.penaltiesScoreOnly || match.aggregateInfo.penaltiesText || ''}`
                      : `${match.aggregateInfo.hasVuelta ? 'GLOBAL' : 'IDA'}: ${match.aggregateInfo.globalScoreText || match.aggregateInfo.leg1Score}${match.aggregateInfo.penaltiesText ? ` ${match.aggregateInfo.penaltiesText}` : ''}`}
                  </span>
                  {match.aggregateInfo.qualified !== null && match.aggregateInfo.qualified !== undefined && (
                    <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-sm uppercase ${match.aggregateInfo.qualified ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'}`}>
                      {match.aggregateInfo.isFinal
                        ? (match.aggregateInfo.qualified ? 'Campeón' : 'Subcampeón')
                        : match.aggregateInfo.qualified
                          ? 'Clasificado'
                          : 'Eliminado'}
                    </span>
                  )}
                </div>
              )}

              <div className='flex items-center justify-between text-[9px] font-bold text-slate-300 px-0.5'>
                <span>
                  Balance: <strong className={(match.pe || 0) > 0 ? 'text-emerald-400 font-black' : 'text-slate-400 font-bold'}>+{(match.pe || 0)} PE</strong>
                </span>
                <span className={(match.rep || 0) > 0 ? 'text-emerald-400 font-black' : (match.rep || 0) < 0 ? 'text-rose-400 font-black' : 'text-slate-400 font-bold'}>
                  {(match.rep || 0) > 0 ? `+${match.rep}` : (match.rep || 0)} Rep.
                </span>
              </div>
              {match.moraleRerollUsed && (
                <div
                  data-testid='career-last-match-rescue-badge'
                  className={`flex items-center gap-1 text-[9px] font-black uppercase px-1.5 py-0.5 rounded-sm border ${
                    match.moraleRerollSavedGoal
                      ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                      : 'bg-amber-500/10 text-amber-300 border-amber-400/30'
                  }`}
                >
                  <FmFlameIcon size={11} className='shrink-0 text-amber-400' />
                  <span className='leading-tight break-words'>
                    {match.moraleRerollSavedGoal
                      ? 'Último Aliento: ¡Gol de rescate!'
                      : 'Dado Último Aliento lanzado (sin gol)'}
                  </span>
                </div>
              )}
              {idx === 0 && career.lastSimulationFeedback?.fatiguePunishmentNotice && (
                <div
                  data-testid='career-extreme-fatigue-punishment-badge'
                  className='flex items-center gap-1.5 text-[9px] font-bold px-1.5 py-0.5 rounded-sm border bg-rose-950/55 text-rose-200 border-rose-500/45'
                >
                  <AlertTriangle size={11} className='shrink-0 text-rose-400' />
                  <span className='leading-tight break-words'>
                    {career.lastSimulationFeedback.fatiguePunishmentNotice}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // Generador de rumores dinámicos de mercado (usado dentro de Mercado -> Empleo)
  const dynamicRumors = useMemo(() => generateRumors(allComps || {}, career), [allComps, career]);

  // Ticker en vivo de mi partido, líderes nacionales y derbys/clásicos
  const careerTickerItems = useMemo(
    () =>
      buildCareerLiveTickerItems({
        allComps: allComps || {},
        career,
        team,
        seasonState,
        nextFixture,
        rival: isNationalCareer ? (wcInfo?.rivalTeam || rival) : rival,
        isHome: isNationalCareer ? (wcInfo?.isHome ?? isHome) : isHome
      }),
    [allComps, career, team, seasonState, nextFixture, isNationalCareer, wcInfo?.rivalTeam, wcInfo?.isHome, rival, isHome]
  );

  const careerMatchSignature = useMemo(() => {
    const first = Array.isArray(career.seasonLog) && career.seasonLog.length > 0 ? career.seasonLog[0] : null;
    if (!first) return `pre-${career.teamId || 'none'}-${seasonState?.currentWeek || 1}`;
    return `${career.seasonLog.length}-${first.matchday}-${first.homeName || first.rival}-${first.scoreH}-${first.scoreA}-${first.moraleRerollUsed ? 1 : 0}`;
  }, [career.seasonLog, career.teamId, seasonState?.currentWeek]);

  // Lista de vacantes disponibles para postulación activa (hasta 10 clubes afines a tu jerarquía)
  const marketVacancies = useMemo(() => getMarketVacancies(allComps || {}, career, position || expected), [allComps, career, position, expected]);

  const matchCounts = useMemo(() => {
    const l = career.seasonLog || [];
    const w = l.filter((x: any) => x.result === 'W').length;
    const d = l.filter((x: any) => x.result === 'D').length;
    const loss = l.filter((x: any) => x.result === 'L').length;
    const clMatches = l.filter((x: any) => x.isChampions).length;
    const uelMatches = l.filter((x: any) => x.isEuropaLeague || x.isUel).length;
    const ueclMatches = l.filter((x: any) => x.isConferenceLeague || x.isUecl).length;
    const ncMatches = l.filter((x: any) => x.isNationalCup || x.isNc).length;
    const wcMatches = l.filter((x: any) => x.isWorldCup).length;
    const leagueMatches = l.filter((x: any) => !x.isChampions && !x.isEuropaLeague && !x.isUel && !x.isConferenceLeague && !x.isUecl && !x.isNationalCup && !x.isNc && !x.isWorldCup).length;
    const pending = isNationalCareer
      ? computeWcPendingMatchesCount({ wcMatchesPlayed: wcMatches, wcComp, wcInfo, wcFinished })
      : Math.max(0, totalRoundsCount - leagueMatches);
    return { wins: w, draws: d, losses: loss, pending, clMatches, uelMatches, ueclMatches, ncMatches, wcMatches, leagueMatches };
  }, [career.seasonLog, totalRoundsCount, isNationalCareer, wcComp, wcInfo, wcFinished]);

  // Últimos partidos disputados por el mánager (de Liga, Mundial, Champions o Europa League)
  const lastPlayedMatchesOverall = useMemo(() => {
    const log = career.seasonLog || [];
    if (log.length === 0) return [];

    const isSimultaneous = Boolean(career.lastSimulationFeedback?.isSimultaneous);
    const count = (isSimultaneous && log.length >= 2) ? 2 : 1;
    const entries = log.slice(0, count);

    const allTeams = (career.div === 3 ? comp?.teams3 : career.div === 2 ? comp?.teams2 : comp?.teams) || [];
    const clTeams = clComp?.teams || [];
    const uelTeams = uelComp?.teams || [];
    const ueclTeams = ueclComp?.teams || [];
    const ncTeams = ncComp?.teams || [];
    const wcTeams = wcComp?.teams || allComps?.['C2']?.teams || [];

    return entries.map((entry, idx) => {
      const isChampions = Boolean(entry.isChampions);
      const isEuropaLeague = Boolean(entry.isEuropaLeague || entry.isUel);
      const isConferenceLeague = Boolean(entry.isConferenceLeague || entry.isUecl);
      const isNationalCup = Boolean(entry.isNationalCup || entry.isNc);
      const isWorldCup = Boolean(entry.isWorldCup);
      let rivalTeam: any = null;
      let aggregateInfo: any = null;

      const detectCupPhaseKey = (rawPhase: any, rawMatchday: any, candidates: string[]): string | null => {
        if (typeof rawPhase === 'string' && candidates.includes(rawPhase)) return rawPhase;
        const hay = `${rawPhase || ''} ${rawMatchday || ''}`.toLowerCase();
        if (candidates.includes('RondaPreliminar') && (hay.includes('preliminar') || hay.includes('ronda preliminar'))) return 'RondaPreliminar';
        if (candidates.includes('PrimeraRonda') && (hay.includes('primera') || hay.includes('1ª ronda') || hay.includes('1a ronda'))) return 'PrimeraRonda';
        if (candidates.includes('Dieciseisavos') && (hay.includes('dieciseis') || hay.includes('1/16'))) return 'Dieciseisavos';
        if (candidates.includes('Octavos') && (hay.includes('octavos') || hay.includes('1/8'))) return 'Octavos';
        if (candidates.includes('Cuartos') && (hay.includes('cuartos') || hay.includes('1/4'))) return 'Cuartos';
        if (candidates.includes('Semis') && (hay.includes('semi') || hay.includes('1/2'))) return 'Semis';
        if (candidates.includes('TercerPuesto') && (hay.includes('tercer') || hay.includes('3er'))) return 'TercerPuesto';
        if (candidates.includes('Final') && (hay.includes('gran final') || /\bfinal\b/.test(hay))) return 'Final';
        return null;
      };

      const buildFallbackEntryPenalties = (isFinalPhase: boolean) => {
        const hasPen = entry.penH !== null && entry.penH !== undefined && entry.penA !== null && entry.penA !== undefined;
        if (!hasPen) return null;
        const isUserHomeInThisMatch = entry.isHome !== undefined ? entry.isHome : true;
        const penLeft = Number(entry.penH);
        const penRight = Number(entry.penA);
        const penUser = isUserHomeInThisMatch ? penLeft : penRight;
        const penRival = isUserHomeInThisMatch ? penRight : penLeft;
        const wonOnPenalties = penUser !== penRival ? penUser > penRival : null;
        return {
          phaseName: entry.phase || '',
          isSingleLeg: true,
          hasVuelta: false,
          isVuelta: false,
          isFinal: isFinalPhase,
          leg1Score: null,
          leg2Score: null,
          globalScoreText: null,
          penaltiesText: `(${penLeft}-${penRight} pen.)`,
          penaltiesScoreOnly: `${penLeft} - ${penRight}`,
          wonOnPenalties,
          qualified: wonOnPenalties
        };
      };

      const resolveCupTieMeta = (
        cupComp: any,
        myCupTeam: any,
        candidates: string[],
        twoLegPhases: string[]
      ) => {
        const phaseKey = detectCupPhaseKey(entry.phase, entry.matchday, candidates);
        const isFinalPhase = phaseKey === 'Final';
        if (!phaseKey || !cupComp?.bracket?.[phaseKey] || !myCupTeam) {
          return { phaseKey, info: buildFallbackEntryPenalties(isFinalPhase) };
        }
        const rawSlot = cupComp.bracket[phaseKey];
        const bMatches = Array.isArray(rawSlot) ? rawSlot : [rawSlot];
        const bMatch = bMatches.find((bm: any) => bm && (bm.hId === myCupTeam.id || bm.aId === myCupTeam.id));
        if (!bMatch || bMatch.sh === null || bMatch.sh === undefined) {
          return { phaseKey, info: buildFallbackEntryPenalties(isFinalPhase) };
        }

        const isUserHomeInThisMatch = entry.isHome !== undefined ? entry.isHome : (bMatch.hId === myCupTeam.id);
        const isTwoLegged = twoLegPhases.includes(phaseKey);

        if (isTwoLegged) {
          const hasVuelta = bMatch.sh2 !== null && bMatch.sh2 !== undefined;
          const isVuelta = (entry.matchday || '').toString().toLowerCase().includes('vuelta') || hasVuelta;
          const totHId = (bMatch.sh || 0) + (hasVuelta ? (bMatch.sh2 || 0) : 0);
          const totAId = (bMatch.sa || 0) + (hasVuelta ? (bMatch.sa2 || 0) : 0);
          const managerTot = myCupTeam.id === bMatch.hId ? totHId : totAId;
          const rivalTot = myCupTeam.id === bMatch.hId ? totAId : totHId;
          const globalLeft = isUserHomeInThisMatch ? managerTot : rivalTot;
          const globalRight = isUserHomeInThisMatch ? rivalTot : managerTot;

          let qualified: boolean | null = null;
          let wonOnPenalties: boolean | null = null;
          let penaltiesText: string | null = null;
          let penaltiesScoreOnly: string | null = null;

          const hasBracketPen = hasVuelta && bMatch.penH !== null && bMatch.penH !== undefined && bMatch.penA !== null && bMatch.penA !== undefined;
          const hasEntryPen = hasVuelta && entry.penH !== null && entry.penH !== undefined && entry.penA !== null && entry.penA !== undefined;

          if (hasBracketPen) {
            const penManager = myCupTeam.id === bMatch.hId ? bMatch.penH : bMatch.penA;
            const penRival = myCupTeam.id === bMatch.hId ? bMatch.penA : bMatch.penH;
            const penLeft = isUserHomeInThisMatch ? penManager : penRival;
            const penRight = isUserHomeInThisMatch ? penRival : penManager;
            penaltiesText = `(${penLeft}-${penRight} pen.)`;
            penaltiesScoreOnly = `${penLeft} - ${penRight}`;
            wonOnPenalties = penManager !== penRival ? penManager > penRival : null;
          } else if (hasEntryPen) {
            const penLeft = Number(entry.penH);
            const penRight = Number(entry.penA);
            const penManager = isUserHomeInThisMatch ? penLeft : penRight;
            const penRival = isUserHomeInThisMatch ? penRight : penLeft;
            penaltiesText = `(${penLeft}-${penRight} pen.)`;
            penaltiesScoreOnly = `${penLeft} - ${penRight}`;
            wonOnPenalties = penManager !== penRival ? penManager > penRival : null;
          }

          if (hasVuelta) {
            if (totHId > totAId) qualified = bMatch.hId === myCupTeam.id;
            else if (totAId > totHId) qualified = bMatch.aId === myCupTeam.id;
            else if (wonOnPenalties !== null) qualified = wonOnPenalties;
          }

          return {
            phaseKey,
            info: {
              phaseName: phaseKey,
              isSingleLeg: false,
              hasVuelta,
              isVuelta,
              isFinal: false,
              leg1Score: `${bMatch.sh} - ${bMatch.sa}`,
              leg2Score: hasVuelta ? `${bMatch.sa2} - ${bMatch.sh2}` : null,
              globalScoreText: `${globalLeft} - ${globalRight}`,
              penaltiesText,
              penaltiesScoreOnly,
              wonOnPenalties,
              qualified
            }
          };
        }

        // Eliminatoria a partido único (Final UCL/UEL, Copa Nacional, Mundial KO)
        const hasBracketPen = bMatch.penH !== null && bMatch.penH !== undefined && bMatch.penA !== null && bMatch.penA !== undefined;
        const hasEntryPen = entry.penH !== null && entry.penH !== undefined && entry.penA !== null && entry.penA !== undefined;
        if (!hasBracketPen && !hasEntryPen) {
          return { phaseKey, info: null };
        }
        let penLeft = 0;
        let penRight = 0;
        let penManager = 0;
        let penRival = 0;
        if (hasBracketPen) {
          penManager = myCupTeam.id === bMatch.hId ? bMatch.penH : bMatch.penA;
          penRival = myCupTeam.id === bMatch.hId ? bMatch.penA : bMatch.penH;
          penLeft = isUserHomeInThisMatch ? penManager : penRival;
          penRight = isUserHomeInThisMatch ? penRival : penManager;
        } else {
          penLeft = Number(entry.penH);
          penRight = Number(entry.penA);
          penManager = isUserHomeInThisMatch ? penLeft : penRight;
          penRival = isUserHomeInThisMatch ? penRight : penLeft;
        }
        const wonOnPenalties = penManager !== penRival ? penManager > penRival : null;
        return {
          phaseKey,
          info: {
            phaseName: phaseKey,
            isSingleLeg: true,
            hasVuelta: false,
            isVuelta: false,
            isFinal: isFinalPhase,
            leg1Score: null,
            leg2Score: null,
            globalScoreText: null,
            penaltiesText: `(${penLeft}-${penRight} pen.)`,
            penaltiesScoreOnly: `${penLeft} - ${penRight}`,
            wonOnPenalties,
            qualified: wonOnPenalties
          }
        };
      };

      let resolvedPhaseKey: string | null = null;

      if (isChampions) {
        rivalTeam = clTeams.find((t: any) => t.name === entry.rival || t.name === entry.rival?.name || t.id === entry.rival?.id) || {
          name: entry.rival?.name || entry.rival || 'Rival Europeo',
          color1: '#1e3a8a',
          color2: '#3b82f6'
        };
        const careerClTeam = team?.name ? (clTeams.find((t: any) => t.name === team.name) || null) : null;
        const tie = resolveCupTieMeta(clComp, careerClTeam, ['Octavos', 'Cuartos', 'Semis', 'Final'], ['Octavos', 'Cuartos', 'Semis']);
        resolvedPhaseKey = tie.phaseKey;
        aggregateInfo = tie.info;
      } else if (isEuropaLeague) {
        rivalTeam = uelTeams.find((t: any) => t.name === entry.rival || t.name === entry.rival?.name || t.id === entry.rival?.id) || {
          name: entry.rival?.name || entry.rival || 'Rival Europeo',
          color1: '#ea580c',
          color2: '#f97316'
        };
        const careerUelTeam = team?.name ? (uelTeams.find((t: any) => t.name === team.name) || null) : null;
        const tie = resolveCupTieMeta(uelComp, careerUelTeam, ['Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'Final'], ['Dieciseisavos', 'Octavos', 'Cuartos', 'Semis']);
        resolvedPhaseKey = tie.phaseKey;
        aggregateInfo = tie.info;
      } else if (isConferenceLeague) {
        rivalTeam = ueclTeams.find((t: any) => t.name === entry.rival || t.name === entry.rival?.name || t.id === entry.rival?.id) || {
          name: entry.rival?.name || entry.rival || 'Rival Conference',
          color1: '#059669',
          color2: '#10b981'
        };
        const careerUeclTeam = team?.name ? (ueclTeams.find((t: any) => t.name === team.name) || null) : null;
        const tie = resolveCupTieMeta(ueclComp, careerUeclTeam, ['Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'Final'], ['Dieciseisavos', 'Octavos', 'Cuartos', 'Semis']);
        resolvedPhaseKey = tie.phaseKey;
        aggregateInfo = tie.info;
      } else if (isNationalCup) {
        const entryNcComp = (entry.ncCompId && allComps?.[entry.ncCompId]) || ncComp;
        const entryNcTeams = entryNcComp?.teams || ncTeams;
        rivalTeam = entryNcTeams.find((t: any) => t.name === entry.rival || t.name === entry.rival?.name || t.id === entry.rival?.id) || {
          name: entry.rival?.name || entry.rival || 'Rival Copa Nacional',
          color1: '#0f766e',
          color2: '#14b8a6'
        };
        const careerNcTeam = team?.name ? (entryNcTeams.find((t: any) => t.name === team.name) || null) : null;
        const tie = resolveCupTieMeta(
          entryNcComp,
          careerNcTeam,
          ['RondaPreliminar', 'PrimeraRonda', 'Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'Final'],
          []
        );
        resolvedPhaseKey = tie.phaseKey;
        aggregateInfo = tie.info;
      } else if (isWorldCup) {
        const entryWcComp = wcComp || allComps?.['C2'];
        rivalTeam = wcTeams.find((t: any) => t.name === entry.rival || t.name === entry.rival?.name || t.id === entry.rival?.id) || {
          name: entry.rival?.name || entry.rival || 'Selección Rival',
          color1: '#0f766e',
          color2: '#14b8a6',
          isFlag: true
        };
        const careerWcTeam = team?.name ? (wcTeams.find((t: any) => t.name === team.name) || null) : null;
        const tie = resolveCupTieMeta(
          entryWcComp,
          careerWcTeam,
          ['Octavos', 'Cuartos', 'Semis', 'TercerPuesto', 'Final'],
          []
        );
        resolvedPhaseKey = tie.phaseKey;
        aggregateInfo = tie.info;
      } else {
        rivalTeam = allTeams.find((t: any) => t.name === entry.rival || t.name === entry.rival?.name || t.id === entry.rival?.id) || {
          name: entry.rival?.name || entry.rival || `Rival J${entry.matchday}`,
          color1: '#334155',
          color2: '#1e293b'
        };
      }

      const isHome = entry.isHome !== undefined ? entry.isHome : true;
      const scoreH = entry.scoreH !== undefined ? entry.scoreH : (isHome ? entry.gf : entry.ga);
      const scoreA = entry.scoreA !== undefined ? entry.scoreA : (isHome ? entry.ga : entry.gf);
      const homeTeam = isHome
        ? (team || { name: entry.homeName || 'Tu Equipo', color1: team?.color1, color2: team?.color2, isFlag: team?.isFlag })
        : (rivalTeam || { name: entry.homeName || 'Rival', color1: rivalTeam?.color1, color2: rivalTeam?.color2, isFlag: rivalTeam?.isFlag });
      const awayTeam = isHome
        ? (rivalTeam || { name: entry.awayName || 'Rival', color1: rivalTeam?.color1, color2: rivalTeam?.color2, isFlag: rivalTeam?.isFlag })
        : (team || { name: entry.awayName || 'Tu Equipo', color1: team?.color1, color2: team?.color2, isFlag: team?.isFlag });

      const competitionLabel = isChampions
        ? `UEFA Champions League · ${clPhaseLabel(entry.phase || resolvedPhaseKey || 'groups')}`
        : isEuropaLeague
        ? `UEFA Europa League · ${uelPhaseLabel(entry.phase || resolvedPhaseKey || 'Dieciseisavos')}`
        : isNationalCup
        ? `${entry.compName || ncComp?.name || 'Copa Nacional'} · ${ncPhaseLabel(entry.phase || resolvedPhaseKey || 'PrimeraRonda')}`
        : isWorldCup
        ? `Copa del Mundo · ${wcPhaseLabel(entry.phase || resolvedPhaseKey || 'groups')}`
        : `${comp?.name || 'Liga'} · Jornada ${entry.matchday}`;

      const feedbackFallback = idx === 0 ? career.lastSimulationFeedback : null;
      const moraleRerollUsed = entry.moraleRerollUsed !== undefined
        ? Boolean(entry.moraleRerollUsed)
        : Boolean(feedbackFallback?.moraleRerollUsed);
      const moraleRerollSavedGoal = entry.moraleRerollSavedGoal !== undefined
        ? Boolean(entry.moraleRerollSavedGoal)
        : Boolean(feedbackFallback?.moraleRerollSavedGoal);

      return {
        ...entry,
        competitionLabel,
        isChampions,
        isEuropaLeague,
        isNationalCup,
        isWorldCup,
        rivalTeam,
        isHome,
        scoreH,
        scoreA,
        homeTeam,
        awayTeam,
        aggregateInfo,
        moraleRerollUsed,
        moraleRerollSavedGoal
      };
    });
  }, [career.seasonLog, comp, clComp, uelComp, ncComp, wcComp, allComps, team, career.div, career.lastSimulationFeedback]);

  const lastPlayedMatchOverall = lastPlayedMatchesOverall[0] || null;

  // Calendario Global de la Temporada (Liga Nacional + Champions League + Oficinas / FIFA)
  const calendarMonths = useMemo(() => {
    if (isNationalCareer) {
      return buildWorldCupCalendarMonths({
        wcComp,
        career,
        team,
        wcBracketData
      });
    }

    const allTeams = (career.div === 3 ? comp?.teams3 : career.div === 2 ? comp?.teams2 : comp?.teams) || [];
    const clTeams = clComp?.teams || [];
    const uelTeams = uelComp?.teams || [];
    const ueclTeams = ueclComp?.teams || [];
    const ncTeams = ncComp?.teams || [];
    const logMap = new Map();
    const clLogList: any[] = [];
    const uelLogList: any[] = [];
    const ueclLogList: any[] = [];
    const ncLogList: any[] = [];
    (career.seasonLog || []).forEach((l: any) => {
      if (l.isChampions) {
        clLogList.push(l);
      } else if (l.isEuropaLeague || l.isUel) {
        uelLogList.push(l);
      } else if (l.isConferenceLeague || l.isUecl) {
        ueclLogList.push(l);
      } else if (l.isNationalCup || l.isNc) {
        ncLogList.push(l);
      } else if (!l.isWorldCup) {
        logMap.set(l.matchday, l);
      }
    });

    const teamFixtures: any[] = [];
    if (Array.isArray(schedule) && schedule.length > 0) {
      schedule.forEach((round: any[], rIdx: number) => {
        const matchday = rIdx + 1;
        const fix = round.find((m: any) => m.homeId === career.teamId || m.awayId === career.teamId);
        if (fix) {
          const isHome = fix.homeId === career.teamId;
          const rivalId = isHome ? fix.awayId : fix.homeId;
          const rival = allTeams.find((t: any) => t.id === rivalId) || { name: `Rival J${matchday}`, color1: '#1e293b', color2: '#334155' };
          const logEntry = logMap.get(matchday);
          teamFixtures.push({
            matchday,
            isHome,
            rival,
            isChampions: false,
            played: !!logEntry,
            result: logEntry?.result || null,
            gf: logEntry?.gf,
            ga: logEntry?.ga,
            scoreText: logEntry ? `${logEntry.gf} - ${logEntry.ga}` : null,
            repEarned: logEntry?.rep,
            peEarned: logEntry?.pe
          });
        }
      });
    } else {
      const rivals = allTeams.filter((t: any) => t.id !== career.teamId);
      rivals.forEach((r: any, idx: number) => {
        const matchday = idx + 1;
        const isHome = matchday % 2 === 1;
        const logEntry = logMap.get(matchday);
        teamFixtures.push({
          matchday,
          isHome,
          rival: r,
          isChampions: false,
          played: !!logEntry,
          result: logEntry?.result || null,
          gf: logEntry?.gf,
          ga: logEntry?.ga,
          scoreText: logEntry ? `${logEntry.gf} - ${logEntry.ga}` : null,
          repEarned: logEntry?.rep,
          peEarned: logEntry?.pe
        });
      });
    }

    // Identificar el equipo del modo carrera en Champions (C1)
    const careerClTeam = (isClQualified && team?.name) ? (
      clTeams.find((t: any) => t.name === team.name) || null
    ) : null;
    const isUserInCl = isClQualified && !!careerClTeam;

    // Buscar historial cronológico de partidos de Champions jugados por el usuario
    const userClHistoryMatches: any[] = [];
    if (Array.isArray(clComp?.history) && careerClTeam) {
      const chronologicalHistory = [...clComp.history].reverse();
      chronologicalHistory.forEach((h: any) => {
        const m = (h.results || []).find((r: any) => r.hId === careerClTeam.id || r.aId === careerClTeam.id);
        if (m) {
          const ht = clTeams.find((t: any) => t.id === m.hId);
          const at = clTeams.find((t: any) => t.id === m.aId);
          const isHome = m.hId === careerClTeam.id;
          const myScore = isHome ? m.sh : m.sa;
          const rivalScore = isHome ? m.sa : m.sh;
          const rivalTeam = isHome ? at : ht;
          const res = myScore > rivalScore ? 'W' : myScore === rivalScore ? 'D' : 'L';
          userClHistoryMatches.push({
            dayLabel: typeof h.day === 'number' ? `Jornada ${h.day}` : String(h.day ?? ''),
            isHome,
            myScore,
            rivalScore,
            rivalTeam,
            result: res,
            penH: m.penH,
            penA: m.penA
          });
        }
      });
    }

    // Determinar si el usuario fue eliminado y en qué fase
    let clEliminatedPhase: string | null = null;
    if (clComp && careerClTeam) {
      if (clComp.phase !== 'groups') {
        const userGroup = (clComp.groups || []).find((g: any) => g.teamIds?.includes(careerClTeam.id));
        if (userGroup) {
          const groupTeams = sortStandings(
            clTeams.filter((t: any) => userGroup.teamIds?.includes(t.id))
          );
          const top2 = groupTeams.slice(0, 2).map((t: any) => t.id);
          if (!top2.includes(careerClTeam.id)) {
            clEliminatedPhase = 'Fase de Grupos';
          }
        }
        if (!clEliminatedPhase && clComp.bracket) {
          const toBracketArr = (val: any) => Array.isArray(val) ? val : (val ? [val] : []);
          if (clComp.phase === 'Cuartos' || clComp.phase === 'Semis' || clComp.phase === 'Final' || clComp.phase === 'Terminado') {
            const inCuartos = toBracketArr(clComp.bracket.Cuartos).some((m: any) => m && (m.hId === careerClTeam.id || m.aId === careerClTeam.id));
            if (!inCuartos) clEliminatedPhase = 'Octavos de Final';
          }
          if (!clEliminatedPhase && (clComp.phase === 'Semis' || clComp.phase === 'Final' || clComp.phase === 'Terminado')) {
            const inSemis = toBracketArr(clComp.bracket.Semis).some((m: any) => m && (m.hId === careerClTeam.id || m.aId === careerClTeam.id));
            if (!inSemis) clEliminatedPhase = 'Cuartos de Final';
          }
          if (!clEliminatedPhase && (clComp.phase === 'Final' || clComp.phase === 'Terminado')) {
            const inFinal = toBracketArr(clComp.bracket.Final).some((m: any) => m && (m.hId === careerClTeam.id || m.aId === careerClTeam.id));
            if (!inFinal) clEliminatedPhase = 'Semifinales';
          }
        }
      }
    }

    const careerUelTeam = (isUelQualified && team?.name) ? (
      uelTeams.find((t: any) => t.name === team.name) || null
    ) : null;
    const isUserInUel = isUelQualified && !!careerUelTeam;

    const userUelHistoryMatches: any[] = [];
    if (Array.isArray(uelComp?.history) && careerUelTeam) {
      const chronologicalUel = [...uelComp.history].reverse();
      chronologicalUel.forEach((h: any) => {
        const m = (h.results || []).find((r: any) => r.hId === careerUelTeam.id || r.aId === careerUelTeam.id);
        if (m) {
          const ht = uelTeams.find((t: any) => t.id === m.hId);
          const at = uelTeams.find((t: any) => t.id === m.aId);
          const isH = m.hId === careerUelTeam.id;
          const myScore = isH ? m.sh : m.sa;
          const rivalScore = isH ? m.sa : m.sh;
          const rivalTeam = isH ? at : ht;
          const res = myScore > rivalScore ? 'W' : myScore === rivalScore ? 'D' : 'L';
          userUelHistoryMatches.push({
            dayLabel: String(h.day ?? ''),
            isHome: isH,
            myScore,
            rivalScore,
            rivalTeam,
            result: res
          });
        }
      });
    }

    const careerUeclTeam = (isUeclQualified && team?.name) ? (
      ueclTeams.find((t: any) => t.name === team.name) || null
    ) : null;
    const isUserInUecl = isUeclQualified && !!careerUeclTeam;

    const userUeclHistoryMatches: any[] = [];
    if (Array.isArray(ueclComp?.history) && careerUeclTeam) {
      const chronologicalUecl = [...ueclComp.history].reverse();
      chronologicalUecl.forEach((h: any) => {
        const m = (h.results || []).find((r: any) => r.hId === careerUeclTeam.id || r.aId === careerUeclTeam.id);
        if (m) {
          const ht = ueclTeams.find((t: any) => t.id === m.hId);
          const at = ueclTeams.find((t: any) => t.id === m.aId);
          const isH = m.hId === careerUeclTeam.id;
          const myScore = isH ? m.sh : m.sa;
          const rivalScore = isH ? m.sa : m.sh;
          const rivalTeam = isH ? at : ht;
          const res = myScore > rivalScore ? 'W' : myScore === rivalScore ? 'D' : 'L';
          userUeclHistoryMatches.push({
            dayLabel: String(h.day ?? ''),
            isHome: isH,
            myScore,
            rivalScore,
            rivalTeam,
            result: res
          });
        }
      });
    }

    const leagueOfficeWeeks = getSpecialOfficeWeeks(totalRoundsCount);
    const scheduledClWeeks = getChampionsScheduledWeeks(totalRoundsCount);
    const scheduledUelWeeks = getEuropaLeagueScheduledWeeks();
    const ueclPhaseSlots = [
      { phaseName: 'swiss', isVuelta: false, label: 'Jornada 1 · Fase Liga', shortLabel: 'UECL J1' },
      { phaseName: 'swiss', isVuelta: false, label: 'Jornada 2 · Fase Liga', shortLabel: 'UECL J2' },
      { phaseName: 'swiss', isVuelta: false, label: 'Jornada 3 · Fase Liga', shortLabel: 'UECL J3' },
      { phaseName: 'swiss', isVuelta: false, label: 'Jornada 4 · Fase Liga', shortLabel: 'UECL J4' },
      { phaseName: 'swiss', isVuelta: false, label: 'Jornada 5 · Fase Liga', shortLabel: 'UECL J5' },
      { phaseName: 'swiss', isVuelta: false, label: 'Jornada 6 · Fase Liga', shortLabel: 'UECL J6' },
      { phaseName: 'Dieciseisavos', isVuelta: false, label: 'Play-off Ida', shortLabel: 'PO Ida' },
      { phaseName: 'Dieciseisavos', isVuelta: true, label: 'Play-off Vuelta', shortLabel: 'PO Vta' },
      { phaseName: 'Cuartos', isVuelta: false, label: 'Cuartos Ida', shortLabel: 'Cua. Ida' },
      { phaseName: 'Cuartos', isVuelta: true, label: 'Cuartos Vuelta', shortLabel: 'Cua. Vta' },
      { phaseName: 'Semis', isVuelta: false, label: 'Semifinal Ida', shortLabel: 'Sem. Ida' },
      { phaseName: 'Semis', isVuelta: true, label: 'Semifinal Vuelta', shortLabel: 'Sem. Vta' },
      { phaseName: 'Final', isVuelta: false, label: 'Gran Final UECL', shortLabel: 'Final' }
    ];
    const scheduledUeclWeeks = CONFERENCE_LEAGUE_MATCH_WEEKS.map((wk, idx) => ({
      defaultWeek: wk,
      ueclRoundIdx: idx,
      ...(ueclPhaseSlots[idx] || { phaseName: 'Final', isVuelta: false, label: 'Gran Final UECL', shortLabel: 'Final' })
    }));
    const totalSeasonWeeks = totalRoundsCount + leagueOfficeWeeks.length;

    const monthNames = [
      'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
      'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO'
    ];

    const allWeeksList: any[] = [];
    let matchdayCounter = 0;

    for (let w = 1; w <= totalSeasonWeeks; w++) {
      const office = leagueOfficeWeeks.find(o => o.week === w);
      const clScheduled = scheduledClWeeks.find(c => c.defaultWeek === w);

      if (office) {
        allWeeksList.push({
          weekNum: w,
          type: office.isMarket ? 'market' : 'international',
          title: office.title.toUpperCase(),
          isSpecial: true,
          desc: office.desc
        });
      } else {
        matchdayCounter++;
        const currentMd = matchdayCounter;
        const fixture = teamFixtures.find(f => f.matchday === currentMd) || {
          matchday: currentMd,
          isHome: currentMd % 2 === 1,
          rival: { name: `Rival J${currentMd}`, color1: '#334155', color2: '#1e293b' },
          played: false,
          result: null
        };

        allWeeksList.push({
          weekNum: w,
          type: 'match',
          isSpecial: false,
          isChampions: false,
          ...fixture
        });
      }

      // Si coincide con semana continental de Champions League
      if (clScheduled && isUserInCl) {
        const roundIdx = clScheduled.clRoundIdx;
        let isPlayed = false;
        let isEliminated = false;
        let isProbable = false;
        let result = null;
        let scoreText = null;
        let clRival: any = null;
        let isHome = roundIdx % 2 === 0;

        if (roundIdx < 6) {
          // Fase de grupos (jornadas 0 a 5)
          const playedMatch = userClHistoryMatches[roundIdx] || clLogList[roundIdx];
          if (playedMatch) {
            isPlayed = true;
            result = playedMatch.result;
            scoreText = `${playedMatch.myScore ?? playedMatch.gf} - ${playedMatch.rivalScore ?? playedMatch.ga}`;
            clRival = playedMatch.rivalTeam || (clTeams.find((t: any) => t.name === playedMatch.rival)) || { name: 'Rival Champions', color1: '#1e3a8a', color2: '#3b82f6' };
          } else {
            // No jugado todavía en grupos
            const userGroup = (clComp?.groups || []).find((g: any) => g.teamIds?.includes(careerClTeam?.id));
            if (userGroup) {
              const rivalsInGroup = clTeams.filter((t: any) => userGroup.teamIds?.includes(t.id) && t.id !== careerClTeam?.id);
              if (rivalsInGroup.length > 0) {
                clRival = rivalsInGroup[roundIdx % rivalsInGroup.length];
              }
            }
            if (!clRival) {
              clRival = { name: 'Rival de Grupo', color1: '#1e3a8a', color2: '#3b82f6' };
            }
          }
        } else {
          // Rondas eliminatorias (Octavos: 6-7, Cuartos: 8-9, Semis: 10-11, Final: 12)
          if (clEliminatedPhase) {
            const elimAtGroup = clEliminatedPhase === 'Fase de Grupos';
            const elimAtOctavos = clEliminatedPhase === 'Octavos de Final';
            const elimAtCuartos = clEliminatedPhase === 'Cuartos de Final';
            const elimAtSemis = clEliminatedPhase === 'Semifinales';

            if (elimAtGroup || (elimAtOctavos && roundIdx >= 8) || (elimAtCuartos && roundIdx >= 10) || (elimAtSemis && roundIdx >= 12)) {
              isEliminated = true;
            }
          }

          if (!isEliminated) {
            const playedMatch = userClHistoryMatches[roundIdx] || clLogList[roundIdx];
            if (playedMatch) {
              isPlayed = true;
              result = playedMatch.result;
              scoreText = `${playedMatch.myScore ?? playedMatch.gf} - ${playedMatch.rivalScore ?? playedMatch.ga}`;
              clRival = playedMatch.rivalTeam || (clTeams.find((t: any) => t.name === playedMatch.rival)) || { name: 'Rival Eliminatoria', color1: '#1e3a8a', color2: '#3b82f6' };
            } else {
              let isCurrentPhase = false;
              if (roundIdx === 6 || roundIdx === 7) isCurrentPhase = clComp?.phase === 'Octavos';
              else if (roundIdx === 8 || roundIdx === 9) isCurrentPhase = clComp?.phase === 'Cuartos';
              else if (roundIdx === 10 || roundIdx === 11) isCurrentPhase = clComp?.phase === 'Semis';
              else if (roundIdx === 12) isCurrentPhase = clComp?.phase === 'Final';

              if (isCurrentPhase && clComp?.bracket) {
                const bracketPhase = clComp.bracket[clComp.phase];
                const matches = Array.isArray(bracketPhase) ? bracketPhase : [bracketPhase].filter(Boolean);
                const matchInBracket = matches.find((m: any) => m && (m.hId === careerClTeam?.id || m.aId === careerClTeam?.id));
                if (matchInBracket) {
                  const isVuelta = (roundIdx === 7 || roundIdx === 9 || roundIdx === 11);
                  const isH = isVuelta ? matchInBracket.aId === careerClTeam?.id : matchInBracket.hId === careerClTeam?.id;
                  const rId = isH ? matchInBracket.aId : matchInBracket.hId;
                  isHome = isH;
                  clRival = clTeams.find((t: any) => t.id === rId) || { name: 'Rival Europeo', color1: '#1e3a8a', color2: '#3b82f6' };
                }
              }

              if (!clRival) {
                isProbable = true;
                clRival = { name: 'Por Determinar (según cuadro)', color1: '#1e3a8a', color2: '#3b82f6' };
              }
            }
          }
        }

        let clTieNote: string | null = null;
        let clTieQualified: boolean | null = null;
        if (isPlayed && roundIdx >= 6 && careerClTeam) {
          const koPhase = roundIdx <= 7 ? 'Octavos' : roundIdx <= 9 ? 'Cuartos' : roundIdx <= 11 ? 'Semis' : 'Final';
          const isVueltaSlot = roundIdx === 7 || roundIdx === 9 || roundIdx === 11;
          const rawSlot = clComp?.bracket?.[koPhase];
          const slotArr = Array.isArray(rawSlot) ? rawSlot : (rawSlot ? [rawSlot] : []);
          const bm = slotArr.find((m: any) => m && (m.hId === careerClTeam.id || m.aId === careerClTeam.id));
          if (bm && koPhase !== 'Final' && isVueltaSlot && bm.sh2 !== null && bm.sh2 !== undefined) {
            const myTot = bm.hId === careerClTeam.id ? (bm.sh || 0) + (bm.sh2 || 0) : (bm.sa || 0) + (bm.sa2 || 0);
            const rTot = bm.hId === careerClTeam.id ? (bm.sa || 0) + (bm.sa2 || 0) : (bm.sh || 0) + (bm.sh2 || 0);
            const hasPen = bm.penH !== null && bm.penH !== undefined && bm.penA !== null && bm.penA !== undefined;
            const myPen = hasPen ? (bm.hId === careerClTeam.id ? bm.penH : bm.penA) : null;
            const rPen = hasPen ? (bm.hId === careerClTeam.id ? bm.penA : bm.penH) : null;
            clTieQualified = myTot !== rTot ? myTot > rTot : (hasPen ? myPen > rPen : null);
            clTieNote = `Glob. ${myTot}-${rTot}${hasPen ? ` (${myPen}-${rPen} pen.)` : ''}${clTieQualified === true ? ' · Pasa' : clTieQualified === false ? ' · Elim.' : ''}`;
          } else if (bm && koPhase === 'Final' && bm.penH !== null && bm.penH !== undefined && bm.penA !== null && bm.penA !== undefined) {
            const myPen = bm.hId === careerClTeam.id ? bm.penH : bm.penA;
            const rPen = bm.hId === careerClTeam.id ? bm.penA : bm.penH;
            clTieQualified = myPen > rPen;
            clTieNote = `Pen. ${myPen}-${rPen} · ${clTieQualified ? 'Campeón' : 'Subcamp.'}`;
          }
        }

        allWeeksList.push({
          weekNum: w,
          type: 'match',
          isSpecial: false,
          isChampions: true,
          clPhaseLabel: clScheduled.label,
          shortLabel: clScheduled.shortLabel,
          matchday: `UCL-${roundIdx + 1}`,
          isHome,
          rival: clRival || { name: 'Rival Champions', color1: '#1e3a8a', color2: '#3b82f6' },
          played: isPlayed,
          isEliminated,
          isProbable,
          eliminatedPhase: clEliminatedPhase,
          result,
          scoreText,
          tieNote: clTieNote,
          tieQualified: clTieQualified,
          repEarned: isPlayed ? (result === 'W' ? 0.8 : result === 'D' ? 0.3 : -0.1) : null,
          peEarned: isPlayed ? (result === 'W' ? 3 : result === 'D' ? 2 : 0) : null
        });
      }

      // Si coincide con semana continental de UEFA Europa League
      const uelScheduled = scheduledUelWeeks.find(u => u.defaultWeek === w);
      if (uelScheduled && isUserInUel) {
        const roundIdx = uelScheduled.uelRoundIdx;
        const playedMatch = userUelHistoryMatches[roundIdx] || uelLogList[roundIdx];
        let isPlayed = false;
        let result = null;
        let scoreText = null;
        let uelRival: any = null;
        let isHome = roundIdx % 2 === 0;
        let isProbable = false;
        let isEliminated = false;

        if (playedMatch) {
          isPlayed = true;
          result = playedMatch.result;
          scoreText = `${playedMatch.myScore ?? playedMatch.gf} - ${playedMatch.rivalScore ?? playedMatch.ga}`;
          isHome = playedMatch.isHome !== undefined ? playedMatch.isHome : isHome;
          uelRival = playedMatch.rivalTeam || (uelTeams.find((t: any) => t.name === playedMatch.rival)) || { name: 'Rival UEL', color1: '#d97706', color2: '#ea580c' };
        } else if (uelScheduled.phaseName === 'swiss' && Array.isArray(uelComp?.swissSchedule?.[roundIdx]) && careerUelTeam) {
          const swMatch = uelComp.swissSchedule[roundIdx].find((m: any) => m && (String(m.homeId) === String(careerUelTeam.id) || String(m.awayId) === String(careerUelTeam.id)));
          if (swMatch) {
            isHome = String(swMatch.homeId) === String(careerUelTeam.id);
            const rId = isHome ? swMatch.awayId : swMatch.homeId;
            uelRival = uelTeams.find((t: any) => String(t.id) === String(rId)) || { name: 'Rival Europa League', color1: '#d97706', color2: '#ea580c' };
          } else {
            isProbable = true;
            uelRival = { name: 'Por Determinar (Fase Liga)', color1: '#d97706', color2: '#ea580c' };
          }
        } else if (uelComp?.bracket && careerUelTeam) {
          const bracketMatches = Array.isArray(uelComp.bracket[uelScheduled.phaseName])
            ? uelComp.bracket[uelScheduled.phaseName]
            : [uelComp.bracket[uelScheduled.phaseName]].filter(Boolean);
          const matchInBracket = bracketMatches.find((m: any) => m && (m.hId === careerUelTeam.id || m.aId === careerUelTeam.id));
          if (matchInBracket) {
            const isH = uelScheduled.isVuelta ? matchInBracket.aId === careerUelTeam.id : matchInBracket.hId === careerUelTeam.id;
            const rId = isH ? matchInBracket.aId : matchInBracket.hId;
            isHome = isH;
            uelRival = uelTeams.find((t: any) => t.id === rId) || { name: 'Rival Europa League', color1: '#d97706', color2: '#ea580c' };
          } else if (uelInfo?.eliminated && !uelInfo?.hasByeThisRound) {
            isEliminated = true;
          } else {
            isProbable = true;
            uelRival = { name: 'Por Determinar (según cuadro)', color1: '#d97706', color2: '#ea580c' };
          }
        } else {
          isProbable = true;
          uelRival = { name: 'Por Determinar (según cuadro)', color1: '#d97706', color2: '#ea580c' };
        }

        let uelTieNote: string | null = null;
        let uelTieQualified: boolean | null = null;
        if (isPlayed && careerUelTeam && uelComp?.bracket?.[uelScheduled.phaseName]) {
          const rawSlot = uelComp.bracket[uelScheduled.phaseName];
          const slotArr = Array.isArray(rawSlot) ? rawSlot : [rawSlot].filter(Boolean);
          const bm = slotArr.find((m: any) => m && (m.hId === careerUelTeam.id || m.aId === careerUelTeam.id));
          if (bm && uelScheduled.phaseName !== 'Final' && uelScheduled.isVuelta && bm.sh2 !== null && bm.sh2 !== undefined) {
            const myTot = bm.hId === careerUelTeam.id ? (bm.sh || 0) + (bm.sh2 || 0) : (bm.sa || 0) + (bm.sa2 || 0);
            const rTot = bm.hId === careerUelTeam.id ? (bm.sa || 0) + (bm.sa2 || 0) : (bm.sh || 0) + (bm.sh2 || 0);
            const hasPen = bm.penH !== null && bm.penH !== undefined && bm.penA !== null && bm.penA !== undefined;
            const myPen = hasPen ? (bm.hId === careerUelTeam.id ? bm.penH : bm.penA) : null;
            const rPen = hasPen ? (bm.hId === careerUelTeam.id ? bm.penA : bm.penH) : null;
            uelTieQualified = myTot !== rTot ? myTot > rTot : (hasPen ? myPen > rPen : null);
            uelTieNote = `Glob. ${myTot}-${rTot}${hasPen ? ` (${myPen}-${rPen} pen.)` : ''}${uelTieQualified === true ? ' · Pasa' : uelTieQualified === false ? ' · Elim.' : ''}`;
          } else if (bm && uelScheduled.phaseName === 'Final' && bm.penH !== null && bm.penH !== undefined && bm.penA !== null && bm.penA !== undefined) {
            const myPen = bm.hId === careerUelTeam.id ? bm.penH : bm.penA;
            const rPen = bm.hId === careerUelTeam.id ? bm.penA : bm.penH;
            uelTieQualified = myPen > rPen;
            uelTieNote = `Pen. ${myPen}-${rPen} · ${uelTieQualified ? 'Campeón' : 'Subcamp.'}`;
          }
        }

        allWeeksList.push({
          weekNum: w,
          type: 'match',
          isSpecial: false,
          isChampions: false,
          isEuropaLeague: true,
          clPhaseLabel: uelScheduled.label,
          shortLabel: uelScheduled.shortLabel,
          matchday: `UEL-${roundIdx + 1}`,
          isHome,
          rival: uelRival || { name: 'Rival Europa League', color1: '#d97706', color2: '#ea580c' },
          played: isPlayed,
          isEliminated,
          isProbable,
          eliminatedPhase: uelInfo?.phaseLabel || null,
          result,
          scoreText,
          tieNote: uelTieNote,
          tieQualified: uelTieQualified,
          repEarned: isPlayed ? (result === 'W' ? 0.6 : result === 'D' ? 0.2 : -0.1) : null,
          peEarned: isPlayed ? (result === 'W' ? 2 : result === 'D' ? 1 : 0) : null
        });
      }

      // Si coincide con semana continental de UEFA Conference League
      const ueclScheduled = scheduledUeclWeeks.find(u => u.defaultWeek === w);
      if (ueclScheduled && isUserInUecl) {
        const roundIdx = ueclScheduled.ueclRoundIdx;
        const playedMatch = userUeclHistoryMatches[roundIdx] || ueclLogList[roundIdx];
        let isPlayed = false;
        let result = null;
        let scoreText = null;
        let ueclRival: any = null;
        let isHome = roundIdx % 2 === 0;
        let isProbable = false;
        let isEliminated = false;

        if (playedMatch) {
          isPlayed = true;
          result = playedMatch.result;
          scoreText = `${playedMatch.myScore ?? playedMatch.gf} - ${playedMatch.rivalScore ?? playedMatch.ga}`;
          isHome = playedMatch.isHome !== undefined ? playedMatch.isHome : isHome;
          ueclRival = playedMatch.rivalTeam || (ueclTeams.find((t: any) => t.name === playedMatch.rival)) || { name: 'Rival UECL', color1: '#059669', color2: '#10b981' };
        } else if (ueclScheduled.phaseName === 'swiss' && Array.isArray(ueclComp?.swissSchedule?.[roundIdx]) && careerUeclTeam) {
          const swMatch = ueclComp.swissSchedule[roundIdx].find((m: any) => m && (String(m.homeId) === String(careerUeclTeam.id) || String(m.awayId) === String(careerUeclTeam.id)));
          if (swMatch) {
            isHome = String(swMatch.homeId) === String(careerUeclTeam.id);
            const rId = isHome ? swMatch.awayId : swMatch.homeId;
            ueclRival = ueclTeams.find((t: any) => String(t.id) === String(rId)) || { name: 'Rival Conference League', color1: '#059669', color2: '#10b981' };
          } else {
            isProbable = true;
            ueclRival = { name: 'Por Determinar (Fase Liga)', color1: '#059669', color2: '#10b981' };
          }
        } else if (ueclComp?.bracket && careerUeclTeam && ueclScheduled.phaseName !== 'swiss') {
          const bracketMatches = Array.isArray(ueclComp.bracket[ueclScheduled.phaseName])
            ? ueclComp.bracket[ueclScheduled.phaseName]
            : [ueclComp.bracket[ueclScheduled.phaseName]].filter(Boolean);
          const matchInBracket = bracketMatches.find((m: any) => m && (m.hId === careerUeclTeam.id || m.aId === careerUeclTeam.id));
          if (matchInBracket) {
            const isH = ueclScheduled.isVuelta ? matchInBracket.aId === careerUeclTeam.id : matchInBracket.hId === careerUeclTeam.id;
            const rId = isH ? matchInBracket.aId : matchInBracket.hId;
            isHome = isH;
            ueclRival = ueclTeams.find((t: any) => t.id === rId) || { name: 'Rival Conference League', color1: '#059669', color2: '#10b981' };
          } else if (ueclInfo?.eliminated && !ueclInfo?.hasByeThisRound) {
            isEliminated = true;
          } else {
            isProbable = true;
            ueclRival = { name: 'Por Determinar (según cuadro)', color1: '#059669', color2: '#10b981' };
          }
        } else if (ueclInfo?.eliminated && !ueclInfo?.hasByeThisRound) {
          isEliminated = true;
        } else {
          isProbable = true;
          ueclRival = { name: 'Por Determinar (según cuadro)', color1: '#059669', color2: '#10b981' };
        }

        let ueclTieNote: string | null = null;
        let ueclTieQualified: boolean | null = null;
        if (isPlayed && careerUeclTeam && ueclScheduled.phaseName !== 'swiss' && ueclComp?.bracket?.[ueclScheduled.phaseName]) {
          const rawSlot = ueclComp.bracket[ueclScheduled.phaseName];
          const slotArr = Array.isArray(rawSlot) ? rawSlot : [rawSlot].filter(Boolean);
          const bm = slotArr.find((m: any) => m && (m.hId === careerUeclTeam.id || m.aId === careerUeclTeam.id));
          if (bm && ueclScheduled.phaseName !== 'Final' && ueclScheduled.isVuelta && bm.sh2 !== null && bm.sh2 !== undefined) {
            const myTot = bm.hId === careerUeclTeam.id ? (bm.sh || 0) + (bm.sh2 || 0) : (bm.sa || 0) + (bm.sa2 || 0);
            const rTot = bm.hId === careerUeclTeam.id ? (bm.sa || 0) + (bm.sa2 || 0) : (bm.sh || 0) + (bm.sh2 || 0);
            const hasPen = bm.penH !== null && bm.penH !== undefined && bm.penA !== null && bm.penA !== undefined;
            const myPen = hasPen ? (bm.hId === careerUeclTeam.id ? bm.penH : bm.penA) : null;
            const rPen = hasPen ? (bm.hId === careerUeclTeam.id ? bm.penA : bm.penH) : null;
            ueclTieQualified = myTot !== rTot ? myTot > rTot : (hasPen ? myPen > rPen : null);
            ueclTieNote = `Glob. ${myTot}-${rTot}${hasPen ? ` (${myPen}-${rPen} pen.)` : ''}${ueclTieQualified === true ? ' · Pasa' : ueclTieQualified === false ? ' · Elim.' : ''}`;
          } else if (bm && ueclScheduled.phaseName === 'Final' && bm.penH !== null && bm.penH !== undefined && bm.penA !== null && bm.penA !== undefined) {
            const myPen = bm.hId === careerUeclTeam.id ? bm.penH : bm.penA;
            const rPen = bm.hId === careerUeclTeam.id ? bm.penA : bm.penH;
            ueclTieQualified = myPen > rPen;
            ueclTieNote = `Pen. ${myPen}-${rPen} · ${ueclTieQualified ? 'Campeón' : 'Subcamp.'}`;
          }
        }

        allWeeksList.push({
          weekNum: w,
          type: 'match',
          isSpecial: false,
          isChampions: false,
          isEuropaLeague: false,
          isConferenceLeague: true,
          isUecl: true,
          clPhaseLabel: ueclScheduled.label,
          shortLabel: ueclScheduled.shortLabel,
          matchday: `UECL-${roundIdx + 1}`,
          isHome,
          rival: ueclRival || { name: 'Rival Conference League', color1: '#059669', color2: '#10b981' },
          played: isPlayed,
          isEliminated,
          isProbable,
          eliminatedPhase: ueclInfo?.phaseLabel || null,
          result,
          scoreText,
          tieNote: ueclTieNote,
          tieQualified: ueclTieQualified,
          repEarned: isPlayed ? (result === 'W' ? 0.5 : result === 'D' ? 0.2 : -0.1) : null,
          peEarned: isPlayed ? (result === 'W' ? 2 : result === 'D' ? 1 : 0) : null
        });
      }

      // Si coincide con semana de Copa Nacional (NC1..NC8)
      const ncMatchWeeks = getNationalCupMatchWeeks(ncId);
      const ncPhasesForCup = getNationalCupActivePhases(ncId);
      const ncRoundIdx = ncMatchWeeks.indexOf(w);
      if (ncRoundIdx !== -1 && ncComp && !ncInfo?.notQualified) {
        const ncPhaseName = ncPhasesForCup[ncRoundIdx] || 'PrimeraRonda';
        const ncBracket = ncComp.bracket || {};
        const myNcTeam = ncInfo?.teamMember || (team?.name ? ncTeams.find((t: any) => t.name === team.name) : null);
        const prelimByeIds: number[] = Array.isArray(ncBracket.rondaPreliminarByeIds) ? ncBracket.rondaPreliminarByeIds : [];
        const byeIds: number[] = Array.isArray(ncBracket.byeTeamIds) ? ncBracket.byeTeamIds : [];
        const octavosByeIds: number[] = Array.isArray(ncBracket.octavosByeTeamIds) ? ncBracket.octavosByeTeamIds : [];
        const isByeRound = Boolean(myNcTeam && (
          (ncPhaseName === 'RondaPreliminar' && (prelimByeIds.includes(myNcTeam.id) || byeIds.includes(myNcTeam.id) || octavosByeIds.includes(myNcTeam.id))) ||
          (ncPhaseName === 'PrimeraRonda' && (byeIds.includes(myNcTeam.id) || octavosByeIds.includes(myNcTeam.id))) ||
          (ncPhaseName === 'Dieciseisavos' && octavosByeIds.includes(myNcTeam.id))
        ));
        const playedNcMatch = ncLogList.find((nl: any) =>
          nl.phase === ncPhaseName || (nl.matchday && String(nl.matchday).includes(ncPhaseLabel(ncPhaseName)))
        );
        const bracketList = Array.isArray(ncBracket[ncPhaseName])
          ? ncBracket[ncPhaseName]
          : (ncBracket[ncPhaseName] ? [ncBracket[ncPhaseName]] : []);
        const bracketMatch = myNcTeam
          ? bracketList.find((m: any) => m && (m.hId === myNcTeam.id || m.aId === myNcTeam.id))
          : null;

        let isPlayed = false;
        let isEliminated = false;
        let isProbable = false;
        let ncIsHome = true;
        let ncRival: any = { name: 'Por Determinar (según cuadro)', color1: '#0f766e', color2: '#14b8a6' };
        let ncResult: string | null = null;
        let ncScoreText: string | null = null;

        if (isByeRound) {
          ncRival = { name: `Exento (${ncPhaseLabel(ncPhaseName)})`, color1: '#0f766e', color2: '#14b8a6' };
        } else if (playedNcMatch) {
          isPlayed = true;
          ncResult = playedNcMatch.result;
          ncScoreText = `${playedNcMatch.gf ?? playedNcMatch.scoreH ?? 0} - ${playedNcMatch.ga ?? playedNcMatch.scoreA ?? 0}`;
          ncIsHome = playedNcMatch.isHome !== undefined ? playedNcMatch.isHome : true;
          ncRival = ncTeams.find((t: any) => t.name === playedNcMatch.rival) || {
            name: playedNcMatch.rival || 'Rival Copa Nacional',
            color1: '#0f766e',
            color2: '#14b8a6'
          };
        } else if (bracketMatch && myNcTeam) {
          ncIsHome = bracketMatch.hId === myNcTeam.id;
          const rId = ncIsHome ? bracketMatch.aId : bracketMatch.hId;
          ncRival = ncTeams.find((t: any) => t.id === rId) || {
            name: 'Rival Copa Nacional',
            color1: '#0f766e',
            color2: '#14b8a6'
          };
          if (bracketMatch.sh !== null && bracketMatch.sh !== undefined && bracketMatch.sa !== null && bracketMatch.sa !== undefined) {
            isPlayed = true;
            const myS = ncIsHome ? bracketMatch.sh : bracketMatch.sa;
            const rS = ncIsHome ? bracketMatch.sa : bracketMatch.sh;
            ncScoreText = `${myS} - ${rS}`;
            ncResult = myS > rS ? 'W' : myS < rS ? 'L' : 'D';
          }
        } else if (ncInfo?.eliminated) {
          isEliminated = true;
        } else {
          isProbable = true;
        }

        let ncTieNote: string | null = null;
        let ncTieQualified: boolean | null = null;
        if (isPlayed) {
          const hasBMatchPen = bracketMatch && myNcTeam && bracketMatch.penH !== null && bracketMatch.penH !== undefined && bracketMatch.penA !== null && bracketMatch.penA !== undefined;
          const hasLogPen = playedNcMatch && playedNcMatch.penH !== null && playedNcMatch.penH !== undefined && playedNcMatch.penA !== null && playedNcMatch.penA !== undefined;
          if (hasBMatchPen) {
            const myPen = bracketMatch.hId === myNcTeam.id ? bracketMatch.penH : bracketMatch.penA;
            const rPen = bracketMatch.hId === myNcTeam.id ? bracketMatch.penA : bracketMatch.penH;
            ncTieQualified = myPen > rPen;
            ncTieNote = `Pen. ${myPen}-${rPen} · ${ncPhaseName === 'Final' ? (ncTieQualified ? 'Campeón' : 'Subcamp.') : (ncTieQualified ? 'Pasa' : 'Elim.')}`;
          } else if (hasLogPen) {
            const myPen = ncIsHome ? playedNcMatch.penH : playedNcMatch.penA;
            const rPen = ncIsHome ? playedNcMatch.penA : playedNcMatch.penH;
            ncTieQualified = myPen > rPen;
            ncTieNote = `Pen. ${myPen}-${rPen} · ${ncPhaseName === 'Final' ? (ncTieQualified ? 'Campeón' : 'Subcamp.') : (ncTieQualified ? 'Pasa' : 'Elim.')}`;
          }
        }

        allWeeksList.push({
          weekNum: w,
          type: 'match',
          isSpecial: false,
          isChampions: false,
          isEuropaLeague: false,
          isNationalCup: true,
          isNcBye: isByeRound,
          clPhaseLabel: ncPhaseLabel(ncPhaseName),
          shortLabel: `${ncComp.shortName || 'Copa'} · ${ncPhaseLabel(ncPhaseName)}`,
          matchday: `NC-${ncRoundIdx + 1}`,
          isHome: ncIsHome,
          rival: ncRival,
          played: isPlayed,
          isEliminated,
          isProbable,
          eliminatedPhase: ncInfo?.eliminatedPhase || null,
          result: ncResult,
          scoreText: ncScoreText,
          tieNote: ncTieNote,
          tieQualified: ncTieQualified,
          repEarned: playedNcMatch ? playedNcMatch.rep : null,
          peEarned: playedNcMatch ? playedNcMatch.pe : null
        });
      }
    }

    const monthsResult: any[] = [];
    let currentWeekIdx = 0;
    for (let m = 0; m < monthNames.length; m++) {
      const isLast = m === monthNames.length - 1;
      const weeksForThisMonth = isLast ? Math.max(1, allWeeksList.length - currentWeekIdx) : Math.ceil(allWeeksList.length / monthNames.length);
      const monthWeeks = allWeeksList.slice(currentWeekIdx, currentWeekIdx + weeksForThisMonth);
      currentWeekIdx += weeksForThisMonth;
      if (monthWeeks.length > 0) {
        monthsResult.push({
          monthName: monthNames[m],
          items: monthWeeks
        });
      }
    }

    return monthsResult;
  }, [isNationalCareer, wcComp, wcBracketData, schedule, comp, clComp, uelComp, ueclComp, ncComp, ncInfo, career, career.div, career.teamId, career.seasonLog, totalRoundsCount, isClQualified, isUelQualified, isUeclQualified, uelInfo, ueclInfo, team]);

  useEffect(() => {
    if (isNationalCareer && ['LIGA', 'COPA', 'CHAMPIONS', 'EUROPA', 'CONFERENCE'].includes(calendarFilter)) {
      setCalendarFilter('TODOS');
    } else if (!isNationalCareer && ['GRUPOS', 'ELIMINATORIAS'].includes(calendarFilter)) {
      setCalendarFilter('TODOS');
    }
  }, [isNationalCareer, calendarFilter]);

  const filteredCalendarMonths = useMemo(() => {
    return calendarMonths
      .map(month => ({
        ...month,
        filteredItems: month.items.filter((item: any) => {
          if (calendarFilter === 'TODOS') return true;
          if (item.isSpecial) return false;
          if (calendarFilter === 'GRUPOS') return item.isWorldCup && item.wcCategory === 'GRUPOS';
          if (calendarFilter === 'ELIMINATORIAS') return item.isWorldCup && item.wcCategory === 'ELIMINATORIAS';
          if (calendarFilter === 'LIGA') return !item.isChampions && !item.isEuropaLeague && !item.isConferenceLeague && !item.isUecl && !item.isNationalCup && !item.isWorldCup;
          if (calendarFilter === 'COPA') return Boolean(item.isNationalCup);
          if (calendarFilter === 'CHAMPIONS') return item.isChampions;
          if (calendarFilter === 'EUROPA') return item.isEuropaLeague;
          if (calendarFilter === 'CONFERENCE') return Boolean(item.isConferenceLeague || item.isUecl);
          if (calendarFilter === 'VICTORIA') return item.result === 'W';
          if (calendarFilter === 'EMPATE') return item.result === 'D';
          if (calendarFilter === 'DERROTA') return item.result === 'L';
          if (calendarFilter === 'PENDIENTE') return !item.played && !item.isEliminated && !item.isNcBye;
          return true;
        })
      }))
      .filter(m => m.filteredItems.length > 0);
  }, [calendarMonths, calendarFilter]);

  const calendarAnchor = useMemo(() => {
    const flatItems = filteredCalendarMonths.flatMap(m => m.filteredItems);
    return findCareerCalendarAnchor(flatItems, careerCurrentWeek, calendarFilter);
  }, [filteredCalendarMonths, careerCurrentWeek, calendarFilter]);

  const scrollCalendarToKey = (key: string | null) => {
    const container = calendarScrollRef.current;
    if (!container || !key) return;
    const targetEl = calendarItemRefs.current[key];
    if (!targetEl) return;
    const containerRect = container.getBoundingClientRect();
    const targetRect = targetEl.getBoundingClientRect();
    const nextTop = Math.max(0, container.scrollTop + (targetRect.top - containerRect.top) - 10);
    container.scrollTop = nextTop;
  };

  useEffect(() => {
    if (tab !== 'competitions' || compSubTab !== 'calendar') return;
    const raf = window.requestAnimationFrame(() => {
      scrollCalendarToKey(calendarAnchor.anchorKey);
    });
    const timer = window.setTimeout(() => {
      scrollCalendarToKey(calendarAnchor.anchorKey);
    }, 60);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [tab, compSubTab, calendarFilter, calendarAnchor.anchorKey]);

  const handleApplyToJob = (v: any) => {
    if (onSubmitApplication) {
      onSubmitApplication(v);
    }
    setSubmissionModal({
      teamName: v.teamName,
      compName: v.compName,
      div: v.div,
      tier: v.tier,
      color1: v.color1,
      color2: v.color2,
      isFlag: v.isFlag,
      standingStatus: v.standingStatus,
      requiredObjective: v.requiredObjective
    });
  };

  const isClActiveForMe = Boolean(isClQualified && !clTournamentFinished && clInfo?.alive);
  const isUelActiveForMe = Boolean(isUelQualified && !uelFinished && uelInfo?.alive);
  const isUeclActiveForMe = Boolean(isUeclQualified && !ueclFinished && ueclInfo?.alive);
  const isNcActiveForMe = !isNationalCareer && !ncFinished && Boolean(ncInfo?.alive);
  const hasPendingEuropeanMatches = isClActiveForMe || isUelActiveForMe || isUeclActiveForMe;
  const careerGameMode = seasonState?.gameMode === 'worldcup' ? 'worldcup' : 'technical';
  const isGlobalSeasonOver = isGlobalSeasonComplete({
    currentWeek: careerCurrentWeek,
    comps: allComps || { C1: clComp, C3: uelComp, C4: ueclComp },
    allLeaguesFinished,
    careerWorldCupEliminated: isWcEliminated,
    gameMode: careerGameMode
  });
  const pendingContract = career?.pendingNextSeasonContract || null;
  const isDetachedClub = isDetachedFromCurrentClub(career);
  const effectiveContractSigned = Boolean(contractSigned || pendingContract);
  const getOfferTiming = (offer: any) => resolveContractTakeoverTiming({
    offer,
    targetComp: allComps?.[offer?.compId],
    currentSeason: season || 1,
    currentWeek: careerCurrentWeek,
    allLeaguesFinished: Boolean(allLeaguesFinished),
    hasActiveCareerReview: false,
    careerFired: Boolean(career?.fired),
    gameMode: careerGameMode
  });
  const mainViewMode = resolveCareerMainViewMode({
    fired: Boolean(career.fired),
    detachedFromCurrentClub: isDetachedClub,
    divisionFinished,
    isPreseasonWeek,
    totalPendingMatchesThisWeek,
    isGlobalSeasonOver
  });

  useEffect(() => {
    if (!divisionFinished) {
      setShowEndSeasonModal(false);
    }
  }, [divisionFinished]);

  // El aviso modal de fin de temporada solo aparece cuando la temporada global (ligas + finales europeas) concluye
  // o cuando una selección nacional queda eliminada del Mundial
  useEffect(() => {
    if (career?.pendingDismissalModal || career?.pendingUltimatumModal) return;
    if (canAutoOpenCareerEndSeasonModals({
      careerActive: Boolean(career?.active),
      careerDivisionFinished: divisionFinished,
      allLeaguesFinished,
      currentWeek: careerCurrentWeek,
      hasPendingUserEuropeanMatches: hasPendingEuropeanMatches || isNcActiveForMe,
      comps: allComps || { C1: clComp, C3: uelComp, C4: ueclComp },
      reviewDone,
      contractSigned: effectiveContractSigned,
      careerWorldCupEliminated: isWcEliminated,
      gameMode: careerGameMode
    })) {
      setShowEndSeasonModal(true);
    }
  }, [career?.active, career?.pendingDismissalModal, career?.pendingUltimatumModal, divisionFinished, allLeaguesFinished, careerCurrentWeek, hasPendingEuropeanMatches, isNcActiveForMe, allComps, clComp, uelComp, ueclComp, reviewDone, effectiveContractSigned, isWcEliminated, careerGameMode]);

  const leagueOnlyLog = useMemo(() => log.filter((l: any) => !l.isChampions && !l.isEuropaLeague && !l.isUel && !l.isConferenceLeague && !l.isUecl && !l.isNationalCup && !l.isNc && !l.isWorldCup), [log]);
  const wcOnlyLog = useMemo(() => log.filter((l: any) => l.isWorldCup), [log]);
  const wcModalStats = useMemo(
    () => (isNationalCareer && team ? computeWorldCupTeamMatchStats({ team, wcComp, seasonLog: log }) : null),
    [isNationalCareer, team, wcComp, log]
  );
  const leagueWins = team?.w ?? (isNationalCareer ? wcOnlyLog : leagueOnlyLog).filter(l => l.result === 'W').length;
  const leagueDraws = team?.d ?? (isNationalCareer ? wcOnlyLog : leagueOnlyLog).filter(l => l.result === 'D').length;
  const leaguePlayed = isNationalCareer ? (team?.p ?? wcOnlyLog.length) : (team?.p ?? leagueOnlyLog.length);
  const hasLeagueStarted = leaguePlayed > 0;

  const boardState = useMemo(() => resolveCareerBoardState({
    career,
    teams: standings,
    team,
    position,
    expected,
    reputation: career.reputation,
    pe: career.pe,
    seasonLog: log,
    played: leaguePlayed,
    totalRounds: Math.max(0, ((standings?.length || 20) - 1) * 2),
    season: seasonState?.season,
    clInfo: cl,
    uelInfo,
    ueclInfo,
    ncInfo,
    wcInfo,
    respectFrozenDismissal: true
  }), [career, standings, team, position, expected, log, leaguePlayed, seasonState?.season, cl, uelInfo, ueclInfo, ncInfo, wcInfo]);

  const objectives = boardState.objectives;
  const coreObjectives = boardState.coreObjectives;
  const coreMet = boardState.objectivesMet;
  const matchesManaged = boardState.matchesManaged;
  const boardConfidence = boardState.boardConfidence;
  const wcPhaseObjective = isNationalCareer ? objectives.find((o: any) => o.key === 'wc_phase') : null;
  const wcHeaderObjectiveNote = wcPhaseObjective
    ? `${wcPhaseObjective.label}${wcPhaseObjective.targetValue ? ` · Meta: ${wcPhaseObjective.targetValue}` : ''}`
    : (tier >= 4 ? 'Meta: Campeón del Mundo' : tier === 3 ? 'Meta: Semifinales' : tier === 2 ? 'Meta: Octavos de Final' : 'Meta: Competir en Grupos');

  const news: CareerNewsItem[] = useMemo(
    () => buildCareerNews({
      managerName: career.manager,
      team,
      comp,
      standings,
      position,
      expected,
      rival,
      isHome,
      career,
      seasonState,
      clInfo,
      clComp,
      uelInfo,
      uelComp,
      ueclInfo,
      ueclComp,
      divisionFinished,
      isPreseasonWeek,
      leaguePlayed,
      activeInjury,
      allComps,
      wcInfo,
      wcComp,
      isWorldCup: isNationalCareer,
      boardConfidence
    }),
    [career, team, comp, standings, position, expected, rival, isHome, seasonState, clInfo, clComp, uelInfo, uelComp, ueclInfo, ueclComp, divisionFinished, isPreseasonWeek, leaguePlayed, activeInjury, allComps, wcInfo, wcComp, isNationalCareer, boardConfidence]
  );

  const otherLeagueEvents = useMemo(
    () => extractWeeklyKeyEvents(allComps, {
      excludeCompId: isNationalCareer ? undefined : comp?.id,
      maxPerLeague: 2,
      limit: 24
    }),
    [allComps, isNationalCareer, comp?.id]
  );

  const inlineNews: CareerNewsItem[] = useMemo(() => {
    const local = news.filter(n => n.section !== 'EUROPA' || !n.leagueName);
    const euro = news.filter(n => n.section === 'EUROPA' && !!n.leagueName);
    if (euro.length === 0) return news.slice(0, 5);
    const picked = [...local.slice(0, 3), ...euro.slice(0, 2)];
    for (const item of news) {
      if (picked.length >= 5) break;
      if (!picked.some(p => p.id === item.id)) picked.push(item);
    }
    return picked;
  }, [news]);

  const spells = useMemo(() => careerSpells(career.seasonHistory || []), [career.seasonHistory]);

  // Diagnóstico de candidaturas rechazadas
  const badStreakCount = career.badStreak || 0;
  const hasTitles = (career.trophies?.leagues || 0) > 0 || (career.trophies?.nationalCups || 0) > 0 || (career.trophies?.champions || 0) > 0 || (career.trophies?.uel || 0) > 0 || (career.trophies?.promotions || 0) > 0;
  const rejectionDiagnostic = useMemo(() => {
    return getRejectionReason({
      requiredRep: 50,
      coachRep: career.reputation,
      badStreak: badStreakCount,
      hasRecentTitles: hasTitles,
      performanceScore: perf.score
    });
  }, [career.reputation, badStreakCount, hasTitles, perf.score]);

  // Calendario de partidos jugado vs pendiente
  const totalRounds = Math.max(0, ((standings?.length || 20) - 1) * 2);
  const compHistory = (career.div === 3 ? comp?.history3 : career.div === 2 ? comp?.history2 : comp?.history) || [];

  const maxLeagueRounds = useMemo(() => {
    if (!allComps) return 38;
    const rounds = Object.values(allComps)
      .filter((c: any) => c && c.type === 'league')
      .map((c: any) => {
        const r1 = Array.isArray(c.teams) && c.teams.length >= 2 ? (c.teams.length - 1) * 2 : 0;
        const r2 = Array.isArray(c.teams2) && c.teams2.length >= 2 ? (c.teams2.length - 1) * 2 : 0;
        const r3 = Array.isArray(c.teams3) && c.teams3.length >= 2 ? (c.teams3.length - 1) * 2 : 0;
        return Math.max(r1, r2, r3);
      });
    return rounds.length > 0 ? Math.max(...rounds) : 38;
  }, [allComps]);

  const currentGlobalMd = seasonState?.globalMatchday || 1;
  const remainingGlobalMatchdays = Math.max(0, maxLeagueRounds - currentGlobalMd + 1);

  return (
    <div className='h-full min-h-0 flex flex-col px-2 sm:px-4 py-1.5 shortland:py-1 gap-1.5 shortland:gap-1 overflow-hidden'>
      <header className='flex items-center justify-between gap-1.5 sm:gap-2 px-2 sm:px-2.5 py-1.5 shortland:py-1 cn-stadium-panel rounded-lg shrink-0'>
        <div className='flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 overflow-hidden'>
          <button data-sfx='back' onClick={onBack} aria-label='Volver al hub' className='p-1.5 bg-[#082012]/60 hover:bg-[#0d311c]/80 rounded-md active:scale-95 transition-transform border border-emerald-400/25 text-slate-200 hover:text-amber-200 shrink-0'><ChevronLeft size={15} /></button>
          <div className='min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-2 overflow-hidden'>
            <div className='flex items-center gap-x-1.5 gap-y-0.5 flex-wrap min-w-0'>
              <FmManagerIcon size={14} className='text-amber-300 shrink-0' />
              <h1 className='text-[12.5px] sm:text-base font-black uppercase italic tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-amber-100 to-amber-300 drop-shadow-md leading-tight whitespace-nowrap'>Carrera DT</h1>
              <span className='text-[8.5px] sm:text-[9px] font-black uppercase px-1.5 py-0.5 rounded-sm bg-amber-500/15 text-amber-300 border border-amber-500/30 whitespace-nowrap shrink-0 tabular-nums leading-none'>
                T.{season} · S.{displayCareerWeek}/42
              </span>
            </div>
            {editingName ? (
              <div className='flex items-center gap-1.5'>
                <input
                  type='text'
                  enterKeyHint='done'
                  autoComplete='off'
                  autoFocus
                  value={nameDraft}
                  maxLength={24}
                  onChange={e => setNameDraft(e.target.value)}
                  onKeyDown={e => {
                    if (isKeyboardCommitEvent(e)) {
                      e.preventDefault();
                      onRenameManager(nameDraft);
                      setEditingName(false);
                      dismissMobileKeyboard(e.currentTarget);
                    } else if (isKeyboardCancelEvent(e)) {
                      e.preventDefault();
                      setNameDraft(career.manager || '');
                      setEditingName(false);
                      dismissMobileKeyboard(e.currentTarget);
                    }
                  }}
                  className='bg-[#082012] border border-emerald-400/35 rounded-md px-2 py-0.5 text-[10px] font-bold text-white outline-none focus:border-amber-400'
                />
                <button
                  onClick={() => {
                    onRenameManager(nameDraft);
                    setEditingName(false);
                    dismissMobileKeyboard();
                  }}
                  className='p-1 rounded-md bg-[#0c321c] border border-emerald-400/45 text-emerald-300 active:scale-95 transition-all'
                >
                  <Check size={11} />
                </button>
                <button
                  onClick={() => { setNameDraft(career.manager || ''); setEditingName(false); }}
                  className='p-1 rounded-md bg-slate-800 text-slate-300 active:scale-95 transition-all'
                >
                  <X size={11} />
                </button>
              </div>
            ) : (
              <button
                onClick={() => { setNameDraft(career.manager || ''); setEditingName(true); }}
                className='flex items-center gap-1 text-[9px] sm:text-[9.5px] font-bold uppercase tracking-wider sm:tracking-widest text-slate-300 active:scale-95 transition-all min-w-0 max-w-full'
              >
                <span className='truncate'>{career.manager} · {band.label}</span>
                <Pencil size={10} className='text-sky-400 shrink-0' />
              </button>
            )}
          </div>
        </div>

        <div className='flex items-center gap-1.5 shrink-0'>
          <MusicTriggerButton compact />
          <button
            onClick={() => setShowCareerNewsModal(true)}
            className='px-2 py-1 rounded-md bg-gradient-to-tr from-rose-500/20 via-amber-500/20 to-sky-500/15 border border-amber-400/40 flex items-center gap-1 text-amber-200 hover:text-white shrink-0 shadow-md active:scale-95 transition-all text-[9.5px] font-black uppercase cursor-pointer'
            title='Abrir Prensa, Primicias y Crónicas'
          >
            <FmPressIcon size={14} className='text-amber-300' />
            <span className='hidden sm:inline'>Prensa</span>
            {news.length > 0 && (
              <span className='px-1 py-0.5 rounded-sm bg-amber-400 text-slate-950 text-[8.5px] font-black leading-none'>
                {news.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setShowLegendModal(true)}
            className='px-2 py-1 rounded-md bg-gradient-to-tr from-sky-500/20 to-amber-400/15 border border-sky-400/35 flex items-center gap-1 text-amber-300 shrink-0 shadow-md active:scale-95 transition-all text-[9.5px] font-black uppercase cursor-pointer'
            title='Ver Perfil e Historial de Leyenda'
          >
            <FmTrophyLaurelIcon size={15} className='text-amber-300' />
            <span className='hidden sm:inline'>Leyenda</span>
          </button>
        </div>
      </header>

      {/* CINTA HORIZONTAL DE RESULTADOS EN VIVO (VISIBLE EN VERTICAL Y HORIZONTAL) */}
      <div className='shrink-0'>
        <CareerLiveTicker
          items={careerTickerItems}
          careerMatchSignature={careerMatchSignature}
          variant='top-bar'
        />
      </div>

      {/* HUD COMPACTO MÓVIL (< lg): 2 FILAS ULTRA-LIMPIAS PARA QUE EL PARTIDO QUEPA SIN SCROLL */}
      <Panel className='lg:hidden shortland:hidden shrink-0 px-2 py-1.5 space-y-1'>
        <div className='flex items-center justify-between gap-1.5 min-w-0'>
          <div className='flex items-center gap-1.5 min-w-0 flex-1'>
            <Shield color1={team?.color1} color2={team?.color2} initial={team?.name} size='xs' isFlag={team?.isFlag} />
            <div className='min-w-0 flex-1'>
              <div className='flex items-baseline gap-1.5 flex-wrap leading-none'>
                <h2 className='text-xs font-black uppercase italic text-white leading-tight break-words'>{team?.name}</h2>
                <span className='text-[9.5px] font-bold text-slate-300 tabular-nums shrink-0'>
                  {team?.att}/{team?.opp}/{team?.def}
                  {hasMatchStatPenalty && (
                    <span className='text-rose-400 font-black ml-0.5'>
                      →{effectiveBase.att}/{effectiveBase.opp}/{effectiveBase.def}
                    </span>
                  )}
                </span>
              </div>
              <p className='text-[9px] font-semibold text-amber-300/90 leading-tight break-words'>
                {isNationalCareer ? `Mundial · Cl.${cls}` : `${comp?.name} · ${career.div || 1}ª Div`}
                <span className='text-slate-400'> · {seasonsLeft === 0 ? 'Últ. año' : `${seasonsLeft}t`}</span>
                {activeInjury && <span className='text-rose-300 font-bold ml-1'>· -1 {activeInjury.label}</span>}
              </p>
            </div>
          </div>

          <div className='flex items-center gap-1 shrink-0 tabular-nums'>
            <button
              type='button'
              onClick={() => setShowLegendModal(true)}
              title={`Reputación ${career.reputation}/100 · ${band.label}`}
              className='px-1.5 py-0.5 rounded-sm bg-black/40 border border-amber-400/30 text-center cursor-pointer active:scale-95'
            >
              <span className='block text-[7.5px] font-bold uppercase text-amber-300/90 leading-none'>Rep</span>
              <span className='block text-[10px] font-black text-white leading-tight'>{career.reputation}</span>
            </button>
            <button
              type='button'
              onClick={() => setTab('squad')}
              title='Puntos de entrenamiento'
              className='px-1.5 py-0.5 rounded-sm bg-black/40 border border-emerald-400/30 text-center cursor-pointer active:scale-95'
            >
              <span className='block text-[7.5px] font-bold uppercase text-emerald-300/90 leading-none'>PE</span>
              <span className='block text-[10px] font-black text-white leading-tight'>{maxed ? 'Max' : career.pe}</span>
            </button>
            <button
              type='button'
              onClick={() => setTab('competitions')}
              title={isNationalCareer ? 'Posición en grupo' : `Esperado: ${expected}º`}
              className='px-1.5 py-0.5 rounded-sm bg-black/40 border border-sky-400/30 text-center cursor-pointer active:scale-95'
            >
              <span className='block text-[7.5px] font-bold uppercase text-sky-300/90 leading-none'>{isNationalCareer ? 'Grp' : 'Pos'}</span>
              <span className='block text-[10px] font-black text-white leading-tight'>
                {isNationalCareer ? (position ? `${position}º` : '—') : (hasLeagueStarted && position ? `${position}º` : '—')}
              </span>
            </button>
          </div>
        </div>

        <div className='grid grid-cols-2 gap-1.5 items-center'>
          <button
            type='button'
            onClick={() => setTab('career')}
            title={moraleStatus.description}
            className='px-2 py-0.5 rounded-sm bg-black/35 border border-white/10 cursor-pointer flex items-center gap-1.5 min-w-0'
          >
            <img src={moraleArrow.src} alt={moraleArrow.label} className='w-3 h-3 rounded-full object-contain shrink-0 select-none' />
            <span className='text-[9px] font-bold text-slate-200 shrink-0'>Moral</span>
            <div className='flex-1 h-1 bg-white/10 rounded-full overflow-hidden min-w-[24px]'>
              <div
                className={`h-full rounded-full ${
                  moraleStatus.tier === 'euphoric' ? 'bg-amber-400'
                  : moraleStatus.tier === 'high' ? 'bg-emerald-400'
                  : moraleStatus.tier === 'tense' ? 'bg-orange-400'
                  : moraleStatus.tier === 'crisis' ? 'bg-rose-500'
                  : 'bg-sky-300'
                }`}
                style={{ width: `${Math.min(100, Math.max(4, moraleStatus.score))}%` }}
              />
            </div>
            <span className={`text-[9px] font-black tabular-nums shrink-0 ${
              moraleStatus.tier === 'euphoric' ? 'text-amber-300'
              : moraleStatus.tier === 'high' ? 'text-emerald-300'
              : moraleStatus.tier === 'tense' ? 'text-orange-300'
              : moraleStatus.tier === 'crisis' ? 'text-rose-300'
              : 'text-white'
            }`}>{moraleStatus.score}%</span>
          </button>

          <button
            type='button'
            onClick={() => setTab('squad')}
            title={fatigueStatus.description}
            className='px-2 py-0.5 rounded-sm bg-black/35 border border-white/10 cursor-pointer flex items-center gap-1.5 min-w-0'
          >
            <img src={fatigueArrow.src} alt={fatigueArrow.label} className='w-3 h-3 rounded-full object-contain shrink-0 select-none' />
            <span className='text-[9px] font-bold text-slate-200 shrink-0'>Fatiga</span>
            <div className='flex-1 h-1 bg-white/10 rounded-full overflow-hidden min-w-[24px]'>
              <div
                className={`h-full rounded-full ${
                  fatigueStatus.tier === 'critical' ? 'bg-rose-500'
                  : fatigueStatus.tier === 'loaded' ? 'bg-amber-400'
                  : fatigueStatus.tier === 'normal' ? 'bg-sky-400'
                  : 'bg-emerald-400'
                }`}
                style={{ width: `${Math.min(100, Math.max(4, fatigueStatus.score))}%` }}
              />
            </div>
            <span className={`text-[9px] font-black tabular-nums shrink-0 ${
              fatigueStatus.tier === 'critical' ? 'text-rose-300'
              : fatigueStatus.tier === 'loaded' ? 'text-amber-300'
              : fatigueStatus.tier === 'normal' ? 'text-sky-200'
              : 'text-emerald-300'
            }`}>{fatigueStatus.score}%</span>
          </button>
        </div>

        {divisionFinished && (
          <button
            onClick={() => setShowEndSeasonModal(true)}
            className={`w-full py-1 rounded-sm ${isNationalCareer ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/45' : 'bg-amber-500/20 text-amber-200 border border-amber-400/45'} text-[9.5px] font-black uppercase tracking-wider active:scale-95 transition-all cursor-pointer`}
          >
            {isNationalCareer ? (wcFinished ? 'Mundial Finalizado · Ver Resumen' : 'Mundial Concluido · Ver Resumen') : 'Liga Finalizada · Ver Resumen'}
          </button>
        )}
      </Panel>

      {/* HUD SUPERIOR HORIZONTAL COMPLETO (SOLO DESKTOP/TABLET ANCHA >= lg) */}
      <div className='hidden lg:grid lg:grid-cols-12 gap-1.5 shrink-0 shortland:hidden'>
        <Panel className='lg:col-span-8 p-2 sm:p-2.5'>
          <div className='flex flex-col sm:flex-row sm:items-center gap-2'>
            <div className='flex items-center gap-2.5 min-w-0 flex-1'>
              <Shield color1={team?.color1} color2={team?.color2} initial={team?.name} size='sm' isFlag={team?.isFlag} />
              <div className='min-w-0 flex-grow'>
                <div className='flex items-baseline gap-2 flex-wrap'>
                  <h2 className='text-sm sm:text-base font-black uppercase italic text-white tracking-tight leading-tight break-words'>{team?.name}</h2>
                  <p className='text-[10.5px] font-bold text-slate-300 leading-none tabular-nums shrink-0'>
                    {team?.att}/{team?.opp}/{team?.def}
                    {hasMatchStatPenalty && (
                      <span className='text-rose-400 font-black ml-1'>
                        → {effectiveBase.att}/{effectiveBase.opp}/{effectiveBase.def}
                      </span>
                    )}
                  </p>
                </div>
                <p className='text-[10px] font-semibold text-amber-300/90 leading-tight mt-0.5 break-words'>
                  {isNationalCareer ? `Copa del Mundo · Clase ${cls}` : `${comp?.name} · ${career.div || 1}ª Div · Tier ${tier}`}
                  {career.medicalImmunityWeeks > 0 && (
                    <span className='text-emerald-300 font-bold ml-1.5'>· Inm. {career.medicalImmunityWeeks}s</span>
                  )}
                  {activeInjury && (
                    <span className='text-rose-300 font-bold ml-1.5'>· Baja -1 {activeInjury.label}</span>
                  )}
                </p>

                {/* HUD compacto de Moral y Fatiga con mini-barra visual */}
                <div
                  data-testid='career-status-strip'
                  className='grid grid-cols-2 sm:flex sm:items-center gap-1.5 mt-1.5'
                >
                  <button
                    type='button'
                    data-testid='career-morale-pill'
                    onClick={() => setTab('career')}
                    title={moraleStatus.description}
                    className='min-w-0 sm:w-[152px] px-2.5 py-1 rounded-lg bg-[#0b1511]/60 hover:bg-[#111f19]/80 border border-white/[0.1] transition-colors cursor-pointer text-left space-y-0.5'
                  >
                    <div className='flex items-center justify-between gap-1'>
                      <span className='flex items-center gap-1 text-[10px] font-bold text-[#e5ebe8] whitespace-nowrap'>
                        <img
                          src={moraleArrow.src}
                          alt={moraleArrow.label}
                          data-testid='career-header-morale-arrow'
                          className='w-3.5 h-3.5 rounded-full object-contain shrink-0 select-none'
                        />
                        {moraleStatus.hasUltimoAliento && <FmFlameIcon size={10} className='text-amber-300 shrink-0' />}
                        Moral
                      </span>
                      <span className={`text-[9.5px] font-black tabular-nums ${
                        moraleStatus.tier === 'euphoric' ? 'text-amber-300'
                        : moraleStatus.tier === 'high' ? 'text-emerald-300'
                        : moraleStatus.tier === 'tense' ? 'text-orange-300'
                        : moraleStatus.tier === 'crisis' ? 'text-rose-300'
                        : 'text-white'
                      }`}>
                        {moraleStatus.score}%
                      </span>
                    </div>
                    <div className='h-1 w-full bg-white/10 rounded-full overflow-hidden'>
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          moraleStatus.tier === 'euphoric' ? 'bg-amber-400'
                          : moraleStatus.tier === 'high' ? 'bg-emerald-400'
                          : moraleStatus.tier === 'tense' ? 'bg-orange-400'
                          : moraleStatus.tier === 'crisis' ? 'bg-rose-500'
                          : 'bg-sky-300'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(4, moraleStatus.score))}%` }}
                      />
                    </div>
                  </button>

                  <button
                    type='button'
                    data-testid='career-fatigue-pill'
                    onClick={() => setTab('squad')}
                    title={fatigueStatus.description}
                    className='min-w-0 sm:w-[152px] px-2.5 py-1 rounded-lg bg-[#0b1511]/60 hover:bg-[#111f19]/80 border border-white/[0.1] transition-colors cursor-pointer text-left space-y-0.5'
                  >
                    <div className='flex items-center justify-between gap-1'>
                      <span className='flex items-center gap-1 text-[10px] font-bold text-[#e5ebe8] whitespace-nowrap'>
                        <img
                          src={fatigueArrow.src}
                          alt={fatigueArrow.label}
                          className='w-3.5 h-3.5 rounded-full object-contain shrink-0 select-none'
                        />
                        Fatiga{fatigueMods.rotationApplied ? ' · Rot.' : ''}
                      </span>
                      <span className={`text-[9.5px] font-black tabular-nums ${
                        fatigueStatus.tier === 'critical' ? 'text-rose-300'
                        : fatigueStatus.tier === 'loaded' ? 'text-amber-300'
                        : fatigueStatus.tier === 'normal' ? 'text-sky-200'
                        : 'text-emerald-300'
                      }`}>
                        {fatigueStatus.score}%
                      </span>
                    </div>
                    <div className='h-1 w-full bg-white/10 rounded-full overflow-hidden'>
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          fatigueStatus.tier === 'critical' ? 'bg-rose-500'
                          : fatigueStatus.tier === 'loaded' ? 'bg-amber-400'
                          : fatigueStatus.tier === 'normal' ? 'bg-sky-400'
                          : 'bg-emerald-400'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(4, fatigueStatus.score))}%` }}
                      />
                    </div>
                  </button>
                </div>
              </div>
            </div>

            <div className='grid grid-cols-3 gap-1.5 sm:w-[244px] shrink-0'>
              <Stat label='Rep.' value={career.reputation} hint={band.label} accent='amber' />
              <Stat label='PE' value={maxed ? 'Tope' : career.pe} hint={maxed ? 'Máximo' : isNationalCareer ? 'Selección' : 'Entreno'} accent='emerald' />
              <Stat
                label={isNationalCareer ? 'Grupo' : 'Pos.'}
                value={isNationalCareer ? (position ? `${position}º` : '—') : (hasLeagueStarted && position ? `${position}º` : '—')}
                hint={isNationalCareer ? (wcInfo?.phaseLabel || 'Mundial') : (hasLeagueStarted ? `Esp. ${expected}º` : `Prev. ${expected}º`)}
                accent='blue'
              />
            </div>
          </div>

          <div className='mt-1.5 pt-1.5 border-t border-white/8 flex items-center justify-between gap-2 shortland:hidden'>
            <p className='text-[10px] font-medium text-slate-300 leading-snug break-words min-w-0'>
              <span className='text-slate-200 font-bold'>Contrato: {seasonsLeft === 0 ? 'último año' : `${seasonsLeft} temp.`}</span>
              <span className='mx-1.5 text-slate-500'>·</span>
              {isNationalCareer
                ? (hasLeagueStarted ? `${wcInfo?.phaseLabel || 'Copa del Mundo'} — ${wcHeaderObjectiveNote}` : `Previa Mundialista — ${wcHeaderObjectiveNote}`)
                : (hasLeagueStarted ? `${perf.label} — ${objective?.note}` : `Pretemporada — ${objective?.note || 'Preparar debut'}`)}
            </p>
            {divisionFinished && (
              <button
                onClick={() => setShowEndSeasonModal(true)}
                className={`px-2.5 py-1 rounded-md ${isNationalCareer ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/45' : 'bg-amber-500/20 text-amber-200 border border-amber-400/45'} text-[9.5px] font-black uppercase tracking-wider shrink-0 active:scale-95 transition-all cursor-pointer whitespace-nowrap`}
              >
                {isNationalCareer ? (wcFinished ? 'Mundial Finalizado' : 'Mundial Concluido') : 'Liga Finalizada'}
              </button>
            )}
          </div>
        </Panel>

        {/* PROGRESO A LEYENDA */}
        <button
          type='button'
          onClick={() => setShowLegendModal(true)}
          className='flex lg:col-span-4 w-full text-left cn-stadium-panel rounded-xl p-2 sm:p-2.5 hover:border-amber-400/45 transition-all cursor-pointer group select-none touch-manipulation flex-col justify-between'
          title='Toca para abrir tu perfil y vitrina de trofeos de Leyenda'
        >
          <div className='flex items-center justify-between gap-2 mb-1.5'>
            <div className='flex items-center gap-2 min-w-0'>
              <div className='w-7 h-7 rounded-lg bg-amber-500/15 text-amber-300 flex items-center justify-center group-hover:scale-105 transition-transform shrink-0'>
                <FmTrophyLaurelIcon size={16} className='text-amber-300' />
              </div>
              <div className='min-w-0'>
                <p className='text-[9.5px] font-bold uppercase tracking-wider text-amber-300/90 leading-none'>
                  Camino a Leyenda
                </p>
                <p className='text-xs font-black uppercase italic text-white leading-tight break-words mt-0.5'>
                  {band.label}
                </p>
              </div>
            </div>
            <span className='text-sm font-black italic text-amber-300 tabular-nums shrink-0'>
              {career.reputation}<span className='text-[10px] font-bold text-slate-400 not-italic'>/100</span>
            </span>
          </div>

          <div>
            <div className='relative h-2 w-full bg-black/45 rounded-full overflow-hidden'>
              <div
                className='h-full bg-gradient-to-r from-amber-500 via-amber-300 to-yellow-200 rounded-full transition-all duration-500'
                style={{ width: `${Math.min(100, Math.max(4, career.reputation))}%` }}
              />
            </div>

            <div className='hidden lg:flex items-center justify-between text-[9px] font-semibold text-slate-400 mt-1 tabular-nums'>
              <span>0</span>
              <span>25</span>
              <span>50</span>
              <span>75</span>
              <span className='text-amber-300 font-bold'>100 Leyenda</span>
            </div>
          </div>
        </button>
      </div>

      {/* AVISO DE FIN DE ETAPA / DESPIDO */}
      {career.fired && (
        <div className='bg-gradient-to-r from-red-950/90 via-[#06180d] to-amber-950/80 border border-red-500/50 rounded-md p-2 shortland:p-1.5 shrink-0 shadow-xl flex flex-col land:flex-row land:items-center justify-between gap-2'>
          <div className='flex items-center gap-2 min-w-0'>
            <div className='w-7 h-7 rounded-sm bg-red-500/20 text-red-400 flex items-center justify-center shrink-0 border border-red-500/40'>
              <AlertTriangle size={14} />
            </div>
            <div className='min-w-0'>
              <p className='text-[9.5px] font-black uppercase tracking-wider text-red-400'>Etapa Finalizada · Sin Club</p>
              <p className='text-[10.5px] font-bold text-white leading-tight break-words'>Cesado en {team?.name}. <span className='text-[9.5px] font-normal text-slate-300'><strong className='text-amber-300'>{(career.offers || []).length} ofertas de rescate</strong>.</span></p>
            </div>
          </div>
          <div className='flex items-center gap-1.5 shrink-0'>
            <button
              onClick={() => { setMarketSubTab('inbox'); setTab('market'); }}
              className='bg-[#221808]/95 hover:bg-[#33240c] text-amber-200 border border-amber-400/45 px-2.5 py-1 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
            >
              <FmBriefcaseIcon size={12} className='text-amber-300' /> Ofertas ({(career.offers || []).length})
            </button>
            <button
              onClick={onOpenReview}
              className='bg-slate-800 hover:bg-slate-700 text-white px-2.5 py-1 rounded-sm text-[9.5px] font-black uppercase tracking-wider border border-white/15 active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
            >
              <FileSignature size={11} /> Balance
            </button>
            <button
              onClick={() => { setCareerSubTab('legend'); setTab('career'); }}
              className='px-2.5 bg-white/10 hover:bg-white/15 text-white py-1 rounded-sm text-[9.5px] font-black uppercase tracking-wider active:scale-95 transition-all flex items-center gap-1 cursor-pointer border border-white/10'
            >
              <Award size={11} /> Historial
            </button>
          </div>
        </div>
      )}

      {/* TOAST DE NOTIFICACIÓN DE POSTULACIÓN */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.12 }}
            className='fixed top-3 left-1/2 -translate-x-1/2 z-50 max-w-md w-[92%] bg-[#06180d]/82 sim-modal-shell border border-sky-400/50 shadow-2xl rounded-md p-2.5 flex items-center gap-2.5'
          >
            <div className='w-7 h-7 rounded-sm bg-sky-500/20 text-sky-300 flex items-center justify-center shrink-0 border border-sky-500/35'>
              <FmBriefcaseIcon size={15} className='text-sky-300' />
            </div>
            <p className='text-[10.5px] font-bold text-sky-100 flex-grow leading-snug'>
              {toastMessage}
            </p>
            <button
              onClick={() => setToastMessage(null)}
              className='p-1 rounded-sm bg-white/10 hover:bg-white/20 text-white/70 active:scale-95 transition-all cursor-pointer'
              aria-label='Cerrar aviso'
            >
              <X size={13} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* WORKSPACE FIJO FTS / FM: RAIL IZQUIERDO (land:) / DOCK INFERIOR (portrait) + COCKPIT */}
      <div className='flex-1 min-h-0 flex flex-col land:flex-row gap-1.5 overflow-hidden'>
        <aside className='order-last land:order-first land:w-[156px] shortland:w-[58px] lg:w-[172px] shrink-0 land:h-full land:min-h-0 land:overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar'>
          <Panel className='p-1 shortland:p-1 grid grid-cols-5 land:grid-cols-1 gap-1 shrink-0'>
            <TabButton
              active={tab === 'main'}
              onClick={() => setTab('main')}
              icon={<FmMatchBallIcon size={16} className='text-emerald-300' />}
              label='Partido'
            />
            <TabButton
              active={tab === 'squad'}
              onClick={() => setTab('squad')}
              icon={<FmTacticsIcon size={16} className='text-amber-300' />}
              label='Plantilla'
              badge={`${(career.tactic || base).att}-${(career.tactic || base).opp}-${(career.tactic || base).def}`}
            />
            <TabButton
              active={tab === 'competitions'}
              onClick={() => setTab('competitions')}
              icon={<FmTrophyLaurelIcon size={16} className='text-yellow-300' />}
              label='Torneos'
              badge={isNationalCareer ? (wcInfo?.phaseLabel || 'Mundial') : isClAlive ? 'UCL' : isUelAlive ? 'UEL' : isUeclAlive ? 'UECL' : isClQualified ? 'UCL' : isUelQualified ? 'UEL' : isUeclQualified ? 'UECL' : (hasLeagueStarted && position ? `${position}º` : 'Pre')}
            />
            <TabButton
              active={tab === 'market'}
              onClick={() => { setMarketSubTab((career.offers || []).length > 0 ? 'inbox' : 'jobs'); setTab('market'); }}
              icon={<FmTransferArrowsIcon size={16} className='text-sky-300' />}
              label='Mercado'
              badge={(career.offers || []).length > 0 ? career.offers.length : (isMarketOpen ? 'ON' : null)}
            />
            <TabButton
              active={tab === 'career'}
              onClick={() => setTab('career')}
              icon={<FmManagerIcon size={16} className='text-cyan-300' />}
              label='Carrera'
              badge={`${coreMet}/${coreObjectives.length}`}
            />
          </Panel>
        </aside>

        <div className='flex-1 min-h-0 min-w-0 flex flex-col gap-1.5 overflow-hidden'>
          {/* COCKPIT EN 3 ESCALAS VERTICALES EN HORIZONTAL (2 COLUMNAS DE SCROLL INDEPENDIENTE + RAIL LATERAL) */}
          <div className='flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar flex flex-col gap-1.5 pr-0.5 pb-4 land:pb-0 land:overflow-hidden land:grid land:grid-cols-12 land:grid-rows-[minmax(0,1fr)] land:pr-0'>
            <div className='shrink-0 land:shrink land:h-full land:min-h-0 land:col-span-7 shortland:col-span-6 land:overflow-y-auto land:overscroll-y-contain land:touch-pan-y custom-scrollbar space-y-1.5 land:pr-0.5'>
              {/* BANNER COMPACTO DEL CLUB SOLO EN MÓVIL HORIZONTAL (SCROLLEABLE CON EL COCKPIT) */}
              <Panel className='hidden shortland:block px-2 py-1'>
                <div className='flex flex-wrap items-center justify-between gap-x-2 gap-y-1'>
                  <div className='flex items-center gap-1.5 min-w-[130px] flex-1'>
                    <Shield color1={team?.color1} color2={team?.color2} initial={team?.name} size='xs' isFlag={team?.isFlag} />
                    <div className='min-w-0'>
                      <div className='flex items-center gap-1.5 flex-wrap'>
                        <h2 className='text-[11px] font-black uppercase italic text-white leading-tight break-words'>{team?.name}</h2>
                        <span className='text-[9px] font-black uppercase text-amber-400 shrink-0'>{isNationalCareer ? 'Selección' : `${career.div || 1}ª Div`}</span>
                        {activeInjury && (
                          <span className='text-[8.5px] font-black uppercase text-red-300 bg-red-500/20 px-1 rounded-sm shrink-0'>-1 {activeInjury.label}</span>
                        )}
                      </div>
                      <p className='text-[9px] font-bold uppercase text-slate-300 leading-tight break-words'>
                        {comp?.name} · Tier {tier} · {team?.att}/{team?.opp}/{team?.def}
                      </p>
                    </div>
                  </div>
                  <div className='flex items-center gap-1.5 flex-wrap shrink-0'>
                    <div className='inline-flex items-center gap-1.5 flex-nowrap shrink-0'>
                      <button
                        type='button'
                        onClick={() => setTab('career')}
                        title={`Moral ${moraleStatus.score}% · ${moraleArrow.label}`}
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] font-black tabular-nums whitespace-nowrap cursor-pointer ${
                          moraleStatus.hasUltimoAliento
                            ? 'bg-amber-950/85 border-amber-400/45 text-amber-200'
                            : moraleStatus.isCrisis
                            ? 'bg-rose-950/85 border-rose-400/45 text-rose-200'
                            : 'bg-[#041109]/85 border-emerald-400/25 text-emerald-200'
                        }`}
                      >
                        <img
                          src={moraleArrow.src}
                          alt={moraleArrow.label}
                          className='w-3 h-3 rounded-full object-contain shrink-0 select-none'
                        />
                        Moral {moraleStatus.score}%
                      </button>
                      <button
                        type='button'
                        onClick={() => setTab('squad')}
                        title={`Fatiga ${fatigueStatus.score}% · ${fatigueArrow.label}`}
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] font-black tabular-nums whitespace-nowrap cursor-pointer ${
                          fatigueStatus.tier === 'critical'
                            ? 'bg-rose-950/85 border-rose-400/45 text-rose-200'
                            : fatigueStatus.tier === 'loaded'
                            ? 'bg-amber-950/85 border-amber-400/45 text-amber-200'
                            : 'bg-[#041109]/85 border-emerald-400/25 text-emerald-200'
                        }`}
                      >
                        <img
                          src={fatigueArrow.src}
                          alt={fatigueArrow.label}
                          className='w-3 h-3 rounded-full object-contain shrink-0 select-none'
                        />
                        Fat {fatigueStatus.score}%
                      </button>
                    </div>
                    <span className='px-1.5 py-0.5 rounded bg-[#041109]/85 border border-amber-400/30 text-[9px] font-black text-amber-300 tabular-nums'>Rep {career.reputation}</span>
                    <span className='px-1.5 py-0.5 rounded bg-[#041109]/85 border border-cyan-400/30 text-[9px] font-black text-cyan-300 tabular-nums'>{maxed ? 'PE Max' : `${career.pe} PE`}</span>
                    <span className='px-1.5 py-0.5 rounded bg-[#041109]/85 border border-blue-400/30 text-[9px] font-black text-blue-300 tabular-nums'>{hasLeagueStarted && position ? `${position}º` : '—'}</span>
                    {divisionFinished && (
                      <button
                        type='button'
                        onClick={() => setShowEndSeasonModal(true)}
                        className={`px-2 py-0.5 rounded-sm ${isNationalCareer ? 'bg-[#08262e] text-cyan-200 border border-cyan-400/45' : 'bg-[#241c09] text-amber-200 border border-amber-400/45'} text-[9px] font-black uppercase italic cursor-pointer`}
                      >
                        {isNationalCareer ? (wcFinished ? 'Mundial Fin' : 'Mundial') : 'Fin Liga'}
                      </button>
                    )}
                  </div>
                </div>
              </Panel>
              {/* AVISO DE VENTANA DE MERCADO DE TRASPASOS (VERANO SEM 1-2 · INVIERNO SEM 21-24) */}
              {!career.fired && !isPreseasonWeek && (marketNotice || marketWindow.windowId === 'WINTER') && (
                <div className='bg-gradient-to-r from-cyan-950/90 via-slate-900/95 to-emerald-950/85 border border-cyan-400/45 rounded-lg px-2.5 py-1 shadow-lg flex items-center justify-between gap-2'>
                  <div className='flex items-center gap-2 min-w-0'>
                    <div className='w-6 h-6 rounded-sm bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 flex items-center justify-center shrink-0'>
                      <FmTransferArrowsIcon size={14} className='text-cyan-300' />
                    </div>
                    <div className='min-w-0'>
                      <span className='text-[9px] font-black uppercase tracking-wider text-cyan-300 block'>
                        {marketNotice?.type === 'OPENING'
                          ? `Apertura de Mercado · Sem. ${careerCurrentWeek}`
                          : marketNotice?.type === 'CLOSING'
                            ? `Cierre de Mercado · Sem. ${careerCurrentWeek}`
                            : `Mercado Activo · Quedan ${marketWindow.weeksRemaining} sem.`}
                      </span>
                      <p className='text-[10px] font-black uppercase italic text-white leading-tight break-words'>
                        {marketNotice?.title || `${marketWindow.label} (${marketWindow.rangeLabel})`}
                      </p>
                    </div>
                  </div>
                  <button
                    type='button'
                    onClick={() => { setMarketSubTab((career.offers || []).length > 0 ? 'inbox' : 'jobs'); setTab('market'); }}
                    className='px-2 py-1 rounded-sm bg-[#07242c]/95 hover:bg-[#0b3540] text-cyan-200 border border-cyan-400/45 text-[9.5px] font-black uppercase italic tracking-wider shrink-0 active:scale-95 transition-all cursor-pointer'
                  >
                    Mercado
                  </button>
                </div>
              )}

              {/* ULTIMÁTUM ACTIVO DE LA DIRECTIVA */}
              {career.activeUltimatum && !career.fired && !divisionFinished && (
                <div
                  data-testid='active-ultimatum-banner'
                  className='rounded-md px-2.5 py-2 border border-amber-500/55 bg-gradient-to-r from-amber-950/75 via-orange-950/55 to-[#06180d] flex items-center justify-between gap-2 shadow-lg'
                >
                  <div className='flex items-center gap-2 min-w-0'>
                    <div className='w-6 h-6 rounded-sm bg-amber-500/20 text-amber-300 border border-amber-400/40 flex items-center justify-center shrink-0'>
                      <FmFlameIcon size={13} className='text-amber-300' />
                    </div>
                    <div className='min-w-0'>
                      <p className='text-[9px] font-black uppercase tracking-wider text-amber-300 leading-tight break-words'>
                        Ultimátum Activo · {career.activeUltimatum.matchesLeft} {career.activeUltimatum.matchesLeft === 1 ? 'partido restante' : 'partidos restantes'}
                      </p>
                      <p className='text-[10.5px] font-black italic text-white leading-tight break-words'>
                        Meta: {career.activeUltimatum.pointsEarned}/{career.activeUltimatum.targetPoints} pts en Liga
                      </p>
                    </div>
                  </div>
                  <div className='flex items-center gap-1 shrink-0'>
                    {Array.from({ length: career.activeUltimatum.matchesTotal || 3 }).map((_, idx) => {
                      const r = career.activeUltimatum.results?.[idx];
                      return (
                        <span
                          key={idx}
                          className={`w-5 h-5 rounded-xs text-[9px] font-black flex items-center justify-center border ${
                            r === 'W'
                              ? 'bg-emerald-500/25 text-emerald-300 border-emerald-400/50'
                              : r === 'D'
                              ? 'bg-amber-500/25 text-amber-200 border-amber-400/50'
                              : r === 'L'
                              ? 'bg-rose-500/25 text-rose-300 border-rose-400/50'
                              : 'bg-black/40 text-slate-400 border-white/15'
                          }`}
                        >
                          {r || '·'}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {mainViewMode === 'fired' ? (
                <Panel className='p-3 text-center relative overflow-hidden space-y-2.5 border-rose-500/45 bg-gradient-to-br from-[#1f070c]/90 via-[#120509]/90 to-[#06180d]/95'>
                  <div className='flex items-center justify-center gap-2'>
                    <div className='w-7 h-7 rounded-sm bg-rose-500/20 text-rose-300 border border-rose-400/40 flex items-center justify-center shrink-0'>
                      <AlertOctagon size={16} />
                    </div>
                    <h3 className='text-xs sm:text-sm font-black uppercase italic text-white'>
                      Has sido cesado del club
                    </h3>
                  </div>
                  <p className='text-[9.5px] font-bold text-slate-300 leading-snug'>
                    {team?.name || 'Tu club'} rescindió tu contrato. Revisa el Buzón para ofertas de rescate o consulta tu Balance.
                  </p>
                  <div className='grid grid-cols-2 gap-1.5'>
                    <button
                      onClick={() => { setMarketSubTab('inbox'); setTab('market'); }}
                      className='w-full cn-primary-cta py-2 px-2.5 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer'
                    >
                      <FmBriefcaseIcon size={14} className='text-emerald-300' />
                      <span>Ofertas ({career.offers?.length || 0})</span>
                    </button>
                    <button
                      onClick={onOpenReview}
                      className='w-full bg-slate-800 hover:bg-slate-700 text-white py-2 px-2.5 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all border border-white/15 flex items-center justify-center gap-1.5 cursor-pointer'
                    >
                      <Award size={13} className='text-amber-300' />
                      <span>Ver Balance</span>
                    </button>
                  </div>
                  {!isGlobalSeasonOver && (onSimulateGlobalMatchday || onSimulateWorld) && (
                    <button
                      onClick={onSimulateGlobalMatchday || onSimulateWorld}
                      className='w-full bg-slate-800/90 hover:bg-slate-700 text-slate-100 py-2 px-3 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all border border-white/15 flex items-center justify-center gap-1.5 cursor-pointer'
                    >
                      <FastForward size={13} />
                      <span>{displayCareerWeek >= 42 ? 'Cerrar Semana 42' : `Avanzar Semana ${displayCareerWeek}`}</span>
                    </button>
                  )}
                  {isGlobalSeasonOver && onNewSeason && (
                    <button
                      onClick={onNewSeason}
                      className='w-full bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/40 py-2 px-3 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                    >
                      <RotateCcw size={13} />
                      <span>Iniciar Temporada {(season || 1) + 1}</span>
                    </button>
                  )}
                  {onArchiveAndResetCareer && (
                    <button
                      type='button'
                      onClick={onArchiveAndResetCareer}
                      className='w-full py-2 px-3 rounded-md bg-rose-950/65 hover:bg-rose-900/75 text-rose-200 border border-rose-500/40 text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                    >
                      <Trash2 size={12} />
                      <span>No aceptar ofertas · Archivar Carrera y Salir</span>
                    </button>
                  )}
                </Panel>

              ) : mainViewMode === 'preseason' ? (
                /* PRETEMPORADA NO BLOQUEANTE Y VENTANA DE MERCADO DE VERANO */
                <Panel className='p-2.5 space-y-2 border-cyan-400/35 bg-gradient-to-br from-[#082012] via-[#0d2d1b] to-cyan-950/55'>
                  <div className='flex items-center justify-between gap-2'>
                    <div className='min-w-0'>
                      <span className='text-[9px] font-black uppercase tracking-wider text-cyan-300 block'>
                        Semana {displayCareerWeek} de 42 · {isNationalCareer ? 'Concentración Mundialista' : 'Pretemporada'}
                      </span>
                      <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-0.5 leading-tight break-words'>
                        {isNationalCareer
                          ? (careerCurrentWeek === 2 ? 'Recta Final Pre-Mundial' : 'Concentración FIFA')
                          : (careerCurrentWeek === 2 ? 'Sorteo UEFA · Mercado' : 'Mercado de Verano')}
                      </h3>
                      <p className='text-[9.5px] font-bold text-slate-300 mt-0.5 leading-snug break-words shortland:hidden'>
                        {isNationalCareer
                          ? (careerCurrentWeek === 2
                              ? 'Últimos ajustes antes del debut en la Copa del Mundo (Sem. 5).'
                              : 'Concentración de selecciones rumbo al debut mundialista (Sem. 5).')
                          : (careerCurrentWeek === 2
                              ? 'Cierre de ventana estival antes de la Jornada 1 (Sem. 3).'
                              : 'Mercado de verano abierto. Explora ofertas o avanza al debut.')}
                      </p>
                    </div>
                    <div className='w-8 h-8 rounded-md bg-cyan-500/20 text-cyan-300 flex items-center justify-center shrink-0 border border-cyan-400/35'>
                      {isNationalCareer ? (
                        <FmGlobeIcon size={17} className='text-cyan-300' />
                      ) : (
                        <FmTransferArrowsIcon size={17} className='text-cyan-300' />
                      )}
                    </div>
                  </div>

                  {/* Accesos rápidos sin bloqueo */}
                  <div className='grid grid-cols-3 gap-1.5'>
                    <button
                      onClick={() => setShowTrainingModal(true)}
                      className='p-1.5 bg-[#041109]/70 hover:bg-[#0b2817]/90 rounded-md border border-emerald-400/20 text-center active:scale-95 transition-all cursor-pointer'
                    >
                      <Dumbbell size={13} className='text-amber-400 mx-auto mb-0.5' />
                      <p className='text-[9.5px] font-black uppercase text-white'>Entreno</p>
                      <p className='text-[9px] font-bold text-amber-300'>{career.pe} PE</p>
                    </button>
                    <button
                      onClick={() => setTab('squad')}
                      className='p-1.5 bg-[#041109]/70 hover:bg-[#0b2817]/90 rounded-md border border-emerald-400/20 text-center active:scale-95 transition-all cursor-pointer'
                    >
                      <FmTacticsIcon size={16} className='text-amber-300 mx-auto mb-0.5' />
                      <p className='text-[9.5px] font-black uppercase text-white'>Táctica</p>
                      <p className='text-[9px] font-bold text-sky-300'>{(career.tactic || base).att}-{(career.tactic || base).opp}-{(career.tactic || base).def}</p>
                    </button>
                    <button
                      onClick={() => { setMarketSubTab('jobs'); setTab('market'); }}
                      className='p-1.5 rounded-md border text-center active:scale-95 transition-all bg-sky-500/20 hover:bg-sky-500/30 border-sky-400/40 text-sky-300 cursor-pointer'
                    >
                      <FmTransferArrowsIcon size={16} className='text-sky-300 mx-auto mb-0.5' />
                      <p className='text-[9.5px] font-black uppercase text-white'>Mercado</p>
                      <p className='text-[9px] font-black text-sky-300'>{isNationalCareer ? 'Selecciones' : 'Verano Abierto'}</p>
                    </button>
                  </div>

                  {/* Botón ágil para avanzar (sin manipulación del sorteo UCL) */}
                  <div className='space-y-1'>
                    {!isNationalCareer && isClDrawWeek && isClQualified && !championsFinished && (
                      <div className='w-full bg-blue-950/60 text-blue-100 px-2.5 py-1 rounded-sm text-[9px] font-black uppercase italic tracking-wider flex items-center justify-between gap-2 border border-blue-400/35'>
                        <span className='flex items-center gap-1.5 min-w-0 leading-tight break-words'>
                          <Calendar size={11} className='text-amber-300 shrink-0' />
                          Sorteo UCL · Sem. {careerCurrentWeek}
                        </span>
                        <span className='text-[9px] font-black not-italic text-blue-300 shrink-0'>Automático</span>
                      </div>
                    )}
                    <button
                      data-sfx='action'
                      onClick={() => {
                        if (onAdvanceOfficeWeek) {
                          onAdvanceOfficeWeek(careerCurrentWeek);
                        } else if (onSimulateWorld) {
                          onSimulateWorld();
                        }
                      }}
                      className='cn-primary-cta w-full py-2 rounded-md text-[10px] font-black uppercase italic tracking-widest active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                    >
                      <FastForward size={13} /> Avanzar Semana {careerCurrentWeek} → {careerCurrentWeek + 1}
                    </button>
                  </div>
                </Panel>

              ) : mainViewMode === 'pending_match' ? (
                <div className='space-y-2'>
                  {/* BANDA COMPACTA DE PRECONTRATO ACTIVO */}
                  {pendingContract && (
                    <div className='rounded-md px-2.5 py-1.5 border border-cyan-400/40 bg-gradient-to-r from-cyan-950/60 via-[#082012]/90 to-emerald-950/60 flex items-center justify-between gap-2'>
                      <div className='flex items-center gap-2 min-w-0'>
                        <FileSignature size={13} className='text-cyan-300 shrink-0' />
                        <p className='text-[9.5px] font-black uppercase tracking-wider text-cyan-200 leading-tight break-words'>
                          Precontrato · Asumirás {pendingContract.teamName} (Temp. {pendingContract.startSeason})
                        </p>
                      </div>
                    </div>
                  )}
                  {/* AVISO MULTI-PARTIDO EN LA MISMA SEMANA */}
                  {totalPendingMatchesThisWeek > 1 && (
                    <div className='rounded-md px-2.5 py-1.5 border border-teal-400/35 bg-gradient-to-r from-teal-950/60 via-[#082012]/90 to-emerald-950/60 flex items-center justify-between gap-2'>
                      <div className='flex items-center gap-2 min-w-0'>
                        <Calendar size={13} className='text-teal-300 shrink-0' />
                        <p className='text-[9px] font-black uppercase tracking-wider text-teal-100 leading-tight break-words'>
                          Semana {displayCareerWeek} · {totalPendingMatchesThisWeek} partidos pendientes (resuélvelos todos antes de avanzar)
                        </p>
                      </div>
                    </div>
                  )}
                  {/* BANDA COMPACTA POST-LIGA CUANDO HAY FINAL / COPA PENDIENTE TRAS FINALIZAR LA LIGA */}
                  {divisionFinished && (
                    <div className='rounded-md px-2.5 py-1.5 border border-amber-400/40 bg-gradient-to-r from-amber-950/60 via-[#082012]/90 to-emerald-950/60 flex items-center justify-between gap-2'>
                      <div className='flex items-center gap-2 min-w-0'>
                        <FmTrophyLaurelIcon size={14} className='text-amber-300 shrink-0' />
                        <p className='text-[9.5px] font-black uppercase tracking-wider text-amber-200 leading-tight break-words'>
                          {isNationalCareer
                            ? `Fase Final · Sem. ${displayCareerWeek}/42`
                            : `Liga Regular Concluida (${position}º · ${team?.pts ?? 0} pts) — ¡Cita de Copa!`}
                        </p>
                      </div>
                      <button
                        type='button'
                        onClick={onOpenReview}
                        className='px-2 py-0.5 rounded-xs bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/40 text-[9px] font-black uppercase shrink-0 cursor-pointer'
                      >
                        Balance
                      </button>
                    </div>
                  )}

                  {/* COMPROMISO INTERNACIONAL: COPA DEL MUNDO (si está pendiente esta semana) */}
                  {isWcPending && (
                    <div className='cn-match-hero-wc rounded-xl p-3 shortland:p-2 space-y-2.5 shortland:space-y-1.5'>
                      <div className='flex items-center justify-between gap-2'>
                        <p className='text-[10.5px] font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5 leading-tight break-words min-w-0'>
                          <Globe size={13} className='text-cyan-300 shrink-0' /> Mundial · {wcInfo?.phaseLabel || 'Fase de Grupos'}
                        </p>
                        <div className='flex items-center gap-2 shrink-0'>
                          {wcInfo?.rivalTeam && renderH2HButton(
                            wcInfo.rivalTeam,
                            `Mundial · ${wcInfo?.phaseLabel || 'Fase de Grupos'}`,
                            wcInfo?.isHome !== false
                          )}
                          <span className='text-[10px] font-bold text-cyan-100/80 tabular-nums shrink-0'>
                            Sem. {displayCareerWeek}/42
                          </span>
                        </div>
                      </div>

                      <div className='bg-black/40 rounded-md px-2 py-1.5 shortland:px-1.5 shortland:py-1 border border-cyan-500/25 space-y-1'>
                        <div className='flex items-center justify-between gap-1.5 shortland:gap-1'>
                          <div className='flex items-center gap-1.5 shortland:gap-1 min-w-0 flex-1'>
                            <Shield color1={team?.color1} color2={team?.color2} initial={team?.name} size='sm' isFlag={team?.isFlag ?? true} />
                            <div className='min-w-0 flex-1'>
                              <div className='flex items-center gap-1 flex-wrap'>
                                <p
                                  title={team?.name}
                                  aria-label={team?.name}
                                  className='text-[10.5px] sm:text-xs font-black uppercase italic text-white leading-tight break-words line-clamp-2'
                                >
                                  {team?.name || 'Tu Selección'}
                                </p>
                              </div>
                              <p className={`mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0 text-[9px] font-black uppercase leading-tight tabular-nums ${activeInjury ? 'text-rose-300' : 'text-cyan-300'}`}>
                                <span className='shrink-0'>{wcInfo?.isHome === false ? 'Visitante' : 'Local'}</span>
                                <span className='shrink-0'>{effectiveTactic.att}/{effectiveTactic.opp}/{effectiveTactic.def} (F.{strengthOf(effectiveTactic)})</span>
                              </p>
                            </div>
                          </div>
                          <span className='text-[11px] sm:text-xs font-black italic text-cyan-200 px-1.5 py-0.5 bg-cyan-950/80 rounded-sm border border-cyan-400/30 shrink-0'>VS</span>
                          <div className='flex items-center justify-end gap-1.5 shortland:gap-1 min-w-0 flex-1 text-right'>
                            <div className='min-w-0 flex-1'>
                              <div className='flex items-center justify-end gap-1 flex-wrap'>
                                <p
                                  title={wcInfo?.rivalTeam?.name || wcInfo?.rivalName || 'Selección Rival'}
                                  aria-label={wcInfo?.rivalTeam?.name || wcInfo?.rivalName || 'Selección Rival'}
                                  className='text-[10.5px] sm:text-xs font-black uppercase italic text-cyan-200 leading-tight break-words line-clamp-2'
                                >
                                  {wcInfo?.rivalTeam?.name || wcInfo?.rivalName || 'Selección Rival'}
                                </p>
                              </div>
                              {wcInfo?.rivalTeam && (
                                <p className='mt-0.5 flex flex-wrap items-center justify-end gap-x-1.5 gap-y-0 text-[9px] font-bold uppercase text-slate-300 leading-tight tabular-nums'>
                                  <span className='shrink-0'>{wcInfo?.isHome === false ? 'Local' : 'Visitante'}</span>
                                  <span className='shrink-0'>{wcInfo.rivalTeam.att}/{wcInfo.rivalTeam.opp}/{wcInfo.rivalTeam.def} (F.{strengthOf(wcInfo.rivalTeam)})</span>
                                </p>
                              )}
                            </div>
                            <Shield
                              key={`wc-rival-${wcInfo?.rivalTeam?.id || wcInfo?.rivalTeam?.name || 'none'}`}
                              color1={wcInfo?.rivalTeam?.color1 || '#0f766e'}
                              color2={wcInfo?.rivalTeam?.color2 || '#14b8a6'}
                              initial={wcInfo?.rivalTeam?.name || wcInfo?.rivalName || 'Rival'}
                              size='sm'
                              isFlag={wcInfo?.rivalTeam?.isFlag ?? true}
                            />
                          </div>
                        </div>
                        <p className='text-[9px] font-bold text-slate-300 text-center pt-1 border-t border-white/5'>
                          {wcInfo?.groupName
                            ? `${wcInfo.groupName} · Jornada ${wcInfo?.groupRoundNumber || ((wcComp?.matchday || 0) + 1)} de 3`
                            : `Eliminatoria Directa · ${wcInfo?.phaseLabel || 'Mundial'}`}
                        </p>
                      </div>

                      {activeInjury && (
                        <div className='bg-red-950/50 border border-red-500/40 rounded-md px-2 py-1 flex items-center gap-2'>
                          <FmInjuryKitIcon size={12} className='text-red-400 shrink-0' />
                          <p className='text-[8px] font-bold text-red-200 leading-tight break-words'>
                            <span className='text-white font-black uppercase'>Baja: -1 {activeInjury.label}</span> · Solo este partido
                          </p>
                        </div>
                      )}

                      {renderConditionAlerts()}

                      <div className='space-y-1.5'>
                        <div className='grid grid-cols-2 gap-1.5'>
                          <button
                            onClick={() => guardExtremeFatigueMatch('play', `Mundial · ${wcInfo?.phaseLabel || 'Copa del Mundo'}`, onPlayWcMatch || onPlayMatch)}
                            className='cn-primary-cta min-h-[38px] py-2 shortland:py-1.5 px-3 rounded-lg text-[11px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                          >
                            <FmMatchBallIcon size={14} className='shrink-0' /> <span>Jugar Mundial</span>
                          </button>
                          <button
                            data-sfx='action'
                            onClick={() => guardExtremeFatigueMatch('sim', `Mundial · ${wcInfo?.phaseLabel || 'Copa del Mundo'}`, onSimulateWcMatch || onSimulateMatch)}
                            className='cn-secondary-cta min-h-[38px] py-2 shortland:py-1.5 px-3 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                          >
                            <FastForward size={13} className='text-cyan-300 shrink-0' /> <span>Simular</span>
                          </button>
                        </div>
                        <button
                          onClick={() => { setCompSubTab('wc'); setTab('competitions'); }}
                          className='cn-secondary-cta w-full py-1.5 px-3 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                        >
                          <FmGlobeIcon size={13} className='text-cyan-300 shrink-0' /> <span>Ver Grupos</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* COMPROMISO EUROPEO: UEFA CHAMPIONS LEAGUE (si está pendiente esta semana) */}
                  {isClPending && (
                    <div className='cn-match-hero-ucl rounded-xl p-3 shortland:p-2 space-y-2.5 shortland:space-y-1.5'>
                      <div className='flex items-center justify-between gap-2'>
                        <p className='text-[10.5px] font-bold uppercase tracking-wider text-blue-300 flex items-center gap-1.5 leading-tight break-words min-w-0'>
                          <FmTrophyLaurelIcon size={14} className='text-blue-300 shrink-0' /> UCL · {clInfo?.phaseLabel || 'Fase Continental'}
                        </p>
                        <div className='flex items-center gap-2 shrink-0'>
                          {clInfo?.rivalTeam && renderH2HButton(
                            clInfo.rivalTeam,
                            `Champions League · ${clInfo?.phaseLabel || 'Fase Continental'}`,
                            clInfo?.isHome !== false
                          )}
                          <span className='text-[10px] font-bold text-blue-100/80 tabular-nums shrink-0'>
                            Sem. {displayCareerWeek}/42
                          </span>
                        </div>
                      </div>

                      <div className='bg-black/40 rounded-md px-2 py-1.5 shortland:px-1.5 shortland:py-1 border border-blue-500/25 space-y-1'>
                        <div className='flex items-center justify-between gap-1.5 shortland:gap-1'>
                          <div className='flex items-center gap-1.5 shortland:gap-1 min-w-0 flex-1'>
                            <Shield color1={team?.color1} color2={team?.color2} initial={team?.name} size='sm' isFlag={team?.isFlag} />
                            <div className='min-w-0 flex-1'>
                              <p
                                title={team?.name}
                                aria-label={team?.name}
                                className='text-[10.5px] sm:text-xs font-black uppercase italic text-white leading-tight break-words line-clamp-2'
                              >
                                {team?.name || 'Tu Equipo'}
                              </p>
                              <p className={`mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0 text-[9px] font-black uppercase leading-tight tabular-nums ${activeInjury ? 'text-rose-300' : 'text-blue-300'}`}>
                                <span className='shrink-0'>{clInfo?.isHome === false ? 'Visitante' : clInfo?.isHome === true ? 'Local' : 'UCL'}</span>
                                <span className='shrink-0'>{effectiveTactic.att}/{effectiveTactic.opp}/{effectiveTactic.def}</span>
                              </p>
                            </div>
                          </div>
                          <span className='text-[11px] sm:text-xs font-black italic text-blue-200 px-1.5 py-0.5 bg-blue-950/80 rounded-sm border border-blue-400/30 shrink-0'>VS</span>
                          <div className='flex items-center justify-end gap-1.5 shortland:gap-1 min-w-0 flex-1 text-right'>
                            <div className='min-w-0 flex-1'>
                              <p
                                title={clInfo?.rivalTeam?.name || clInfo?.rivalName || 'Rival Europeo'}
                                aria-label={clInfo?.rivalTeam?.name || clInfo?.rivalName || 'Rival Europeo'}
                                className='text-[10.5px] sm:text-xs font-black uppercase italic text-blue-200 leading-tight break-words line-clamp-2'
                              >
                                {clInfo?.rivalTeam?.name || clInfo?.rivalName || 'Rival Europeo'}
                              </p>
                              {clInfo?.rivalTeam && (
                                <p className='mt-0.5 flex flex-wrap items-center justify-end gap-x-1.5 gap-y-0 text-[9px] font-bold uppercase text-slate-300 leading-tight tabular-nums'>
                                  <span className='shrink-0'>{clInfo?.isHome === false ? 'Local' : clInfo?.isHome === true ? 'Visitante' : 'Rival'}</span>
                                  <span className='shrink-0'>{clInfo.rivalTeam.att}/{clInfo.rivalTeam.opp}/{clInfo.rivalTeam.def} (F.{strengthOf(clInfo.rivalTeam)})</span>
                                </p>
                              )}
                            </div>
                            <Shield
                              color1={clInfo?.rivalTeam?.color1 || '#1e3a8a'}
                              color2={clInfo?.rivalTeam?.color2 || '#3b82f6'}
                              initial={clInfo?.rivalTeam?.name || clInfo?.rivalName || 'Rival'}
                              size='sm'
                              isFlag={clInfo?.rivalTeam?.isFlag}
                            />
                          </div>
                        </div>
                        <p className='text-[9px] font-bold text-slate-300 text-center pt-1 border-t border-white/5'>
                          {clInfo?.groupName ? `Fase de Grupos · Grupo ${clInfo.groupName}` : `Eliminatoria Directa · ${clInfo?.phaseLabel}`}
                        </p>
                      </div>

                      {!isLeaguePending && !isWcPending && activeInjury && (
                        <div className='bg-red-950/50 border border-red-500/40 rounded-md px-2 py-1 flex items-center gap-2'>
                          <FmInjuryKitIcon size={12} className='text-red-400 shrink-0' />
                          <p className='text-[8px] font-bold text-red-200 leading-tight break-words'>
                            <span className='text-white font-black uppercase'>Baja: -1 {activeInjury.label}</span> · Solo este partido
                          </p>
                        </div>
                      )}

                      {!isLeaguePending && !isWcPending && renderConditionAlerts()}

                      <div className='space-y-1.5'>
                        <div className='grid grid-cols-2 gap-1.5'>
                          <button
                            onClick={() => guardExtremeFatigueMatch('play', 'UEFA Champions League', onPlayChampionsMatch)}
                            className='cn-primary-cta min-h-[38px] py-2 shortland:py-1.5 px-3 rounded-lg text-[11px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                          >
                            <FmMatchBallIcon size={14} className='shrink-0' /> <span>Jugar UCL</span>
                          </button>
                          <button
                            data-sfx='action'
                            onClick={() => guardExtremeFatigueMatch('sim', 'UEFA Champions League', onSimulateChampionsMatch)}
                            className='cn-secondary-cta min-h-[38px] py-2 shortland:py-1.5 px-3 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                          >
                            <FastForward size={13} className='text-blue-300 shrink-0' /> <span>Simular</span>
                          </button>
                        </div>
                        <button
                          onClick={() => { setCompSubTab('cl'); setTab('competitions'); }}
                          className='cn-secondary-cta w-full py-1.5 px-3 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                        >
                          <FmTrophyLaurelIcon size={13} className='text-blue-300 shrink-0' /> <span>Hub Champions League</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* COMPROMISO EUROPEO: UEFA EUROPA LEAGUE (si está pendiente esta semana) */}
                  {isUelPending && (
                    <div className='cn-match-hero-uel rounded-xl p-3 shortland:p-2 space-y-2.5 shortland:space-y-1.5'>
                      <div className='flex items-center justify-between gap-2'>
                        <p className='text-[10.5px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5 leading-tight break-words min-w-0'>
                          <FmFlameIcon size={13} className='text-amber-300 shrink-0' /> UEL · {uelPhaseLabel(uelComp?.phase)}
                        </p>
                        <div className='flex items-center gap-2 shrink-0'>
                          {uelInfo?.rivalTeam && renderH2HButton(
                            uelInfo.rivalTeam,
                            `Europa League · ${uelPhaseLabel(uelComp?.phase)}`,
                            uelInfo?.isHome !== false
                          )}
                          <span className='text-[10px] font-bold text-amber-100/80 tabular-nums shrink-0'>
                            Sem. {displayCareerWeek}/42
                          </span>
                        </div>
                      </div>

                      <div className='bg-black/40 rounded-md px-2 py-1.5 shortland:px-1.5 shortland:py-1 border border-amber-500/25 space-y-1'>
                        <div className='flex items-center justify-between gap-1.5 shortland:gap-1'>
                          <div className='flex items-center gap-1.5 shortland:gap-1 min-w-0 flex-1'>
                            <Shield color1={team?.color1} color2={team?.color2} initial={team?.name} size='sm' isFlag={team?.isFlag} />
                            <div className='min-w-0 flex-1'>
                              <p
                                title={team?.name}
                                aria-label={team?.name}
                                className='text-[10.5px] sm:text-xs font-black uppercase italic text-white leading-tight break-words line-clamp-2'
                              >
                                {team?.name || 'Tu Equipo'}
                              </p>
                              <p className={`mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0 text-[9px] font-black uppercase leading-tight tabular-nums ${activeInjury ? 'text-rose-300' : 'text-amber-300'}`}>
                                <span className='shrink-0'>{uelInfo?.isHome === false ? 'Visitante' : uelInfo?.isHome === true ? 'Local' : 'UEL'}</span>
                                <span className='shrink-0'>{effectiveTactic.att}/{effectiveTactic.opp}/{effectiveTactic.def}</span>
                              </p>
                            </div>
                          </div>
                          <span className='text-[11px] sm:text-xs font-black italic text-amber-200 px-1.5 py-0.5 bg-amber-950/80 rounded-sm border border-amber-400/30 shrink-0'>VS</span>
                          <div className='flex items-center justify-end gap-1.5 shortland:gap-1 min-w-0 flex-1 text-right'>
                            <div className='min-w-0 flex-1'>
                              <p
                                title={uelInfo?.rivalTeam?.name || uelInfo?.rivalName || 'Rival Europeo'}
                                aria-label={uelInfo?.rivalTeam?.name || uelInfo?.rivalName || 'Rival Europeo'}
                                className='text-[10.5px] sm:text-xs font-black uppercase italic text-amber-200 leading-tight break-words line-clamp-2'
                              >
                                {uelInfo?.rivalTeam?.name || uelInfo?.rivalName || 'Rival Europeo'}
                              </p>
                              {uelInfo?.rivalTeam && (
                                <p className='mt-0.5 flex flex-wrap items-center justify-end gap-x-1.5 gap-y-0 text-[9px] font-bold uppercase text-slate-300 leading-tight tabular-nums'>
                                  <span className='shrink-0'>{uelInfo?.isHome === false ? 'Local' : uelInfo?.isHome === true ? 'Visitante' : 'Rival'}</span>
                                  <span className='shrink-0'>{uelInfo.rivalTeam.att}/{uelInfo.rivalTeam.opp}/{uelInfo.rivalTeam.def} (F.{strengthOf(uelInfo.rivalTeam)})</span>
                                </p>
                              )}
                            </div>
                            <Shield
                              color1={uelInfo?.rivalTeam?.color1 || '#d97706'}
                              color2={uelInfo?.rivalTeam?.color2 || '#ea580c'}
                              initial={uelInfo?.rivalTeam?.name || uelInfo?.rivalName || 'Rival'}
                              size='sm'
                              isFlag={uelInfo?.rivalTeam?.isFlag}
                            />
                          </div>
                        </div>
                        <p className='text-[9px] font-bold text-slate-300 text-center pt-1 border-t border-white/5'>
                          Eliminatoria Directa · {uelPhaseLabel(uelComp?.phase)}
                        </p>
                      </div>

                      {!isLeaguePending && !isWcPending && !isClPending && activeInjury && (
                        <div className='bg-red-950/50 border border-red-500/40 rounded-md px-2 py-1 flex items-center gap-2'>
                          <FmInjuryKitIcon size={12} className='text-red-400 shrink-0' />
                          <p className='text-[8px] font-bold text-red-200 leading-tight break-words'>
                            <span className='text-white font-black uppercase'>Baja: -1 {activeInjury.label}</span> · Solo este partido
                          </p>
                        </div>
                      )}

                      {!isLeaguePending && !isWcPending && !isClPending && renderConditionAlerts()}

                      <div className='space-y-1.5'>
                        <div className='grid grid-cols-2 gap-1.5'>
                          <button
                            onClick={() => guardExtremeFatigueMatch('play', 'UEFA Europa League', onPlayUelMatch || onOpenUel)}
                            className='cn-primary-cta min-h-[38px] py-2 shortland:py-1.5 px-3 rounded-lg text-[11px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                          >
                            <FmMatchBallIcon size={14} className='shrink-0' /> <span>Jugar UEL</span>
                          </button>
                          <button
                            data-sfx='action'
                            onClick={() => guardExtremeFatigueMatch('sim', 'UEFA Europa League', onSimulateUelMatch)}
                            className='cn-secondary-cta min-h-[38px] py-2 shortland:py-1.5 px-3 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                          >
                            <FastForward size={13} className='text-amber-300 shrink-0' /> <span>Simular</span>
                          </button>
                        </div>
                        <button
                          onClick={() => { setCompSubTab('uel'); setTab('competitions'); }}
                          className='cn-secondary-cta w-full py-1.5 px-3 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                        >
                          <FmFlameIcon size={13} className='text-amber-300 shrink-0' /> <span>Hub Europa League</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* COMPROMISO EUROPEO: UEFA CONFERENCE LEAGUE (si está pendiente esta semana) */}
                  {isUeclPending && (
                    <div className='rounded-xl p-3 shortland:p-2 space-y-2.5 shortland:space-y-1.5 border border-emerald-400/40 bg-gradient-to-br from-[#062417]/95 via-[#071f14]/90 to-[#04110b]/95 shadow-lg'>
                      <div className='flex items-center justify-between gap-2'>
                        <p className='text-[10.5px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5 leading-tight break-words min-w-0'>
                          <Globe size={13} className='text-emerald-300 shrink-0' /> UECL · {ueclPhaseLabel(ueclComp?.phase)}
                        </p>
                        <div className='flex items-center gap-2 shrink-0'>
                          {ueclInfo?.rivalTeam && renderH2HButton(
                            ueclInfo.rivalTeam,
                            `Conference League · ${ueclPhaseLabel(ueclComp?.phase)}`,
                            ueclInfo?.isHome !== false
                          )}
                          <span className='text-[10px] font-bold text-emerald-100/80 tabular-nums shrink-0'>
                            Sem. {displayCareerWeek}/42
                          </span>
                        </div>
                      </div>

                      <div className='bg-black/40 rounded-md px-2 py-1.5 shortland:px-1.5 shortland:py-1 border border-emerald-500/25 space-y-1'>
                        <div className='flex items-center justify-between gap-1.5 shortland:gap-1'>
                          <div className='flex items-center gap-1.5 shortland:gap-1 min-w-0 flex-1'>
                            <Shield color1={team?.color1} color2={team?.color2} initial={team?.name} size='sm' isFlag={team?.isFlag} />
                            <div className='min-w-0 flex-1'>
                              <p
                                title={team?.name}
                                aria-label={team?.name}
                                className='text-[10.5px] sm:text-xs font-black uppercase italic text-white leading-tight break-words line-clamp-2'
                              >
                                {team?.name || 'Tu Equipo'}
                              </p>
                              <p className={`mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0 text-[9px] font-black uppercase leading-tight tabular-nums ${activeInjury ? 'text-rose-300' : 'text-emerald-300'}`}>
                                <span className='shrink-0'>{ueclInfo?.isHome === false ? 'Visitante' : ueclInfo?.isHome === true ? 'Local' : 'UECL'}</span>
                                <span className='shrink-0'>{effectiveTactic.att}/{effectiveTactic.opp}/{effectiveTactic.def}</span>
                              </p>
                            </div>
                          </div>
                          <span className='text-[11px] sm:text-xs font-black italic text-emerald-200 px-1.5 py-0.5 bg-emerald-950/80 rounded-sm border border-emerald-400/30 shrink-0'>VS</span>
                          <div className='flex items-center justify-end gap-1.5 shortland:gap-1 min-w-0 flex-1 text-right'>
                            <div className='min-w-0 flex-1'>
                              <p
                                title={ueclInfo?.rivalTeam?.name || ueclInfo?.rivalName || 'Rival Europeo'}
                                aria-label={ueclInfo?.rivalTeam?.name || ueclInfo?.rivalName || 'Rival Europeo'}
                                className='text-[10.5px] sm:text-xs font-black uppercase italic text-emerald-200 leading-tight break-words line-clamp-2'
                              >
                                {ueclInfo?.rivalTeam?.name || ueclInfo?.rivalName || 'Rival Europeo'}
                              </p>
                              {ueclInfo?.rivalTeam && (
                                <p className='mt-0.5 flex flex-wrap items-center justify-end gap-x-1.5 gap-y-0 text-[9px] font-bold uppercase text-slate-300 leading-tight tabular-nums'>
                                  <span className='shrink-0'>{ueclInfo?.isHome === false ? 'Local' : ueclInfo?.isHome === true ? 'Visitante' : 'Rival'}</span>
                                  <span className='shrink-0'>{ueclInfo.rivalTeam.att}/{ueclInfo.rivalTeam.opp}/{ueclInfo.rivalTeam.def} (F.{strengthOf(ueclInfo.rivalTeam)})</span>
                                </p>
                              )}
                            </div>
                            <Shield
                              color1={ueclInfo?.rivalTeam?.color1 || '#059669'}
                              color2={ueclInfo?.rivalTeam?.color2 || '#10b981'}
                              initial={ueclInfo?.rivalTeam?.name || ueclInfo?.rivalName || 'Rival'}
                              size='sm'
                              isFlag={ueclInfo?.rivalTeam?.isFlag}
                            />
                          </div>
                        </div>
                        <p className='text-[9px] font-bold text-slate-300 text-center pt-1 border-t border-white/5'>
                          {ueclComp?.phase === 'swiss' ? `Fase de Liga · Jornada ${(ueclComp?.matchday || 0) + 1}/6` : `Eliminatoria · ${ueclPhaseLabel(ueclComp?.phase)}`}
                        </p>
                      </div>

                      {!isLeaguePending && !isWcPending && !isClPending && !isUelPending && activeInjury && (
                        <div className='bg-red-950/50 border border-red-500/40 rounded-md px-2 py-1 flex items-center gap-2'>
                          <FmInjuryKitIcon size={12} className='text-red-400 shrink-0' />
                          <p className='text-[8px] font-bold text-red-200 leading-tight break-words'>
                            <span className='text-white font-black uppercase'>Baja: -1 {activeInjury.label}</span> · Solo este partido
                          </p>
                        </div>
                      )}

                      {!isLeaguePending && !isWcPending && !isClPending && !isUelPending && renderConditionAlerts()}

                      <div className='space-y-1.5'>
                        <div className='grid grid-cols-2 gap-1.5'>
                          <button
                            onClick={() => guardExtremeFatigueMatch('play', 'UEFA Conference League', onPlayUeclMatch || onOpenUecl)}
                            className='cn-primary-cta min-h-[38px] py-2 shortland:py-1.5 px-3 rounded-lg text-[11px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                          >
                            <FmMatchBallIcon size={14} className='shrink-0' /> <span>Jugar UECL</span>
                          </button>
                          <button
                            data-sfx='action'
                            onClick={() => guardExtremeFatigueMatch('sim', 'UEFA Conference League', onSimulateUeclMatch)}
                            className='cn-secondary-cta min-h-[38px] py-2 shortland:py-1.5 px-3 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                          >
                            <FastForward size={13} className='text-emerald-300 shrink-0' /> <span>Simular</span>
                          </button>
                        </div>
                        <button
                          onClick={() => { setCompSubTab('uecl'); setTab('competitions'); }}
                          className='cn-secondary-cta w-full py-1.5 px-3 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                        >
                          <Globe size={13} className='text-emerald-300 shrink-0' /> <span>Hub Conference League</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* COMPROMISO DE COPA NACIONAL (si está pendiente esta semana) */}
                  {isNcPending && (
                    <div className='cn-match-hero-cup rounded-xl p-3 shortland:p-2 space-y-2.5 shortland:space-y-1.5'>
                      <div className='flex items-center justify-between gap-2'>
                        <p className='text-[10.5px] font-bold uppercase tracking-wider text-teal-300 flex items-center gap-1.5 leading-tight break-words min-w-0'>
                          <Trophy size={13} className='text-teal-300 shrink-0' /> {ncComp?.shortName || ncInfo?.compName || 'Copa Nacional'} · {ncPhaseLabel(ncComp?.phase || ncInfo?.phase)}
                        </p>
                        <div className='flex items-center gap-2 shrink-0'>
                          {ncInfo?.rivalTeam && renderH2HButton(
                            ncInfo.rivalTeam,
                            `${ncComp?.name || 'Copa Nacional'} · ${ncPhaseLabel(ncComp?.phase || ncInfo?.phase)}`,
                            ncInfo?.isHome !== false
                          )}
                          <span className='text-[10px] font-bold text-teal-100/80 tabular-nums shrink-0'>
                            Sem. {displayCareerWeek}/42
                          </span>
                        </div>
                      </div>

                      <div className='bg-black/40 rounded-md px-2 py-1.5 shortland:px-1.5 shortland:py-1 border border-teal-500/25 space-y-1'>
                        <div className='flex items-center justify-between gap-1.5 shortland:gap-1'>
                          <div className='flex items-center gap-1.5 shortland:gap-1 min-w-0 flex-1'>
                            <Shield color1={team?.color1} color2={team?.color2} initial={team?.name} size='sm' isFlag={team?.isFlag} />
                            <div className='min-w-0 flex-1'>
                              <p
                                title={team?.name}
                                aria-label={team?.name}
                                className='text-[10.5px] sm:text-xs font-black uppercase italic text-white leading-tight break-words line-clamp-2'
                              >
                                {team?.name || 'Tu Equipo'}
                              </p>
                              <p className={`mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0 text-[9px] font-black uppercase leading-tight tabular-nums ${activeInjury ? 'text-rose-300' : 'text-teal-300'}`}>
                                <span className='shrink-0'>{ncInfo?.isHome === false ? 'Visitante' : 'Local'}</span>
                                <span className='shrink-0'>{effectiveTactic.att}/{effectiveTactic.opp}/{effectiveTactic.def}</span>
                              </p>
                            </div>
                          </div>
                          <span className='text-[11px] sm:text-xs font-black italic text-teal-200 px-1.5 py-0.5 bg-teal-950/80 rounded-sm border border-teal-400/30 shrink-0'>VS</span>
                          <div className='flex items-center justify-end gap-1.5 shortland:gap-1 min-w-0 flex-1 text-right'>
                            <div className='min-w-0 flex-1'>
                              <p
                                title={ncInfo?.rivalTeam?.name || ncInfo?.rivalName || 'Rival Copa'}
                                aria-label={ncInfo?.rivalTeam?.name || ncInfo?.rivalName || 'Rival Copa'}
                                className='text-[10.5px] sm:text-xs font-black uppercase italic text-teal-200 leading-tight break-words line-clamp-2'
                              >
                                {ncInfo?.rivalTeam?.name || ncInfo?.rivalName || 'Rival Copa'}
                              </p>
                              {ncInfo?.rivalTeam && (
                                <p className='mt-0.5 flex flex-wrap items-center justify-end gap-x-1.5 gap-y-0 text-[9px] font-bold uppercase text-slate-300 leading-tight tabular-nums'>
                                  <span className='shrink-0'>{ncInfo?.isHome === false ? 'Local' : 'Visitante'}{ncInfo.rivalTeam.originDiv ? ` · ${ncInfo.rivalTeam.originDiv}ª Div` : ''}</span>
                                  <span className='shrink-0'>{ncInfo.rivalTeam.att}/{ncInfo.rivalTeam.opp}/{ncInfo.rivalTeam.def} (F.{strengthOf(ncInfo.rivalTeam)})</span>
                                </p>
                              )}
                            </div>
                            <Shield
                              color1={ncInfo?.rivalTeam?.color1 || '#0f766e'}
                              color2={ncInfo?.rivalTeam?.color2 || '#14b8a6'}
                              initial={ncInfo?.rivalTeam?.name || ncInfo?.rivalName || 'Rival'}
                              size='sm'
                              isFlag={ncInfo?.rivalTeam?.isFlag}
                            />
                          </div>
                        </div>
                        <p className='text-[9px] font-bold text-slate-300 text-center pt-1 border-t border-white/5'>
                          Eliminatoria a Partido Único · {ncPhaseLabel(ncComp?.phase || ncInfo?.phase)}
                        </p>
                      </div>

                      {!isLeaguePending && !isWcPending && !isClPending && !isUelPending && activeInjury && (
                        <div className='bg-red-950/50 border border-red-500/40 rounded-md px-2 py-1 flex items-center gap-2'>
                          <FmInjuryKitIcon size={12} className='text-red-400 shrink-0' />
                          <p className='text-[8px] font-bold text-red-200 leading-tight break-words'>
                            <span className='text-white font-black uppercase'>Baja: -1 {activeInjury.label}</span> · Solo este partido
                          </p>
                        </div>
                      )}

                      {!isLeaguePending && !isWcPending && !isClPending && !isUelPending && renderConditionAlerts()}

                      <div className='space-y-1.5'>
                        <div className='grid grid-cols-2 gap-1.5'>
                          <button
                            onClick={() => guardExtremeFatigueMatch('play', ncComp?.shortName || ncInfo?.compName || 'Copa Nacional', onPlayNcMatch || (() => { setCompSubTab('nc'); setTab('competitions'); }))}
                            className='cn-primary-cta min-h-[38px] py-2 shortland:py-1.5 px-3 rounded-lg text-[11px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                          >
                            <FmMatchBallIcon size={14} className='shrink-0' /> <span>Jugar Copa</span>
                          </button>
                          <button
                            data-sfx='action'
                            onClick={() => guardExtremeFatigueMatch('sim', ncComp?.shortName || ncInfo?.compName || 'Copa Nacional', onSimulateNcMatch)}
                            className='cn-secondary-cta min-h-[38px] py-2 shortland:py-1.5 px-3 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                          >
                            <FastForward size={13} className='text-teal-300 shrink-0' /> <span>Simular</span>
                          </button>
                        </div>
                        <button
                          onClick={() => { setCompSubTab('nc'); setTab('competitions'); }}
                          className='cn-secondary-cta w-full py-1.5 px-3 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                        >
                          <Trophy size={12} className='text-teal-300 shrink-0' /> <span>Ver Cuadro</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {!isNationalCareer && hasChampionsThisWeek && clInfo?.hasByeThisRound && !clTournamentFinished && (
                    <div className='rounded-md px-2.5 py-1.5 border border-blue-400/35 bg-blue-950/45 flex items-center justify-between gap-2'>
                      <div className='flex items-center gap-2 min-w-0'>
                        <Trophy size={13} className='text-blue-300 shrink-0' />
                        <p className='text-[8.5px] font-bold text-blue-100 leading-tight break-words'>
                          <span className='font-black uppercase text-blue-300'>Clasificado directo (Champions)</span> · Exento en Play-offs, esperas rival en {clPhaseLabel(clInfo.exemptUntilPhase || 'Octavos')}.
                        </p>
                      </div>
                      <button
                        type='button'
                        onClick={() => onOpenChampions && onOpenChampions()}
                        className='px-2 py-0.5 rounded-xs bg-blue-500/20 hover:bg-blue-500/30 text-blue-200 border border-blue-400/40 text-[7.5px] font-black uppercase shrink-0 cursor-pointer'
                      >
                        Ver UCL
                      </button>
                    </div>
                  )}

                  {!isNationalCareer && hasEuropaThisWeek && uelInfo?.hasByeThisRound && !uelFinished && (
                    <div className='rounded-md px-2.5 py-1.5 border border-amber-400/35 bg-amber-950/45 flex items-center justify-between gap-2'>
                      <div className='flex items-center gap-2 min-w-0'>
                        <Flame size={13} className='text-amber-300 shrink-0' />
                        <p className='text-[8.5px] font-bold text-amber-100 leading-tight break-words'>
                          <span className='font-black uppercase text-amber-300'>Clasificado directo (Europa League)</span> · Exento en Play-offs, esperas rival en {uelPhaseLabel(uelInfo.exemptUntilPhase || 'Cuartos')}.
                        </p>
                      </div>
                      <button
                        type='button'
                        onClick={() => onOpenUel && onOpenUel()}
                        className='px-2 py-0.5 rounded-xs bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/40 text-[7.5px] font-black uppercase shrink-0 cursor-pointer'
                      >
                        Ver UEL
                      </button>
                    </div>
                  )}

                  {!isNationalCareer && hasConferenceThisWeek && ueclInfo?.hasByeThisRound && !ueclFinished && (
                    <div className='rounded-md px-2.5 py-1.5 border border-emerald-400/35 bg-emerald-950/45 flex items-center justify-between gap-2'>
                      <div className='flex items-center gap-2 min-w-0'>
                        <Globe size={13} className='text-emerald-300 shrink-0' />
                        <p className='text-[8.5px] font-bold text-emerald-100 leading-tight break-words'>
                          <span className='font-black uppercase text-emerald-300'>Clasificado directo (Conference League)</span> · Exento en Play-offs, esperas rival en {ueclPhaseLabel(ueclInfo.exemptUntilPhase || 'Cuartos')}.
                        </p>
                      </div>
                      <button
                        type='button'
                        onClick={() => onOpenUecl && onOpenUecl()}
                        className='px-2 py-0.5 rounded-xs bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/40 text-[7.5px] font-black uppercase shrink-0 cursor-pointer'
                      >
                        Ver UECL
                      </button>
                    </div>
                  )}

                  {!isNationalCareer && hasNcThisWeek && ncInfo?.hasByeThisRound && !ncFinished && (
                    <div className='rounded-md px-2.5 py-1.5 border border-teal-400/35 bg-teal-950/45 flex items-center justify-between gap-2'>
                      <div className='flex items-center gap-2 min-w-0'>
                        <Trophy size={13} className='text-teal-300 shrink-0' />
                        <p className='text-[8.5px] font-bold text-teal-100 leading-tight break-words'>
                          <span className='font-black uppercase text-teal-300'>Exento en {ncPhaseLabel(ncInfo.phase)} ({ncComp?.shortName || 'Copa'})</span> · Debutas directo en {ncPhaseLabel(ncInfo.exemptUntilPhase || 'Dieciseisavos')}.
                        </p>
                      </div>
                      <button
                        type='button'
                        onClick={() => { setCompSubTab('nc'); setTab('competitions'); }}
                        className='px-2 py-0.5 rounded-xs bg-teal-500/20 hover:bg-teal-500/30 text-teal-200 border border-teal-400/40 text-[7.5px] font-black uppercase shrink-0 cursor-pointer'
                      >
                        Ver Copa
                      </button>
                    </div>
                  )}

                  {/* PARTIDO DE LIGA REGULAR (si está pendiente esta semana) */}
                  {isLeaguePending && (
                    <div className='cn-match-hero rounded-xl p-2.5 sm:p-3 shortland:p-1.5 space-y-2 shortland:space-y-1'>
                      <div className='flex items-center justify-between gap-2'>
                        <p className='text-[10.5px] shortland:text-[9.5px] font-bold uppercase tracking-wider text-emerald-300 leading-tight break-words min-w-0'>
                          <span className='shortland:hidden'>Próximo partido · </span>J.{currentMatchday + 1}/{totalRoundsCount}
                        </p>
                        <div className='flex items-center gap-2 shrink-0'>
                          {rival && renderH2HButton(
                            rival,
                            `${comp?.name || 'Liga'} · J.${currentMatchday + 1}`,
                            isHome,
                            hasLeagueStarted ? (() => {
                              const pos = (standings || []).findIndex((t: any) => t.id === rival?.id) + 1;
                              return pos > 0 ? pos : null;
                            })() : null
                          )}
                          <span className='text-[10px] shortland:text-[9.5px] font-bold text-slate-300 tabular-nums shrink-0'>
                            S.{displayCareerWeek}/42
                          </span>
                        </div>
                      </div>

                      {hasPendingPriorityCupMatch && (
                        <div className='bg-amber-500/10 border border-amber-500/30 rounded-md p-1.5 flex items-center gap-2'>
                          <div className='w-5 h-5 rounded-sm bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0'>
                            <Lock size={11} />
                          </div>
                          <div className='text-left min-w-0'>
                            <p className='text-[9px] font-black uppercase tracking-wider text-amber-300 leading-tight break-words'>
                              Liga en espera · Resuelve {priorityCupLabel}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* BROADCAST CREST-VS-CREST ESTILO VIDEOJUEGO (COMPACTO EN SHORTLAND PARA DEJAR ESPACIO A LA CINTA EN VIVO) */}
                      <div className='bg-black/32 rounded-xl px-2.5 py-2.5 shortland:px-2 shortland:py-1 grid grid-cols-[1fr_auto_1fr] items-center gap-2 shortland:gap-1.5'>
                        <div className='flex flex-col items-center text-center min-w-0 gap-1 shortland:gap-0.5'>
                          <div className='shortland:scale-85 shortland:-my-1'>
                            <Shield color1={team?.color1} color2={team?.color2} initial={team?.name} size='md' isFlag={team?.isFlag} />
                          </div>
                          <p
                            title={team?.name}
                            aria-label={team?.name}
                            className='text-xs sm:text-[13px] shortland:text-[10.5px] font-black uppercase italic text-white leading-tight break-words w-full'
                          >
                            {team?.name || 'Tu Equipo'}
                          </p>
                          <p className={`text-[10px] shortland:text-[9px] font-bold leading-none tabular-nums ${activeInjury ? 'text-rose-300' : 'text-amber-300'}`}>
                            {hasLeagueStarted && position > 0 ? `${position}º · ` : ''}{effectiveTactic.att}/{effectiveTactic.opp}/{effectiveTactic.def}
                          </p>
                        </div>

                        <div className='flex flex-col items-center justify-center gap-0.5 shrink-0 px-1'>
                          <span className='text-base sm:text-lg shortland:text-xs font-black italic text-emerald-300 tracking-widest leading-none drop-shadow-[0_2px_10px_rgba(16,185,129,0.45)]'>
                            VS
                          </span>
                          <span className='text-[8.5px] shortland:text-[7.5px] font-bold uppercase tracking-wider text-slate-400 leading-none'>
                            {isHome ? 'Casa' : 'Fuera'}
                          </span>
                        </div>

                        <div className='flex flex-col items-center text-center min-w-0 gap-1 shortland:gap-0.5'>
                          <div className='shortland:scale-85 shortland:-my-1'>
                            <Shield color1={rival?.color1} color2={rival?.color2} initial={rival?.name} size='md' isFlag={rival?.isFlag} />
                          </div>
                          <p
                            title={rival?.name}
                            aria-label={rival?.name}
                            className='text-xs sm:text-[13px] shortland:text-[10.5px] font-black uppercase italic text-white leading-tight break-words w-full'
                          >
                            {rival?.name || 'Rival'}
                          </p>
                          <p className='text-[10px] shortland:text-[9px] font-semibold text-slate-300 leading-none tabular-nums'>
                            {(() => {
                              const rivalPos = hasLeagueStarted ? (standings || []).findIndex((t: any) => t.id === rival?.id) + 1 : 0;
                              return `${rivalPos > 0 ? `${rivalPos}º · ` : ''}${rival?.att}/${rival?.opp}/${rival?.def}`;
                            })()}
                          </p>
                        </div>
                      </div>

                      {/* Aviso de baja temporal por lesión si aplica */}
                      {activeInjury && (
                        <div className='bg-red-950/50 border border-red-500/40 rounded-md px-2 py-1 flex items-center gap-2'>
                          <FmInjuryKitIcon size={12} className='text-red-400 shrink-0' />
                          <p className='text-[8px] font-bold text-red-200 leading-tight break-words'>
                            <span className='text-white font-black uppercase'>Baja: -1 {activeInjury.label}</span> · Solo este partido
                          </p>
                        </div>
                      )}

                      {renderConditionAlerts()}

                      {hasPendingPriorityCupMatch ? (
                        <div className='space-y-1'>
                          <div className='w-full py-1.5 px-2 rounded-md bg-[#041109]/85 border border-cyan-400/35 text-cyan-200 text-center flex items-center justify-center gap-1.5 text-[8px] font-black uppercase tracking-wider'>
                            <FmLockClosedIcon size={12} className='text-sky-400 shrink-0' />
                            <span className='leading-tight break-words'>
                              {hasPendingEuropeanMatch ? 'Liga en pausa · Resuelve partido continental' : `Liga en pausa · Resuelve ${priorityCupLabel}`}
                            </span>
                          </div>
                          <button
                            onClick={() => {
                              if (isClPending) {
                                onPlayChampionsMatch && onPlayChampionsMatch();
                              } else if (isUelPending) {
                                (onPlayUelMatch || onOpenUel)?.();
                              } else if (isUeclPending) {
                                (onPlayUeclMatch || onOpenUecl)?.();
                              } else if (onPlayNcMatch) {
                                guardExtremeFatigueMatch('play', priorityCupLabel, onPlayNcMatch);
                              } else {
                                setCompSubTab('nc');
                                setTab('competitions');
                              }
                            }}
                            className='cn-primary-cta w-full py-2 rounded-md text-[9.5px] font-black uppercase italic tracking-widest active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                          >
                            <FmMatchBallIcon size={15} className='text-emerald-300' />
                            <span>Ir al Partido de {priorityCupLabel}</span>
                          </button>
                        </div>
                      ) : (
                        <div className='grid grid-cols-2 gap-1.5'>
                          <button
                            onClick={() => guardExtremeFatigueMatch('play', `${comp?.name || 'Liga'} · J.${currentMatchday + 1}`, onPlayMatch)}
                            className='cn-primary-cta min-h-[40px] py-2 shortland:py-1.5 px-3 rounded-lg text-[11px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                          >
                            <FmMatchBallIcon size={14} className='shrink-0' /> <span>Jugar Partido</span>
                          </button>
                          <button
                            data-sfx='action'
                            onClick={() => guardExtremeFatigueMatch('sim', `${comp?.name || 'Liga'} · J.${currentMatchday + 1}`, onSimulateMatch)}
                            className='cn-secondary-cta min-h-[40px] py-2 shortland:py-1.5 px-3 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                          >
                            <FastForward size={13} className='text-emerald-300 shrink-0' /> <span>Simular</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ÚLTIMO RESULTADO INMEDIATAMENTE DEBAJO DEL PRÓXIMO PARTIDO PARA SIMULACIÓN RÁPIDA */}
                  {renderLastPlayedResults()}

                  {/* TÁCTICA RÁPIDA Y ENTRENO/FÍSICO DEBAJO DEL RESULTADO */}
                  {(isWcPending || isClPending || isUelPending || isUeclPending || isNcPending || isLeaguePending) && renderQuickTacticsAndTrainingPanel()}
                </div>

              ) : mainViewMode === 'season_over' ? (() => {
                const summaryStats = isNationalCareer
                  ? (wcModalStats || (team ? computeClubTableStats(team) : null))
                  : (team ? computeClubTableStats(team) : null);
                const isSeasonChampion = isNationalCareer ? Boolean(wcInfo?.champion) : position === 1;
                const isSeasonPromoted = !isNationalCareer && (career.div === 2 || career.div === 3) && position > 0 && position <= 3;
                const wonCl = Boolean(clTournamentFinished && clInfo?.champion);
                const wonUel = Boolean(uelFinished && uelInfo?.champion);
                const wonNc = Boolean(ncFinished && ncInfo?.champion);
                const showHubRow = !isNationalCareer && (isClQualified || isUelQualified || isUeclQualified || ((ncComp || ncInfo) && !ncInfo?.notQualified));

                return (
                  <Panel className={`p-2.5 sm:p-3 relative overflow-hidden space-y-2.5 ${
                    isNationalCareer
                      ? 'border-cyan-400/40 bg-gradient-to-br from-[#061c24]/95 via-[#071f29]/88 to-[#041118]/95'
                      : 'border-amber-500/35 bg-gradient-to-br from-[#071d11]/95 via-[#091f14]/88 to-amber-950/35'
                  }`}>
                    {/* Cabecera Club / Selección */}
                    <div className='flex items-center justify-between gap-2'>
                      <div className='flex items-center gap-2 min-w-0'>
                        <Shield color1={team?.color1} color2={team?.color2} initial={team?.name} size='sm' isFlag={team?.isFlag} />
                        <div className='min-w-0'>
                          <p className={`text-[9.5px] font-black uppercase tracking-widest leading-tight ${isNationalCareer ? 'text-cyan-300' : 'text-amber-300'}`}>
                            {isNationalCareer
                              ? (isWcEliminatedEarly ? `Mundial ${season} · Participación Concluida` : `Copa del Mundo ${season} Finalizada`)
                              : `Temporada ${season} Finalizada · ${comp?.name || 'Liga'}`}
                          </p>
                          <h3 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words mt-0.5'>
                            {team?.name || 'Tu Equipo'}
                          </h3>
                        </div>
                      </div>
                      <div className='text-right shrink-0'>
                        <span className={`text-sm sm:text-base font-black italic tabular-nums ${isSeasonChampion ? 'text-amber-300' : 'text-emerald-300'}`}>
                          {isNationalCareer
                            ? (isSeasonChampion ? '1º' : (wcInfo?.phaseLabel || 'Fin'))
                            : (position > 0 ? `${position}º` : '—')}
                        </span>
                        <p className='text-[9px] font-bold uppercase text-slate-400'>
                          {isNationalCareer ? 'Mundial' : `${career.div || 1}ª Div`}
                        </p>
                      </div>
                    </div>

                    {/* Resumen Numérico Compacto */}
                    {summaryStats && summaryStats.played > 0 && (
                      <div className='grid grid-cols-4 gap-1 bg-black/40 rounded-md p-1.5 border border-white/10 text-center tabular-nums'>
                        <div>
                          <p className='text-[9px] font-bold uppercase text-slate-400'>{isNationalCareer ? 'PJ' : 'PTS'}</p>
                          <p className='text-[11px] font-black text-amber-300'>{isNationalCareer ? summaryStats.played : summaryStats.pts}</p>
                        </div>
                        <div>
                          <p className='text-[9px] font-bold uppercase text-slate-400'>Balance</p>
                          <p className='text-[10.5px] font-black text-white'>{summaryStats.won}-{summaryStats.drawn}-{summaryStats.lost}</p>
                        </div>
                        <div>
                          <p className='text-[9px] font-bold uppercase text-slate-400'>Goles</p>
                          <p className='text-[10.5px] font-black text-slate-200'>{summaryStats.gf}:{summaryStats.ga}</p>
                        </div>
                        <div>
                          <p className='text-[9px] font-bold uppercase text-slate-400'>DG</p>
                          <p className={`text-[10.5px] font-black ${
                            summaryStats.gd > 0 ? 'text-emerald-300' : summaryStats.gd < 0 ? 'text-rose-300' : 'text-slate-300'
                          }`}>{summaryStats.gdText}</p>
                        </div>
                      </div>
                    )}

                    {/* Badges de Hitos / Títulos */}
                    {(isSeasonChampion || isSeasonPromoted || wonCl || wonUel || wonNc) && (
                      <div className='flex flex-wrap items-center justify-center gap-1'>
                        {isSeasonChampion && (
                          <span className='px-2 py-0.5 rounded-xs bg-amber-500/20 border border-amber-400/45 text-[8.5px] font-black uppercase italic text-amber-200 inline-flex items-center gap-1'>
                            <FmTrophyLaurelIcon size={11} className='text-amber-300' />
                            {isNationalCareer ? 'Campeón del Mundo' : 'Campeón de Liga'}
                          </span>
                        )}
                        {isSeasonPromoted && !isSeasonChampion && (
                          <span className='px-2 py-0.5 rounded-xs bg-emerald-500/20 border border-emerald-400/40 text-[8.5px] font-black uppercase italic text-emerald-200'>
                            Ascenso a {career.div === 3 ? '2ª' : '1ª'} Div
                          </span>
                        )}
                        {wonCl && (
                          <span className='px-2 py-0.5 rounded-xs bg-blue-500/20 border border-blue-400/40 text-[8.5px] font-black uppercase italic text-blue-200'>
                            Campeón UCL
                          </span>
                        )}
                        {wonUel && (
                          <span className='px-2 py-0.5 rounded-xs bg-amber-500/20 border border-amber-400/40 text-[8.5px] font-black uppercase italic text-amber-200'>
                            Campeón UEL
                          </span>
                        )}
                        {wonNc && (
                          <span className='px-2 py-0.5 rounded-xs bg-teal-500/20 border border-teal-400/40 text-[8.5px] font-black uppercase italic text-teal-200'>
                            Campeón {ncComp?.shortName || 'Copa'}
                          </span>
                        )}
                      </div>
                    )}

                    {pendingContract && (
                      <div className='px-2.5 py-1.5 rounded-md bg-cyan-950/50 border border-cyan-400/40 flex items-center justify-between gap-2'>
                        <div className='flex items-center gap-1.5 min-w-0'>
                          <FileSignature size={13} className='text-cyan-300 shrink-0' />
                          <span className='text-[8.5px] font-black uppercase tracking-wider text-cyan-200 leading-tight break-words'>
                            Precontrato: {pendingContract.teamName} · Temp. {pendingContract.startSeason}
                          </span>
                        </div>
                        <span className='text-[7.5px] font-black uppercase text-cyan-300 shrink-0'>Confirmado</span>
                      </div>
                    )}

                    <p className='text-[9px] font-bold text-slate-300 text-center leading-snug shortland:hidden'>
                      {pendingContract
                        ? `Acuerdo cerrado con ${pendingContract.teamName} (${pendingContract.compName}). Inicia la Temp. ${pendingContract.startSeason} para tomar el mando.`
                        : isWcEliminatedEarly
                          ? (effectiveContractSigned
                              ? `Continuidad confirmada en ${team?.name || 'tu selección'}. Avanza a la próxima temporada.`
                              : `Participación concluida. Revisa el balance, acepta una oferta${isWorldCupSeason((season || 1) + 1) ? ', sigue en el cargo' : ''} o elige destino.`)
                          : effectiveContractSigned
                            ? (isNationalCareer
                                ? `Continuidad confirmada en ${team?.name || 'tu selección'}. Inicia Temp. ${(season || 1) + 1} para sortear el Mundial.`
                                : `Contrato confirmado para la Temporada ${(season || 1) + 1}.`)
                            : isNationalCareer
                              ? (onContinueWorldCup
                                  ? 'Mundial concluido. Sigue con tu selección, revisa ofertas o elige nuevo proyecto.'
                                  : `Mundial concluido (próx. edición: Temp. ${getNextWorldCupSeason((season || 1) + 1)}). Firma oferta o elige nuevo destino.`)
                              : reviewDone
                                ? `Balance resuelto. Listo para iniciar la Temporada ${(season || 1) + 1}.`
                                : 'Temporada completada. Revisa el balance directivo o inicia la siguiente campaña.'}
                    </p>

                    {/* Acciones Principales */}
                    <div className='space-y-1.5'>
                      {onContinueWorldCup && isNationalCareer && !effectiveContractSigned && (
                        <button
                          onClick={onContinueWorldCup}
                          className='w-full py-2.5 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer cn-primary-cta shadow-md'
                        >
                          <FmGlobeIcon size={14} className='text-emerald-300' />
                          <span>Continuar en {team?.name || 'Selección'} · Próximo Mundial</span>
                        </button>
                      )}

                      {onNewSeason && (
                        <button
                          onClick={isNationalCareer && !effectiveContractSigned ? (onFinishWorldCup || onNewSeason) : onNewSeason}
                          className={`w-full py-2.5 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                            isNationalCareer && !effectiveContractSigned && onContinueWorldCup
                              ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-400/35 shadow-md'
                              : 'cn-primary-cta'
                          }`}
                        >
                          <RotateCcw size={13} className='stroke-[2.5]' />
                          <span>
                            {pendingContract
                              ? `Asumir ${pendingContract.teamName} · Temp. ${pendingContract.startSeason}`
                              : isNationalCareer && !effectiveContractSigned
                                ? 'Finalizar Mundial · Elegir Equipo'
                                : isNationalCareer && effectiveContractSigned
                                  ? `Sortear Mundial T.${(season || 1) + 1}`
                                  : `Iniciar Temporada ${(season || 1) + 1}`}
                          </span>
                        </button>
                      )}

                      <div className='grid grid-cols-2 gap-1.5'>
                        <button
                          onClick={() => { setMarketSubTab('inbox'); setTab('market'); }}
                          className='w-full bg-[#221808]/95 hover:bg-[#33240c] text-amber-200 border border-amber-400/45 py-2 rounded-md text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer'
                        >
                          Buzón {career.offers?.length > 0 && `(${career.offers.length})`}
                        </button>
                        <button
                          onClick={onOpenReview}
                          className='w-full bg-slate-800 hover:bg-slate-700 text-white py-2 rounded-md text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all border border-white/15 cursor-pointer flex items-center justify-center gap-1'
                        >
                          <Award size={12} className='text-amber-300' />
                          <span>{contractSigned || reviewDone ? 'Ver Balance' : 'Balance & Contratos'}</span>
                        </button>
                      </div>

                      {showHubRow && (
                        <div className='flex flex-wrap items-center gap-1.5 pt-0.5'>
                          {isClQualified && (
                            <button
                              onClick={() => { setCompSubTab('cl'); setTab('competitions'); }}
                              className='flex-1 min-w-[90px] bg-blue-950/50 hover:bg-blue-900/50 text-blue-200 py-1.5 px-2 rounded-sm text-[8px] font-black uppercase tracking-wider border border-blue-400/25 flex items-center justify-center gap-1 cursor-pointer'
                            >
                              <FmTrophyLaurelIcon size={12} className='text-blue-300' /> UCL
                            </button>
                          )}
                          {isUelQualified && (
                            <button
                              onClick={() => { setCompSubTab('uel'); setTab('competitions'); }}
                              className='flex-1 min-w-[90px] bg-amber-950/50 hover:bg-amber-900/50 text-amber-200 py-1.5 px-2 rounded-sm text-[8px] font-black uppercase tracking-wider border border-amber-400/25 flex items-center justify-center gap-1 cursor-pointer'
                            >
                              <FmFlameIcon size={12} className='text-amber-300' /> UEL
                            </button>
                          )}
                          {isUeclQualified && (
                            <button
                              onClick={() => { setCompSubTab('uecl'); setTab('competitions'); }}
                              className='flex-1 min-w-[90px] bg-emerald-950/50 hover:bg-emerald-900/50 text-emerald-200 py-1.5 px-2 rounded-sm text-[8px] font-black uppercase tracking-wider border border-emerald-400/25 flex items-center justify-center gap-1 cursor-pointer'
                            >
                              <Globe size={11} className='text-emerald-300' /> UECL
                            </button>
                          )}
                          {(ncComp || ncInfo) && !ncInfo?.notQualified && (
                            <button
                              onClick={() => { setCompSubTab('nc'); setTab('competitions'); }}
                              className='flex-1 min-w-[90px] bg-teal-950/50 hover:bg-teal-900/50 text-teal-200 py-1.5 px-2 rounded-sm text-[8px] font-black uppercase tracking-wider border border-teal-400/25 flex items-center justify-center gap-1 cursor-pointer'
                            >
                              <Trophy size={11} className='text-teal-300' /> {ncComp?.shortName || 'Copa'}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </Panel>
                );

              })() : mainViewMode === 'waiting_post_league' ? (() => {
                const summaryStats = isNationalCareer
                  ? (wcModalStats || (team ? computeClubTableStats(team) : null))
                  : (team ? computeClubTableStats(team) : null);
                const nextAliveCupLabel = isNcAlive
                  ? `${ncComp?.shortName || 'Copa'} (${ncPhaseLabel(ncComp?.phase || ncInfo?.phase)}) · Sem. ${nextNcWeek}`
                  : isClActiveForMe
                    ? `Champions League (${clInfo?.phaseLabel || 'Fase Final'}) · Sem. ${nextClWeek}`
                    : isUelActiveForMe
                      ? `Europa League (${uelPhaseLabel(uelComp?.phase)}) · Sem. ${nextUelWeek}`
                      : isUeclActiveForMe
                        ? `Conference League (${ueclPhaseLabel(ueclComp?.phase)}) · Sem. ${nextUeclWeek}`
                        : null;
                const showHubRow = !isNationalCareer && (isClQualified || isUelQualified || isUeclQualified || ((ncComp || ncInfo) && !ncInfo?.notQualified));

                return (
                  <Panel className={`p-2.5 sm:p-3 relative overflow-hidden space-y-2.5 ${
                    isDetachedClub && pendingContract
                      ? 'border-cyan-400/40 bg-gradient-to-br from-[#061c24]/95 via-[#071f29]/85 to-[#041118]/95'
                      : isNationalCareer
                        ? 'border-cyan-400/35 bg-gradient-to-br from-[#061c24]/95 via-[#071f29]/85 to-[#041118]/95'
                        : 'border-emerald-400/30 bg-gradient-to-br from-[#071c11]/95 via-[#092014]/88 to-[#05140b]/95'
                  }`}>
                    {/* Cabecera Post-Liga / Esperando Precontrato */}
                    <div className='flex items-center justify-between gap-2'>
                      <div className='flex items-center gap-2 min-w-0'>
                        {isDetachedClub && pendingContract ? (
                          <Shield color1={pendingContract.color1} color2={pendingContract.color2} initial={pendingContract.teamName} size='sm' isFlag={pendingContract.isFlag} />
                        ) : (
                          <Shield color1={team?.color1} color2={team?.color2} initial={team?.name} size='sm' isFlag={team?.isFlag} />
                        )}
                        <div className='min-w-0'>
                          <p className={`text-[8px] font-black uppercase tracking-widest leading-tight ${isDetachedClub && pendingContract ? 'text-cyan-300' : isNationalCareer ? 'text-cyan-300' : 'text-emerald-300'}`}>
                            {isDetachedClub && pendingContract
                              ? `Precontrato Firmado · Inicio Temp. ${pendingContract.startSeason}`
                              : isNationalCareer
                                ? 'Mundial Concluido'
                                : `Liga Concluida · ${comp?.name || 'Liga'}`}
                          </p>
                          <h3 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words mt-0.5'>
                            {isDetachedClub && pendingContract ? pendingContract.teamName : (team?.name || 'Tu Equipo')}
                          </h3>
                        </div>
                      </div>
                      <span className='px-2 py-0.5 rounded-sm bg-slate-800/90 text-amber-200 border border-amber-400/30 text-[8.5px] font-black uppercase tabular-nums shrink-0'>
                        {isDetachedClub && pendingContract
                          ? `Sem. ${displayCareerWeek}/42`
                          : isNationalCareer
                            ? `Sem. ${displayCareerWeek}/42`
                            : `${position > 0 ? `${position}º · ` : ''}Sem. ${displayCareerWeek}/42`}
                      </span>
                    </div>

                    {pendingContract && (
                      <div className='px-2.5 py-1.5 rounded-md bg-cyan-950/45 border border-cyan-400/35 flex items-center justify-between gap-2 text-left'>
                        <div className='flex items-center gap-1.5 min-w-0'>
                          <FileSignature size={13} className='text-cyan-300 shrink-0' />
                          <span className='text-[8.5px] font-bold text-cyan-100 leading-tight break-words'>
                            {isDetachedClub
                              ? `A la espera del cierre de temporada para debutar con ${pendingContract.teamName} en la Temp. ${pendingContract.startSeason}.`
                              : `Precontrato confirmado: tomarás ${pendingContract.teamName} al iniciar la Temp. ${pendingContract.startSeason}.`}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Resumen compacto de liga/mundial */}
                    {!isDetachedClub && summaryStats && summaryStats.played > 0 && (
                      <div className='grid grid-cols-4 gap-1 bg-black/35 rounded-md p-1.5 border border-white/10 text-center tabular-nums'>
                        <div>
                          <p className='text-[9px] font-bold uppercase text-slate-400'>{isNationalCareer ? 'PJ' : 'PTS'}</p>
                          <p className='text-[11px] font-black text-amber-300'>{isNationalCareer ? summaryStats.played : summaryStats.pts}</p>
                        </div>
                        <div>
                          <p className='text-[9px] font-bold uppercase text-slate-400'>Balance</p>
                          <p className='text-[10.5px] font-black text-white'>{summaryStats.won}-{summaryStats.drawn}-{summaryStats.lost}</p>
                        </div>
                        <div>
                          <p className='text-[9px] font-bold uppercase text-slate-400'>Goles</p>
                          <p className='text-[10.5px] font-black text-slate-200'>{summaryStats.gf}:{summaryStats.ga}</p>
                        </div>
                        <div>
                          <p className='text-[9px] font-bold uppercase text-slate-400'>DG</p>
                          <p className={`text-[10.5px] font-black ${
                            summaryStats.gd > 0 ? 'text-emerald-300' : summaryStats.gd < 0 ? 'text-rose-300' : 'text-slate-300'
                          }`}>{summaryStats.gdText}</p>
                        </div>
                      </div>
                    )}

                    {/* Cita pendiente del usuario si sigue vivo en Copa/Europa */}
                    {!isDetachedClub && nextAliveCupLabel && (
                      <div className='px-2.5 py-1.5 rounded-md bg-amber-500/15 border border-amber-400/35 flex items-center justify-between gap-2 text-left'>
                        <span className='text-[9.5px] font-black uppercase tracking-wider text-amber-200 leading-tight break-words'>
                          Tu próxima cita: {nextAliveCupLabel}
                        </span>
                      </div>
                    )}

                    {/* Bloque de avance del calendario global */}
                    {!allLeaguesFinished ? (
                      <div className='p-2.5 bg-slate-950/60 rounded-md border border-amber-500/30 space-y-2 text-left'>
                        <div className='flex items-center justify-between gap-2'>
                          <div className='flex items-center gap-2 min-w-0'>
                            <div className='w-6 h-6 rounded-sm bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30 shrink-0'>
                              <Globe size={13} />
                            </div>
                            <div className='min-w-0'>
                              <p className='text-[9px] font-black uppercase tracking-widest text-emerald-400 leading-tight'>
                                Otras ligas en curso · J.{currentGlobalMd}/{maxLeagueRounds}
                              </p>
                              <p className='text-[9.5px] font-bold text-slate-200 leading-tight'>
                                {isNationalCareer
                                  ? 'Avanza hasta el cierre de las ligas de clubes.'
                                  : `Liga completada (${totalRoundsCount} J.). Avanza o simula el resto.`}
                              </p>
                            </div>
                          </div>
                          <span className='px-1.5 py-0.5 rounded-sm bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[9px] font-black uppercase shrink-0 tabular-nums'>
                            {remainingGlobalMatchdays} J.
                          </span>
                        </div>
                        <div className='grid grid-cols-2 gap-1.5'>
                          <button
                            onClick={onSimulateGlobalMatchday || onSimulateWorld}
                            className='w-full cn-primary-cta py-2 px-2 rounded-md text-[8.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
                          >
                            <Dices size={12} className='shrink-0' /> Sim. Semana {displayCareerWeek}
                          </button>
                          <button
                            onClick={onSimulateAllRemainingLeagues}
                            className='w-full bg-slate-800/80 hover:bg-slate-700/80 text-slate-100 py-2 px-2 rounded-md text-[8.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 border border-white/15 cursor-pointer'
                          >
                            <FastForward size={12} className='text-sky-300 shrink-0' /> Sim. Resto ({remainingGlobalMatchdays} J)
                          </button>
                        </div>
                      </div>
                    ) : careerCurrentWeek <= 42 && (onSimulateGlobalMatchday || onSimulateWorld) ? (
                      <div className='p-2.5 bg-slate-950/60 rounded-md border border-sky-400/35 space-y-2 text-left'>
                        <div className='min-w-0'>
                          <p className='text-[8px] font-black uppercase tracking-widest text-sky-300 leading-tight'>
                            Calendario Oficial · Semana {displayCareerWeek}/42
                          </p>
                          <p className='text-[9.5px] font-bold text-slate-200 leading-tight mt-0.5'>
                            {!ncFinished
                              ? `Pendiente: Final ${ncComp?.name || 'Copa Nacional'} (Sem. 38)`
                              : !uelFinished
                                ? 'Pendiente: Final UEFA Europa League (Sem. 39)'
                                : !clTournamentFinished
                                  ? 'Pendiente: Final UEFA Champions League (Sem. 41)'
                                  : isWorldCupActive(allComps?.['C2'])
                                    ? 'Pendiente: Copa del Mundo en curso (Sem. 42)'
                                    : 'Pendiente: Cierre de Temporada (Sem. 42)'}
                          </p>
                        </div>
                        <button
                          onClick={onSimulateGlobalMatchday || onSimulateWorld}
                          className='cn-primary-cta w-full py-2 px-3 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                        >
                          <FastForward size={13} /> {displayCareerWeek >= 42 ? 'Cerrar Semana 42 → Fin de Temporada' : `Avanzar Semana ${displayCareerWeek} → ${displayCareerWeek + 1}`}
                        </button>
                      </div>
                    ) : null}

                    {/* Accesos rápidos a torneos y oficinas */}
                    {showHubRow && (
                      <div className='flex flex-wrap items-center gap-1.5'>
                        {isClQualified && (
                          <button
                            onClick={() => { setCompSubTab('cl'); setTab('competitions'); }}
                            className='flex-1 min-w-[90px] bg-blue-950/50 hover:bg-blue-900/50 text-blue-200 py-1.5 px-2 rounded-sm text-[8px] font-black uppercase tracking-wider border border-blue-400/25 flex items-center justify-center gap-1 cursor-pointer'
                          >
                            <FmTrophyLaurelIcon size={12} className='text-blue-300' /> UCL {clTournamentFinished ? '(Fin)' : ''}
                          </button>
                        )}
                        {isUelQualified && (
                          <button
                            onClick={() => { setCompSubTab('uel'); setTab('competitions'); }}
                            className='flex-1 min-w-[90px] bg-amber-950/50 hover:bg-amber-900/50 text-amber-200 py-1.5 px-2 rounded-sm text-[8px] font-black uppercase tracking-wider border border-amber-400/25 flex items-center justify-center gap-1 cursor-pointer'
                          >
                            <FmFlameIcon size={12} className='text-amber-300' /> UEL {uelFinished ? '(Fin)' : ''}
                          </button>
                        )}
                        {isUeclQualified && (
                          <button
                            onClick={() => { setCompSubTab('uecl'); setTab('competitions'); }}
                            className='flex-1 min-w-[90px] bg-emerald-950/50 hover:bg-emerald-900/50 text-emerald-200 py-1.5 px-2 rounded-sm text-[8px] font-black uppercase tracking-wider border border-emerald-400/25 flex items-center justify-center gap-1 cursor-pointer'
                          >
                            <Globe size={11} className='text-emerald-300' /> UECL {ueclFinished ? '(Fin)' : ''}
                          </button>
                        )}
                        {(ncComp || ncInfo) && !ncInfo?.notQualified && (
                          <button
                            onClick={() => { setCompSubTab('nc'); setTab('competitions'); }}
                            className='flex-1 min-w-[90px] bg-teal-950/50 hover:bg-teal-900/50 text-teal-200 py-1.5 px-2 rounded-sm text-[8px] font-black uppercase tracking-wider border border-teal-400/25 flex items-center justify-center gap-1 cursor-pointer'
                          >
                            <Trophy size={11} className='text-teal-300' /> {ncComp?.shortName || 'Copa'} {ncFinished ? '(Fin)' : ''}
                          </button>
                        )}
                      </div>
                    )}

                    <div className='grid grid-cols-2 gap-1.5'>
                      <button
                        onClick={() => { setMarketSubTab('inbox'); setTab('market'); }}
                        className='w-full bg-[#221808]/95 hover:bg-[#33240c] text-amber-200 border border-amber-400/45 py-2 rounded-md text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer'
                      >
                        Buzón {career.offers?.length > 0 && `(${career.offers.length})`}
                      </button>
                      <button
                        onClick={onOpenReview}
                        className='w-full bg-slate-800 hover:bg-slate-700 text-white py-2 rounded-md text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all border border-white/10 cursor-pointer flex items-center justify-center gap-1'
                      >
                        <Award size={12} className='text-amber-300' /> Ver Balance
                      </button>
                    </div>
                  </Panel>
                );

              })() : careerCurrentWeek <= 42 && !isNationalCareer ? (
                <Panel className='p-2.5 sm:p-3 border-emerald-500/30 bg-gradient-to-br from-slate-900/90 via-emerald-950/30 to-slate-900/90 text-center space-y-2.5'>
                  <div className='flex items-center justify-center gap-2'>
                    <div className='w-8 h-8 rounded-md bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center shrink-0'>
                      <CheckCircle size={16} />
                    </div>
                    <h3 className='text-xs sm:text-sm font-black uppercase italic tracking-wider text-white'>
                      Jornada Semana {displayCareerWeek} Finalizada
                    </h3>
                  </div>
                  <p className='text-[9.5px] font-bold text-slate-300 max-w-md mx-auto shortland:hidden'>
                    Partidos de la fecha completados. Avanza a la siguiente semana.
                  </p>
                  <button
                    data-sfx='action'
                    onClick={onSimulateGlobalMatchday || onSimulateWorld || onSimulateMatch}
                    className='cn-primary-cta w-full py-2 rounded-md text-[10px] font-black uppercase italic tracking-widest shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                  >
                    <FastForward size={14} /> {displayCareerWeek >= 42 ? 'Cerrar Semana 42 → Fin de Temporada' : `Avanzar a Semana ${displayCareerWeek + 1}`}
                  </button>
                </Panel>
              ) : (
                <Panel className='p-2.5 sm:p-3 border-slate-700/60 bg-gradient-to-br from-slate-900/90 to-slate-950/90 space-y-2'>
                  <div className='flex items-center justify-between gap-2'>
                    <div className='flex items-center gap-2 min-w-0'>
                      <div className='w-7 h-7 rounded-sm bg-slate-800 text-amber-400 flex items-center justify-center border border-white/10 shrink-0'>
                        <Calendar size={14} />
                      </div>
                      <div className='min-w-0'>
                        <p className='text-[8.5px] font-black uppercase tracking-widest text-amber-400'>
                          Semana {careerCurrentWeek} de 42
                        </p>
                        <p className='text-[9.5px] font-bold text-slate-200 leading-snug'>
                          {isNationalCareer
                            ? (wcInfo?.awaitingFinal
                              ? '¡Clasificado a la Gran Final! · Sem. 42'
                              : isWcAlive
                                ? `Calendario FIFA · Próximo Mundial Sem. ${nextWcWeek || 42}`
                                : 'Selección Eliminada · Balance Desbloqueado')
                            : 'Ventana de Gestión y Entreno'}
                        </p>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-sm border text-[7.5px] font-black uppercase tracking-wider shrink-0 ${
                      isNationalCareer && wcInfo?.awaitingFinal
                        ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                        : 'bg-slate-800 text-slate-300 border-white/10'
                    }`}>
                      {isNationalCareer && wcInfo?.awaitingFinal ? 'En Final' : 'Sin Partido'}
                    </span>
                  </div>

                  <p className='text-[8.5px] font-bold text-slate-300 leading-snug shortland:hidden'>
                    {isNationalCareer
                      ? (wcInfo?.awaitingFinal
                        ? 'Ya estás en la Gran Final. Resuelve el 3º Puesto para jugar por el título.'
                        : isWcAlive
                          ? `Avanza a tu próximo partido del Mundial en Sem. ${nextWcWeek || 42}.`
                          : 'Mundial concluido para tu selección. Abre el balance o simula el cierre.')
                      : 'Sin jornada liguera por copas europeas o parón FIFA. Entrena o avanza la semana.'}
                  </p>

                  <div className='grid grid-cols-2 gap-1.5'>
                    <button
                      data-sfx='action'
                      onClick={
                        isNationalCareer
                          ? (onAdvanceToNextWcMatch || onSimulateAllRemainingLeagues || onSimulateGlobalMatchday || onSimulateWorld || onSimulateMatch)
                          : (onSimulateGlobalMatchday || onSimulateWorld || onSimulateMatch)
                      }
                      className='col-span-2 cn-primary-cta py-2 px-2.5 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                    >
                      <FastForward size={13} className='shrink-0' />
                      <span>
                        {isNationalCareer
                          ? (wcInfo?.awaitingFinal
                            ? 'Ir a la Gran Final'
                            : isWcAlive
                              ? `Próximo Partido · Sem. ${nextWcWeek || 42}`
                              : careerCurrentWeek >= 42
                                ? 'Cerrar Semana 42'
                                : careerCurrentWeek === 41
                                  ? 'Ir a Semana 42'
                                  : 'Ir al Cierre de Temporada')
                          : 'Avanzar Semana'}
                      </span>
                    </button>
                    {isWcEliminated ? (
                      <button
                        onClick={onOpenReview}
                        className='bg-cyan-950/75 hover:bg-cyan-900/75 text-cyan-100 py-2 px-2 rounded-md text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 border border-cyan-400/40 cursor-pointer'
                      >
                        <Award size={12} className='shrink-0' /> <span>Ver balance</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => setShowDrillModal(true)}
                        disabled={hasTrainedThisMatchday}
                        className='bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-35 disabled:pointer-events-none text-amber-300 py-2 px-2 rounded-md text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 border border-amber-500/40 cursor-pointer'
                      >
                        <Dices size={12} className='shrink-0' /> <span>{hasTrainedThisMatchday ? 'Entreno Hecho' : 'Entreno 1D6'}</span>
                      </button>
                    )}
                    <button
                      onClick={() => { setMarketSubTab('jobs'); setTab('market'); }}
                      className='bg-slate-800 hover:bg-slate-700 text-slate-200 py-2 px-2 rounded-md text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 border border-white/10 cursor-pointer'
                    >
                      <FmBriefcaseIcon size={14} className='text-sky-300' /> <span>Empleo</span>
                    </button>
                  </div>
                </Panel>
              )}

              {/* CARD(S) DE ÚLTIMO(S) PARTIDO(S) DISPUTADO(S) EN MODOS SIN PARTIDO PENDIENTE */}
              {mainViewMode !== 'pending_match' && renderLastPlayedResults()}
            </div>

                    <Panel className='shrink-0 land:shrink land:h-full land:min-h-0 land:col-span-5 shortland:col-span-6 flex flex-col land:overflow-hidden p-2 sm:p-2.5'>
                      {/* SELECTOR FTS UNIFICADO: EVITA SCROLL ANIDADO Y DA ACCESO INSTANTÁNEO A TABLA, OBJETIVOS Y PRENSA */}
                      <div className='grid grid-cols-3 gap-1 bg-black/38 p-1 rounded-lg shrink-0'>
                        <button
                          type='button'
                          onClick={() => setRightPanelTab('table')}
                          title='Tabla de posiciones'
                          aria-label='Tabla'
                          className={`px-1.5 py-1.5 rounded-md text-[10.5px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                            rightPanelTab === 'table'
                              ? 'bg-emerald-500/22 text-white shadow-sm'
                              : 'text-slate-300 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          <BarChart3 size={13} className={rightPanelTab === 'table' ? 'text-emerald-300 shrink-0' : 'shrink-0'} />
                          <span className='shortland:hidden'>Tabla</span>
                          <span className='text-[10px] font-black text-emerald-300 tabular-nums'>
                            {hasLeagueStarted && position ? `${position}º` : (standings || []).length || 20}
                          </span>
                        </button>

                        <button
                          type='button'
                          onClick={() => setRightPanelTab('board')}
                          title='Directiva y objetivos'
                          aria-label='Directiva'
                          className={`px-1.5 py-1.5 rounded-md text-[10.5px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                            rightPanelTab === 'board'
                              ? 'bg-amber-500/22 text-white shadow-sm'
                              : 'text-slate-300 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          {boardConfidence.score >= 70 ? (
                            <CheckCircle size={13} className={`shrink-0 ${boardConfidence.score >= 85 ? 'text-emerald-400' : 'text-sky-400'}`} />
                          ) : boardConfidence.score >= 50 ? (
                            <TrendingUp size={13} className='shrink-0 text-amber-400' />
                          ) : (
                            <AlertTriangle size={13} className='shrink-0 text-rose-400' />
                          )}
                          <span className='shortland:hidden'>Directiva</span>
                          <span className='text-[10px] font-black text-amber-300 tabular-nums'>
                            {boardConfidence.score}%
                          </span>
                        </button>

                        <button
                          type='button'
                          onClick={() => setRightPanelTab('news')}
                          title='Prensa y noticias'
                          aria-label='Prensa'
                          className={`px-1.5 py-1.5 rounded-md text-[10.5px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                            rightPanelTab === 'news'
                              ? 'bg-white/14 text-white shadow-sm'
                              : 'text-slate-300 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          <Megaphone size={13} className={rightPanelTab === 'news' ? 'text-amber-300 shrink-0' : 'shrink-0'} />
                          <span className='shortland:hidden'>Prensa</span>
                          <span className='text-[10px] font-black text-slate-200 tabular-nums'>
                            {news.length}
                          </span>
                        </button>
                      </div>

                      {/* CUERPO ÚNICO SCROLLEABLE EN HORIZONTAL (EN PORTRAIT FLUYE CON EL SCROLL GENERAL SIN PATINAR) */}
                      <div className='flex-1 min-h-0 land:overflow-y-auto land:overscroll-y-contain land:touch-pan-y custom-scrollbar pt-1.5 pb-2 pr-0.5'>
                        {rightPanelTab === 'table' && (
                          <div className='space-y-1'>
                            <div className='flex items-center justify-between gap-1.5 px-0.5 pb-1'>
                              <div className='min-w-0'>
                                <p className='text-[9.5px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1 whitespace-nowrap'>
                                  <BarChart3 size={11} className='shrink-0' />{' '}
                                  {isNationalCareer
                                    ? `${wcGroup?.name || 'Mundial'} · ${wcGroupStandings.length || 4} sel.`
                                    : `${career.div || 1}ª Div · ${(standings || []).length} clubes`}
                                </p>
                                <p className='text-[8.5px] font-bold text-slate-400'>Toca un club para ver su ficha</p>
                              </div>
                              <button
                                type='button'
                                onClick={() => { setCompSubTab(isNationalCareer ? 'wc' : 'table'); setTab('competitions'); }}
                                className='px-2 py-0.5 rounded-sm bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-[9px] font-black uppercase tracking-wider flex items-center gap-1 active:scale-95 transition-all cursor-pointer shrink-0'
                              >
                                Completa <ArrowRight size={9} />
                              </button>
                            </div>
                            <div className='space-y-0.5'>
                              <div className='grid grid-cols-[26px_1fr_24px_30px_30px] gap-1 px-1.5 py-1 border-b border-emerald-400/20 text-[9px] font-black uppercase text-slate-300 sticky top-0 bg-[#092214]/95 z-10'>
                                <span>#</span>
                                <span>{isNationalCareer ? 'Sel.' : 'Club'}</span>
                                <span className='text-center'>PJ</span>
                                <span className='text-center'>DG</span>
                                <span className='text-right text-amber-300'>Pts</span>
                              </div>
                              {(() => {
                                const rows = isNationalCareer ? wcGroupStandings : (standings || []);
                                const leagueHist = career.div === 3 ? (comp?.history3 || []) : career.div === 2 ? (comp?.history2 || []) : (comp?.history || []);
                                const careerTableDeltas = !isNationalCareer
                                  ? computeStandingsPositionDeltas(rows, leagueHist)
                                  : {};
                                return rows.map((t, idx) => {
                                  const rank = idx + 1;
                                  const zone = isNationalCareer
                                    ? { rankClass: rank <= 2 ? 'text-emerald-400' : 'text-slate-400' }
                                    : getLeagueZoneMeta(rank, rows.length || 20, career.div || 1, career.compId);
                                  const gd = (t.gf || 0) - (t.ga || 0);
                                  const isMine = t.id === career.teamId || (team?.name && t.name === team.name);
                                  const move = !isNationalCareer && t?.id != null ? careerTableDeltas[String(t.id)] : undefined;
                                  return (
                                    <button
                                      type='button'
                                      key={t.id}
                                      onClick={() => openTeamSpotlight({
                                        name: t.name,
                                        color1: t.color1,
                                        color2: t.color2,
                                        isFlag: t.isFlag,
                                        logoUrl: t.logoUrl,
                                        crestStyle: t.crestStyle
                                      })}
                                      title={`Ver ficha de ${t.name}`}
                                      className={`w-full text-left grid grid-cols-[26px_1fr_24px_30px_30px] items-center gap-1 px-1.5 py-1 rounded-sm transition-colors cursor-pointer ${
                                        isMine ? 'bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40' : idx % 2 ? 'bg-black/25 hover:bg-emerald-900/35' : 'hover:bg-emerald-900/35'
                                      }`}
                                    >
                                      <span className={`flex items-center gap-[3px] text-[9.5px] font-black tabular-nums ${zone.rankClass}`}>
                                        <span className='min-w-[12px]'>{rank}</span>
                                        {!isNationalCareer && (
                                          <StandingsMovementArrow direction={move?.direction} delta={move?.delta} />
                                        )}
                                      </span>
                                      <div className='flex items-center gap-1.5 min-w-0'>
                                        <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' isFlag={t.isFlag} />
                                        <span className={`text-[10px] font-black uppercase italic leading-tight break-words ${isMine ? 'text-amber-300' : 'text-white'}`}>{t.name}</span>
                                      </div>
                                      <span className='text-[9.5px] font-bold text-slate-300 tabular-nums text-center'>{t.p}</span>
                                      <span className={`text-[9.5px] font-bold tabular-nums text-center ${gd > 0 ? 'text-emerald-300' : gd < 0 ? 'text-rose-300' : 'text-slate-400'}`}>
                                        {formatGoalDiff(t.gf, t.ga)}
                                      </span>
                                      <span className='text-[10px] font-black text-emerald-400 tabular-nums text-right'>{t.pts}</span>
                                    </button>
                                  );
                                });
                              })()}
                            </div>
                            {isNationalCareer && wcActiveTie?.rivalTeam && (
                              <button
                                type='button'
                                onClick={() => { setCompSubTab('wcBracket'); setTab('competitions'); }}
                                className='w-full mt-1.5 px-2 py-1.5 rounded-sm bg-cyan-950/60 hover:bg-cyan-900/60 border border-cyan-400/35 flex items-center justify-between gap-2 transition-all active:scale-[0.99] cursor-pointer'
                              >
                                <div className='flex items-center gap-1.5 min-w-0'>
                                  <span className='text-[9px] font-black uppercase text-cyan-300 shrink-0'>
                                    {wcActiveTie.compactLabel}
                                  </span>
                                  <Shield
                                    color1={wcActiveTie.rivalTeam.color1}
                                    color2={wcActiveTie.rivalTeam.color2}
                                    initial={wcActiveTie.rivalTeam.name}
                                    size='xs'
                                    isFlag={wcActiveTie.rivalTeam.isFlag ?? true}
                                  />
                                  <span className='text-[9.5px] font-black uppercase italic text-white leading-tight break-words'>
                                    vs {wcActiveTie.rivalTeam.name}
                                  </span>
                                </div>
                                <span className='text-[9px] font-black uppercase text-amber-300 flex items-center gap-0.5 shrink-0'>
                                  Llaves <ArrowRight size={9} />
                                </span>
                              </button>
                            )}
                          </div>
                        )}

                        {rightPanelTab === 'board' && (
                          <div className='space-y-2'>
                            <div className='bg-black/35 rounded-md p-2 border border-amber-500/20 space-y-1.5'>
                              <div className='flex items-center justify-between gap-2'>
                                <div className='flex items-center gap-1.5 min-w-0'>
                                  {boardConfidence.score >= 85 ? (
                                    <CheckCircle size={15} className='text-emerald-400 shrink-0' />
                                  ) : boardConfidence.score >= 70 ? (
                                    <CheckCircle size={15} className='text-sky-400 shrink-0' />
                                  ) : boardConfidence.score >= 50 ? (
                                    <TrendingUp size={15} className='text-amber-400 shrink-0' />
                                  ) : (
                                    <AlertTriangle size={15} className='text-rose-400 shrink-0' />
                                  )}
                                  <span className='text-xs font-black italic text-white tabular-nums'>{boardConfidence.score}%</span>
                                  <span className='text-[8.5px] font-black uppercase text-amber-300'>
                                    {coreMet}/{coreObjectives.length} OK
                                  </span>
                                </div>
                                <button
                                  type='button'
                                  onClick={() => { setCareerSubTab('objectives'); setTab('career'); }}
                                  className='px-2 py-0.5 rounded-sm bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 text-amber-300 text-[8.5px] font-black uppercase tracking-wider flex items-center gap-1 active:scale-95 transition-all shrink-0 cursor-pointer'
                                >
                                  Detalle <ArrowRight size={9} />
                                </button>
                              </div>
                              <div className='h-2 w-full bg-slate-800 rounded-sm overflow-hidden'>
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${boardConfidence.score}%` }}
                                  className={`h-full rounded-sm ${
                                    boardConfidence.score >= 85
                                      ? 'bg-gradient-to-r from-emerald-500 to-green-400'
                                      : boardConfidence.score >= 70
                                      ? 'bg-gradient-to-r from-sky-500 to-cyan-400'
                                      : boardConfidence.score >= 50
                                      ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                                      : 'bg-gradient-to-r from-red-500 to-rose-400'
                                  }`}
                                />
                              </div>
                              {career.activeUltimatum && !career.fired && (
                                <div className='flex items-center justify-between gap-1.5 pt-1 border-t border-amber-500/20 text-[8.5px] font-black text-rose-300'>
                                  <span className='flex items-center gap-1 leading-tight break-words min-w-0'>
                                    <Flame size={10} className='shrink-0' /> Ultimátum: {career.activeUltimatum.pointsEarned}/{career.activeUltimatum.targetPoints} pts
                                  </span>
                                  <span className='shrink-0 text-slate-300'>
                                    {career.activeUltimatum.matchesLeft} part.
                                  </span>
                                </div>
                              )}
                              {career.activeBoardChallenge && !career.fired && (
                                <div className='flex items-center justify-between gap-1.5 pt-1 border-t border-amber-500/20 text-[8.5px] font-black text-amber-300'>
                                  <span className='flex items-center gap-1 leading-tight break-words min-w-0'>
                                    <Sparkles size={10} className='shrink-0' /> Reto: {career.activeBoardChallenge.pointsEarned}/{career.activeBoardChallenge.targetPoints} pts
                                  </span>
                                  <span className='shrink-0 text-slate-300'>
                                    {career.activeBoardChallenge.matchesLeft} part.
                                  </span>
                                </div>
                              )}
                              {career.activePromise && !career.fired && (
                                <div className='flex items-center justify-between gap-1.5 pt-1 border-t border-emerald-500/20 text-[8.5px] font-black text-emerald-300'>
                                  <span className='flex items-center gap-1 leading-tight break-words min-w-0'>
                                    <CheckCircle size={10} className='shrink-0' /> Promesa: {career.activePromise.currentValue}/{career.activePromise.targetValue} {career.activePromise.unitLabel}
                                  </span>
                                  <span className='shrink-0 text-slate-300'>
                                    {Math.max(0, (career.activePromise.windowMatches || 0) - (career.activePromise.matchesPlayed || 0))} part.
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* TARJETAS VISUALES CON ICONOS DE ESTADO (SIN TEXTOS CORTADOS) */}
                            <div className='grid grid-cols-2 gap-1.5'>
                              {objectives.map((obj, i) => {
                                const isDone = obj.done || obj.status === 'completed';
                                const isOnTrack = obj.status === 'on_track';
                                const isAtRisk = obj.status === 'at_risk';
                                const CategoryIcon =
                                  obj.key === 'position' || obj.key === 'nationalCup' ? Trophy :
                                  obj.key === 'wins' ? Flame :
                                  obj.key === 'development' ? Dumbbell :
                                  obj.key === 'continental' || obj.key === 'champions' || obj.key === 'europaLeague' || obj.key === 'europaLeagueRepescado' || obj.key === 'championsSpot' || obj.key === 'wc_phase' ? Globe :
                                  Star;
                                const shortTitle =
                                  obj.key === 'position' ? 'Liga' :
                                  obj.key === 'nationalCup' ? 'Copa' :
                                  obj.key === 'wins' ? 'Victorias' :
                                  obj.key === 'development' ? 'Plantilla' :
                                  obj.key === 'champions' || obj.key === 'championsSpot' ? 'Champions' :
                                  obj.key === 'europaLeague' || obj.key === 'europaLeagueRepescado' ? 'Europa L.' :
                                  obj.key === 'wc_phase' ? 'Mundial' :
                                  obj.key === 'continental' ? 'Europa' :
                                  'Prestigio';
                                const StatusIcon = isDone
                                  ? CheckCircle
                                  : isOnTrack
                                  ? TrendingUp
                                  : isAtRisk
                                  ? AlertTriangle
                                  : AlertOctagon;
                                const statusColor = isDone
                                  ? 'text-emerald-400'
                                  : isOnTrack
                                  ? 'text-sky-400'
                                  : isAtRisk
                                  ? 'text-amber-400'
                                  : 'text-rose-400';
                                const barColor = isDone
                                  ? 'from-emerald-500 to-green-400'
                                  : isOnTrack
                                  ? 'from-sky-500 to-cyan-400'
                                  : isAtRisk
                                  ? 'from-amber-500 to-yellow-400'
                                  : 'from-rose-500 to-red-400';

                                return (
                                  <button
                                    key={i}
                                    type='button'
                                    onClick={() => { setCareerSubTab('objectives'); setTab('career'); }}
                                    title={obj.label}
                                    className='text-left bg-black/40 hover:bg-black/60 rounded-md p-2 border border-white/10 space-y-1.5 transition-all active:scale-95 cursor-pointer'
                                  >
                                    <div className='flex items-center justify-between gap-1'>
                                      <div className='flex items-center gap-1.5 min-w-0'>
                                        <span className='w-5 h-5 rounded-sm bg-slate-800/90 border border-white/10 flex items-center justify-center shrink-0'>
                                          <CategoryIcon size={11} className='text-amber-300' />
                                        </span>
                                        <span className='text-[9px] font-black uppercase text-white whitespace-nowrap'>{shortTitle}</span>
                                      </div>
                                      <StatusIcon size={14} className={`${statusColor} shrink-0`} aria-label={obj.statusLabel} />
                                    </div>
                                    <div className='flex items-center justify-between gap-1 text-[9px] font-black tabular-nums'>
                                      <span className='text-slate-300'>{obj.currentValue}</span>
                                      <span className='text-amber-300'>{obj.targetValue}</span>
                                    </div>
                                    <div className='h-1.5 w-full bg-slate-800 rounded-sm overflow-hidden'>
                                      <div
                                        className={`h-full rounded-sm bg-gradient-to-r ${barColor}`}
                                        style={{ width: `${Math.max(8, Math.min(100, obj.progress || 0))}%` }}
                                      />
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {rightPanelTab === 'news' && (
                          <div className='space-y-1.5'>
                            <div className='flex items-center justify-between gap-1.5 px-0.5 pb-0.5 flex-wrap'>
                              <p className='text-[9.5px] font-black uppercase tracking-widest text-amber-400 flex items-center gap-1'>
                                <Megaphone size={11} /> Titulares y Prensa
                              </p>
                              <div className='flex items-center gap-1 shrink-0'>
                                {otherLeagueEvents.length > 0 && (
                                  <button
                                    type='button'
                                    onClick={() => {
                                      setNewsFilter('OTRAS_LIGAS');
                                      setShowCareerNewsModal(true);
                                    }}
                                    className='px-2 py-0.5 rounded-sm bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 text-[9px] font-black uppercase tracking-wider flex items-center gap-1 active:scale-95 transition-all cursor-pointer shrink-0'
                                  >
                                    Otras Ligas ({otherLeagueEvents.length})
                                  </button>
                                )}
                                <button
                                  type='button'
                                  onClick={() => {
                                    setNewsFilter('ALL');
                                    setShowCareerNewsModal(true);
                                  }}
                                  className='px-2 py-0.5 rounded-sm bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/35 text-amber-200 text-[9px] font-black uppercase tracking-wider flex items-center gap-1 active:scale-95 transition-all cursor-pointer shrink-0'
                                >
                                  Edición ({news.length}) <ArrowRight size={9} />
                                </button>
                              </div>
                            </div>
                            {inlineNews.map((item) => {
                              const sectionStyle =
                                item.section === 'PRIMICIA' ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' :
                                item.section === 'PREVIA' ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' :
                                item.section === 'LO QUE PASÓ' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' :
                                item.section === 'EUROPA' ? 'bg-blue-500/20 text-blue-300 border-blue-500/40' :
                                item.section === 'MERCADO' ? 'bg-purple-500/20 text-purple-300 border-purple-500/40' :
                                'bg-amber-500/20 text-amber-300 border-amber-500/40';
                              const leadDialogue = item.dialogues?.[0];
                              return (
                                <button
                                  type='button'
                                  key={item.id}
                                  onClick={() => setShowCareerNewsModal(true)}
                                  className='w-full text-left bg-black/35 hover:bg-black/50 rounded-md p-2 border border-white/10 transition-all cursor-pointer block'
                                  style={{ borderLeftColor: item.team?.color1 || '#f59e0b', borderLeftWidth: '3px' }}
                                >
                                  <div className='flex items-center justify-between gap-1.5 flex-wrap mb-1'>
                                    <div className='flex items-center gap-1 flex-wrap'>
                                      <span className={`text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded-sm border ${sectionStyle}`}>
                                        {item.section}
                                      </span>
                                      <span className='text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded-sm bg-slate-800/90 text-slate-200 border border-white/10'>
                                        {item.tag}
                                      </span>
                                    </div>
                                    <NewsIcon type={item.type} />
                                  </div>
                                  <p className='text-[10.5px] font-black italic text-white leading-snug'>{item.title}</p>
                                  <p className='text-[9.5px] font-semibold text-slate-300 mt-0.5 leading-snug'>{item.desc}</p>
                                  {leadDialogue && (
                                    <div className='mt-1.5 bg-[#041109]/85 rounded px-2 py-1 border-l-2 border-amber-400/60'>
                                      <p className='text-[9px] font-black uppercase text-amber-300 flex items-center gap-1'>
                                        <MessageCircle size={9} /> {leadDialogue.speaker} · <span className='text-slate-400'>{leadDialogue.role}</span>
                                      </p>
                                      <p className='text-[9px] italic font-semibold text-slate-200 leading-snug mt-0.5'>{leadDialogue.quote}</p>
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </Panel>
                  </div>
        </div>
      </div>

      {/* PESTAÑAS SECUNDARIAS EN VENTANA MODAL CON SCROLL INTERNO */}
      <AnimatePresence>
        {tab !== 'main' && (
          <GameModal
            title={
              tab === 'squad' ? 'Plantilla y Táctica' :
              tab === 'competitions' ? 'Torneos y Clasificación' :
              tab === 'market' ? 'Mercado y Buzón' :
              'Carrera y Objetivos'
            }
            subtitle={`${team?.name || ''} · T${season} Sem. ${displayCareerWeek}/42`}
            onClose={() => setTab('main')}
            maxWidth='max-w-4xl'
            bgKind={tab === 'squad' ? 'squad' : tab === 'market' ? 'careerMarket' : tab === 'career' ? 'careerTab' : undefined}
          >
            <div className='space-y-2.5 shortland:space-y-1.5'>
          {tab === 'career' && (
            <CareerObjectivesTab
              career={career}
              team={team}
              careerSubTab={careerSubTab}
              setCareerSubTab={setCareerSubTab}
              coreMet={coreMet}
              coreObjectives={coreObjectives}
              boardConfidence={boardConfidence}
              isNationalCareer={isNationalCareer}
              divisionLabel={`${comp?.name || 'Liga'} · ${career.div || 1}ª Div`}
              base={base}
              effectiveTactic={effectiveTactic}
              activeInjury={activeInjury}
              onSetBoardStrictness={onSetBoardStrictness}
              moraleStatus={moraleStatus}
              moraleArrow={moraleArrow}
              moraleMods={moraleMods}
              fatigueStatus={fatigueStatus}
              fatigueArrow={fatigueArrow}
              fatigueMods={fatigueMods}
              onMoraleTalk={onMoraleTalk}
              objectives={objectives}
              position={position}
              standings={standings}
              onOpenTrainingModal={() => setShowTrainingModal(true)}
              onOpenSquadTab={() => setTab('squad')}
              onOpenTableTab={() => { setCompSubTab('table'); setTab('competitions'); }}
              onOpenJobsTab={() => { setMarketSubTab('jobs'); setTab('market'); }}
              onOpenArchiveModal={() => setShowArchiveModal(true)}
              onOpenDeleteCareerModal={() => setShowDeleteCareerModal(true)}
              onOpenWcPalmares={() => setShowWcHistoryModal(true)}
              onStartPromise={onStartPromise}
              onDismissResolvedPromise={onDismissResolvedPromise}
              onToggleTrait={onToggleTrait}
              pastCareersCount={pastCareers?.length || 0}
              ui={ui}
            />
          )}

          {tab === 'squad' && (
            <CareerSquadTab
              totalTeamStrength={totalTeamStrength}
              base={base}
              options={options}
              career={career}
              onSetTactic={onSetTactic}
              team={team}
              tier={tier}
              Shield={Shield}
              isWcEliminated={isWcEliminated}
              hasTrainedThisMatchday={hasTrainedThisMatchday}
              onOpenTrainingModal={() => setShowTrainingModal(true)}
              onOpenDrillModal={() => setShowDrillModal(true)}
              onToggleRotation={onToggleRotation}
              onRestSquad={onRestSquad}
            />
          )}

          {tab === 'competitions' && (
            <CareerCompetitionsTab
              isNationalCareer={isNationalCareer}
              compSubTab={compSubTab}
              setCompSubTab={setCompSubTab}
              wcInfo={wcInfo}
              wcBracketData={wcBracketData}
              wcComp={wcComp}
              wcGroup={wcGroup}
              wcGroupStandings={wcGroupStandings}
              hasLeagueStarted={hasLeagueStarted}
              position={position}
              isClQualified={isClQualified}
              clPhaseText={clPhaseText}
              isUelQualified={isUelQualified}
              uelPhaseText={uelPhaseText}
              isUeclQualified={isUeclQualified}
              ueclPhaseText={ueclPhaseText}
              ncId={ncId}
              ncInfo={ncInfo}
              ncComp={ncComp}
              ncPhaseText={ncPhaseText}
              allComps={allComps}
              onOpenNc={onOpenNc}
              onPlayNcMatch={onPlayNcMatch ? () => guardExtremeFatigueMatch('play', ncComp?.shortName || ncInfo?.compName || 'Copa Nacional', onPlayNcMatch) : null}
              onSimulateNcMatch={onSimulateNcMatch ? () => guardExtremeFatigueMatch('sim', ncComp?.shortName || ncInfo?.compName || 'Copa Nacional', onSimulateNcMatch) : null}
              isNcDate={isNcDate}
              nextNcWeek={nextNcWeek}
              comp={comp}
              career={career}
              calendarMonths={calendarMonths}
              filteredCalendarMonths={filteredCalendarMonths}
              calendarFilter={calendarFilter}
              setCalendarFilter={setCalendarFilter}
              log={log}
              matchCounts={matchCounts}
              totalRoundsCount={totalRoundsCount}
              calendarAnchor={calendarAnchor}
              scrollCalendarToKey={scrollCalendarToKey}
              calendarScrollRef={calendarScrollRef}
              calendarItemRefs={calendarItemRefs}
              team={team}
              Shield={Shield}
              FormBadges={FormBadges}
              clComp={clComp}
              clInfo={clInfo}
              uelComp={uelComp}
              uelInfo={uelInfo}
              ueclComp={ueclComp}
              ueclInfo={ueclInfo}
              isGlobalSeasonOver={isGlobalSeasonOver}
              onNewSeason={onNewSeason}
              onBackToMain={() => setTab('main')}
              onOpenDrillModal={() => setShowDrillModal(true)}
              onOpenTrainingModal={() => setShowTrainingModal(true)}
              onSetTactic={onSetTactic}
              isChampionsDate={isChampionsDate}
              isClDrawWeek={isClDrawWeek}
              careerCurrentWeek={careerCurrentWeek}
              nextClWeek={nextClWeek}
              isEuropaDate={isEuropaDate}
              nextUelWeek={nextUelWeek}
              isConferenceDate={isConferenceDate}
              nextUeclWeek={nextUeclWeek}
              standings={standings}
              currentMatchday={currentMatchday}
              onOpenWcHistory={() => setShowWcHistoryModal(true)}
              ui={ui}
            />
          )}

          {tab === 'market' && (
            <CareerMarketTab
              marketWindow={marketWindow}
              careerCurrentWeek={careerCurrentWeek}
              marketSubTab={marketSubTab}
              setMarketSubTab={setMarketSubTab}
              marketVacancies={marketVacancies}
              career={career}
              dynamicRumors={dynamicRumors}
              Shield={Shield}
              isMarketOpen={isMarketOpen}
              seasonState={seasonState}
              team={team}
              handleApplyToJob={handleApplyToJob}
              onArchiveAndResetCareer={onArchiveAndResetCareer}
              setPendingSigningOffer={setPendingSigningOffer}
              onRejectOffer={onRejectOffer}
              rejectionDiagnostic={rejectionDiagnostic}
              spells={spells}
              getOfferTiming={getOfferTiming}
            />
          )}
            </div>
          </GameModal>
        )}
      </AnimatePresence>

      {/* MODAL DE HISTORIAL DE LEYENDA (POPUP DESDE CABECERA) */}
      <AnimatePresence>
        {showLegendModal && (
          <CareerLegendProfile
            career={career}
            team={team}
            onClose={() => setShowLegendModal(false)}
            ui={ui}
            isModal={true}
            onOpenArchiveModal={() => {
              setShowLegendModal(false);
              setShowArchiveModal(true);
            }}
            onOpenDeleteCareerModal={() => {
              setShowLegendModal(false);
              setShowDeleteCareerModal(true);
            }}
            onOpenWcPalmares={() => {
              setShowLegendModal(false);
              setShowWcHistoryModal(true);
            }}
            pastCareersCount={pastCareers?.length || 0}
          />
        )}
      </AnimatePresence>

      {/* MODAL COMPLETO DE PRENSA DE CARRERA (PRIMICIAS, LA PREVIA, LO QUE PASÓ Y DIÁLOGOS) */}
      <AnimatePresence>
        {showCareerNewsModal && (
          <CareerPressNewsModal
            team={team}
            isNationalCareer={isNationalCareer}
            season={season}
            displayCareerWeek={displayCareerWeek}
            wcComp={wcComp}
            wcInfo={wcInfo}
            comp={comp}
            leaguePlayed={leaguePlayed}
            news={news}
            otherLeagueEvents={otherLeagueEvents}
            newsFilter={newsFilter}
            setNewsFilter={setNewsFilter}
            onClose={() => setShowCareerNewsModal(false)}
          />
        )}
      </AnimatePresence>

      {/* MODAL DE LIGA TERMINADA */}
      <EndSeasonModal
        isOpen={showEndSeasonModal}
        onClose={() => setShowEndSeasonModal(false)}
        onGoToInbox={() => { setMarketSubTab('inbox'); setTab('market'); }}
        onOpenReview={onOpenReview}
        onOpenUel={() => {
          setShowEndSeasonModal(false);
          if (onOpenUel) onOpenUel();
          setTab('main');
        }}
        onNewSeason={isGlobalSeasonOver ? (isNationalCareer && !effectiveContractSigned ? (onFinishWorldCup || onNewSeason) : onNewSeason) : undefined}
        onContinueWorldCup={isNationalCareer && onContinueWorldCup ? onContinueWorldCup : undefined}
        contractSigned={effectiveContractSigned}
        pendingContractTeam={pendingContract ? { teamName: pendingContract.teamName, startSeason: pendingContract.startSeason } : null}
        isClQualified={isClQualified}
        championsFinished={championsFinished}
        isUelQualified={isUelQualified && !!uelInfo?.alive}
        uelFinished={uelFinished || !!uelInfo?.eliminated}
        isUeclQualified={isUeclQualified && !!ueclInfo?.alive}
        ueclFinished={ueclFinished || !!ueclInfo?.eliminated}
        onOpenUecl={() => {
          setShowEndSeasonModal(false);
          if (onOpenUecl) onOpenUecl();
          setTab('main');
        }}
        compId={isNationalCareer ? 'C2' : career.compId}
        allLeaguesFinished={allLeaguesFinished}
        isGlobalSeasonOver={isGlobalSeasonOver}
        team={team}
        position={position}
        totalTeams={standings?.length || 20}
        objectivesMet={coreMet}
        objectivesTotal={coreObjectives.length}
        season={season}
        isChampion={isNationalCareer ? Boolean(wcInfo?.champion) : position === 1}
        isPromoted={!isNationalCareer && (career.div === 2 || career.div === 3) && position <= 3}
        offersCount={career.offers?.length || 0}
        standings={isNationalCareer ? [] : standings}
        isDiv2={!isNationalCareer && career.div === 2}
        div={!isNationalCareer ? (career.div || 1) : 1}
        compName={comp?.name}
        isWorldCup={isNationalCareer}
        wcPhaseLabel={wcInfo?.phaseLabel}
        wcStats={wcModalStats}
        isEliminatedEarly={isWcEliminatedEarly}
        ui={ui}
      />

      {/* CONFIRMACIÓN DE FIRMA DESDE BUZÓN */}
      <AnimatePresence>
        {pendingSigningOffer && (() => {
          const timing = getOfferTiming(pendingSigningOffer);
          const bonus = signingRepBonus({ fromTier: career.tier || 1, toTier: pendingSigningOffer.tier || 1 });
          const baseNote = timing.mode === 'next_season'
            ? (career.fired
                ? `Firmarás un precontrato de ${CONTRACT_SEASONS} temporadas y asumirás el mando de ${pendingSigningOffer.teamName} al inicio de la Temp. ${timing.startSeason}. Tu reputación viaja contigo.`
                : `Firmarás un precontrato de ${CONTRACT_SEASONS} temporadas: finalizarás esta campaña en ${team?.name} y asumirás ${pendingSigningOffer.teamName} al inicio de la Temp. ${timing.startSeason}. Tu reputación viaja contigo; los PE del club actual no.`)
            : `Firmarás ${CONTRACT_SEASONS} temporadas y dejarás ${team?.name}. Tu reputación viaja contigo; los PE del club actual no.`;
          return (
            <ConfirmSignModal
              title={timing.mode === 'next_season' ? '¿Firmar precontrato?' : '¿Firmar nuevo contrato?'}
              teamName={pendingSigningOffer.teamName}
              takeoverBadge={timing.badgeLabel}
              detail={`${pendingSigningOffer.compName} · ${pendingSigningOffer.compId === 'C2' ? 'Selección Nacional' : `${pendingSigningOffer.div || 1}ª División`} · Tier ${pendingSigningOffer.tier}`}
              contractObjectives={pendingSigningOffer.contractObjectives || []}
              note={bonus > 0 ? `${baseNote} Plus por dar el salto: +${bonus} de reputación.` : baseNote}
              onCancel={() => setPendingSigningOffer(null)}
              onConfirm={() => {
                const o = pendingSigningOffer;
                setPendingSigningOffer(null);
                onAcceptOffer && onAcceptOffer(o);
              }}
            />
          );
        })()}
      </AnimatePresence>

      {/* MODAL DE ALERTA EMERGENTE DE RESOLUCIÓN DE CANDIDATURA */}
      <ApplicationResolutionModal
        isOpen={!!career.pendingAppResolutionModal}
        resolution={career.pendingAppResolutionModal}
        career={career}
        takeoverTiming={career.pendingAppResolutionModal?.offer ? getOfferTiming(career.pendingAppResolutionModal.offer) : null}
        onAccept={(offer) => {
          if (onDismissAppResolutionModal) onDismissAppResolutionModal();
          if (onAcceptOffer) {
            onAcceptOffer(offer);
          }
        }}
        onReject={(offer) => {
          if (onDismissAppResolutionModal) onDismissAppResolutionModal();
          if (onRejectAppResolution) {
            onRejectAppResolution(offer);
          }
        }}
        onDecideLater={(offer) => {
          if (onDismissAppResolutionModal) onDismissAppResolutionModal();
          if (onDecideLaterAppOffer) {
            onDecideLaterAppOffer(offer);
          }
          setToastMessage(`Propuesta de ${offer.teamName} guardada en tu buzón (vigencia: 2 semanas).`);
        }}
        onDismiss={() => {
          if (onDismissAppResolutionModal) {
            onDismissAppResolutionModal();
          }
        }}
        ui={ui}
      />

      {/* MODAL DE CONFIRMACIÓN DE ENVÍO DE CANDIDATURA */}
      <AnimatePresence>
        {submissionModal && (
          <div className='fixed inset-0 z-[80] bg-[#030c06]/55 flex items-center justify-center p-2.5 sm:p-4'>
            <motion.div
              initial={{ scale: 0.96, y: 8, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.12 }}
              role='dialog'
              aria-modal='true'
              aria-label='Candidatura Registrada'
              className='relative w-full max-w-sm land:max-w-md max-h-[95dvh] bg-[#06180d]/82 sim-modal-shell rounded-md border border-cyan-400/45 p-3.5 sm:p-4 shadow-2xl space-y-2.5 overflow-hidden'
            >
              <ModalBackgroundLayer kind='market' />
              <div className='relative z-10 flex items-center gap-2.5 pb-2 border-b border-white/10'>
                <div className='w-9 h-9 rounded-sm bg-sky-500/20 text-sky-300 border border-sky-500/35 flex items-center justify-center shrink-0'>
                  <FmBriefcaseIcon size={18} className='text-sky-300' />
                </div>
                <div className='min-w-0 text-left'>
                  <span className='px-1.5 py-0.5 rounded-xs bg-sky-500/20 text-sky-300 border border-sky-500/35 text-[9px] font-black uppercase tracking-wider'>
                    Candidatura Registrada
                  </span>
                  <h3 className='text-sm sm:text-base font-black uppercase italic text-white leading-tight break-words mt-0.5'>
                    {submissionModal.teamName}
                  </h3>
                  <p className='text-[9.5px] font-bold text-slate-300 uppercase leading-tight break-words'>
                    {submissionModal.compName} · Tier {submissionModal.tier}
                  </p>
                </div>
              </div>

              <div className='relative z-10 bg-black/45 rounded-sm p-2.5 border border-white/10 space-y-1.5 text-left'>
                <div className='flex items-center gap-1.5 text-sky-300 text-[9px] font-black uppercase'>
                  <Clock size={12} /> Evaluación: 3 Semanas
                </div>
                <p className='text-[10px] font-bold text-slate-200 leading-snug'>
                  La junta de <strong>{submissionModal.teamName}</strong> evaluará tu trayectoria durante <strong>3 semanas</strong> y recibirás la resolución en pantalla.
                </p>
              </div>

              <button
                type='button'
                onClick={() => setSubmissionModal(null)}
                className='relative z-10 w-full cn-primary-cta py-2.5 rounded-sm text-[10px] font-black uppercase italic tracking-widest active:scale-95 transition-all cursor-pointer'
              >
                Entendido
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODALES DE ENTRENAMIENTO */}
      <TrainingModal
        isOpen={showTrainingModal}
        onClose={() => setShowTrainingModal(false)}
        team={team}
        career={career}
        maxLeagueStrength={maxLeagueStrength}
        onApplyStats={onApplyTrainingStats || onSpendPE}
        ui={ui}
      />

      <TrainingDrillModal
        isOpen={showDrillModal}
        onClose={() => setShowDrillModal(false)}
        career={career}
        team={team}
        onApplyDrillResult={onApplyDrillResult}
        onRestSquad={onRestSquad}
        hasTrainedThisMatchday={hasTrainedThisMatchday}
        ui={ui}
      />

      {/* MODAL DE HISTORIAL DE CARRERAS FINALIZADAS */}
      <CareerHistoryArchiveModal
        isOpen={showArchiveModal}
        onClose={() => setShowArchiveModal(false)}
        pastCareers={pastCareers}
        onDeletePastCareer={onDeletePastCareer}
        ui={ui}
      />

      {/* MODAL DE PALMARÉS DE LA COPA DEL MUNDO */}
      {showWcHistoryModal && (
        <ChampionsHistoryModal
          compId='C2'
          div={1}
          title='Palmarés · Copa del Mundo'
          championsHistory={allComps?.C2?.championsHistory || wcComp?.championsHistory || []}
          archive={archive}
          comps={allComps || {}}
          showTopWinners={true}
          onClose={() => setShowWcHistoryModal(false)}
        />
      )}

      {/* MODAL DE ELIMINACIÓN / REINICIO DE PROYECTO */}
      <DeleteCareerModal
        isOpen={showDeleteCareerModal}
        onClose={() => setShowDeleteCareerModal(false)}
        career={career}
        team={team}
        onArchiveAndReset={() => {
          setShowDeleteCareerModal(false);
          onArchiveAndResetCareer && onArchiveAndResetCareer();
        }}
        onHardDelete={() => {
          setShowDeleteCareerModal(false);
          onDeleteCareer && onDeleteCareer();
        }}
        ui={ui}
      />

      {/* MODAL CARA A CARA (H2H) */}
      <CareerH2HModal
        isOpen={Boolean(h2hModalContext?.rival)}
        onClose={() => setH2HModalContext(null)}
        team={team}
        rival={h2hModalContext?.rival}
        isHome={Boolean(h2hModalContext?.isHome)}
        competitionLabel={h2hModalContext?.competitionLabel || comp?.name || 'Liga'}
        myPosition={hasLeagueStarted && position > 0 ? position : null}
        rivalPosition={h2hModalContext?.rivalPosition ?? null}
        myTactic={effectiveTactic}
        record={getH2HSummary(career.h2h, team?.name, h2hModalContext?.rival?.name, allComps, season)}
        Shield={Shield}
      />

      {/* MODAL CONFIRMACIÓN POR FATIGA EXTREMA */}
      <AnimatePresence>
        {pendingExtremeFatigueAction && (
          <div className='fixed inset-0 z-[85] bg-[#030c06]/75 flex items-center justify-center p-2.5 sm:p-4 overflow-hidden'>
            <motion.div
              data-testid='extreme-fatigue-confirm-modal'
              initial={{ scale: 0.96, y: 8, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
              className='relative w-full max-w-md bg-[#0b130e]/95 sim-modal-shell rounded-lg border border-rose-500/50 p-3.5 sm:p-4 shadow-2xl space-y-3'
            >
              <div className='flex items-start gap-2.5 pb-2 border-b border-white/10'>
                <div className='w-9 h-9 rounded-md bg-rose-500/20 border border-rose-500/45 flex items-center justify-center shrink-0'>
                  <img
                    src={fatigueArrow.src}
                    alt={fatigueArrow.label}
                    className='w-5 h-5 rounded-full object-contain select-none'
                  />
                </div>
                <div className='min-w-0'>
                  <p className='text-[9.5px] font-black uppercase tracking-widest text-rose-300'>
                    Alerta de Sobrecarga · {pendingExtremeFatigueAction.label}
                  </p>
                  <h4 className='text-sm font-black uppercase italic text-white leading-tight mt-0.5'>
                    Fatiga Extrema al {fatigueStatus.score}%
                  </h4>
                </div>
              </div>

              <div className='bg-rose-950/40 rounded-md p-2.5 border border-rose-500/35 space-y-1.5 text-[10.5px] font-semibold text-rose-100 leading-snug'>
                <p>
                  Tu plantilla está al límite físico y no tiene la <strong>Rotación activa</strong>. Si disputas este partido así:
                </p>
                <ul className='space-y-0.5 text-[10px] text-rose-200 list-disc pl-4'>
                  <li><strong>-1 {fatigueMods.fatiguePenaltyAttr?.toUpperCase() || 'DEF'}</strong> temporal y <strong>Último Aliento bloqueado</strong> en este duelo.</li>
                  <li>
                    <strong>{Math.round(getExtremeFatigueInjuryChance(fatigueStatus.score) * 100)}% de probabilidad de lesión muscular</strong> (-1 atributo para el próximo partido{career.medicalImmunityWeeks > 0 ? ', aunque hoy te cubre tu inmunidad médica' : ''}).
                  </li>
                  <li><strong>-3% de moral</strong> adicional por forzar al vestuario exhausto.</li>
                </ul>
              </div>

              <div className='space-y-1.5'>
                {!hasTrainedThisMatchday && onRestSquad && (
                  <button
                    type='button'
                    data-testid='extreme-fatigue-rest-btn'
                    onClick={() => {
                      onRestSquad();
                      setPendingExtremeFatigueAction(null);
                    }}
                    className='w-full py-2 px-3 rounded-md bg-emerald-950/85 hover:bg-emerald-900 text-emerald-200 border border-emerald-400/50 text-[10px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer'
                  >
                    <BatteryCharging size={14} /> Descansar Hoy (-{FATIGUE_REST_RECOVERY}% Fatiga) y Posponer
                  </button>
                )}

                {onToggleRotation && (
                  <button
                    type='button'
                    data-testid='extreme-fatigue-rotate-btn'
                    onClick={() => {
                      const run = pendingExtremeFatigueAction.proceed;
                      setPendingExtremeFatigueAction(null);
                      if (career?.fatigueRotationActive) {
                        run();
                      } else {
                        pendingPostRotateRunRef.current = run;
                        onToggleRotation();
                      }
                    }}
                    className='w-full py-2 px-3 rounded-md bg-sky-600/35 hover:bg-sky-600/50 text-white border border-sky-400/60 text-[10px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer'
                  >
                    <RefreshCw size={13} /> Activar Rotación (-1 ATT · -{FATIGUE_ROTATION_RELIEF}% Fat.) y {pendingExtremeFatigueAction.mode === 'play' ? 'Jugar' : 'Simular'}
                  </button>
                )}

                <div className='grid grid-cols-2 gap-1.5 pt-0.5'>
                  <button
                    type='button'
                    data-testid='extreme-fatigue-cancel-btn'
                    onClick={() => setPendingExtremeFatigueAction(null)}
                    className='py-2 px-2.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/15 text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer'
                  >
                    Cancelar
                  </button>
                  <button
                    type='button'
                    data-testid='extreme-fatigue-proceed-btn'
                    onClick={() => {
                      const run = pendingExtremeFatigueAction.proceed;
                      setPendingExtremeFatigueAction(null);
                      run();
                    }}
                    className='py-2 px-2.5 rounded-md bg-rose-700/85 hover:bg-rose-600 text-white border border-rose-400/50 text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer'
                  >
                    {pendingExtremeFatigueAction.mode === 'play' ? 'Jugar así' : 'Simular así'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

