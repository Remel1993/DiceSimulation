import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Play, Pause, RotateCcw, FastForward, Trophy, Shield as ShieldIcon, 
  Settings, ChevronLeft, ChevronRight, Dices, Save, Check, History, 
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
import { RulesView } from '@/components/RulesView';
import { HubView } from '@/components/HubView';
import { ConfigPanel } from '@/components/ConfigPanel';
import { OfflineIndicator } from '@/components/PWAControls';
import { MusicTriggerButton } from '@/components/MusicPlayer';

import { 
  isChampionsMatchWeek, isEuropaLeagueMatchWeek, getSemanaCalendario, 
  getTotalCalendarWeeks, isChampionsWeek, getNextChampionsWeek, 
  isEuropaLeagueWeek, getNextEuropaLeagueWeek,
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
  resolvePostCareerWcMatchWeekAdvance,
  resolveStandaloneWorldCupResetPlan,
  shouldContinueCupAutoSim
} from '@/lib/seasonSync';
import {
  hasValidDistinctPenalties,
  resolveKnockoutMatchWinnerId,
  resolveCupFinalWinnerTeam,
  resolvePostSemisCupTransition,
  resolveCupKnockoutUserOverride
} from '@/lib/cupResolution';
import { sanitizeChampionsBracket, syncChampionsRepescadosToUEL, sanitizeEuropaLeagueTeams } from '@/lib/championsSanitizer';
import { ALL_WORLD_CUP_TEAMS, buildDynamicWCPool, buildWorldCupPlayoffState, replaceTeamInWorldCupDraw, resolveWorldCupMatchForTeam } from '@/lib/worldCup';
import { getCountryCode, getCountryFlagUrl, inferCountryRegion } from '@/lib/countries';
import { PRESETS, PRESETS_2, findDerby } from '@/lib/presets';
import { 
  CAREER_LEAGUE_ID, CAREER_DIV, CONTRACT_SEASONS, DEFAULT_CAREER,
  tierOf, tierCaps, peCostFor, worstTeams, isSquadMaxed, 
  remainingUpgradeCost, capPE, signingRepBonus, clampRep, 
  objectiveFor, expectedPosition, readPerformance, seasonObjectives, 
  clProgressRep, uelProgressRep, uelPhaseLabel, clPhaseLabel, wcPhaseLabel, buildOffers, buildWorldCupNonQualifiedOffers,
  evaluateApplication, fireChance, simMatchGoals, simPenaltyShootout,
  CL_PHASE_ORDER, UEL_PHASE_ORDER, roll1D6, getChampionsMatchKey,
  getEuropaLeagueMatchKey, repForMatch, peForResult,
  getClSpots, normalizeCareerStats, accumulateCareerStats, resolveCareerApplicationAndOffers,
  resolveCupSummaryForTeam, computeCareerSeasonEndSummary, resolveSignedForSeasonOnOffer,
  shouldInterceptNewSeasonForCareerBalance, shouldEndWorldCupCareerCycle, evaluateMidSeasonDismissal,
  resolveCareerBoardState, buildCareerArchiveEntry, mergeCareerSnapshotWithEndSummary,
  isInjuryValidForScope, shouldKeepActiveInjury, clearActiveInjuryForScope,
  hasTrainedForMatchKey, markTrainedForMatchKey, resolveCareerCupMatchOutcome,
  type BoardStrictness
} from '@/lib/career';
import {
  MORALE_DEFAULT,
  resolveCareerMoraleMatchModifiers,
  computePostMatchMoraleUpdate,
  applyLockerRoomTalk,
  resetMoraleForNewSeason,
  simMatchGoalsWithMorale
} from '@/lib/careerMorale';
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
  type CustomTeamOverridesMap
} from '@/lib/saveSlots';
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

import careerStadiumBg from '@/assets/images/career_stadium_bg_1796057909034.jpg';

const appBackgroundBg = '/backgrounds/soccer-ball-grass.webp';
const modalAndGenericStadiumBg = '/assets/aistudio/istockphoto-1130905980-612x612_0334ae6b.jpg';

function isAutostartRequested(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  } catch {
    return false;
  }
}

function createDormantWorldCupComp(prevC2: any, seasonNumber: number) {
  return {
    id: 'C2',
    name: prevC2?.name || 'Copa del Mundo',
    type: 'cup',
    isWorldCup: true,
    teams: [],
    groups: [],
    bracket: null,
    matchday: 0,
    history: [],
    phase: 'Inactivo',
    showWinner: false,
    inactiveForSeason: true,
    nextWorldCupSeason: getNextWorldCupSeason(seasonNumber),
    championsHistory: prevC2?.championsHistory || []
  };
}

function readInitialSeasonMeta(): { season: number; gameMode: GameMode } {
  try {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(SEASON_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return {
            season: Number(parsed.season) || 1,
            gameMode: parsed.gameMode === 'worldcup' ? 'worldcup' : 'technical'
          };
        }
      }
    }
  } catch {}
  return { season: 1, gameMode: 'technical' };
}

function restoreCompsSnapshot(
  parsed: any,
  overrides: CustomTeamOverridesMap,
  preserveCareerTeamName?: string | null,
  seasonNumber: number = 1,
  gameMode: GameMode = 'technical'
) {
  const defaultComps = getDefaultComps();
  const wcAllowed = gameMode === 'worldcup' || isWorldCupSeason(seasonNumber);
  if (!parsed || typeof parsed !== 'object') {
    const fresh = applyTeamOverridesToComps(defaultComps, overrides);
    if (!wcAllowed) {
      fresh['C2'] = createDormantWorldCupComp(fresh['C2'], seasonNumber);
    }
    return fresh;
  }

  const merged: any = { ...defaultComps };
  const syncList = (list: any[], defaultList?: any[]) => {
    if (!Array.isArray(list)) return defaultList || [];
    if (defaultList && Array.isArray(defaultList) && defaultList.length > 0 && list.length !== defaultList.length) {
      return defaultList;
    }
    return list.map((t: any) => {
      if (preserveCareerTeamName && t?.name === preserveCareerTeamName) {
        return t;
      }
      const preset = getPresetStatsForTeam(t?.name);
      if (preset) {
        return {
          ...t,
          att: preset.att,
          opp: preset.opp,
          def: preset.def,
          color1: preset.color1 || t.color1,
          color2: preset.color2 || t.color2,
          league: preset.league || t.league
        };
      }
      return t;
    });
  };

  Object.keys(defaultComps).forEach(key => {
    if (parsed[key]) {
      const savedComp = parsed[key];
      if (key === 'C2' && !wcAllowed) {
        merged['C2'] = createDormantWorldCupComp(savedComp, seasonNumber);
        return;
      }
      const hasValidTeams1 = Array.isArray(savedComp.teams) && savedComp.teams.length > 0;
      const hasValidTeams2 = Array.isArray(savedComp.teams2) && savedComp.teams2.length > 0;

      merged[key] = {
        ...defaultComps[key],
        ...savedComp,
        teams: hasValidTeams1 ? syncList(savedComp.teams, defaultComps[key].teams) : defaultComps[key].teams,
        teams2: hasValidTeams2 ? syncList(savedComp.teams2, defaultComps[key].teams2) : defaultComps[key].teams2,
        id: key
      };
    }
  });

  if (!merged['C1']?.teams?.length || !merged['C1']?.groups) {
    const clData = getAutoFillData('C1', merged);
    if (clData) {
      merged['C1'] = {
        ...defaultComps['C1'],
        ...merged['C1'],
        ...clData,
        id: 'C1',
        name: 'Champions League',
        type: 'cup'
      };
    }
  }
  if (merged['C1']?.bracket) {
    merged['C1'].bracket = sanitizeChampionsBracket(merged['C1'].bracket, merged['C1'].teams);
  }
  if (merged['C3']) {
    if (!merged['C3'].teams?.length || !merged['C3'].bracket || !merged['C3'].bracket.Dieciseisavos || merged['C3'].phase === 'groups') {
      const uelData = getAutoFillData('C3', merged);
      merged['C3'] = {
        ...defaultComps['C3'],
        ...merged['C3'],
        ...uelData,
        id: 'C3',
        name: 'UEFA Europa League',
        type: 'cup'
      };
    }
    merged['C3'] = sanitizeEuropaLeagueTeams(merged['C3'], merged['C1']);
    if (merged['C3']?.bracket) {
      merged['C3'].bracket = sanitizeChampionsBracket(merged['C3'].bracket, merged['C3'].teams);
    }
  }
  if (!wcAllowed) {
    merged['C2'] = createDormantWorldCupComp(merged['C2'], seasonNumber);
  } else if (!merged['C2']?.teams?.length || !merged['C2']?.groups) {
    const wcData = getAutoFillData('C2', merged);
    if (wcData) {
      merged['C2'] = {
        ...defaultComps['C2'],
        ...merged['C2'],
        ...wcData,
        id: 'C2',
        name: merged['C2']?.name || 'Copa del Mundo',
        type: 'cup',
        isWorldCup: true,
        inactiveForSeason: false,
        matchday: 0,
        history: [],
        phase: 'groups',
        bracket: null,
        showWinner: false
      };
    }
  } else if (merged['C2']) {
    merged['C2'] = {
      ...merged['C2'],
      inactiveForSeason: false
    };
  }

  return applyTeamOverridesToComps(merged, overrides);
}

function DiceFootballApp() {
  const initialSeasonMetaRef = useRef<{ season: number; gameMode: GameMode } | null>(null);
  if (!initialSeasonMetaRef.current) {
    initialSeasonMetaRef.current = readInitialSeasonMeta();
  }
  const [view, setView] = useState<string>(() => {
    if (!isAutostartRequested()) return 'welcome';
    return initialSeasonMetaRef.current?.gameMode === 'worldcup' ? 'competition' : 'hub';
  });
  const [slotsRegistry, setSlotsRegistry] = useState<SaveSlotsRegistry>(() => loadSaveSlotsRegistry());
  const [activeSlotId, setActiveSlotId] = useState<SlotId | null>(() => loadActiveSlotId());
  const [teamOverrides, setTeamOverrides] = useState<CustomTeamOverridesMap>(() => loadCustomTeamOverrides());
  const hydratingSlotRef = useRef(false);
  const slotSaveTimerRef = useRef<number | null>(null);
  const flushActiveSlotRef = useRef<((overrideSlotId?: SlotId | null) => void) | null>(null);
  const [palmaresVersion, setPalmaresVersion] = useState(0);
  const [activeCompId, setActiveCompId] = useState<any>(() => (
    isAutostartRequested() && initialSeasonMetaRef.current?.gameMode === 'worldcup' ? 'C2' : null
  ));
  const [compView, setCompView] = useState('main');
  const [viewDiv, setViewDiv] = useState(1); 
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [championModalTab, setChampionModalTab] = useState<'stats' | 'results' | 'promotions' | 'bracket'>('stats');
  const [championModalDiv, setChampionModalDiv] = useState(1);
  const [bracketRoundFilter, setBracketRoundFilter] = useState<'ALL' | string>('ALL');
  const [championModalBracketFilter, setChampionModalBracketFilter] = useState<'ALL' | string>('ALL');
  const [standingsView, setStandingsView] = useState<'current' | 'previous'>('current');
  const [careerTab, setCareerTab] = useState('main');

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
  useEffect(() => { try { window.localStorage.setItem(`${APP_ID}_archive`, JSON.stringify(archive)); } catch(e){} }, [archive]);

  const [selectedArchiveEntry, setSelectedArchiveEntry] = useState(null);

  useEffect(() => {
    const cleanupAudioLifecycle = initAudioLifecycle();
    const handlePointerDown = () => {
      // Only wake AudioContext silently on touch/pointerdown; SFX plays only on actual click activation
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
    window.addEventListener('pointerdown', handlePointerDown, { capture: true, passive: true });
    window.addEventListener('click', handleClick, { capture: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown, { capture: true });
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

  useEffect(() => { try { window.localStorage.setItem(`${APP_ID}_comps`, JSON.stringify(pruneCompsForStorage(comps, 38))); } catch(e){} }, [comps]);

  // Recupera en el registro permanente cualquier edición que todavía exista
  // en el historial visual de una partida creada antes del palmarés acumulativo.
  useEffect(() => {
    const recoverableTitles = extractRecoverableTitlesFromState(comps, career, LEAGUE_IDS);
    registerTitles(recoverableTitles);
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
            gameMode: parsed.gameMode === 'worldcup' ? ('worldcup' as GameMode) : ('technical' as GameMode)
          };
        }
      }
    } catch (e) {}
    return { ...DEFAULT_SEASON_STATE };
  });
  const gameMode: GameMode = seasonState?.gameMode === 'worldcup' ? 'worldcup' : 'technical';

  const [isSeasonCalendarOpen, setIsSeasonCalendarOpen] = useState(false);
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

  useEffect(() => { try { window.localStorage.setItem(SEASON_KEY, JSON.stringify(seasonState)); } catch(e){} }, [seasonState]);

  const globalMatchday = seasonState.globalMatchday;


  const pendingLeagueIds = useMemo(
    () => LEAGUE_IDS.filter(id => leaguePendingAt(comps[id], globalMatchday)),
    [comps, globalMatchday]
  );
  const allLeaguesFinished = useMemo(() => LEAGUE_IDS.every(id => leagueSeasonOver(comps[id])), [comps]);
  const championsFinished = isCupTournamentFinished(comps['C1']);
  const uelFinished = isCupTournamentFinished(comps['C3']);

  // Cierre de temporada global: guarda clasificaciones finales, actualiza
  // previousStandings y genera (congela) los 32 de la Champions.
  const finishGlobalSeason = () => {
    const seasonNow = seasonState.season || 1;
    // Palmarés acumulativo (infinito): todos los campeones se guardan en una
    // única escritura para que un cierre interrumpido no deje ligas sin registrar.
    const seasonTitles: any[] = [];
    LEAGUE_IDS.forEach(id => {
      const c = comps[id];
      if (!c) return;
      const r1 = buildSeasonRecord(c.teams, seasonNow);
      const r2 = buildSeasonRecord(c.teams2, seasonNow);
      if (r1) seasonTitles.push({ compId: id, compName: c.name, type: 'league', div: 1, winner: r1.champion, runnerUp: r1.runnerUp, thirdPlace: r1.thirdPlace, records: r1.records, season: seasonNow });
      if (r2) seasonTitles.push({ compId: id, compName: c.name, type: 'league', div: 2, winner: r2.champion, runnerUp: r2.runnerUp, thirdPlace: r2.thirdPlace, records: r2.records, season: seasonNow });
    });
    const c1 = comps['C1'];
    if (c1) {
      const clRecord = buildCupSeasonRecord(c1, seasonNow);
      if (clRecord?.champion) {
        seasonTitles.push({ compId: 'C1', compName: c1.name || 'Champions League', type: 'cup', div: 1, winner: clRecord.champion, runnerUp: clRecord.runnerUp, thirdPlace: clRecord.thirdPlace, finalMatch: clRecord.finalMatch, records: clRecord.records, season: seasonNow });
      }
    }
    const c2 = comps['C2'];
    if (c2) {
      const wcRecord = buildCupSeasonRecord(c2, seasonNow);
      if (wcRecord?.champion) {
        seasonTitles.push({ compId: 'C2', compName: c2.name || 'Copa del Mundo', type: 'cup', div: 1, winner: wcRecord.champion, runnerUp: wcRecord.runnerUp, thirdPlace: wcRecord.thirdPlace, finalMatch: wcRecord.finalMatch, records: wcRecord.records, season: seasonNow });
      }
    }
    const c3 = comps['C3'];
    if (c3) {
      const uelRecord = buildCupSeasonRecord(c3, seasonNow);
      if (uelRecord?.champion) {
        seasonTitles.push({ compId: 'C3', compName: c3.name || 'UEFA Europa League', type: 'cup', div: 1, winner: uelRecord.champion, runnerUp: uelRecord.runnerUp, thirdPlace: uelRecord.thirdPlace, finalMatch: uelRecord.finalMatch, records: uelRecord.records, season: seasonNow });
      }
    }
    registerTitles(seasonTitles);
    setComps(prev => {
      const next = { ...prev };
      LEAGUE_IDS.forEach(id => {
        const c = next[id];
        if (!c) return;
        const withHistory = registerSeasonSummary(c, seasonState.season || 1);
        next[id] = {
          ...withHistory,
          previousStandings: buildStandingsSnapshot(c.teams) || c.previousStandings || null,
          previousStandings2: buildStandingsSnapshot(c.teams2) || c.previousStandings2 || null
        };
      });

      // No sobreescribir una Champions League en curso. Solo inicializar si no existiese.
      if (!next['C1'] || !next['C1'].teams || next['C1'].teams.length === 0) {
        const careerQualifiedName = (() => {
          if (!career.active || !career.teamId || career.div !== 1) return null;
          const comp = next[career.compId];
          const table = sortStandings(comp?.teams || []);
          const pos = table.findIndex(t => t.id === career.teamId) + 1;
          const maxSpots = getClSpots(career.compId);
          return pos > 0 && pos <= maxSpots ? table[pos - 1].name : null;
        })();
        const cl = getAutoFillData('C1', next, careerQualifiedName ? [careerQualifiedName] : []);
        if (cl) {
          const mine = careerQualifiedName ? (cl.teams || []).find(t => t.name === careerQualifiedName) : null;
          next['C1'] = {
            ...next['C1'], ...cl,
            name: next['C1']?.name || 'Champions League',
            careerTeamName: careerQualifiedName || null,
            careerTeamId: mine?.id || null,
            userTeamId: mine?.id || cl.userTeamId
          };
        }
      }
      return next;
    });
    setCareer(c => (c.active ? { ...c, clSeason: seasonNow } : c));
    setSeasonState(s => ({ ...s, phase: 'champions' }));
  };

  // Resuelve de forma síncrona todas las ligas y copas pendientes de la temporada actual sin avanzar aún de año
  const resolveSeasonEndSnapshot = () => {
    const seasonNow = seasonState.season || 1;
    const seasonTitles: any[] = [];
    const newArchiveEntries: any[] = [];
    let careerQualifiedCLName: string | null = null;
    let careerQualifiedUELName: string | null = null;

    // Fast helper to finish any remaining matchdays in a division in one single pass
    const fastFinishDivision = (teams: any[], currentMd: number, currentHist: any[], compId: string, isDiv2?: boolean) => {
      const schedule = generateLeagueSchedule(teams);
      const totalRounds = schedule.length;
      if (currentMd >= totalRounds) {
        return { updatedTeams: teams, nextMatchday: currentMd, newHistory: currentHist, isFinished: true };
      }
      const tMap = new Map(teams.map((t: any) => [t.id, { ...t }]));
      const newHist = [...currentHist];
      for (let md = currentMd; md < totalRounds; md++) {
        const round = schedule[md] || [];
        const results = round.map((m: any) => {
          let h = tMap.get(m.homeId) || teams.find(t => t.id === m.homeId);
          let a = tMap.get(m.awayId) || teams.find(t => t.id === m.awayId);
          if (career?.active && careerTeam) {
            const isCareerHome = h && (h.name === careerTeam.name) && (compId === career.compId && (isDiv2 ? career.div === 2 : career.div === 1));
            const isCareerAway = a && (a.name === careerTeam.name) && (compId === career.compId && (isDiv2 ? career.div === 2 : career.div === 1));
            if (isCareerHome || isCareerAway) {
              const base = {
                att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
                opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
                def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
              };
              const dist = career.tactic ? { ...career.tactic } : { ...base };
              if (isCareerHome && h) h = { ...h, att: dist.att, opp: dist.opp, def: dist.def };
              if (isCareerAway && a) a = { ...a, att: dist.att, opp: dist.opp, def: dist.def };
            }
          }
          const { sh, sa } = simMatchGoals(h?.opp, h?.att, a?.def, a?.opp, a?.att, h?.def);
          return { hId: m.homeId, aId: m.awayId, sh, sa };
        });
        results.forEach((res: any) => {
          const hTeam = tMap.get(res.hId);
          const aTeam = tMap.get(res.aId);
          if (hTeam && aTeam) {
            const wH = res.sh > res.sa ? 1 : 0;
            const dH = res.sh === res.sa ? 1 : 0;
            const lH = res.sh < res.sa ? 1 : 0;
            hTeam.p = (hTeam.p || 0) + 1;
            hTeam.w = (hTeam.w || 0) + wH;
            hTeam.d = (hTeam.d || 0) + dH;
            hTeam.l = (hTeam.l || 0) + lH;
            hTeam.gf = (hTeam.gf || 0) + res.sh;
            hTeam.ga = (hTeam.ga || 0) + res.sa;
            hTeam.pts = (hTeam.pts || 0) + (wH * 3 + dH);

            const wA = res.sa > res.sh ? 1 : 0;
            const dA = res.sa === res.sh ? 1 : 0;
            const lA = res.sa < res.sh ? 1 : 0;
            aTeam.p = (aTeam.p || 0) + 1;
            aTeam.w = (aTeam.w || 0) + wA;
            aTeam.d = (aTeam.d || 0) + dA;
            aTeam.l = (aTeam.l || 0) + lA;
            aTeam.gf = (aTeam.gf || 0) + res.sa;
            aTeam.ga = (aTeam.ga || 0) + res.sh;
            aTeam.pts = (aTeam.pts || 0) + (wA * 3 + dA);
          }
        });
        newHist.unshift({ day: md + 1, results });
      }
      const updatedTeams = teams.map((t: any) => tMap.get(t.id) || t);
      return {
        updatedTeams,
        nextMatchday: totalRounds,
        newHistory: newHist.slice(0, 38),
        isFinished: true
      };
    };

    // Si la Champions League o Europa League no han concluido todavía al cerrar la temporada, resolverlas para coronar y archivar a sus campeones
    let cl = comps['C1'];
    if (cl && cl.teams?.length > 0 && !cl.showWinner && cl.phase !== 'Terminado') {
      cl = simulateEntireCupToFinish(cl, 'C1');
    }
    if (cl) {
      const clWinner = resolveCupFinalWinnerTeam(cl);
      if (clWinner) {
        const clRecord = buildCupSeasonRecord(cl, seasonNow, clWinner);
        seasonTitles.push({
          compId: 'C1',
          compName: 'Champions League',
          type: 'cup',
          div: 1,
          winner: clRecord?.champion || clWinner,
          runnerUp: clRecord?.runnerUp || null,
          thirdPlace: clRecord?.thirdPlace || null,
          finalMatch: clRecord?.finalMatch || null,
          records: clRecord?.records,
          season: seasonNow
        });
        newArchiveEntries.push({
          id: `arch_C1_1_s${seasonNow}_${Date.now()}`,
          compId: 'C1',
          name: cl.name || 'Champions League',
          date: new Date().toLocaleDateString(),
          div: 1,
          winner: clWinner,
          teams: cl.teams,
          history: (cl.history || []).slice(0, 38),
          bracket: cl.bracket,
          groups: cl.groups,
          type: 'cup',
          season: seasonNow
        });
      }
    }

    // Si la UEFA Europa League finalizó o quedó inconclusa, asegurar su resolución y registro en el palmarés
    let uel = comps['C3'];
    if (uel && cl && Array.isArray(cl.groups)) {
      uel = syncChampionsRepescadosToUEL(cl, uel);
    }
    if (uel && uel.teams?.length > 0 && !uel.showWinner && uel.phase !== 'Terminado') {
      uel = simulateEntireCupToFinish(uel, 'C3', cl);
    }
    if (uel) {
      const uelWinner = resolveCupFinalWinnerTeam(uel);
      if (uelWinner) {
        const uelRecord = buildCupSeasonRecord(uel, seasonNow, uelWinner);
        seasonTitles.push({
          compId: 'C3',
          compName: 'UEFA Europa League',
          type: 'cup',
          div: 1,
          winner: uelRecord?.champion || uelWinner,
          runnerUp: uelRecord?.runnerUp || null,
          thirdPlace: uelRecord?.thirdPlace || null,
          finalMatch: uelRecord?.finalMatch || null,
          records: uelRecord?.records,
          season: seasonNow
        });
        newArchiveEntries.push({
          id: `arch_C3_1_s${seasonNow}_${Date.now()}`,
          compId: 'C3',
          name: uel.name || 'UEFA Europa League',
          date: new Date().toLocaleDateString(),
          div: 1,
          winner: uelWinner,
          teams: uel.teams,
          history: (uel.history || []).slice(0, 38),
          bracket: uel.bracket,
          groups: uel.groups,
          type: 'cup',
          season: seasonNow
        });
      }
    }

    // Si la Copa del Mundo (C2) fue inicializada en esta temporada, asegurar su resolución y registro en el palmarés
    let c2 = comps['C2'];
    if (c2 && !c2.inactiveForSeason && c2.teams?.length > 0 && !isCupTournamentFinished(c2)) {
      c2 = simulateEntireCupToFinish(c2, 'C2');
    }
    if (c2 && !c2.inactiveForSeason && c2.teams?.length > 0) {
      const wcWinner = resolveCupFinalWinnerTeam(c2);
      if (wcWinner) {
        const wcRecord = buildCupSeasonRecord(c2, seasonNow, wcWinner);
        seasonTitles.push({
          compId: 'C2',
          compName: c2.name || 'Copa del Mundo',
          type: 'cup',
          div: 1,
          winner: wcRecord?.champion || wcWinner,
          runnerUp: wcRecord?.runnerUp || null,
          thirdPlace: wcRecord?.thirdPlace || null,
          finalMatch: wcRecord?.finalMatch || null,
          records: wcRecord?.records,
          season: seasonNow
        });
        newArchiveEntries.push({
          id: `arch_C2_1_s${seasonNow}_${Date.now()}`,
          compId: 'C2',
          name: c2.name || 'Copa del Mundo',
          date: new Date().toLocaleDateString(),
          div: 1,
          winner: wcWinner,
          teams: c2.teams,
          history: (c2.history || []).slice(0, 38),
          bracket: c2.bracket,
          groups: c2.groups,
          type: 'cup',
          season: seasonNow
        });
      }
    }

    // 1. Garantizar que TODAS las 8 ligas queden 100% terminadas de forma rápida
    const finishedLeaguesState: any = { ...comps };
    LEAGUE_IDS.forEach(id => {
      let c = finishedLeaguesState[id];
      if (!c) return;
      if (!leagueSeasonOver(c)) {
        const res1 = fastFinishDivision(c.teams || [], c.matchday || 0, c.history || [], id, false);
        const res2 = fastFinishDivision(c.teams2 || [], c.matchday2 || 0, c.history2 || [], id, true);
        c = {
          ...c,
          teams: res1.updatedTeams,
          matchday: res1.nextMatchday,
          history: res1.newHistory,
          showWinner: true,
          teams2: res2.updatedTeams,
          matchday2: res2.nextMatchday,
          history2: res2.newHistory,
          showWinner2: true
        };
      }

      const snap1 = buildStandingsSnapshot(c.teams);
      const snap2 = buildStandingsSnapshot(c.teams2);
      finishedLeaguesState[id] = {
        ...c,
        previousStandings: snap1,
        previousStandings2: snap2,
        isLeagueFinished: true
      };
    });

    // 2. Determinar si el club del usuario en modo carrera clasificó a UCL o UEL
    if (career.active && career.teamId && career.compId && finishedLeaguesState[career.compId]) {
      const finishedComp = finishedLeaguesState[career.compId];
      if (career.div === 1 && Array.isArray(finishedComp.teams)) {
        const sortedD1 = sortStandings(finishedComp.teams);
        const pos = sortedD1.findIndex((t: any) => t.id === career.teamId || t.name === (careerTeam?.name || '')) + 1;
        if (pos >= 1 && pos <= getClSpots(career.compId)) {
          careerQualifiedCLName = careerTeam?.name || sortedD1[pos - 1]?.name || null;
        } else if (pos === 5 || pos === 6) {
          careerQualifiedUELName = careerTeam?.name || sortedD1[pos - 1]?.name || null;
        }
      }
    }

    // 3. Registrar títulos de liga y archivar en lote
    LEAGUE_IDS.forEach(id => {
      const c = finishedLeaguesState[id];
      if (!c) return;
      const r1 = buildSeasonRecord(c.teams, seasonNow);
      const r2 = buildSeasonRecord(c.teams2, seasonNow);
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
    });

    return {
      seasonNow,
      cl,
      uel,
      c2,
      finishedLeaguesState,
      seasonTitles,
      newArchiveEntries,
      careerQualifiedCLName,
      careerQualifiedUELName
    };
  };

  // Nueva temporada global (tras la Champions)
  const startNewGlobalSeason = (targetView?: 'career' | 'hub' | null, opts?: { skipReviewIntercept?: boolean; continueWorldCup?: boolean }) => {
    const seasonNow = seasonState.season || 1;
    const snapshot = resolveSeasonEndSnapshot();
    const {
      cl,
      uel,
      c2,
      finishedLeaguesState,
      seasonTitles,
      newArchiveEntries,
      careerQualifiedCLName,
      careerQualifiedUELName
    } = snapshot;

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
        ...(cl ? { C1: cl } : {}),
        ...(uel ? { C3: uel } : {}),
        ...(c2 ? { C2: c2 } : {})
      };
      const finalClSummary = resolveCupSummaryForTeam(cl, careerTeam?.name, 'C1');
      const finalUelSummary = resolveCupSummaryForTeam(uel, careerTeam?.name, 'C3');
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

    // 3b. Si la temporada del modo carrera no había cerrado aún su balance (p.ej. salto directo desde el Hub), procesarlo antes de reiniciar tablas
    const needsCareerSeasonSummary = Boolean(
      career?.active &&
      careerTeam &&
      career.lastProcessedSeason !== seasonNow &&
      career.signedForSeason !== seasonNow
    );
    const finalClSummary = needsCareerSeasonSummary
      ? resolveCupSummaryForTeam(cl, careerTeam?.name, 'C1')
      : null;
    const finalUelSummary = needsCareerSeasonSummary
      ? resolveCupSummaryForTeam(uel, careerTeam?.name, 'C3')
      : null;
    const finalWcSummary = needsCareerSeasonSummary
      ? resolveCupSummaryForTeam(c2, careerTeam?.name, 'C2')
      : null;
    const seasonEndSummary = needsCareerSeasonSummary
      ? computeCareerSeasonEndSummary({
          career,
          careerTeam,
          comps: { ...finishedLeaguesState, C1: cl, C3: uel, ...(c2 ? { C2: c2 } : {}) },
          season: seasonNow,
          clInfo: finalClSummary,
          uelInfo: finalUelSummary,
          wcInfo: finalWcSummary
        })
      : null;

    const willArchiveFiredCareer = Boolean(career?.active && (career.fired || seasonEndSummary?.review?.fired));
    const effectiveCareerForCycle = opts?.continueWorldCup
      ? { ...career, signedForSeason: seasonNow }
      : career;
    const willEndWorldCupCareer = shouldEndWorldCupCareerCycle({ career: effectiveCareerForCycle, season: seasonNow });
    const shouldArchiveAndExitCareer = willArchiveFiredCareer || willEndWorldCupCareer;

    const leaguesForNewSeason =
      shouldArchiveAndExitCareer && (career.originalTeamStats || careerTeam)
        ? restoreClubOriginalStatsInComps(finishedLeaguesState, career.originalTeamStats, careerTeam?.name)
        : finishedLeaguesState;

    const isContinuingWorldCup = Boolean(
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
    const wcForceNames = (isContinuingWorldCup && !isNaturalWcDrawMode && continuingWcTeamSnapshot?.name)
      ? [continuingWcTeamSnapshot.name]
      : [];
    const wcNewRaw = nextSeasonHasWc ? getAutoFillData('C2', { ...comps, ...finishedLeaguesState }, wcForceNames) : null;
    const wcMineMatched = (isContinuingWorldCup && continuingWcTeamSnapshot && wcNewRaw?.teams)
      ? wcNewRaw.teams.find((t: any) => (t?.name || '').toLowerCase() === continuingWcTeamSnapshot.name.toLowerCase()) || null
      : null;
    const wcNew = (wcNewRaw && wcMineMatched && continuingWcTeamSnapshot)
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

    // 4. Actualizar estado de las competiciones en un único commit atómico
    setComps(prev => {
      const next = { ...prev };

      // Champions League (C1) TOMADA EXCLUSIVAMENTE de la temporada finalizada
      const clPrevHist = prev['C1']?.championsHistory || [];
      const clNew = getAutoFillData('C1', finishedLeaguesState, careerQualifiedCLName ? [careerQualifiedCLName] : []);
      if (clNew) {
        const mine = careerQualifiedCLName ? (clNew.teams || []).find((t: any) => t.name === careerQualifiedCLName) : null;
        next['C1'] = {
          ...clNew,
          id: 'C1',
          name: 'Champions League',
          type: 'cup',
          matchday: 0,
          history: [],
          phase: 'groups',
          showWinner: false,
          season: seasonNow + 1,
          sourceSeason: seasonNow,
          careerTeamName: careerQualifiedCLName || null,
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
      const uelNew = getAutoFillData('C3', { ...finishedLeaguesState, C1: next['C1'] }, careerQualifiedUELName ? [careerQualifiedUELName] : []);
      if (uelNew) {
        const mine = careerQualifiedUELName ? (uelNew.teams || []).find((t: any) => t.name === careerQualifiedUELName) : null;
        next['C3'] = {
          ...uelNew,
          id: 'C3',
          name: 'UEFA Europa League',
          type: 'cup',
          matchday: 0,
          history: [],
          phase: 'Dieciseisavos',
          showWinner: false,
          season: seasonNow + 1,
          sourceSeason: seasonNow,
          careerTeamName: careerQualifiedUELName || null,
          careerTeamId: mine?.id || null,
          userTeamId: mine?.id || uelNew.userTeamId,
          championsHistory: uelPrevHist
        };
      }

      // Copa del Mundo (C2): activa solo cada 4 temporadas (o en modo standalone Copa del Mundo)
      if (nextSeasonHasWc && wcNextCompSnapshot) {
        next['C2'] = {
          ...wcNextCompSnapshot,
          inactiveForSeason: false,
          championsHistory: prev['C2']?.championsHistory || []
        };
      } else {
        next['C2'] = createDormantWorldCupComp(prev['C2'], nextSeasonNum);
      }

      // Avanzar las ligas a la nueva temporada (reseteo y ascensos/descensos)
      LEAGUE_IDS.forEach(id => {
        const c = leaguesForNewSeason[id];
        if (!c) return;
        const ns = computeLeagueNewSeason(c) || {};
        const prevSnapshot = buildStandingsSnapshot(c.teams);
        const prevSnapshot2 = buildStandingsSnapshot(c.teams2);
        
        next[id] = {
          ...c,
          ...ns,
          matchday: 0,
          matchday2: 0,
          history: [],
          history2: [],
          showWinner: false,
          showWinner2: false,
          previousStandings: prevSnapshot,
          previousStandings2: prevSnapshot2
        };
      });

      const withOverrides = applyTeamOverridesToComps(next, teamOverrides);

      // Preservar mejoras permanentes con PE del club activo en Liga, C1 y C3
      if (career?.active && !shouldArchiveAndExitCareer && !willArchiveFiredCareer && career.compId !== 'C2' && careerTeam?.name) {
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
            teams2: syncClubStats(withOverrides[career.compId].teams2)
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
    if (isNaturalWcDrawMode && wcMine) {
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
        const promoMatch = sorted2.slice(0, 3).find((t: any) => t.id === c.teamId || t.name === (careerTeam?.name || ''));
        const relegMatch = sorted1.slice(-3).find((t: any) => t.id === c.teamId || t.name === (careerTeam?.name || ''));
        if (c.div === 2 && promoMatch) {
          updatedDiv = 1;
          wonPromotion = true;
          movedClubForTier = promoMatch;
        } else if (c.div === 1 && relegMatch) {
          updatedDiv = 2;
          movedClubForTier = relegMatch;
        }
      }
      const alreadyProcessedSeason = c.lastProcessedSeason === seasonNow;
      const alreadyCountedPromotion = Boolean(
        alreadyProcessedSeason &&
        (c.seasonHistory || []).some((h: any) => h.season === seasonNow && h.promoted)
      );
      const summaryApplied = Boolean(seasonEndSummary && !alreadyProcessedSeason && c.signedForSeason !== seasonNow);
      const summaryReview = summaryApplied ? seasonEndSummary!.review : null;
      const resolvedRep = summaryReview ? summaryReview.repAfter : clampRep(c.reputation || 10);
      const baseTier = summaryReview ? summaryReview.newTier : (c.tier || 1);
      const syncedTier = wonPromotion
        ? Math.min(4, Math.max(baseTier, movedClubForTier ? tierOf(movedClubForTier) : 2))
        : (updatedDiv === 2 && c.div === 1 ? Math.min(2, movedClubForTier ? tierOf(movedClubForTier) : 2) : baseTier);
      const nextPe = summaryReview
        ? (summaryReview.fired ? 0 : capPE((c.pe || 0) + summaryReview.peGain, seasonEndSummary!.resolvedTeam, syncedTier))
        : (c.pe || 0);
      const shouldKeepOrFillOffers = (isContinuingWorldCup && isNaturalWcDrawMode)
        ? []
        : (c.offers && c.offers.length > 0)
          ? c.offers
          : (summaryReview ? summaryReview.offers : []);
      const nextHistory = summaryApplied && seasonEndSummary?.seasonHistoryEntry
        ? [
            seasonEndSummary.seasonHistoryEntry,
            ...(c.seasonHistory || []).filter((h: any) => h.season !== seasonNow || h.midSeasonFired)
          ]
        : (c.seasonHistory || []);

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
        clChampion: false,
        uelChampion: false,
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
        trophies: {
          leagues: (c.trophies?.leagues || 0) + (summaryApplied ? seasonEndSummary!.trophyDeltas.leagues : 0),
          champions: (c.trophies?.champions || 0) + (summaryApplied ? seasonEndSummary!.trophyDeltas.champions : 0),
          uel: (c.trophies?.uel || 0) + (summaryApplied ? seasonEndSummary!.trophyDeltas.uel : 0),
          promotions: (c.trophies?.promotions || 0) + (
            summaryApplied
              ? (wonPromotion || seasonEndSummary!.trophyDeltas.promotions > 0 ? 1 : 0)
              : (wonPromotion && !alreadyCountedPromotion ? 1 : 0)
          ),
          worldCup: (c.trophies?.worldCup || 0) + (summaryApplied ? (seasonEndSummary!.trophyDeltas.worldCup || 0) : 0)
        },
        completedOfficeWeeks: [],
        trainedMatchday: -1,
        trainedMatchKey: null,
        trainedClMatchKey: null,
        trainedUelMatchKey: null,
        trainedWeek: null,
        lastTrainingResult: null,
        medicalImmunityWeeks: 0,
        activeInjury: null,
        lastSimulationFeedback: null,
        morale: resetMoraleForNewSeason(c.morale),
        moraleTalkCooldown: 0,
        lastMoraleEvent: null,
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

  // Helper para asegurar persistencia manual
  const manualSave = () => {
    try { 
      window.localStorage.setItem(`${APP_ID}_comps`, JSON.stringify(pruneCompsForStorage(comps, 38))); 
      flushActiveSlotRef.current?.();
      setShowSaveModal(true);
      setTimeout(() => setShowSaveModal(false), 2000);
    } catch(e) {}
  };

  const archiveCompetition = (compId: string, div: number, customWinner: any = null, compOverride: any = null, skipSetComps: boolean = false) => {
    const comp = compOverride || comps[compId];
    if (!comp) return;
    const isDiv2 = div === 2;
    const t = isDiv2 ? comp.teams2 : comp.teams;

    let winner = customWinner;
    if (!winner && Array.isArray(t) && t.length > 0) {
      if (comp.type === 'league') {
        winner = sortStandings(t)[0];
      } else {
        winner = resolveCupFinalWinnerTeam({ teams: t, bracket: comp.bracket });
      }
    }

    const currentSeasonNum = comp.season || seasonState?.season || 1;
    const uniqueArchId = `arch_${compId}_${div}_s${currentSeasonNum}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const entry = { 
      id: uniqueArchId, compId, name: comp.name, date: new Date().toLocaleDateString(), div, winner, 
      teams: t, history: isDiv2 ? comp.history2 : comp.history, bracket: comp.bracket, groups: comp.groups, type: comp.type,
      season: currentSeasonNum
    };
    const isCupArchive = compId === 'C1' || compId === 'C2' || compId === 'C3' || comp.type !== 'league';
    setArchive(prev => sanitizeArchive([
      entry,
      ...(prev || []).filter(e => !(
        e.compId === compId &&
        (e.div || 1) === (div || 1) &&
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
        div, 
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
          if (legRecord) {
            setComps(prev => {
              const current = prev[compId];
              if (!current) return prev;
              return {
                ...prev,
                [compId]: {
                  ...current,
                  [isDiv2 ? 'championsHistory2' : 'championsHistory']: pushRecord(legRecord, current[isDiv2 ? 'championsHistory2' : 'championsHistory'])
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

  const startMatch = (homeId, awayId, isDiv2Context) => {
    if (rollIntervalRef.current) { clearInterval(rollIntervalRef.current); rollIntervalRef.current = null; }
    if (rollTimeoutRef.current) { clearTimeout(rollTimeoutRef.current); rollTimeoutRef.current = null; }
    rollingRef.current = false;
    setRolling(false);

    // Verificación estricta de calendario: los partidos solo pueden disputarse en su semana oficial (salvo Mundial directo)
    const currentWk = seasonState.currentWeek || 1;
    const weekStatus = getCompetitionWeekStatus(activeComp, currentWk, isDiv2Context, comps, {
      seasonNumber: seasonState?.season || 1,
      ignoreCalendarSchedule: gameMode === 'worldcup' && activeCompId === 'C2'
    });
    if (!weekStatus.canPlayOrSimulate && activeComp.type !== 'knockout') {
      return;
    }

    const sourceTeams = isDiv2Context ? activeComp.teams2 : activeComp.teams;
    let home = sourceTeams.find(t => t.id === homeId);
    let away = sourceTeams.find(t => t.id === awayId);
    if (!home || !away) return;

    if (career?.active && careerTeam) {
      const matchesCupTeam = (compObj: any, teamObj: any) =>
        Boolean(compObj && (compObj.careerTeamId === teamObj.id || compObj.teams?.some((t: any) => t.id === teamObj.id && t.name === careerTeam.name)));
      const isCareerClubInLeague = activeCompId === career.compId && (isDiv2Context ? career.div === 2 : career.div === 1);
      const isCareerInCup =
        (activeCompId === 'C1' && matchesCupTeam(comps['C1'], home)) ||
        (activeCompId === 'C3' && matchesCupTeam(comps['C3'], home)) ||
        (activeCompId === 'C2' && career.compId === 'C2');
      const isCareerAwayInCup =
        (activeCompId === 'C1' && matchesCupTeam(comps['C1'], away)) ||
        (activeCompId === 'C3' && matchesCupTeam(comps['C3'], away)) ||
        (activeCompId === 'C2' && career.compId === 'C2');
      const isCareerHome = (home.name === careerTeam.name) && (isCareerClubInLeague || isCareerInCup);
      const isCareerAway = (away.name === careerTeam.name) && (isCareerClubInLeague || isCareerAwayInCup);

      if (isCareerHome || isCareerAway) {
        const base = {
          att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
          opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
          def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
        };
        const injuryScope = activeCompId === 'C1' ? 'C1' : activeCompId === 'C3' ? 'C3' : activeCompId === 'C2' ? 'C2' : 'league';
        const scopeKey = activeCompId === 'C1' ? clMatchKey : activeCompId === 'C3' ? uelMatchKey : activeCompId === 'C2' ? wcMatchKey : leagueMatchKey;
        const injury = (
          (isCareerClubInLeague || activeCompId === 'C1' || activeCompId === 'C3' || activeCompId === 'C2') &&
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

    const isTwoLegComp = activeCompId === 'C1' || activeCompId === 'C3';
    const isVuelta = isTwoLegComp && activeComp.matchday % 2 !== 0 && activeComp.phase !== 'Final' && activeComp.phase !== 'TercerPuesto' && activeComp.phase !== 'groups';
    let aggregate = null;
    if (isVuelta && activeComp.bracket) {
      const matchArray = Array.isArray(activeComp.bracket[activeComp.phase]) ? activeComp.bracket[activeComp.phase] : [activeComp.bracket[activeComp.phase]];
      const match = matchArray.find(m => m && m.hId === awayId && m.aId === homeId);
      if (match) aggregate = { sh: match.sa, sa: match.sh };
    }

    setMatchState(null);
    setMatchState({
      home, away, scoreH: 0, scoreA: 0, oppH: home.opp, oppA: away.opp, turn: 'H', phase: 'att', isDiv2Context,
      logs: ['⚽ ¡Comienza el encuentro!', aggregate ? `📊 Global: ${aggregate.sh} - ${aggregate.sa}` : 'Al terreno de juego.'],
      lastDie: 1, finished: false, isKnockout: activeComp.type === 'knockout' || (activeComp.type === 'cup' && activeComp.phase !== 'groups'), penalties: null, aggregate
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
          ? !!(state.isChampions || state.careerChampionsMatch || state.isEuropaLeague || state.careerUelMatch)
          : (activeCompId === 'C1' || activeCompId === 'C3' || !!state.isChampions || !!state.isEuropaLeague)
      );
      const comp = state.careerMatch
        ? ((state.isChampions || state.careerChampionsMatch) ? comps['C1'] : (state.isEuropaLeague || state.careerUelMatch) ? comps['C3'] : isWorldCupMatch ? comps['C2'] : null)
        : ((activeCompId ? comps[activeCompId] : null) || (state.isChampions ? comps['C1'] : null));
      const phase = state.wcPhase || state.championsPhase || state.uelPhase || comp?.phase;
      const isSingleMatchPhase = phase === 'Final' || phase === 'TercerPuesto' || phase === 'groups';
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

  const simulateDivisionMatchday = (teams: any[], matchday: number, history: any[], compId?: string, isDiv2?: boolean) => {
    const schedule = generateLeagueSchedule(teams);
    if (matchday >= schedule.length) return null;
    const currentRound = Array.isArray(schedule) ? schedule[matchday] : [];
    const results = currentRound.map((m: any) => {
      let h = teams.find((t: any) => t.id === m.homeId);
      let a = teams.find((t: any) => t.id === m.awayId);
      let careerUserSide: 'H' | 'A' | null = null;
      let careerRerollAvailable = false;
      if (career?.active && careerTeam) {
        const isCareerHome = h && (h.name === careerTeam.name) && (compId ? (compId === career.compId && (isDiv2 ? career.div === 2 : career.div === 1)) : (h.id === career.teamId && h.name === careerTeam.name));
        const isCareerAway = a && (a.name === careerTeam.name) && (compId ? (compId === career.compId && (isDiv2 ? career.div === 2 : career.div === 1)) : (a.id === career.teamId && a.name === careerTeam.name));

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
            baseDist: base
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

  // Sincroniza (con el motor de dados existente) todas las jornadas pendientes
  // de las ligas indicadas hasta ponerlas al día con la jornada global / objetivo.
  // Se hace en UNA sola actualización de estado para que nunca se resuelva
  // dos veces la misma jornada, aunque se llame en cadena.
  const syncLeaguesToGlobal = (ids: string[], targetMatchday?: number) => {
    const targetMd = targetMatchday ?? globalMatchday;
    setComps(prev => {
      const next = { ...prev };
      let changed = false;
      ids.forEach(compId => {
        const comp = prev[compId];
        if (!comp || comp.type !== 'league') return;
        let upd = { ...comp };
        let touched = false;
        const runDiv = (teamsKey, mdKey, histKey, winKey, isDiv2?: boolean) => {
          let guard = 0;
          while (divPendingAt(upd[teamsKey], upd[mdKey], targetMd) && guard++ < 60) {
            const res = simulateDivisionMatchday(upd[teamsKey], upd[mdKey] || 0, upd[histKey] || [], compId, isDiv2);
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
        runDiv('teams', 'matchday', 'history', 'showWinner', false);
        runDiv('teams2', 'matchday2', 'history2', 'showWinner2', true);
        if (touched) {
          // Al terminar su calendario, la liga guarda una COPIA independiente
          // de su clasificación final.
          if (leagueSeasonOver(upd)) {
            upd.previousStandings = buildStandingsSnapshot(upd.teams) || upd.previousStandings || null;
            upd.previousStandings2 = buildStandingsSnapshot(upd.teams2) || upd.previousStandings2 || null;
          }
          next[compId] = upd;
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
  useEffect(() => { try { window.localStorage.setItem(CAREER_KEY, JSON.stringify(career)); } catch (e) {} }, [career]);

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
  useEffect(() => {
    try {
      window.localStorage.setItem(CAREER_HISTORY_KEY, JSON.stringify(pastCareers));
    } catch (e) {}
  }, [pastCareers]);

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
    isWorldCup?: boolean;
  } | null>(null);

  const careerComp = comps[career.compId] || comps[CAREER_LEAGUE_ID];
  const careerTeamsKey = career.div === 2 ? 'teams2' : 'teams';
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
    // 3. Coincidencia en la otra división de la misma liga (por ascensos o descensos)
    if (!found && careerComp) {
      const otherKey = career.div === 2 ? 'teams' : 'teams2';
      const otherList = careerComp[otherKey] || [];
      found = otherList.find(t => t.id === career.teamId || (career.teamName && t.name === career.teamName));
    }
    // 4. Coincidencia en cualquier otra liga
    if (!found) {
      for (const c of Object.values(comps)) {
        if (!c || typeof c !== 'object') continue;
        const allT = [...((c as any).teams || []), ...((c as any).teams2 || [])];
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
  }, [career.active, career.pendingWcPlayoff, career.teamId, career.teamName, career.div, careerTeams, careerComp, comps]);

  // Sincronizar automáticamente el ID, nombre y división del club del mánager en el estado de la carrera
  useEffect(() => {
    if (career.active && !career.pendingWcPlayoff && careerComp && careerTeam) {
      const isInDiv1 = (careerComp.teams || []).some(t => t.id === careerTeam.id || t.name === careerTeam.name);
      const isInDiv2 = (careerComp.teams2 || []).some(t => t.id === careerTeam.id || t.name === careerTeam.name);
      const correctDiv = isInDiv1 ? 1 : isInDiv2 ? 2 : career.div;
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
  const careerMdKey = career.div === 2 ? 'matchday2' : 'matchday';
  const careerHistKey = career.div === 2 ? 'history2' : 'history';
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
  // Candidatos para (re)empezar: si la temporada de Segunda ya está en marcha,
  // los 5 últimos de la tabla real de Miscelánea; si no, los 5 más humildes.
  const careerCandidates = useMemo(() => {
    const miscelanea = comps[CAREER_LEAGUE_ID];
    const pool = miscelanea?.teams2 || [];
    const playedAny = (miscelanea?.matchday2 || 0) > 0 || pool.some(t => (t.p || 0) > 0);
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
    const wc = comps['C2'];
    const currentSeason = seasonState.season || career.clSeason || career.uelSeason || 1;
    const currentWk = seasonState.currentWeek || 1;
    const isClWk = isChampionsWeek(currentWk);
    const isUelWk = isEuropaLeagueWeek(currentWk);
    const isWcWk = isWorldCupMatchWeek(currentWk);

    const c1Member = careerTeam?.name ? (cl?.teams || []).find((t: any) => t.name === careerTeam.name) : null;
    const isC1Alive = Boolean(c1Member && (
      cl?.phase === 'groups' ||
      (Array.isArray(cl?.bracket?.[cl?.phase])
        ? cl.bracket[cl.phase].some((m: any) => m && (m.hId === c1Member.id || m.aId === c1Member.id))
        : false)
    ));

    const c3Member = careerTeam?.name ? (uel?.teams || []).find((t: any) => t.name === careerTeam.name) : null;
    const isC3Alive = Boolean(c3Member && (
      Array.isArray(uel?.bracket?.[uel?.phase || 'Dieciseisavos'])
        ? uel.bracket[uel?.phase || 'Dieciseisavos'].some((m: any) => m && (m.hId === c3Member.id || m.aId === c3Member.id))
        : false
    ));

    const leagueKey = `league-${currentSeason}-${career.div || 1}-${careerMd}`;
    const clKey = cl?.teams?.length && cl.phase && cl.phase !== 'Terminado'
      ? getChampionsMatchKey(currentSeason, cl.phase || 'groups', cl.matchday || 0)
      : null;
    const uelKey = uel?.teams?.length && uel.phase && uel.phase !== 'Terminado'
      ? getEuropaLeagueMatchKey(currentSeason, uel.phase || 'Dieciseisavos', uel.matchday || 0)
      : null;
    const wcKey = wc?.teams?.length && wc.phase && wc.phase !== 'Terminado'
      ? `wc-${currentSeason}-${wc.phase || 'groups'}-${wc.matchday || 0}`
      : null;

    let activeKey = leagueKey;
    if (career.compId === 'C2' && wcKey && (isWcWk || (wc?.matchday || 0) < getLatestExpectedCupMatchdayUpToWeek('C2', currentWk))) {
      activeKey = wcKey;
    } else if (isC1Alive && (isClWk || seasonState.phase === 'champions') && clKey) {
      activeKey = clKey;
    } else if (isC3Alive && (isUelWk || seasonState.phase === 'europa') && uelKey) {
      activeKey = uelKey;
    } else if (career.compId === 'C2') {
      activeKey = `wc-info-${currentSeason}-${wc?.phase || 'groups'}-${wc?.matchday || 0}`;
    }

    return {
      currentMatchKey: activeKey,
      leagueMatchKey: leagueKey,
      clMatchKey: clKey,
      uelMatchKey: uelKey,
      wcMatchKey: wcKey
    };
  }, [seasonState.phase, seasonState.season, seasonState.currentWeek, comps, career.compId, career.div, career.clSeason, career.uelSeason, careerMd, careerTeam?.name]);

  const { currentMatchKey, leagueMatchKey, clMatchKey, uelMatchKey, wcMatchKey } = competitionMatchKeys;

  // RESTAURACIÓN Y PROTECCIÓN DE ESTADÍSTICAS DEL EQUIPO (Estadísticas originales + mejoras de P/E)
  useEffect(() => {
    if (!career.active || !career.teamId || !careerTeam || career.fired) return;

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
      wcMatchKey,
      careerMd
    });

    const statsDiffer = (t: any) => t && (t.att !== base.att || t.opp !== base.opp || t.def !== base.def);
    const c1Member = career.compId !== 'C2' ? comps['C1']?.teams?.find((t: any) => t.name === careerTeam.name) : null;
    const c3Member = career.compId !== 'C2' ? comps['C3']?.teams?.find((t: any) => t.name === careerTeam.name) : null;

    // Si las stats en comps (Liga, C1 o C3) difieren de base (mejoras de PE), sincronizar comps
    if (statsDiffer(careerTeam) || statsDiffer(c1Member) || statsDiffer(c3Member)) {
      setComps(prev => {
        const next = { ...prev };
        let changed = false;

        const comp = prev[career.compId];
        if (comp) {
          const key = career.div === 2 ? 'teams2' : 'teams';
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
          ['C1', 'C3'].forEach(cupId => {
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
  }, [career.active, career.teamId, career.compId, career.div, careerMd, careerTeam, career.fired, leagueMatchKey, clMatchKey, uelMatchKey, wcMatchKey, comps]);

  // Garantizar ofertas de rescate activas si el mánager está despedido y no tiene ofertas en su buzón
  useEffect(() => {
    if (career.active && career.fired && (!career.offers || career.offers.length === 0) && comps) {
      const leagueNames = Object.fromEntries(LEAGUE_IDS.map(id => [id, comps[id]?.name]));
      const rescueOffers = buildOffers({
        comps,
        career,
        performance: { score: -2, label: 'En busca de proyecto' },
        reputation: career.reputation || 10,
        season: seasonState?.season || 1,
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
  }, [career.active, career.fired, career.offers?.length, careerTeam, comps, seasonState?.season]);

  const openCareer = () => {
    if (career.active && careerTeam) {
      setCareerTab('main');
      setView('career');
    } else setView('careerSelect');
  };

  const openCareerMarket = () => {
    if (career.active && careerTeam) {
      setCareerTab('jobs');
      setView('career');
    } else {
      setView('careerSelect');
    }
  };

  const setupVillarrealScenario = () => {
    // Buscar Villarreal CF en L1 o presets
    const l1Comp = comps['L1'];
    let vTeam = (l1Comp?.teams || []).find(t => t.name === 'Villarreal CF' || t.name?.toLowerCase().includes('villarreal'));
    if (!vTeam) {
      vTeam = {
        id: 5,
        name: 'Villarreal CF',
        att: 5,
        opp: 4,
        def: 4,
        color1: '#facc15',
        color2: '#1e3a8a',
        p: 38,
        w: 19,
        d: 9,
        l: 10,
        gf: 65,
        ga: 44,
        pts: 66
      };
    }

    const totalMatchdays = 38;

    // Actualizar todas las ligas para que estén completas
    setComps(prev => {
      const next = { ...prev };

      // 1. Configurar L1 (La Liga Española) con Villarreal en 5º puesto
      const existingL1 = prev['L1'] || {};
      const teamsL1 = existingL1.teams && existingL1.teams.length > 0 ? [...existingL1.teams] : [];

      // Puntos y registros calibrados para ubicar a Villarreal exactamente en 5º lugar (puesto Europa League / Champions)
      // 1. Real Madrid (88 pts)
      // 2. FC Barcelona (85 pts)
      // 3. Atlético Madrid (76 pts)
      // 4. Athletic Club (70 pts)
      // 5. Villarreal CF (66 pts) -> 5º PUESTO
      // 6. Real Sociedad (63 pts)
      // 7. Real Betis (59 pts)
      // ... resto
      const orderedNames = [
        'Real Madrid',
        'FC Barcelona',
        'Atlético Madrid',
        'Athletic Club',
        'Villarreal CF',
        'Real Sociedad',
        'Real Betis',
        'Girona FC',
        'Celta Vigo',
        'Valencia CF',
        'Sevilla FC',
        'Osasuna',
        'Getafe',
        'Mallorca',
        'Rayo Vallecano',
        'Elche CF',
        'Alavés',
        'Levante UD',
        'Real Oviedo',
        'Espanyol'
      ];

      const simulatedPts = [88, 85, 76, 70, 66, 63, 59, 54, 51, 48, 45, 43, 41, 39, 37, 35, 33, 30, 27, 24];
      const simulatedGF =  [82, 80, 68, 62, 65, 54, 52, 48, 46, 44, 42, 38, 35, 34, 33, 31, 30, 28, 25, 22];
      const simulatedGA =  [30, 34, 32, 36, 44, 38, 42, 45, 48, 49, 52, 50, 53, 55, 58, 60, 62, 65, 70, 75];

      let updatedTeamsL1 = [];
      if (teamsL1.length > 0) {
        // Mapear los equipos existentes ajustando sus estadísticas para que el orden final sea el deseado
        // Buscamos cada equipo por nombre o id
        const assigned = new Set();
        orderedNames.forEach((targetName, idx) => {
          let found = teamsL1.find(t => !assigned.has(t.id) && (t.name === targetName || t.name.toLowerCase().includes(targetName.toLowerCase())));
          if (!found) {
            found = teamsL1.find(t => !assigned.has(t.id));
          }
          if (found) {
            assigned.add(found.id);
            const pts = simulatedPts[idx] || (60 - idx * 2);
            const gf = simulatedGF[idx] || 40;
            const ga = simulatedGA[idx] || 40;
            const w = Math.floor(pts / 3);
            const d = pts % 3;
            const l = Math.max(0, totalMatchdays - w - d);
            updatedTeamsL1.push({
              ...found,
              p: totalMatchdays,
              w,
              d,
              l,
              gf,
              ga,
              pts
            });
          }
        });

        // Asegurar que si quedó alguno afuera se agregue
        teamsL1.forEach(t => {
          if (!assigned.has(t.id)) {
            updatedTeamsL1.push({
              ...t,
              p: totalMatchdays,
              w: 5,
              d: 5,
              l: 28,
              gf: 20,
              ga: 70,
              pts: 20
            });
          }
        });
      }

      next['L1'] = {
        ...existingL1,
        teams: updatedTeamsL1.length > 0 ? updatedTeamsL1 : existingL1.teams,
        matchday: totalMatchdays,
        showWinner: true
      };

      // 2. Marcar el resto de ligas como terminadas para permitir el paso de temporada y clasificaciones
      LEAGUE_IDS.forEach(cId => {
        if (cId !== 'L1' && next[cId]) {
          const compTeams = next[cId].teams || [];
          const mdCount = compTeams.length > 0 ? (compTeams.length - 1) * 2 : 38;
          next[cId] = {
            ...next[cId],
            matchday: mdCount,
            showWinner: true,
            teams: compTeams.map((t, idx) => ({
              ...t,
              p: mdCount,
              w: Math.max(0, mdCount - 10 - idx),
              d: 5,
              l: idx + 5,
              gf: Math.max(20, 70 - idx * 2),
              ga: 30 + idx * 2,
              pts: Math.max(15, 80 - idx * 3)
            }))
          };
        }
      });

      // 3. Completar copas continentales C1 y C3 para sincronizar la temporada en semana 40
      let c1 = next['C1'];
      if (!c1 || !c1.teams || c1.teams.length === 0) {
        const autoData = getAutoFillData('C1', next);
        if (autoData) c1 = { ...next['C1'], ...autoData, id: 'C1', name: 'Champions League', type: 'cup' };
      }
      if (c1 && c1.teams && c1.teams.length > 0) {
        next['C1'] = simulateEntireCupToFinish(c1, 'C1');
      }

      let c3 = next['C3'];
      if (!c3 || !c3.teams || c3.teams.length === 0) {
        const autoData = getAutoFillData('C3', next);
        if (autoData) c3 = { ...next['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' };
      }
      if (c3 && c3.teams && c3.teams.length > 0) {
        next['C3'] = simulateEntireCupToFinish(c3, 'C3', next['C1']);
      }

      return next;
    });

    // 4. Configurar el estado de carrera para Villarreal
    const vId = vTeam.id;
    setCareer({
      ...DEFAULT_CAREER,
      active: true,
      manager: career.manager || 'Mánager Submarino',
      compId: 'L1',
      div: 1,
      teamId: vId,
      tier: 2,
      pe: 5,
      reputation: 35, // Buena reputación en Primera División
      seasonStartReputation: 35,
      startedSeason: 1,
      contractStart: 1,
      contractSeasons: 2,
      signedForSeason: 0,
      lastProcessedSeason: 0,
      medicalImmunityWeeks: 0,
      trainedMatchday: -1,
      trainedMatchKey: null,
      trainedClMatchKey: null,
      trainedUelMatchKey: null,
      stats: {
        matches: 38,
        wins: 19,
        draws: 9,
        losses: 10,
        gf: 65,
        ga: 44
      },
      baseDist: { att: vTeam.att || 5, opp: vTeam.opp || 4, def: vTeam.def || 4 },
      tactic: { att: vTeam.att || 5, opp: vTeam.opp || 4, def: vTeam.def || 4 },
      seasonHistory: [],
      firstTeamId: vId,
      firstTeamCompId: 'L1',
      firstTeamDiv: 1,
      originalTeamStats: {
        teamId: vId,
        compId: 'L1',
        div: 1,
        att: vTeam.att || 5,
        opp: vTeam.opp || 4,
        def: vTeam.def || 4
      }
    });

    // 5. Configurar seasonState en la última semana de la temporada (Semana 40: fin de liga)
    setSeasonState(s => ({
      ...s,
      season: s.season || 1,
      currentWeek: 40,
      globalMatchday: 38,
      phase: 'league'
    }));

    setView('career');
  };

  // Exponer a window para conveniencia o llamadas desde consola si se requiere
  useEffect(() => {
    (window as any).setupVillarrealScenario = setupVillarrealScenario;
  }, [comps, career]);

  const startCareer = (teamId, manager, compId = CAREER_LEAGUE_ID, boardStrictness: BoardStrictness = 'exigente') => {
    const targetCompId = compId || CAREER_LEAGUE_ID;
    const team = (comps[targetCompId]?.teams2 || []).find(t => t.id === teamId);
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
      div: CAREER_DIV,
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
      firstTeamDiv: c.firstTeamDiv || CAREER_DIV,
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
      trainedWcMatchKey: null,
      morale: MORALE_DEFAULT,
      moraleTalkCooldown: 0,
      lastMoraleEvent: null,
      originalTeamStats: {
        teamId: team.id,
        compId: targetCompId,
        div: CAREER_DIV,
        att: team.att,
        opp: team.opp,
        def: team.def
      }
    }));
    setView('career');
  };

  const setCareerTactic = (dist) => setCareer(c => ({ ...c, tactic: dist }));

  const handleLockerRoomTalk = () => {
    if (!career?.active || career.fired) return;
    setCareer(c => {
      const res = applyLockerRoomTalk({
        currentMorale: c.morale ?? MORALE_DEFAULT,
        cooldown: c.moraleTalkCooldown ?? 0,
        currentPE: c.pe ?? 0
      });
      if (!res.applied) return c;
      return {
        ...c,
        pe: res.nextPE,
        morale: res.nextMorale,
        moraleTalkCooldown: res.nextCooldown,
        lastMoraleEvent: {
          delta: res.delta,
          reason: res.reason,
          source: 'talk'
        }
      };
    });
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
    const isWcKey = currentMatchKey.startsWith('wc-');
    const isLeagueKey = !isClKey && !isUelKey && !isWcKey;
    const injuryScope = isClKey ? 'C1' : isUelKey ? 'C3' : isWcKey ? 'C2' : 'league';

    const drillFeedback = {
      simulated: false,
      die: result.die,
      peGained: result.peGained || 0,
      peCost: result.peCost || 0,
      physioPaid: !!result.physioPaid,
      injuryOccurred: !!result.injuryOccurred,
      immunityPrevented: !!result.immunityPrevented,
      statLost: result.statLost && result.affectedAttr ? (result.affectedAttr === 'att' ? 'Ataque' : result.affectedAttr === 'opp' ? 'Ocasiones' : 'Defensa') : undefined,
      message: result.message
    };

    // Caso 1: Fisioterapia de Élite (paga PE y cancela lesión, jugando al 100% + 3 semanas de inmunidad médica)
    if (result.physioPaid) {
      setCareer(c => {
        const base = c.baseDist || { att: careerTeam.att, opp: careerTeam.opp, def: careerTeam.def };
        return {
          ...c,
          pe: Math.max(0, (c.pe || 0) - (result.peCost || 0)),
          ...markTrainedForMatchKey(c, currentMatchKey, careerMd),
          trainedWeek: currentWk,
          activeInjury: clearActiveInjuryForScope(c.activeInjury, injuryScope),
          medicalImmunityWeeks: 3,
          immunityActivatedMatchday: careerMd,
          baseDist: base,
          tactic: base,
          lastTrainingResult: drillFeedback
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
        return {
          ...c,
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
          lastTrainingResult: drillFeedback
        };
      });
      return;
    }

    // Caso 3: Ganancia de PE (Dado 1: +2 PE, Dado 2: +1 PE)
    if (result.peGained > 0) {
      setCareer(c => ({
        ...c,
        pe: (c.pe || 0) + result.peGained,
        ...markTrainedForMatchKey(c, currentMatchKey, careerMd),
        trainedWeek: currentWk,
        lastTrainingResult: drillFeedback
      }));
      return;
    }

    // Caso 4: Otros casos (ej: inmunidad médica activa previa que evitó la lesión, o resultado neutro)
    setCareer(c => ({
      ...c,
      ...markTrainedForMatchKey(c, currentMatchKey, careerMd),
      trainedWeek: currentWk,
      lastTrainingResult: drillFeedback
    }));
  };

  // Empieza el partido del técnico con su distribución táctica elegida
  const startCareerMatch = () => {
    if (career?.fired) return;
    if (career.compId === 'C2') {
      startCareerWcMatch();
      return;
    }
    // Si hay un partido continental pendiente esta semana, NO se puede disputar la liga antes de Europa
    const currentWk = seasonState.currentWeek || 1;
    const expClMd = getExpectedCupMatchdayForWeek('C1', currentWk) ?? 99;
    const expUelMd = getExpectedCupMatchdayForWeek('C3', currentWk) ?? 99;
    const isCareerAliveInC1 = Boolean(careerClInfo?.alive && !careerClInfo?.champion && !comps['C1']?.showWinner && comps['C1']?.phase !== 'Terminado');
    const isCareerAliveInC3 = Boolean(careerUelInfo?.alive && !careerUelInfo?.champion && !comps['C3']?.showWinner && comps['C3']?.phase !== 'Terminado');
    const weekData = getSemanaCalendario(currentWk);
    const hasChampions = Boolean(weekData?.fixtures?.some(f => f.competicion === 'CHAMPIONS' && f.esPartido));
    const hasEuropa = Boolean(weekData?.fixtures?.some(f => f.competicion === 'EUROPA_LEAGUE' && f.esPartido));
    const isClGroupsFinished = Boolean(!comps['C1'] || comps['C1'].phase !== 'groups' || (comps['C1'].matchday || 0) >= 6);
    const uelPhase = comps['C3']?.phase || 'Dieciseisavos';
    const isUelReady = uelPhase === 'Dieciseisavos' || isClGroupsFinished;

    const latestExpCl = getLatestExpectedCupMatchdayUpToWeek('C1', currentWk);
    const latestExpUel = getLatestExpectedCupMatchdayUpToWeek('C3', currentWk);

    const userPendingCl = isCareerAliveInC1 && (
      (hasChampions && ((comps['C1']?.matchday || 0) < expClMd)) ||
      ((comps['C1']?.matchday || 0) < latestExpCl)
    );
    const userPendingUel = isCareerAliveInC3 && isUelReady && (
      (hasEuropa && ((comps['C3']?.matchday || 0) < expUelMd)) ||
      ((comps['C3']?.matchday || 0) < latestExpUel)
    );

    if (userPendingCl) {
      startCareerChampionsMatch();
      return;
    }
    if (userPendingUel) {
      startCareerUelMatch();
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
    const moraleMods = resolveCareerMoraleMatchModifiers({
      morale: career.morale,
      tier: career.tier,
      baseDist: base
    });
    if (moraleMods.crisisDefPenalty > 0) {
      dist = {
        ...dist,
        def: Math.max(1, (dist.def || 1) - moraleMods.crisisDefPenalty)
      };
    }

    const home = careerIsHome ? { ...careerTeam, att: dist.att, opp: dist.opp, def: dist.def } : careerRival;
    const away = careerIsHome ? careerRival : { ...careerTeam, att: dist.att, opp: dist.opp, def: dist.def };
    setMatchState(null);
    setMatchState({
      home, away, scoreH: 0, scoreA: 0, oppH: home.opp, oppA: away.opp, turn: 'H', phase: 'att',
      isDiv2Context: career.div === 2,
      logs: [
        '⚽ ¡Comienza el encuentro!',
        `Salida táctica: ${dist.att}-${dist.opp}-${dist.def}`,
        ...(moraleMods.rerollAvailable ? ['🔥 Vestuario eufórico: Último Aliento disponible (1 reintento)'] : []),
        ...(moraleMods.crisisDefPenalty > 0 ? ['⚠️ Vestuario en crisis (Castigo B): -1 Defensa temporal en este partido'] : []),
        ...(injury ? [`⚠️ Baja temporal médica en ${injury.label}: -1 pt sólo para este partido (Alta tras finalizar el encuentro)`] : [])
      ],
      lastDie: 1, finished: false, isKnockout: false, penalties: null, aggregate: null,
      careerMatch: true, careerMatchday: careerMd + 1,
      userSide: careerIsHome ? 'H' : 'A',
      careerMoraleRerollAvailable: moraleMods.rerollAvailable,
      careerMoraleRerollUsed: false,
      careerMoraleCrisisDefPenalty: moraleMods.crisisDefPenalty,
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
    const currentTeams = currentComp ? (career.div === 2 ? currentComp.teams2 : currentComp.teams) || [] : [];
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
    const hasChampions = isChampionsMatchWeek(currentWk);
    const hasEuropa = isEuropaLeagueMatchWeek(currentWk);
    const expLeagueMd = getLeagueMatchdayForWeek(currentWk);
    const targetLeagueMd = expLeagueMd ?? (careerMd + 1);

    // Simular copas europeas hasta la semana actual (poniéndolas al día si quedaron atrás y protegiendo partidos activos del usuario)
    const latestExpCl = getLatestExpectedCupMatchdayUpToWeek('C1', currentWk);
    const latestExpUel = getLatestExpectedCupMatchdayUpToWeek('C3', currentWk);

    const isCareerAliveInC1 = Boolean(careerClInfo?.alive && !careerClInfo?.champion && !comps['C1']?.showWinner && comps['C1']?.phase !== 'Terminado');
    const isCareerAliveInC3 = Boolean(careerUelInfo?.alive && !careerUelInfo?.champion && !comps['C3']?.showWinner && comps['C3']?.phase !== 'Terminado');

    const c1CurMd = comps['C1']?.matchday || 0;
    const c3CurMd = comps['C3']?.matchday || 0;
    const isClGroupsDoneNow = Boolean(!comps['C1'] || comps['C1'].phase !== 'groups' || c1CurMd >= 6);
    const uelPhaseNow = comps['C3']?.phase || 'Dieciseisavos';
    const isUelReadyNow = uelPhaseNow === 'Dieciseisavos' || isClGroupsDoneNow;

    // Construir snapshot síncrono completo (liga del usuario + resto de ligas + copas europeas)
    // para que evaluación de directiva/ultimátum/despido use exactamente el mismo estado que CareerMode.
    const nextCompsSnapshot: Record<string, any> = (() => {
      const next: Record<string, any> = { ...comps };

      // 1. Jornada de la división del usuario
      const userComp = next[compId];
      if (userComp) {
        const finished = careerMd >= careerSchedule.length - 1;
        const updUserComp = {
          ...userComp,
          [careerTeamsKey]: updatedTeams,
          [careerMdKey]: careerMd + 1,
          [careerHistKey]: [{ day: careerMd + 1, results: matchdayResults }, ...(userComp[careerHistKey] || [])],
          ...(career.div === 2 ? { showWinner2: finished ? true : userComp.showWinner2 } : { showWinner: finished ? true : userComp.showWinner })
        };
        if (leagueSeasonOver(updUserComp)) {
          updUserComp.previousStandings = buildStandingsSnapshot(updUserComp.teams) || updUserComp.previousStandings || null;
          updUserComp.previousStandings2 = buildStandingsSnapshot(updUserComp.teams2) || updUserComp.previousStandings2 || null;
        }
        next[compId] = updUserComp;
      }

      // 2. El mundo sigue jugando: el resto de ligas se pone al día sincronizadamente
      LEAGUE_IDS.filter(id => id !== compId).forEach(otherCompId => {
        const comp = next[otherCompId];
        if (!comp || comp.type !== 'league') return;
        let upd = { ...comp };
        let touched = false;
        const runDiv = (teamsKey: string, mdKey: string, histKey: string, winKey: string, isDiv2?: boolean) => {
          let guard = 0;
          while (divPendingAt(upd[teamsKey], upd[mdKey], targetLeagueMd) && guard++ < 60) {
            const res = simulateDivisionMatchday(upd[teamsKey], upd[mdKey] || 0, upd[histKey] || [], otherCompId, isDiv2);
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
        runDiv('teams', 'matchday', 'history', 'showWinner', false);
        runDiv('teams2', 'matchday2', 'history2', 'showWinner2', true);
        if (touched) {
          if (leagueSeasonOver(upd)) {
            upd.previousStandings = buildStandingsSnapshot(upd.teams) || upd.previousStandings || null;
            upd.previousStandings2 = buildStandingsSnapshot(upd.teams2) || upd.previousStandings2 || null;
          }
          next[otherCompId] = upd;
        }
      });

      // 3. Copas europeas C1 y C3 hasta currentWk
      if (latestExpCl > c1CurMd || latestExpUel > c3CurMd || hasChampions || hasEuropa) {
        let c1 = next['C1'];
        if (latestExpCl > 0 && (!c1 || !c1.teams || c1.teams.length === 0)) {
          const autoData = getAutoFillData('C1', next);
          if (autoData) c1 = { ...next['C1'], ...autoData, id: 'C1', name: 'Champions League', type: 'cup' };
        }
        if (c1 && c1.teams && c1.teams.length > 0 && !isCupTournamentFinished(c1)) {
          if (!isCareerAliveInC1 && (c1.matchday || 0) < latestExpCl) {
            let guard = 0;
            while ((c1.matchday || 0) < latestExpCl && !isCupTournamentFinished(c1) && guard++ < 20) {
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
        if (isClDone && c1 && Array.isArray(c1.groups)) {
          if (c3) {
            c3 = syncChampionsRepescadosToUEL(c1, c3);
            next['C3'] = c3;
          }
        }
        const canSimulateUelPhase = !c3 || c3.phase === 'Dieciseisavos' || isClDone;
        if (c3 && c3.teams && c3.teams.length > 0 && !isCupTournamentFinished(c3) && canSimulateUelPhase) {
          if (!isCareerAliveInC3 && (c3.matchday || 0) < latestExpUel) {
            let guard = 0;
            while ((c3.matchday || 0) < latestExpUel && !isCupTournamentFinished(c3) && guard++ < 20) {
              const prevMd = c3.matchday;
              c3 = simulateSingleCupStage(c3, 'C3', c1);
              if (c3.matchday === prevMd) break;
            }
            next['C3'] = c3;
          }
        }
      }

      return next;
    })();

    const userPendingClThisWeek = isCareerAliveInC1 && (c1CurMd < latestExpCl);
    const userPendingUelThisWeek = isCareerAliveInC3 && isUelReadyNow && (c3CurMd < latestExpUel);

    if (advanceSeasonWeek && !userPendingClThisWeek && !userPendingUelThisWeek) {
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
    const lowTier = (career.tier || 1) <= 2;
    const bigRival = gap >= 2;
    const bonusPE = lowTier && bigRival ? (result === 'W' ? 3 : result === 'D' ? 2 : 0) : 0;
    const bonusRep = lowTier && bigRival ? (result === 'W' ? 0.5 : result === 'D' ? 0.25 : 0) : 0;
    const rep = Math.round((repForMatch(result, ownStrength, rivalStrength, career.reputation || 10) + bonusRep) * 10) / 10;
    const matchPe = peForResult(result) + bonusPE;
    const totalPeGained = matchPe + (extraTrainingPe || 0);

    const effectiveTraining = trainingFeedback || ((career.trainedMatchKey === leagueMatchKey || (!career.trainedMatchKey && career.trainedMatchday === careerMd)) ? career.lastTrainingResult : null);
    const expPos = expectedPosition(currentTeams, career.teamId);
    const tgtPos = (career.tier || 1) >= 4 ? 1 : (career.tier || 1) === 3 ? 4 : (career.div === 2 ? 3 : 10);

    const homeTeamName = careerIsHome ? careerTeam.name : (careerRival?.name || 'Rival');
    const awayTeamName = careerIsHome ? (careerRival?.name || 'Rival') : careerTeam.name;

    const moraleUpdate = computePostMatchMoraleUpdate({
      currentMorale: career.morale ?? MORALE_DEFAULT,
      tier: career.tier || 1,
      result,
      isHome: careerIsHome,
      myGf,
      myGa,
      myStrength: ownStrength,
      rivalStrength,
      competitionType: 'league'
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

    const prevBoardState = !career.fired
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
          uelInfo: careerUelInfo
        })
      : null;

    const midSeasonDismissal = !career.fired
      ? evaluateMidSeasonDismissal({
          career: { ...career, pe: Math.max(0, (career.pe || 0) + totalPeGained), morale: moraleUpdate.nextMorale },
          teams: updatedTeams,
          position: posAfter,
          reputation: newRepComputed,
          seasonLog: nextSeasonLogSnapshot,
          played: playedAfterMatch,
          totalRounds: totalRoundsForDiv,
          season: seasonState.season || 1,
          comps: nextCompsSnapshot,
          leagueNames: leagueNamesMap,
          clInfo: postMatchClInfo,
          uelInfo: postMatchUelInfo,
          clQualified: Boolean(postMatchClInfo && !postMatchClInfo.notQualified),
          uelQualified: Boolean(postMatchUelInfo && !postMatchUelInfo.notQualified),
          previousBoardConfidenceScore: prevBoardState?.boardConfidence?.score
        })
      : { shouldFire: false };

    const finalCompsSnapshot = (midSeasonDismissal?.shouldFire && (career.originalTeamStats || careerTeam))
      ? restoreClubOriginalStatsInComps(nextCompsSnapshot, career.originalTeamStats, careerTeam?.name)
      : nextCompsSnapshot;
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
      const freshMorale = computePostMatchMoraleUpdate({
        currentMorale: c.morale ?? MORALE_DEFAULT,
        tier: c.tier || 1,
        result,
        isHome: careerIsHome,
        myGf,
        myGa,
        myStrength: ownStrength,
        rivalStrength,
        competitionType: 'league'
      });

      return {
        ...c,
        pe: isFiredNow ? 0 : Math.max(0, (c.pe || 0) + totalPeGained),
        reputation: isFiredNow ? midSeasonDismissal.repAfter : newRep,
        fired: isFiredNow ? true : c.fired,
        dismissalBoardConfidence: isFiredNow
          ? (midSeasonDismissal.dismissalModal?.boardConfidenceScore ?? midSeasonDismissal.boardConfidence?.score ?? null)
          : (c.dismissalBoardConfidence ?? null),
        badStreak: isFiredNow ? (c.badStreak || 0) + 1 : c.badStreak,
        medicalImmunityWeeks: finalImmunity,
        ...markTrainedForMatchKey(c, leagueMatchKey, careerMd),
        lastTrainingResult: effectiveTraining || c.lastTrainingResult,
        // ALTA MÉDICA AUTOMÁTICA: El equipo se recupera totalmente para el próximo partido de liga
        activeInjury: clearActiveInjuryForScope(c.activeInjury, 'league'),
        baseDist: cleanBase,
        tactic: cleanBase,
        morale: isFiredNow ? MORALE_DEFAULT : freshMorale.nextMorale,
        moraleTalkCooldown: isFiredNow ? 0 : Math.max(0, (c.moraleTalkCooldown || 0) - 1),
        lastMoraleEvent: isFiredNow
          ? null
          : {
              delta: freshMorale.delta,
              reason: freshMorale.reason,
              source: 'match'
            },
        lastSimulationFeedback: {
          ...simFeedback,
          moraleDelta: freshMorale.delta,
          moraleAfter: freshMorale.nextMorale,
          moraleReason: freshMorale.reason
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
        seasonLog: [
          newMatchdayLogEntry,
          ...(c.seasonLog || [])
        ].slice(0, 60)
      };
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
    const moraleMods = resolveCareerMoraleMatchModifiers({
      morale: career.morale,
      tier: career.tier,
      baseDist: baseTeamStats
    });
    if (moraleMods.crisisDefPenalty > 0) {
      finalStats.def = Math.max(1, (finalStats.def || 1) - moraleMods.crisisDefPenalty);
    }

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
    const { affectedAttr, attrLabel, physioCost, isChampions, isUel, isWorldCup } = simulationInjuryAlert;

    let trainingFeedback: any = null;
    let extraPeGained = 0;

    if (option === 'accept_injury') {
      trainingFeedback = {
        simulated: true,
        die: 6,
        peGained: 0,
        peCost: 0,
        physioPaid: false,
        injuryOccurred: true,
        immunityPrevented: false,
        statLost: attrLabel,
        newImmunityWeeks: 3,
        message: `Baja médica aceptada: -1 ${attrLabel} en este partido simulado. Alta médica automática tras el encuentro (+3 sem. Inmunidad Médica).`
      };
      setSimulationInjuryAlert(null);
      if (isChampions) {
        executeCareerChampionsSimulatedMatch(affectedAttr, trainingFeedback, 0, 3, true);
      } else if (isUel) {
        executeCareerUelSimulatedMatch(affectedAttr, trainingFeedback, 0, 3, true);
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
        newImmunityWeeks: 3,
        message: `Fisioterapia de Élite aplicada (-${physioCost} PE). ¡Lesión cancelada, juegas al 100%! (+3 sem. Inmunidad Médica).`
      };
      setSimulationInjuryAlert(null);
      if (isChampions) {
        executeCareerChampionsSimulatedMatch(null, trainingFeedback, extraPeGained, 3, true);
      } else if (isUel) {
        executeCareerUelSimulatedMatch(null, trainingFeedback, extraPeGained, 3, true);
      } else if (isWorldCup) {
        executeCareerWcSimulatedMatch(null, trainingFeedback, extraPeGained, 3, true);
      } else {
        executeCareerSimulatedMatch(null, trainingFeedback, extraPeGained, 3, true);
      }
    }
  };

  // Simula tu propio partido con la táctica elegida y resuelve la jornada
  const simulateCareerMatchday = (advanceSeasonWeek: boolean = true) => {
    const currentWk = seasonState.currentWeek || 1;
    const currentSeasonNum = seasonState.season || 1;
    const weekData = getSemanaCalendario(currentWk, currentSeasonNum);
    const hasChampions = weekData?.fixtures?.some(f => f.competicion === 'CHAMPIONS' && f.esPartido);
    const hasEuropa = weekData?.fixtures?.some(f => f.competicion === 'EUROPA_LEAGUE' && f.esPartido);
    const hasWorldCup = weekData?.fixtures?.some(f => f.competicion === 'MUNDIAL' && f.esPartido);
    const hasLeague = weekData?.fixtures?.some(f => f.competicion === 'LIGA' && f.esPartido);
    const expClMd = getExpectedCupMatchdayForWeek('C1', currentWk);
    const expUelMd = getExpectedCupMatchdayForWeek('C3', currentWk);
    const expWcMd = isWorldCupSeason(currentSeasonNum) ? getExpectedCupMatchdayForWeek('C2', currentWk) : null;
    const expLeagueMd = getLeagueMatchdayForWeek(currentWk);
    const isCareerAliveInC1 = Boolean(careerClInfo?.alive && !careerClInfo?.champion && !comps['C1']?.showWinner && comps['C1']?.phase !== 'Terminado');
    const isCareerAliveInC3 = Boolean(careerUelInfo?.alive && !careerUelInfo?.champion && !comps['C3']?.showWinner && comps['C3']?.phase !== 'Terminado');
    const userPendingCl = hasChampions && isCareerAliveInC1 && ((comps['C1']?.matchday || 0) < (expClMd ?? 99)) && currentWk <= 42;
    const userPendingUel = hasEuropa && isCareerAliveInC3 && ((comps['C3']?.matchday || 0) < (expUelMd ?? 99)) && currentWk <= 42;
    const userPendingWc = hasWorldCup && isCareerAliveInC2 && ((comps['C2']?.matchday || 0) < (expWcMd ?? 99)) && currentWk <= 42;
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

    // Si confluyen compromisos europeos, mundialistas o la semana no corresponde a liga pendiente, delegar a simulateSeasonWeek
    if (userPendingCl || userPendingUel || userPendingWc || !isLeaguePlayableNow) {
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
      if (die === 1) {
        extraPeGained = 2;
        trainingFeedback = {
          simulated: true,
          die: 1,
          peGained: 2,
          injuryOccurred: false,
          immunityPrevented: false,
          message: '¡Entrenamiento sobresaliente! +2 PE ganados.'
        };
      } else if (die === 2) {
        extraPeGained = 1;
        trainingFeedback = {
          simulated: true,
          die: 2,
          peGained: 1,
          injuryOccurred: false,
          immunityPrevented: false,
          message: '¡Buen entrenamiento! +1 PE ganado.'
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
            const isDiv2 = career.div === 2;
            const isChampionsOrElite = (career.tier >= 5) || (career.inChampions);
            const physioCost = isDiv2 ? 12 : isChampionsOrElite ? 30 : 20;
            const categoryLabel = isDiv2 ? 'Segunda División' : isChampionsOrElite ? 'Champions League / Élite' : 'Primera División';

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

    executeCareerSimulatedMatch(injuryAttr, trainingFeedback, extraPeGained, newImmunityWeeks, injuryOccurredInSim, advanceSeasonWeek);
  };

  const simulateLeagueToGlobal = (compId?: string) => {
    const targetComp = comps[compId || activeCompId];
    const currentWk = seasonState.currentWeek || 1;
    const status = getCompetitionWeekStatus(targetComp || activeComp, currentWk, viewDiv === 2, comps, {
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
    const currentWk = seasonState.currentWeek || 1;
    const currentSeasonNum = seasonState.season || 1;
    const wcAllowedThisSeason = gameMode === 'worldcup' || isWorldCupSeason(currentSeasonNum);
    const weekData = getSemanaCalendario(currentWk, currentSeasonNum);

    const isCareerAliveInC1 = Boolean(!career?.fired && careerClInfo?.alive && !careerClInfo?.champion && !comps['C1']?.showWinner && comps['C1']?.phase !== 'Terminado');
    const isCareerAliveInC3 = Boolean(!career?.fired && careerUelInfo?.alive && !careerUelInfo?.champion && !comps['C3']?.showWinner && comps['C3']?.phase !== 'Terminado');

    const hasChampions = weekData?.fixtures?.some(f => f.competicion === 'CHAMPIONS' && f.esPartido);
    const hasEuropa = weekData?.fixtures?.some(f => f.competicion === 'EUROPA_LEAGUE' && f.esPartido);
    const hasWorldCup = wcAllowedThisSeason && weekData?.fixtures?.some(f => f.competicion === 'MUNDIAL' && f.esPartido);
    const hasLeague = weekData?.fixtures?.some(f => f.competicion === 'LIGA' && f.esPartido);

    const expClMd = getExpectedCupMatchdayForWeek('C1', currentWk);
    const expUelMd = getExpectedCupMatchdayForWeek('C3', currentWk);
    const expWcMd = wcAllowedThisSeason ? getExpectedCupMatchdayForWeek('C2', currentWk) : null;
    const expLeagueMd = getLeagueMatchdayForWeek(currentWk);

    const clComp = comps['C1'];
    const isClGroupsFinished = Boolean(!clComp || clComp.phase !== 'groups' || (clComp.matchday || 0) >= 6);
    const uelComp = comps['C3'];
    const uelPhase = uelComp?.phase || 'Dieciseisavos';
    const isUelReady = uelPhase === 'Dieciseisavos' || isClGroupsFinished;

    const latestExpCl = getLatestExpectedCupMatchdayUpToWeek('C1', currentWk);
    const latestExpUel = getLatestExpectedCupMatchdayUpToWeek('C3', currentWk);
    const latestExpWc = wcAllowedThisSeason ? getLatestExpectedCupMatchdayUpToWeek('C2', currentWk) : 0;

    const userPendingCl = isCareerAliveInC1 && currentWk <= 42 && (
      (hasChampions && ((comps['C1']?.matchday || 0) < (expClMd ?? 99))) ||
      ((comps['C1']?.matchday || 0) < latestExpCl)
    );
    const userPendingUel = isCareerAliveInC3 && isUelReady && currentWk <= 42 && (
      (hasEuropa && ((comps['C3']?.matchday || 0) < (expUelMd ?? 99))) ||
      ((comps['C3']?.matchday || 0) < latestExpUel)
    );
    const userPendingWc = isCareerAliveInC2 && currentWk <= 42 && (
      (hasWorldCup && ((comps['C2']?.matchday || 0) < (expWcMd ?? 99))) ||
      ((comps['C2']?.matchday || 0) < latestExpWc)
    );

    // Si el mánager tiene compromiso europeo/mundialista pero aún falta rival/sorteo por inicializar, usar el flujo dedicado
    if (userPendingCl && (!careerClTeam || !careerClInfo?.rivalTeam)) {
      simulateCareerChampionsMatch();
      return;
    }
    if (userPendingUel && (!careerUelTeam || !careerUelInfo?.rivalTeam)) {
      simulateCareerUelMatch();
      return;
    }
    if (userPendingWc && (!careerWcTeam || !careerWcInfo?.rivalTeam)) {
      simulateCareerWcMatch();
      return;
    }

    const careerMd = (career.div === 2 ? comps[career.compId]?.matchday2 : comps[career.compId]?.matchday) || 0;
    const userPendingLeague = career.compId !== 'C2' && (hasLeague || !weekData) && career?.active && !career?.fired && careerTeam && careerFixture && !careerDivisionFinished && (careerMd < (expLeagueMd ?? (careerMd + 1))) && currentWk >= 3 && currentWk <= 40;

    // Preparación y resolución simultánea de los compromisos del mánager en esta semana
    let leagueMatchFeedback: any = null;
    let clMatchFeedback: any = null;
    let uelMatchFeedback: any = null;
    let wcMatchFeedback: any = null;
    let userClMatchOverride: any = null;
    let userUelMatchOverride: any = null;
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
      competitionType: 'league' | 'champions' | 'europa' | 'worldcup';
    }> = [];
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
      const leagueMoraleMods = resolveCareerMoraleMatchModifiers({
        morale: career.morale,
        tier: career.tier,
        baseDist: baseStats
      });
      if (leagueMoraleMods.crisisDefPenalty > 0) {
        tactic.def = Math.max(1, (tactic.def || 1) - leagueMoraleMods.crisisDefPenalty);
      }
      const mine = { ...careerTeam, att: tactic.att, opp: tactic.opp, def: tactic.def };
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
        competitionType: 'league'
      });
      const gap = rivalStr - ownStr;
      const lowTier = (career.tier || 1) <= 2;
      const bigRival = gap >= 2;
      const bonusPE = lowTier && bigRival ? (res === 'W' ? 3 : res === 'D' ? 2 : 0) : 0;
      const bonusRep = lowTier && bigRival ? (res === 'W' ? 0.5 : res === 'D' ? 0.25 : 0) : 0;
      const matchPe = peForResult(res);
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
      const currentComp = comps[career.compId];
      const currentTeams = currentComp ? (career.div === 2 ? currentComp.teams2 : currentComp.teams) || [] : [];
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
    if (userPendingCl && careerClTeam && careerClInfo?.rivalTeam) {
      const baseClStats = {
        att: Math.max(career.baseDist?.att || 1, careerTeam?.att || careerClTeam.att || 1),
        opp: Math.max(career.baseDist?.opp || 1, careerTeam?.opp || careerClTeam.opp || 1),
        def: Math.max(career.baseDist?.def || 1, careerTeam?.def || careerClTeam.def || 1)
      };
      const clTactic = career.tactic ? { ...career.tactic } : { ...baseClStats };
      const clInjury = isInjuryValidForScope(career.activeInjury, { scope: 'C1', matchKey: clMatchKey }) ? career.activeInjury : null;
      if (clInjury?.attr) {
        clTactic[clInjury.attr] = Math.max(1, (clTactic[clInjury.attr] || baseClStats[clInjury.attr] || 1) - (clInjury.penalty || 1));
      }
      const clMoraleMods = resolveCareerMoraleMatchModifiers({
        morale: career.morale,
        tier: career.tier,
        baseDist: baseClStats
      });
      if (clMoraleMods.crisisDefPenalty > 0) {
        clTactic.def = Math.max(1, (clTactic.def || 1) - clMoraleMods.crisisDefPenalty);
      }
      const myClResolved = { ...careerClTeam, att: clTactic.att, opp: clTactic.opp, def: clTactic.def };
      const clRival = careerClInfo.rivalTeam;
      const isClHome = Boolean(careerClInfo.isHome ?? true);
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
      const clPhaseNow = clComp?.phase || 'groups';
      const isClVuelta = clPhaseNow !== 'groups' && clPhaseNow !== 'Final' && ((clComp?.matchday || 0) % 2 !== 0);
      if (clPhaseNow !== 'groups') {
        const bList = Array.isArray(clComp?.bracket?.[clPhaseNow]) ? clComp.bracket[clPhaseNow] : [clComp?.bracket?.[clPhaseNow]].filter(Boolean);
        const bMatch = bList.find((m: any) => m && (m.hId === careerClTeam.id || m.aId === careerClTeam.id));
        const leg1H = bMatch?.sh || 0;
        const leg1A = bMatch?.sa || 0;
        const isClTie = clPhaseNow === 'Final' ? (clSh === clSa) : isClVuelta ? ((leg1H + clSa) === (leg1A + clSh)) : false;
        if (isClTie) {
          const penRes = simPenaltyShootout(clHTeam?.att || 1, clATeam?.def || 1, clATeam?.att || 1, clHTeam?.def || 1);
          clPenH = penRes.scoreH;
          clPenA = penRes.scoreA;
        }
      }

      const clOutcome = resolveCareerCupMatchOutcome({
        competitionType: 'champions',
        phase: clPhaseNow,
        isHome: isClHome,
        scoreH: clSh,
        scoreA: clSa,
        penalties: clPenH !== null && clPenA !== null ? { scoreH: clPenH, scoreA: clPenA } : null
      });
      const myClGf = clOutcome.myGf;
      const myClGa = clOutcome.myGa;
      const clRes = clOutcome.rewardResult;
      weekMoraleMatchInputs.push({
        result: clRes,
        isHome: isClHome,
        myGf: myClGf,
        myGa: myClGa,
        myStrength: baseClStats.att + baseClStats.opp + baseClStats.def,
        rivalStrength: (clRival?.att || 0) + (clRival?.opp || 0) + (clRival?.def || 0),
        competitionType: 'champions'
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
        matchday: `UCL - ${careerClInfo.phaseLabel || 'Jornada'}`,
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
        phase: careerClInfo.phaseLabel || 'Champions League',
        peGained: clPe,
        repGained: clRep
      };
    }

    // 3. Partido de UEFA Europa League del mánager (si confluye esta semana)
    if (userPendingUel && careerUelTeam && careerUelInfo?.rivalTeam) {
      const baseUelStats = {
        att: Math.max(career.baseDist?.att || 1, careerTeam?.att || careerUelTeam.att || 1),
        opp: Math.max(career.baseDist?.opp || 1, careerTeam?.opp || careerUelTeam.opp || 1),
        def: Math.max(career.baseDist?.def || 1, careerTeam?.def || careerUelTeam.def || 1)
      };
      const uelTactic = career.tactic ? { ...career.tactic } : { ...baseUelStats };
      const uelInjury = isInjuryValidForScope(career.activeInjury, { scope: 'C3', matchKey: uelMatchKey }) ? career.activeInjury : null;
      if (uelInjury?.attr) {
        uelTactic[uelInjury.attr] = Math.max(1, (uelTactic[uelInjury.attr] || baseUelStats[uelInjury.attr] || 1) - (uelInjury.penalty || 1));
      }
      const uelMoraleMods = resolveCareerMoraleMatchModifiers({
        morale: career.morale,
        tier: career.tier,
        baseDist: baseUelStats
      });
      if (uelMoraleMods.crisisDefPenalty > 0) {
        uelTactic.def = Math.max(1, (uelTactic.def || 1) - uelMoraleMods.crisisDefPenalty);
      }
      const myUelResolved = { ...careerUelTeam, att: uelTactic.att, opp: uelTactic.opp, def: uelTactic.def };
      const uelRival = careerUelInfo.rivalTeam;
      const isUelHome = Boolean(careerUelInfo.isHome ?? true);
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
      const uelPhaseNow = uelComp?.phase || 'Dieciseisavos';
      const isUelVuelta = uelPhaseNow !== 'Final' && ((uelComp?.matchday || 0) % 2 !== 0);
      const uelBList = Array.isArray(uelComp?.bracket?.[uelPhaseNow]) ? uelComp.bracket[uelPhaseNow] : [uelComp?.bracket?.[uelPhaseNow]].filter(Boolean);
      const uelBMatch = uelBList.find((m: any) => m && (m.hId === careerUelTeam.id || m.aId === careerUelTeam.id));
      const uelLeg1H = uelBMatch?.sh || 0;
      const uelLeg1A = uelBMatch?.sa || 0;
      const isUelTie = uelPhaseNow === 'Final' ? (uelSh === uelSa) : isUelVuelta ? ((uelLeg1H + uelSa) === (uelLeg1A + uelSh)) : false;
      if (isUelTie) {
        const penRes = simPenaltyShootout(uelHTeam?.att || 1, uelATeam?.def || 1, uelATeam?.att || 1, uelHTeam?.def || 1);
        uelPenH = penRes.scoreH;
        uelPenA = penRes.scoreA;
      }

      const uelOutcome = resolveCareerCupMatchOutcome({
        competitionType: 'europa',
        phase: uelPhaseNow,
        isHome: isUelHome,
        scoreH: uelSh,
        scoreA: uelSa,
        penalties: uelPenH !== null && uelPenA !== null ? { scoreH: uelPenH, scoreA: uelPenA } : null
      });
      const myUelGf = uelOutcome.myGf;
      const myUelGa = uelOutcome.myGa;
      const uelRes = uelOutcome.rewardResult;
      weekMoraleMatchInputs.push({
        result: uelRes,
        isHome: isUelHome,
        myGf: myUelGf,
        myGa: myUelGa,
        myStrength: baseUelStats.att + baseUelStats.opp + baseUelStats.def,
        rivalStrength: (uelRival?.att || 0) + (uelRival?.opp || 0) + (uelRival?.def || 0),
        competitionType: 'europa'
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
        matchday: `UEL - ${uelPhaseLabel(careerUelInfo.phase)}`,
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
        phase: uelPhaseLabel(careerUelInfo.phase),
        peGained: uelPe,
        repGained: uelRep
      };
    }

    // 3b. Partido de Copa del Mundo del mánager (si entrena selección y hay fecha FIFA esta semana)
    if (userPendingWc && careerWcTeam && careerWcInfo?.rivalTeam) {
      const baseWcStats = {
        att: Math.max(career.baseDist?.att || 1, careerTeam?.att || careerWcTeam.att || 1),
        opp: Math.max(career.baseDist?.opp || 1, careerTeam?.opp || careerWcTeam.opp || 1),
        def: Math.max(career.baseDist?.def || 1, careerTeam?.def || careerWcTeam.def || 1)
      };
      const wcTactic = career.tactic ? { ...career.tactic } : { ...baseWcStats };
      const wcInjury = isInjuryValidForScope(career.activeInjury, { scope: 'C2', matchKey: wcMatchKey }) ? career.activeInjury : null;
      if (wcInjury?.attr) {
        wcTactic[wcInjury.attr] = Math.max(1, (wcTactic[wcInjury.attr] || baseWcStats[wcInjury.attr] || 1) - (wcInjury.penalty || 1));
      }
      const wcMoraleMods = resolveCareerMoraleMatchModifiers({
        morale: career.morale,
        tier: career.tier,
        baseDist: baseWcStats
      });
      if (wcMoraleMods.crisisDefPenalty > 0) {
        wcTactic.def = Math.max(1, (wcTactic.def || 1) - wcMoraleMods.crisisDefPenalty);
      }
      const myWcResolved = { ...careerWcTeam, att: wcTactic.att, opp: wcTactic.opp, def: wcTactic.def };
      const wcRival = careerWcInfo.rivalTeam;
      const isWcHome = Boolean(careerWcInfo.isHome ?? true);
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
      const wcPhaseNow = comps['C2']?.phase || 'groups';
      if (wcPhaseNow !== 'groups' && wcSh === wcSa) {
        const penRes = simPenaltyShootout(wcHTeam?.att || 1, wcATeam?.def || 1, wcATeam?.att || 1, wcHTeam?.def || 1);
        wcPenH = penRes.scoreH;
        wcPenA = penRes.scoreA;
      }

      const wcOutcome = resolveCareerCupMatchOutcome({
        competitionType: 'worldcup',
        phase: wcPhaseNow,
        isHome: isWcHome,
        scoreH: wcSh,
        scoreA: wcSa,
        penalties: wcPenH !== null && wcPenA !== null ? { scoreH: wcPenH, scoreA: wcPenA } : null
      });
      const myWcGf = wcOutcome.myGf;
      const myWcGa = wcOutcome.myGa;
      const wcRes = wcOutcome.rewardResult;
      weekMoraleMatchInputs.push({
        result: wcRes,
        isHome: isWcHome,
        myGf: myWcGf,
        myGa: myWcGa,
        myStrength: baseWcStats.att + baseWcStats.opp + baseWcStats.def,
        rivalStrength: (wcRival?.att || 0) + (wcRival?.opp || 0) + (wcRival?.def || 0),
        competitionType: 'worldcup'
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

    let clWinnerToArchive: any = null;
    let uelWinnerToArchive: any = null;
    let wcWinnerToArchive: any = null;
    let finishedClComp: any = null;
    let finishedUelComp: any = null;
    let finishedWcComp: any = null;

    const prevBoardStateForWeek = (career?.active && !career?.fired && careerTeam)
      ? (() => {
          const prevTeamsForWeek = comps[career.compId] ? (career.div === 2 ? comps[career.compId].teams2 : comps[career.compId].teams) || [] : [];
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
            clInfo: careerClInfo,
            uelInfo: careerUelInfo
          });
        })()
      : null;

    const nextCompsSnapshot = (() => {
      let next = { ...comps };

      // 1. Simular jornada de Liga para el resto del mundo
      if (hasLeague || !weekData) {
        const targetMd = expLeagueMd ?? globalMatchday;
        LEAGUE_IDS.forEach(compId => {
          const comp = next[compId];
          if (!comp || comp.type !== 'league') return;
          let upd = { ...comp };
          const runDiv = (teamsKey: string, mdKey: string, histKey: string, winKey: string, isDiv2?: boolean) => {
            let guard = 0;
            const total = divTotalRounds(upd[teamsKey]);
            while ((upd[mdKey] || 0) < targetMd && (upd[mdKey] || 0) < total && guard++ < 60) {
              const prevMd = upd[mdKey] || 0;
              const res = simulateDivisionMatchday(upd[teamsKey], upd[mdKey] || 0, upd[histKey] || [], compId, isDiv2);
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
          if (userPendingLeague && compId === career.compId && managerUpdatedTeams && managerRoundResults) {
            const isTargetDiv2 = career.div === 2;
            const teamsKey = isTargetDiv2 ? 'teams2' : 'teams';
            const mdKey = isTargetDiv2 ? 'matchday2' : 'matchday';
            const histKey = isTargetDiv2 ? 'history2' : 'history';
            const winKey = isTargetDiv2 ? 'showWinner2' : 'showWinner';
            const isFin = careerMd + 1 >= (careerSchedule?.length || 38);

            upd = {
              ...upd,
              [teamsKey]: managerUpdatedTeams,
              [mdKey]: careerMd + 1,
              [histKey]: [{ day: careerMd + 1, results: managerRoundResults }, ...(upd[histKey] || [])],
              [winKey]: isFin ? true : upd[winKey]
            };

            // Simular la otra división de esta liga si correspondía
            if (isTargetDiv2) {
              runDiv('teams', 'matchday', 'history', 'showWinner', false);
            } else {
              runDiv('teams2', 'matchday2', 'history2', 'showWinner2', true);
            }
          } else {
            runDiv('teams', 'matchday', 'history', 'showWinner', false);
            runDiv('teams2', 'matchday2', 'history2', 'showWinner2', true);
          }
          if (leagueSeasonOver(upd)) {
            upd.previousStandings = buildStandingsSnapshot(upd.teams) || upd.previousStandings || null;
            upd.previousStandings2 = buildStandingsSnapshot(upd.teams2) || upd.previousStandings2 || null;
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

        // Sincronizar e inyectar automáticamente los 8 repescados reales de Champions si ya concluyó su fase de grupos
        const isClDone = !c1 || c1.phase !== 'groups' || (c1.matchday || 0) >= 6;
        if (isClDone && c1 && Array.isArray(c1.groups)) {
          if (c3) {
            c3 = syncChampionsRepescadosToUEL(c1, c3);
            next['C3'] = c3;
          }
        }

        const canSimulateUelPhase = !c3 || c3.phase === 'Dieciseisavos' || isClDone;
        if (c3 && c3.teams && c3.teams.length > 0 && !isCupTournamentFinished(c3) && canSimulateUelPhase && latestExpUel > 0 && (c3.matchday || 0) < latestExpUel) {
          let guard = 0;
          let uelOverride = userUelMatchOverride;
          while ((c3.matchday || 0) < latestExpUel && !isCupTournamentFinished(c3) && guard++ < 20) {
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
            if (career?.active && career.compId === 'C2' && !userPendingWc && c2.phase === 'Final' && careerWcTeam) {
              const fList = Array.isArray(c2.bracket?.Final) ? c2.bracket.Final : [c2.bracket?.Final].filter(Boolean);
              if (fList.some((m: any) => m && (m.hId === careerWcTeam.id || m.aId === careerWcTeam.id))) break;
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

      // 3. Si alcanzamos o superamos la semana 42 (Cierre de Temporada), resolver cualquier liga o copa que quede pendiente al 100%
      if (currentWk >= 42) {
        LEAGUE_IDS.forEach(id => {
          let c = next[id];
          if (!c) return;
          if (!leagueSeasonOver(c)) {
            const finishDiv = (teams: any[], currentMd: number, hist: any[], isDiv2?: boolean) => {
              const schedule = generateLeagueSchedule(teams);
              const total = schedule.length;
              if (currentMd >= total) return { teams, nextMd: currentMd, history: hist };
              const tMap = new Map(teams.map((t: any) => [t.id, { ...t }]));
              const newHist = [...hist];
              for (let md = currentMd; md < total; md++) {
                const round = schedule[md] || [];
                const results = round.map((m: any) => {
                  const h = tMap.get(m.homeId) || teams.find((t: any) => t.id === m.homeId);
                  const a = tMap.get(m.awayId) || teams.find((t: any) => t.id === m.awayId);
                  const { sh, sa } = simMatchGoals(h?.opp, h?.att, a?.def, a?.opp, a?.att, h?.def);
                  return { hId: m.homeId, aId: m.awayId, sh, sa };
                });
                results.forEach((res: any) => {
                  const hTeam = tMap.get(res.hId);
                  const aTeam = tMap.get(res.aId);
                  if (hTeam && aTeam) {
                    const wH = res.sh > res.sa ? 1 : 0;
                    const dH = res.sh === res.sa ? 1 : 0;
                    const lH = res.sh < res.sa ? 1 : 0;
                    hTeam.p = (hTeam.p || 0) + 1;
                    hTeam.w = (hTeam.w || 0) + wH;
                    hTeam.d = (hTeam.d || 0) + dH;
                    hTeam.l = (hTeam.l || 0) + lH;
                    hTeam.gf = (hTeam.gf || 0) + res.sh;
                    hTeam.ga = (hTeam.ga || 0) + res.sa;
                    hTeam.pts = (hTeam.pts || 0) + (wH * 3 + dH);

                    const wA = res.sa > res.sh ? 1 : 0;
                    const dA = res.sh === res.sa ? 1 : 0;
                    const lA = res.sa < res.sh ? 1 : 0;
                    aTeam.p = (aTeam.p || 0) + 1;
                    aTeam.w = (aTeam.w || 0) + wA;
                    aTeam.d = (aTeam.d || 0) + dA;
                    aTeam.l = (aTeam.l || 0) + lA;
                    aTeam.gf = (aTeam.gf || 0) + res.sa;
                    aTeam.ga = (aTeam.ga || 0) + res.sh;
                    aTeam.pts = (aTeam.pts || 0) + (wA * 3 + dA);
                  }
                });
                newHist.unshift({ day: md + 1, results });
              }
              return {
                teams: teams.map((t: any) => tMap.get(t.id) || t),
                nextMd: total,
                history: newHist.slice(0, 38)
              };
            };

            const r1 = finishDiv(c.teams || [], c.matchday || 0, c.history || [], false);
            const r2 = finishDiv(c.teams2 || [], c.matchday2 || 0, c.history2 || [], true);
            c = {
              ...c,
              teams: r1.teams,
              matchday: r1.nextMd,
              history: r1.history,
              showWinner: true,
              teams2: r2.teams,
              matchday2: r2.nextMd,
              history2: r2.history,
              showWinner2: true,
              previousStandings: buildStandingsSnapshot(r1.teams) || c.previousStandings || null,
              previousStandings2: buildStandingsSnapshot(r2.teams) || c.previousStandings2 || null
            };
            next[id] = c;
          }
        });

        // Asegurar conclusión de Champions si no ha finalizado
        let c1 = next['C1'];
        if (!c1 || !c1.teams || c1.teams.length === 0) {
          const autoData = getAutoFillData('C1', next);
          if (autoData) c1 = { ...next['C1'], ...autoData, id: 'C1', name: 'Champions League', type: 'cup' };
        }
        if (c1 && c1.teams && c1.teams.length > 0 && !c1.showWinner && c1.phase !== 'Terminado') {
          const finishedC1 = simulateEntireCupToFinish(c1, 'C1');
          if (finishedC1.showWinner || finishedC1.phase === 'Terminado') {
            const resolvedClWinner = resolveCupFinalWinnerTeam(finishedC1);
            if (resolvedClWinner) {
              clWinnerToArchive = resolvedClWinner;
              finishedClComp = finishedC1;
            }
          }
          next['C1'] = finishedC1;
        }

        // Asegurar conclusión de Europa League si no ha finalizado
        let c3 = next['C3'];
        if (!c3 || !c3.teams || c3.teams.length === 0) {
          const autoData = getAutoFillData('C3', next);
          if (autoData) c3 = { ...next['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' };
        }
        if (next['C1'] && Array.isArray(next['C1'].groups) && c3) {
          c3 = syncChampionsRepescadosToUEL(next['C1'], c3);
        }
        if (c3 && c3.teams && c3.teams.length > 0 && !c3.showWinner && c3.phase !== 'Terminado') {
          const finishedC3 = simulateEntireCupToFinish(c3, 'C3', next['C1']);
          if (finishedC3.showWinner || finishedC3.phase === 'Terminado') {
            const resolvedUelWinner = resolveCupFinalWinnerTeam(finishedC3);
            if (resolvedUelWinner) {
              uelWinnerToArchive = resolvedUelWinner;
              finishedUelComp = finishedC3;
            }
          }
          next['C3'] = finishedC3;
        }

        // Asegurar conclusión de Copa del Mundo (C2) sólo si fue inicializada y quedó activa
        const c2 = next['C2'];
        const isUserWaitingWcFinal = Boolean(
          career?.active &&
          career.compId === 'C2' &&
          careerWcTeam &&
          c2?.phase === 'Final' &&
          (Array.isArray(c2.bracket?.Final) ? c2.bracket.Final : [c2.bracket?.Final].filter(Boolean))
            .some((m: any) => m && (m.hId === careerWcTeam.id || m.aId === careerWcTeam.id))
        );
        if (c2 && c2.teams && c2.teams.length > 0 && !isCupTournamentFinished(c2) && !isUserWaitingWcFinal) {
          const finishedC2 = simulateEntireCupToFinish(c2, 'C2');
          if (isCupTournamentFinished(finishedC2)) {
            const resolvedWcWinner = resolveCupFinalWinnerTeam(finishedC2);
            if (resolvedWcWinner) {
              wcWinnerToArchive = resolvedWcWinner;
              finishedWcComp = finishedC2;
            }
          }
          next['C2'] = finishedC2;
        }
      }

      return next;
    })();
    setComps(nextCompsSnapshot);

    // Aplicar al mánager las recompensas, estadísticas, postulaciones y ofertas de la semana
    if (matchesCount > 0) {
      const newRepForCheck = clampRep((career.reputation || 10) + totalSimRep);
      const nextSeasonLogForCheck = [...newLogs, ...(career.seasonLog || [])].slice(0, 60);
      const leagueTeamsForCheck = managerUpdatedTeams || (nextCompsSnapshot[career.compId] ? (career.div === 2 ? nextCompsSnapshot[career.compId].teams2 : nextCompsSnapshot[career.compId].teams) || [] : []);
      const playedForCheck = leagueTeamsForCheck.find((t: any) => t.id === career.teamId)?.p ?? (careerMd + 1);
      const totalRoundsForCheck = Math.max(0, ((leagueTeamsForCheck.length || 20) - 1) * 2);
      const leagueNamesForCheck = Object.fromEntries(LEAGUE_IDS.map(id => [id, nextCompsSnapshot[id]?.name]));
      const postWeekClInfo = resolveCupSummaryForTeam(nextCompsSnapshot['C1'], careerTeam?.name, 'C1') || careerClInfo;
      const postWeekUelInfo = resolveCupSummaryForTeam(nextCompsSnapshot['C3'], careerTeam?.name, 'C3') || careerUelInfo;

      const computeWeekMorale = (startingMorale: unknown, tierValue: number) => {
        let runningMorale = typeof startingMorale === 'number' ? startingMorale : MORALE_DEFAULT;
        let totalDelta = 0;
        let lastReason = '';
        for (const item of weekMoraleMatchInputs) {
          const upd = computePostMatchMoraleUpdate({
            currentMorale: runningMorale,
            tier: tierValue,
            ...item
          });
          totalDelta += upd.delta;
          runningMorale = upd.nextMorale;
          lastReason = upd.reason;
        }
        return { nextMorale: runningMorale, delta: totalDelta, reason: lastReason };
      };
      const weekMoralePreview = computeWeekMorale(career.morale ?? MORALE_DEFAULT, career.tier || 1);

      const midSeasonDismissal = (userPendingLeague && managerUpdatedTeams && leagueMatchFeedback && !career.fired)
        ? evaluateMidSeasonDismissal({
            career: { ...career, pe: Math.max(0, (career.pe || 0) + totalSimPe), morale: weekMoralePreview.nextMorale },
            teams: leagueTeamsForCheck,
            position: leagueMatchFeedback.posAfter,
            reputation: newRepForCheck,
            seasonLog: nextSeasonLogForCheck,
            played: playedForCheck,
            totalRounds: totalRoundsForCheck,
            season: seasonState.season || 1,
            comps: nextCompsSnapshot,
            leagueNames: leagueNamesForCheck,
            clInfo: postWeekClInfo,
            uelInfo: postWeekUelInfo,
            clQualified: Boolean(postWeekClInfo && !postWeekClInfo.notQualified),
            uelQualified: Boolean(postWeekUelInfo && !postWeekUelInfo.notQualified),
            previousBoardConfidenceScore: prevBoardStateForWeek?.boardConfidence?.score
          })
        : { shouldFire: false };

      if (midSeasonDismissal?.shouldFire && (career.originalTeamStats || careerTeam)) {
        setComps(prev => restoreClubOriginalStatsInComps(prev, career.originalTeamStats, careerTeam?.name));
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
        const currentTeams = managerUpdatedTeams || (currentComp ? (c.div === 2 ? currentComp.teams2 : currentComp.teams) || [] : []);
        const expPos = expectedPosition(currentTeams, c.teamId);
        const tgtPos = (c.tier || 1) >= 4 ? 1 : (c.tier || 1) === 3 ? 4 : (c.div === 2 ? 3 : 10);
        const newRep = clampRep((c.reputation || 10) + totalSimRep);

        const resolvedAppState = resolveCareerApplicationAndOffers(c, {
          currentTeams,
          currentPosition: leagueMatchFeedback?.posAfter,
          reputationOverride: newRep,
          matchdayLabel: careerMd + 1,
          season: seasonState.season || 1,
          wcComp: nextCompsSnapshot['C2'] || comps['C2']
        });

        const freshWeekMorale = computeWeekMorale(c.morale ?? MORALE_DEFAULT, c.tier || 1);
        const isSimultaneous = Boolean(leagueMatchFeedback && (clMatchFeedback || uelMatchFeedback || wcMatchFeedback));
        const simFeedback = {
          isSimultaneous,
          matchday: currentWk,
          headline: isSimultaneous ? `Resultados Simultáneos · Semana ${currentWk}` : undefined,
          leagueMatch: leagueMatchFeedback || undefined,
          clMatch: clMatchFeedback || undefined,
          uelMatch: uelMatchFeedback || undefined,
          wcMatch: wcMatchFeedback || undefined,
          isChampions: !leagueMatchFeedback && Boolean(clMatchFeedback),
          isEuropaLeague: !leagueMatchFeedback && Boolean(uelMatchFeedback),
          isWorldCup: !leagueMatchFeedback && !clMatchFeedback && !uelMatchFeedback && Boolean(wcMatchFeedback),
          phaseLabel: clMatchFeedback?.phase || uelMatchFeedback?.phase || wcMatchFeedback?.phase,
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
          rivalName: leagueMatchFeedback ? leagueMatchFeedback.rivalName : (clMatchFeedback ? clMatchFeedback.rivalName : (uelMatchFeedback ? uelMatchFeedback.rivalName : wcMatchFeedback?.rivalName)),
          myGf: leagueMatchFeedback ? leagueMatchFeedback.myGf : (clMatchFeedback ? clMatchFeedback.myGf : (uelMatchFeedback ? uelMatchFeedback.myGf : wcMatchFeedback?.myGf)),
          myGa: leagueMatchFeedback ? leagueMatchFeedback.myGa : (clMatchFeedback ? clMatchFeedback.myGa : (uelMatchFeedback ? uelMatchFeedback.myGa : wcMatchFeedback?.myGa)),
          result: leagueMatchFeedback ? leagueMatchFeedback.result : (clMatchFeedback ? clMatchFeedback.result : (uelMatchFeedback ? uelMatchFeedback.result : wcMatchFeedback?.result)),
          summary: isSimultaneous
            ? `Semana ${currentWk} resuelta simultáneamente: ${leagueMatchFeedback ? 'Liga Regular (' + (leagueMatchFeedback.result === 'W' ? 'Victoria' : leagueMatchFeedback.result === 'D' ? 'Empate' : 'Derrota') + ')' : ''} ${clMatchFeedback ? '+ Champions League (' + (clMatchFeedback.result === 'W' ? 'Victoria' : clMatchFeedback.result === 'D' ? 'Empate' : 'Derrota') + ')' : ''} ${uelMatchFeedback ? '+ Europa League (' + (uelMatchFeedback.result === 'W' ? 'Victoria' : leagueMatchFeedback.result === 'D' ? 'Empate' : 'Derrota') + ')' : ''}.`
            : leagueMatchFeedback
            ? `Jornada de Liga ${careerMd + 1} resuelta: ${leagueMatchFeedback.result === 'W' ? 'Victoria' : leagueMatchFeedback.result === 'D' ? 'Empate' : 'Derrota'} ${leagueMatchFeedback.myGf}-${leagueMatchFeedback.myGa} ante ${leagueMatchFeedback.rivalName}.`
            : clMatchFeedback
            ? `Champions League (${clMatchFeedback.phase}): ${clMatchFeedback.result === 'W' ? 'Victoria' : clMatchFeedback.result === 'D' ? 'Empate' : 'Derrota'} ${clMatchFeedback.myGf}-${clMatchFeedback.myGa} ante ${clMatchFeedback.rivalName}.`
            : uelMatchFeedback
            ? `Europa League (${uelMatchFeedback.phase}): ${uelMatchFeedback.result === 'W' ? 'Victoria' : uelMatchFeedback.result === 'D' ? 'Empate' : 'Derrota'} ${uelMatchFeedback.myGf}-${uelMatchFeedback.myGa} ante ${uelMatchFeedback.rivalName}.`
            : wcMatchFeedback
            ? `Copa del Mundo (${wcMatchFeedback.phase}): ${wcMatchFeedback.result === 'W' ? 'Victoria' : wcMatchFeedback.result === 'D' ? 'Empate' : 'Derrota'} ${wcMatchFeedback.myGf}-${wcMatchFeedback.myGa} ante ${wcMatchFeedback.rivalName}.`
            : `Semana ${currentWk} simulada con éxito.`
        };

        const isFiredNow = Boolean(midSeasonDismissal?.shouldFire);

        return {
          ...c,
          pe: isFiredNow ? 0 : Math.max(0, (c.pe || 0) + totalSimPe),
          reputation: isFiredNow ? midSeasonDismissal.repAfter : newRep,
          fired: isFiredNow ? true : c.fired,
          dismissalBoardConfidence: isFiredNow
            ? (midSeasonDismissal.dismissalModal?.boardConfidenceScore ?? midSeasonDismissal.boardConfidence?.score ?? null)
            : (c.dismissalBoardConfidence ?? null),
          badStreak: isFiredNow ? (c.badStreak || 0) + 1 : c.badStreak,
          medicalImmunityWeeks: Math.max(0, (c.medicalImmunityWeeks || 0) - 1),
          activeInjury: (() => {
            let nextInj = c.activeInjury;
            if (userPendingLeague) nextInj = clearActiveInjuryForScope(nextInj, 'league');
            if (userPendingCl) nextInj = clearActiveInjuryForScope(nextInj, 'C1');
            if (userPendingUel) nextInj = clearActiveInjuryForScope(nextInj, 'C3');
            if (userPendingWc) nextInj = clearActiveInjuryForScope(nextInj, 'C2');
            return shouldKeepActiveInjury(nextInj, {
              leagueMatchKey,
              clMatchKey,
              uelMatchKey,
              wcMatchKey,
              careerMd
            }) ? nextInj : null;
          })(),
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
            if (userPendingWc && wcMatchKey) {
              nextTrained = markTrainedForMatchKey({ ...c, ...nextTrained }, wcMatchKey, careerMd);
            }
            return nextTrained;
          })(),
          baseDist: c.baseDist || (careerTeam ? { att: careerTeam.att, opp: careerTeam.opp, def: careerTeam.def } : c.baseDist),
          tactic: c.baseDist || c.tactic,
          morale: isFiredNow ? MORALE_DEFAULT : freshWeekMorale.nextMorale,
          moraleTalkCooldown: isFiredNow ? 0 : Math.max(0, (c.moraleTalkCooldown || 0) - matchesCount),
          lastMoraleEvent: isFiredNow
            ? null
            : {
                delta: freshWeekMorale.delta,
                reason: freshWeekMorale.reason,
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
          lastSimulationFeedback: simFeedback,
          seasonLog: nextSeasonLogForCheck
        };
      });
    } else if (career?.active) {
      setCareer(c => {
        if (!c.active) return c;
        const currentComp = nextCompsSnapshot[c.compId] || comps[c.compId];
        const currentTeams = currentComp ? (c.div === 2 ? currentComp.teams2 : currentComp.teams) || [] : [];
        const hasPendingAppsOrOffers = Boolean(c.activeApplication || (c.offers && c.offers.length > 0));
        const resolvedAppState = hasPendingAppsOrOffers
          ? resolveCareerApplicationAndOffers(c, {
              currentTeams,
              matchdayLabel: careerMd,
              season: seasonState.season || 1,
              wcComp: nextCompsSnapshot['C2'] || comps['C2']
            })
          : null;
        const completed = [...(c.completedOfficeWeeks || [])];
        if (!completed.includes(currentWk)) {
          completed.push(currentWk);
        }
        return {
          ...c,
          medicalImmunityWeeks: Math.max(0, (c.medicalImmunityWeeks || 0) - 1),
          completedOfficeWeeks: completed,
          ...(resolvedAppState ? {
            activeApplication: resolvedAppState.activeApplication,
            offers: resolvedAppState.offers,
            applicationHistory: resolvedAppState.applicationHistory,
            pendingAppResolutionModal: resolvedAppState.appResolutionModal || c.pendingAppResolutionModal
          } : {})
        };
      });
    }

    if (clWinnerToArchive && finishedClComp) {
      archiveCompetition('C1', 1, clWinnerToArchive, finishedClComp, true);
    }
    if (uelWinnerToArchive && finishedUelComp) {
      archiveCompetition('C3', 1, uelWinnerToArchive, finishedUelComp, true);
    }
    if (wcWinnerToArchive && finishedWcComp) {
      archiveCompetition('C2', 1, wcWinnerToArchive, finishedWcComp, true);
    }

    const postC2 = nextCompsSnapshot['C2'];
    const waitingUserWcFinalAfterWeek = Boolean(
      career?.active &&
      career.compId === 'C2' &&
      careerWcTeam &&
      !isCupTournamentFinished(postC2) &&
      postC2?.phase === 'Final' &&
      (Array.isArray(postC2.bracket?.Final) ? postC2.bracket.Final : [postC2.bracket?.Final].filter(Boolean))
        .some((m: any) => m && (m.hId === careerWcTeam.id || m.aId === careerWcTeam.id))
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
    const isCareerAliveInC1 = Boolean(career?.active && !career?.fired && careerClInfo?.alive && !careerClInfo?.champion && !comps['C1']?.showWinner && comps['C1']?.phase !== 'Terminado');
    const isCareerAliveInC3 = Boolean(career?.active && !career?.fired && careerUelInfo?.alive && !careerUelInfo?.champion && !comps['C3']?.showWinner && comps['C3']?.phase !== 'Terminado');
    const hasWcActive = Boolean(wcAllowedThisSeason && comps?.['C2']?.teams?.length && !comps['C2']?.inactiveForSeason && !comps['C2']?.showWinner && comps['C2']?.phase !== 'Terminado');

    const targetWk = findNextPlayableWeek(currentWk, {
      careerActive: Boolean(career?.active && !career?.fired),
      careerDivisionFinished: Boolean(careerDivisionFinished),
      careerPlaysCl: isCareerAliveInC1,
      careerPlaysUel: isCareerAliveInC3,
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
            const currentTeams = currentComp ? (c.div === 2 ? currentComp.teams2 : currentComp.teams) || [] : [];
            const completed = [...(c.completedOfficeWeeks || [])];
            for (let wk = currentWk; wk < targetWk; wk++) {
              if (!completed.includes(wk)) completed.push(wk);
              const resolved = resolveCareerApplicationAndOffers(nextState, {
                currentTeams,
                matchdayLabel: careerMd,
                season: currentSeasonNum,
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
            return {
              ...nextState,
              medicalImmunityWeeks: Math.max(0, (nextState.medicalImmunityWeeks || 0) - skippedWeeks),
              completedOfficeWeeks: completed
            };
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
      !hasWcActive &&
      currentWk < 43
    ) {
      // El club ya terminó toda competición doméstica y europea esta temporada:
      // cerramos el resto de torneos del curso para evitar semanas vacías y habilitar la Temporada N+1.
      let clWinnerToArchive: any = null;
      let finishedClComp: any = null;
      let uelWinnerToArchive: any = null;
      let finishedUelComp: any = null;
      let wcWinnerToArchive: any = null;
      let finishedWcComp: any = null;

      setComps(prev => {
        const next = { ...prev };
        LEAGUE_IDS.forEach(id => {
          const comp = next[id];
          if (!comp || comp.type !== 'league') return;
          if (!leagueSeasonOver(comp)) {
            let upd = { ...comp };
            const finishDiv = (teamsKey: string, mdKey: string, histKey: string, winKey: string, isDiv2?: boolean) => {
              let guard = 0;
              const total = divTotalRounds(upd[teamsKey]);
              while ((upd[mdKey] || 0) < total && guard++ < 80) {
                const prevMd = upd[mdKey] || 0;
                const res = simulateDivisionMatchday(upd[teamsKey], upd[mdKey] || 0, upd[histKey] || [], id, isDiv2);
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
            finishDiv('teams', 'matchday', 'history', 'showWinner', false);
            finishDiv('teams2', 'matchday2', 'history2', 'showWinner2', true);
            upd.previousStandings = buildStandingsSnapshot(upd.teams) || upd.previousStandings || null;
            upd.previousStandings2 = buildStandingsSnapshot(upd.teams2) || upd.previousStandings2 || null;
            next[id] = upd;
          }
        });

        let c1 = next['C1'];
        if (!c1 || !c1.teams || c1.teams.length === 0) {
          const autoData = getAutoFillData('C1', next);
          if (autoData) c1 = { ...next['C1'], ...autoData, id: 'C1', name: 'Champions League', type: 'cup' };
        }
        if (c1 && c1.teams && c1.teams.length > 0 && !c1.showWinner && c1.phase !== 'Terminado') {
          const finishedC1 = simulateEntireCupToFinish(c1, 'C1');
          const resolvedClWinner = resolveCupFinalWinnerTeam(finishedC1);
          if (resolvedClWinner) {
            clWinnerToArchive = resolvedClWinner;
            finishedClComp = finishedC1;
          }
          next['C1'] = finishedC1;
        }

        let c3 = next['C3'];
        if (!c3 || !c3.teams || c3.teams.length === 0) {
          const autoData = getAutoFillData('C3', next);
          if (autoData) c3 = { ...next['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' };
        }
        if (next['C1'] && Array.isArray(next['C1'].groups) && c3) {
          c3 = syncChampionsRepescadosToUEL(next['C1'], c3);
        }
        if (c3 && c3.teams && c3.teams.length > 0 && !c3.showWinner && c3.phase !== 'Terminado') {
          const finishedC3 = simulateEntireCupToFinish(c3, 'C3', next['C1']);
          const resolvedUelWinner = resolveCupFinalWinnerTeam(finishedC3);
          if (resolvedUelWinner) {
            uelWinnerToArchive = resolvedUelWinner;
            finishedUelComp = finishedC3;
          }
          next['C3'] = finishedC3;
        }

        const c2 = next['C2'];
        if (wcAllowedThisSeason && c2 && c2.teams && c2.teams.length > 0 && !c2.inactiveForSeason && !isCupTournamentFinished(c2)) {
          const finishedC2 = simulateEntireCupToFinish(c2, 'C2');
          const resolvedWcWinner = resolveCupFinalWinnerTeam(finishedC2);
          if (resolvedWcWinner) {
            wcWinnerToArchive = resolvedWcWinner;
            finishedWcComp = finishedC2;
          }
          next['C2'] = finishedC2;
        }
        return next;
      });

      if (clWinnerToArchive && finishedClComp) {
        archiveCompetition('C1', 1, clWinnerToArchive, finishedClComp, true);
      }
      if (uelWinnerToArchive && finishedUelComp) {
        archiveCompetition('C3', 1, uelWinnerToArchive, finishedUelComp, true);
      }
      if (wcWinnerToArchive && finishedWcComp) {
        archiveCompetition('C2', 1, wcWinnerToArchive, finishedWcComp, true);
      }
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

  const simulateAllPendingLeagues = simulateSeasonWeek;

  // Simula sincronizadamente las ligas europeas pendientes y las copas sin usuario vivo hasta el hito correspondiente
  // (deteniéndose si el club del usuario tiene ronda europea previa, o llegando a Sem. 41 lista para la Gran Final UCL)
  const simulateAllRemainingLeagues = () => {
    const currentWk = seasonState.currentWeek || 1;
    const careerAliveC1 = Boolean(career?.active && careerClInfo?.alive && !careerClInfo?.champion && !isCupTournamentFinished(comps['C1']));
    const careerAliveC3 = Boolean(career?.active && careerUelInfo?.alive && !careerUelInfo?.champion && !isCupTournamentFinished(comps['C3']));
    const careerAliveC2 = Boolean(career?.active && career.compId === 'C2' && careerWcInfo?.alive && !careerWcInfo?.champion && !isCupTournamentFinished(comps['C2']));

    const plan = computePostRemainingLeaguesPlan({
      currentWeek: currentWk,
      comps,
      careerActive: Boolean(career?.active),
      careerPlaysCl: careerAliveC1,
      careerPlaysUel: careerAliveC3,
      careerPlaysWc: careerAliveC2
    });

    let clWinnerToArchive: any = null;
    let finishedClComp: any = null;
    let uelWinnerToArchive: any = null;
    let finishedUelComp: any = null;
    let wcWinnerToArchive: any = null;
    let finishedWcComp: any = null;

    setComps(prev => {
      const next = { ...prev };
      let changed = false;
      LEAGUE_IDS.forEach(compId => {
        const comp = next[compId];
        if (!comp || comp.type !== 'league') return;
        let upd = { ...comp };
        let touched = false;
        const runDivToTarget = (teamsKey: string, mdKey: string, histKey: string, winKey: string, isDiv2?: boolean) => {
          let guard = 0;
          const total = divTotalRounds(upd[teamsKey]);
          const capMd = Math.min(total, plan.targetLeagueMatchday);
          while ((upd[mdKey] || 0) < capMd && guard++ < 80) {
            const prevMd = upd[mdKey] || 0;
            const res = simulateDivisionMatchday(upd[teamsKey], upd[mdKey] || 0, upd[histKey] || [], compId, isDiv2);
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
        runDivToTarget('teams', 'matchday', 'history', 'showWinner', false);
        runDivToTarget('teams2', 'matchday2', 'history2', 'showWinner2', true);
        if (touched) {
          if (leagueSeasonOver(upd)) {
            upd.previousStandings = buildStandingsSnapshot(upd.teams) || upd.previousStandings || null;
            upd.previousStandings2 = buildStandingsSnapshot(upd.teams2) || upd.previousStandings2 || null;
          }
          next[compId] = upd;
          changed = true;
        }
      });

      const currentSeasonNum = seasonState.season || 1;
      const wcAllowedThisSeason = gameMode === 'worldcup' || isWorldCupSeason(currentSeasonNum);
      const ceilingExpCl = getLatestExpectedCupMatchdayUpToWeek('C1', plan.targetCupWeekCeiling);
      const ceilingExpUel = getLatestExpectedCupMatchdayUpToWeek('C3', plan.targetCupWeekCeiling);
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
      if (isClDone && c1 && Array.isArray(c1.groups) && c3) {
        c3 = syncChampionsRepescadosToUEL(c1, c3);
        next['C3'] = c3;
        changed = true;
      }
      const canSimUel = !c3 || c3.phase === 'Dieciseisavos' || isClDone;
      if (!careerAliveC3 && canSimUel && c3 && c3.teams && c3.teams.length > 0 && !isCupTournamentFinished(c3) && (c3.matchday || 0) < ceilingExpUel) {
        let guard = 0;
        while ((c3.matchday || 0) < ceilingExpUel && !isCupTournamentFinished(c3) && guard++ < 20) {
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

      return changed ? next : prev;
    });

    if (clWinnerToArchive && finishedClComp) {
      archiveCompetition('C1', 1, clWinnerToArchive, finishedClComp, true);
    }
    if (uelWinnerToArchive && finishedUelComp) {
      archiveCompetition('C3', 1, uelWinnerToArchive, finishedUelComp, true);
    }
    if (wcWinnerToArchive && finishedWcComp) {
      archiveCompetition('C2', 1, wcWinnerToArchive, finishedWcComp, true);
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
    if (clComp.phase === 'groups') return true;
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
    const phase = summary?.phase || clComp?.phase || 'groups';
    const phaseLabel = summary?.phaseLabel || clPhaseLabel(phase);
    const runnerUp = summary?.runnerUp ?? Boolean(eliminated && phase === 'Final');
    const group = clComp?.groups?.find(g => g.teamIds?.includes(careerClTeam.id));
    const clMatchInfo = (() => {
      if (!clComp || !alive || clComp.phase === 'Terminado') return { rival: null, isHome: undefined as boolean | undefined };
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
    const phase = uelComp.phase || 'Dieciseisavos';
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
        phase: summary?.phase || uelComp?.phase || 'Dieciseisavos',
        phaseLabel: summary?.phaseLabel || uelPhaseLabel(uelComp?.phase || 'Dieciseisavos'),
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
    const phase = summary?.phase || uelComp?.phase || 'Dieciseisavos';
    const phaseLabel = summary?.phaseLabel || uelPhaseLabel(phase);
    const runnerUp = summary?.runnerUp ?? Boolean(eliminated && phase === 'Final');
    const uelMatchInfo = (() => {
      if (!uelComp || !alive || uelComp.phase === 'Terminado') return { rival: null, isHome: undefined as boolean | undefined };
      const globalPhase = uelComp.phase || 'Dieciseisavos';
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
    !career?.fired &&
    career.compId === 'C2' &&
    careerWcInfo?.alive &&
    !careerWcInfo?.champion &&
    !isCupTournamentFinished(comps['C2'])
  );

  // Guardián reactivo: garantiza sincronización absoluta de competiciones europeas (C1, C3) y Copa del Mundo (C2)
  // con el equipo que el mánager entrena en todo momento
  useEffect(() => {
    if (!career.active || !careerTeam?.name) return;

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

      return modified ? next : prev;
    });

    const inC1 = Boolean(comps['C1']?.teams?.some((t: any) => t.name === careerTeam.name));
    const inC3 = Boolean(comps['C3']?.teams?.some((t: any) => t.name === careerTeam.name));
    if (career.clQualified !== inC1 || career.uelQualified !== inC3) {
      setCareer(c => ({
        ...c,
        clQualified: inC1,
        uelQualified: inC3
      }));
    }
  }, [career.active, careerTeam?.name, comps['C1']?.teams, comps['C2']?.teams, comps['C3']?.teams]);

  // Inicializa o sortea la Champions League sin alterar ni terminar las ligas en juego.
  // En Modo Carrera el sorteo es automático y no manipulable si ya existen grupos definidos.
  const initOrDrawChampions = (forceDraw = false) => {
    const seasonNow = seasonState.season || 1;
    setComps(prev => {
      const next = { ...prev };
      let c1 = next['C1'];
      const hasExistingDraw = Boolean(c1?.teams?.length && c1?.groups?.length);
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
          phase: 'groups',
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
    if (wk >= 2 && (!c1?.teams?.length || !c1?.groups?.length)) {
      initOrDrawChampions(false);
    } else if (wk >= 20 && c1?.groups?.length && (c1?.matchday || 0) >= 6 && !c1?.bracket?.Octavos?.length && c1?.phase !== 'Terminado') {
      performChampionsKnockoutDraw();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [career.active, seasonState.currentWeek, comps['C1']?.teams?.length, comps['C1']?.groups?.length, comps['C1']?.matchday, comps['C1']?.bracket?.Octavos?.length, comps['C1']?.phase]);

  // Simula hasta el final (100% de jornadas) todas las ligas europeas pendientes,
  // únicamente cuando la temporada regular concluye o se solicita explícitamente el cierre de ligas
  const finishAllLeaguesAndOpenChampions = () => {
    const seasonNow = seasonState.season || 1;
    setComps(prev => {
      const next = { ...prev };
      LEAGUE_IDS.forEach(compId => {
        const comp = prev[compId];
        if (!comp || comp.type !== 'league') return;
        let upd = { ...comp };
        const runDivToFinish = (teamsKey: string, mdKey: string, histKey: string, winKey: string, isDiv2?: boolean) => {
          let guard = 0;
          const total = divTotalRounds(upd[teamsKey]);
          while ((upd[mdKey] || 0) < total && guard++ < 80) {
            const res = simulateDivisionMatchday(upd[teamsKey], upd[mdKey] || 0, upd[histKey] || [], compId, isDiv2);
            if (!res) break;
            upd = {
              ...upd,
              [teamsKey]: res.updatedTeams,
              [mdKey]: res.nextMatchday,
              [histKey]: res.newHistory,
              [winKey]: res.isFinished ? true : upd[winKey]
            };
          }
        };
        runDivToFinish('teams', 'matchday', 'history', 'showWinner', false);
        runDivToFinish('teams2', 'matchday2', 'history2', 'showWinner2', true);

        if (leagueSeasonOver(upd)) {
          upd.previousStandings = buildStandingsSnapshot(upd.teams) || upd.previousStandings || null;
          upd.previousStandings2 = buildStandingsSnapshot(upd.teams2) || upd.previousStandings2 || null;
        }
        next[compId] = upd;
      });

      const seasonTitles = [];
      LEAGUE_IDS.forEach(id => {
        const c = next[id];
        if (!c) return;
        const r1 = buildSeasonRecord(c.teams, seasonNow);
        const r2 = buildSeasonRecord(c.teams2, seasonNow);
        if (r1) seasonTitles.push({ compId: id, compName: c.name, type: 'league', div: 1, winner: r1.champion, season: seasonNow });
        if (r2) seasonTitles.push({ compId: id, compName: c.name, type: 'league', div: 2, winner: r2.champion, season: seasonNow });
      });
      registerTitles(seasonTitles);

      LEAGUE_IDS.forEach(id => {
        const c = next[id];
        if (!c) return;
        const withHistory = registerSeasonSummary(c, seasonNow);
        next[id] = {
          ...withHistory,
          previousStandings: buildStandingsSnapshot(c.teams) || c.previousStandings || null,
          previousStandings2: buildStandingsSnapshot(c.teams2) || c.previousStandings2 || null
        };
      });

      // ¿El club del modo carrera se clasificó? (1ª División, top 4 o top 8 en Miscelánea)
      const careerQualifiedName = (() => {
        if (!career.active || !career.teamId || career.div !== 1) return null;
        const comp = next[career.compId];
        const table = sortStandings(comp?.teams || []);
        const pos = table.findIndex(t => t.id === career.teamId) + 1;
        const maxSpots = getClSpots(career.compId);
        return pos > 0 && pos <= maxSpots ? table[pos - 1].name : null;
      })();

      const cl = getAutoFillData('C1', next, careerQualifiedName ? [careerQualifiedName] : []);
      if (cl) {
        const mine = careerQualifiedName ? (cl.teams || []).find(t => t.name === careerQualifiedName) : null;
        next['C1'] = {
          ...next['C1'], ...cl,
          name: next['C1']?.name || 'Champions League',
          careerTeamName: careerQualifiedName || null,
          careerTeamId: mine?.id || null,
          userTeamId: mine?.id || cl.userTeamId
        };
      }
      return next;
    });

    setCareer(c => (c.active ? { ...c, clSeason: seasonNow } : c));
    setSeasonState(s => ({ ...s, phase: 'champions', currentWeek: Math.max(s.currentWeek || 1, 41), globalMatchday: 38 }));
    setActiveCompId('C1');
    setCompView('main');
    if (!career.active) {
      setView('competition');
    } else {
      setView('career');
    }
  };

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
          phase: 'groups',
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
    let myFinalStats = { ...tactic };
    if (isInjuryValidForScope(career.activeInjury, { scope: 'C1', matchKey: clMatchKey })) {
      const attr = career.activeInjury.attr as 'att' | 'opp' | 'def';
      if (attr) myFinalStats[attr] = Math.max(1, (myFinalStats[attr] || 1) - 1);
    }
    const clMoraleMods = resolveCareerMoraleMatchModifiers({
      morale: career.morale,
      tier: career.tier,
      baseDist: baseTeamStats
    });
    if (clMoraleMods.crisisDefPenalty > 0) {
      myFinalStats.def = Math.max(1, (myFinalStats.def || 1) - clMoraleMods.crisisDefPenalty);
    }

    if (phase === 'groups') {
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

      const myTeamResolved = {
        ...(isHome ? rawHome : rawAway),
        ...myFinalStats,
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
          ...(clMoraleMods.rerollAvailable ? ['🔥 Vestuario eufórico: Último Aliento disponible (1 reintento)'] : []),
          ...(clMoraleMods.crisisDefPenalty > 0 ? ['⚠️ Vestuario en crisis (Castigo B): -1 Defensa temporal en este partido'] : [])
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
        careerMoraleRerollUsed: false,
        careerMoraleCrisisDefPenalty: clMoraleMods.crisisDefPenalty,
        pendingMoraleReroll: null
      });
      setView('careerMatch');
    } else if (['Octavos', 'Cuartos', 'Semis', 'Final'].includes(phase)) {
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

      const myTeamResolved = {
        ...(isHome ? rawHome : rawAway),
        ...myFinalStats,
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
          ...(clMoraleMods.rerollAvailable ? ['🔥 Vestuario eufórico: Último Aliento disponible (1 reintento)'] : []),
          ...(clMoraleMods.crisisDefPenalty > 0 ? ['⚠️ Vestuario en crisis (Castigo B): -1 Defensa temporal en este partido'] : [])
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
        careerMoraleRerollUsed: false,
        careerMoraleCrisisDefPenalty: clMoraleMods.crisisDefPenalty,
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
    const clOutcome = resolveCareerCupMatchOutcome({
      competitionType: 'champions',
      phase: currentPhase,
      isHome,
      scoreH,
      scoreA,
      penalties
    });
    const { myGf, myGa, rewardResult: result, matchPeGained, repGained, isChampion: isChampionsWinner, shootoutWon, shootoutLost, myPen, rivalPen } = clOutcome;
    const totalPeGained = Math.max(0, matchPeGained + extraTrainingPe);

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
      const moraleUpdate = computePostMatchMoraleUpdate({
        currentMorale: c.morale ?? MORALE_DEFAULT,
        tier: c.tier || 1,
        result,
        isHome,
        myGf,
        myGa,
        myStrength,
        rivalStrength,
        competitionType: 'champions'
      });

      return {
        ...c,
        pe: Math.max(0, (c.pe || 0) + totalPeGained),
        reputation: newRep,
        activeInjury: clearActiveInjuryForScope(c.activeInjury, 'C1'),
        medicalImmunityWeeks: resolvedImmunity,
        ...markTrainedForMatchKey(c, clMatchKey || currentMatchKey, careerMd),
        clChampion: isChampionsWinner ? true : c.clChampion,
        baseDist: cleanBase,
        tactic: cleanBase,
        morale: moraleUpdate.nextMorale,
        moraleTalkCooldown: Math.max(0, (c.moraleTalkCooldown || 0) - 1),
        lastMoraleEvent: {
          delta: moraleUpdate.delta,
          reason: moraleUpdate.reason,
          source: 'match'
        },
        stats: newStats,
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
          moraleDelta: moraleUpdate.delta,
          moraleAfter: moraleUpdate.nextMorale,
          moraleReason: moraleUpdate.reason,
          moraleRerollUsed: Boolean(moraleSimInfo?.moraleRerollUsed ?? matchState?.careerMoraleRerollUsed),
          moraleRerollSavedGoal: Boolean(moraleSimInfo?.moraleRerollSavedGoal),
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
      };
    });

    const currentWk = seasonState.currentWeek || 1;
    const weekData = getSemanaCalendario(currentWk);
    const hasEuropa = weekData?.fixtures?.some(f => f.competicion === 'EUROPA_LEAGUE' && f.esPartido);
    const latestExpCl = getLatestExpectedCupMatchdayUpToWeek('C1', currentWk);
    const latestExpUel = getLatestExpectedCupMatchdayUpToWeek('C3', currentWk);
    const postCompsAfterCl = compsRef.current;
    const postC1 = postCompsAfterCl['C1'] || clComp;
    const isClDoneAfter = !postC1 || postC1.phase !== 'groups' || (postC1.matchday || 0) >= 6;
    const c1AfterMatchMd = postC1?.matchday ?? ((clComp.matchday || 0) + 1);

    let resolvedPostC3 = postCompsAfterCl['C3'];
    if (isClDoneAfter && postC1 && Array.isArray(postC1.groups) && resolvedPostC3?.teams?.length) {
      resolvedPostC3 = syncChampionsRepescadosToUEL(postC1, resolvedPostC3);
    }
    const postUelSummary = resolveCupSummaryForTeam(resolvedPostC3, careerTeam?.name, 'C3');
    const isCareerAliveInC3 = Boolean(postUelSummary?.alive && !postUelSummary?.champion && !isCupTournamentFinished(resolvedPostC3));

    // Sincronizar Europa League hasta currentWk (si el usuario no participa activamente en ella)
    if (hasEuropa || latestExpUel > (resolvedPostC3?.matchday || 0)) {
      let uelWinnerToArchive: any = null;
      let finishedUelComp: any = null;
      setComps(prev => {
        let c3 = prev['C3'];
        if ((!c3 || !c3.teams || c3.teams.length === 0) && latestExpUel > 0) {
          const autoData = getAutoFillData('C3', prev);
          if (autoData) c3 = { ...prev['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' };
        }
        const c1CompNow = compsRef.current['C1'] || prev['C1'];
        const isClDone = !c1CompNow || c1CompNow.phase !== 'groups' || (c1CompNow.matchday || 0) >= 6;
        if (isClDone && c1CompNow && Array.isArray(c1CompNow.groups) && c3) {
          c3 = syncChampionsRepescadosToUEL(c1CompNow, c3);
        }
        const canSimulateUelPhase = !c3 || c3.phase === 'Dieciseisavos' || isClDone;
        if (!isCareerAliveInC3 && c3 && c3.teams && c3.teams.length > 0 && !isCupTournamentFinished(c3) && canSimulateUelPhase && (c3.matchday || 0) < latestExpUel) {
          let guard = 0;
          while ((c3.matchday || 0) < latestExpUel && !isCupTournamentFinished(c3) && guard++ < 20) {
            const prevMd = c3.matchday;
            c3 = simulateSingleCupStage(c3, 'C3', c1CompNow);
            if (c3.matchday === prevMd) break;
          }
          if (isCupTournamentFinished(c3)) {
            const resolvedUelWinner = resolveCupFinalWinnerTeam(c3);
            if (resolvedUelWinner) {
              uelWinnerToArchive = resolvedUelWinner;
              finishedUelComp = c3;
            }
          }
          compsRef.current = { ...compsRef.current, C3: c3 };
          return { ...prev, C3: c3 };
        }
        if (c3 !== prev['C3']) {
          compsRef.current = { ...compsRef.current, C3: c3 };
          return { ...prev, C3: c3 };
        }
        return prev;
      });
      if (uelWinnerToArchive && finishedUelComp) {
        archiveCompetition('C3', 1, uelWinnerToArchive, finishedUelComp, true);
      }
    }

    const expLeagueMd = getLeagueMatchdayForWeek(currentWk);
    const hasLeagueThisWeek = weekData?.fixtures?.some(f => f.competicion === 'LIGA' && f.esPartido);
    const userLeagueComp = postCompsAfterCl[career.compId] || comps[career.compId];
    const careerMdNow = (career.div === 2 ? userLeagueComp?.matchday2 : userLeagueComp?.matchday) || 0;
    const userPendingLeagueThisWeek = hasLeagueThisWeek && !careerDivisionFinished && (careerMdNow < (expLeagueMd ?? (careerMdNow + 1)));
    const postClSummary = resolveCupSummaryForTeam(postC1, careerTeam?.name, 'C1');
    const isStillAliveInClAfter = Boolean(postClSummary?.alive && !postClSummary?.champion && !isCupTournamentFinished(postC1));
    const userStillBehindInCl = isStillAliveInClAfter && c1AfterMatchMd < latestExpCl && postC1?.phase !== 'Final' && postC1?.phase !== 'Terminado';
    const userPendingUelThisWeek = isCareerAliveInC3 && ((resolvedPostC3?.phase || 'Dieciseisavos') === 'Dieciseisavos' || isClDoneAfter) && ((resolvedPostC3?.matchday || 0) < latestExpUel);

    // Si ya no queda partido pendiente para esta semana, avanzar la semana del calendario y sincronizar el resto de ligas
    if (!userPendingLeagueThisWeek && !userStillBehindInCl && !userPendingUelThisWeek) {
      if (hasLeagueThisWeek && expLeagueMd !== null) {
        setComps(prev => {
          const next = { ...prev };
          let changed = false;
          LEAGUE_IDS.forEach(compId => {
            const comp = next[compId];
            if (!comp || comp.type !== 'league') return;
            let upd = { ...comp };
            let touched = false;
            const runDiv = (teamsKey: string, mdKey: string, histKey: string, winKey: string, isDiv2?: boolean) => {
              let guard = 0;
              const isUserDivision = career?.active && career.compId === compId && (isDiv2 ? career.div === 2 : career.div === 1);
              if (isUserDivision && !careerDivisionFinished && ((upd[mdKey] || 0) < expLeagueMd)) return;
              const total = divTotalRounds(upd[teamsKey]);
              while ((upd[mdKey] || 0) < expLeagueMd && (upd[mdKey] || 0) < total && guard++ < 40) {
                const prevMd = upd[mdKey] || 0;
                const res = simulateDivisionMatchday(upd[teamsKey], upd[mdKey] || 0, upd[histKey] || [], compId, isDiv2);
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
            runDiv('teams', 'matchday', 'history', 'showWinner', false);
            runDiv('teams2', 'matchday2', 'history2', 'showWinner2', true);
            if (touched) {
              if (leagueSeasonOver(upd)) {
                upd.previousStandings = buildStandingsSnapshot(upd.teams) || upd.previousStandings || null;
                upd.previousStandings2 = buildStandingsSnapshot(upd.teams2) || upd.previousStandings2 || null;
              }
              next[compId] = upd;
              changed = true;
            }
          });
          return changed ? next : prev;
        });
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
  ) => {
    const clComp = clCompOverride || compsRef.current['C1'] || comps['C1'];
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
    let myFinalStats = { ...tactic };
    if (injuryAttr) {
      myFinalStats[injuryAttr] = Math.max(1, (myFinalStats[injuryAttr] || baseTeamStats[injuryAttr] || 1) - 1);
    }
    const clMoraleMods = resolveCareerMoraleMatchModifiers({
      morale: career.morale,
      tier: career.tier,
      baseDist: baseTeamStats
    });
    if (clMoraleMods.crisisDefPenalty > 0) {
      myFinalStats.def = Math.max(1, (myFinalStats.def || 1) - clMoraleMods.crisisDefPenalty);
    }

    let home: any = null, away: any = null;
    let isCareerHome = true;

    if (phase === 'groups') {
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
      isCareerHome = isHome;

      const myTeamResolved = {
        ...(isHome ? rawHome : rawAway),
        ...myFinalStats,
        color1: careerTeam.color1,
        color2: careerTeam.color2,
        isFlag: careerTeam.isFlag
      };

      home = isHome ? myTeamResolved : rawHome;
      away = isHome ? rawAway : myTeamResolved;
    } else if (['Octavos', 'Cuartos', 'Semis', 'Final'].includes(phase)) {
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
      isCareerHome = isHome;

      const myTeamResolved = {
        ...(isHome ? rawHome : rawAway),
        ...myFinalStats,
        color1: careerTeam.color1,
        color2: careerTeam.color2,
        isFlag: careerTeam.isFlag
      };

      home = isHome ? myTeamResolved : rawHome;
      away = isHome ? rawAway : myTeamResolved;
    }

    if (!home || !away) return;

    const { sh: simH, sa: simA, moraleRerollUsed, moraleRerollSavedGoal } = simMatchGoalsWithMorale({
      oppH: home.opp,
      attH: home.att,
      defA: away.def,
      oppA: away.opp,
      attA: away.att,
      defH: home.def,
      userSide: isCareerHome ? 'H' : 'A',
      rerollAvailable: clMoraleMods.rerollAvailable
    });

    let penalties: any = null;
    if (phase !== 'groups') {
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
  };

  // Simulación rápida de un partido de Champions League
  const simulateCareerChampionsMatch = () => {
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
          phase: 'groups',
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

    let trainingFeedback: any = null;
    let newImmunityWeeks = career.medicalImmunityWeeks || 0;
    let extraTrainingPe = 0;
    let injuryOccurredInSim = false;
    let injuryAttr: 'att' | 'opp' | 'def' | null = null;

    // Si aún no entrenó voluntariamente en este partido de Champions, se simula con 1D6
    if (!hasTrainedForMatchKey(career, clMatchKey || currentMatchKey, careerMd)) {
      const die = roll1D6();
      if (die === 1) {
        extraTrainingPe = 2;
        trainingFeedback = {
          simulated: true,
          die: 1,
          peGained: 2,
          injuryOccurred: false,
          immunityPrevented: false,
          message: '¡Entrenamiento europeo de alto rendimiento! +2 PE ganados.'
        };
      } else if (die === 2) {
        extraTrainingPe = 1;
        trainingFeedback = {
          simulated: true,
          die: 2,
          peGained: 1,
          injuryOccurred: false,
          immunityPrevented: false,
          message: '¡Buen entrenamiento táctico! +1 PE ganado.'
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
            return;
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

    executeCareerChampionsSimulatedMatch(injuryAttr, trainingFeedback, extraTrainingPe, newImmunityWeeks, injuryOccurredInSim, clComp);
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
    const wcMoraleMods = resolveCareerMoraleMatchModifiers({
      morale: career.morale,
      tier: career.tier,
      baseDist: baseTeamStats
    });
    if (wcMoraleMods.crisisDefPenalty > 0) {
      myFinalStats.def = Math.max(1, (myFinalStats.def || 1) - wcMoraleMods.crisisDefPenalty);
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
      const myTeamResolved = {
        ...(isHome ? rawHome : rawAway),
        ...myFinalStats,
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
          ...(wcMoraleMods.rerollAvailable ? ['🔥 Vestuario eufórico: Último Aliento disponible (1 reintento)'] : []),
          ...(wcMoraleMods.crisisDefPenalty > 0 ? ['⚠️ Vestuario en crisis (Castigo B): -1 Defensa temporal en este partido'] : [])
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
        careerMoraleRerollUsed: false,
        careerMoraleCrisisDefPenalty: wcMoraleMods.crisisDefPenalty,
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
      const myTeamResolved = {
        ...(isHome ? rawHome : rawAway),
        ...myFinalStats,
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
          ...(wcMoraleMods.rerollAvailable ? ['🔥 Vestuario eufórico: Último Aliento disponible (1 reintento)'] : []),
          ...(wcMoraleMods.crisisDefPenalty > 0 ? ['⚠️ Vestuario en crisis (Castigo B): -1 Defensa temporal en este partido'] : [])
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
        careerMoraleRerollUsed: false,
        careerMoraleCrisisDefPenalty: wcMoraleMods.crisisDefPenalty,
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

    const wcOutcome = resolveCareerCupMatchOutcome({
      competitionType: 'worldcup',
      phase: currentPhase,
      isHome,
      scoreH,
      scoreA,
      penalties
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
      const moraleUpdate = computePostMatchMoraleUpdate({
        currentMorale: c.morale ?? MORALE_DEFAULT,
        tier: c.tier || 1,
        result,
        isHome,
        myGf,
        myGa,
        myStrength,
        rivalStrength,
        competitionType: 'worldcup'
      });

      return {
        ...c,
        pe: Math.max(0, (c.pe || 0) + totalPeGained),
        reputation: newRep,
        activeInjury: clearActiveInjuryForScope(c.activeInjury, 'C2'),
        medicalImmunityWeeks: resolvedImmunity,
        ...markTrainedForMatchKey(c, wcMatchKey || currentMatchKey, careerMd),
        baseDist: cleanBase,
        tactic: cleanBase,
        morale: moraleUpdate.nextMorale,
        moraleTalkCooldown: Math.max(0, (c.moraleTalkCooldown || 0) - 1),
        lastMoraleEvent: {
          delta: moraleUpdate.delta,
          reason: moraleUpdate.reason,
          source: 'match'
        },
        stats: newStats,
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
          moraleDelta: moraleUpdate.delta,
          moraleAfter: moraleUpdate.nextMorale,
          moraleReason: moraleUpdate.reason,
          moraleRerollUsed: Boolean(moraleSimInfo?.moraleRerollUsed ?? matchState?.careerMoraleRerollUsed),
          moraleRerollSavedGoal: Boolean(moraleSimInfo?.moraleRerollSavedGoal),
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
      };
    });

    // Sincronizar ligas, copas europeas y resolución de Gran Final tras Tercer Puesto en C2
    const latestExpCl = getLatestExpectedCupMatchdayUpToWeek('C1', currentWk);
    const latestExpUel = getLatestExpectedCupMatchdayUpToWeek('C3', currentWk);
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
          const runDiv = (teamsKey: string, mdKey: string, histKey: string, winKey: string, isDiv2?: boolean) => {
            let guard = 0;
            const total = divTotalRounds(upd[teamsKey]);
            while ((upd[mdKey] || 0) < expLeagueMd && (upd[mdKey] || 0) < total && guard++ < 40) {
              const prevMd = upd[mdKey] || 0;
              const res = simulateDivisionMatchday(upd[teamsKey], upd[mdKey] || 0, upd[histKey] || [], compId, isDiv2);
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
          runDiv('teams', 'matchday', 'history', 'showWinner', false);
          runDiv('teams2', 'matchday2', 'history2', 'showWinner2', true);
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
      if (isClDone && c1 && Array.isArray(c1.groups) && c3) {
        c3 = syncChampionsRepescadosToUEL(c1, c3);
      }
      if (c3 && c3.teams?.length && !isCupTournamentFinished(c3) && (c3.phase === 'Dieciseisavos' || isClDone) && (c3.matchday || 0) < latestExpUel) {
        let guard = 0;
        while ((c3.matchday || 0) < latestExpUel && !isCupTournamentFinished(c3) && guard++ < 20) {
          const prevMd = c3.matchday;
          c3 = simulateSingleCupStage(c3, 'C3', c1);
          if (c3.matchday === prevMd) break;
        }
        next['C3'] = c3;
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
  ) => {
    const c2Comp = c2CompOverride || compsRef.current['C2'] || comps['C2'];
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
    if (injuryAttr) {
      myFinalStats[injuryAttr] = Math.max(1, (myFinalStats[injuryAttr] || baseTeamStats[injuryAttr] || 1) - 1);
    }
    const wcMoraleMods = resolveCareerMoraleMatchModifiers({
      morale: career.morale,
      tier: career.tier,
      baseDist: baseTeamStats
    });
    if (wcMoraleMods.crisisDefPenalty > 0) {
      myFinalStats.def = Math.max(1, (myFinalStats.def || 1) - wcMoraleMods.crisisDefPenalty);
    }

    let home: any = null;
    let away: any = null;
    let isCareerHome = true;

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
      isCareerHome = isHome;
      const myTeamResolved = {
        ...(isHome ? rawHome : rawAway),
        ...myFinalStats,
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
      if (!match) return;

      const rawHome = c2Comp.teams.find((t: any) => t.id === match.hId);
      const rawAway = c2Comp.teams.find((t: any) => t.id === match.aId);
      const isHome = match.hId === myWcTeam.id;
      isCareerHome = isHome;
      const myTeamResolved = {
        ...(isHome ? rawHome : rawAway),
        ...myFinalStats,
        color1: careerTeam.color1,
        color2: careerTeam.color2,
        isFlag: true
      };
      home = isHome ? myTeamResolved : rawHome;
      away = isHome ? rawAway : myTeamResolved;
    }

    if (!home || !away) return;

    const { sh: simH, sa: simA, moraleRerollUsed, moraleRerollSavedGoal } = simMatchGoalsWithMorale({
      oppH: home.opp,
      attH: home.att,
      defA: away.def,
      oppA: away.opp,
      attA: away.att,
      defH: home.def,
      userSide: isCareerHome ? 'H' : 'A',
      rerollAvailable: wcMoraleMods.rerollAvailable
    });
    let penalties: any = null;
    if (phase !== 'groups' && simH === simA) {
      penalties = simPenaltyShootout(home.att, away.def, away.att, home.def);
    }

    finishCareerWcMatch(simH, simA, penalties, { home, away }, trainingFeedback, extraTrainingPe, nextImmunityWeeks, injuryOccurredInSim, {
      moraleRerollUsed,
      moraleRerollSavedGoal
    }, c2Comp);
  };

  // Simulación rápida de partido de Copa del Mundo en modo carrera
  const simulateCareerWcMatch = () => {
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

    let trainingFeedback: any = null;
    let newImmunityWeeks = career.medicalImmunityWeeks || 0;
    let extraTrainingPe = 0;
    let injuryOccurredInSim = false;
    let injuryAttr: 'att' | 'opp' | 'def' | null = null;

    if (!hasTrainedForMatchKey(career, wcMatchKey || currentMatchKey, careerMd)) {
      const die = roll1D6();
      if (die === 1) {
        extraTrainingPe = 2;
        trainingFeedback = { simulated: true, die: 1, peGained: 2, injuryOccurred: false, immunityPrevented: false, message: '¡Entrenamiento mundialista de alto nivel! +2 PE ganados.' };
      } else if (die === 2) {
        extraTrainingPe = 1;
        trainingFeedback = { simulated: true, die: 2, peGained: 1, injuryOccurred: false, immunityPrevented: false, message: '¡Buena concentración FIFA! +1 PE ganado.' };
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
          return;
        }
      }
    } else if (career.lastTrainingResult) {
      trainingFeedback = career.lastTrainingResult;
      if (isInjuryValidForScope(career.activeInjury, { scope: 'C2', matchKey: wcMatchKey })) {
        injuryAttr = career.activeInjury.attr;
        injuryOccurredInSim = true;
      }
    }

    executeCareerWcSimulatedMatch(injuryAttr, trainingFeedback, extraTrainingPe, newImmunityWeeks, injuryOccurredInSim, c2Comp);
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

    const phase = uelComp.phase || 'Dieciseisavos';
    const matchday = uelComp.matchday || 0;

    const clComp = comps['C1'];
    const isClGroupsFinished = Boolean(!clComp || clComp.phase !== 'groups' || (clComp.matchday || 0) >= 6);
    if (phase !== 'Dieciseisavos' && !isClGroupsFinished) return;

    const baseTeamStats = {
      att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
      opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
      def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
    };
    const tactic = career.tactic ? { ...career.tactic } : { ...baseTeamStats };
    let myFinalStats = { ...tactic };
    if (isInjuryValidForScope(career.activeInjury, { scope: 'C3', matchKey: uelMatchKey })) {
      const attr = career.activeInjury.attr as 'att' | 'opp' | 'def';
      if (attr) myFinalStats[attr] = Math.max(1, (myFinalStats[attr] || 1) - 1);
    }
    const uelMoraleMods = resolveCareerMoraleMatchModifiers({
      morale: career.morale,
      tier: career.tier,
      baseDist: baseTeamStats
    });
    if (uelMoraleMods.crisisDefPenalty > 0) {
      myFinalStats.def = Math.max(1, (myFinalStats.def || 1) - uelMoraleMods.crisisDefPenalty);
    }

    const bracketMatches = Array.isArray(uelComp.bracket?.[phase])
      ? uelComp.bracket[phase]
      : [uelComp.bracket?.[phase]].filter(Boolean);

    const match = bracketMatches.find((m: any) => m && (m.hId === careerUelTeam.id || m.aId === careerUelTeam.id));
    if (!match) return;

    const isVuelta = matchday % 2 !== 0 && phase !== 'Final';
    const homeId = isVuelta ? match.aId : match.hId;
    const awayId = isVuelta ? match.hId : match.aId;
    const isHome = homeId === careerUelTeam.id;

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

    const rawHome = (uelComp.teams || []).find((t: any) => t && t.id === homeId) || (isHome ? careerUelTeam : fallbackRival);
    const rawAway = (uelComp.teams || []).find((t: any) => t && t.id === awayId) || (!isHome ? careerUelTeam : fallbackRival);

    const myTeamResolved = {
      ...(isHome ? rawHome : rawAway),
      ...myFinalStats,
      name: careerTeam.name,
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
        `🟠 UEFA Europa League · ${phase}${isVuelta ? ' (Vuelta)' : phase === 'Final' ? ' (Gran Final)' : ' (Ida)'}: ${home.name} vs ${away.name}.`,
        ...(uelMoraleMods.rerollAvailable ? ['🔥 Vestuario eufórico: Último Aliento disponible (1 reintento)'] : []),
        ...(uelMoraleMods.crisisDefPenalty > 0 ? ['⚠️ Vestuario en crisis (Castigo B): -1 Defensa temporal en este partido'] : [])
      ],
      penalties: null,
      finished: false,
      careerMatch: true,
      careerUelMatch: true,
      isKnockout: true,
      isVuelta,
      aggregate,
      isEuropaLeague: true,
      uelPhase: phase,
      userSide: isHome ? 'H' : 'A',
      careerMoraleRerollAvailable: uelMoraleMods.rerollAvailable,
      careerMoraleRerollUsed: false,
      careerMoraleCrisisDefPenalty: uelMoraleMods.crisisDefPenalty,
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
    const uelOutcome = resolveCareerCupMatchOutcome({
      competitionType: 'europa',
      phase: currentPhase,
      isHome,
      scoreH,
      scoreA,
      penalties
    });
    const { myGf, myGa, rewardResult: result, matchPeGained, repGained, isChampion: isUelWinner, shootoutWon, shootoutLost, myPen, rivalPen } = uelOutcome;
    const totalPeGained = Math.max(0, matchPeGained + extraTrainingPe);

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
      const moraleUpdate = computePostMatchMoraleUpdate({
        currentMorale: c.morale ?? MORALE_DEFAULT,
        tier: c.tier || 1,
        result,
        isHome,
        myGf,
        myGa,
        myStrength,
        rivalStrength,
        competitionType: 'europa'
      });

      return {
        ...c,
        pe: Math.max(0, (c.pe || 0) + totalPeGained),
        reputation: newRep,
        activeInjury: clearActiveInjuryForScope(c.activeInjury, 'C3'),
        medicalImmunityWeeks: resolvedImmunity,
        ...markTrainedForMatchKey(c, uelMatchKey || currentMatchKey, careerMd),
        uelChampion: isUelWinner ? true : c.uelChampion,
        baseDist: cleanBase,
        tactic: cleanBase,
        morale: moraleUpdate.nextMorale,
        moraleTalkCooldown: Math.max(0, (c.moraleTalkCooldown || 0) - 1),
        lastMoraleEvent: {
          delta: moraleUpdate.delta,
          reason: moraleUpdate.reason,
          source: 'match'
        },
        stats: newStats,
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
          moraleDelta: moraleUpdate.delta,
          moraleAfter: moraleUpdate.nextMorale,
          moraleReason: moraleUpdate.reason,
          moraleRerollUsed: Boolean(moraleSimInfo?.moraleRerollUsed ?? matchState?.careerMoraleRerollUsed),
          moraleRerollSavedGoal: Boolean(moraleSimInfo?.moraleRerollSavedGoal),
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
      };
    });

    const currentWk = seasonState.currentWeek || 1;
    const weekData = getSemanaCalendario(currentWk);
    const hasChampions = weekData?.fixtures?.some(f => f.competicion === 'CHAMPIONS' && f.esPartido);
    const latestExpCl = getLatestExpectedCupMatchdayUpToWeek('C1', currentWk);
    const latestExpUel = getLatestExpectedCupMatchdayUpToWeek('C3', currentWk);
    const postCompsAfterUel = compsRef.current;
    const postC1BeforeSync = postCompsAfterUel['C1'];
    const postC3 = postCompsAfterUel['C3'] || uelComp;
    const postClSummary = resolveCupSummaryForTeam(postC1BeforeSync, careerTeam?.name, 'C1');
    const isCareerAliveInC1 = Boolean(postClSummary?.alive && !postClSummary?.champion && !isCupTournamentFinished(postC1BeforeSync));
    const c3AfterMatchMd = postC3?.matchday ?? ((uelComp.matchday || 0) + 1);

    // Sincronizar Champions League hasta currentWk (si el usuario no participa activamente en ella)
    if (hasChampions || latestExpCl > (postC1BeforeSync?.matchday || 0)) {
      let clWinnerToArchive: any = null;
      let finishedClComp: any = null;
      setComps(prev => {
        let c1 = prev['C1'];
        if ((!c1 || !c1.teams || c1.teams.length === 0) && latestExpCl > 0) {
          const autoData = getAutoFillData('C1', prev);
          if (autoData) c1 = { ...prev['C1'], ...autoData, id: 'C1', name: 'Champions League', type: 'cup' };
        }
        if (!isCareerAliveInC1 && c1 && c1.teams && c1.teams.length > 0 && !isCupTournamentFinished(c1) && (c1.matchday || 0) < latestExpCl) {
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
          compsRef.current = { ...compsRef.current, C1: c1 };
          return { ...prev, C1: c1 };
        }
        if (c1 !== prev['C1']) {
          compsRef.current = { ...compsRef.current, C1: c1 };
          return { ...prev, C1: c1 };
        }
        return prev;
      });
      if (clWinnerToArchive && finishedClComp) {
        archiveCompetition('C1', 1, clWinnerToArchive, finishedClComp, true);
      }
    }

    const postC1AfterSync = compsRef.current['C1'] || postC1BeforeSync;
    const expLeagueMd = getLeagueMatchdayForWeek(currentWk);
    const hasLeagueThisWeek = weekData?.fixtures?.some(f => f.competicion === 'LIGA' && f.esPartido);
    const userLeagueComp = postCompsAfterUel[career.compId] || comps[career.compId];
    const careerMdNow = (career.div === 2 ? userLeagueComp?.matchday2 : userLeagueComp?.matchday) || 0;
    const userPendingLeagueThisWeek = hasLeagueThisWeek && !careerDivisionFinished && (careerMdNow < (expLeagueMd ?? (careerMdNow + 1)));
    const userPendingClThisWeek = isCareerAliveInC1 && ((postC1AfterSync?.matchday || 0) < latestExpCl);
    const postUelSummaryAfter = resolveCupSummaryForTeam(postC3, careerTeam?.name, 'C3');
    const isStillAliveInUelAfter = Boolean(postUelSummaryAfter?.alive && !postUelSummaryAfter?.champion && !isCupTournamentFinished(postC3));
    const userStillBehindInUel = isStillAliveInUelAfter && c3AfterMatchMd < latestExpUel && postC3?.phase !== 'Final' && postC3?.phase !== 'Terminado';

    // Si ya no queda partido pendiente para esta semana, avanzar la semana del calendario y sincronizar el resto de ligas
    if (!userPendingLeagueThisWeek && !userPendingClThisWeek && !userStillBehindInUel) {
      if (hasLeagueThisWeek && expLeagueMd !== null) {
        setComps(prev => {
          const next = { ...prev };
          let changed = false;
          LEAGUE_IDS.forEach(compId => {
            const comp = next[compId];
            if (!comp || comp.type !== 'league') return;
            let upd = { ...comp };
            let touched = false;
            const runDiv = (teamsKey: string, mdKey: string, histKey: string, winKey: string, isDiv2?: boolean) => {
              let guard = 0;
              const isUserDivision = career?.active && career.compId === compId && (isDiv2 ? career.div === 2 : career.div === 1);
              if (isUserDivision && !careerDivisionFinished && ((upd[mdKey] || 0) < expLeagueMd)) return;
              const total = divTotalRounds(upd[teamsKey]);
              while ((upd[mdKey] || 0) < expLeagueMd && (upd[mdKey] || 0) < total && guard++ < 40) {
                const prevMd = upd[mdKey] || 0;
                const res = simulateDivisionMatchday(upd[teamsKey], upd[mdKey] || 0, upd[histKey] || [], compId, isDiv2);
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
            runDiv('teams', 'matchday', 'history', 'showWinner', false);
            runDiv('teams2', 'matchday2', 'history2', 'showWinner2', true);
            if (touched) {
              if (leagueSeasonOver(upd)) {
                upd.previousStandings = buildStandingsSnapshot(upd.teams) || upd.previousStandings || null;
                upd.previousStandings2 = buildStandingsSnapshot(upd.teams2) || upd.previousStandings2 || null;
              }
              next[compId] = upd;
              changed = true;
            }
          });
          return changed ? next : prev;
        });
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
  ) => {
    const latestComps = compsRef.current;
    let uelComp = uelCompOverride || latestComps['C3'] || comps['C3'];
    if (!uelComp?.teams?.length) {
      const autoData = getAutoFillData('C3', latestComps);
      if (autoData) {
        uelComp = { ...latestComps['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' };
        compsRef.current = { ...latestComps, C3: uelComp };
      }
    }
    if (!uelComp?.teams?.length || !careerTeam) return;

    const careerUelTeam = uelComp.teams.find(t => t.name === careerTeam.name);
    if (!careerUelTeam) return;

    const phase = uelComp.phase || 'Dieciseisavos';
    const matchday = uelComp.matchday || 0;

    const clComp = comps['C1'];
    const isClGroupsFinished = Boolean(!clComp || clComp.phase !== 'groups' || (clComp.matchday || 0) >= 6);
    if (phase !== 'Dieciseisavos' && !isClGroupsFinished) return;

    const baseTeamStats = {
      att: Math.max(career.baseDist?.att || 1, careerTeam.att || 1),
      opp: Math.max(career.baseDist?.opp || 1, careerTeam.opp || 1),
      def: Math.max(career.baseDist?.def || 1, careerTeam.def || 1)
    };
    const tactic = career.tactic ? { ...career.tactic } : { ...baseTeamStats };
    let myFinalStats = { ...tactic };
    if (injuryAttr) {
      myFinalStats[injuryAttr] = Math.max(1, (myFinalStats[injuryAttr] || baseTeamStats[injuryAttr] || 1) - 1);
    }
    const uelMoraleMods = resolveCareerMoraleMatchModifiers({
      morale: career.morale,
      tier: career.tier,
      baseDist: baseTeamStats
    });
    if (uelMoraleMods.crisisDefPenalty > 0) {
      myFinalStats.def = Math.max(1, (myFinalStats.def || 1) - uelMoraleMods.crisisDefPenalty);
    }

    const bracketMatches = Array.isArray(uelComp.bracket?.[phase])
      ? uelComp.bracket[phase]
      : [uelComp.bracket?.[phase]].filter(Boolean);

    const match = bracketMatches.find((m: any) => m && (m.hId === careerUelTeam.id || m.aId === careerUelTeam.id));
    if (!match) return;

    const isVuelta = matchday % 2 !== 0 && phase !== 'Final';
    const homeId = isVuelta ? match.aId : match.hId;
    const awayId = isVuelta ? match.hId : match.aId;
    const isHome = homeId === careerUelTeam.id;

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

    const rawHome = (uelComp.teams || []).find((t: any) => t && t.id === homeId) || (isHome ? careerUelTeam : fallbackRival);
    const rawAway = (uelComp.teams || []).find((t: any) => t && t.id === awayId) || (!isHome ? careerUelTeam : fallbackRival);

    const myTeamResolved = {
      ...(isHome ? rawHome : rawAway),
      ...myFinalStats,
      name: careerTeam.name,
      color1: careerTeam.color1,
      color2: careerTeam.color2,
      isFlag: careerTeam.isFlag
    };

    const home = isHome ? myTeamResolved : rawHome;
    const away = isHome ? rawAway : myTeamResolved;
    if (!home || !away) return;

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
    const isDraw = phase === 'Final' ? (simH === simA) : isVuelta ? ((leg1H + simA) === (leg1A + simH)) : false;
    if (isDraw) {
      penalties = simPenaltyShootout(home.att, away.def, away.att, home.def);
    }

    finishCareerUelMatch(simH, simA, penalties, { home, away }, trainingFeedback, extraTrainingPe, nextImmunityWeeks, injuryOccurredInSim, {
      moraleRerollUsed,
      moraleRerollSavedGoal
    }, uelComp);
  };

  const simulateCareerUelMatch = () => {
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

    let trainingFeedback: any = null;
    let newImmunityWeeks = career.medicalImmunityWeeks || 0;
    let extraTrainingPe = 0;
    let injuryOccurredInSim = false;
    let injuryAttr: 'att' | 'opp' | 'def' | null = null;

    if (!hasTrainedForMatchKey(career, uelMatchKey || currentMatchKey, careerMd)) {
      const die = roll1D6();
      if (die === 1) {
        extraTrainingPe = 2;
        trainingFeedback = {
          simulated: true,
          die: 1,
          peGained: 2,
          injuryOccurred: false,
          immunityPrevented: false,
          message: '¡Gran sesión táctica de Europa League! +2 PE ganados.'
        };
      } else if (die === 2) {
        extraTrainingPe = 1;
        trainingFeedback = {
          simulated: true,
          die: 2,
          peGained: 1,
          injuryOccurred: false,
          immunityPrevented: false,
          message: '¡Buen entrenamiento para Europa League! +1 PE ganado.'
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
          return;
        }
      }
    } else if (career.lastTrainingResult) {
      trainingFeedback = career.lastTrainingResult;
      if (isInjuryValidForScope(career.activeInjury, { scope: 'C3', matchKey: uelMatchKey })) {
        injuryAttr = career.activeInjury.attr;
        injuryOccurredInSim = true;
      }
    }

    executeCareerUelSimulatedMatch(injuryAttr, trainingFeedback, extraTrainingPe, newImmunityWeeks, injuryOccurredInSim, uelComp);
  };

  // Simulación de una sola etapa / jornada de una copa (Champions, Europa League o Mundial)
  const simulateSingleCupStage = (initialComp: any, compId: string = 'C1', c1Override: any = null, userMatchOverride: any = null) => {
    if (!initialComp || initialComp.type === 'league') return initialComp;
    let comp = JSON.parse(JSON.stringify(initialComp));
    const targetId = comp.id || compId || (comp.name?.includes('Champions') || (Array.isArray(comp.groups) && comp.groups.length === 8) ? 'C1' : 'C2');
    comp.id = targetId;
    const isChampions = (targetId === 'C1' || targetId === 'C3' || comp.name?.includes('Champions') || comp.name?.includes('Europa')) && targetId !== 'C2' && !comp.name?.includes('Mundial') && !comp.name?.includes('World');
    const isWorldCup = targetId === 'C2' || comp.name?.includes('Mundial') || comp.name?.includes('World');

    if (comp.phase === 'Terminado' || comp.showWinner) return comp;

    // Control cronológico estricto: UEL Octavos no puede disputarse si Champions League aún está en fase de grupos y los emparejamientos están incompletos
    if (targetId === 'C3' && comp.phase !== 'Dieciseisavos') {
      const c1 = c1Override || comps['C1'];
      const octavosMatches = comp.bracket?.Octavos || [];
      const octavosMissingTeams = Array.isArray(octavosMatches) && octavosMatches.some((m: any) => m.aId === null || m.hId === null);
      const isC1Done = !c1 || c1.phase !== 'groups' || (c1.matchday || 0) >= 6;
      if (octavosMissingTeams && !isC1Done) {
        return comp;
      }
    }

    if (comp.phase === 'groups') {
      const maxMatchdays = isWorldCup ? 3 : 6;
      const results: any[] = [];

      (comp.groups || []).forEach((group: any) => {
        const groupTeams = (comp.teams || []).filter((t: any) => group.teamIds?.includes(t.id));
        const schedule = generateLeagueSchedule(groupTeams, !isWorldCup);
        const currentRound = schedule[(comp.matchday || 0) % maxMatchdays];
        if (currentRound) {
          currentRound.forEach((m: any) => {
            const isUserMatch = userMatchOverride && (
              (m.homeId === userMatchOverride.homeId && m.awayId === userMatchOverride.awayId) ||
              (m.homeId === userMatchOverride.awayId && m.awayId === userMatchOverride.homeId)
            );

            if (isUserMatch) {
              const isDirect = m.homeId === userMatchOverride.homeId;
              const matchSh = isDirect ? userMatchOverride.sh : userMatchOverride.sa;
              const matchSa = isDirect ? userMatchOverride.sa : userMatchOverride.sh;
              results.push({ hId: m.homeId, aId: m.awayId, sh: matchSh, sa: matchSa, penH: null, penA: null });
            } else {
              const h = (comp.teams || []).find((t: any) => t.id === m.homeId);
              const a = (comp.teams || []).find((t: any) => t.id === m.awayId);
              const { sh, sa } = simMatchGoals(h?.opp, h?.att, a?.def, a?.opp, a?.att, h?.def);
              results.push({ hId: m.homeId, aId: m.awayId, sh, sa, penH: null, penA: null });
            }
          });
        }
      });

      const updatedTeams = (comp.teams || []).map((t: any) => {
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

      const nextMatchday = (comp.matchday || 0) + 1;
      const isEndOfGroups = nextMatchday >= maxMatchdays;
      let newBracket = comp.bracket;
      if (isEndOfGroups) {
        newBracket = generateKnockoutBrackets({ ...comp, teams: updatedTeams });
      }

      comp = {
        ...comp,
        teams: updatedTeams,
        history: [{ day: 'Jornada ' + nextMatchday, results }, ...(comp.history || [])],
        matchday: nextMatchday,
        phase: isEndOfGroups ? (newBracket?.Octavos ? 'Octavos' : (newBracket?.Dieciseisavos ? 'Dieciseisavos' : 'Cuartos')) : 'groups',
        bracket: newBracket
      };
    } else {
      // Knockout
      const phase = comp.phase;
      const isVuelta = isChampions && (comp.matchday || 0) % 2 !== 0 && phase !== 'Final';
      const newBracket = { ...comp.bracket };
      const matchesToProcess = Array.isArray(newBracket[phase]) ? newBracket[phase] : [newBracket[phase]].filter(Boolean);
      const allResults: any[] = [];

      matchesToProcess.forEach((m: any) => {
        if (!m) return;
        const homeId = isVuelta ? m.aId : m.hId;
        const awayId = isVuelta ? m.hId : m.aId;
        const h = (comp.teams || []).find((t: any) => t.id === homeId);
        const a = (comp.teams || []).find((t: any) => t.id === awayId);

        const isUserMatch = userMatchOverride && (
          (homeId === userMatchOverride.homeId && awayId === userMatchOverride.awayId) ||
          (homeId === userMatchOverride.awayId && awayId === userMatchOverride.homeId) ||
          (m.hId === userMatchOverride.homeId && m.aId === userMatchOverride.awayId) ||
          (m.hId === userMatchOverride.awayId && m.aId === userMatchOverride.homeId)
        );

        let matchSh: number;
        let matchSa: number;
        let penH: any = null, penA: any = null;

        if (isUserMatch) {
          const resolved = resolveCupKnockoutUserOverride(m, userMatchOverride);
          matchSh = resolved.matchSh;
          matchSa = resolved.matchSa;
          penH = resolved.penH;
          penA = resolved.penA;
        } else {
          const { sh: simH, sa: simA } = simMatchGoals(h?.opp, h?.att, a?.def, a?.opp, a?.att, h?.def);
          matchSh = isVuelta ? simA : simH;
          matchSa = isVuelta ? simH : simA;
        }

        const isDraw = (isChampions && isVuelta && phase !== 'Final' && phase !== 'TercerPuesto')
          ? ((m.sh || 0) + matchSh === (m.sa || 0) + matchSa)
          : (matchSh === matchSa);

        const isDecisive = !isChampions || isVuelta || phase === 'Final' || phase === 'TercerPuesto';
        if (isDecisive && isDraw && !hasValidDistinctPenalties({ penH, penA })) {
          const penShootout = simPenaltyShootout(h?.att || 1, a?.def || 1, a?.att || 1, h?.def || 1);
          penH = isVuelta ? penShootout.scoreA : penShootout.scoreH;
          penA = isVuelta ? penShootout.scoreH : penShootout.scoreA;
        }

        if (isVuelta) {
          m.sh2 = matchSh;
          m.sa2 = matchSa;
        } else {
          m.sh = matchSh;
          m.sa = matchSa;
        }
        if (hasValidDistinctPenalties({ penH, penA })) {
          m.penH = penH;
          m.penA = penA;
        }
        allResults.push(isVuelta
          ? { hId: m.aId, aId: m.hId, sh: matchSa, sa: matchSh, penH: penA, penA: penH }
          : { hId: m.hId, aId: m.aId, sh: matchSh, sa: matchSa, penH, penA }
        );
      });

      let nextPhase = phase;
      let showWinner = false;
      if (!isChampions || isVuelta || phase === 'Final') {
        const isTwoLeggedRound = isChampions && phase !== 'Final' && phase !== 'TercerPuesto';
        const winners = matchesToProcess.map((m: any) => resolveKnockoutMatchWinnerId(m, isTwoLeggedRound));

        if (phase === 'Dieciseisavos') {
          nextPhase = 'Octavos';
          const repescadoTeams = (comp.teams || []).filter((t: any) => t.isRepesca || (t.clOrigin && t.clOrigin.includes('Repesca')));
          newBracket.Octavos = Array(8).fill(0).map((_, i) => ({
            id: 'O' + (i + 1),
            hId: winners[i] ?? null,
            aId: repescadoTeams[i]?.id ?? (17 + i),
            sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null
          }));
        } else if (phase === 'Octavos') {
          nextPhase = 'Cuartos';
          newBracket.Cuartos = Array(4).fill(0).map((_, i) => ({
            id: 'C' + (i + 1),
            hId: winners[i * 2] ?? null,
            aId: winners[i * 2 + 1] ?? null,
            sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null
          }));
        } else if (phase === 'Cuartos') {
          nextPhase = 'Semis';
          newBracket.Semis = Array(2).fill(0).map((_, i) => ({
            id: 'S' + (i + 1),
            hId: winners[i * 2] ?? null,
            aId: winners[i * 2 + 1] ?? null,
            sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null
          }));
        } else if (phase === 'Semis') {
          const losers = matchesToProcess.map((m: any, i: number) => {
            return m.hId === winners[i] ? m.aId : m.hId;
          });
          newBracket.Final = [{
            id: 'F1',
            hId: winners[0] ?? null,
            aId: winners[1] ?? null,
            sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null
          }];
          if (isWorldCup) {
            newBracket.TercerPuesto = [{
              id: 'TP1',
              hId: losers[0] ?? null,
              aId: losers[1] ?? null,
              sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null
            }];
            nextPhase = 'TercerPuesto';
          } else {
            nextPhase = 'Final';
          }
        } else if (phase === 'TercerPuesto') {
          nextPhase = 'Final';
        } else {
          nextPhase = 'Terminado';
          showWinner = true;
        }
      }

      const dayLabel = phase === 'Final'
        ? 'Gran Final'
        : phase === 'TercerPuesto'
        ? 'Tercer Puesto'
        : (phase + (isChampions ? (isVuelta ? ' (Vuelta)' : ' (Ida)') : ''));

      comp = {
        ...comp,
        history: [{ day: dayLabel, results: allResults }, ...(comp.history || [])],
        matchday: (comp.matchday || 0) + 1,
        phase: nextPhase,
        bracket: newBracket,
        showWinner
      };
    }

    if (isChampions && comp.bracket) {
      comp.bracket = sanitizeChampionsBracket(comp.bracket, comp.teams);
    }

    return comp;
  };

  // Simulación completa de una copa / torneo hasta su finalización en una sola ejecución pura
  const simulateEntireCupToFinish = (initialComp: any, compId: string = 'C1', c1Override: any = null) => {
    if (!initialComp || initialComp.type === 'league') return initialComp;
    let comp = initialComp;
    let guard = 0;
    while (guard++ < 40) {
      if (comp.phase === 'Terminado' || comp.showWinner) break;
      const prevPhase = comp.phase;
      const prevMd = comp.matchday;
      comp = simulateSingleCupStage(comp, compId, c1Override);
      if (comp.phase === prevPhase && comp.matchday === prevMd) {
        break;
      }
    }
    return comp;
  };

  // Simulación de todo el torneo Champions League restante hasta coronar al campeón
  const simulateAllCareerChampions = () => {
    const seasonNow = seasonState.season || 1;
    let clWinnerToArchive: any = null;
    let finishedClComp: any = null;

    setComps(prev => {
      let next = { ...prev };
      let c1 = next['C1'];

      // Si C1 no tiene equipos inicializados, inicializar Champions de manera segura sin alterar ligas
      if (!c1?.teams?.length) {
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
          c1 = {
            ...next['C1'],
            ...cl,
            id: 'C1',
            name: next['C1']?.name || 'Champions League',
            type: 'cup',
            phase: 'groups',
            matchday: 0,
            showWinner: false,
            careerTeamName: careerQualifiedName || null,
            careerTeamId: mine?.id || null,
            userTeamId: mine?.id || cl.userTeamId
          };
          next['C1'] = c1;
        }
      }

      if (!c1 || c1.phase === 'Terminado' || c1.showWinner) return next;
      const finishedC1 = simulateEntireCupToFinish(c1, 'C1');
      if (finishedC1.showWinner || finishedC1.phase === 'Terminado') {
        const resolvedClWinner = resolveCupFinalWinnerTeam(finishedC1);
        if (resolvedClWinner) {
          clWinnerToArchive = resolvedClWinner;
          finishedClComp = finishedC1;
        }
      }

      // Sincronizar los 8 repescados reales a la UEFA Europa League (C3)
      let c3 = next['C3'];
      if (finishedC1 && Array.isArray(finishedC1.groups)) {
        if (!c3 || !c3.teams || c3.teams.length === 0) {
          const autoData = getAutoFillData('C3', next);
          if (autoData) {
            c3 = { ...next['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' };
          }
        }
        if (c3) {
          c3 = syncChampionsRepescadosToUEL(finishedC1, c3);
          next['C3'] = c3;
        }
      }

      return {
        ...next,
        C1: finishedC1
      };
    });

    if (clWinnerToArchive && finishedClComp) {
      archiveCompetition('C1', 1, clWinnerToArchive, finishedClComp, true);
    }

    setCareer(c => (c.active ? { ...c, clSeason: seasonNow } : c));
    // Solo avanzar la semana si ya estamos en la Semana 41 (Gran Final UCL); nunca saltar de Sem. 10 a Sem. 41 desincronizando las ligas
    setSeasonState(s => {
      const curWk = s.currentWeek || 1;
      if (curWk === 41) {
        return { ...s, phase: 'champions', currentWeek: 42 };
      }
      return s;
    });
  };


  // Balance de temporada: objetivos, reputación, PE, contrato y mercado de entrenadores
  const buildCareerReviewSummary = (
    compsOverride?: Record<string, any>,
    clInfoOverride?: any,
    uelInfoOverride?: any,
    wcInfoOverride?: any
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
      wcInfo: wcInfoOverride !== undefined ? wcInfoOverride : careerWcInfo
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
    const alreadySigned = career.signedForSeason === season;
    const alreadyProcessed = career.lastProcessedSeason === season || alreadySigned;

    // Si la división del usuario terminó antes (ligas de 18 equipos en J34) y quedan ligas de 20 equipos abiertas,
    // sincronizamos las ligas restantes antes de construir las tablas y ofertas de fin de temporada.
    let resolvedComps: Record<string, any> = opts?.compsOverride || comps;
    let shouldCommitComps = Boolean(opts?.commitComps);
    if (!opts?.compsOverride && career.compId !== 'C2' && careerDivisionFinished && !allLeaguesFinished) {
      const finishedCompsSnapshot: Record<string, any> = { ...comps };
      let changed = false;
      LEAGUE_IDS.forEach(compId => {
        const comp = finishedCompsSnapshot[compId];
        if (!comp || comp.type !== 'league' || leagueSeasonOver(comp)) return;
        let upd = { ...comp };
        const runDivToFinish = (teamsKey: string, mdKey: string, histKey: string, winKey: string, isDiv2?: boolean) => {
          let guard = 0;
          const total = divTotalRounds(upd[teamsKey]);
          while ((upd[mdKey] || 0) < total && guard++ < 80) {
            const prevMd = upd[mdKey] || 0;
            const res = simulateDivisionMatchday(upd[teamsKey], upd[mdKey] || 0, upd[histKey] || [], compId, isDiv2);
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
        runDivToFinish('teams', 'matchday', 'history', 'showWinner', false);
        runDivToFinish('teams2', 'matchday2', 'history2', 'showWinner2', true);
        if (leagueSeasonOver(upd)) {
          upd.previousStandings = buildStandingsSnapshot(upd.teams) || upd.previousStandings || null;
          upd.previousStandings2 = buildStandingsSnapshot(upd.teams2) || upd.previousStandings2 || null;
        }
        finishedCompsSnapshot[compId] = upd;
        changed = true;
      });
      if (changed) {
        resolvedComps = finishedCompsSnapshot;
        shouldCommitComps = true;
      }
    }

    const summary = buildCareerReviewSummary(
      resolvedComps,
      opts?.clInfoOverride,
      opts?.uelInfoOverride,
      opts?.wcInfoOverride
    );
    if (!summary) return;
    const { review, resolvedTeam, isChampionsWinner, isUelWinner, isWorldCupWinner, seasonHistoryEntry, trophyDeltas } = summary;

    if (!alreadyProcessed && review.fired && (career.originalTeamStats || careerTeam)) {
      resolvedComps = restoreClubOriginalStatsInComps(resolvedComps, career.originalTeamStats, careerTeam?.name);
      shouldCommitComps = true;
    }
    if (shouldCommitComps) {
      setComps(resolvedComps);
    }

    setCareerReview(alreadySigned ? { ...review, contractEnd: false, offers: [] } : review);
    if (!alreadyProcessed) {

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
        lastProcessedSeason: review.season,
        trophies: {
          leagues: (c.trophies?.leagues || 0) + trophyDeltas.leagues,
          champions: (c.trophies?.champions || 0) + trophyDeltas.champions,
          uel: (c.trophies?.uel || 0) + trophyDeltas.uel,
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
      if (isWorldCupWinner && resolvedTeam) {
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
  };

  // Firmar por un club o selección nacional nueva: contrato limpio, sin rastro del despido anterior.
  // La reputación viaja contigo y da un plus si el proyecto es mayor.
  const acceptCareerOffer = (offer: any) => {
    playSigningSound();
    const isCountryOffer = offer.compId === 'C2';
    const resolvedDiv = isCountryOffer ? 1 : (offer.div || 1);
    const teams = resolvedDiv === 2 ? comps[offer.compId]?.teams2 : comps[offer.compId]?.teams;
    const team = (teams || []).find((t: any) => t.id === offer.teamId || t.name === offer.teamName);
    const newTeamName = team?.name || offer.teamName;
    const resolvedTeamId = team?.id || offer.teamId;

    // Si el entrenador cambia de club/selección, el proyecto previo recupera sus estadísticas originales
    // y se sincronizan Champions ('C1'), Europa League ('C3') y Mundial ('C2')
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

      // Sincronizar la competición del nuevo equipo (liga o Copa del Mundo 'C2')
      if (next[offer.compId]) {
        if (isCountryOffer) {
          next['C2'] = {
            ...next['C2'],
            careerTeamId: resolvedTeamId,
            careerTeamName: newTeamName,
            userTeamId: resolvedTeamId
          };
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

    const season = seasonState.season || 1;
    const isMidSeasonClubTransition = Boolean(
      career.compId === 'C2' &&
      !isCountryOffer &&
      !allLeaguesFinished &&
      (seasonState.currentWeek || 1) < 40
    );
    const contractMeta = resolveSignedForSeasonOnOffer({
      currentSeason: season,
      currentWeek: seasonState.currentWeek || 1,
      divisionFinished: isMidSeasonClubTransition ? false : careerDivisionFinished,
      allLeaguesFinished,
      isEndOfSeasonOffer: isMidSeasonClubTransition ? false : Boolean(careerReview || offer?.isEndOfSeason),
      isMidSeasonClubTransition,
      prevSignedForSeason: career.signedForSeason || 0
    });
    const bonus = signingRepBonus({
      fromTier: career.tier || 1,
      toTier: offer.tier || 1,
      fromStrength: (careerTeam?.att || 0) + (careerTeam?.opp || 0) + (careerTeam?.def || 0),
      toStrength: (team?.att || 0) + (team?.opp || 0) + (team?.def || 0)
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
      transferredInSeason: contractMeta.transferredInSeason,
      reputation: clampRep(c.reputation + bonus),
      seasonStartReputation: clampRep(c.reputation + bonus),
      signingBonus: bonus,
      clQualified: isClQualified,
      uelQualified: isUelQualified,
      clChampion: false,
      uelChampion: false,
      stats: normalizeCareerStats(c.stats),
      clQualifiedFor: null, uelQualifiedFor: null, badStreak: 0,
      contractStart: (offer?.isWorldCupFallback || isMidSeasonClubTransition) ? season : contractMeta.contractStart,
      contractSeasons: CONTRACT_SEASONS,
      signedForSeason: (offer?.isWorldCupFallback || isMidSeasonClubTransition) ? 0 : contractMeta.signedForSeason,
      joinedSeason: season,
      joinedMatchday: team?.p || 0,
      lastProcessedSeason: isMidSeasonClubTransition && c.lastProcessedSeason === season ? Math.max(0, season - 1) : c.lastProcessedSeason,
      medicalImmunityWeeks: 0,
      trainedMatchday: -1,
      trainedMatchKey: null,
      trainedLeagueMatchKey: null,
      trainedClMatchKey: null,
      trainedUelMatchKey: null,
      trainedWcMatchKey: null,
      trainedWeek: null,
      lastTrainingResult: null,
      completedOfficeWeeks: [],
      activeInjury: null,
      lastSimulationFeedback: null,
      morale: MORALE_DEFAULT,
      moraleTalkCooldown: 0,
      lastMoraleEvent: null,
      originalTeamStats: team ? {
        teamId: team.id,
        compId: offer.compId,
        div: offer.div,
        att: team.att,
        opp: team.opp,
        def: team.def
      } : null,
      baseDist: team ? { att: team.att, opp: team.opp, def: team.def } : c.baseDist,
      tactic: team ? { att: team.att, opp: team.opp, def: team.def } : c.tactic
    }));
    setPendingNewSeasonAfterReview(false);
    setCareerReview(null);
    setView('career');
  };

  // Renovar contrato en el club actual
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
      joinedSeason: season + 1,
      joinedMatchday: 0,
      activeApplication: null,
      completedOfficeWeeks: [],
      trainedMatchday: -1,
      trainedMatchKey: null,
      trainedLeagueMatchKey: null,
      trainedClMatchKey: null,
      trainedUelMatchKey: null,
      trainedWcMatchKey: null,
      trainedWeek: null,
      lastTrainingResult: null,
      medicalImmunityWeeks: 0,
      activeInjury: null,
      lastSimulationFeedback: null,
      morale: resetMoraleForNewSeason(c.morale),
      moraleTalkCooldown: 0,
      lastMoraleEvent: null,
      seasonLog: []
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
      const currentTeams = currentComp ? (c.div === 2 ? currentComp.teams2 : currentComp.teams) || [] : [];
      const resolvedAppState = resolveCareerApplicationAndOffers(c, {
        currentTeams,
        matchdayLabel: careerMd,
        season: seasonState.season || 1,
        wcComp: compsRef.current['C2'] || comps['C2']
      });

      return {
        ...c,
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
    const playsWc = isCareerAliveInC2;
    const season = seasonState.season || 1;

    if (!canAutoOpenCareerEndSeasonModals({
      careerActive: Boolean(career.active),
      careerDivisionFinished,
      allLeaguesFinished,
      currentWeek: seasonState.currentWeek || 1,
      hasPendingUserEuropeanMatches: playsCl || playsUel || playsWc,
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
  }, [career.active, careerDivisionFinished, allLeaguesFinished, careerReview, seasonState.season, seasonState.currentWeek, view, careerClInfo, careerUelInfo, isCareerAliveInC2, isCareerWcEliminated, gameMode, comps]);


  // El club puede ascender o descender de división: la carrera sigue al equipo
  // y el reseteo de puntos/estadísticas se aplica siempre, lo quiera o no el técnico
  useEffect(() => {
    if (!career.active || !career.teamId || career.compId === 'C2') return;
    const comp = comps[career.compId];
    if (!comp || comp.type !== 'league') return;
    const inCurrent = (career.div === 2 ? comp.teams2 : comp.teams)?.some(t => t.id === career.teamId);
    if (inCurrent) return;
    const otherDiv = career.div === 2 ? 1 : 2;
    const otherTeams = otherDiv === 2 ? comp.teams2 : comp.teams;
    const moved = otherTeams?.find(t => t.id === career.teamId);
    if (!moved) return;
    const teamsKey = otherDiv === 2 ? 'teams2' : 'teams';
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

    // Verificación estricta de calendario para copas y Mundial (C1, C3 y C2) cuando es simulación automática
    if (!ms && (cId === 'C1' || cId === 'C3' || cId === 'C2')) {
      const currentWk = seasonState.currentWeek || 1;
      const status = getCompetitionWeekStatus(latestComps[cId] || currentComp, currentWk, false, latestComps, {
        seasonNumber: seasonState.season || 1,
        ignoreCalendarSchedule: gameMode === 'worldcup' && cId === 'C2'
      });
      if (!status.canPlayOrSimulate) {
        if (!targetCompId && cupAutoSim) {
          setCupAutoSim(false);
        }
        return;
      }
    }

    // Control cronológico estricto: UEL Octavos no puede disputarse si Champions League aún está en fase de grupos
    if (cId === 'C3' && currentComp.phase !== 'Dieciseisavos' && currentComp.phase !== 'Terminado') {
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
       const isWorldCup = cId === 'C2';
       const maxMatchdays = isWorldCup ? 3 : 6;
       currentComp.groups.forEach(group => {
          const groupTeams = currentComp.teams.filter(t => group.teamIds.includes(t.id));
          const currentRound = generateLeagueSchedule(groupTeams, !isWorldCup)[currentComp.matchday % maxMatchdays];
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
        const updatedComp = { 
          ...currentComp, 
          teams: updatedTeams, 
          history: [{ day: 'Jornada ' + nextMatchday, results }, ...(currentComp.history || [])], 
          matchday: nextMatchday, 
          phase: isEndOfGroups ? (newBracket.Octavos ? 'Octavos' : 'Cuartos') : 'groups', 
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

    } else {
       // Eliminatorias
       const isChampions = (cId === 'C1' || cId === 'C3' || currentComp.id === 'C1' || currentComp.id === 'C3' || currentComp.name?.includes('Champions') || currentComp.name?.includes('Europa')) && cId !== 'C2' && currentComp.id !== 'C2' && !currentComp.name?.includes('Mundial') && !currentComp.name?.includes('World');
       const isWC = cId === 'C2' || currentComp.id === 'C2' || !!currentComp.isWorldCup || currentComp.name?.includes('Mundial') || currentComp.name?.includes('World');
       const phase = currentComp.phase;
       const isVuelta = isChampions && currentComp.matchday % 2 !== 0 && phase !== 'Final';
       const isTwoLeggedRound = isChampions && phase !== 'Final' && phase !== 'TercerPuesto';
       const isDecisive = !isChampions || isVuelta || phase === 'Final' || phase === 'TercerPuesto';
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

          const isDraw = (isChampions && isVuelta && phase !== 'Final' && phase !== 'TercerPuesto')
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

       if (!isChampions || isVuelta || phase === 'Final') {
          resolvedWinners = matchesToProcess.map((m: any) => resolveKnockoutMatchWinnerId(m, isTwoLeggedRound));
          if (phase === 'Dieciseisavos') {
            nextPhase = 'Octavos';
            const repescadoTeams = (currentComp.teams || []).filter((t: any) => t.isRepesca || (t.clOrigin && t.clOrigin.includes('Repesca')));
            newBracket.Octavos = Array(8).fill(0).map((_, i) => ({
              id: 'O' + (i + 1),
              hId: resolvedWinners[i] ?? (currentComp.teams?.[i]?.id ?? (i + 1)),
              aId: repescadoTeams[i]?.id ?? (17 + i),
              sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null
            }));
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
          : (phase + (isChampions ? (isVuelta ? ' (Vuelta)' : ' (Ida)') : ''));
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
        if ((!isChampions || isVuelta || phase === 'Final') && cId === activeCompId) {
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
    if (!targetCompId && !career?.active && view !== 'careerMatch' && !(gameMode === 'worldcup' && cId === 'C2')) {
      const currentWk = seasonState.currentWeek || 1;
      const currentSeasonNum = seasonState.season || 1;
      const wcAllowedThisSeason = isWorldCupSeason(currentSeasonNum);
      const expLeagueMd = getLeagueMatchdayForWeek(currentWk);
      if (expLeagueMd !== null) {
        syncLeaguesToGlobal(LEAGUE_IDS, expLeagueMd);
      }

      // Sincronizar las copas hermanas (C1, C3 y Copa del Mundo C2) hasta currentWk
      if (cId === 'C1' || cId === 'C3' || cId === 'C2') {
        const latestExpCl = getLatestExpectedCupMatchdayUpToWeek('C1', currentWk);
        const latestExpUel = getLatestExpectedCupMatchdayUpToWeek('C3', currentWk);
        const latestExpWc = wcAllowedThisSeason ? getLatestExpectedCupMatchdayUpToWeek('C2', currentWk) : 0;
        setComps(prev => {
          const next = { ...prev };
          let changed = false;
          let c1 = next['C1'];
          let c3 = next['C3'];
          let c2 = next['C2'];
          if (cId !== 'C1') {
            if (latestExpCl > 0 && (!c1 || !c1.teams || c1.teams.length === 0)) {
              const autoData = getAutoFillData('C1', next);
              if (autoData) { c1 = { ...next['C1'], ...autoData, id: 'C1', name: 'Champions League', type: 'cup' }; changed = true; }
            }
            if (c1 && c1.teams?.length > 0 && !isCupTournamentFinished(c1) && (c1.matchday || 0) < latestExpCl) {
              let guard = 0;
              while ((c1.matchday || 0) < latestExpCl && !isCupTournamentFinished(c1) && guard++ < 20) {
                const prevMd = c1.matchday;
                c1 = simulateSingleCupStage(c1, 'C1');
                if (c1.matchday === prevMd) break;
                changed = true;
              }
            }
            if (c1) next['C1'] = c1;
          }
          if (cId !== 'C3') {
            const isClDone = !c1 || c1.phase !== 'groups' || (c1.matchday || 0) >= 6;
            if (latestExpUel > 0 && (!c3 || !c3.teams || c3.teams.length === 0)) {
              const autoData = getAutoFillData('C3', next);
              if (autoData) { c3 = { ...next['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' }; changed = true; }
            }
            if (isClDone && c1 && Array.isArray(c1.groups) && c3) {
              c3 = syncChampionsRepescadosToUEL(c1, c3);
              changed = true;
            }
            const canSimUel = !c3 || c3.phase === 'Dieciseisavos' || isClDone;
            if (c3 && c3.teams?.length > 0 && !isCupTournamentFinished(c3) && canSimUel && (c3.matchday || 0) < latestExpUel) {
              let guard = 0;
              while ((c3.matchday || 0) < latestExpUel && !isCupTournamentFinished(c3) && guard++ < 20) {
                const prevMd = c3.matchday;
                c3 = simulateSingleCupStage(c3, 'C3', c1);
                if (c3.matchday === prevMd) break;
                changed = true;
              }
            }
            if (c3) next['C3'] = c3;
          }
          if (cId !== 'C2' && wcAllowedThisSeason) {
            if (latestExpWc > 0 && (!c2 || !c2.teams || c2.teams.length === 0)) {
              const autoWc = getAutoFillData('C2', next);
              if (autoWc) { c2 = { ...next['C2'], ...autoWc, id: 'C2', name: 'Copa del Mundo', type: 'cup', isWorldCup: true, inactiveForSeason: false }; changed = true; }
            }
            if (c2 && !c2.inactiveForSeason && c2.teams?.length > 0 && !isCupTournamentFinished(c2) && (c2.matchday || 0) < latestExpWc) {
              let guard = 0;
              while ((c2.matchday || 0) < latestExpWc && !isCupTournamentFinished(c2) && guard++ < 15) {
                const prevMd = c2.matchday;
                c2 = simulateSingleCupStage(c2, 'C2');
                if (c2.matchday === prevMd) break;
                changed = true;
              }
            }
            if (c2) next['C2'] = c2;
          }
          return changed ? next : prev;
        });

        const cupAdvance = computeNextWeekAfterCupRound({
          cupId: cId as 'C1' | 'C3' | 'C2',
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
    if (activeComp.type === 'league') {
      const isDiv2Context = matchState.isDiv2Context;
      const tArray = isDiv2Context ? activeComp.teams2 : activeComp.teams;
      const tMatchday = isDiv2Context ? activeComp.matchday2 : activeComp.matchday;
      const tHistory = isDiv2Context ? activeComp.history2 : activeComp.history;

      const schedule = generateLeagueSchedule(tArray);
      const currentRound = Array.isArray(schedule) ? schedule[tMatchday] : [];

      const results = currentRound.map((m: any) => {
        if (m.homeId === matchState.home.id || m.awayId === matchState.home.id || m.homeId === matchState.away.id || m.awayId === matchState.away.id) {
          if(m.homeId === matchState.home.id) return { hId: m.homeId, aId: m.awayId, sh: matchState.scoreH, sa: matchState.scoreA };
          if(m.homeId === matchState.away.id) return { hId: m.homeId, aId: m.awayId, sh: matchState.scoreA, sa: matchState.scoreH };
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
      if (isDiv2Context) {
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

      // Simular simultáneamente la OTRA división
      const otherTeams = isDiv2Context ? activeComp.teams : activeComp.teams2;
      const otherMatchday = isDiv2Context ? activeComp.matchday : activeComp.matchday2;
      const otherHistory = isDiv2Context ? activeComp.history : activeComp.history2;
      const otherSchedule = generateLeagueSchedule(otherTeams);
      const otherNotFinished = otherMatchday < otherSchedule.length;

      if (otherTeams && otherTeams.length > 0 && otherNotFinished) {
        const otherResult = simulateDivisionMatchday(otherTeams, otherMatchday, otherHistory, activeCompId, !isDiv2Context);
        if (otherResult) {
          if (isDiv2Context) {
            playedDivUpdate.teams = otherResult.updatedTeams;
            playedDivUpdate.history = otherResult.newHistory;
            playedDivUpdate.matchday = otherResult.nextMatchday;
            playedDivUpdate.showWinner = otherResult.isFinished;
          } else {
            playedDivUpdate.teams2 = otherResult.updatedTeams;
            playedDivUpdate.history2 = otherResult.newHistory;
            playedDivUpdate.matchday2 = otherResult.nextMatchday;
            playedDivUpdate.showWinner2 = otherResult.isFinished;
          }
        }
      }

      updateActiveComp(playedDivUpdate);

      // JORNADA GLOBAL SINCRONIZADA: el resultado manual queda registrado tal cual
      // y todas las demás ligas y copas de la semana resuelven en bloque.
      const currentWk = seasonState.currentWeek || 1;
      const expLeagueMd = getLeagueMatchdayForWeek(currentWk);
      const targetLeagueMd = expLeagueMd ?? nextMatchday;
      simulateOtherLeaguesToGlobal(activeCompId, targetLeagueMd);

      const latestExpCl = getLatestExpectedCupMatchdayUpToWeek('C1', currentWk);
      const latestExpUel = getLatestExpectedCupMatchdayUpToWeek('C3', currentWk);

      if (latestExpCl > 0 || latestExpUel > 0) {
        let clWinnerToArchive: any = null;
        let finishedClComp: any = null;
        let uelWinnerToArchive: any = null;
        let finishedUelComp: any = null;

        setComps(prev => {
          let next = { ...prev };
          let c1 = next['C1'];
          if (latestExpCl > 0 && (!c1 || !c1.teams || c1.teams.length === 0)) {
            const autoData = getAutoFillData('C1', next);
            if (autoData) { c1 = { ...next['C1'], ...autoData, id: 'C1', name: 'Champions League', type: 'cup' }; }
          }
          if (c1 && c1.teams && c1.teams.length > 0 && !isCupTournamentFinished(c1) && (c1.matchday || 0) < latestExpCl) {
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
            next['C1'] = c1;
          }
          let c3 = next['C3'];
          if (latestExpUel > 0 && (!c3 || !c3.teams || c3.teams.length === 0)) {
            const autoData = getAutoFillData('C3', next);
            if (autoData) { c3 = { ...next['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' }; }
          }
          const isClDone = !c1 || c1.phase !== 'groups' || (c1.matchday || 0) >= 6;
          if (isClDone && c1 && Array.isArray(c1.groups)) {
            if (c3) {
              c3 = syncChampionsRepescadosToUEL(c1, c3);
              next['C3'] = c3;
            }
          }
          const canSimulateUelPhase = !c3 || c3.phase === 'Dieciseisavos' || isClDone;
          if (c3 && c3.teams && c3.teams.length > 0 && !isCupTournamentFinished(c3) && canSimulateUelPhase && (c3.matchday || 0) < latestExpUel) {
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
            next['C3'] = c3;
          }
          return next;
        });

        if (clWinnerToArchive && finishedClComp) {
          archiveCompetition('C1', 1, clWinnerToArchive, finishedClComp, true);
        }
        if (uelWinnerToArchive && finishedUelComp) {
          archiveCompetition('C3', 1, uelWinnerToArchive, finishedUelComp, true);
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
      ignoreCalendarSchedule: gameMode === 'worldcup' && activeComp?.id === 'C2'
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

    const ns = computeLeagueNewSeason(activeComp);
    if (!ns) return;

    const nextTeams1 = ns.teams;
    const nextTeams2 = ns.teams2;

    const seasonNow = seasonState.season || 1;
    const rec1 = buildSeasonRecord(activeComp.teams, seasonNow);
    const rec2 = buildSeasonRecord(activeComp.teams2, seasonNow);

    updateActiveComp({
      championsHistory: pushRecord(rec1, activeComp.championsHistory),
      championsHistory2: pushRecord(rec2, activeComp.championsHistory2),
      // Guardamos la tabla final terminada como "anterior competición" (una sola, reemplaza a la previa)
      previousStandings: buildStandingsSnapshot(activeComp.teams),
      previousStandings2: buildStandingsSnapshot(activeComp.teams2),
      teams: nextTeams1,
      teams2: nextTeams2,
      matchday: 0,
      matchday2: 0,
      history: [],
      history2: [],
      showWinner: false,
      showWinner2: false
    });
  };

  const handleTotalReset = (compId) => {
    setCupAutoSim(false);
    const targetCompId = compId || activeCompId;
    const defaultData = (getDefaultComps && getDefaultComps()[targetCompId]) || {};
    const prevHistory = comps[targetCompId]?.championsHistory || [];
    const prevHistory2 = comps[targetCompId]?.championsHistory2 || [];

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
        phase: 'groups',
        bracket: null,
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
        phase: 'Dieciseisavos',
        showWinner: false,
        userTeamId: uelData.teams?.[0]?.id || 1,
        championsHistory: prevHistory
      });
    } else {
      updateCompById(targetCompId, {
        teams: defaultData.teams || [],
        teams2: defaultData.teams2 || [],
        matchday: 0,
        matchday2: 0,
        history: [],
        history2: [],
        showWinner: false,
        showWinner2: false,
        phase: defaultData.phase || 'groups',
        bracket: null,
        championsHistory: prevHistory,
        championsHistory2: prevHistory2
      });
    }
    setCompView('main');
    setMatchState(null);
  };

  const compIsLeague = activeComp?.type === 'league';
  const compIsDiv2 = viewDiv === 2 && compIsLeague;
  const compCurrentTeams = compIsDiv2 ? activeComp?.teams2 : activeComp?.teams;
  const compShowWinner = compIsDiv2 ? Boolean(activeComp?.showWinner2) : Boolean(activeComp?.showWinner);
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

  const openChampionModal = (targetDiv?: 1 | 2) => {
    if (!activeComp) return;
    setChampionModalTab('stats');
    if (compIsLeague) {
      setChampionModalDiv(targetDiv ?? (compIsDiv2 ? 2 : 1));
      updateActiveComp(compIsDiv2 ? { showWinner2: true } : { showWinner: true });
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
        updateActiveComp({ showWinner: false, showWinner2: false });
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

    window.addEventListener('pointerdown', handleUserGesture, true);
    window.addEventListener('keydown', handleUserGesture, true);
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('pointerdown', handleUserGesture, true);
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
      if (compIsDiv2 && career.div === 2) return career.teamId;
      if (!compIsDiv2 && career.div === 1) return career.teamId;
    }
    if (activeCompId === 'C1' || activeCompId === 'C3' || activeCompId === 'C2') {
      const found = (activeComp?.teams || []).find((t: any) => t.name === careerTeam.name);
      return found ? found.id : null;
    }
    return null;
  }, [compIsDiv2, career.active, career.compId, career.div, career.teamId, careerTeam?.name, activeCompId, activeComp]);

  const compWinner = useMemo(() => {
    if (!activeComp || !compCurrentTeams || compCurrentTeams.length === 0) return null;
    if (compIsLeague) return compSortedTeams[0];
    return resolveCupFinalWinnerTeam(activeComp) || compCurrentTeams[0];
  }, [activeComp, compCurrentTeams, compIsLeague, compSortedTeams]);

  useEffect(() => {
    if (view !== 'competition' || !activeComp) return;
    if (activeCompId === 'C3') {
      if (!activeComp?.teams?.length || !activeComp?.bracket) {
        const uelData = getAutoFillData('C3', comps);
        if (uelData) updateActiveComp({ ...uelData, id: 'C3', name: 'UEFA Europa League', type: 'cup' });
      }
    } else if (activeCompId === 'C1') {
      if (!activeComp?.teams?.length || !activeComp?.groups) {
        const clData = getAutoFillData('C1', comps);
        if (clData) updateActiveComp({ ...clData, id: 'C1', name: 'Champions League', type: 'cup' });
      }
    } else if (!compIsLeague && activeComp.phase !== 'groups' && !activeComp.bracket && !activeComp.inactiveForSeason) {
      const newBracket = generateKnockoutBrackets(activeComp);
      if (newBracket) updateActiveComp({ bracket: newBracket });
    }
  }, [view, activeCompId, activeComp?.phase, activeComp?.bracket, activeComp?.teams?.length, activeComp?.groups, activeComp?.inactiveForSeason, compIsLeague]);

  const renderCompetitionView = () => {
    if (!activeComp) {
      return (
        <div className='flex-grow flex flex-col items-center justify-center text-center p-4'>
          <div className='w-14 h-14 bg-[#06180d]/58 rounded-md flex items-center justify-center mb-3 border border-white/10 shadow-lg'>
            <Trophy size={28} className='text-slate-400' />
          </div>
          <h2 className='text-sm sm:text-base font-black italic uppercase mb-1 text-white'>Competición no disponible</h2>
          <p className='text-[9.5px] font-bold text-slate-300 uppercase tracking-wider mb-4'>Vuelve al menú principal para seleccionar una competición.</p>
          <button data-sfx='back' onClick={() => (gameMode === 'worldcup' ? handleOpenWelcome() : setView('hub'))} className='w-full max-w-xs bg-[#06180d]/58 hover:bg-slate-800/80 border border-white/15 text-slate-100 py-2 rounded-sm text-[10px] font-black uppercase italic tracking-widest active:scale-95 transition-transform cursor-pointer'>
            {gameMode === 'worldcup' ? 'Volver al Menú Inicial' : 'Volver al Inicio'}
          </button>
        </div>
      );
    }
    const currentWeek = seasonState?.currentWeek || 1;
    const isChampionsDate = isCupDateActiveForWeek({ compId: 'C1', currentWeek, comp: comps['C1'], allComps: comps });
    const nextClWeek = getNextChampionsWeek(currentWeek);
    const isEuropaDate = isCupDateActiveForWeek({ compId: 'C3', currentWeek, comp: comps['C3'], allComps: comps });
    const nextUelWeek = getNextEuropaLeagueWeek(currentWeek);
    const hasStarted = activeComp.type === 'league' 
      ? (activeComp.matchday > 0 || activeComp.matchday2 > 0 || activeComp.history?.length > 0)
      : (activeComp.matchday > 0 || activeComp.history?.length > 0);

    const isLeague = compIsLeague;
    const isDiv2 = compIsDiv2;

    // Selectores dinámicos basados en la división actual
    const currentTeams = compCurrentTeams;
    const currentMatchday = isDiv2 ? activeComp.matchday2 : activeComp.matchday;
    const currentHistory = isDiv2 ? activeComp.history2 : activeComp.history;
    const currentShowWinner = isDiv2 ? activeComp.showWinner2 : activeComp.showWinner;

    const sortedTeams = compSortedTeams;

    const currentUserTeamId = resolvedCareerCompTeamId ?? (isDiv2 ? (activeComp.userTeamId2 || activeComp.teams2?.[0]?.id) : activeComp.userTeamId);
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
                  onClick={() => (gameMode === 'worldcup' ? handleOpenWelcome() : setView('hub'))}
                  aria-label={gameMode === 'worldcup' ? 'Volver al Menú Inicial' : 'Volver al Inicio'}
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
                      : 'Sorteo automático con clubes oficiales.'}
                  </p>
                </div>
              </div>

              <div className='grid grid-cols-3 gap-1.5'>
                <div className='bg-black/45 border border-white/10 rounded-sm px-2 py-1.5 shortland:py-1 text-center'>
                  <p className='text-xs font-black italic text-white tabular-nums leading-none'>
                    {isWorldCupLoad ? '32' : activeCompId === 'C3' ? '24' : '32'}
                  </p>
                  <p className='text-[7.5px] font-bold uppercase tracking-wider text-slate-400 mt-1'>
                    {isWorldCupLoad ? 'Selecciones' : 'Clubes'}
                  </p>
                </div>
                <div className='bg-black/45 border border-white/10 rounded-sm px-2 py-1.5 shortland:py-1 text-center'>
                  <p className='text-xs font-black italic text-cyan-300 tabular-nums leading-none'>
                    {isDormantWcOffYear ? `T.${nextWcSeason}` : isWorldCupLoad ? '8' : activeCompId === 'C3' ? 'K.O.' : '8'}
                  </p>
                  <p className='text-[7.5px] font-bold uppercase tracking-wider text-slate-400 mt-1'>
                    {isDormantWcOffYear ? 'Próx. Sede' : isWorldCupLoad ? 'Grupos A–H' : activeCompId === 'C3' ? 'Eliminatoria' : 'Grupos'}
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
                  onClick={() => (gameMode === 'worldcup' ? handleOpenWelcome() : setView('hub'))}
                  className='order-2 sm:order-1 land:order-1 bg-slate-900/90 hover:bg-slate-800 border border-white/15 text-slate-200 py-2.5 shortland:py-2 px-3 rounded-sm text-[10.5px] font-black uppercase italic tracking-wider transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer'
                >
                  <ChevronLeft size={14} className='shrink-0' /> {gameMode === 'worldcup' ? 'Menú Inicial' : 'Volver al Inicio'}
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
                      let compsState: any = null;
                      try {
                        const saved = window.localStorage.getItem(`${APP_ID}_comps`);
                        if (saved) compsState = JSON.parse(saved);
                      } catch (e) {}
                      updateActiveComp({ ...getAutoFillData(activeCompId, compsState || comps || getDefaultComps()), inactiveForSeason: false });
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

      if (activeComp.phase === 'groups' && Array.isArray(activeComp.groups)) {
        const isWC = activeCompId === 'C2';
        const group = safeUserId != null
          ? activeComp.groups.find(g => Array.isArray(g?.teamIds) && g.teamIds.includes(safeUserId))
          : null;
        if (group) {
          const round = generateLeagueSchedule(safeCompTeams.filter(t => Array.isArray(group.teamIds) && group.teamIds.includes(t.id)), !isWC)[activeComp.matchday % (isWC ? 3 : 6)] || [];
          return round.find(m => m.homeId === safeUserId || m.awayId === safeUserId) || round[0] || null;
        }
        for (const g of activeComp.groups) {
          if (!Array.isArray(g?.teamIds)) continue;
          const m = (generateLeagueSchedule(safeCompTeams.filter(t => g.teamIds.includes(t.id)), !isWC)[activeComp.matchday % (isWC ? 3 : 6)] || [])[0];
          if (m) return m;
        }
      } else if (activeComp.bracket) {
        const phaseRaw = activeComp.bracket[activeComp.phase];
        const matchArray = (Array.isArray(phaseRaw) ? phaseRaw : [phaseRaw]).filter(Boolean);
        const isVuelta = (activeCompId === 'C1' || activeCompId === 'C3') && activeComp.matchday % 2 !== 0 && activeComp.phase !== 'Final';
        const userMatch = safeUserId != null
          ? matchArray.find(m => m && (m.hId === safeUserId || m.aId === safeUserId))
          : null;
        if (userMatch) return (isVuelta && userMatch.sh2 === null) || (!isVuelta && userMatch.sh === null) ? userMatch : null;
        return matchArray.find(m => m && (isVuelta ? m.sh2 === null : m.sh === null)) || null;
      }
      return null;
    };

    const currentMatch = getGroupMatch();
    let homeId = currentMatch?.homeId || currentMatch?.hId;
    let awayId = currentMatch?.awayId || currentMatch?.aId;

    if ((activeCompId === 'C1' || activeCompId === 'C3') && activeComp.matchday % 2 !== 0 && activeComp.phase !== 'Final' && activeComp.phase !== 'groups' && currentMatch?.hId) {
      const temp = homeId; homeId = awayId; awayId = temp;
    }

    const homeTeam = currentTeams.find(t => t.id === homeId);
    const awayTeam = currentTeams.find(t => t.id === awayId);

    // Sistema de validación de ascensos (solo Ligas)
    const isMax1 = isLeague && activeComp.teams && activeComp.matchday >= generateLeagueSchedule(activeComp.teams).length;
    const isMax2 = isLeague && activeComp.teams2 && activeComp.matchday2 >= generateLeagueSchedule(activeComp.teams2).length;
    const readyForPromotion = isLeague && (isMax1 || isMax2);
    // La nueva temporada global sólo está completa cuando TODAS las ligas y las finales europeas (UCL y UEL) y un Mundial activo concluyeron.
    const seasonReadyForNewSeason = isGlobalSeasonComplete({
      currentWeek,
      comps,
      allLeaguesFinished,
      gameMode
    }) || (allLeaguesFinished && championsFinished && uelFinished && !isWorldCupActive(comps?.['C2']));
    const leagueTotal = isLeague ? divTotalRounds(currentTeams) : 0;
    const leagueDivDone = isLeague && leagueTotal > 0 && currentMatchday >= leagueTotal;
    const canPlayGlobalMatchday = isLeague ? (!leagueDivDone && currentMatchday < globalMatchday) : true;
    const compWeekStatus = getCompetitionWeekStatus(activeComp, currentWeek, isDiv2, comps, {
      seasonNumber: seasonState?.season || 1,
      ignoreCalendarSchedule: gameMode === 'worldcup' && activeCompId === 'C2'
    });
    const leaguePendingNow = isLeague && leaguePendingAt(activeComp, globalMatchday) && compWeekStatus.canPlayOrSimulate;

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
                {activeComp.phase === 'Final' ? '🏆 Gran Final' : activeComp.phase === 'TercerPuesto' ? '🥉 3º Puesto' : isLeague || activeComp.phase === 'groups' ? `📅 Jornada ${currentMatchday + 1}` : `⚔️ ${activeComp.phase}${(activeCompId === 'C1' || activeCompId === 'C3') ? (activeComp.matchday % 2 === 0 ? ' — Ida' : ' — Vuelta') : ''}`}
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
                {matchState.logs.map((log, i) => (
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

        {/* SAVE MODAL */}
        {/* SAVE MODAL */}
        <AnimatePresence>
          {showSaveModal && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.12 }} className='fixed top-3 right-3 z-[80]'>
              <div className='bg-[#06180d]/85 px-3 py-2 rounded-md border border-emerald-400/50 shadow-[0_8px_24px_rgba(0,0,0,0.65)] flex items-center gap-2'>
                <div className='w-6 h-6 bg-emerald-500/25 border border-emerald-400/40 rounded-sm flex items-center justify-center'>
                  <Check size={13} className='text-emerald-300' />
                </div>
                <div>
                  <p className='text-[10px] font-black uppercase italic text-white leading-none'>¡Guardado!</p>
                  <p className='text-[7.5px] font-bold text-emerald-300 uppercase tracking-wider mt-0.5'>Progreso almacenado</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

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
                        🛡️ Obtienes plaza de repesca para disputar la <span className='font-black text-amber-300'>UEFA Europa League</span>.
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
                            let found = uelTeams.find((t: any) => t.name === uTeam?.name || t.id === uTeam?.id);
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
                {isLeague ? (
                  <div className='space-y-2'>
                    <p className='text-[11px] font-bold text-slate-200'>Se reiniciarán <span className='text-white'>ambas divisiones</span> de {activeComp.name}:</p>
                    <div className='grid grid-cols-2 gap-2'>
                      <div className='bg-blue-900/30 border border-blue-500/25 px-2.5 py-1.5 rounded-sm'>
                        <p className='text-[9px] font-black text-blue-400 uppercase'>1ª División</p>
                        <p className='text-[8.5px] text-slate-300 font-bold'>Jornada {activeComp.matchday}</p>
                      </div>
                      <div className='bg-emerald-900/30 border border-emerald-500/25 px-2.5 py-1.5 rounded-sm'>
                        <p className='text-[9px] font-black text-emerald-400 uppercase'>2ª División</p>
                        <p className='text-[8.5px] text-slate-300 font-bold'>Jornada {activeComp.matchday2 || 0}</p>
                      </div>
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
            championsHistory={(isLeague ? (isDiv2 ? activeComp?.championsHistory2 : activeComp?.championsHistory) : activeComp?.championsHistory) || []}
            archive={archive}
            comps={comps}
            title={`Palmarés · ${activeComp?.name || 'Competición'}${isLeague ? ` · ${isDiv2 ? '2ª' : '1ª'} Div.` : ''}`}
            compId={activeCompId}
            div={isLeague && isDiv2 ? 2 : 1}
            showTopWinners={true}
            onClose={() => setShowChampionsHistory(false)}
          />
        )}

        {/* NEWS MODAL */}

        <AnimatePresence>
          {showNewsModal && (() => {
            const currentMd = isDiv2 ? (activeComp.matchday2 || 0) : (activeComp.matchday || 0);
            const currentTms = isDiv2 ? (activeComp.teams2 || []) : (activeComp.teams || []);
            const currentHist = isDiv2 ? (activeComp.history2 || []) : (activeComp.history || []);
            const currentSched = currentTms.length > 0 ? generateLeagueSchedule(currentTms) : [];
            const newsItems = generateNews(
              currentTms,
              activeComp.teams2 || [],
              currentMd,
              activeComp.type,
              activeComp.name,
              currentHist,
              currentSched,
              activeComp.phase
            );
            return (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }} className='fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4 bg-black/55' onClick={() => setShowNewsModal(false)}>
                <motion.div initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 12, opacity: 0 }} transition={{ duration: 0.12 }} onClick={e => e.stopPropagation()} className='bg-[#06180d]/84 sim-modal-shell w-full max-w-2xl rounded-md border border-amber-500/30 shadow-2xl relative overflow-hidden max-h-[90dvh] shortland:max-h-[96dvh] flex flex-col'>
                  <div className='absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-amber-500 to-transparent' />
                  <div className='p-3 sm:p-4 shortland:p-2.5 flex flex-col flex-1 min-h-0'>
                    <div className='flex items-center justify-between mb-2.5 shortland:mb-1.5 shrink-0'>
                      <div className='flex items-center gap-2'>
                        <div className='w-8 h-8 bg-amber-500/20 rounded-sm border border-amber-400/35 flex items-center justify-center'>
                          <FmPressIcon size={17} className='text-amber-300' />
                        </div>
                        <div>
                          <h2 className='text-sm sm:text-base font-black italic uppercase text-white'>Noticias</h2>
                          <p className='text-[8.5px] font-bold text-slate-400 uppercase tracking-widest'>Jornada {isDiv2 ? (activeComp.matchday2 || 0) : (activeComp.matchday || 0)} · {activeComp.name}</p>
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
              championModalDiv={championModalDiv as 1 | 2}
              setChampionModalDiv={(d) => setChampionModalDiv(d)}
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

        {/* HEADER COMPACTO HORIZONTAL */}
        <header className='flex items-center justify-between gap-2 cn-stadium-panel px-2.5 py-1.5 shortland:px-2 shortland:py-1 rounded-lg shrink-0'>
          <div className='flex items-center gap-2 min-w-0'>
            <button
              data-sfx='back'
              onClick={() => {
                setCupAutoSim(false);
                if (gameMode === 'worldcup') {
                  handleOpenWelcome();
                } else {
                  setView('hub');
                }
              }}
              aria-label={gameMode === 'worldcup' ? 'Volver al menú inicial' : 'Volver al menú principal'}
              className='p-1.5 bg-[#041109]/85 hover:bg-slate-800 rounded-md text-amber-300 hover:text-white border border-amber-400/35 active:scale-95 transition-all shrink-0'
              title={gameMode === 'worldcup' ? 'Volver al Menú Inicial' : 'Volver al Menú Principal'}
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
            <div className='hidden sm:block min-w-0'>
              <h2 className='text-xs sm:text-sm font-black italic uppercase drop-shadow-md text-white leading-tight break-words'>{activeComp?.name}</h2>
              <span className='text-[8.5px] font-black text-emerald-300 uppercase tracking-widest block leading-tight break-words'>
                {isLeague
                  ? `Temp. ${seasonState.season} · J.Global ${globalMatchday} · ${isDiv2 ? '2ª Div' : '1ª Div'}`
                  : gameMode === 'worldcup' && activeCompId === 'C2'
                    ? `Edición ${Math.max(1, seasonState.season || 1, activeComp?.season || 1)} · ${cupTournamentEnded ? '🏆 Torneo Finalizado' : formatCupPhaseLabel(activeComp.phase)}`
                    : (cupTournamentEnded ? '🏆 Torneo Finalizado' : formatCupPhaseLabel(activeComp.phase))}
              </span>
            </div>
          </div>

          <div className='flex items-center gap-1.5 shrink-0'>
            {isLeague && (
              <div className='flex bg-[#041109]/85 p-0.5 rounded-md border border-white/15 mr-0.5'>
                <button onClick={() => setViewDiv(1)} className={`px-2 py-1 text-[9px] font-black uppercase italic rounded-sm transition-all border ${!isDiv2 ? 'bg-[#0c321c] text-white border-emerald-400/50 shadow-sm' : 'text-slate-300 hover:text-white border-transparent'}`}>1ª Div</button>
                <button onClick={() => setViewDiv(2)} className={`px-2 py-1 text-[9px] font-black uppercase italic rounded-sm transition-all border ${isDiv2 ? 'bg-[#08262e] text-cyan-200 border-cyan-400/50 shadow-sm' : 'text-slate-300 hover:text-white border-transparent'}`}>2ª Div</button>
              </div>
            )}
            <MusicTriggerButton compact />
            <button
              onClick={() => setShowChampionsHistory(true)}
              className='flex items-center gap-1 px-2 py-1.5 bg-amber-400/15 text-amber-300 rounded-md border border-amber-300/35 text-[9px] font-black uppercase tracking-wider active:scale-95 transition-all shadow shrink-0'
              title='Palmarés e Historial'
            >
              <FmTrophyLaurelIcon size={14} className='text-amber-300' /> <span className='hidden sm:inline'>Palmarés</span>
            </button>
            <button
              onClick={manualSave}
              className='p-1.5 bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/35 rounded-md border border-cyan-400/35 active:scale-95 shrink-0'
              title='Guardar Estado'
            >
              <Save size={14}/>
            </button>
          </div>
        </header>

        {/* WORKSPACE FTS / FM FIJO: RAIL LATERAL IZQUIERDO EN HORIZONTAL (land:) + DOCK INFERIOR EN VERTICAL */}
        <div className='flex-1 min-h-0 flex flex-col land:flex-row gap-1.5 overflow-hidden'>

          {/* RAIL DE NAVEGACIÓN LATERAL FTS */}
          <nav className='order-last land:order-first land:w-[132px] shortland:w-[108px] lg:w-[152px] shrink-0 land:h-full land:min-h-0 land:overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar cn-stadium-panel p-1 sm:p-1.5 shortland:p-1 rounded-lg'>
            <div className={`grid ${activeComp.type !== 'league' ? 'grid-cols-7' : 'grid-cols-6'} land:grid-cols-1 gap-1`}>
              <button onClick={() => setCompView('stats')} className='flex land:flex-row flex-col items-center land:justify-start justify-center gap-0.5 land:gap-2 px-1 land:px-2.5 shortland:px-1.5 py-1.5 shortland:py-1 rounded-md bg-[#061d10]/55 hover:bg-amber-500/20 border border-emerald-400/20 hover:border-amber-400/45 text-white transition-colors duration-150 active:scale-95'>
                <BarChart3 size={13} className='text-amber-400 shrink-0' />
                <span className='text-[8px] land:text-[9.5px] shortland:text-[9px] font-black uppercase italic tracking-wider whitespace-nowrap'>Tabla</span>
              </button>
              <button onClick={() => setCompView('calendar')} className='flex land:flex-row flex-col items-center land:justify-start justify-center gap-0.5 land:gap-2 px-1 land:px-2.5 shortland:px-1.5 py-1.5 shortland:py-1 rounded-md bg-[#061d10]/55 hover:bg-blue-500/20 border border-emerald-400/20 hover:border-blue-400/45 text-white transition-colors duration-150 active:scale-95'>
                <Calendar size={13} className='text-blue-400 shrink-0' />
                <span className='text-[8px] land:text-[9.5px] shortland:text-[9px] font-black uppercase italic tracking-wider whitespace-nowrap'>Fechas</span>
              </button>
              <button onClick={() => setCompView('results')} className='flex land:flex-row flex-col items-center land:justify-start justify-center gap-0.5 land:gap-2 px-1 land:px-2.5 shortland:px-1.5 py-1.5 shortland:py-1 rounded-md bg-[#061d10]/55 hover:bg-yellow-500/20 border border-emerald-400/20 hover:border-yellow-400/45 text-white transition-colors duration-150 active:scale-95'>
                <History size={13} className='text-yellow-400 shrink-0' />
                <span className='text-[8px] land:text-[9.5px] shortland:text-[9px] font-black uppercase italic tracking-wider whitespace-nowrap'>Result.</span>
              </button>
              {activeComp.type !== 'league' && (
                <button onClick={() => setCompView('bracket')} className='flex land:flex-row flex-col items-center land:justify-start justify-center gap-0.5 land:gap-2 px-1 land:px-2.5 shortland:px-1.5 py-1.5 shortland:py-1 rounded-md bg-[#061d10]/55 hover:bg-purple-500/20 border border-emerald-400/20 hover:border-purple-400/45 text-white transition-colors duration-150 active:scale-95'>
                  <Swords size={13} className='text-purple-400 shrink-0' />
                  <span className='text-[8px] land:text-[9.5px] shortland:text-[9px] font-black uppercase italic tracking-wider whitespace-nowrap'>Llaves</span>
                </button>
              )}
              <button onClick={() => setCompView('teamSelect')} className='flex land:flex-row flex-col items-center land:justify-start justify-center gap-0.5 land:gap-2 px-1 land:px-2.5 shortland:px-1.5 py-1.5 shortland:py-1 rounded-md bg-[#061d10]/55 hover:bg-cyan-500/20 border border-emerald-400/20 hover:border-cyan-400/45 text-white transition-colors duration-150 active:scale-95'>
                <Users size={13} className='text-cyan-400 shrink-0' />
                <span className='text-[8px] land:text-[9.5px] shortland:text-[9px] font-black uppercase italic tracking-wider whitespace-nowrap'>Club</span>
              </button>
              <button onClick={() => setShowNewsModal(true)} className='flex land:flex-row flex-col items-center land:justify-start justify-center gap-0.5 land:gap-2 px-1 land:px-2.5 shortland:px-1.5 py-1.5 shortland:py-1 rounded-md bg-[#061d10]/55 hover:bg-orange-500/20 border border-emerald-400/20 hover:border-orange-400/45 text-white transition-colors duration-150 active:scale-95'>
                <FmPressIcon size={14} className='text-orange-300' />
                <span className='text-[8px] land:text-[9.5px] shortland:text-[9px] font-black uppercase italic tracking-wider whitespace-nowrap'>Prensa</span>
              </button>
              <button onClick={() => setCompView('config')} className='flex land:flex-row flex-col items-center land:justify-start justify-center gap-0.5 land:gap-2 px-1 land:px-2.5 shortland:px-1.5 py-1.5 shortland:py-1 rounded-md bg-[#061d10]/55 hover:bg-indigo-500/20 border border-emerald-400/20 hover:border-indigo-400/45 text-white transition-colors duration-150 active:scale-95'>
                <Settings size={13} className='text-indigo-300 shrink-0' />
                <span className='text-[8px] land:text-[9.5px] shortland:text-[9px] font-black uppercase italic tracking-wider whitespace-nowrap'>Ajustes</span>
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
                    <div className='flex items-center gap-1.5 flex-wrap'>
                      <p className='text-[8.5px] font-black uppercase tracking-widest text-emerald-400'>🌎 T.{seasonState.season} · J.Global {globalMatchday}</p>
                      <span className='text-[8.5px] font-black uppercase italic text-white leading-tight break-words'>· {leagueProgressLabel(activeComp, globalMatchday)}</span>
                    </div>
                    <p className='text-[9px] font-bold uppercase tracking-wider text-slate-300 mt-0.5 leading-tight break-words'>
                      {leagueDivDone ? `${isDiv2 ? '2ª' : '1ª'} Div. finalizada` : `${isDiv2 ? '2ª' : '1ª'} Div: Jornada ${Math.min(currentMatchday + 1, leagueTotal || 1)}/${leagueTotal}`}
                      {!leaguePendingNow && !allLeaguesFinished && (
                        <span className='text-emerald-400 ml-1.5'>
                          · ✓ {pendingLeagueIds.length === 0 ? `J.${globalMatchday - 1} ok` : `J.${globalMatchday} resuelta`}
                        </span>
                      )}
                    </p>
                  </div>
                  {leaguePendingNow && (
                    <button data-sfx='action' onClick={() => simulateLeagueToGlobal(activeCompId)} className='bg-slate-800/80 hover:bg-slate-700/80 px-2.5 py-1 rounded-md text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center gap-1 border border-white/15 text-slate-200 shrink-0'>
                      <Dices size={12} className='text-slate-300' /> Simular
                    </button>
                  )}
                </div>
                {readyForPromotion && !leagueDivDone && !currentShowWinner && (
                  <button
                    type='button'
                    onClick={() => openChampionModal(isDiv2 ? 1 : 2)}
                    className='mt-1.5 w-full py-1.5 px-2.5 rounded-md bg-yellow-500/15 hover:bg-yellow-500/25 border border-yellow-400/35 text-yellow-200 text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5'
                  >
                    <Trophy size={12} className='text-yellow-400' /> Ver Campeón de {isDiv2 ? '1ª' : '2ª'} División
                  </button>
                )}
              </section>
            )}

            {/* BANNER INFORMATIVO UEFA EUROPA LEAGUE */}
            {activeCompId === 'C3' && !cupTournamentEnded && (
              <div className='bg-gradient-to-r from-amber-950/48 via-[#061d10]/52 to-orange-950/48 rounded-lg p-2.5 border border-amber-500/35 shadow-lg flex items-center gap-2.5'>
                <div className='w-7 h-7 rounded-md bg-amber-500/20 flex items-center justify-center border border-amber-500/40 text-amber-300 shrink-0'>
                  <CompetitionLogo compId='C3' size={16} showBackground={false} />
                </div>
                <div className='min-w-0 flex-1 text-[9.5px] text-slate-300 leading-snug'>
                  <p className='text-amber-300 font-black uppercase text-[9.5px]'>Eliminatoria Directa</p>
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

            {/* AVISO DE SORTEO AUTOMÁTICO COPA DEL MUNDO Y ACCESO DIRECTO PARA ANEXAR PAÍSES */}
            {activeCompId === 'C2' && !cupTournamentEnded && (activeComp.matchday || 0) === 0 && (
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
                          setCareer(c => (c.active && c.compId === 'C2'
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
                    <Trophy size={11} className='text-yellow-400' /> Liga Finalizada · {isDiv2 ? '2ª Div' : '1ª Div'}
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
                    onClick={() => openChampionModal(isDiv2 ? 2 : 1)}
                    className='w-full py-2 px-3 rounded-md bg-gradient-to-r from-yellow-500/25 to-amber-500/25 hover:from-yellow-500/35 hover:to-amber-500/35 border border-yellow-400/50 text-yellow-200 text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-2 shadow'
                  >
                    <Sparkles size={13} className='text-yellow-300' /> Ver Campeón y Ascensos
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

                  {readyForPromotion && (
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
                              updateActiveComp({ showWinner: false, showWinner2: false });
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
                              updateActiveComp({ showWinner: false, showWinner2: false });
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
                              updateActiveComp({ showWinner: false, showWinner2: false });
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

                <button
                  onClick={() => {
                    if (gameMode !== 'worldcup' && (activeCompId === 'C1' || activeCompId === 'C3' || activeCompId === 'C2') && seasonReadyForNewSeason) {
                      startNewGlobalSeason();
                    } else {
                      handleTotalReset(activeCompId);
                    }
                  }}
                  className='w-full py-2 rounded-md cn-primary-cta font-black uppercase italic tracking-wider text-[10px] shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5'
                >
                  <RotateCcw size={13} className='text-emerald-300' /> {gameMode !== 'worldcup' && (activeCompId === 'C1' || activeCompId === 'C3' || activeCompId === 'C2') && seasonReadyForNewSeason ? 'Iniciar Nueva Temporada Global' : activeCompId === 'C2' ? 'Iniciar Nueva Copa del Mundo' : 'Iniciar Nueva Edición'}
                </button>
              </section>
            )}

            {/* PRÓXIMO PARTIDO ACTIVO */}
            {!currentShowWinner && !cupTournamentEnded && !leagueDivDone && currentMatch && (
              <section className='cn-stadium-panel rounded-lg p-2 sm:p-2.5 shadow-[0_12px_28px_rgba(4,20,10,0.45)] relative overflow-hidden border-amber-400/35'>
                {/* VS HORIZONTAL COMPACTO EN LANDSCAPE PARA GARANTIZAR 100% BOTONES VISIBLES */}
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
                          {activeCompId === 'C2' || activeComp.isWorldCup
                            ? (gameMode === 'worldcup' ? 'Copa del Mundo · Directa' : '32 Selecciones')
                            : `Sem. ${currentWeek}/42`}
                        </span>
                      </div>

                      <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5'>
                        <button onClick={() => startMatch(homeId, awayId, isDiv2)} className='cn-primary-cta py-2 px-2.5 rounded-md text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-colors flex flex-col items-center justify-center'>
                          <span className='leading-tight break-words max-w-full'>{activeComp.phase === 'Final' ? 'Gran Final' : activeComp.phase === 'TercerPuesto' ? 'Partido por 3º Puesto' : ('Jugar ' + (isLeague || activeComp.phase === 'groups' ? 'Jornada ' + (currentMatchday + 1) : activeComp.phase + (activeCompId === 'C1' ? (activeComp.matchday % 2 === 0 ? ' (Ida)' : ' (Vuelta)') : '')))}</span>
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
                            <Dices size={13} className='text-slate-300' /> Simular {activeComp.phase === 'groups' ? 'Jornada' : 'Ronda'}
                          </button>
                        )}

                        {!isLeague && activeCompId === 'C2' && gameMode === 'worldcup' && (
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
          </div>

          {/* COLUMNA DERECHA: CLASIFICACIÓN EN VIVO / GRUPOS / ELIMINATORIAS */}
          <div className='flex-1 min-h-0 flex flex-col overflow-hidden land:col-span-6 land:h-full'>
            {isLeague && (
              <section className='flex-1 min-h-0 flex flex-col cn-stadium-panel rounded-lg p-2.5 shortland:p-2 shadow-lg overflow-hidden'>
                <div className='flex items-center justify-between gap-2 mb-1.5 pb-1 border-b border-white/10 shrink-0'>
                  <h3 className='text-[10px] font-black uppercase text-slate-100 flex items-center gap-1.5 leading-tight break-words'><BarChart3 size={13} className='text-emerald-400 shrink-0' /> Clasificación {isDiv2 ? '2ª' : '1ª'} Div.</h3>
                  <button onClick={() => setCompView('stats')} className='shrink-0 rounded-sm border border-sky-400/30 bg-sky-500/15 px-2 py-0.5 text-[8.5px] font-black uppercase tracking-wider text-sky-300 active:scale-95'>
                    Tabla Completa
                  </button>
                </div>

                <div className='space-y-1 flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar pr-0.5'>
                  <div className='grid grid-cols-[20px_1fr_28px_32px_36px] gap-1.5 px-2 pb-1 text-[8.5px] font-black uppercase text-slate-300 border-b border-white/10 sticky top-0 bg-[#062212]/90 z-10'>
                    <span>#</span>
                    <span>Club</span>
                    <span className='text-center'>PJ</span>
                    <span className='text-center'>DG</span>
                    <span className='text-right text-emerald-400'>PTS</span>
                  </div>
                  {sortedTeams.map((t, i) => (
                    <div key={t.id} className={'grid grid-cols-[20px_1fr_28px_32px_36px] items-center gap-1.5 px-2 py-1 rounded-sm ' + (t.id === activeComp.userTeamId ? 'bg-blue-600/35 border border-blue-400/45' : (isDiv2 && i < 3 ? 'bg-emerald-900/25 border border-emerald-500/20' : 'bg-black/30'))}>
                      <span className={'text-[9.5px] font-black italic tabular-nums ' + (isDiv2 && i < 3 ? 'text-emerald-400' : 'text-slate-300')}>{i+1}</span>
                      <div className='flex items-center gap-1.5 min-w-0'>
                        <Shield color1={t?.color1} color2={t?.color2} initial={t?.name} size='xs' isFlag={t?.isFlag} />
                        <span className='text-[10px] font-bold uppercase italic text-white leading-tight break-words'>{t?.name}</span>
                      </div>
                      <span className='text-[9.5px] font-bold text-slate-300 text-center tabular-nums'>{t.p}</span>
                      <span className='text-[9.5px] font-bold text-slate-300 text-center tabular-nums'>{t.gf - t.ga}</span>
                      <span className='text-[9.5px] font-black text-emerald-400 text-right tabular-nums'>{t.pts}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {activeComp.type !== 'league' && activeComp.phase === 'groups' && Array.isArray(activeComp.groups) && activeCompId !== 'C3' && (
              <div className='flex-1 min-h-0 flex flex-col cn-stadium-panel rounded-lg p-2.5 shortland:p-2 shadow-lg overflow-hidden'>
                <div className='flex items-center justify-between mb-1.5 pb-1 border-b border-white/10 shrink-0'>
                  <h3 className='text-[10px] font-black uppercase text-blue-300 flex items-center gap-1.5'><ShieldIcon size={12} /> Grupos en Vivo</h3>
                  <button onClick={() => setCompView('stats')} className='text-[8.5px] font-black uppercase text-sky-300 bg-sky-500/15 px-2 py-0.5 rounded-sm border border-sky-400/30'>Detalle</button>
                </div>
                <div className='grid grid-cols-1 sm:grid-cols-2 land:grid-cols-1 xl:grid-cols-2 gap-1.5 flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar pr-0.5'>
                  {activeComp.groups.map((group, gi) => {
                    const isCL = activeCompId === 'C1';
                    const sortedGroupTeams = sortStandings((activeComp.teams || []).filter(t => Array.isArray(group?.teamIds) && group.teamIds.includes(t.id)));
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

            {activeComp.type !== 'league' && activeComp.phase !== 'groups' && activeComp.bracket && (() => {
              const bracketPhaseKey = cupTournamentEnded || activeComp.phase === 'Terminado' ? 'Final' : activeComp.phase;
              const phaseMatches = activeComp.bracket[bracketPhaseKey];
              return (
              <section className='flex-1 min-h-0 flex flex-col cn-stadium-panel rounded-lg p-2.5 shortland:p-2 shadow-lg overflow-hidden'>
                <div className='flex items-center justify-between mb-1.5 shrink-0'>
                  <div>
                    <p className='text-[8.5px] font-black uppercase tracking-widest text-amber-400'>
                      {activeCompId === 'C3' ? 'UEFA Europa League' : cupTournamentEnded ? 'Cuadro Final' : 'Eliminatorias'}
                    </p>
                    <h3 className='text-xs font-black uppercase italic text-white flex items-center gap-1.5'>
                      <Swords size={12} className='text-amber-400' />
                      {cupTournamentEnded
                        ? 'Final · Torneo Concluido'
                        : bracketPhaseKey === 'Dieciseisavos' ? 'Dieciseisavos (1/16)' :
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
                      const h = activeComp.teams?.find(t => t.id === m.hId);
                      const a = activeComp.teams?.find(t => t.id === m.aId);
                      const isTwoLegged = (activeCompId === 'C1' || activeCompId === 'C3') && bracketPhaseKey !== 'Final' && bracketPhaseKey !== 'TercerPuesto';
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

        {/* SUBVISTAS EN VENTANA MODAL CON SCROLL INTERNO */}
        <AnimatePresence>
          {compView === 'stats' && (
            <GameModal
              title={`Estadísticas ${isDiv2 ? '(2ª Div)' : ''}`}
              subtitle={activeComp?.name}
              onClose={() => setCompView('main')}
              maxWidth='max-w-4xl'
              headerRight={isLeague ? (() => {
                const showingPrev = standingsView === 'previous';
                return (
                  <div className='flex gap-1 bg-[#041109]/90 p-0.5 rounded-sm border border-white/10'>
                    <button onClick={() => setStandingsView('current')} className={`px-2 py-1 text-[8.5px] font-black uppercase italic rounded-xs transition-all cursor-pointer border ${!showingPrev ? 'bg-[#0c321c] text-white border-emerald-400/50 shadow-sm' : 'text-slate-400 hover:text-white border-transparent'}`}>Actual</button>
                    <button onClick={() => setStandingsView('previous')} className={`px-2 py-1 text-[8.5px] font-black uppercase italic rounded-xs transition-all cursor-pointer border ${showingPrev ? 'bg-[#241c09] text-amber-200 border-amber-400/50 shadow-sm' : 'text-slate-400 hover:text-white border-transparent'}`}>Anterior</button>
                  </div>
                );
              })() : undefined}
            >

        {isLeague && standingsView === 'previous' && !((isDiv2 ? activeComp.previousStandings2 : activeComp.previousStandings) || []).length && (
          <div className='bg-[#06180d]/54 border border-white/10 rounded-md p-4 text-center text-[10px] font-bold uppercase italic text-slate-400'>No hay una competición anterior disponible.</div>
        )}

        {isLeague ? (
          (standingsView === 'previous' && !((isDiv2 ? activeComp.previousStandings2 : activeComp.previousStandings) || []).length) ? null :
          <div className='bg-[#06180d]/56 rounded-md border border-emerald-400/20 overflow-x-auto custom-scrollbar relative shadow-lg'>

            <table className='w-full text-left border-collapse min-w-[680px]'>
              <thead className='bg-[#092214] sticky top-0 z-50 shadow-md'>
                <tr className='text-[9.5px] font-black uppercase italic text-slate-400'>
                  <th className='px-2.5 py-2 sticky z-50 bg-[#092214]' style={{ left: 0, minWidth: '36px' }}>Pos</th>
                  <th className='px-2.5 py-2 sticky z-50 bg-[#092214]' style={{ left: '36px', minWidth: '184px' }}>Equipo</th>
                  <th className='px-2.5 py-2 sticky z-50 bg-[#092214] text-center border-r border-white/10' style={{ left: '220px', minWidth: '38px' }}>PJ</th>
                  <th className='px-2 py-2 text-center'>G</th><th className='px-2 py-2 text-center'>E</th><th className='px-2 py-2 text-center'>P</th><th className='px-2 py-2 text-center'>GF</th><th className='px-2 py-2 text-center'>GC</th><th className='px-2 py-2 text-center'>DG</th><th className='px-2.5 py-2 text-center text-emerald-400'>Pts</th><th className='px-2.5 py-2 text-center' style={{ minWidth: '110px' }}>Últ. 5</th>
                </tr>
              </thead>
              <tbody className='divide-y divide-white/5'>
                {(() => {
                  const prevTable = (isDiv2 ? activeComp.previousStandings2 : activeComp.previousStandings) || [];
                  const rows = standingsView === 'previous' ? prevTable : sortedTeams;
                  return Array.isArray(rows) && rows.map((t, i) => {
                  const isUser = standingsView !== 'previous' && t.id === activeComp.userTeamId;
                  const isPromo = standingsView !== 'previous' && isDiv2 && i < 3;
                  const isRelegation = standingsView !== 'previous' && !isDiv2 && i >= rows.length - 3;
                  const rowBg = isUser ? 'bg-blue-600/30' : (isPromo ? 'bg-emerald-900/20' : (isRelegation ? 'bg-red-900/20' : ''));

                  return (
                    <tr key={t.id} className={rowBg}>
                      <td className={'px-2.5 py-2 text-[10.5px] font-black italic sticky z-40 bg-[#092214] ' + (isPromo ? 'text-emerald-400' : isRelegation ? 'text-red-400' : 'text-slate-300')} style={{ left: 0 }}>{i+1}</td>
                      <td className='px-2.5 py-2 flex items-center gap-2 sticky z-40 bg-[#092214]' style={{ left: '36px', minWidth: '184px' }}><Shield color1={t?.color1} color2={t?.color2} initial={t?.name} size='xs' isFlag={t?.isFlag} /><span className='text-[10.5px] font-bold uppercase italic whitespace-nowrap leading-tight'>{t?.name}</span></td>
                      <td className='px-2.5 py-2 text-center text-[10.5px] font-bold sticky z-40 bg-[#092214] border-r border-white/10' style={{ left: '220px' }}>{t.p}</td>
                      <td className='px-2 py-2 text-center text-[10.5px] font-bold'>{t.w}</td><td className='px-2 py-2 text-center text-[10.5px] font-bold'>{t.d}</td><td className='px-2 py-2 text-center text-[10.5px] font-bold'>{t.l}</td><td className='px-2 py-2 text-center text-[10.5px] font-bold'>{t.gf}</td><td className='px-2 py-2 text-center text-[10.5px] font-bold'>{t.ga}</td><td className='px-2 py-2 text-center text-[10.5px] font-bold'>{t.gf - t.ga}</td><td className='px-2.5 py-2 text-center text-[10.5px] font-black text-emerald-400'>{t.pts}</td><td className='px-2.5 py-2'><FormBadges form={standingsView === 'previous' ? [] : getLast5(t.id, currentHistory)} /></td>
                    </tr>
                  )
                });
                })()}

              </tbody>
            </table>
          </div>
        ) : activeCompId === 'C3' ? (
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
            {(activeComp.groups || []).map((group, gi) => (
              <div key={gi} className='bg-[#06180d]/56 rounded-md border border-emerald-400/20 overflow-x-auto custom-scrollbar relative shadow-lg'>
                <div className='bg-[#092214] px-2.5 py-1.5 border-b border-white/10 sticky left-0 z-50'><h3 className='text-[10px] font-black uppercase text-blue-400 flex items-center gap-1.5'><ShieldIcon size={11} /> {group.name}</h3></div>
                <table className='w-full text-left border-collapse min-w-[680px]'>
                  <thead className='bg-[#092214] sticky top-0 z-50'>
                    <tr className='text-[8px] font-black uppercase italic text-slate-400'>
                      <th className='px-2 py-1.5 sticky z-50 bg-[#092214]' style={{ left: 0, minWidth: '36px' }}>Pos</th>
                      <th className='px-2 py-1.5 sticky z-50 bg-[#092214]' style={{ left: '36px', minWidth: '170px' }}>Equipo</th>
                      <th className='px-2 py-1.5 sticky z-50 bg-[#092214] text-center border-r border-white/10' style={{ left: '206px', minWidth: '36px' }}>PJ</th>
                      <th className='px-2 py-1.5 text-center'>G</th><th className='px-2 py-1.5 text-center'>E</th><th className='px-2 py-1.5 text-center'>P</th><th className='px-2 py-1.5 text-center'>GF</th><th className='px-2 py-1.5 text-center'>GC</th><th className='px-2 py-1.5 text-center'>DG</th><th className='px-2 py-1.5 text-center text-emerald-400'>Pts</th><th className='px-2 py-1.5 text-center' style={{ minWidth: '110px' }}>Últ. 5</th>
                    </tr>
                  </thead>
                  <tbody className='divide-y divide-white/5'>
                    {Array.isArray(activeComp.teams) && sortStandings(activeComp.teams.filter(t => Array.isArray(group?.teamIds) && group.teamIds.includes(t.id))).map((t, i) => {
                      const isCL = activeCompId === 'C1';
                      const isUEL = activeCompId === 'C3';
                      const isFirstTwo = i < 2;
                      const isThirdCL = isCL && i === 2;
                      return (
                        <tr key={t.id} className={t.id === activeComp.userTeamId ? 'bg-blue-600/30' : ''}>
                          <td className='px-2 py-1.5 text-[9.5px] font-black italic sticky z-40 bg-[#092214]' style={{ left: 0 }}>
                            <span className={isFirstTwo ? 'text-emerald-400' : isThirdCL ? 'text-amber-400' : 'text-slate-500'}>{i+1}</span>
                          </td>
                          <td className='px-2 py-1.5 flex items-center gap-1.5 sticky z-40 bg-[#092214]' style={{ left: '36px', minWidth: '170px' }}>
                            <Shield color1={t?.color1} color2={t?.color2} initial={t?.name} size='xs' isFlag={t?.isFlag} />
                            <div className='flex items-center gap-1 min-w-0'>
                              <span className='text-[9.5px] font-bold uppercase italic whitespace-nowrap leading-tight'>{t?.name}</span>
                              {isThirdCL && (
                                <span className='text-[6px] font-black uppercase px-1 py-0.2 rounded-xs bg-amber-500/25 text-amber-300 border border-amber-400/30 shrink-0'>
                                  Repesca
                                </span>
                              )}
                              {isFirstTwo && (
                                <span className={`text-[6px] font-black uppercase px-1 py-0.2 rounded-xs shrink-0 ${isCL ? 'bg-blue-500/25 text-blue-300 border border-blue-400/30' : isUEL ? 'bg-amber-500/25 text-amber-300 border border-amber-400/30' : 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/30'}`}>
                                  Octavos
                                </span>
                              )}
                            </div>
                          </td>
                          <td className='px-2 py-1.5 text-center text-[9.5px] font-bold sticky z-40 bg-[#092214] border-r border-white/10' style={{ left: '206px' }}>{t.p}</td>
                          <td className='px-2 py-1.5 text-center text-[9.5px] font-bold'>{t.w}</td><td className='px-2 py-1.5 text-center text-[9.5px] font-bold'>{t.d}</td><td className='px-2 py-1.5 text-center text-[9.5px] font-bold'>{t.l}</td><td className='px-2 py-1.5 text-center text-[9.5px] font-bold'>{t.gf}</td><td className='px-2 py-1.5 text-center text-[9.5px] font-bold'>{t.ga}</td><td className='px-2 py-1.5 text-center text-[9.5px] font-bold'>{t.gf - t.ga}</td><td className='px-2 py-1.5 text-center text-[9.5px] font-black text-emerald-400'>{t.pts}</td><td className='px-2 py-1.5'><FormBadges form={getLast5(t.id, currentHistory)} /></td>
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
            <GameModal title={`Resultados ${isDiv2 ? '(2ª Div)' : ''}`} subtitle={activeComp?.name} onClose={() => setCompView('main')} maxWidth='max-w-3xl'>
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
                  {Array.isArray(h.results) && h.results.map((r, ri) => {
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
            <GameModal title={`Calendario ${isDiv2 ? '(2ª Div)' : ''}`} subtitle={activeComp?.name} onClose={() => setCompView('main')} maxWidth='max-w-3xl'>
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
                    const result = Array.isArray(dayRecord?.results) ? dayRecord.results.find(r => (r.hId === m.homeId && r.aId === m.awayId) || (r.hId === m.awayId && r.aId === m.homeId)) : undefined;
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
            ))
            }
            </div>
          ) : (
            <div className='space-y-3'>
              {activeCompId !== 'C3' && (activeComp.groups || []).length > 0 && (
                <div className='space-y-2.5'>
                  <h2 className='text-[11px] font-black uppercase text-slate-200 border-b border-white/15 pb-1'>Fase de Grupos</h2>
                  {(activeComp.groups || []).map((group, gi) => {
                    const groupTeams = (activeComp.teams || []).filter(t => Array.isArray(group?.teamIds) && group.teamIds.includes(t.id));
                    const isWorldCup = activeCompId === 'C2';
                    const groupSchedule = generateLeagueSchedule(groupTeams, !isWorldCup);
                    const maxMatchdays = isWorldCup ? 3 : 6;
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
                                  const home = (activeComp.teams || []).find(t => t.id === m.homeId); const away = (activeComp.teams || []).find(t => t.id === m.awayId);
                                  const cupDayRecord = Array.isArray(activeComp.history) ? activeComp.history.find(h => h.day === 'Jornada ' + (ri + 1)) : null;
                                  const result = Array.isArray(cupDayRecord?.results) ? cupDayRecord.results.find(r => (r.hId === m.homeId && r.aId === m.awayId) || (r.hId === m.awayId && r.aId === m.homeId)) : undefined;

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
                    const phases = ['groups', 'Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'TercerPuesto', 'Final'];
                    const isCupDone = cupTournamentEnded || activeComp.phase === 'Terminado';
                    const currentPhaseIdx = phases.indexOf(activeComp.phase);
                    const phaseIdx = phases.indexOf(phase);
                    const status = isCupDone ? 'Finalizado' : phaseIdx < currentPhaseIdx ? 'Finalizado' : phaseIdx === currentPhaseIdx ? 'En Curso' : 'Próximo';

                    return (
                      <div key={phase} className={'bg-[#06180d]/55 rounded-md p-2.5 border border-emerald-400/20 shadow-md ' + (status === 'En Curso' ? 'ring-1 ring-blue-500/60' : 'opacity-90')}>
                        <div className='flex justify-between items-center mb-2'>
                          <h3 className='text-[9.5px] font-black uppercase text-slate-200'>{phase === 'Dieciseisavos' ? 'Dieciseisavos (1/16)' : phase === 'TercerPuesto' ? '3º Puesto' : phase}</h3>
                          <span className={'text-[7px] font-black uppercase px-1.5 py-0.5 rounded-xs ' + (status === 'Finalizado' ? 'bg-emerald-500/25 text-emerald-300' : status === 'En Curso' ? 'bg-blue-500/35 text-blue-200' : 'bg-[#041109] text-slate-300')}>{status}</span>
                        </div>
                        <div className='grid grid-cols-1 land:grid-cols-2 gap-1.5'>
                          {matchArray.map((m, mi) => {
                            if (!m) return null;
                            const home = (activeComp.teams || []).find(t => t.id === m.hId); const away = (activeComp.teams || []).find(t => t.id === m.aId);
                            const isChampions = activeCompId === 'C1' || activeCompId === 'C3';
                            const isTwoLegged = isChampions && phase !== 'Final';
                            const isPlayedIda = m.sh !== null && m.sh !== undefined;
                            const isPlayedVuelta = isTwoLegged && m.sh2 !== null && m.sh2 !== undefined;
                            const totH = (m.sh || 0) + (m.sh2 || 0);
                            const totA = (m.sa || 0) + (m.sa2 || 0);

                            const passWinnerId = resolveKnockoutMatchWinnerId(m, isTwoLegged);
                            const passWinner = passWinnerId != null ? (activeComp.teams || []).find(t => t.id === passWinnerId) || null : null;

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
                                          <div className='flex items-center gap-1 bg-black/50 px-1.5 rounded-xs border border-white/10'><span className='text-[9.5px] font-black tabular-nums'>{m.sh2} - {m.sa2}</span><span className='text-[6.5px] font-bold text-slate-400 uppercase italic'>Vuelta</span></div>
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
          <div className='text-center py-8 text-slate-300 font-black bg-[#06180d]/55 rounded-md border border-emerald-400/20 uppercase italic text-[10px] shadow-md'>Las eliminatorias se generarán al finalizar la fase de grupos.</div>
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
                    {rk === 'ALL' ? 'Todas las Rondas' : rk === 'Dieciseisavos' ? 'Dieciseisavos' : rk === 'TercerPuesto' ? '3º Puesto' : rk}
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
              const isChampions = activeCompId === 'C1' || activeCompId === 'C3';
              const isTwoLegged = isChampions && phase !== 'Final' && phase !== 'TercerPuesto';
              return (
                <div key={phase} className={`${bracketRoundFilter === 'ALL' ? 'min-w-[240px] sm:min-w-[265px] flex-shrink-0' : 'w-full'} space-y-1.5`}>
                  <div className='flex items-center justify-between bg-[#06180d]/56 px-2.5 py-1.5 rounded-sm border border-white/10'>
                    <h3 className='text-[9.5px] font-black uppercase text-blue-300'>{phase === 'Dieciseisavos' ? 'Dieciseisavos (1/16)' : phase === 'TercerPuesto' ? '3º Puesto' : phase}</h3>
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
                    {(Array.isArray(activeComp.bracket[phase]) ? activeComp.bracket[phase] : [activeComp.bracket[phase]]).filter(m => m !== null).map((m, mi) => {
                      const h = (activeComp.teams || []).find(t => t.id === m.hId);
                      const a = (activeComp.teams || []).find(t => t.id === m.aId);
                      const hasIda = m.sh !== null && m.sh !== undefined;
                      const hasVuelta = isTwoLegged && m.sh2 !== null && m.sh2 !== undefined;
                      const totH = (m.sh || 0) + (m.sh2 || 0);
                      const totA = (m.sa || 0) + (m.sa2 || 0);
                      const winnerId = resolveKnockoutMatchWinnerId(m, isTwoLegged);
                      const winner = winnerId != null ? (activeComp.teams || []).find(t => t.id === winnerId) || null : null;

                      return (
                        <div key={mi} className='bg-[#041109]/85 rounded-sm p-2 border border-white/10 flex flex-col gap-1 shadow-sm'>
                          {/* Fila Equipo 1 */}
                          <div className='flex justify-between items-center py-0.5'>
                            <div className='flex items-center gap-1.5 flex-1 min-w-0 pr-1'>
                              <Shield color1={h?.color1} color2={h?.color2} initial={h?.name || '?'} size='xs' isFlag={h?.isFlag} />
                              <span className={`text-[8.5px] font-black uppercase italic leading-tight break-words ${winner?.id === h?.id ? 'text-amber-300 font-black' : h ? 'text-slate-200' : 'text-slate-500'}`}>
                                {h?.name || 'Por definir'}
                              </span>
                            </div>
                            {isTwoLegged ? (
                              <div className='flex items-center gap-1 tabular-nums text-[8.5px] shrink-0 font-bold'>
                                <span className={`w-4.5 text-center py-0.5 rounded-xs ${hasIda ? 'bg-black/50 text-slate-200' : 'text-slate-600'}`}>{hasIda ? m.sh : '—'}</span>
                                <span className={`w-4.5 text-center py-0.5 rounded-xs ${hasVuelta ? 'bg-black/50 text-slate-200' : 'text-slate-600'}`}>{hasVuelta ? m.sh2 : '—'}</span>
                                <span className={`w-5.5 text-center py-0.5 rounded-xs font-black ${hasVuelta ? (winner?.id === h?.id ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300') : 'text-slate-600'}`}>
                                  {hasVuelta ? totH : '—'}
                                </span>
                                {hasVuelta && m.penH !== null && m.penH !== undefined && (
                                  <span className='text-amber-400 text-[7px] font-black'>({m.penH})</span>
                                )}
                              </div>
                            ) : (
                              <div className='flex items-center gap-1 tabular-nums text-[9px] font-black'>
                                <span className={`px-2 py-0.5 rounded-xs ${hasIda ? (winner?.id === h?.id ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-200') : 'text-slate-600'}`}>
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
                              <span className={`text-[8.5px] font-black uppercase italic leading-tight break-words ${winner?.id === a?.id ? 'text-amber-300 font-black' : a ? 'text-slate-200' : 'text-slate-500'}`}>
                                {a?.name || 'Por definir'}
                              </span>
                            </div>
                            {isTwoLegged ? (
                              <div className='flex items-center gap-1 tabular-nums text-[8.5px] shrink-0 font-bold'>
                                <span className={`w-4.5 text-center py-0.5 rounded-xs ${hasIda ? 'bg-black/50 text-slate-200' : 'text-slate-600'}`}>{hasIda ? m.sa : '—'}</span>
                                <span className={`w-4.5 text-center py-0.5 rounded-xs ${hasVuelta ? 'bg-black/50 text-slate-200' : 'text-slate-600'}`}>{hasVuelta ? m.sa2 : '—'}</span>
                                <span className={`w-5.5 text-center py-0.5 rounded-xs font-black ${hasVuelta ? (winner?.id === a?.id ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300') : 'text-slate-600'}`}>
                                  {hasVuelta ? totA : '—'}
                                </span>
                                {hasVuelta && m.penA !== null && m.penA !== undefined && (
                                  <span className='text-amber-400 text-[7px] font-black'>({m.penA})</span>
                                )}
                              </div>
                            ) : (
                              <div className='flex items-center gap-1 tabular-nums text-[9px] font-black'>
                                <span className={`px-2 py-0.5 rounded-xs ${hasIda ? (winner?.id === a?.id ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-200') : 'text-slate-600'}`}>
                                  {hasIda ? m.sa : '—'}
                                </span>
                                {m.penA !== null && m.penA !== undefined && <span className='text-amber-400 text-[7px]'>({m.penA})</span>}
                              </div>
                            )}
                          </div>

                          {/* Indicador de Ganador / Clasificado */}
                          {winner ? (
                            <div className='mt-0.5 pt-1 border-t border-white/10 flex items-center justify-between gap-2 text-[7.5px] font-black uppercase text-emerald-400'>
                              <span className='shrink-0'>{phase === 'Final' ? '🏆 Campeón:' : phase === 'TercerPuesto' ? '🥉 3º Puesto:' : 'Pasa:'}</span>
                              <span className='text-amber-300 leading-tight break-words text-right'>{winner.name}</span>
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
              title={`Seleccionar Equipo ${isDiv2 ? '(2ª Div)' : ''}`}
              subtitle={activeComp?.name}
              onClose={() => setCompView('main')}
              maxWidth='max-w-3xl'
              headerRight={isLeague ? (
                <div className='flex bg-[#041109]/90 p-0.5 rounded-sm border border-white/10'>
                  <button onClick={() => setViewDiv(1)} className={`px-2 py-1 text-[8.5px] font-black uppercase italic rounded-xs transition-all cursor-pointer border ${!isDiv2 ? 'bg-[#0c321c] text-white border-emerald-400/50 shadow-sm' : 'text-slate-300 hover:text-white border-transparent'}`}>1ª Div</button>
                  <button onClick={() => setViewDiv(2)} className={`px-2 py-1 text-[8.5px] font-black uppercase italic rounded-xs transition-all cursor-pointer border ${isDiv2 ? 'bg-[#08262e] text-cyan-200 border-cyan-400/50 shadow-sm' : 'text-slate-300 hover:text-white border-transparent'}`}>2ª Div</button>
                </div>
              ) : undefined}
            >
              <div className='grid grid-cols-1 sm:grid-cols-2 land:grid-cols-3 gap-1.5'>
                {Array.isArray(currentTeams) && currentTeams.map(t => (
                  <button key={t.id} onClick={() => { updateActiveComp(isDiv2 ? { userTeamId2: t.id } : { userTeamId: t.id }); setCompView('main'); }} className={'flex items-center gap-2 p-2 rounded-sm border transition-colors duration-150 active:scale-95 cursor-pointer ' + (t.id === currentUserTeamId ? 'bg-[#0a233d] border-blue-400/55 shadow-sm' : 'bg-[#041109]/55 border-white/15 hover:border-white/35')}>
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
                onSave={(draftData) => { updateActiveComp(draftData); setCompView('main'); }}
                onCancel={() => setCompView('main')}
                onTotalReset={handleTotalReset}
              />
            </GameModal>
          )}
        </AnimatePresence>
      </div>
    );
  };

  const isViewingWorldCup = Boolean(
    view === 'competition' && (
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

  const buildCurrentSlotSnapshot = (slotId: SlotId, existingName?: string): SaveSlotSnapshot => ({
    slotId,
    name: existingName || slotsRegistryRef.current.slots[slotId]?.name || `Partida ${slotId}`,
    updatedAt: Date.now(),
    gameMode: gameModeRef.current,
    comps: pruneCompsForStorage(compsRef.current, 38),
    seasonState: { ...seasonStateRef.current, gameMode: gameModeRef.current },
    archive: archiveRef.current,
    career: careerRef.current,
    pastCareers: pastCareersRef.current,
    palmares: getTitles()
  });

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

    const curComps = compsRef.current;
    const curMode: GameMode = gameModeRef.current;
    const curSeason = { ...seasonStateRef.current, gameMode: curMode };
    try {
      window.localStorage.setItem(`${APP_ID}_comps`, JSON.stringify(pruneCompsForStorage(curComps, 38)));
      window.localStorage.setItem(SEASON_KEY, JSON.stringify(curSeason));
      window.localStorage.setItem(`${APP_ID}_archive`, JSON.stringify(archiveRef.current));
      window.localStorage.setItem(`${APP_ID}_career`, JSON.stringify(careerRef.current));
      window.localStorage.setItem(`${APP_ID}_career_history`, JSON.stringify(pastCareersRef.current));
    } catch {}

    const snap = buildCurrentSlotSnapshot(targetId);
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
    setShowSaveModal(false);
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
    const marketNotice = getTransferMarketNotice(nextWeekForNotice);
    setMilestoneToast(
      marketNotice?.type === 'OPENING'
        ? { title: marketNotice.title, desc: marketNotice.desc, week: nextWeekForNotice, isMarket: true }
        : null
    );
  };

  const handleStartNewGame = (mode: GameMode = 'technical', replaceSlotId?: SlotId) => {
    const selectedMode: GameMode = mode === 'worldcup' ? 'worldcup' : 'technical';
    const targetSlotId = replaceSlotId ?? findFirstFreeSlotId(slotsRegistry) ?? 1;
    if (slotSaveTimerRef.current) {
      window.clearTimeout(slotSaveTimerRef.current);
      slotSaveTimerRef.current = null;
    }
    hydratingSlotRef.current = true;

    const freshComps = applyTeamOverridesToComps(getDefaultComps(), teamOverrides);
    if (selectedMode === 'technical') {
      freshComps['C2'] = createDormantWorldCupComp(freshComps['C2'], 1);
    } else if (freshComps['C2']) {
      freshComps['C2'] = { ...freshComps['C2'], season: 1, inactiveForSeason: false };
    }
    const freshSeason = { ...DEFAULT_SEASON_STATE, gameMode: selectedMode };
    const freshCareer = { ...DEFAULT_CAREER };

    setComps(freshComps);
    setSeasonState(freshSeason);
    setArchive([]);
    setCareer(freshCareer);
    setPastCareers([]);
    replaceTitles([]);
    resetTransientModalsAndMatch(freshSeason.currentWeek);
    if (selectedMode === 'worldcup') {
      setMilestoneToast(null);
    }

    const newSnapshot: SaveSlotSnapshot = {
      slotId: targetSlotId,
      name: selectedMode === 'worldcup' ? `Mundial ${targetSlotId}` : `Partida ${targetSlotId}`,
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
      setActiveCompId('C2');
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

    const loadedGameMode: GameMode =
      slot.gameMode === 'worldcup' || slot.seasonState?.gameMode === 'worldcup' ? 'worldcup' : 'technical';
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

    setComps(loadedComps);
    setSeasonState(loadedSeason);
    setArchive(loadedArchive);
    setCareer(loadedCareer);
    setPastCareers(loadedPastCareers);
    replaceTitles(loadedPalmares);
    registerTitles(extractRecoverableTitlesFromState(loadedComps, loadedCareer, LEAGUE_IDS));
    resetTransientModalsAndMatch(loadedSeason.currentWeek || 1);
    if (loadedGameMode === 'worldcup') {
      setMilestoneToast(null);
    }

    activeSlotIdRef.current = slotId;
    setActiveSlotId(slotId);
    saveActiveSlotId(slotId);
    if (loadedGameMode === 'worldcup') {
      setActiveCompId('C2');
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
    flushActiveSlotNowSync();
    setView('welcome');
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

  const slotSummaries = useMemo(() => buildSlotSummaries(slotsRegistry), [slotsRegistry]);

  useEffect(() => {
    document.body.dataset.careerActive = isCareerActive ? 'true' : 'false';
    return () => {
      delete document.body.dataset.careerActive;
    };
  }, [isCareerActive]);

  return (
    <div className='relative h-dvh w-full bg-[#041109] font-sans text-slate-100 overflow-hidden flex flex-col'>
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
        />
      ) : (
        <>
          {/* Global Hub/Competition Background (context-aware per tournament so each stage feels alive) */}
          {(() => {
            const activeBgUrl = view === 'competition'
              ? modalAndGenericStadiumBg
              : (view === 'hub' || view === 'rules' || view === 'archive')
                ? appBackgroundBg
                : modalAndGenericStadiumBg;
            return (
              <div
                className={`fixed inset-0 bg-cover bg-center bg-no-repeat z-0 transition-opacity duration-200 pointer-events-none ${
                  isCareerActive ? 'opacity-0' : 'opacity-100'
                }`}
                style={{
                  backgroundImage: `url(${activeBgUrl}), url('${modalAndGenericStadiumBg}')`
                }}
              />
            );
          })()}

          {/* Career Mode Dedicated Stadium Background */}
          <div
            className={`fixed inset-0 bg-cover bg-center bg-no-repeat z-0 transition-opacity duration-200 pointer-events-none ${
              isCareerActive ? 'opacity-100' : 'opacity-0'
            }`}
            style={{
              backgroundImage: `url(${careerStadiumBg}), url('${modalAndGenericStadiumBg}')`
            }}
          />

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
                    onSimulateLeague={simulateLeagueToGlobal}
                    onSimulateAll={simulateAllPendingLeagues}
                    onSimulateWeek={simulateSeasonWeek}
                    onSimulateUntilNextMatch={simulateUntilNextMatch}
                    onNewSeason={startNewGlobalSeason}
                    onSimulateChampions={simulateAllCareerChampions}
                    onOpenSeasonCalendar={() => setIsSeasonCalendarOpen(true)}
                    milestoneToast={milestoneToast}
                    onDismissMilestoneToast={() => setMilestoneToast(null)}
                    careerDivisionFinished={careerDivisionFinished}
                    careerPlaysCl={isCareerAliveInC1}
                    careerPlaysUel={isCareerAliveInC3}
                    careerPlaysWc={isCareerAliveInC2}
                    onOpenWelcome={handleOpenWelcome}
                  />
                </div>
              )}
          {view === 'competition' && <div key='comp' className='flex-1 min-h-0 flex flex-col overflow-hidden sim-view-enter'>{renderCompetitionView()}</div>}
          {view === 'careerSelect' && (
            <div key='careerSelect' className='career-glass-ui flex-1 min-h-0 flex flex-col overflow-hidden sim-view-enter'>
              <CareerSelectView
                comps={comps}
                candidates={careerCandidates}
                leagueName={comps[CAREER_LEAGUE_ID]?.name || 'Miscelánea'}
                onBack={() => setView('hub')}
                onStart={startCareer}
                onSetupVillarrealScenario={setupVillarrealScenario}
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
                  onBack={() => { setCareerTab('main'); setView('hub'); }}
                  onPlayMatch={startCareerMatch}
                  onSimulateMatch={simulateCareerMatchday}
                  currentMatchKey={currentMatchKey}
                  onSimulateWorld={simulateAllPendingLeagues}
                  onSimulateGlobalMatchday={simulateAllPendingLeagues}
                  onSimulateAllRemainingLeagues={simulateAllRemainingLeagues}
                  onSetTactic={setCareerTactic}
                  onSpendPE={spendCareerPE}
                  onApplyTrainingStats={applyTrainingStats}
                  onApplyDrillResult={applyDrillResult}
                  onOpenReview={() => openCareerReview()}
                  onRenameManager={renameCareerManager}
                  reviewDone={
                    career.signedForSeason === (seasonState.season || 1) ||
                    career.lastProcessedSeason === (seasonState.season || 1)
                  }
                  contractSigned={career.signedForSeason === (seasonState.season || 1)}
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
                  onSimulateAllUel={() => {
                    setComps(prev => {
                      let next = { ...prev };
                      let c3 = next['C3'];
                      if (!c3 || !c3.teams || c3.teams.length === 0) {
                        const autoData = getAutoFillData('C3', next);
                        if (autoData) c3 = { ...next['C3'], ...autoData, id: 'C3', name: 'UEFA Europa League', type: 'cup' };
                      }
                      const c1 = next['C1'];
                      const isClDone = !c1 || c1.phase !== 'groups' || (c1.matchday || 0) >= 6;
                      if (isClDone && c1 && Array.isArray(c1.groups) && c3) {
                        c3 = syncChampionsRepescadosToUEL(c1, c3);
                      }
                      if (c3 && c3.teams && c3.teams.length > 0 && !c3.showWinner && c3.phase !== 'Terminado') {
                        const finishedC3 = simulateEntireCupToFinish(c3, 'C3', c1);
                        if (finishedC3.showWinner || finishedC3.phase === 'Terminado') {
                          const uelWinner = resolveCupFinalWinnerTeam(finishedC3);
                          archiveCompetition('C3', 1, uelWinner, finishedC3);
                        }
                        next['C3'] = finishedC3;
                      }
                      return next;
                    });
                    setSeasonState(s => {
                      const curWk = s.currentWeek || 1;
                      if (curWk === 39) {
                        return { ...s, currentWeek: 40 };
                      }
                      return s;
                    });
                  }}
                  onPlayChampionsMatch={startCareerChampionsMatch}
                  onSimulateChampionsMatch={simulateCareerChampionsMatch}
                  onSimulateAllChampions={simulateAllCareerChampions}
                  onDrawChampions={initOrDrawChampions}
                  onPerformKnockoutDraw={performChampionsKnockoutDraw}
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
                  onSetupVillarrealScenario={setupVillarrealScenario}
                  onSetBoardStrictness={(strictness: BoardStrictness) => setCareer(c => ({ ...c, boardStrictness: strictness }))}
                  onMoraleTalk={handleLockerRoomTalk}
                  pastCareers={pastCareers}
                  onDeletePastCareer={handleDeletePastCareer}
                  allComps={comps}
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
                  onSetupVillarrealScenario={setupVillarrealScenario}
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
                onSimulateLeague={simulateLeagueToGlobal}
                onSimulateAll={simulateAllPendingLeagues}
                onSimulateWeek={simulateSeasonWeek}
                onSimulateUntilNextMatch={simulateUntilNextMatch}
                onNewSeason={startNewGlobalSeason}
                onSimulateChampions={simulateAllCareerChampions}
                onOpenSeasonCalendar={() => setIsSeasonCalendarOpen(true)}
                milestoneToast={milestoneToast}
                onDismissMilestoneToast={() => setMilestoneToast(null)}
                careerDivisionFinished={careerDivisionFinished}
                careerPlaysCl={isCareerAliveInC1}
                careerPlaysUel={isCareerAliveInC3}
                careerPlaysWc={isCareerAliveInC2}
                onOpenWelcome={handleOpenWelcome}
              />
            </div>
          )}
        <AnimatePresence>
          {view === 'rules' && (
            <GameModal title='Reglamento Oficial' subtitle='Mecánica del juego' onClose={() => setView('hub')} maxWidth='max-w-3xl'>
              <RulesView setView={setView} embedded={true} />
            </GameModal>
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
              onProceedNewSeason={proceedNewSeasonAfterReview}
              onFinishWorldCup={finishWorldCupCareer}
              onContinueWorldCup={(career?.signedForSeason === (seasonState.season || 1) || !isWorldCupSeason((seasonState.season || 1) + 1)) ? undefined : continueWorldCupCareer}
              standings={career?.compId && career.compId !== 'C2' && comps?.[career.compId] ? sortStandings((career.div === 2 ? comps[career.compId]?.teams2 : comps[career.compId]?.teams) || []) : []}
              wcTeam={careerWcTeam || careerTeam}
              teamId={career?.teamId}
              isDiv2={career?.div === 2}
              compName={career?.compId ? comps?.[career.compId]?.name : ''}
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
              onDismiss={() => setCareer(c => ({ ...c, pendingUltimatumModal: null }))}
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
                setCareer(c => ({ ...c, pendingDismissalModal: null }));
                setCareerReview(null);
                setCareerTab('inbox');
                setView('career');
              }}
              onViewSeasonReview={careerReview ? () => {
                setCareer(c => ({ ...c, pendingDismissalModal: null }));
              } : undefined}
              onDeclineAndArchive={handleArchiveAndResetCareer}
              onDismiss={() => setCareer(c => ({ ...c, pendingDismissalModal: null }))}
              ui={careerUi}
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
      </div>
      </>
      )}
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
      <OfflineIndicator />
    </div>
  );
}

export default DiceFootballApp;
