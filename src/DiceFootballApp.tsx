import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Play, Pause, RotateCcw, FastForward, Trophy, Shield as ShieldIcon, 
  Settings, ChevronLeft, ChevronRight, Dices, FolderOpen, Check, History, 
  Flame, Award, Edit3, X, Shuffle, ArrowRight, UserCheck, AlertCircle, 
  Trash2, Globe, Sparkles, TrendingUp, HelpCircle, Newspaper, Dice6, 
  Dice1, Dice2, Dice3, Dice4, Dice5, Eye, Swords, Star, Calendar, 
  Volume2, VolumeX, BarChart3, Clock, AlertTriangle, ArrowUpRight, 
  ArrowDownRight, CheckCircle2, ChevronDown, Flag, Users,
  Megaphone, ArrowUpCircle, ArrowDownCircle, Wand2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';

import { playClick, playBackClick, playActionClick, playSigningSound, playGoalCheer, stopGoalCheer, initAudioLifecycle, resolveButtonSfxKind, resumeAudioEngine } from '@/lib/audio';
import { initFullscreenLifecycle } from '@/lib/fullscreen';
import { initScreenWakeLockLifecycle } from '@/lib/screenWakeLock';
import { 
  getPresetStatsForTeam, getAuthenticTeamStats, restoreClubOriginalStatsInComps 
} from '@/lib/teamStats';
import { 
  APP_ID, LEAGUE_IDS, SEASON_KEY, DEFAULT_SEASON_STATE, 
  divTotalRounds, leagueTotalRounds, divPendingAt, leaguePendingAt, 
  leagueSeasonOver, leagueProgressLabel, computeLeagueNewSeason, 
  generateLeagueSchedule, buildStandingsSnapshot, isLeagueFinished, pruneCompsForStorage,
  sortStandings
} from '@/lib/leagueEngine';
import { 
  buildUELKnockout, buildCLPool, drawKnockoutGroups, 
  getAutoFillData, getDefaultComps, getShuffleData, generateKnockoutBrackets,
  buildProtectedWorldCupResetData
} from '@/lib/knockoutEngine';
import { 
  ChampionRecord, leaderBy, buildSeasonRecord, buildCupSeasonRecord, 
  pushRecord, registerSeasonSummary, sanitizeArchive, extractRecoverableTitlesFromState 
} from '@/lib/palmaresHelper';
import { generateNews, WC_POPULAR_SUGGESTIONS } from '@/lib/newsGenerator';
import { 
  Shield, getTeamLogoSlug, getLast5, FormBadges, DieIcon, 
  PenaltyDots, Confetti, AttrStepper, MenuButton, NewsIcon, GameModal 
} from '@/components/ui/GameUI';
import { LiveDice3D } from '@/components/ui/LiveDice3D';
import {
  FmFinishFlagIcon,
  FmGoalkeeperSaveIcon,
  FmMatchBallIcon,
  FmMatchLogIcon,
  FmPenaltyTargetIcon,
  FmPressIcon,
  FmTrophyLaurelIcon,
  stripLeadingLogEmoji
} from '@/components/ui/FmIcons';
import { ChampionsHistoryModal } from '@/components/ChampionsHistoryModal';
import { ArchiveView } from '@/components/ArchiveView';
import { HubView } from '@/components/HubView';
import { ConfigPanel } from '@/components/ConfigPanel';
import { OfflineIndicator } from '@/components/PWAControls';
import { MusicTriggerButton } from '@/components/MusicPlayer';
import { RestOfWorldModal } from '@/components/RestOfWorldModal';
import type { EuropeanBridgeOffer, RoWCareerState } from '@/lib/rowCareer';

import { 
  isChampionsMatchWeek, isEuropaLeagueMatchWeek, isNationalCupWeek, isNationalCupMatchWeek, getSemanaCalendario, 
  getTotalCalendarWeeks, isChampionsWeek, getNextChampionsWeek, 
  isEuropaLeagueWeek, getNextEuropaLeagueWeek,
  isConferenceLeagueWeek, getNextConferenceLeagueWeek,
  isWorldCupMatchWeek, getNextWorldCupWeek,
  isWorldCupSeason, getNextWorldCupSeason,
  getWeekForLeagueMatchday, getLeagueMatchdayForWeek,
  getExpectedCupMatchdayForWeek, getLatestExpectedCupMatchdayUpToWeek, getCompetitionWeekStatus,
  isTransferMarketOpen, getTransferMarketNotice, getWeekTransitionMilestone, findNextPlayableWeek
} from '@/lib/seasonCalendar';
import {
  canAutoOpenCareerEndSeasonModals,
  computeNextWeekAfterCupRound,
  computePostRemainingLeaguesPlan,
  formatCupPhaseLabel,
  isCupDateActiveForWeek,
  isCupTournamentFinished,
  isGlobalSeasonComplete,
  isWorldCupActive,
  isDetachedFromCurrentClub,
  resolveContractTakeoverTiming,
  resolvePostCareerWcMatchWeekAdvance,
  resolveOfferDivisionStatus,
  resolveStandaloneWorldCupResetPlan,
  shouldContinueCupAutoSim,
  syncOtherLeagueDivisions,
  hasPlayableUserMatchInNationalCup,
  isUserPendingNationalCupInWeek,
  isUserAliveInCupComp,
  syncNationalCupToWeekSafe
} from '@/lib/seasonSync';
import {
  hasValidDistinctPenalties,
  resolveKnockoutMatchWinnerId,
  resolveCupFinalWinnerTeam,
  resolvePostSemisCupTransition,
  resolveCupKnockoutUserOverride
} from '@/lib/cupResolution';
import { sanitizeChampionsBracket, syncChampionsRepescadosToUEL, sanitizeEuropaLeagueTeams } from '@/lib/championsSanitizer';
import {
  advanceSwissKnockoutAfterPlayoffs,
  generateSwissKnockoutBracket,
  getSwissStandingsMeta,
  isSwissCustomComp,
  isSwissTwoLeggedRound
} from '@/lib/swissEngine';
import { ALL_WORLD_CUP_TEAMS, buildDynamicWCPool, buildWorldCupPlayoffState, replaceTeamInWorldCupDraw, resolveWorldCupMatchForTeam } from '@/lib/worldCup';
import {
  NATIONAL_CUP_IDS,
  NATIONAL_CUP_CONFIGS,
  getNationalCupIdForLeague,
  ncPhaseLabel,
  buildNationalCupFromLeague,
  resolveNationalCupMatchForTeam,
  advanceNationalCupPhaseMatches
} from '@/lib/nationalCups';
import { getCountryCode, getCountryFlagUrl, inferCountryRegion } from '@/lib/countries';
import { PRESETS, PRESETS_2, findDerby } from '@/lib/presets';
import { 
  CAREER_LEAGUE_ID, CAREER_DIV, CONTRACT_SEASONS, DEFAULT_CAREER,
  tierOf, tierCaps, peCostFor, worstTeams, isSquadMaxed, 
  remainingUpgradeCost, capPE, signingRepBonus, clampRep, 
  objectiveFor, expectedPosition, readPerformance, seasonObjectives, 
  clProgressRep, uelProgressRep, uelPhaseLabel, ueclPhaseLabel, clPhaseLabel, wcPhaseLabel, buildOffers, buildWorldCupNonQualifiedOffers,
  evaluateApplication, fireChance, simMatchGoals, simPenaltyShootout,
  CL_PHASE_ORDER, UEL_PHASE_ORDER, UECL_PHASE_ORDER, roll1D6, getChampionsMatchKey,
  getEuropaLeagueMatchKey, getConferenceLeagueMatchKey, getNationalCupMatchKey, repForMatch, peForResult,
  getClSpots, getEuropeanQuotas, normalizeCareerStats, accumulateCareerStats, resolveCareerApplicationAndOffers,
  resolveCupSummaryForTeam, computeCareerSeasonEndSummary, resolveSignedForSeasonOnOffer,
  shouldInterceptNewSeasonForCareerBalance, shouldEndWorldCupCareerCycle, evaluateMidSeasonDismissal,
  resolveCareerBoardState, buildCareerArchiveEntry, mergeCareerSnapshotWithEndSummary,
  isInjuryValidForScope, shouldKeepActiveInjury, clearActiveInjuryForScope,
  hasTrainedForMatchKey, markTrainedForMatchKey, resolveCareerCupMatchOutcome,
  trainingDrillPeForStrength,
  type BoardStrictness
} from '@/lib/career';
import {
  MORALE_DEFAULT,
  resolveCareerMoraleMatchModifiers,
  computePostMatchMoraleUpdate,
  applyLockerRoomTalk,
  resetMoraleForNewSeason,
  simMatchGoalsWithMorale,
  getUltimoAlientoCooldown,
  extractRecentStreakFromSeasonLog,
  getMoraleStatus,
  type LockerRoomTalkTone
} from '@/lib/careerMorale';
import {
  FATIGUE_DEFAULT,
  resolveCareerFatigueMatchModifiers,
  computePostMatchFatigueUpdate,
  computeTrainingFatigueDelta,
  applyRestRecovery,
  recoverFatigueForIdleWeeks,
  resetFatigueForNewSeason,
  resolvePostMatchExtremeFatiguePunishment
} from '@/lib/careerFatigue';
import { attachWeeklyDilemmaIfEligible } from '@/lib/careerDilemmas';
import { autoResolveGeneralSimDecisions } from '@/lib/careerAutoDecisions';
import { startCareerPromise, type PromiseKind } from '@/lib/careerPromises';
import { toggleManagerTrait, type ManagerTraitId } from '@/lib/careerTraits';
import { recordH2HMatch } from '@/lib/h2h';
import {
  loadClubBank,
  saveClubBank,
  restoreSeededBankClubs,
  collectLeagueTeamNameKeys,
  rotateMiscelaneaBottom3WithBank,
  type ClubBankState
} from '@/lib/clubBank';
import { registerTitle, registerTitles, replaceTitles, getTitles, subscribeTitles } from '@/lib/palmares';
import {
  loadSaveSlotsRegistry,
  persistSaveSlotsRegistry,
  loadActiveSlotId,
  saveActiveSlotId,
  findFirstFreeSlotId,
  saveSlotInRegistry,
  deleteSlotInRegistry,
  buildSlotSummaries,
  loadCustomTeamOverrides,
  saveCustomTeamOverrides,
  clearCustomTeamOverrides,
  applyTeamOverridesToComps,
  reconcileTeamOverridesInComps,
  type SaveSlotsRegistry,
  type SaveSlotSnapshot,
  type SlotId,
  type GameMode,
  type CustomTeamOverridesMap,
  SAVE_SLOTS_KEY,
  ACTIVE_SLOT_KEY,
  CUSTOM_TEAM_OVERRIDES_KEY
} from '@/lib/saveSlots';
import { hydrateKeysWithMigration, isIndexedDbAvailable, persistJsonHybrid } from '@/lib/idbStorage';
import { PALMARES_STORAGE_KEY } from '@/lib/palmares';
import { WelcomeScreen } from '@/components/WelcomeScreen';
import { 
  CareerSelectView, CareerView, CareerSeasonReviewModal, CareerMatchView 
} from '@/components/CareerMode';
import { SimulationInjuryAlertModal } from '@/components/SimulationInjuryAlertModal';
import { CareerDismissalModal } from '@/components/CareerDismissalModal';
import { CareerUltimatumModal } from '@/components/CareerUltimatumModal';
import { SeasonCalendarModal } from '@/components/SeasonCalendarModal';
import { WorldCupPlayoffModal } from '@/components/WorldCupPlayoffModal';
import TopWinnersTable from '@/components/TopWinnersTable';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { CompetitionFinalizationModal } from '@/components/CompetitionFinalizationModal';
import { CompetitionScreen } from '@/components/CompetitionScreen';
import { AppGlobalModals } from '@/components/AppGlobalModals';
import { TeamSpotlightModal } from '@/components/TeamSpotlightModal';
import {
  isAutostartRequested,
  createDormantWorldCupComp,
  readInitialSeasonMeta,
  restoreCompsSnapshot
} from '@/lib/appBootstrap';
import {
  simulateSingleCupStage,
  simulateEntireCupToFinish
} from '@/lib/cupProgression';
import {
  resolveAppBackAction,
  computeDesiredHistoryDepth,
  computeTargetGuardCount,
  getCapacitorAppPlugin,
  getBackStackCount,
  subscribeBackStack,
  invokeTopBackHandler,
  type AppBackSnapshot
} from '@/lib/backNavigation';
import {
  syncActiveCustomCrestsFromComps,
  setActiveCustomCrest,
  pickReplacementTargetForCustomClub,
  buildCustomClubTeam,
  type CustomClubConfig
} from '@/lib/customClubCrests';
import {
  buildCustomClubCatalog,
  buildCustomCompetitionState,
  resetCustomCompetitionPreservingTeams,
  resolveCustomTournamentParticipants,
  resolveCustomTournamentResetPlan,
  type CustomTournamentConfig
} from '@/lib/customTournament';

import careerStadiumBg from '@/assets/images/career_stadium_bg_1796057909034.webp';
import championsStadiumLandscapeBg from '@/assets/images/champions_bg_landscape_1796278991377.webp';
import championsStadiumPortraitBg from '@/assets/images/champions_bg_vertical_1796278990781.webp';
import europaStadiumLandscapeBg from '@/assets/images/europa_bg_landscape_1796279232285.webp';
import europaStadiumPortraitBg from '@/assets/images/europa_bg_vertical_1796279231939.webp';
import conferenceStadiumLandscapeBg from '@/assets/images/conference_bg_landscape_1798413877816.webp';
import conferenceStadiumPortraitBg from '@/assets/images/conference_bg_vertical_1798413877301.webp';
import hubStadiumLandscapeBg from '@/assets/images/hub_bg_landscape_1796279747328.webp';
import hubStadiumPortraitBg from '@/assets/images/hub_bg_vertical_1796279747831.webp';
import worldcupStadiumLandscapeBg from '@/assets/images/worldcup_bg_landscape_1796280194809.webp';
import worldcupStadiumPortraitBg from '@/assets/images/worldcup_bg_vertical_1796280194605.webp';

const modalAndGenericStadiumBg = '/assets/aistudio/istockphoto-1130905980-612x612_0334ae6b.jpg';

function DiceFootballApp() {
  const initialSeasonMetaRef = useRef<{ season: number; gameMode: GameMode } | null>(null);
  if (!initialSeasonMetaRef.current) {
    initialSeasonMetaRef.current = readInitialSeasonMeta();
  }
  const [view, setView] = useState<string>(() => {
    if (!isAutostartRequested()) return 'welcome';
    const mode = initialSeasonMetaRef.current?.gameMode;
    return mode === 'worldcup' || mode === 'custom' ? 'competition' : 'hub';
  });
  const [slotsRegistry, setSlotsRegistry] = useState<SaveSlotsRegistry>(() => loadSaveSlotsRegistry());
  const [activeSlotId, setActiveSlotId] = useState<SlotId | null>(() => loadActiveSlotId());
  const [teamOverrides, setTeamOverrides] = useState<CustomTeamOverridesMap>(() => loadCustomTeamOverrides());
  const [clubBank, setClubBank] = useState<ClubBankState>(() => loadClubBank());
  const hydratingSlotRef = useRef(false);
  const slotSaveTimerRef = useRef<number | null>(null);
  const flushActiveSlotRef = useRef<((overrideSlotId?: SlotId | null) => void) | null>(null);
  const [palmaresVersion, setPalmaresVersion] = useState(0);
  const [activeCompId, setActiveCompId] = useState<any>(() => {
    if (!isAutostartRequested()) return null;
    const mode = initialSeasonMetaRef.current?.gameMode;
    if (mode === 'worldcup') return 'C2';
    if (mode === 'custom') return 'CUSTOM';
    return null;
  });
  const [compView, setCompView] = useState('main');
  const [viewDiv, setViewDiv] = useState<1 | 2 | 3>(1); 
  const [championModalTab, setChampionModalTab] = useState<'stats' | 'results' | 'promotions' | 'bracket'>('stats');
  const [championModalDiv, setChampionModalDiv] = useState<1 | 2 | 3>(1);
  const [bracketRoundFilter, setBracketRoundFilter] = useState<'ALL' | string>('ALL');
  const [championModalBracketFilter, setChampionModalBracketFilter] = useState<'ALL' | string>('ALL');
  const [standingsView, setStandingsView] = useState<'current' | 'previous'>('current');
  const [careerTab, setCareerTab] = useState<'main' | 'squad' | 'competitions' | 'market' | 'career'>('main');
  const [careerMarketSubTab, setCareerMarketSubTab] = useState<'jobs' | 'inbox'>('jobs');

  const [eliminatedModal, setEliminatedModal] = useState<{ compId: string; phase: string; isRepesca?: boolean; userTeam?: any } | null>(null);
  const [resetConfirmModal, setResetConfirmModal] = useState(false);
  const [showNewsModal, setShowNewsModal] = useState(false);
  const [showChampionsHistory, setShowChampionsHistory] = useState(false);
  const [cupAutoSim, setCupAutoSim] = useState(false);

  const [archive, setArchive] = useState(() => {
    try {
      const saved = window.localStorage.getItem(`${APP_ID}_archive`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const mapped = parsed.map((e, idx) => ({
            ...e,
            id: typeof e.id === 'string' && e.id.startsWith('arch_') ? e.id : `arch_${e.compId || 'c'}_${e.div || 1}_s${e.season || 1}_${idx}_${Date.now()}`
          }));
          return sanitizeArchive(mapped);
        }
      }
    } catch (e) {}
    return [];
  });
  const idbReadyRef = useRef<boolean>(!isIndexedDbAvailable());
  const archiveMountRef = useRef(false);
  useEffect(() => {
    if (!archiveMountRef.current) {
      archiveMountRef.current = true;
      return;
    }
    if (!idbReadyRef.current) return;
    persistJsonHybrid(`${APP_ID}_archive`, archive);
  }, [archive]);

  const [selectedArchiveEntry, setSelectedArchiveEntry] = useState(null);

  useEffect(() => {
    const cleanupAudioLifecycle = initAudioLifecycle();
    const handleUnlockGesture = () => {
      // Only wake AudioContext silently on touch/pointer/keyboard gesture; SFX plays only on click activations
      resumeAudioEngine();
    };
    const handleClick = (e: MouseEvent) => {
      if (e.button !== 0) return;
      const kind = resolveButtonSfxKind(e.target);
      if (kind === 'action') {
        playActionClick();
      } else if (kind === 'back') {
        playBackClick();
      } else if (kind === 'signing') {
        playSigningSound();
      } else if (kind === 'click') {
        playClick();
      } else {
        resumeAudioEngine();
      }
    };
    window.addEventListener('pointerdown', handleUnlockGesture, { capture: true, passive: true });
    window.addEventListener('touchend', handleUnlockGesture, { capture: true, passive: true });
    window.addEventListener('keydown', handleUnlockGesture, { capture: true, passive: true });
    window.addEventListener('click', handleClick, { capture: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleUnlockGesture, { capture: true });
      window.removeEventListener('touchend', handleUnlockGesture, { capture: true });
      window.removeEventListener('keydown', handleUnlockGesture, { capture: true });
      window.removeEventListener('click', handleClick, { capture: true });
      cleanupAudioLifecycle();
    };
  }, []);

  const [comps, setComps] = useState(() => {
    const initialOverrides = loadCustomTeamOverrides();
    const initMeta = initialSeasonMetaRef.current || readInitialSeasonMeta();
    try {
      const saved = window.localStorage.getItem(`${APP_ID}_comps`) ||
                    window.localStorage.getItem('dice-football-hub-elite-v6_comps');
      let savedCareerTeamName: string | null = null;
      try {
        const savedCareerRaw = window.localStorage.getItem(`${APP_ID}_career`);
        if (savedCareerRaw) {
          const parsedCareer = JSON.parse(savedCareerRaw);
          if (parsedCareer?.active && parsedCareer?.teamName) {
            savedCareerTeamName = parsedCareer.teamName;
          }
        }
      } catch {}
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return restoreCompsSnapshot(parsed, initialOverrides, savedCareerTeamName, initMeta.season, initMeta.gameMode);
        }
      }
    } catch (e) {}
    const freshDefaults = applyTeamOverridesToComps(getDefaultComps(), initialOverrides);
    if (initMeta.gameMode !== 'worldcup' && !isWorldCupSeason(initMeta.season)) {
      freshDefaults['C2'] = createDormantWorldCupComp(freshDefaults['C2'], initMeta.season);
    }
    return freshDefaults;
  });

  const compsMountRef = useRef(false);
  useEffect(() => {
    if (!compsMountRef.current) {
      compsMountRef.current = true;
      return;
    }
    if (!idbReadyRef.current) return;
    persistJsonHybrid(`${APP_ID}_comps`, comps, {
      localStorageValue: pruneCompsForStorage(comps, 38)
    });
  }, [comps]);

  // Recupera en el registro permanente cualquier edición que todavía exista
  // en el historial visual de una partida creada antes del palmarés acumulativo.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const recoverableTitles = extractRecoverableTitlesFromState(compsRef.current, careerRef.current, LEAGUE_IDS);
      registerTitles(recoverableTitles);
    }, 350);
    return () => window.clearTimeout(timer);
    // La recuperación solo se ejecuta al cargar la partida.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeComp = comps[activeCompId];
  const compsRef = useRef(comps);
  compsRef.current = comps;
  const updateActiveComp = (newData) => setComps(prev => ({ ...prev, [activeCompId]: { ...prev[activeCompId], ...newData } }));
  const updateCompById = (cId: string, newData: any) => setComps(prev => ({ ...prev, [cId]: { ...prev[cId], ...newData } }));

  // ===== TEMPORADA GLOBAL / JORNADA GLOBAL =====
  const [seasonState, setSeasonState] = useState(() => {
    try {
      const saved = window.localStorage.getItem(SEASON_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return {
            ...DEFAULT_SEASON_STATE,
            ...parsed,
            gameMode: (parsed.gameMode === 'worldcup' || parsed.gameMode === 'custom' ? parsed.gameMode : 'technical') as GameMode
          };
        }
      }
    } catch (e) {}
    return { ...DEFAULT_SEASON_STATE };
  });
  const lastSimActionAtRef = useRef<number>(0);
  const gameMode: GameMode =
    seasonState?.gameMode === 'worldcup' || seasonState?.gameMode === 'custom'
      ? seasonState.gameMode
      : 'technical';

  const [isSeasonCalendarOpen, setIsSeasonCalendarOpen] = useState(false);
  const [isNationalCupsOpen, setIsNationalCupsOpen] = useState(false);
  const [showCareerRowModal, setShowCareerRowModal] = useState(false);
  const [careerRowInitialMode, setCareerRowInitialMode] = useState<'confed' | 'cwc' | 'career'>('career');
  const [milestoneToast, setMilestoneToast] = useState<{ title: string; desc?: string; week: number; isMarket?: boolean } | null>(() => {
    const initialWk = seasonState?.currentWeek || 1;
    const marketNotice = getTransferMarketNotice(initialWk);
    if (marketNotice?.type === 'OPENING') {
      return {
        title: marketNotice.title,
        desc: marketNotice.desc,
        week: initialWk,
        isMarket: true
      };
    }
    return null;
  });

  const notifyWeekEntry = (nextWk: number) => {
    if (nextWk > 42) {
      setMilestoneToast(null);
      return;
    }
    const milestone = getWeekTransitionMilestone(nextWk);
    if (milestone) {
      setMilestoneToast(milestone);
    } else {
      setMilestoneToast(prev => (prev && prev.week !== nextWk ? null : prev));
    }
  };

  const seasonMountRef = useRef(false);
  useEffect(() => {
    if (!seasonMountRef.current) {
      seasonMountRef.current = true;
      return;
    }
    if (!idbReadyRef.current) return;
    persistJsonHybrid(SEASON_KEY, seasonState);
  }, [seasonState]);

  const globalMatchday = seasonState.globalMatchday;


  const pendingLeagueIds = useMemo(
    () => LEAGUE_IDS.filter(id => leaguePendingAt(comps[id], globalMatchday)),
    [comps, globalMatchday]
  );
  const allLeaguesFinished = useMemo(() => LEAGUE_IDS.every(id => leagueSeasonOver(comps[id])), [comps]);
  const championsFinished = isCupTournamentFinished(comps['C1']);
  const uelFinished = isCupTournamentFinished(comps['C3']);

  // Resuelve de forma síncrona todas las ligas y copas pendientes de la temporada actual sin avanzar aún de año
  const resolveSeasonEndSnapshot = () => {
    const baseComps = compsRef.current || comps;
    const seasonNow = seasonState.season || 1;
    const seasonTitles: any[] = [];
    const newArchiveEntries: any[] = [];
    let careerQualifiedCLName: string | null = null;
    let careerQualifiedUELName: string | null = null;
    let careerQualifiedUECLName: string | null = null;

    // Resolver copas pendientes para coronar y archivar a sus campeones antes del cambio de año
    const { cl, uel, uecl, c2, finishedNcEntries, ncComps } = resolvePendingCupsForClosure(baseComps, {
      autoFillEuropeanIfMissing: false,
      resolveWc: true,
      skipWcIfUserInFinal: false
    });

    const appendCupTitleAndArchive = (cup: any, compId: string, defaultName: string) => {
      if (!cup) return;
      const cupWinner = resolveCupFinalWinnerTeam(cup);
      if (!cupWinner) return;
      const cupRecord = buildCupSeasonRecord(cup, seasonNow, cupWinner);
      seasonTitles.push({
        compId,
        compName: defaultName,
        type: 'cup',
        div: 1,
        winner: cupRecord?.champion || cupWinner,
        runnerUp: cupRecord?.runnerUp || null,
        thirdPlace: cupRecord?.thirdPlace || null,
        finalMatch: cupRecord?.finalMatch || null,
        records: cupRecord?.records,
        season: seasonNow
      });
      newArchiveEntries.push({
        id: `arch_${compId}_1_s${seasonNow}_${Date.now()}`,
        compId,
        name: cup.name || defaultName,
        date: new Date().toLocaleDateString(),
        div: 1,
        winner: cupWinner,
        teams: cup.teams,
        history: compId === 'C2' ? (cup.history || []) : (cup.history || []).slice(0, 38),
        bracket: cup.bracket,
        groups: cup.groups,
        phase: cup.phase,
        type: 'cup',
        season: seasonNow
      });
    };

    appendCupTitleAndArchive(cl, 'C1', 'Champions League');
    appendCupTitleAndArchive(uel, 'C3', 'UEFA Europa League');
    appendCupTitleAndArchive(uecl, 'C4', 'UEFA Conference League');
    if (c2 && !c2.inactiveForSeason && c2.teams?.length > 0) {
      appendCupTitleAndArchive(c2, 'C2', c2.name || 'Copa del Mundo');
    }
    (finishedNcEntries || []).forEach(({ ncId, nc }) => {
      const cfg = NATIONAL_CUP_CONFIGS[ncId as keyof typeof NATIONAL_CUP_CONFIGS];
      appendCupTitleAndArchive(nc, ncId, nc?.name || cfg?.name || 'Copa Nacional');
    });

    // 1. Garantizar que TODAS las 8 ligas queden 100% terminadas usando el motor compartido
    const finishedLeaguesState: any = { ...baseComps };
    LEAGUE_IDS.forEach(id => {
      const c = finishedLeaguesState[id];
      if (!c) return;
      finishedLeaguesState[id] = completeLeagueToSeasonEnd(c, id, { markFinishedFlag: true }).comp;
    });

    // 2. Determinar si el club del usuario en modo carrera clasificó a UCL, UEL o UECL según cupos reales de su liga
    if (career.active && career.teamId && career.compId && finishedLeaguesState[career.compId]) {
      const finishedComp = finishedLeaguesState[career.compId];
      if (career.div === 1 && Array.isArray(finishedComp.teams)) {
        const sortedD1 = sortStandings(finishedComp.teams);
        const pos = sortedD1.findIndex((t: any) => t.id === career.teamId || t.name === (careerTeam?.name || '')) + 1;
        const quotas = getEuropeanQuotas(career.compId);
        const qName = careerTeam?.name || sortedD1[pos - 1]?.name || null;
        if (pos >= 1 && pos <= quotas.clEnd) {
          careerQualifiedCLName = qName;
        } else if (pos >= quotas.uelStart && pos <= quotas.uelEnd) {
          careerQualifiedUELName = qName;
        } else if (pos >= quotas.ueclStart && pos <= quotas.ueclEnd) {
          careerQualifiedUECLName = qName;
        }
      }
    }

    // 3. Registrar títulos de liga y archivar en lote
    LEAGUE_IDS.forEach(id => {
      const c = finishedLeaguesState[id];
      if (!c) return;
      const r1 = buildSeasonRecord(c.teams, seasonNow);
      const r2 = buildSeasonRecord(c.teams2, seasonNow);
      const r3 = buildSeasonRecord(c.teams3, seasonNow);
      if (r1?.champion) {
        seasonTitles.push({ compId: id, compName: c.name, type: 'league', div: 1, winner: r1.champion, season: seasonNow });
        newArchiveEntries.push({
          id: `arch_${id}_1_s${seasonNow}_${Date.now()}`,
          compId: id,
          name: c.name,
          date: new Date().toLocaleDateString(),
          div: 1,
          winner: r1.champion,
          teams: c.teams,
          history: (c.history || []).slice(0, 38),
          bracket: c.bracket,
          groups: c.groups,
          type: 'league',
          season: seasonNow
        });
      }
      if (r2?.champion) {
        seasonTitles.push({ compId: id, compName: c.name, type: 'league', div: 2, winner: r2.champion, season: seasonNow });
        newArchiveEntries.push({
          id: `arch_${id}_2_s${seasonNow}_${Date.now()}`,
          compId: id,
          name: c.name,
          date: new Date().toLocaleDateString(),
          div: 2,
          winner: r2.champion,
          teams: c.teams2,
          history: (c.history2 || []).slice(0, 38),
          bracket: c.bracket,
          groups: c.groups,
          type: 'league',
          season: seasonNow
        });
      }
      if (r3?.champion) {
        seasonTitles.push({ compId: id, compName: c.name, type: 'league', div: 3, winner: r3.champion, season: seasonNow });
        newArchiveEntries.push({
          id: `arch_${id}_3_s${seasonNow}_${Date.now()}`,
          compId: id,
          name: c.name,
          date: new Date().toLocaleDateString(),
          div: 3,
          winner: r3.champion,
          teams: c.teams3,
          history: (c.history3 || []).slice(0, 38),
          bracket: c.bracket,
          groups: c.groups,
          type: 'league',
          season: seasonNow
        });
      }
    });

    return {
      seasonNow,
      cl,
      uel,
      uecl,
      c2,
      ncComps,
      finishedLeaguesState,
      seasonTitles,
      newArchiveEntries,
      careerQualifiedCLName,
      careerQualifiedUELName,
      careerQualifiedUECLName
    };
  };

  // Nueva temporada global (tras la Champions)
  const startNewGlobalSeason = (targetView?: 'career' | 'hub' | null, opts?: { skipReviewIntercept?: boolean; continueWorldCup?: boolean }) => {
    const seasonNow = seasonState.season || 1;
    const snapshot = resolveSeasonEndSnapshot();
    const {
      cl,
      uel,
      uecl,
      c2,
      ncComps,
      finishedLeaguesState,
      seasonTitles,
      newArchiveEntries,
      careerQualifiedCLName,
      careerQualifiedUELName,
      careerQualifiedUECLName
    } = snapshot;
    const endSeasonNcId = career?.compId && career.compId !== 'C2' ? getNationalCupIdForLeague(career.compId) : null;
    const endSeasonNcComp = endSeasonNcId ? (ncComps?.[endSeasonNcId] || comps[endSeasonNcId] || null) : null;

    // Sólo en Modo Carrera: si se pulsa "Iniciar Nueva Temporada" directamente antes de ver/procesar el Balance,
    // cerramos las competiciones del curso actual y abrimos primero el Balance de Temporada.
    if (
      !opts?.skipReviewIntercept &&
      shouldInterceptNewSeasonForCareerBalance({
        targetView,
        career,
        hasCareerTeam: Boolean(careerTeam),
        currentSeason: seasonNow
      })
    ) {
      if (newArchiveEntries.length > 0) {
        setArchive(prev => sanitizeArchive([...newArchiveEntries, ...(prev || []).filter(e => e.season !== seasonNow)]));
      }
      if (seasonTitles.length > 0) {
        registerTitles(seasonTitles);
      }
      const finalCompsSnapshot: Record<string, any> = {
        ...finishedLeaguesState,
        ...(ncComps || {}),
        ...(cl ? { C1: cl } : {}),
        ...(uel ? { C3: uel } : {}),
        ...(uecl ? { C4: uecl } : {}),
        ...(c2 ? { C2: c2 } : {})
      };
      const finalClSummary = resolveCupSummaryForTeam(cl, careerTeam?.name, 'C1');
      const finalUelSummary = resolveCupSummaryForTeam(uel, careerTeam?.name, 'C3');
      const finalUeclSummary = resolveCupSummaryForTeam(uecl, careerTeam?.name, 'C4');
      const finalNcSummary = endSeasonNcComp ? resolveNationalCupMatchForTeam(endSeasonNcComp, careerTeam?.name, career.teamId) : null;
      const finalWcSummary = resolveCupSummaryForTeam(c2, careerTeam?.name, 'C2');
      setPendingNewSeasonAfterReview(true);
      setSeasonState(s => ({
        ...s,
        phase: 'closing',
        globalMatchday: Math.max(s.globalMatchday || 1, 38),
        currentWeek: Math.max(s.currentWeek || 1, 41)
      }));
      openCareerReview({
        compsOverride: finalCompsSnapshot,
        clInfoOverride: finalClSummary,
        uelInfoOverride: finalUelSummary,
        ueclInfoOverride: finalUeclSummary,
        ncInfoOverride: finalNcSummary,
        wcInfoOverride: finalWcSummary,
        commitComps: true
      });
      return;
    }

    setPendingNewSeasonAfterReview(false);

    if (newArchiveEntries.length > 0) {
      setArchive(prev => sanitizeArchive([...newArchiveEntries, ...(prev || []).filter(e => e.season !== seasonNow)]));
    }

    if (seasonTitles.length > 0) {
      registerTitles(seasonTitles);
    }

    const pending = career?.active ? (career.pendingNextSeasonContract || null) : null;

    // 3b. Si la temporada del modo carrera no había cerrado aún su balance (p.ej. salto directo desde el Hub), procesarlo antes de reiniciar tablas
    const needsCareerSeasonSummary = Boolean(
      career?.active &&
      careerTeam &&
      !pending?.wasFiredBeforeSigning &&
      career.lastProcessedSeason !== seasonNow &&
      (career.signedForSeason !== seasonNow || Boolean(pending))
    );
    const finalClSummary = needsCareerSeasonSummary
      ? resolveCupSummaryForTeam(cl, careerTeam?.name, 'C1')
      : null;
    const finalUelSummary = needsCareerSeasonSummary
      ? resolveCupSummaryForTeam(uel, careerTeam?.name, 'C3')
      : null;
    const finalUeclSummary = needsCareerSeasonSummary
      ? resolveCupSummaryForTeam(uecl, careerTeam?.name, 'C4')
      : null;
    const finalNcSummary = (needsCareerSeasonSummary && endSeasonNcComp)
      ? resolveNationalCupMatchForTeam(endSeasonNcComp, careerTeam?.name, career.teamId)
      : null;
    const finalWcSummary = needsCareerSeasonSummary
      ? resolveCupSummaryForTeam(c2, careerTeam?.name, 'C2')
      : null;
    const seasonEndSummary = needsCareerSeasonSummary
      ? computeCareerSeasonEndSummary({
          career,
          careerTeam,
          comps: { ...finishedLeaguesState, ...(ncComps || {}), C1: cl, C3: uel, ...(uecl ? { C4: uecl } : {}), ...(c2 ? { C2: c2 } : {}) },
          season: seasonNow,
          clInfo: finalClSummary,
          uelInfo: finalUelSummary,
          ueclInfo: finalUeclSummary,
          ncInfo: finalNcSummary,
          wcInfo: finalWcSummary,
          gameMode
        })
      : null;

    const willArchiveFiredCareer = Boolean(!pending && career?.active && (career.fired || seasonEndSummary?.review?.fired));
    const effectiveCareerForCycle = opts?.continueWorldCup
      ? { ...career, signedForSeason: seasonNow }
      : career;
    const willEndWorldCupCareer = !pending && shouldEndWorldCupCareerCycle({ career: effectiveCareerForCycle, season: seasonNow });
    const shouldArchiveAndExitCareer = willArchiveFiredCareer || willEndWorldCupCareer;

    const shouldRestoreOutgoingClubStats = Boolean(
      (shouldArchiveAndExitCareer || pending) &&
      !pending?.wasFiredBeforeSigning &&
      (career.originalTeamStats || careerTeam)
    );
    const leaguesForNewSeason =
      shouldRestoreOutgoingClubStats
        ? restoreClubOriginalStatsInComps(finishedLeaguesState, career.originalTeamStats, careerTeam?.name)
        : finishedLeaguesState;

    const isContinuingWorldCup = Boolean(
      !pending &&
      career?.active &&
      career.compId === 'C2' &&
      !shouldArchiveAndExitCareer &&
      careerTeam
    );
    const isNaturalWcDrawMode = Boolean(
      isContinuingWorldCup &&
      (opts?.continueWorldCup || career.wcRenewedForSeason === seasonNow)
    );
    const continuingWcTeamSnapshot = isContinuingWorldCup && careerTeam
      ? {
          ...careerTeam,
          att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
          opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
          def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
        }
      : null;
    const nextSeasonNum = seasonNow + 1;
    const nextSeasonHasWc = gameMode === 'worldcup' || isWorldCupSeason(nextSeasonNum);
    const isPendingWcTakeover = Boolean(pending && pending.compId === 'C2' && nextSeasonHasWc);
    const wcForceNames = isPendingWcTakeover && pending?.teamName
      ? [pending.teamName]
      : (isContinuingWorldCup && !isNaturalWcDrawMode && continuingWcTeamSnapshot?.name)
        ? [continuingWcTeamSnapshot.name]
        : [];
    const wcNewRaw = nextSeasonHasWc ? getAutoFillData('C2', { ...comps, ...finishedLeaguesState }, wcForceNames) : null;
    const targetWcLookupName = isPendingWcTakeover
      ? pending?.teamName
      : (isContinuingWorldCup ? continuingWcTeamSnapshot?.name : null);
    const wcMineMatched = (targetWcLookupName && wcNewRaw?.teams)
      ? wcNewRaw.teams.find((t: any) => (t?.name || '').toLowerCase() === targetWcLookupName.toLowerCase()) || null
      : null;
    const wcNew = (!isPendingWcTakeover && wcNewRaw && wcMineMatched && continuingWcTeamSnapshot)
      ? {
          ...wcNewRaw,
          teams: wcNewRaw.teams.map((t: any) => (
            t?.id === wcMineMatched.id
              ? {
                  ...t,
                  att: continuingWcTeamSnapshot.att,
                  opp: continuingWcTeamSnapshot.opp,
                  def: continuingWcTeamSnapshot.def
                }
              : t
          ))
        }
      : wcNewRaw;
    const wcMine = (wcMineMatched && wcNew?.teams)
      ? wcNew.teams.find((t: any) => t?.id === wcMineMatched.id) || wcMineMatched
      : null;
    const wcNextCompSnapshot = wcNew
      ? {
          ...wcNew,
          id: 'C2',
          type: 'cup',
          isWorldCup: true,
          name: comps['C2']?.name || 'Copa del Mundo',
          matchday: 0,
          history: [],
          phase: 'groups',
          bracket: null,
          showWinner: false,
          season: seasonNow + 1,
          careerTeamName: wcMine ? wcMine.name : null,
          careerTeamId: wcMine ? wcMine.id : null,
          userTeamId: wcMine ? wcMine.id : (wcNew.userTeamId || 1),
          disqualified: false,
          championsHistory: comps['C2']?.championsHistory || []
        }
      : null;
    const wcPlayoffForNewSeason = (isContinuingWorldCup && isNaturalWcDrawMode && continuingWcTeamSnapshot && wcNextCompSnapshot && !wcMine)
      ? buildWorldCupPlayoffState({
          season: seasonNow + 1,
          userTeam: continuingWcTeamSnapshot,
          wcComp: wcNextCompSnapshot
        })
      : null;

    // Pre-computar nuevas ligas (incluyendo rotación automática de últimos 3 de 3ª en L1-L8 con Banco de Equipos)
    const occupiedLeagueKeysForBank = collectLeagueTeamNameKeys(leaguesForNewSeason);
    let workingClubBank = clubBank;
    const precomputedLeaguesById: Record<string, any> = {};
    LEAGUE_IDS.forEach(id => {
      const c = leaguesForNewSeason[id];
      if (!c) return;
      let ns: any = computeLeagueNewSeason(c) || {};
      const hasDiv3 = Array.isArray(c.teams3) && c.teams3.length >= 6 && Array.isArray(ns.teams3);
      const lowerDivNumber = hasDiv3 ? 3 : 2;
      const protectPendingInLowerDiv = Boolean(
        pending &&
        pending.compId === id &&
        pending.div === lowerDivNumber
      );
      const protectCareerInLowerDiv = !pending && Boolean(
        career?.active &&
        !shouldArchiveAndExitCareer &&
        !willArchiveFiredCareer &&
        career.compId === id &&
        career.div === lowerDivNumber
      );
      const rot = rotateMiscelaneaBottom3WithBank({
        compId: id,
        prevTeams1: c.teams || [],
        prevTeams2Sorted: sortStandings(c.teams2 || []),
        prevTeams3Sorted: sortStandings(c.teams3 || []),
        nextTeams1: ns.teams || [],
        nextTeams2: ns.teams2 || [],
        nextTeams3: ns.teams3,
        bankState: workingClubBank,
        occupiedLeagueKeys: occupiedLeagueKeysForBank,
        protectedCareerTeamId: protectPendingInLowerDiv ? pending.teamId : protectCareerInLowerDiv ? career.teamId : null,
        protectedCareerTeamName: protectPendingInLowerDiv ? (pending.teamName || null) : protectCareerInLowerDiv ? (careerTeam?.name || null) : null
      });
      ns = {
        ...ns,
        teams2: rot.teams2,
        ...(Array.isArray(rot.teams3) ? { teams3: rot.teams3 } : {})
      };
      workingClubBank = rot.bankState;
      precomputedLeaguesById[id] = {
        ...c,
        ...ns,
        matchday: 0,
        matchday2: 0,
        matchday3: 0,
        history: [],
        history2: [],
        history3: [],
        showWinner: false,
        showWinner2: false,
        showWinner3: false,
        previousStandings: buildStandingsSnapshot(c.teams),
        previousStandings2: buildStandingsSnapshot(c.teams2),
        previousStandings3: buildStandingsSnapshot(c.teams3)
      };
    });
    if (workingClubBank !== clubBank) {
      const savedBank = saveClubBank(workingClubBank);
      setClubBank(savedBank);
    }

    // Resolver el destino real de un precontrato firmado para el arranque de Temp. S+1 (tras ascensos/descensos)
    const pendingResolved = (() => {
      if (!pending) return null;
      if (pending.compId === 'C2') {
        const wcTeamResolved = wcMine || (wcNextCompSnapshot?.teams || []).find((t: any) =>
          (pending.teamName && t?.name?.toLowerCase() === pending.teamName.toLowerCase()) || t?.id === pending.teamId
        ) || null;
        return {
          compId: 'C2',
          div: 1 as 1 | 2 | 3,
          teamId: wcTeamResolved?.id ?? pending.teamId,
          teamName: wcTeamResolved?.name ?? pending.teamName,
          team: wcTeamResolved,
          tier: wcTeamResolved ? tierOf(wcTeamResolved) : (pending.tier || 1)
        };
      }
      const targetLeague = precomputedLeaguesById[pending.compId] || leaguesForNewSeason[pending.compId];
      const divKeys: Array<{ div: 1 | 2 | 3; key: 'teams' | 'teams2' | 'teams3' }> = [
        { div: 1, key: 'teams' },
        { div: 2, key: 'teams2' },
        { div: 3, key: 'teams3' }
      ];
      for (const { div, key } of divKeys) {
        const list = targetLeague?.[key] || [];
        const byName = list.find((t: any) => pending.teamName && t?.name?.toLowerCase() === pending.teamName.toLowerCase());
        if (byName) {
          return { compId: pending.compId, div, teamId: byName.id, teamName: byName.name, team: byName, tier: tierOf(byName) };
        }
      }
      for (const { div, key } of divKeys) {
        const list = targetLeague?.[key] || [];
        const byId = list.find((t: any) => t?.id === pending.teamId);
        if (byId) {
          return { compId: pending.compId, div, teamId: byId.id, teamName: byId.name, team: byId, tier: tierOf(byId) };
        }
      }
      return {
        compId: pending.compId,
        div: (pending.div || 1) as 1 | 2 | 3,
        teamId: pending.teamId,
        teamName: pending.teamName,
        team: null,
        tier: pending.tier || 1
      };
    })();

    const pendingEuroQualification = (() => {
      if (!pendingResolved || pendingResolved.compId === 'C2') return { cl: false, uel: false, uecl: false };
      const finLeague = finishedLeaguesState[pendingResolved.compId];
      if (!finLeague?.teams?.length) return { cl: false, uel: false, uecl: false };
      const sortedTop = sortStandings(finLeague.teams);
      const posIdx = sortedTop.findIndex((t: any) => t?.name === pendingResolved.teamName || (pendingResolved.div === 1 && t?.id === pendingResolved.teamId));
      if (posIdx < 0) return { cl: false, uel: false, uecl: false };
      const pos = posIdx + 1;
      const quotas = getEuropeanQuotas(pendingResolved.compId);
      return {
        cl: pos <= quotas.clEnd,
        uel: pos >= quotas.uelStart && pos <= quotas.uelEnd,
        uecl: pos >= quotas.ueclStart && pos <= quotas.ueclEnd
      };
    })();

    const activeCareerClubNameForCups = pendingResolved
      ? (pendingResolved.compId !== 'C2' ? (pendingResolved.teamName || null) : null)
      : (career?.active && !shouldArchiveAndExitCareer && !willArchiveFiredCareer && career.compId !== 'C2'
          ? (careerTeam?.name || null)
          : null);
    const activeCareerLeagueIdForCups = pendingResolved
      ? (pendingResolved.compId !== 'C2' ? pendingResolved.compId : null)
      : (career?.compId !== 'C2' ? career?.compId : null);

    // 4. Actualizar estado de las competiciones en un único commit atómico
    setComps(prev => {
      const next = { ...prev };

      // Champions League (C1) TOMADA EXCLUSIVAMENTE de la temporada finalizada
      const clPrevHist = prev['C1']?.championsHistory || [];
      const clForceName = pendingResolved
        ? (pendingEuroQualification.cl ? pendingResolved.teamName : null)
        : careerQualifiedCLName;
      const clNew = getAutoFillData('C1', finishedLeaguesState, clForceName ? [clForceName] : []);
      if (clNew) {
        const mine = activeCareerClubNameForCups
          ? (clNew.teams || []).find((t: any) => t.name === activeCareerClubNameForCups)
          : null;
        next['C1'] = {
          ...clNew,
          id: 'C1',
          name: 'Champions League',
          type: 'cup',
          matchday: 0,
          history: [],
          phase: clNew.phase || 'swiss',
          showWinner: false,
          season: seasonNow + 1,
          sourceSeason: seasonNow,
          careerTeamName: mine ? mine.name : null,
          careerTeamId: mine?.id || null,
          userTeamId: mine?.id || clNew.userTeamId,
          championsHistory: clPrevHist
        };
      } else {
        const defaults = getDefaultComps();
        next['C1'] = { ...defaults['C1'], season: seasonNow + 1, sourceSeason: seasonNow, championsHistory: clPrevHist };
      }

      // UEFA Europa League (C3) TOMADA EXCLUSIVAMENTE de la misma temporada finalizada (con C1 ya reiniciada)
      const uelPrevHist = prev['C3']?.championsHistory || [];
      const uelForceName = pendingResolved
        ? (pendingEuroQualification.uel ? pendingResolved.teamName : null)
        : careerQualifiedUELName;
      const uelNew = getAutoFillData('C3', { ...finishedLeaguesState, C1: next['C1'] }, uelForceName ? [uelForceName] : []);
      if (uelNew) {
        const mine = activeCareerClubNameForCups
          ? (uelNew.teams || []).find((t: any) => t.name === activeCareerClubNameForCups)
          : null;
        next['C3'] = {
          ...uelNew,
          id: 'C3',
          name: 'UEFA Europa League',
          type: 'cup',
          matchday: 0,
          history: [],
          phase: uelNew.phase || 'swiss',
          showWinner: false,
          season: seasonNow + 1,
          sourceSeason: seasonNow,
          careerTeamName: mine ? mine.name : null,
          careerTeamId: mine?.id || null,
          userTeamId: mine?.id || uelNew.userTeamId,
          championsHistory: uelPrevHist
        };
      } else {
        const defaults = getDefaultComps();
        next['C3'] = {
          ...defaults['C3'],
          id: 'C3',
          name: 'UEFA Europa League',
          type: 'cup',
          matchday: 0,
          history: [],
          phase: defaults['C3']?.phase || 'swiss',
          showWinner: false,
          season: seasonNow + 1,
          sourceSeason: seasonNow,
          careerTeamName: null,
          careerTeamId: null,
          championsHistory: uelPrevHist
        };
      }

      // UEFA Conference League (C4) TOMADA EXCLUSIVAMENTE de la misma temporada finalizada (con C1 y C3 ya reiniciadas — cero solapamiento)
      const ueclPrevHist = prev['C4']?.championsHistory || [];
      const ueclForceName = pendingResolved
        ? (pendingEuroQualification.uecl ? pendingResolved.teamName : null)
        : careerQualifiedUECLName;
      const ueclNew = getAutoFillData('C4', { ...finishedLeaguesState, C1: next['C1'], C3: next['C3'] }, ueclForceName ? [ueclForceName] : []);
      if (ueclNew) {
        const mine = activeCareerClubNameForCups
          ? (ueclNew.teams || []).find((t: any) => t.name === activeCareerClubNameForCups)
          : null;
        next['C4'] = {
          ...ueclNew,
          id: 'C4',
          name: 'UEFA Conference League',
          type: 'cup',
          matchday: 0,
          history: [],
          phase: ueclNew.phase || 'swiss',
          showWinner: false,
          season: seasonNow + 1,
          sourceSeason: seasonNow,
          careerTeamName: mine ? mine.name : null,
          careerTeamId: mine?.id || null,
          userTeamId: mine?.id || ueclNew.userTeamId,
          championsHistory: ueclPrevHist
        };
      } else {
        const defaults = getDefaultComps();
        next['C4'] = {
          ...defaults['C4'],
          id: 'C4',
          name: 'UEFA Conference League',
          type: 'cup',
          matchday: 0,
          history: [],
          phase: defaults['C4']?.phase || 'swiss',
          showWinner: false,
          season: seasonNow + 1,
          sourceSeason: seasonNow,
          careerTeamName: null,
          careerTeamId: null,
          championsHistory: ueclPrevHist
        };
      }

      // Copa del Mundo (C2): preservar campeón/récords del Mundial finalizado en championsHistory antes de reiniciar o dormir
      const c2WinnerForHist = (c2 && !c2.inactiveForSeason && Array.isArray(c2.teams) && c2.teams.length > 0)
        ? resolveCupFinalWinnerTeam(c2)
        : null;
      const c2RecordForHist = c2WinnerForHist ? buildCupSeasonRecord(c2, seasonNow, c2WinnerForHist) : null;
      const c2NextHist = c2RecordForHist
        ? pushRecord(c2RecordForHist, prev['C2']?.championsHistory || [])
        : (prev['C2']?.championsHistory || []);
      if (nextSeasonHasWc && wcNextCompSnapshot) {
        next['C2'] = {
          ...wcNextCompSnapshot,
          inactiveForSeason: false,
          ...(pendingResolved && pendingResolved.compId !== 'C2' ? { careerTeamId: null, careerTeamName: null } : {}),
          championsHistory: c2NextHist
        };
      } else {
        next['C2'] = createDormantWorldCupComp({ ...(prev['C2'] || {}), championsHistory: c2NextHist }, nextSeasonNum);
      }

      // Avanzar las ligas a la nueva temporada (reseteo y ascensos/descensos)
      LEAGUE_IDS.forEach(id => {
        if (precomputedLeaguesById[id]) {
          next[id] = precomputedLeaguesById[id];
        }
      });

      // Si hay un precontrato firmado con un club de liga, apuntar el userTeamId de la liga al club contratado
      if (pendingResolved && pendingResolved.compId !== 'C2' && next[pendingResolved.compId]) {
        if (pendingResolved.div === 3) {
          next[pendingResolved.compId] = { ...next[pendingResolved.compId], userTeamId3: pendingResolved.teamId };
        } else if (pendingResolved.div === 2) {
          next[pendingResolved.compId] = { ...next[pendingResolved.compId], userTeamId2: pendingResolved.teamId };
        } else {
          next[pendingResolved.compId] = { ...next[pendingResolved.compId], userTeamId: pendingResolved.teamId };
        }
      }

      // Reconstruir Copas Nacionales (NC1..NC8) desde sus ligas actualizadas preservando palmarés
      NATIONAL_CUP_IDS.forEach((ncId) => {
        const cfg = NATIONAL_CUP_CONFIGS[ncId];
        const leagueForNc = precomputedLeaguesById[cfg.leagueId] || next[cfg.leagueId];
        const prevNcHist = prev[ncId]?.championsHistory || [];
        const builtNc = buildNationalCupFromLeague(
          leagueForNc,
          ncId,
          cfg.leagueId === activeCareerLeagueIdForCups ? activeCareerClubNameForCups : null,
          seasonNow + 1
        );
        if (builtNc) {
          next[ncId] = {
            ...builtNc,
            championsHistory: prevNcHist
          };
        }
      });

      const withOverrides = applyTeamOverridesToComps(next, teamOverrides);

      // Preservar mejoras permanentes con PE del club activo en Liga, C1, C3 y Copa Nacional (sólo si continúa en el mismo club)
      if (!pendingResolved && career?.active && !shouldArchiveAndExitCareer && !willArchiveFiredCareer && career.compId !== 'C2' && careerTeam?.name) {
        const clubName = careerTeam.name;
        const upgradedClubStats = {
          att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
          opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
          def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
        };
        const syncClubStats = (list?: any[]) =>
          Array.isArray(list)
            ? list.map((t: any) =>
                t && (t.id === career.teamId || t.name === clubName)
                  ? { ...t, att: upgradedClubStats.att, opp: upgradedClubStats.opp, def: upgradedClubStats.def }
                  : t
              )
            : list;

        if (withOverrides[career.compId]) {
          withOverrides[career.compId] = {
            ...withOverrides[career.compId],
            teams: syncClubStats(withOverrides[career.compId].teams),
            teams2: syncClubStats(withOverrides[career.compId].teams2),
            teams3: syncClubStats(withOverrides[career.compId].teams3)
          };
        }
        if (withOverrides['C1']?.teams) {
          withOverrides['C1'] = {
            ...withOverrides['C1'],
            teams: syncClubStats(withOverrides['C1'].teams)
          };
        }
        if (withOverrides['C3']?.teams) {
          withOverrides['C3'] = {
            ...withOverrides['C3'],
            teams: syncClubStats(withOverrides['C3'].teams)
          };
        }
        if (withOverrides['C4']?.teams) {
          withOverrides['C4'] = {
            ...withOverrides['C4'],
            teams: syncClubStats(withOverrides['C4'].teams)
          };
        }
        if (endSeasonNcId && withOverrides[endSeasonNcId]?.teams) {
          withOverrides[endSeasonNcId] = {
            ...withOverrides[endSeasonNcId],
            teams: syncClubStats(withOverrides[endSeasonNcId].teams)
          };
        }
      }

      return withOverrides;
    });

    if (shouldArchiveAndExitCareer) {
      const careerSnapshotForArchive = mergeCareerSnapshotWithEndSummary({
        career,
        seasonEndSummary,
        season: seasonNow
      });
      const archivedCareerEntry = buildCareerArchiveEntry({
        career: careerSnapshotForArchive,
        careerTeam,
        season: seasonNow,
        fired: Boolean(willArchiveFiredCareer || careerSnapshotForArchive?.fired)
      });
      setPastCareers(prev => [archivedCareerEntry, ...prev]);
      try {
        window.localStorage.removeItem(CAREER_KEY);
      } catch (e) {}
    }

    setCareerReview(null);
    setSeasonState({ season: seasonNow + 1, globalMatchday: 1, currentWeek: 1, phase: 'leagues', gameMode });
    if (pendingResolved) {
      setMilestoneToast({
        title: pendingResolved.compId === 'C2' ? '🌍 ¡Nuevo Ciclo Mundialista!' : '✍️ ¡Toma de Posesión Oficial!',
        desc: `Asumes el mando en ${pendingResolved.teamName} desde el arranque de la Temporada ${seasonNow + 1}.`,
        week: 1
      });
    } else if (isNaturalWcDrawMode && wcMine) {
      setMilestoneToast({
        title: '🌍 ¡Clasificados al Mundial!',
        desc: `${wcMine.name} superó el sorteo y disputará la Copa del Mundo (Temp. ${seasonNow + 1}).`,
        week: 1
      });
    } else {
      notifyWeekEntry(1);
    }
    setCareer(c => {
      if (!c.active) return c;
      if (shouldArchiveAndExitCareer) {
        return { ...DEFAULT_CAREER };
      }
      let updatedDiv = c.div;
      let wonPromotion = false;
      let movedClubForTier: any = null;
      const leagueComp = finishedLeaguesState[c.compId];
      if (leagueComp && leagueComp.type === 'league') {
        const sorted1 = sortStandings(leagueComp.teams || []);
        const sorted2 = sortStandings(leagueComp.teams2 || []);
        const sorted3 = sortStandings(leagueComp.teams3 || []);
        const matchClub = (t: any) => t.id === c.teamId || t.name === (careerTeam?.name || '');
        const promoMatch2 = sorted2.slice(0, 3).find(matchClub);
        const promoMatch3 = sorted3.slice(0, 3).find(matchClub);
        const relegMatch1 = sorted1.slice(-3).find(matchClub);
        const relegMatch2 = sorted3.length >= 4 && sorted2.length >= 7 ? sorted2.slice(-3).find(matchClub) : null;
        if (c.div === 3 && promoMatch3) {
          updatedDiv = 2;
          wonPromotion = true;
          movedClubForTier = promoMatch3;
        } else if (c.div === 2 && promoMatch2) {
          updatedDiv = 1;
          wonPromotion = true;
          movedClubForTier = promoMatch2;
        } else if (c.div === 1 && relegMatch1) {
          updatedDiv = 2;
          movedClubForTier = relegMatch1;
        } else if (c.div === 2 && relegMatch2) {
          updatedDiv = 3;
          movedClubForTier = relegMatch2;
        }
      }
      const alreadyProcessedSeason = c.lastProcessedSeason === seasonNow;
      const alreadyCountedPromotion = Boolean(
        alreadyProcessedSeason &&
        (c.seasonHistory || []).some((h: any) => h.season === seasonNow && h.promoted)
      );
      const summaryApplied = Boolean(
        seasonEndSummary &&
        !alreadyProcessedSeason &&
        !pending?.wasFiredBeforeSigning &&
        (c.signedForSeason !== seasonNow || Boolean(pending))
      );
      const summaryReview = summaryApplied ? seasonEndSummary!.review : null;
      const resolvedRep = summaryReview ? summaryReview.repAfter : clampRep(c.reputation || 10);
      const nextHistory = summaryApplied && seasonEndSummary?.seasonHistoryEntry
        ? [
            seasonEndSummary.seasonHistoryEntry,
            ...(c.seasonHistory || []).filter((h: any) => h.season !== seasonNow || h.midSeasonFired)
          ]
        : (c.seasonHistory || []);

      const nextTrophies = {
        leagues: (c.trophies?.leagues || 0) + (summaryApplied ? seasonEndSummary!.trophyDeltas.leagues : 0),
        champions: (c.trophies?.champions || 0) + (summaryApplied ? seasonEndSummary!.trophyDeltas.champions : 0),
        uel: (c.trophies?.uel || 0) + (summaryApplied ? seasonEndSummary!.trophyDeltas.uel : 0),
        uecl: (c.trophies?.uecl || 0) + (summaryApplied ? (seasonEndSummary!.trophyDeltas.uecl || 0) : 0),
        nationalCups: (c.trophies?.nationalCups || 0) + (summaryApplied ? (seasonEndSummary!.trophyDeltas.nationalCups || 0) : 0),
        promotions: (c.trophies?.promotions || 0) + (
          summaryApplied
            ? (wonPromotion || seasonEndSummary!.trophyDeltas.promotions > 0 ? 1 : 0)
            : (wonPromotion && !alreadyCountedPromotion ? 1 : 0)
        ),
        worldCup: (c.trophies?.worldCup || 0) + (summaryApplied ? (seasonEndSummary!.trophyDeltas.worldCup || 0) : 0)
      };

      // Si había un precontrato firmado para Temp. S+1, ejecutar aquí el traspaso limpio al arranque de la pretemporada
      if (pending && pendingResolved) {
        const takeoverRep = clampRep(resolvedRep + (pending.signingBonus || 0));
        const nextClub = pendingResolved.team;
        const cleanDist = nextClub
          ? { att: nextClub.att, opp: nextClub.opp, def: nextClub.def }
          : c.baseDist;
        return {
          ...c,
          active: true,
          compId: pendingResolved.compId,
          div: pendingResolved.div,
          teamId: pendingResolved.teamId,
          teamName: pendingResolved.teamName,
          tier: pendingResolved.tier,
          pe: 0,
          fired: false,
          dismissalBoardConfidence: null,
          badStreak: 0,
          reputation: takeoverRep,
          seasonStartReputation: takeoverRep,
          signingBonus: pending.signingBonus || 0,
          clQualified: pendingEuroQualification.cl,
          clQualifiedFor: pendingEuroQualification.cl ? seasonNow + 1 : null,
          uelQualified: pendingEuroQualification.uel,
          uelQualifiedFor: pendingEuroQualification.uel ? seasonNow + 1 : null,
          ueclQualified: pendingEuroQualification.uecl,
          ueclQualifiedFor: pendingEuroQualification.uecl ? seasonNow + 1 : null,
          clChampion: false,
          uelChampion: false,
          ueclChampion: false,
          offers: [],
          activeApplication: null,
          pendingAppResolutionModal: null,
          pendingWcPlayoff: null,
          wcRenewedForSeason: null,
          pendingDismissalModal: null,
          activeUltimatum: null,
          ultimatumCooldownUntilMatchday: 0,
          pendingUltimatumModal: null,
          pendingNextSeasonContract: null,
          contractStart: seasonNow + 1,
          contractSeasons: CONTRACT_SEASONS,
          signedForSeason: 0,
          transferredInSeason: 0,
          lastProcessedSeason: summaryApplied ? seasonNow : (c.lastProcessedSeason || seasonNow),
          joinedSeason: seasonNow + 1,
          joinedMatchday: 0,
          originalTeamStats: nextClub ? {
            teamId: pendingResolved.teamId,
            compId: pendingResolved.compId,
            div: pendingResolved.div,
            att: nextClub.att,
            opp: nextClub.opp,
            def: nextClub.def
          } : null,
          baseDist: cleanDist,
          tactic: cleanDist,
          seasonHistory: nextHistory,
          trophies: nextTrophies,
          completedOfficeWeeks: [],
          trainedMatchday: -1,
          trainedMatchKey: null,
          trainedLeagueMatchKey: null,
          trainedClMatchKey: null,
          trainedUelMatchKey: null,
          trainedUeclMatchKey: null,
          trainedNcMatchKey: null,
          trainedWcMatchKey: null,
          trainedWeek: null,
          lastTrainingResult: null,
          medicalImmunityWeeks: 0,
          activeInjury: null,
          lastSimulationFeedback: null,
          morale: MORALE_DEFAULT,
          moraleTalkCooldown: 0,
          ultimoAlientoCooldown: 0,
          lastMoraleEvent: null,
          pendingMoraleTalk: null,
          boardMoraleMomentum: 0,
          fatigue: resetFatigueForNewSeason(),
          fatigueRotationActive: false,
          lastFatigueEvent: null,
          lastMatchWeek: null,
          activeDilemma: null,
          nextDilemmaWeek: 6,
          lastDilemmaCheckedWeek: 0,
          pendingDilemmaFollowups: [],
          activePromise: null,
          lastResolvedPromise: null,
          lastTraitProcessedLogCount: 0,
          lastTraitBonusNote: null,
          pendingBoardEvent: null,
          activeBoardChallenge: null,
          nextBoardEventWeek: 14,
          lastBoardEventCheckedWeek: 0,
          boardEventsThisSeason: 0,
          boardEventTypesUsed: [],
          seasonPeEarned: 0,
          seasonLog: []
        };
      }

      const baseTier = summaryReview ? summaryReview.newTier : (c.tier || 1);
      const syncedTier = wonPromotion
        ? Math.min(4, Math.max(baseTier, movedClubForTier ? tierOf(movedClubForTier) : (updatedDiv === 1 ? 2 : 1)))
        : (updatedDiv > c.div ? Math.min(2, movedClubForTier ? tierOf(movedClubForTier) : 2) : baseTier);
      const nextPe = summaryReview
        ? (summaryReview.fired ? 0 : capPE((c.pe || 0) + summaryReview.peGain, seasonEndSummary!.resolvedTeam, syncedTier))
        : (c.pe || 0);
      const shouldKeepOrFillOffers = (isContinuingWorldCup && isNaturalWcDrawMode)
        ? []
        : (c.offers && c.offers.length > 0)
          ? c.offers
          : (summaryReview ? summaryReview.offers : []);

      const endSeasonDismissalModal = summaryApplied && summaryReview?.fired && !c.fired
        ? {
            id: `dismiss-end-${seasonNow}-${c.teamId}`,
            season: seasonNow,
            isEndOfSeason: true,
            teamName: summaryReview.teamName,
            compName: summaryReview.compName,
            div: c.div,
            tier: c.tier || 1,
            color1: careerTeam?.color1,
            color2: careerTeam?.color2,
            isFlag: careerTeam?.isFlag,
            position: summaryReview.position,
            expected: summaryReview.expected,
            totalTeams: summaryReview.totalTeams,
            boardConfidenceScore: summaryReview.boardConfidenceScore,
            reason: summaryReview.note,
            repPenalty: Math.max(0, Math.round(((c.reputation || 10) - summaryReview.repAfter) * 10) / 10),
            repAfter: summaryReview.repAfter,
            offersCount: summaryReview.offers?.length || 0
          }
        : null;

      return {
        ...c,
        div: updatedDiv,
        teamId: isContinuingWorldCup
          ? (wcMine ? wcMine.id : (wcPlayoffForNewSeason ? null : c.teamId))
          : c.teamId,
        teamName: isContinuingWorldCup
          ? (wcMine ? wcMine.name : (continuingWcTeamSnapshot?.name || c.teamName))
          : c.teamName,
        tier: syncedTier,
        reputation: resolvedRep,
        pe: nextPe,
        fired: summaryReview ? summaryReview.fired : c.fired,
        dismissalBoardConfidence: (summaryReview ? summaryReview.fired : c.fired)
          ? (typeof c.dismissalBoardConfidence === 'number'
              ? c.dismissalBoardConfidence
              : (summaryReview?.boardConfidenceScore ?? null))
          : null,
        badStreak: summaryReview ? summaryReview.badStreak : c.badStreak,
        clQualified: Boolean(careerQualifiedCLName),
        clQualifiedFor: careerQualifiedCLName ? seasonNow + 1 : null,
        uelQualified: Boolean(careerQualifiedUELName),
        uelQualifiedFor: careerQualifiedUELName ? seasonNow + 1 : null,
        ueclQualified: Boolean(careerQualifiedUECLName),
        ueclQualifiedFor: careerQualifiedUECLName ? seasonNow + 1 : null,
        clChampion: false,
        uelChampion: false,
        ueclChampion: false,
        signingBonus: 0,
        seasonStartReputation: resolvedRep,
        offers: shouldKeepOrFillOffers,
        pendingWcPlayoff: wcPlayoffForNewSeason || null,
        wcRenewedForSeason: null,
        contractStart: opts?.continueWorldCup ? seasonNow + 1 : c.contractStart,
        signedForSeason: opts?.continueWorldCup ? seasonNow : c.signedForSeason,
        pendingDismissalModal: endSeasonDismissalModal,
        activeUltimatum: null,
        ultimatumCooldownUntilMatchday: 0,
        pendingUltimatumModal: null,
        lastProcessedSeason: summaryApplied ? seasonNow : (c.lastProcessedSeason || seasonNow),
        joinedSeason: seasonNow + 1,
        joinedMatchday: 0,
        originalTeamStats: (isContinuingWorldCup && wcMine && c.originalTeamStats)
          ? { ...c.originalTeamStats, teamId: wcMine.id }
          : c.originalTeamStats,
        seasonHistory: nextHistory,
        trophies: nextTrophies,
        completedOfficeWeeks: [],
        trainedMatchday: -1,
        trainedMatchKey: null,
        trainedClMatchKey: null,
        trainedUelMatchKey: null,
        trainedUeclMatchKey: null,
        trainedNcMatchKey: null,
        trainedWeek: null,
        lastTrainingResult: null,
        medicalImmunityWeeks: 0,
        activeInjury: null,
        lastSimulationFeedback: null,
        morale: resetMoraleForNewSeason(c.morale),
        moraleTalkCooldown: 0,
        ultimoAlientoCooldown: 0,
        lastMoraleEvent: null,
        pendingMoraleTalk: null,
        boardMoraleMomentum: 0,
        fatigue: resetFatigueForNewSeason(),
        fatigueRotationActive: (summaryReview ? summaryReview.fired : c.fired) ? false : Boolean(c.fatigueRotationActive),
        lastFatigueEvent: null,
        lastMatchWeek: null,
        activeDilemma: null,
        nextDilemmaWeek: 6,
        lastDilemmaCheckedWeek: 0,
        pendingDilemmaFollowups: [],
        activePromise: null,
        lastResolvedPromise: null,
        lastTraitProcessedLogCount: 0,
        lastTraitBonusNote: null,
        pendingBoardEvent: null,
        activeBoardChallenge: null,
        nextBoardEventWeek: 14,
        lastBoardEventCheckedWeek: 0,
        boardEventsThisSeason: 0,
        boardEventTypesUsed: [],
        earlyRenewalRespondedSeason: 0,
        seasonPeEarned: 0,
        seasonLog: []
      };
    });
    setActiveCompId(null);
    setCompView('main');
    if (shouldArchiveAndExitCareer) {
      setView(targetView === 'hub' ? 'hub' : 'careerSelect');
    } else if (targetView === 'career' || (targetView !== 'hub' && career.active && view === 'career')) {
      setCareerTab('main');
      setView('career');
    } else {
      setView(targetView || 'hub');
    }
  };

  // El reloj global avanza de forma sincronizada en bloque. Cuando todas las ligas concluyen, se marca fase de cierre
  useEffect(() => {
    if (seasonState.phase !== 'leagues') return;
    if (LEAGUE_IDS.every(id => leagueSeasonOver(comps[id]))) {
      setSeasonState(s => ({ ...s, phase: 'closing' }));
    }
  }, [comps, seasonState.phase]);


  const archiveCompetition = (compId: string, div: number, customWinner: any = null, compOverride: any = null, skipSetComps: boolean = false) => {
    const comp = compOverride || comps[compId];
    if (!comp) return;
    const divNum = div === 3 ? 3 : div === 2 ? 2 : 1;
    const t = divNum === 3 ? comp.teams3 : divNum === 2 ? comp.teams2 : comp.teams;

    let winner = customWinner;
    if (!winner && Array.isArray(t) && t.length > 0) {
      if (comp.type === 'league') {
        winner = sortStandings(t)[0];
      } else {
        winner = resolveCupFinalWinnerTeam({ teams: t, bracket: comp.bracket });
      }
    }

    const currentSeasonNum = comp.season || seasonState?.season || 1;
    const uniqueArchId = `arch_${compId}_${divNum}_s${currentSeasonNum}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const entry = { 
      id: uniqueArchId, compId, name: comp.name, date: new Date().toLocaleDateString(), div: divNum, winner, 
      teams: t, history: divNum === 3 ? comp.history3 : divNum === 2 ? comp.history2 : comp.history, bracket: comp.bracket, groups: comp.groups, phase: comp.phase, type: comp.type,
      season: currentSeasonNum
    };
    const isCupArchive = compId === 'C1' || compId === 'C2' || compId === 'C3' || compId === 'CUSTOM' || comp.type !== 'league';
    setArchive(prev => sanitizeArchive([
      entry,
      ...(prev || []).filter(e => !(
        e.compId === compId &&
        (e.div || 1) === (divNum || 1) &&
        (!isCupArchive || (Number(e.season) || 1) === currentSeasonNum)
      ))
    ]));
    if (winner) {
      const activeRecord = comp.type === 'league' 
        ? buildSeasonRecord(t, currentSeasonNum) 
        : buildCupSeasonRecord(comp, currentSeasonNum, winner);

      registerTitle({
        compId, 
        compName: comp.name, 
        type: comp.type === 'league' ? 'league' : 'cup',
        div: divNum, 
        winner: {
          name: winner.name,
          color1: winner.color1,
          color2: winner.color2,
          isFlag: winner.isFlag,
          pts: winner.pts,
          gf: winner.gf,
          ga: winner.ga,
          w: winner.w,
          d: winner.d,
          l: winner.l
        }, 
        runnerUp: activeRecord?.runnerUp || null,
        thirdPlace: activeRecord?.thirdPlace || null,
        finalMatch: activeRecord?.finalMatch || null,
        records: activeRecord?.records,
        season: currentSeasonNum
      });
      if (!skipSetComps) {
        if (comp.type !== 'league') {
          const cupRecord = activeRecord || buildCupSeasonRecord(comp, currentSeasonNum, winner);
          if (cupRecord) {
            const refCurrent = compsRef.current?.[compId];
            if (refCurrent) {
              compsRef.current = {
                ...compsRef.current,
                [compId]: {
                  ...refCurrent,
                  championsHistory: pushRecord(cupRecord, refCurrent.championsHistory)
                }
              };
            }
            setComps(prev => {
              const current = prev[compId];
              if (!current) return prev;
              return {
                ...prev,
                [compId]: {
                  ...current,
                  championsHistory: pushRecord(cupRecord, current.championsHistory)
                }
              };
            });
          }
        } else {
          const legRecord = activeRecord || buildSeasonRecord(t, currentSeasonNum);
          const chKey = divNum === 3 ? 'championsHistory3' : divNum === 2 ? 'championsHistory2' : 'championsHistory';
          if (legRecord) {
            const refCurrent = compsRef.current?.[compId];
            if (refCurrent) {
              compsRef.current = {
                ...compsRef.current,
                [compId]: {
                  ...refCurrent,
                  [chKey]: pushRecord(legRecord, refCurrent[chKey])
                }
              };
            }
            setComps(prev => {
              const current = prev[compId];
              if (!current) return prev;
              return {
                ...prev,
                [compId]: {
                  ...current,
                  [chKey]: pushRecord(legRecord, current[chKey])
                }
              };
            });
          }
        }
      }
    }
  };

  const [matchState, setMatchState] = useState(null);
  const [rolling, setRolling] = useState(false);
  const rollingRef = useRef(false);
  const rollIntervalRef = useRef(null);
  const rollTimeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (rollIntervalRef.current) clearInterval(rollIntervalRef.current);
      if (rollTimeoutRef.current) clearTimeout(rollTimeoutRef.current);
      stopGoalCheer();
    };
  }, []);

  const prevLiveMatchSnapshotRef = useRef<{
    matchRef: any;
    scoreH: number;
    scoreA: number;
    penH: number;
    penA: number;
    logsLen: number;
  } | null>(null);

  useEffect(() => {
    const isPlayingView =
      (view === 'careerMatch' || (view === 'competition' && compView === 'playing')) &&
      Boolean(matchState);

    if (!isPlayingView || !matchState) {
      prevLiveMatchSnapshotRef.current = null;
      stopGoalCheer();
      return;
    }

    const scoreH = matchState.scoreH || 0;
    const scoreA = matchState.scoreA || 0;
    const penH = matchState.penalties?.scoreH || 0;
    const penA = matchState.penalties?.scoreA || 0;
    const logsLen = Array.isArray(matchState.logs) ? matchState.logs.length : 0;

    const prev = prevLiveMatchSnapshotRef.current;
    if (
      prev &&
      prev.matchRef &&
      prev.matchRef.home === matchState.home &&
      prev.matchRef.away === matchState.away &&
      logsLen > prev.logsLen
    ) {
      const scoredRegularGoal = scoreH > prev.scoreH || scoreA > prev.scoreA;
      const scoredPenaltyGoal = penH > prev.penH || penA > prev.penA;
      if (scoredRegularGoal || scoredPenaltyGoal) {
        playGoalCheer();
      }
    }

    prevLiveMatchSnapshotRef.current = {
      matchRef: matchState,
      scoreH,
      scoreA,
      penH,
      penA,
      logsLen
    };
  }, [view, compView, matchState]);

  const cancelActiveMatch = () => {
    if (rollIntervalRef.current) {
      clearInterval(rollIntervalRef.current);
      rollIntervalRef.current = null;
    }
    if (rollTimeoutRef.current) {
      clearTimeout(rollTimeoutRef.current);
      rollTimeoutRef.current = null;
    }
    rollingRef.current = false;
    setRolling(false);
    setMatchState(null);
    if (view === 'careerMatch') {
      setView('career');
    } else {
      setCompView('main');
    }
  };

  const startMatch = (homeId, awayId, divOrIsDiv2?: boolean | 1 | 2 | 3) => {
    if (rollIntervalRef.current) { clearInterval(rollIntervalRef.current); rollIntervalRef.current = null; }
    if (rollTimeoutRef.current) { clearTimeout(rollTimeoutRef.current); rollTimeoutRef.current = null; }
    rollingRef.current = false;
    setRolling(false);

    const matchDiv: 1 | 2 | 3 = typeof divOrIsDiv2 === 'number' ? divOrIsDiv2 : (divOrIsDiv2 ? 2 : 1);

    // Verificación estricta de calendario: los partidos solo pueden disputarse en su semana oficial (salvo Mundial directo)
    const currentWk = seasonState.currentWeek || 1;
    const weekStatus = getCompetitionWeekStatus(activeComp, currentWk, matchDiv, comps, {
      seasonNumber: seasonState?.season || 1,
      ignoreCalendarSchedule:
        (gameMode === 'worldcup' && activeCompId === 'C2') ||
        Boolean(activeComp?.isCustomTournament) ||
        activeCompId === 'CUSTOM'
    });
    if (!weekStatus.canPlayOrSimulate && activeComp.type !== 'knockout') {
      return;
    }

    const sourceTeams = matchDiv === 3 ? activeComp.teams3 : matchDiv === 2 ? activeComp.teams2 : activeComp.teams;
    let home = sourceTeams.find(t => t.id === homeId);
    let away = sourceTeams.find(t => t.id === awayId);
    if (!home || !away) return;

    if (career?.active && careerTeam) {
      const matchesCupTeam = (compObj: any, teamObj: any) =>
        Boolean(compObj && (compObj.careerTeamId === teamObj.id || compObj.teams?.some((t: any) => t.id === teamObj.id && t.name === careerTeam.name)));
      const isCareerClubInLeague = activeCompId === career.compId && career.div === matchDiv;
      const isCareerInCup =
        (activeCompId === 'C1' && matchesCupTeam(comps['C1'], home)) ||
        (activeCompId === 'C3' && matchesCupTeam(comps['C3'], home)) ||
        (activeCompId?.startsWith('NC') && matchesCupTeam(comps[activeCompId], home)) ||
        (activeCompId === 'C2' && career.compId === 'C2');
      const isCareerAwayInCup =
        (activeCompId === 'C1' && matchesCupTeam(comps['C1'], away)) ||
        (activeCompId === 'C3' && matchesCupTeam(comps['C3'], away)) ||
        (activeCompId?.startsWith('NC') && matchesCupTeam(comps[activeCompId], away)) ||
        (activeCompId === 'C2' && career.compId === 'C2');
      const isCareerHome = (home.name === careerTeam.name) && (isCareerClubInLeague || isCareerInCup);
      const isCareerAway = (away.name === careerTeam.name) && (isCareerClubInLeague || isCareerAwayInCup);

      if (isCareerHome || isCareerAway) {
        const base = {
          att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
          opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
          def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
        };
        const injuryScope = activeCompId === 'C1'
          ? 'C1'
          : activeCompId === 'C3'
            ? 'C3'
            : activeCompId === 'C4'
              ? 'C4'
              : activeCompId === 'C2'
                ? 'C2'
                : activeCompId?.startsWith('NC')
                  ? 'NC'
                  : 'league';
        const scopeKey = activeCompId === 'C1'
          ? clMatchKey
          : activeCompId === 'C3'
            ? uelMatchKey
            : activeCompId === 'C4'
              ? ueclMatchKey
              : activeCompId === 'C2'
                ? wcMatchKey
                : activeCompId?.startsWith('NC')
                  ? ncMatchKey
                  : leagueMatchKey;
        const injury = (
          (isCareerClubInLeague || activeCompId === 'C1' || activeCompId === 'C3' || activeCompId === 'C4' || activeCompId === 'C2' || activeCompId?.startsWith('NC')) &&
          isInjuryValidForScope(career.activeInjury, {
            scope: injuryScope,
            matchKey: scopeKey,
            careerMd
          })
        ) ? career.activeInjury : null;
        let dist = career.tactic ? { ...career.tactic } : { ...base };
        if (injury) {
          dist = {
            ...dist,
            [injury.attr]: Math.max(1, (dist[injury.attr] || base[injury.attr] || 1) - (injury.penalty || 1))
          };
        }
        if (isCareerHome) {
          home = { ...home, att: dist.att, opp: dist.opp, def: dist.def };
        }
        if (isCareerAway) {
          away = { ...away, att: dist.att, opp: dist.opp, def: dist.def };
        }
      }
    }

    const isTwoLegComp =
      !activeComp?.isCustomTournament &&
      activeCompId !== 'CUSTOM' &&
      (activeCompId === 'C1' || activeCompId === 'C3' || activeCompId === 'C4');
    const isVuelta = isTwoLegComp && activeComp.matchday % 2 !== 0 && activeComp.phase !== 'Final' && activeComp.phase !== 'TercerPuesto' && activeComp.phase !== 'groups' && activeComp.phase !== 'swiss';
    let aggregate = null;
    if (isVuelta && activeComp.bracket) {
      const matchArray = Array.isArray(activeComp.bracket[activeComp.phase]) ? activeComp.bracket[activeComp.phase] : [activeComp.bracket[activeComp.phase]];
      const match = matchArray.find(m => m && m.hId === awayId && m.aId === homeId);
      if (match) aggregate = { sh: match.sa, sa: match.sh };
    }

    setMatchState(null);
    setMatchState({
      home, away, scoreH: 0, scoreA: 0, oppH: home.opp, oppA: away.opp, turn: 'H', phase: 'att', isDiv2Context: matchDiv === 2, matchDiv,
      logs: ['⚽ ¡Comienza el encuentro!', aggregate ? `📊 Global: ${aggregate.sh} - ${aggregate.sa}` : 'Al terreno de juego.'],
      lastDie: 1, finished: false, isKnockout: activeComp.type === 'knockout' || (activeComp.type === 'cup' && activeComp.phase !== 'groups' && activeComp.phase !== 'swiss'), penalties: null, aggregate
    });
    setCompView('playing');
  };

  const handleRoll = () => {
    if (rollingRef.current || rolling || !matchState || matchState.finished || matchState.pendingMoraleReroll) return;
    rollingRef.current = true;
    setRolling(true);
    if (rollIntervalRef.current) { clearInterval(rollIntervalRef.current); rollIntervalRef.current = null; }
    if (rollTimeoutRef.current) { clearTimeout(rollTimeoutRef.current); rollTimeoutRef.current = null; }
    const die = roll1D6();
    setMatchState(prev => prev ? { ...prev, lastDie: die, rollSeq: (prev.rollSeq || 0) + 1 } : prev);

    rollTimeoutRef.current = setTimeout(() => {
      rollTimeoutRef.current = null;
      setMatchState(prev => {
        if (!prev) return prev;
        if (prev.phase === 'penalties') {
          const isHome = prev.penalties.turn === 'H';
          const attacker = isHome ? prev.home : prev.away;
          const defender = isHome ? prev.away : prev.home;
          let { scoreH, scoreA, shotsH, shotsA, phase: penPhase = 'att' } = prev.penalties;
          let historyH = [...(prev.penalties.historyH || [])]; let historyA = [...(prev.penalties.historyA || [])];
          let newLogs = [...prev.logs]; let nextTurn = prev.penalties.turn;

          if (penPhase === 'att') {
            if (die <= attacker.att) { newLogs.unshift('🎯 ' + attacker.name + ' saca un ' + die + '. ¡A portería!'); penPhase = 'gk'; } 
            else {
              newLogs.unshift('❌ ' + attacker.name + ' falló el penalti (' + die + ').');
              if (isHome) { historyH = [...historyH, false]; shotsH++; } else { historyA = [...historyA, false]; shotsA++; }
              nextTurn = isHome ? 'A' : 'H'; penPhase = 'att';
            }
          } else {
            if (die > defender.def) {
              newLogs.unshift('⚽ ¡GOL de penalti! ' + attacker.name + ' marcó.');
              if (isHome) { historyH = [...historyH, true]; scoreH++; } else { historyA = [...historyA, true]; scoreA++; }
            } else {
              newLogs.unshift('🧤 ¡PARADÓN! El portero detuvo el penalti.');
              if (isHome) historyH = [...historyH, false]; else historyA = [...historyA, false];
            }
            if (isHome) shotsH++; else shotsA++;
            nextTurn = isHome ? 'A' : 'H'; penPhase = 'att';
          }

          let finished = false;
          if (penPhase === 'att') {
            if (shotsH >= 5 && shotsA >= 5) { if (scoreH !== scoreA && shotsH === shotsA) finished = true; }
            else if (scoreH > scoreA + (5 - shotsA) || scoreA > scoreH + (5 - shotsH)) finished = true;
          }
          if (finished) {
            newLogs.unshift('🏆 Ganador tanda: ' + (scoreH > scoreA ? prev.home.name : prev.away.name));
            return { ...prev, lastDie: die, logs: newLogs, finished: true, penalties: { scoreH, scoreA, shotsH, shotsA, finished: true, historyH, historyA } };
          }
          return { ...prev, lastDie: die, logs: newLogs, penalties: { scoreH, scoreA, shotsH, shotsA, turn: nextTurn, phase: penPhase, historyH, historyA } };
        }

        const isHome = prev.turn === 'H';
        const attacker = isHome ? prev.home : prev.away; const defender = isHome ? prev.away : prev.home;
        let newLogs = [...prev.logs]; let { scoreH, scoreA, phase: newPhase } = prev;
        const canOfferUltimoAliento = Boolean(
          prev.careerMatch &&
          prev.careerMoraleRerollAvailable &&
          !prev.careerMoraleRerollUsed &&
          prev.userSide === prev.turn
        );

        if (newPhase === 'att') {
          if (die <= attacker.att) { newLogs.unshift('🎯 ' + attacker.name + ' saca ' + die + '. ¡Va a portería!'); newPhase = 'gk'; } 
          else if (canOfferUltimoAliento) {
            newLogs.unshift('❌ ' + attacker.name + ' falla (Dado: ' + die + '). 🔥 ¡Último Aliento disponible!');
            return {
              ...prev,
              lastDie: die,
              logs: newLogs,
              phase: 'att',
              pendingMoraleReroll: { phase: 'att', die, attackerName: attacker.name }
            };
          } else {
            newLogs.unshift('❌ ' + attacker.name + ' falla (Dado: ' + die + ').');
            return advanceTurn({ ...prev, lastDie: die, logs: newLogs, phase: 'att' });
          }
        } else {
          if (die > defender.def) {
            newLogs.unshift('⚽ ¡GOL de ' + attacker.name + '! (Dado: ' + die + ')');
            isHome ? scoreH++ : scoreA++;
            const rescuedViaAttack = Boolean(prev.careerMoraleRerollPendingGkCheck && prev.userSide === prev.turn);
            return advanceTurn({
              ...prev,
              lastDie: die,
              logs: newLogs,
              scoreH,
              scoreA,
              phase: 'att',
              careerMoraleRerollPendingGkCheck: false,
              careerMoraleRerollSavedGoal: Boolean(prev.careerMoraleRerollSavedGoal || rescuedViaAttack)
            });
          } else if (canOfferUltimoAliento) {
            newLogs.unshift('🧤 ¡PARADÓN! Evitó el gol (Dado: ' + die + '). 🔥 ¡Último Aliento disponible!');
            return {
              ...prev,
              lastDie: die,
              logs: newLogs,
              phase: 'gk',
              careerMoraleRerollPendingGkCheck: false,
              pendingMoraleReroll: { phase: 'gk', die, attackerName: attacker.name }
            };
          } else {
            newLogs.unshift('🧤 ¡PARADÓN! Evitó el gol (Dado: ' + die + ').');
            return advanceTurn({ ...prev, lastDie: die, logs: newLogs, phase: 'att', careerMoraleRerollPendingGkCheck: false });
          }
        }
        return { ...prev, lastDie: die, logs: newLogs, phase: newPhase };
      });
      rollingRef.current = false;
      setRolling(false);
    }, 760);
  };

  const handleUseMoraleReroll = () => {
    if (rollingRef.current || rolling || !matchState?.pendingMoraleReroll) return;
    rollingRef.current = true;
    setRolling(true);
    if (rollIntervalRef.current) { clearInterval(rollIntervalRef.current); rollIntervalRef.current = null; }
    if (rollTimeoutRef.current) { clearTimeout(rollTimeoutRef.current); rollTimeoutRef.current = null; }
    const die = roll1D6();
    setMatchState(prev => prev ? { ...prev, lastDie: die, rollSeq: (prev.rollSeq || 0) + 1 } : prev);

    rollTimeoutRef.current = setTimeout(() => {
      rollTimeoutRef.current = null;
      setMatchState(prev => {
        if (!prev || !prev.pendingMoraleReroll) return prev;
        const isHome = prev.turn === 'H';
        const attacker = isHome ? prev.home : prev.away;
        const defender = isHome ? prev.away : prev.home;
        const rerollPhase = prev.pendingMoraleReroll.phase;
        const newLogs = [...prev.logs];
        let { scoreH, scoreA } = prev;

        if (rerollPhase === 'att') {
          if (die <= attacker.att) {
            newLogs.unshift('🔥 ¡Último Aliento! ' + attacker.name + ' repite y saca ' + die + '. ¡Va a portería!');
            return {
              ...prev,
              lastDie: die,
              logs: newLogs,
              phase: 'gk',
              careerMoraleRerollUsed: true,
              careerMoraleRerollPendingGkCheck: true,
              pendingMoraleReroll: null
            };
          }
          newLogs.unshift('🔥 Último Aliento gastado (' + die + '): no logró conectar.');
          return advanceTurn({
            ...prev,
            lastDie: die,
            logs: newLogs,
            phase: 'att',
            careerMoraleRerollUsed: true,
            careerMoraleRerollPendingGkCheck: false,
            pendingMoraleReroll: null
          });
        }

        let rescuedGoal = Boolean(prev.careerMoraleRerollSavedGoal);
        if (die > defender.def) {
          newLogs.unshift('🔥 ¡GOL DE ÚLTIMO ALIENTO! ' + attacker.name + ' rompe al portero (Dado: ' + die + ')');
          isHome ? scoreH++ : scoreA++;
          rescuedGoal = true;
        } else {
          newLogs.unshift('🔥 Último Aliento gastado (' + die + '): el portero vuelve a evitarlo.');
        }
        return advanceTurn({
          ...prev,
          lastDie: die,
          logs: newLogs,
          scoreH,
          scoreA,
          phase: 'att',
          careerMoraleRerollUsed: true,
          careerMoraleRerollSavedGoal: rescuedGoal,
          careerMoraleRerollPendingGkCheck: false,
          pendingMoraleReroll: null
        });
      });
      rollingRef.current = false;
      setRolling(false);
    }, 760);
  };

  const handleSkipMoraleReroll = () => {
    if (rollingRef.current || rolling) return;
    setMatchState(prev => {
      if (!prev || !prev.pendingMoraleReroll) return prev;
      return advanceTurn({
        ...prev,
        phase: 'att',
        careerMoraleRerollPendingGkCheck: false,
        pendingMoraleReroll: null
      });
    });
  };

  const advanceTurn = (state) => {
    let nextOppH = state.turn === 'H' ? state.oppH - 1 : state.oppH;
    let nextOppA = state.turn === 'A' ? state.oppA - 1 : state.oppA;
    let nextTurn = state.turn === 'H' ? 'A' : 'H';
    if (nextTurn === 'H' && nextOppH <= 0) nextTurn = 'A';
    if (nextTurn === 'A' && nextOppA <= 0) nextTurn = 'H';

    if (nextOppH <= 0 && nextOppA <= 0) {
      const isWorldCupMatch = !!(state.isWorldCup || state.careerWcMatch || (!state.careerMatch && activeCompId === 'C2'));
      const isTwoLeggedComp = !isWorldCupMatch && (
        state.careerMatch
          ? !!(state.isChampions || state.careerChampionsMatch || state.isEuropaLeague || state.careerUelMatch || state.isConferenceLeague || state.careerUeclMatch)
          : (activeCompId === 'C1' || activeCompId === 'C3' || activeCompId === 'C4' || !!state.isChampions || !!state.isEuropaLeague || !!state.isConferenceLeague)
      );
      const comp = state.careerMatch
        ? ((state.isChampions || state.careerChampionsMatch) ? comps['C1'] : (state.isEuropaLeague || state.careerUelMatch) ? comps['C3'] : (state.isConferenceLeague || state.careerUeclMatch) ? comps['C4'] : isWorldCupMatch ? comps['C2'] : null)
        : ((activeCompId ? comps[activeCompId] : null) || (state.isChampions ? comps['C1'] : null));
      const phase = state.wcPhase || state.championsPhase || state.uelPhase || state.ueclPhase || comp?.phase;
      const isSingleMatchPhase = phase === 'Final' || phase === 'TercerPuesto' || phase === 'groups' || phase === 'swiss';
      const isIda = isTwoLeggedComp && !isSingleMatchPhase && (state.isVuelta === false || (state.isVuelta === undefined && comp && (comp.matchday || 0) % 2 === 0));
      const isVuelta = isTwoLeggedComp && !isSingleMatchPhase && (state.isVuelta === true || (state.isVuelta === undefined && comp && (comp.matchday || 0) % 2 !== 0));

      let needsPenalties = false;
      if (state.isKnockout) {
        if (isVuelta) {
          if (state.aggregate) {
            needsPenalties = (state.aggregate.sh + state.scoreH === state.aggregate.sa + state.scoreA);
          } else {
            needsPenalties = (state.scoreH === state.scoreA);
          }
        } else if (!isIda) {
          needsPenalties = (state.scoreH === state.scoreA);
        }
      }

      if (needsPenalties) return { ...state, oppH: 0, oppA: 0, phase: 'penalties', penalties: { scoreH: 0, scoreA: 0, turn: 'H', shotsH: 0, shotsA: 0, phase: 'att', finished: false, historyH: [], historyA: [] }, logs: ['⚖️ Empate en el global. ¡Tanda de Penaltis!', ...state.logs] };
      return { ...state, oppH: 0, oppA: 0, finished: true, logs: ['🏁 Final del partido.', ...state.logs] };
    }
    return { ...state, oppH: nextOppH, oppA: nextOppA, turn: nextTurn, phase: 'att' };
  };

  const simulateDivisionMatchday = (teams: any[], matchday: number, history: any[], compId?: string, divOrIsDiv2?: boolean | 1 | 2 | 3) => {
    const targetDiv = typeof divOrIsDiv2 === 'number' ? divOrIsDiv2 : (divOrIsDiv2 ? 2 : 1);
    const schedule = generateLeagueSchedule(teams);
    if (matchday >= schedule.length) return null;
    const currentRound = Array.isArray(schedule) ? schedule[matchday] : [];
    const results = currentRound.map((m: any) => {
      let h = teams.find((t: any) => t.id === m.homeId);
      let a = teams.find((t: any) => t.id === m.awayId);
      let careerUserSide: 'H' | 'A' | null = null;
      let careerRerollAvailable = false;
      if (career?.active && careerTeam) {
        const isCareerHome = h && (h.name === careerTeam.name) && (compId ? (compId === career.compId && career.div === targetDiv) : (h.id === career.teamId && h.name === careerTeam.name));
        const isCareerAway = a && (a.name === careerTeam.name) && (compId ? (compId === career.compId && career.div === targetDiv) : (a.id === career.teamId && a.name === careerTeam.name));

        if (isCareerHome || isCareerAway) {
          const base = {
            att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
            opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
            def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
          };
          const injury = (
            matchday === careerMd &&
            isInjuryValidForScope(career.activeInjury, {
              scope: 'league',
              matchKey: leagueMatchKey,
              careerMd
            })
          ) ? career.activeInjury : null;
          let dist = career.tactic ? { ...career.tactic } : { ...base };
          if (injury) {
            dist = {
              ...dist,
              [injury.attr]: Math.max(1, (dist[injury.attr] || base[injury.attr] || 1) - (injury.penalty || 1))
            };
          }
          const moraleMods = resolveCareerMoraleMatchModifiers({
            morale: career.morale,
            tier: career.tier,
            baseDist: base,
            ultimoAlientoCooldown: career.ultimoAlientoCooldown || 0
          });
          if (moraleMods.crisisDefPenalty > 0) {
            dist = { ...dist, def: Math.max(1, (dist.def || 1) - moraleMods.crisisDefPenalty) };
          }
          careerUserSide = isCareerHome ? 'H' : 'A';
          careerRerollAvailable = moraleMods.rerollAvailable;
          if (isCareerHome && h) {
            h = { ...h, att: dist.att, opp: dist.opp, def: dist.def };
          }
          if (isCareerAway && a) {
            a = { ...a, att: dist.att, opp: dist.opp, def: dist.def };
          }
        }
      }
      const { sh, sa } = careerUserSide
        ? simMatchGoalsWithMorale({
            oppH: h?.opp,
            attH: h?.att,
            defA: a?.def,
            oppA: a?.opp,
            attA: a?.att,
            defH: h?.def,
            userSide: careerUserSide,
            rerollAvailable: careerRerollAvailable
          })
        : simMatchGoals(h?.opp, h?.att, a?.def, a?.opp, a?.att, h?.def);
      return { hId: m.homeId, aId: m.awayId, sh, sa };
    });
    const updatedTeams = teams.map((t: any) => {
      const res = results.find((r: any) => r.hId === t.id || r.aId === t.id);
      if (!res) return t;
      const isHome = res.hId === t.id;
      const gf = isHome ? res.sh : res.sa; const ga = isHome ? res.sa : res.sh;
      const w = gf > ga ? 1 : 0; const d = gf === ga ? 1 : 0; const l = gf < ga ? 1 : 0;
      return { ...t, p: t.p + 1, w: t.w + w, d: t.d + d, l: t.l + l, gf: t.gf + gf, ga: t.ga + ga, pts: t.pts + (w * 3 + d) };
    });
    const isFinished = matchday >= schedule.length - 1;
    const nextMatchday = matchday + 1;
    const newHistory = [{ day: matchday + 1, results }, ...history];
    return { updatedTeams, nextMatchday, newHistory, isFinished };
  };

  const advanceDivisionToMatchday = (
    teams: any[],
    currentMd: number,
    history: any[],
    compId: string,
    divOrIsDiv2: boolean | 1 | 2 | 3,
    targetMd?: number
  ) => {
    const safeTeams = Array.isArray(teams) ? teams : [];
    const total = divTotalRounds(safeTeams);
    const goalMd = targetMd !== undefined ? Math.min(total, targetMd) : total;
    let updTeams = safeTeams;
    let md = currentMd || 0;
    let updHist = Array.isArray(history) ? history : [];
    let touched = false;
    let guard = 0;

    while (md < goalMd && guard++ < 80) {
      const res = simulateDivisionMatchday(updTeams, md, updHist, compId, divOrIsDiv2);
      if (!res || res.nextMatchday === md) break;
      updTeams = res.updatedTeams;
      md = res.nextMatchday;
      updHist = res.newHistory;
      touched = true;
      if (res.isFinished) break;
    }

    return {
      updatedTeams: updTeams,
      nextMatchday: md,
      newHistory: updHist.slice(0, 38),
      isFinished: md >= total,
      touched
    };
  };

  const completeLeagueToSeasonEnd = (
    comp: any,
    compId: string,
    opts?: { targetMatchday?: number; markFinishedFlag?: boolean }
  ) => {
    if (!comp || comp.type !== 'league') return { comp, touched: false };
    const r1 = advanceDivisionToMatchday(comp.teams || [], comp.matchday || 0, comp.history || [], compId, 1, opts?.targetMatchday);
    const r2 = advanceDivisionToMatchday(comp.teams2 || [], comp.matchday2 || 0, comp.history2 || [], compId, 2, opts?.targetMatchday);
    const r3 = advanceDivisionToMatchday(comp.teams3 || [], comp.matchday3 || 0, comp.history3 || [], compId, 3, opts?.targetMatchday);
    const touched = r1.touched || r2.touched || r3.touched;
    let nextComp = {
      ...comp,
      teams: r1.updatedTeams,
      matchday: r1.nextMatchday,
      history: r1.newHistory,
      showWinner: r1.isFinished ? true : comp.showWinner,
      teams2: r2.updatedTeams,
      matchday2: r2.nextMatchday,
      history2: r2.newHistory,
      showWinner2: r2.isFinished ? true : comp.showWinner2,
      teams3: r3.updatedTeams,
      matchday3: r3.nextMatchday,
      history3: r3.newHistory,
      showWinner3: r3.isFinished ? true : comp.showWinner3
    };
    if (leagueSeasonOver(nextComp)) {
      nextComp = {
        ...nextComp,
        previousStandings: buildStandingsSnapshot(nextComp.teams) || nextComp.previousStandings || null,
        previousStandings2: buildStandingsSnapshot(nextComp.teams2) || nextComp.previousStandings2 || null,
        previousStandings3: buildStandingsSnapshot(nextComp.teams3) || nextComp.previousStandings3 || null,
        ...(opts?.markFinishedFlag ? { isLeagueFinished: true } : {})
      };
    }
    return { comp: nextComp, touched };
  };

  const resolvePendingCupsForClosure = (
    baseComps: Record<string, any>,
    opts?: {
      autoFillEuropeanIfMissing?: boolean;
      resolveWc?: boolean;
      skipWcIfUserInFinal?: boolean;
    }
  ) => {
    const next = { ...baseComps };
    const autoFillEu = Boolean(opts?.autoFillEuropeanIfMissing);
    const resolveWc = opts?.resolveWc !== false;

    let cl = next['C1'];
    if (autoFillEu && (!cl || !cl.teams || cl.teams.length === 0)) {
      const autoData = getAutoFillData('C1', next);
      if (autoData) cl = { ...next['C1'], ...autoData, id: 'C1', name: 'Champions League', type: 'cup' };
    }
    let finishedClComp: any = null;
    let clWinner: any = null;
    if (cl && cl.teams?.length > 0 && !isCupTournamentFinished(cl)) {
      cl = simulateEntireCupToFinish(cl, 'C1');
      if (isCupTournamentFinished(cl)) {
        const resolved = resolveCupFinalWinnerTeam(cl);
        if (resolved) {
          clWinner = resolved;
          finishedClComp = cl;
        }
      }
      next['C1'] = cl;
    }

    let uel = next['C3'];
    if (autoFillEu && (!uel || !uel.teams || uel.teams.length === 0)) {
      const autoData = getAutoFillData('C3', next);
      if (autoData) uel = { ...next['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' };
    }
    if (!isSwissCustomComp(uel) && uel && cl && Array.isArray(cl.groups)) {
      uel = syncChampionsRepescadosToUEL(cl, uel);
      next['C3'] = uel;
    }
    let finishedUelComp: any = null;
    let uelWinner: any = null;
    if (uel && uel.teams?.length > 0 && !isCupTournamentFinished(uel)) {
      uel = simulateEntireCupToFinish(uel, 'C3', cl);
      if (isCupTournamentFinished(uel)) {
        const resolved = resolveCupFinalWinnerTeam(uel);
        if (resolved) {
          uelWinner = resolved;
          finishedUelComp = uel;
        }
      }
      next['C3'] = uel;
    }

    let uecl = next['C4'];
    if (autoFillEu && (!uecl || !uecl.teams || uecl.teams.length === 0)) {
      const autoData = getAutoFillData('C4', next);
      if (autoData) uecl = { ...next['C4'], ...autoData, id: 'C4', name: 'UEFA Conference League', type: 'cup' };
    }
    let finishedUeclComp: any = null;
    let ueclWinner: any = null;
    if (uecl && uecl.teams?.length > 0 && !isCupTournamentFinished(uecl)) {
      uecl = simulateEntireCupToFinish(uecl, 'C4');
      if (isCupTournamentFinished(uecl)) {
        const resolved = resolveCupFinalWinnerTeam(uecl);
        if (resolved) {
          ueclWinner = resolved;
          finishedUeclComp = uecl;
        }
      }
      next['C4'] = uecl;
    }

    let c2 = next['C2'];
    let finishedWcComp: any = null;
    let wcWinner: any = null;
    const isUserWaitingWcFinal = Boolean(
      opts?.skipWcIfUserInFinal &&
      career?.active &&
      career.compId === 'C2' &&
      careerWcTeam &&
      c2?.phase === 'Final' &&
      (Array.isArray(c2.bracket?.Final) ? c2.bracket.Final : [c2.bracket?.Final].filter(Boolean))
        .some((m: any) => m && (m.hId === careerWcTeam.id || m.aId === careerWcTeam.id))
    );
    if (resolveWc && c2 && !c2.inactiveForSeason && c2.teams?.length > 0 && !isCupTournamentFinished(c2) && !isUserWaitingWcFinal) {
      c2 = simulateEntireCupToFinish(c2, 'C2');
      if (isCupTournamentFinished(c2)) {
        const resolved = resolveCupFinalWinnerTeam(c2);
        if (resolved) {
          wcWinner = resolved;
          finishedWcComp = c2;
        }
      }
      next['C2'] = c2;
    }

    const finishedNcEntries: Array<{ ncId: string; nc: any; winner: any }> = [];
    const ncComps: Record<string, any> = {};
    NATIONAL_CUP_IDS.forEach((ncId) => {
      const cfg = NATIONAL_CUP_CONFIGS[ncId];
      let nc = next[ncId];
      if ((!nc || !nc.teams || nc.teams.length === 0) && next[cfg.leagueId]) {
        nc = buildNationalCupFromLeague(next[cfg.leagueId], ncId, null, seasonState.season || 1);
        if (nc) next[ncId] = nc;
      }
      if (nc && nc.teams?.length > 0 && !isCupTournamentFinished(nc)) {
        nc = simulateEntireCupToFinish(nc, ncId);
        next[ncId] = nc;
      }
      if (nc) {
        ncComps[ncId] = nc;
      }
      if (nc && isCupTournamentFinished(nc)) {
        const resolved = resolveCupFinalWinnerTeam(nc);
        if (resolved) {
          finishedNcEntries.push({ ncId, nc, winner: resolved });
        }
      }
    });

    return {
      comps: next,
      cl,
      uel,
      c2,
      ncComps,
      finishedNcEntries,
      clWinner,
      finishedClComp,
      uelWinner,
      finishedUelComp,
      uecl,
      ueclWinner,
      finishedUeclComp,
      wcWinner,
      finishedWcComp
    };
  };

  // Sincroniza (con el motor de dados existente) todas las jornadas pendientes
  // de las ligas indicadas hasta ponerlas al día con la jornada global / objetivo.
  const syncLeaguesToGlobal = (ids: string[], targetMatchday?: number) => {
    const targetMd = targetMatchday ?? globalMatchday;
    setComps(prev => {
      const next = { ...prev };
      let changed = false;
      ids.forEach(compId => {
        const comp = prev[compId];
        if (!comp || comp.type !== 'league') return;
        const { comp: updatedComp, touched } = completeLeagueToSeasonEnd(comp, compId, { targetMatchday: targetMd });
        if (touched) {
          next[compId] = updatedComp;
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  };

  // Tras un partido manual: el resto del universo resuelve la misma jornada global.
  const simulateOtherLeaguesToGlobal = (exceptId, targetMatchday?: number) =>
    syncLeaguesToGlobal(LEAGUE_IDS.filter(id => id !== exceptId), targetMatchday);

  // ==========================================
  // MODO CARRERA (GDD DiceLeague V8 + V11)
  // ==========================================
  const CAREER_KEY = `${APP_ID}_career`;
  const CAREER_HISTORY_KEY = `${APP_ID}_career_history`;
  const [career, setCareer] = useState(() => {
    try {
      const saved = window.localStorage.getItem(CAREER_KEY);
      if (saved) { const parsed = JSON.parse(saved); if (parsed && typeof parsed === 'object') return { ...DEFAULT_CAREER, ...parsed }; }
    } catch (e) {}
    return { ...DEFAULT_CAREER };
  });
  const careerMountRef = useRef(false);
  useEffect(() => {
    if (!careerMountRef.current) {
      careerMountRef.current = true;
      return;
    }
    if (!idbReadyRef.current) return;
    persistJsonHybrid(CAREER_KEY, career);
  }, [career]);

  const [pastCareers, setPastCareers] = useState<any[]>(() => {
    try {
      const saved = window.localStorage.getItem(CAREER_HISTORY_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return [];
  });
  const pastCareersMountRef = useRef(false);
  useEffect(() => {
    if (!pastCareersMountRef.current) {
      pastCareersMountRef.current = true;
      return;
    }
    if (!idbReadyRef.current) return;
    persistJsonHybrid(CAREER_HISTORY_KEY, pastCareers);
  }, [pastCareers]);

  // Hidratación inicial desde IndexedDB (con migración automática desde localStorage)
  // Permite superar el límite de ~5 MB de localStorage cuando el mundo crece (UEFA + CONCACAF + etc.)
  useEffect(() => {
    if (!isIndexedDbAvailable()) {
      idbReadyRef.current = true;
      return;
    }
    let cancelled = false;
    const keys = [
      `${APP_ID}_comps`,
      SEASON_KEY,
      `${APP_ID}_archive`,
      CAREER_KEY,
      CAREER_HISTORY_KEY,
      SAVE_SLOTS_KEY,
      ACTIVE_SLOT_KEY,
      CUSTOM_TEAM_OVERRIDES_KEY,
      PALMARES_STORAGE_KEY
    ];
    void hydrateKeysWithMigration(keys).then(({ values, fromIdbKeys }) => {
      if (cancelled) return;
      try {
        const parse = <T,>(raw: string | null): T | null => {
          if (!raw) return null;
          try { return JSON.parse(raw) as T; } catch { return null; }
        };
        if (fromIdbKeys.length > 0) {
          const idbOverrides = parse<CustomTeamOverridesMap>(values[CUSTOM_TEAM_OVERRIDES_KEY]) || loadCustomTeamOverrides();
          const idbSeason = parse<any>(values[SEASON_KEY]);
          const idbCareer = parse<any>(values[CAREER_KEY]);
          const idbComps = parse<any>(values[`${APP_ID}_comps`]);
          const idbArchive = parse<any[]>(values[`${APP_ID}_archive`]);
          const idbPastCareers = parse<any[]>(values[CAREER_HISTORY_KEY]);
          const idbSlots = parse<SaveSlotsRegistry>(values[SAVE_SLOTS_KEY]);
          const idbActiveSlot = values[ACTIVE_SLOT_KEY] ? Number(values[ACTIVE_SLOT_KEY]) : null;
          const idbPalmares = parse<any[]>(values[PALMARES_STORAGE_KEY]);

          const resolvedSeason = idbSeason && typeof idbSeason === 'object'
            ? {
                ...DEFAULT_SEASON_STATE,
                ...idbSeason,
                gameMode: (idbSeason.gameMode === 'worldcup' || idbSeason.gameMode === 'custom' ? idbSeason.gameMode : 'technical') as GameMode
              }
            : null;
          if (fromIdbKeys.includes(SEASON_KEY) && resolvedSeason) {
            setSeasonState(resolvedSeason);
          }
          if (fromIdbKeys.includes(CUSTOM_TEAM_OVERRIDES_KEY) && idbOverrides) {
            setTeamOverrides(idbOverrides);
          }
          if (fromIdbKeys.includes(CAREER_KEY) && idbCareer && typeof idbCareer === 'object') {
            setCareer({ ...DEFAULT_CAREER, ...idbCareer });
          }
          if (fromIdbKeys.includes(CAREER_HISTORY_KEY) && Array.isArray(idbPastCareers)) {
            setPastCareers(idbPastCareers);
          }
          if (fromIdbKeys.includes(`${APP_ID}_archive`) && Array.isArray(idbArchive)) {
            setArchive(sanitizeArchive(idbArchive));
          }
          if (fromIdbKeys.includes(`${APP_ID}_comps`) && idbComps && typeof idbComps === 'object') {
            const meta = resolvedSeason || initialSeasonMetaRef.current || readInitialSeasonMeta();
            const teamName = idbCareer?.active && idbCareer?.teamName ? idbCareer.teamName : null;
            setComps(restoreCompsSnapshot(idbComps, idbOverrides, teamName, meta.season, meta.gameMode));
          }
          if (fromIdbKeys.includes(SAVE_SLOTS_KEY) && idbSlots && idbSlots.slots) {
            setSlotsRegistry(idbSlots);
            slotsRegistryRef.current = idbSlots;
          }
          if (fromIdbKeys.includes(ACTIVE_SLOT_KEY) && (idbActiveSlot === 1 || idbActiveSlot === 2 || idbActiveSlot === 3)) {
            setActiveSlotId(idbActiveSlot);
            activeSlotIdRef.current = idbActiveSlot;
          }
          if (fromIdbKeys.includes(PALMARES_STORAGE_KEY) && Array.isArray(idbPalmares) && idbPalmares.length > 0) {
            replaceTitles(idbPalmares);
          }
        }
      } finally {
        idbReadyRef.current = true;
      }
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    syncActiveCustomCrestsFromComps(comps, pastCareers, clubBank);
  }, [comps, pastCareers, clubBank]);

  const handleDeleteCareerHard = () => {
    // Restaurar atributos originales del club en la liga si fueron mejorados con PE
    if (career.originalTeamStats || careerTeam) {
      setComps(prev => restoreClubOriginalStatsInComps(prev, career.originalTeamStats, careerTeam?.name));
    }

    setCareer({ ...DEFAULT_CAREER });
    try {
      window.localStorage.removeItem(CAREER_KEY);
    } catch (e) {}
    setView('careerSelect');
  };

  const handleArchiveAndResetCareer = () => {
    setPendingNewSeasonAfterReview(false);
    setCareerReview(null);

    if (!career?.active) {
      setView('careerSelect');
      return;
    }

    const archiveEntry = buildCareerArchiveEntry({
      career,
      careerTeam,
      season: seasonState?.season || 1,
      fired: Boolean(career?.fired)
    });

    setPastCareers(prev => [archiveEntry, ...prev]);

    // Restaurar atributos originales del club en la liga si fueron mejorados con PE
    if (career.originalTeamStats || careerTeam) {
      setComps(prev => restoreClubOriginalStatsInComps(prev, career.originalTeamStats, careerTeam?.name));
    }

    setCareer({ ...DEFAULT_CAREER });
    try {
      window.localStorage.removeItem(CAREER_KEY);
    } catch (e) {}
    setView('careerSelect');
  };

  const handleDeletePastCareer = (idOrIndex: string | number) => {
    setPastCareers(prev => prev.filter((c, i) => (typeof idOrIndex === 'number' ? i !== idOrIndex : c.id !== idOrIndex)));
  };
  const [careerReview, setCareerReview] = useState(null);
  const [pendingNewSeasonAfterReview, setPendingNewSeasonAfterReview] = useState(false);
  const [simulationInjuryAlert, setSimulationInjuryAlert] = useState<{
    affectedAttr: 'att' | 'opp' | 'def';
    attrLabel: string;
    die: number;
    physioCost: number;
    categoryLabel: string;
    isChampions?: boolean;
    isUel?: boolean;
    isUecl?: boolean;
    isNationalCup?: boolean;
    isWorldCup?: boolean;
  } | null>(null);

  const careerComp = comps[career.compId] || comps[CAREER_LEAGUE_ID];
  const careerTeamsKey = career.div === 3 ? 'teams3' : career.div === 2 ? 'teams2' : 'teams';
  const careerTeams = careerComp?.[careerTeamsKey] || [];
  const careerTeam = useMemo(() => {
    if (!career.active) return null;
    if (career.pendingWcPlayoff?.userTeam) return career.pendingWcPlayoff.userTeam;
    // 1. En C2 (donde los IDs 1..32 se reindexan en cada sorteo), priorizar nombre antes que ID
    let found = career.compId === 'C2' && career.teamName
      ? careerTeams.find(t => t.name === career.teamName)
      : careerTeams.find(t => t.id === career.teamId);
    // 2. Coincidencia por nombre o ID en la división actual
    if (!found && career.teamName) {
      found = careerTeams.find(t => t.name === career.teamName);
    }
    if (!found) {
      found = careerTeams.find(t => t.id === career.teamId);
    }
    // 3. Coincidencia en las otras divisiones de la misma liga (por ascensos o descensos)
    if (!found && careerComp) {
      for (const otherKey of ['teams', 'teams2', 'teams3']) {
        if (otherKey === careerTeamsKey) continue;
        const otherList = careerComp[otherKey] || [];
        found = otherList.find(t => t.id === career.teamId || (career.teamName && t.name === career.teamName));
        if (found) break;
      }
    }
    // 4. Coincidencia en cualquier otra liga
    if (!found) {
      for (const c of Object.values(comps)) {
        if (!c || typeof c !== 'object') continue;
        const allT = [...((c as any).teams || []), ...((c as any).teams2 || []), ...((c as any).teams3 || [])];
        const m = allT.find((t: any) => t.id === career.teamId || (career.teamName && t.name === career.teamName));
        if (m) {
          found = m;
          break;
        }
      }
    }
    // 5. Fallback al primer equipo disponible si la carrera está activa
    if (!found && careerTeams.length > 0) {
      found = careerTeams[0];
    }
    return found || null;
  }, [career.active, career.pendingWcPlayoff, career.teamId, career.teamName, career.div, careerTeamsKey, careerTeams, careerComp, comps]);

  // Sincronizar automáticamente el ID, nombre y división del club del mánager en el estado de la carrera
  useEffect(() => {
    if (career.active && !career.pendingWcPlayoff && careerComp && careerTeam) {
      const isInDiv1 = (careerComp.teams || []).some(t => t.id === careerTeam.id || t.name === careerTeam.name);
      const isInDiv2 = (careerComp.teams2 || []).some(t => t.id === careerTeam.id || t.name === careerTeam.name);
      const isInDiv3 = (careerComp.teams3 || []).some(t => t.id === careerTeam.id || t.name === careerTeam.name);
      const correctDiv = isInDiv1 ? 1 : isInDiv2 ? 2 : isInDiv3 ? 3 : career.div;
      if (career.teamId !== careerTeam.id || career.teamName !== careerTeam.name || (correctDiv && career.div !== correctDiv)) {
        setCareer(c => ({
          ...c,
          teamId: careerTeam.id,
          teamName: careerTeam.name,
          div: correctDiv || c.div
        }));
      }
    }
  }, [career.active, career.pendingWcPlayoff, careerComp, careerTeam, career.teamId, career.teamName, career.div]);
  const careerMdKey = career.div === 3 ? 'matchday3' : career.div === 2 ? 'matchday2' : 'matchday';
  const careerHistKey = career.div === 3 ? 'history3' : career.div === 2 ? 'history2' : 'history';
  const careerMd = careerComp?.[careerMdKey] || 0;
  const careerSchedule = useMemo(() => (career.compId === 'C2' ? [] : generateLeagueSchedule(careerTeams)), [career.compId, careerTeams]);
  const careerStandings = useMemo(
    () => sortStandings(careerTeams),
    [careerTeams]
  );
  const careerPosition = useMemo(() => {
    if (career.compId === 'C2') {
      const wc = comps['C2'];
      const myName = careerTeam?.name || career.teamName;
      const myWc = (wc?.teams || []).find((t: any) => t.id === career.teamId || (myName && t.name === myName));
      const wcGroup = myWc
        ? (wc?.groups || []).find((g: any) => Array.isArray(g.teamIds) && g.teamIds.includes(myWc.id))
        : null;
      if (wcGroup) {
        const grpSorted = sortStandings((wc?.teams || []).filter((t: any) => wcGroup.teamIds.includes(t.id)));
        return grpSorted.findIndex((t: any) => t.id === myWc?.id) + 1;
      }
      return careerStandings.findIndex((t: any) => t.id === career.teamId || (myName && t.name === myName)) + 1;
    }
    return careerStandings.findIndex(t => t.id === career.teamId) + 1;
  }, [career.compId, career.teamId, career.teamName, comps, careerTeam?.name, careerStandings]);
  const isCareerWcEliminated = useMemo(() => {
    if (!career?.active || career.compId !== 'C2' || career.pendingWcPlayoff) return false;
    const c2 = comps['C2'];
    if (!c2 || isCupTournamentFinished(c2)) return false;
    const myName = careerTeam?.name || career.teamName;
    if (!myName) return false;
    const summary = resolveCupSummaryForTeam(c2, myName, 'C2');
    return Boolean(summary && summary.eliminated && !summary.alive && !summary.champion && !summary.notQualified);
  }, [career?.active, career?.compId, career?.pendingWcPlayoff, career?.teamName, careerTeam?.name, comps]);
  const careerDivisionFinished = career.compId === 'C2'
    ? (isCupTournamentFinished(comps['C2']) || isCareerWcEliminated)
    : (careerSchedule.length > 0 && careerMd >= careerSchedule.length);
  const careerFixture = !careerDivisionFinished
    ? (careerSchedule[careerMd] || []).find(m => m.homeId === career.teamId || m.awayId === career.teamId)
    : null;
  const careerIsHome = !!careerFixture && careerFixture.homeId === career.teamId;
  const careerRival = careerFixture
    ? careerTeams.find(t => t.id === (careerIsHome ? careerFixture.awayId : careerFixture.homeId))
    : null;
  const careerWorldPending = pendingLeagueIds.filter(id => id !== career.compId).length;
  // Candidatos para (re)empezar: si la temporada de Tercera ya está en marcha,
  // los 5 últimos de la tabla real de Miscelánea; si no, los 5 más humildes.
  const careerCandidates = useMemo(() => {
    const miscelanea = comps[CAREER_LEAGUE_ID];
    const hasDiv3 = Array.isArray(miscelanea?.teams3) && miscelanea.teams3.length > 0;
    const pool = hasDiv3 ? miscelanea.teams3 : (miscelanea?.teams2 || []);
    const playedAny = (hasDiv3 ? (miscelanea?.matchday3 || 0) : (miscelanea?.matchday2 || 0)) > 0 || pool.some(t => (t.p || 0) > 0);
    let list;
    if (playedAny) {
      const standings = sortStandings(pool);
      list = standings.slice(Math.max(0, standings.length - 5));
    } else {
      list = worstTeams(pool, 5);
    }
    const firstId = career.firstTeamId;
    if (firstId && career.firstTeamCompId === CAREER_LEAGUE_ID && !list.some(t => t.id === firstId)) {
      const first = pool.find(t => t.id === firstId);
      if (first && tierOf(first) <= 2) list.push(first);
    }
    return list;
  }, [comps, career.firstTeamId, career.firstTeamCompId]);
  const careerUi = { Shield, DieIcon, FormBadges, PenaltyDots };

  const competitionMatchKeys = useMemo(() => {
    const cl = comps['C1'];
    const uel = comps['C3'];
    const uecl = comps['C4'];
    const activeNcId = career.compId && career.compId !== 'C2' ? getNationalCupIdForLeague(career.compId) : null;
    const nc = activeNcId ? comps[activeNcId] : null;
    const wc = comps['C2'];
    const currentSeason = seasonState.season || career.clSeason || career.uelSeason || career.ueclSeason || 1;
    const currentWk = seasonState.currentWeek || 1;
    const isClWk = isChampionsWeek(currentWk);
    const isUelWk = isEuropaLeagueWeek(currentWk);
    const isUeclWk = isConferenceLeagueWeek(currentWk);
    const isNcWk = isNationalCupWeek(currentWk);
    const isWcWk = isWorldCupMatchWeek(currentWk);

    const c1Member = careerTeam?.name ? (cl?.teams || []).find((t: any) => t.name === careerTeam.name) : null;
    const isC1Alive = Boolean(c1Member && (
      cl?.phase === 'groups' ||
      cl?.phase === 'swiss' ||
      (Array.isArray(cl?.bracket?.[cl?.phase])
        ? cl.bracket[cl.phase].some((m: any) => m && (m.hId === c1Member.id || m.aId === c1Member.id))
        : false)
    ));

    const c3Member = careerTeam?.name ? (uel?.teams || []).find((t: any) => t.name === careerTeam.name) : null;
    const isC3Alive = Boolean(c3Member && (
      uel?.phase === 'swiss' ||
      (Array.isArray(uel?.bracket?.[uel?.phase || 'Dieciseisavos'])
        ? uel.bracket[uel?.phase || 'Dieciseisavos'].some((m: any) => m && (m.hId === c3Member.id || m.aId === c3Member.id))
        : false)
    ));

    const c4Member = careerTeam?.name ? (uecl?.teams || []).find((t: any) => t.name === careerTeam.name) : null;
    const isC4Alive = Boolean(c4Member && (
      uecl?.phase === 'swiss' ||
      (Array.isArray(uecl?.bracket?.[uecl?.phase || 'Dieciseisavos'])
        ? uecl.bracket[uecl?.phase || 'Dieciseisavos'].some((m: any) => m && (m.hId === c4Member.id || m.aId === c4Member.id))
        : false)
    ));

    const ncRes = (nc && careerTeam?.name) ? resolveNationalCupMatchForTeam(nc, careerTeam.name, career.teamId) : null;
    const isNcAlive = Boolean(ncRes?.alive && !ncRes?.hasByeThisRound && !ncRes?.champion && !isCupTournamentFinished(nc));

    const leagueKey = `league-${currentSeason}-${career.div || 1}-${careerMd}`;
    const clKey = cl?.teams?.length && cl.phase && cl.phase !== 'Terminado'
      ? getChampionsMatchKey(currentSeason, cl.phase || 'groups', cl.matchday || 0)
      : null;
    const uelKey = uel?.teams?.length && uel.phase && uel.phase !== 'Terminado'
      ? getEuropaLeagueMatchKey(currentSeason, uel.phase || 'swiss', uel.matchday || 0)
      : null;
    const ueclKey = uecl?.teams?.length && uecl.phase && uecl.phase !== 'Terminado'
      ? getConferenceLeagueMatchKey(currentSeason, uecl.phase || 'swiss', uecl.matchday || 0)
      : null;
    const ncKey = activeNcId && nc?.teams?.length && nc.phase && nc.phase !== 'Terminado'
      ? getNationalCupMatchKey(currentSeason, activeNcId, nc.phase || 'PrimeraRonda', nc.matchday || 0)
      : null;
    const wcKey = wc?.teams?.length && wc.phase && wc.phase !== 'Terminado'
      ? `wc-${currentSeason}-${wc.phase || 'groups'}-${wc.matchday || 0}`
      : null;

    const latestExpC1 = getLatestExpectedCupMatchdayUpToWeek('C1', currentWk);
    const latestExpC3 = getLatestExpectedCupMatchdayUpToWeek('C3', currentWk);
    const latestExpC4 = getLatestExpectedCupMatchdayUpToWeek('C4', currentWk);
    const latestExpNc = activeNcId ? getLatestExpectedCupMatchdayUpToWeek(activeNcId, currentWk) : 0;
    const isC1Overdue = Boolean(cl?.teams?.length && (cl?.matchday || 0) < latestExpC1);
    const isC3Overdue = Boolean(uel?.teams?.length && (uel?.matchday || 0) < latestExpC3);
    const isC4Overdue = Boolean(uecl?.teams?.length && (uecl?.matchday || 0) < latestExpC4);
    const isNcOverdue = Boolean(activeNcId && nc?.teams?.length && (nc?.matchday || 0) < latestExpNc);

    let activeKey = leagueKey;
    if (career.compId === 'C2' && wcKey && (isWcWk || (wc?.matchday || 0) < getLatestExpectedCupMatchdayUpToWeek('C2', currentWk))) {
      activeKey = wcKey;
    } else if (isC1Alive && (isClWk || isC1Overdue || seasonState.phase === 'champions') && clKey) {
      activeKey = clKey;
    } else if (isC3Alive && (isUelWk || isC3Overdue || seasonState.phase === 'europa') && uelKey) {
      activeKey = uelKey;
    } else if (isC4Alive && (isUeclWk || isC4Overdue || seasonState.phase === 'conference') && ueclKey) {
      activeKey = ueclKey;
    } else if (isNcAlive && (isNcWk || isNcOverdue) && ncKey) {
      activeKey = ncKey;
    } else if (career.compId === 'C2') {
      activeKey = `wc-info-${currentSeason}-${wc?.phase || 'groups'}-${wc?.matchday || 0}`;
    }

    return {
      currentMatchKey: activeKey,
      leagueMatchKey: leagueKey,
      clMatchKey: clKey,
      uelMatchKey: uelKey,
      ueclMatchKey: ueclKey,
      ncMatchKey: ncKey,
      wcMatchKey: wcKey
    };
  }, [seasonState.phase, seasonState.season, seasonState.currentWeek, comps, career.compId, career.div, career.teamId, career.clSeason, career.uelSeason, career.ueclSeason, careerMd, careerTeam?.name]);

  const { currentMatchKey, leagueMatchKey, clMatchKey, uelMatchKey, ueclMatchKey, ncMatchKey, wcMatchKey } = competitionMatchKeys;

  // RESTAURACIÓN Y PROTECCIÓN DE ESTADÍSTICAS DEL EQUIPO (Estadísticas originales + mejoras de P/E)
  useEffect(() => {
    if (!career.active || !career.teamId || !careerTeam || isDetachedFromCurrentClub(career)) return;

    // Estadísticas base auténticas del club del usuario (originales + mejoras de PE aplicadas)
    const base = {
      att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
      opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
      def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
    };

    const hasValidInjury = shouldKeepActiveInjury(career.activeInjury, {
      leagueMatchKey,
      clMatchKey,
      uelMatchKey,
      ueclMatchKey,
      ncMatchKey,
      wcMatchKey,
      careerMd
    });

    const statsDiffer = (t: any) => t && (t.att !== base.att || t.opp !== base.opp || t.def !== base.def);
    const activeNcIdForSync = career.compId !== 'C2' ? getNationalCupIdForLeague(career.compId) : null;
    const c1Member = career.compId !== 'C2' ? comps['C1']?.teams?.find((t: any) => t.name === careerTeam.name) : null;
    const c3Member = career.compId !== 'C2' ? comps['C3']?.teams?.find((t: any) => t.name === careerTeam.name) : null;
    const c4Member = career.compId !== 'C2' ? comps['C4']?.teams?.find((t: any) => t.name === careerTeam.name) : null;
    const ncMember = activeNcIdForSync ? comps[activeNcIdForSync]?.teams?.find((t: any) => t.name === careerTeam.name) : null;

    // Si las stats en comps (Liga, C1, C3, C4 o Copa Nacional) difieren de base (mejoras de PE), sincronizar comps
    if (statsDiffer(careerTeam) || statsDiffer(c1Member) || statsDiffer(c3Member) || statsDiffer(c4Member) || statsDiffer(ncMember)) {
      setComps(prev => {
        const next = { ...prev };
        let changed = false;

        const comp = prev[career.compId];
        if (comp) {
          const key = career.div === 3 ? 'teams3' : career.div === 2 ? 'teams2' : 'teams';
          const teams = comp[key] || [];
          if (teams.some((t: any) => t.id === career.teamId && statsDiffer(t))) {
            next[career.compId] = {
              ...comp,
              [key]: teams.map((t: any) => t.id === career.teamId ? { ...t, att: base.att, opp: base.opp, def: base.def } : t)
            };
            changed = true;
          }
        }

        if (career.compId !== 'C2') {
          (['C1', 'C3', 'C4', ...(activeNcIdForSync ? [activeNcIdForSync] : [])]).forEach(cupId => {
            const cup = prev[cupId];
            if (cup?.teams?.some((t: any) => t.name === careerTeam.name && statsDiffer(t))) {
              next[cupId] = {
                ...cup,
                teams: cup.teams.map((t: any) => t.name === careerTeam.name ? { ...t, att: base.att, opp: base.opp, def: base.def } : t)
              };
              changed = true;
            }
          });
        }

        return changed ? next : prev;
      });
    }

    if (!career.baseDist || (career.activeInjury && !hasValidInjury) || career.baseDist.att !== base.att || career.baseDist.opp !== base.opp || career.baseDist.def !== base.def) {
      setCareer(c => {
        const validInjury = shouldKeepActiveInjury(c.activeInjury, {
          leagueMatchKey,
          clMatchKey,
          uelMatchKey,
          ueclMatchKey,
          ncMatchKey,
          wcMatchKey,
          careerMd
        });
        return {
          ...c,
          baseDist: base,
          tactic: c.tactic || base,
          activeInjury: validInjury ? c.activeInjury : null
        };
      });
    }
  }, [career.active, career.teamId, career.compId, career.div, careerMd, careerTeam, career.fired, career.pendingNextSeasonContract, leagueMatchKey, clMatchKey, uelMatchKey, ueclMatchKey, ncMatchKey, wcMatchKey, comps]);

  // Garantizar ofertas de rescate activas si el mánager está despedido y no tiene ofertas en su buzón
  useEffect(() => {
    if (career.active && career.fired && !career.pendingNextSeasonContract && (!career.offers || career.offers.length === 0) && comps) {
      const leagueNames = Object.fromEntries(LEAGUE_IDS.map(id => [id, comps[id]?.name]));
      const rescueOffers = buildOffers({
        comps,
        career,
        performance: { score: -2, label: 'En busca de proyecto' },
        reputation: career.reputation || 10,
        season: seasonState?.season || 1,
        currentWeek: seasonState?.currentWeek || 1,
        gameMode,
        leagueNames,
        kind: 'fired',
        objectivesMet: 0,
        currentTeamStrength: careerTeam ? ((careerTeam.att || 0) + (careerTeam.opp || 0) + (careerTeam.def || 0)) : undefined
      });
      if (rescueOffers.length > 0) {
        setCareer(c => ({
          ...c,
          offers: rescueOffers
        }));
      }
    }
  }, [career.active, career.fired, career.pendingNextSeasonContract, career.offers?.length, careerTeam, comps, seasonState?.season, seasonState?.currentWeek, gameMode]);

  const openCareer = () => {
    if (career.active && careerTeam) {
      setCareerTab('main');
      setView('career');
    } else setView('careerSelect');
  };

  const openCareerMarket = () => {
    if (career.active && careerTeam) {
      setCareerMarketSubTab('jobs');
      setCareerTab('market');
      setView('career');
    } else {
      setView('careerSelect');
    }
  };

  const startCareer = (teamId, manager, compId = CAREER_LEAGUE_ID, boardStrictness: BoardStrictness = 'exigente') => {
    const targetCompId = compId || CAREER_LEAGUE_ID;
    const compObj = comps[targetCompId];
    const hasDiv3 = Array.isArray(compObj?.teams3) && compObj.teams3.length > 0;
    const startDiv = hasDiv3 ? CAREER_DIV : 2;
    const teamPool = (hasDiv3 ? compObj?.teams3 : compObj?.teams2) || [];
    const team = teamPool.find(t => t.id === teamId);
    if (!team) return;
    playSigningSound();

    // Si ya había un club previo con estadísticas modificadas, restaurar el club anterior
    if (career.originalTeamStats || careerTeam) {
      setComps(prev => restoreClubOriginalStatsInComps(prev, career.originalTeamStats, careerTeam?.name));
    }

    setCareer(c => ({
      ...DEFAULT_CAREER,
      active: true,
      manager,
      boardStrictness: boardStrictness || 'exigente',
      compId: targetCompId,
      div: startDiv,
      teamId,
      tier: tierOf(team),
      pe: 0,
      // La reputación es tuya: si ya tenías carrera, no se pierde al recomenzar
      reputation: c.seasonHistory?.length ? clampRep(c.reputation) : 10,
      seasonStartReputation: c.seasonHistory?.length ? clampRep(c.reputation) : 10,
      startedSeason: seasonState.season || 1,
      contractStart: seasonState.season || 1,
      contractSeasons: CONTRACT_SEASONS,
      baseDist: { att: team.att, opp: team.opp, def: team.def },
      tactic: { att: team.att, opp: team.opp, def: team.def },
      seasonHistory: c.seasonHistory || [],
      firstTeamId: c.firstTeamId || teamId,
      firstTeamCompId: c.firstTeamCompId || targetCompId,
      firstTeamDiv: c.firstTeamDiv || startDiv,
      signedForSeason: 0,
      joinedSeason: seasonState.season || 1,
      joinedMatchday: team.p || 0,
      lastProcessedSeason: c.lastProcessedSeason || 0,
      medicalImmunityWeeks: 0,
      trainedMatchday: -1,
      trainedMatchKey: null,
      trainedLeagueMatchKey: null,
      trainedClMatchKey: null,
      trainedUelMatchKey: null,
      trainedUeclMatchKey: null,
      trainedNcMatchKey: null,
      trainedWcMatchKey: null,
      morale: MORALE_DEFAULT,
      moraleTalkCooldown: 0,
      ultimoAlientoCooldown: 0,
      seasonPeEarned: 0,
      lastMoraleEvent: null,
      pendingMoraleTalk: null,
      boardMoraleMomentum: 0,
      fatigue: FATIGUE_DEFAULT,
      fatigueRotationActive: false,
      lastFatigueEvent: null,
      lastMatchWeek: null,
      originalTeamStats: {
        teamId: team.id,
        compId: targetCompId,
        div: startDiv,
        att: team.att,
        opp: team.opp,
        def: team.def
      }
    }));
    setView('career');
  };

  const startCareerFromRoW = (offer: EuropeanBridgeOffer, rowCareer: RoWCareerState) => {
    const compObj = comps[offer.compId];
    const targetDiv = offer.div === 2 ? 2 : 3;
    const pool = targetDiv === 2 ? compObj?.teams2 : compObj?.teams3;
    const team = Array.isArray(pool) ? pool.find(t => t.id === offer.teamId || t.name === offer.teamName) : null;
    if (!team) return;
    playSigningSound();

    if (career.originalTeamStats || careerTeam) {
      setComps(prev => restoreClubOriginalStatsInComps(prev, career.originalTeamStats, careerTeam?.name));
    }

    const scaledRep = clampRep(Math.min(55, Math.max(15, Math.round((rowCareer.reputation || 35) * 0.7))));
    const bonusPe = Math.min(40, (rowCareer.trophies?.length || 0) * 10);
    const managerName = (rowCareer.managerName || '').trim() || career.manager || 'DT';

    setCareer(c => ({
      ...DEFAULT_CAREER,
      active: true,
      manager: managerName,
      boardStrictness: c.boardStrictness || 'exigente',
      compId: offer.compId,
      div: targetDiv,
      teamId: team.id,
      tier: tierOf(team),
      pe: bonusPe,
      reputation: c.seasonHistory?.length ? Math.max(clampRep(c.reputation), scaledRep) : scaledRep,
      seasonStartReputation: c.seasonHistory?.length ? Math.max(clampRep(c.reputation), scaledRep) : scaledRep,
      startedSeason: seasonState.season || 1,
      contractStart: seasonState.season || 1,
      contractSeasons: CONTRACT_SEASONS,
      baseDist: { att: team.att, opp: team.opp, def: team.def },
      tactic: { att: team.att, opp: team.opp, def: team.def },
      seasonHistory: c.seasonHistory || [],
      firstTeamId: c.firstTeamId || team.id,
      firstTeamCompId: c.firstTeamCompId || offer.compId,
      firstTeamDiv: c.firstTeamDiv || targetDiv,
      signedForSeason: 0,
      joinedSeason: seasonState.season || 1,
      joinedMatchday: team.p || 0,
      lastProcessedSeason: c.lastProcessedSeason || 0,
      medicalImmunityWeeks: 0,
      trainedMatchday: -1,
      trainedMatchKey: null,
      trainedLeagueMatchKey: null,
      trainedClMatchKey: null,
      trainedUelMatchKey: null,
      trainedUeclMatchKey: null,
      trainedNcMatchKey: null,
      trainedWcMatchKey: null,
      morale: MORALE_DEFAULT,
      moraleTalkCooldown: 0,
      ultimoAlientoCooldown: 0,
      seasonPeEarned: 0,
      lastMoraleEvent: null,
      pendingMoraleTalk: null,
      boardMoraleMomentum: 0,
      fatigue: FATIGUE_DEFAULT,
      fatigueRotationActive: false,
      lastFatigueEvent: null,
      lastMatchWeek: null,
      originalTeamStats: {
        teamId: team.id,
        compId: offer.compId,
        div: targetDiv,
        att: team.att,
        opp: team.opp,
        def: team.def
      }
    }));
    setShowCareerRowModal(false);
    setCareerTab('main');
    setView('career');
  };

  const startCustomCareer = (
    config: CustomClubConfig,
    manager: string,
    boardStrictness: BoardStrictness = 'exigente'
  ) => {
    const targetCompId = config.compId || CAREER_LEAGUE_ID;
    const targetComp = comps[targetCompId];
    const hasDiv3 = Array.isArray(targetComp?.teams3) && targetComp.teams3.length > 0;
    const divKey = hasDiv3 ? 'teams3' : 'teams2';
    const startDiv = hasDiv3 ? CAREER_DIV : 2;
    const baseSlot = pickReplacementTargetForCustomClub(targetComp?.[divKey] || []);
    if (!baseSlot) return;

    const foundedClub = buildCustomClubTeam(baseSlot, config);
    playSigningSound();
    setActiveCustomCrest(foundedClub.name, {
      logoUrl: foundedClub.logoUrl,
      crestStyle: foundedClub.crestStyle
    });

    setComps(prev => {
      const restored = (career.originalTeamStats || careerTeam)
        ? restoreClubOriginalStatsInComps(prev, career.originalTeamStats, careerTeam?.name)
        : prev;
      const comp = restored[targetCompId];
      if (!comp || !Array.isArray(comp[divKey])) return restored;
      const replacedTeams = comp[divKey].map((t: any) => (t?.id === baseSlot.id ? foundedClub : t));
      const updatedLeague = {
        ...comp,
        [divKey]: replacedTeams
      };
      const ncIdForCustom = getNationalCupIdForLeague(targetCompId);
      const updatedNc = ncIdForCustom
        ? buildNationalCupFromLeague(updatedLeague, ncIdForCustom, foundedClub.name, seasonState.season || 1)
        : null;
      return {
        ...restored,
        [targetCompId]: updatedLeague,
        ...(ncIdForCustom && updatedNc
          ? {
              [ncIdForCustom]: {
                ...updatedNc,
                championsHistory: restored[ncIdForCustom]?.championsHistory || []
              }
            }
          : {})
      };
    });

    setCareer(c => ({
      ...DEFAULT_CAREER,
      active: true,
      manager,
      boardStrictness: boardStrictness || 'exigente',
      compId: targetCompId,
      div: startDiv,
      teamId: foundedClub.id,
      tier: tierOf(foundedClub),
      pe: 0,
      reputation: c.seasonHistory?.length ? clampRep(c.reputation) : 10,
      seasonStartReputation: c.seasonHistory?.length ? clampRep(c.reputation) : 10,
      startedSeason: seasonState.season || 1,
      contractStart: seasonState.season || 1,
      contractSeasons: CONTRACT_SEASONS,
      baseDist: { att: foundedClub.att, opp: foundedClub.opp, def: foundedClub.def },
      tactic: { att: foundedClub.att, opp: foundedClub.opp, def: foundedClub.def },
      seasonHistory: c.seasonHistory || [],
      firstTeamId: c.firstTeamId || foundedClub.id,
      firstTeamCompId: c.firstTeamCompId || targetCompId,
      firstTeamDiv: c.firstTeamDiv || startDiv,
      signedForSeason: 0,
      joinedSeason: seasonState.season || 1,
      joinedMatchday: foundedClub.p || 0,
      lastProcessedSeason: c.lastProcessedSeason || 0,
      medicalImmunityWeeks: 0,
      trainedMatchday: -1,
      trainedMatchKey: null,
      trainedLeagueMatchKey: null,
      trainedClMatchKey: null,
      trainedUelMatchKey: null,
      trainedUeclMatchKey: null,
      trainedNcMatchKey: null,
      trainedWcMatchKey: null,
      morale: MORALE_DEFAULT,
      moraleTalkCooldown: 0,
      ultimoAlientoCooldown: 0,
      seasonPeEarned: 0,
      lastMoraleEvent: null,
      pendingMoraleTalk: null,
      boardMoraleMomentum: 0,
      fatigue: FATIGUE_DEFAULT,
      fatigueRotationActive: false,
      lastFatigueEvent: null,
      lastMatchWeek: null,
      originalTeamStats: {
        teamId: foundedClub.id,
        compId: targetCompId,
        div: startDiv,
        att: foundedClub.att,
        opp: foundedClub.opp,
        def: foundedClub.def
      }
    }));
    setView('career');
  };

  const setCareerTactic = (dist) => setCareer(c => ({ ...c, tactic: dist }));

  const handleLockerRoomTalk = (tone: LockerRoomTalkTone = 'motivate') => {
    if (!career?.active || isDetachedFromCurrentClub(career)) return;
    setCareer(c => {
      const res = applyLockerRoomTalk({
        currentMorale: c.morale ?? MORALE_DEFAULT,
        cooldown: c.moraleTalkCooldown ?? 0,
        tone,
        currentPE: c.pe ?? 0
      });
      if (!res.applied) return c;
      return {
        ...c,
        pe: res.nextPE,
        morale: res.nextMorale,
        moraleTalkCooldown: res.nextCooldown,
        pendingMoraleTalk: res.pendingTalk,
        lastMoraleEvent: {
          delta: res.delta,
          reason: res.reason,
          source: 'talk'
        }
      };
    });
  };

  const handleToggleFatigueRotation = () => {
    if (!career?.active || isDetachedFromCurrentClub(career)) return;
    setCareer(c => ({
      ...c,
      fatigueRotationActive: !c.fatigueRotationActive
    }));
  };

  const handleRestSquad = () => {
    if (!careerTeam || !career?.active || isDetachedFromCurrentClub(career)) return;
    if (hasTrainedForMatchKey(career, currentMatchKey, careerMd)) return;
    const currentWk = seasonState.currentWeek || 1;
    setCareer(c => {
      if (hasTrainedForMatchKey(c, currentMatchKey, careerMd)) return c;
      const restRes = applyRestRecovery(c.fatigue);
      const restFeedback = {
        simulated: false,
        rested: true,
        die: null,
        peGained: 0,
        peCost: 0,
        fatigueDelta: restRes.delta,
        fatigueAfter: restRes.nextFatigue,
        message: restRes.reason
      };
      return {
        ...c,
        fatigue: restRes.nextFatigue,
        lastFatigueEvent: {
          delta: restRes.delta,
          reason: restRes.reason,
          scoreAfter: restRes.nextFatigue
        },
        ...markTrainedForMatchKey(c, currentMatchKey, careerMd),
        trainedWeek: currentWk,
        lastTrainingResult: restFeedback
      };
    });
  };

  const resolveCareerPreMatchContext = ({
    careerObj,
    effectiveTactic,
    baseStats,
    myName,
    rivalName,
    rivalStrength,
    ultimoAlientoCooldownOverride,
    allowRotation = true
  }: {
    careerObj: any;
    effectiveTactic: { att: number; opp: number; def: number };
    baseStats: { att: number; opp: number; def: number };
    myName?: string | null;
    rivalName?: string | null;
    rivalStrength: number;
    ultimoAlientoCooldownOverride?: number;
    allowRotation?: boolean;
  }) => {
    const isDerby = Boolean(myName && rivalName && findDerby(myName, rivalName));
    const ownStrength = (baseStats.att || 1) + (baseStats.opp || 1) + (baseStats.def || 1);
    const isDirectRival = Math.abs((rivalStrength || 0) - ownStrength) <= 1;

    const fatigueMods = resolveCareerFatigueMatchModifiers({
      fatigue: careerObj?.fatigue,
      rotationActive: allowRotation ? careerObj?.fatigueRotationActive : false,
      effectiveDist: effectiveTactic
    });
    const moraleMods = resolveCareerMoraleMatchModifiers({
      morale: careerObj?.morale,
      tier: careerObj?.tier,
      baseDist: baseStats,
      ultimoAlientoCooldown: ultimoAlientoCooldownOverride ?? (careerObj?.ultimoAlientoCooldown || 0),
      fatigueBlockedUltimoAliento: fatigueMods.blocksUltimoAliento,
      isDerby,
      isDirectRival
    });

    const resolvedStats = { ...effectiveTactic };
    if (moraleMods.crisisDefPenalty > 0) {
      resolvedStats.def = Math.max(1, (resolvedStats.def || 1) - moraleMods.crisisDefPenalty);
    }
    if (moraleMods.crisisDirectMatchOppPenalty > 0) {
      resolvedStats.opp = Math.max(1, (resolvedStats.opp || 1) - moraleMods.crisisDirectMatchOppPenalty);
    }
    if (fatigueMods.fatiguePenaltyAmount > 0 && fatigueMods.fatiguePenaltyAttr) {
      resolvedStats[fatigueMods.fatiguePenaltyAttr] = Math.max(
        1,
        (resolvedStats[fatigueMods.fatiguePenaltyAttr] || 1) - fatigueMods.fatiguePenaltyAmount
      );
    }
    if (fatigueMods.rotationApplied && fatigueMods.rotationPenaltyAttr) {
      resolvedStats[fatigueMods.rotationPenaltyAttr] = Math.max(
        1,
        (resolvedStats[fatigueMods.rotationPenaltyAttr] || 1) - fatigueMods.rotationPenaltyAmount
      );
    }

    const preMatchLogs: string[] = [
      ...(moraleMods.rerollAvailable ? ['🔥 Vestuario eufórico: Último Aliento disponible (1 reintento)'] : []),
      ...(moraleMods.blockedByFatigue ? ['🪫 Fatiga elevada (≥66%): Último Aliento bloqueado para este partido'] : []),
      ...(moraleMods.crisisDefPenalty > 0 ? ['⚠️ Vestuario en crisis (Castigo B): -1 Defensa temporal en este partido'] : []),
      ...(moraleMods.crisisDirectMatchOppPenalty > 0 ? ['⚠️ Presión de crisis en duelo directo/clásico: -1 Ocasión temporal'] : []),
      ...(fatigueMods.fatiguePenaltyAmount > 0
        ? [`🪫 Fatiga crítica (${fatigueMods.status.score}%): -1 ${fatigueMods.fatiguePenaltyAttr === 'opp' ? 'Ocasiones' : 'Defensa'} en este partido`]
        : []),
      ...(fatigueMods.rotationApplied
        ? [`🔄 Rotación táctica activa: -1 ${fatigueMods.rotationPenaltyAttr === 'opp' ? 'Ocasiones' : 'Ataque'} para recuperar piernas`]
        : [])
    ];

    return {
      resolvedStats,
      moraleMods,
      fatigueMods,
      isDerby,
      isDirectRival,
      preMatchLogs
    };
  };

  const renameCareerManager = (name) => {
    const clean = (name || '').trim().slice(0, 24);
    if (!clean) return;
    setCareer(c => ({ ...c, manager: clean }));
  };

  const spendCareerPE = (attr) => {
    if (!careerTeam) return;
    const caps = tierCaps(career.tier || 1);
    const val = careerTeam[attr] || 0;
    const cost = peCostFor(val);
    if (val >= caps[attr] || career.pe < cost) return;
    const compId = career.compId;
    const upgraded = { ...careerTeam, [attr]: val + 1 };
    setComps(prev => ({
      ...prev,
      [compId]: {
        ...prev[compId],
        [careerTeamsKey]: (prev[compId]?.[careerTeamsKey] || []).map(t =>
          t.id === career.teamId ? { ...t, [attr]: val + 1 } : t
        )
      }
    }));
    setCareer(c => {
      const nextBase = { ...(c.baseDist || { att: careerTeam.att, opp: careerTeam.opp, def: careerTeam.def }) };
      nextBase[attr] = (nextBase[attr] || 0) + 1;
      // Los PE sobrantes que ya no pueden invertirse en el club se descartan
      return { ...c, pe: capPE(c.pe - cost, upgraded, c.tier || 1), baseDist: nextBase, tactic: nextBase };
    });
  };

  const applyTrainingStats = (newStats, peSpent) => {
    if (!careerTeam) return;
    const compId = career.compId;
    const upgraded = { ...careerTeam, att: newStats.att, opp: newStats.opp, def: newStats.def };
    setComps(prev => ({
      ...prev,
      [compId]: {
        ...prev[compId],
        [careerTeamsKey]: (prev[compId]?.[careerTeamsKey] || []).map(t =>
          t.id === career.teamId ? { ...t, att: newStats.att, opp: newStats.opp, def: newStats.def } : t
        )
      }
    }));
    setCareer(c => ({
      ...c,
      pe: capPE(Math.max(0, (c.pe || 0) - peSpent), upgraded, c.tier || 1),
      baseDist: { att: newStats.att, opp: newStats.opp, def: newStats.def },
      tactic: { att: newStats.att, opp: newStats.opp, def: newStats.def }
    }));
  };

  const applyDrillResult = (result) => {
    if (!careerTeam) return;
    if (hasTrainedForMatchKey(career, currentMatchKey, careerMd)) {
      return;
    }
    const currentWk = seasonState.currentWeek || 1;
    const isClKey = currentMatchKey.startsWith('cl-');
    const isUelKey = currentMatchKey.startsWith('uel-');
    const isUeclKey = currentMatchKey.startsWith('uecl-');
    const isWcKey = currentMatchKey.startsWith('wc-');
    const isNcKey = currentMatchKey.startsWith('nc-');
    const isLeagueKey = !isClKey && !isUelKey && !isUeclKey && !isWcKey && !isNcKey;
    const injuryScope = isClKey ? 'C1' : isUelKey ? 'C3' : isUeclKey ? 'C4' : isWcKey ? 'C2' : isNcKey ? 'NC' : 'league';

    const drillFatigue = computeTrainingFatigueDelta({
      die: result.die,
      injuryOccurred: !!result.injuryOccurred
    });
    const drillFeedback = {
      simulated: false,
      die: result.die,
      peGained: result.peGained || 0,
      peCost: result.peCost || 0,
      physioPaid: !!result.physioPaid,
      injuryOccurred: !!result.injuryOccurred,
      immunityPrevented: !!result.immunityPrevented,
      fatigueDelta: drillFatigue.delta,
      statLost: result.statLost && result.affectedAttr ? (result.affectedAttr === 'att' ? 'Ataque' : result.affectedAttr === 'opp' ? 'Ocasiones' : 'Defensa') : undefined,
      message: result.message
    };

    // Caso 1: Fisioterapia de Élite (paga PE y cancela lesión, jugando al 100% + 3 semanas de inmunidad médica)
    if (result.physioPaid) {
      setCareer(c => {
        const base = c.baseDist || { att: careerTeam.att, opp: careerTeam.opp, def: careerTeam.def };
        const nextFatigue = Math.min(100, Math.max(0, Math.round((c.fatigue || 0) + drillFatigue.delta)));
        return {
          ...c,
          pe: Math.max(0, (c.pe || 0) - (result.peCost || 0)),
          fatigue: nextFatigue,
          lastFatigueEvent: { delta: drillFatigue.delta, reason: drillFatigue.reason, scoreAfter: nextFatigue },
          ...markTrainedForMatchKey(c, currentMatchKey, careerMd),
          trainedWeek: currentWk,
          activeInjury: clearActiveInjuryForScope(c.activeInjury, injuryScope),
          medicalImmunityWeeks: 3,
          immunityActivatedMatchday: careerMd,
          baseDist: base,
          tactic: base,
          lastTrainingResult: { ...drillFeedback, fatigueAfter: nextFatigue }
        };
      });
      return;
    }

    // Caso 2: Se aceptó la baja temporal por lesión (baja de -1 sólo durante este partido + 3 semanas de inmunidad)
    if (result.statLost && result.affectedAttr) {
      const attr = result.affectedAttr;
      const attrLabel = attr === 'att' ? 'Ataque' : attr === 'opp' ? 'Ocasiones' : 'Defensa';

      setCareer(c => {
        const base = c.baseDist || { att: careerTeam.att, opp: careerTeam.opp, def: careerTeam.def };
        const nextFatigue = Math.min(100, Math.max(0, Math.round((c.fatigue || 0) + drillFatigue.delta)));
        return {
          ...c,
          fatigue: nextFatigue,
          lastFatigueEvent: { delta: drillFatigue.delta, reason: drillFatigue.reason, scoreAfter: nextFatigue },
          ...markTrainedForMatchKey(c, currentMatchKey, careerMd),
          trainedWeek: currentWk,
          activeInjury: {
            attr,
            label: attrLabel,
            matchday: isLeagueKey ? careerMd : -1,
            matchKey: currentMatchKey,
            scope: injuryScope,
            penalty: 1
          },
          // Se activa el escudo de inmunidad médica por 3 jornadas completas
          medicalImmunityWeeks: 3,
          immunityActivatedMatchday: careerMd,
          tactic: c.tactic || base,
          lastTrainingResult: { ...drillFeedback, fatigueAfter: nextFatigue }
        };
      });
      return;
    }

    // Caso 3: Ganancia de PE (Dado 1: +2 PE, Dado 2: +1 PE)
    if (result.peGained > 0) {
      setCareer(c => {
        const nextFatigue = Math.min(100, Math.max(0, Math.round((c.fatigue || 0) + drillFatigue.delta)));
        return {
          ...c,
          pe: (c.pe || 0) + result.peGained,
          seasonPeEarned: (c.seasonPeEarned || 0) + result.peGained,
          fatigue: nextFatigue,
          lastFatigueEvent: { delta: drillFatigue.delta, reason: drillFatigue.reason, scoreAfter: nextFatigue },
          ...markTrainedForMatchKey(c, currentMatchKey, careerMd),
          trainedWeek: currentWk,
          lastTrainingResult: { ...drillFeedback, fatigueAfter: nextFatigue }
        };
      });
      return;
    }

    // Caso 4: Otros casos (ej: inmunidad médica activa previa que evitó la lesión, o resultado neutro)
    setCareer(c => {
      const nextFatigue = Math.min(100, Math.max(0, Math.round((c.fatigue || 0) + drillFatigue.delta)));
      return {
        ...c,
        fatigue: nextFatigue,
        lastFatigueEvent: { delta: drillFatigue.delta, reason: drillFatigue.reason, scoreAfter: nextFatigue },
        ...markTrainedForMatchKey(c, currentMatchKey, careerMd),
        trainedWeek: currentWk,
        lastTrainingResult: { ...drillFeedback, fatigueAfter: nextFatigue }
      };
    });
  };

  // Empieza el partido del técnico con su distribución táctica elegida
  const startCareerMatch = () => {
    if (isDetachedFromCurrentClub(career)) return;
    if (career.compId === 'C2') {
      startCareerWcMatch();
      return;
    }
    // Si hay un partido continental o de copa nacional pendiente esta semana, NO se puede disputar la liga antes de resolverlo
    const currentWk = seasonState.currentWeek || 1;
    const latestComps = compsRef.current || comps;
    const activeNcComp = careerNcId ? ensureCareerNcComp(latestComps) : null;
    const expClMd = getExpectedCupMatchdayForWeek('C1', currentWk) ?? 99;
    const expUelMd = getExpectedCupMatchdayForWeek('C3', currentWk) ?? 99;
    const expUeclMd = getExpectedCupMatchdayForWeek('C4', currentWk) ?? 99;
    const activeClComp = latestComps['C1'];
    const activeUelComp = latestComps['C3'];
    const activeUeclComp = latestComps['C4'];
    const isCareerAliveInC1 = Boolean(careerClInfo?.alive && !careerClInfo?.champion && !activeClComp?.showWinner && activeClComp?.phase !== 'Terminado');
    const isCareerAliveInC3 = Boolean(careerUelInfo?.alive && !careerUelInfo?.champion && !activeUelComp?.showWinner && activeUelComp?.phase !== 'Terminado');
    const isCareerAliveInC4 = Boolean(careerUeclInfo?.alive && !careerUeclInfo?.champion && !activeUeclComp?.showWinner && activeUeclComp?.phase !== 'Terminado');
    const weekData = getSemanaCalendario(currentWk, seasonState.season || 1);
    const hasChampions = Boolean(weekData?.fixtures?.some(f => f.competicion === 'CHAMPIONS' && f.esPartido));
    const hasEuropa = Boolean(weekData?.fixtures?.some(f => f.competicion === 'EUROPA_LEAGUE' && f.esPartido));
    const hasConference = Boolean(weekData?.fixtures?.some(f => f.competicion === 'CONFERENCE_LEAGUE' && f.esPartido));
    const isClGroupsFinished = Boolean(!activeClComp || activeClComp.phase !== 'groups' || (activeClComp.matchday || 0) >= 6);
    const uelPhase = activeUelComp?.phase || 'Dieciseisavos';
    const isUelReady = isSwissCustomComp(activeUelComp) || uelPhase === 'Dieciseisavos' || isClGroupsFinished;

    const latestExpCl = getLatestExpectedCupMatchdayUpToWeek('C1', currentWk);
    const latestExpUel = getLatestExpectedCupMatchdayUpToWeek('C3', currentWk);
    const latestExpUecl = getLatestExpectedCupMatchdayUpToWeek('C4', currentWk);

    const userPendingCl = isCareerAliveInC1 && (
      (hasChampions && ((activeClComp?.matchday || 0) < expClMd)) ||
      ((activeClComp?.matchday || 0) < latestExpCl)
    );
    const userPendingUel = isCareerAliveInC3 && isUelReady && (
      (hasEuropa && ((activeUelComp?.matchday || 0) < expUelMd)) ||
      ((activeUelComp?.matchday || 0) < latestExpUel)
    );
    const userPendingUecl = isCareerAliveInC4 && (
      (hasConference && ((activeUeclComp?.matchday || 0) < expUeclMd)) ||
      ((activeUeclComp?.matchday || 0) < latestExpUecl)
    );
    const userPendingNc = isUserPendingNationalCupInWeek({
      ncComp: activeNcComp,
      ncId: careerNcId,
      currentWeek: currentWk,
      careerActive: Boolean(career?.active),
      detached: isDetachedFromCurrentClub(career),
      teamName: careerTeam?.name,
      teamId: career.teamId
    });

    if (userPendingCl) {
      startCareerChampionsMatch();
      return;
    }
    if (userPendingUel) {
      startCareerUelMatch();
      return;
    }
    if (userPendingUecl) {
      startCareerUeclMatch();
      return;
    }
    if (userPendingNc) {
      startCareerNcMatch();
      return;
    }

    if (!careerFixture || !careerTeam || !careerRival) return;
    const base = {
      att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
      opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
      def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
    };
    const injury = isInjuryValidForScope(career.activeInjury, {
      scope: 'league',
      matchKey: leagueMatchKey,
      careerMd
    }) ? career.activeInjury : null;

    let dist = career.tactic ? { ...career.tactic } : { ...base };
    if (injury) {
      dist = {
        ...dist,
        [injury.attr]: Math.max(1, (dist[injury.attr] || base[injury.attr] || 1) - 1)
      };
    }
    const leagueRivalStrength = (careerRival?.att || 0) + (careerRival?.opp || 0) + (careerRival?.def || 0);
    const { resolvedStats, moraleMods, fatigueMods, preMatchLogs } = resolveCareerPreMatchContext({
      careerObj: career,
      effectiveTactic: dist,
      baseStats: base,
      myName: careerTeam.name,
      rivalName: careerRival.name,
      rivalStrength: leagueRivalStrength
    });

    const home = careerIsHome ? { ...careerTeam, att: resolvedStats.att, opp: resolvedStats.opp, def: resolvedStats.def } : careerRival;
    const away = careerIsHome ? careerRival : { ...careerTeam, att: resolvedStats.att, opp: resolvedStats.opp, def: resolvedStats.def };
    setMatchState(null);
    setMatchState({
      home, away, scoreH: 0, scoreA: 0, oppH: home.opp, oppA: away.opp, turn: 'H', phase: 'att',
      isDiv2Context: career.div === 2,
      matchDiv: (career.div || 1) as 1 | 2 | 3,
      logs: [
        '⚽ ¡Comienza el encuentro!',
        `Salida táctica: ${resolvedStats.att}-${resolvedStats.opp}-${resolvedStats.def}`,
        ...preMatchLogs,
        ...(injury ? [`⚠️ Baja temporal médica en ${injury.label}: -1 pt sólo para este partido (Alta tras finalizar el encuentro)`] : [])
      ],
      lastDie: 1, finished: false, isKnockout: false, penalties: null, aggregate: null,
      careerMatch: true, careerMatchday: careerMd + 1,
      userSide: careerIsHome ? 'H' : 'A',
      careerMoraleRerollAvailable: moraleMods.rerollAvailable,
      careerMoraleRerollBlockedByFatigue: moraleMods.blockedByFatigue,
      careerMoraleRerollUsed: false,
      careerMoraleCrisisDefPenalty: moraleMods.crisisDefPenalty,
      careerFatigueScore: fatigueMods.status.score,
      careerFatigueRotation: fatigueMods.rotationApplied,
      pendingMoraleReroll: null
    });
    setView('careerMatch');
  };

  // Resuelve la jornada con un marcador dado (jugado con dados o simulado)
  const applyCareerMatchday = (
    scoreH: number,
    scoreA: number,
    trainingFeedback: any = null,
    extraTrainingPe: number = 0,
    nextImmunityWeeks: number | null = null,
    injuryOccurredThisMatchday: boolean = false,
    advanceSeasonWeek: boolean = true,
    moraleSimInfo: { moraleRerollUsed?: boolean; moraleRerollSavedGoal?: boolean; crisisDefPenalty?: number } | null = null
  ) => {
    if (!careerFixture || !careerTeam) return;
    const compId = career.compId;
    const myGf = careerIsHome ? scoreH : scoreA;
    const myGa = careerIsHome ? scoreA : scoreH;
    const result = myGf > myGa ? 'W' : myGf === myGa ? 'D' : 'L';

    // Posición antes del partido
    const currentComp = comps[compId];
    const currentTeams = currentComp ? (career.div === 3 ? currentComp.teams3 : career.div === 2 ? currentComp.teams2 : currentComp.teams) || [] : [];
    const sortedBefore = sortStandings(currentTeams);
    const posBeforeIdx = sortedBefore.findIndex(t => t.id === career.teamId);
    const posBefore = posBeforeIdx >= 0 ? posBeforeIdx + 1 : 1;

    // Estadísticas base auténticas del club del usuario (originales + mejoras de PE)
    const cleanBase = {
      att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
      opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
      def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
    };

    const round = careerSchedule[careerMd] || [];
    const matchdayResults = round.map(m => {
      if (m.homeId === careerFixture.homeId && m.awayId === careerFixture.awayId) {
        return { hId: m.homeId, aId: m.awayId, sh: scoreH, sa: scoreA };
      }
      const h = currentTeams.find(t => t.id === m.homeId);
      const a = currentTeams.find(t => t.id === m.awayId);
      const { sh, sa } = simMatchGoals(h?.opp, h?.att, a?.def, a?.opp, a?.att, h?.def);
      return { hId: m.homeId, aId: m.awayId, sh, sa };
    });

    const updatedTeams = currentTeams.map(t => {
      const res = matchdayResults.find(r => r.hId === t.id || r.aId === t.id);
      if (!res) return t.id === career.teamId ? { ...t, ...cleanBase } : t;
      const isH = res.hId === t.id;
      const gf = isH ? res.sh : res.sa; const ga = isH ? res.sa : res.sh;
      const w = gf > ga ? 1 : 0; const d = gf === ga ? 1 : 0; const l = gf < ga ? 1 : 0;
      return {
        ...t,
        ...(t.id === career.teamId ? cleanBase : {}),
        p: (t.p || 0) + 1,
        w: (t.w || 0) + w,
        d: (t.d || 0) + d,
        l: (t.l || 0) + l,
        gf: (t.gf || 0) + gf,
        ga: (t.ga || 0) + ga,
        pts: (t.pts || 0) + (w * 3 + d)
      };
    });

    const sortedAfter = sortStandings(updatedTeams);
    const posAfterIdx = sortedAfter.findIndex(t => t.id === career.teamId);
    const posAfter = posAfterIdx >= 0 ? posAfterIdx + 1 : posBefore;

    const currentWk = seasonState.currentWeek || 1;
    const baseCompsSnap = compsRef.current || comps;
    const hasChampions = isChampionsMatchWeek(currentWk);
    const hasEuropa = isEuropaLeagueMatchWeek(currentWk);
    const hasConference = isConferenceLeagueWeek(currentWk);
    const expLeagueMd = getLeagueMatchdayForWeek(currentWk);
    const targetLeagueMd = expLeagueMd ?? (careerMd + 1);

    // Simular copas europeas y nacionales hasta la semana actual (poniéndolas al día si quedaron atrás y protegiendo partidos activos del usuario)
    const latestExpCl = getLatestExpectedCupMatchdayUpToWeek('C1', currentWk);
    const latestExpUel = getLatestExpectedCupMatchdayUpToWeek('C3', currentWk);
    const latestExpUecl = getLatestExpectedCupMatchdayUpToWeek('C4', currentWk);

    const isCareerAliveInC1 = Boolean(!isDetachedFromCurrentClub(career) && isUserAliveInCupComp(baseCompsSnap['C1'], careerTeam?.name, career.teamId));
    const isCareerAliveInC3 = Boolean(!isDetachedFromCurrentClub(career) && isUserAliveInCupComp(baseCompsSnap['C3'], careerTeam?.name, career.teamId));

    const c1CurMd = baseCompsSnap['C1']?.matchday || 0;
    const c3CurMd = baseCompsSnap['C3']?.matchday || 0;
    const c4CurMd = baseCompsSnap['C4']?.matchday || 0;

    // Construir snapshot síncrono completo (liga del usuario + resto de ligas + copas europeas y nacionales)
    // para que evaluación de directiva/ultimátum/despido y avance de semana usen exactamente el mismo estado.
    const nextCompsSnapshot: Record<string, any> = (() => {
      const next: Record<string, any> = { ...baseCompsSnap };

      // 1. Jornada de la división del usuario y sincronización de las otras divisiones de su liga
      const userComp = next[compId];
      if (userComp) {
        const userDiv: 1 | 2 | 3 = career.div === 3 ? 3 : career.div === 2 ? 2 : 1;
        const finished = careerMd >= careerSchedule.length - 1;
        let updUserComp = {
          ...userComp,
          [careerTeamsKey]: updatedTeams,
          [careerMdKey]: careerMd + 1,
          [careerHistKey]: [{ day: careerMd + 1, results: matchdayResults }, ...(userComp[careerHistKey] || [])].slice(0, 38),
          ...(userDiv === 3
            ? { showWinner3: finished ? true : userComp.showWinner3 }
            : userDiv === 2
              ? { showWinner2: finished ? true : userComp.showWinner2 }
              : { showWinner: finished ? true : userComp.showWinner })
        };
        updUserComp = syncOtherLeagueDivisions({
          comp: updUserComp,
          compId,
          userDiv,
          targetMatchday: targetLeagueMd,
          advanceDivision: advanceDivisionToMatchday
        });
        if (leagueSeasonOver(updUserComp)) {
          updUserComp.previousStandings = buildStandingsSnapshot(updUserComp.teams) || updUserComp.previousStandings || null;
          updUserComp.previousStandings2 = buildStandingsSnapshot(updUserComp.teams2) || updUserComp.previousStandings2 || null;
          updUserComp.previousStandings3 = buildStandingsSnapshot(updUserComp.teams3) || updUserComp.previousStandings3 || null;
        }
        next[compId] = updUserComp;
      }

      // 2. El mundo sigue jugando: el resto de ligas se pone al día sincronizadamente
      LEAGUE_IDS.filter(id => id !== compId).forEach(otherCompId => {
        const comp = next[otherCompId];
        if (!comp || comp.type !== 'league') return;
        let upd = { ...comp };
        let touched = false;
        const runDiv = (teamsKey: string, mdKey: string, histKey: string, winKey: string, targetDiv: 1 | 2 | 3) => {
          let guard = 0;
          while (divPendingAt(upd[teamsKey], upd[mdKey], targetLeagueMd) && guard++ < 60) {
            const res = simulateDivisionMatchday(upd[teamsKey], upd[mdKey] || 0, upd[histKey] || [], otherCompId, targetDiv);
            if (!res) break;
            touched = true;
            upd = {
              ...upd,
              [teamsKey]: res.updatedTeams,
              [mdKey]: res.nextMatchday,
              [histKey]: res.newHistory,
              [winKey]: res.isFinished ? true : upd[winKey]
            };
          }
        };
        runDiv('teams', 'matchday', 'history', 'showWinner', 1);
        runDiv('teams2', 'matchday2', 'history2', 'showWinner2', 2);
        runDiv('teams3', 'matchday3', 'history3', 'showWinner3', 3);
        if (touched) {
          if (leagueSeasonOver(upd)) {
            upd.previousStandings = buildStandingsSnapshot(upd.teams) || upd.previousStandings || null;
            upd.previousStandings2 = buildStandingsSnapshot(upd.teams2) || upd.previousStandings2 || null;
            upd.previousStandings3 = buildStandingsSnapshot(upd.teams3) || upd.previousStandings3 || null;
          }
          next[otherCompId] = upd;
        }
      });

      // 3. Copas europeas C1, C3 y C4 hasta currentWk
      if (latestExpCl > c1CurMd || latestExpUel > c3CurMd || latestExpUecl > c4CurMd || hasChampions || hasEuropa || hasConference) {
        let c1 = next['C1'];
        if (latestExpCl > 0 && (!c1 || !c1.teams || c1.teams.length === 0)) {
          const autoData = getAutoFillData('C1', next);
          if (autoData) c1 = { ...next['C1'], ...autoData, id: 'C1', name: 'Champions League', type: 'cup' };
        }
        if (c1 && c1.teams && c1.teams.length > 0 && !isCupTournamentFinished(c1)) {
          if (!isCareerAliveInC1 && (c1.matchday || 0) < latestExpCl) {
            let guard = 0;
            while ((c1.matchday || 0) < latestExpCl && !isCupTournamentFinished(c1) && guard++ < 20) {
              if (!isDetachedFromCurrentClub(career) && isUserAliveInCupComp(c1, careerTeam?.name, career.teamId)) break;
              const prevMd = c1.matchday;
              c1 = simulateSingleCupStage(c1, 'C1');
              if (c1.matchday === prevMd) break;
            }
            next['C1'] = c1;
          }
        }
        let c3 = next['C3'];
        if (latestExpUel > 0 && (!c3 || !c3.teams || c3.teams.length === 0)) {
          const autoData = getAutoFillData('C3', next);
          if (autoData) c3 = { ...next['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' };
        }
        const isClDone = !c1 || c1.phase !== 'groups' || (c1.matchday || 0) >= 6;
        if (!isSwissCustomComp(c3) && isClDone && c1 && Array.isArray(c1.groups)) {
          if (c3) {
            c3 = syncChampionsRepescadosToUEL(c1, c3);
            next['C3'] = c3;
          }
        }
        const canSimulateUelPhase = isSwissCustomComp(c3) || !c3 || c3.phase === 'Dieciseisavos' || isClDone;
        if (c3 && c3.teams && c3.teams.length > 0 && !isCupTournamentFinished(c3) && canSimulateUelPhase) {
          if (!isCareerAliveInC3 && (c3.matchday || 0) < latestExpUel) {
            let guard = 0;
            while ((c3.matchday || 0) < latestExpUel && !isCupTournamentFinished(c3) && guard++ < 20) {
              if (!isDetachedFromCurrentClub(career) && isUserAliveInCupComp(c3, careerTeam?.name, career.teamId)) break;
              const prevMd = c3.matchday;
              c3 = simulateSingleCupStage(c3, 'C3', c1);
              if (c3.matchday === prevMd) break;
            }
            next['C3'] = c3;
          }
        }
        let c4 = next['C4'];
        if (latestExpUecl > 0 && (!c4 || !c4.teams || c4.teams.length === 0)) {
          const autoData = getAutoFillData('C4', next);
          if (autoData) c4 = { ...next['C4'], ...autoData, id: 'C4', name: 'UEFA Conference League', type: 'cup' };
        }
        if (c4 && c4.teams && c4.teams.length > 0 && !isCupTournamentFinished(c4) && (c4.matchday || 0) < latestExpUecl) {
          let guard = 0;
          while ((c4.matchday || 0) < latestExpUecl && !isCupTournamentFinished(c4) && guard++ < 20) {
            if (!isDetachedFromCurrentClub(career) && isUserAliveInCupComp(c4, careerTeam?.name, career.teamId)) break;
            const prevMd = c4.matchday;
            c4 = simulateSingleCupStage(c4, 'C4');
            if (c4.matchday === prevMd) break;
          }
          next['C4'] = c4;
        }
      }

      // 3b. Copas Nacionales NC1..NC8 hasta currentWk (sin saltar eliminatoria activa del usuario)
      NATIONAL_CUP_IDS.forEach((ncId) => {
        const expNcForCup = getLatestExpectedCupMatchdayUpToWeek(ncId, currentWk);
        if (expNcForCup <= 0 && !isNationalCupMatchWeek(currentWk, ncId)) return;
        const cfg = NATIONAL_CUP_CONFIGS[ncId];
        let nc = next[ncId];
        if ((!nc || !nc.teams || nc.teams.length === 0) && next[cfg.leagueId]) {
          nc = buildNationalCupFromLeague(
            next[cfg.leagueId],
            ncId,
            ncId === careerNcId ? (careerTeam?.name || null) : null,
            seasonState.season || 1
          );
          if (nc) next[ncId] = nc;
        }
        if (nc && nc.teams?.length > 0 && expNcForCup > 0) {
          const synced = syncNationalCupToWeekSafe({
            cup: nc,
            ncId,
            targetMatchday: expNcForCup,
            simulateStage: (cupState, id, override) => simulateSingleCupStage(cupState, id, null, override),
            userTeamName: ncId === careerNcId && !isDetachedFromCurrentClub(career) ? careerTeam?.name : null,
            userTeamId: ncId === careerNcId && !isDetachedFromCurrentClub(career) ? career.teamId : null,
            maxSteps: 10
          });
          next[ncId] = synced.cup;
        }
      });

      return next;
    })();

    const postC1Snap = nextCompsSnapshot['C1'];
    const postC3Snap = nextCompsSnapshot['C3'];
    const postC4Snap = nextCompsSnapshot['C4'];
    const postNcSnap = careerNcId ? nextCompsSnapshot[careerNcId] : null;
    const isClGroupsDoneAfterSnap = Boolean(!postC1Snap || postC1Snap.phase !== 'groups' || (postC1Snap.matchday || 0) >= 6);
    const isUelReadyAfterSnap = isSwissCustomComp(postC3Snap) || (postC3Snap?.phase || 'Dieciseisavos') === 'Dieciseisavos' || isClGroupsDoneAfterSnap;
    const latestExpUeclSnap = getLatestExpectedCupMatchdayUpToWeek('C4', currentWk);

    const userPendingClThisWeek = Boolean(
      !isDetachedFromCurrentClub(career) &&
      isUserAliveInCupComp(postC1Snap, careerTeam?.name, career.teamId) &&
      ((postC1Snap?.matchday || 0) < latestExpCl)
    );
    const userPendingUelThisWeek = Boolean(
      !isDetachedFromCurrentClub(career) &&
      isUserAliveInCupComp(postC3Snap, careerTeam?.name, career.teamId) &&
      isUelReadyAfterSnap &&
      ((postC3Snap?.matchday || 0) < latestExpUel)
    );
    const userPendingUeclThisWeek = Boolean(
      !isDetachedFromCurrentClub(career) &&
      isUserAliveInCupComp(postC4Snap, careerTeam?.name, career.teamId) &&
      ((postC4Snap?.matchday || 0) < latestExpUeclSnap)
    );
    const userPendingNcThisWeek = isUserPendingNationalCupInWeek({
      ncComp: postNcSnap,
      ncId: careerNcId,
      currentWeek: currentWk,
      careerActive: Boolean(career?.active),
      detached: isDetachedFromCurrentClub(career),
      teamName: careerTeam?.name,
      teamId: career.teamId
    });

    if (advanceSeasonWeek && !userPendingClThisWeek && !userPendingUelThisWeek && !userPendingUeclThisWeek && !userPendingNcThisWeek) {
      const nextWk = Math.min(43, currentWk + 1);
      const nextGlobalMd = getLeagueMatchdayForWeek(nextWk) || (expLeagueMd ? Math.min(38, expLeagueMd + 1) : Math.min(38, globalMatchday));
      setSeasonState(s => ({
        ...s,
        currentWeek: nextWk,
        globalMatchday: nextGlobalMd
      }));
      notifyWeekEntry(nextWk);
    }

    const ownStrength = cleanBase.att + cleanBase.opp + cleanBase.def;
    const rivalStrength = (careerRival?.att || 0) + (careerRival?.opp || 0) + (careerRival?.def || 0);
    // Plus de gesta: en tiers bajos, vencer o empatar a un equipo grande premia extra
    const gap = rivalStrength - ownStrength;
    const lowTier = (career.tier || 1) <= 2 && ownStrength <= 12;
    const bigRival = gap >= 2;
    const bonusPE = lowTier && bigRival ? (result === 'W' ? 3 : result === 'D' ? 2 : 0) : 0;
    const bonusRep = lowTier && bigRival ? (result === 'W' ? 0.5 : result === 'D' ? 0.25 : 0) : 0;
    const rep = Math.round((repForMatch(result, ownStrength, rivalStrength, career.reputation || 10) + bonusRep) * 10) / 10;
    const matchPe = peForResult(result, ownStrength, rivalStrength) + bonusPE;
    const totalPeGained = matchPe + (extraTrainingPe || 0);

    const effectiveTraining = trainingFeedback || ((career.trainedMatchKey === leagueMatchKey || (!career.trainedMatchKey && career.trainedMatchday === careerMd)) ? career.lastTrainingResult : null);
    const expPos = expectedPosition(currentTeams, career.teamId);
    const tgtPos = (career.tier || 1) >= 4 ? 1 : (career.tier || 1) === 3 ? 4 : (career.div === 2 || career.div === 3 ? 3 : 10);

    const homeTeamName = careerIsHome ? careerTeam.name : (careerRival?.name || 'Rival');
    const awayTeamName = careerIsHome ? (careerRival?.name || 'Rival') : careerTeam.name;

    const leagueStreaks = extractRecentStreakFromSeasonLog(career.seasonLog || []);
    const isLeagueDerby = Boolean(careerTeam?.name && careerRival?.name && findDerby(careerTeam.name, careerRival.name));
    const moraleUpdate = computePostMatchMoraleUpdate({
      currentMorale: career.morale ?? MORALE_DEFAULT,
      tier: career.tier || 1,
      result,
      isHome: careerIsHome,
      myGf,
      myGa,
      myStrength: ownStrength,
      rivalStrength,
      competitionType: 'league',
      ultimoAlientoUsed: Boolean(moraleSimInfo?.moraleRerollUsed),
      moraleRerollSavedGoal: Boolean(moraleSimInfo?.moraleRerollSavedGoal),
      isDerby: isLeagueDerby,
      streakWinsBefore: leagueStreaks.streakWinsBefore,
      streakLossesBefore: leagueStreaks.streakLossesBefore,
      pendingTalk: career.pendingMoraleTalk || null
    });

    const simFeedback = {
      matchday: careerMd + 1,
      homeName: homeTeamName,
      awayName: awayTeamName,
      scoreH,
      scoreA,
      myGf,
      myGa,
      result,
      posBefore,
      posAfter,
      expectedPos: expPos,
      targetPos: tgtPos,
      repDelta: rep,
      peDelta: totalPeGained,
      peGained: totalPeGained,
      repGained: rep,
      isHome: careerIsHome,
      rivalName: careerRival?.name || '',
      trainingResult: effectiveTraining || undefined,
      isSimultaneous: false,
      moraleDelta: moraleUpdate.delta,
      moraleAfter: moraleUpdate.nextMorale,
      moraleReason: moraleUpdate.reason,
      moraleRerollUsed: Boolean(moraleSimInfo?.moraleRerollUsed),
      moraleRerollSavedGoal: Boolean(moraleSimInfo?.moraleRerollSavedGoal),
      leagueMatch: {
        rivalName: careerRival?.name || 'Rival',
        homeName: homeTeamName,
        awayName: awayTeamName,
        scoreH,
        scoreA,
        isHome: careerIsHome,
        myGf,
        myGa,
        result,
        posBefore,
        posAfter,
        peGained: totalPeGained,
        repGained: rep
      }
    };

    const newRepComputed = clampRep((career.reputation || 10) + rep);
    const newMatchdayLogEntry = {
      matchday: careerMd + 1,
      rival: careerRival?.name,
      homeName: homeTeamName,
      awayName: awayTeamName,
      scoreH,
      scoreA,
      isHome: careerIsHome,
      gf: myGf,
      ga: myGa,
      result,
      rep,
      pe: totalPeGained,
      bonus: bonusPE > 0,
      moraleRerollUsed: Boolean(moraleSimInfo?.moraleRerollUsed),
      moraleRerollSavedGoal: Boolean(moraleSimInfo?.moraleRerollSavedGoal)
    };
    const nextSeasonLogSnapshot = [newMatchdayLogEntry, ...(career.seasonLog || [])].slice(0, 60);
    const playedAfterMatch = sortedAfter.find(t => t.id === career.teamId)?.p ?? (careerMd + 1);
    const totalRoundsForDiv = Math.max(0, ((updatedTeams.length || 20) - 1) * 2);
    const leagueNamesMap = Object.fromEntries(LEAGUE_IDS.map(id => [id, nextCompsSnapshot[id]?.name || comps[id]?.name]));
    const postMatchClInfo = resolveCupSummaryForTeam(nextCompsSnapshot['C1'], careerTeam?.name, 'C1') || careerClInfo;
    const postMatchUelInfo = resolveCupSummaryForTeam(nextCompsSnapshot['C3'], careerTeam?.name, 'C3') || careerUelInfo;
    const postMatchUeclInfo = resolveCupSummaryForTeam(nextCompsSnapshot['C4'], careerTeam?.name, 'C4') || careerUeclInfo;
    const postMatchNcInfo = (careerNcId && careerTeam?.name && nextCompsSnapshot[careerNcId])
      ? resolveNationalCupMatchForTeam(nextCompsSnapshot[careerNcId], careerTeam.name, career.teamId)
      : careerNcInfo;

    const prevBoardState = !isDetachedFromCurrentClub(career)
      ? resolveCareerBoardState({
          career,
          teams: currentTeams,
          team: careerTeam,
          position: posBefore,
          reputation: career.reputation,
          pe: career.pe || 0,
          seasonLog: career.seasonLog || [],
          played: careerTeam?.p ?? careerMd,
          totalRounds: totalRoundsForDiv,
          season: seasonState.season || 1,
          clInfo: careerClInfo,
          uelInfo: careerUelInfo,
          ueclInfo: careerUeclInfo,
          ncInfo: careerNcInfo
        })
      : null;

    const midSeasonDismissal = !isDetachedFromCurrentClub(career)
      ? evaluateMidSeasonDismissal({
          career: {
            ...career,
            pe: Math.max(0, (career.pe || 0) + totalPeGained),
            seasonPeEarned: (career.seasonPeEarned || 0) + Math.max(0, matchPe + Math.max(0, extraTrainingPe || 0)),
            morale: moraleUpdate.nextMorale
          },
          teams: updatedTeams,
          position: posAfter,
          reputation: newRepComputed,
          seasonLog: nextSeasonLogSnapshot,
          played: playedAfterMatch,
          totalRounds: totalRoundsForDiv,
          season: seasonState.season || 1,
          currentWeek: seasonState.currentWeek || 1,
          gameMode,
          comps: nextCompsSnapshot,
          leagueNames: leagueNamesMap,
          clInfo: postMatchClInfo,
          uelInfo: postMatchUelInfo,
          ueclInfo: postMatchUeclInfo,
          ncInfo: postMatchNcInfo,
          clQualified: Boolean(postMatchClInfo && !postMatchClInfo.notQualified),
          uelQualified: Boolean(postMatchUelInfo && !postMatchUelInfo.notQualified),
          ueclQualified: Boolean(postMatchUeclInfo && !postMatchUeclInfo.notQualified),
          previousBoardConfidenceScore: prevBoardState?.boardConfidence?.score
        })
      : { shouldFire: false };

    const finalCompsSnapshot = (midSeasonDismissal?.shouldFire && (career.originalTeamStats || careerTeam))
      ? restoreClubOriginalStatsInComps(nextCompsSnapshot, career.originalTeamStats, careerTeam?.name)
      : nextCompsSnapshot;
    compsRef.current = finalCompsSnapshot;
    setComps(finalCompsSnapshot);

    setCareer(c => {
      const newStats = accumulateCareerStats(c.stats, {
        matches: 1,
        wins: result === 'W' ? 1 : 0,
        draws: result === 'D' ? 1 : 0,
        losses: result === 'L' ? 1 : 0,
        gf: myGf,
        ga: myGa
      });

      const newRep = clampRep(c.reputation + rep);

      const resolvedAppState = resolveCareerApplicationAndOffers(c, {
        currentTeams,
        currentPosition: posAfter,
        reputationOverride: newRep,
        matchdayLabel: careerMd + 1,
        season: seasonState.season || 1,
        currentWeek: seasonState.currentWeek || 1,
        gameMode,
        wcComp: finalCompsSnapshot['C2'] || comps['C2']
      });

      // Si en esta misma jornada se produjo lesión, se activan 3 semanas de inmunidad para las siguientes jornadas.
      // Si ya venía de antes, se consume 1 semana de protección.
      const injuryHappened = injuryOccurredThisMatchday || isInjuryValidForScope(c.activeInjury, {
        scope: 'league',
        matchKey: leagueMatchKey,
        careerMd
      });
      const finalImmunity = injuryHappened
        ? 3
        : nextImmunityWeeks !== null
        ? Math.max(0, nextImmunityWeeks - 1)
        : Math.max(0, (c.medicalImmunityWeeks || 0) - 1);

      const isFiredNow = Boolean(midSeasonDismissal?.shouldFire);
      const leagueRerollUsed = Boolean(moraleSimInfo?.moraleRerollUsed);
      const cStreaks = extractRecentStreakFromSeasonLog(c.seasonLog || []);
      const freshMorale = computePostMatchMoraleUpdate({
        currentMorale: c.morale ?? MORALE_DEFAULT,
        tier: c.tier || 1,
        result,
        isHome: careerIsHome,
        myGf,
        myGa,
        myStrength: ownStrength,
        rivalStrength,
        competitionType: 'league',
        ultimoAlientoUsed: leagueRerollUsed,
        moraleRerollSavedGoal: Boolean(moraleSimInfo?.moraleRerollSavedGoal),
        isDerby: isLeagueDerby,
        streakWinsBefore: cStreaks.streakWinsBefore,
        streakLossesBefore: cStreaks.streakLossesBefore,
        pendingTalk: c.pendingMoraleTalk || null
      });
      const preMatchFatigueBase = (!hasTrainedForMatchKey(c, leagueMatchKey, careerMd) && trainingFeedback?.simulated && typeof trainingFeedback?.fatigueDelta === 'number')
        ? Math.min(100, Math.max(0, (c.fatigue || 0) + trainingFeedback.fatigueDelta))
        : (c.fatigue || 0);
      const preMoraleStatus = getMoraleStatus(c.morale);
      const fatigueUpdate = computePostMatchFatigueUpdate({
        currentFatigue: preMatchFatigueBase,
        competitionType: 'league',
        isCongestedWeek: c.lastMatchWeek === currentWk,
        rotationApplied: Boolean(c.fatigueRotationActive),
        moraleRecoveryBonus: preMoraleStatus.euphoricSustainedBonus ? 3 : 0,
        crisisFatigueWear: preMoraleStatus.isCrisis ? 4 : 0
      });
      const nextMomentum = freshMorale.talkBoardWinBonus > 0
        ? Math.min(4, (c.boardMoraleMomentum || 0) + freshMorale.talkBoardWinBonus)
        : Math.trunc((c.boardMoraleMomentum || 0) * 0.5);

      const clearedLeagueInjury = clearActiveInjuryForScope(c.activeInjury, 'league');
      const extremePunishment = resolvePostMatchExtremeFatiguePunishment({
        preMatchFatigue: preMatchFatigueBase,
        rotationApplied: Boolean(c.fatigueRotationActive),
        medicalImmunityWeeks: finalImmunity,
        hasExistingInjury: Boolean(clearedLeagueInjury) || injuryHappened,
        isFired: isFiredNow
      });
      const resolvedLeagueMorale = isFiredNow
        ? MORALE_DEFAULT
        : Math.max(0, freshMorale.nextMorale - extremePunishment.moralePenalty);
      const resolvedLeagueMoraleDelta = freshMorale.delta - extremePunishment.moralePenalty;
      const resolvedLeagueMoraleReason = extremePunishment.moralePenalty > 0
        ? `${freshMorale.reason} (-${extremePunishment.moralePenalty}% fatiga extrema)`
        : freshMorale.reason;

      return attachWeeklyDilemmaIfEligible({
        ...c,
        pe: isFiredNow ? 0 : Math.max(0, (c.pe || 0) + totalPeGained),
        seasonPeEarned: isFiredNow ? 0 : (c.seasonPeEarned || 0) + Math.max(0, matchPe + Math.max(0, extraTrainingPe || 0)),
        reputation: isFiredNow ? midSeasonDismissal.repAfter : newRep,
        fired: isFiredNow ? true : c.fired,
        dismissalBoardConfidence: isFiredNow
          ? (midSeasonDismissal.dismissalModal?.boardConfidenceScore ?? midSeasonDismissal.boardConfidence?.score ?? null)
          : (c.dismissalBoardConfidence ?? null),
        badStreak: isFiredNow ? (c.badStreak || 0) + 1 : c.badStreak,
        medicalImmunityWeeks: extremePunishment.injury ? 3 : finalImmunity,
        ...markTrainedForMatchKey(c, leagueMatchKey, careerMd),
        lastTrainingResult: effectiveTraining || c.lastTrainingResult,
        // ALTA MÉDICA AUTOMÁTICA: El equipo se recupera totalmente para el próximo partido de liga
        activeInjury: extremePunishment.injury || clearedLeagueInjury,
        baseDist: cleanBase,
        tactic: cleanBase,
        morale: resolvedLeagueMorale,
        moraleTalkCooldown: isFiredNow ? 0 : Math.max(0, (c.moraleTalkCooldown || 0) - 1),
        ultimoAlientoCooldown: isFiredNow
          ? 0
          : leagueRerollUsed
          ? getUltimoAlientoCooldown(c.tier || 1, ownStrength)
          : Math.max(0, (c.ultimoAlientoCooldown || 0) - 1),
        pendingMoraleTalk: null,
        boardMoraleMomentum: isFiredNow ? 0 : nextMomentum,
        fatigue: isFiredNow ? FATIGUE_DEFAULT : fatigueUpdate.nextFatigue,
        fatigueRotationActive: isFiredNow ? false : Boolean(c.fatigueRotationActive),
        lastMatchWeek: isFiredNow ? null : currentWk,
        lastFatigueEvent: isFiredNow
          ? null
          : {
              delta: fatigueUpdate.delta,
              reason: extremePunishment.notice || fatigueUpdate.reason,
              scoreAfter: fatigueUpdate.nextFatigue
            },
        lastMoraleEvent: isFiredNow
          ? null
          : {
              delta: resolvedLeagueMoraleDelta,
              reason: resolvedLeagueMoraleReason,
              source: 'match'
            },
        lastSimulationFeedback: {
          ...simFeedback,
          moraleDelta: resolvedLeagueMoraleDelta,
          moraleAfter: resolvedLeagueMorale,
          moraleReason: resolvedLeagueMoraleReason,
          fatigueDelta: fatigueUpdate.delta,
          fatigueAfter: fatigueUpdate.nextFatigue,
          fatigueReason: fatigueUpdate.reason,
          fatiguePunishmentNotice: extremePunishment.notice,
          rotationUsed: Boolean(c.fatigueRotationActive)
        },
        stats: newStats,
        h2h: careerRival?.name
          ? recordH2HMatch(c.h2h, {
              teamName: careerTeam.name,
              rivalName: careerRival.name,
              myGf,
              myGa,
              isHome: careerIsHome,
              season: seasonState.season || 1,
              competition: careerComp?.name || 'Liga',
              phase: `J.${careerMd + 1}`
            })
          : c.h2h,
        activeApplication: isFiredNow ? null : resolvedAppState.activeApplication,
        offers: isFiredNow ? midSeasonDismissal.rescueOffers : resolvedAppState.offers,
        applicationHistory: resolvedAppState.applicationHistory,
        pendingAppResolutionModal: isFiredNow ? null : (resolvedAppState.appResolutionModal || c.pendingAppResolutionModal),
        pendingDismissalModal: isFiredNow ? midSeasonDismissal.dismissalModal : c.pendingDismissalModal,
        activeUltimatum: isFiredNow
          ? null
          : (midSeasonDismissal?.nextUltimatum !== undefined ? midSeasonDismissal.nextUltimatum : c.activeUltimatum),
        ultimatumCooldownUntilMatchday: isFiredNow
          ? 0
          : (midSeasonDismissal?.ultimatumCooldownUntilMatchday ?? c.ultimatumCooldownUntilMatchday ?? 0),
        pendingUltimatumModal: isFiredNow
          ? null
          : (midSeasonDismissal?.ultimatumModal || c.pendingUltimatumModal),
        seasonHistory: isFiredNow && midSeasonDismissal.seasonHistoryEntry
          ? [midSeasonDismissal.seasonHistoryEntry, ...(c.seasonHistory || [])]
          : c.seasonHistory,
        seasonLog: [
          newMatchdayLogEntry,
          ...(c.seasonLog || [])
        ].slice(0, 60)
      }, currentWk, careerTeam?.name || c.teamName || '', false, seasonState?.season || 1);
    });

    setMatchState(null);
    if (view === 'careerMatch') {
      setView('career');
    }
  };

  // Resuelve la jornada tras jugar el partido con dados
  const finishCareerMatchday = () => {
    if (!matchState) return;
    const manualMoraleInfo = {
      moraleRerollUsed: Boolean(matchState.careerMoraleRerollUsed),
      moraleRerollSavedGoal: Boolean(matchState.careerMoraleRerollSavedGoal),
      crisisDefPenalty: matchState.careerMoraleCrisisDefPenalty || 0
    };
    if (matchState.careerChampionsMatch) {
      finishCareerChampionsMatch(matchState.scoreH, matchState.scoreA, matchState.penalties, null, null, 0, null, false, manualMoraleInfo);
      return;
    }
    if (matchState.careerUelMatch) {
      finishCareerUelMatch(matchState.scoreH, matchState.scoreA, matchState.penalties, null, null, 0, null, false, manualMoraleInfo);
      return;
    }
    if (matchState.careerUeclMatch) {
      finishCareerUeclMatch(matchState.scoreH, matchState.scoreA, matchState.penalties, null, null, 0, null, false, manualMoraleInfo);
      return;
    }
    if (matchState.careerNcMatch) {
      finishCareerNcMatch(matchState.scoreH, matchState.scoreA, matchState.penalties, null, null, 0, null, false, manualMoraleInfo);
      return;
    }
    if (matchState.careerWcMatch) {
      finishCareerWcMatch(matchState.scoreH, matchState.scoreA, matchState.penalties, null, null, 0, null, false, manualMoraleInfo);
      return;
    }
    if (!careerFixture) return;
    applyCareerMatchday(matchState.scoreH, matchState.scoreA, null, 0, null, false, true, manualMoraleInfo);
  };

  // Ejecuta el partido simulado con dados y aplica la jornada
  const executeCareerSimulatedMatch = (
    injuryAttr: 'att' | 'opp' | 'def' | null,
    trainingFeedback: any,
    extraPeGained: number,
    nextImmunityWeeks: number | null,
    injuryOccurredInSim: boolean,
    advanceSeasonWeek: boolean = true
  ) => {
    if (!careerFixture || !careerTeam || !careerRival) return;
    const baseTeamStats = {
      att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
      opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
      def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
    };

    const tactic = career.tactic ? { ...career.tactic } : { ...baseTeamStats };
    let finalStats = { ...tactic };
    if (injuryAttr) {
      finalStats[injuryAttr] = Math.max(1, (finalStats[injuryAttr] || baseTeamStats[injuryAttr] || 1) - 1);
    }
    const simRivalStr = (careerRival?.att || 0) + (careerRival?.opp || 0) + (careerRival?.def || 0);
    const { resolvedStats, moraleMods } = resolveCareerPreMatchContext({
      careerObj: career,
      effectiveTactic: finalStats,
      baseStats: baseTeamStats,
      myName: careerTeam.name,
      rivalName: careerRival.name,
      rivalStrength: simRivalStr
    });
    finalStats = resolvedStats;

    const mine = { ...careerTeam, att: finalStats.att, opp: finalStats.opp, def: finalStats.def };
    const home = careerIsHome ? mine : careerRival;
    const away = careerIsHome ? careerRival : mine;
    const { sh, sa, moraleRerollUsed, moraleRerollSavedGoal } = simMatchGoalsWithMorale({
      oppH: home.opp,
      attH: home.att,
      defA: away.def,
      oppA: away.opp,
      attA: away.att,
      defH: home.def,
      userSide: careerIsHome ? 'H' : 'A',
      rerollAvailable: moraleMods.rerollAvailable
    });

    applyCareerMatchday(sh, sa, trainingFeedback, extraPeGained, nextImmunityWeeks, injuryOccurredInSim, advanceSeasonWeek, {
      moraleRerollUsed,
      moraleRerollSavedGoal,
      crisisDefPenalty: moraleMods.crisisDefPenalty
    });
  };

  // Manejador de la decisión del usuario en el Modal de Alerta Médica de Simulación
  const handleSimulationInjuryChoice = (option: 'accept_injury' | 'physio_elite') => {
    if (!simulationInjuryAlert) return;
    const { affectedAttr, attrLabel, physioCost, isChampions, isUel, isUecl, isNationalCup, isWorldCup } = simulationInjuryAlert;

    let trainingFeedback: any = null;
    let extraPeGained = 0;

    const drillFatigue = computeTrainingFatigueDelta({
      die: 6,
      injuryOccurred: option === 'accept_injury'
    });

    if (option === 'accept_injury') {
      trainingFeedback = {
        simulated: true,
        die: 6,
        peGained: 0,
        peCost: 0,
        physioPaid: false,
        injuryOccurred: true,
        immunityPrevented: false,
        fatigueDelta: drillFatigue.delta,
        statLost: attrLabel,
        newImmunityWeeks: 3,
        message: `Baja médica aceptada: -1 ${attrLabel} en este partido simulado. Alta médica automática tras el encuentro (+3 sem. Inmunidad Médica).`
      };
      setSimulationInjuryAlert(null);
      if (isChampions) {
        executeCareerChampionsSimulatedMatch(affectedAttr, trainingFeedback, 0, 3, true);
      } else if (isUel) {
        executeCareerUelSimulatedMatch(affectedAttr, trainingFeedback, 0, 3, true);
      } else if (isUecl) {
        executeCareerUeclSimulatedMatch(affectedAttr, trainingFeedback, 0, 3, true);
      } else if (isNationalCup) {
        executeCareerNcSimulatedMatch(affectedAttr, trainingFeedback, 0, 3, true);
      } else if (isWorldCup) {
        executeCareerWcSimulatedMatch(affectedAttr, trainingFeedback, 0, 3, true);
      } else {
        executeCareerSimulatedMatch(affectedAttr, trainingFeedback, 0, 3, true);
      }
    } else {
      // Fisioterapia de Élite: Paga PE y anula la lesión
      extraPeGained = -physioCost;
      trainingFeedback = {
        simulated: true,
        die: 6,
        peGained: 0,
        peCost: physioCost,
        physioPaid: true,
        injuryOccurred: true,
        immunityPrevented: false,
        fatigueDelta: drillFatigue.delta,
        newImmunityWeeks: 3,
        message: `Fisioterapia de Élite aplicada (-${physioCost} PE). ¡Lesión cancelada, juegas al 100%! (+3 sem. Inmunidad Médica).`
      };
      setSimulationInjuryAlert(null);
      if (isChampions) {
        executeCareerChampionsSimulatedMatch(null, trainingFeedback, extraPeGained, 3, true);
      } else if (isUel) {
        executeCareerUelSimulatedMatch(null, trainingFeedback, extraPeGained, 3, true);
      } else if (isUecl) {
        executeCareerUeclSimulatedMatch(null, trainingFeedback, extraPeGained, 3, true);
      } else if (isNationalCup) {
        executeCareerNcSimulatedMatch(null, trainingFeedback, extraPeGained, 3, true);
      } else if (isWorldCup) {
        executeCareerWcSimulatedMatch(null, trainingFeedback, extraPeGained, 3, true);
      } else {
        executeCareerSimulatedMatch(null, trainingFeedback, extraPeGained, 3, true);
      }
    }
  };

  // Simula tu propio partido con la táctica elegida y resuelve la jornada
  const simulateCareerMatchday = (advanceSeasonWeek: boolean = true) => {
    const nowTs = Date.now();
    if (nowTs - lastSimActionAtRef.current < 220) return;
    lastSimActionAtRef.current = nowTs;
    const currentWk = seasonState.currentWeek || 1;
    const currentSeasonNum = seasonState.season || 1;
    const latestComps = compsRef.current || comps;
    const activeNcComp = careerNcId ? ensureCareerNcComp(latestComps) : null;
    const weekData = getSemanaCalendario(currentWk, currentSeasonNum);
    const hasChampions = weekData?.fixtures?.some(f => f.competicion === 'CHAMPIONS' && f.esPartido);
    const hasEuropa = weekData?.fixtures?.some(f => f.competicion === 'EUROPA_LEAGUE' && f.esPartido);
    const hasConference = weekData?.fixtures?.some(f => f.competicion === 'CONFERENCE_LEAGUE' && f.esPartido);
    const hasWorldCup = weekData?.fixtures?.some(f => f.competicion === 'MUNDIAL' && f.esPartido);
    const hasLeague = weekData?.fixtures?.some(f => f.competicion === 'LIGA' && f.esPartido);
    const expClMd = getExpectedCupMatchdayForWeek('C1', currentWk);
    const expUelMd = getExpectedCupMatchdayForWeek('C3', currentWk);
    const expUeclMd = getExpectedCupMatchdayForWeek('C4', currentWk);
    const expWcMd = isWorldCupSeason(currentSeasonNum) ? getExpectedCupMatchdayForWeek('C2', currentWk) : null;
    const latestExpCl = getLatestExpectedCupMatchdayUpToWeek('C1', currentWk);
    const latestExpUel = getLatestExpectedCupMatchdayUpToWeek('C3', currentWk);
    const latestExpUecl = getLatestExpectedCupMatchdayUpToWeek('C4', currentWk);
    const latestExpWc = isWorldCupSeason(currentSeasonNum) ? getLatestExpectedCupMatchdayUpToWeek('C2', currentWk) : 0;
    const expLeagueMd = getLeagueMatchdayForWeek(currentWk);
    const activeClComp = latestComps['C1'];
    const activeUelComp = latestComps['C3'];
    const activeUeclComp = latestComps['C4'];
    const activeWcComp = latestComps['C2'];
    const isCareerAliveInC1 = Boolean(careerClInfo?.alive && !careerClInfo?.champion && !activeClComp?.showWinner && activeClComp?.phase !== 'Terminado');
    const isCareerAliveInC3 = Boolean(careerUelInfo?.alive && !careerUelInfo?.champion && !activeUelComp?.showWinner && activeUelComp?.phase !== 'Terminado');
    const isCareerAliveInC4 = Boolean(careerUeclInfo?.alive && !careerUeclInfo?.champion && !activeUeclComp?.showWinner && activeUeclComp?.phase !== 'Terminado');
    const userPendingCl = isCareerAliveInC1 && currentWk <= 42 && ((hasChampions && ((activeClComp?.matchday || 0) < (expClMd ?? 99))) || ((activeClComp?.matchday || 0) < latestExpCl));
    const userPendingUel = isCareerAliveInC3 && currentWk <= 42 && ((hasEuropa && ((activeUelComp?.matchday || 0) < (expUelMd ?? 99))) || ((activeUelComp?.matchday || 0) < latestExpUel));
    const userPendingUecl = isCareerAliveInC4 && currentWk <= 42 && ((hasConference && ((activeUeclComp?.matchday || 0) < (expUeclMd ?? 99))) || ((activeUeclComp?.matchday || 0) < latestExpUecl));
    const userPendingNc = isUserPendingNationalCupInWeek({
      ncComp: activeNcComp,
      ncId: careerNcId,
      currentWeek: currentWk,
      careerActive: Boolean(career?.active),
      detached: isDetachedFromCurrentClub(career),
      teamName: careerTeam?.name,
      teamId: career.teamId
    });
    const userPendingWc = isCareerAliveInC2 && currentWk <= 42 && ((hasWorldCup && ((activeWcComp?.matchday || 0) < (expWcMd ?? 99))) || ((activeWcComp?.matchday || 0) < latestExpWc));
    const isLeaguePlayableNow = Boolean(
      career.compId !== 'C2' &&
      careerFixture &&
      careerTeam &&
      careerRival &&
      !careerDivisionFinished &&
      currentWk >= 3 &&
      currentWk <= 40 &&
      (hasLeague || !weekData) &&
      careerMd < (expLeagueMd ?? (careerMd + 1))
    );

    // Si confluyen compromisos europeos, de copa nacional, mundialistas o la semana no corresponde a liga pendiente, delegar a simulateSeasonWeek
    if (userPendingCl || userPendingUel || userPendingUecl || userPendingNc || userPendingWc || !isLeaguePlayableNow) {
      lastSimActionAtRef.current = 0;
      simulateSeasonWeek();
      return;
    }

    let trainingFeedback = null;
    let newImmunityWeeks = career.medicalImmunityWeeks || 0;
    let extraPeGained = 0;
    let injuryOccurredInSim = false;
    let injuryAttr: 'att' | 'opp' | 'def' | null = null;

    // Si aún no entrenó voluntariamente en este partido, se simula el entrenamiento con 1D6
    const alreadyTrainedThisMatch = hasTrainedForMatchKey(career, leagueMatchKey, careerMd);
    if (!alreadyTrainedThisMatch) {
      const die = roll1D6();
      const simTrainStrength = Math.max(career.baseDist?.att || 1, careerTeam.att || 1)
        + Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1)
        + Math.max(career.baseDist?.def || 1, careerTeam.def || 1);
      if (die === 1 || die === 2) {
        const drillPe = trainingDrillPeForStrength(die, simTrainStrength);
        extraPeGained = drillPe;
        trainingFeedback = {
          simulated: true,
          die,
          peGained: drillPe,
          injuryOccurred: false,
          immunityPrevented: false,
          message: drillPe > 0
            ? (die === 1 ? `¡Entrenamiento sobresaliente! +${drillPe} PE ganados.` : `¡Buen entrenamiento! +${drillPe} PE ganado.`)
            : 'Sesión táctica intensa sin PE extra (plantilla de élite).'
        };
      } else if (die >= 3 && die <= 5) {
        trainingFeedback = {
          simulated: true,
          die,
          peGained: 0,
          injuryOccurred: false,
          immunityPrevented: false,
          message: 'Sesión neutra sin incidencias ni PE extras.'
        };
      } else if (die === 6) {
        const base = {
          att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
          opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
          def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
        };
        const tactic = career.tactic ? { ...career.tactic } : { ...base };
        const attrs: Array<'att' | 'opp' | 'def'> = ['att', 'opp', 'def'].filter(a => (tactic[a] || 1) > 1) as any;
        const affected: 'att' | 'opp' | 'def' = attrs.length > 0 ? attrs[Math.floor(Math.random() * attrs.length)] : 'att';
        const attrLabels = { att: 'Ataque (ATT)', opp: 'Ocasiones (OPP)', def: 'Defensa (DEF)' };

        if (newImmunityWeeks > 0) {
          trainingFeedback = {
            simulated: true,
            die: 6,
            peGained: 0,
            injuryOccurred: true,
            immunityPrevented: true,
            message: `🛡️ ¡Inmunidad Médica activa (${newImmunityWeeks} sem.) evitó la sobrecarga en ${attrLabels[affected]}!`
          };
        } else {
          // Si estamos simulando desde la interfaz general (view !== 'career'), NO lanzar alerta médica y aceptar automáticamente por defecto la baja médica
          if (view !== 'career') {
            trainingFeedback = {
              simulated: true,
              die: 6,
              peGained: 0,
              peCost: 0,
              physioPaid: false,
              injuryOccurred: true,
              immunityPrevented: false,
              statLost: attrLabels[affected],
              newImmunityWeeks: 3,
              message: `Baja médica aceptada: -1 ${attrLabels[affected]} en este partido simulado. Alta médica automática tras el encuentro (+3 sem. Inmunidad Médica).`
            };
            injuryAttr = affected;
            injuryOccurredInSim = true;
            newImmunityWeeks = 3;
          } else {
            // Modal de alerta médica y detener simulación hasta que el usuario decida (sólo en interfaz de carrera)
            const isDiv3 = career.div === 3;
            const isDiv2 = career.div === 2;
            const isChampionsOrElite = (career.tier >= 5) || (career.inChampions);
            const physioCost = isDiv3 ? 8 : isDiv2 ? 12 : isChampionsOrElite ? 30 : 20;
            const categoryLabel = isDiv3 ? 'Tercera División' : isDiv2 ? 'Segunda División' : isChampionsOrElite ? 'Champions League / Élite' : 'Primera División';

            setSimulationInjuryAlert({
              affectedAttr: affected,
              attrLabel: attrLabels[affected],
              die: 6,
              physioCost,
              categoryLabel,
              isChampions: false
            });
            return;
          }
        }
      }
    } else if (career.lastTrainingResult) {
      trainingFeedback = career.lastTrainingResult;
      // Si ya había entrenado voluntariamente en esta jornada y hubo lesión activa de liga
      if (isInjuryValidForScope(career.activeInjury, { scope: 'league', matchKey: leagueMatchKey, careerMd })) {
        injuryAttr = career.activeInjury.attr;
        injuryOccurredInSim = true;
      }
    }

    if (trainingFeedback?.simulated && trainingFeedback?.die) {
      const df = computeTrainingFatigueDelta({ die: trainingFeedback.die, injuryOccurred: injuryOccurredInSim });
      trainingFeedback = { ...trainingFeedback, fatigueDelta: df.delta };
    }
    executeCareerSimulatedMatch(injuryAttr, trainingFeedback, extraPeGained, newImmunityWeeks, injuryOccurredInSim, advanceSeasonWeek);
  };

  const simulateLeagueToGlobal = (compId?: string) => {
    const targetId = compId || activeCompId;
    const latestComps = compsRef.current;
    const targetComp = latestComps[targetId] || comps[targetId] || activeComp;
    if (!targetComp) return;
    const isCustom = Boolean(targetComp.isCustomTournament || targetId === 'CUSTOM' || gameMode === 'custom');
    if (isCustom && targetComp.type === 'league') {
      const res = simulateDivisionMatchday(
        targetComp.teams || [],
        targetComp.matchday || 0,
        targetComp.history || [],
        targetId,
        1
      );
      if (!res) return;
      const updatedCustomComp = {
        ...targetComp,
        teams: res.updatedTeams,
        history: res.newHistory,
        matchday: res.nextMatchday,
        showWinner: res.isFinished
      };
      if (res.isFinished) setChampionModalDiv(1);
      compsRef.current = { ...compsRef.current, [targetId]: updatedCustomComp };
      updateCompById(targetId, updatedCustomComp);
      if (res.isFinished) {
        archiveCompetition(targetId, 1, sortStandings(res.updatedTeams)[0], updatedCustomComp);
      }
      return;
    }
    const currentWk = seasonState.currentWeek || 1;
    const status = getCompetitionWeekStatus(targetComp, currentWk, viewDiv, latestComps, {
      seasonNumber: seasonState.season || 1
    });
    if (!status.canPlayOrSimulate) {
      return;
    }
    simulateSeasonWeek();
  };

  // Botón "Simular Semana": resuelve la jornada y fixtures correspondientes a la semana en TODAS las competiciones y ligas.
  // Si hay una carrera activa con partido pendiente en esta jornada, se juega asistido por la IA para el entrenador.
  const simulateSeasonWeek = () => {
    const nowTs = Date.now();
    if (nowTs - lastSimActionAtRef.current < 220) return;
    lastSimActionAtRef.current = nowTs;
    const currentWk = seasonState.currentWeek || 1;
    const isGeneralInterfaceSim = view !== 'career';
    const currentSeasonNum = seasonState.season || 1;
    const wcAllowedThisSeason = gameMode === 'worldcup' || isWorldCupSeason(currentSeasonNum);
    const weekData = getSemanaCalendario(currentWk, currentSeasonNum);

    const hasChampions = weekData?.fixtures?.some(f => f.competicion === 'CHAMPIONS' && f.esPartido);
    const hasEuropa = weekData?.fixtures?.some(f => f.competicion === 'EUROPA_LEAGUE' && f.esPartido);
    const hasConference = weekData?.fixtures?.some(f => f.competicion === 'CONFERENCE_LEAGUE' && f.esPartido);
    const hasNc = weekData?.fixtures?.some(f => f.competicion === 'COPA_NACIONAL' && f.esPartido);
    const hasWorldCup = wcAllowedThisSeason && weekData?.fixtures?.some(f => f.competicion === 'MUNDIAL' && f.esPartido);
    const hasLeague = weekData?.fixtures?.some(f => f.competicion === 'LIGA' && f.esPartido);

    const expClMd = getExpectedCupMatchdayForWeek('C1', currentWk);
    const expUelMd = getExpectedCupMatchdayForWeek('C3', currentWk);
    const expUeclMd = getExpectedCupMatchdayForWeek('C4', currentWk);
    const expWcMd = wcAllowedThisSeason ? getExpectedCupMatchdayForWeek('C2', currentWk) : null;
    const expLeagueMd = getLeagueMatchdayForWeek(currentWk);

    const latestExpCl = getLatestExpectedCupMatchdayUpToWeek('C1', currentWk);
    const latestExpUel = getLatestExpectedCupMatchdayUpToWeek('C3', currentWk);
    const latestExpUecl = getLatestExpectedCupMatchdayUpToWeek('C4', currentWk);
    const latestExpWc = wcAllowedThisSeason ? getLatestExpectedCupMatchdayUpToWeek('C2', currentWk) : 0;

    // Pre-inicializar síncronamente copas que ya correspondan esta semana para evitar saltarse rondas del usuario
    const baseCompsSnap = compsRef.current || comps;
    const preCompsSnapshot: Record<string, any> = { ...baseCompsSnap };

    if ((!preCompsSnapshot['C1']?.teams?.length) && (hasChampions || latestExpCl > 0)) {
      const autoC1 = getAutoFillData('C1', preCompsSnapshot);
      if (autoC1) {
        preCompsSnapshot['C1'] = { ...preCompsSnapshot['C1'], ...autoC1, id: 'C1', name: 'Champions League', type: 'cup' };
      }
    }
    if ((!preCompsSnapshot['C3']?.teams?.length) && (hasEuropa || latestExpUel > 0)) {
      const autoC3 = getAutoFillData('C3', preCompsSnapshot);
      if (autoC3) {
        preCompsSnapshot['C3'] = { ...preCompsSnapshot['C3'], ...autoC3, id: 'C3', name: 'UEFA Europa League', type: 'cup' };
      }
    }
    if ((!preCompsSnapshot['C4']?.teams?.length) && (hasConference || latestExpUecl > 0)) {
      const autoC4 = getAutoFillData('C4', preCompsSnapshot);
      if (autoC4) {
        preCompsSnapshot['C4'] = { ...preCompsSnapshot['C4'], ...autoC4, id: 'C4', name: 'UEFA Conference League', type: 'cup' };
      }
    }
    {
      const c1Pre = preCompsSnapshot['C1'];
      const isClDonePre = !c1Pre || c1Pre.phase !== 'groups' || (c1Pre.matchday || 0) >= 6;
      if (!isSwissCustomComp(preCompsSnapshot['C3']) && isClDonePre && c1Pre && Array.isArray(c1Pre.groups) && preCompsSnapshot['C3']) {
        preCompsSnapshot['C3'] = syncChampionsRepescadosToUEL(c1Pre, preCompsSnapshot['C3']);
      }
    }
    if (wcAllowedThisSeason && (!preCompsSnapshot['C2']?.teams?.length) && (hasWorldCup || latestExpWc > 0)) {
      const autoWc = getAutoFillData('C2', preCompsSnapshot);
      if (autoWc) {
        preCompsSnapshot['C2'] = { ...preCompsSnapshot['C2'], ...autoWc, id: 'C2', name: 'Copa del Mundo', type: 'cup', isWorldCup: true, inactiveForSeason: false };
      }
    }
    NATIONAL_CUP_IDS.forEach((ncId) => {
      const expNc = getLatestExpectedCupMatchdayUpToWeek(ncId, currentWk);
      if (expNc <= 0 && !hasNc && !isNationalCupMatchWeek(currentWk, ncId)) return;
      const cfg = NATIONAL_CUP_CONFIGS[ncId];
      let nc = preCompsSnapshot[ncId];
      if ((!nc || !nc.teams || nc.teams.length === 0) && preCompsSnapshot[cfg.leagueId]) {
        nc = buildNationalCupFromLeague(
          preCompsSnapshot[cfg.leagueId],
          ncId,
          ncId === careerNcId ? (careerTeam?.name || null) : null,
          currentSeasonNum
        );
        if (nc) preCompsSnapshot[ncId] = nc;
      }
      if (nc && nc.teams?.length > 0 && expNc > 0 && ncId === careerNcId && career?.active && !isDetachedFromCurrentClub(career) && careerTeam?.name) {
        const preSynced = syncNationalCupToWeekSafe({
          cup: nc,
          ncId,
          targetMatchday: expNc,
          simulateStage: (cupState, id, override) => simulateSingleCupStage(cupState, id, null, override),
          userTeamName: careerTeam.name,
          userTeamId: career.teamId,
          maxSteps: 10
        });
        preCompsSnapshot[ncId] = preSynced.cup;
      }
    });

    const preClComp = preCompsSnapshot['C1'];
    const preClTeam = (careerTeam?.name && preClComp?.teams?.length)
      ? preClComp.teams.find((t: any) => t.name === careerTeam.name) || null
      : null;
    const preClInfo = (() => {
      if (!preClComp || !preClTeam) return careerClInfo;
      const summary = resolveCupSummaryForTeam(preClComp, careerTeam?.name, 'C1');
      const alive = Boolean(summary?.alive ?? isUserAliveInCupComp(preClComp, careerTeam?.name, preClTeam.id));
      let rivalTeam: any = null;
      let isHome: boolean | undefined = undefined;
      if (alive && preClComp.phase !== 'Terminado') {
        if (preClComp.phase === 'swiss') {
          const swissRounds = Array.isArray(preClComp.swissSchedule) ? preClComp.swissSchedule : [];
          const currentRound = swissRounds[preClComp.matchday || 0] || [];
          const match = currentRound.find((m: any) => m && (m.homeId === preClTeam.id || m.awayId === preClTeam.id));
          if (match) {
            isHome = match.homeId === preClTeam.id;
            const rivalId = isHome ? match.awayId : match.homeId;
            rivalTeam = preClComp.teams.find((t: any) => t.id === rivalId) || null;
          }
        } else if (preClComp.phase === 'groups') {
          const group = preClComp.groups?.find((g: any) => g.teamIds?.includes(preClTeam.id));
          if (group) {
            const groupTeams = (preClComp.teams || []).filter((t: any) => group.teamIds?.includes(t.id));
            const rounds = generateLeagueSchedule(groupTeams, true);
            const currentRound = rounds[(preClComp.matchday || 0) % 6] || [];
            const match = currentRound.find((m: any) => m && (m.homeId === preClTeam.id || m.awayId === preClTeam.id));
            if (match) {
              isHome = match.homeId === preClTeam.id;
              const rivalId = isHome ? match.awayId : match.homeId;
              rivalTeam = preClComp.teams.find((t: any) => t.id === rivalId) || null;
            }
          }
        } else {
          const matches = Array.isArray(preClComp.bracket?.[preClComp.phase])
            ? preClComp.bracket[preClComp.phase]
            : [preClComp.bracket?.[preClComp.phase]].filter(Boolean);
          const m = matches.find((x: any) => x && (x.hId === preClTeam.id || x.aId === preClTeam.id));
          if (m) {
            const isVuelta = (preClComp.matchday || 0) % 2 !== 0 && preClComp.phase !== 'Final';
            const homeId = isVuelta ? m.aId : m.hId;
            isHome = homeId === preClTeam.id;
            const rivalId = m.hId === preClTeam.id ? m.aId : m.hId;
            rivalTeam = preClComp.teams.find((t: any) => t.id === rivalId) || null;
          }
        }
      }
      const fallbackClPhase = isSwissCustomComp(preClComp) ? 'swiss' : 'groups';
      return {
        ...summary,
        phase: summary?.phase || preClComp.phase || fallbackClPhase,
        phaseLabel: summary?.phaseLabel || clPhaseLabel(summary?.phase || preClComp.phase || fallbackClPhase),
        alive,
        rivalTeam,
        rivalName: rivalTeam?.name || null,
        isHome
      };
    })();

    const preUelComp = preCompsSnapshot['C3'];
    const preUelTeam = (careerTeam?.name && preUelComp?.teams?.length)
      ? preUelComp.teams.find((t: any) => t.name === careerTeam.name) || null
      : null;
    const preUelInfo = (() => {
      if (!preUelComp || !preUelTeam) return careerUelInfo;
      const summary = resolveCupSummaryForTeam(preUelComp, careerTeam?.name, 'C3');
      const alive = Boolean(summary?.alive ?? isUserAliveInCupComp(preUelComp, careerTeam?.name, preUelTeam.id));
      let rivalTeam: any = null;
      let isHome: boolean | undefined = undefined;
      if (alive && preUelComp.phase !== 'Terminado') {
        const globalPhase = preUelComp.phase || 'Dieciseisavos';
        if (globalPhase === 'swiss') {
          const round = Array.isArray(preUelComp.swissSchedule?.[preUelComp.matchday || 0]) ? preUelComp.swissSchedule[preUelComp.matchday || 0] : [];
          const sm = round.find((x: any) => x && (String(x.homeId) === String(preUelTeam.id) || String(x.awayId) === String(preUelTeam.id)));
          if (sm) {
            isHome = String(sm.homeId) === String(preUelTeam.id);
            const rivalId = isHome ? sm.awayId : sm.homeId;
            rivalTeam = preUelComp.teams.find((t: any) => String(t.id) === String(rivalId)) || null;
          }
        } else {
          const matches = Array.isArray(preUelComp.bracket?.[globalPhase])
            ? preUelComp.bracket[globalPhase]
            : [preUelComp.bracket?.[globalPhase]].filter(Boolean);
          const m = matches.find((x: any) => x && (x.hId === preUelTeam.id || x.aId === preUelTeam.id));
          if (m) {
            const isVuelta = (preUelComp.matchday || 0) % 2 !== 0 && globalPhase !== 'Final';
            const homeId = isVuelta ? m.aId : m.hId;
            isHome = homeId === preUelTeam.id;
            const rivalId = m.hId === preUelTeam.id ? m.aId : m.hId;
            rivalTeam = preUelComp.teams.find((t: any) => t.id === rivalId) || null;
          }
        }
      }
      return {
        ...summary,
        phase: summary?.phase || preUelComp.phase || 'swiss',
        phaseLabel: summary?.phaseLabel || uelPhaseLabel(summary?.phase || preUelComp.phase || 'swiss'),
        alive,
        rivalTeam,
        rivalName: rivalTeam?.name || null,
        isHome
      };
    })();

    const preUeclComp = preCompsSnapshot['C4'];
    const preUeclTeam = (careerTeam?.name && preUeclComp?.teams?.length)
      ? preUeclComp.teams.find((t: any) => t.name === careerTeam.name) || null
      : null;
    const preUeclInfo = (() => {
      if (!preUeclComp || !preUeclTeam) return careerUeclInfo;
      const summary = resolveCupSummaryForTeam(preUeclComp, careerTeam?.name, 'C4');
      const alive = Boolean(summary?.alive ?? isUserAliveInCupComp(preUeclComp, careerTeam?.name, preUeclTeam.id));
      let rivalTeam: any = null;
      let isHome: boolean | undefined = undefined;
      if (alive && preUeclComp.phase !== 'Terminado') {
        const globalPhase = preUeclComp.phase || 'swiss';
        if (globalPhase === 'swiss') {
          const round = Array.isArray(preUeclComp.swissSchedule?.[preUeclComp.matchday || 0]) ? preUeclComp.swissSchedule[preUeclComp.matchday || 0] : [];
          const sm = round.find((x: any) => x && (String(x.homeId) === String(preUeclTeam.id) || String(x.awayId) === String(preUeclTeam.id)));
          if (sm) {
            isHome = String(sm.homeId) === String(preUeclTeam.id);
            const rivalId = isHome ? sm.awayId : sm.homeId;
            rivalTeam = preUeclComp.teams.find((t: any) => String(t.id) === String(rivalId)) || null;
          }
        } else {
          const matches = Array.isArray(preUeclComp.bracket?.[globalPhase])
            ? preUeclComp.bracket[globalPhase]
            : [preUeclComp.bracket?.[globalPhase]].filter(Boolean);
          const m = matches.find((x: any) => x && (x.hId === preUeclTeam.id || x.aId === preUeclTeam.id));
          if (m) {
            const isVuelta = (preUeclComp.matchday || 0) % 2 !== 0 && globalPhase !== 'Final';
            const homeId = isVuelta ? m.aId : m.hId;
            isHome = homeId === preUeclTeam.id;
            const rivalId = m.hId === preUeclTeam.id ? m.aId : m.hId;
            rivalTeam = preUeclComp.teams.find((t: any) => t.id === rivalId) || null;
          }
        }
      }
      return {
        ...summary,
        phase: summary?.phase || preUeclComp.phase || 'swiss',
        phaseLabel: summary?.phaseLabel || ueclPhaseLabel(summary?.phase || preUeclComp.phase || 'swiss'),
        alive,
        rivalTeam,
        rivalName: rivalTeam?.name || null,
        isHome
      };
    })();

    const preWcComp = preCompsSnapshot['C2'];
    const preWcTeam = (career?.compId === 'C2' && preWcComp?.teams?.length)
      ? (preWcComp.teams.find((t: any) => t.id === career.teamId || ((careerTeam?.name || career.teamName) && t.name === (careerTeam?.name || career.teamName))) || null)
      : null;
    const preWcResolution = preWcComp && preWcTeam ? resolveWorldCupMatchForTeam(preWcComp, preWcTeam) : null;
    const preWcInfo = (career?.compId === 'C2' && preWcComp)
      ? (() => {
          const summary = resolveCupSummaryForTeam(preWcComp, careerTeam?.name || career.teamName, 'C2');
          const alive = Boolean(preWcResolution?.isAlive && !preWcResolution?.awaitingFinal && !summary?.eliminated);
          const resolvedMatch = alive ? preWcResolution : null;
          return {
            ...summary,
            alive,
            rivalName: resolvedMatch?.rivalName || null,
            rivalTeam: resolvedMatch?.rivalTeam || null,
            isHome: resolvedMatch?.isHome
          };
        })()
      : null;

    const preNcComp = careerNcId ? preCompsSnapshot[careerNcId] : null;
    const preNcInfo = (careerNcId && preNcComp && careerTeam?.name && !isDetachedFromCurrentClub(career))
      ? resolveNationalCupMatchForTeam(preNcComp, careerTeam.name, career.teamId)
      : null;

    const isCareerAliveInC1 = Boolean(!isDetachedFromCurrentClub(career) && preClInfo?.alive && !preClInfo?.champion && !isCupTournamentFinished(preClComp));
    const isCareerAliveInC3 = Boolean(!isDetachedFromCurrentClub(career) && preUelInfo?.alive && !preUelInfo?.champion && !isCupTournamentFinished(preUelComp));
    const isCareerAliveInC4 = Boolean(!isDetachedFromCurrentClub(career) && preUeclInfo?.alive && !preUeclInfo?.champion && !isCupTournamentFinished(preUeclComp));
    const isCareerAliveInC2Now = Boolean(career?.active && !isDetachedFromCurrentClub(career) && career.compId === 'C2' && preWcInfo?.alive && !preWcInfo?.champion && !isCupTournamentFinished(preWcComp));

    const isClGroupsFinished = Boolean(!preClComp || preClComp.phase !== 'groups' || (preClComp.matchday || 0) >= 6);
    const uelPhase = preUelComp?.phase || 'Dieciseisavos';
    const isUelReady = isSwissCustomComp(preUelComp) || uelPhase === 'Dieciseisavos' || isClGroupsFinished;

    const userPendingCl = isCareerAliveInC1 && currentWk <= 42 && (
      (hasChampions && ((preClComp?.matchday || 0) < (expClMd ?? 99))) ||
      ((preClComp?.matchday || 0) < latestExpCl)
    );
    const userPendingUel = isCareerAliveInC3 && isUelReady && currentWk <= 42 && (
      (hasEuropa && ((preUelComp?.matchday || 0) < (expUelMd ?? 99))) ||
      ((preUelComp?.matchday || 0) < latestExpUel)
    );
    const userPendingUecl = isCareerAliveInC4 && currentWk <= 42 && (
      (hasConference && ((preUeclComp?.matchday || 0) < (expUeclMd ?? 99))) ||
      ((preUeclComp?.matchday || 0) < latestExpUecl)
    );
    const userPendingNc = isUserPendingNationalCupInWeek({
      ncComp: preNcComp,
      ncId: careerNcId,
      currentWeek: currentWk,
      careerActive: Boolean(career?.active),
      detached: isDetachedFromCurrentClub(career),
      teamName: careerTeam?.name,
      teamId: career.teamId
    });
    const userPendingWc = isCareerAliveInC2Now && currentWk <= 42 && (
      (hasWorldCup && ((preWcComp?.matchday || 0) < (expWcMd ?? 99))) ||
      ((preWcComp?.matchday || 0) < latestExpWc)
    );

    const careerMd = (career.div === 3 ? preCompsSnapshot[career.compId]?.matchday3 : career.div === 2 ? preCompsSnapshot[career.compId]?.matchday2 : preCompsSnapshot[career.compId]?.matchday) || 0;
    const userPendingLeague = career.compId !== 'C2' && (hasLeague || !weekData) && career?.active && !isDetachedFromCurrentClub(career) && careerTeam && careerFixture && !careerDivisionFinished && (careerMd < (expLeagueMd ?? (careerMd + 1))) && currentWk >= 3 && currentWk <= 40;

    // Preparación y resolución simultánea de los compromisos del mánager en esta semana
    let leagueMatchFeedback: any = null;
    let clMatchFeedback: any = null;
    let uelMatchFeedback: any = null;
    let ueclMatchFeedback: any = null;
    let ncMatchFeedback: any = null;
    let wcMatchFeedback: any = null;
    let userClMatchOverride: any = null;
    let userUelMatchOverride: any = null;
    let userUeclMatchOverride: any = null;
    let userNcMatchOverride: any = null;
    let userWcMatchOverride: any = null;
    let totalSimPe = 0;
    let totalSimRep = 0;
    let winsCount = 0;
    let drawsCount = 0;
    let lossesCount = 0;
    let matchesCount = 0;
    let goalsForCount = 0;
    let goalsAgainstCount = 0;
    const newLogs: any[] = [];
    const weekMoraleMatchInputs: Array<{
      result: 'W' | 'D' | 'L';
      isHome: boolean;
      myGf: number;
      myGa: number;
      myStrength: number;
      rivalStrength: number;
      competitionType: 'league' | 'champions' | 'europa' | 'conference' | 'nationalcup' | 'worldcup';
      ultimoAlientoUsed?: boolean;
      moraleRerollSavedGoal?: boolean;
      isDerby?: boolean;
      isKnockout?: boolean;
      wonOnPenalties?: boolean;
    }> = [];
    const weekFatigueMatchInputs: Array<{
      competitionType: 'league' | 'champions' | 'europa' | 'conference' | 'nationalcup' | 'worldcup';
      isKnockout?: boolean;
      wentToPenalties?: boolean;
    }> = [];
    let weekUsedRotation = false;
    let weekMoraleRerollUsed = false;
    let weekMoraleRerollSavedGoal = false;

    // 1. Partido de Liga del mánager (si confluye esta semana)
    let managerRoundResults: any[] | null = null;
    let managerUpdatedTeams: any[] | null = null;

    if (userPendingLeague && careerTeam && careerRival) {
      const baseStats = {
        att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
        opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
        def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
      };
      const leagueInjury = isInjuryValidForScope(career.activeInjury, {
        scope: 'league',
        matchKey: leagueMatchKey,
        careerMd
      }) ? career.activeInjury : null;
      const tactic = career.tactic ? { ...career.tactic } : { ...baseStats };
      if (leagueInjury) {
        const attr = leagueInjury.attr as 'att' | 'opp' | 'def';
        if (attr) tactic[attr] = Math.max(1, (tactic[attr] || baseStats[attr] || 1) - (leagueInjury.penalty || 1));
      }
      const leagueRivalStr = (careerRival?.att || 0) + (careerRival?.opp || 0) + (careerRival?.def || 0);
      const {
        resolvedStats: resolvedLeagueStats,
        moraleMods: leagueMoraleMods,
        fatigueMods: leagueFatigueMods,
        isDerby: isLeagueDerby
      } = resolveCareerPreMatchContext({
        careerObj: career,
        effectiveTactic: tactic,
        baseStats,
        myName: careerTeam.name,
        rivalName: careerRival.name,
        rivalStrength: leagueRivalStr,
        allowRotation: matchesCount === 0
      });
      if (leagueFatigueMods.rotationApplied) weekUsedRotation = true;
      const mine = { ...careerTeam, att: resolvedLeagueStats.att, opp: resolvedLeagueStats.opp, def: resolvedLeagueStats.def };
      const home = careerIsHome ? mine : careerRival;
      const away = careerIsHome ? careerRival : mine;
      const { sh, sa, moraleRerollUsed, moraleRerollSavedGoal } = simMatchGoalsWithMorale({
        oppH: home.opp,
        attH: home.att,
        defA: away.def,
        oppA: away.opp,
        attA: away.att,
        defH: home.def,
        userSide: careerIsHome ? 'H' : 'A',
        rerollAvailable: leagueMoraleMods.rerollAvailable
      });
      if (moraleRerollUsed) weekMoraleRerollUsed = true;
      if (moraleRerollSavedGoal) weekMoraleRerollSavedGoal = true;
      const myGf = careerIsHome ? sh : sa;
      const myGa = careerIsHome ? sa : sh;
      const res = myGf > myGa ? 'W' : myGf === myGa ? 'D' : 'L';
      const ownStr = baseStats.att + baseStats.opp + baseStats.def;
      const rivalStr = careerRival.att + careerRival.opp + careerRival.def;
      weekMoraleMatchInputs.push({
        result: res,
        isHome: careerIsHome,
        myGf,
        myGa,
        myStrength: ownStr,
        rivalStrength: rivalStr,
        competitionType: 'league',
        ultimoAlientoUsed: Boolean(moraleRerollUsed),
        moraleRerollSavedGoal: Boolean(moraleRerollSavedGoal),
        isDerby: isLeagueDerby
      });
      weekFatigueMatchInputs.push({
        competitionType: 'league',
        isKnockout: false,
        wentToPenalties: false
      });
      const gap = rivalStr - ownStr;
      const lowTier = (career.tier || 1) <= 2 && ownStr <= 12;
      const bigRival = gap >= 2;
      const bonusPE = lowTier && bigRival ? (res === 'W' ? 3 : res === 'D' ? 2 : 0) : 0;
      const bonusRep = lowTier && bigRival ? (res === 'W' ? 0.5 : res === 'D' ? 0.25 : 0) : 0;
      const matchPe = peForResult(res, ownStr, rivalStr);
      const leaguePe = matchPe + bonusPE;
      const rep = Math.round((repForMatch(res, ownStr, rivalStr, career.reputation || 10) + bonusRep) * 10) / 10;

      totalSimPe += leaguePe;
      totalSimRep += rep;
      matchesCount += 1;
      goalsForCount += myGf;
      goalsAgainstCount += myGa;
      if (res === 'W') winsCount += 1;
      else if (res === 'D') drawsCount += 1;
      else lossesCount += 1;

      newLogs.push({
        matchday: careerMd + 1,
        rival: careerRival.name,
        homeName: home.name,
        awayName: away.name,
        scoreH: sh,
        scoreA: sa,
        isHome: careerIsHome,
        gf: myGf,
        ga: myGa,
        result: res,
        rep,
        pe: leaguePe,
        bonus: bonusPE > 0,
        moraleRerollUsed: Boolean(moraleRerollUsed),
        moraleRerollSavedGoal: Boolean(moraleRerollSavedGoal)
      });

      // Posición previa y posterior calculada de forma consistente y sincrónica
      const currentComp = preCompsSnapshot[career.compId] || comps[career.compId];
      const currentTeams = currentComp ? (career.div === 3 ? currentComp.teams3 : career.div === 2 ? currentComp.teams2 : currentComp.teams) || [] : [];
      const sortedBefore = sortStandings(currentTeams);
      const posBeforeIdx = sortedBefore.findIndex(t => t.id === career.teamId);
      const leaguePosBefore = posBeforeIdx >= 0 ? posBeforeIdx + 1 : 1;

      const round = careerSchedule[careerMd] || [];
      managerRoundResults = round.map(m => {
        if (m.homeId === careerFixture.homeId && m.awayId === careerFixture.awayId) {
          return { hId: m.homeId, aId: m.awayId, sh, sa };
        }
        const h = currentTeams.find(t => t.id === m.homeId);
        const a = currentTeams.find(t => t.id === m.awayId);
        const { sh: mSh, sa: mSa } = simMatchGoals(h?.opp, h?.att, a?.def, a?.opp, a?.att, h?.def);
        return { hId: m.homeId, aId: m.awayId, sh: mSh, sa: mSa };
      });

      managerUpdatedTeams = currentTeams.map(t => {
        const resMatch = managerRoundResults!.find(r => r.hId === t.id || r.aId === t.id);
        if (!resMatch) return t.id === career.teamId ? { ...t, ...baseStats } : t;
        const isH = resMatch.hId === t.id;
        const gf = isH ? resMatch.sh : resMatch.sa;
        const ga = isH ? resMatch.sa : resMatch.sh;
        const w = gf > ga ? 1 : 0;
        const d = gf === ga ? 1 : 0;
        const l = gf < ga ? 1 : 0;
        return {
          ...t,
          ...(t.id === career.teamId ? baseStats : {}),
          p: (t.p || 0) + 1,
          w: (t.w || 0) + w,
          d: (t.d || 0) + d,
          l: (t.l || 0) + l,
          gf: (t.gf || 0) + gf,
          ga: (t.ga || 0) + ga,
          pts: (t.pts || 0) + (w * 3 + d)
        };
      });

      const sortedAfter = sortStandings(managerUpdatedTeams);
      const posAfterIdx = sortedAfter.findIndex(t => t.id === career.teamId);
      const leaguePosAfter = posAfterIdx >= 0 ? posAfterIdx + 1 : leaguePosBefore;

      leagueMatchFeedback = {
        rivalName: careerRival.name,
        homeName: home.name,
        awayName: away.name,
        scoreH: sh,
        scoreA: sa,
        isHome: careerIsHome,
        myGf,
        myGa,
        result: res,
        posBefore: leaguePosBefore,
        posAfter: leaguePosAfter,
        peGained: leaguePe,
        repGained: rep
      };
    }

    // 2. Partido de Champions League del mánager (si confluye esta semana)
    if (userPendingCl && preClTeam && preClInfo?.rivalTeam) {
      const baseClStats = {
        att: Math.max(career.baseDist?.att || 1, careerTeam?.att || preClTeam.att || 1),
        opp: Math.max(career.baseDist?.opp || 1, careerTeam?.opp || preClTeam.opp || 1),
        def: Math.max(career.baseDist?.def || 1, careerTeam?.def || preClTeam.def || 1)
      };
      const clTactic = career.tactic ? { ...career.tactic } : { ...baseClStats };
      const clInjury = isInjuryValidForScope(career.activeInjury, { scope: 'C1', matchKey: clMatchKey }) ? career.activeInjury : null;
      if (clInjury?.attr) {
        clTactic[clInjury.attr] = Math.max(1, (clTactic[clInjury.attr] || baseClStats[clInjury.attr] || 1) - (clInjury.penalty || 1));
      }
      const clRival = preClInfo.rivalTeam;
      const clRivalStrPre = (clRival?.att || 0) + (clRival?.opp || 0) + (clRival?.def || 0);
      const {
        resolvedStats: resolvedClStats,
        moraleMods: clMoraleMods,
        fatigueMods: clFatigueMods,
        isDerby: isClDerby
      } = resolveCareerPreMatchContext({
        careerObj: career,
        effectiveTactic: clTactic,
        baseStats: baseClStats,
        myName: careerTeam.name,
        rivalName: clRival?.name,
        rivalStrength: clRivalStrPre,
        ultimoAlientoCooldownOverride: weekMoraleRerollUsed ? 1 : (career.ultimoAlientoCooldown || 0),
        allowRotation: matchesCount === 0
      });
      if (clFatigueMods.rotationApplied) weekUsedRotation = true;
      const myClResolved = { ...preClTeam, att: resolvedClStats.att, opp: resolvedClStats.opp, def: resolvedClStats.def };
      const isClHome = Boolean(preClInfo.isHome ?? true);
      const clHTeam = isClHome ? myClResolved : clRival;
      const clATeam = isClHome ? clRival : myClResolved;
      const { sh: clSh, sa: clSa, moraleRerollUsed: clRerollUsed, moraleRerollSavedGoal: clRerollSaved } = simMatchGoalsWithMorale({
        oppH: clHTeam?.opp,
        attH: clHTeam?.att,
        defA: clATeam?.def,
        oppA: clATeam?.opp,
        attA: clATeam?.att,
        defH: clHTeam?.def,
        userSide: isClHome ? 'H' : 'A',
        rerollAvailable: clMoraleMods.rerollAvailable
      });
      if (clRerollUsed) weekMoraleRerollUsed = true;
      if (clRerollSaved) weekMoraleRerollSavedGoal = true;

      let clPenH: number | null = null;
      let clPenA: number | null = null;
      const clPhaseNow = preClComp?.phase || 'groups';
      const isClVuelta = clPhaseNow !== 'groups' && clPhaseNow !== 'Final' && ((preClComp?.matchday || 0) % 2 !== 0);
      if (clPhaseNow !== 'groups') {
        const bList = Array.isArray(preClComp?.bracket?.[clPhaseNow]) ? preClComp.bracket[clPhaseNow] : [preClComp?.bracket?.[clPhaseNow]].filter(Boolean);
        const bMatch = bList.find((m: any) => m && (m.hId === preClTeam.id || m.aId === preClTeam.id));
        const leg1H = bMatch?.sh || 0;
        const leg1A = bMatch?.sa || 0;
        const isClTie = clPhaseNow === 'Final' ? (clSh === clSa) : isClVuelta ? ((leg1H + clSa) === (leg1A + clSh)) : false;
        if (isClTie) {
          const penRes = simPenaltyShootout(clHTeam?.att || 1, clATeam?.def || 1, clATeam?.att || 1, clHTeam?.def || 1);
          clPenH = penRes.scoreH;
          clPenA = penRes.scoreA;
        }
      }

      const clOwnStrength = baseClStats.att + baseClStats.opp + baseClStats.def;
      const clRivalStrength = (clRival?.att || 0) + (clRival?.opp || 0) + (clRival?.def || 0);
      const clOutcome = resolveCareerCupMatchOutcome({
        competitionType: 'champions',
        phase: clPhaseNow,
        isHome: isClHome,
        scoreH: clSh,
        scoreA: clSa,
        penalties: clPenH !== null && clPenA !== null ? { scoreH: clPenH, scoreA: clPenA } : null,
        ownStrength: clOwnStrength,
        rivalStrength: clRivalStrength
      });
      const myClGf = clOutcome.myGf;
      const myClGa = clOutcome.myGa;
      const clRes = clOutcome.rewardResult;
      weekMoraleMatchInputs.push({
        result: clRes,
        isHome: isClHome,
        myGf: myClGf,
        myGa: myClGa,
        myStrength: clOwnStrength,
        rivalStrength: clRivalStrength,
        competitionType: 'champions',
        ultimoAlientoUsed: Boolean(clRerollUsed),
        moraleRerollSavedGoal: Boolean(clRerollSaved),
        isDerby: isClDerby,
        isKnockout: clPhaseNow !== 'groups',
        wonOnPenalties: Boolean(clOutcome.shootoutWon)
      });
      weekFatigueMatchInputs.push({
        competitionType: 'champions',
        isKnockout: clPhaseNow !== 'groups',
        wentToPenalties: clPenH !== null && clPenA !== null
      });
      const clPe = clOutcome.matchPeGained;
      const clRep = clOutcome.repGained;

      userClMatchOverride = {
        homeId: clHTeam.id,
        awayId: clATeam.id,
        sh: clSh,
        sa: clSa,
        penH: clPenH,
        penA: clPenA
      };

      totalSimPe += clPe;
      totalSimRep += clRep;
      matchesCount += 1;
      goalsForCount += myClGf;
      goalsAgainstCount += myClGa;
      if (clRes === 'W') winsCount += 1;
      else if (clRes === 'D') drawsCount += 1;
      else lossesCount += 1;

      newLogs.push({
        matchday: `UCL - ${preClInfo.phaseLabel || 'Jornada'}`,
        rival: clRival.name,
        homeName: clHTeam.name,
        awayName: clATeam.name,
        scoreH: clSh,
        scoreA: clSa,
        penH: clPenH,
        penA: clPenA,
        isHome: isClHome,
        gf: myClGf,
        ga: myClGa,
        result: clRes,
        rep: clRep,
        pe: clPe,
        phase: clPhaseNow,
        isChampions: true,
        moraleRerollUsed: Boolean(clRerollUsed),
        moraleRerollSavedGoal: Boolean(clRerollSaved)
      });

      clMatchFeedback = {
        rivalName: clRival.name,
        homeName: clHTeam.name,
        awayName: clATeam.name,
        scoreH: clSh,
        scoreA: clSa,
        penH: clPenH,
        penA: clPenA,
        isHome: isClHome,
        myGf: myClGf,
        myGa: myClGa,
        result: clRes,
        phase: preClInfo.phaseLabel || 'Champions League',
        peGained: clPe,
        repGained: clRep
      };
    }

    // 3. Partido de UEFA Europa League del mánager (si confluye esta semana)
    if (userPendingUel && preUelTeam && preUelInfo?.rivalTeam) {
      const baseUelStats = {
        att: Math.max(career.baseDist?.att || 1, careerTeam?.att || preUelTeam.att || 1),
        opp: Math.max(career.baseDist?.opp || 1, careerTeam?.opp || preUelTeam.opp || 1),
        def: Math.max(career.baseDist?.def || 1, careerTeam?.def || preUelTeam.def || 1)
      };
      const uelTactic = career.tactic ? { ...career.tactic } : { ...baseUelStats };
      const uelInjury = isInjuryValidForScope(career.activeInjury, { scope: 'C3', matchKey: uelMatchKey }) ? career.activeInjury : null;
      if (uelInjury?.attr) {
        uelTactic[uelInjury.attr] = Math.max(1, (uelTactic[uelInjury.attr] || baseUelStats[uelInjury.attr] || 1) - (uelInjury.penalty || 1));
      }
      const uelRival = preUelInfo.rivalTeam;
      const uelRivalStrPre = (uelRival?.att || 0) + (uelRival?.opp || 0) + (uelRival?.def || 0);
      const {
        resolvedStats: resolvedUelStats,
        moraleMods: uelMoraleMods,
        fatigueMods: uelFatigueMods,
        isDerby: isUelDerby
      } = resolveCareerPreMatchContext({
        careerObj: career,
        effectiveTactic: uelTactic,
        baseStats: baseUelStats,
        myName: careerTeam.name,
        rivalName: uelRival?.name,
        rivalStrength: uelRivalStrPre,
        ultimoAlientoCooldownOverride: weekMoraleRerollUsed ? 1 : (career.ultimoAlientoCooldown || 0),
        allowRotation: matchesCount === 0
      });
      if (uelFatigueMods.rotationApplied) weekUsedRotation = true;
      const myUelResolved = { ...preUelTeam, att: resolvedUelStats.att, opp: resolvedUelStats.opp, def: resolvedUelStats.def };
      const isUelHome = Boolean(preUelInfo.isHome ?? true);
      const uelHTeam = isUelHome ? myUelResolved : uelRival;
      const uelATeam = isUelHome ? uelRival : myUelResolved;
      const { sh: uelSh, sa: uelSa, moraleRerollUsed: uelRerollUsed, moraleRerollSavedGoal: uelRerollSaved } = simMatchGoalsWithMorale({
        oppH: uelHTeam?.opp,
        attH: uelHTeam?.att,
        defA: uelATeam?.def,
        oppA: uelATeam?.opp,
        attA: uelATeam?.att,
        defH: uelHTeam?.def,
        userSide: isUelHome ? 'H' : 'A',
        rerollAvailable: uelMoraleMods.rerollAvailable
      });
      if (uelRerollUsed) weekMoraleRerollUsed = true;
      if (uelRerollSaved) weekMoraleRerollSavedGoal = true;

      let uelPenH: number | null = null;
      let uelPenA: number | null = null;
      const uelPhaseNow = preUelComp?.phase || 'swiss';
      const isUelSwiss = uelPhaseNow === 'swiss';
      const isUelVuelta = !isUelSwiss && uelPhaseNow !== 'Final' && ((preUelComp?.matchday || 0) % 2 !== 0);
      const uelBList = Array.isArray(preUelComp?.bracket?.[uelPhaseNow]) ? preUelComp.bracket[uelPhaseNow] : [preUelComp?.bracket?.[uelPhaseNow]].filter(Boolean);
      const uelBMatch = uelBList.find((m: any) => m && (m.hId === preUelTeam.id || m.aId === preUelTeam.id));
      const uelLeg1H = uelBMatch?.sh || 0;
      const uelLeg1A = uelBMatch?.sa || 0;
      const isUelTie = isUelSwiss ? false : uelPhaseNow === 'Final' ? (uelSh === uelSa) : isUelVuelta ? ((uelLeg1H + uelSa) === (uelLeg1A + uelSh)) : false;
      if (isUelTie) {
        const penRes = simPenaltyShootout(uelHTeam?.att || 1, uelATeam?.def || 1, uelATeam?.att || 1, uelHTeam?.def || 1);
        uelPenH = penRes.scoreH;
        uelPenA = penRes.scoreA;
      }

      const uelOwnStrength = baseUelStats.att + baseUelStats.opp + baseUelStats.def;
      const uelRivalStrength = (uelRival?.att || 0) + (uelRival?.opp || 0) + (uelRival?.def || 0);
      const uelOutcome = resolveCareerCupMatchOutcome({
        competitionType: 'europa',
        phase: uelPhaseNow,
        isHome: isUelHome,
        scoreH: uelSh,
        scoreA: uelSa,
        penalties: uelPenH !== null && uelPenA !== null ? { scoreH: uelPenH, scoreA: uelPenA } : null,
        ownStrength: uelOwnStrength,
        rivalStrength: uelRivalStrength
      });
      const myUelGf = uelOutcome.myGf;
      const myUelGa = uelOutcome.myGa;
      const uelRes = uelOutcome.rewardResult;
      weekMoraleMatchInputs.push({
        result: uelRes,
        isHome: isUelHome,
        myGf: myUelGf,
        myGa: myUelGa,
        myStrength: uelOwnStrength,
        rivalStrength: uelRivalStrength,
        competitionType: 'europa',
        ultimoAlientoUsed: Boolean(uelRerollUsed),
        moraleRerollSavedGoal: Boolean(uelRerollSaved),
        isDerby: isUelDerby,
        isKnockout: true,
        wonOnPenalties: Boolean(uelOutcome.shootoutWon)
      });
      weekFatigueMatchInputs.push({
        competitionType: 'europa',
        isKnockout: true,
        wentToPenalties: uelPenH !== null && uelPenA !== null
      });
      const uelPe = uelOutcome.matchPeGained;
      const uelRep = uelOutcome.repGained;

      userUelMatchOverride = {
        homeId: uelHTeam.id,
        awayId: uelATeam.id,
        sh: uelSh,
        sa: uelSa,
        penH: uelPenH,
        penA: uelPenA
      };

      totalSimPe += uelPe;
      totalSimRep += uelRep;
      matchesCount += 1;
      goalsForCount += myUelGf;
      goalsAgainstCount += myUelGa;
      if (uelRes === 'W') winsCount += 1;
      else if (uelRes === 'D') drawsCount += 1;
      else lossesCount += 1;

      newLogs.push({
        matchday: `UEL - ${uelPhaseLabel(preUelInfo.phase)}`,
        rival: uelRival.name,
        homeName: uelHTeam.name,
        awayName: uelATeam.name,
        scoreH: uelSh,
        scoreA: uelSa,
        penH: uelPenH,
        penA: uelPenA,
        isHome: isUelHome,
        gf: myUelGf,
        ga: myUelGa,
        result: uelRes,
        rep: uelRep,
        pe: uelPe,
        phase: preUelInfo.phase,
        isUel: true,
        isEuropaLeague: true,
        moraleRerollUsed: Boolean(uelRerollUsed),
        moraleRerollSavedGoal: Boolean(uelRerollSaved)
      });

      uelMatchFeedback = {
        rivalName: uelRival.name,
        homeName: uelHTeam.name,
        awayName: uelATeam.name,
        scoreH: uelSh,
        scoreA: uelSa,
        penH: uelPenH,
        penA: uelPenA,
        isHome: isUelHome,
        myGf: myUelGf,
        myGa: myUelGa,
        result: uelRes,
        phase: uelPhaseLabel(preUelInfo.phase),
        peGained: uelPe,
        repGained: uelRep
      };
    }

    // 3a. Partido de UEFA Conference League del mánager (si confluye esta semana)
    if (userPendingUecl && preUeclTeam && preUeclInfo?.rivalTeam) {
      const baseUeclStats = {
        att: Math.max(career.baseDist?.att || 1, careerTeam?.att || preUeclTeam.att || 1),
        opp: Math.max(career.baseDist?.opp || 1, careerTeam?.opp || preUeclTeam.opp || 1),
        def: Math.max(career.baseDist?.def || 1, careerTeam?.def || preUeclTeam.def || 1)
      };
      const ueclTactic = career.tactic ? { ...career.tactic } : { ...baseUeclStats };
      const ueclInjury = isInjuryValidForScope(career.activeInjury, { scope: 'C4', matchKey: ueclMatchKey }) ? career.activeInjury : null;
      if (ueclInjury?.attr) {
        ueclTactic[ueclInjury.attr] = Math.max(1, (ueclTactic[ueclInjury.attr] || baseUeclStats[ueclInjury.attr] || 1) - (ueclInjury.penalty || 1));
      }
      const ueclRival = preUeclInfo.rivalTeam;
      const ueclRivalStrPre = (ueclRival?.att || 0) + (ueclRival?.opp || 0) + (ueclRival?.def || 0);
      const {
        resolvedStats: resolvedUeclStats,
        moraleMods: ueclMoraleMods,
        fatigueMods: ueclFatigueMods,
        isDerby: isUeclDerby
      } = resolveCareerPreMatchContext({
        careerObj: career,
        effectiveTactic: ueclTactic,
        baseStats: baseUeclStats,
        myName: careerTeam.name,
        rivalName: ueclRival?.name,
        rivalStrength: ueclRivalStrPre,
        ultimoAlientoCooldownOverride: weekMoraleRerollUsed ? 1 : (career.ultimoAlientoCooldown || 0),
        allowRotation: matchesCount === 0
      });
      if (ueclFatigueMods.rotationApplied) weekUsedRotation = true;
      const myUeclResolved = { ...preUeclTeam, att: resolvedUeclStats.att, opp: resolvedUeclStats.opp, def: resolvedUeclStats.def };
      const isUeclHome = Boolean(preUeclInfo.isHome ?? true);
      const ueclHTeam = isUeclHome ? myUeclResolved : ueclRival;
      const ueclATeam = isUeclHome ? ueclRival : myUeclResolved;
      const { sh: ueclSh, sa: ueclSa, moraleRerollUsed: ueclRerollUsed, moraleRerollSavedGoal: ueclRerollSaved } = simMatchGoalsWithMorale({
        oppH: ueclHTeam?.opp,
        attH: ueclHTeam?.att,
        defA: ueclATeam?.def,
        oppA: ueclATeam?.opp,
        attA: ueclATeam?.att,
        defH: ueclHTeam?.def,
        userSide: isUeclHome ? 'H' : 'A',
        rerollAvailable: ueclMoraleMods.rerollAvailable
      });
      if (ueclRerollUsed) weekMoraleRerollUsed = true;
      if (ueclRerollSaved) weekMoraleRerollSavedGoal = true;

      let ueclPenH: number | null = null;
      let ueclPenA: number | null = null;
      const ueclPhaseNow = preUeclComp?.phase || 'swiss';
      const isUeclSwiss = ueclPhaseNow === 'swiss';
      const isUeclVuelta = !isUeclSwiss && ueclPhaseNow !== 'Final' && ((preUeclComp?.matchday || 0) % 2 !== 0);
      const ueclBList = Array.isArray(preUeclComp?.bracket?.[ueclPhaseNow]) ? preUeclComp.bracket[ueclPhaseNow] : [preUeclComp?.bracket?.[ueclPhaseNow]].filter(Boolean);
      const ueclBMatch = ueclBList.find((m: any) => m && (m.hId === preUeclTeam.id || m.aId === preUeclTeam.id));
      const ueclLeg1H = ueclBMatch?.sh || 0;
      const ueclLeg1A = ueclBMatch?.sa || 0;
      const isUeclTie = isUeclSwiss ? false : ueclPhaseNow === 'Final' ? (ueclSh === ueclSa) : isUeclVuelta ? ((ueclLeg1H + ueclSa) === (ueclLeg1A + ueclSh)) : false;
      if (isUeclTie) {
        const penRes = simPenaltyShootout(ueclHTeam?.att || 1, ueclATeam?.def || 1, ueclATeam?.att || 1, ueclHTeam?.def || 1);
        ueclPenH = penRes.scoreH;
        ueclPenA = penRes.scoreA;
      }

      const ueclOwnStrength = baseUeclStats.att + baseUeclStats.opp + baseUeclStats.def;
      const ueclRivalStrength = (ueclRival?.att || 0) + (ueclRival?.opp || 0) + (ueclRival?.def || 0);
      const ueclOutcome = resolveCareerCupMatchOutcome({
        competitionType: 'conference',
        phase: ueclPhaseNow,
        isHome: isUeclHome,
        scoreH: ueclSh,
        scoreA: ueclSa,
        penalties: ueclPenH !== null && ueclPenA !== null ? { scoreH: ueclPenH, scoreA: ueclPenA } : null,
        ownStrength: ueclOwnStrength,
        rivalStrength: ueclRivalStrength
      });
      const myUeclGf = ueclOutcome.myGf;
      const myUeclGa = ueclOutcome.myGa;
      const ueclRes = ueclOutcome.rewardResult;
      weekMoraleMatchInputs.push({
        result: ueclRes,
        isHome: isUeclHome,
        myGf: myUeclGf,
        myGa: myUeclGa,
        myStrength: ueclOwnStrength,
        rivalStrength: ueclRivalStrength,
        competitionType: 'conference',
        ultimoAlientoUsed: Boolean(ueclRerollUsed),
        moraleRerollSavedGoal: Boolean(ueclRerollSaved),
        isDerby: isUeclDerby,
        isKnockout: !isUeclSwiss,
        wonOnPenalties: Boolean(ueclOutcome.shootoutWon)
      });
      weekFatigueMatchInputs.push({
        competitionType: 'conference',
        isKnockout: !isUeclSwiss,
        wentToPenalties: ueclPenH !== null && ueclPenA !== null
      });
      const ueclPe = ueclOutcome.matchPeGained;
      const ueclRep = ueclOutcome.repGained;

      userUeclMatchOverride = {
        homeId: ueclHTeam.id,
        awayId: ueclATeam.id,
        sh: ueclSh,
        sa: ueclSa,
        penH: ueclPenH,
        penA: ueclPenA
      };

      totalSimPe += ueclPe;
      totalSimRep += ueclRep;
      matchesCount += 1;
      goalsForCount += myUeclGf;
      goalsAgainstCount += myUeclGa;
      if (ueclRes === 'W') winsCount += 1;
      else if (ueclRes === 'D') drawsCount += 1;
      else lossesCount += 1;

      newLogs.push({
        matchday: `UECL - ${ueclPhaseLabel(preUeclInfo.phase)}`,
        rival: ueclRival.name,
        homeName: ueclHTeam.name,
        awayName: ueclATeam.name,
        scoreH: ueclSh,
        scoreA: ueclSa,
        penH: ueclPenH,
        penA: ueclPenA,
        isHome: isUeclHome,
        gf: myUeclGf,
        ga: myUeclGa,
        result: ueclRes,
        rep: ueclRep,
        pe: ueclPe,
        phase: preUeclInfo.phase,
        isUecl: true,
        isConferenceLeague: true,
        moraleRerollUsed: Boolean(ueclRerollUsed),
        moraleRerollSavedGoal: Boolean(ueclRerollSaved)
      });

      ueclMatchFeedback = {
        rivalName: ueclRival.name,
        homeName: ueclHTeam.name,
        awayName: ueclATeam.name,
        scoreH: ueclSh,
        scoreA: ueclSa,
        penH: ueclPenH,
        penA: ueclPenA,
        isHome: isUeclHome,
        myGf: myUeclGf,
        myGa: myUeclGa,
        result: ueclRes,
        phase: ueclPhaseLabel(preUeclInfo.phase),
        peGained: ueclPe,
        repGained: ueclRep
      };
    }

    // 3b. Partido de Copa del Mundo del mánager (si entrena selección y hay fecha FIFA esta semana)
    if (userPendingWc && preWcTeam && preWcInfo?.rivalTeam) {
      const baseWcStats = {
        att: Math.max(career.baseDist?.att || 1, careerTeam?.att || preWcTeam.att || 1),
        opp: Math.max(career.baseDist?.opp || 1, careerTeam?.opp || preWcTeam.opp || 1),
        def: Math.max(career.baseDist?.def || 1, careerTeam?.def || preWcTeam.def || 1)
      };
      const wcTactic = career.tactic ? { ...career.tactic } : { ...baseWcStats };
      const wcInjury = isInjuryValidForScope(career.activeInjury, { scope: 'C2', matchKey: wcMatchKey }) ? career.activeInjury : null;
      if (wcInjury?.attr) {
        wcTactic[wcInjury.attr] = Math.max(1, (wcTactic[wcInjury.attr] || baseWcStats[wcInjury.attr] || 1) - (wcInjury.penalty || 1));
      }
      const wcRival = preWcInfo.rivalTeam;
      const wcRivalStrPre = (wcRival?.att || 0) + (wcRival?.opp || 0) + (wcRival?.def || 0);
      const {
        resolvedStats: resolvedWcStats,
        moraleMods: wcMoraleMods,
        fatigueMods: wcFatigueMods,
        isDerby: isWcDerby
      } = resolveCareerPreMatchContext({
        careerObj: career,
        effectiveTactic: wcTactic,
        baseStats: baseWcStats,
        myName: careerTeam.name,
        rivalName: wcRival?.name,
        rivalStrength: wcRivalStrPre,
        ultimoAlientoCooldownOverride: weekMoraleRerollUsed ? 1 : (career.ultimoAlientoCooldown || 0),
        allowRotation: matchesCount === 0
      });
      if (wcFatigueMods.rotationApplied) weekUsedRotation = true;
      const myWcResolved = { ...preWcTeam, att: resolvedWcStats.att, opp: resolvedWcStats.opp, def: resolvedWcStats.def };
      const isWcHome = Boolean(preWcInfo.isHome ?? true);
      const wcHTeam = isWcHome ? myWcResolved : wcRival;
      const wcATeam = isWcHome ? wcRival : myWcResolved;
      const { sh: wcSh, sa: wcSa, moraleRerollUsed: wcRerollUsed, moraleRerollSavedGoal: wcRerollSaved } = simMatchGoalsWithMorale({
        oppH: wcHTeam?.opp,
        attH: wcHTeam?.att,
        defA: wcATeam?.def,
        oppA: wcATeam?.opp,
        attA: wcATeam?.att,
        defH: wcHTeam?.def,
        userSide: isWcHome ? 'H' : 'A',
        rerollAvailable: wcMoraleMods.rerollAvailable
      });
      if (wcRerollUsed) weekMoraleRerollUsed = true;
      if (wcRerollSaved) weekMoraleRerollSavedGoal = true;

      let wcPenH: number | null = null;
      let wcPenA: number | null = null;
      const wcPhaseNow = preWcComp?.phase || 'groups';
      if (wcPhaseNow !== 'groups' && wcSh === wcSa) {
        const penRes = simPenaltyShootout(wcHTeam?.att || 1, wcATeam?.def || 1, wcATeam?.att || 1, wcHTeam?.def || 1);
        wcPenH = penRes.scoreH;
        wcPenA = penRes.scoreA;
      }

      const wcOwnStrength = baseWcStats.att + baseWcStats.opp + baseWcStats.def;
      const wcRivalStrength = (wcRival?.att || 0) + (wcRival?.opp || 0) + (wcRival?.def || 0);
      const wcOutcome = resolveCareerCupMatchOutcome({
        competitionType: 'worldcup',
        phase: wcPhaseNow,
        isHome: isWcHome,
        scoreH: wcSh,
        scoreA: wcSa,
        penalties: wcPenH !== null && wcPenA !== null ? { scoreH: wcPenH, scoreA: wcPenA } : null,
        ownStrength: wcOwnStrength,
        rivalStrength: wcRivalStrength
      });
      const myWcGf = wcOutcome.myGf;
      const myWcGa = wcOutcome.myGa;
      const wcRes = wcOutcome.rewardResult;
      weekMoraleMatchInputs.push({
        result: wcRes,
        isHome: isWcHome,
        myGf: myWcGf,
        myGa: myWcGa,
        myStrength: wcOwnStrength,
        rivalStrength: wcRivalStrength,
        competitionType: 'worldcup',
        ultimoAlientoUsed: Boolean(wcRerollUsed),
        moraleRerollSavedGoal: Boolean(wcRerollSaved),
        isDerby: isWcDerby,
        isKnockout: wcPhaseNow !== 'groups',
        wonOnPenalties: Boolean(wcOutcome.shootoutWon)
      });
      weekFatigueMatchInputs.push({
        competitionType: 'worldcup',
        isKnockout: wcPhaseNow !== 'groups',
        wentToPenalties: wcPenH !== null && wcPenA !== null
      });
      const wcPe = wcOutcome.matchPeGained;
      const wcRep = wcOutcome.repGained;

      userWcMatchOverride = {
        homeId: wcHTeam.id,
        awayId: wcATeam.id,
        sh: wcSh,
        sa: wcSa,
        penH: wcPenH,
        penA: wcPenA
      };

      totalSimPe += wcPe;
      totalSimRep += wcRep;
      matchesCount += 1;
      goalsForCount += myWcGf;
      goalsAgainstCount += myWcGa;
      if (wcRes === 'W') winsCount += 1;
      else if (wcRes === 'D') drawsCount += 1;
      else lossesCount += 1;

      newLogs.push({
        matchday: `Mundial - ${wcPhaseLabel(wcPhaseNow)}`,
        rival: wcRival.name,
        homeName: wcHTeam.name,
        awayName: wcATeam.name,
        scoreH: wcSh,
        scoreA: wcSa,
        penH: wcPenH,
        penA: wcPenA,
        isHome: isWcHome,
        gf: myWcGf,
        ga: myWcGa,
        result: wcRes,
        rep: wcRep,
        pe: wcPe,
        phase: wcPhaseNow,
        isWorldCup: true,
        moraleRerollUsed: Boolean(wcRerollUsed),
        moraleRerollSavedGoal: Boolean(wcRerollSaved)
      });

      wcMatchFeedback = {
        rivalName: wcRival.name,
        homeName: wcHTeam.name,
        awayName: wcATeam.name,
        scoreH: wcSh,
        scoreA: wcSa,
        penH: wcPenH,
        penA: wcPenA,
        isHome: isWcHome,
        myGf: myWcGf,
        myGa: myWcGa,
        result: wcRes,
        phase: wcPhaseLabel(wcPhaseNow),
        peGained: wcPe,
        repGained: wcRep
      };
    }

    // 3c. Partido de Copa Nacional del mánager (si hay ronda activa esta semana)
    if (userPendingNc && careerNcId && preNcComp && preNcInfo?.teamMember && preNcInfo?.rivalTeam) {
      const careerNcTeam = preNcInfo.teamMember;
      const ncRival = preNcInfo.rivalTeam;
      const baseNcStats = {
        att: Math.max(career.baseDist?.att || 1, careerTeam?.att || careerNcTeam.att || 1),
        opp: Math.max(career.baseDist?.opp || 1, careerTeam?.opp || careerNcTeam.opp || 1),
        def: Math.max(career.baseDist?.def || 1, careerTeam?.def || careerNcTeam.def || 1)
      };
      const ncTactic = career.tactic ? { ...career.tactic } : { ...baseNcStats };
      const ncInjury = isInjuryValidForScope(career.activeInjury, { scope: 'NC', matchKey: ncMatchKey }) ? career.activeInjury : null;
      if (ncInjury?.attr) {
        ncTactic[ncInjury.attr] = Math.max(1, (ncTactic[ncInjury.attr] || baseNcStats[ncInjury.attr] || 1) - (ncInjury.penalty || 1));
      }
      const ncRivalStrPre = (ncRival?.att || 0) + (ncRival?.opp || 0) + (ncRival?.def || 0);
      const {
        resolvedStats: resolvedNcStats,
        moraleMods: ncMoraleMods,
        fatigueMods: ncFatigueMods,
        isDerby: isNcDerby
      } = resolveCareerPreMatchContext({
        careerObj: career,
        effectiveTactic: ncTactic,
        baseStats: baseNcStats,
        myName: careerTeam.name,
        rivalName: ncRival?.name,
        rivalStrength: ncRivalStrPre,
        ultimoAlientoCooldownOverride: weekMoraleRerollUsed ? 1 : (career.ultimoAlientoCooldown || 0),
        allowRotation: matchesCount === 0
      });
      if (ncFatigueMods.rotationApplied) weekUsedRotation = true;
      const myNcResolved = { ...careerNcTeam, att: resolvedNcStats.att, opp: resolvedNcStats.opp, def: resolvedNcStats.def };
      const isNcHome = Boolean(preNcInfo.isHome ?? true);
      const ncHTeam = isNcHome ? myNcResolved : ncRival;
      const ncATeam = isNcHome ? ncRival : myNcResolved;
      const { sh: ncSh, sa: ncSa, moraleRerollUsed: ncRerollUsed, moraleRerollSavedGoal: ncRerollSaved } = simMatchGoalsWithMorale({
        oppH: ncHTeam?.opp,
        attH: ncHTeam?.att,
        defA: ncATeam?.def,
        oppA: ncATeam?.opp,
        attA: ncATeam?.att,
        defH: ncHTeam?.def,
        userSide: isNcHome ? 'H' : 'A',
        rerollAvailable: ncMoraleMods.rerollAvailable
      });
      if (ncRerollUsed) weekMoraleRerollUsed = true;
      if (ncRerollSaved) weekMoraleRerollSavedGoal = true;

      let ncPenH: number | null = null;
      let ncPenA: number | null = null;
      const ncPhaseNow = preNcComp.phase || 'PrimeraRonda';
      if (ncSh === ncSa) {
        const penRes = simPenaltyShootout(ncHTeam?.att || 1, ncATeam?.def || 1, ncATeam?.att || 1, ncHTeam?.def || 1);
        ncPenH = penRes.scoreH;
        ncPenA = penRes.scoreA;
      }

      const ncOwnStrength = baseNcStats.att + baseNcStats.opp + baseNcStats.def;
      const ncRivalStrength = (ncRival?.att || 0) + (ncRival?.opp || 0) + (ncRival?.def || 0);
      const ncOutcome = resolveCareerCupMatchOutcome({
        competitionType: 'nationalcup',
        phase: ncPhaseNow,
        isHome: isNcHome,
        scoreH: ncSh,
        scoreA: ncSa,
        penalties: ncPenH !== null && ncPenA !== null ? { scoreH: ncPenH, scoreA: ncPenA } : null,
        ownStrength: ncOwnStrength,
        rivalStrength: ncRivalStrength
      });
      const myNcGf = ncOutcome.myGf;
      const myNcGa = ncOutcome.myGa;
      const ncRes = ncOutcome.rewardResult;
      weekMoraleMatchInputs.push({
        result: ncRes,
        isHome: isNcHome,
        myGf: myNcGf,
        myGa: myNcGa,
        myStrength: ncOwnStrength,
        rivalStrength: ncRivalStrength,
        competitionType: 'nationalcup',
        ultimoAlientoUsed: Boolean(ncRerollUsed),
        moraleRerollSavedGoal: Boolean(ncRerollSaved),
        isDerby: isNcDerby,
        isKnockout: true,
        wonOnPenalties: Boolean(ncOutcome.shootoutWon)
      });
      weekFatigueMatchInputs.push({
        competitionType: 'nationalcup',
        isKnockout: true,
        wentToPenalties: ncPenH !== null && ncPenA !== null
      });
      const ncPe = ncOutcome.matchPeGained;
      const ncRep = ncOutcome.repGained;

      userNcMatchOverride = {
        homeId: ncHTeam.id,
        awayId: ncATeam.id,
        sh: ncSh,
        sa: ncSa,
        penH: ncPenH,
        penA: ncPenA
      };

      totalSimPe += ncPe;
      totalSimRep += ncRep;
      matchesCount += 1;
      goalsForCount += myNcGf;
      goalsAgainstCount += myNcGa;
      if (ncRes === 'W') winsCount += 1;
      else if (ncRes === 'D') drawsCount += 1;
      else lossesCount += 1;

      newLogs.push({
        matchday: `${preNcComp.shortName || 'Copa'} - ${ncPhaseLabel(ncPhaseNow)}`,
        rival: ncRival.name,
        homeName: ncHTeam.name,
        awayName: ncATeam.name,
        scoreH: ncSh,
        scoreA: ncSa,
        penH: ncPenH,
        penA: ncPenA,
        isHome: isNcHome,
        gf: myNcGf,
        ga: myNcGa,
        result: ncRes,
        rep: ncRep,
        pe: ncPe,
        phase: ncPhaseNow,
        isNationalCup: true,
        isNc: true,
        ncCompId: careerNcId,
        compName: preNcComp.name || 'Copa Nacional',
        moraleRerollUsed: Boolean(ncRerollUsed),
        moraleRerollSavedGoal: Boolean(ncRerollSaved)
      });

      ncMatchFeedback = {
        rivalName: ncRival.name,
        homeName: ncHTeam.name,
        awayName: ncATeam.name,
        scoreH: ncSh,
        scoreA: ncSa,
        penH: ncPenH,
        penA: ncPenA,
        isHome: isNcHome,
        myGf: myNcGf,
        myGa: myNcGa,
        result: ncRes,
        phase: ncPhaseLabel(ncPhaseNow),
        compName: preNcComp.name || 'Copa Nacional',
        peGained: ncPe,
        repGained: ncRep
      };
    }

    let clWinnerToArchive: any = null;
    let uelWinnerToArchive: any = null;
    let ueclWinnerToArchive: any = null;
    let wcWinnerToArchive: any = null;
    let finishedClComp: any = null;
    let finishedUelComp: any = null;
    let finishedUeclComp: any = null;
    let finishedWcComp: any = null;
    const ncArchiveList: Array<{ ncId: string; nc: any; winner: any }> = [];

    const prevBoardStateForWeek = (career?.active && !isDetachedFromCurrentClub(career) && careerTeam)
      ? (() => {
          const prevTeamsForWeek = preCompsSnapshot[career.compId] ? (career.div === 3 ? preCompsSnapshot[career.compId].teams3 : career.div === 2 ? preCompsSnapshot[career.compId].teams2 : preCompsSnapshot[career.compId].teams) || [] : [];
          const prevSortedWeek = sortStandings(prevTeamsForWeek);
          const prevPosIdxWeek = prevSortedWeek.findIndex((t: any) => t.id === career.teamId);
          const prevPosWeek = prevPosIdxWeek >= 0 ? prevPosIdxWeek + 1 : 1;
          return resolveCareerBoardState({
            career,
            teams: prevTeamsForWeek,
            team: careerTeam,
            position: prevPosWeek,
            reputation: career.reputation,
            pe: career.pe || 0,
            seasonLog: career.seasonLog || [],
            played: careerTeam?.p ?? careerMd,
            totalRounds: Math.max(0, ((prevTeamsForWeek.length || 20) - 1) * 2),
            season: seasonState.season || 1,
            clInfo: preClInfo,
            uelInfo: preUelInfo,
            ncInfo: preNcInfo
          });
        })()
      : null;

    const nextCompsSnapshot = (() => {
      let next = { ...preCompsSnapshot };

      // 1. Simular jornada de Liga para el resto del mundo
      if (hasLeague || !weekData) {
        const targetMd = expLeagueMd ?? globalMatchday;
        LEAGUE_IDS.forEach(compId => {
          const comp = next[compId];
          if (!comp || comp.type !== 'league') return;
          let upd = { ...comp };
          if (userPendingLeague && compId === career.compId && managerUpdatedTeams && managerRoundResults) {
            const targetDiv: 1 | 2 | 3 = career.div === 3 ? 3 : career.div === 2 ? 2 : 1;
            const teamsKey = targetDiv === 3 ? 'teams3' : targetDiv === 2 ? 'teams2' : 'teams';
            const mdKey = targetDiv === 3 ? 'matchday3' : targetDiv === 2 ? 'matchday2' : 'matchday';
            const histKey = targetDiv === 3 ? 'history3' : targetDiv === 2 ? 'history2' : 'history';
            const winKey = targetDiv === 3 ? 'showWinner3' : targetDiv === 2 ? 'showWinner2' : 'showWinner';
            const isFin = careerMd + 1 >= (careerSchedule?.length || 38);

            upd = {
              ...upd,
              [teamsKey]: managerUpdatedTeams,
              [mdKey]: careerMd + 1,
              [histKey]: [{ day: careerMd + 1, results: managerRoundResults }, ...(upd[histKey] || [])],
              [winKey]: isFin ? true : upd[winKey]
            };

            // Simular las otras divisiones de esta liga si correspondía
            ([1, 2, 3] as const).filter(d => d !== targetDiv).forEach(otherDiv => {
              const tK = otherDiv === 3 ? 'teams3' : otherDiv === 2 ? 'teams2' : 'teams';
              const mK = otherDiv === 3 ? 'matchday3' : otherDiv === 2 ? 'matchday2' : 'matchday';
              const hK = otherDiv === 3 ? 'history3' : otherDiv === 2 ? 'history2' : 'history';
              const wK = otherDiv === 3 ? 'showWinner3' : otherDiv === 2 ? 'showWinner2' : 'showWinner';
              const res = advanceDivisionToMatchday(upd[tK] || [], upd[mK] || 0, upd[hK] || [], compId, otherDiv, targetMd);
              upd = { ...upd, [tK]: res.updatedTeams, [mK]: res.nextMatchday, [hK]: res.newHistory, [wK]: res.isFinished ? true : upd[wK] };
            });
            if (leagueSeasonOver(upd)) {
              upd.previousStandings = buildStandingsSnapshot(upd.teams) || upd.previousStandings || null;
              upd.previousStandings2 = buildStandingsSnapshot(upd.teams2) || upd.previousStandings2 || null;
              upd.previousStandings3 = buildStandingsSnapshot(upd.teams3) || upd.previousStandings3 || null;
            }
          } else {
            upd = completeLeagueToSeasonEnd(upd, compId, { targetMatchday: targetMd }).comp;
          }
          next[compId] = upd;
        });
      }

      // 2. Simular Competiciones Europeas (Champions League y Europa League sincronizadas hasta currentWk)
      {
        // 2a. Champions League
        let c1 = next['C1'];
        if ((!c1 || !c1.teams || c1.teams.length === 0) && (hasChampions || latestExpCl > 0)) {
          const autoData = getAutoFillData('C1', next);
          if (autoData) {
            c1 = { ...next['C1'], ...autoData, id: 'C1', name: 'Champions League', type: 'cup' };
            next['C1'] = c1;
          }
        }
        if (c1 && c1.teams && c1.teams.length > 0 && !isCupTournamentFinished(c1) && latestExpCl > 0 && (c1.matchday || 0) < latestExpCl) {
          let guard = 0;
          let clOverride = userClMatchOverride;
          while ((c1.matchday || 0) < latestExpCl && !isCupTournamentFinished(c1) && guard++ < 20) {
            if (career?.active && !isDetachedFromCurrentClub(career) && !clOverride && isUserAliveInCupComp(c1, careerTeam?.name, career.teamId)) break;
            const prevMd = c1.matchday;
            c1 = simulateSingleCupStage(c1, 'C1', null, clOverride);
            clOverride = null;
            if (c1.matchday === prevMd) break;
          }
          if (isCupTournamentFinished(c1)) {
            const resolvedClWinner = resolveCupFinalWinnerTeam(c1);
            if (resolvedClWinner) {
              clWinnerToArchive = resolvedClWinner;
              finishedClComp = c1;
            }
          }
          next['C1'] = c1;
        }

        // 2b. UEFA Europa League
        let c3 = next['C3'];
        if ((!c3 || !c3.teams || c3.teams.length === 0) && (hasEuropa || latestExpUel > 0)) {
          const autoData = getAutoFillData('C3', next);
          if (autoData) {
            c3 = { ...next['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' };
            next['C3'] = c3;
          }
        }

        // Sincronizar e inyectar automáticamente los 8 repescados reales de Champions si ya concluyó su fase de grupos (solo formato clásico)
        const isClDone = !c1 || c1.phase !== 'groups' || (c1.matchday || 0) >= 6;
        if (!isSwissCustomComp(c3) && isClDone && c1 && Array.isArray(c1.groups)) {
          if (c3) {
            c3 = syncChampionsRepescadosToUEL(c1, c3);
            next['C3'] = c3;
          }
        }

        const canSimulateUelPhase = isSwissCustomComp(c3) || !c3 || c3.phase === 'Dieciseisavos' || isClDone;
        if (c3 && c3.teams && c3.teams.length > 0 && !isCupTournamentFinished(c3) && canSimulateUelPhase && latestExpUel > 0 && (c3.matchday || 0) < latestExpUel) {
          let guard = 0;
          let uelOverride = userUelMatchOverride;
          while ((c3.matchday || 0) < latestExpUel && !isCupTournamentFinished(c3) && guard++ < 20) {
            if (career?.active && !isDetachedFromCurrentClub(career) && !uelOverride && isUserAliveInCupComp(c3, careerTeam?.name, career.teamId)) break;
            const prevMd = c3.matchday;
            c3 = simulateSingleCupStage(c3, 'C3', c1, uelOverride);
            uelOverride = null;
            if (c3.matchday === prevMd) break;
          }
          if (isCupTournamentFinished(c3)) {
            const resolvedUelWinner = resolveCupFinalWinnerTeam(c3);
            if (resolvedUelWinner) {
              uelWinnerToArchive = resolvedUelWinner;
              finishedUelComp = c3;
            }
          }
          next['C3'] = c3;
        }

        // 2b-bis. UEFA Conference League (C4)
        const latestExpUecl = getLatestExpectedCupMatchdayUpToWeek('C4', currentWk);
        let c4 = next['C4'];
        if ((!c4 || !c4.teams || c4.teams.length === 0) && latestExpUecl > 0) {
          const autoData = getAutoFillData('C4', next);
          if (autoData) {
            c4 = { ...next['C4'], ...autoData, id: 'C4', name: 'UEFA Conference League', type: 'cup' };
            next['C4'] = c4;
          }
        }
        if (c4 && c4.teams && c4.teams.length > 0 && !isCupTournamentFinished(c4) && latestExpUecl > 0 && (c4.matchday || 0) < latestExpUecl) {
          let guard = 0;
          let ueclOverride = userUeclMatchOverride;
          while ((c4.matchday || 0) < latestExpUecl && !isCupTournamentFinished(c4) && guard++ < 20) {
            if (career?.active && !isDetachedFromCurrentClub(career) && !ueclOverride && isUserAliveInCupComp(c4, careerTeam?.name, career.teamId)) break;
            const prevMd = c4.matchday;
            c4 = simulateSingleCupStage(c4, 'C4', null, ueclOverride);
            ueclOverride = null;
            if (c4.matchday === prevMd) break;
          }
          if (isCupTournamentFinished(c4)) {
            const resolvedUeclWinner = resolveCupFinalWinnerTeam(c4);
            if (resolvedUeclWinner) {
              ueclWinnerToArchive = resolvedUeclWinner;
              finishedUeclComp = c4;
            }
          }
          next['C4'] = c4;
        }
      }

      // 2c. Copa del Mundo (C2): sincronización automática en semanas FIFA cada 4 temporadas
      if (wcAllowedThisSeason) {
        let c2 = next['C2'];
        if ((!c2 || !c2.teams || c2.teams.length === 0) && (hasWorldCup || latestExpWc > 0)) {
          const autoWc = getAutoFillData('C2', next);
          if (autoWc) {
            c2 = { ...next['C2'], ...autoWc, id: 'C2', name: 'Copa del Mundo', type: 'cup', isWorldCup: true, inactiveForSeason: false };
            next['C2'] = c2;
          }
        }
        if (c2 && c2.teams?.length > 0 && !isCupTournamentFinished(c2) && latestExpWc > 0 && (c2.matchday || 0) < latestExpWc) {
          let guard = 0;
          let wcOverride = userWcMatchOverride;
          while ((c2.matchday || 0) < latestExpWc && !isCupTournamentFinished(c2) && guard++ < 15) {
            if (career?.active && career.compId === 'C2' && !userPendingWc && c2.phase === 'Final' && preWcTeam) {
              const fList = Array.isArray(c2.bracket?.Final) ? c2.bracket.Final : [c2.bracket?.Final].filter(Boolean);
              if (fList.some((m: any) => m && (m.hId === preWcTeam.id || m.aId === preWcTeam.id))) break;
            }
            const prevMd = c2.matchday;
            c2 = simulateSingleCupStage(c2, 'C2', null, wcOverride);
            wcOverride = null;
            if (c2.matchday === prevMd) break;
          }
          if (isCupTournamentFinished(c2)) {
            const resolvedWcWinner = resolveCupFinalWinnerTeam(c2);
            if (resolvedWcWinner) {
              wcWinnerToArchive = resolvedWcWinner;
              finishedWcComp = c2;
            }
          }
          next['C2'] = c2;
        }
      }

      // 2d. Copas Nacionales (NC1..NC8) sincronizadas hasta currentWk sin auto-simular cruces activos del usuario
      NATIONAL_CUP_IDS.forEach((ncId) => {
        const expNc = getLatestExpectedCupMatchdayUpToWeek(ncId, currentWk);
        if (expNc <= 0 && !hasNc && !isNationalCupMatchWeek(currentWk, ncId)) return;
        const cfg = NATIONAL_CUP_CONFIGS[ncId];
        let nc = next[ncId];
        if ((!nc || !nc.teams || nc.teams.length === 0) && next[cfg.leagueId]) {
          nc = buildNationalCupFromLeague(
            next[cfg.leagueId],
            ncId,
            ncId === careerNcId ? (careerTeam?.name || null) : null,
            currentSeasonNum
          );
          if (nc) next[ncId] = nc;
        }
        if (nc && nc.teams?.length > 0 && expNc > 0) {
          const synced = syncNationalCupToWeekSafe({
            cup: nc,
            ncId,
            targetMatchday: expNc,
            simulateStage: (cupState, id, override) => simulateSingleCupStage(cupState, id, null, override),
            userTeamName: ncId === careerNcId && career?.active && !isDetachedFromCurrentClub(career) ? careerTeam?.name : null,
            userTeamId: ncId === careerNcId && career?.active && !isDetachedFromCurrentClub(career) ? career.teamId : null,
            initialUserMatchOverride: ncId === careerNcId ? userNcMatchOverride : null,
            maxSteps: 10
          });
          nc = synced.cup;
          if (isCupTournamentFinished(nc)) {
            const resolvedNcWinner = resolveCupFinalWinnerTeam(nc);
            if (resolvedNcWinner) {
              ncArchiveList.push({ ncId, nc, winner: resolvedNcWinner });
            }
          }
          next[ncId] = nc;
        }
      });

      // 3. Si alcanzamos o superamos la semana 42 (Cierre de Temporada), resolver cualquier liga o copa pendiente con el motor unificado
      if (currentWk >= 42) {
        LEAGUE_IDS.forEach(id => {
          const c = next[id];
          if (!c || leagueSeasonOver(c)) return;
          next[id] = completeLeagueToSeasonEnd(c, id).comp;
        });

        const closedCups = resolvePendingCupsForClosure(next, {
          autoFillEuropeanIfMissing: true,
          resolveWc: true,
          skipWcIfUserInFinal: true
        });
        next = closedCups.comps;
        if (closedCups.clWinner && closedCups.finishedClComp) {
          clWinnerToArchive = closedCups.clWinner;
          finishedClComp = closedCups.finishedClComp;
        }
        if (closedCups.uelWinner && closedCups.finishedUelComp) {
          uelWinnerToArchive = closedCups.uelWinner;
          finishedUelComp = closedCups.finishedUelComp;
        }
        if (closedCups.ueclWinner && closedCups.finishedUeclComp) {
          ueclWinnerToArchive = closedCups.ueclWinner;
          finishedUeclComp = closedCups.finishedUeclComp;
        }
        if (closedCups.wcWinner && closedCups.finishedWcComp) {
          wcWinnerToArchive = closedCups.wcWinner;
          finishedWcComp = closedCups.finishedWcComp;
        }
        (closedCups.finishedNcEntries || []).forEach((entry) => {
          if (!ncArchiveList.some((x) => x.ncId === entry.ncId)) {
            ncArchiveList.push(entry);
          }
        });
      }

      return next;
    })();
    compsRef.current = nextCompsSnapshot;
    setComps(nextCompsSnapshot);

    // Aplicar al mánager las recompensas, estadísticas, postulaciones y ofertas de la semana
    if (matchesCount > 0) {
      const newRepForCheck = clampRep((career.reputation || 10) + totalSimRep);
      const nextSeasonLogForCheck = [...newLogs, ...(career.seasonLog || [])].slice(0, 60);
      const leagueTeamsForCheck = managerUpdatedTeams || (nextCompsSnapshot[career.compId] ? (career.div === 3 ? nextCompsSnapshot[career.compId].teams3 : career.div === 2 ? nextCompsSnapshot[career.compId].teams2 : nextCompsSnapshot[career.compId].teams) || [] : []);
      const playedForCheck = leagueTeamsForCheck.find((t: any) => t.id === career.teamId)?.p ?? (careerMd + 1);
      const totalRoundsForCheck = Math.max(0, ((leagueTeamsForCheck.length || 20) - 1) * 2);
      const leagueNamesForCheck = Object.fromEntries(LEAGUE_IDS.map(id => [id, nextCompsSnapshot[id]?.name]));
      const postWeekClInfo = resolveCupSummaryForTeam(nextCompsSnapshot['C1'], careerTeam?.name, 'C1') || preClInfo;
      const postWeekUelInfo = resolveCupSummaryForTeam(nextCompsSnapshot['C3'], careerTeam?.name, 'C3') || preUelInfo;
      const postWeekUeclInfo = resolveCupSummaryForTeam(nextCompsSnapshot['C4'], careerTeam?.name, 'C4') || preUeclInfo;
      const postWeekNcInfo = (careerNcId && careerTeam?.name && nextCompsSnapshot[careerNcId])
        ? resolveNationalCupMatchForTeam(nextCompsSnapshot[careerNcId], careerTeam.name, career.teamId)
        : preNcInfo;

      const computeWeekMorale = (
        startingMorale: unknown,
        tierValue: number,
        seasonLogBefore: any[],
        pendingTalkValue: any
      ) => {
        let runningMorale = typeof startingMorale === 'number' ? startingMorale : MORALE_DEFAULT;
        let totalDelta = 0;
        let lastReason = '';
        let totalTalkBoardWinBonus = 0;
        const baseStreaks = extractRecentStreakFromSeasonLog(seasonLogBefore || []);
        let runningWinStreak = baseStreaks.streakWinsBefore;
        let runningLossStreak = baseStreaks.streakLossesBefore;
        weekMoraleMatchInputs.forEach((item, idx) => {
          const upd = computePostMatchMoraleUpdate({
            currentMorale: runningMorale,
            tier: tierValue,
            ...item,
            streakWinsBefore: runningWinStreak,
            streakLossesBefore: runningLossStreak,
            pendingTalk: idx === 0 ? pendingTalkValue : null
          });
          totalDelta += upd.delta;
          totalTalkBoardWinBonus += upd.talkBoardWinBonus;
          runningMorale = upd.nextMorale;
          lastReason = upd.reason;
          if (item.result === 'W') {
            runningWinStreak += 1;
            runningLossStreak = 0;
          } else if (item.result === 'L') {
            runningLossStreak += 1;
            runningWinStreak = 0;
          } else {
            runningWinStreak = 0;
            runningLossStreak = 0;
          }
        });
        return { nextMorale: runningMorale, delta: totalDelta, reason: lastReason, talkBoardWinBonus: totalTalkBoardWinBonus };
      };
      const computeWeekFatigue = (startingFatigue: unknown, startingMorale: unknown, prevLastMatchWeek: number | null | undefined) => {
        let runningFatigue = typeof startingFatigue === 'number' ? startingFatigue : FATIGUE_DEFAULT;
        let totalDelta = 0;
        let lastReason = '';
        const preMoraleStatus = getMoraleStatus(startingMorale);
        const inputs = weekFatigueMatchInputs.length > 0
          ? weekFatigueMatchInputs
          : [{ competitionType: 'league' as const, isKnockout: false, wentToPenalties: false }];
        inputs.forEach((item, idx) => {
          const upd = computePostMatchFatigueUpdate({
            currentFatigue: runningFatigue,
            competitionType: item.competitionType,
            isKnockout: item.isKnockout,
            wentToPenalties: item.wentToPenalties,
            isCongestedWeek: idx === 0 ? prevLastMatchWeek === currentWk : true,
            rotationApplied: idx === 0 && weekUsedRotation,
            moraleRecoveryBonus: preMoraleStatus.euphoricSustainedBonus ? 3 : 0,
            crisisFatigueWear: preMoraleStatus.isCrisis ? 4 : 0
          });
          totalDelta += upd.delta;
          runningFatigue = upd.nextFatigue;
          lastReason = upd.reason;
        });
        return { nextFatigue: runningFatigue, delta: totalDelta, reason: lastReason };
      };
      const weekMoralePreview = computeWeekMorale(career.morale ?? MORALE_DEFAULT, career.tier || 1, career.seasonLog || [], career.pendingMoraleTalk || null);

      const midSeasonDismissal = (userPendingLeague && managerUpdatedTeams && leagueMatchFeedback && !isDetachedFromCurrentClub(career))
        ? evaluateMidSeasonDismissal({
            career: {
              ...career,
              pe: Math.max(0, (career.pe || 0) + totalSimPe),
              seasonPeEarned: (career.seasonPeEarned || 0) + Math.max(0, totalSimPe),
              morale: weekMoralePreview.nextMorale
            },
            teams: leagueTeamsForCheck,
            position: leagueMatchFeedback.posAfter,
            reputation: newRepForCheck,
            seasonLog: nextSeasonLogForCheck,
            played: playedForCheck,
            totalRounds: totalRoundsForCheck,
            season: seasonState.season || 1,
            currentWeek: seasonState.currentWeek || 1,
            gameMode,
            comps: nextCompsSnapshot,
            leagueNames: leagueNamesForCheck,
            clInfo: postWeekClInfo,
            uelInfo: postWeekUelInfo,
            ueclInfo: postWeekUeclInfo,
            ncInfo: postWeekNcInfo,
            clQualified: Boolean(postWeekClInfo && !postWeekClInfo.notQualified),
            uelQualified: Boolean(postWeekUelInfo && !postWeekUelInfo.notQualified),
            ueclQualified: Boolean(postWeekUeclInfo && !postWeekUeclInfo.notQualified),
            previousBoardConfidenceScore: prevBoardStateForWeek?.boardConfidence?.score
          })
        : { shouldFire: false };

      if (midSeasonDismissal?.shouldFire && (career.originalTeamStats || careerTeam)) {
        const restored = restoreClubOriginalStatsInComps(nextCompsSnapshot, career.originalTeamStats, careerTeam?.name);
        compsRef.current = restored;
        setComps(restored);
      }

      setCareer(c => {
        if (!c.active) return c;
        const newStats = accumulateCareerStats(c.stats, {
          matches: matchesCount,
          wins: winsCount,
          draws: drawsCount,
          losses: lossesCount,
          gf: goalsForCount,
          ga: goalsAgainstCount
        });

        const currentComp = nextCompsSnapshot[c.compId] || comps[c.compId];
        const currentTeams = managerUpdatedTeams || (currentComp ? (c.div === 3 ? currentComp.teams3 : c.div === 2 ? currentComp.teams2 : currentComp.teams) || [] : []);
        const expPos = expectedPosition(currentTeams, c.teamId);
        const tgtPos = (c.tier || 1) >= 4 ? 1 : (c.tier || 1) === 3 ? 4 : (c.div === 2 || c.div === 3 ? 3 : 10);
        const newRep = clampRep((c.reputation || 10) + totalSimRep);

        const resolvedAppState = resolveCareerApplicationAndOffers(c, {
          currentTeams,
          currentPosition: leagueMatchFeedback?.posAfter,
          reputationOverride: newRep,
          matchdayLabel: careerMd + 1,
          season: seasonState.season || 1,
          currentWeek: seasonState.currentWeek || 1,
          gameMode,
          wcComp: nextCompsSnapshot['C2'] || comps['C2']
        });

        const freshWeekMorale = computeWeekMorale(c.morale ?? MORALE_DEFAULT, c.tier || 1, c.seasonLog || [], c.pendingMoraleTalk || null);
        const freshWeekFatigue = computeWeekFatigue(c.fatigue ?? FATIGUE_DEFAULT, c.morale ?? MORALE_DEFAULT, c.lastMatchWeek);
        const simMatchesCount = [leagueMatchFeedback, clMatchFeedback, uelMatchFeedback, ueclMatchFeedback, ncMatchFeedback, wcMatchFeedback].filter(Boolean).length;
        const isSimultaneous = simMatchesCount >= 2;
        const simFeedback = {
          isSimultaneous,
          matchday: currentWk,
          headline: isSimultaneous ? `Resultados Simultáneos · Semana ${currentWk}` : undefined,
          leagueMatch: leagueMatchFeedback || undefined,
          clMatch: clMatchFeedback || undefined,
          uelMatch: uelMatchFeedback || undefined,
          ueclMatch: ueclMatchFeedback || undefined,
          ncMatch: ncMatchFeedback || undefined,
          wcMatch: wcMatchFeedback || undefined,
          isChampions: !leagueMatchFeedback && Boolean(clMatchFeedback),
          isEuropaLeague: !leagueMatchFeedback && Boolean(uelMatchFeedback),
          isConferenceLeague: !leagueMatchFeedback && !clMatchFeedback && !uelMatchFeedback && Boolean(ueclMatchFeedback),
          isNationalCup: !leagueMatchFeedback && !clMatchFeedback && !uelMatchFeedback && !ueclMatchFeedback && Boolean(ncMatchFeedback),
          isWorldCup: !leagueMatchFeedback && !clMatchFeedback && !uelMatchFeedback && !ueclMatchFeedback && !ncMatchFeedback && Boolean(wcMatchFeedback),
          phaseLabel: clMatchFeedback?.phase || uelMatchFeedback?.phase || ueclMatchFeedback?.phase || ncMatchFeedback?.phase || wcMatchFeedback?.phase,
          posBefore: leagueMatchFeedback ? leagueMatchFeedback.posBefore : undefined,
          posAfter: leagueMatchFeedback ? leagueMatchFeedback.posAfter : undefined,
          expectedPos: expPos,
          targetPos: tgtPos,
          peGained: totalSimPe,
          repGained: Number(totalSimRep.toFixed(2)),
          moraleDelta: freshWeekMorale.delta,
          moraleAfter: freshWeekMorale.nextMorale,
          moraleReason: freshWeekMorale.reason,
          moraleRerollUsed: weekMoraleRerollUsed,
          moraleRerollSavedGoal: weekMoraleRerollSavedGoal,
          fatigueDelta: freshWeekFatigue.delta,
          fatigueAfter: freshWeekFatigue.nextFatigue,
          fatigueReason: freshWeekFatigue.reason,
          rotationUsed: weekUsedRotation,
          rivalName: leagueMatchFeedback ? leagueMatchFeedback.rivalName : (clMatchFeedback ? clMatchFeedback.rivalName : (uelMatchFeedback ? uelMatchFeedback.rivalName : (ueclMatchFeedback ? ueclMatchFeedback.rivalName : (ncMatchFeedback ? ncMatchFeedback.rivalName : wcMatchFeedback?.rivalName)))),
          myGf: leagueMatchFeedback ? leagueMatchFeedback.myGf : (clMatchFeedback ? clMatchFeedback.myGf : (uelMatchFeedback ? uelMatchFeedback.myGf : (ueclMatchFeedback ? ueclMatchFeedback.myGf : (ncMatchFeedback ? ncMatchFeedback.myGf : wcMatchFeedback?.myGf)))),
          myGa: leagueMatchFeedback ? leagueMatchFeedback.myGa : (clMatchFeedback ? clMatchFeedback.myGa : (uelMatchFeedback ? uelMatchFeedback.myGa : (ueclMatchFeedback ? ueclMatchFeedback.myGa : (ncMatchFeedback ? ncMatchFeedback.myGa : wcMatchFeedback?.myGa)))),
          result: leagueMatchFeedback ? leagueMatchFeedback.result : (clMatchFeedback ? clMatchFeedback.result : (uelMatchFeedback ? uelMatchFeedback.result : (ueclMatchFeedback ? ueclMatchFeedback.result : (ncMatchFeedback ? ncMatchFeedback.result : wcMatchFeedback?.result)))),
          summary: isSimultaneous
            ? `Semana ${currentWk} resuelta simultáneamente: ${leagueMatchFeedback ? 'Liga Regular (' + (leagueMatchFeedback.result === 'W' ? 'Victoria' : leagueMatchFeedback.result === 'D' ? 'Empate' : 'Derrota') + ')' : ''} ${clMatchFeedback ? '+ Champions League (' + (clMatchFeedback.result === 'W' ? 'Victoria' : clMatchFeedback.result === 'D' ? 'Empate' : 'Derrota') + ')' : ''} ${uelMatchFeedback ? '+ Europa League (' + (uelMatchFeedback.result === 'W' ? 'Victoria' : uelMatchFeedback.result === 'D' ? 'Empate' : 'Derrota') + ')' : ''} ${ueclMatchFeedback ? '+ Conference League (' + (ueclMatchFeedback.result === 'W' ? 'Victoria' : ueclMatchFeedback.result === 'D' ? 'Empate' : 'Derrota') + ')' : ''} ${ncMatchFeedback ? `+ ${ncMatchFeedback.compName} (` + (ncMatchFeedback.result === 'W' ? 'Victoria' : ncMatchFeedback.result === 'D' ? 'Empate' : 'Derrota') + ')' : ''}.`
            : leagueMatchFeedback
            ? `Jornada de Liga ${careerMd + 1} resuelta: ${leagueMatchFeedback.result === 'W' ? 'Victoria' : leagueMatchFeedback.result === 'D' ? 'Empate' : 'Derrota'} ${leagueMatchFeedback.myGf}-${leagueMatchFeedback.myGa} ante ${leagueMatchFeedback.rivalName}.`
            : clMatchFeedback
            ? `Champions League (${clMatchFeedback.phase}): ${clMatchFeedback.result === 'W' ? 'Victoria' : clMatchFeedback.result === 'D' ? 'Empate' : 'Derrota'} ${clMatchFeedback.myGf}-${clMatchFeedback.myGa} ante ${clMatchFeedback.rivalName}.`
            : uelMatchFeedback
            ? `Europa League (${uelMatchFeedback.phase}): ${uelMatchFeedback.result === 'W' ? 'Victoria' : uelMatchFeedback.result === 'D' ? 'Empate' : 'Derrota'} ${uelMatchFeedback.myGf}-${uelMatchFeedback.myGa} ante ${uelMatchFeedback.rivalName}.`
            : ueclMatchFeedback
            ? `Conference League (${ueclMatchFeedback.phase}): ${ueclMatchFeedback.result === 'W' ? 'Victoria' : ueclMatchFeedback.result === 'D' ? 'Empate' : 'Derrota'} ${ueclMatchFeedback.myGf}-${ueclMatchFeedback.myGa} ante ${ueclMatchFeedback.rivalName}.`
            : ncMatchFeedback
            ? `${ncMatchFeedback.compName} (${ncMatchFeedback.phase}): ${ncMatchFeedback.result === 'W' ? 'Victoria' : ncMatchFeedback.result === 'D' ? 'Empate' : 'Derrota'} ${ncMatchFeedback.myGf}-${ncMatchFeedback.myGa} ante ${ncMatchFeedback.rivalName}.`
            : wcMatchFeedback
            ? `Copa del Mundo (${wcMatchFeedback.phase}): ${wcMatchFeedback.result === 'W' ? 'Victoria' : wcMatchFeedback.result === 'D' ? 'Empate' : 'Derrota'} ${wcMatchFeedback.myGf}-${wcMatchFeedback.myGa} ante ${wcMatchFeedback.rivalName}.`
            : `Semana ${currentWk} simulada con éxito.`
        };

        const isFiredNow = Boolean(midSeasonDismissal?.shouldFire);
        const nextWeekMomentum = freshWeekMorale.talkBoardWinBonus > 0
          ? Math.min(4, (c.boardMoraleMomentum || 0) + freshWeekMorale.talkBoardWinBonus)
          : Math.trunc((c.boardMoraleMomentum || 0) * 0.5);

        const weekDecImmunity = Math.max(0, (c.medicalImmunityWeeks || 0) - 1);
        const clearedWeekInjury = (() => {
          let nextInj = c.activeInjury;
          if (userPendingLeague) nextInj = clearActiveInjuryForScope(nextInj, 'league');
          if (userPendingCl) nextInj = clearActiveInjuryForScope(nextInj, 'C1');
          if (userPendingUel) nextInj = clearActiveInjuryForScope(nextInj, 'C3');
          if (userPendingUecl) nextInj = clearActiveInjuryForScope(nextInj, 'C4');
          if (userPendingNc) nextInj = clearActiveInjuryForScope(nextInj, 'NC');
          if (userPendingWc) nextInj = clearActiveInjuryForScope(nextInj, 'C2');
          return shouldKeepActiveInjury(nextInj, {
            leagueMatchKey,
            clMatchKey,
            uelMatchKey,
            ueclMatchKey,
            ncMatchKey,
            wcMatchKey,
            careerMd
          }) ? nextInj : null;
        })();
        const weekExtremePunishment = resolvePostMatchExtremeFatiguePunishment({
          preMatchFatigue: c.fatigue ?? FATIGUE_DEFAULT,
          rotationApplied: Boolean(weekUsedRotation),
          medicalImmunityWeeks: weekDecImmunity,
          hasExistingInjury: Boolean(clearedWeekInjury),
          isFired: isFiredNow
        });
        const resolvedWeekMorale = isFiredNow
          ? MORALE_DEFAULT
          : Math.max(0, freshWeekMorale.nextMorale - weekExtremePunishment.moralePenalty);
        const resolvedWeekMoraleDelta = freshWeekMorale.delta - weekExtremePunishment.moralePenalty;
        const resolvedWeekMoraleReason = weekExtremePunishment.moralePenalty > 0
          ? `${freshWeekMorale.reason} (-${weekExtremePunishment.moralePenalty}% fatiga extrema)`
          : freshWeekMorale.reason;
        const finalSimFeedback = weekExtremePunishment.triggered
          ? {
              ...simFeedback,
              moraleDelta: resolvedWeekMoraleDelta,
              moraleAfter: resolvedWeekMorale,
              moraleReason: resolvedWeekMoraleReason,
              fatiguePunishmentNotice: weekExtremePunishment.notice
            }
          : simFeedback;

        const nextCareerAfterEvents = attachWeeklyDilemmaIfEligible({
          ...c,
          pe: isFiredNow ? 0 : Math.max(0, (c.pe || 0) + totalSimPe),
          seasonPeEarned: isFiredNow ? 0 : (c.seasonPeEarned || 0) + Math.max(0, totalSimPe),
          reputation: isFiredNow ? midSeasonDismissal.repAfter : newRep,
          fired: isFiredNow ? true : c.fired,
          dismissalBoardConfidence: isFiredNow
            ? (midSeasonDismissal.dismissalModal?.boardConfidenceScore ?? midSeasonDismissal.boardConfidence?.score ?? null)
            : (c.dismissalBoardConfidence ?? null),
          badStreak: isFiredNow ? (c.badStreak || 0) + 1 : c.badStreak,
          medicalImmunityWeeks: weekExtremePunishment.injury ? 3 : weekDecImmunity,
          activeInjury: weekExtremePunishment.injury || clearedWeekInjury,
          ...(() => {
            let nextTrained = markTrainedForMatchKey(c, currentMatchKey, userPendingLeague ? careerMd : c.trainedMatchday);
            if (userPendingLeague && leagueMatchKey) {
              nextTrained = markTrainedForMatchKey({ ...c, ...nextTrained }, leagueMatchKey, careerMd);
            }
            if (userPendingCl && clMatchKey) {
              nextTrained = markTrainedForMatchKey({ ...c, ...nextTrained }, clMatchKey, careerMd);
            }
            if (userPendingUel && uelMatchKey) {
              nextTrained = markTrainedForMatchKey({ ...c, ...nextTrained }, uelMatchKey, careerMd);
            }
            if (userPendingUecl && ueclMatchKey) {
              nextTrained = markTrainedForMatchKey({ ...c, ...nextTrained }, ueclMatchKey, careerMd);
            }
            if (userPendingNc && ncMatchKey) {
              nextTrained = markTrainedForMatchKey({ ...c, ...nextTrained }, ncMatchKey, careerMd);
            }
            if (userPendingWc && wcMatchKey) {
              nextTrained = markTrainedForMatchKey({ ...c, ...nextTrained }, wcMatchKey, careerMd);
            }
            return nextTrained;
          })(),
          baseDist: c.baseDist || (careerTeam ? { att: careerTeam.att, opp: careerTeam.opp, def: careerTeam.def } : c.baseDist),
          tactic: c.baseDist || c.tactic,
          morale: resolvedWeekMorale,
          moraleTalkCooldown: isFiredNow ? 0 : Math.max(0, (c.moraleTalkCooldown || 0) - matchesCount),
          ultimoAlientoCooldown: isFiredNow
            ? 0
            : weekMoraleRerollUsed
            ? getUltimoAlientoCooldown(
                c.tier || 1,
                Math.max(c.baseDist?.att || 1, careerTeam?.att || 1)
                  + Math.max(c.baseDist?.opp || 1, careerTeam?.opp || 1)
                  + Math.max(c.baseDist?.def || 1, careerTeam?.def || 1)
              )
            : Math.max(0, (c.ultimoAlientoCooldown || 0) - matchesCount),
          pendingMoraleTalk: null,
          boardMoraleMomentum: isFiredNow ? 0 : nextWeekMomentum,
          fatigue: isFiredNow ? FATIGUE_DEFAULT : freshWeekFatigue.nextFatigue,
          fatigueRotationActive: isFiredNow ? false : Boolean(c.fatigueRotationActive),
          lastMatchWeek: isFiredNow ? null : currentWk,
          lastFatigueEvent: isFiredNow
            ? null
            : {
                delta: freshWeekFatigue.delta,
                reason: weekExtremePunishment.notice || freshWeekFatigue.reason,
                scoreAfter: freshWeekFatigue.nextFatigue
              },
          lastMoraleEvent: isFiredNow
            ? null
            : {
                delta: resolvedWeekMoraleDelta,
                reason: resolvedWeekMoraleReason,
                source: 'match'
              },
          stats: newStats,
          activeApplication: isFiredNow ? null : resolvedAppState.activeApplication,
          offers: isFiredNow ? midSeasonDismissal.rescueOffers : resolvedAppState.offers,
          applicationHistory: resolvedAppState.applicationHistory,
          pendingAppResolutionModal: isFiredNow ? null : (resolvedAppState.appResolutionModal || c.pendingAppResolutionModal),
          pendingDismissalModal: isFiredNow ? midSeasonDismissal.dismissalModal : c.pendingDismissalModal,
          activeUltimatum: isFiredNow
            ? null
            : (midSeasonDismissal?.nextUltimatum !== undefined ? midSeasonDismissal.nextUltimatum : c.activeUltimatum),
          ultimatumCooldownUntilMatchday: isFiredNow
            ? 0
            : (midSeasonDismissal?.ultimatumCooldownUntilMatchday ?? c.ultimatumCooldownUntilMatchday ?? 0),
          pendingUltimatumModal: isFiredNow
            ? null
            : (midSeasonDismissal?.ultimatumModal || c.pendingUltimatumModal),
          seasonHistory: isFiredNow && midSeasonDismissal.seasonHistoryEntry
            ? [midSeasonDismissal.seasonHistoryEntry, ...(c.seasonHistory || [])]
            : c.seasonHistory,
          lastSimulationFeedback: finalSimFeedback,
          h2h: (() => {
            let nextH2h = c.h2h || {};
            const sNum = seasonState.season || 1;
            const myName = careerTeam?.name || '';
            if (leagueMatchFeedback && myName && leagueMatchFeedback.rivalName) {
              nextH2h = recordH2HMatch(nextH2h, {
                teamName: myName,
                rivalName: leagueMatchFeedback.rivalName,
                myGf: leagueMatchFeedback.myGf,
                myGa: leagueMatchFeedback.myGa,
                isHome: leagueMatchFeedback.isHome,
                season: sNum,
                competition: currentComp?.name || 'Liga',
                phase: `J.${careerMd + 1}`
              });
            }
            if (clMatchFeedback && myName && clMatchFeedback.rivalName) {
              nextH2h = recordH2HMatch(nextH2h, {
                teamName: myName,
                rivalName: clMatchFeedback.rivalName,
                myGf: clMatchFeedback.myGf,
                myGa: clMatchFeedback.myGa,
                isHome: clMatchFeedback.isHome,
                season: sNum,
                competition: 'Champions League',
                phase: clMatchFeedback.phase,
                myPen: clMatchFeedback.penH != null && clMatchFeedback.penA != null ? (clMatchFeedback.isHome ? clMatchFeedback.penH : clMatchFeedback.penA) : null,
                rivalPen: clMatchFeedback.penH != null && clMatchFeedback.penA != null ? (clMatchFeedback.isHome ? clMatchFeedback.penA : clMatchFeedback.penH) : null
              });
            }
            if (uelMatchFeedback && myName && uelMatchFeedback.rivalName) {
              nextH2h = recordH2HMatch(nextH2h, {
                teamName: myName,
                rivalName: uelMatchFeedback.rivalName,
                myGf: uelMatchFeedback.myGf,
                myGa: uelMatchFeedback.myGa,
                isHome: uelMatchFeedback.isHome,
                season: sNum,
                competition: 'Europa League',
                phase: uelMatchFeedback.phase,
                myPen: uelMatchFeedback.penH != null && uelMatchFeedback.penA != null ? (uelMatchFeedback.isHome ? uelMatchFeedback.penH : uelMatchFeedback.penA) : null,
                rivalPen: uelMatchFeedback.penH != null && uelMatchFeedback.penA != null ? (uelMatchFeedback.isHome ? uelMatchFeedback.penA : uelMatchFeedback.penH) : null
              });
            }
            if (ueclMatchFeedback && myName && ueclMatchFeedback.rivalName) {
              nextH2h = recordH2HMatch(nextH2h, {
                teamName: myName,
                rivalName: ueclMatchFeedback.rivalName,
                myGf: ueclMatchFeedback.myGf,
                myGa: ueclMatchFeedback.myGa,
                isHome: ueclMatchFeedback.isHome,
                season: sNum,
                competition: 'Conference League',
                phase: ueclMatchFeedback.phase,
                myPen: ueclMatchFeedback.penH != null && ueclMatchFeedback.penA != null ? (ueclMatchFeedback.isHome ? ueclMatchFeedback.penH : ueclMatchFeedback.penA) : null,
                rivalPen: ueclMatchFeedback.penH != null && ueclMatchFeedback.penA != null ? (ueclMatchFeedback.isHome ? ueclMatchFeedback.penA : ueclMatchFeedback.penH) : null
              });
            }
            if (ncMatchFeedback && myName && ncMatchFeedback.rivalName) {
              nextH2h = recordH2HMatch(nextH2h, {
                teamName: myName,
                rivalName: ncMatchFeedback.rivalName,
                myGf: ncMatchFeedback.myGf,
                myGa: ncMatchFeedback.myGa,
                isHome: ncMatchFeedback.isHome,
                season: sNum,
                competition: ncMatchFeedback.compName || 'Copa Nacional',
                phase: ncMatchFeedback.phase,
                myPen: ncMatchFeedback.penH != null && ncMatchFeedback.penA != null ? (ncMatchFeedback.isHome ? ncMatchFeedback.penH : ncMatchFeedback.penA) : null,
                rivalPen: ncMatchFeedback.penH != null && ncMatchFeedback.penA != null ? (ncMatchFeedback.isHome ? ncMatchFeedback.penA : ncMatchFeedback.penH) : null
              });
            }
            if (wcMatchFeedback && myName && wcMatchFeedback.rivalName) {
              nextH2h = recordH2HMatch(nextH2h, {
                teamName: myName,
                rivalName: wcMatchFeedback.rivalName,
                myGf: wcMatchFeedback.myGf,
                myGa: wcMatchFeedback.myGa,
                isHome: wcMatchFeedback.isHome,
                season: sNum,
                competition: 'Copa del Mundo',
                phase: wcMatchFeedback.phase,
                myPen: wcMatchFeedback.penH != null && wcMatchFeedback.penA != null ? (wcMatchFeedback.isHome ? wcMatchFeedback.penH : wcMatchFeedback.penA) : null,
                rivalPen: wcMatchFeedback.penH != null && wcMatchFeedback.penA != null ? (wcMatchFeedback.isHome ? wcMatchFeedback.penA : wcMatchFeedback.penH) : null
              });
            }
            return nextH2h;
          })(),
          seasonLog: nextSeasonLogForCheck
        }, currentWk, careerTeam?.name || c.teamName || '', false, seasonState?.season || 1);
        return isGeneralInterfaceSim
          ? autoResolveGeneralSimDecisions(nextCareerAfterEvents, currentWk, seasonState?.season || 1)
          : nextCareerAfterEvents;
      });
    } else if (career?.active) {
      setCareer(c => {
        if (!c.active) return c;
        const currentComp = nextCompsSnapshot[c.compId] || comps[c.compId];
        const currentTeams = currentComp ? (c.div === 3 ? currentComp.teams3 : c.div === 2 ? currentComp.teams2 : currentComp.teams) || [] : [];
        const hasPendingAppsOrOffers = Boolean(c.activeApplication || (c.offers && c.offers.length > 0));
        const resolvedAppState = hasPendingAppsOrOffers
          ? resolveCareerApplicationAndOffers(c, {
              currentTeams,
              matchdayLabel: careerMd,
              season: seasonState.season || 1,
              currentWeek: seasonState.currentWeek || 1,
              gameMode,
              wcComp: nextCompsSnapshot['C2'] || comps['C2']
            })
          : null;
        const completed = [...(c.completedOfficeWeeks || [])];
        if (!completed.includes(currentWk)) {
          completed.push(currentWk);
        }
        const idleRecovery = recoverFatigueForIdleWeeks(c.fatigue, 1);
        const nextIdleCareerAfterEvents = attachWeeklyDilemmaIfEligible({
          ...c,
          medicalImmunityWeeks: Math.max(0, (c.medicalImmunityWeeks || 0) - 1),
          fatigue: idleRecovery.nextFatigue,
          ...(idleRecovery.delta !== 0 ? {
            lastFatigueEvent: {
              delta: idleRecovery.delta,
              reason: idleRecovery.reason,
              scoreAfter: idleRecovery.nextFatigue
            }
          } : {}),
          completedOfficeWeeks: completed,
          ...(resolvedAppState ? {
            activeApplication: resolvedAppState.activeApplication,
            offers: resolvedAppState.offers,
            applicationHistory: resolvedAppState.applicationHistory,
            pendingAppResolutionModal: resolvedAppState.appResolutionModal || c.pendingAppResolutionModal
          } : {})
        }, currentWk, careerTeam?.name || c.teamName || '', false, seasonState?.season || 1);
        return isGeneralInterfaceSim
          ? autoResolveGeneralSimDecisions(nextIdleCareerAfterEvents, currentWk, seasonState?.season || 1)
          : nextIdleCareerAfterEvents;
      });
    }

    if (clWinnerToArchive && finishedClComp) {
      archiveCompetition('C1', 1, clWinnerToArchive, finishedClComp, true);
    }
    if (uelWinnerToArchive && finishedUelComp) {
      archiveCompetition('C3', 1, uelWinnerToArchive, finishedUelComp, true);
    }
    if (ueclWinnerToArchive && finishedUeclComp) {
      archiveCompetition('C4', 1, ueclWinnerToArchive, finishedUeclComp, true);
    }
    if (wcWinnerToArchive && finishedWcComp) {
      archiveCompetition('C2', 1, wcWinnerToArchive, finishedWcComp, true);
    }
    ncArchiveList.forEach(({ ncId, nc, winner }) => {
      archiveCompetition(ncId, 1, winner, nc, true);
    });

    const postC2 = nextCompsSnapshot['C2'];
    const waitingUserWcFinalAfterWeek = Boolean(
      career?.active &&
      career.compId === 'C2' &&
      preWcTeam &&
      !isCupTournamentFinished(postC2) &&
      postC2?.phase === 'Final' &&
      (Array.isArray(postC2.bracket?.Final) ? postC2.bracket.Final : [postC2.bracket?.Final].filter(Boolean))
        .some((m: any) => m && (m.hId === preWcTeam.id || m.aId === preWcTeam.id))
    );

    if (currentWk >= 42 && !waitingUserWcFinalAfterWeek) {
      setMilestoneToast(null);
      setSeasonState(s => ({
        ...s,
        currentWeek: 43,
        globalMatchday: 38,
        phase: 'completed'
      }));
      return;
    }

    if (currentWk >= 42 && waitingUserWcFinalAfterWeek) {
      return;
    }

    const postC1AfterWeek = nextCompsSnapshot['C1'];
    const postC3AfterWeek = nextCompsSnapshot['C3'];
    const postNcAfterWeek = careerNcId ? nextCompsSnapshot[careerNcId] : null;
    const postClPending = Boolean(
      career?.active &&
      !isDetachedFromCurrentClub(career) &&
      isUserAliveInCupComp(postC1AfterWeek, careerTeam?.name, career.teamId) &&
      ((postC1AfterWeek?.matchday || 0) < latestExpCl)
    );
    const postUelPending = Boolean(
      career?.active &&
      !isDetachedFromCurrentClub(career) &&
      isUserAliveInCupComp(postC3AfterWeek, careerTeam?.name, career.teamId) &&
      ((postC3AfterWeek?.phase || 'Dieciseisavos') === 'Dieciseisavos' || !postC1AfterWeek || postC1AfterWeek.phase !== 'groups' || (postC1AfterWeek.matchday || 0) >= 6) &&
      ((postC3AfterWeek?.matchday || 0) < latestExpUel)
    );
    const postNcPending = isUserPendingNationalCupInWeek({
      ncComp: postNcAfterWeek,
      ncId: careerNcId,
      currentWeek: currentWk,
      careerActive: Boolean(career?.active),
      detached: isDetachedFromCurrentClub(career),
      teamName: careerTeam?.name,
      teamId: career.teamId
    });
    if (postClPending || postUelPending || postNcPending) {
      return;
    }

    // 4. Incrementar la semana de la temporada y la jornada global en bloque (sin saltar Semana 41 UCL Final ni Semana 39 UEL Final)
    const nextWk = Math.min(43, currentWk + 1);
    const nextGlobalMd = getLeagueMatchdayForWeek(nextWk) || (expLeagueMd ? Math.min(38, expLeagueMd + 1) : Math.min(38, globalMatchday));
    setSeasonState(s => ({
      ...s,
      currentWeek: nextWk,
      globalMatchday: nextGlobalMd
    }));
    notifyWeekEntry(nextWk);
  };

  const simulateUntilNextMatch = () => {
    const currentWk = seasonState.currentWeek || 1;
    const currentSeasonNum = seasonState.season || 1;
    const wcAllowedThisSeason = gameMode === 'worldcup' || isWorldCupSeason(currentSeasonNum);
    const isCareerAliveInC1 = Boolean(career?.active && !isDetachedFromCurrentClub(career) && careerClInfo?.alive && !careerClInfo?.champion && !comps['C1']?.showWinner && comps['C1']?.phase !== 'Terminado');
    const isCareerAliveInC3 = Boolean(career?.active && !isDetachedFromCurrentClub(career) && careerUelInfo?.alive && !careerUelInfo?.champion && !comps['C3']?.showWinner && comps['C3']?.phase !== 'Terminado');
    const isCareerAliveInC4 = Boolean(career?.active && !isDetachedFromCurrentClub(career) && careerUeclInfo?.alive && !careerUeclInfo?.champion && !comps['C4']?.showWinner && comps['C4']?.phase !== 'Terminado');
    const hasWcActive = Boolean(wcAllowedThisSeason && comps?.['C2']?.teams?.length && !comps['C2']?.inactiveForSeason && !comps['C2']?.showWinner && comps['C2']?.phase !== 'Terminado');

    const targetWk = findNextPlayableWeek(currentWk, {
      careerActive: Boolean(career?.active && !isDetachedFromCurrentClub(career)),
      careerDivisionFinished: Boolean(careerDivisionFinished),
      careerPlaysCl: isCareerAliveInC1,
      careerPlaysUel: isCareerAliveInC3,
      careerPlaysUecl: isCareerAliveInC4,
      careerPlaysNc: isCareerAliveInNc,
      careerNcId,
      careerPlaysWc: isCareerAliveInC2,
      hasWorldCupActive: hasWcActive,
      seasonNumber: currentSeasonNum
    });

    if (targetWk && targetWk > currentWk) {
      // Comprobar si todas las semanas intermedias son de trámite/hito (sin partidos jugables)
      let allIntermediateIdle = true;
      for (let wk = currentWk; wk < targetWk; wk++) {
        const sem = getSemanaCalendario(wk, currentSeasonNum);
        if (sem?.fixtures?.some(f => f.esPartido && (f.competicion !== 'MUNDIAL' || hasWcActive))) {
          allIntermediateIdle = false;
          break;
        }
      }

      if (allIntermediateIdle) {
        const skippedWeeks = targetWk - currentWk;
        if (career?.active) {
          setCareer(c => {
            if (!c.active) return c;
            let nextState = { ...c };
            const currentComp = comps[c.compId];
            const currentTeams = currentComp ? (c.div === 3 ? currentComp.teams3 : c.div === 2 ? currentComp.teams2 : currentComp.teams) || [] : [];
            const completed = [...(c.completedOfficeWeeks || [])];
            for (let wk = currentWk; wk < targetWk; wk++) {
              if (!completed.includes(wk)) completed.push(wk);
              const resolved = resolveCareerApplicationAndOffers(nextState, {
                currentTeams,
                matchdayLabel: careerMd,
                season: currentSeasonNum,
                currentWeek: wk,
                gameMode,
                wcComp: compsRef.current['C2'] || comps['C2']
              });
              nextState = {
                ...nextState,
                activeApplication: resolved.activeApplication,
                offers: resolved.offers,
                applicationHistory: resolved.applicationHistory,
                pendingAppResolutionModal: resolved.appResolutionModal || nextState.pendingAppResolutionModal
              };
            }
            const idleRecovery = recoverFatigueForIdleWeeks(nextState.fatigue, skippedWeeks);
            const skippedCareerState = {
              ...nextState,
              medicalImmunityWeeks: Math.max(0, (nextState.medicalImmunityWeeks || 0) - skippedWeeks),
              fatigue: idleRecovery.nextFatigue,
              ...(idleRecovery.delta !== 0 ? {
                lastFatigueEvent: {
                  delta: idleRecovery.delta,
                  reason: idleRecovery.reason,
                  scoreAfter: idleRecovery.nextFatigue
                }
              } : {}),
              completedOfficeWeeks: completed
            };
            return view !== 'career'
              ? autoResolveGeneralSimDecisions(skippedCareerState, targetWk, currentSeasonNum)
              : skippedCareerState;
          });
        }
        const targetSem = getSemanaCalendario(targetWk, currentSeasonNum);
        const targetMarketNotice = getTransferMarketNotice(targetWk);
        if (targetMarketNotice) {
          setMilestoneToast({
            title: targetMarketNotice.title,
            desc: targetMarketNotice.desc,
            week: targetWk,
            isMarket: true
          });
        } else {
          setMilestoneToast({
            title: `Avance rápido (${skippedWeeks} sem.) · Semana ${targetWk}`,
            desc: targetSem?.fixtures?.find(f => f.esPartido)?.title || 'Tu próximo partido está listo para disputarse.',
            week: targetWk,
            isMarket: false
          });
        }
        setSeasonState(s => ({
          ...s,
          currentWeek: targetWk,
          globalMatchday: getLeagueMatchdayForWeek(targetWk) || s.globalMatchday
        }));
        return;
      }
    }

    if (
      !targetWk &&
      career?.active &&
      careerDivisionFinished &&
      !isCareerAliveInC1 &&
      !isCareerAliveInC3 &&
      !isCareerAliveInC4 &&
      !isCareerAliveInNc &&
      !hasWcActive &&
      currentWk < 43
    ) {
      // El club ya terminó toda competición doméstica y europea esta temporada:
      // cerramos el resto de torneos del curso usando el motor compartido para habilitar la Temporada N+1.
      const nextComps: Record<string, any> = { ...(compsRef.current || comps) };
      LEAGUE_IDS.forEach(id => {
        const comp = nextComps[id];
        if (!comp || comp.type !== 'league' || leagueSeasonOver(comp)) return;
        nextComps[id] = completeLeagueToSeasonEnd(comp, id).comp;
      });

      const closedCups = resolvePendingCupsForClosure(nextComps, {
        autoFillEuropeanIfMissing: true,
        resolveWc: wcAllowedThisSeason,
        skipWcIfUserInFinal: false
      });
      compsRef.current = closedCups.comps;
      setComps(closedCups.comps);

      if (closedCups.clWinner && closedCups.finishedClComp) {
        archiveCompetition('C1', 1, closedCups.clWinner, closedCups.finishedClComp, true);
      }
      if (closedCups.uelWinner && closedCups.finishedUelComp) {
        archiveCompetition('C3', 1, closedCups.uelWinner, closedCups.finishedUelComp, true);
      }
      if (closedCups.ueclWinner && closedCups.finishedUeclComp) {
        archiveCompetition('C4', 1, closedCups.ueclWinner, closedCups.finishedUeclComp, true);
      }
      if (closedCups.wcWinner && closedCups.finishedWcComp) {
        archiveCompetition('C2', 1, closedCups.wcWinner, closedCups.finishedWcComp, true);
      }
      (closedCups.finishedNcEntries || []).forEach(({ ncId, nc, winner }) => {
        archiveCompetition(ncId, 1, winner, nc, true);
      });
      setMilestoneToast(null);
      setSeasonState(s => ({
        ...s,
        currentWeek: 43,
        globalMatchday: 38,
        phase: 'completed'
      }));
      return;
    }

    simulateSeasonWeek();
  };

  // Simula sincronizadamente las ligas europeas pendientes y las copas sin usuario vivo hasta el hito correspondiente
  // (deteniéndose si el club del usuario tiene ronda europea previa, o llegando a Sem. 41 lista para la Gran Final UCL)
  const simulateAllRemainingLeagues = () => {
    const currentWk = seasonState.currentWeek || 1;
    const currentSeasonNum = seasonState.season || 1;
    const wcAllowedThisSeason = gameMode === 'worldcup' || isWorldCupSeason(currentSeasonNum);
    const baseComps = compsRef.current || comps;
    const next: Record<string, any> = { ...baseComps };
    let changed = false;

    // Pre-construir Copas Nacionales faltantes antes de calcular el plan de parada del usuario
    NATIONAL_CUP_IDS.forEach((ncId) => {
      const cfg = NATIONAL_CUP_CONFIGS[ncId];
      if ((!next[ncId] || !next[ncId].teams || next[ncId].teams.length === 0) && next[cfg.leagueId]) {
        const built = buildNationalCupFromLeague(
          next[cfg.leagueId],
          ncId,
          ncId === careerNcId ? (careerTeam?.name || null) : null,
          currentSeasonNum
        );
        if (built) {
          next[ncId] = built;
          changed = true;
        }
      }
    });

    const preC1Summary = resolveCupSummaryForTeam(next['C1'], careerTeam?.name, 'C1');
    const preC3Summary = resolveCupSummaryForTeam(next['C3'], careerTeam?.name, 'C3');
    const preC4Summary = resolveCupSummaryForTeam(next['C4'], careerTeam?.name, 'C4');
    const preNcSummary = (careerNcId && careerTeam?.name && next[careerNcId])
      ? resolveNationalCupMatchForTeam(next[careerNcId], careerTeam.name, career.teamId)
      : null;
    const careerAliveC1 = Boolean(career?.active && !isDetachedFromCurrentClub(career) && preC1Summary?.alive && !preC1Summary?.champion && !isCupTournamentFinished(next['C1']));
    const careerAliveC3 = Boolean(career?.active && !isDetachedFromCurrentClub(career) && preC3Summary?.alive && !preC3Summary?.champion && !isCupTournamentFinished(next['C3']));
    const careerAliveC4 = Boolean(career?.active && !isDetachedFromCurrentClub(career) && preC4Summary?.alive && !preC4Summary?.champion && !isCupTournamentFinished(next['C4']));
    const careerAliveNc = Boolean(career?.active && !isDetachedFromCurrentClub(career) && careerNcId && preNcSummary?.alive && !preNcSummary?.champion && !isCupTournamentFinished(next[careerNcId]));
    const careerAliveC2 = Boolean(career?.active && !isDetachedFromCurrentClub(career) && career.compId === 'C2' && careerWcInfo?.alive && !careerWcInfo?.champion && !isCupTournamentFinished(next['C2']));

    const plan = computePostRemainingLeaguesPlan({
      currentWeek: currentWk,
      comps: next,
      careerActive: Boolean(career?.active && !isDetachedFromCurrentClub(career)),
      careerPlaysCl: careerAliveC1,
      careerPlaysUel: careerAliveC3,
      careerPlaysUecl: careerAliveC4,
      careerPlaysNc: careerAliveNc,
      careerNcId: careerNcId || undefined,
      careerPlaysWc: careerAliveC2
    });

    let clWinnerToArchive: any = null;
    let finishedClComp: any = null;
    let uelWinnerToArchive: any = null;
    let finishedUelComp: any = null;
    let ueclWinnerToArchive: any = null;
    let finishedUeclComp: any = null;
    let wcWinnerToArchive: any = null;
    let finishedWcComp: any = null;
    const ncWinnersToArchive: Array<{ ncId: string; nc: any; winner: any }> = [];

    LEAGUE_IDS.forEach(compId => {
      const comp = next[compId];
      if (!comp || comp.type !== 'league') return;
      const { comp: updatedComp, touched } = completeLeagueToSeasonEnd(comp, compId, {
        targetMatchday: plan.targetLeagueMatchday
      });
      if (touched) {
        next[compId] = updatedComp;
        changed = true;
      }
    });

    const ceilingExpCl = getLatestExpectedCupMatchdayUpToWeek('C1', plan.targetCupWeekCeiling);
    const ceilingExpUel = getLatestExpectedCupMatchdayUpToWeek('C3', plan.targetCupWeekCeiling);
    const ceilingExpUecl = getLatestExpectedCupMatchdayUpToWeek('C4', plan.targetCupWeekCeiling);
    const ceilingExpWc = wcAllowedThisSeason ? getLatestExpectedCupMatchdayUpToWeek('C2', plan.targetCupWeekCeiling) : 0;

    let c1 = next['C1'];
    if (ceilingExpCl > 0 && (!c1 || !c1.teams || c1.teams.length === 0)) {
      const autoData = getAutoFillData('C1', next);
      if (autoData) {
        c1 = { ...next['C1'], ...autoData, id: 'C1', name: 'Champions League', type: 'cup' };
        next['C1'] = c1;
        changed = true;
      }
    }
    if (!careerAliveC1 && c1 && c1.teams && c1.teams.length > 0 && !isCupTournamentFinished(c1) && (c1.matchday || 0) < ceilingExpCl) {
      let guard = 0;
      while ((c1.matchday || 0) < ceilingExpCl && !isCupTournamentFinished(c1) && guard++ < 20) {
        if (career?.active && !isDetachedFromCurrentClub(career) && isUserAliveInCupComp(c1, careerTeam?.name, career.teamId)) break;
        const prevMd = c1.matchday;
        c1 = simulateSingleCupStage(c1, 'C1');
        if (c1.matchday === prevMd) break;
        changed = true;
      }
      if (isCupTournamentFinished(c1)) {
        const resolvedClWinner = resolveCupFinalWinnerTeam(c1);
        if (resolvedClWinner) {
          clWinnerToArchive = resolvedClWinner;
          finishedClComp = c1;
        }
      }
      next['C1'] = c1;
    }

    let c3 = next['C3'];
    if (ceilingExpUel > 0 && (!c3 || !c3.teams || c3.teams.length === 0)) {
      const autoData = getAutoFillData('C3', next);
      if (autoData) {
        c3 = { ...next['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' };
        next['C3'] = c3;
        changed = true;
      }
    }
    const isClDone = !c1 || c1.phase !== 'groups' || (c1.matchday || 0) >= 6;
    const isC3Swiss = isSwissCustomComp(c3);
    if (!isC3Swiss && isClDone && c1 && Array.isArray(c1.groups) && c3) {
      c3 = syncChampionsRepescadosToUEL(c1, c3);
      next['C3'] = c3;
      changed = true;
    }
    const canSimUel = isC3Swiss || !c3 || c3.phase === 'Dieciseisavos' || isClDone;
    if (!careerAliveC3 && canSimUel && c3 && c3.teams && c3.teams.length > 0 && !isCupTournamentFinished(c3) && (c3.matchday || 0) < ceilingExpUel) {
      let guard = 0;
      while ((c3.matchday || 0) < ceilingExpUel && !isCupTournamentFinished(c3) && guard++ < 20) {
        if (career?.active && !isDetachedFromCurrentClub(career) && isUserAliveInCupComp(c3, careerTeam?.name, career.teamId)) break;
        const prevMd = c3.matchday;
        c3 = simulateSingleCupStage(c3, 'C3', c1);
        if (c3.matchday === prevMd) break;
        changed = true;
      }
      if (isCupTournamentFinished(c3)) {
        const resolvedUelWinner = resolveCupFinalWinnerTeam(c3);
        if (resolvedUelWinner) {
          uelWinnerToArchive = resolvedUelWinner;
          finishedUelComp = c3;
        }
      }
      next['C3'] = c3;
    }

    let c4 = next['C4'];
    if (ceilingExpUecl > 0 && (!c4 || !c4.teams || c4.teams.length === 0)) {
      const autoData = getAutoFillData('C4', next);
      if (autoData) {
        c4 = { ...next['C4'], ...autoData, id: 'C4', name: 'UEFA Conference League', type: 'cup' };
        next['C4'] = c4;
        changed = true;
      }
    }
    if (!careerAliveC4 && c4 && c4.teams && c4.teams.length > 0 && !isCupTournamentFinished(c4) && (c4.matchday || 0) < ceilingExpUecl) {
      let guard = 0;
      while ((c4.matchday || 0) < ceilingExpUecl && !isCupTournamentFinished(c4) && guard++ < 20) {
        if (career?.active && !isDetachedFromCurrentClub(career) && isUserAliveInCupComp(c4, careerTeam?.name, career.teamId)) break;
        const prevMd = c4.matchday;
        c4 = simulateSingleCupStage(c4, 'C4');
        if (c4.matchday === prevMd) break;
        changed = true;
      }
      if (isCupTournamentFinished(c4)) {
        const resolvedUeclWinner = resolveCupFinalWinnerTeam(c4);
        if (resolvedUeclWinner) {
          ueclWinnerToArchive = resolvedUeclWinner;
          finishedUeclComp = c4;
        }
      }
      next['C4'] = c4;
    }

    NATIONAL_CUP_IDS.forEach((ncId) => {
      const ceilingExpNc = getLatestExpectedCupMatchdayUpToWeek(ncId, plan.targetCupWeekCeiling);
      const cfg = NATIONAL_CUP_CONFIGS[ncId];
      let nc = next[ncId];
      if (ceilingExpNc > 0 && (!nc || !nc.teams || nc.teams.length === 0) && next[cfg.leagueId]) {
        nc = buildNationalCupFromLeague(
          next[cfg.leagueId],
          ncId,
          ncId === careerNcId ? (careerTeam?.name || null) : null,
          currentSeasonNum
        );
        if (nc) {
          next[ncId] = nc;
          changed = true;
        }
      }
      if (nc && nc.teams && nc.teams.length > 0 && ceilingExpNc > 0) {
        const synced = syncNationalCupToWeekSafe({
          cup: nc,
          ncId,
          targetMatchday: ceilingExpNc,
          simulateStage: (cupState, id, override) => simulateSingleCupStage(cupState, id, null, override),
          userTeamName: ncId === careerNcId && career?.active && !isDetachedFromCurrentClub(career) ? careerTeam?.name : null,
          userTeamId: ncId === careerNcId && career?.active && !isDetachedFromCurrentClub(career) ? career.teamId : null,
          maxSteps: 10
        });
        if (synced.changed) {
          nc = synced.cup;
          changed = true;
          if (isCupTournamentFinished(nc)) {
            const resolvedNcWinner = resolveCupFinalWinnerTeam(nc);
            if (resolvedNcWinner) {
              ncWinnersToArchive.push({ ncId, nc, winner: resolvedNcWinner });
            }
          }
          next[ncId] = nc;
        }
      }
    });

    let c2 = next['C2'];
    if (wcAllowedThisSeason && ceilingExpWc > 0 && (!c2 || !c2.teams || c2.teams.length === 0)) {
      const autoWc = getAutoFillData('C2', next);
      if (autoWc) {
        c2 = { ...next['C2'], ...autoWc, id: 'C2', name: 'Copa del Mundo', type: 'cup', isWorldCup: true, inactiveForSeason: false };
        next['C2'] = c2;
        changed = true;
      }
    }
    if (wcAllowedThisSeason && !careerAliveC2 && c2 && c2.teams && c2.teams.length > 0 && !c2.inactiveForSeason && !isCupTournamentFinished(c2) && (c2.matchday || 0) < ceilingExpWc) {
      let guard = 0;
      while ((c2.matchday || 0) < ceilingExpWc && !isCupTournamentFinished(c2) && guard++ < 15) {
        const prevMd = c2.matchday;
        c2 = simulateSingleCupStage(c2, 'C2');
        if (c2.matchday === prevMd) break;
        changed = true;
      }
      if (isCupTournamentFinished(c2)) {
        const resolvedWcWinner = resolveCupFinalWinnerTeam(c2);
        if (resolvedWcWinner) {
          wcWinnerToArchive = resolvedWcWinner;
          finishedWcComp = c2;
        }
      }
      next['C2'] = c2;
    }

    if (changed) {
      compsRef.current = next;
      setComps(next);
    }

    if (clWinnerToArchive && finishedClComp) {
      archiveCompetition('C1', 1, clWinnerToArchive, finishedClComp, true);
    }
    if (uelWinnerToArchive && finishedUelComp) {
      archiveCompetition('C3', 1, uelWinnerToArchive, finishedUelComp, true);
    }
    if (ueclWinnerToArchive && finishedUeclComp) {
      archiveCompetition('C4', 1, ueclWinnerToArchive, finishedUeclComp, true);
    }
    if (wcWinnerToArchive && finishedWcComp) {
      archiveCompetition('C2', 1, wcWinnerToArchive, finishedWcComp, true);
    }
    ncWinnersToArchive.forEach(({ ncId, nc, winner }) => {
      archiveCompetition(ncId, 1, winner, nc, true);
    });

    if (plan.nextCurrentWeek >= 43) {
      setMilestoneToast(null);
      setSeasonState(s => ({
        ...s,
        currentWeek: 43,
        globalMatchday: 38,
        phase: 'completed'
      }));
      return;
    }

    setSeasonState(s => ({
      ...s,
      currentWeek: plan.nextCurrentWeek,
      globalMatchday: plan.nextGlobalMatchday
    }));
    notifyWeekEntry(plan.nextCurrentWeek);
  };

  // Avanza directamente desde el modo carrera de selección hasta el próximo compromiso del Mundial
  const advanceToNextWcMatch = () => {
    const currentWk = seasonState.currentWeek || 1;
    const c2 = comps['C2'];
    if (career?.compId === 'C2' && careerWcMatchResolution?.awaitingFinal && c2?.phase === 'TercerPuesto') {
      setComps(prev => {
        const curC2 = prev['C2'];
        if (!curC2 || curC2.phase !== 'TercerPuesto') return prev;
        return { ...prev, C2: simulateSingleCupStage(curC2, 'C2') };
      });
      return;
    }
    if (currentWk >= 41) {
      simulateSeasonWeek();
      return;
    }
    simulateAllRemainingLeagues();
  };

  /* ===================== CHAMPIONS EN MODO CARRERA =====================
   * No hay una Champions aparte: el club de la carrera juega LA MISMA Champions
   * League de la temporada global ('C1'). Aquí sólo se lee ese torneo y se
   * manda al técnico a jugarla con el motor de dados de siempre.
   */
  const clComp = comps['C1'];
  // Siempre resolver el equipo en Champions según el club que actualmente entrena el mánager
  const careerClTeam = useMemo(() => {
    if (!careerTeam?.name || !clComp?.teams?.length) return null;
    return clComp.teams.find((t: any) => t.name === careerTeam.name) || null;
  }, [clComp?.teams, careerTeam?.name]);

  const careerClWinnerId = useMemo(() => {
    const final = clComp?.bracket?.Final?.[0] || clComp?.bracket?.Final;
    return resolveKnockoutMatchWinnerId(final, false);
  }, [clComp]);

  const careerClAlive = useMemo(() => {
    if (!careerClTeam || !clComp) return false;
    if (clComp.phase === 'groups' || clComp.phase === 'swiss') return true;
    if (clComp.phase === 'Terminado') return careerClWinnerId === careerClTeam.id;
    const matches = Array.isArray(clComp.bracket?.[clComp.phase])
      ? clComp.bracket[clComp.phase]
      : [clComp.bracket?.[clComp.phase]].filter(Boolean);
    return matches.some(m => m.hId === careerClTeam.id || m.aId === careerClTeam.id);
  }, [clComp, careerClTeam, careerClWinnerId]);

  const careerClInfo = useMemo(() => {
    if (!careerClTeam) return null;
    const summary = resolveCupSummaryForTeam(clComp, careerTeam?.name, 'C1');
    const champion = summary?.champion ?? (careerClWinnerId === careerClTeam.id);
    const alive = summary?.alive ?? careerClAlive;
    const eliminated = summary?.eliminated ?? (!alive && !champion);
    const phase = summary?.phase || clComp?.phase || (isSwissCustomComp(clComp) ? 'swiss' : 'groups');
    const phaseLabel = summary?.phaseLabel || (phase === 'swiss' ? 'Fase de Liga' : clPhaseLabel(phase));
    const runnerUp = summary?.runnerUp ?? Boolean(eliminated && phase === 'Final');
    const group = clComp?.groups?.find(g => g.teamIds?.includes(careerClTeam.id));
    const clMatchInfo = (() => {
      if (!clComp || !alive || clComp.phase === 'Terminado') return { rival: null, isHome: undefined as boolean | undefined };
      if (clComp.phase === 'swiss') {
        const swissRounds = Array.isArray(clComp.swissSchedule) ? clComp.swissSchedule : [];
        const matchday = clComp.matchday || 0;
        const currentRound = swissRounds[matchday] || [];
        const match = currentRound.find((m: any) => m && (m.homeId === careerClTeam.id || m.awayId === careerClTeam.id));
        if (!match) return { rival: null, isHome: undefined as boolean | undefined };
        const isHome = match.homeId === careerClTeam.id;
        const rivalId = isHome ? match.awayId : match.homeId;
        return { rival: clComp.teams.find((t: any) => t.id === rivalId) || null, isHome };
      }
      if (clComp.phase === 'groups') {
        if (!group) return { rival: null, isHome: undefined as boolean | undefined };
        const groupTeams = (clComp.teams || []).filter((t: any) => group.teamIds?.includes(t.id));
        const rounds = generateLeagueSchedule(groupTeams, true);
        const matchday = clComp.matchday || 0;
        const currentRound = rounds[matchday % 6] || [];
        const match = currentRound.find((m: any) => m && (m.homeId === careerClTeam.id || m.awayId === careerClTeam.id));
        if (!match) return { rival: null, isHome: undefined as boolean | undefined };
        const isHome = match.homeId === careerClTeam.id;
        const rivalId = isHome ? match.awayId : match.homeId;
        return { rival: clComp.teams.find((t: any) => t.id === rivalId) || null, isHome };
      }
      const matches = Array.isArray(clComp.bracket?.[clComp.phase])
        ? clComp.bracket[clComp.phase]
        : [clComp.bracket?.[clComp.phase]].filter(Boolean);
      const m = matches.find((x: any) => x && (x.hId === careerClTeam.id || x.aId === careerClTeam.id));
      if (!m) return { rival: null, isHome: undefined as boolean | undefined };
      const isVuelta = (clComp.matchday || 0) % 2 !== 0 && clComp.phase !== 'Final';
      const homeId = isVuelta ? m.aId : m.hId;
      const isHome = homeId === careerClTeam.id;
      const rivalId = m.hId === careerClTeam.id ? m.aId : m.hId;
      return { rival: clComp.teams.find((t: any) => t.id === rivalId) || null, isHome };
    })();

    return {
      season: seasonState.season || 1,
      phase,
      phaseLabel,
      alive,
      champion,
      eliminated,
      runnerUp,
      groupName: group?.name || null,
      rivalName: clMatchInfo.rival?.name || null,
      rivalTeam: clMatchInfo.rival || null,
      pts: careerClTeam.pts, p: careerClTeam.p, gf: careerClTeam.gf, ga: careerClTeam.ga,
      isGlobalPhase: seasonState.phase === 'champions',
      isHome: clMatchInfo.isHome,
      notQualified: false
    };
  }, [clComp, careerClTeam, careerTeam?.name, careerClAlive, careerClWinnerId, seasonState.phase, seasonState.season]);

  const uelComp = comps['C3'];
  // Siempre resolver el equipo en Europa League según el club que actualmente entrena el mánager
  const careerUelTeam = useMemo(() => {
    if (!uelComp?.teams?.length || !careerTeam?.name) return null;
    return uelComp.teams.find((t: any) => t.name === careerTeam.name) || null;
  }, [uelComp?.teams, careerTeam?.name]);

  const careerUelWinnerId = useMemo(() => {
    if (!uelComp) return null;
    const final = uelComp.bracket?.Final?.[0] || uelComp.bracket?.Final;
    return resolveKnockoutMatchWinnerId(final, false);
  }, [uelComp]);

  const careerUelAlive = useMemo(() => {
    if (!careerUelTeam || !uelComp) return false;
    if (uelComp.phase === 'Terminado' || uelComp.showWinner) return careerUelWinnerId === careerUelTeam.id;
    const phase = uelComp.phase || 'swiss';
    if (phase === 'swiss') return true;
    const matches = Array.isArray(uelComp.bracket?.[phase])
      ? uelComp.bracket[phase]
      : [uelComp.bracket?.[phase]].filter(Boolean);
    return matches.some((m: any) => m && (m.hId === careerUelTeam.id || m.aId === careerUelTeam.id));
  }, [uelComp, careerUelTeam, careerUelWinnerId]);

  const careerUelInfo = useMemo(() => {
    const summary = resolveCupSummaryForTeam(uelComp, careerTeam?.name, 'C3');
    if (!careerUelTeam) {
      return {
        season: seasonState.season || 1,
        alive: false,
        notQualified: true,
        phase: summary?.phase || uelComp?.phase || 'swiss',
        phaseLabel: summary?.phaseLabel || uelPhaseLabel(uelComp?.phase || 'swiss'),
        champion: false,
        eliminated: false,
        runnerUp: false,
        rivalName: null,
        rivalTeam: null
      };
    }
    const champion = summary?.champion ?? (careerUelWinnerId === careerUelTeam.id);
    const alive = summary?.alive ?? careerUelAlive;
    const eliminated = summary?.eliminated ?? (!alive && !champion);
    const phase = summary?.phase || uelComp?.phase || 'swiss';
    const phaseLabel = summary?.phaseLabel || uelPhaseLabel(phase);
    const runnerUp = summary?.runnerUp ?? Boolean(eliminated && phase === 'Final');
    const uelMatchInfo = (() => {
      if (!uelComp || !alive || uelComp.phase === 'Terminado') return { rival: null, isHome: undefined as boolean | undefined };
      const globalPhase = uelComp.phase || 'swiss';
      if (globalPhase === 'swiss') {
        const round = Array.isArray(uelComp.swissSchedule?.[uelComp.matchday || 0]) ? uelComp.swissSchedule[uelComp.matchday || 0] : [];
        const sm = round.find((x: any) => x && (String(x.homeId) === String(careerUelTeam.id) || String(x.awayId) === String(careerUelTeam.id)));
        if (!sm) return { rival: null, isHome: undefined as boolean | undefined };
        const isHome = String(sm.homeId) === String(careerUelTeam.id);
        const rivalId = isHome ? sm.awayId : sm.homeId;
        return { rival: uelComp.teams.find((t: any) => String(t.id) === String(rivalId)) || null, isHome };
      }
      const matches = Array.isArray(uelComp.bracket?.[globalPhase])
        ? uelComp.bracket[globalPhase]
        : [uelComp.bracket?.[globalPhase]].filter(Boolean);
      const m = matches.find((x: any) => x && (x.hId === careerUelTeam.id || x.aId === careerUelTeam.id));
      if (!m) return { rival: null, isHome: undefined as boolean | undefined };
      const isVuelta = (uelComp.matchday || 0) % 2 !== 0 && globalPhase !== 'Final';
      const homeId = isVuelta ? m.aId : m.hId;
      const isHome = homeId === careerUelTeam.id;
      const rivalId = m.hId === careerUelTeam.id ? m.aId : m.hId;
      return { rival: uelComp.teams.find((t: any) => t.id === rivalId) || null, isHome };
    })();
    return {
      season: seasonState.season || 1,
      phase,
      phaseLabel,
      alive,
      champion,
      eliminated,
      runnerUp,
      rivalName: uelMatchInfo.rival?.name || null,
      rivalTeam: uelMatchInfo.rival || null,
      notQualified: false,
      isHome: uelMatchInfo.isHome
    };
  }, [uelComp, careerUelTeam, careerTeam?.name, careerUelAlive, careerUelWinnerId, seasonState.season]);

  const ueclComp = comps['C4'];
  // Siempre resolver el equipo en Conference League según el club que actualmente entrena el mánager
  const careerUeclTeam = useMemo(() => {
    if (!ueclComp?.teams?.length || !careerTeam?.name) return null;
    return ueclComp.teams.find((t: any) => t.name === careerTeam.name) || null;
  }, [ueclComp?.teams, careerTeam?.name]);

  const careerUeclWinnerId = useMemo(() => {
    if (!ueclComp) return null;
    const final = ueclComp.bracket?.Final?.[0] || ueclComp.bracket?.Final;
    return resolveKnockoutMatchWinnerId(final, false);
  }, [ueclComp]);

  const careerUeclAlive = useMemo(() => {
    if (!careerUeclTeam || !ueclComp) return false;
    if (ueclComp.phase === 'Terminado' || ueclComp.showWinner) return careerUeclWinnerId === careerUeclTeam.id;
    const phase = ueclComp.phase || 'swiss';
    if (phase === 'swiss') return true;
    const matches = Array.isArray(ueclComp.bracket?.[phase])
      ? ueclComp.bracket[phase]
      : [ueclComp.bracket?.[phase]].filter(Boolean);
    return matches.some((m: any) => m && (m.hId === careerUeclTeam.id || m.aId === careerUeclTeam.id));
  }, [ueclComp, careerUeclTeam, careerUeclWinnerId]);

  const careerUeclInfo = useMemo(() => {
    const summary = resolveCupSummaryForTeam(ueclComp, careerTeam?.name, 'C4');
    if (!careerUeclTeam) {
      return {
        season: seasonState.season || 1,
        alive: false,
        notQualified: true,
        phase: summary?.phase || ueclComp?.phase || 'swiss',
        phaseLabel: summary?.phaseLabel || ueclPhaseLabel(ueclComp?.phase || 'swiss'),
        champion: false,
        eliminated: false,
        runnerUp: false,
        rivalName: null,
        rivalTeam: null
      };
    }
    const champion = summary?.champion ?? (careerUeclWinnerId === careerUeclTeam.id);
    const alive = summary?.alive ?? careerUeclAlive;
    const eliminated = summary?.eliminated ?? (!alive && !champion);
    const phase = summary?.phase || ueclComp?.phase || 'swiss';
    const phaseLabel = summary?.phaseLabel || ueclPhaseLabel(phase);
    const runnerUp = summary?.runnerUp ?? Boolean(eliminated && phase === 'Final');
    const ueclMatchInfo = (() => {
      if (!ueclComp || !alive || ueclComp.phase === 'Terminado') return { rival: null, isHome: undefined as boolean | undefined };
      const globalPhase = ueclComp.phase || 'swiss';
      if (globalPhase === 'swiss') {
        const round = Array.isArray(ueclComp.swissSchedule?.[ueclComp.matchday || 0]) ? ueclComp.swissSchedule[ueclComp.matchday || 0] : [];
        const sm = round.find((x: any) => x && (String(x.homeId) === String(careerUeclTeam.id) || String(x.awayId) === String(careerUeclTeam.id)));
        if (!sm) return { rival: null, isHome: undefined as boolean | undefined };
        const isHome = String(sm.homeId) === String(careerUeclTeam.id);
        const rivalId = isHome ? sm.awayId : sm.homeId;
        return { rival: ueclComp.teams.find((t: any) => String(t.id) === String(rivalId)) || null, isHome };
      }
      const matches = Array.isArray(ueclComp.bracket?.[globalPhase])
        ? ueclComp.bracket[globalPhase]
        : [ueclComp.bracket?.[globalPhase]].filter(Boolean);
      const m = matches.find((x: any) => x && (x.hId === careerUeclTeam.id || x.aId === careerUeclTeam.id));
      if (!m) return { rival: null, isHome: undefined as boolean | undefined };
      const isVuelta = (ueclComp.matchday || 0) % 2 !== 0 && globalPhase !== 'Final';
      const homeId = isVuelta ? m.aId : m.hId;
      const isHome = homeId === careerUeclTeam.id;
      const rivalId = m.hId === careerUeclTeam.id ? m.aId : m.hId;
      return { rival: ueclComp.teams.find((t: any) => t.id === rivalId) || null, isHome };
    })();
    return {
      season: seasonState.season || 1,
      phase,
      phaseLabel,
      alive,
      champion,
      eliminated,
      runnerUp,
      rivalName: ueclMatchInfo.rival?.name || null,
      rivalTeam: ueclMatchInfo.rival || null,
      notQualified: false,
      isHome: ueclMatchInfo.isHome
    };
  }, [ueclComp, careerUeclTeam, careerTeam?.name, careerUeclAlive, careerUeclWinnerId, seasonState.season]);

  const isCareerAliveInC1 = Boolean(
    career?.active &&
    careerClInfo?.alive &&
    !careerClInfo?.champion &&
    !comps['C1']?.showWinner &&
    comps['C1']?.phase !== 'Terminado'
  );
  const isCareerAliveInC3 = Boolean(
    career?.active &&
    careerUelInfo?.alive &&
    !careerUelInfo?.champion &&
    !comps['C3']?.showWinner &&
    comps['C3']?.phase !== 'Terminado'
  );
  const isCareerAliveInC4 = Boolean(
    career?.active &&
    careerUeclInfo?.alive &&
    !careerUeclInfo?.champion &&
    !comps['C4']?.showWinner &&
    comps['C4']?.phase !== 'Terminado'
  );

  // Copa del Mundo ('C2') en modo carrera de selección nacional
  const wcComp = comps['C2'];
  const careerWcTeam = useMemo(() => {
    if (career?.compId !== 'C2' || !wcComp?.teams?.length) return null;
    const myName = careerTeam?.name || career.teamName;
    return wcComp.teams.find((t: any) => t.id === career.teamId || (myName && t.name === myName)) || null;
  }, [career?.compId, career?.teamId, career?.teamName, wcComp?.teams, careerTeam?.name]);

  const careerWcWinnerId = useMemo(() => {
    const final = wcComp?.bracket?.Final?.[0] || wcComp?.bracket?.Final;
    return resolveKnockoutMatchWinnerId(final, false);
  }, [wcComp?.bracket]);

  const careerWcMatchResolution = useMemo(() => {
    if (!wcComp || !careerWcTeam) return null;
    return resolveWorldCupMatchForTeam(wcComp, careerWcTeam);
  }, [wcComp, careerWcTeam]);

  const careerWcAlive = useMemo(() => {
    return Boolean(careerWcMatchResolution?.isAlive && !careerWcMatchResolution?.awaitingFinal);
  }, [careerWcMatchResolution]);

  const careerWcInfo = useMemo(() => {
    if (career?.compId !== 'C2' || !wcComp) return null;
    const summary = resolveCupSummaryForTeam(wcComp, careerTeam?.name || career.teamName, 'C2');
    const alive = careerWcAlive && !(summary?.eliminated);
    const resolvedMatch = alive ? careerWcMatchResolution : null;
    return {
      ...summary,
      qualified: Boolean(careerWcTeam),
      alive,
      champion: Boolean(careerWcWinnerId && careerWcTeam && careerWcWinnerId === careerWcTeam.id),
      rivalName: resolvedMatch?.rivalName || null,
      rivalTeam: resolvedMatch?.rivalTeam || null,
      isHome: resolvedMatch?.isHome,
      groupName: resolvedMatch?.groupName || null,
      groupRoundNumber: resolvedMatch?.groupRoundNumber || null,
      awaitingFinal: Boolean(careerWcMatchResolution?.awaitingFinal)
    };
  }, [career?.compId, career?.teamName, careerTeam?.name, wcComp, careerWcTeam, careerWcAlive, careerWcMatchResolution, careerWcWinnerId]);

  const isCareerAliveInC2 = Boolean(
    career?.active &&
    !isDetachedFromCurrentClub(career) &&
    career.compId === 'C2' &&
    careerWcInfo?.alive &&
    !careerWcInfo?.champion &&
    !isCupTournamentFinished(comps['C2'])
  );

  // Copa Nacional ('NC1'..'NC8') vinculada a la liga del club del mánager
  const careerNcId = useMemo(() => {
    if (!career?.active || career.compId === 'C2') return null;
    return getNationalCupIdForLeague(career.compId);
  }, [career?.active, career?.compId]);

  const ncComp = careerNcId ? comps[careerNcId] : null;

  const careerNcInfo = useMemo(() => {
    if (!careerNcId || !ncComp || !careerTeam?.name) return null;
    return resolveNationalCupMatchForTeam(ncComp, careerTeam.name, career.teamId);
  }, [careerNcId, ncComp, careerTeam?.name, career?.teamId]);

  const isCareerAliveInNc = Boolean(
    career?.active &&
    !isDetachedFromCurrentClub(career) &&
    careerNcId &&
    careerNcInfo?.alive &&
    !careerNcInfo?.champion &&
    !isCupTournamentFinished(ncComp)
  );

  // Guardián reactivo: garantiza sincronización absoluta de competiciones europeas (C1, C3), copas nacionales (NC1..NC8) y Copa del Mundo (C2)
  // con el equipo que el mánager entrena en todo momento
  useEffect(() => {
    if (!career.active || !careerTeam?.name || isDetachedFromCurrentClub(career)) return;

    setComps(prev => {
      let modified = false;
      const next = { ...prev };

      // Sincronizar C1 (Champions)
      if (next['C1']?.teams?.length) {
        const clMember = next['C1'].teams.find((t: any) => t.name === careerTeam.name);
        const targetClId = clMember ? clMember.id : null;
        const targetClName = clMember ? clMember.name : null;
        if (next['C1'].careerTeamId !== targetClId || next['C1'].careerTeamName !== targetClName || next['C1'].userTeamId !== targetClId) {
          next['C1'] = {
            ...next['C1'],
            careerTeamId: targetClId,
            careerTeamName: targetClName,
            userTeamId: targetClId
          };
          modified = true;
        }
      }

      // Sincronizar C3 (Europa League)
      if (next['C3']?.teams?.length) {
        const uelMember = next['C3'].teams.find((t: any) => t.name === careerTeam.name);
        const targetUelId = uelMember ? uelMember.id : null;
        const targetUelName = uelMember ? uelMember.name : null;
        if (next['C3'].careerTeamId !== targetUelId || next['C3'].careerTeamName !== targetUelName || next['C3'].userTeamId !== targetUelId) {
          next['C3'] = {
            ...next['C3'],
            careerTeamId: targetUelId,
            careerTeamName: targetUelName,
            userTeamId: targetUelId
          };
          modified = true;
        }
      }

      // Sincronizar C4 (Conference League)
      if (next['C4']?.teams?.length) {
        const ueclMember = next['C4'].teams.find((t: any) => t.name === careerTeam.name);
        const targetUeclId = ueclMember ? ueclMember.id : null;
        const targetUeclName = ueclMember ? ueclMember.name : null;
        if (next['C4'].careerTeamId !== targetUeclId || next['C4'].careerTeamName !== targetUeclName || next['C4'].userTeamId !== targetUeclId) {
          next['C4'] = {
            ...next['C4'],
            careerTeamId: targetUeclId,
            careerTeamName: targetUeclName,
            userTeamId: targetUeclId
          };
          modified = true;
        }
      }

      // Sincronizar Copas Nacionales (NC1..NC8)
      if (careerNcId) {
        const ncCfg = NATIONAL_CUP_CONFIGS[careerNcId];
        if ((!next[careerNcId] || !next[careerNcId]?.teams?.length) && ncCfg && next[ncCfg.leagueId]?.teams?.length) {
          const builtNc = buildNationalCupFromLeague(next[ncCfg.leagueId], careerNcId, careerTeam.name, seasonState?.season || 1);
          if (builtNc) {
            next[careerNcId] = builtNc;
            modified = true;
          }
        }
      }
      NATIONAL_CUP_IDS.forEach((ncId) => {
        if (next[ncId]?.teams?.length) {
          const ncMember = ncId === careerNcId
            ? next[ncId].teams.find((t: any) => t.name === careerTeam.name)
            : null;
          const targetNcId = ncMember ? ncMember.id : null;
          const targetNcName = ncMember ? ncMember.name : null;
          if (next[ncId].careerTeamId !== targetNcId || next[ncId].careerTeamName !== targetNcName || next[ncId].userTeamId !== targetNcId) {
            next[ncId] = {
              ...next[ncId],
              careerTeamId: targetNcId,
              careerTeamName: targetNcName,
              userTeamId: targetNcId
            };
            modified = true;
          }
        }
      });

      // Sincronizar C2 (Copa del Mundo) si entrena selección nacional
      if (career.compId === 'C2' && next['C2']?.teams?.length) {
        const wcMember =
          next['C2'].teams.find((t: any) => t.name === careerTeam.name) ||
          next['C2'].teams.find((t: any) => t.id === career.teamId);
        const targetWcId = wcMember ? wcMember.id : null;
        const targetWcName = wcMember ? wcMember.name : null;
        if (targetWcId && (next['C2'].careerTeamId !== targetWcId || next['C2'].careerTeamName !== targetWcName || next['C2'].userTeamId !== targetWcId)) {
          next['C2'] = {
            ...next['C2'],
            careerTeamId: targetWcId,
            careerTeamName: targetWcName,
            userTeamId: targetWcId
          };
          modified = true;
        }
      }

      if (modified) {
        compsRef.current = next;
      }
      return modified ? next : prev;
    });

    const inC1 = Boolean(comps['C1']?.teams?.some((t: any) => t.name === careerTeam.name));
    const inC3 = Boolean(comps['C3']?.teams?.some((t: any) => t.name === careerTeam.name));
    const inC4 = Boolean(comps['C4']?.teams?.some((t: any) => t.name === careerTeam.name));
    if (career.clQualified !== inC1 || career.uelQualified !== inC3 || career.ueclQualified !== inC4) {
      setCareer(c => ({
        ...c,
        clQualified: inC1,
        uelQualified: inC3,
        ueclQualified: inC4
      }));
    }
  }, [career.active, careerTeam?.name, careerNcId, comps['C1']?.teams, comps['C2']?.teams, comps['C3']?.teams, comps['C4']?.teams, seasonState?.season]);

  // Inicializa o sortea la Champions League sin alterar ni terminar las ligas en juego.
  // En Modo Carrera el sorteo es automático y no manipulable si ya existen grupos definidos.
  const initOrDrawChampions = (forceDraw = false) => {
    const seasonNow = seasonState.season || 1;
    setComps(prev => {
      const next = { ...prev };
      let c1 = next['C1'];
      const hasExistingDraw = Boolean(c1?.teams?.length && (c1?.swissSchedule?.length || c1?.groups?.length));
      const allowForce = forceDraw && !career.active;

      // Si ya está sorteada (y en Modo Carrera siempre que exista), sincronizar el club activo sin re-sortear
      if (hasExistingDraw && !allowForce) {
        if (career.active && careerTeam?.name) {
          const mine = c1.teams.find((t: any) => t.name === careerTeam.name);
          const targetId = mine ? mine.id : null;
          const targetName = mine ? mine.name : null;
          if (c1.careerTeamId !== targetId || c1.careerTeamName !== targetName || c1.userTeamId !== targetId) {
            next['C1'] = {
              ...c1,
              careerTeamId: targetId,
              careerTeamName: targetName,
              userTeamId: targetId
            };
            return next;
          }
        }
        return prev;
      }

      // Identificar si el equipo del modo carrera tiene plaza continental
      const careerQualifiedName = (() => {
        if (!career.active || !career.teamId || career.div !== 1) return null;
        if (career.clQualified) return careerTeam?.name || null;
        const comp = next[career.compId];
        const table = sortStandings(comp?.teams || []);
        const pos = table.findIndex(t => t.id === career.teamId) + 1;
        const maxSpots = getClSpots(career.compId);
        return (pos > 0 && pos <= maxSpots) ? (careerTeam?.name || null) : null;
      })();

      const cl = getAutoFillData('C1', next, careerQualifiedName ? [careerQualifiedName] : []);
      if (cl) {
        const mine = careerQualifiedName ? (cl.teams || []).find(t => t.name === careerQualifiedName) : null;
        next['C1'] = {
          ...next['C1'],
          ...cl,
          id: 'C1',
          name: next['C1']?.name || 'Champions League',
          type: 'cup',
          phase: cl.phase || 'swiss',
          matchday: 0,
          showWinner: false,
          careerTeamName: careerQualifiedName || null,
          careerTeamId: mine?.id || null,
          userTeamId: mine?.id || cl.userTeamId
        };
      }
      return next;
    });

    if (career.active) {
      setCareer(c => ({ ...c, clSeason: seasonNow }));
    }
  };

  // Sorteo automático de Cuadro de Eliminatorias (Octavos de Final), no manipulable en Modo Carrera si ya fue sorteado
  const performChampionsKnockoutDraw = () => {
    setComps(prev => {
      const next = { ...prev };
      let c1 = next['C1'];
      if (!c1 || !c1.groups || !c1.teams) return prev;
      if (career.active && c1.bracket?.Octavos?.length) return prev;
      const newBracket = generateKnockoutBrackets(c1);
      if (newBracket) {
        c1 = {
          ...c1,
          bracket: newBracket,
          phase: 'Octavos'
        };
        next['C1'] = c1;

        // Inyectar inmediatamente los 8 repescados reales a la UEFA Europa League (C3)
        let c3 = next['C3'];
        if (!c3 || !c3.teams || c3.teams.length === 0) {
          const autoData = getAutoFillData('C3', next);
          if (autoData) {
            c3 = { ...next['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' };
          }
        }
        if (c3) {
          next['C3'] = syncChampionsRepescadosToUEL(c1, c3);
        }
      }
      return next;
    });

    if (career.active && comps['C1']?.careerTeamId) {
      const c1 = comps['C1'];
      const userTeamId = c1.careerTeamId;
      const userGroup = c1.groups?.find((g: any) => g.teamIds?.includes(userTeamId));
      if (userGroup) {
        const groupTeams = sortStandings((c1.teams || []).filter((t: any) => userGroup.teamIds?.includes(t.id)));
        const userPos = groupTeams.findIndex((t: any) => t.id === userTeamId);
        if (userPos === 2) {
          setCareer(c => ({ ...c, clQualified: false, uelQualified: true }));
        } else if (userPos >= 3) {
          setCareer(c => ({ ...c, clQualified: false, uelQualified: false }));
        } else {
          setCareer(c => ({ ...c, clQualified: true, uelQualified: false }));
        }
      }
    }
  };

  // Ejecución automática del sorteo de Champions League al alcanzar las fechas oficiales (Semana 2 y Semana 20)
  useEffect(() => {
    if (!career.active) return;
    const wk = seasonState.currentWeek || 1;
    const c1 = comps['C1'];
    const hasClDraw = Boolean(c1?.teams?.length && (c1?.swissSchedule?.length || c1?.groups?.length));
    if (wk >= 2 && !hasClDraw) {
      initOrDrawChampions(false);
    } else if (wk >= 20 && c1?.groups?.length && (c1?.matchday || 0) >= 6 && !c1?.bracket?.Octavos?.length && c1?.phase !== 'Terminado') {
      performChampionsKnockoutDraw();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [career.active, seasonState.currentWeek, comps['C1']?.teams?.length, comps['C1']?.swissSchedule?.length, comps['C1']?.groups?.length, comps['C1']?.matchday, comps['C1']?.bracket?.Octavos?.length, comps['C1']?.phase]);


  // Manda al técnico a la Champions en el Modo Carrera / Entrenador
  const openCareerChampions = () => {
    if (!comps['C1']?.teams?.length) {
      initOrDrawChampions(false);
    }
    setView('career');
  };

  // Inicia un partido de UEFA Champions League para el equipo del modo carrera con dados en directo
  const startCareerChampionsMatch = () => {
    const latestComps = compsRef.current;
    let clComp = latestComps['C1'];
    if (!clComp?.teams?.length) {
      const careerQualifiedName = (() => {
        if (!career.active || !career.teamId || career.div !== 1) return null;
        if (career.clQualified) return careerTeam?.name || null;
        const comp = latestComps[career.compId];
        const table = sortStandings(comp?.teams || []);
        const pos = table.findIndex(t => t.id === career.teamId) + 1;
        return (pos > 0 && pos <= getClSpots(career.compId)) ? (careerTeam?.name || null) : null;
      })();
      const cl = getAutoFillData('C1', latestComps, careerQualifiedName ? [careerQualifiedName] : []);
      if (cl) {
        const mine = careerQualifiedName ? (cl.teams || []).find((t: any) => t.name === careerQualifiedName) : null;
        clComp = {
          ...latestComps['C1'],
          ...cl,
          id: 'C1',
          name: latestComps['C1']?.name || 'Champions League',
          type: 'cup',
          phase: cl.phase || 'swiss',
          matchday: 0,
          showWinner: false,
          careerTeamName: careerQualifiedName || null,
          careerTeamId: mine?.id || null,
          userTeamId: mine?.id || cl.userTeamId
        };
        compsRef.current = { ...latestComps, C1: clComp };
        setComps(prev => ({ ...prev, C1: clComp }));
      }
    }

    if (!clComp?.teams?.length || !careerTeam) return;

    const careerClTeam = clComp.teams.find(t => t.name === careerTeam.name);
    if (!careerClTeam) return;

    const phase = clComp.phase || 'groups';
    const matchday = clComp.matchday || 0;

    const baseTeamStats = {
      att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
      opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
      def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
    };
    const tactic = career.tactic ? { ...career.tactic } : { ...baseTeamStats };
    const myFinalStats = { ...tactic };
    if (isInjuryValidForScope(career.activeInjury, { scope: 'C1', matchKey: clMatchKey })) {
      const attr = career.activeInjury.attr as 'att' | 'opp' | 'def';
      if (attr) myFinalStats[attr] = Math.max(1, (myFinalStats[attr] || 1) - 1);
    }

    if (phase === 'swiss') {
      const swissRounds = Array.isArray(clComp.swissSchedule) ? clComp.swissSchedule : [];
      const currentRound = swissRounds[matchday] || [];
      const match = currentRound.find((m: any) => m && (m.homeId === careerClTeam.id || m.awayId === careerClTeam.id));
      if (!match) return;

      const rawHome = clComp.teams.find((t: any) => t.id === match.homeId);
      const rawAway = clComp.teams.find((t: any) => t.id === match.awayId);
      const isHome = match.homeId === careerClTeam.id;
      const clRival = isHome ? rawAway : rawHome;
      const clRivalStr = (clRival?.att || 0) + (clRival?.opp || 0) + (clRival?.def || 0);
      const { resolvedStats, moraleMods: clMoraleMods, fatigueMods: clFatigueMods, preMatchLogs } = resolveCareerPreMatchContext({
        careerObj: career,
        effectiveTactic: myFinalStats,
        baseStats: baseTeamStats,
        myName: careerTeam.name,
        rivalName: clRival?.name,
        rivalStrength: clRivalStr
      });

      const myTeamResolved = {
        ...(isHome ? rawHome : rawAway),
        ...resolvedStats,
        color1: careerTeam.color1,
        color2: careerTeam.color2,
        isFlag: careerTeam.isFlag
      };

      const home = isHome ? myTeamResolved : rawHome;
      const away = isHome ? rawAway : myTeamResolved;

      setMatchState(null);
      setMatchState({
        home,
        away,
        scoreH: 0,
        scoreA: 0,
        oppH: home.opp,
        oppA: away.opp,
        turn: 'H',
        phase: 'att',
        lastDie: null,
        logs: [
          `⭐ UEFA Champions League: ${home.name} vs ${away.name}. Fase de Liga · Jornada ${matchday + 1} de ${swissRounds.length || 8}.`,
          ...preMatchLogs
        ],
        penalties: null,
        finished: false,
        careerMatch: true,
        careerChampionsMatch: true,
        isKnockout: false,
        isChampions: true,
        championsPhase: 'swiss',
        userSide: isHome ? 'H' : 'A',
        careerMoraleRerollAvailable: clMoraleMods.rerollAvailable,
        careerMoraleRerollBlockedByFatigue: clMoraleMods.blockedByFatigue,
        careerMoraleRerollUsed: false,
        careerMoraleCrisisDefPenalty: clMoraleMods.crisisDefPenalty,
        careerFatigueScore: clFatigueMods.status.score,
        careerFatigueRotation: clFatigueMods.rotationApplied,
        pendingMoraleReroll: null
      });
      setView('careerMatch');
    } else if (phase === 'groups') {
      const userGroup = clComp.groups?.find((g: any) => g.teamIds?.includes(careerClTeam.id)) || clComp.groups?.[0];
      if (!userGroup) return;
      const groupTeams = clComp.teams.filter((t: any) => userGroup.teamIds?.includes(t.id));
      const rounds = generateLeagueSchedule(groupTeams, true);
      const currentRound = rounds[matchday % 6] || [];
      const match = currentRound.find((m: any) => m.homeId === careerClTeam.id || m.awayId === careerClTeam.id);
      if (!match) return;

      const rawHome = clComp.teams.find((t: any) => t.id === match.homeId);
      const rawAway = clComp.teams.find((t: any) => t.id === match.awayId);
      const isHome = match.homeId === careerClTeam.id;
      const clRival = isHome ? rawAway : rawHome;
      const clRivalStr = (clRival?.att || 0) + (clRival?.opp || 0) + (clRival?.def || 0);
      const { resolvedStats, moraleMods: clMoraleMods, fatigueMods: clFatigueMods, preMatchLogs } = resolveCareerPreMatchContext({
        careerObj: career,
        effectiveTactic: myFinalStats,
        baseStats: baseTeamStats,
        myName: careerTeam.name,
        rivalName: clRival?.name,
        rivalStrength: clRivalStr
      });

      const myTeamResolved = {
        ...(isHome ? rawHome : rawAway),
        ...resolvedStats,
        color1: careerTeam.color1,
        color2: careerTeam.color2,
        isFlag: careerTeam.isFlag
      };

      const home = isHome ? myTeamResolved : rawHome;
      const away = isHome ? rawAway : myTeamResolved;

      setMatchState(null);
      setMatchState({
        home,
        away,
        scoreH: 0,
        scoreA: 0,
        oppH: home.opp,
        oppA: away.opp,
        turn: 'H',
        phase: 'att',
        lastDie: null,
        logs: [
          `⭐ UEFA Champions League: ${home.name} vs ${away.name}. ${userGroup.name} · Jornada ${(matchday % 6) + 1} de 6.`,
          ...preMatchLogs
        ],
        penalties: null,
        finished: false,
        careerMatch: true,
        careerChampionsMatch: true,
        isKnockout: false,
        isChampions: true,
        championsPhase: 'groups',
        userSide: isHome ? 'H' : 'A',
        careerMoraleRerollAvailable: clMoraleMods.rerollAvailable,
        careerMoraleRerollBlockedByFatigue: clMoraleMods.blockedByFatigue,
        careerMoraleRerollUsed: false,
        careerMoraleCrisisDefPenalty: clMoraleMods.crisisDefPenalty,
        careerFatigueScore: clFatigueMods.status.score,
        careerFatigueRotation: clFatigueMods.rotationApplied,
        pendingMoraleReroll: null
      });
      setView('careerMatch');
    } else if (['Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'Final'].includes(phase)) {
      const bracketMatches = Array.isArray(clComp.bracket?.[phase])
        ? clComp.bracket[phase]
        : [clComp.bracket?.[phase]].filter(Boolean);

      const match = bracketMatches.find((m: any) => m && (m.hId === careerClTeam.id || m.aId === careerClTeam.id));
      if (!match) return;

      const isVuelta = matchday % 2 !== 0 && phase !== 'Final';
      const homeId = isVuelta ? match.aId : match.hId;
      const awayId = isVuelta ? match.hId : match.aId;
      const rawHome = clComp.teams.find((t: any) => t.id === homeId);
      const rawAway = clComp.teams.find((t: any) => t.id === awayId);
      const isHome = homeId === careerClTeam.id;
      const clRival = isHome ? rawAway : rawHome;
      const clRivalStr = (clRival?.att || 0) + (clRival?.opp || 0) + (clRival?.def || 0);
      const { resolvedStats, moraleMods: clMoraleMods, fatigueMods: clFatigueMods, preMatchLogs } = resolveCareerPreMatchContext({
        careerObj: career,
        effectiveTactic: myFinalStats,
        baseStats: baseTeamStats,
        myName: careerTeam.name,
        rivalName: clRival?.name,
        rivalStrength: clRivalStr
      });

      const myTeamResolved = {
        ...(isHome ? rawHome : rawAway),
        ...resolvedStats,
        color1: careerTeam.color1,
        color2: careerTeam.color2,
        isFlag: careerTeam.isFlag
      };

      const home = isHome ? myTeamResolved : rawHome;
      const away = isHome ? rawAway : myTeamResolved;

      let aggregate = null;
      if (isVuelta && match.sh !== null && match.sa !== null) {
        aggregate = { sh: match.sa, sa: match.sh };
      }

      setMatchState(null);
      setMatchState({
        home,
        away,
        scoreH: 0,
        scoreA: 0,
        oppH: home.opp,
        oppA: away.opp,
        turn: 'H',
        phase: 'att',
        lastDie: null,
        logs: [
          `⭐ UEFA Champions League · ${clPhaseLabel(phase)}${isVuelta ? ' (Vuelta)' : phase === 'Final' ? ' (Gran Final)' : ' (Ida)'}: ${home.name} vs ${away.name}.`,
          ...preMatchLogs
        ],
        penalties: null,
        finished: false,
        careerMatch: true,
        careerChampionsMatch: true,
        isKnockout: true,
        isVuelta,
        aggregate,
        isChampions: true,
        championsPhase: phase,
        userSide: isHome ? 'H' : 'A',
        careerMoraleRerollAvailable: clMoraleMods.rerollAvailable,
        careerMoraleRerollBlockedByFatigue: clMoraleMods.blockedByFatigue,
        careerMoraleRerollUsed: false,
        careerMoraleCrisisDefPenalty: clMoraleMods.crisisDefPenalty,
        careerFatigueScore: clFatigueMods.status.score,
        careerFatigueRotation: clFatigueMods.rotationApplied,
        pendingMoraleReroll: null
      });
      setView('careerMatch');
    }
  };

  // Finaliza un partido de Champions League del modo carrera, aplicando PE, reputación, logs y sincronización global
  const finishCareerChampionsMatch = (
    scoreH: number,
    scoreA: number,
    penalties: any = null,
    simulatedTeams: { home: any; away: any } | null = null,
    trainingFeedback: any = null,
    extraTrainingPe: number = 0,
    nextImmunityWeeks: number | null = null,
    injuryOccurredInSim: boolean = false,
    moraleSimInfo: { moraleRerollUsed?: boolean; moraleRerollSavedGoal?: boolean } | null = null,
    clCompOverride: any = null
  ) => {
    const clComp = clCompOverride || compsRef.current['C1'] || comps['C1'];
    if (!clComp || !careerTeam) {
      setMatchState(null);
      setView('career');
      return;
    }

    const careerClTeam = clComp.teams.find(t => t.name === careerTeam.name);

    const activeHome = simulatedTeams?.home || matchState?.home;
    const activeAway = simulatedTeams?.away || matchState?.away;
    const isHome = activeHome?.id === careerClTeam?.id;
    const rivalName = isHome ? activeAway?.name : activeHome?.name;
    const currentPhase = clComp.phase || 'groups';

    // 1. Procesar la ronda en el torneo global C1
    processCupRound(
      {
        home: activeHome,
        away: activeAway,
        scoreH,
        scoreA,
        penalties
      },
      'C1',
      false,
      clComp
    );

    // 2. Recompensas por partido europeo (con resolución de penaltis en Final/eliminatoria)
    const clOwnStrengthPre = Math.max(career.baseDist?.att || 1, careerTeam.att || 1)
      + Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1)
      + Math.max(career.baseDist?.def || 1, careerTeam.def || 1);
    const clRivalTeamPre = isHome ? activeAway : activeHome;
    const clRivalStrengthPre = (clRivalTeamPre?.att || 0) + (clRivalTeamPre?.opp || 0) + (clRivalTeamPre?.def || 0);
    const clOutcome = resolveCareerCupMatchOutcome({
      competitionType: 'champions',
      phase: currentPhase,
      isHome,
      scoreH,
      scoreA,
      penalties,
      ownStrength: clOwnStrengthPre,
      rivalStrength: clRivalStrengthPre
    });
    const { myGf, myGa, rewardResult: result, matchPeGained, repGained, isChampion: isChampionsWinner, shootoutWon, shootoutLost, myPen, rivalPen } = clOutcome;
    const totalPeGained = Math.max(0, matchPeGained + extraTrainingPe);
    const activeWeek = seasonState.currentWeek || 1;

    setCareer(c => {
      const cleanBase = {
        att: Math.max(c.baseDist?.att || 1, careerTeam.att || 1),
        opp: Math.max(c.baseDist?.opp || 1, careerTeam.opp || 1),
        def: Math.max(c.baseDist?.def || 1, careerTeam.def || 1)
      };
      const newRep = Math.max(0, Math.min(100, Math.round(((c.reputation || 10) + repGained) * 10) / 10));
      const newStats = accumulateCareerStats(c.stats, {
        matches: 1,
        wins: result === 'W' ? 1 : 0,
        draws: result === 'D' ? 1 : 0,
        losses: result === 'L' ? 1 : 0,
        gf: myGf,
        ga: myGa
      });

      const injuryHappened = injuryOccurredInSim || isInjuryValidForScope(c.activeInjury, { scope: 'C1', matchKey: clMatchKey });
      const resolvedImmunity = nextImmunityWeeks !== null && nextImmunityWeeks !== undefined
        ? nextImmunityWeeks
        : injuryHappened
        ? 3
        : Math.max(0, (c.medicalImmunityWeeks || 0) - 1);

      const rivalTeamObj = isHome ? activeAway : activeHome;
      const myStrength = cleanBase.att + cleanBase.opp + cleanBase.def;
      const rivalStrength = (rivalTeamObj?.att || 0) + (rivalTeamObj?.opp || 0) + (rivalTeamObj?.def || 0);
      const clRerollUsedFlag = Boolean(moraleSimInfo?.moraleRerollUsed ?? matchState?.careerMoraleRerollUsed);
      const cStreaks = extractRecentStreakFromSeasonLog(c.seasonLog || []);
      const isClDerby = Boolean(careerTeam?.name && rivalName && findDerby(careerTeam.name, rivalName));
      const moraleUpdate = computePostMatchMoraleUpdate({
        currentMorale: c.morale ?? MORALE_DEFAULT,
        tier: c.tier || 1,
        result,
        isHome,
        myGf,
        myGa,
        myStrength,
        rivalStrength,
        competitionType: 'champions',
        ultimoAlientoUsed: clRerollUsedFlag,
        moraleRerollSavedGoal: Boolean(moraleSimInfo?.moraleRerollSavedGoal),
        isDerby: isClDerby,
        isKnockout: currentPhase !== 'groups',
        wonOnPenalties: Boolean(shootoutWon),
        streakWinsBefore: cStreaks.streakWinsBefore,
        streakLossesBefore: cStreaks.streakLossesBefore,
        pendingTalk: c.pendingMoraleTalk || null
      });
      const preMatchFatigueBase = (!hasTrainedForMatchKey(c, clMatchKey || currentMatchKey, careerMd) && trainingFeedback?.simulated && typeof trainingFeedback?.fatigueDelta === 'number')
        ? Math.min(100, Math.max(0, (c.fatigue || 0) + trainingFeedback.fatigueDelta))
        : (c.fatigue || 0);
      const preMoraleStatus = getMoraleStatus(c.morale);
      const fatigueUpdate = computePostMatchFatigueUpdate({
        currentFatigue: preMatchFatigueBase,
        competitionType: 'champions',
        isKnockout: currentPhase !== 'groups',
        wentToPenalties: Boolean(penalties && penalties.scoreH != null),
        isCongestedWeek: c.lastMatchWeek === activeWeek,
        rotationApplied: Boolean(c.fatigueRotationActive),
        moraleRecoveryBonus: preMoraleStatus.euphoricSustainedBonus ? 3 : 0,
        crisisFatigueWear: preMoraleStatus.isCrisis ? 4 : 0
      });
      const nextMomentum = moraleUpdate.talkBoardWinBonus > 0
        ? Math.min(4, (c.boardMoraleMomentum || 0) + moraleUpdate.talkBoardWinBonus)
        : Math.trunc((c.boardMoraleMomentum || 0) * 0.5);

      const clearedClInjury = clearActiveInjuryForScope(c.activeInjury, 'C1');
      const extremeClPunishment = resolvePostMatchExtremeFatiguePunishment({
        preMatchFatigue: preMatchFatigueBase,
        rotationApplied: Boolean(c.fatigueRotationActive),
        medicalImmunityWeeks: resolvedImmunity,
        hasExistingInjury: Boolean(clearedClInjury)
      });
      const resolvedClMorale = Math.max(0, moraleUpdate.nextMorale - extremeClPunishment.moralePenalty);
      const resolvedClMoraleDelta = moraleUpdate.delta - extremeClPunishment.moralePenalty;
      const resolvedClMoraleReason = extremeClPunishment.moralePenalty > 0
        ? `${moraleUpdate.reason} (-${extremeClPunishment.moralePenalty}% fatiga extrema)`
        : moraleUpdate.reason;

      return attachWeeklyDilemmaIfEligible({
        ...c,
        pe: Math.max(0, (c.pe || 0) + totalPeGained),
        seasonPeEarned: (c.seasonPeEarned || 0) + Math.max(0, matchPeGained + Math.max(0, extraTrainingPe || 0)),
        reputation: newRep,
        activeInjury: extremeClPunishment.injury || clearedClInjury,
        medicalImmunityWeeks: extremeClPunishment.injury ? 3 : resolvedImmunity,
        ...markTrainedForMatchKey(c, clMatchKey || currentMatchKey, careerMd),
        clChampion: isChampionsWinner ? true : c.clChampion,
        baseDist: cleanBase,
        tactic: cleanBase,
        morale: resolvedClMorale,
        moraleTalkCooldown: Math.max(0, (c.moraleTalkCooldown || 0) - 1),
        ultimoAlientoCooldown: clRerollUsedFlag
          ? getUltimoAlientoCooldown(c.tier || 1, myStrength)
          : Math.max(0, (c.ultimoAlientoCooldown || 0) - 1),
        pendingMoraleTalk: null,
        boardMoraleMomentum: nextMomentum,
        fatigue: fatigueUpdate.nextFatigue,
        lastMatchWeek: activeWeek,
        lastFatigueEvent: {
          delta: fatigueUpdate.delta,
          reason: extremeClPunishment.notice || fatigueUpdate.reason,
          scoreAfter: fatigueUpdate.nextFatigue
        },
        lastMoraleEvent: {
          delta: resolvedClMoraleDelta,
          reason: resolvedClMoraleReason,
          source: 'match'
        },
        stats: newStats,
        h2h: rivalName
          ? recordH2HMatch(c.h2h, {
              teamName: careerTeam.name,
              rivalName,
              myGf,
              myGa,
              isHome,
              season: seasonState.season || 1,
              competition: 'Champions League',
              phase: clPhaseLabel(currentPhase),
              myPen: penalties?.scoreH != null && penalties?.scoreA != null ? myPen : null,
              rivalPen: penalties?.scoreH != null && penalties?.scoreA != null ? rivalPen : null
            })
          : c.h2h,
        lastSimulationFeedback: {
          matchday: (clComp.matchday || 0) + 1,
          isChampions: true,
          phaseLabel: clPhaseLabel(currentPhase),
          rivalName: rivalName || 'Rival Europeo',
          homeName: activeHome?.name || 'Local',
          awayName: activeAway?.name || 'Visitante',
          scoreH,
          scoreA,
          penH: penalties?.scoreH ?? null,
          penA: penalties?.scoreA ?? null,
          isHome,
          myGf,
          myGa,
          result,
          peGained: totalPeGained,
          matchPeGained,
          trainingPeGained: extraTrainingPe,
          trainingFeedback,
          repGained,
          moraleDelta: resolvedClMoraleDelta,
          moraleAfter: resolvedClMorale,
          moraleReason: resolvedClMoraleReason,
          moraleRerollUsed: Boolean(moraleSimInfo?.moraleRerollUsed ?? matchState?.careerMoraleRerollUsed),
          moraleRerollSavedGoal: Boolean(moraleSimInfo?.moraleRerollSavedGoal),
          fatigueDelta: fatigueUpdate.delta,
          fatigueAfter: fatigueUpdate.nextFatigue,
          fatigueReason: fatigueUpdate.reason,
          fatiguePunishmentNotice: extremeClPunishment.notice,
          rotationUsed: Boolean(c.fatigueRotationActive),
          headline: `⭐ UEFA Champions League · ${clPhaseLabel(currentPhase)}`,
          clMatch: {
            rivalName: rivalName || 'Rival Europeo',
            homeName: activeHome?.name || 'Local',
            awayName: activeAway?.name || 'Visitante',
            scoreH,
            scoreA,
            penH: penalties?.scoreH ?? null,
            penA: penalties?.scoreA ?? null,
            isHome,
            myGf,
            myGa,
            result,
            phase: clPhaseLabel(currentPhase),
            peGained: totalPeGained,
            repGained
          },
          summary: isChampionsWinner
            ? `🏆 ¡CAMPEÓN DE LA UEFA CHAMPIONS LEAGUE! Derrotas a ${rivalName} en la Gran Final${shootoutWon ? ` en penaltis (${myPen}-${rivalPen})` : ''}. Ganancia total: +${totalPeGained} PE (+${matchPeGained} partido${extraTrainingPe ? `, +${extraTrainingPe} entreno` : ''}) y ${repGained > 0 ? `+${repGained}` : repGained} reputación.`
            : shootoutWon
            ? `¡Clasificación europea en penaltis (${myPen}-${rivalPen}) tras el ${myGf}-${myGa} contra ${rivalName}! Sumas +${totalPeGained} PE y +${repGained} reputación.`
            : shootoutLost
            ? `Eliminado en la tanda de penaltis (${myPen}-${rivalPen}) tras el ${myGf}-${myGa} contra ${rivalName} (${repGained > 0 ? `+${repGained}` : repGained} reputación).`
            : result === 'W'
            ? `¡Victoria europea! ${myGf}-${myGa} contra ${rivalName}. Sumas +${totalPeGained} PE (+${matchPeGained} partido${extraTrainingPe ? `, +${extraTrainingPe} entreno` : ''}) y ${repGained > 0 ? `+${repGained}` : repGained} reputación.`
            : result === 'D'
            ? `Empate ${myGf}-${myGa} contra ${rivalName}. Sumas +${totalPeGained} PE (+${matchPeGained} partido${extraTrainingPe ? `, +${extraTrainingPe} entreno` : ''}) y ${repGained > 0 ? `+${repGained}` : repGained} reputación.`
            : `Derrota ${myGf}-${myGa} contra ${rivalName} en la Champions League (${repGained > 0 ? `+${repGained}` : repGained} reputación).`
        },
        seasonLog: [
          {
            matchday: `UCL - ${clPhaseLabel(currentPhase)}`,
            isChampions: true,
            phase: currentPhase,
            rival: rivalName,
            homeName: activeHome?.name,
            awayName: activeAway?.name,
            scoreH,
            scoreA,
            penH: penalties?.scoreH ?? null,
            penA: penalties?.scoreA ?? null,
            isHome,
            gf: myGf,
            ga: myGa,
            result,
            rep: repGained,
            pe: totalPeGained,
            moraleRerollUsed: Boolean(moraleSimInfo?.moraleRerollUsed ?? matchState?.careerMoraleRerollUsed),
            moraleRerollSavedGoal: Boolean(moraleSimInfo?.moraleRerollSavedGoal ?? matchState?.careerMoraleRerollSavedGoal)
          },
          ...(c.seasonLog || [])
        ].slice(0, 60)
      }, activeWeek, careerTeam?.name || c.teamName || '', false, seasonState?.season || 1);
    });

    const currentWk = seasonState.currentWeek || 1;
    const weekData = getSemanaCalendario(currentWk);
    const hasEuropa = weekData?.fixtures?.some(f => f.competicion === 'EUROPA_LEAGUE' && f.esPartido);
    const hasConference = weekData?.fixtures?.some(f => f.competicion === 'CONFERENCE_LEAGUE' && f.esPartido);
    const latestExpCl = getLatestExpectedCupMatchdayUpToWeek('C1', currentWk);
    const latestExpUel = getLatestExpectedCupMatchdayUpToWeek('C3', currentWk);
    const latestExpUecl = getLatestExpectedCupMatchdayUpToWeek('C4', currentWk);
    let workingCompsAfterCl: Record<string, any> = { ...(compsRef.current || comps) };
    const postC1 = workingCompsAfterCl['C1'] || clComp;
    const isClDoneAfter = !postC1 || postC1.phase !== 'groups' || (postC1.matchday || 0) >= 6;
    const c1AfterMatchMd = postC1?.matchday ?? ((clComp.matchday || 0) + 1);

    let resolvedPostC3 = workingCompsAfterCl['C3'];
    const isUelSwissAfter = isSwissCustomComp(resolvedPostC3);
    if (!isUelSwissAfter && isClDoneAfter && postC1 && Array.isArray(postC1.groups) && resolvedPostC3?.teams?.length) {
      resolvedPostC3 = syncChampionsRepescadosToUEL(postC1, resolvedPostC3);
      workingCompsAfterCl['C3'] = resolvedPostC3;
    }
    const isCareerAliveInC3 = isUserAliveInCupComp(resolvedPostC3, careerTeam?.name, career?.teamId);

    // Sincronizar Europa League hasta currentWk de forma síncrona (si el usuario no participa activamente en ella)
    let workingClChanged = false;
    let uelWinnerToArchive: any = null;
    let finishedUelComp: any = null;
    if (hasEuropa || latestExpUel > (resolvedPostC3?.matchday || 0)) {
      let c3 = workingCompsAfterCl['C3'];
      if ((!c3 || !c3.teams || c3.teams.length === 0) && latestExpUel > 0) {
        const autoData = getAutoFillData('C3', workingCompsAfterCl);
        if (autoData) {
          c3 = { ...workingCompsAfterCl['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' };
          workingClChanged = true;
        }
      }
      const isC3Swiss = isSwissCustomComp(c3);
      if (!isC3Swiss && isClDoneAfter && postC1 && Array.isArray(postC1.groups) && c3) {
        const syncedC3 = syncChampionsRepescadosToUEL(postC1, c3);
        if (syncedC3 !== c3) {
          c3 = syncedC3;
          workingClChanged = true;
        }
      }
      const canSimulateUelPhase = isC3Swiss || !c3 || c3.phase === 'Dieciseisavos' || isClDoneAfter;
      if (!isUserAliveInCupComp(c3, careerTeam?.name, career?.teamId) && c3 && c3.teams && c3.teams.length > 0 && !isCupTournamentFinished(c3) && canSimulateUelPhase && (c3.matchday || 0) < latestExpUel) {
        let guard = 0;
        while ((c3.matchday || 0) < latestExpUel && !isCupTournamentFinished(c3) && guard++ < 20) {
          const prevMd = c3.matchday;
          c3 = simulateSingleCupStage(c3, 'C3', postC1);
          if (c3.matchday === prevMd) break;
          workingClChanged = true;
        }
        if (isCupTournamentFinished(c3)) {
          const resolvedUelWinner = resolveCupFinalWinnerTeam(c3);
          if (resolvedUelWinner) {
            uelWinnerToArchive = resolvedUelWinner;
            finishedUelComp = c3;
          }
        }
      }
      if (c3 && c3 !== workingCompsAfterCl['C3']) {
        workingCompsAfterCl['C3'] = c3;
        workingClChanged = true;
      }
    }

    // Sincronizar Conference League hasta currentWk de forma síncrona (si el usuario no participa activamente en ella)
    let ueclWinnerToArchive: any = null;
    let finishedUeclComp: any = null;
    if (hasConference || latestExpUecl > (workingCompsAfterCl['C4']?.matchday || 0)) {
      let c4 = workingCompsAfterCl['C4'];
      if ((!c4 || !c4.teams || c4.teams.length === 0) && latestExpUecl > 0) {
        const autoData = getAutoFillData('C4', workingCompsAfterCl);
        if (autoData) {
          c4 = { ...workingCompsAfterCl['C4'], ...autoData, id: 'C4', name: 'UEFA Conference League', type: 'cup' };
          workingClChanged = true;
        }
      }
      if (!isUserAliveInCupComp(c4, careerTeam?.name, career?.teamId) && c4 && c4.teams && c4.teams.length > 0 && !isCupTournamentFinished(c4) && (c4.matchday || 0) < latestExpUecl) {
        let guard = 0;
        while ((c4.matchday || 0) < latestExpUecl && !isCupTournamentFinished(c4) && guard++ < 20) {
          const prevMd = c4.matchday;
          c4 = simulateSingleCupStage(c4, 'C4');
          if (c4.matchday === prevMd) break;
          workingClChanged = true;
        }
        if (isCupTournamentFinished(c4)) {
          const resolvedUeclWinner = resolveCupFinalWinnerTeam(c4);
          if (resolvedUeclWinner) {
            ueclWinnerToArchive = resolvedUeclWinner;
            finishedUeclComp = c4;
          }
        }
      }
      if (c4 && c4 !== workingCompsAfterCl['C4']) {
        workingCompsAfterCl['C4'] = c4;
        workingClChanged = true;
      }
    }

    // Sincronizar Copas Nacionales (NC1..NC8) hasta currentWk de forma síncrona (protegiendo el cruce activo del usuario)
    const currentSeasonForClSync = seasonState.season || 1;
    const ncWinnersToArchiveInCl: Array<{ ncId: string; nc: any; winner: any }> = [];
    NATIONAL_CUP_IDS.forEach((ncId) => {
      const latestExpNc = getLatestExpectedCupMatchdayUpToWeek(ncId, currentWk);
      const cfg = NATIONAL_CUP_CONFIGS[ncId];
      let nc = workingCompsAfterCl[ncId];
      if (latestExpNc > 0 && (!nc || !nc.teams || nc.teams.length === 0) && workingCompsAfterCl[cfg.leagueId]) {
        nc = buildNationalCupFromLeague(
          workingCompsAfterCl[cfg.leagueId],
          ncId,
          ncId === careerNcId ? (careerTeam?.name || null) : null,
          currentSeasonForClSync
        );
        if (nc) {
          workingCompsAfterCl[ncId] = nc;
          workingClChanged = true;
        }
      }
      if (nc && nc.teams?.length > 0 && !isCupTournamentFinished(nc) && (nc.matchday || 0) < latestExpNc) {
        const synced = syncNationalCupToWeekSafe({
          cup: nc,
          ncId,
          targetMatchday: latestExpNc,
          userTeamName: ncId === careerNcId && career?.active && !isDetachedFromCurrentClub(career) ? careerTeam?.name : null,
          userTeamId: ncId === careerNcId && career?.active && !isDetachedFromCurrentClub(career) ? career.teamId : null,
          simulateStage: (cupState, id, override) => simulateSingleCupStage(cupState, id, null, override)
        });
        if (synced.changed) {
          nc = synced.cup;
          workingCompsAfterCl[ncId] = nc;
          workingClChanged = true;
        }
        if (isCupTournamentFinished(nc)) {
          const resolvedNcWinner = resolveCupFinalWinnerTeam(nc);
          if (resolvedNcWinner) {
            ncWinnersToArchiveInCl.push({ ncId, nc, winner: resolvedNcWinner });
          }
        }
      }
    });

    if (workingClChanged) {
      compsRef.current = workingCompsAfterCl;
      setComps(workingCompsAfterCl);
    }
    if (uelWinnerToArchive && finishedUelComp) {
      archiveCompetition('C3', 1, uelWinnerToArchive, finishedUelComp, true);
    }
    if (ueclWinnerToArchive && finishedUeclComp) {
      archiveCompetition('C4', 1, ueclWinnerToArchive, finishedUeclComp, true);
    }
    ncWinnersToArchiveInCl.forEach(({ ncId, nc, winner }) => {
      archiveCompetition(ncId, 1, winner, nc, true);
    });

    const resolvedUelAfterSync = workingCompsAfterCl['C3'];
    const isCareerAliveInC3AfterSync = isUserAliveInCupComp(resolvedUelAfterSync, careerTeam?.name, career?.teamId);
    const resolvedUeclAfterSync = workingCompsAfterCl['C4'];
    const isCareerAliveInC4AfterSync = isUserAliveInCupComp(resolvedUeclAfterSync, careerTeam?.name, career?.teamId);
    const expLeagueMd = getLeagueMatchdayForWeek(currentWk);
    const hasLeagueThisWeek = weekData?.fixtures?.some(f => f.competicion === 'LIGA' && f.esPartido);
    const userLeagueComp = workingCompsAfterCl[career.compId] || comps[career.compId];
    const careerMdNow = (career.div === 3 ? userLeagueComp?.matchday3 : career.div === 2 ? userLeagueComp?.matchday2 : userLeagueComp?.matchday) || 0;
    const userPendingLeagueThisWeek = hasLeagueThisWeek && !careerDivisionFinished && (careerMdNow < (expLeagueMd ?? (careerMdNow + 1)));
    const isStillAliveInClAfter = isUserAliveInCupComp(postC1, careerTeam?.name, career?.teamId);
    const userStillBehindInCl = isStillAliveInClAfter && c1AfterMatchMd < latestExpCl && postC1?.phase !== 'Final' && postC1?.phase !== 'Terminado';
    const userPendingUelThisWeek = isCareerAliveInC3AfterSync && (isSwissCustomComp(resolvedUelAfterSync) || (resolvedUelAfterSync?.phase || 'Dieciseisavos') === 'Dieciseisavos' || isClDoneAfter) && ((resolvedUelAfterSync?.matchday || 0) < latestExpUel);
    const userPendingUeclThisWeek = isCareerAliveInC4AfterSync && ((resolvedUeclAfterSync?.matchday || 0) < latestExpUecl);
    const postNcComp = careerNcId ? workingCompsAfterCl[careerNcId] : null;
    const userPendingNcThisWeek = isUserPendingNationalCupInWeek({
      ncComp: postNcComp,
      ncId: careerNcId,
      currentWeek: currentWk,
      careerActive: Boolean(career?.active),
      detached: isDetachedFromCurrentClub(career),
      teamName: careerTeam?.name,
      teamId: career.teamId
    });

    // Si ya no queda partido pendiente para esta semana, avanzar la semana del calendario y sincronizar el resto de ligas
    if (!userPendingLeagueThisWeek && !userStillBehindInCl && !userPendingUelThisWeek && !userPendingUeclThisWeek && !userPendingNcThisWeek) {
      if (hasLeagueThisWeek && expLeagueMd !== null) {
        const leagueSyncedComps = { ...workingCompsAfterCl };
        let changed = false;
        LEAGUE_IDS.forEach(compId => {
          const comp = leagueSyncedComps[compId];
          if (!comp || comp.type !== 'league') return;
          let upd = { ...comp };
          let touched = false;
          const runDiv = (teamsKey: string, mdKey: string, histKey: string, winKey: string, targetDiv: 1 | 2 | 3) => {
            let guard = 0;
            const isUserDivision = career?.active && career.compId === compId && career.div === targetDiv;
            if (isUserDivision && !careerDivisionFinished && ((upd[mdKey] || 0) < expLeagueMd)) return;
            const total = divTotalRounds(upd[teamsKey]);
            while ((upd[mdKey] || 0) < expLeagueMd && (upd[mdKey] || 0) < total && guard++ < 40) {
              const prevMd = upd[mdKey] || 0;
              const res = simulateDivisionMatchday(upd[teamsKey], upd[mdKey] || 0, upd[histKey] || [], compId, targetDiv);
              if (!res || res.nextMatchday === prevMd) break;
              touched = true;
              upd = {
                ...upd,
                [teamsKey]: res.updatedTeams,
                [mdKey]: res.nextMatchday,
                [histKey]: res.newHistory,
                [winKey]: res.isFinished ? true : upd[winKey]
              };
              if (res.isFinished) break;
            }
          };
          runDiv('teams', 'matchday', 'history', 'showWinner', 1);
          runDiv('teams2', 'matchday2', 'history2', 'showWinner2', 2);
          runDiv('teams3', 'matchday3', 'history3', 'showWinner3', 3);
          if (touched) {
            if (leagueSeasonOver(upd)) {
              upd.previousStandings = buildStandingsSnapshot(upd.teams) || upd.previousStandings || null;
              upd.previousStandings2 = buildStandingsSnapshot(upd.teams2) || upd.previousStandings2 || null;
              upd.previousStandings3 = buildStandingsSnapshot(upd.teams3) || upd.previousStandings3 || null;
            }
            leagueSyncedComps[compId] = upd;
            changed = true;
          }
        });
        if (changed) {
          compsRef.current = leagueSyncedComps;
          setComps(leagueSyncedComps);
        }
      }

      const nextWk = Math.min(43, currentWk + 1);
      const nextGlobalMd = getLeagueMatchdayForWeek(nextWk) || (expLeagueMd ? Math.min(38, expLeagueMd + 1) : Math.min(38, globalMatchday));
      setSeasonState(s => ({
        ...s,
        currentWeek: nextWk,
        globalMatchday: nextGlobalMd
      }));
      notifyWeekEntry(nextWk);
    }

    setMatchState(null);
    if (view === 'careerMatch') {
      setView('career');
    }
  };

  // Ejecución del partido de Champions simulado
  const executeCareerChampionsSimulatedMatch = (
    injuryAttr: 'att' | 'opp' | 'def' | null,
    trainingFeedback: any,
    extraTrainingPe: number,
    nextImmunityWeeks: number | null,
    injuryOccurredInSim: boolean,
    clCompOverride: any = null
  ): boolean => {
    const clComp = clCompOverride || compsRef.current['C1'] || comps['C1'];
    if (!clComp?.teams?.length || !careerTeam) return false;

    const careerClTeam = clComp.teams.find(t => t.name === careerTeam.name);
    if (!careerClTeam) return false;

    const phase = clComp.phase || 'groups';
    const matchday = clComp.matchday || 0;

    const baseTeamStats = {
      att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
      opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
      def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
    };
    const tactic = career.tactic ? { ...career.tactic } : { ...baseTeamStats };
    const myFinalStats = { ...tactic };
    if (injuryAttr) {
      myFinalStats[injuryAttr] = Math.max(1, (myFinalStats[injuryAttr] || baseTeamStats[injuryAttr] || 1) - 1);
    }

    let home: any = null, away: any = null;
    let isCareerHome = true;
    let simMoraleRerollAvailable = false;

    if (phase === 'swiss') {
      const swissRounds = Array.isArray(clComp.swissSchedule) ? clComp.swissSchedule : [];
      const currentRound = swissRounds[matchday] || [];
      const match = currentRound.find((m: any) => m && (m.homeId === careerClTeam.id || m.awayId === careerClTeam.id));
      if (!match) return false;

      const rawHome = clComp.teams.find((t: any) => t.id === match.homeId);
      const rawAway = clComp.teams.find((t: any) => t.id === match.awayId);
      const isHome = match.homeId === careerClTeam.id;
      isCareerHome = isHome;
      const clRival = isHome ? rawAway : rawHome;
      const { resolvedStats, moraleMods } = resolveCareerPreMatchContext({
        careerObj: career,
        effectiveTactic: myFinalStats,
        baseStats: baseTeamStats,
        myName: careerTeam.name,
        rivalName: clRival?.name,
        rivalStrength: (clRival?.att || 0) + (clRival?.opp || 0) + (clRival?.def || 0)
      });
      simMoraleRerollAvailable = moraleMods.rerollAvailable;

      const myTeamResolved = {
        ...(isHome ? rawHome : rawAway),
        ...resolvedStats,
        color1: careerTeam.color1,
        color2: careerTeam.color2,
        isFlag: careerTeam.isFlag
      };

      home = isHome ? myTeamResolved : rawHome;
      away = isHome ? rawAway : myTeamResolved;
    } else if (phase === 'groups') {
      const userGroup = clComp.groups?.find((g: any) => g.teamIds?.includes(careerClTeam.id)) || clComp.groups?.[0];
      if (!userGroup) return false;
      const groupTeams = clComp.teams.filter((t: any) => userGroup.teamIds?.includes(t.id));
      const rounds = generateLeagueSchedule(groupTeams, true);
      const currentRound = rounds[matchday % 6] || [];
      const match = currentRound.find((m: any) => m.homeId === careerClTeam.id || m.awayId === careerClTeam.id);
      if (!match) return false;

      const rawHome = clComp.teams.find((t: any) => t.id === match.homeId);
      const rawAway = clComp.teams.find((t: any) => t.id === match.awayId);
      const isHome = match.homeId === careerClTeam.id;
      isCareerHome = isHome;
      const clRival = isHome ? rawAway : rawHome;
      const { resolvedStats, moraleMods } = resolveCareerPreMatchContext({
        careerObj: career,
        effectiveTactic: myFinalStats,
        baseStats: baseTeamStats,
        myName: careerTeam.name,
        rivalName: clRival?.name,
        rivalStrength: (clRival?.att || 0) + (clRival?.opp || 0) + (clRival?.def || 0)
      });
      simMoraleRerollAvailable = moraleMods.rerollAvailable;

      const myTeamResolved = {
        ...(isHome ? rawHome : rawAway),
        ...resolvedStats,
        color1: careerTeam.color1,
        color2: careerTeam.color2,
        isFlag: careerTeam.isFlag
      };

      home = isHome ? myTeamResolved : rawHome;
      away = isHome ? rawAway : myTeamResolved;
    } else if (['Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'Final'].includes(phase)) {
      const bracketMatches = Array.isArray(clComp.bracket?.[phase])
        ? clComp.bracket[phase]
        : [clComp.bracket?.[phase]].filter(Boolean);

      const match = bracketMatches.find((m: any) => m && (m.hId === careerClTeam.id || m.aId === careerClTeam.id));
      if (!match) return false;

      const isVuelta = matchday % 2 !== 0 && phase !== 'Final';
      const homeId = isVuelta ? match.aId : match.hId;
      const awayId = isVuelta ? match.hId : match.aId;
      const rawHome = clComp.teams.find((t: any) => t.id === homeId);
      const rawAway = clComp.teams.find((t: any) => t.id === awayId);
      const isHome = homeId === careerClTeam.id;
      isCareerHome = isHome;
      const clRival = isHome ? rawAway : rawHome;
      const { resolvedStats, moraleMods } = resolveCareerPreMatchContext({
        careerObj: career,
        effectiveTactic: myFinalStats,
        baseStats: baseTeamStats,
        myName: careerTeam.name,
        rivalName: clRival?.name,
        rivalStrength: (clRival?.att || 0) + (clRival?.opp || 0) + (clRival?.def || 0)
      });
      simMoraleRerollAvailable = moraleMods.rerollAvailable;

      const myTeamResolved = {
        ...(isHome ? rawHome : rawAway),
        ...resolvedStats,
        color1: careerTeam.color1,
        color2: careerTeam.color2,
        isFlag: careerTeam.isFlag
      };

      home = isHome ? myTeamResolved : rawHome;
      away = isHome ? rawAway : myTeamResolved;
    }

    if (!home || !away) return false;

    const { sh: simH, sa: simA, moraleRerollUsed, moraleRerollSavedGoal } = simMatchGoalsWithMorale({
      oppH: home.opp,
      attH: home.att,
      defA: away.def,
      oppA: away.opp,
      attA: away.att,
      defH: home.def,
      userSide: isCareerHome ? 'H' : 'A',
      rerollAvailable: simMoraleRerollAvailable
    });

    let penalties: any = null;
    if (phase !== 'groups' && phase !== 'swiss') {
      const isVuelta = matchday % 2 !== 0 && phase !== 'Final';
      const bracketMatches = Array.isArray(clComp.bracket?.[phase])
        ? clComp.bracket[phase]
        : [clComp.bracket?.[phase]].filter(Boolean);
      const match = bracketMatches.find((m: any) => m && (m.hId === home.id || m.aId === home.id || m.hId === away.id || m.aId === away.id));
      const leg1H = match?.sh || 0;
      const leg1A = match?.sa || 0;
      const isDraw = phase === 'Final' ? (simH === simA) : isVuelta ? ((leg1H + simA) === (leg1A + simH)) : false;

      if (isDraw) {
        penalties = simPenaltyShootout(home.att, away.def, away.att, home.def);
      }
    }

    finishCareerChampionsMatch(simH, simA, penalties, { home, away }, trainingFeedback, extraTrainingPe, nextImmunityWeeks, injuryOccurredInSim, {
      moraleRerollUsed,
      moraleRerollSavedGoal
    }, clComp);
    return true;
  };

  // Simulación rápida de un partido de Champions League
  const simulateCareerChampionsMatch = (): boolean => {
    const latestComps = compsRef.current;
    let clComp = latestComps['C1'];
    if (!clComp?.teams?.length) {
      const careerQualifiedName = (() => {
        if (!career.active || !career.teamId || career.div !== 1) return null;
        if (career.clQualified) return careerTeam?.name || null;
        const comp = latestComps[career.compId];
        const table = sortStandings(comp?.teams || []);
        const pos = table.findIndex(t => t.id === career.teamId) + 1;
        return (pos > 0 && pos <= getClSpots(career.compId)) ? (careerTeam?.name || null) : null;
      })();
      const cl = getAutoFillData('C1', latestComps, careerQualifiedName ? [careerQualifiedName] : []);
      if (cl) {
        const mine = careerQualifiedName ? (cl.teams || []).find((t: any) => t.name === careerQualifiedName) : null;
        clComp = {
          ...latestComps['C1'],
          ...cl,
          id: 'C1',
          name: latestComps['C1']?.name || 'Champions League',
          type: 'cup',
          phase: cl.phase || 'swiss',
          matchday: 0,
          showWinner: false,
          careerTeamName: careerQualifiedName || null,
          careerTeamId: mine?.id || null,
          userTeamId: mine?.id || cl.userTeamId
        };
        compsRef.current = { ...latestComps, C1: clComp };
        setComps(prev => ({ ...prev, C1: clComp }));
      }
    }

    if (!clComp?.teams?.length || !careerTeam) return false;

    let trainingFeedback: any = null;
    let newImmunityWeeks = career.medicalImmunityWeeks || 0;
    let extraTrainingPe = 0;
    let injuryOccurredInSim = false;
    let injuryAttr: 'att' | 'opp' | 'def' | null = null;

    // Si aún no entrenó voluntariamente en este partido de Champions, se simula con 1D6
    if (!hasTrainedForMatchKey(career, clMatchKey || currentMatchKey, careerMd)) {
      const die = roll1D6();
      const simTrainStrength = Math.max(career.baseDist?.att || 1, careerTeam.att || 1)
        + Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1)
        + Math.max(career.baseDist?.def || 1, careerTeam.def || 1);
      if (die === 1 || die === 2) {
        const drillPe = trainingDrillPeForStrength(die, simTrainStrength);
        extraTrainingPe = drillPe;
        trainingFeedback = {
          simulated: true,
          die,
          peGained: drillPe,
          injuryOccurred: false,
          immunityPrevented: false,
          message: drillPe > 0
            ? (die === 1 ? `¡Entrenamiento europeo de alto rendimiento! +${drillPe} PE ganados.` : `¡Buen entrenamiento táctico! +${drillPe} PE ganado.`)
            : 'Sesión europea intensa sin PE extra (plantilla de élite).'
        };
      } else if (die >= 3 && die <= 5) {
        trainingFeedback = {
          simulated: true,
          die,
          peGained: 0,
          injuryOccurred: false,
          immunityPrevented: false,
          message: 'Sesión europea regular sin incidencias.'
        };
      } else if (die === 6) {
        const base = {
          att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
          opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
          def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
        };
        const tactic = career.tactic ? { ...career.tactic } : { ...base };
        const attrs: Array<'att' | 'opp' | 'def'> = ['att', 'opp', 'def'].filter(a => (tactic[a] || 1) > 1) as any;
        const affected: 'att' | 'opp' | 'def' = attrs.length > 0 ? attrs[Math.floor(Math.random() * attrs.length)] : 'att';
        const attrLabels = { att: 'Ataque (ATT)', opp: 'Ocasiones (OPP)', def: 'Defensa (DEF)' };

        if (newImmunityWeeks > 0) {
          trainingFeedback = {
            simulated: true,
            die: 6,
            peGained: 0,
            injuryOccurred: true,
            immunityPrevented: true,
            message: `🛡️ ¡Inmunidad Médica activa (${newImmunityWeeks} sem.) evitó la sobrecarga en ${attrLabels[affected]}!`
          };
        } else {
          // Si estamos simulando desde la interfaz general (view !== 'career'), NO lanzar alerta médica y aceptar automáticamente por defecto la baja médica
          if (view !== 'career') {
            trainingFeedback = {
              simulated: true,
              die: 6,
              peGained: 0,
              peCost: 0,
              physioPaid: false,
              injuryOccurred: true,
              immunityPrevented: false,
              statLost: attrLabels[affected],
              newImmunityWeeks: 3,
              message: `Baja médica aceptada: -1 ${attrLabels[affected]} en este partido simulado. Alta médica automática tras el encuentro (+3 sem. Inmunidad Médica).`
            };
            injuryAttr = affected;
            injuryOccurredInSim = true;
            newImmunityWeeks = 3;
          } else {
            // Modal de alerta médica de simulación para Champions League (sólo en interfaz de carrera)
            setSimulationInjuryAlert({
              affectedAttr: affected,
              attrLabel: attrLabels[affected],
              die: 6,
              physioCost: 30,
              categoryLabel: 'UEFA Champions League / Élite',
              isChampions: true
            });
            return true;
          }
        }
      }
    } else if (career.lastTrainingResult) {
      trainingFeedback = career.lastTrainingResult;
      if (isInjuryValidForScope(career.activeInjury, { scope: 'C1', matchKey: clMatchKey })) {
        injuryAttr = career.activeInjury.attr;
        injuryOccurredInSim = true;
      }
    }

    if (trainingFeedback?.simulated && trainingFeedback?.die) {
      const df = computeTrainingFatigueDelta({ die: trainingFeedback.die, injuryOccurred: injuryOccurredInSim });
      trainingFeedback = { ...trainingFeedback, fatigueDelta: df.delta };
    }
    return executeCareerChampionsSimulatedMatch(injuryAttr, trainingFeedback, extraTrainingPe, newImmunityWeeks, injuryOccurredInSim, clComp);
  };

  // Inicia un partido de Copa del Mundo para la selección nacional del modo carrera con dados en directo
  const startCareerWcMatch = () => {
    const latestComps = compsRef.current;
    let c2Comp = latestComps['C2'];
    if (!c2Comp?.teams?.length || !c2Comp?.groups?.length) {
      const autoWc = getAutoFillData('C2', latestComps, careerTeam?.name ? [careerTeam.name] : []);
      if (autoWc) {
        const mine = careerTeam?.name ? (autoWc.teams || []).find((t: any) => t.id === career.teamId || t.name === careerTeam.name) : null;
        c2Comp = {
          ...latestComps['C2'],
          ...autoWc,
          id: 'C2',
          name: latestComps['C2']?.name || 'Copa del Mundo',
          type: 'cup',
          isWorldCup: true,
          phase: 'groups',
          matchday: 0,
          showWinner: false,
          careerTeamName: careerTeam?.name || null,
          careerTeamId: mine?.id || career.teamId || null,
          userTeamId: mine?.id || autoWc.userTeamId
        };
        compsRef.current = { ...latestComps, C2: c2Comp };
        setComps(prev => ({ ...prev, C2: c2Comp }));
      }
    }

    if (!c2Comp?.teams?.length || !careerTeam) return;
    const myWcTeam = c2Comp.teams.find((t: any) => t.id === career.teamId || t.name === careerTeam.name);
    if (!myWcTeam) return;

    const phase = c2Comp.phase || 'groups';
    const matchday = c2Comp.matchday || 0;

    const baseTeamStats = {
      att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
      opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
      def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
    };
    const tactic = career.tactic ? { ...career.tactic } : { ...baseTeamStats };
    const myFinalStats = { ...tactic };
    if (isInjuryValidForScope(career.activeInjury, { scope: 'C2', matchKey: wcMatchKey })) {
      const attr = career.activeInjury.attr as 'att' | 'opp' | 'def';
      if (attr) myFinalStats[attr] = Math.max(1, (myFinalStats[attr] || 1) - 1);
    }

    if (phase === 'groups') {
      const userGroup = c2Comp.groups?.find((g: any) => g.teamIds?.includes(myWcTeam.id)) || c2Comp.groups?.[0];
      if (!userGroup) return;
      const groupTeams = c2Comp.teams.filter((t: any) => userGroup.teamIds?.includes(t.id));
      const rounds = generateLeagueSchedule(groupTeams, false);
      const currentRound = rounds[matchday % 3] || [];
      const match = currentRound.find((m: any) => m.homeId === myWcTeam.id || m.awayId === myWcTeam.id);
      if (!match) return;

      const rawHome = c2Comp.teams.find((t: any) => t.id === match.homeId);
      const rawAway = c2Comp.teams.find((t: any) => t.id === match.awayId);
      const isHome = match.homeId === myWcTeam.id;
      const wcRival = isHome ? rawAway : rawHome;
      const { resolvedStats, moraleMods: wcMoraleMods, fatigueMods: wcFatigueMods, preMatchLogs } = resolveCareerPreMatchContext({
        careerObj: career,
        effectiveTactic: myFinalStats,
        baseStats: baseTeamStats,
        myName: careerTeam.name,
        rivalName: wcRival?.name,
        rivalStrength: (wcRival?.att || 0) + (wcRival?.opp || 0) + (wcRival?.def || 0)
      });
      const myTeamResolved = {
        ...(isHome ? rawHome : rawAway),
        ...resolvedStats,
        color1: careerTeam.color1,
        color2: careerTeam.color2,
        isFlag: true
      };
      const home = isHome ? myTeamResolved : rawHome;
      const away = isHome ? rawAway : myTeamResolved;

      setMatchState(null);
      setMatchState({
        home,
        away,
        scoreH: 0,
        scoreA: 0,
        oppH: home.opp,
        oppA: away.opp,
        turn: 'H',
        phase: 'att',
        lastDie: null,
        logs: [
          `🌍 Copa del Mundo: ${home.name} vs ${away.name}. ${userGroup.name} · Jornada ${(matchday % 3) + 1} de 3.`,
          ...preMatchLogs
        ],
        penalties: null,
        finished: false,
        careerMatch: true,
        careerWcMatch: true,
        isKnockout: false,
        isWorldCup: true,
        wcPhase: 'groups',
        userSide: isHome ? 'H' : 'A',
        careerMoraleRerollAvailable: wcMoraleMods.rerollAvailable,
        careerMoraleRerollBlockedByFatigue: wcMoraleMods.blockedByFatigue,
        careerMoraleRerollUsed: false,
        careerMoraleCrisisDefPenalty: wcMoraleMods.crisisDefPenalty,
        careerFatigueScore: wcFatigueMods.status.score,
        careerFatigueRotation: wcFatigueMods.rotationApplied,
        pendingMoraleReroll: null
      });
      setView('careerMatch');
    } else if (['Octavos', 'Cuartos', 'Semis', 'TercerPuesto', 'Final'].includes(phase)) {
      const bracketMatches = Array.isArray(c2Comp.bracket?.[phase])
        ? c2Comp.bracket[phase]
        : [c2Comp.bracket?.[phase]].filter(Boolean);
      const match = bracketMatches.find((m: any) => m && (m.hId === myWcTeam.id || m.aId === myWcTeam.id));
      if (!match) return;

      const rawHome = c2Comp.teams.find((t: any) => t.id === match.hId);
      const rawAway = c2Comp.teams.find((t: any) => t.id === match.aId);
      const isHome = match.hId === myWcTeam.id;
      const wcRival = isHome ? rawAway : rawHome;
      const { resolvedStats, moraleMods: wcMoraleMods, fatigueMods: wcFatigueMods, preMatchLogs } = resolveCareerPreMatchContext({
        careerObj: career,
        effectiveTactic: myFinalStats,
        baseStats: baseTeamStats,
        myName: careerTeam.name,
        rivalName: wcRival?.name,
        rivalStrength: (wcRival?.att || 0) + (wcRival?.opp || 0) + (wcRival?.def || 0)
      });
      const myTeamResolved = {
        ...(isHome ? rawHome : rawAway),
        ...resolvedStats,
        color1: careerTeam.color1,
        color2: careerTeam.color2,
        isFlag: true
      };
      const home = isHome ? myTeamResolved : rawHome;
      const away = isHome ? rawAway : myTeamResolved;

      setMatchState(null);
      setMatchState({
        home,
        away,
        scoreH: 0,
        scoreA: 0,
        oppH: home.opp,
        oppA: away.opp,
        turn: 'H',
        phase: 'att',
        lastDie: null,
        logs: [
          `🌍 Copa del Mundo · ${wcPhaseLabel(phase)}: ${home.name} vs ${away.name}. Eliminación directa.`,
          ...preMatchLogs
        ],
        penalties: null,
        finished: false,
        careerMatch: true,
        careerWcMatch: true,
        isKnockout: true,
        isVuelta: false,
        aggregate: null,
        isWorldCup: true,
        wcPhase: phase,
        userSide: isHome ? 'H' : 'A',
        careerMoraleRerollAvailable: wcMoraleMods.rerollAvailable,
        careerMoraleRerollBlockedByFatigue: wcMoraleMods.blockedByFatigue,
        careerMoraleRerollUsed: false,
        careerMoraleCrisisDefPenalty: wcMoraleMods.crisisDefPenalty,
        careerFatigueScore: wcFatigueMods.status.score,
        careerFatigueRotation: wcFatigueMods.rotationApplied,
        pendingMoraleReroll: null
      });
      setView('careerMatch');
    }
  };

  // Finaliza un partido de Copa del Mundo del modo carrera
  const finishCareerWcMatch = (
    scoreH: number,
    scoreA: number,
    penalties: any = null,
    simulatedTeams: { home: any; away: any } | null = null,
    trainingFeedback: any = null,
    extraTrainingPe: number = 0,
    nextImmunityWeeks: number | null = null,
    injuryOccurredInSim: boolean = false,
    moraleSimInfo: { moraleRerollUsed?: boolean; moraleRerollSavedGoal?: boolean } | null = null,
    c2CompOverride: any = null
  ) => {
    const c2Comp = c2CompOverride || compsRef.current['C2'] || comps['C2'];
    if (!c2Comp || !careerTeam) {
      setMatchState(null);
      setView('career');
      return;
    }

    const myWcTeam = c2Comp.teams.find((t: any) => t.id === career.teamId || t.name === careerTeam.name);
    const activeHome = simulatedTeams?.home || matchState?.home;
    const activeAway = simulatedTeams?.away || matchState?.away;
    const isHome = activeHome?.id === myWcTeam?.id;
    const rivalName = isHome ? activeAway?.name : activeHome?.name;
    const currentPhase = c2Comp.phase || 'groups';

    processCupRound(
      {
        home: activeHome,
        away: activeAway,
        scoreH,
        scoreA,
        penalties
      },
      'C2',
      false,
      c2Comp
    );

    const wcOwnStrengthPre = Math.max(career.baseDist?.att || 1, careerTeam.att || 1)
      + Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1)
      + Math.max(career.baseDist?.def || 1, careerTeam.def || 1);
    const wcRivalTeamPre = isHome ? activeAway : activeHome;
    const wcRivalStrengthPre = (wcRivalTeamPre?.att || 0) + (wcRivalTeamPre?.opp || 0) + (wcRivalTeamPre?.def || 0);
    const wcOutcome = resolveCareerCupMatchOutcome({
      competitionType: 'worldcup',
      phase: currentPhase,
      isHome,
      scoreH,
      scoreA,
      penalties,
      ownStrength: wcOwnStrengthPre,
      rivalStrength: wcRivalStrengthPre
    });
    const { myGf, myGa, rewardResult: result, matchPeGained, repGained, isChampion: isWcWinner, shootoutWon, shootoutLost, myPen, rivalPen } = wcOutcome;
    const totalPeGained = Math.max(0, matchPeGained + extraTrainingPe);

    const currentWk = seasonState.currentWeek || 1;
    const postRoundC2 = compsRef.current['C2'];
    const wcAdvancePlan = resolvePostCareerWcMatchWeekAdvance({
      prePhase: c2Comp.phase || 'groups',
      postC2Comp: postRoundC2,
      userTeamId: myWcTeam.id,
      currentWeek: currentWk
    });
    const autoFinishedC2 = wcAdvancePlan.shouldAutoResolveFinal && postRoundC2
      ? simulateSingleCupStage(postRoundC2, 'C2')
      : null;
    if (autoFinishedC2) {
      compsRef.current = { ...compsRef.current, C2: autoFinishedC2 };
    }
    const effectivePostC2 = autoFinishedC2 || postRoundC2 || c2Comp;

    setCareer(c => {
      const cleanBase = {
        att: Math.max(c.baseDist?.att || 1, careerTeam.att || 1),
        opp: Math.max(c.baseDist?.opp || 1, careerTeam.opp || 1),
        def: Math.max(c.baseDist?.def || 1, careerTeam.def || 1)
      };
      const newRep = Math.max(0, Math.min(100, Math.round(((c.reputation || 10) + repGained) * 10) / 10));
      const newStats = accumulateCareerStats(c.stats, {
        matches: 1,
        wins: result === 'W' ? 1 : 0,
        draws: result === 'D' ? 1 : 0,
        losses: result === 'L' ? 1 : 0,
        gf: myGf,
        ga: myGa
      });

      const resolvedAppState = wcAdvancePlan.shouldAdvanceWeek
        ? resolveCareerApplicationAndOffers(c, {
            currentTeams: effectivePostC2?.teams || c2Comp.teams || [],
            reputationOverride: newRep,
            matchdayLabel: (c2Comp.matchday || 0) + 1,
            season: seasonState.season || 1,
            currentWeek: seasonState.currentWeek || 1,
            gameMode,
            wcComp: effectivePostC2
          })
        : null;

      const injuryHappened = injuryOccurredInSim || isInjuryValidForScope(c.activeInjury, { scope: 'C2', matchKey: wcMatchKey });
      const resolvedImmunity = nextImmunityWeeks !== null && nextImmunityWeeks !== undefined
        ? nextImmunityWeeks
        : injuryHappened
        ? 3
        : Math.max(0, (c.medicalImmunityWeeks || 0) - 1);

      const rivalTeamObj = isHome ? activeAway : activeHome;
      const myStrength = cleanBase.att + cleanBase.opp + cleanBase.def;
      const rivalStrength = (rivalTeamObj?.att || 0) + (rivalTeamObj?.opp || 0) + (rivalTeamObj?.def || 0);
      const wcRerollUsedFlag = Boolean(moraleSimInfo?.moraleRerollUsed ?? matchState?.careerMoraleRerollUsed);
      const cStreaks = extractRecentStreakFromSeasonLog(c.seasonLog || []);
      const isWcDerby = Boolean(careerTeam?.name && rivalName && findDerby(careerTeam.name, rivalName));
      const moraleUpdate = computePostMatchMoraleUpdate({
        currentMorale: c.morale ?? MORALE_DEFAULT,
        tier: c.tier || 1,
        result,
        isHome,
        myGf,
        myGa,
        myStrength,
        rivalStrength,
        competitionType: 'worldcup',
        ultimoAlientoUsed: wcRerollUsedFlag,
        moraleRerollSavedGoal: Boolean(moraleSimInfo?.moraleRerollSavedGoal),
        isDerby: isWcDerby,
        isKnockout: currentPhase !== 'groups',
        wonOnPenalties: Boolean(shootoutWon),
        streakWinsBefore: cStreaks.streakWinsBefore,
        streakLossesBefore: cStreaks.streakLossesBefore,
        pendingTalk: c.pendingMoraleTalk || null
      });
      const preMatchFatigueBase = (!hasTrainedForMatchKey(c, wcMatchKey || currentMatchKey, careerMd) && trainingFeedback?.simulated && typeof trainingFeedback?.fatigueDelta === 'number')
        ? Math.min(100, Math.max(0, (c.fatigue || 0) + trainingFeedback.fatigueDelta))
        : (c.fatigue || 0);
      const preMoraleStatus = getMoraleStatus(c.morale);
      const fatigueUpdate = computePostMatchFatigueUpdate({
        currentFatigue: preMatchFatigueBase,
        competitionType: 'worldcup',
        isKnockout: currentPhase !== 'groups',
        wentToPenalties: Boolean(penalties && penalties.scoreH != null),
        isCongestedWeek: c.lastMatchWeek === currentWk,
        rotationApplied: Boolean(c.fatigueRotationActive),
        moraleRecoveryBonus: preMoraleStatus.euphoricSustainedBonus ? 3 : 0,
        crisisFatigueWear: preMoraleStatus.isCrisis ? 4 : 0
      });
      const nextMomentum = moraleUpdate.talkBoardWinBonus > 0
        ? Math.min(4, (c.boardMoraleMomentum || 0) + moraleUpdate.talkBoardWinBonus)
        : Math.trunc((c.boardMoraleMomentum || 0) * 0.5);

      const clearedWcInjury = clearActiveInjuryForScope(c.activeInjury, 'C2');
      const extremeWcPunishment = resolvePostMatchExtremeFatiguePunishment({
        preMatchFatigue: preMatchFatigueBase,
        rotationApplied: Boolean(c.fatigueRotationActive),
        medicalImmunityWeeks: resolvedImmunity,
        hasExistingInjury: Boolean(clearedWcInjury)
      });
      const resolvedWcMorale = Math.max(0, moraleUpdate.nextMorale - extremeWcPunishment.moralePenalty);
      const resolvedWcMoraleDelta = moraleUpdate.delta - extremeWcPunishment.moralePenalty;
      const resolvedWcMoraleReason = extremeWcPunishment.moralePenalty > 0
        ? `${moraleUpdate.reason} (-${extremeWcPunishment.moralePenalty}% fatiga extrema)`
        : moraleUpdate.reason;

      return attachWeeklyDilemmaIfEligible({
        ...c,
        pe: Math.max(0, (c.pe || 0) + totalPeGained),
        seasonPeEarned: (c.seasonPeEarned || 0) + Math.max(0, matchPeGained + Math.max(0, extraTrainingPe || 0)),
        reputation: newRep,
        activeInjury: extremeWcPunishment.injury || clearedWcInjury,
        medicalImmunityWeeks: extremeWcPunishment.injury ? 3 : resolvedImmunity,
        ...markTrainedForMatchKey(c, wcMatchKey || currentMatchKey, careerMd),
        baseDist: cleanBase,
        tactic: cleanBase,
        morale: resolvedWcMorale,
        moraleTalkCooldown: Math.max(0, (c.moraleTalkCooldown || 0) - 1),
        ultimoAlientoCooldown: wcRerollUsedFlag
          ? getUltimoAlientoCooldown(c.tier || 1, myStrength)
          : Math.max(0, (c.ultimoAlientoCooldown || 0) - 1),
        pendingMoraleTalk: null,
        boardMoraleMomentum: nextMomentum,
        fatigue: fatigueUpdate.nextFatigue,
        lastMatchWeek: currentWk,
        lastFatigueEvent: {
          delta: fatigueUpdate.delta,
          reason: extremeWcPunishment.notice || fatigueUpdate.reason,
          scoreAfter: fatigueUpdate.nextFatigue
        },
        lastMoraleEvent: {
          delta: resolvedWcMoraleDelta,
          reason: resolvedWcMoraleReason,
          source: 'match'
        },
        stats: newStats,
        h2h: rivalName
          ? recordH2HMatch(c.h2h, {
              teamName: careerTeam.name,
              rivalName,
              myGf,
              myGa,
              isHome,
              season: seasonState.season || 1,
              competition: 'Copa del Mundo',
              phase: wcPhaseLabel(currentPhase),
              myPen: penalties?.scoreH != null && penalties?.scoreA != null ? myPen : null,
              rivalPen: penalties?.scoreH != null && penalties?.scoreA != null ? rivalPen : null
            })
          : c.h2h,
        ...(resolvedAppState ? {
          activeApplication: resolvedAppState.activeApplication,
          offers: resolvedAppState.offers,
          applicationHistory: resolvedAppState.applicationHistory,
          pendingAppResolutionModal: resolvedAppState.appResolutionModal || c.pendingAppResolutionModal
        } : {}),
        lastSimulationFeedback: {
          matchday: (c2Comp.matchday || 0) + 1,
          isWorldCup: true,
          phaseLabel: wcPhaseLabel(currentPhase),
          rivalName: rivalName || 'Selección Rival',
          homeName: activeHome?.name || 'Local',
          awayName: activeAway?.name || 'Visitante',
          scoreH,
          scoreA,
          penH: penalties?.scoreH ?? null,
          penA: penalties?.scoreA ?? null,
          isHome,
          myGf,
          myGa,
          result,
          peGained: totalPeGained,
          matchPeGained,
          trainingPeGained: extraTrainingPe,
          trainingFeedback,
          repGained,
          moraleDelta: resolvedWcMoraleDelta,
          moraleAfter: resolvedWcMorale,
          moraleReason: resolvedWcMoraleReason,
          moraleRerollUsed: Boolean(moraleSimInfo?.moraleRerollUsed ?? matchState?.careerMoraleRerollUsed),
          moraleRerollSavedGoal: Boolean(moraleSimInfo?.moraleRerollSavedGoal),
          fatigueDelta: fatigueUpdate.delta,
          fatigueAfter: fatigueUpdate.nextFatigue,
          fatigueReason: fatigueUpdate.reason,
          fatiguePunishmentNotice: extremeWcPunishment.notice,
          rotationUsed: Boolean(c.fatigueRotationActive),
          headline: `🌍 Copa del Mundo · ${wcPhaseLabel(currentPhase)}`,
          summary: isWcWinner
            ? `🏆 ¡CAMPEÓN DEL MUNDO! Derrotas a ${rivalName} en la Gran Final${shootoutWon ? ` en penaltis (${myPen}-${rivalPen})` : ''}.`
            : shootoutWon
            ? `🌍 Clasificación en penaltis (${myPen}-${rivalPen}) tras el ${myGf}-${myGa} vs ${rivalName}.`
            : shootoutLost
            ? `🌍 Eliminación en penaltis (${myPen}-${rivalPen}) tras el ${myGf}-${myGa} vs ${rivalName}.`
            : `Copa del Mundo (${wcPhaseLabel(currentPhase)}): ${myGf}-${myGa} vs ${rivalName}.`
        },
        seasonLog: [
          {
            matchday: `Mundial - ${wcPhaseLabel(currentPhase)}`,
            isWorldCup: true,
            phase: currentPhase,
            rival: rivalName,
            homeName: activeHome?.name,
            awayName: activeAway?.name,
            scoreH,
            scoreA,
            penH: penalties?.scoreH ?? null,
            penA: penalties?.scoreA ?? null,
            isHome,
            gf: myGf,
            ga: myGa,
            result,
            rep: repGained,
            pe: totalPeGained,
            moraleRerollUsed: Boolean(moraleSimInfo?.moraleRerollUsed ?? matchState?.careerMoraleRerollUsed),
            moraleRerollSavedGoal: Boolean(moraleSimInfo?.moraleRerollSavedGoal ?? matchState?.careerMoraleRerollSavedGoal)
          },
          ...(c.seasonLog || [])
        ].slice(0, 60)
      }, currentWk, careerTeam?.name || c.teamName || '', false, seasonState?.season || 1);
    });

    // Sincronizar ligas, copas europeas y resolución de Gran Final tras Tercer Puesto en C2
    const latestExpCl = getLatestExpectedCupMatchdayUpToWeek('C1', currentWk);
    const latestExpUel = getLatestExpectedCupMatchdayUpToWeek('C3', currentWk);
    const latestExpUecl = getLatestExpectedCupMatchdayUpToWeek('C4', currentWk);
    const expLeagueMd = getLeagueMatchdayForWeek(currentWk);
    const weekData = getSemanaCalendario(currentWk);
    const hasLeagueThisWeek = weekData?.fixtures?.some(f => f.competicion === 'LIGA' && f.esPartido);

    setComps(prev => {
      const next = { ...prev };
      if (autoFinishedC2) {
        next['C2'] = autoFinishedC2;
      }
      if (hasLeagueThisWeek && expLeagueMd !== null) {
        LEAGUE_IDS.forEach(compId => {
          const comp = next[compId];
          if (!comp || comp.type !== 'league') return;
          let upd = { ...comp };
          const runDiv = (teamsKey: string, mdKey: string, histKey: string, winKey: string, targetDiv: 1 | 2 | 3) => {
            let guard = 0;
            const total = divTotalRounds(upd[teamsKey]);
            while ((upd[mdKey] || 0) < expLeagueMd && (upd[mdKey] || 0) < total && guard++ < 40) {
              const prevMd = upd[mdKey] || 0;
              const res = simulateDivisionMatchday(upd[teamsKey], upd[mdKey] || 0, upd[histKey] || [], compId, targetDiv);
              if (!res || res.nextMatchday === prevMd) break;
              upd = {
                ...upd,
                [teamsKey]: res.updatedTeams,
                [mdKey]: res.nextMatchday,
                [histKey]: res.newHistory,
                [winKey]: res.isFinished ? true : upd[winKey]
              };
              if (res.isFinished) break;
            }
          };
          runDiv('teams', 'matchday', 'history', 'showWinner', 1);
          runDiv('teams2', 'matchday2', 'history2', 'showWinner2', 2);
          runDiv('teams3', 'matchday3', 'history3', 'showWinner3', 3);
          next[compId] = upd;
        });
      }
      let c1 = next['C1'];
      if (c1 && c1.teams?.length && !isCupTournamentFinished(c1) && (c1.matchday || 0) < latestExpCl) {
        let guard = 0;
        while ((c1.matchday || 0) < latestExpCl && !isCupTournamentFinished(c1) && guard++ < 20) {
          const prevMd = c1.matchday;
          c1 = simulateSingleCupStage(c1, 'C1');
          if (c1.matchday === prevMd) break;
        }
        next['C1'] = c1;
      }
      let c3 = next['C3'];
      const isClDone = !c1 || c1.phase !== 'groups' || (c1.matchday || 0) >= 6;
      const isC3Swiss = isSwissCustomComp(c3);
      if (!isC3Swiss && isClDone && c1 && Array.isArray(c1.groups) && c3) {
        c3 = syncChampionsRepescadosToUEL(c1, c3);
      }
      if (c3 && c3.teams?.length && !isCupTournamentFinished(c3) && (isC3Swiss || c3.phase === 'Dieciseisavos' || isClDone) && (c3.matchday || 0) < latestExpUel) {
        let guard = 0;
        while ((c3.matchday || 0) < latestExpUel && !isCupTournamentFinished(c3) && guard++ < 20) {
          const prevMd = c3.matchday;
          c3 = simulateSingleCupStage(c3, 'C3', c1);
          if (c3.matchday === prevMd) break;
        }
        next['C3'] = c3;
      }
      let c4 = next['C4'];
      if (c4 && c4.teams?.length && !isCupTournamentFinished(c4) && (c4.matchday || 0) < latestExpUecl) {
        let guard = 0;
        while ((c4.matchday || 0) < latestExpUecl && !isCupTournamentFinished(c4) && guard++ < 20) {
          const prevMd = c4.matchday;
          c4 = simulateSingleCupStage(c4, 'C4');
          if (c4.matchday === prevMd) break;
        }
        next['C4'] = c4;
      }
      return next;
    });

    if (autoFinishedC2 && isCupTournamentFinished(autoFinishedC2)) {
      const autoWcWinner = resolveCupFinalWinnerTeam(autoFinishedC2);
      if (autoWcWinner) {
        archiveCompetition('C2', 1, autoWcWinner, autoFinishedC2);
      }
    }

    if (wcAdvancePlan.shouldAdvanceWeek) {
      const nextWk = Math.min(43, currentWk + 1);
      const nextGlobalMd = getLeagueMatchdayForWeek(nextWk) || (expLeagueMd ? Math.min(38, expLeagueMd + 1) : Math.min(38, globalMatchday));
      setSeasonState(s => ({
        ...s,
        currentWeek: nextWk,
        globalMatchday: nextGlobalMd
      }));
      notifyWeekEntry(nextWk);
    }

    setMatchState(null);
    if (view === 'careerMatch') {
      setView('career');
    }
  };

  // Ejecución de partido simulado de Copa del Mundo
  const executeCareerWcSimulatedMatch = (
    injuryAttr: 'att' | 'opp' | 'def' | null,
    trainingFeedback: any,
    extraTrainingPe: number,
    nextImmunityWeeks: number | null,
    injuryOccurredInSim: boolean,
    c2CompOverride: any = null
  ): boolean => {
    const c2Comp = c2CompOverride || compsRef.current['C2'] || comps['C2'];
    if (!c2Comp?.teams?.length || !careerTeam) return false;

    const myWcTeam = c2Comp.teams.find((t: any) => t.id === career.teamId || t.name === careerTeam.name);
    if (!myWcTeam) return false;

    const phase = c2Comp.phase || 'groups';
    const matchday = c2Comp.matchday || 0;
    const baseTeamStats = {
      att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
      opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
      def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
    };
    const tactic = career.tactic ? { ...career.tactic } : { ...baseTeamStats };
    const myFinalStats = { ...tactic };
    if (injuryAttr) {
      myFinalStats[injuryAttr] = Math.max(1, (myFinalStats[injuryAttr] || baseTeamStats[injuryAttr] || 1) - 1);
    }

    let home: any = null;
    let away: any = null;
    let isCareerHome = true;
    let simWcRerollAvailable = false;

    if (phase === 'groups') {
      const userGroup = c2Comp.groups?.find((g: any) => g.teamIds?.includes(myWcTeam.id)) || c2Comp.groups?.[0];
      if (!userGroup) return false;
      const groupTeams = c2Comp.teams.filter((t: any) => userGroup.teamIds?.includes(t.id));
      const rounds = generateLeagueSchedule(groupTeams, false);
      const currentRound = rounds[matchday % 3] || [];
      const match = currentRound.find((m: any) => m.homeId === myWcTeam.id || m.awayId === myWcTeam.id);
      if (!match) return false;

      const rawHome = c2Comp.teams.find((t: any) => t.id === match.homeId);
      const rawAway = c2Comp.teams.find((t: any) => t.id === match.awayId);
      const isHome = match.homeId === myWcTeam.id;
      isCareerHome = isHome;
      const wcRival = isHome ? rawAway : rawHome;
      const { resolvedStats, moraleMods } = resolveCareerPreMatchContext({
        careerObj: career,
        effectiveTactic: myFinalStats,
        baseStats: baseTeamStats,
        myName: careerTeam.name,
        rivalName: wcRival?.name,
        rivalStrength: (wcRival?.att || 0) + (wcRival?.opp || 0) + (wcRival?.def || 0)
      });
      simWcRerollAvailable = moraleMods.rerollAvailable;
      const myTeamResolved = {
        ...(isHome ? rawHome : rawAway),
        ...resolvedStats,
        color1: careerTeam.color1,
        color2: careerTeam.color2,
        isFlag: true
      };
      home = isHome ? myTeamResolved : rawHome;
      away = isHome ? rawAway : myTeamResolved;
    } else if (['Octavos', 'Cuartos', 'Semis', 'TercerPuesto', 'Final'].includes(phase)) {
      const bracketMatches = Array.isArray(c2Comp.bracket?.[phase])
        ? c2Comp.bracket[phase]
        : [c2Comp.bracket?.[phase]].filter(Boolean);
      const match = bracketMatches.find((m: any) => m && (m.hId === myWcTeam.id || m.aId === myWcTeam.id));
      if (!match) return false;

      const rawHome = c2Comp.teams.find((t: any) => t.id === match.hId);
      const rawAway = c2Comp.teams.find((t: any) => t.id === match.aId);
      const isHome = match.hId === myWcTeam.id;
      isCareerHome = isHome;
      const wcRival = isHome ? rawAway : rawHome;
      const { resolvedStats, moraleMods } = resolveCareerPreMatchContext({
        careerObj: career,
        effectiveTactic: myFinalStats,
        baseStats: baseTeamStats,
        myName: careerTeam.name,
        rivalName: wcRival?.name,
        rivalStrength: (wcRival?.att || 0) + (wcRival?.opp || 0) + (wcRival?.def || 0)
      });
      simWcRerollAvailable = moraleMods.rerollAvailable;
      const myTeamResolved = {
        ...(isHome ? rawHome : rawAway),
        ...resolvedStats,
        color1: careerTeam.color1,
        color2: careerTeam.color2,
        isFlag: true
      };
      home = isHome ? myTeamResolved : rawHome;
      away = isHome ? rawAway : myTeamResolved;
    }

    if (!home || !away) return false;

    const { sh: simH, sa: simA, moraleRerollUsed, moraleRerollSavedGoal } = simMatchGoalsWithMorale({
      oppH: home.opp,
      attH: home.att,
      defA: away.def,
      oppA: away.opp,
      attA: away.att,
      defH: home.def,
      userSide: isCareerHome ? 'H' : 'A',
      rerollAvailable: simWcRerollAvailable
    });
    let penalties: any = null;
    if (phase !== 'groups' && simH === simA) {
      penalties = simPenaltyShootout(home.att, away.def, away.att, home.def);
    }

    finishCareerWcMatch(simH, simA, penalties, { home, away }, trainingFeedback, extraTrainingPe, nextImmunityWeeks, injuryOccurredInSim, {
      moraleRerollUsed,
      moraleRerollSavedGoal
    }, c2Comp);
    return true;
  };

  // Simulación rápida de partido de Copa del Mundo en modo carrera
  const simulateCareerWcMatch = (): boolean => {
    const latestComps = compsRef.current;
    let c2Comp = latestComps['C2'];
    if (!c2Comp?.teams?.length || !c2Comp?.groups?.length) {
      const autoWc = getAutoFillData('C2', latestComps, careerTeam?.name ? [careerTeam.name] : []);
      if (autoWc) {
        const mine = careerTeam?.name ? (autoWc.teams || []).find((t: any) => t.id === career.teamId || t.name === careerTeam.name) : null;
        c2Comp = {
          ...latestComps['C2'],
          ...autoWc,
          id: 'C2',
          name: latestComps['C2']?.name || 'Copa del Mundo',
          type: 'cup',
          isWorldCup: true,
          phase: 'groups',
          matchday: 0,
          showWinner: false,
          careerTeamName: careerTeam?.name || null,
          careerTeamId: mine?.id || career.teamId || null,
          userTeamId: mine?.id || autoWc.userTeamId
        };
        compsRef.current = { ...latestComps, C2: c2Comp };
        setComps(prev => ({ ...prev, C2: c2Comp }));
      }
    }

    if (!c2Comp?.teams?.length || !careerTeam) return false;

    let trainingFeedback: any = null;
    let newImmunityWeeks = career.medicalImmunityWeeks || 0;
    let extraTrainingPe = 0;
    let injuryOccurredInSim = false;
    let injuryAttr: 'att' | 'opp' | 'def' | null = null;

    if (!hasTrainedForMatchKey(career, wcMatchKey || currentMatchKey, careerMd)) {
      const die = roll1D6();
      const simTrainStrength = Math.max(career.baseDist?.att || 1, careerTeam.att || 1)
        + Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1)
        + Math.max(career.baseDist?.def || 1, careerTeam.def || 1);
      if (die === 1 || die === 2) {
        const drillPe = trainingDrillPeForStrength(die, simTrainStrength);
        extraTrainingPe = drillPe;
        trainingFeedback = {
          simulated: true,
          die,
          peGained: drillPe,
          injuryOccurred: false,
          immunityPrevented: false,
          message: drillPe > 0
            ? (die === 1 ? `¡Entrenamiento mundialista de alto nivel! +${drillPe} PE ganados.` : `¡Buena concentración FIFA! +${drillPe} PE ganado.`)
            : 'Sesión internacional intensa sin PE extra (plantilla de élite).'
        };
      } else if (die >= 3 && die <= 5) {
        trainingFeedback = { simulated: true, die, peGained: 0, injuryOccurred: false, immunityPrevented: false, message: 'Sesión internacional sin incidencias.' };
      } else if (die === 6) {
        const base = {
          att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
          opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
          def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
        };
        const tactic = career.tactic ? { ...career.tactic } : { ...base };
        const attrs: Array<'att' | 'opp' | 'def'> = ['att', 'opp', 'def'].filter(a => (tactic[a] || 1) > 1) as any;
        const affected: 'att' | 'opp' | 'def' = attrs.length > 0 ? attrs[Math.floor(Math.random() * attrs.length)] : 'att';
        const attrLabels = { att: 'Ataque (ATT)', opp: 'Ocasiones (OPP)', def: 'Defensa (DEF)' };

        if (newImmunityWeeks > 0) {
          trainingFeedback = { simulated: true, die: 6, peGained: 0, injuryOccurred: true, immunityPrevented: true, message: `🛡️ ¡Inmunidad Médica (${newImmunityWeeks} sem.) evitó la baja!` };
        } else if (view !== 'career') {
          trainingFeedback = { simulated: true, die: 6, peGained: 0, peCost: 0, physioPaid: false, injuryOccurred: true, immunityPrevented: false, statLost: attrLabels[affected], newImmunityWeeks: 3, message: `Baja aceptada: -1 ${attrLabels[affected]}.` };
          injuryAttr = affected;
          injuryOccurredInSim = true;
          newImmunityWeeks = 3;
        } else {
          setSimulationInjuryAlert({
            affectedAttr: affected,
            attrLabel: attrLabels[affected],
            die: 6,
            physioCost: 30,
            categoryLabel: 'Copa del Mundo · Selección Nacional',
            isWorldCup: true
          });
          return true;
        }
      }
    } else if (career.lastTrainingResult) {
      trainingFeedback = career.lastTrainingResult;
      if (isInjuryValidForScope(career.activeInjury, { scope: 'C2', matchKey: wcMatchKey })) {
        injuryAttr = career.activeInjury.attr;
        injuryOccurredInSim = true;
      }
    }

    if (trainingFeedback?.simulated && trainingFeedback?.die) {
      const df = computeTrainingFatigueDelta({ die: trainingFeedback.die, injuryOccurred: injuryOccurredInSim });
      trainingFeedback = { ...trainingFeedback, fatigueDelta: df.delta };
    }
    return executeCareerWcSimulatedMatch(injuryAttr, trainingFeedback, extraTrainingPe, newImmunityWeeks, injuryOccurredInSim, c2Comp);
  };

  // Inicia un partido de UEFA Europa League para el equipo del modo carrera con dados en directo
  const startCareerUelMatch = () => {
    const latestComps = compsRef.current;
    let uelComp = latestComps['C3'];
    if (!uelComp?.teams?.length) {
      const autoData = getAutoFillData('C3', latestComps);
      if (autoData) {
        uelComp = { ...latestComps['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' };
        compsRef.current = { ...latestComps, C3: uelComp };
        setComps(prev => ({ ...prev, C3: uelComp }));
      }
    }

    if (!uelComp?.teams?.length || !careerTeam) return;

    const careerUelTeam = uelComp.teams.find(t => t.name === careerTeam.name);
    if (!careerUelTeam) return;

    const phase = uelComp.phase || 'swiss';
    const matchday = uelComp.matchday || 0;
    const isSwiss = phase === 'swiss';

    const clComp = comps['C1'];
    const isClGroupsFinished = Boolean(!clComp || clComp.phase !== 'groups' || (clComp.matchday || 0) >= 6);
    if (!isSwiss && phase !== 'Dieciseisavos' && !isClGroupsFinished) return;

    const baseTeamStats = {
      att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
      opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
      def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
    };
    const tactic = career.tactic ? { ...career.tactic } : { ...baseTeamStats };
    const myFinalStats = { ...tactic };
    if (isInjuryValidForScope(career.activeInjury, { scope: 'C3', matchKey: uelMatchKey })) {
      const attr = career.activeInjury.attr as 'att' | 'opp' | 'def';
      if (attr) myFinalStats[attr] = Math.max(1, (myFinalStats[attr] || 1) - 1);
    }

    let match: any = null;
    let isVuelta = false;
    let homeId: any = null;
    let awayId: any = null;
    if (isSwiss) {
      const round = Array.isArray(uelComp.swissSchedule?.[matchday]) ? uelComp.swissSchedule[matchday] : [];
      match = round.find((m: any) => m && (String(m.homeId) === String(careerUelTeam.id) || String(m.awayId) === String(careerUelTeam.id)));
      if (!match) return;
      homeId = match.homeId;
      awayId = match.awayId;
    } else {
      const bracketMatches = Array.isArray(uelComp.bracket?.[phase])
        ? uelComp.bracket[phase]
        : [uelComp.bracket?.[phase]].filter(Boolean);
      match = bracketMatches.find((m: any) => m && (m.hId === careerUelTeam.id || m.aId === careerUelTeam.id));
      if (!match) return;
      isVuelta = matchday % 2 !== 0 && phase !== 'Final';
      homeId = isVuelta ? match.aId : match.hId;
      awayId = isVuelta ? match.hId : match.aId;
    }
    const isHome = String(homeId) === String(careerUelTeam.id);

    const fallbackRival = (uelComp.teams || []).find((t: any) => t && t.id !== careerUelTeam.id) || {
      id: 17,
      name: 'Rival Europeo',
      att: 3,
      opp: 3,
      def: 3,
      color1: '#1e3a8a',
      color2: '#f59e0b',
      isFlag: false
    };

    const rawHome = (uelComp.teams || []).find((t: any) => t && String(t.id) === String(homeId)) || (isHome ? careerUelTeam : fallbackRival);
    const rawAway = (uelComp.teams || []).find((t: any) => t && String(t.id) === String(awayId)) || (!isHome ? careerUelTeam : fallbackRival);
    const uelRival = isHome ? rawAway : rawHome;
    const { resolvedStats, moraleMods: uelMoraleMods, fatigueMods: uelFatigueMods, preMatchLogs } = resolveCareerPreMatchContext({
      careerObj: career,
      effectiveTactic: myFinalStats,
      baseStats: baseTeamStats,
      myName: careerTeam.name,
      rivalName: uelRival?.name,
      rivalStrength: (uelRival?.att || 0) + (uelRival?.opp || 0) + (uelRival?.def || 0)
    });

    const myTeamResolved = {
      ...(isHome ? rawHome : rawAway),
      ...resolvedStats,
      name: careerTeam.name,
      color1: careerTeam.color1,
      color2: careerTeam.color2,
      isFlag: careerTeam.isFlag
    };

    const home = isHome ? myTeamResolved : rawHome;
    const away = isHome ? rawAway : myTeamResolved;

    let aggregate = null;
    if (!isSwiss && isVuelta && match.sh !== null && match.sa !== null) {
      aggregate = { sh: match.sa, sa: match.sh };
    }

    setMatchState(null);
    setMatchState({
      home,
      away,
      scoreH: 0,
      scoreA: 0,
      oppH: home.opp,
      oppA: away.opp,
      turn: 'H',
      phase: 'att',
      lastDie: null,
      logs: [
        `🟠 UEFA Europa League · ${isSwiss ? `Jornada ${matchday + 1} (Fase Liga)` : `${phase}${isVuelta ? ' (Vuelta)' : phase === 'Final' ? ' (Gran Final)' : ' (Ida)'}`}: ${home.name} vs ${away.name}.`,
        ...preMatchLogs
      ],
      penalties: null,
      finished: false,
      careerMatch: true,
      careerUelMatch: true,
      isKnockout: !isSwiss,
      isVuelta,
      aggregate,
      isEuropaLeague: true,
      uelPhase: phase,
      userSide: isHome ? 'H' : 'A',
      careerMoraleRerollAvailable: uelMoraleMods.rerollAvailable,
      careerMoraleRerollBlockedByFatigue: uelMoraleMods.blockedByFatigue,
      careerMoraleRerollUsed: false,
      careerMoraleCrisisDefPenalty: uelMoraleMods.crisisDefPenalty,
      careerFatigueScore: uelFatigueMods.status.score,
      careerFatigueRotation: uelFatigueMods.rotationApplied,
      pendingMoraleReroll: null
    });
    setView('careerMatch');
  };

  // Finaliza un partido de UEFA Europa League del modo carrera
  const finishCareerUelMatch = (
    scoreH: number,
    scoreA: number,
    penalties: any = null,
    simulatedTeams: { home: any; away: any } | null = null,
    trainingFeedback: any = null,
    extraTrainingPe: number = 0,
    nextImmunityWeeks: number | null = null,
    injuryOccurredInSim: boolean = false,
    moraleSimInfo: { moraleRerollUsed?: boolean; moraleRerollSavedGoal?: boolean } | null = null,
    uelCompOverride: any = null
  ) => {
    const uelComp = uelCompOverride || compsRef.current['C3'] || comps['C3'];
    if (!uelComp || !careerTeam) {
      setMatchState(null);
      setView('career');
      return;
    }

    const careerUelTeam = uelComp.teams.find(t => t.name === careerTeam.name);

    const activeHome = simulatedTeams?.home || matchState?.home;
    const activeAway = simulatedTeams?.away || matchState?.away;
    const isHome = activeHome?.id === careerUelTeam?.id;
    const rivalName = isHome ? activeAway?.name : activeHome?.name;
    const currentPhase = uelComp.phase || 'Dieciseisavos';

    // 1. Procesar la ronda en el torneo global C3
    processCupRound(
      {
        home: activeHome,
        away: activeAway,
        scoreH,
        scoreA,
        penalties
      },
      'C3',
      false,
      uelComp
    );

    // 2. Recompensas por partido en UEFA Europa League (con resolución de penaltis)
    const uelOwnStrengthPre = Math.max(career.baseDist?.att || 1, careerTeam.att || 1)
      + Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1)
      + Math.max(career.baseDist?.def || 1, careerTeam.def || 1);
    const uelRivalTeamPre = isHome ? activeAway : activeHome;
    const uelRivalStrengthPre = (uelRivalTeamPre?.att || 0) + (uelRivalTeamPre?.opp || 0) + (uelRivalTeamPre?.def || 0);
    const uelOutcome = resolveCareerCupMatchOutcome({
      competitionType: 'europa',
      phase: currentPhase,
      isHome,
      scoreH,
      scoreA,
      penalties,
      ownStrength: uelOwnStrengthPre,
      rivalStrength: uelRivalStrengthPre
    });
    const { myGf, myGa, rewardResult: result, matchPeGained, repGained, isChampion: isUelWinner, shootoutWon, shootoutLost, myPen, rivalPen } = uelOutcome;
    const totalPeGained = Math.max(0, matchPeGained + extraTrainingPe);
    const activeWeek = seasonState.currentWeek || 1;

    setCareer(c => {
      const cleanBase = {
        att: Math.max(c.baseDist?.att || 1, careerTeam.att || 1),
        opp: Math.max(c.baseDist?.opp || 1, careerTeam.opp || 1),
        def: Math.max(c.baseDist?.def || 1, careerTeam.def || 1)
      };
      const newRep = Math.max(0, Math.min(100, Math.round(((c.reputation || 10) + repGained) * 10) / 10));
      const newStats = accumulateCareerStats(c.stats, {
        matches: 1,
        wins: result === 'W' ? 1 : 0,
        draws: result === 'D' ? 1 : 0,
        losses: result === 'L' ? 1 : 0,
        gf: myGf,
        ga: myGa
      });

      const injuryHappened = injuryOccurredInSim || isInjuryValidForScope(c.activeInjury, { scope: 'C3', matchKey: uelMatchKey });
      const resolvedImmunity = nextImmunityWeeks !== null && nextImmunityWeeks !== undefined
        ? nextImmunityWeeks
        : injuryHappened
        ? 3
        : Math.max(0, (c.medicalImmunityWeeks || 0) - 1);

      const rivalTeamObj = isHome ? activeAway : activeHome;
      const myStrength = cleanBase.att + cleanBase.opp + cleanBase.def;
      const rivalStrength = (rivalTeamObj?.att || 0) + (rivalTeamObj?.opp || 0) + (rivalTeamObj?.def || 0);
      const uelRerollUsedFlag = Boolean(moraleSimInfo?.moraleRerollUsed ?? matchState?.careerMoraleRerollUsed);
      const cStreaks = extractRecentStreakFromSeasonLog(c.seasonLog || []);
      const isUelDerby = Boolean(careerTeam?.name && rivalName && findDerby(careerTeam.name, rivalName));
      const moraleUpdate = computePostMatchMoraleUpdate({
        currentMorale: c.morale ?? MORALE_DEFAULT,
        tier: c.tier || 1,
        result,
        isHome,
        myGf,
        myGa,
        myStrength,
        rivalStrength,
        competitionType: 'europa',
        ultimoAlientoUsed: uelRerollUsedFlag,
        moraleRerollSavedGoal: Boolean(moraleSimInfo?.moraleRerollSavedGoal),
        isDerby: isUelDerby,
        isKnockout: true,
        wonOnPenalties: Boolean(shootoutWon),
        streakWinsBefore: cStreaks.streakWinsBefore,
        streakLossesBefore: cStreaks.streakLossesBefore,
        pendingTalk: c.pendingMoraleTalk || null
      });
      const preMatchFatigueBase = (!hasTrainedForMatchKey(c, uelMatchKey || currentMatchKey, careerMd) && trainingFeedback?.simulated && typeof trainingFeedback?.fatigueDelta === 'number')
        ? Math.min(100, Math.max(0, (c.fatigue || 0) + trainingFeedback.fatigueDelta))
        : (c.fatigue || 0);
      const preMoraleStatus = getMoraleStatus(c.morale);
      const fatigueUpdate = computePostMatchFatigueUpdate({
        currentFatigue: preMatchFatigueBase,
        competitionType: 'europa',
        isKnockout: true,
        wentToPenalties: Boolean(penalties && penalties.scoreH != null),
        isCongestedWeek: c.lastMatchWeek === activeWeek,
        rotationApplied: Boolean(c.fatigueRotationActive),
        moraleRecoveryBonus: preMoraleStatus.euphoricSustainedBonus ? 3 : 0,
        crisisFatigueWear: preMoraleStatus.isCrisis ? 4 : 0
      });
      const nextMomentum = moraleUpdate.talkBoardWinBonus > 0
        ? Math.min(4, (c.boardMoraleMomentum || 0) + moraleUpdate.talkBoardWinBonus)
        : Math.trunc((c.boardMoraleMomentum || 0) * 0.5);

      const clearedUelInjury = clearActiveInjuryForScope(c.activeInjury, 'C3');
      const extremeUelPunishment = resolvePostMatchExtremeFatiguePunishment({
        preMatchFatigue: preMatchFatigueBase,
        rotationApplied: Boolean(c.fatigueRotationActive),
        medicalImmunityWeeks: resolvedImmunity,
        hasExistingInjury: Boolean(clearedUelInjury)
      });
      const resolvedUelMorale = Math.max(0, moraleUpdate.nextMorale - extremeUelPunishment.moralePenalty);
      const resolvedUelMoraleDelta = moraleUpdate.delta - extremeUelPunishment.moralePenalty;
      const resolvedUelMoraleReason = extremeUelPunishment.moralePenalty > 0
        ? `${moraleUpdate.reason} (-${extremeUelPunishment.moralePenalty}% fatiga extrema)`
        : moraleUpdate.reason;

      return attachWeeklyDilemmaIfEligible({
        ...c,
        pe: Math.max(0, (c.pe || 0) + totalPeGained),
        seasonPeEarned: (c.seasonPeEarned || 0) + Math.max(0, matchPeGained + Math.max(0, extraTrainingPe || 0)),
        reputation: newRep,
        activeInjury: extremeUelPunishment.injury || clearedUelInjury,
        medicalImmunityWeeks: extremeUelPunishment.injury ? 3 : resolvedImmunity,
        ...markTrainedForMatchKey(c, uelMatchKey || currentMatchKey, careerMd),
        uelChampion: isUelWinner ? true : c.uelChampion,
        baseDist: cleanBase,
        tactic: cleanBase,
        morale: resolvedUelMorale,
        moraleTalkCooldown: Math.max(0, (c.moraleTalkCooldown || 0) - 1),
        ultimoAlientoCooldown: uelRerollUsedFlag
          ? getUltimoAlientoCooldown(c.tier || 1, myStrength)
          : Math.max(0, (c.ultimoAlientoCooldown || 0) - 1),
        pendingMoraleTalk: null,
        boardMoraleMomentum: nextMomentum,
        fatigue: fatigueUpdate.nextFatigue,
        lastMatchWeek: activeWeek,
        lastFatigueEvent: {
          delta: fatigueUpdate.delta,
          reason: extremeUelPunishment.notice || fatigueUpdate.reason,
          scoreAfter: fatigueUpdate.nextFatigue
        },
        lastMoraleEvent: {
          delta: resolvedUelMoraleDelta,
          reason: resolvedUelMoraleReason,
          source: 'match'
        },
        stats: newStats,
        h2h: rivalName
          ? recordH2HMatch(c.h2h, {
              teamName: careerTeam.name,
              rivalName,
              myGf,
              myGa,
              isHome,
              season: seasonState.season || 1,
              competition: 'Europa League',
              phase: uelPhaseLabel(currentPhase),
              myPen: penalties?.scoreH != null && penalties?.scoreA != null ? myPen : null,
              rivalPen: penalties?.scoreH != null && penalties?.scoreA != null ? rivalPen : null
            })
          : c.h2h,
        lastSimulationFeedback: {
          matchday: (uelComp.matchday || 0) + 1,
          isEuropaLeague: true,
          phaseLabel: uelPhaseLabel(currentPhase),
          rivalName: rivalName || 'Rival Europeo',
          homeName: activeHome?.name || 'Local',
          awayName: activeAway?.name || 'Visitante',
          scoreH,
          scoreA,
          penH: penalties?.scoreH ?? null,
          penA: penalties?.scoreA ?? null,
          isHome,
          myGf,
          myGa,
          result,
          peGained: totalPeGained,
          matchPeGained,
          trainingPeGained: extraTrainingPe,
          trainingFeedback,
          repGained,
          moraleDelta: resolvedUelMoraleDelta,
          moraleAfter: resolvedUelMorale,
          moraleReason: resolvedUelMoraleReason,
          moraleRerollUsed: Boolean(moraleSimInfo?.moraleRerollUsed ?? matchState?.careerMoraleRerollUsed),
          moraleRerollSavedGoal: Boolean(moraleSimInfo?.moraleRerollSavedGoal),
          fatigueDelta: fatigueUpdate.delta,
          fatigueAfter: fatigueUpdate.nextFatigue,
          fatigueReason: fatigueUpdate.reason,
          fatiguePunishmentNotice: extremeUelPunishment.notice,
          rotationUsed: Boolean(c.fatigueRotationActive),
          headline: `🟠 UEFA Europa League · ${uelPhaseLabel(currentPhase)}`,
          uelMatch: {
            rivalName: rivalName || 'Rival Europeo',
            homeName: activeHome?.name || 'Local',
            awayName: activeAway?.name || 'Visitante',
            scoreH,
            scoreA,
            penH: penalties?.scoreH ?? null,
            penA: penalties?.scoreA ?? null,
            isHome,
            myGf,
            myGa,
            result,
            phase: uelPhaseLabel(currentPhase),
            peGained: totalPeGained,
            repGained
          },
          summary: isUelWinner
            ? `🏆 ¡CAMPEÓN DE LA UEFA EUROPA LEAGUE! Vences a ${rivalName} en la Gran Final${shootoutWon ? ` en penaltis (${myPen}-${rivalPen})` : ''}. Ganancia total: +${totalPeGained} PE y +${repGained} reputación.`
            : shootoutWon
            ? `¡Clasificación en penaltis (${myPen}-${rivalPen}) tras el ${myGf}-${myGa} contra ${rivalName}! Sumas +${totalPeGained} PE y +${repGained} reputación.`
            : shootoutLost
            ? `Eliminado en la tanda de penaltis (${myPen}-${rivalPen}) tras el ${myGf}-${myGa} contra ${rivalName} (${repGained} reputación).`
            : result === 'W'
            ? `¡Victoria en Europa League! ${myGf}-${myGa} contra ${rivalName}. Sumas +${totalPeGained} PE y +${repGained} reputación.`
            : result === 'D'
            ? `Empate ${myGf}-${myGa} contra ${rivalName}. Sumas +${totalPeGained} PE y +${repGained} reputación.`
            : `Derrota ${myGf}-${myGa} contra ${rivalName} en la UEFA Europa League (${repGained} reputación).`
        },
        seasonLog: [
          {
            matchday: `UEL - ${uelPhaseLabel(currentPhase)}`,
            isEuropaLeague: true,
            isUel: true,
            phase: currentPhase,
            rival: rivalName,
            homeName: activeHome?.name,
            awayName: activeAway?.name,
            scoreH,
            scoreA,
            penH: penalties?.scoreH ?? null,
            penA: penalties?.scoreA ?? null,
            isHome,
            gf: myGf,
            ga: myGa,
            result,
            rep: repGained,
            pe: totalPeGained,
            moraleRerollUsed: Boolean(moraleSimInfo?.moraleRerollUsed ?? matchState?.careerMoraleRerollUsed),
            moraleRerollSavedGoal: Boolean(moraleSimInfo?.moraleRerollSavedGoal ?? matchState?.careerMoraleRerollSavedGoal)
          },
          ...(c.seasonLog || [])
        ].slice(0, 60)
      }, activeWeek, careerTeam?.name || c.teamName || '', false, seasonState?.season || 1);
    });

    const currentWk = seasonState.currentWeek || 1;
    const weekData = getSemanaCalendario(currentWk);
    const hasChampions = weekData?.fixtures?.some(f => f.competicion === 'CHAMPIONS' && f.esPartido);
    const hasConference = weekData?.fixtures?.some(f => f.competicion === 'CONFERENCE_LEAGUE' && f.esPartido);
    const latestExpCl = getLatestExpectedCupMatchdayUpToWeek('C1', currentWk);
    const latestExpUel = getLatestExpectedCupMatchdayUpToWeek('C3', currentWk);
    const latestExpUecl = getLatestExpectedCupMatchdayUpToWeek('C4', currentWk);
    let workingCompsAfterUel: Record<string, any> = { ...(compsRef.current || comps) };
    const postC1BeforeSync = workingCompsAfterUel['C1'];
    const postC3 = workingCompsAfterUel['C3'] || uelComp;
    const isCareerAliveInC1 = isUserAliveInCupComp(postC1BeforeSync, careerTeam?.name, career?.teamId);
    const c3AfterMatchMd = postC3?.matchday ?? ((uelComp.matchday || 0) + 1);

    let workingUelChanged = false;
    let clWinnerToArchive: any = null;
    let finishedClComp: any = null;

    // Sincronizar Champions League hasta currentWk de forma síncrona (si el usuario no participa activamente en ella)
    if (hasChampions || latestExpCl > (postC1BeforeSync?.matchday || 0)) {
      let c1 = workingCompsAfterUel['C1'];
      if ((!c1 || !c1.teams || c1.teams.length === 0) && latestExpCl > 0) {
        const autoData = getAutoFillData('C1', workingCompsAfterUel);
        if (autoData) {
          c1 = { ...workingCompsAfterUel['C1'], ...autoData, id: 'C1', name: 'Champions League', type: 'cup' };
          workingUelChanged = true;
        }
      }
      if (!isUserAliveInCupComp(c1, careerTeam?.name, career?.teamId) && c1 && c1.teams && c1.teams.length > 0 && !isCupTournamentFinished(c1) && (c1.matchday || 0) < latestExpCl) {
        let guard = 0;
        while ((c1.matchday || 0) < latestExpCl && !isCupTournamentFinished(c1) && guard++ < 20) {
          const prevMd = c1.matchday;
          c1 = simulateSingleCupStage(c1, 'C1');
          if (c1.matchday === prevMd) break;
          workingUelChanged = true;
        }
        if (isCupTournamentFinished(c1)) {
          const resolvedClWinner = resolveCupFinalWinnerTeam(c1);
          if (resolvedClWinner) {
            clWinnerToArchive = resolvedClWinner;
            finishedClComp = c1;
          }
        }
      }
      if (c1 && c1 !== workingCompsAfterUel['C1']) {
        workingCompsAfterUel['C1'] = c1;
        workingUelChanged = true;
      }
    }

    // Sincronizar Conference League hasta currentWk de forma síncrona (si el usuario no participa activamente en ella)
    let ueclWinnerToArchiveInUel: any = null;
    let finishedUeclCompInUel: any = null;
    if (hasConference || latestExpUecl > (workingCompsAfterUel['C4']?.matchday || 0)) {
      let c4 = workingCompsAfterUel['C4'];
      if ((!c4 || !c4.teams || c4.teams.length === 0) && latestExpUecl > 0) {
        const autoData = getAutoFillData('C4', workingCompsAfterUel);
        if (autoData) {
          c4 = { ...workingCompsAfterUel['C4'], ...autoData, id: 'C4', name: 'UEFA Conference League', type: 'cup' };
          workingUelChanged = true;
        }
      }
      if (!isUserAliveInCupComp(c4, careerTeam?.name, career?.teamId) && c4 && c4.teams && c4.teams.length > 0 && !isCupTournamentFinished(c4) && (c4.matchday || 0) < latestExpUecl) {
        let guard = 0;
        while ((c4.matchday || 0) < latestExpUecl && !isCupTournamentFinished(c4) && guard++ < 20) {
          const prevMd = c4.matchday;
          c4 = simulateSingleCupStage(c4, 'C4');
          if (c4.matchday === prevMd) break;
          workingUelChanged = true;
        }
        if (isCupTournamentFinished(c4)) {
          const resolvedUeclWinner = resolveCupFinalWinnerTeam(c4);
          if (resolvedUeclWinner) {
            ueclWinnerToArchiveInUel = resolvedUeclWinner;
            finishedUeclCompInUel = c4;
          }
        }
      }
      if (c4 && c4 !== workingCompsAfterUel['C4']) {
        workingCompsAfterUel['C4'] = c4;
        workingUelChanged = true;
      }
    }

    // Sincronizar Copas Nacionales (NC1..NC8) hasta currentWk de forma síncrona (protegiendo el cruce activo del usuario)
    const currentSeasonForUelSync = seasonState.season || 1;
    const ncWinnersToArchiveInUel: Array<{ ncId: string; nc: any; winner: any }> = [];
    NATIONAL_CUP_IDS.forEach((ncId) => {
      const latestExpNc = getLatestExpectedCupMatchdayUpToWeek(ncId, currentWk);
      const cfg = NATIONAL_CUP_CONFIGS[ncId];
      let nc = workingCompsAfterUel[ncId];
      if (latestExpNc > 0 && (!nc || !nc.teams || nc.teams.length === 0) && workingCompsAfterUel[cfg.leagueId]) {
        nc = buildNationalCupFromLeague(
          workingCompsAfterUel[cfg.leagueId],
          ncId,
          ncId === careerNcId ? (careerTeam?.name || null) : null,
          currentSeasonForUelSync
        );
        if (nc) {
          workingCompsAfterUel[ncId] = nc;
          workingUelChanged = true;
        }
      }
      if (nc && nc.teams?.length > 0 && !isCupTournamentFinished(nc) && (nc.matchday || 0) < latestExpNc) {
        const synced = syncNationalCupToWeekSafe({
          cup: nc,
          ncId,
          targetMatchday: latestExpNc,
          userTeamName: ncId === careerNcId && career?.active && !isDetachedFromCurrentClub(career) ? careerTeam?.name : null,
          userTeamId: ncId === careerNcId && career?.active && !isDetachedFromCurrentClub(career) ? career.teamId : null,
          simulateStage: (cupState, id, override) => simulateSingleCupStage(cupState, id, null, override)
        });
        if (synced.changed) {
          nc = synced.cup;
          workingCompsAfterUel[ncId] = nc;
          workingUelChanged = true;
        }
        if (isCupTournamentFinished(nc)) {
          const resolvedNcWinner = resolveCupFinalWinnerTeam(nc);
          if (resolvedNcWinner) {
            ncWinnersToArchiveInUel.push({ ncId, nc, winner: resolvedNcWinner });
          }
        }
      }
    });

    if (workingUelChanged) {
      compsRef.current = workingCompsAfterUel;
      setComps(workingCompsAfterUel);
    }
    if (clWinnerToArchive && finishedClComp) {
      archiveCompetition('C1', 1, clWinnerToArchive, finishedClComp, true);
    }
    if (ueclWinnerToArchiveInUel && finishedUeclCompInUel) {
      archiveCompetition('C4', 1, ueclWinnerToArchiveInUel, finishedUeclCompInUel, true);
    }
    ncWinnersToArchiveInUel.forEach(({ ncId, nc, winner }) => {
      archiveCompetition(ncId, 1, winner, nc, true);
    });

    const postC1AfterSync = workingCompsAfterUel['C1'] || postC1BeforeSync;
    const isCareerAliveInC1AfterSync = isUserAliveInCupComp(postC1AfterSync, careerTeam?.name, career?.teamId);
    const postC4AfterSync = workingCompsAfterUel['C4'];
    const isCareerAliveInC4AfterSync = isUserAliveInCupComp(postC4AfterSync, careerTeam?.name, career?.teamId);
    const expLeagueMd = getLeagueMatchdayForWeek(currentWk);
    const hasLeagueThisWeek = weekData?.fixtures?.some(f => f.competicion === 'LIGA' && f.esPartido);
    const userLeagueComp = workingCompsAfterUel[career.compId] || comps[career.compId];
    const careerMdNow = (career.div === 3 ? userLeagueComp?.matchday3 : career.div === 2 ? userLeagueComp?.matchday2 : userLeagueComp?.matchday) || 0;
    const userPendingLeagueThisWeek = hasLeagueThisWeek && !careerDivisionFinished && (careerMdNow < (expLeagueMd ?? (careerMdNow + 1)));
    const userPendingClThisWeek = isCareerAliveInC1AfterSync && ((postC1AfterSync?.matchday || 0) < latestExpCl);
    const userPendingUeclThisWeek = isCareerAliveInC4AfterSync && ((postC4AfterSync?.matchday || 0) < latestExpUecl);
    const isStillAliveInUelAfter = isUserAliveInCupComp(postC3, careerTeam?.name, career?.teamId);
    const userStillBehindInUel = isStillAliveInUelAfter && c3AfterMatchMd < latestExpUel && postC3?.phase !== 'Final' && postC3?.phase !== 'Terminado';
    const postNcComp = careerNcId ? workingCompsAfterUel[careerNcId] : null;
    const userPendingNcThisWeek = isUserPendingNationalCupInWeek({
      ncComp: postNcComp,
      ncId: careerNcId,
      currentWeek: currentWk,
      careerActive: Boolean(career?.active),
      detached: isDetachedFromCurrentClub(career),
      teamName: careerTeam?.name,
      teamId: career.teamId
    });

    // Si ya no queda partido pendiente para esta semana, avanzar la semana del calendario y sincronizar el resto de ligas
    if (!userPendingLeagueThisWeek && !userPendingClThisWeek && !userStillBehindInUel && !userPendingUeclThisWeek && !userPendingNcThisWeek) {
      if (hasLeagueThisWeek && expLeagueMd !== null) {
        const leagueSyncedComps = { ...workingCompsAfterUel };
        let changed = false;
        LEAGUE_IDS.forEach(compId => {
          const comp = leagueSyncedComps[compId];
          if (!comp || comp.type !== 'league') return;
          let upd = { ...comp };
          let touched = false;
          const runDiv = (teamsKey: string, mdKey: string, histKey: string, winKey: string, targetDiv: 1 | 2 | 3) => {
            let guard = 0;
            const isUserDivision = career?.active && career.compId === compId && career.div === targetDiv;
            if (isUserDivision && !careerDivisionFinished && ((upd[mdKey] || 0) < expLeagueMd)) return;
            const total = divTotalRounds(upd[teamsKey]);
            while ((upd[mdKey] || 0) < expLeagueMd && (upd[mdKey] || 0) < total && guard++ < 40) {
              const prevMd = upd[mdKey] || 0;
              const res = simulateDivisionMatchday(upd[teamsKey], upd[mdKey] || 0, upd[histKey] || [], compId, targetDiv);
              if (!res || res.nextMatchday === prevMd) break;
              touched = true;
              upd = {
                ...upd,
                [teamsKey]: res.updatedTeams,
                [mdKey]: res.nextMatchday,
                [histKey]: res.newHistory,
                [winKey]: res.isFinished ? true : upd[winKey]
              };
              if (res.isFinished) break;
            }
          };
          runDiv('teams', 'matchday', 'history', 'showWinner', 1);
          runDiv('teams2', 'matchday2', 'history2', 'showWinner2', 2);
          runDiv('teams3', 'matchday3', 'history3', 'showWinner3', 3);
          if (touched) {
            if (leagueSeasonOver(upd)) {
              upd.previousStandings = buildStandingsSnapshot(upd.teams) || upd.previousStandings || null;
              upd.previousStandings2 = buildStandingsSnapshot(upd.teams2) || upd.previousStandings2 || null;
              upd.previousStandings3 = buildStandingsSnapshot(upd.teams3) || upd.previousStandings3 || null;
            }
            leagueSyncedComps[compId] = upd;
            changed = true;
          }
        });
        if (changed) {
          compsRef.current = leagueSyncedComps;
          setComps(leagueSyncedComps);
        }
      }

      const nextWk = Math.min(43, currentWk + 1);
      const nextGlobalMd = getLeagueMatchdayForWeek(nextWk) || (expLeagueMd ? Math.min(38, expLeagueMd + 1) : Math.min(38, globalMatchday));
      setSeasonState(s => ({
        ...s,
        currentWeek: nextWk,
        globalMatchday: nextGlobalMd
      }));
      notifyWeekEntry(nextWk);
    }

    setMatchState(null);
    if (view === 'careerMatch') {
      setView('career');
    }
  };

  const executeCareerUelSimulatedMatch = (
    injuryAttr: 'att' | 'opp' | 'def' | null,
    trainingFeedback: any,
    extraTrainingPe: number,
    nextImmunityWeeks: number | null,
    injuryOccurredInSim: boolean,
    uelCompOverride: any = null
  ): boolean => {
    const latestComps = compsRef.current;
    let uelComp = uelCompOverride || latestComps['C3'] || comps['C3'];
    if (!uelComp?.teams?.length) {
      const autoData = getAutoFillData('C3', latestComps);
      if (autoData) {
        uelComp = { ...latestComps['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' };
        compsRef.current = { ...latestComps, C3: uelComp };
      }
    }
    if (!uelComp?.teams?.length || !careerTeam) return false;

    const careerUelTeam = uelComp.teams.find(t => t.name === careerTeam.name);
    if (!careerUelTeam) return false;

    const phase = uelComp.phase || 'swiss';
    const matchday = uelComp.matchday || 0;
    const isSwiss = phase === 'swiss';

    const clComp = comps['C1'];
    const isClGroupsFinished = Boolean(!clComp || clComp.phase !== 'groups' || (clComp.matchday || 0) >= 6);
    if (!isSwiss && phase !== 'Dieciseisavos' && !isClGroupsFinished) return false;

    const baseTeamStats = {
      att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
      opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
      def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
    };
    const tactic = career.tactic ? { ...career.tactic } : { ...baseTeamStats };
    const myFinalStats = { ...tactic };
    if (injuryAttr) {
      myFinalStats[injuryAttr] = Math.max(1, (myFinalStats[injuryAttr] || baseTeamStats[injuryAttr] || 1) - 1);
    }

    let match: any = null;
    let isVuelta = false;
    let homeId: any = null;
    let awayId: any = null;
    if (isSwiss) {
      const round = Array.isArray(uelComp.swissSchedule?.[matchday]) ? uelComp.swissSchedule[matchday] : [];
      match = round.find((m: any) => m && (String(m.homeId) === String(careerUelTeam.id) || String(m.awayId) === String(careerUelTeam.id)));
      if (!match) return false;
      homeId = match.homeId;
      awayId = match.awayId;
    } else {
      const bracketMatches = Array.isArray(uelComp.bracket?.[phase])
        ? uelComp.bracket[phase]
        : [uelComp.bracket?.[phase]].filter(Boolean);
      match = bracketMatches.find((m: any) => m && (m.hId === careerUelTeam.id || m.aId === careerUelTeam.id));
      if (!match) return false;
      isVuelta = matchday % 2 !== 0 && phase !== 'Final';
      homeId = isVuelta ? match.aId : match.hId;
      awayId = isVuelta ? match.hId : match.aId;
    }
    const isHome = String(homeId) === String(careerUelTeam.id);

    const fallbackRival = (uelComp.teams || []).find((t: any) => t && t.id !== careerUelTeam.id) || {
      id: 17,
      name: 'Rival Europeo',
      att: 3,
      opp: 3,
      def: 3,
      color1: '#1e3a8a',
      color2: '#f59e0b',
      isFlag: false
    };

    const rawHome = (uelComp.teams || []).find((t: any) => t && String(t.id) === String(homeId)) || (isHome ? careerUelTeam : fallbackRival);
    const rawAway = (uelComp.teams || []).find((t: any) => t && String(t.id) === String(awayId)) || (!isHome ? careerUelTeam : fallbackRival);
    const uelRival = isHome ? rawAway : rawHome;
    const { resolvedStats, moraleMods: uelMoraleMods } = resolveCareerPreMatchContext({
      careerObj: career,
      effectiveTactic: myFinalStats,
      baseStats: baseTeamStats,
      myName: careerTeam.name,
      rivalName: uelRival?.name,
      rivalStrength: (uelRival?.att || 0) + (uelRival?.opp || 0) + (uelRival?.def || 0)
    });

    const myTeamResolved = {
      ...(isHome ? rawHome : rawAway),
      ...resolvedStats,
      name: careerTeam.name,
      color1: careerTeam.color1,
      color2: careerTeam.color2,
      isFlag: careerTeam.isFlag
    };

    const home = isHome ? myTeamResolved : rawHome;
    const away = isHome ? rawAway : myTeamResolved;
    if (!home || !away) return false;

    const { sh: simH, sa: simA, moraleRerollUsed, moraleRerollSavedGoal } = simMatchGoalsWithMorale({
      oppH: home.opp,
      attH: home.att,
      defA: away.def,
      oppA: away.opp,
      attA: away.att,
      defH: home.def,
      userSide: isHome ? 'H' : 'A',
      rerollAvailable: uelMoraleMods.rerollAvailable
    });

    let penalties: any = null;
    const leg1H = match?.sh || 0;
    const leg1A = match?.sa || 0;
    const isDraw = isSwiss ? false : phase === 'Final' ? (simH === simA) : isVuelta ? ((leg1H + simA) === (leg1A + simH)) : false;
    if (isDraw) {
      penalties = simPenaltyShootout(home.att, away.def, away.att, home.def);
    }

    finishCareerUelMatch(simH, simA, penalties, { home, away }, trainingFeedback, extraTrainingPe, nextImmunityWeeks, injuryOccurredInSim, {
      moraleRerollUsed,
      moraleRerollSavedGoal
    }, uelComp);
    return true;
  };

  const simulateCareerUelMatch = (): boolean => {
    const latestComps = compsRef.current;
    let uelComp = latestComps['C3'];
    if (!uelComp?.teams?.length) {
      const autoData = getAutoFillData('C3', latestComps);
      if (autoData) {
        uelComp = { ...latestComps['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' };
        compsRef.current = { ...latestComps, C3: uelComp };
        setComps(prev => ({ ...prev, C3: uelComp }));
      }
    }
    if (!uelComp?.teams?.length || !careerTeam) return false;

    let trainingFeedback: any = null;
    let newImmunityWeeks = career.medicalImmunityWeeks || 0;
    let extraTrainingPe = 0;
    let injuryOccurredInSim = false;
    let injuryAttr: 'att' | 'opp' | 'def' | null = null;

    if (!hasTrainedForMatchKey(career, uelMatchKey || currentMatchKey, careerMd)) {
      const die = roll1D6();
      const simTrainStrength = Math.max(career.baseDist?.att || 1, careerTeam.att || 1)
        + Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1)
        + Math.max(career.baseDist?.def || 1, careerTeam.def || 1);
      if (die === 1 || die === 2) {
        const drillPe = trainingDrillPeForStrength(die, simTrainStrength);
        extraTrainingPe = drillPe;
        trainingFeedback = {
          simulated: true,
          die,
          peGained: drillPe,
          injuryOccurred: false,
          immunityPrevented: false,
          message: drillPe > 0
            ? (die === 1 ? `¡Gran sesión táctica de Europa League! +${drillPe} PE ganados.` : `¡Buen entrenamiento para Europa League! +${drillPe} PE ganado.`)
            : 'Sesión de Europa League intensa sin PE extra (plantilla de élite).'
        };
      } else if (die >= 3 && die <= 5) {
        trainingFeedback = {
          simulated: true,
          die,
          peGained: 0,
          injuryOccurred: false,
          immunityPrevented: false,
          message: 'Preparación para Europa League sin incidencias.'
        };
      } else if (die === 6) {
        const base = {
          att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
          opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
          def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
        };
        const tactic = career.tactic ? { ...career.tactic } : { ...base };
        const attrs: Array<'att' | 'opp' | 'def'> = ['att', 'opp', 'def'].filter(a => (tactic[a] || 1) > 1) as any;
        const affected: 'att' | 'opp' | 'def' = attrs.length > 0 ? attrs[Math.floor(Math.random() * attrs.length)] : 'att';
        const attrLabels = { att: 'Ataque (ATT)', opp: 'Ocasiones (OPP)', def: 'Defensa (DEF)' };

        if (newImmunityWeeks > 0) {
          trainingFeedback = {
            simulated: true,
            die: 6,
            peGained: 0,
            injuryOccurred: true,
            immunityPrevented: true,
            message: `🛡️ ¡Inmunidad Médica activa (${newImmunityWeeks} sem.) evitó la sobrecarga en ${attrLabels[affected]}!`
          };
        } else if (view !== 'career') {
          trainingFeedback = {
            simulated: true,
            die: 6,
            peGained: 0,
            peCost: 0,
            physioPaid: false,
            injuryOccurred: true,
            immunityPrevented: false,
            statLost: attrLabels[affected],
            newImmunityWeeks: 3,
            message: `Baja médica: -1 ${attrLabels[affected]} en este partido de Europa League (+3 sem. Inmunidad Médica tras el choque).`
          };
          injuryAttr = affected;
          injuryOccurredInSim = true;
          newImmunityWeeks = 3;
        } else {
          setSimulationInjuryAlert({
            affectedAttr: affected,
            attrLabel: attrLabels[affected],
            die: 6,
            physioCost: 25,
            categoryLabel: 'UEFA Europa League',
            isChampions: false,
            isUel: true
          });
          return true;
        }
      }
    } else if (career.lastTrainingResult) {
      trainingFeedback = career.lastTrainingResult;
      if (isInjuryValidForScope(career.activeInjury, { scope: 'C3', matchKey: uelMatchKey })) {
        injuryAttr = career.activeInjury.attr;
        injuryOccurredInSim = true;
      }
    }

    if (trainingFeedback?.simulated && trainingFeedback?.die) {
      const df = computeTrainingFatigueDelta({ die: trainingFeedback.die, injuryOccurred: injuryOccurredInSim });
      trainingFeedback = { ...trainingFeedback, fatigueDelta: df.delta };
    }
    return executeCareerUelSimulatedMatch(injuryAttr, trainingFeedback, extraTrainingPe, newImmunityWeeks, injuryOccurredInSim, uelComp);
  };

  /* ===================== UEFA CONFERENCE LEAGUE (C4) EN MODO CARRERA ===================== */
  const startCareerUeclMatch = () => {
    const latestComps = compsRef.current;
    let ueclComp = latestComps['C4'];
    if (!ueclComp?.teams?.length) {
      const autoData = getAutoFillData('C4', latestComps);
      if (autoData) {
        ueclComp = { ...latestComps['C4'], ...autoData, id: 'C4', name: 'UEFA Conference League', type: 'cup' };
        compsRef.current = { ...latestComps, C4: ueclComp };
        setComps(prev => ({ ...prev, C4: ueclComp }));
      }
    }

    if (!ueclComp?.teams?.length || !careerTeam) return;

    const careerUeclTeam = ueclComp.teams.find((t: any) => t.name === careerTeam.name);
    if (!careerUeclTeam) return;

    const phase = ueclComp.phase || 'swiss';
    const matchday = ueclComp.matchday || 0;
    const isSwiss = phase === 'swiss';

    const baseTeamStats = {
      att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
      opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
      def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
    };
    const tactic = career.tactic ? { ...career.tactic } : { ...baseTeamStats };
    const myFinalStats = { ...tactic };
    if (isInjuryValidForScope(career.activeInjury, { scope: 'C4', matchKey: ueclMatchKey })) {
      const attr = career.activeInjury.attr as 'att' | 'opp' | 'def';
      if (attr) myFinalStats[attr] = Math.max(1, (myFinalStats[attr] || 1) - 1);
    }

    let match: any = null;
    let isVuelta = false;
    let homeId: any = null;
    let awayId: any = null;
    if (isSwiss) {
      const round = Array.isArray(ueclComp.swissSchedule?.[matchday]) ? ueclComp.swissSchedule[matchday] : [];
      match = round.find((m: any) => m && (String(m.homeId) === String(careerUeclTeam.id) || String(m.awayId) === String(careerUeclTeam.id)));
      if (!match) return;
      homeId = match.homeId;
      awayId = match.awayId;
    } else {
      const bracketMatches = Array.isArray(ueclComp.bracket?.[phase])
        ? ueclComp.bracket[phase]
        : [ueclComp.bracket?.[phase]].filter(Boolean);
      match = bracketMatches.find((m: any) => m && (m.hId === careerUeclTeam.id || m.aId === careerUeclTeam.id));
      if (!match) return;
      isVuelta = matchday % 2 !== 0 && phase !== 'Final';
      homeId = isVuelta ? match.aId : match.hId;
      awayId = isVuelta ? match.hId : match.aId;
    }
    const isHome = String(homeId) === String(careerUeclTeam.id);

    const fallbackRival = (ueclComp.teams || []).find((t: any) => t && t.id !== careerUeclTeam.id) || {
      id: 17,
      name: 'Rival Conference',
      att: 3,
      opp: 3,
      def: 3,
      color1: '#059669',
      color2: '#10b981',
      isFlag: false
    };

    const rawHome = (ueclComp.teams || []).find((t: any) => t && String(t.id) === String(homeId)) || (isHome ? careerUeclTeam : fallbackRival);
    const rawAway = (ueclComp.teams || []).find((t: any) => t && String(t.id) === String(awayId)) || (!isHome ? careerUeclTeam : fallbackRival);
    const ueclRival = isHome ? rawAway : rawHome;
    const { resolvedStats, moraleMods: ueclMoraleMods, fatigueMods: ueclFatigueMods, preMatchLogs } = resolveCareerPreMatchContext({
      careerObj: career,
      effectiveTactic: myFinalStats,
      baseStats: baseTeamStats,
      myName: careerTeam.name,
      rivalName: ueclRival?.name,
      rivalStrength: (ueclRival?.att || 0) + (ueclRival?.opp || 0) + (ueclRival?.def || 0)
    });

    const myTeamResolved = {
      ...(isHome ? rawHome : rawAway),
      ...resolvedStats,
      name: careerTeam.name,
      color1: careerTeam.color1,
      color2: careerTeam.color2,
      isFlag: careerTeam.isFlag
    };

    const home = isHome ? myTeamResolved : rawHome;
    const away = isHome ? rawAway : myTeamResolved;

    let aggregate = null;
    if (!isSwiss && isVuelta && match.sh !== null && match.sa !== null) {
      aggregate = { sh: match.sa, sa: match.sh };
    }

    setMatchState(null);
    setMatchState({
      home,
      away,
      scoreH: 0,
      scoreA: 0,
      oppH: home.opp,
      oppA: away.opp,
      turn: 'H',
      phase: 'att',
      lastDie: null,
      logs: [
        `🟢 UEFA Conference League · ${isSwiss ? `Jornada ${matchday + 1} (Fase Liga)` : `${phase}${isVuelta ? ' (Vuelta)' : phase === 'Final' ? ' (Gran Final)' : ' (Ida)'}`}: ${home.name} vs ${away.name}.`,
        ...preMatchLogs
      ],
      penalties: null,
      finished: false,
      careerMatch: true,
      careerUeclMatch: true,
      isKnockout: !isSwiss,
      isVuelta,
      aggregate,
      isConferenceLeague: true,
      ueclPhase: phase,
      userSide: isHome ? 'H' : 'A',
      careerMoraleRerollAvailable: ueclMoraleMods.rerollAvailable,
      careerMoraleRerollBlockedByFatigue: ueclMoraleMods.blockedByFatigue,
      careerMoraleRerollUsed: false,
      careerMoraleCrisisDefPenalty: ueclMoraleMods.crisisDefPenalty,
      careerFatigueScore: ueclFatigueMods.status.score,
      careerFatigueRotation: ueclFatigueMods.rotationApplied,
      pendingMoraleReroll: null
    });
    setView('careerMatch');
  };

  const finishCareerUeclMatch = (
    scoreH: number,
    scoreA: number,
    penalties: any = null,
    simulatedTeams: { home: any; away: any } | null = null,
    trainingFeedback: any = null,
    extraTrainingPe: number = 0,
    nextImmunityWeeks: number | null = null,
    injuryOccurredInSim: boolean = false,
    moraleSimInfo: { moraleRerollUsed?: boolean; moraleRerollSavedGoal?: boolean } | null = null,
    ueclCompOverride: any = null
  ) => {
    const ueclComp = ueclCompOverride || compsRef.current['C4'] || comps['C4'];
    if (!ueclComp || !careerTeam) {
      setMatchState(null);
      setView('career');
      return;
    }

    const careerUeclTeam = ueclComp.teams.find((t: any) => t.name === careerTeam.name);
    const activeHome = simulatedTeams?.home || matchState?.home;
    const activeAway = simulatedTeams?.away || matchState?.away;
    const isHome = String(activeHome?.id) === String(careerUeclTeam?.id);
    const rivalName = isHome ? activeAway?.name : activeHome?.name;
    const currentPhase = ueclComp.phase || 'swiss';
    const isSwiss = currentPhase === 'swiss';

    processCupRound(
      {
        home: activeHome,
        away: activeAway,
        scoreH,
        scoreA,
        penalties
      },
      'C4',
      false,
      ueclComp
    );

    const ueclOwnStrengthPre = Math.max(career.baseDist?.att || 1, careerTeam.att || 1)
      + Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1)
      + Math.max(career.baseDist?.def || 1, careerTeam.def || 1);
    const ueclRivalTeamPre = isHome ? activeAway : activeHome;
    const ueclRivalStrengthPre = (ueclRivalTeamPre?.att || 0) + (ueclRivalTeamPre?.opp || 0) + (ueclRivalTeamPre?.def || 0);
    const ueclOutcome = resolveCareerCupMatchOutcome({
      competitionType: 'conference',
      phase: currentPhase,
      isHome,
      scoreH,
      scoreA,
      penalties,
      ownStrength: ueclOwnStrengthPre,
      rivalStrength: ueclRivalStrengthPre
    });
    const { myGf, myGa, rewardResult: result, matchPeGained, repGained, isChampion: isUeclWinner, shootoutWon, shootoutLost, myPen, rivalPen } = ueclOutcome;
    const totalPeGained = Math.max(0, matchPeGained + extraTrainingPe);
    const activeWeek = seasonState.currentWeek || 1;

    setCareer(c => {
      const cleanBase = {
        att: Math.max(c.baseDist?.att || 1, careerTeam.att || 1),
        opp: Math.max(c.baseDist?.opp || 1, careerTeam.opp || 1),
        def: Math.max(c.baseDist?.def || 1, careerTeam.def || 1)
      };
      const newRep = Math.max(0, Math.min(100, Math.round(((c.reputation || 10) + repGained) * 10) / 10));
      const newStats = accumulateCareerStats(c.stats, {
        matches: 1,
        wins: result === 'W' ? 1 : 0,
        draws: result === 'D' ? 1 : 0,
        losses: result === 'L' ? 1 : 0,
        gf: myGf,
        ga: myGa
      });

      const injuryHappened = injuryOccurredInSim || isInjuryValidForScope(c.activeInjury, { scope: 'C4', matchKey: ueclMatchKey });
      const resolvedImmunity = nextImmunityWeeks !== null && nextImmunityWeeks !== undefined
        ? nextImmunityWeeks
        : injuryHappened
        ? 3
        : Math.max(0, (c.medicalImmunityWeeks || 0) - 1);

      const rivalTeamObj = isHome ? activeAway : activeHome;
      const myStrength = cleanBase.att + cleanBase.opp + cleanBase.def;
      const rivalStrength = (rivalTeamObj?.att || 0) + (rivalTeamObj?.opp || 0) + (rivalTeamObj?.def || 0);
      const ueclRerollUsedFlag = Boolean(moraleSimInfo?.moraleRerollUsed ?? matchState?.careerMoraleRerollUsed);
      const cStreaks = extractRecentStreakFromSeasonLog(c.seasonLog || []);
      const isUeclDerby = Boolean(careerTeam?.name && rivalName && findDerby(careerTeam.name, rivalName));
      const moraleUpdate = computePostMatchMoraleUpdate({
        currentMorale: c.morale ?? MORALE_DEFAULT,
        tier: c.tier || 1,
        result,
        isHome,
        myGf,
        myGa,
        myStrength,
        rivalStrength,
        competitionType: 'conference',
        ultimoAlientoUsed: ueclRerollUsedFlag,
        moraleRerollSavedGoal: Boolean(moraleSimInfo?.moraleRerollSavedGoal),
        isDerby: isUeclDerby,
        isKnockout: !isSwiss,
        wonOnPenalties: Boolean(shootoutWon),
        streakWinsBefore: cStreaks.streakWinsBefore,
        streakLossesBefore: cStreaks.streakLossesBefore,
        pendingTalk: c.pendingMoraleTalk || null
      });
      const preMatchFatigueBase = (!hasTrainedForMatchKey(c, ueclMatchKey || currentMatchKey, careerMd) && trainingFeedback?.simulated && typeof trainingFeedback?.fatigueDelta === 'number')
        ? Math.min(100, Math.max(0, (c.fatigue || 0) + trainingFeedback.fatigueDelta))
        : (c.fatigue || 0);
      const preMoraleStatus = getMoraleStatus(c.morale);
      const fatigueUpdate = computePostMatchFatigueUpdate({
        currentFatigue: preMatchFatigueBase,
        competitionType: 'conference',
        isKnockout: !isSwiss,
        wentToPenalties: Boolean(penalties && penalties.scoreH != null),
        isCongestedWeek: c.lastMatchWeek === activeWeek,
        rotationApplied: Boolean(c.fatigueRotationActive),
        moraleRecoveryBonus: preMoraleStatus.euphoricSustainedBonus ? 3 : 0,
        crisisFatigueWear: preMoraleStatus.isCrisis ? 4 : 0
      });
      const nextMomentum = moraleUpdate.talkBoardWinBonus > 0
        ? Math.min(4, (c.boardMoraleMomentum || 0) + moraleUpdate.talkBoardWinBonus)
        : Math.trunc((c.boardMoraleMomentum || 0) * 0.5);

      const clearedUeclInjury = clearActiveInjuryForScope(c.activeInjury, 'C4');
      const extremeUeclPunishment = resolvePostMatchExtremeFatiguePunishment({
        preMatchFatigue: preMatchFatigueBase,
        rotationApplied: Boolean(c.fatigueRotationActive),
        medicalImmunityWeeks: resolvedImmunity,
        hasExistingInjury: Boolean(clearedUeclInjury)
      });
      const resolvedUeclMorale = Math.max(0, moraleUpdate.nextMorale - extremeUeclPunishment.moralePenalty);
      const resolvedUeclMoraleDelta = moraleUpdate.delta - extremeUeclPunishment.moralePenalty;
      const resolvedUeclMoraleReason = extremeUeclPunishment.moralePenalty > 0
        ? `${moraleUpdate.reason} (-${extremeUeclPunishment.moralePenalty}% fatiga extrema)`
        : moraleUpdate.reason;

      return attachWeeklyDilemmaIfEligible({
        ...c,
        pe: Math.max(0, (c.pe || 0) + totalPeGained),
        seasonPeEarned: (c.seasonPeEarned || 0) + Math.max(0, matchPeGained + Math.max(0, extraTrainingPe || 0)),
        reputation: newRep,
        activeInjury: extremeUeclPunishment.injury || clearedUeclInjury,
        medicalImmunityWeeks: extremeUeclPunishment.injury ? 3 : resolvedImmunity,
        ...markTrainedForMatchKey(c, ueclMatchKey || currentMatchKey, careerMd),
        ueclChampion: isUeclWinner ? true : c.ueclChampion,
        baseDist: cleanBase,
        tactic: cleanBase,
        morale: resolvedUeclMorale,
        moraleTalkCooldown: Math.max(0, (c.moraleTalkCooldown || 0) - 1),
        ultimoAlientoCooldown: ueclRerollUsedFlag
          ? getUltimoAlientoCooldown(c.tier || 1, myStrength)
          : Math.max(0, (c.ultimoAlientoCooldown || 0) - 1),
        pendingMoraleTalk: null,
        boardMoraleMomentum: nextMomentum,
        fatigue: fatigueUpdate.nextFatigue,
        lastMatchWeek: activeWeek,
        lastFatigueEvent: {
          delta: fatigueUpdate.delta,
          reason: extremeUeclPunishment.notice || fatigueUpdate.reason,
          scoreAfter: fatigueUpdate.nextFatigue
        },
        lastMoraleEvent: {
          delta: resolvedUeclMoraleDelta,
          reason: resolvedUeclMoraleReason,
          source: 'match'
        },
        stats: newStats,
        h2h: rivalName
          ? recordH2HMatch(c.h2h, {
              teamName: careerTeam.name,
              rivalName,
              myGf,
              myGa,
              isHome,
              season: seasonState.season || 1,
              competition: 'Conference League',
              phase: ueclPhaseLabel(currentPhase),
              myPen: penalties?.scoreH != null && penalties?.scoreA != null ? myPen : null,
              rivalPen: penalties?.scoreH != null && penalties?.scoreA != null ? rivalPen : null
            })
          : c.h2h,
        lastSimulationFeedback: {
          matchday: (ueclComp.matchday || 0) + 1,
          isConferenceLeague: true,
          phaseLabel: ueclPhaseLabel(currentPhase),
          rivalName: rivalName || 'Rival Conference',
          homeName: activeHome?.name || 'Local',
          awayName: activeAway?.name || 'Visitante',
          scoreH,
          scoreA,
          penH: penalties?.scoreH ?? null,
          penA: penalties?.scoreA ?? null,
          isHome,
          myGf,
          myGa,
          result,
          peGained: totalPeGained,
          matchPeGained,
          trainingPeGained: extraTrainingPe,
          trainingFeedback,
          repGained,
          moraleDelta: resolvedUeclMoraleDelta,
          moraleAfter: resolvedUeclMorale,
          moraleReason: resolvedUeclMoraleReason,
          moraleRerollUsed: Boolean(moraleSimInfo?.moraleRerollUsed ?? matchState?.careerMoraleRerollUsed),
          moraleRerollSavedGoal: Boolean(moraleSimInfo?.moraleRerollSavedGoal),
          fatigueDelta: fatigueUpdate.delta,
          fatigueAfter: fatigueUpdate.nextFatigue,
          fatigueReason: fatigueUpdate.reason,
          fatiguePunishmentNotice: extremeUeclPunishment.notice,
          rotationUsed: Boolean(c.fatigueRotationActive),
          headline: `🟢 UEFA Conference League · ${ueclPhaseLabel(currentPhase)}`,
          ueclMatch: {
            rivalName: rivalName || 'Rival Conference',
            homeName: activeHome?.name || 'Local',
            awayName: activeAway?.name || 'Visitante',
            scoreH,
            scoreA,
            penH: penalties?.scoreH ?? null,
            penA: penalties?.scoreA ?? null,
            isHome,
            myGf,
            myGa,
            result,
            phase: ueclPhaseLabel(currentPhase),
            peGained: totalPeGained,
            repGained
          },
          summary: isUeclWinner
            ? `🏆 ¡CAMPEÓN DE LA UEFA CONFERENCE LEAGUE! Vences a ${rivalName} en la Gran Final${shootoutWon ? ` en penaltis (${myPen}-${rivalPen})` : ''}. Ganancia total: +${totalPeGained} PE y +${repGained} reputación.`
            : shootoutWon
            ? `¡Clasificación en penaltis (${myPen}-${rivalPen}) tras el ${myGf}-${myGa} contra ${rivalName}! Sumas +${totalPeGained} PE y +${repGained} reputación.`
            : shootoutLost
            ? `Eliminado en la tanda de penaltis (${myPen}-${rivalPen}) tras el ${myGf}-${myGa} contra ${rivalName} (${repGained} reputación).`
            : result === 'W'
            ? `¡Victoria en Conference League! ${myGf}-${myGa} contra ${rivalName}. Sumas +${totalPeGained} PE y +${repGained} reputación.`
            : result === 'D'
            ? `Empate ${myGf}-${myGa} contra ${rivalName}. Sumas +${totalPeGained} PE y +${repGained} reputación.`
            : `Derrota ${myGf}-${myGa} contra ${rivalName} en la UEFA Conference League (${repGained} reputación).`
        },
        seasonLog: [
          {
            matchday: `UECL - ${ueclPhaseLabel(currentPhase)}`,
            isConferenceLeague: true,
            isUecl: true,
            phase: currentPhase,
            rival: rivalName,
            homeName: activeHome?.name,
            awayName: activeAway?.name,
            scoreH,
            scoreA,
            penH: penalties?.scoreH ?? null,
            penA: penalties?.scoreA ?? null,
            isHome,
            gf: myGf,
            ga: myGa,
            result,
            rep: repGained,
            pe: totalPeGained,
            moraleRerollUsed: Boolean(moraleSimInfo?.moraleRerollUsed ?? matchState?.careerMoraleRerollUsed),
            moraleRerollSavedGoal: Boolean(moraleSimInfo?.moraleRerollSavedGoal ?? matchState?.careerMoraleRerollSavedGoal)
          },
          ...(c.seasonLog || [])
        ].slice(0, 60)
      }, activeWeek, careerTeam?.name || c.teamName || '', false, seasonState?.season || 1);
    });

    const currentWk = seasonState.currentWeek || 1;
    const weekData = getSemanaCalendario(currentWk);
    const hasChampions = weekData?.fixtures?.some(f => f.competicion === 'CHAMPIONS' && f.esPartido);
    const hasEuropa = weekData?.fixtures?.some(f => f.competicion === 'EUROPA_LEAGUE' && f.esPartido);
    const latestExpCl = getLatestExpectedCupMatchdayUpToWeek('C1', currentWk);
    const latestExpUel = getLatestExpectedCupMatchdayUpToWeek('C3', currentWk);
    const latestExpUecl = getLatestExpectedCupMatchdayUpToWeek('C4', currentWk);
    let workingCompsAfterUecl: Record<string, any> = { ...(compsRef.current || comps) };
    const postC1BeforeSync = workingCompsAfterUecl['C1'];
    const postC3BeforeSync = workingCompsAfterUecl['C3'];
    const postC4 = workingCompsAfterUecl['C4'] || ueclComp;
    const c4AfterMatchMd = postC4?.matchday ?? ((ueclComp.matchday || 0) + 1);

    let workingUeclChanged = false;
    let clWinnerToArchiveInUecl: any = null;
    let finishedClCompInUecl: any = null;

    // Sincronizar Champions League hasta currentWk de forma síncrona (si el usuario no participa activamente en ella)
    if (hasChampions || latestExpCl > (postC1BeforeSync?.matchday || 0)) {
      let c1 = workingCompsAfterUecl['C1'];
      if ((!c1 || !c1.teams || c1.teams.length === 0) && latestExpCl > 0) {
        const autoData = getAutoFillData('C1', workingCompsAfterUecl);
        if (autoData) {
          c1 = { ...workingCompsAfterUecl['C1'], ...autoData, id: 'C1', name: 'Champions League', type: 'cup' };
          workingUeclChanged = true;
        }
      }
      if (!isUserAliveInCupComp(c1, careerTeam?.name, career?.teamId) && c1 && c1.teams && c1.teams.length > 0 && !isCupTournamentFinished(c1) && (c1.matchday || 0) < latestExpCl) {
        let guard = 0;
        while ((c1.matchday || 0) < latestExpCl && !isCupTournamentFinished(c1) && guard++ < 20) {
          const prevMd = c1.matchday;
          c1 = simulateSingleCupStage(c1, 'C1');
          if (c1.matchday === prevMd) break;
          workingUeclChanged = true;
        }
        if (isCupTournamentFinished(c1)) {
          const resolvedClWinner = resolveCupFinalWinnerTeam(c1);
          if (resolvedClWinner) {
            clWinnerToArchiveInUecl = resolvedClWinner;
            finishedClCompInUecl = c1;
          }
        }
      }
      if (c1 && c1 !== workingCompsAfterUecl['C1']) {
        workingCompsAfterUecl['C1'] = c1;
        workingUeclChanged = true;
      }
    }

    // Sincronizar Europa League hasta currentWk de forma síncrona (si el usuario no participa activamente en ella)
    let uelWinnerToArchiveInUecl: any = null;
    let finishedUelCompInUecl: any = null;
    if (hasEuropa || latestExpUel > (postC3BeforeSync?.matchday || 0)) {
      let c3 = workingCompsAfterUecl['C3'];
      const c1Cur = workingCompsAfterUecl['C1'];
      if ((!c3 || !c3.teams || c3.teams.length === 0) && latestExpUel > 0) {
        const autoData = getAutoFillData('C3', workingCompsAfterUecl);
        if (autoData) {
          c3 = { ...workingCompsAfterUecl['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' };
          workingUeclChanged = true;
        }
      }
      const isClDoneForUel = !c1Cur || c1Cur.phase !== 'groups' || (c1Cur.matchday || 0) >= 6;
      if (!isSwissCustomComp(c3) && isClDoneForUel && c1Cur && Array.isArray(c1Cur.groups) && c3) {
        const syncedC3 = syncChampionsRepescadosToUEL(c1Cur, c3);
        if (syncedC3 !== c3) {
          c3 = syncedC3;
          workingUeclChanged = true;
        }
      }
      const canSimUel = isSwissCustomComp(c3) || !c3 || c3.phase === 'Dieciseisavos' || isClDoneForUel;
      if (canSimUel && !isUserAliveInCupComp(c3, careerTeam?.name, career?.teamId) && c3 && c3.teams && c3.teams.length > 0 && !isCupTournamentFinished(c3) && (c3.matchday || 0) < latestExpUel) {
        let guard = 0;
        while ((c3.matchday || 0) < latestExpUel && !isCupTournamentFinished(c3) && guard++ < 20) {
          const prevMd = c3.matchday;
          c3 = simulateSingleCupStage(c3, 'C3', c1Cur);
          if (c3.matchday === prevMd) break;
          workingUeclChanged = true;
        }
        if (isCupTournamentFinished(c3)) {
          const resolvedUelWinner = resolveCupFinalWinnerTeam(c3);
          if (resolvedUelWinner) {
            uelWinnerToArchiveInUecl = resolvedUelWinner;
            finishedUelCompInUecl = c3;
          }
        }
      }
      if (c3 && c3 !== workingCompsAfterUecl['C3']) {
        workingCompsAfterUecl['C3'] = c3;
        workingUeclChanged = true;
      }
    }

    // Sincronizar Copas Nacionales (NC1..NC8) hasta currentWk de forma síncrona (protegiendo el cruce activo del usuario)
    const currentSeasonForUeclSync = seasonState.season || 1;
    const ncWinnersToArchiveInUecl: Array<{ ncId: string; nc: any; winner: any }> = [];
    NATIONAL_CUP_IDS.forEach((ncId) => {
      const latestExpNc = getLatestExpectedCupMatchdayUpToWeek(ncId, currentWk);
      const cfg = NATIONAL_CUP_CONFIGS[ncId];
      let nc = workingCompsAfterUecl[ncId];
      if (latestExpNc > 0 && (!nc || !nc.teams || nc.teams.length === 0) && workingCompsAfterUecl[cfg.leagueId]) {
        nc = buildNationalCupFromLeague(
          workingCompsAfterUecl[cfg.leagueId],
          ncId,
          ncId === careerNcId ? (careerTeam?.name || null) : null,
          currentSeasonForUeclSync
        );
        if (nc) {
          workingCompsAfterUecl[ncId] = nc;
          workingUeclChanged = true;
        }
      }
      if (nc && nc.teams?.length > 0 && !isCupTournamentFinished(nc) && (nc.matchday || 0) < latestExpNc) {
        const synced = syncNationalCupToWeekSafe({
          cup: nc,
          ncId,
          targetMatchday: latestExpNc,
          userTeamName: ncId === careerNcId && career?.active && !isDetachedFromCurrentClub(career) ? careerTeam?.name : null,
          userTeamId: ncId === careerNcId && career?.active && !isDetachedFromCurrentClub(career) ? career.teamId : null,
          simulateStage: (cupState, id, override) => simulateSingleCupStage(cupState, id, null, override)
        });
        if (synced.changed) {
          nc = synced.cup;
          workingCompsAfterUecl[ncId] = nc;
          workingUeclChanged = true;
        }
        if (isCupTournamentFinished(nc)) {
          const resolvedNcWinner = resolveCupFinalWinnerTeam(nc);
          if (resolvedNcWinner) {
            ncWinnersToArchiveInUecl.push({ ncId, nc, winner: resolvedNcWinner });
          }
        }
      }
    });

    if (workingUeclChanged) {
      compsRef.current = workingCompsAfterUecl;
      setComps(workingCompsAfterUecl);
    }
    if (clWinnerToArchiveInUecl && finishedClCompInUecl) {
      archiveCompetition('C1', 1, clWinnerToArchiveInUecl, finishedClCompInUecl, true);
    }
    if (uelWinnerToArchiveInUecl && finishedUelCompInUecl) {
      archiveCompetition('C3', 1, uelWinnerToArchiveInUecl, finishedUelCompInUecl, true);
    }
    ncWinnersToArchiveInUecl.forEach(({ ncId, nc, winner }) => {
      archiveCompetition(ncId, 1, winner, nc, true);
    });

    const postC1AfterSync = workingCompsAfterUecl['C1'] || postC1BeforeSync;
    const isCareerAliveInC1AfterSync = isUserAliveInCupComp(postC1AfterSync, careerTeam?.name, career?.teamId);
    const postC3AfterSync = workingCompsAfterUecl['C3'] || postC3BeforeSync;
    const isCareerAliveInC3AfterSync = isUserAliveInCupComp(postC3AfterSync, careerTeam?.name, career?.teamId);
    const isClDoneAfterSync = !postC1AfterSync || postC1AfterSync.phase !== 'groups' || (postC1AfterSync.matchday || 0) >= 6;
    const expLeagueMd = getLeagueMatchdayForWeek(currentWk);
    const hasLeagueThisWeek = weekData?.fixtures?.some(f => f.competicion === 'LIGA' && f.esPartido);
    const userLeagueComp = workingCompsAfterUecl[career.compId] || comps[career.compId];
    const careerMdNow = (career.div === 3 ? userLeagueComp?.matchday3 : career.div === 2 ? userLeagueComp?.matchday2 : userLeagueComp?.matchday) || 0;
    const userPendingLeagueThisWeek = hasLeagueThisWeek && !careerDivisionFinished && (careerMdNow < (expLeagueMd ?? (careerMdNow + 1)));
    const userPendingClThisWeek = isCareerAliveInC1AfterSync && ((postC1AfterSync?.matchday || 0) < latestExpCl);
    const userPendingUelThisWeek = isCareerAliveInC3AfterSync && (isSwissCustomComp(postC3AfterSync) || (postC3AfterSync?.phase || 'Dieciseisavos') === 'Dieciseisavos' || isClDoneAfterSync) && ((postC3AfterSync?.matchday || 0) < latestExpUel);
    const isStillAliveInUeclAfter = isUserAliveInCupComp(postC4, careerTeam?.name, career?.teamId);
    const userStillBehindInUecl = isStillAliveInUeclAfter && c4AfterMatchMd < latestExpUecl && postC4?.phase !== 'Final' && postC4?.phase !== 'Terminado';
    const postNcComp = careerNcId ? workingCompsAfterUecl[careerNcId] : null;
    const userPendingNcThisWeek = isUserPendingNationalCupInWeek({
      ncComp: postNcComp,
      ncId: careerNcId,
      currentWeek: currentWk,
      careerActive: Boolean(career?.active),
      detached: isDetachedFromCurrentClub(career),
      teamName: careerTeam?.name,
      teamId: career.teamId
    });

    // Si ya no queda partido pendiente para esta semana, avanzar la semana del calendario y sincronizar el resto de ligas
    if (!userPendingLeagueThisWeek && !userPendingClThisWeek && !userPendingUelThisWeek && !userStillBehindInUecl && !userPendingNcThisWeek) {
      if (hasLeagueThisWeek && expLeagueMd !== null) {
        const leagueSyncedComps = { ...workingCompsAfterUecl };
        let changed = false;
        LEAGUE_IDS.forEach(compId => {
          const comp = leagueSyncedComps[compId];
          if (!comp || comp.type !== 'league') return;
          let upd = { ...comp };
          let touched = false;
          const runDiv = (teamsKey: string, mdKey: string, histKey: string, winKey: string, targetDiv: 1 | 2 | 3) => {
            let guard = 0;
            const isUserDivision = career?.active && career.compId === compId && career.div === targetDiv;
            if (isUserDivision && !careerDivisionFinished && ((upd[mdKey] || 0) < expLeagueMd)) return;
            const total = divTotalRounds(upd[teamsKey]);
            while ((upd[mdKey] || 0) < expLeagueMd && (upd[mdKey] || 0) < total && guard++ < 40) {
              const prevMd = upd[mdKey] || 0;
              const res = simulateDivisionMatchday(upd[teamsKey], upd[mdKey] || 0, upd[histKey] || [], compId, targetDiv);
              if (!res || res.nextMatchday === prevMd) break;
              touched = true;
              upd = {
                ...upd,
                [teamsKey]: res.updatedTeams,
                [mdKey]: res.nextMatchday,
                [histKey]: res.newHistory,
                [winKey]: res.isFinished ? true : upd[winKey]
              };
              if (res.isFinished) break;
            }
          };
          runDiv('teams', 'matchday', 'history', 'showWinner', 1);
          runDiv('teams2', 'matchday2', 'history2', 'showWinner2', 2);
          runDiv('teams3', 'matchday3', 'history3', 'showWinner3', 3);
          if (touched) {
            if (leagueSeasonOver(upd)) {
              upd.previousStandings = buildStandingsSnapshot(upd.teams) || upd.previousStandings || null;
              upd.previousStandings2 = buildStandingsSnapshot(upd.teams2) || upd.previousStandings2 || null;
              upd.previousStandings3 = buildStandingsSnapshot(upd.teams3) || upd.previousStandings3 || null;
            }
            leagueSyncedComps[compId] = upd;
            changed = true;
          }
        });
        if (changed) {
          compsRef.current = leagueSyncedComps;
          setComps(leagueSyncedComps);
        }
      }

      const nextWk = Math.min(43, currentWk + 1);
      const nextGlobalMd = getLeagueMatchdayForWeek(nextWk) || (expLeagueMd ? Math.min(38, expLeagueMd + 1) : Math.min(38, globalMatchday));
      setSeasonState(s => ({
        ...s,
        currentWeek: nextWk,
        globalMatchday: nextGlobalMd
      }));
      notifyWeekEntry(nextWk);
    }

    setMatchState(null);
    if (view === 'careerMatch') {
      setView('career');
    }
  };

  const executeCareerUeclSimulatedMatch = (
    injuryAttr: 'att' | 'opp' | 'def' | null,
    trainingFeedback: any,
    extraTrainingPe: number,
    nextImmunityWeeks: number | null,
    injuryOccurredInSim: boolean,
    ueclCompOverride: any = null
  ): boolean => {
    const latestComps = compsRef.current;
    let ueclComp = ueclCompOverride || latestComps['C4'] || comps['C4'];
    if (!ueclComp?.teams?.length) {
      const autoData = getAutoFillData('C4', latestComps);
      if (autoData) {
        ueclComp = { ...latestComps['C4'], ...autoData, id: 'C4', name: 'UEFA Conference League', type: 'cup' };
        compsRef.current = { ...latestComps, C4: ueclComp };
      }
    }
    if (!ueclComp?.teams?.length || !careerTeam) return false;

    const careerUeclTeam = ueclComp.teams.find((t: any) => t.name === careerTeam.name);
    if (!careerUeclTeam) return false;

    const phase = ueclComp.phase || 'swiss';
    const matchday = ueclComp.matchday || 0;
    const isSwiss = phase === 'swiss';

    const baseTeamStats = {
      att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
      opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
      def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
    };
    const tactic = career.tactic ? { ...career.tactic } : { ...baseTeamStats };
    const myFinalStats = { ...tactic };
    if (injuryAttr) {
      myFinalStats[injuryAttr] = Math.max(1, (myFinalStats[injuryAttr] || baseTeamStats[injuryAttr] || 1) - 1);
    }

    let match: any = null;
    let isVuelta = false;
    let homeId: any = null;
    let awayId: any = null;
    if (isSwiss) {
      const round = Array.isArray(ueclComp.swissSchedule?.[matchday]) ? ueclComp.swissSchedule[matchday] : [];
      match = round.find((m: any) => m && (String(m.homeId) === String(careerUeclTeam.id) || String(m.awayId) === String(careerUeclTeam.id)));
      if (!match) return false;
      homeId = match.homeId;
      awayId = match.awayId;
    } else {
      const bracketMatches = Array.isArray(ueclComp.bracket?.[phase])
        ? ueclComp.bracket[phase]
        : [ueclComp.bracket?.[phase]].filter(Boolean);
      match = bracketMatches.find((m: any) => m && (m.hId === careerUeclTeam.id || m.aId === careerUeclTeam.id));
      if (!match) return false;
      isVuelta = matchday % 2 !== 0 && phase !== 'Final';
      homeId = isVuelta ? match.aId : match.hId;
      awayId = isVuelta ? match.hId : match.aId;
    }
    const isHome = String(homeId) === String(careerUeclTeam.id);

    const fallbackRival = (ueclComp.teams || []).find((t: any) => t && t.id !== careerUeclTeam.id) || {
      id: 17,
      name: 'Rival Conference',
      att: 3,
      opp: 3,
      def: 3,
      color1: '#059669',
      color2: '#10b981',
      isFlag: false
    };

    const rawHome = (ueclComp.teams || []).find((t: any) => t && String(t.id) === String(homeId)) || (isHome ? careerUeclTeam : fallbackRival);
    const rawAway = (ueclComp.teams || []).find((t: any) => t && String(t.id) === String(awayId)) || (!isHome ? careerUeclTeam : fallbackRival);
    const ueclRival = isHome ? rawAway : rawHome;
    const { resolvedStats, moraleMods: ueclMoraleMods } = resolveCareerPreMatchContext({
      careerObj: career,
      effectiveTactic: myFinalStats,
      baseStats: baseTeamStats,
      myName: careerTeam.name,
      rivalName: ueclRival?.name,
      rivalStrength: (ueclRival?.att || 0) + (ueclRival?.opp || 0) + (ueclRival?.def || 0)
    });

    const myTeamResolved = {
      ...(isHome ? rawHome : rawAway),
      ...resolvedStats,
      name: careerTeam.name,
      color1: careerTeam.color1,
      color2: careerTeam.color2,
      isFlag: careerTeam.isFlag
    };

    const home = isHome ? myTeamResolved : rawHome;
    const away = isHome ? rawAway : myTeamResolved;
    if (!home || !away) return false;

    const { sh: simH, sa: simA, moraleRerollUsed, moraleRerollSavedGoal } = simMatchGoalsWithMorale({
      oppH: home.opp,
      attH: home.att,
      defA: away.def,
      oppA: away.opp,
      attA: away.att,
      defH: home.def,
      userSide: isHome ? 'H' : 'A',
      rerollAvailable: ueclMoraleMods.rerollAvailable
    });

    let penalties: any = null;
    const leg1H = match?.sh || 0;
    const leg1A = match?.sa || 0;
    const isDraw = isSwiss ? false : phase === 'Final' ? (simH === simA) : isVuelta ? ((leg1H + simA) === (leg1A + simH)) : false;
    if (isDraw) {
      penalties = simPenaltyShootout(home.att, away.def, away.att, home.def);
    }

    finishCareerUeclMatch(simH, simA, penalties, { home, away }, trainingFeedback, extraTrainingPe, nextImmunityWeeks, injuryOccurredInSim, {
      moraleRerollUsed,
      moraleRerollSavedGoal
    }, ueclComp);
    return true;
  };

  const simulateCareerUeclMatch = (): boolean => {
    const latestComps = compsRef.current;
    let ueclComp = latestComps['C4'];
    if (!ueclComp?.teams?.length) {
      const autoData = getAutoFillData('C4', latestComps);
      if (autoData) {
        ueclComp = { ...latestComps['C4'], ...autoData, id: 'C4', name: 'UEFA Conference League', type: 'cup' };
        compsRef.current = { ...latestComps, C4: ueclComp };
        setComps(prev => ({ ...prev, C4: ueclComp }));
      }
    }
    if (!ueclComp?.teams?.length || !careerTeam) return false;

    let trainingFeedback: any = null;
    let newImmunityWeeks = career.medicalImmunityWeeks || 0;
    let extraTrainingPe = 0;
    let injuryOccurredInSim = false;
    let injuryAttr: 'att' | 'opp' | 'def' | null = null;

    if (!hasTrainedForMatchKey(career, ueclMatchKey || currentMatchKey, careerMd)) {
      const die = roll1D6();
      const simTrainStrength = Math.max(career.baseDist?.att || 1, careerTeam.att || 1)
        + Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1)
        + Math.max(career.baseDist?.def || 1, careerTeam.def || 1);
      if (die === 1 || die === 2) {
        const drillPe = trainingDrillPeForStrength(die, simTrainStrength);
        extraTrainingPe = drillPe;
        trainingFeedback = {
          simulated: true,
          die,
          peGained: drillPe,
          injuryOccurred: false,
          immunityPrevented: false,
          message: drillPe > 0
            ? (die === 1 ? `¡Gran sesión táctica de Conference League! +${drillPe} PE ganados.` : `¡Buen entrenamiento para Conference League! +${drillPe} PE ganado.`)
            : 'Sesión de Conference League intensa sin PE extra (plantilla de élite).'
        };
      } else if (die >= 3 && die <= 5) {
        trainingFeedback = {
          simulated: true,
          die,
          peGained: 0,
          injuryOccurred: false,
          immunityPrevented: false,
          message: 'Preparación para Conference League sin incidencias.'
        };
      } else if (die === 6) {
        const base = {
          att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
          opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
          def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
        };
        const tactic = career.tactic ? { ...career.tactic } : { ...base };
        const attrs: Array<'att' | 'opp' | 'def'> = ['att', 'opp', 'def'].filter(a => (tactic[a] || 1) > 1) as any;
        const affected: 'att' | 'opp' | 'def' = attrs.length > 0 ? attrs[Math.floor(Math.random() * attrs.length)] : 'att';
        const attrLabels = { att: 'Ataque (ATT)', opp: 'Ocasiones (OPP)', def: 'Defensa (DEF)' };

        if (newImmunityWeeks > 0) {
          trainingFeedback = {
            simulated: true,
            die: 6,
            peGained: 0,
            injuryOccurred: true,
            immunityPrevented: true,
            message: `🛡️ ¡Inmunidad Médica activa (${newImmunityWeeks} sem.) evitó la sobrecarga en ${attrLabels[affected]}!`
          };
        } else if (view !== 'career') {
          trainingFeedback = {
            simulated: true,
            die: 6,
            peGained: 0,
            peCost: 0,
            physioPaid: false,
            injuryOccurred: true,
            immunityPrevented: false,
            statLost: attrLabels[affected],
            newImmunityWeeks: 3,
            message: `Baja médica: -1 ${attrLabels[affected]} en este partido de Conference League (+3 sem. Inmunidad Médica tras el choque).`
          };
          injuryAttr = affected;
          injuryOccurredInSim = true;
          newImmunityWeeks = 3;
        } else {
          setSimulationInjuryAlert({
            affectedAttr: affected,
            attrLabel: attrLabels[affected],
            die: 6,
            physioCost: 25,
            categoryLabel: 'UEFA Conference League',
            isChampions: false,
            isUel: false,
            isUecl: true
          });
          return true;
        }
      }
    } else if (career.lastTrainingResult) {
      trainingFeedback = career.lastTrainingResult;
      if (isInjuryValidForScope(career.activeInjury, { scope: 'C4', matchKey: ueclMatchKey })) {
        injuryAttr = career.activeInjury.attr;
        injuryOccurredInSim = true;
      }
    }

    if (trainingFeedback?.simulated && trainingFeedback?.die) {
      const df = computeTrainingFatigueDelta({ die: trainingFeedback.die, injuryOccurred: injuryOccurredInSim });
      trainingFeedback = { ...trainingFeedback, fatigueDelta: df.delta };
    }
    return executeCareerUeclSimulatedMatch(injuryAttr, trainingFeedback, extraTrainingPe, newImmunityWeeks, injuryOccurredInSim, ueclComp);
  };

  /* ===================== COPA NACIONAL EN MODO CARRERA ===================== */
  const ensureCareerNcComp = (baseComps: Record<string, any>) => {
    if (!careerNcId) return null;
    let cup = baseComps[careerNcId];
    if (!cup?.teams?.length) {
      const cfg = NATIONAL_CUP_CONFIGS[careerNcId];
      if (cfg && baseComps[cfg.leagueId]) {
        const built = buildNationalCupFromLeague(
          baseComps[cfg.leagueId],
          careerNcId,
          careerTeam?.name || null,
          seasonState.season || 1
        );
        if (built) {
          cup = built;
          compsRef.current = { ...baseComps, [careerNcId]: built };
          setComps(prev => ({ ...prev, [careerNcId]: built }));
        }
      }
    }
    return cup || null;
  };

  const startCareerNcMatch = () => {
    if (!careerNcId || !careerTeam) return;
    const ncCompNow = ensureCareerNcComp(compsRef.current);
    if (!ncCompNow?.teams?.length) return;

    const ncRes = resolveNationalCupMatchForTeam(ncCompNow, careerTeam.name, career.teamId);
    if (!ncRes || ncRes.hasByeThisRound || !ncRes.roundMatch || !ncRes.teamMember || !ncRes.rivalTeam) return;

    const phase = ncCompNow.phase || 'PrimeraRonda';
    const baseTeamStats = {
      att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
      opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
      def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
    };
    const tactic = career.tactic ? { ...career.tactic } : { ...baseTeamStats };
    const myFinalStats = { ...tactic };
    if (isInjuryValidForScope(career.activeInjury, { scope: 'NC', matchKey: ncMatchKey })) {
      const attr = career.activeInjury.attr as 'att' | 'opp' | 'def';
      if (attr) myFinalStats[attr] = Math.max(1, (myFinalStats[attr] || 1) - 1);
    }

    const match = ncRes.roundMatch;
    const isHome = Boolean(ncRes.isHome);
    const rawHome = ncCompNow.teams.find((t: any) => t.id === match.hId) || (isHome ? ncRes.teamMember : ncRes.rivalTeam);
    const rawAway = ncCompNow.teams.find((t: any) => t.id === match.aId) || (!isHome ? ncRes.teamMember : ncRes.rivalTeam);
    const ncRival = isHome ? rawAway : rawHome;
    const { resolvedStats, moraleMods: ncMoraleMods, fatigueMods: ncFatigueMods, preMatchLogs } = resolveCareerPreMatchContext({
      careerObj: career,
      effectiveTactic: myFinalStats,
      baseStats: baseTeamStats,
      myName: careerTeam.name,
      rivalName: ncRival?.name,
      rivalStrength: (ncRival?.att || 0) + (ncRival?.opp || 0) + (ncRival?.def || 0)
    });

    const myTeamResolved = {
      ...(isHome ? rawHome : rawAway),
      ...resolvedStats,
      name: careerTeam.name,
      color1: careerTeam.color1,
      color2: careerTeam.color2,
      isFlag: careerTeam.isFlag
    };

    const home = isHome ? myTeamResolved : rawHome;
    const away = isHome ? rawAway : myTeamResolved;

    setMatchState(null);
    setMatchState({
      home,
      away,
      scoreH: 0,
      scoreA: 0,
      oppH: home.opp,
      oppA: away.opp,
      turn: 'H',
      phase: 'att',
      lastDie: null,
      logs: [
        `🏆 ${ncCompNow.name || 'Copa Nacional'} · ${ncPhaseLabel(phase)}: ${home.name} vs ${away.name}.`,
        ...preMatchLogs
      ],
      penalties: null,
      finished: false,
      careerMatch: true,
      careerNcMatch: true,
      isKnockout: true,
      isVuelta: false,
      aggregate: null,
      isNationalCup: true,
      ncCompId: careerNcId,
      ncCompName: ncCompNow.name || 'Copa Nacional',
      ncPhase: phase,
      userSide: isHome ? 'H' : 'A',
      careerMoraleRerollAvailable: ncMoraleMods.rerollAvailable,
      careerMoraleRerollBlockedByFatigue: ncMoraleMods.blockedByFatigue,
      careerMoraleRerollUsed: false,
      careerMoraleCrisisDefPenalty: ncMoraleMods.crisisDefPenalty,
      careerFatigueScore: ncFatigueMods.status.score,
      careerFatigueRotation: ncFatigueMods.rotationApplied,
      pendingMoraleReroll: null
    });
    setView('careerMatch');
  };

  const finishCareerNcMatch = (
    scoreH: number,
    scoreA: number,
    penalties: any = null,
    simulatedTeams: { home: any; away: any } | null = null,
    trainingFeedback: any = null,
    extraTrainingPe: number = 0,
    nextImmunityWeeks: number | null = null,
    injuryOccurredInSim: boolean = false,
    moraleSimInfo: { moraleRerollUsed?: boolean; moraleRerollSavedGoal?: boolean } | null = null,
    ncCompOverride: any = null
  ) => {
    const ncCompNow = ncCompOverride || (careerNcId ? (compsRef.current[careerNcId] || comps[careerNcId]) : null);
    if (!careerNcId || !ncCompNow || !careerTeam) {
      setMatchState(null);
      setView('career');
      return;
    }

    const careerNcTeam =
      ncCompNow.teams.find((t: any) => t.name === careerTeam.name) ||
      ncCompNow.teams.find((t: any) => t.originTeamId === career.teamId || t.id === career.teamId);

    const activeHome = simulatedTeams?.home || matchState?.home;
    const activeAway = simulatedTeams?.away || matchState?.away;
    const isHome = activeHome?.id === careerNcTeam?.id || activeHome?.name === careerTeam.name;
    const rivalName = isHome ? activeAway?.name : activeHome?.name;
    const currentPhase = ncCompNow.phase || 'PrimeraRonda';

    // 1. Procesar la ronda en la Copa Nacional activa
    processCupRound(
      {
        home: activeHome,
        away: activeAway,
        scoreH,
        scoreA,
        penalties
      },
      careerNcId,
      false,
      ncCompNow
    );

    // 2. Recompensas por partido de Copa Nacional
    const ncOwnStrengthPre = Math.max(career.baseDist?.att || 1, careerTeam.att || 1)
      + Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1)
      + Math.max(career.baseDist?.def || 1, careerTeam.def || 1);
    const ncRivalTeamPre = isHome ? activeAway : activeHome;
    const ncRivalStrengthPre = (ncRivalTeamPre?.att || 0) + (ncRivalTeamPre?.opp || 0) + (ncRivalTeamPre?.def || 0);
    const ncOutcome = resolveCareerCupMatchOutcome({
      competitionType: 'nationalcup',
      phase: currentPhase,
      isHome,
      scoreH,
      scoreA,
      penalties,
      ownStrength: ncOwnStrengthPre,
      rivalStrength: ncRivalStrengthPre
    });
    const { myGf, myGa, rewardResult: result, matchPeGained, repGained, isChampion: isNcWinner, shootoutWon, shootoutLost, myPen, rivalPen } = ncOutcome;
    const totalPeGained = Math.max(0, matchPeGained + extraTrainingPe);
    const activeWeek = seasonState.currentWeek || 1;

    setCareer(c => {
      const cleanBase = {
        att: Math.max(c.baseDist?.att || 1, careerTeam.att || 1),
        opp: Math.max(c.baseDist?.opp || 1, careerTeam.opp || 1),
        def: Math.max(c.baseDist?.def || 1, careerTeam.def || 1)
      };
      const newRep = Math.max(0, Math.min(100, Math.round(((c.reputation || 10) + repGained) * 10) / 10));
      const newStats = accumulateCareerStats(c.stats, {
        matches: 1,
        wins: result === 'W' ? 1 : 0,
        draws: result === 'D' ? 1 : 0,
        losses: result === 'L' ? 1 : 0,
        gf: myGf,
        ga: myGa
      });

      const injuryHappened = injuryOccurredInSim || isInjuryValidForScope(c.activeInjury, { scope: 'NC', matchKey: ncMatchKey });
      const resolvedImmunity = nextImmunityWeeks !== null && nextImmunityWeeks !== undefined
        ? nextImmunityWeeks
        : injuryHappened
        ? 3
        : Math.max(0, (c.medicalImmunityWeeks || 0) - 1);

      const rivalTeamObj = isHome ? activeAway : activeHome;
      const myStrength = cleanBase.att + cleanBase.opp + cleanBase.def;
      const rivalStrength = (rivalTeamObj?.att || 0) + (rivalTeamObj?.opp || 0) + (rivalTeamObj?.def || 0);
      const ncRerollUsedFlag = Boolean(moraleSimInfo?.moraleRerollUsed ?? matchState?.careerMoraleRerollUsed);
      const cStreaks = extractRecentStreakFromSeasonLog(c.seasonLog || []);
      const isNcDerby = Boolean(careerTeam?.name && rivalName && findDerby(careerTeam.name, rivalName));
      const moraleUpdate = computePostMatchMoraleUpdate({
        currentMorale: c.morale ?? MORALE_DEFAULT,
        tier: c.tier || 1,
        result,
        isHome,
        myGf,
        myGa,
        myStrength,
        rivalStrength,
        competitionType: 'nationalcup',
        ultimoAlientoUsed: ncRerollUsedFlag,
        moraleRerollSavedGoal: Boolean(moraleSimInfo?.moraleRerollSavedGoal),
        isDerby: isNcDerby,
        isKnockout: true,
        wonOnPenalties: Boolean(shootoutWon),
        streakWinsBefore: cStreaks.streakWinsBefore,
        streakLossesBefore: cStreaks.streakLossesBefore,
        pendingTalk: c.pendingMoraleTalk || null
      });
      const preMatchFatigueBase = (!hasTrainedForMatchKey(c, ncMatchKey || currentMatchKey, careerMd) && trainingFeedback?.simulated && typeof trainingFeedback?.fatigueDelta === 'number')
        ? Math.min(100, Math.max(0, (c.fatigue || 0) + trainingFeedback.fatigueDelta))
        : (c.fatigue || 0);
      const preMoraleStatus = getMoraleStatus(c.morale);
      const fatigueUpdate = computePostMatchFatigueUpdate({
        currentFatigue: preMatchFatigueBase,
        competitionType: 'nationalcup',
        isKnockout: true,
        wentToPenalties: Boolean(penalties && penalties.scoreH != null),
        isCongestedWeek: c.lastMatchWeek === activeWeek,
        rotationApplied: Boolean(c.fatigueRotationActive),
        moraleRecoveryBonus: preMoraleStatus.euphoricSustainedBonus ? 3 : 0,
        crisisFatigueWear: preMoraleStatus.isCrisis ? 4 : 0
      });
      const nextMomentum = moraleUpdate.talkBoardWinBonus > 0
        ? Math.min(4, (c.boardMoraleMomentum || 0) + moraleUpdate.talkBoardWinBonus)
        : Math.trunc((c.boardMoraleMomentum || 0) * 0.5);

      const cupTitle = ncCompNow.name || 'Copa Nacional';
      const cupShort = ncCompNow.shortName || 'Copa';

      const clearedNcInjury = clearActiveInjuryForScope(c.activeInjury, 'NC');
      const extremeNcPunishment = resolvePostMatchExtremeFatiguePunishment({
        preMatchFatigue: preMatchFatigueBase,
        rotationApplied: Boolean(c.fatigueRotationActive),
        medicalImmunityWeeks: resolvedImmunity,
        hasExistingInjury: Boolean(clearedNcInjury)
      });
      const resolvedNcMorale = Math.max(0, moraleUpdate.nextMorale - extremeNcPunishment.moralePenalty);
      const resolvedNcMoraleDelta = moraleUpdate.delta - extremeNcPunishment.moralePenalty;
      const resolvedNcMoraleReason = extremeNcPunishment.moralePenalty > 0
        ? `${moraleUpdate.reason} (-${extremeNcPunishment.moralePenalty}% fatiga extrema)`
        : moraleUpdate.reason;

      return attachWeeklyDilemmaIfEligible({
        ...c,
        pe: Math.max(0, (c.pe || 0) + totalPeGained),
        seasonPeEarned: (c.seasonPeEarned || 0) + Math.max(0, matchPeGained + Math.max(0, extraTrainingPe || 0)),
        reputation: newRep,
        activeInjury: extremeNcPunishment.injury || clearedNcInjury,
        medicalImmunityWeeks: extremeNcPunishment.injury ? 3 : resolvedImmunity,
        ...markTrainedForMatchKey(c, ncMatchKey || currentMatchKey, careerMd),
        baseDist: cleanBase,
        tactic: cleanBase,
        morale: resolvedNcMorale,
        moraleTalkCooldown: Math.max(0, (c.moraleTalkCooldown || 0) - 1),
        ultimoAlientoCooldown: ncRerollUsedFlag
          ? getUltimoAlientoCooldown(c.tier || 1, myStrength)
          : Math.max(0, (c.ultimoAlientoCooldown || 0) - 1),
        pendingMoraleTalk: null,
        boardMoraleMomentum: nextMomentum,
        fatigue: fatigueUpdate.nextFatigue,
        lastMatchWeek: activeWeek,
        lastFatigueEvent: {
          delta: fatigueUpdate.delta,
          reason: extremeNcPunishment.notice || fatigueUpdate.reason,
          scoreAfter: fatigueUpdate.nextFatigue
        },
        lastMoraleEvent: {
          delta: resolvedNcMoraleDelta,
          reason: resolvedNcMoraleReason,
          source: 'match'
        },
        stats: newStats,
        h2h: rivalName
          ? recordH2HMatch(c.h2h, {
              teamName: careerTeam.name,
              rivalName,
              myGf,
              myGa,
              isHome,
              season: seasonState.season || 1,
              competition: cupTitle,
              phase: ncPhaseLabel(currentPhase),
              myPen: penalties?.scoreH != null && penalties?.scoreA != null ? myPen : null,
              rivalPen: penalties?.scoreH != null && penalties?.scoreA != null ? rivalPen : null
            })
          : c.h2h,
        lastSimulationFeedback: {
          matchday: (ncCompNow.matchday || 0) + 1,
          isNationalCup: true,
          ncCompId: careerNcId,
          compName: cupTitle,
          phaseLabel: ncPhaseLabel(currentPhase),
          rivalName: rivalName || 'Rival de Copa',
          homeName: activeHome?.name || 'Local',
          awayName: activeAway?.name || 'Visitante',
          scoreH,
          scoreA,
          penH: penalties?.scoreH ?? null,
          penA: penalties?.scoreA ?? null,
          isHome,
          myGf,
          myGa,
          result,
          peGained: totalPeGained,
          matchPeGained,
          trainingPeGained: extraTrainingPe,
          trainingFeedback,
          repGained,
          moraleDelta: resolvedNcMoraleDelta,
          moraleAfter: resolvedNcMorale,
          moraleReason: resolvedNcMoraleReason,
          moraleRerollUsed: Boolean(moraleSimInfo?.moraleRerollUsed ?? matchState?.careerMoraleRerollUsed),
          moraleRerollSavedGoal: Boolean(moraleSimInfo?.moraleRerollSavedGoal),
          fatigueDelta: fatigueUpdate.delta,
          fatigueAfter: fatigueUpdate.nextFatigue,
          fatigueReason: fatigueUpdate.reason,
          fatiguePunishmentNotice: extremeNcPunishment.notice,
          rotationUsed: Boolean(c.fatigueRotationActive),
          headline: `🏆 ${cupTitle} · ${ncPhaseLabel(currentPhase)}`,
          ncMatch: {
            rivalName: rivalName || 'Rival de Copa',
            homeName: activeHome?.name || 'Local',
            awayName: activeAway?.name || 'Visitante',
            scoreH,
            scoreA,
            penH: penalties?.scoreH ?? null,
            penA: penalties?.scoreA ?? null,
            isHome,
            myGf,
            myGa,
            result,
            phase: ncPhaseLabel(currentPhase),
            compName: cupTitle,
            peGained: totalPeGained,
            repGained
          },
          summary: isNcWinner
            ? `🏆 ¡CAMPEÓN DE ${cupTitle.toUpperCase()}! Derrotas a ${rivalName} en la Gran Final${shootoutWon ? ` en penaltis (${myPen}-${rivalPen})` : ''}. Ganancia total: +${totalPeGained} PE y +${repGained} reputación.`
            : shootoutWon
            ? `¡Clasificación copera en penaltis (${myPen}-${rivalPen}) tras el ${myGf}-${myGa} contra ${rivalName}! Sumas +${totalPeGained} PE y +${repGained} reputación.`
            : shootoutLost
            ? `Eliminado en la tanda de penaltis (${myPen}-${rivalPen}) tras el ${myGf}-${myGa} contra ${rivalName} (${repGained} reputación).`
            : result === 'W'
            ? `¡Victoria en ${cupTitle}! ${myGf}-${myGa} contra ${rivalName}. Sumas +${totalPeGained} PE y +${repGained} reputación.`
            : result === 'D'
            ? `Empate ${myGf}-${myGa} contra ${rivalName} en ${cupTitle}. Sumas +${totalPeGained} PE y +${repGained} reputación.`
            : `Derrota ${myGf}-${myGa} contra ${rivalName} en ${cupTitle} (${repGained} reputación).`
        },
        seasonLog: [
          {
            matchday: `${cupShort} - ${ncPhaseLabel(currentPhase)}`,
            isNationalCup: true,
            isNc: true,
            ncCompId: careerNcId,
            compName: cupTitle,
            phase: currentPhase,
            rival: rivalName,
            homeName: activeHome?.name,
            awayName: activeAway?.name,
            scoreH,
            scoreA,
            penH: penalties?.scoreH ?? null,
            penA: penalties?.scoreA ?? null,
            isHome,
            gf: myGf,
            ga: myGa,
            result,
            rep: repGained,
            pe: totalPeGained,
            moraleRerollUsed: Boolean(moraleSimInfo?.moraleRerollUsed ?? matchState?.careerMoraleRerollUsed),
            moraleRerollSavedGoal: Boolean(moraleSimInfo?.moraleRerollSavedGoal ?? matchState?.careerMoraleRerollSavedGoal)
          },
          ...(c.seasonLog || [])
        ].slice(0, 60)
      }, activeWeek, careerTeam?.name || c.teamName || '', false, seasonState?.season || 1);
    });

    const currentWk = seasonState.currentWeek || 1;
    const currentSeasonNow = seasonState.season || 1;
    const weekData = getSemanaCalendario(currentWk);
    const hasChampions = weekData?.fixtures?.some(f => f.competicion === 'CHAMPIONS' && f.esPartido);
    const hasEuropa = weekData?.fixtures?.some(f => f.competicion === 'EUROPA_LEAGUE' && f.esPartido);
    const latestExpCl = getLatestExpectedCupMatchdayUpToWeek('C1', currentWk);
    const latestExpUel = getLatestExpectedCupMatchdayUpToWeek('C3', currentWk);
    const latestExpNc = getLatestExpectedCupMatchdayUpToWeek(careerNcId, currentWk);
    const latestExpUeclNc = getLatestExpectedCupMatchdayUpToWeek('C4', currentWk);
    const hasConferenceNc = weekData?.fixtures?.some(f => f.competicion === 'CONFERENCE_LEAGUE' && f.esPartido);

    let workingCompsAfterNc: Record<string, any> = { ...(compsRef.current || comps) };
    const postC1BeforeSync = workingCompsAfterNc['C1'];
    const postC3BeforeSync = workingCompsAfterNc['C3'];
    const postC4BeforeSync = workingCompsAfterNc['C4'];
    const postNc = workingCompsAfterNc[careerNcId] || ncCompNow;

    let workingNcChanged = false;
    let clWinnerToArchive: any = null;
    let finishedClComp: any = null;
    let uelWinnerToArchive: any = null;
    let finishedUelComp: any = null;
    let ueclWinnerToArchiveNc: any = null;
    let finishedUeclCompNc: any = null;
    const siblingNcToArchive: Array<{ ncId: string; nc: any; winner: any }> = [];

    if (hasChampions || latestExpCl > (postC1BeforeSync?.matchday || 0) || hasEuropa || latestExpUel > (postC3BeforeSync?.matchday || 0) || hasConferenceNc || latestExpUeclNc > (postC4BeforeSync?.matchday || 0) || NATIONAL_CUP_IDS.some(id => id !== careerNcId)) {
      // Sincronizar copas nacionales hermanas (distintas de careerNcId) de forma síncrona
      NATIONAL_CUP_IDS.forEach((ncId) => {
        if (ncId === careerNcId) return;
        const expSibNc = getLatestExpectedCupMatchdayUpToWeek(ncId, currentWk);
        const cfg = NATIONAL_CUP_CONFIGS[ncId];
        let sibNc = workingCompsAfterNc[ncId];
        if (expSibNc > 0 && (!sibNc || !sibNc.teams || sibNc.teams.length === 0) && workingCompsAfterNc[cfg.leagueId]) {
          sibNc = buildNationalCupFromLeague(workingCompsAfterNc[cfg.leagueId], ncId, null, currentSeasonNow);
          if (sibNc) {
            workingCompsAfterNc[ncId] = sibNc;
            workingNcChanged = true;
          }
        }
        if (sibNc && sibNc.teams?.length > 0 && !isCupTournamentFinished(sibNc) && (sibNc.matchday || 0) < expSibNc) {
          const synced = syncNationalCupToWeekSafe({
            cup: sibNc,
            ncId,
            targetMatchday: expSibNc,
            userTeamName: null,
            userTeamId: null,
            simulateStage: (cupState, id, override) => simulateSingleCupStage(cupState, id, null, override)
          });
          if (synced.changed) {
            sibNc = synced.cup;
            workingCompsAfterNc[ncId] = sibNc;
            workingNcChanged = true;
          }
          if (isCupTournamentFinished(sibNc)) {
            const w = resolveCupFinalWinnerTeam(sibNc);
            if (w) siblingNcToArchive.push({ ncId, nc: sibNc, winner: w });
          }
        }
      });

      // Sincronizar Champions League hasta currentWk (si el usuario no participa activamente en ella)
      let c1 = workingCompsAfterNc['C1'];
      if ((!c1 || !c1.teams || c1.teams.length === 0) && latestExpCl > 0) {
        const autoData = getAutoFillData('C1', workingCompsAfterNc);
        if (autoData) {
          c1 = { ...workingCompsAfterNc['C1'], ...autoData, id: 'C1', name: 'Champions League', type: 'cup' };
          workingNcChanged = true;
        }
      }
      if (!isUserAliveInCupComp(c1, careerTeam?.name, career?.teamId) && c1 && c1.teams && c1.teams.length > 0 && !isCupTournamentFinished(c1) && (c1.matchday || 0) < latestExpCl) {
        let guard = 0;
        while ((c1.matchday || 0) < latestExpCl && !isCupTournamentFinished(c1) && guard++ < 20) {
          const prevMd = c1.matchday;
          c1 = simulateSingleCupStage(c1, 'C1');
          if (c1.matchday === prevMd) break;
          workingNcChanged = true;
        }
        if (isCupTournamentFinished(c1)) {
          const resolvedClWinner = resolveCupFinalWinnerTeam(c1);
          if (resolvedClWinner) {
            clWinnerToArchive = resolvedClWinner;
            finishedClComp = c1;
          }
        }
      }
      if (c1 && c1 !== workingCompsAfterNc['C1']) {
        workingCompsAfterNc['C1'] = c1;
        workingNcChanged = true;
      }

      // Sincronizar Europa League hasta currentWk (si el usuario no participa activamente en ella)
      let c3 = workingCompsAfterNc['C3'];
      if ((!c3 || !c3.teams || c3.teams.length === 0) && latestExpUel > 0) {
        const autoData = getAutoFillData('C3', workingCompsAfterNc);
        if (autoData) {
          c3 = { ...workingCompsAfterNc['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' };
          workingNcChanged = true;
        }
      }
      const isClDoneNow = !c1 || c1.phase !== 'groups' || (c1.matchday || 0) >= 6;
      const isC3SwissNc = isSwissCustomComp(c3);
      if (!isC3SwissNc && isClDoneNow && c1 && Array.isArray(c1.groups) && c3) {
        const syncedC3 = syncChampionsRepescadosToUEL(c1, c3);
        if (syncedC3 !== c3) {
          c3 = syncedC3;
          workingNcChanged = true;
        }
      }
      const canSimUel = isC3SwissNc || !c3 || c3.phase === 'Dieciseisavos' || isClDoneNow;
      if (!isUserAliveInCupComp(c3, careerTeam?.name, career?.teamId) && canSimUel && c3 && c3.teams && c3.teams.length > 0 && !isCupTournamentFinished(c3) && (c3.matchday || 0) < latestExpUel) {
        let guard = 0;
        while ((c3.matchday || 0) < latestExpUel && !isCupTournamentFinished(c3) && guard++ < 20) {
          const prevMd = c3.matchday;
          c3 = simulateSingleCupStage(c3, 'C3', c1);
          if (c3.matchday === prevMd) break;
          workingNcChanged = true;
        }
        if (isCupTournamentFinished(c3)) {
          const resolvedUelWinner = resolveCupFinalWinnerTeam(c3);
          if (resolvedUelWinner) {
            uelWinnerToArchive = resolvedUelWinner;
            finishedUelComp = c3;
          }
        }
      }
      if (c3 && c3 !== workingCompsAfterNc['C3']) {
        workingCompsAfterNc['C3'] = c3;
        workingNcChanged = true;
      }

      // Sincronizar Conference League hasta currentWk (si el usuario no participa activamente en ella)
      let c4 = workingCompsAfterNc['C4'];
      if ((!c4 || !c4.teams || c4.teams.length === 0) && latestExpUeclNc > 0) {
        const autoData = getAutoFillData('C4', workingCompsAfterNc);
        if (autoData) {
          c4 = { ...workingCompsAfterNc['C4'], ...autoData, id: 'C4', name: 'UEFA Conference League', type: 'cup' };
          workingNcChanged = true;
        }
      }
      if (!isUserAliveInCupComp(c4, careerTeam?.name, career?.teamId) && c4 && c4.teams && c4.teams.length > 0 && !isCupTournamentFinished(c4) && (c4.matchday || 0) < latestExpUeclNc) {
        let guard = 0;
        while ((c4.matchday || 0) < latestExpUeclNc && !isCupTournamentFinished(c4) && guard++ < 20) {
          const prevMd = c4.matchday;
          c4 = simulateSingleCupStage(c4, 'C4');
          if (c4.matchday === prevMd) break;
          workingNcChanged = true;
        }
        if (isCupTournamentFinished(c4)) {
          const resolvedUeclWinner = resolveCupFinalWinnerTeam(c4);
          if (resolvedUeclWinner) {
            ueclWinnerToArchiveNc = resolvedUeclWinner;
            finishedUeclCompNc = c4;
          }
        }
      }
      if (c4 && c4 !== workingCompsAfterNc['C4']) {
        workingCompsAfterNc['C4'] = c4;
        workingNcChanged = true;
      }

      if (workingNcChanged) {
        compsRef.current = workingCompsAfterNc;
        setComps(workingCompsAfterNc);
      }

      if (clWinnerToArchive && finishedClComp) {
        archiveCompetition('C1', 1, clWinnerToArchive, finishedClComp, true);
      }
      if (uelWinnerToArchive && finishedUelComp) {
        archiveCompetition('C3', 1, uelWinnerToArchive, finishedUelComp, true);
      }
      if (ueclWinnerToArchiveNc && finishedUeclCompNc) {
        archiveCompetition('C4', 1, ueclWinnerToArchiveNc, finishedUeclCompNc, true);
      }
      siblingNcToArchive.forEach(({ ncId, nc, winner }) => {
        archiveCompetition(ncId, 1, winner, nc, true);
      });
    }

    const postC1AfterSync = workingCompsAfterNc['C1'] || postC1BeforeSync;
    const postC3AfterSync = workingCompsAfterNc['C3'] || postC3BeforeSync;
    const postC4AfterSync = workingCompsAfterNc['C4'] || postC4BeforeSync;
    const isClDoneAfter = !postC1AfterSync || postC1AfterSync.phase !== 'groups' || (postC1AfterSync.matchday || 0) >= 6;
    const isCareerAliveInC1After = isUserAliveInCupComp(postC1AfterSync, careerTeam?.name, career?.teamId);
    const isCareerAliveInC3After = isUserAliveInCupComp(postC3AfterSync, careerTeam?.name, career?.teamId);
    const isCareerAliveInC4After = isUserAliveInCupComp(postC4AfterSync, careerTeam?.name, career?.teamId);

    const expLeagueMd = getLeagueMatchdayForWeek(currentWk);
    const hasLeagueThisWeek = weekData?.fixtures?.some(f => f.competicion === 'LIGA' && f.esPartido);
    const userLeagueComp = workingCompsAfterNc[career.compId] || comps[career.compId];
    const careerMdNow = (career.div === 3 ? userLeagueComp?.matchday3 : career.div === 2 ? userLeagueComp?.matchday2 : userLeagueComp?.matchday) || 0;
    const userPendingLeagueThisWeek = hasLeagueThisWeek && !careerDivisionFinished && (careerMdNow < (expLeagueMd ?? (careerMdNow + 1)));
    const userPendingClThisWeek = isCareerAliveInC1After && ((postC1AfterSync?.matchday || 0) < latestExpCl);
    const userPendingUelThisWeek = isCareerAliveInC3After && (isSwissCustomComp(postC3AfterSync) || (postC3AfterSync?.phase || 'Dieciseisavos') === 'Dieciseisavos' || isClDoneAfter) && ((postC3AfterSync?.matchday || 0) < latestExpUel);
    const userPendingUeclThisWeek = isCareerAliveInC4After && ((postC4AfterSync?.matchday || 0) < latestExpUeclNc);
    const userStillBehindInNc = isUserPendingNationalCupInWeek({
      ncComp: postNc,
      ncId: careerNcId,
      currentWeek: currentWk,
      careerActive: Boolean(career?.active),
      detached: isDetachedFromCurrentClub(career),
      teamName: careerTeam?.name,
      teamId: career.teamId
    });

    // Si ya no queda partido pendiente para esta semana, avanzar la semana del calendario y sincronizar el resto de ligas
    if (!userPendingLeagueThisWeek && !userPendingClThisWeek && !userPendingUelThisWeek && !userPendingUeclThisWeek && !userStillBehindInNc) {
      if (hasLeagueThisWeek && expLeagueMd !== null) {
        const leagueSyncedComps = { ...workingCompsAfterNc };
        let changed = false;
        LEAGUE_IDS.forEach(compId => {
          const comp = leagueSyncedComps[compId];
          if (!comp || comp.type !== 'league') return;
          let upd = { ...comp };
          let touched = false;
          const runDiv = (teamsKey: string, mdKey: string, histKey: string, winKey: string, targetDiv: 1 | 2 | 3) => {
            let guard = 0;
            const isUserDivision = career?.active && career.compId === compId && career.div === targetDiv;
            if (isUserDivision && !careerDivisionFinished && ((upd[mdKey] || 0) < expLeagueMd)) return;
            const total = divTotalRounds(upd[teamsKey]);
            while ((upd[mdKey] || 0) < expLeagueMd && (upd[mdKey] || 0) < total && guard++ < 40) {
              const prevMd = upd[mdKey] || 0;
              const res = simulateDivisionMatchday(upd[teamsKey], upd[mdKey] || 0, upd[histKey] || [], compId, targetDiv);
              if (!res || res.nextMatchday === prevMd) break;
              touched = true;
              upd = {
                ...upd,
                [teamsKey]: res.updatedTeams,
                [mdKey]: res.nextMatchday,
                [histKey]: res.newHistory,
                [winKey]: res.isFinished ? true : upd[winKey]
              };
              if (res.isFinished) break;
            }
          };
          runDiv('teams', 'matchday', 'history', 'showWinner', 1);
          runDiv('teams2', 'matchday2', 'history2', 'showWinner2', 2);
          runDiv('teams3', 'matchday3', 'history3', 'showWinner3', 3);
          if (touched) {
            if (leagueSeasonOver(upd)) {
              upd.previousStandings = buildStandingsSnapshot(upd.teams) || upd.previousStandings || null;
              upd.previousStandings2 = buildStandingsSnapshot(upd.teams2) || upd.previousStandings2 || null;
              upd.previousStandings3 = buildStandingsSnapshot(upd.teams3) || upd.previousStandings3 || null;
            }
            leagueSyncedComps[compId] = upd;
            changed = true;
          }
        });
        if (changed) {
          compsRef.current = leagueSyncedComps;
          setComps(leagueSyncedComps);
        }
      }

      const nextWk = Math.min(43, currentWk + 1);
      const nextGlobalMd = getLeagueMatchdayForWeek(nextWk) || (expLeagueMd ? Math.min(38, expLeagueMd + 1) : Math.min(38, globalMatchday));
      setSeasonState(s => ({
        ...s,
        currentWeek: nextWk,
        globalMatchday: nextGlobalMd
      }));
      notifyWeekEntry(nextWk);
    }

    setMatchState(null);
    if (view === 'careerMatch') {
      setView('career');
    }
  };

  const executeCareerNcSimulatedMatch = (
    injuryAttr: 'att' | 'opp' | 'def' | null,
    trainingFeedback: any,
    extraTrainingPe: number,
    nextImmunityWeeks: number | null,
    injuryOccurredInSim: boolean,
    ncCompOverride: any = null
  ): boolean => {
    if (!careerNcId || !careerTeam) return false;
    const ncCompNow = ncCompOverride || ensureCareerNcComp(compsRef.current);
    if (!ncCompNow?.teams?.length) return false;

    const ncRes = resolveNationalCupMatchForTeam(ncCompNow, careerTeam.name, career.teamId);
    if (!ncRes || ncRes.hasByeThisRound || !ncRes.roundMatch || !ncRes.teamMember || !ncRes.rivalTeam) return false;

    const baseTeamStats = {
      att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
      opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
      def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
    };
    const tactic = career.tactic ? { ...career.tactic } : { ...baseTeamStats };
    const myFinalStats = { ...tactic };
    if (injuryAttr) {
      myFinalStats[injuryAttr] = Math.max(1, (myFinalStats[injuryAttr] || baseTeamStats[injuryAttr] || 1) - 1);
    }

    const match = ncRes.roundMatch;
    const isHome = Boolean(ncRes.isHome);
    const rawHome = ncCompNow.teams.find((t: any) => t.id === match.hId) || (isHome ? ncRes.teamMember : ncRes.rivalTeam);
    const rawAway = ncCompNow.teams.find((t: any) => t.id === match.aId) || (!isHome ? ncRes.teamMember : ncRes.rivalTeam);
    const ncRival = isHome ? rawAway : rawHome;
    const { resolvedStats, moraleMods: ncMoraleMods } = resolveCareerPreMatchContext({
      careerObj: career,
      effectiveTactic: myFinalStats,
      baseStats: baseTeamStats,
      myName: careerTeam.name,
      rivalName: ncRival?.name,
      rivalStrength: (ncRival?.att || 0) + (ncRival?.opp || 0) + (ncRival?.def || 0)
    });

    const myTeamResolved = {
      ...(isHome ? rawHome : rawAway),
      ...resolvedStats,
      name: careerTeam.name,
      color1: careerTeam.color1,
      color2: careerTeam.color2,
      isFlag: careerTeam.isFlag
    };

    const home = isHome ? myTeamResolved : rawHome;
    const away = isHome ? rawAway : myTeamResolved;
    if (!home || !away) return false;

    const { sh: simH, sa: simA, moraleRerollUsed, moraleRerollSavedGoal } = simMatchGoalsWithMorale({
      oppH: home.opp,
      attH: home.att,
      defA: away.def,
      oppA: away.opp,
      attA: away.att,
      defH: home.def,
      userSide: isHome ? 'H' : 'A',
      rerollAvailable: ncMoraleMods.rerollAvailable
    });

    let penalties: any = null;
    if (simH === simA) {
      penalties = simPenaltyShootout(home.att, away.def, away.att, home.def);
    }

    finishCareerNcMatch(simH, simA, penalties, { home, away }, trainingFeedback, extraTrainingPe, nextImmunityWeeks, injuryOccurredInSim, {
      moraleRerollUsed,
      moraleRerollSavedGoal
    }, ncCompNow);
    return true;
  };

  const simulateCareerNcMatch = (): boolean => {
    if (!careerNcId || !careerTeam) return false;
    const ncCompNow = ensureCareerNcComp(compsRef.current);
    if (!ncCompNow?.teams?.length) return false;

    let trainingFeedback: any = null;
    let newImmunityWeeks = career.medicalImmunityWeeks || 0;
    let extraTrainingPe = 0;
    let injuryOccurredInSim = false;
    let injuryAttr: 'att' | 'opp' | 'def' | null = null;

    if (!hasTrainedForMatchKey(career, ncMatchKey || currentMatchKey, careerMd)) {
      const die = roll1D6();
      const simTrainStrength = Math.max(career.baseDist?.att || 1, careerTeam.att || 1)
        + Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1)
        + Math.max(career.baseDist?.def || 1, careerTeam.def || 1);
      if (die === 1 || die === 2) {
        const drillPe = trainingDrillPeForStrength(die, simTrainStrength);
        extraTrainingPe = drillPe;
        trainingFeedback = {
          simulated: true,
          die,
          peGained: drillPe,
          injuryOccurred: false,
          immunityPrevented: false,
          message: drillPe > 0
            ? (die === 1 ? `¡Gran sesión copera previa a ${ncCompNow.name || 'Copa'}! +${drillPe} PE ganados.` : `¡Buen entrenamiento de Copa! +${drillPe} PE ganado.`)
            : `Sesión de ${ncCompNow.name || 'Copa'} intensa sin PE extra (plantilla de élite).`
        };
      } else if (die >= 3 && die <= 5) {
        trainingFeedback = {
          simulated: true,
          die,
          peGained: 0,
          injuryOccurred: false,
          immunityPrevented: false,
          message: `Preparación de ${ncCompNow.name || 'Copa Nacional'} sin incidencias.`
        };
      } else if (die === 6) {
        const base = {
          att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
          opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
          def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
        };
        const tactic = career.tactic ? { ...career.tactic } : { ...base };
        const attrs: Array<'att' | 'opp' | 'def'> = ['att', 'opp', 'def'].filter(a => (tactic[a] || 1) > 1) as any;
        const affected: 'att' | 'opp' | 'def' = attrs.length > 0 ? attrs[Math.floor(Math.random() * attrs.length)] : 'att';
        const attrLabels = { att: 'Ataque (ATT)', opp: 'Ocasiones (OPP)', def: 'Defensa (DEF)' };

        if (newImmunityWeeks > 0) {
          trainingFeedback = {
            simulated: true,
            die: 6,
            peGained: 0,
            injuryOccurred: true,
            immunityPrevented: true,
            message: `🛡️ ¡Inmunidad Médica activa (${newImmunityWeeks} sem.) evitó la sobrecarga en ${attrLabels[affected]}!`
          };
        } else if (view !== 'career') {
          trainingFeedback = {
            simulated: true,
            die: 6,
            peGained: 0,
            peCost: 0,
            physioPaid: false,
            injuryOccurred: true,
            immunityPrevented: false,
            statLost: attrLabels[affected],
            newImmunityWeeks: 3,
            message: `Baja médica: -1 ${attrLabels[affected]} en este cruce de Copa (+3 sem. Inmunidad Médica tras el choque).`
          };
          injuryAttr = affected;
          injuryOccurredInSim = true;
          newImmunityWeeks = 3;
        } else {
          setSimulationInjuryAlert({
            affectedAttr: affected,
            attrLabel: attrLabels[affected],
            die: 6,
            physioCost: career.div === 3 ? 8 : career.div === 2 ? 12 : 20,
            categoryLabel: ncCompNow.name || 'Copa Nacional',
            isChampions: false,
            isUel: false,
            isNationalCup: true
          });
          return true;
        }
      }
    } else if (career.lastTrainingResult) {
      trainingFeedback = career.lastTrainingResult;
      if (isInjuryValidForScope(career.activeInjury, { scope: 'NC', matchKey: ncMatchKey })) {
        injuryAttr = career.activeInjury.attr;
        injuryOccurredInSim = true;
      }
    }

    if (trainingFeedback?.simulated && trainingFeedback?.die) {
      const df = computeTrainingFatigueDelta({ die: trainingFeedback.die, injuryOccurred: injuryOccurredInSim });
      trainingFeedback = { ...trainingFeedback, fatigueDelta: df.delta };
    }
    return executeCareerNcSimulatedMatch(injuryAttr, trainingFeedback, extraTrainingPe, newImmunityWeeks, injuryOccurredInSim, ncCompNow);
  };

  // Balance de temporada: objetivos, reputación, PE, contrato y mercado de entrenadores
  const buildCareerReviewSummary = (
    compsOverride?: Record<string, any>,
    clInfoOverride?: any,
    uelInfoOverride?: any,
    wcInfoOverride?: any,
    ncInfoOverride?: any,
    ueclInfoOverride?: any
  ) => {
    if (!careerTeam) return null;
    const season = seasonState.season || 1;
    return computeCareerSeasonEndSummary({
      career,
      careerTeam,
      comps: compsOverride || comps,
      season,
      clInfo: clInfoOverride !== undefined ? clInfoOverride : careerClInfo,
      uelInfo: uelInfoOverride !== undefined ? uelInfoOverride : careerUelInfo,
      ueclInfo: ueclInfoOverride !== undefined ? ueclInfoOverride : careerUeclInfo,
      ncInfo: ncInfoOverride !== undefined ? ncInfoOverride : careerNcInfo,
      wcInfo: wcInfoOverride !== undefined ? wcInfoOverride : careerWcInfo,
      gameMode
    });
  };

  const buildCareerReview = (compsOverride?: Record<string, any>) => {
    return buildCareerReviewSummary(compsOverride)?.review || null;
  };

  const openCareerReview = (maybeOpts?: any) => {
    if (careerReview) return;
    const opts =
      maybeOpts &&
      typeof maybeOpts === 'object' &&
      !('nativeEvent' in maybeOpts) &&
      !('preventDefault' in maybeOpts)
        ? maybeOpts
        : undefined;
    const season = seasonState.season || 1;
    const currentWk = seasonState.currentWeek || 1;
    const alreadySigned = Boolean(career.signedForSeason === season || career.pendingNextSeasonContract);
    const alreadyProcessed = Boolean(
      career.lastProcessedSeason === season ||
      career.signedForSeason === season ||
      career.pendingNextSeasonContract?.wasFiredBeforeSigning
    );
    const isSeasonFinalizedForReview = Boolean(
      opts?.commitComps ||
      allLeaguesFinished ||
      currentWk >= 42 ||
      (career.compId === 'C2' && isCareerWcEliminated)
    );

    // Si la división del usuario terminó antes (ligas de 18 equipos en J34) y quedan ligas de 20 equipos abiertas,
    // proyectamos las tablas sin sobrescribir `comps` hasta que el calendario alcance Sem. 40+ o cierre oficial.
    let resolvedComps: Record<string, any> = opts?.compsOverride || comps;
    let shouldCommitComps = Boolean(opts?.commitComps);
    if (!opts?.compsOverride && career.compId !== 'C2' && careerDivisionFinished && !allLeaguesFinished) {
      const finishedCompsSnapshot: Record<string, any> = { ...comps };
      let changed = false;
      LEAGUE_IDS.forEach(compId => {
        const comp = finishedCompsSnapshot[compId];
        if (!comp || comp.type !== 'league' || leagueSeasonOver(comp)) return;
        const { comp: updatedComp, touched } = completeLeagueToSeasonEnd(comp, compId);
        if (touched) {
          finishedCompsSnapshot[compId] = updatedComp;
          changed = true;
        }
      });
      if (changed) {
        resolvedComps = finishedCompsSnapshot;
        if (currentWk >= 40) {
          shouldCommitComps = true;
        }
      }
    }

    const summary = buildCareerReviewSummary(
      resolvedComps,
      opts?.clInfoOverride,
      opts?.uelInfoOverride,
      opts?.wcInfoOverride,
      opts?.ncInfoOverride,
      opts?.ueclInfoOverride
    );
    if (!summary) return;
    const { review, resolvedTeam, isChampionsWinner, isUelWinner, isUeclWinner, isNationalCupWinner, isWorldCupWinner, seasonHistoryEntry, trophyDeltas } = summary;

    if (!alreadyProcessed && review.fired && (career.originalTeamStats || careerTeam)) {
      resolvedComps = restoreClubOriginalStatsInComps(resolvedComps, career.originalTeamStats, careerTeam?.name);
      shouldCommitComps = true;
    }
    if (shouldCommitComps) {
      setComps(resolvedComps);
    }

    const shouldPersistReviewOutcome = !alreadyProcessed && (isSeasonFinalizedForReview || Boolean(review.fired));
    setCareerReview(alreadySigned ? { ...review, contractEnd: false, offers: [] } : review);
    if (shouldPersistReviewOutcome) {

      setCareer(c => ({
        ...c,
        reputation: review.repAfter,
        // Al ser despedido pierdes el trabajo hecho en el club: los PE no viajan
        pe: review.fired ? 0 : capPE(c.pe + review.peGain, resolvedTeam, review.newTier),
        tier: review.newTier,
        fired: review.fired,
        dismissalBoardConfidence: review.fired
          ? (c.fired && typeof c.dismissalBoardConfidence === 'number'
              ? c.dismissalBoardConfidence
              : (review.boardConfidenceScore ?? null))
          : null,
        badStreak: review.badStreak,
        offers: review.offers,
        pendingDismissalModal: (review.fired && !c.fired)
          ? {
              id: `dismiss-end-${review.season}-${c.teamId}`,
              season: review.season,
              isEndOfSeason: true,
              teamName: review.teamName,
              compName: review.compName,
              div: c.div,
              tier: c.tier || 1,
              color1: resolvedTeam?.color1 || careerTeam?.color1,
              color2: resolvedTeam?.color2 || careerTeam?.color2,
              isFlag: resolvedTeam?.isFlag ?? careerTeam?.isFlag,
              position: review.position,
              expected: review.expected,
              totalTeams: review.totalTeams,
              boardConfidenceScore: review.boardConfidenceScore,
              reason: review.note,
              repPenalty: Math.max(0, Math.round(((c.reputation || 10) - review.repAfter) * 10) / 10),
              repAfter: review.repAfter,
              offersCount: review.offers?.length || 0
            }
          : c.pendingDismissalModal,
        activeUltimatum: null,
        ultimatumCooldownUntilMatchday: 0,
        pendingUltimatumModal: null,
        seasonLog: c.seasonLog,
        clQualifiedFor: review.clQualified ? review.season + 1 : null,
        uelQualifiedFor: review.uelQualified ? review.season + 1 : null,
        ueclQualifiedFor: review.ueclQualified ? review.season + 1 : null,
        lastProcessedSeason: review.season,
        trophies: {
          leagues: (c.trophies?.leagues || 0) + trophyDeltas.leagues,
          champions: (c.trophies?.champions || 0) + trophyDeltas.champions,
          uel: (c.trophies?.uel || 0) + trophyDeltas.uel,
          uecl: (c.trophies?.uecl || 0) + (trophyDeltas.uecl || 0),
          nationalCups: (c.trophies?.nationalCups || 0) + (trophyDeltas.nationalCups || 0),
          promotions: (c.trophies?.promotions || 0) + trophyDeltas.promotions,
          worldCup: (c.trophies?.worldCup || 0) + (trophyDeltas.worldCup || 0)
        },
        seasonHistory: [
          seasonHistoryEntry,
          ...(c.seasonHistory || []).filter((h: any) => h.season !== review.season || h.midSeasonFired)
        ]
      }));

      // Registrar títulos ganados en el modo carrera en el palmarés persistente
      if (career.compId !== 'C2' && review.position === 1 && resolvedTeam) {
        registerTitle({
          compId: career.compId,
          compName: review.compName || resolvedComps[career.compId]?.name || 'Liga',
          type: 'league',
          div: career.div,
          winner: {
            name: resolvedTeam.name,
            color1: resolvedTeam.color1,
            color2: resolvedTeam.color2,
            isFlag: resolvedTeam.isFlag
          },
          season: review.season
        });
      }
      if (isChampionsWinner && resolvedTeam) {
        registerTitle({
          compId: 'C1',
          compName: 'Champions League',
          type: 'cup',
          div: 1,
          winner: {
            name: resolvedTeam.name,
            color1: resolvedTeam.color1,
            color2: resolvedTeam.color2,
            isFlag: resolvedTeam.isFlag
          },
          season: review.season
        });
      }
      if (isUelWinner && resolvedTeam) {
        registerTitle({
          compId: 'C3',
          compName: 'UEFA Europa League',
          type: 'cup',
          div: 1,
          winner: {
            name: resolvedTeam.name,
            color1: resolvedTeam.color1,
            color2: resolvedTeam.color2,
            isFlag: resolvedTeam.isFlag
          },
          season: review.season
        });
      }
      if (isUeclWinner && resolvedTeam) {
        registerTitle({
          compId: 'C4',
          compName: 'UEFA Conference League',
          type: 'cup',
          div: 1,
          winner: {
            name: resolvedTeam.name,
            color1: resolvedTeam.color1,
            color2: resolvedTeam.color2,
            isFlag: resolvedTeam.isFlag
          },
          season: review.season
        });
      }
      if (isNationalCupWinner && resolvedTeam && careerNcId) {
        registerTitle({
          compId: careerNcId,
          compName: NATIONAL_CUP_CONFIGS[careerNcId]?.name || resolvedComps[careerNcId]?.name || 'Copa Nacional',
          type: 'cup',
          div: 1,
          winner: {
            name: resolvedTeam.name,
            color1: resolvedTeam.color1,
            color2: resolvedTeam.color2,
            isFlag: resolvedTeam.isFlag
          },
          season: review.season
        });
      }
      if (isWorldCupWinner && resolvedTeam) {
        const wcSnapshot = resolvedComps['C2'] || comps['C2'];
        if (wcSnapshot && Array.isArray(wcSnapshot.teams) && wcSnapshot.teams.length > 0) {
          archiveCompetition('C2', 1, resolvedTeam, { ...wcSnapshot, season: review.season }, true);
        } else {
          registerTitle({
            compId: 'C2',
            compName: 'Copa del Mundo',
            type: 'cup',
            div: 1,
            winner: {
              name: resolvedTeam.name,
              color1: resolvedTeam.color1,
              color2: resolvedTeam.color2,
              isFlag: resolvedTeam.isFlag ?? true
            },
            season: review.season
          });
        }
      }
    }
  };

  // Firmar por un club o selección nacional nueva estilo Football Manager:
  // - Al inicio o mitad de temporada con calendario suficiente: incorporación inmediata.
  // - En recta final / fin de temporada / torneo ya terminado: Precontrato oficial con toma de posesión en Semana 1 de Temp. S+1.
  const acceptCareerOffer = (offer: any) => {
    playSigningSound();
    const isCountryOffer = offer.compId === 'C2';
    const resolvedDiv = isCountryOffer ? 1 : (offer.div || 1);
    const targetCompForLookup = comps[offer.compId];
    const teams = resolvedDiv === 3 ? targetCompForLookup?.teams3 : resolvedDiv === 2 ? targetCompForLookup?.teams2 : targetCompForLookup?.teams;
    const team = (teams || []).find((t: any) => t.id === offer.teamId || t.name === offer.teamName)
      || (isCountryOffer
          ? ALL_WORLD_CUP_TEAMS.map((t: any, i: number) => ({ ...t, id: i + 1 })).find((t: any) => t.name === offer.teamName || t.id === offer.teamId)
          : null);
    const newTeamName = team?.name || offer.teamName;
    const resolvedTeamId = team?.id || offer.teamId;

    const season = seasonState.season || 1;
    const currentWk = seasonState.currentWeek || 1;
    const timing = resolveContractTakeoverTiming({
      offer,
      targetComp: comps[offer.compId],
      currentSeason: season,
      currentWeek: currentWk,
      allLeaguesFinished,
      hasActiveCareerReview: Boolean(careerReview),
      careerFired: Boolean(career.fired),
      gameMode
    });
    const bonus = signingRepBonus({
      fromTier: career.tier || 1,
      toTier: offer.tier || 1,
      fromStrength: (careerTeam?.att || 0) + (careerTeam?.opp || 0) + (careerTeam?.def || 0),
      toStrength: (team?.att || 0) + (team?.opp || 0) + (team?.def || 0)
    });

    if (timing.mode === 'next_season') {
      const startSeason = timing.startSeason;
      setCareer(c => ({
        ...c,
        active: true,
        fired: false,
        offers: [],
        activeApplication: null,
        pendingAppResolutionModal: null,
        pendingWcPlayoff: null,
        wcRenewedForSeason: null,
        pendingDismissalModal: null,
        activeUltimatum: null,
        ultimatumCooldownUntilMatchday: 0,
        pendingUltimatumModal: null,
        signedForSeason: season,
        pendingNextSeasonContract: {
          compId: offer.compId,
          compName: offer.compName || comps[offer.compId]?.name || (isCountryOffer ? 'Copa del Mundo' : 'Liga'),
          div: resolvedDiv as 1 | 2 | 3,
          teamId: resolvedTeamId,
          teamName: newTeamName,
          tier: offer.tier || 1,
          color1: team?.color1 || offer.color1,
          color2: team?.color2 || offer.color2,
          isFlag: team?.isFlag ?? offer.isFlag,
          isNationalTeam: isCountryOffer,
          signingBonus: bonus,
          contractObjectives: offer.contractObjectives || [],
          requiredObjective: offer.requiredObjective,
          wasFiredBeforeSigning: Boolean(c.fired),
          signedAtSeason: season,
          signedAtWeek: currentWk,
          startSeason
        }
      }));
      setMilestoneToast({
        title: '✍️ Precontrato Firmado',
        desc: `Asumirás el mando en ${newTeamName} al inicio de la Temporada ${startSeason} (Semana 1 · Pretemporada).`,
        week: currentWk
      });
      setPendingNewSeasonAfterReview(false);
      setCareerReview(null);
      setCareerTab('main');
      setView('career');
      return;
    }

    // Incorporación inmediata (Pretemporada temprana / Invierno activo / Rescate con jornadas por delante)
    setComps(prev => {
      let next = (career.originalTeamStats || careerTeam)
        ? restoreClubOriginalStatsInComps(prev, career.originalTeamStats, careerTeam?.name)
        : { ...prev };

      // Sincronizar Champions League ('C1') con el nuevo equipo
      if (next['C1']?.teams?.length) {
        const clMember = !isCountryOffer ? next['C1'].teams.find((t: any) => t.name === newTeamName) : null;
        next['C1'] = {
          ...next['C1'],
          careerTeamId: clMember ? clMember.id : null,
          careerTeamName: clMember ? clMember.name : null,
          userTeamId: clMember ? clMember.id : null
        };
      }

      // Sincronizar Europa League ('C3') con el nuevo equipo
      if (next['C3']?.teams?.length) {
        const uelMember = !isCountryOffer ? next['C3'].teams.find((t: any) => t.name === newTeamName) : null;
        next['C3'] = {
          ...next['C3'],
          careerTeamId: uelMember ? uelMember.id : null,
          careerTeamName: uelMember ? uelMember.name : null,
          userTeamId: uelMember ? uelMember.id : null
        };
      }

      // Sincronizar Copas Nacionales ('NC1'..'NC8') con el nuevo equipo
      const newNcId = !isCountryOffer ? getNationalCupIdForLeague(offer.compId) : null;
      NATIONAL_CUP_IDS.forEach((ncId) => {
        if (next[ncId]?.teams?.length) {
          const ncMember = ncId === newNcId
            ? next[ncId].teams.find((t: any) => t.name === newTeamName)
            : null;
          next[ncId] = {
            ...next[ncId],
            careerTeamId: ncMember ? ncMember.id : null,
            careerTeamName: ncMember ? ncMember.name : null,
            userTeamId: ncMember ? ncMember.id : null
          };
        }
      });

      // Sincronizar la competición del nuevo equipo (liga o Copa del Mundo 'C2')
      if (next[offer.compId]) {
        if (isCountryOffer) {
          next['C2'] = {
            ...next['C2'],
            careerTeamId: resolvedTeamId,
            careerTeamName: newTeamName,
            userTeamId: resolvedTeamId
          };
        } else if (resolvedDiv === 3) {
          next[offer.compId] = { ...next[offer.compId], userTeamId3: resolvedTeamId };
        } else if (resolvedDiv === 2) {
          next[offer.compId] = { ...next[offer.compId], userTeamId2: resolvedTeamId };
        } else {
          next[offer.compId] = { ...next[offer.compId], userTeamId: resolvedTeamId };
        }
      }
      if (!isCountryOffer && next['C2']) {
        next['C2'] = {
          ...next['C2'],
          careerTeamId: null,
          careerTeamName: null
        };
      }

      return next;
    });

    const isClQualified = !isCountryOffer && Boolean(comps['C1']?.teams?.some((t: any) => t.name === newTeamName));
    const isUelQualified = !isCountryOffer && Boolean(comps['C3']?.teams?.some((t: any) => t.name === newTeamName));
    const isUeclQualified = !isCountryOffer && Boolean(comps['C4']?.teams?.some((t: any) => t.name === newTeamName));

    const offerDivisionStatus = resolveOfferDivisionStatus({
      targetComp: comps[offer.compId],
      resolvedDiv: resolvedDiv as 1 | 2 | 3,
      isCountryOffer,
      prevCompId: career.compId,
      prevDivisionFinished: careerDivisionFinished,
      allLeaguesFinished,
      currentWeek: currentWk,
      hasActiveCareerReview: Boolean(careerReview),
      offerIsEndOfSeason: Boolean(offer?.isEndOfSeason)
    });
    const isMidSeasonClubTransition = offerDivisionStatus.isActiveLeagueClubTransition;
    const contractMeta = resolveSignedForSeasonOnOffer({
      currentSeason: season,
      currentWeek: currentWk,
      divisionFinished: offerDivisionStatus.effectiveDivisionFinished,
      allLeaguesFinished,
      isEndOfSeasonOffer: offerDivisionStatus.effectiveIsEndOfSeasonOffer,
      isMidSeasonClubTransition,
      prevSignedForSeason: career.signedForSeason || 0
    });
    setCareer(c => ({
      ...c,
      active: true,
      compId: offer.compId, div: resolvedDiv, teamId: resolvedTeamId,
      teamName: newTeamName,
      tier: offer.tier, pe: 0, fired: false, dismissalBoardConfidence: null, offers: [], seasonLog: [],
      activeApplication: null,
      pendingAppResolutionModal: null,
      pendingWcPlayoff: null,
      wcRenewedForSeason: null,
      pendingDismissalModal: null,
      activeUltimatum: null,
      ultimatumCooldownUntilMatchday: 0,
      pendingUltimatumModal: null,
      pendingNextSeasonContract: null,
      transferredInSeason: currentWk <= 2 ? 0 : contractMeta.transferredInSeason,
      reputation: clampRep(c.reputation + bonus),
      seasonStartReputation: clampRep(c.reputation + bonus),
      signingBonus: bonus,
      clQualified: isClQualified,
      uelQualified: isUelQualified,
      ueclQualified: isUeclQualified,
      clChampion: false,
      uelChampion: false,
      ueclChampion: false,
      stats: normalizeCareerStats(c.stats),
      clQualifiedFor: null, uelQualifiedFor: null, ueclQualifiedFor: null, badStreak: 0,
      contractStart: (offer?.isWorldCupFallback || isMidSeasonClubTransition || currentWk <= 2) ? season : contractMeta.contractStart,
      contractSeasons: CONTRACT_SEASONS,
      signedForSeason: (offer?.isWorldCupFallback || isMidSeasonClubTransition || currentWk <= 2) ? 0 : contractMeta.signedForSeason,
      joinedSeason: season,
      joinedMatchday: team?.p || 0,
      lastProcessedSeason: isMidSeasonClubTransition && c.lastProcessedSeason === season ? Math.max(0, season - 1) : c.lastProcessedSeason,
      medicalImmunityWeeks: 0,
      trainedMatchday: -1,
      trainedMatchKey: null,
      trainedLeagueMatchKey: null,
      trainedClMatchKey: null,
      trainedUelMatchKey: null,
      trainedUeclMatchKey: null,
      trainedWcMatchKey: null,
      trainedNcMatchKey: null,
      trainedWeek: null,
      lastTrainingResult: null,
      completedOfficeWeeks: [],
      activeInjury: null,
      lastSimulationFeedback: null,
      morale: MORALE_DEFAULT,
      moraleTalkCooldown: 0,
      ultimoAlientoCooldown: 0,
      seasonPeEarned: 0,
      lastMoraleEvent: null,
      pendingMoraleTalk: null,
      boardMoraleMomentum: 0,
      fatigue: FATIGUE_DEFAULT,
      fatigueRotationActive: false,
      lastFatigueEvent: null,
      lastMatchWeek: null,
      activeDilemma: null,
      nextDilemmaWeek: 6,
      lastDilemmaCheckedWeek: 0,
      pendingDilemmaFollowups: [],
      activePromise: null,
      lastResolvedPromise: null,
      lastTraitProcessedLogCount: 0,
      lastTraitBonusNote: null,
      pendingBoardEvent: null,
      activeBoardChallenge: null,
      nextBoardEventWeek: 14,
      lastBoardEventCheckedWeek: 0,
      boardEventsThisSeason: 0,
      boardEventTypesUsed: [],
      earlyRenewalRespondedSeason: 0,
      originalTeamStats: team ? {
        teamId: team.id,
        compId: offer.compId,
        div: resolvedDiv,
        att: team.att,
        opp: team.opp,
        def: team.def
      } : null,
      baseDist: team ? { att: team.att, opp: team.opp, def: team.def } : c.baseDist,
      tactic: team ? { att: team.att, opp: team.opp, def: team.def } : c.tactic
    }));
    setPendingNewSeasonAfterReview(false);
    setCareerReview(null);
    setCareerTab('main');
    setView('career');
  };

  // Renovar contrato en el club actual (sin reiniciar estado activo de la temporada en curso; eso ocurre en startNewGlobalSeason)
  const renewCareerContract = () => {
    playSigningSound();
    const season = seasonState.season || 1;
    setCareer(c => ({
      ...c,
      contractStart: season + 1,
      contractSeasons: CONTRACT_SEASONS,
      seasonStartReputation: clampRep(c.reputation || 10),
      fired: false,
      dismissalBoardConfidence: null,
      offers: [],
      pendingDismissalModal: null,
      activeUltimatum: null,
      ultimatumCooldownUntilMatchday: 0,
      pendingUltimatumModal: null,
      signedForSeason: season,
      activeApplication: null,
      earlyRenewalRespondedSeason: 0
    }));
    setPendingNewSeasonAfterReview(false);
    setCareerReview(null);
    setView('career');
  };

  const closeCareerReview = () => {
    setPendingNewSeasonAfterReview(false);
    setCareerReview(null);
    setView('career');
  };

  const proceedNewSeasonAfterReview = () => {
    setPendingNewSeasonAfterReview(false);
    setCareerReview(null);
    startNewGlobalSeason('career', { skipReviewIntercept: true });
  };

  const finishWorldCupCareer = () => {
    if (isGlobalSeasonComplete({
      currentWeek: seasonState.currentWeek || 1,
      comps,
      allLeaguesFinished,
      careerWorldCupEliminated: isCareerWcEliminated,
      gameMode
    })) {
      setPendingNewSeasonAfterReview(false);
      setCareerReview(null);
      startNewGlobalSeason('career', { skipReviewIntercept: true });
      return;
    }
    handleArchiveAndResetCareer();
  };

  // Continuar al mando de la selección nacional en la siguiente Copa del Mundo
  const continueWorldCupCareer = () => {
    playSigningSound();
    const seasonNow = seasonState.season || 1;
    if (isGlobalSeasonComplete({
      currentWeek: seasonState.currentWeek || 1,
      comps,
      allLeaguesFinished,
      careerWorldCupEliminated: isCareerWcEliminated,
      gameMode
    })) {
      setPendingNewSeasonAfterReview(false);
      setCareerReview(null);
      startNewGlobalSeason('career', { skipReviewIntercept: true, continueWorldCup: true });
      return;
    }
    const summary = career.lastProcessedSeason !== seasonNow && careerTeam
      ? buildCareerReviewSummary(comps)
      : null;
    const wcWinnerTeam = summary?.isWorldCupWinner
      ? (summary.resolvedTeam || careerTeam)
      : (careerWcInfo?.champion && careerTeam ? careerTeam : null);
    if (wcWinnerTeam) {
      const wcComp = comps['C2'];
      const titleSeason = summary?.review?.season || seasonNow;
      if (wcComp && Array.isArray(wcComp.teams) && wcComp.teams.length > 0) {
        archiveCompetition('C2', 1, wcWinnerTeam, { ...wcComp, season: titleSeason });
      } else {
        const wcRecord = wcComp ? buildCupSeasonRecord(wcComp, titleSeason, wcWinnerTeam) : null;
        registerTitle({
          compId: 'C2',
          compName: wcComp?.name || 'Copa del Mundo',
          type: 'cup',
          div: 1,
          winner: {
            name: wcWinnerTeam.name,
            color1: wcWinnerTeam.color1,
            color2: wcWinnerTeam.color2,
            isFlag: wcWinnerTeam.isFlag ?? true
          },
          runnerUp: wcRecord?.runnerUp || null,
          thirdPlace: wcRecord?.thirdPlace || null,
          finalMatch: wcRecord?.finalMatch || null,
          records: wcRecord?.records,
          season: titleSeason
        });
      }
    }
    setCareer(c => {
      const rep = summary?.review ? summary.review.repAfter : c.reputation;
      const newTier = summary?.review ? summary.review.newTier : c.tier;
      const nextPe = summary?.review
        ? capPE((c.pe || 0) + summary.review.peGain, summary.resolvedTeam || careerTeam, newTier)
        : c.pe;
      const nextHistory = summary?.seasonHistoryEntry
        ? [
            summary.seasonHistoryEntry,
            ...(c.seasonHistory || []).filter((h: any) => h.season !== seasonNow || h.midSeasonFired)
          ]
        : (c.seasonHistory || []);
      return {
        ...c,
        reputation: rep,
        seasonStartReputation: clampRep(rep || 10),
        tier: newTier,
        pe: nextPe,
        trophies: summary
          ? {
              ...c.trophies,
              worldCup: (c.trophies?.worldCup || 0) + (summary.trophyDeltas?.worldCup || 0)
            }
          : c.trophies,
        seasonHistory: nextHistory,
        lastProcessedSeason: summary ? seasonNow : c.lastProcessedSeason,
        contractStart: seasonNow + 1,
        contractSeasons: CONTRACT_SEASONS,
        signedForSeason: seasonNow,
        wcRenewedForSeason: seasonNow,
        offers: [],
        activeApplication: null
      };
    });
    setPendingNewSeasonAfterReview(false);
    setCareerReview(null);
    setMilestoneToast({
      title: '🌍 Continuidad Confirmada',
      desc: `Seguirás al frente de ${careerTeam?.name || career.teamName || 'tu selección'} para la Temporada ${seasonNow + 1}.`,
      week: seasonState.currentWeek || 1
    });
    setView('career');
  };

  // Disputar el partido único de Repechaje Mundialista cuando la selección quedó fuera del sorteo
  const playWorldCupPlayoffMatch = () => {
    const playoff = career.pendingWcPlayoff;
    if (!playoff || playoff.status !== 'pending') return;
    playActionClick();

    const { userTeam, rivalTeam, season } = playoff;
    const { sh: userGoals, sa: rivalGoals } = simMatchGoals(
      userTeam.opp,
      userTeam.att,
      rivalTeam.def,
      rivalTeam.opp,
      rivalTeam.att,
      userTeam.def
    );

    let penUser: number | null = null;
    let penRival: number | null = null;
    if (userGoals === rivalGoals) {
      const pens = simPenaltyShootout(userTeam.att || 1, rivalTeam.def || 1, rivalTeam.att || 1, userTeam.def || 1);
      penUser = pens.scoreH;
      penRival = pens.scoreA;
    }

    const won = userGoals > rivalGoals || (userGoals === rivalGoals && (penUser || 0) > (penRival || 0));
    const matchResult = { userGoals, rivalGoals, penUser, penRival };

    if (won) {
      setComps(prev => ({
        ...prev,
        C2: replaceTeamInWorldCupDraw(prev['C2'], rivalTeam.id, userTeam)
      }));
      setCareer(c => ({
        ...c,
        teamId: rivalTeam.id,
        teamName: userTeam.name,
        reputation: clampRep((c.reputation || 10) + 2),
        seasonStartReputation: clampRep((c.reputation || 10) + 2),
        originalTeamStats: c.originalTeamStats
          ? { ...c.originalTeamStats, teamId: rivalTeam.id }
          : {
              teamId: rivalTeam.id,
              compId: 'C2',
              div: 1,
              att: userTeam.att,
              opp: userTeam.opp,
              def: userTeam.def
            },
        pendingWcPlayoff: {
          ...playoff,
          status: 'won',
          matchResult
        }
      }));
    } else {
      const { allOffers } = buildWorldCupNonQualifiedOffers({
        comps,
        career,
        reputation: career.reputation,
        season
      });
      setCareer(c => ({
        ...c,
        pendingWcPlayoff: {
          ...playoff,
          status: 'lost',
          matchResult,
          fallbackOffers: allOffers
        }
      }));
    }
  };

  const skipWorldCupPlayoffToOffers = () => {
    const playoff = career.pendingWcPlayoff;
    if (!playoff || playoff.status !== 'pending') return;
    const { allOffers } = buildWorldCupNonQualifiedOffers({
      comps,
      career,
      reputation: career.reputation,
      season: playoff.season
    });
    setCareer(c => ({
      ...c,
      pendingWcPlayoff: {
        ...playoff,
        status: 'lost',
        matchResult: null,
        fallbackOffers: allOffers
      }
    }));
  };

  const confirmWorldCupPlayoffWin = () => {
    const playoff = career.pendingWcPlayoff;
    setCareer(c => ({
      ...c,
      pendingWcPlayoff: null
    }));
    if (playoff?.userTeam?.name) {
      setMilestoneToast({
        title: '🌍 ¡Boleto Mundialista Ganado!',
        desc: `${playoff.userTeam.name} entra a la Copa del Mundo tras superar el repechaje.`,
        week: seasonState.currentWeek || 1
      });
    }
    setCareerTab('main');
    setView('career');
  };

  // Avanzar una semana de oficina (mercado o parón internacional)
  const advanceCareerOfficeWeek = (officeWeekNum) => {
    setCareer(c => {
      const completed = [...(c.completedOfficeWeeks || [])];
      if (!completed.includes(officeWeekNum)) {
        completed.push(officeWeekNum);
      }

      const currentComp = comps[c.compId];
      const currentTeams = currentComp ? (c.div === 3 ? currentComp.teams3 : c.div === 2 ? currentComp.teams2 : currentComp.teams) || [] : [];
      const resolvedAppState = resolveCareerApplicationAndOffers(c, {
        currentTeams,
        matchdayLabel: careerMd,
        season: seasonState.season || 1,
        currentWeek: seasonState.currentWeek || 1,
        gameMode,
        wcComp: compsRef.current['C2'] || comps['C2']
      });

      const officeRecovery = recoverFatigueForIdleWeeks(c.fatigue, 1);

      return {
        ...c,
        fatigue: officeRecovery.nextFatigue,
        ...(officeRecovery.delta !== 0 ? {
          lastFatigueEvent: {
            delta: officeRecovery.delta,
            reason: officeRecovery.reason,
            scoreAfter: officeRecovery.nextFatigue
          }
        } : {}),
        completedOfficeWeeks: completed,
        activeApplication: resolvedAppState.activeApplication,
        offers: resolvedAppState.offers,
        applicationHistory: resolvedAppState.applicationHistory,
        pendingAppResolutionModal: resolvedAppState.appResolutionModal || c.pendingAppResolutionModal
      };
    });
    const nextWk = Math.min(43, (seasonState.currentWeek || 1) + 1);
    setSeasonState(s => ({
      ...s,
      currentWeek: Math.min(43, (s.currentWeek || 1) + 1)
    }));
    notifyWeekEntry(nextWk);
  };

  // Postulación activa a un club vacante (máximo 1 activa, sólo en las 2 ventanas anuales: Sem. 1-2 y Sem. 21-24)
  const submitCareerApplication = (vacancy) => {
    if (!vacancy) return;
    const currentWk = seasonState.currentWeek || 1;
    if (!isTransferMarketOpen(currentWk)) return;
    const season = seasonState.season || 1;
    if (!career.activeApplication && career.transferredInSeason !== season && career.signedForSeason !== season) {
      playSigningSound();
    }
    setCareer(c => {
      if (c.activeApplication) return c; // Límite: máximo 1 postulación activa a la vez
      if (c.transferredInSeason === season || c.signedForSeason === season) return c; // Ya firmó en esta temporada
      return {
        ...c,
        activeApplication: {
          teamId: vacancy.teamId,
          teamName: vacancy.teamName,
          compId: vacancy.compId,
          compName: vacancy.compName,
          div: vacancy.div,
          tier: vacancy.tier,
          color1: vacancy.color1,
          color2: vacancy.color2,
          isFlag: vacancy.isFlag,
          standingStatus: vacancy.standingStatus,
          requiredObjective: vacancy.requiredObjective,
          submittedMatchday: careerMd,
          weeksRemaining: 3,
          status: 'review'
        }
      };
    });
  };

  // Si la temporada del club acabó, el balance automático espera a que
  // concluyan todas las ligas y finales europeas (UEL Sem. 39 y UCL Sem. 41).
  useEffect(() => {
    if (view !== 'career' || !careerTeam) return;

    const playsCl = (career.clQualifiedFor === (seasonState.season || 1) || Boolean(careerClInfo && !careerClInfo.notQualified)) && careerClInfo?.alive && !(careerClInfo?.champion || careerClInfo?.eliminated);
    const playsUel = Boolean(careerUelInfo && !careerUelInfo.notQualified) && careerUelInfo?.alive && !(careerUelInfo?.champion || careerUelInfo?.eliminated);
    const playsUecl = Boolean(careerUeclInfo && !careerUeclInfo.notQualified) && careerUeclInfo?.alive && !(careerUeclInfo?.champion || careerUeclInfo?.eliminated);
    const playsNc = isCareerAliveInNc;
    const playsWc = isCareerAliveInC2;
    const season = seasonState.season || 1;

    if (!canAutoOpenCareerEndSeasonModals({
      careerActive: Boolean(career.active),
      careerDivisionFinished,
      allLeaguesFinished,
      currentWeek: seasonState.currentWeek || 1,
      hasPendingUserEuropeanMatches: playsCl || playsUel || playsUecl || playsNc || playsWc,
      comps,
      reviewDone: career.lastProcessedSeason === season || career.signedForSeason === season,
      contractSigned: career.signedForSeason === season,
      careerReviewOpen: Boolean(careerReview),
      careerWorldCupEliminated: isCareerWcEliminated,
      gameMode
    })) {
      return;
    }

    openCareerReview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [career.active, careerDivisionFinished, allLeaguesFinished, careerReview, seasonState.season, seasonState.currentWeek, view, careerClInfo, careerUelInfo, careerUeclInfo, isCareerAliveInNc, isCareerAliveInC2, isCareerWcEliminated, gameMode, comps]);


  // El club puede ascender o descender de división: la carrera sigue al equipo
  // y el reseteo de puntos/estadísticas se aplica siempre, lo quiera o no el técnico
  useEffect(() => {
    if (!career.active || !career.teamId || career.compId === 'C2') return;
    const comp = comps[career.compId];
    if (!comp || comp.type !== 'league') return;
    const currentKey = career.div === 3 ? 'teams3' : career.div === 2 ? 'teams2' : 'teams';
    const inCurrent = comp[currentKey]?.some(t => t.id === career.teamId);
    if (inCurrent) return;
    let movedDiv: 1 | 2 | 3 | null = null;
    let moved: any = null;
    for (const d of [1, 2, 3] as const) {
      const k = d === 3 ? 'teams3' : d === 2 ? 'teams2' : 'teams';
      if (k === currentKey) continue;
      const foundMoved = comp[k]?.find(t => t.id === career.teamId);
      if (foundMoved) {
        movedDiv = d;
        moved = foundMoved;
        break;
      }
    }
    if (!moved || !movedDiv) return;
    const otherDiv = movedDiv;
    const teamsKey = otherDiv === 3 ? 'teams3' : otherDiv === 2 ? 'teams2' : 'teams';
    // Reseteo obligatorio de puntos y estadísticas del club al cambiar de división
    setComps(prev => ({
      ...prev,
      [career.compId]: {
        ...prev[career.compId],
        [teamsKey]: (prev[career.compId]?.[teamsKey] || []).map(t =>
          t.id === career.teamId ? { ...t, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 } : t
        )
      }
    }));
    setCareer(c => ({
      ...c,
      div: otherDiv,
      tier: tierOf(moved),
      seasonLog: [],
      baseDist: {
        att: Math.max(c.baseDist?.att || 1, moved.att),
        opp: Math.max(c.baseDist?.opp || 1, moved.opp),
        def: Math.max(c.baseDist?.def || 1, moved.def)
      },
      tactic: {
        att: Math.max(c.tactic?.att || 1, moved.att),
        opp: Math.max(c.tactic?.opp || 1, moved.opp),
        def: Math.max(c.tactic?.def || 1, moved.def)
      }
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comps, career.active, career.compId, career.div, career.teamId]);


  // Resuelve la ronda/jornada actual de una copa o mundial.
  // `ms` = resultado jugado manualmente por el usuario, o null para simular TODO.
  const processCupRound = (ms?: any, targetCompId?: string, isAutoSimManual?: boolean, compOverride?: any) => {
    const cId = targetCompId || activeCompId;
    const latestComps = compsRef.current;
    const currentComp = compOverride || latestComps[cId] || comps[cId];
    if (!currentComp || currentComp.type === 'league') return;
    const isAutoSim = isAutoSimManual ?? (!ms && cupAutoSim);

    // Verificación estricta de calendario para copas, Copas Nacionales y Mundial (C1, C3, C4, C2, NC1..NC8) cuando es simulación automática
    if (!ms && (cId === 'C1' || cId === 'C3' || cId === 'C4' || cId === 'C2' || cId.startsWith('NC'))) {
      const currentWk = seasonState.currentWeek || 1;
      const status = getCompetitionWeekStatus(latestComps[cId] || currentComp, currentWk, false, latestComps, {
        seasonNumber: seasonState.season || 1,
        ignoreCalendarSchedule:
          (gameMode === 'worldcup' && cId === 'C2') ||
          Boolean(currentComp?.isCustomTournament) ||
          cId === 'CUSTOM'
      });
      if (!status.canPlayOrSimulate) {
        if (!targetCompId && cupAutoSim) {
          setCupAutoSim(false);
        }
        return;
      }
    }

    // Control cronológico estricto (solo legado): UEL Octavos no puede disputarse si Champions antigua aún está en fase de grupos
    if (cId === 'C3' && !isSwissCustomComp(currentComp) && currentComp.phase !== 'Dieciseisavos' && currentComp.phase !== 'Terminado') {
      const c1 = latestComps['C1'];
      const isC1Done = !c1 || c1.phase !== 'groups' || (c1.matchday || 0) >= 6;
      if (!isC1Done) {
        return;
      }
    }
    // Copas y Mundiales mantienen la lógica original sin divisiones múltiples
    let effectiveMatchdayAfterRound = (currentComp.matchday || 0) + 1;
    const results: any[] = ms
      ? [{ hId: ms.home.id, aId: ms.away.id, sh: ms.scoreH, sa: ms.scoreA, penH: ms.penalties?.scoreH, penA: ms.penalties?.scoreA }]
      : [];
    if (currentComp.phase === 'groups') {
       const isCustomTournament = Boolean(currentComp.isCustomTournament || cId === 'CUSTOM');
       const isWorldCup = !isCustomTournament && cId === 'C2';
       const maxMatchdays = Number(currentComp.groupMatchdays) || (isWorldCup ? 3 : 6);
       const twoLeggedGroups = maxMatchdays > 3;
       currentComp.groups.forEach(group => {
          const groupTeams = currentComp.teams.filter(t => group.teamIds.includes(t.id));
          const currentRound = generateLeagueSchedule(groupTeams, twoLeggedGroups)[currentComp.matchday % maxMatchdays];
          if (currentRound) {
             currentRound.forEach(m => {
                const isUserMatch = Boolean(
                  ms && (
                    (m.homeId === ms.home?.id && m.awayId === ms.away?.id) ||
                    (m.homeId === ms.away?.id && m.awayId === ms.home?.id)
                  )
                );
                if (!isUserMatch) {
                   const h = currentComp.teams.find(t => t.id === m.homeId); const a = currentComp.teams.find(t => t.id === m.awayId);
                   const { sh, sa } = simMatchGoals(h?.opp, h?.att, a?.def, a?.opp, a?.att, h?.def);
                   results.push({ hId: m.homeId, aId: m.awayId, sh, sa, penH: null, penA: null });
                }
             });
          }
       });
       const updatedTeams = currentComp.teams.map(t => {
          const res = results.find(r => r.hId === t.id || r.aId === t.id);
          if (!res) return t;
          const isHome = res.hId === t.id;
          const gf = isHome ? res.sh : res.sa; const ga = isHome ? res.sa : res.sh;
          const w = gf > ga ? 1 : 0; const d = gf === ga ? 1 : 0; const l = gf < ga ? 1 : 0;
          return { ...t, p: t.p + 1, w: t.w + w, d: t.d + d, l: t.l + l, gf: t.gf + gf, ga: t.ga + ga, pts: t.pts + (w * 3 + d) };
       });
       const nextMatchday = currentComp.matchday + 1;
       effectiveMatchdayAfterRound = nextMatchday;
       const isEndOfGroups = nextMatchday >= maxMatchdays;
       let newBracket = null;
       if (isEndOfGroups) newBracket = generateKnockoutBrackets({ ...currentComp, teams: updatedTeams });
       const nextKnockoutPhase = newBracket?.Octavos?.length
         ? 'Octavos'
         : newBracket?.Cuartos?.length
           ? 'Cuartos'
           : 'Semis';
        const updatedComp = { 
          ...currentComp, 
          teams: updatedTeams, 
          history: [{ day: 'Jornada ' + nextMatchday, results }, ...(currentComp.history || [])], 
          matchday: nextMatchday, 
          phase: isEndOfGroups ? nextKnockoutPhase : 'groups', 
          bracket: newBracket 
        };
        compsRef.current = { ...compsRef.current, [cId]: updatedComp };
        updateCompById(cId, updatedComp);

        // Al culminar la fase de grupos de Champions League, inyectar los 8 terceros puestos en Europa League
        if (isEndOfGroups && cId === 'C1') {
          let uelForRef = compsRef.current['C3'];
          if (!uelForRef || !uelForRef.teams || uelForRef.teams.length === 0) {
            const autoDataRef = getAutoFillData('C3', compsRef.current);
            if (autoDataRef) {
              uelForRef = { ...compsRef.current['C3'], ...autoDataRef, id: 'C3', name: 'UEFA Europa League', type: 'cup' };
            }
          }
          if (uelForRef) {
            const syncedUelRef = syncChampionsRepescadosToUEL(updatedComp, uelForRef);
            compsRef.current = { ...compsRef.current, C1: updatedComp, C3: syncedUelRef };
          }
          setComps(prev => {
            let uel = prev['C3'];
            if (!uel || !uel.teams || uel.teams.length === 0) {
              const autoData = getAutoFillData('C3', prev);
              if (autoData) {
                uel = { ...prev['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' };
              }
            }
            if (uel) {
              const syncedUel = syncChampionsRepescadosToUEL(updatedComp, uel);
              return {
                ...prev,
                C1: updatedComp,
                C3: syncedUel
              };
            }
            return {
              ...prev,
              C1: updatedComp
            };
          });

          // Actualizar transición de modo carrera si el club del usuario disputaba Champions
          if (career.active && (updatedComp as any).careerTeamId) {
            const userTeamId = (updatedComp as any).careerTeamId;
            const userGroup = (updatedComp as any).groups?.find((g: any) => g.teamIds?.includes(userTeamId));
            if (userGroup) {
              const groupTeams = sortStandings(updatedTeams.filter((t: any) => userGroup.teamIds?.includes(t.id)));
              const userPos = groupTeams.findIndex((t: any) => t.id === userTeamId);
              if (userPos === 2) {
                // 3.º Puesto -> Accede a Octavos de UEFA Europa League
                setCareer(c => ({
                  ...c,
                  clQualified: false,
                  uelQualified: true,
                  seasonLog: [
                    {
                      matchday: (updatedComp.matchday || 6),
                      isChampions: true,
                      phase: 'Fase de Grupos',
                      rival: 'UEFA',
                      gf: 0,
                      ga: 0,
                      result: 'D',
                      rep: 1.0,
                      pe: 2
                    },
                    ...(c.seasonLog || [])
                  ]
                }));
              } else if (userPos >= 3) {
                // 4.º Puesto -> Eliminado de competiciones continentales
                setCareer(c => ({ ...c, clQualified: false, uelQualified: false }));
              } else {
                // 1.º o 2.º Puesto -> Clasificado a Octavos de Champions
                setCareer(c => ({ ...c, clQualified: true, uelQualified: false }));
              }
            }
          }
        }

        // Check if user's team was eliminated or reached repesca in group stage (solo en vista standalone de competición)
        if (isEndOfGroups && cId === activeCompId) {
          const userTeamId = currentComp.userTeamId;
          const userGroup = currentComp.groups.find(g => g.teamIds.includes(userTeamId));
          if (userGroup) {
            const groupTeams = sortStandings(updatedTeams.filter(t => userGroup.teamIds.includes(t.id)));
            const userPos = groupTeams.findIndex(t => t.id === userTeamId);
            const userTeamObj = updatedTeams.find(t => t.id === userTeamId);
            if (userPos >= 2) {
              const isCL = cId === 'C1';
              const isThirdPlaceCL = isCL && userPos === 2;

              if (isAutoSim) {
                // En "Simular Todo" no interrumpimos: adoptamos automáticamente un clasificado
                const qualified = currentComp.groups.flatMap(g => {
                  const gt = sortStandings(updatedTeams.filter(t => g.teamIds.includes(t.id)));
                  return gt.slice(0, 2).map(t => t.id);
                }).filter(id => id !== userTeamId);
                if (qualified.length) {
                  const pickedId = qualified[Math.floor(Math.random() * qualified.length)];
                  compsRef.current = { ...compsRef.current, [cId]: { ...compsRef.current[cId], userTeamId: pickedId } };
                  updateCompById(cId, { userTeamId: pickedId });
                }
              } else {
                setTimeout(() => setEliminatedModal({
                  compId: activeCompId,
                  phase: 'Fase de Grupos',
                  isRepesca: isThirdPlaceCL,
                  userTeam: userTeamObj
                }), 500);
              }
            }
          }
        }

    } else if (currentComp.phase === 'swiss') {
       const schedule = Array.isArray(currentComp.swissSchedule) ? currentComp.swissSchedule : [];
       const maxMatchdays = Number(currentComp.swissRules?.matchdays || currentComp.groupMatchdays || schedule.length || 8);
       const mdIdx = Math.max(0, Number(currentComp.matchday) || 0);
       const currentRound = schedule[mdIdx] || [];
       currentRound.forEach((m: any) => {
          const isUserMatch = Boolean(
            ms && (
              (m.homeId === ms.home?.id && m.awayId === ms.away?.id) ||
              (m.homeId === ms.away?.id && m.awayId === ms.home?.id)
            )
          );
          if (!isUserMatch) {
             const h = currentComp.teams.find((t: any) => t.id === m.homeId);
             const a = currentComp.teams.find((t: any) => t.id === m.awayId);
             const { sh, sa } = simMatchGoals(h?.opp, h?.att, a?.def, a?.opp, a?.att, h?.def);
             results.push({ hId: m.homeId, aId: m.awayId, sh, sa, penH: null, penA: null });
          }
       });
       const updatedTeams = currentComp.teams.map((t: any) => {
          const res = results.find(r => r.hId === t.id || r.aId === t.id);
          if (!res) return t;
          const isHome = res.hId === t.id;
          const gf = isHome ? res.sh : res.sa;
          const ga = isHome ? res.sa : res.sh;
          const w = gf > ga ? 1 : 0;
          const d = gf === ga ? 1 : 0;
          const l = gf < ga ? 1 : 0;
          return {
            ...t,
            p: (t.p || 0) + 1,
            w: (t.w || 0) + w,
            d: (t.d || 0) + d,
            l: (t.l || 0) + l,
            gf: (t.gf || 0) + gf,
            ga: (t.ga || 0) + ga,
            pts: (t.pts || 0) + (w * 3 + d)
          };
       });
       const nextMatchday = mdIdx + 1;
       effectiveMatchdayAfterRound = nextMatchday;
       const isEndOfSwiss = nextMatchday >= maxMatchdays;
       const newBracket = isEndOfSwiss
         ? generateSwissKnockoutBracket({ ...currentComp, teams: updatedTeams })
         : null;
       const updatedComp = {
         ...currentComp,
         teams: updatedTeams,
         history: [{ day: 'Jornada ' + nextMatchday, results }, ...(currentComp.history || [])],
         matchday: nextMatchday,
         phase: isEndOfSwiss ? 'Dieciseisavos' : 'swiss',
         bracket: newBracket
       };
       compsRef.current = { ...compsRef.current, [cId]: updatedComp };
       updateCompById(cId, updatedComp);

       if (isEndOfSwiss && cId === activeCompId) {
         const userTeamId = currentComp.userTeamId;
         const ranked = sortStandings(updatedTeams);
         const meta = getSwissStandingsMeta(ranked.length);
         const userPos = ranked.findIndex((t: any) => t.id === userTeamId);
         if (userTeamId != null && userPos >= meta.playoffEnd) {
           const userTeamObj = updatedTeams.find((t: any) => t.id === userTeamId);
           if (isAutoSim) {
             const qualified = ranked.slice(0, meta.playoffEnd).map((t: any) => t.id).filter((id: any) => id !== userTeamId);
             if (qualified.length) {
               const pickedId = qualified[Math.floor(Math.random() * qualified.length)];
               compsRef.current = { ...compsRef.current, [cId]: { ...compsRef.current[cId], userTeamId: pickedId } };
               updateCompById(cId, { userTeamId: pickedId });
             }
           } else {
             setTimeout(() => setEliminatedModal({
               compId: activeCompId,
               phase: 'Fase de Liga',
               isRepesca: false,
               userTeam: userTeamObj
             }), 500);
           }
         }
       }
    } else {
       // Eliminatorias
       const isCustomTournament = Boolean(currentComp.isCustomTournament || cId === 'CUSTOM');
       const isSwiss = isSwissCustomComp(currentComp);
       const isNationalCup = !isCustomTournament && (cId.startsWith('NC') || currentComp.id?.startsWith('NC') || Boolean(currentComp.isNationalCup));
       const isChampions = !isCustomTournament && !isNationalCup && (cId === 'C1' || cId === 'C3' || cId === 'C4' || currentComp.id === 'C1' || currentComp.id === 'C3' || currentComp.id === 'C4' || currentComp.name?.includes('Champions') || currentComp.name?.includes('Europa') || currentComp.name?.includes('Conference')) && cId !== 'C2' && currentComp.id !== 'C2' && !currentComp.name?.includes('Mundial') && !currentComp.name?.includes('World');
       const isWC = !isCustomTournament && !isNationalCup && (cId === 'C2' || currentComp.id === 'C2' || !!currentComp.isWorldCup || currentComp.name?.includes('Mundial') || currentComp.name?.includes('World'));
       const phase = currentComp.phase;
       const isTwoLeggedComp = isChampions || isSwissTwoLeggedRound(currentComp, phase);
       const isVuelta = isTwoLeggedComp && currentComp.matchday % 2 !== 0 && phase !== 'Final' && phase !== 'TercerPuesto';
       const isTwoLeggedRound = isTwoLeggedComp && phase !== 'Final' && phase !== 'TercerPuesto';
       const isDecisive = !isTwoLeggedComp || isVuelta || phase === 'Final' || phase === 'TercerPuesto';
       const newBracket = { ...currentComp.bracket };
       const matchesToProcess = (Array.isArray(newBracket[phase]) ? newBracket[phase] : [newBracket[phase]]).filter(Boolean).map((m: any) => ({ ...m }));
       newBracket[phase] = Array.isArray(currentComp.bracket?.[phase]) ? matchesToProcess : matchesToProcess[0];
       const allResults: any[] = [];

       matchesToProcess.forEach((m: any) => {
          let sh: number, sa: number, penH: any = null, penA: any = null;
          const h = currentComp.teams.find(t => t.id === (isVuelta ? m.aId : m.hId));
          const a = currentComp.teams.find(t => t.id === (isVuelta ? m.hId : m.aId));
          if (ms && m.hId === ms.home.id && m.aId === ms.away.id) {
             sh = ms.scoreH; sa = ms.scoreA; penH = ms.penalties?.scoreH ?? null; penA = ms.penalties?.scoreA ?? null;
          } else if (ms && isVuelta && m.hId === ms.away.id && m.aId === ms.home.id) {
             sh = ms.scoreA; sa = ms.scoreH; penH = ms.penalties?.scoreA ?? null; penA = ms.penalties?.scoreH ?? null;
          } else {
             const { sh: simH, sa: simA } = simMatchGoals(h?.opp, h?.att, a?.def, a?.opp, a?.att, h?.def);
             if (isVuelta) { sh = simA; sa = simH; } else { sh = simH; sa = simA; }
          }

          const isDraw = (isTwoLeggedComp && isVuelta && phase !== 'Final' && phase !== 'TercerPuesto')
            ? ((m.sh || 0) + sh === (m.sa || 0) + sa)
            : (sh === sa);
          if (isDecisive && isDraw && !hasValidDistinctPenalties({ penH, penA })) {
             const penShootout = simPenaltyShootout(h?.att || 1, a?.def || 1, a?.att || 1, h?.def || 1);
             penH = isVuelta ? penShootout.scoreA : penShootout.scoreH;
             penA = isVuelta ? penShootout.scoreH : penShootout.scoreA;
          }

          if (isVuelta) { m.sh2 = sh; m.sa2 = sa; } else { m.sh = sh; m.sa = sa; }
          if (hasValidDistinctPenalties({ penH, penA })) { m.penH = penH; m.penA = penA; }
          allResults.push(isVuelta ? { hId: m.aId, aId: m.hId, sh: sa, sa: sh, penH: penA, penA: penH } : { hId: m.hId, aId: m.aId, sh, sa, penH, penA });
       });

       let nextPhase = phase, showWinner = false;
       let matchdayIncrement = 1;
       const extraHistoryEntries: any[] = [];
       let transitionInfo: ReturnType<typeof resolvePostSemisCupTransition> | null = null;
       let resolvedWinners: Array<number | string | null> = [];

        if (!isTwoLeggedComp || isVuelta || phase === 'Final' || phase === 'TercerPuesto') {
          resolvedWinners = matchesToProcess.map((m: any) => resolveKnockoutMatchWinnerId(m, isTwoLeggedRound));
          if (isNationalCup) {
            const adv = advanceNationalCupPhaseMatches({
              cup: { ...currentComp, bracket: newBracket },
              phase,
              winners: resolvedWinners
            });
            nextPhase = adv.nextPhase;
            showWinner = adv.showWinner;
            if (nextPhase !== 'Terminado') {
              newBracket[nextPhase] = adv.nextMatches;
            }
          } else if (phase === 'PrimeraRonda') {
            nextPhase = 'Dieciseisavos';
            const byes: any[] = Array.isArray(newBracket.byeTeamIds) ? newBracket.byeTeamIds : [];
            const qualified = [...byes, ...resolvedWinners].filter((id) => id !== null && id !== undefined);
            newBracket.Dieciseisavos = Array(Math.floor(qualified.length / 2)).fill(0).map((_, i) => ({
              id: 'D' + (i + 1),
              hId: qualified[i * 2] ?? null,
              aId: qualified[i * 2 + 1] ?? null,
              sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null
            }));
          } else if (phase === 'Dieciseisavos') {
            if (isSwiss) {
              const adv = advanceSwissKnockoutAfterPlayoffs(newBracket, resolvedWinners);
              nextPhase = adv.nextPhase;
              newBracket[adv.nextPhase] = adv.nextMatches;
            } else {
              nextPhase = 'Octavos';
              const repescadoTeams = (currentComp.teams || []).filter((t: any) => t.isRepesca || (t.clOrigin && t.clOrigin.includes('Repesca')));
              newBracket.Octavos = Array(8).fill(0).map((_, i) => ({
                id: 'O' + (i + 1),
                hId: resolvedWinners[i] ?? (currentComp.teams?.[i]?.id ?? (i + 1)),
                aId: newBracket.Octavos?.[i]?.aId ?? repescadoTeams[i]?.id ?? (17 + i),
                sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null
              }));
            }
          } else if (phase === 'Octavos') {
            nextPhase = 'Cuartos';
            newBracket.Cuartos = Array(4).fill(0).map((_, i) => ({
              id: 'C' + (i + 1),
              hId: resolvedWinners[i * 2] ?? null,
              aId: resolvedWinners[i * 2 + 1] ?? null,
              sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null
            }));
          } else if (phase === 'Cuartos') {
            nextPhase = 'Semis';
            newBracket.Semis = Array(2).fill(0).map((_, i) => ({
              id: 'S' + (i + 1),
              hId: resolvedWinners[i * 2] ?? null,
              aId: resolvedWinners[i * 2 + 1] ?? null,
              sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null
            }));
          } else if (phase === 'Semis') {
            const losers = matchesToProcess.map((m: any, i: number) => {
              return m.hId === resolvedWinners[i] ? m.aId : m.hId;
            });
            newBracket.Final = [{
              id: 'F1',
              hId: resolvedWinners[0] ?? null,
              aId: resolvedWinners[1] ?? null,
              sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null
            }];
            if (isWC) {
              const tpMatch: any = {
                id: 'TP1',
                hId: losers[0] ?? null,
                aId: losers[1] ?? null,
                sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null
              };
              newBracket.TercerPuesto = [tpMatch];
              transitionInfo = resolvePostSemisCupTransition({
                phase,
                isWorldCup: true,
                isStandaloneView: !targetCompId && view === 'competition',
                userTeamId: currentComp.userTeamId,
                winners: resolvedWinners,
                losers
              });
              if (transitionInfo.shouldAutoResolveThirdPlace) {
                const tpHome = currentComp.teams.find((t: any) => t.id === tpMatch.hId);
                const tpAway = currentComp.teams.find((t: any) => t.id === tpMatch.aId);
                const { sh: tpSh, sa: tpSa } = simMatchGoals(tpHome?.opp, tpHome?.att, tpAway?.def, tpAway?.opp, tpAway?.att, tpHome?.def);
                let tpPenH: number | null = null;
                let tpPenA: number | null = null;
                if (tpSh === tpSa) {
                  const tpPen = simPenaltyShootout(tpHome?.att || 1, tpAway?.def || 1, tpAway?.att || 1, tpHome?.def || 1);
                  tpPenH = tpPen.scoreH;
                  tpPenA = tpPen.scoreA;
                }
                tpMatch.sh = tpSh;
                tpMatch.sa = tpSa;
                if (tpPenH !== null && tpPenA !== null) {
                  tpMatch.penH = tpPenH;
                  tpMatch.penA = tpPenA;
                }
                extraHistoryEntries.push({
                  day: 'Tercer Puesto',
                  results: [{ hId: tpMatch.hId, aId: tpMatch.aId, sh: tpSh, sa: tpSa, penH: tpPenH, penA: tpPenA }]
                });
                matchdayIncrement = 2;
              }
              nextPhase = transitionInfo.nextPhase;
            } else {
              nextPhase = 'Final';
            }
          } else if (phase === 'TercerPuesto') {
            transitionInfo = resolvePostSemisCupTransition({
              phase,
              isWorldCup: isWC,
              isStandaloneView: !targetCompId && view === 'competition',
              userTeamId: currentComp.userTeamId,
              winners: resolvedWinners,
              losers: matchesToProcess.map((m: any, i: number) => (m.hId === resolvedWinners[i] ? m.aId : m.hId))
            });
            nextPhase = transitionInfo.nextPhase;
          } else {
            nextPhase = 'Terminado';
            showWinner = true;
          }
       }
       if (isChampions && newBracket) {
         const clean = sanitizeChampionsBracket(newBracket, currentComp.teams);
         if (clean) Object.assign(newBracket, clean);
       }
        const dayLabel = phase === 'Final'
          ? 'Gran Final'
          : phase === 'TercerPuesto'
          ? 'Tercer Puesto'
          : isNationalCup
          ? ncPhaseLabel(phase)
          : (isSwiss && phase === 'Dieciseisavos' ? 'Play-offs (1/16)' : phase) +
            (isTwoLeggedComp ? (isVuelta ? ' (Vuelta)' : ' (Ida)') : '');
        effectiveMatchdayAfterRound = (currentComp.matchday || 0) + matchdayIncrement;
        const updatedComp = {
          history: [...extraHistoryEntries, { day: dayLabel, results: allResults }, ...(currentComp.history || [])],
          matchday: effectiveMatchdayAfterRound,
          phase: nextPhase,
          bracket: newBracket,
          showWinner
        };
        const mergedComp = { ...currentComp, ...updatedComp };
        compsRef.current = { ...compsRef.current, [cId]: mergedComp };
        setComps(prev => ({
          ...prev,
          [cId]: {
            ...currentComp,
            ...(prev[cId]?.teams?.length ? prev[cId] : {}),
            ...updatedComp
          }
        }));
        if (showWinner) {
          const clWinner = resolveCupFinalWinnerTeam(mergedComp);
          archiveCompetition(cId, 1, clWinner, mergedComp);
        }

        // Check if user's team was eliminated in knockout (solo en vista standalone)
        if ((!isTwoLeggedComp || isVuelta || phase === 'Final' || phase === 'TercerPuesto') && cId === activeCompId) {
          const userTeamId = currentComp.userTeamId;
          const wasInThisRound = matchesToProcess.some((m: any) => m.hId === userTeamId || m.aId === userTeamId);
          const userAdvanced = resolvedWinners.includes(userTeamId);
          if (wasInThisRound && !userAdvanced && !showWinner) {
            if (isAutoSim) {
              const poolType = transitionInfo?.autoSimNextUserTeamPool || 'winners';
              if (poolType === 'finalists') {
                const finalMatches = (Array.isArray(newBracket.Final) ? newBracket.Final : [newBracket.Final]).filter(Boolean);
                const finalists = finalMatches
                  .flatMap((fm: any) => [fm.hId, fm.aId])
                  .filter((id: any) => id !== null && id !== undefined && id !== userTeamId);
                if (finalists.length) {
                  const pickedId = finalists[Math.floor(Math.random() * finalists.length)];
                  compsRef.current = { ...compsRef.current, [cId]: { ...compsRef.current[cId], userTeamId: pickedId } };
                  updateCompById(cId, { userTeamId: pickedId });
                }
              } else if (poolType === 'winners') {
                const alive = resolvedWinners.filter(id => id !== null && id !== undefined && id !== userTeamId);
                if (alive.length) {
                  const pickedId = alive[Math.floor(Math.random() * alive.length)];
                  compsRef.current = { ...compsRef.current, [cId]: { ...compsRef.current[cId], userTeamId: pickedId } };
                  updateCompById(cId, { userTeamId: pickedId });
                }
              }
            } else if (!transitionInfo?.suppressEliminatedModal) {
              setTimeout(() => setEliminatedModal({ compId: activeCompId, phase }), 500);
            }
          }
        }
    }
    // Avanzar la semana del calendario de la temporada únicamente si es juego standalone sincronizado (no en modo carrera ni en Copa del Mundo directa)
    if (
      !targetCompId &&
      !career?.active &&
      view !== 'careerMatch' &&
      !(gameMode === 'worldcup' && cId === 'C2') &&
      !(gameMode === 'custom' || cId === 'CUSTOM' || currentComp?.isCustomTournament)
    ) {
      const currentWk = seasonState.currentWeek || 1;
      const currentSeasonNum = seasonState.season || 1;
      const wcAllowedThisSeason = isWorldCupSeason(currentSeasonNum);
      const expLeagueMd = getLeagueMatchdayForWeek(currentWk);
      if (expLeagueMd !== null) {
        syncLeaguesToGlobal(LEAGUE_IDS, expLeagueMd);
      }

      // Sincronizar las copas hermanas (C1, C3, C4, NC1..NC8 y Copa del Mundo C2) hasta currentWk de forma síncrona
      if (cId === 'C1' || cId === 'C3' || cId === 'C4' || cId === 'C2' || cId.startsWith('NC')) {
        const latestExpCl = getLatestExpectedCupMatchdayUpToWeek('C1', currentWk);
        const latestExpUel = getLatestExpectedCupMatchdayUpToWeek('C3', currentWk);
        const latestExpUecl = getLatestExpectedCupMatchdayUpToWeek('C4', currentWk);
        const latestExpWc = wcAllowedThisSeason ? getLatestExpectedCupMatchdayUpToWeek('C2', currentWk) : 0;
        const finishedSiblingNcs: Array<{ ncId: string; nc: any; winner: any }> = [];
        const workingSiblingComps: Record<string, any> = { ...(compsRef.current || comps) };
        let siblingChanged = false;
        let c1 = workingSiblingComps['C1'];
        let c3 = workingSiblingComps['C3'];
        let c2 = workingSiblingComps['C2'];
        if (cId !== 'C1') {
          if (latestExpCl > 0 && (!c1 || !c1.teams || c1.teams.length === 0)) {
            const autoData = getAutoFillData('C1', workingSiblingComps);
            if (autoData) { c1 = { ...workingSiblingComps['C1'], ...autoData, id: 'C1', name: 'Champions League', type: 'cup' }; siblingChanged = true; }
          }
          if (c1 && c1.teams?.length > 0 && !isCupTournamentFinished(c1) && (c1.matchday || 0) < latestExpCl) {
            let guard = 0;
            while ((c1.matchday || 0) < latestExpCl && !isCupTournamentFinished(c1) && guard++ < 20) {
              const prevMd = c1.matchday;
              c1 = simulateSingleCupStage(c1, 'C1');
              if (c1.matchday === prevMd) break;
              siblingChanged = true;
            }
          }
          if (c1) workingSiblingComps['C1'] = c1;
        }
        if (cId !== 'C3') {
          const isClDone = !c1 || c1.phase !== 'groups' || (c1.matchday || 0) >= 6;
          if (latestExpUel > 0 && (!c3 || !c3.teams || c3.teams.length === 0)) {
            const autoData = getAutoFillData('C3', workingSiblingComps);
            if (autoData) { c3 = { ...workingSiblingComps['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' }; siblingChanged = true; }
          }
          const isC3Swiss = isSwissCustomComp(c3);
          if (!isC3Swiss && isClDone && c1 && Array.isArray(c1.groups) && c3) {
            const syncedC3 = syncChampionsRepescadosToUEL(c1, c3);
            if (syncedC3 !== c3) {
              c3 = syncedC3;
              siblingChanged = true;
            }
          }
          const canSimUel = isC3Swiss || !c3 || c3.phase === 'Dieciseisavos' || isClDone;
          if (c3 && c3.teams?.length > 0 && !isCupTournamentFinished(c3) && canSimUel && (c3.matchday || 0) < latestExpUel) {
            let guard = 0;
            while ((c3.matchday || 0) < latestExpUel && !isCupTournamentFinished(c3) && guard++ < 20) {
              const prevMd = c3.matchday;
              c3 = simulateSingleCupStage(c3, 'C3', c1);
              if (c3.matchday === prevMd) break;
              siblingChanged = true;
            }
          }
          if (c3) workingSiblingComps['C3'] = c3;
        }
        if (cId !== 'C4') {
          let c4 = workingSiblingComps['C4'];
          if (latestExpUecl > 0 && (!c4 || !c4.teams || c4.teams.length === 0)) {
            const autoData = getAutoFillData('C4', workingSiblingComps);
            if (autoData) { c4 = { ...workingSiblingComps['C4'], ...autoData, id: 'C4', name: 'UEFA Conference League', type: 'cup' }; siblingChanged = true; }
          }
          if (c4 && c4.teams?.length > 0 && !isCupTournamentFinished(c4) && (c4.matchday || 0) < latestExpUecl) {
            let guard = 0;
            while ((c4.matchday || 0) < latestExpUecl && !isCupTournamentFinished(c4) && guard++ < 20) {
              const prevMd = c4.matchday;
              c4 = simulateSingleCupStage(c4, 'C4');
              if (c4.matchday === prevMd) break;
              siblingChanged = true;
            }
          }
          if (c4) workingSiblingComps['C4'] = c4;
        }
        NATIONAL_CUP_IDS.forEach((ncId) => {
          if (ncId === cId) return;
          const latestExpNc = getLatestExpectedCupMatchdayUpToWeek(ncId, currentWk);
          const cfg = NATIONAL_CUP_CONFIGS[ncId];
          let nc = workingSiblingComps[ncId];
          if (latestExpNc > 0 && (!nc || !nc.teams || nc.teams.length === 0) && workingSiblingComps[cfg.leagueId]) {
            nc = buildNationalCupFromLeague(workingSiblingComps[cfg.leagueId], ncId, null, currentSeasonNum);
            if (nc) siblingChanged = true;
          }
          if (nc && nc.teams?.length > 0 && !isCupTournamentFinished(nc) && (nc.matchday || 0) < latestExpNc) {
            const synced = syncNationalCupToWeekSafe({
              cup: nc,
              ncId,
              targetMatchday: latestExpNc,
              userTeamName: null,
              userTeamId: null,
              simulateStage: (cupState, id, override) => simulateSingleCupStage(cupState, id, null, override)
            });
            if (synced.changed) {
              nc = synced.cup;
              siblingChanged = true;
            }
            if (isCupTournamentFinished(nc)) {
              const w = resolveCupFinalWinnerTeam(nc);
              if (w) finishedSiblingNcs.push({ ncId, nc, winner: w });
            }
          }
          if (nc) workingSiblingComps[ncId] = nc;
        });
        if (cId !== 'C2' && wcAllowedThisSeason) {
          if (latestExpWc > 0 && (!c2 || !c2.teams || c2.teams.length === 0)) {
            const autoWc = getAutoFillData('C2', workingSiblingComps);
            if (autoWc) { c2 = { ...workingSiblingComps['C2'], ...autoWc, id: 'C2', name: 'Copa del Mundo', type: 'cup', isWorldCup: true, inactiveForSeason: false }; siblingChanged = true; }
          }
          if (c2 && !c2.inactiveForSeason && c2.teams?.length > 0 && !isCupTournamentFinished(c2) && (c2.matchday || 0) < latestExpWc) {
            let guard = 0;
            while ((c2.matchday || 0) < latestExpWc && !isCupTournamentFinished(c2) && guard++ < 15) {
              const prevMd = c2.matchday;
              c2 = simulateSingleCupStage(c2, 'C2');
              if (c2.matchday === prevMd) break;
              siblingChanged = true;
            }
          }
          if (c2) workingSiblingComps['C2'] = c2;
        }
        if (siblingChanged) {
          compsRef.current = workingSiblingComps;
          setComps(workingSiblingComps);
        }
        finishedSiblingNcs.forEach(({ ncId, nc, winner }) => {
          archiveCompetition(ncId, 1, winner, nc, true);
        });

        const cupAdvance = computeNextWeekAfterCupRound({
          cupId: cId,
          currentWeek: currentWk,
          nextCupMatchday: effectiveMatchdayAfterRound
        });
        if (cupAdvance.shouldAdvanceWeek) {
          setSeasonState(s => ({
            ...s,
            currentWeek: cupAdvance.nextWeek,
            globalMatchday: cupAdvance.nextGlobalMatchday ?? s.globalMatchday
          }));
          notifyWeekEntry(cupAdvance.nextWeek);
        }
      } else {
        const nextWk = Math.min(43, currentWk + 1);
        const nextGlobalMd = getLeagueMatchdayForWeek(nextWk) || (expLeagueMd ? Math.min(38, expLeagueMd + 1) : Math.min(38, globalMatchday));
        setSeasonState(s => ({
          ...s,
          currentWeek: nextWk,
          globalMatchday: nextGlobalMd
        }));
        notifyWeekEntry(nextWk);
      }
    }
  };

  const processMatchday = () => {
    if (!activeComp || !matchState) return;
    if (activeComp.type === 'league') {
      const matchDiv: 1 | 2 | 3 = matchState.matchDiv || (matchState.isDiv2Context ? 2 : 1);
      const tArray = matchDiv === 3 ? activeComp.teams3 : matchDiv === 2 ? activeComp.teams2 : activeComp.teams;
      if (!Array.isArray(tArray) || tArray.length < 2) {
        setMatchState(null);
        return;
      }
      const tMatchday = (matchDiv === 3 ? activeComp.matchday3 : matchDiv === 2 ? activeComp.matchday2 : activeComp.matchday) || 0;
      const tHistory = (matchDiv === 3 ? activeComp.history3 : matchDiv === 2 ? activeComp.history2 : activeComp.history) || [];

      const schedule = generateLeagueSchedule(tArray);
      const currentRound = Array.isArray(schedule) && tMatchday >= 0 && tMatchday < schedule.length ? schedule[tMatchday] : null;
      if (!Array.isArray(currentRound) || currentRound.length === 0) {
        setMatchState(null);
        return;
      }

      const msHomeId = matchState.home?.id;
      const msAwayId = matchState.away?.id;
      const results = currentRound.map((m: any) => {
        if (m.homeId === msHomeId || m.awayId === msHomeId || m.homeId === msAwayId || m.awayId === msAwayId) {
          if (m.homeId === msHomeId) return { hId: m.homeId, aId: m.awayId, sh: matchState.scoreH, sa: matchState.scoreA };
          if (m.homeId === msAwayId) return { hId: m.homeId, aId: m.awayId, sh: matchState.scoreA, sa: matchState.scoreH };
        }
        const h = tArray.find((t: any) => t.id === m.homeId); const a = tArray.find((t: any) => t.id === m.awayId);
        const { sh, sa } = simMatchGoals(h?.opp, h?.att, a?.def, a?.opp, a?.att, h?.def);
        return { hId: m.homeId, aId: m.awayId, sh, sa };
      });

      const updatedTeams = tArray.map((t: any) => {
        const res = results.find((r: any) => r.hId === t.id || r.aId === t.id);
        if (!res) return t;
        const isHome = res.hId === t.id;
        const gf = isHome ? res.sh : res.sa; const ga = isHome ? res.sa : res.sh;
        const w = gf > ga ? 1 : 0; const d = gf === ga ? 1 : 0; const l = gf < ga ? 1 : 0;
        return { ...t, p: t.p + 1, w: t.w + w, d: t.d + d, l: t.l + l, gf: t.gf + gf, ga: t.ga + ga, pts: t.pts + (w * 3 + d) };
      });

      const isFinished = tMatchday === schedule.length - 1;
      const nextMatchday = tMatchday + 1;
      const newHistory = [{ day: tMatchday + 1, results }, ...tHistory];

      // Datos de la división que el usuario jugó
      const playedDivUpdate: any = {};
      if (matchDiv === 3) {
        playedDivUpdate.teams3 = updatedTeams;
        playedDivUpdate.history3 = newHistory;
        playedDivUpdate.matchday3 = nextMatchday;
        playedDivUpdate.showWinner3 = isFinished;
        if (isFinished) setChampionModalDiv(3);
      } else if (matchDiv === 2) {
        playedDivUpdate.teams2 = updatedTeams;
        playedDivUpdate.history2 = newHistory;
        playedDivUpdate.matchday2 = nextMatchday;
        playedDivUpdate.showWinner2 = isFinished;
        if (isFinished) setChampionModalDiv(2);
      } else {
        playedDivUpdate.teams = updatedTeams;
        playedDivUpdate.history = newHistory;
        playedDivUpdate.matchday = nextMatchday;
        playedDivUpdate.showWinner = isFinished;
        if (isFinished) setChampionModalDiv(1);
      }

      const isCustomLeague = Boolean(activeComp?.isCustomTournament || activeCompId === 'CUSTOM' || gameMode === 'custom');
      if (isCustomLeague) {
        const updatedCustomComp = { ...activeComp, ...playedDivUpdate };
        compsRef.current = { ...compsRef.current, [activeCompId]: updatedCustomComp };
        updateActiveComp(playedDivUpdate);
        if (isFinished) {
          archiveCompetition(activeCompId, 1, sortStandings(updatedTeams)[0], updatedCustomComp);
        }
        setCompView('main');
        return;
      }

      // Simular simultáneamente las OTRAS divisiones
      ([1, 2, 3] as const).filter(d => d !== matchDiv).forEach(otherDiv => {
        const tK = otherDiv === 3 ? 'teams3' : otherDiv === 2 ? 'teams2' : 'teams';
        const mK = otherDiv === 3 ? 'matchday3' : otherDiv === 2 ? 'matchday2' : 'matchday';
        const hK = otherDiv === 3 ? 'history3' : otherDiv === 2 ? 'history2' : 'history';
        const wK = otherDiv === 3 ? 'showWinner3' : otherDiv === 2 ? 'showWinner2' : 'showWinner';
        const otherTeams = activeComp[tK];
        const otherMatchday = activeComp[mK] || 0;
        const otherHistory = activeComp[hK] || [];
        const otherSchedule = generateLeagueSchedule(otherTeams);
        const otherNotFinished = otherMatchday < otherSchedule.length;

        if (otherTeams && otherTeams.length > 0 && otherNotFinished) {
          const otherResult = simulateDivisionMatchday(otherTeams, otherMatchday, otherHistory, activeCompId, otherDiv);
          if (otherResult) {
            playedDivUpdate[tK] = otherResult.updatedTeams;
            playedDivUpdate[hK] = otherResult.newHistory;
            playedDivUpdate[mK] = otherResult.nextMatchday;
            playedDivUpdate[wK] = otherResult.isFinished;
          }
        }
      });

      // JORNADA GLOBAL SINCRONIZADA: el resultado manual queda registrado tal cual
      // y todas las demás ligas y copas de la semana resuelven de forma síncrona (respetando partidos pendientes en Carrera).
      const currentWk = seasonState.currentWeek || 1;
      const weekDataMd = getSemanaCalendario(currentWk);
      const hasLeagueThisWeekMd = Boolean(weekDataMd?.fixtures?.some((f: any) => f.competicion === 'LIGA' && f.esPartido));
      const expLeagueMd = getLeagueMatchdayForWeek(currentWk);
      const targetLeagueMd = expLeagueMd ?? nextMatchday;
      const latestExpCl = getLatestExpectedCupMatchdayUpToWeek('C1', currentWk);
      const latestExpUel = getLatestExpectedCupMatchdayUpToWeek('C3', currentWk);
      const latestExpUecl = getLatestExpectedCupMatchdayUpToWeek('C4', currentWk);
      const currentSeasonNumForMd = seasonState.season || 1;
      const isUserActiveClub = Boolean(career?.active && !isDetachedFromCurrentClub(career) && careerTeam?.name);

      let workingCompsMd: Record<string, any> = { ...(compsRef.current || comps) };
      workingCompsMd[activeCompId] = { ...workingCompsMd[activeCompId], ...playedDivUpdate };

      LEAGUE_IDS.filter(id => id !== activeCompId).forEach(compId => {
        const comp = workingCompsMd[compId];
        if (!comp || comp.type !== 'league') return;
        const { comp: updatedComp, touched } = completeLeagueToSeasonEnd(comp, compId, { targetMatchday: targetLeagueMd });
        if (touched) {
          workingCompsMd[compId] = updatedComp;
        }
      });

      let clWinnerToArchive: any = null;
      let finishedClComp: any = null;
      let uelWinnerToArchive: any = null;
      let finishedUelComp: any = null;
      let ueclWinnerToArchive: any = null;
      let finishedUeclComp: any = null;
      const ncWinnersToArchiveInMd: Array<{ ncId: string; nc: any; winner: any }> = [];

      let c1 = workingCompsMd['C1'];
      if (latestExpCl > 0 && (!c1 || !c1.teams || c1.teams.length === 0)) {
        const autoData = getAutoFillData('C1', workingCompsMd);
        if (autoData) { c1 = { ...workingCompsMd['C1'], ...autoData, id: 'C1', name: 'Champions League', type: 'cup' }; }
      }
      const skipUserClMd = isUserActiveClub && isUserAliveInCupComp(c1, careerTeam?.name, career?.teamId);
      if (!skipUserClMd && c1 && c1.teams && c1.teams.length > 0 && !isCupTournamentFinished(c1) && (c1.matchday || 0) < latestExpCl) {
        let guard = 0;
        while ((c1.matchday || 0) < latestExpCl && !isCupTournamentFinished(c1) && guard++ < 20) {
          const prevMd = c1.matchday;
          c1 = simulateSingleCupStage(c1, 'C1');
          if (c1.matchday === prevMd) break;
        }
        if (isCupTournamentFinished(c1)) {
          const resolvedClWinner = resolveCupFinalWinnerTeam(c1);
          if (resolvedClWinner) {
            clWinnerToArchive = resolvedClWinner;
            finishedClComp = c1;
          }
        }
      }
      if (c1) workingCompsMd['C1'] = c1;

      let c3 = workingCompsMd['C3'];
      if (latestExpUel > 0 && (!c3 || !c3.teams || c3.teams.length === 0)) {
        const autoData = getAutoFillData('C3', workingCompsMd);
        if (autoData) { c3 = { ...workingCompsMd['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' }; }
      }
      const isClDone = !c1 || c1.phase !== 'groups' || (c1.matchday || 0) >= 6;
      const isC3SwissMd = isSwissCustomComp(c3);
      if (!isC3SwissMd && isClDone && c1 && Array.isArray(c1.groups) && c3) {
        c3 = syncChampionsRepescadosToUEL(c1, c3);
      }
      const canSimulateUelPhase = isC3SwissMd || !c3 || c3.phase === 'Dieciseisavos' || isClDone;
      const skipUserUelMd = isUserActiveClub && isUserAliveInCupComp(c3, careerTeam?.name, career?.teamId);
      if (!skipUserUelMd && c3 && c3.teams && c3.teams.length > 0 && !isCupTournamentFinished(c3) && canSimulateUelPhase && (c3.matchday || 0) < latestExpUel) {
        let guard = 0;
        while ((c3.matchday || 0) < latestExpUel && !isCupTournamentFinished(c3) && guard++ < 20) {
          const prevMd = c3.matchday;
          c3 = simulateSingleCupStage(c3, 'C3', c1);
          if (c3.matchday === prevMd) break;
        }
        if (isCupTournamentFinished(c3)) {
          const resolvedUelWinner = resolveCupFinalWinnerTeam(c3);
          if (resolvedUelWinner) {
            uelWinnerToArchive = resolvedUelWinner;
            finishedUelComp = c3;
          }
        }
      }
      if (c3) workingCompsMd['C3'] = c3;

      let c4 = workingCompsMd['C4'];
      if (latestExpUecl > 0 && (!c4 || !c4.teams || c4.teams.length === 0)) {
        const autoData = getAutoFillData('C4', workingCompsMd);
        if (autoData) { c4 = { ...workingCompsMd['C4'], ...autoData, id: 'C4', name: 'UEFA Conference League', type: 'cup' }; }
      }
      const skipUserUeclMd = isUserActiveClub && isUserAliveInCupComp(c4, careerTeam?.name, career?.teamId);
      if (!skipUserUeclMd && c4 && c4.teams && c4.teams.length > 0 && !isCupTournamentFinished(c4) && (c4.matchday || 0) < latestExpUecl) {
        let guard = 0;
        while ((c4.matchday || 0) < latestExpUecl && !isCupTournamentFinished(c4) && guard++ < 20) {
          const prevMd = c4.matchday;
          c4 = simulateSingleCupStage(c4, 'C4');
          if (c4.matchday === prevMd) break;
        }
        if (isCupTournamentFinished(c4)) {
          const resolvedUeclWinner = resolveCupFinalWinnerTeam(c4);
          if (resolvedUeclWinner) {
            ueclWinnerToArchive = resolvedUeclWinner;
            finishedUeclComp = c4;
          }
        }
      }
      if (c4) workingCompsMd['C4'] = c4;

      NATIONAL_CUP_IDS.forEach((ncId) => {
        const latestExpNc = getLatestExpectedCupMatchdayUpToWeek(ncId, currentWk);
        if (latestExpNc <= 0) return;
        const cfg = NATIONAL_CUP_CONFIGS[ncId];
        let nc = workingCompsMd[ncId];
        if ((!nc || !nc.teams || nc.teams.length === 0) && workingCompsMd[cfg.leagueId]) {
          nc = buildNationalCupFromLeague(
            workingCompsMd[cfg.leagueId],
            ncId,
            isUserActiveClub && ncId === careerNcId ? (careerTeam?.name || null) : null,
            currentSeasonNumForMd
          );
        }
        if (nc && nc.teams && nc.teams.length > 0 && !isCupTournamentFinished(nc) && (nc.matchday || 0) < latestExpNc) {
          const synced = syncNationalCupToWeekSafe({
            cup: nc,
            ncId,
            targetMatchday: latestExpNc,
            userTeamName: isUserActiveClub && ncId === careerNcId ? careerTeam?.name : null,
            userTeamId: isUserActiveClub && ncId === careerNcId ? career.teamId : null,
            simulateStage: (cupState, id, override) => simulateSingleCupStage(cupState, id, null, override)
          });
          nc = synced.cup;
          if (isCupTournamentFinished(nc)) {
            const resolvedNcWinner = resolveCupFinalWinnerTeam(nc);
            if (resolvedNcWinner) {
              ncWinnersToArchiveInMd.push({ ncId, nc, winner: resolvedNcWinner });
            }
          }
        }
        if (nc) {
          workingCompsMd[ncId] = nc;
        }
      });

      compsRef.current = workingCompsMd;
      setComps(workingCompsMd);

      if (clWinnerToArchive && finishedClComp) {
        archiveCompetition('C1', 1, clWinnerToArchive, finishedClComp, true);
      }
      if (uelWinnerToArchive && finishedUelComp) {
        archiveCompetition('C3', 1, uelWinnerToArchive, finishedUelComp, true);
      }
      if (ueclWinnerToArchive && finishedUeclComp) {
        archiveCompetition('C4', 1, ueclWinnerToArchive, finishedUeclComp, true);
      }
      ncWinnersToArchiveInMd.forEach(({ ncId, nc, winner }) => {
        archiveCompetition(ncId, 1, winner, nc, true);
      });

      let shouldAdvanceWeekMd = true;
      if (isUserActiveClub) {
        const postC1Md = workingCompsMd['C1'];
        const postC3Md = workingCompsMd['C3'];
        const postC4Md = workingCompsMd['C4'];
        const isClDoneAfterMd = !postC1Md || postC1Md.phase !== 'groups' || (postC1Md.matchday || 0) >= 6;
        const pendingUserClMd = isUserAliveInCupComp(postC1Md, careerTeam?.name, career?.teamId) && ((postC1Md?.matchday || 0) < latestExpCl);
        const pendingUserUelMd = isUserAliveInCupComp(postC3Md, careerTeam?.name, career?.teamId) && (isSwissCustomComp(postC3Md) || (postC3Md?.phase || 'Dieciseisavos') === 'Dieciseisavos' || isClDoneAfterMd) && ((postC3Md?.matchday || 0) < latestExpUel);
        const pendingUserUeclMd = isUserAliveInCupComp(postC4Md, careerTeam?.name, career?.teamId) && ((postC4Md?.matchday || 0) < latestExpUecl);
        const pendingUserNcMd = isUserPendingNationalCupInWeek({
          ncComp: careerNcId ? workingCompsMd[careerNcId] : null,
          ncId: careerNcId,
          currentWeek: currentWk,
          careerActive: Boolean(career?.active),
          detached: isDetachedFromCurrentClub(career),
          teamName: careerTeam?.name,
          teamId: career.teamId
        });
        const userLgComp = workingCompsMd[career.compId];
        const userLgMd = (career.div === 3 ? userLgComp?.matchday3 : career.div === 2 ? userLgComp?.matchday2 : userLgComp?.matchday) || 0;
        const pendingUserLgMd = hasLeagueThisWeekMd && expLeagueMd !== null && !careerDivisionFinished && userLgMd < expLeagueMd;
        if (pendingUserClMd || pendingUserUelMd || pendingUserUeclMd || pendingUserNcMd || pendingUserLgMd) {
          shouldAdvanceWeekMd = false;
        }
      }

      if (shouldAdvanceWeekMd) {
        const nextWk = Math.min(43, currentWk + 1);
        const nextGlobalMd = getLeagueMatchdayForWeek(nextWk) || (expLeagueMd ? Math.min(38, expLeagueMd + 1) : Math.min(38, globalMatchday));
        setSeasonState(s => ({
          ...s,
          currentWeek: nextWk,
          globalMatchday: nextGlobalMd
        }));
        notifyWeekEntry(nextWk);
      }

    } else {
       processCupRound(matchState);
    }
    setCompView('main');
  };

  // Simulación automática de copas/mundiales respetando el calendario oficial (o directa en modo Copa del Mundo)
  useEffect(() => {
    const decision = shouldContinueCupAutoSim({
      cupAutoSim,
      activeComp,
      compView,
      currentWeek: seasonState.currentWeek || 1,
      allComps: comps,
      seasonNumber: seasonState.season || 1,
      ignoreCalendarSchedule:
        (gameMode === 'worldcup' && activeComp?.id === 'C2') ||
        Boolean(activeComp?.isCustomTournament) ||
        activeComp?.id === 'CUSTOM'
    });
    if (decision.shouldStop) {
      setCupAutoSim(false);
      return;
    }
    if (!decision.shouldRun) return;
    const t = setTimeout(() => processCupRound(null), 420);
    return () => clearTimeout(t);
  }, [cupAutoSim, activeComp, compView, seasonState.currentWeek, seasonState.season, gameMode, comps]);

  const handlePromotionAndNewSeason = () => {
    if (!activeComp || activeComp.type !== 'league') return;
    if (career.active || allLeaguesFinished) {
      startNewGlobalSeason();
      return;
    }

    // Archivamos a los campeones sin disparar setComps redundantes
    archiveCompetition(activeCompId, 1, null, activeComp, true);
    archiveCompetition(activeCompId, 2, null, activeComp, true);
    if (Array.isArray(activeComp.teams3) && activeComp.teams3.length > 0) {
      archiveCompetition(activeCompId, 3, null, activeComp, true);
    }

    const ns = computeLeagueNewSeason(activeComp);
    if (!ns) return;

    const nextTeams1 = ns.teams;
    let nextTeams2 = ns.teams2;
    let nextTeams3 = ns.teams3;

    const rot = rotateMiscelaneaBottom3WithBank({
      compId: activeCompId,
      prevTeams1: activeComp.teams || [],
      prevTeams2Sorted: sortStandings(activeComp.teams2 || []),
      prevTeams3Sorted: sortStandings(activeComp.teams3 || []),
      nextTeams1: nextTeams1 || [],
      nextTeams2: nextTeams2 || [],
      nextTeams3,
      bankState: clubBank,
      occupiedLeagueKeys: collectLeagueTeamNameKeys(comps)
    });
    nextTeams2 = rot.teams2;
    if (Array.isArray(rot.teams3)) nextTeams3 = rot.teams3;
    if (rot.bankState !== clubBank) {
      const savedBank = saveClubBank(rot.bankState);
      setClubBank(savedBank);
    }

    const seasonNow = seasonState.season || 1;
    const rec1 = buildSeasonRecord(activeComp.teams, seasonNow);
    const rec2 = buildSeasonRecord(activeComp.teams2, seasonNow);
    const rec3 = buildSeasonRecord(activeComp.teams3, seasonNow);

    updateActiveComp({
      championsHistory: pushRecord(rec1, activeComp.championsHistory),
      championsHistory2: pushRecord(rec2, activeComp.championsHistory2),
      championsHistory3: pushRecord(rec3, activeComp.championsHistory3),
      // Guardamos la tabla final terminada como "anterior competición" (una sola, reemplaza a la previa)
      previousStandings: buildStandingsSnapshot(activeComp.teams),
      previousStandings2: buildStandingsSnapshot(activeComp.teams2),
      previousStandings3: buildStandingsSnapshot(activeComp.teams3),
      teams: nextTeams1,
      teams2: nextTeams2,
      ...(Array.isArray(nextTeams3) ? { teams3: nextTeams3 } : {}),
      matchday: 0,
      matchday2: 0,
      matchday3: 0,
      history: [],
      history2: [],
      history3: [],
      showWinner: false,
      showWinner2: false,
      showWinner3: false
    });
  };

  const handleTotalReset = (compId) => {
    if (career?.active) return;
    setCupAutoSim(false);
    const targetCompId = compId || activeCompId;
    const defaultData = (getDefaultComps && getDefaultComps()[targetCompId]) || {};
    const prevHistory = comps[targetCompId]?.championsHistory || [];
    const prevHistory2 = comps[targetCompId]?.championsHistory2 || [];
    const prevHistory3 = comps[targetCompId]?.championsHistory3 || [];

    if (targetCompId === 'C2') {
      const seasonNow = seasonState.season || 1;
      if (gameMode !== 'worldcup' && !isWorldCupSeason(seasonNow)) {
        updateCompById('C2', createDormantWorldCupComp(comps['C2'], seasonNow));
      } else {
        const protectedWcTeam = career?.active && career.compId === 'C2' && careerTeam?.name ? careerTeam : null;
        const { nextEdition } = gameMode === 'worldcup'
          ? resolveStandaloneWorldCupResetPlan({ c2Comp: comps['C2'], currentSeason: seasonNow })
          : { nextEdition: seasonNow };
        const resetWcData = buildProtectedWorldCupResetData({
          protectedTeam: protectedWcTeam,
          prevHistory
        });
        updateCompById('C2', { ...resetWcData, season: nextEdition, inactiveForSeason: false });
        if (gameMode === 'worldcup' && nextEdition !== seasonNow) {
          setSeasonState(s => ({ ...s, season: nextEdition }));
        }
        if (protectedWcTeam && resetWcData.careerTeamId) {
          setCareer(c => (c.active && c.compId === 'C2'
            ? { ...c, teamId: resetWcData.careerTeamId, teamName: resetWcData.careerTeamName || c.teamName }
            : c));
        }
      }
    } else if (targetCompId === 'C1') {
      const clData = getAutoFillData('C1', comps);
      updateCompById('C1', {
        ...clData,
        matchday: 0,
        history: [],
        phase: clData.phase || 'swiss',
        bracket: clData.bracket ?? null,
        showWinner: false,
        userTeamId: clData.teams?.[0]?.id || 1,
        championsHistory: prevHistory
      });
    } else if (targetCompId === 'C3') {
      const uelData = getAutoFillData('C3', comps);
      updateCompById('C3', {
        ...uelData,
        id: 'C3',
        name: 'UEFA Europa League',
        type: 'cup',
        matchday: 0,
        history: [],
        phase: uelData.phase || 'swiss',
        showWinner: false,
        userTeamId: uelData.teams?.[0]?.id || 1,
        championsHistory: prevHistory
      });
    } else if (targetCompId === 'C4') {
      const ueclData = getAutoFillData('C4', comps);
      updateCompById('C4', {
        ...ueclData,
        id: 'C4',
        name: 'UEFA Conference League',
        type: 'cup',
        matchday: 0,
        history: [],
        phase: ueclData.phase || 'swiss',
        showWinner: false,
        userTeamId: ueclData.teams?.[0]?.id || 1,
        championsHistory: prevHistory
      });
    } else if (targetCompId.startsWith('NC') && NATIONAL_CUP_CONFIGS[targetCompId as keyof typeof NATIONAL_CUP_CONFIGS]) {
      const cfg = NATIONAL_CUP_CONFIGS[targetCompId as keyof typeof NATIONAL_CUP_CONFIGS];
      const rebuilt = buildNationalCupFromLeague(comps[cfg.leagueId], targetCompId, null, seasonState.season || 1);
      if (rebuilt) {
        updateCompById(targetCompId, {
          ...rebuilt,
          championsHistory: prevHistory
        });
      }
    } else if (targetCompId === 'CUSTOM' || comps[targetCompId]?.isCustomTournament) {
      const prevCustom = compsRef.current?.[targetCompId] || comps[targetCompId];
      if (prevCustom) {
        const resetPlan = resolveCustomTournamentResetPlan(prevCustom);
        let prevCustomWithHistory = prevCustom;
        if (resetPlan.isCompleted) {
          const prevHist = Array.isArray(prevCustom.championsHistory) ? prevCustom.championsHistory : [];
          const hasCurrentRecorded = prevHist.some(
            (r: any) => Number(r?.season) === resetPlan.currentSeason
          );
          if (!hasCurrentRecorded) {
            const champ = prevCustom.type === 'league'
              ? sortStandings(prevCustom.teams || [])[0]
              : resolveCupFinalWinnerTeam(prevCustom);
            if (champ) {
              const missingRec = prevCustom.type === 'league'
                ? buildSeasonRecord(prevCustom.teams || [], resetPlan.currentSeason)
                : buildCupSeasonRecord(prevCustom, resetPlan.currentSeason, champ);
              archiveCompetition(targetCompId, 1, champ, { ...prevCustom, season: resetPlan.currentSeason }, true);
              if (missingRec) {
                prevCustomWithHistory = {
                  ...prevCustom,
                  championsHistory: pushRecord(missingRec, prevHist)
                };
              }
            }
          }
        }
        const resetCustom = resetCustomCompetitionPreservingTeams(prevCustomWithHistory, resetPlan.nextSeason);
        compsRef.current = { ...compsRef.current, [targetCompId]: resetCustom };
        updateCompById(targetCompId, resetCustom);
        if (gameMode === 'custom' && resetPlan.nextSeason !== (seasonState.season || 1)) {
          setSeasonState(s => ({ ...s, season: resetPlan.nextSeason }));
        }
      }
    } else {
      updateCompById(targetCompId, {
        teams: defaultData.teams || [],
        teams2: defaultData.teams2 || [],
        teams3: defaultData.teams3 || [],
        matchday: 0,
        matchday2: 0,
        matchday3: 0,
        history: [],
        history2: [],
        history3: [],
        showWinner: false,
        showWinner2: false,
        showWinner3: false,
        phase: defaultData.phase || 'groups',
        bracket: null,
        championsHistory: prevHistory,
        championsHistory2: prevHistory2,
        championsHistory3: prevHistory3
      });
    }
    setCompView('main');
    setMatchState(null);
  };

  const compIsLeague = activeComp?.type === 'league';
  const compDiv: 1 | 2 | 3 = compIsLeague && (viewDiv === 3 || viewDiv === 2) ? viewDiv : 1;
  const compIsDiv2 = compDiv === 2;
  const compCurrentTeams = compDiv === 3 ? activeComp?.teams3 : compDiv === 2 ? activeComp?.teams2 : activeComp?.teams;
  const compShowWinner = compDiv === 3 ? Boolean(activeComp?.showWinner3) : compDiv === 2 ? Boolean(activeComp?.showWinner2) : Boolean(activeComp?.showWinner);
  const isChampionModalOpen = Boolean(
    view === 'competition' &&
    compView === 'main' &&
    activeComp &&
    compShowWinner &&
    Array.isArray(compCurrentTeams) &&
    compCurrentTeams.length > 0
  );

  const [backStackCount, setBackStackCount] = useState(() => getBackStackCount());
  const [showExitConfirmModal, setShowExitConfirmModal] = useState(false);
  const [exitReadyNotice, setExitReadyNotice] = useState(false);

  useEffect(() => {
    return subscribeBackStack(setBackStackCount);
  }, []);

  useEffect(() => {
    const cleanupFullscreen = initFullscreenLifecycle();
    const cleanupWakeLock = initScreenWakeLockLifecycle();
    return () => {
      cleanupWakeLock();
      cleanupFullscreen();
    };
  }, []);

  const openChampionModal = (targetDiv?: 1 | 2 | 3) => {
    if (!activeComp) return;
    setChampionModalTab('stats');
    if (compIsLeague) {
      const resolvedDiv: 1 | 2 | 3 = targetDiv ?? compDiv;
      setChampionModalDiv(resolvedDiv);
      updateActiveComp(resolvedDiv === 3 ? { showWinner3: true } : resolvedDiv === 2 ? { showWinner2: true } : { showWinner: true });
    } else {
      setChampionModalDiv(1);
      updateActiveComp({ showWinner: true });
    }
  };

  const closeChampionModal = () => {
    setChampionModalTab('stats');
    setChampionModalDiv(1);
    if (activeComp) {
      if (compIsLeague) {
        updateActiveComp({ showWinner: false, showWinner2: false, showWinner3: false });
      } else {
        updateActiveComp({ showWinner: false });
      }
    }
  };

  const backSnapshot: AppBackSnapshot = {
    view,
    compView,
    careerTab,
    gameMode,
    isChampionModalOpen,
    showChampionsHistory,
    showNewsModal,
    resetConfirmModal,
    hasEliminatedModal: !!eliminatedModal,
    isSeasonCalendarOpen,
    hasSimulationInjuryAlert: !!simulationInjuryAlert && view === 'career',
    hasCareerReview: !!careerReview,
    hasSelectedArchiveEntry: !!selectedArchiveEntry,
    showExitConfirmModal,
    activeStackCount: backStackCount
  };

  const desiredHistoryDepth = computeDesiredHistoryDepth(backSnapshot);
  const targetGuardCount = computeTargetGuardCount(desiredHistoryDepth);

  const pushedGuardCountRef = useRef(0);
  const lastGuardActivatedRef = useRef(false);
  const exitingAppRef = useRef(false);
  const exitingSinceRef = useRef(0);
  const exitNoticeTimerRef = useRef<number | null>(null);
  const exitFallbackTimerRef = useRef<number | null>(null);

  const performBackStep = () => {
    const action = resolveAppBackAction(navBackStateRef.current.snapshot);
    switch (action) {
      case 'closeExitConfirm':
        setShowExitConfirmModal(false);
        return true;
      case 'stack':
        return invokeTopBackHandler();
      case 'closeChampionsHistory':
        setShowChampionsHistory(false);
        return true;
      case 'closeNewsModal':
        setShowNewsModal(false);
        return true;
      case 'closeResetConfirm':
        setResetConfirmModal(false);
        return true;
      case 'closeEliminatedModal':
        setEliminatedModal(null);
        return true;
      case 'closeSeasonCalendar':
        setIsSeasonCalendarOpen(false);
        return true;
      case 'closeSimulationInjuryAlert':
        setSimulationInjuryAlert(null);
        return true;
      case 'closeCareerReview':
        closeCareerReview();
        return true;
      case 'closeChampionModal':
        closeChampionModal();
        return true;
      case 'clearArchiveEntry':
        setSelectedArchiveEntry(null);
        return true;
      case 'cancelCareerMatch':
        cancelActiveMatch();
        return true;
      case 'careerTabMain':
        setCareerTab('main');
        return true;
      case 'cancelCompMatch':
        cancelActiveMatch();
        return true;
      case 'compViewMain':
        setCompView('main');
        return true;
      case 'goHubFromComp':
        setView('hub');
        setActiveCompId(null);
        return true;
      case 'goHub':
        setView('hub');
        return true;
      case 'goWelcome':
        handleOpenWelcome();
        return true;
      case 'root':
      default:
        return false;
    }
  };

  const confirmExitApp = () => {
    setCupAutoSim(false);
    flushActiveSlotRef.current?.();
    exitingAppRef.current = true;
    exitingSinceRef.current = Date.now();
    setShowExitConfirmModal(false);
    setExitReadyNotice(false);

    if (Capacitor.isNativePlatform()) {
      CapacitorApp.exitApp().catch(() => {
        const capApp = getCapacitorAppPlugin();
        if (capApp && typeof capApp.exitApp === 'function') {
          capApp.exitApp();
        }
      });
      return;
    }

    const capApp = getCapacitorAppPlugin();
    if (capApp && typeof capApp.exitApp === 'function') {
      capApp.exitApp();
      return;
    }

    const guardsToPop = pushedGuardCountRef.current;
    pushedGuardCountRef.current = 0;
    lastGuardActivatedRef.current = false;

    const isStandaloneOrPopup =
      Boolean(window.opener) ||
      Boolean(window.matchMedia?.('(display-mode: standalone)')?.matches) ||
      Boolean((window.navigator as any)?.standalone);

    if (isStandaloneOrPopup) {
      try {
        window.close();
      } catch {}
    }

    if (exitFallbackTimerRef.current) {
      window.clearTimeout(exitFallbackTimerRef.current);
      exitFallbackTimerRef.current = null;
    }

    if (guardsToPop > 0) {
      try {
        window.history.go(-(guardsToPop + 1));
      } catch {}
      exitFallbackTimerRef.current = window.setTimeout(() => {
        try {
          window.history.go(-guardsToPop);
        } catch {}
        setExitReadyNotice(true);
        if (exitNoticeTimerRef.current) window.clearTimeout(exitNoticeTimerRef.current);
        exitNoticeTimerRef.current = window.setTimeout(() => {
          setExitReadyNotice(false);
        }, 3500);
      }, 120);
    } else {
      try {
        window.history.back();
      } catch {}
      exitFallbackTimerRef.current = window.setTimeout(() => {
        setExitReadyNotice(true);
        if (exitNoticeTimerRef.current) window.clearTimeout(exitNoticeTimerRef.current);
        exitNoticeTimerRef.current = window.setTimeout(() => {
          setExitReadyNotice(false);
        }, 3500);
      }, 120);
    }
  };

  const navBackStateRef = useRef({
    snapshot: backSnapshot,
    desiredDepth: desiredHistoryDepth,
    targetGuardCount,
    performBackStep,
    closeChampionModal
  });
  navBackStateRef.current = {
    snapshot: backSnapshot,
    desiredDepth: desiredHistoryDepth,
    targetGuardCount,
    performBackStep,
    closeChampionModal
  };

  const ensureHistoryGuards = (targetCount: number, fromUserGesture: boolean) => {
    if (typeof window === 'undefined' || !window.history) return;
    if (exitingAppRef.current) return;

    const isNativeCapacitor = Capacitor.isNativePlatform() || Boolean((window as any)?.Capacitor?.isNativePlatform?.() && getCapacitorAppPlugin());
    if (isNativeCapacitor) return;

    const hasUserActivation = fromUserGesture || Boolean((navigator as any)?.userActivation?.isActive);

    if (!window.history.state?.diceNavBase && !window.history.state?.diceNavGuard) {
      try {
        window.history.replaceState({ ...(window.history.state || {}), diceNavBase: true }, '', window.location.href);
      } catch {}
    }

    const needed = targetCount - pushedGuardCountRef.current;
    if (needed > 0) {
      for (let i = 0; i < needed; i++) {
        try {
          window.history.pushState(
            { diceNavGuard: true, guardIndex: pushedGuardCountRef.current + 1, activated: hasUserActivation },
            '',
            window.location.href
          );
          pushedGuardCountRef.current += 1;
          lastGuardActivatedRef.current = hasUserActivation;
        } catch {}
      }
    } else if (fromUserGesture && (!window.history.state?.diceNavGuard || !lastGuardActivatedRef.current)) {
      try {
        window.history.pushState(
          { diceNavGuard: true, guardIndex: pushedGuardCountRef.current + 1, activated: true },
          '',
          window.location.href
        );
        pushedGuardCountRef.current += 1;
        lastGuardActivatedRef.current = true;
      } catch {}
    }
  };

  useEffect(() => {
    ensureHistoryGuards(targetGuardCount, false);
  }, [targetGuardCount]);

  useEffect(() => {
    const handleUserGesture = (e: Event) => {
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest?.('[data-exit-confirm="true"]')) return;

      if (exitingAppRef.current) {
        if (Date.now() - exitingSinceRef.current > 700) {
          exitingAppRef.current = false;
          setExitReadyNotice(false);
        } else {
          return;
        }
      }
      ensureHistoryGuards(navBackStateRef.current.targetGuardCount, true);
    };

    const handlePopState = () => {
      if (exitingAppRef.current) return;
      pushedGuardCountRef.current = Math.max(0, pushedGuardCountRef.current - 1);
      lastGuardActivatedRef.current = Boolean(window.history.state?.diceNavGuard && window.history.state?.activated);

      const handled = navBackStateRef.current.performBackStep();
      if (!handled) {
        setShowExitConfirmModal(true);
        ensureHistoryGuards(2, false);
      } else {
        const nextMinGuard = Math.max(1, navBackStateRef.current.desiredDepth);
        if (pushedGuardCountRef.current < nextMinGuard) {
          ensureHistoryGuards(nextMinGuard, false);
        }
      }
    };

    window.addEventListener('pointerdown', handleUserGesture, { capture: true, passive: true });
    window.addEventListener('keydown', handleUserGesture, true);
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('pointerdown', handleUserGesture, { capture: true });
      window.removeEventListener('keydown', handleUserGesture, true);
      window.removeEventListener('popstate', handlePopState);
      if (exitNoticeTimerRef.current) window.clearTimeout(exitNoticeTimerRef.current);
      if (exitFallbackTimerRef.current) window.clearTimeout(exitFallbackTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let listenerHandle: any = null;
    let disposed = false;
    let bound = false;
    let pollTimer: number | null = null;
    let attempts = 0;

    const triggerNativeBack = () => {
      const handled = navBackStateRef.current.performBackStep();
      if (!handled) {
        setShowExitConfirmModal(true);
      }
    };

    const tryBindCapacitor = () => {
      if (disposed || bound) return true;
      if (Capacitor.isNativePlatform()) {
        bound = true;
        CapacitorApp.addListener('backButton', triggerNativeBack)
          .then((handle) => {
            if (disposed) {
              handle.remove();
            } else {
              listenerHandle = handle;
            }
          })
          .catch(() => {
            bound = false;
          });
        return true;
      }
      const capApp = getCapacitorAppPlugin();
      if (!capApp) return false;
      bound = true;
      Promise.resolve(capApp.addListener('backButton', triggerNativeBack))
        .then((handle: any) => {
          if (disposed && handle && typeof handle.remove === 'function') {
            handle.remove();
          } else {
            listenerHandle = handle;
          }
        })
        .catch(() => {});
      return true;
    };

    const handleCordovaBackButton = (e: Event) => {
      e.preventDefault();
      triggerNativeBack();
    };
    document.addEventListener('backbutton', handleCordovaBackButton, false);

    if (!tryBindCapacitor()) {
      pollTimer = window.setInterval(() => {
        attempts += 1;
        if (tryBindCapacitor() || attempts >= 20) {
          if (pollTimer !== null) {
            window.clearInterval(pollTimer);
            pollTimer = null;
          }
        }
      }, 150);
    }

    return () => {
      disposed = true;
      document.removeEventListener('backbutton', handleCordovaBackButton, false);
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
      if (listenerHandle && typeof listenerHandle.remove === 'function') {
        listenerHandle.remove();
      }
    };
  }, []);

  useEffect(() => {
    if (!isChampionModalOpen && !showExitConfirmModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (showExitConfirmModal) {
          setShowExitConfirmModal(false);
        } else if (isChampionModalOpen) {
          navBackStateRef.current.closeChampionModal();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isChampionModalOpen, showExitConfirmModal]);

  const compSortedTeams = useMemo(() => {
    if (!compCurrentTeams || compCurrentTeams.length === 0) return [];
    return sortStandings(compCurrentTeams);
  }, [compCurrentTeams]);

  const resolvedCareerCompTeamId = useMemo(() => {
    if (!career.active || !careerTeam?.name || !activeComp) return null;
    if (activeCompId === career.compId) {
      if (compDiv === career.div) return career.teamId;
    }
    if (activeCompId === 'C1' || activeCompId === 'C3' || activeCompId === 'C4' || activeCompId === 'C2') {
      const found = (activeComp?.teams || []).find((t: any) => t.name === careerTeam.name);
      return found ? found.id : null;
    }
    return null;
  }, [compDiv, career.active, career.compId, career.div, career.teamId, careerTeam?.name, activeCompId, activeComp]);

  const compWinner = useMemo(() => {
    if (!activeComp || !compCurrentTeams || compCurrentTeams.length === 0) return null;
    if (compIsLeague) return compSortedTeams[0];
    return resolveCupFinalWinnerTeam(activeComp) || compCurrentTeams[0];
  }, [activeComp, compCurrentTeams, compIsLeague, compSortedTeams]);

  useEffect(() => {
    if (view !== 'competition' || !activeComp) return;
    if (activeCompId === 'C3') {
      if (!activeComp?.teams?.length || (!activeComp?.swissSchedule?.length && !activeComp?.bracket)) {
        const uelData = getAutoFillData('C3', comps);
        if (uelData) updateActiveComp({ ...uelData, id: 'C3', name: 'UEFA Europa League', type: 'cup' });
      }
    } else if (activeCompId === 'C4') {
      if (!activeComp?.teams?.length || (!activeComp?.swissSchedule?.length && !activeComp?.bracket)) {
        const ueclData = getAutoFillData('C4', comps);
        if (ueclData) updateActiveComp({ ...ueclData, id: 'C4', name: 'UEFA Conference League', type: 'cup' });
      }
    } else if (activeCompId === 'C1') {
      if (!activeComp?.teams?.length || (!activeComp?.swissSchedule?.length && !activeComp?.groups?.length)) {
        const clData = getAutoFillData('C1', comps);
        if (clData) updateActiveComp({ ...clData, id: 'C1', name: 'Champions League', type: 'cup' });
      }
    } else if (!compIsLeague && activeComp.phase !== 'groups' && activeComp.phase !== 'swiss' && !activeComp.bracket && !activeComp.inactiveForSeason) {
      const newBracket = generateKnockoutBrackets(activeComp);
      if (newBracket) updateActiveComp({ bracket: newBracket });
    }
  }, [view, activeCompId, activeComp?.phase, activeComp?.bracket, activeComp?.teams?.length, activeComp?.groups, activeComp?.swissSchedule?.length, activeComp?.inactiveForSeason, compIsLeague]);

  const isViewingWorldCup = Boolean(
    view === 'competition' &&
    activeCompId !== 'CUSTOM' &&
    !comps[activeCompId]?.isCustomTournament && (
      activeCompId === 'C2' ||
      comps[activeCompId]?.id === 'C2' ||
      comps[activeCompId]?.isWorldCup ||
      comps[activeCompId]?.name?.toLowerCase().includes('copa del mundo') ||
      comps[activeCompId]?.name?.toLowerCase().includes('mundial') ||
      comps[activeCompId]?.name?.toLowerCase().includes('world cup')
    )
  );

  const isCareerActive = Boolean(
    view === 'career' || view === 'careerSelect' || view === 'careerMatch'
  );

  useEffect(() => {
    document.body.dataset.state = view === 'welcome' ? 'title' : 'playing';
    return () => {
      delete document.body.dataset.state;
    };
  }, [view]);

  useEffect(() => {
    return subscribeTitles(() => {
      if (!hydratingSlotRef.current) {
        setPalmaresVersion(v => v + 1);
      }
    });
  }, []);

  const seasonStateRef = useRef(seasonState);
  seasonStateRef.current = seasonState;
  const archiveRef = useRef(archive);
  archiveRef.current = archive;
  const careerRef = useRef(career);
  careerRef.current = career;
  const pastCareersRef = useRef(pastCareers);
  pastCareersRef.current = pastCareers;
  const activeSlotIdRef = useRef(activeSlotId);
  activeSlotIdRef.current = activeSlotId;
  const slotsRegistryRef = useRef(slotsRegistry);
  slotsRegistryRef.current = slotsRegistry;
  const viewRef = useRef(view);
  viewRef.current = view;
  const gameModeRef = useRef<GameMode>(gameMode);
  gameModeRef.current = gameMode;

  const buildCurrentSlotSnapshot = (slotId: SlotId, prunedCompsOverride?: any): SaveSlotSnapshot => {
    const existing = slotsRegistryRef.current.slots[slotId];
    const modeNow = gameModeRef.current;
    const prunedComps = prunedCompsOverride ?? pruneCompsForStorage(compsRef.current, 38);
    const defaultName =
      modeNow === 'worldcup'
        ? `Mundial ${slotId}`
        : modeNow === 'custom'
          ? (prunedComps?.['CUSTOM']?.name || `Torneo ${slotId}`)
          : `Partida ${slotId}`;
    return {
      slotId,
      name: existing?.name || defaultName,
      updatedAt: Date.now(),
      gameMode: modeNow,
      comps: prunedComps,
      seasonState: { ...seasonStateRef.current, gameMode: modeNow },
      archive: archiveRef.current,
      career: careerRef.current,
      pastCareers: pastCareersRef.current,
      palmares: getTitles()
    };
  };

  const flushActiveSlotNowSync = (overrideSlotId?: SlotId | null) => {
    if (hydratingSlotRef.current) return;
    let targetId = overrideSlotId ?? activeSlotIdRef.current;
    if (!targetId && viewRef.current !== 'welcome') {
      targetId = findFirstFreeSlotId(slotsRegistryRef.current) ?? 1;
    }
    if (!targetId) return;

    if (slotSaveTimerRef.current) {
      window.clearTimeout(slotSaveTimerRef.current);
      slotSaveTimerRef.current = null;
    }

    const curComps = pruneCompsForStorage(compsRef.current, 38);
    const curMode: GameMode = gameModeRef.current;
    const curSeason = { ...seasonStateRef.current, gameMode: curMode };
    persistJsonHybrid(`${APP_ID}_comps`, compsRef.current, { localStorageValue: curComps });
    persistJsonHybrid(SEASON_KEY, curSeason);
    persistJsonHybrid(`${APP_ID}_archive`, archiveRef.current);
    persistJsonHybrid(`${APP_ID}_career`, careerRef.current);
    persistJsonHybrid(`${APP_ID}_career_history`, pastCareersRef.current);

    const snap = buildCurrentSlotSnapshot(targetId, curComps);
    const nextRegistry = saveSlotInRegistry(slotsRegistryRef.current, snap);
    slotsRegistryRef.current = nextRegistry;
    persistSaveSlotsRegistry(nextRegistry);
    setSlotsRegistry(nextRegistry);
    if (activeSlotIdRef.current !== targetId) {
      activeSlotIdRef.current = targetId;
      setActiveSlotId(targetId);
    }
    saveActiveSlotId(targetId);
  };
  flushActiveSlotRef.current = flushActiveSlotNowSync;

  const flushActiveSlotToRegistry = (overrideSlotId?: SlotId | null) => {
    flushActiveSlotNowSync(overrideSlotId);
  };

  // Guardado automático obligatorio al salir, minimizar o pasar a segundo plano (web y APK Capacitor)
  useEffect(() => {
    const flushIfPlaying = () => {
      if (viewRef.current !== 'welcome' || activeSlotIdRef.current) {
        flushActiveSlotRef.current?.();
      }
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushIfPlaying();
      }
    };
    window.addEventListener('pagehide', flushIfPlaying);
    window.addEventListener('beforeunload', flushIfPlaying);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('pause', flushIfPlaying, false);

    let stateHandle: any = null;
    let pauseHandle: any = null;
    let disposed = false;

    const bindLifecycle = (cap: any) => {
      if (!cap || typeof cap.addListener !== 'function') return;
      Promise.resolve(
        cap.addListener('appStateChange', (state: { isActive?: boolean }) => {
          if (!state?.isActive) flushIfPlaying();
        })
      )
        .then((h: any) => {
          if (disposed) h?.remove?.();
          else stateHandle = h;
        })
        .catch(() => {});
      Promise.resolve(cap.addListener('pause', flushIfPlaying))
        .then((h: any) => {
          if (disposed) h?.remove?.();
          else pauseHandle = h;
        })
        .catch(() => {});
    };

    if (Capacitor.isNativePlatform()) {
      bindLifecycle(CapacitorApp);
    } else {
      bindLifecycle(getCapacitorAppPlugin());
    }

    return () => {
      disposed = true;
      window.removeEventListener('pagehide', flushIfPlaying);
      window.removeEventListener('beforeunload', flushIfPlaying);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('pause', flushIfPlaying, false);
      stateHandle?.remove?.();
      pauseHandle?.remove?.();
    };
  }, []);

  useEffect(() => {
    if (view === 'welcome' || hydratingSlotRef.current) return;
    if (!activeSlotId) {
      const autoSlotId = findFirstFreeSlotId(slotsRegistry) ?? 1;
      setActiveSlotId(autoSlotId);
      saveActiveSlotId(autoSlotId);
      return;
    }
    if (slotSaveTimerRef.current) {
      window.clearTimeout(slotSaveTimerRef.current);
    }
    slotSaveTimerRef.current = window.setTimeout(() => {
      if (!hydratingSlotRef.current) {
        flushActiveSlotToRegistry(activeSlotId);
      }
    }, 150);
    return () => {
      if (slotSaveTimerRef.current) {
        window.clearTimeout(slotSaveTimerRef.current);
        slotSaveTimerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comps, seasonState, archive, career, pastCareers, palmaresVersion, activeSlotId, view]);

  const resetTransientModalsAndMatch = (nextWeekForNotice: number) => {
    setCupAutoSim(false);
    setResetConfirmModal(false);
    setShowNewsModal(false);
    setShowChampionsHistory(false);
    setIsSeasonCalendarOpen(false);
    setEliminatedModal(null);
    setCareerReview(null);
    setPendingNewSeasonAfterReview(false);
    setSimulationInjuryAlert(null);
    setSelectedArchiveEntry(null);
    setMatchState(null);
    setActiveCompId(null);
    setCompView('main');
    setCareerTab('main');
    setCareerMarketSubTab('jobs');
    const marketNotice = getTransferMarketNotice(nextWeekForNotice);
    setMilestoneToast(
      marketNotice?.type === 'OPENING'
        ? { title: marketNotice.title, desc: marketNotice.desc, week: nextWeekForNotice, isMarket: true }
        : null
    );
  };

  const handleStartNewGame = (mode: GameMode = 'technical', replaceSlotId?: SlotId, customConfig?: CustomTournamentConfig) => {
    const selectedMode: GameMode = mode === 'worldcup' ? 'worldcup' : mode === 'custom' ? 'custom' : 'technical';
    const targetSlotId = replaceSlotId ?? findFirstFreeSlotId(slotsRegistry) ?? 1;
    if (slotSaveTimerRef.current) {
      window.clearTimeout(slotSaveTimerRef.current);
      slotSaveTimerRef.current = null;
    }
    hydratingSlotRef.current = true;

    const freshComps = applyTeamOverridesToComps(getDefaultComps(), teamOverrides);
    if (selectedMode === 'technical') {
      freshComps['C2'] = createDormantWorldCupComp(freshComps['C2'], 1);
    } else if (selectedMode === 'custom') {
      freshComps['C2'] = createDormantWorldCupComp(freshComps['C2'], 1);
      let resolvedCustomConfig = customConfig;
      if (!resolvedCustomConfig) {
        const catalog = buildCustomClubCatalog({ clubBank, teamOverrides });
        const selectedClubs = resolveCustomTournamentParticipants({
          catalog,
          targetCount: 10,
          selectionMode: 'autofill'
        });
        resolvedCustomConfig = {
          name: 'Liga Personalizada (10)',
          format: 'league10',
          selectionMode: 'autofill',
          selectedClubs
        };
      }
      freshComps['CUSTOM'] = buildCustomCompetitionState(resolvedCustomConfig);
    } else if (freshComps['C2']) {
      freshComps['C2'] = { ...freshComps['C2'], season: 1, inactiveForSeason: false };
    }
    const freshSeason = { ...DEFAULT_SEASON_STATE, gameMode: selectedMode };
    const freshCareer = { ...DEFAULT_CAREER };

    syncActiveCustomCrestsFromComps(freshComps, [], clubBank);
    setComps(freshComps);
    setSeasonState(freshSeason);
    setArchive([]);
    setCareer(freshCareer);
    setPastCareers([]);
    replaceTitles([]);
    resetTransientModalsAndMatch(freshSeason.currentWeek);
    if (selectedMode === 'worldcup' || selectedMode === 'custom') {
      setMilestoneToast(null);
    }

    const newSnapshot: SaveSlotSnapshot = {
      slotId: targetSlotId,
      name:
        selectedMode === 'worldcup'
          ? `Mundial ${targetSlotId}`
          : selectedMode === 'custom'
            ? (freshComps['CUSTOM']?.name || `Torneo ${targetSlotId}`)
            : `Partida ${targetSlotId}`,
      updatedAt: Date.now(),
      gameMode: selectedMode,
      comps: pruneCompsForStorage(freshComps, 38),
      seasonState: freshSeason,
      archive: [],
      career: freshCareer,
      pastCareers: [],
      palmares: []
    };

    const nextRegistry = saveSlotInRegistry(slotsRegistry, newSnapshot);
    slotsRegistryRef.current = nextRegistry;
    persistSaveSlotsRegistry(nextRegistry);
    setSlotsRegistry(nextRegistry);
    activeSlotIdRef.current = targetSlotId;
    setActiveSlotId(targetSlotId);
    saveActiveSlotId(targetSlotId);

    if (selectedMode === 'worldcup') {
      setViewDiv(1);
      setActiveCompId('C2');
      setCompView('main');
      setView('competition');
    } else if (selectedMode === 'custom') {
      setViewDiv(1);
      setActiveCompId('CUSTOM');
      setCompView('main');
      setView('competition');
    } else {
      setActiveCompId(null);
      setCompView('main');
      setView('hub');
    }

    window.setTimeout(() => {
      hydratingSlotRef.current = false;
    }, 0);
  };

  const handleLoadSlot = (slotId: SlotId) => {
    const slot = slotsRegistry.slots[slotId];
    if (!slot) return;
    if (slotSaveTimerRef.current) {
      window.clearTimeout(slotSaveTimerRef.current);
      slotSaveTimerRef.current = null;
    }
    hydratingSlotRef.current = true;

    const rawMode = slot.gameMode || slot.seasonState?.gameMode;
    const loadedGameMode: GameMode =
      rawMode === 'worldcup' ? 'worldcup' : rawMode === 'custom' ? 'custom' : 'technical';
    const loadedCareer = slot.career ? { ...DEFAULT_CAREER, ...slot.career } : { ...DEFAULT_CAREER };
    const loadedSeason = {
      ...DEFAULT_SEASON_STATE,
      ...(slot.seasonState || {}),
      gameMode: loadedGameMode
    };
    const loadedArchive = Array.isArray(slot.archive) ? sanitizeArchive(slot.archive) : [];
    const loadedPastCareers = Array.isArray(slot.pastCareers) ? slot.pastCareers : [];
    const loadedPalmares = Array.isArray(slot.palmares) ? slot.palmares : [];
    const loadedComps = restoreCompsSnapshot(
      slot.comps,
      teamOverrides,
      loadedCareer.active ? loadedCareer.teamName : null,
      loadedSeason.season || 1,
      loadedGameMode
    );

    syncActiveCustomCrestsFromComps(loadedComps, loadedPastCareers, clubBank);
    setComps(loadedComps);
    setSeasonState(loadedSeason);
    setArchive(loadedArchive);
    setCareer(loadedCareer);
    setPastCareers(loadedPastCareers);
    replaceTitles(loadedPalmares);
    registerTitles(extractRecoverableTitlesFromState(loadedComps, loadedCareer, LEAGUE_IDS));
    resetTransientModalsAndMatch(loadedSeason.currentWeek || 1);
    if (loadedGameMode === 'worldcup' || loadedGameMode === 'custom') {
      setMilestoneToast(null);
    }

    activeSlotIdRef.current = slotId;
    setActiveSlotId(slotId);
    saveActiveSlotId(slotId);
    if (loadedGameMode === 'worldcup') {
      setViewDiv(1);
      setActiveCompId('C2');
      setCompView('main');
      setView('competition');
    } else if (loadedGameMode === 'custom') {
      setViewDiv(1);
      setActiveCompId(loadedComps['CUSTOM'] ? 'CUSTOM' : 'L1');
      setCompView('main');
      setView('competition');
    } else {
      setActiveCompId(null);
      setCompView('main');
      setView('hub');
    }

    window.setTimeout(() => {
      hydratingSlotRef.current = false;
    }, 0);
  };

  const handleDeleteSlot = (slotId: SlotId) => {
    setSlotsRegistry(prev => {
      const next = deleteSlotInRegistry(prev, slotId);
      slotsRegistryRef.current = next;
      persistSaveSlotsRegistry(next);
      return next;
    });

    if (activeSlotId === slotId) {
      if (slotSaveTimerRef.current) {
        window.clearTimeout(slotSaveTimerRef.current);
        slotSaveTimerRef.current = null;
      }
      activeSlotIdRef.current = null;
      setActiveSlotId(null);
      saveActiveSlotId(null);
      const freshComps = applyTeamOverridesToComps(getDefaultComps(), teamOverrides);
      freshComps['C2'] = createDormantWorldCupComp(freshComps['C2'], 1);
      setComps(freshComps);
      setSeasonState({ ...DEFAULT_SEASON_STATE });
      setArchive([]);
      setCareer({ ...DEFAULT_CAREER });
      setPastCareers([]);
      replaceTitles([]);
    }
  };

  const handleOpenWelcome = () => {
    setCupAutoSim(false);
    const pendingSlotId = activeSlotIdRef.current ?? (findFirstFreeSlotId(slotsRegistryRef.current) ?? 1);
    setView('welcome');
    window.setTimeout(() => {
      flushActiveSlotRef.current?.(pendingSlotId);
    }, 40);
  };

  const handleSaveTeamOverrides = (nextOverrides: CustomTeamOverridesMap) => {
    const prevOverrides = teamOverrides;
    const defaultComps = getDefaultComps();
    setTeamOverrides(nextOverrides);
    saveCustomTeamOverrides(nextOverrides);
    setComps(prev => reconcileTeamOverridesInComps(prev, prevOverrides, nextOverrides, defaultComps));
  };

  const handleResetAllTeamOverrides = () => {
    const prevOverrides = teamOverrides;
    const defaultComps = getDefaultComps();
    clearCustomTeamOverrides();
    setTeamOverrides({});
    setComps(prev => reconcileTeamOverridesInComps(prev, prevOverrides, {}, defaultComps));
  };

  const handleSaveClubBank = (nextBank: ClubBankState) => {
    const saved = saveClubBank(nextBank);
    setClubBank(saved);
  };

  const handleResetClubBank = () => {
    const restored = saveClubBank(restoreSeededBankClubs(clubBank, { keepCustomClubs: true }));
    setClubBank(restored);
  };

  const slotSummaries = useMemo(() => buildSlotSummaries(slotsRegistry), [slotsRegistry]);

  useEffect(() => {
    document.body.dataset.careerActive = isCareerActive ? 'true' : 'false';
    return () => {
      delete document.body.dataset.careerActive;
    };
  }, [isCareerActive]);

  // Mantener la pantalla activa mientras el usuario juega (evita atenuación/apagado automático por inactividad)
  useEffect(() => {
    let sentinel: any = null;
    let disposed = false;

    const requestWakeLock = async () => {
      if (disposed || document.visibilityState !== 'visible') return;
      const wl = (navigator as any)?.wakeLock;
      if (!wl || typeof wl.request !== 'function' || sentinel) return;
      try {
        const lock = await wl.request('screen');
        if (disposed) {
          lock?.release?.().catch(() => {});
          return;
        }
        sentinel = lock;
        lock?.addEventListener?.('release', () => {
          if (sentinel === lock) sentinel = null;
        });
      } catch {
        // Silencioso si el navegador/iframe no permite Wake Lock o requiere gesto previo
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void requestWakeLock();
      }
    };

    const handleFirstGesture = () => {
      void requestWakeLock();
    };

    void requestWakeLock();
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
      if (sentinel) {
        sentinel.release?.().catch(() => {});
        sentinel = null;
      }
    };
  }, []);

  return (
    <div className='relative h-full w-full bg-[#0B1511] font-sans text-white overflow-hidden flex flex-col'>
      {view === 'welcome' ? (
        <WelcomeScreen
          slotSummaries={slotSummaries}
          activeSlotId={activeSlotId}
          onStartNewGame={handleStartNewGame}
          onLoadSlot={handleLoadSlot}
          onDeleteSlot={handleDeleteSlot}
          teamOverrides={teamOverrides}
          onSaveTeamOverrides={handleSaveTeamOverrides}
          onResetAllTeamOverrides={handleResetAllTeamOverrides}
          clubBank={clubBank}
          onSaveClubBank={handleSaveClubBank}
          onResetClubBank={handleResetClubBank}
        />
      ) : (
        <>
          {/* Global Stage Background: render only the active stage + single matching orientation */}
          {isCareerActive ? (
            <div
              className='fixed inset-0 z-0 pointer-events-none overflow-hidden [contain:strict]'
              aria-hidden='true'
            >
              <img
                src={careerStadiumBg}
                alt=''
                decoding='async'
                referrerPolicy='no-referrer'
                className='w-full h-full object-cover object-center'
              />
            </div>
          ) : (() => {
            const isChampionsBg = view === 'competition' && activeCompId === 'C1';
            const isEuropaBg = view === 'competition' && activeCompId === 'C3';
            const isConferenceBg = view === 'competition' && activeCompId === 'C4';
            const isWorldCupBg = view === 'competition' && activeCompId === 'C2';
            const isHubBg = view === 'hub' || view === 'rules' || view === 'archive';

            if (isChampionsBg || isEuropaBg || isConferenceBg || isWorldCupBg || isHubBg) {
              const portraitSrc = isChampionsBg
                ? championsStadiumPortraitBg
                : isEuropaBg
                  ? europaStadiumPortraitBg
                  : isConferenceBg
                    ? conferenceStadiumPortraitBg
                    : isWorldCupBg
                      ? worldcupStadiumPortraitBg
                      : hubStadiumPortraitBg;
              const landscapeSrc = isChampionsBg
                ? championsStadiumLandscapeBg
                : isEuropaBg
                  ? europaStadiumLandscapeBg
                  : isConferenceBg
                    ? conferenceStadiumLandscapeBg
                    : isWorldCupBg
                      ? worldcupStadiumLandscapeBg
                      : hubStadiumLandscapeBg;
              const altText = isChampionsBg
                ? 'UEFA Champions League'
                : isEuropaBg
                  ? 'UEFA Europa League'
                  : isConferenceBg
                    ? 'UEFA Conference League'
                    : isWorldCupBg
                      ? 'Copa del Mundo FIFA'
                      : 'SimulaciónHub Estadio';

              return (
                <div
                  className='fixed inset-0 z-0 pointer-events-none overflow-hidden [contain:strict]'
                  aria-hidden='true'
                >
                  <picture className='block w-full h-full'>
                    <source media='(orientation: portrait)' srcSet={portraitSrc} />
                    <img
                      src={landscapeSrc}
                      alt={altText}
                      decoding='async'
                      referrerPolicy='no-referrer'
                      className='w-full h-full object-cover object-center'
                    />
                  </picture>
                  {isConferenceBg && (
                    <div className='absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/45' />
                  )}
                </div>
              );
            }

            return (
              <div
                className='fixed inset-0 bg-cover bg-center bg-no-repeat z-0 pointer-events-none [contain:strict]'
                style={{
                  backgroundImage: `url('${modalAndGenericStadiumBg}')`
                }}
              />
            );
          })()}

          {/* Ultra-light Stadium Edge Scrim (keeps full pitch/stadium crisp and clearly visible without GPU blur) */}
          <div
            className={`fixed inset-0 z-0 pointer-events-none ${
              isCareerActive
                ? 'bg-gradient-to-b from-[#030d07]/22 via-transparent to-[#030d07]/36'
                : 'bg-gradient-to-b from-[#030d07]/30 via-[#041109]/10 to-[#030d07]/40'
            }`}
          />

          <div className={`relative z-10 w-full h-full cn-safe-screen flex flex-col overflow-hidden ${isCareerActive ? 'career-glass-ui' : ''}`}>
              {(view === 'hub' || view === 'rules' || view === 'archive') && (
                <div key='hub' className='flex-1 min-h-0 flex flex-col overflow-hidden sim-view-enter'>
                  <HubView
                    career={career}
                    onOpenCareer={openCareer}
                    onOpenCareerMarket={openCareerMarket}
                    setView={setView}
                    setActiveCompId={setActiveCompId}
                    setCompView={setCompView}
                    comps={comps}
                    seasonState={seasonState}
                    pendingLeagueIds={pendingLeagueIds}
                    allLeaguesFinished={allLeaguesFinished}
                    championsFinished={championsFinished}
                    onSimulateWeek={simulateSeasonWeek}
                    onSimulateUntilNextMatch={simulateUntilNextMatch}
                    onNewSeason={startNewGlobalSeason}
                    onOpenSeasonCalendar={() => setIsSeasonCalendarOpen(true)}
                    onOpenNationalCups={() => setIsNationalCupsOpen(true)}
                    milestoneToast={milestoneToast}
                    onDismissMilestoneToast={() => setMilestoneToast(null)}
                    careerDivisionFinished={careerDivisionFinished}
                    careerPlaysCl={isCareerAliveInC1}
                    careerPlaysUel={isCareerAliveInC3}
                    careerPlaysUecl={isCareerAliveInC4}
                    careerPlaysNc={isCareerAliveInNc}
                    careerPlaysWc={isCareerAliveInC2}
                    careerNcId={careerNcId}
                    onOpenWelcome={handleOpenWelcome}
                    onAcceptEuropeanOffer={startCareerFromRoW}
                  />
                </div>
              )}
          {view === 'competition' && (
            <div key='comp' className='flex-1 min-h-0 flex flex-col overflow-hidden sim-view-enter'>
              <CompetitionScreen
                activeComp={activeComp}
                activeCompId={activeCompId}
                setActiveCompId={setActiveCompId}
                compIsLeague={compIsLeague}
                compIsDiv2={compIsDiv2}
                viewDiv={compDiv}
                compCurrentTeams={compCurrentTeams}
                compSortedTeams={compSortedTeams}
                compWinner={compWinner}
                resolvedCareerCompTeamId={resolvedCareerCompTeamId}
                comps={comps}
                setComps={setComps}
                seasonState={seasonState}
                globalMatchday={globalMatchday}
                pendingLeagueIds={pendingLeagueIds}
                allLeaguesFinished={allLeaguesFinished}
                championsFinished={championsFinished}
                uelFinished={uelFinished}
                compView={compView}
                setCompView={setCompView}
                setView={setView}
                setViewDiv={setViewDiv}
                gameMode={gameMode}
                career={career}
                setCareer={setCareer}
                careerTeam={careerTeam}
                matchState={matchState}
                setMatchState={setMatchState}
                rolling={rolling}
                handleRoll={handleRoll}
                processMatchday={processMatchday}
                cancelActiveMatch={cancelActiveMatch}
                startMatch={startMatch}
                simulateLeagueToGlobal={simulateLeagueToGlobal}
                processCupRound={processCupRound}
                cupAutoSim={cupAutoSim}
                setCupAutoSim={setCupAutoSim}
                updateActiveComp={updateActiveComp}
                handleOpenWelcome={handleOpenWelcome}
                setIsSeasonCalendarOpen={setIsSeasonCalendarOpen}
                openChampionModal={openChampionModal}
                closeChampionModal={closeChampionModal}
                handlePromotionAndNewSeason={handlePromotionAndNewSeason}
                startNewGlobalSeason={startNewGlobalSeason}
                handleTotalReset={handleTotalReset}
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
                archive={archive}
                sortStandings={sortStandings}
                clubBank={clubBank}
                onSaveClubBank={handleSaveClubBank}
              />
            </div>
          )}
          {view === 'careerSelect' && (
            <div key='careerSelect' className='career-glass-ui flex-1 min-h-0 flex flex-col overflow-hidden sim-view-enter'>
              <CareerSelectView
                comps={comps}
                candidates={careerCandidates}
                leagueName={comps[CAREER_LEAGUE_ID]?.name || 'Miscelánea'}
                onBack={() => setView('hub')}
                onStart={startCareer}
                onStartCustomClub={startCustomCareer}
                onOpenRestOfWorldCareer={() => {
                  setCareerRowInitialMode('career');
                  setShowCareerRowModal(true);
                }}
                pastCareers={pastCareers}
                onDeletePastCareer={handleDeletePastCareer}
                ui={careerUi}
              />
            </div>
          )}
          {view === 'career' && (
            careerTeam ? (
              <div key='career' className='career-glass-ui flex-1 min-h-0 flex flex-col overflow-hidden sim-view-enter'>
                <CareerView
                  career={career}
                  team={careerTeam}
                  comp={careerComp}
                  standings={careerStandings}
                  position={careerPosition}
                  seasonState={seasonState}
                  nextFixture={careerFixture}
                  rival={careerRival}
                  isHome={careerIsHome}
                  divisionFinished={careerDivisionFinished}
                  pendingGlobal={careerWorldPending > 0}
                  worldPending={careerWorldPending}
                  tab={careerTab}
                  onTabChange={setCareerTab}
                  marketSubTab={careerMarketSubTab}
                  onMarketSubTabChange={setCareerMarketSubTab}
                  onBack={() => { setCareerTab('main'); setView('hub'); }}
                  onPlayMatch={startCareerMatch}
                  onSimulateMatch={simulateCareerMatchday}
                  currentMatchKey={currentMatchKey}
                  onSimulateWorld={simulateSeasonWeek}
                  onSimulateGlobalMatchday={simulateSeasonWeek}
                  onSimulateAllRemainingLeagues={simulateAllRemainingLeagues}
                  onSetTactic={setCareerTactic}
                  onSpendPE={spendCareerPE}
                  onApplyTrainingStats={applyTrainingStats}
                  onApplyDrillResult={applyDrillResult}
                  onOpenReview={() => openCareerReview()}
                  onRenameManager={renameCareerManager}
                  reviewDone={
                    career.signedForSeason === (seasonState.season || 1) ||
                    Boolean(career.pendingNextSeasonContract) ||
                    career.lastProcessedSeason === (seasonState.season || 1)
                  }
                  contractSigned={career.signedForSeason === (seasonState.season || 1) || Boolean(career.pendingNextSeasonContract)}
                  allLeaguesFinished={allLeaguesFinished}
                  championsFinished={championsFinished}
                  onNewSeason={() => startNewGlobalSeason('career')}
                  clInfo={careerClInfo}
                  clComp={comps['C1']}
                  uelInfo={careerUelInfo}
                  uelComp={comps['C3']}
                  onOpenUel={() => { setActiveCompId('C3'); setCompView('main'); setView('competition'); }}
                  onPlayUelMatch={startCareerUelMatch}
                  onSimulateUelMatch={simulateCareerUelMatch}
                  ueclInfo={careerUeclInfo}
                  ueclComp={comps['C4']}
                  onOpenUecl={() => { setActiveCompId('C4'); setCompView('main'); setView('competition'); }}
                  onPlayUeclMatch={startCareerUeclMatch}
                  onSimulateUeclMatch={simulateCareerUeclMatch}
                  ncId={careerNcId}
                  ncInfo={careerNcInfo}
                  ncComp={ncComp}
                  onOpenNc={() => {
                    if (careerNcId) {
                      setActiveCompId(careerNcId);
                      setCompView('main');
                      setView('competition');
                    }
                  }}
                  onPlayNcMatch={startCareerNcMatch}
                  onSimulateNcMatch={simulateCareerNcMatch}
                  onPlayChampionsMatch={startCareerChampionsMatch}
                  onSimulateChampionsMatch={simulateCareerChampionsMatch}
                  wcInfo={careerWcInfo}
                  wcComp={comps['C2']}
                  onPlayWcMatch={startCareerWcMatch}
                  onSimulateWcMatch={simulateCareerWcMatch}
                  onAdvanceToNextWcMatch={advanceToNextWcMatch}
                  onFinishWorldCup={finishWorldCupCareer}
                  onContinueWorldCup={isWorldCupSeason((seasonState.season || 1) + 1) ? continueWorldCupCareer : undefined}
                  schedule={careerSchedule}
                  onOpenChampions={openCareerChampions}
                  onAcceptOffer={acceptCareerOffer}
                  onRejectOffer={(offerId) => {
                    const remaining = (career.offers || []).filter(o => o.id !== offerId);
                    if (career.fired && remaining.length === 0) {
                      handleArchiveAndResetCareer();
                      return;
                    }
                    setCareer(c => ({ ...c, offers: (c.offers || []).filter(o => o.id !== offerId) }));
                  }}
                  onSubmitApplication={submitCareerApplication}
                  onAdvanceOfficeWeek={advanceCareerOfficeWeek}
                  onRejectAppResolution={(offer) => {
                    const remaining = (career.offers || []).filter(o => o.id !== offer?.id && o.teamId !== offer?.teamId);
                    if (career.fired && remaining.length === 0) {
                      handleArchiveAndResetCareer();
                      return;
                    }
                    setCareer(c => ({
                      ...c,
                      pendingAppResolutionModal: null,
                      offers: (c.offers || []).filter(o => o.id !== offer?.id && o.teamId !== offer?.teamId)
                    }));
                  }}
                  onDecideLaterAppOffer={() => setCareer(c => ({ ...c, pendingAppResolutionModal: null }))}
                  onDismissAppResolutionModal={() => setCareer(c => ({ ...c, pendingAppResolutionModal: null }))}
                  onDeleteCareer={handleDeleteCareerHard}
                  onArchiveAndResetCareer={handleArchiveAndResetCareer}
                  onSetBoardStrictness={(strictness: BoardStrictness) => setCareer(c => {
                    if (c.fired || c.activeUltimatum || c.pendingUltimatumModal || (Array.isArray(c.seasonLog) && c.seasonLog.length > 0)) {
                      return c;
                    }
                    return { ...c, boardStrictness: strictness };
                  })}
                  onMoraleTalk={handleLockerRoomTalk}
                  onToggleRotation={handleToggleFatigueRotation}
                  onRestSquad={handleRestSquad}
                  onStartPromise={(kind: PromiseKind) => setCareer((c: any) => startCareerPromise(c, kind, seasonState?.currentWeek || 1, seasonState?.season || 1))}
                  onDismissResolvedPromise={() => setCareer((c: any) => ({ ...c, lastResolvedPromise: null }))}
                  onToggleTrait={(traitId: ManagerTraitId) => setCareer((c: any) => toggleManagerTrait(c, traitId))}
                  pastCareers={pastCareers}
                  onDeletePastCareer={handleDeletePastCareer}
                  allComps={comps}
                  archive={archive}
                  onOpenRestOfWorld={(mode = 'confed') => {
                    setCareerRowInitialMode(mode);
                    setShowCareerRowModal(true);
                  }}
                  ui={careerUi}
                />
              </div>
            ) : (
              <div key='career-select-fallback' className='career-glass-ui flex-1 min-h-0 flex flex-col overflow-hidden sim-view-enter'>
                <CareerSelectView
                  comps={comps}
                  candidates={careerCandidates}
                  leagueName={comps[CAREER_LEAGUE_ID]?.name || 'Miscelánea'}
                  onBack={() => setView('hub')}
                  onStart={startCareer}
                  onStartCustomClub={startCustomCareer}
                  onOpenRestOfWorldCareer={() => {
                    setCareerRowInitialMode('career');
                    setShowCareerRowModal(true);
                  }}
                  pastCareers={pastCareers}
                  onDeletePastCareer={handleDeletePastCareer}
                  ui={careerUi}
                />
              </div>
            )
          )}
          {view === 'careerMatch' && (
            <div key='careerMatch' className='career-glass-ui flex-1 min-h-0 flex flex-col overflow-hidden sim-view-enter'>
              {matchState ? (
                <CareerMatchView
                  matchState={matchState}
                  rolling={rolling}
                  onRoll={handleRoll}
                  onMoraleReroll={handleUseMoraleReroll}
                  onSkipMoraleReroll={handleSkipMoraleReroll}
                  onFinish={finishCareerMatchday}
                  onBack={cancelActiveMatch}
                  ui={careerUi}
                />
              ) : (
                <div className='flex-1 flex flex-col items-center justify-center text-center p-4 space-y-2.5'>
                  <p className='text-xs font-black uppercase italic text-slate-300'>No hay ningún partido activo en curso.</p>
                  <button
                    data-sfx='back'
                    onClick={() => setView('career')}
                    className='px-4 py-2 rounded-sm bg-[#06180d]/80 hover:bg-slate-800 border border-white/15 text-white text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-colors duration-150 cursor-pointer'
                  >
                    Volver a Mi Carrera
                  </button>
                </div>
              )}
            </div>
          )}
          {view !== 'welcome' && view !== 'hub' && view !== 'rules' && view !== 'archive' && view !== 'competition' && view !== 'careerSelect' && view !== 'career' && view !== 'careerMatch' && (
            <div key='hub-fallback' className='flex-1 min-h-0 flex flex-col overflow-hidden sim-view-enter'>
              <HubView
                career={career}
                onOpenCareer={openCareer}
                onOpenCareerMarket={openCareerMarket}
                setView={setView}
                setActiveCompId={setActiveCompId}
                setCompView={setCompView}
                comps={comps}
                seasonState={seasonState}
                pendingLeagueIds={pendingLeagueIds}
                allLeaguesFinished={allLeaguesFinished}
                championsFinished={championsFinished}
                onSimulateWeek={simulateSeasonWeek}
                onSimulateUntilNextMatch={simulateUntilNextMatch}
                onNewSeason={startNewGlobalSeason}
                onOpenSeasonCalendar={() => setIsSeasonCalendarOpen(true)}
                onOpenNationalCups={() => setIsNationalCupsOpen(true)}
                milestoneToast={milestoneToast}
                onDismissMilestoneToast={() => setMilestoneToast(null)}
                careerDivisionFinished={careerDivisionFinished}
                careerPlaysCl={isCareerAliveInC1}
                careerPlaysUel={isCareerAliveInC3}
                careerPlaysUecl={isCareerAliveInC4}
                careerPlaysNc={isCareerAliveInNc}
                careerPlaysWc={isCareerAliveInC2}
                careerNcId={careerNcId}
                onOpenWelcome={handleOpenWelcome}
                onAcceptEuropeanOffer={startCareerFromRoW}
              />
            </div>
          )}
          </div>
        </>
      )}
      <AppGlobalModals
          view={view}
          setView={setView}
          selectedArchiveEntry={selectedArchiveEntry}
          setSelectedArchiveEntry={setSelectedArchiveEntry}
          archive={archive}
          comps={comps}
          seasonState={seasonState}
          career={career}
          setCareer={setCareer}
          careerTeam={careerTeam}
          careerWcTeam={careerWcTeam}
          careerReview={careerReview}
          setCareerReview={setCareerReview}
          pendingNewSeasonAfterReview={pendingNewSeasonAfterReview}
          acceptCareerOffer={acceptCareerOffer}
          renewCareerContract={renewCareerContract}
          closeCareerReview={closeCareerReview}
          finishWorldCupCareer={finishWorldCupCareer}
          continueWorldCupCareer={continueWorldCupCareer}
          proceedNewSeasonAfterReview={proceedNewSeasonAfterReview}
          playWorldCupPlayoffMatch={playWorldCupPlayoffMatch}
          skipWorldCupPlayoffToOffers={skipWorldCupPlayoffToOffers}
          confirmWorldCupPlayoffWin={confirmWorldCupPlayoffWin}
          handleArchiveAndResetCareer={handleArchiveAndResetCareer}
          simulationInjuryAlert={simulationInjuryAlert}
          setSimulationInjuryAlert={setSimulationInjuryAlert}
          handleSimulationInjuryChoice={handleSimulationInjuryChoice}
          setCareerTab={setCareerTab}
          setCareerMarketSubTab={setCareerMarketSubTab}
          isSeasonCalendarOpen={isSeasonCalendarOpen}
          setIsSeasonCalendarOpen={setIsSeasonCalendarOpen}
          isNationalCupsOpen={isNationalCupsOpen}
          setIsNationalCupsOpen={setIsNationalCupsOpen}
          careerNcId={careerNcId}
          onOpenNationalCup={(cupId) => {
            setIsNationalCupsOpen(false);
            setActiveCompId(cupId);
            setCompView('main');
            setView('competition');
          }}
          showExitConfirmModal={showExitConfirmModal}
          setShowExitConfirmModal={setShowExitConfirmModal}
          confirmExitApp={confirmExitApp}
          exitReadyNotice={exitReadyNotice}
          allLeaguesFinished={allLeaguesFinished}
          gameMode={gameMode}
          careerUi={careerUi}
        />
      <TeamSpotlightModal
        comps={comps}
        clubBank={clubBank}
        teamOverrides={teamOverrides}
        career={career}
        palmaresVersion={palmaresVersion}
      />
      {showCareerRowModal && (
        <RestOfWorldModal
          isOpen={showCareerRowModal}
          onClose={() => setShowCareerRowModal(false)}
          currentWeek={Math.min(42, Math.max(1, seasonState?.currentWeek || 1))}
          rawCurrentWeek={seasonState?.currentWeek || 1}
          seasonNumber={seasonState?.season || 1}
          isGlobalSeasonOver={isGlobalSeasonComplete({
            currentWeek: seasonState?.currentWeek || 1,
            comps,
            allLeaguesFinished,
            careerWorldCupEliminated: isCareerWcEliminated,
            gameMode
          })}
          onSimulateWeek={simulateSeasonWeek}
          onNewSeason={() => startNewGlobalSeason(view === 'career' ? 'career' : 'hub')}
          initialMode={careerRowInitialMode}
          europeanComps={comps}
          onAcceptEuropeanOffer={startCareerFromRoW}
        />
      )}
      <OfflineIndicator />
    </div>
  );
}

export default DiceFootballApp;
