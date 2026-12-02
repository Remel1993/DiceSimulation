// @ts-nocheck
// Career Mode view
import React, { useMemo, useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronLeft, ChevronRight, Trophy, Dices, Star, TrendingUp, Users, BarChart3,
  Target, Sparkles, AlertTriangle, AlertOctagon, Trash2, Check, X, Globe, History, Newspaper, Play,
  FileSignature, ShieldCheck, Pencil, CalendarPlus, Dumbbell, Zap, HeartPulse,
  Calendar, Award, ArrowUp, ArrowDown, Minus, CheckCircle, XCircle, ArrowRight, Lock,
  Plane, Mail, FastForward, Clock, RotateCcw, Flame, Megaphone, MessageCircle, Navigation, Swords
} from 'lucide-react';
import {
  TIERS, CLASS_INFO, classOf, tierCaps, tacticalOptions, sameDist, peCostFor,
  repBand, objectiveFor, expectedPosition, readPerformance, seasonObjectives,
  isSquadMaxed, careerSpells, CONTRACT_SEASONS, CL_SPOTS, getClSpots, signingRepBonus,
  generateRumors, getRejectionReason, getMarketVacancies, SPECIAL_OFFICE_WEEKS,
  getSpecialOfficeWeeks, calculateCurrentSeasonWeek, getContractObjectivesForTeam,
  calculateBoardConfidence, resolveCareerBoardState, getMatchesManagedAtClub, clPhaseLabel, uelPhaseLabel, wcPhaseLabel, getChampionsScheduledWeeks,
  getTierDisplayName, getEuropaLeagueScheduledWeeks, BOARD_STRICTNESS_OPTIONS, computeWorldCupTeamMatchStats,
  type BoardStrictness
} from '../lib/career';
import {
  isChampionsWeek, isEuropaLeagueWeek, getNextChampionsWeek, getNextEuropaLeagueWeek,
  isChampionsDrawWeek, isChampionsMatchWeek, isEuropaLeagueDrawWeek, isEuropaLeagueMatchWeek,
  getNextChampionsMatchWeek, getNextEuropaLeagueMatchWeek, getExpectedCupMatchdayForWeek, getLatestExpectedCupMatchdayUpToWeek,
  getLeagueMatchdayForWeek, getSemanaCalendario, getNextWorldCupWeek,
  isWorldCupSeason, getNextWorldCupSeason,
  isTransferMarketOpen, getTransferMarketWindow, getTransferMarketNotice, TRANSFER_WINDOWS
} from '../lib/seasonCalendar';
import { sortStandings } from '../lib/leagueEngine';
import { LiveDice3D } from './ui/LiveDice3D';
import {
  FmMatchBallIcon,
  FmTacticsIcon,
  FmTrophyLaurelIcon,
  FmTransferArrowsIcon,
  FmPressIcon,
  FmFlameIcon,
  FmBoltIcon,
  FmMicIcon,
  FmGlobeIcon,
  FmLockerIcon,
  FmLockOpenIcon,
  FmLockClosedIcon,
  FmAttIcon,
  FmDefIcon,
  FmOportIcon,
  FmInjuryKitIcon,
  FmImmunityShieldIcon,
  FmManagerIcon,
  FmBriefcaseIcon,
  FmLeagueTrophyIcon,
  FmVictoryHandshakeIcon,
  FmDrawEqualsIcon,
  FmLossCrossIcon,
  FmPromotionArrowIcon,
  FmDismissalWarningIcon,
  FmFinishFlagIcon,
  FmMatchLogIcon,
  stripLeadingLogEmoji
} from './ui/FmIcons';
import {
  canAutoOpenCareerEndSeasonModals,
  isCupDateActiveForWeek,
  isCupTournamentFinished,
  isGlobalSeasonComplete,
  isWorldCupActive
} from '../lib/seasonSync';
import { TrainingModal } from './TrainingModal';
import { TrainingDrillModal } from './TrainingDrillModal';
import { RumorsTicker } from './RumorsTicker';
import { CareerLiveTicker } from './CareerLiveTicker';
import { buildCareerLiveTickerItems } from '../lib/careerTicker';
import { getTeamCode } from '../lib/teamCodes';
import { useBackHandler } from '@/lib/backNavigation';
import { CareerLegendProfile } from './CareerLegendProfile';
import { EndSeasonModal } from './EndSeasonModal';
import { ApplicationResolutionModal } from './ApplicationResolutionModal';
import { playBoardNotification } from '@/lib/audio';
import { CareerChampionsHub } from './CareerChampionsHub';
import { CareerUELHub } from './CareerUELHub';
import { DeleteCareerModal } from './DeleteCareerModal';
import { CareerHistoryArchiveModal } from './CareerHistoryArchiveModal';
import { GameModal, NewsIcon } from './ui/GameUI';
import { buildCareerNews, CareerNewsItem } from '../lib/careerNews';
import { CareerStandingsTable, StandingsMovementArrow } from './CareerStandingsTable';
import { formatGoalDiff, getLeagueZoneMeta, computeClubTableStats, getLeagueZoneLegend, computeStandingsPositionDeltas } from '../lib/careerStandingsView';
import { CompetitionLogo } from './CompetitionLogo';
import { buildStarterDrawPool, drawLuckyStarterClub, getTeamStrength, type LuckyStarterCandidate } from '../lib/careerDraw';
import { findCareerCalendarAnchor, getCareerCalendarItemKey } from '../lib/calendarNavigation';
import { getMoraleStatus, getMoraleArrow, resolveCareerMoraleMatchModifiers, MORALE_TALK_BOOST, MORALE_TALK_PE_COST } from '../lib/careerMorale';
import { MusicTriggerButton } from './MusicPlayer';
import { computeWcBracketViewData, buildWorldCupCalendarMonths, computeWcPendingMatchesCount, resolveWcActiveUserTie } from '../lib/worldCup';
import { CareerWorldCupBracket, ProjectedOctavosCard } from './CareerWorldCupBracket';

const Panel = ({ children, className = '' }) => (
  <div className={`cn-stadium-panel backdrop-blur-xl rounded-lg ${className}`}>
    {children}
  </div>
);

const Stat = ({ label, value, hint, accent = 'sky' }) => (
  <div className='flex-1 bg-[#041109]/80 rounded-md px-2 py-1 border border-emerald-400/20 min-w-0'>
    <p className={`text-[8px] font-black uppercase tracking-wider text-${accent}-400 leading-tight break-words`}>{label}</p>
    <p className='text-xs sm:text-sm font-black italic text-white tabular-nums leading-tight'>{value}</p>
    {hint && <p className='text-[8px] font-bold uppercase text-slate-400 tracking-wide leading-tight break-words shortland:hidden'>{hint}</p>}
  </div>
);

const TabButton = ({ active, onClick, icon, label, badge }) => (
  <button
    onClick={onClick}
    className={`px-1 land:px-2 land:py-1.5 shortland:px-2 shortland:py-1 py-1.5 flex flex-col land:flex-row items-center justify-center land:justify-between gap-0.5 land:gap-1.5 rounded-md shrink-0 transition-all relative w-full ${
      active ? 'cn-primary-cta shadow-[0_0_12px_rgba(251,191,36,0.28)]' : 'text-slate-200 hover:text-white hover:bg-amber-400/10 border border-transparent hover:border-amber-400/25'
    }`}
  >
    <span className='flex flex-col land:flex-row items-center gap-0.5 land:gap-1.5 min-w-0'>
      <span className='shrink-0'>{icon}</span>
      <span className='text-[8px] land:text-[9.5px] shortland:text-[9px] font-black uppercase italic tracking-wide land:tracking-wider shortland:tracking-normal whitespace-nowrap'>{label}</span>
    </span>
    {badge != null && badge !== 0 && badge !== '' && (
      <span className={`land:static absolute -top-0.5 right-0.5 px-1 py-0.5 rounded-sm text-[7px] font-black leading-none shadow-sm shrink-0 ${
        active ? 'bg-[#041109] text-amber-300 border border-amber-400/40' : 'bg-cyan-400/90 text-[#041109]'
      }`}>
        {badge}
      </span>
    )}
  </button>
);

const strengthOf = t => (t?.att || 0) + (t?.opp || 0) + (t?.def || 0);

/* ============================ SELECCIÓN DE CLUB POR SUERTE ============================ */
export const CareerSelectView = ({ comps, candidates, leagueName, onBack, onStart, onSetupVillarrealScenario, pastCareers = [], onDeletePastCareer, ui }) => {
  const { Shield } = ui;
  const [manager, setManager] = useState('');
  const [boardStrictness, setBoardStrictness] = useState<BoardStrictness>('exigente');
  const [drawnCandidate, setDrawnCandidate] = useState<LuckyStarterCandidate | null>(null);
  const [isRolling, setIsRolling] = useState(false);
  const [rollingCandidate, setRollingCandidate] = useState<LuckyStarterCandidate | null>(null);
  const [leagueFilter, setLeagueFilter] = useState<string>('ALL');
  const [confirming, setConfirming] = useState(false);
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  useBackHandler(confirming, () => setConfirming(false));
  useBackHandler(showArchiveModal, () => setShowArchiveModal(false));

  const starterPool = useMemo(() => {
    const built = buildStarterDrawPool(comps);
    if (built.length > 0) return built;
    const fallbackList = (candidates || []).filter(Boolean);
    if (fallbackList.length === 0) return [];
    const maxStrength = fallbackList.reduce((m, t) => Math.max(m, getTeamStrength(t)), getTeamStrength(fallbackList[0]));
    const raw = fallbackList.map((t, idx) => ({
      team: t,
      compId: 'L7',
      leagueName: leagueName || 'Miscelánea',
      totalTeams: fallbackList.length,
      totalRounds: Math.max(2, (fallbackList.length - 1) * 2),
      strength: getTeamStrength(t),
      weight: Math.pow(3, Math.max(0, maxStrength - getTeamStrength(t))),
      probability: 0,
      rankLabel: `Top ${idx + 1} menor fuerza`
    }));
    const totalW = raw.reduce((s, r) => s + r.weight, 0);
    return raw.map(r => ({ ...r, probability: totalW > 0 ? r.weight / totalW : 1 / raw.length }));
  }, [comps, candidates, leagueName]);

  const leagueTabs = useMemo(() => {
    const seen = new Map<string, string>();
    starterPool.forEach(item => {
      if (!seen.has(item.compId)) seen.set(item.compId, item.leagueName);
    });
    return Array.from(seen.entries()).map(([id, name]) => ({ id, name }));
  }, [starterPool]);

  const visiblePool = useMemo(
    () => (leagueFilter === 'ALL' ? starterPool : starterPool.filter(c => c.compId === leagueFilter)),
    [starterPool, leagueFilter]
  );

  useEffect(() => {
    if (!isRolling || starterPool.length === 0) return;
    let ticks = 0;
    const intervalId = window.setInterval(() => {
      ticks += 1;
      const preview = starterPool[Math.floor(Math.random() * starterPool.length)];
      setRollingCandidate(preview);
      if (ticks >= 7) {
        window.clearInterval(intervalId);
        const winner = drawLuckyStarterClub(starterPool);
        setRollingCandidate(null);
        setDrawnCandidate(winner);
        setIsRolling(false);
      }
    }, 75);
    return () => window.clearInterval(intervalId);
  }, [isRolling, starterPool]);

  const activePreview = isRolling ? rollingCandidate : drawnCandidate;
  const selected = drawnCandidate?.team || null;

  const selectedObjectives = useMemo(() => {
    if (!drawnCandidate?.team) return [];
    return getContractObjectivesForTeam({
      team: drawnCandidate.team,
      div: 2,
      tier: 1,
      totalTeams: drawnCandidate.totalTeams || 20,
      coachRep: 10,
      totalRounds: drawnCandidate.totalRounds || 38
    });
  }, [drawnCandidate]);

  const handleDrawClub = () => {
    if (isRolling || starterPool.length === 0) return;
    setConfirming(false);
    setIsRolling(true);
  };

  return (
    <div className='h-full min-h-0 flex flex-col px-2.5 sm:px-4 py-1.5 gap-1.5 overflow-hidden'>
      <div className='flex items-center justify-between px-2.5 py-1.5 cn-stadium-panel backdrop-blur-md rounded-lg shrink-0'>
        <div className='flex items-center gap-2 min-w-0'>
          <button data-sfx='back' onClick={onBack} aria-label='Volver al menú principal' className='p-1.5 bg-[#082012]/85 backdrop-blur-md rounded-md active:scale-95 transition-all border border-emerald-400/25 text-slate-200 hover:text-amber-200 shrink-0'><ChevronLeft size={15} /></button>
          <div className='w-7 h-7 rounded-md bg-amber-500/15 border border-amber-400/35 flex items-center justify-center shrink-0'>
            <FmManagerIcon size={16} className='text-amber-300' />
          </div>
          <div className='min-w-0'>
            <h2 className='text-sm sm:text-base font-black italic uppercase text-transparent bg-clip-text bg-gradient-to-r from-white via-amber-100 to-amber-300 drop-shadow-md leading-tight break-words'>Modo Carrera</h2>
            <p className='text-[8.5px] font-bold uppercase tracking-widest text-cyan-300 leading-tight break-words'>
              Sorteo de Club · 2ª División ({leagueTabs.length || 8} Ligas)
            </p>
          </div>
        </div>

        <div className='flex items-center gap-1.5 shrink-0'>
          <MusicTriggerButton compact />
          {pastCareers && pastCareers.length > 0 && (
            <button
              onClick={() => setShowArchiveModal(true)}
              className='bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 rounded-md px-2.5 py-1.5 text-[9px] font-black uppercase tracking-wider text-sky-200 flex items-center gap-1.5 active:scale-95 transition-all shadow-md'
            >
              <FmTrophyLaurelIcon size={15} className='text-amber-300' />
              Historial ({pastCareers.length})
            </button>
          )}
        </div>
      </div>

      <div className='flex-1 min-h-0 flex flex-col land:grid land:grid-cols-12 land:grid-rows-[minmax(0,1fr)] gap-2 overflow-hidden'>
        {/* COLUMNA IZQUIERDA: SORTEO POR SUERTE + OBJETIVOS + CTA */}
        <div className='land:col-span-5 shrink-0 max-h-[52dvh] land:max-h-none land:h-full min-h-0 flex flex-col gap-1.5 overflow-hidden'>
          <div className='flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar space-y-1.5 pr-0.5 pb-0.5'>
            <Panel className='p-2 shortland:p-1.5'>
              <div className='flex items-center justify-between gap-2 mb-1 shortland:mb-0.5'>
                <label htmlFor='career-manager-input' className='text-[8.5px] font-black uppercase tracking-widest text-slate-300'>
                  Nombre del técnico
                </label>
                <span className='text-[8px] font-black uppercase text-sky-400'>2ª Div · Tier 1</span>
              </div>
              <input
                id='career-manager-input'
                type='text'
                enterKeyHint='done'
                value={manager}
                onChange={e => setManager(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === 'Escape') {
                    e.preventDefault();
                    e.currentTarget.blur();
                  }
                }}
                placeholder='Tu nombre'
                className='w-full bg-[#041109]/85 border border-emerald-400/25 rounded-md px-2.5 py-1.5 shortland:py-1 text-xs font-bold text-white placeholder:text-slate-500 outline-none focus:border-amber-400'
              />
              <div className='mt-2 pt-1.5 border-t border-emerald-400/15 space-y-1'>
                <div className='flex items-center justify-between gap-2'>
                  <span className='text-[8px] font-black uppercase tracking-widest text-slate-300'>
                    Exigencia de Directiva
                  </span>
                  <span className='text-[7.5px] font-bold text-amber-300/90 leading-tight break-words text-right'>
                    {BOARD_STRICTNESS_OPTIONS.find(o => o.id === boardStrictness)?.shortDesc}
                  </span>
                </div>
                <div className='grid grid-cols-3 gap-1'>
                  {BOARD_STRICTNESS_OPTIONS.map(opt => {
                    const active = boardStrictness === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type='button'
                        onClick={() => setBoardStrictness(opt.id)}
                        className={`py-1 px-1.5 rounded-sm text-[8.5px] font-black uppercase tracking-wider border transition-all cursor-pointer ${
                          active
                            ? opt.id === 'implacable'
                              ? 'bg-rose-500 text-white border-rose-300 shadow-sm'
                              : opt.id === 'exigente'
                              ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-sm'
                              : 'bg-emerald-400 text-slate-950 border-emerald-200 shadow-sm'
                            : 'bg-[#041109]/80 text-slate-300 border-emerald-400/20 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </Panel>

            {/* Tarjeta de club sorteado / invitación al sorteo */}
            {activePreview ? (
              <div className={`bg-[#05140b]/95 rounded-md p-2.5 shortland:p-2 border ${isRolling ? 'border-cyan-400/60' : 'border-amber-400/45'} shadow-xl space-y-2`}>
                <div className='flex items-center justify-between gap-2'>
                  <span className='text-[8px] font-black uppercase tracking-widest text-amber-300'>
                    {isRolling ? 'Sorteando destino...' : 'Club Asignado por Suerte'}
                  </span>
                  <span className='text-[8px] font-bold uppercase text-emerald-300 tabular-nums'>
                    Prob. {(activePreview.probability * 100).toFixed(1)}%
                  </span>
                </div>
                <div className='flex items-center gap-2.5 bg-[#092214] border border-emerald-400/20 rounded-sm p-2 shortland:p-1.5'>
                  <Shield color1={activePreview.team.color1} color2={activePreview.team.color2} initial={activePreview.team.name} size='md' isFlag={activePreview.team.isFlag} />
                  <div className='min-w-0 flex-1'>
                    <p className='text-sm shortland:text-xs font-black uppercase italic text-white leading-tight break-words'>
                      {activePreview.team.name}
                    </p>
                    <div className='flex items-center gap-1.5 mt-0.5 min-w-0'>
                      <div className='w-4 h-4 rounded-sm bg-white p-0.5 flex items-center justify-center shrink-0'>
                        <CompetitionLogo compId={activePreview.compId} size={12} showBackground={false} />
                      </div>
                      <span className='text-[9px] font-bold uppercase text-cyan-300 leading-tight break-words'>
                        {activePreview.leagueName} · 2ª División
                      </span>
                    </div>
                    <div className='flex items-center gap-2 mt-1 text-[8.5px] font-black uppercase text-slate-200 tabular-nums'>
                      <span>ATT {activePreview.team.att ?? 1} / OPP {activePreview.team.opp ?? 1} / DEF {activePreview.team.def ?? 1}</span>
                      <span className='text-amber-300'>· Fuerza {activePreview.strength}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <Panel className='p-2.5 shortland:p-2 border border-amber-400/25'>
                <p className='text-[8.5px] font-black uppercase tracking-widest text-amber-300'>
                  Destino Ponderado
                </p>
                <h3 className='text-xs sm:text-sm font-black italic uppercase text-white mt-0.5'>
                  La suerte decide tu primer banquillo
                </h3>
                <p className='text-[9.5px] font-bold text-slate-300 mt-1 leading-snug'>
                  Bombo con los 5 peores de 2ª División en 6 ligas y Misceláneas ({starterPool.length} clubes). Menor fuerza = más probabilidad.
                </p>
              </Panel>
            )}

            {/* Vista previa de objetivos de temporada del club sorteado */}
            {!isRolling && drawnCandidate && selectedObjectives.length > 0 && (
              <div className='bg-[#05140b]/95 rounded-md p-2 shortland:p-1.5 border border-amber-500/35 shadow-xl space-y-1.5 shortland:space-y-1'>
                <div className='flex items-center justify-between gap-2'>
                  <p className='text-[8.5px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5 leading-tight break-words'>
                    <Target size={11} className='shrink-0' /> Objetivos · {drawnCandidate.team.name}
                  </p>
                  <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-sm bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0'>
                    {CONTRACT_SEASONS} Temp.
                  </span>
                </div>
                <div className='space-y-1'>
                  {selectedObjectives.map((obj, i) => (
                    <div key={i} className='bg-[#092214]/80 rounded-sm p-1.5 shortland:px-1.5 shortland:py-1 border border-white/10 flex items-center justify-between gap-2'>
                      <div className='min-w-0'>
                        <div className='flex items-center gap-1.5 text-[7px] font-black uppercase text-slate-300'>
                          <span className='text-amber-300'>{obj.category}</span>
                          <span>·</span>
                          <span className={obj.priority === 'Crítica' ? 'text-red-300' : 'text-sky-300'}>
                            {obj.priority}
                          </span>
                        </div>
                        <p className='text-[9px] shortland:text-[8.5px] font-black text-white mt-0.5 leading-tight'>{obj.label}</p>
                      </div>
                      <span className='text-[8.5px] font-black text-amber-400 shrink-0 bg-amber-500/10 px-1.5 py-0.5 rounded-sm border border-amber-500/20 tabular-nums'>
                        {obj.targetValue}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* BOTONERA DE ACCIÓN FIJA */}
          {!drawnCandidate || isRolling ? (
            <button
              type='button'
              data-sfx='action'
              onClick={handleDrawClub}
              disabled={isRolling || starterPool.length === 0}
              className='shrink-0 w-full bg-gradient-to-r from-amber-500 to-yellow-600 text-slate-950 py-2 rounded-md text-[10.5px] font-black uppercase italic tracking-widest shadow-xl active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer border border-amber-300/60'
            >
              <Dices size={15} />
              {isRolling ? 'Sorteando club...' : 'Sortear mi Club'}
            </button>
          ) : (
            <div className='shrink-0 flex items-center gap-1.5'>
              <button
                type='button'
                data-sfx='action'
                onClick={handleDrawClub}
                className='px-3 py-2 bg-[#0b2817] hover:bg-slate-800 text-amber-200 hover:text-white rounded-md text-[10px] font-black uppercase italic tracking-wider border border-amber-400/35 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0'
                title='Realizar un nuevo sorteo aleatorio'
              >
                <Dices size={14} /> Resortear
              </button>
              <button
                type='button'
                onClick={() => setConfirming(true)}
                className='flex-1 bg-gradient-to-r from-amber-500 to-yellow-600 text-slate-950 py-2 rounded-md text-[10.5px] font-black uppercase italic tracking-widest shadow-xl active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer border border-amber-300/60'
              >
                <FileSignature size={15} className='text-slate-950 shrink-0' /> Firmar contrato
              </button>
            </div>
          )}
        </div>

        {/* COLUMNA DERECHA: BOMBO INFORMATIVO DE LOS 5 PEORES DE CADA 2ª DIVISIÓN */}
        <Panel className='land:col-span-7 flex-1 min-h-0 land:h-full flex flex-col p-2.5 shortland:p-2 overflow-hidden'>
          <div className='flex items-center justify-between gap-2 mb-1.5 px-0.5 shrink-0'>
            <p className='text-[9px] font-black uppercase tracking-widest text-sky-300 leading-tight break-words'>
              Bombo de Destino ({visiblePool.length}/{starterPool.length} clubes)
            </p>
            <span className='text-[8px] font-bold uppercase text-amber-300/90 shrink-0'>
              Menor fuerza = mayor suerte
            </span>
          </div>

          {/* Filtro por liga del bombo */}
          <div className='flex items-center gap-1 overflow-x-auto sm:overflow-visible sm:flex-wrap custom-scrollbar pb-1.5 shrink-0'>
            <button
              type='button'
              onClick={() => setLeagueFilter('ALL')}
              className={`px-2 py-1 rounded-sm text-[8.5px] font-black uppercase tracking-wider whitespace-nowrap shrink-0 transition-all cursor-pointer border ${
                leagueFilter === 'ALL'
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-[#041109]/80 text-slate-300 border-emerald-400/20 hover:text-white'
              }`}
            >
              Todas ({starterPool.length})
            </button>
            {leagueTabs.map(tab => (
              <button
                key={tab.id}
                type='button'
                onClick={() => setLeagueFilter(tab.id)}
                className={`px-2 py-1 rounded-sm text-[8.5px] font-black uppercase tracking-wider whitespace-nowrap shrink-0 transition-all cursor-pointer border flex items-center gap-1 ${
                  leagueFilter === tab.id
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-[#041109]/80 text-slate-300 border-emerald-400/20 hover:text-white'
                }`}
              >
                <span className='w-3.5 h-3.5 rounded-sm bg-white p-[1px] flex items-center justify-center shrink-0'>
                  <CompetitionLogo compId={tab.id} size={10} showBackground={false} />
                </span>
                <span>{tab.name.replace('Liga ', '')}</span>
              </button>
            ))}
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-2 shortland:grid-cols-2 md:grid-cols-2 gap-1.5 flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar pr-1'>
            {visiblePool.map(entry => {
              const t = entry.team;
              const isHighlighted = activePreview?.compId === entry.compId && activePreview?.team?.id === t.id;
              return (
                <div
                  key={`${entry.compId}-${t.id}`}
                  className={`w-full flex items-center gap-2 p-2 rounded-sm border transition-colors text-left ${
                    isHighlighted
                      ? 'bg-amber-500/20 border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.28)]'
                      : 'bg-[#041109]/75 border-emerald-400/15'
                  }`}
                >
                  <Shield color1={t.color1} color2={t.color2} initial={t.name} size='sm' isFlag={t.isFlag} />
                  <div className='flex-grow min-w-0'>
                    <div className='flex items-center justify-between gap-1'>
                      <p className='text-[10px] font-black uppercase italic text-white leading-tight break-words'>{t.name}</p>
                      <span className={`text-[8px] font-black tabular-nums shrink-0 ${
                        entry.strength <= 5 ? 'text-emerald-300' : 'text-amber-300'
                      }`}>
                        {(entry.probability * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className='flex items-center flex-wrap gap-x-1.5 gap-y-0.5 mt-0.5 text-[8px] font-bold text-slate-300 uppercase tabular-nums'>
                      <span className='text-cyan-300 leading-tight break-words'>{entry.leagueName.replace('Liga ', '')}</span>
                      <span>·</span>
                      <span>{(t.att ?? 1)}/{(t.opp ?? 1)}/{(t.def ?? 1)}</span>
                      <span>·</span>
                      <span className='text-white'>Fza {entry.strength}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>

      <AnimatePresence>
        {confirming && drawnCandidate && selected && (
          <ConfirmSignModal
            title='Confirmar Proyecto'
            teamName={selected.name}
            detail={`${drawnCandidate.leagueName} · 2ª División · Contrato de ${CONTRACT_SEASONS} temporadas`}
            contractObjectives={selectedObjectives}
            onCancel={() => setConfirming(false)}
            onConfirm={() => {
              setConfirming(false);
              onStart(selected.id, manager.trim() || 'Nuevo Técnico', drawnCandidate.compId, boardStrictness);
            }}
          />
        )}
      </AnimatePresence>

      <CareerHistoryArchiveModal
        isOpen={showArchiveModal}
        onClose={() => setShowArchiveModal(false)}
        pastCareers={pastCareers}
        onDeletePastCareer={onDeletePastCareer}
        ui={ui}
      />
    </div>
  );
};

/* ====================== CONFIRMACIÓN DE FIRMA (reutilizable) ====================== */
const ConfirmSignModal = ({ title, teamName, detail, note, contractObjectives = [], onCancel, onConfirm }) => (
  <div className='fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-hidden'>
    <motion.div initial={{ scale: 0.92, y: 16, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ opacity: 0 }}
      className='w-full max-w-md max-h-[92dvh] flex flex-col bg-gradient-to-b from-slate-900 to-slate-950 rounded-lg border border-amber-500/45 p-3 sm:p-4 text-center shadow-2xl overflow-hidden'>
      <div className='shrink-0 flex items-center justify-center gap-2.5 pb-2 border-b border-white/10'>
        <div className='w-8 h-8 rounded-md bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0 border border-amber-500/30'>
          <FmManagerIcon size={17} className='text-amber-300' />
        </div>
        <div className='text-left min-w-0'>
          <h4 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>{title}</h4>
          <p className='text-xs sm:text-sm font-black uppercase italic text-amber-300 leading-tight break-words'>{teamName}</p>
        </div>
      </div>

      <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar py-2 space-y-2 pr-0.5'>
        <p className='text-[9.5px] font-bold uppercase tracking-wider text-slate-300'>{detail}</p>
        {note && <p className='text-[9.5px] font-bold text-slate-300 leading-relaxed'>{note}</p>}

        {/* Resumen de objetivos de contrato estilo FIFA / PES */}
        {contractObjectives?.length > 0 && (
          <div className='bg-black/50 rounded-md p-2 border border-white/10 text-left space-y-1.5'>
            <p className='text-[8px] font-black uppercase tracking-widest text-amber-400 flex items-center gap-1'>
              <Target size={11} /> Objetivos Clave de la Temporada:
            </p>
            <div className='space-y-1'>
              {contractObjectives.map((obj, i) => (
                <div key={i} className='bg-slate-900/80 rounded-sm p-1.5 sm:p-2 border border-white/10 flex items-center justify-between gap-2'>
                  <div className='min-w-0'>
                    <div className='flex items-center gap-1'>
                      <span className='text-[7px] font-black uppercase px-1 py-0.2 rounded-sm bg-slate-800 text-amber-300'>
                        {obj.category}
                      </span>
                      <span className='text-[7px] font-black uppercase px-1 py-0.2 rounded-sm bg-amber-500/20 text-amber-200'>
                        {obj.priority}
                      </span>
                    </div>
                    <p className='text-[9px] font-black text-slate-100 mt-0.5 leading-tight'>{obj.label}</p>
                  </div>
                  <span className='text-[8.5px] font-black text-amber-400 shrink-0'>
                    {obj.targetValue}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className='shrink-0 grid grid-cols-2 gap-2 pt-2 border-t border-white/10'>
        <button onClick={onCancel} className='bg-slate-800 hover:bg-slate-700 text-white py-2 rounded-md text-[10px] font-black uppercase italic tracking-widest active:scale-95 transition-all cursor-pointer border border-white/10'>
          Cancelar
        </button>
        <button data-sfx='signing' onClick={onConfirm} className='bg-gradient-to-r from-amber-500 to-yellow-600 text-slate-950 py-2 rounded-md text-[10px] font-black uppercase italic tracking-widest active:scale-95 transition-all shadow-lg cursor-pointer border border-amber-300/60'>
          Sí, firmar
        </button>
      </div>
    </motion.div>
  </div>
);

/* ================================ CARRERA ================================= */
export const CareerView = ({
  career, team, comp, standings, position, seasonState, nextFixture, rival, isHome,
  divisionFinished, pendingGlobal, worldPending, onBack, onPlayMatch, onSimulateWorld,
  onSimulateGlobalMatchday, onSimulateAllRemainingLeagues,
  onSetTactic, onSpendPE, onOpenReview, onSimulateMatch, clInfo, onOpenChampions,
  uelInfo, onOpenUel, uelComp, onPlayUelMatch, onSimulateUelMatch, onSimulateAllUel,
  onRenameManager, reviewDone, contractSigned, allLeaguesFinished, championsFinished, onNewSeason,
  onApplyTrainingStats, onApplyDrillResult, onAcceptOffer, onRejectOffer, onSubmitApplication,
  onAdvanceOfficeWeek, onDecideLaterAppOffer, onRejectAppResolution, onDismissAppResolutionModal,
  allComps, schedule, clComp, onPlayChampionsMatch,
  onSimulateChampionsMatch, onSimulateAllChampions, onDrawChampions, onPerformKnockoutDraw,
  wcInfo = null, wcComp = null, onPlayWcMatch = null, onSimulateWcMatch = null, onAdvanceToNextWcMatch = null,
  onFinishWorldCup = null, onContinueWorldCup = null,
  onDeleteCareer, onArchiveAndResetCareer, onSetupVillarrealScenario,
  onSetBoardStrictness, onMoraleTalk = null,
  pastCareers = [], onDeletePastCareer, tab: externalTab, onTabChange: onExternalTabChange,
  currentMatchKey = '', ui
}) => {
  const { Shield, FormBadges, DieIcon } = ui;
  const isNationalCareer = career.compId === 'C2';
  const [internalTab, setInternalTab] = useState('main');
  const [rightPanelTab, setRightPanelTab] = useState<'table' | 'board' | 'news'>('table');
  const [compSubTab, setCompSubTab] = useState<'table' | 'calendar' | 'cl' | 'uel' | 'wc' | 'wcBracket'>('table');
  const [marketSubTab, setMarketSubTab] = useState<'jobs' | 'inbox'>('jobs');
  const [careerSubTab, setCareerSubTab] = useState<'objectives' | 'legend'>('objectives');
  const rawTab = externalTab !== undefined ? externalTab : internalTab;
  const tab = rawTab === 'tactic'
    ? 'squad'
    : (rawTab === 'table' || rawTab === 'calendar' || rawTab === 'cl' || rawTab === 'uel' || rawTab === 'wc' || rawTab === 'wcBracket')
      ? 'competitions'
      : (rawTab === 'jobs' || rawTab === 'inbox')
        ? 'market'
        : (rawTab === 'objectives' || rawTab === 'legend')
          ? 'career'
          : rawTab;
  useEffect(() => {
    if (rawTab === 'inbox') setMarketSubTab('inbox');
    else if (rawTab === 'jobs') setMarketSubTab('jobs');
  }, [rawTab]);
  const setTab = (newTab: string) => {
    let targetTop = newTab;
    if (newTab === 'tactic' || newTab === 'squad') {
      targetTop = 'squad';
    } else if (newTab === 'table' || newTab === 'calendar' || newTab === 'cl' || newTab === 'uel' || newTab === 'wc' || newTab === 'wcBracket' || newTab === 'competitions') {
      if (newTab !== 'competitions') setCompSubTab(newTab as any);
      targetTop = 'competitions';
    } else if (newTab === 'jobs' || newTab === 'inbox' || newTab === 'market') {
      if (newTab === 'jobs') setMarketSubTab('jobs');
      else if (newTab === 'inbox') setMarketSubTab('inbox');
      else setMarketSubTab((career.offers || []).length > 0 ? 'inbox' : 'jobs');
      targetTop = 'market';
    } else if (newTab === 'objectives' || newTab === 'legend' || newTab === 'career') {
      if (newTab !== 'career') setCareerSubTab(newTab as any);
      targetTop = 'career';
    }
    setInternalTab(targetTop);
    if (onExternalTabChange) onExternalTabChange(targetTop);
  };
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(career.manager || '');
  const [showTrainingModal, setShowTrainingModal] = useState(false);
  const [showDrillModal, setShowDrillModal] = useState(false);
  const [showLegendModal, setShowLegendModal] = useState(false);
  const [showEndSeasonModal, setShowEndSeasonModal] = useState(false);
  const [showDeleteCareerModal, setShowDeleteCareerModal] = useState(false);
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [showCareerNewsModal, setShowCareerNewsModal] = useState(false);
  const [newsFilter, setNewsFilter] = useState<'ALL' | 'PRIMICIA' | 'PREVIA' | 'LO QUE PASÓ' | 'EUROPA' | 'RESTO'>('ALL');
  const [pendingSigningOffer, setPendingSigningOffer] = useState(null);
  const [submissionModal, setSubmissionModal] = useState(null);
  const [calendarFilter, setCalendarFilter] = useState('TODOS');
  const [toastMessage, setToastMessage] = useState(null);
  const calendarScrollRef = useRef<HTMLDivElement | null>(null);
  const calendarItemRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useBackHandler(editingName, () => { setNameDraft(career.manager || ''); setEditingName(false); });
  useBackHandler(showLegendModal, () => setShowLegendModal(false));
  useBackHandler(showEndSeasonModal, () => setShowEndSeasonModal(false));
  useBackHandler(showTrainingModal, () => setShowTrainingModal(false));
  useBackHandler(showDrillModal, () => setShowDrillModal(false));
  useBackHandler(showArchiveModal, () => setShowArchiveModal(false));
  useBackHandler(showCareerNewsModal, () => setShowCareerNewsModal(false));
  useBackHandler(showDeleteCareerModal, () => setShowDeleteCareerModal(false));
  useBackHandler(!!submissionModal, () => setSubmissionModal(null));
  useBackHandler(!!pendingSigningOffer, () => setPendingSigningOffer(null));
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
  const currentMatchday = career.div === 2 ? (comp?.matchday2 || 0) : (comp?.matchday || 0);
  const activeInjury = career.activeInjury && (
    (currentMatchKey && career.activeInjury.matchKey)
      ? career.activeInjury.matchKey === currentMatchKey
      : career.activeInjury.matchday === currentMatchday
  ) ? career.activeInjury : null;
  const moraleStatus = useMemo(() => getMoraleStatus(career.morale), [career.morale]);
  const moraleArrow = useMemo(() => getMoraleArrow(moraleStatus.score), [moraleStatus.score]);
  const moraleMods = useMemo(
    () => resolveCareerMoraleMatchModifiers({ morale: career.morale, tier, baseDist: base }),
    [career.morale, tier, base]
  );

  const effectiveBase = useMemo(() => {
    const next = activeInjury ? { ...base, [activeInjury.attr]: Math.max(1, (base[activeInjury.attr] || 1) - 1) } : { ...base };
    if (moraleMods.crisisDefPenalty > 0) {
      next.def = Math.max(1, (next.def || 1) - moraleMods.crisisDefPenalty);
    }
    return next;
  }, [base, activeInjury, moraleMods.crisisDefPenalty]);
  const totalTeamStrength = (base?.att || 0) + (base?.opp || 0) + (base?.def || 0);

  const effectiveTactic = useMemo(() => {
    const t = { ...(career.tactic || base) };
    if (activeInjury) {
      t[activeInjury.attr] = Math.max(1, (t[activeInjury.attr] || base[activeInjury.attr] || 1) - 1);
    }
    if (moraleMods.crisisDefPenalty > 0) {
      t.def = Math.max(1, (t.def || 1) - moraleMods.crisisDefPenalty);
    }
    return t;
  }, [career.tactic, base, activeInjury, moraleMods.crisisDefPenalty]);

  const maxLeagueStrength = useMemo(() => {
    const allSquads = (standings?.length ? standings : (comp?.teams || [])).filter(Boolean);
    if (!allSquads.length) return 14;
    return Math.max(...allSquads.map(t => ((t?.att || 0) + (t?.opp || 0) + (t?.def || 0))), 14);
  }, [standings, comp]);

  const options = useMemo(() => tacticalOptions(base, tier), [base, tier]);
  const expected = useMemo(() => expectedPosition(standings, career.teamId), [standings, career.teamId]);
  const objective = objectiveFor(tier, position || expected);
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
    // La clasificación continental a UEL se vincula estrictamente al club actual del mánager
    return Boolean(uelComp?.teams?.some((t: any) => t.name === team.name));
  }, [uelComp?.teams, team?.name]);

  useEffect(() => {
    if (
      (compSubTab === 'cl' && !isClQualified) ||
      (compSubTab === 'uel' && !isUelQualified) ||
      ((compSubTab === 'wc' || compSubTab === 'wcBracket') && !isNationalCareer)
    ) {
      setCompSubTab('table');
    }
  }, [compSubTab, isClQualified, isUelQualified, isNationalCareer]);

  const uelPhaseText = (uelComp?.phase === 'Terminado' || uelComp?.showWinner)
    ? 'Finalizada'
    : uelComp?.phase === 'Final'
      ? 'FINAL'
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
  const season = seasonState?.season || 1;
  const seasonsLeft = Math.max(0, (career.contractStart || season) + (career.contractSeasons || CONTRACT_SEASONS) - season);
  const hasTrainedThisMatchday = (career.trainedMatchKey && currentMatchKey)
    ? career.trainedMatchKey === currentMatchKey
    : career.trainedMatchday === currentMatchday;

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

  // Verificación cronológica de Champions League y Europa League
  const isClGroupsFinished = Boolean(!clComp || clComp.phase !== 'groups' || (clComp.matchday || 0) >= 6);
  const uelPhase = uelComp?.phase || 'Dieciseisavos';
  const uelMd = uelComp?.matchday || 0;

  // Semana esperada para la ronda actual de UEL
  const expectedUelWeekForCurrentRound = uelPhase === 'Dieciseisavos'
    ? (uelMd % 2 === 0 ? 22 : 23)
    : uelPhase === 'Octavos'
      ? (uelMd % 2 === 0 ? 25 : 27)
      : uelPhase === 'Cuartos'
        ? (uelMd % 2 === 0 ? 30 : 32)
        : uelPhase === 'Semis'
          ? (uelMd % 2 === 0 ? 34 : 36)
          : uelPhase === 'Final'
            ? 39
            : 22;

  // Para Dieciseisavos (semanas 22-23); para Octavos en adelante (semanas 25+ a la par con Champions), Champions League DEBE haber completado grupos
  const isRoundChronologicallyEligible = uelPhase === 'Dieciseisavos'
    ? (careerCurrentWeek >= 22)
    : (isClGroupsFinished && careerCurrentWeek >= expectedUelWeekForCurrentRound);

  const expUelMd = getExpectedCupMatchdayForWeek('C3', careerCurrentWeek) ?? 99;
  const isUelPendingThisWeek = (uelMd < expUelMd);

  // Solo es fecha activa para jugar/simular UEL si el club está clasificado, con vida, el torneo no finalizó,
  // la ronda es cronológicamente válida y tiene fecha oficial o atrasada pendiente
  const isEuropaDate = !uelFinished && isUelAlive && isRoundChronologicallyEligible && isCupDateActiveForWeek({
    compId: 'C3',
    currentWeek: careerCurrentWeek,
    comp: uelComp,
    allComps: allComps || { C1: clComp, C3: uelComp }
  });
  const nextUelWeek = expectedUelWeekForCurrentRound > careerCurrentWeek 
    ? expectedUelWeekForCurrentRound 
    : (getNextEuropaLeagueMatchWeek(careerCurrentWeek) || getNextEuropaLeagueWeek(careerCurrentWeek));

  // Verificación precisa de partidos pendientes por disputar en la semana en curso
  const currentWeekCalendar = useMemo(() => getSemanaCalendario(careerCurrentWeek), [careerCurrentWeek]);
  const hasChampionsThisWeek = Boolean(currentWeekCalendar?.fixtures?.some(f => f.competicion === 'CHAMPIONS' && f.esPartido));
  const hasEuropaThisWeek = Boolean(currentWeekCalendar?.fixtures?.some(f => f.competicion === 'EUROPA_LEAGUE' && f.esPartido));
  const hasLeagueThisWeek = Boolean(currentWeekCalendar?.fixtures?.some(f => f.competicion === 'LIGA' && f.esPartido) || !currentWeekCalendar);

  const isClAlive = isClQualified && !clInfo?.notQualified && !!clInfo?.alive && !clInfo?.eliminated && !clComp?.showWinner && clComp?.phase !== 'Terminado' && !clInfo?.champion;
  const expClMd = getExpectedCupMatchdayForWeek('C1', careerCurrentWeek) ?? 99;
  const latestExpClMd = getLatestExpectedCupMatchdayUpToWeek('C1', careerCurrentWeek);
  const isClPending = careerCurrentWeek <= 42 && isClAlive && (
    (hasChampionsThisWeek && ((clComp?.matchday || 0) < expClMd)) ||
    ((clComp?.matchday || 0) < latestExpClMd)
  );

  const latestExpUelMd = getLatestExpectedCupMatchdayUpToWeek('C3', careerCurrentWeek);
  const isUelPending = careerCurrentWeek <= 42 && isUelAlive && isRoundChronologicallyEligible && (
    (hasEuropaThisWeek && isUelPendingThisWeek) ||
    ((uelMd || 0) < latestExpUelMd)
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

  const hasPendingEuropeanMatch = isClPending || isUelPending;

  const expLeagueMd = getLeagueMatchdayForWeek(careerCurrentWeek);
  const careerLeagueMd = (career.div === 2 ? comp?.matchday2 : comp?.matchday) || 0;
  const isLeaguePending = !isNationalCareer && careerCurrentWeek >= 3 && careerCurrentWeek <= 40 && hasLeagueThisWeek && !divisionFinished && Boolean(nextFixture) && (careerLeagueMd < (expLeagueMd ?? (careerLeagueMd + 1)));

  const totalPendingMatchesThisWeek = (isClPending ? 1 : 0) + (isUelPending ? 1 : 0) + (isLeaguePending ? 1 : 0) + (isWcPending ? 1 : 0);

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
    const wcMatches = l.filter((x: any) => x.isWorldCup).length;
    const leagueMatches = l.filter((x: any) => !x.isChampions && !x.isEuropaLeague && !x.isUel && !x.isWorldCup).length;
    const pending = isNationalCareer
      ? computeWcPendingMatchesCount({ wcMatchesPlayed: wcMatches, wcComp, wcInfo, wcFinished })
      : Math.max(0, totalRoundsCount - leagueMatches);
    return { wins: w, draws: d, losses: loss, pending, clMatches, uelMatches, wcMatches, leagueMatches };
  }, [career.seasonLog, totalRoundsCount, isNationalCareer, wcComp, wcInfo, wcFinished]);

  // Últimos partidos disputados por el mánager (de Liga, Mundial, Champions o Europa League)
  const lastPlayedMatchesOverall = useMemo(() => {
    const log = career.seasonLog || [];
    if (log.length === 0) return [];

    const isSimultaneous = Boolean(career.lastSimulationFeedback?.isSimultaneous);
    const count = (isSimultaneous && log.length >= 2) ? 2 : 1;
    const entries = log.slice(0, count);

    const allTeams = (career.div === 2 ? comp?.teams2 : comp?.teams) || [];
    const clTeams = clComp?.teams || [];
    const uelTeams = uelComp?.teams || [];
    const wcTeams = wcComp?.teams || allComps?.['C2']?.teams || [];

    return entries.map((entry, idx) => {
      const isChampions = Boolean(entry.isChampions);
      const isEuropaLeague = Boolean(entry.isEuropaLeague || entry.isUel);
      const isWorldCup = Boolean(entry.isWorldCup);
      let rivalTeam: any = null;
      let aggregateInfo: any = null;

      if (isChampions) {
        rivalTeam = clTeams.find((t: any) => t.name === entry.rival || t.name === entry.rival?.name || t.id === entry.rival?.id) || {
          name: entry.rival?.name || entry.rival || 'Rival Europeo',
          color1: '#1e3a8a',
          color2: '#3b82f6'
        };

        const careerClTeam = team?.name ? (clTeams.find((t: any) => t.name === team.name) || null) : null;

        const phaseKey = ['Octavos', 'Cuartos', 'Semis'].find(p => (entry.phase === p || (entry.competitionLabel || '').includes(p) || (entry.matchday || '').toString().includes(p)));
        if (phaseKey && clComp?.bracket?.[phaseKey] && careerClTeam) {
          const bMatches = Array.isArray(clComp.bracket[phaseKey]) ? clComp.bracket[phaseKey] : [clComp.bracket[phaseKey]];
          const bMatch = bMatches.find((bm: any) => bm && (bm.hId === careerClTeam.id || bm.aId === careerClTeam.id));
          if (bMatch && bMatch.sh !== null) {
            const hasVuelta = bMatch.sh2 !== null && bMatch.sh2 !== undefined;
            const isVuelta = (entry.competitionLabel || '').includes('Vuelta') || (entry.matchday || '').toString().includes('Vuelta') || hasVuelta;

            const totHId = (bMatch.sh || 0) + (bMatch.sh2 || 0);
            const totAId = (bMatch.sa || 0) + (bMatch.sa2 || 0);

            const isUserHomeInThisMatch = entry.isHome !== undefined ? entry.isHome : true;
            const managerTot = careerClTeam.id === bMatch.hId ? totHId : totAId;
            const rivalTot = careerClTeam.id === bMatch.hId ? totAId : totHId;
            const globalLeft = isUserHomeInThisMatch ? managerTot : rivalTot;
            const globalRight = isUserHomeInThisMatch ? rivalTot : managerTot;

            let qualified = null;
            if (hasVuelta) {
              let winnerId = null;
              if (totHId > totAId) winnerId = bMatch.hId;
              else if (totAId > totHId) winnerId = bMatch.aId;
              else if (bMatch.penH !== null && bMatch.penH !== undefined) {
                winnerId = (bMatch.penH || 0) > (bMatch.penA || 0) ? bMatch.hId : bMatch.aId;
              }
              if (winnerId !== null) {
                qualified = winnerId === careerClTeam.id;
              }
            }

            let penaltiesText = null;
            if (hasVuelta && bMatch.penH !== null && bMatch.penH !== undefined && bMatch.penA !== null && bMatch.penA !== undefined) {
              const penManager = careerClTeam.id === bMatch.hId ? bMatch.penH : bMatch.penA;
              const penRival = careerClTeam.id === bMatch.hId ? bMatch.penA : bMatch.penH;
              const penLeft = isUserHomeInThisMatch ? penManager : penRival;
              const penRight = isUserHomeInThisMatch ? penRival : penManager;
              penaltiesText = `(${penLeft}-${penRight} pen.)`;
            }

            aggregateInfo = {
              phaseName: phaseKey,
              isVuelta,
              leg1Score: `${bMatch.sh} - ${bMatch.sa}`,
              leg2Score: hasVuelta ? `${bMatch.sa2} - ${bMatch.sh2}` : null,
              globalScoreText: hasVuelta ? `${globalLeft} - ${globalRight}` : `${bMatch.sh} - ${bMatch.sa}`,
              penaltiesText,
              qualified
            };
          }
        }
      } else if (isEuropaLeague) {
        rivalTeam = uelTeams.find((t: any) => t.name === entry.rival || t.name === entry.rival?.name || t.id === entry.rival?.id) || {
          name: entry.rival?.name || entry.rival || 'Rival Europeo',
          color1: '#ea580c',
          color2: '#f97316'
        };

        const careerUelTeam = team?.name ? (uelTeams.find((t: any) => t.name === team.name) || null) : null;

        const phaseKey = ['Dieciseisavos', 'Octavos', 'Cuartos', 'Semis'].find(p => (entry.phase === p || (entry.competitionLabel || '').includes(p) || (entry.matchday || '').toString().includes(p)));
        if (phaseKey && uelComp?.bracket?.[phaseKey] && careerUelTeam) {
          const bMatches = Array.isArray(uelComp.bracket[phaseKey]) ? uelComp.bracket[phaseKey] : [uelComp.bracket[phaseKey]];
          const bMatch = bMatches.find((bm: any) => bm && (bm.hId === careerUelTeam.id || bm.aId === careerUelTeam.id));
          if (bMatch && bMatch.sh !== null) {
            const hasVuelta = bMatch.sh2 !== null && bMatch.sh2 !== undefined;
            const isVuelta = (entry.competitionLabel || '').includes('Vuelta') || (entry.matchday || '').toString().includes('Vuelta') || hasVuelta;

            const totHId = (bMatch.sh || 0) + (bMatch.sh2 || 0);
            const totAId = (bMatch.sa || 0) + (bMatch.sa2 || 0);

            const isUserHomeInThisMatch = entry.isHome !== undefined ? entry.isHome : true;
            const managerTot = careerUelTeam.id === bMatch.hId ? totHId : totAId;
            const rivalTot = careerUelTeam.id === bMatch.hId ? totAId : totHId;
            const globalLeft = isUserHomeInThisMatch ? managerTot : rivalTot;
            const globalRight = isUserHomeInThisMatch ? rivalTot : managerTot;

            let qualified = null;
            if (hasVuelta) {
              let winnerId = null;
              if (totHId > totAId) winnerId = bMatch.hId;
              else if (totAId > totHId) winnerId = bMatch.aId;
              else if (bMatch.penH !== null && bMatch.penH !== undefined) {
                winnerId = (bMatch.penH || 0) > (bMatch.penA || 0) ? bMatch.hId : bMatch.aId;
              }
              if (winnerId !== null) {
                qualified = winnerId === careerUelTeam.id;
              }
            }

            let penaltiesText = null;
            if (hasVuelta && bMatch.penH !== null && bMatch.penH !== undefined && bMatch.penA !== null && bMatch.penA !== undefined) {
              const penManager = careerUelTeam.id === bMatch.hId ? bMatch.penH : bMatch.penA;
              const penRival = careerUelTeam.id === bMatch.hId ? bMatch.penA : bMatch.penH;
              const penLeft = isUserHomeInThisMatch ? penManager : penRival;
              const penRight = isUserHomeInThisMatch ? penRival : penManager;
              penaltiesText = `(${penLeft}-${penRight} pen.)`;
            }

            aggregateInfo = {
              phaseName: phaseKey,
              isVuelta,
              leg1Score: `${bMatch.sh} - ${bMatch.sa}`,
              leg2Score: hasVuelta ? `${bMatch.sa2} - ${bMatch.sh2}` : null,
              globalScoreText: hasVuelta ? `${globalLeft} - ${globalRight}` : `${bMatch.sh} - ${bMatch.sa}`,
              penaltiesText,
              qualified
            };
          }
        }
      } else if (isWorldCup) {
        rivalTeam = wcTeams.find((t: any) => t.name === entry.rival || t.name === entry.rival?.name || t.id === entry.rival?.id) || {
          name: entry.rival?.name || entry.rival || 'Selección Rival',
          color1: '#0f766e',
          color2: '#14b8a6',
          isFlag: true
        };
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
        ? `UEFA Champions League · ${clPhaseLabel(entry.phase || 'groups')}`
        : isEuropaLeague
        ? `UEFA Europa League · ${uelPhaseLabel(entry.phase || 'Dieciseisavos')}`
        : isWorldCup
        ? `Copa del Mundo · ${wcPhaseLabel(entry.phase || 'groups')}`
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
  }, [career.seasonLog, comp, clComp, uelComp, wcComp, allComps, team, career.div, career.lastSimulationFeedback]);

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

    const allTeams = (career.div === 2 ? comp?.teams2 : comp?.teams) || [];
    const clTeams = clComp?.teams || [];
    const uelTeams = uelComp?.teams || [];
    const logMap = new Map();
    const clLogList: any[] = [];
    const uelLogList: any[] = [];
    (career.seasonLog || []).forEach((l: any) => {
      if (l.isChampions) {
        clLogList.push(l);
      } else if (l.isEuropaLeague || l.isUel) {
        uelLogList.push(l);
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
          const groupTeams = clTeams.filter((t: any) => userGroup.teamIds?.includes(t.id))
            .sort((a: any, b: any) => (b.pts || 0) - (a.pts || 0) || ((b.gf || 0) - (b.ga || 0)) - ((a.gf || 0) - (a.ga || 0)) || (b.gf || 0) - (a.gf || 0));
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

    const leagueOfficeWeeks = getSpecialOfficeWeeks(totalRoundsCount);
    const scheduledClWeeks = getChampionsScheduledWeeks(totalRoundsCount);
    const scheduledUelWeeks = getEuropaLeagueScheduledWeeks();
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
          } else if (uelInfo?.eliminated) {
            isEliminated = true;
          } else {
            isProbable = true;
            uelRival = { name: 'Por Determinar (según cuadro)', color1: '#d97706', color2: '#ea580c' };
          }
        } else {
          isProbable = true;
          uelRival = { name: 'Por Determinar (según cuadro)', color1: '#d97706', color2: '#ea580c' };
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
          repEarned: isPlayed ? (result === 'W' ? 0.6 : result === 'D' ? 0.2 : -0.1) : null,
          peEarned: isPlayed ? (result === 'W' ? 2 : result === 'D' ? 1 : 0) : null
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
  }, [isNationalCareer, wcComp, wcBracketData, schedule, comp, clComp, uelComp, career, career.div, career.teamId, career.seasonLog, totalRoundsCount, isClQualified, isUelQualified, uelInfo, team]);

  useEffect(() => {
    if (isNationalCareer && ['LIGA', 'CHAMPIONS', 'EUROPA'].includes(calendarFilter)) {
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
          if (calendarFilter === 'LIGA') return !item.isChampions && !item.isEuropaLeague && !item.isWorldCup;
          if (calendarFilter === 'CHAMPIONS') return item.isChampions;
          if (calendarFilter === 'EUROPA') return item.isEuropaLeague;
          if (calendarFilter === 'VICTORIA') return item.result === 'W';
          if (calendarFilter === 'EMPATE') return item.result === 'D';
          if (calendarFilter === 'DERROTA') return item.result === 'L';
          if (calendarFilter === 'PENDIENTE') return !item.played && !item.isEliminated;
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
  const hasPendingEuropeanMatches = isClActiveForMe || isUelActiveForMe;
  const isGlobalSeasonOver = isGlobalSeasonComplete({
    currentWeek: careerCurrentWeek,
    comps: allComps || { C1: clComp, C3: uelComp },
    allLeaguesFinished,
    careerWorldCupEliminated: isWcEliminated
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
      hasPendingUserEuropeanMatches: hasPendingEuropeanMatches,
      comps: allComps || { C1: clComp, C3: uelComp },
      reviewDone,
      contractSigned,
      careerWorldCupEliminated: isWcEliminated
    })) {
      setShowEndSeasonModal(true);
    }
  }, [career?.active, career?.pendingDismissalModal, career?.pendingUltimatumModal, divisionFinished, allLeaguesFinished, careerCurrentWeek, hasPendingEuropeanMatches, allComps, clComp, uelComp, reviewDone, contractSigned, isWcEliminated]);

  const leagueOnlyLog = useMemo(() => log.filter((l: any) => !l.isChampions && !l.isEuropaLeague && !l.isUel && !l.isWorldCup), [log]);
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
    wcInfo,
    respectFrozenDismissal: true
  }), [career, standings, team, position, expected, log, leaguePlayed, seasonState?.season, cl, uelInfo, wcInfo]);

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
      divisionFinished,
      isPreseasonWeek,
      leaguePlayed,
      activeInjury,
      allComps,
      wcInfo,
      wcComp,
      isWorldCup: isNationalCareer
    }),
    [career, team, comp, standings, position, expected, rival, isHome, seasonState, clInfo, clComp, uelInfo, uelComp, divisionFinished, isPreseasonWeek, leaguePlayed, activeInjury, allComps, wcInfo, wcComp, isNationalCareer]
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
  const hasTitles = (career.trophies?.leagues || 0) > 0 || (career.trophies?.champions || 0) > 0 || (career.trophies?.uel || 0) > 0 || (career.trophies?.promotions || 0) > 0;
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
  const compHistory = (career.div === 2 ? comp?.history2 : comp?.history) || [];

  const maxLeagueRounds = useMemo(() => {
    if (!allComps) return 38;
    const rounds = Object.values(allComps)
      .filter((c: any) => c && c.type === 'league')
      .map((c: any) => {
        const r1 = Array.isArray(c.teams) && c.teams.length >= 2 ? (c.teams.length - 1) * 2 : 0;
        const r2 = Array.isArray(c.teams2) && c.teams2.length >= 2 ? (c.teams2.length - 1) * 2 : 0;
        return Math.max(r1, r2);
      });
    return rounds.length > 0 ? Math.max(...rounds) : 38;
  }, [allComps]);

  const currentGlobalMd = seasonState?.globalMatchday || 1;
  const remainingGlobalMatchdays = Math.max(0, maxLeagueRounds - currentGlobalMd + 1);

  return (
    <div className='h-full min-h-0 flex flex-col px-2 sm:px-4 py-1.5 shortland:py-1 gap-1.5 shortland:gap-1 overflow-hidden'>
      <header className='flex items-center justify-between gap-2 px-2.5 py-1.5 shortland:py-1 cn-stadium-panel backdrop-blur-md rounded-lg shrink-0'>
        <div className='flex items-center gap-2 min-w-0'>
          <button data-sfx='back' onClick={onBack} aria-label='Volver al hub' className='p-1.5 bg-[#082012]/85 backdrop-blur-md rounded-md active:scale-95 transition-all border border-emerald-400/25 text-slate-200 hover:text-amber-200 shrink-0'><ChevronLeft size={15} /></button>
          <div className='min-w-0 flex items-center gap-2 flex-wrap'>
            <div className='flex items-center gap-1.5'>
              <FmManagerIcon size={16} className='text-amber-300 shrink-0' />
              <h1 className='text-sm sm:text-base font-black uppercase italic tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-amber-100 to-amber-300 drop-shadow-md leading-none'>Modo Carrera</h1>
              <span className='text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded-sm bg-amber-500/15 text-amber-300 border border-amber-500/30'>
                T{season} · Sem {displayCareerWeek}/42
              </span>
            </div>
            {editingName ? (
              <div className='flex items-center gap-1.5'>
                <input
                  type='text'
                  enterKeyHint='done'
                  autoFocus
                  value={nameDraft}
                  maxLength={24}
                  onChange={e => setNameDraft(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      onRenameManager(nameDraft);
                      setEditingName(false);
                      e.currentTarget.blur();
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      setNameDraft(career.manager || '');
                      setEditingName(false);
                      e.currentTarget.blur();
                    }
                  }}
                  className='bg-[#082012] border border-emerald-400/35 rounded-md px-2 py-0.5 text-[10px] font-bold text-white outline-none focus:border-amber-400'
                />
                <button
                  onClick={() => { onRenameManager(nameDraft); setEditingName(false); }}
                  className='p-1 rounded-md bg-amber-400 text-[#041109] active:scale-95 transition-all'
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
                className='flex items-center gap-1 text-[8.5px] font-bold uppercase tracking-widest text-slate-300 active:scale-95 transition-all'
              >
                {career.manager} · {band.label}
                <Pencil size={10} className='text-sky-400' />
              </button>
            )}
          </div>
        </div>

        <div className='flex items-center gap-1.5 shrink-0'>
          <MusicTriggerButton compact />
          <button
            onClick={() => setShowCareerNewsModal(true)}
            className='px-2 py-1 rounded-md bg-gradient-to-tr from-rose-500/20 via-amber-500/20 to-sky-500/15 border border-amber-400/40 flex items-center gap-1 text-amber-200 hover:text-white shrink-0 shadow-md active:scale-95 transition-all text-[9px] font-black uppercase cursor-pointer'
            title='Abrir Prensa, Primicias y Crónicas'
          >
            <FmPressIcon size={14} className='text-amber-300' />
            <span className='hidden sm:inline'>Prensa</span>
            {news.length > 0 && (
              <span className='px-1 py-0.2 rounded-sm bg-amber-400 text-slate-950 text-[7.5px] font-black leading-none'>
                {news.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setShowLegendModal(true)}
            className='px-2 py-1 rounded-md bg-gradient-to-tr from-sky-500/20 to-amber-400/15 border border-sky-400/35 flex items-center gap-1 text-amber-300 shrink-0 shadow-md active:scale-95 transition-all text-[9px] font-black uppercase cursor-pointer'
            title='Ver Perfil e Historial de Leyenda'
          >
            <FmTrophyLaurelIcon size={15} className='text-amber-300' />
            <span className='hidden sm:inline'>Leyenda</span>
          </button>
        </div>
      </header>

      {/* BANDA HORIZONTAL DE RESULTADOS EN VIVO (SOLO EN VISTA VERTICAL; EN HORIZONTAL VIVE EN EL PANEL IZQUIERDO) */}
      <div className='shrink-0 land:hidden'>
        <CareerLiveTicker
          items={careerTickerItems}
          careerMatchSignature={careerMatchSignature}
          variant='top-bar'
        />
      </div>

      {/* HUD SUPERIOR HORIZONTAL COMPACTO: CLUB + PROGRESO DE LEYENDA (EN SHORTLAND VIVE DENTRO DEL SCROLL PARA NO COMER ALTURA FIJA) */}
      <div className='grid grid-cols-1 lg:grid-cols-12 gap-1.5 shrink-0 shortland:hidden'>
        <Panel className='lg:col-span-8 p-1.5'>
          <div className='flex flex-col sm:flex-row sm:items-center gap-1.5'>
            <div className='flex items-center gap-2 min-w-0 flex-1'>
              <Shield color1={team?.color1} color2={team?.color2} initial={team?.name} size='sm' isFlag={team?.isFlag} />
              <div className='min-w-0 flex-grow'>
                <div className='flex items-center gap-1.5 flex-wrap'>
                  <p className='text-[8.5px] font-black uppercase tracking-wider text-amber-400 leading-tight break-words'>
                    {isNationalCareer ? `Copa del Mundo · Selección Nacional · Clase ${cls}` : `${comp?.name} · ${career.div === 2 ? '2ª' : '1ª'} Div · Clase ${cls}`}
                  </p>
                  {career.medicalImmunityWeeks > 0 && (
                    <span className='px-1.5 py-0.5 rounded-sm bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[7.5px] font-black uppercase flex items-center gap-1'>
                      <FmImmunityShieldIcon size={11} className='text-emerald-300' />
                      Inm. ({career.medicalImmunityWeeks}s)
                    </span>
                  )}
                  {activeInjury && (
                    <span className='px-1.5 py-0.5 rounded-sm bg-red-500/20 text-red-300 border border-red-500/40 text-[7.5px] font-black uppercase flex items-center gap-1'>
                      <FmInjuryKitIcon size={11} className='text-red-300' />
                      Baja: -1 {activeInjury.label}
                    </span>
                  )}
                  <button
                    type='button'
                    data-testid='career-morale-pill'
                    onClick={() => setTab('career')}
                    title={moraleStatus.description}
                    className={`px-1.5 py-0.5 rounded-sm border text-[7.5px] font-black uppercase flex items-center gap-1 transition-all active:scale-95 cursor-pointer ${
                      moraleStatus.tier === 'euphoric'
                        ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                        : moraleStatus.tier === 'high'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                        : moraleStatus.tier === 'stable'
                        ? 'bg-slate-800/90 text-slate-200 border-white/15'
                        : moraleStatus.tier === 'tense'
                        ? 'bg-orange-500/20 text-orange-200 border-orange-400/40'
                        : 'bg-rose-500/20 text-rose-200 border-rose-400/50'
                    }`}
                  >
                    {moraleStatus.hasUltimoAliento && <FmFlameIcon size={11} className='text-amber-300' />}
                    {moraleStatus.isCrisis && <AlertTriangle size={9} className='text-rose-300' />}
                    <span>Moral {moraleStatus.score}% · {moraleStatus.shortLabel}</span>
                  </button>
                </div>
                <div className='flex items-baseline gap-2 flex-wrap'>
                  <h2 className='text-xs sm:text-sm font-black uppercase italic text-white tracking-tight leading-tight break-words'>{team?.name}</h2>
                  <p className='text-[8.5px] font-bold uppercase tracking-wider text-slate-300 leading-tight break-words'>
                    Tier {tier} · {team?.att}/{team?.opp}/{team?.def}
                    {(activeInjury || moraleMods.crisisDefPenalty > 0) && (
                      <span className='text-red-400 font-bold ml-1'>
                        ({effectiveBase.att}/{effectiveBase.opp}/{effectiveBase.def})
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className='grid grid-cols-3 gap-1 sm:w-[235px] shrink-0'>
              <Stat label='Rep.' value={career.reputation} hint={band.label} accent='amber' />
              <Stat label='PE' value={maxed ? 'Tope' : career.pe} hint={maxed ? 'Máximo' : isNationalCareer ? 'Selección' : 'Club'} />
              <Stat
                label={isNationalCareer ? 'Grupo' : 'Pos.'}
                value={isNationalCareer ? (position ? `${position}º` : '—') : (hasLeagueStarted && position ? `${position}º` : '—')}
                hint={isNationalCareer ? (wcInfo?.phaseLabel || 'Mundial') : (hasLeagueStarted ? `Esp. ${expected}º` : `Prev. ${expected}º`)}
                accent='blue'
              />
            </div>
          </div>

          <div className='mt-1 bg-black/30 rounded-md px-2 py-0.5 border border-white/5 flex items-center justify-between gap-2 shortland:hidden'>
            <p className='text-[8.5px] font-bold text-slate-200 leading-tight break-words min-w-0'>
              <span className='text-slate-400 font-black uppercase mr-1'>Contrato: {seasonsLeft === 0 ? 'último año' : `${seasonsLeft} temp.`} ·</span>
              {isNationalCareer
                ? (hasLeagueStarted ? `${wcInfo?.phaseLabel || 'Copa del Mundo'} — ${wcHeaderObjectiveNote}` : `Previa Mundialista — ${wcHeaderObjectiveNote}`)
                : (hasLeagueStarted ? `${perf.label} — ${objective?.note}` : `Pretemporada — ${objective?.note || 'Preparar debut'}`)}
            </p>
            {divisionFinished && (
              <button
                onClick={() => setShowEndSeasonModal(true)}
                className={`px-2 py-0.5 rounded-sm ${isNationalCareer ? 'bg-cyan-400 text-slate-950' : 'bg-amber-500 text-slate-950'} text-[8.5px] font-black uppercase italic tracking-wider shrink-0 active:scale-95 transition-all shadow-md cursor-pointer`}
              >
                {isNationalCareer ? (wcFinished ? 'Mundial Finalizado' : 'Mundial Concluido') : 'Liga Finalizada'}
              </button>
            )}
          </div>
        </Panel>

        {/* BARRA DINÁMICA DE PROGRESO A LEYENDA (ESCRITORIO >= LG; EN <= 1024PX SE ABRE DESDE EL TROFEO DEL HEADER) */}
        <button
          type='button'
          onClick={() => setShowLegendModal(true)}
          className='hidden lg:flex lg:col-span-4 w-full text-left bg-gradient-to-r from-[#041109] via-[#06180d] to-amber-950/35 hover:to-amber-900/35 border border-amber-500/35 hover:border-amber-400/60 rounded-md p-2 shadow-lg transition-all cursor-pointer group select-none touch-manipulation flex-col justify-between'
          title='Toca para abrir tu perfil y vitrina de trofeos de Leyenda'
        >
          <div className='flex items-center justify-between gap-2 mb-1'>
            <div className='flex items-center gap-2 min-w-0'>
              <div className='w-7 h-7 rounded-sm bg-amber-500/20 text-amber-400 border border-amber-500/35 flex items-center justify-center group-hover:scale-105 transition-transform shrink-0'>
                <FmTrophyLaurelIcon size={16} className='text-amber-300' />
              </div>
              <div className='min-w-0'>
                <p className='text-[8px] font-black uppercase tracking-widest text-amber-400 flex items-center gap-1'>
                  <Sparkles size={9} /> Progreso de Leyenda
                </p>
                <p className='text-[10px] font-black uppercase italic text-white leading-tight break-words'>
                  {band.label} <span className='text-slate-400 text-[8.5px] font-bold'>· {career.reputation}/100</span>
                </p>
              </div>
            </div>
            <span className='text-[10.5px] font-black text-amber-300 tabular-nums px-1.5 py-0.5 rounded-xs bg-black/50 border border-white/10 shrink-0'>
              {career.reputation}%
            </span>
          </div>

          <div>
            <div className='relative h-1.5 w-full bg-black/60 rounded-xs overflow-hidden border border-white/10 shadow-inner'>
              <div
                className='h-full bg-gradient-to-r from-amber-600 via-amber-400 to-yellow-300 rounded-xs transition-all duration-700'
                style={{ width: `${Math.min(100, Math.max(4, career.reputation))}%` }}
              />
            </div>

            <div className='hidden lg:flex items-center justify-between text-[7.5px] font-black uppercase text-slate-400 mt-1 px-0.5'>
              <span>0</span>
              <span>20</span>
              <span>40</span>
              <span>60</span>
              <span className='text-yellow-400 font-bold'>100 Leyenda</span>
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
              <p className='text-[8.5px] font-black uppercase tracking-wider text-red-400'>Etapa Finalizada · Sin Club</p>
              <p className='text-[10.5px] font-bold text-white leading-tight break-words'>Cesado en {team?.name}. <span className='text-[9px] font-normal text-slate-300'><strong className='text-amber-300'>{(career.offers || []).length} ofertas de rescate</strong>.</span></p>
            </div>
          </div>
          <div className='flex items-center gap-1.5 shrink-0'>
            <button
              onClick={() => setTab('market')}
              className='bg-gradient-to-r from-amber-500 to-yellow-600 text-slate-950 px-2.5 py-1 rounded-sm text-[8.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 shadow-md cursor-pointer'
            >
              <FmBriefcaseIcon size={12} className='text-slate-950' /> Ofertas ({(career.offers || []).length})
            </button>
            <button
              onClick={onOpenReview}
              className='bg-slate-800 hover:bg-slate-700 text-white px-2.5 py-1 rounded-sm text-[8.5px] font-black uppercase tracking-wider border border-white/15 active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
            >
              <FileSignature size={11} /> Balance
            </button>
            <button
              onClick={() => setTab('legend')}
              className='px-2.5 bg-white/10 hover:bg-white/15 text-white py-1 rounded-sm text-[8.5px] font-black uppercase tracking-wider active:scale-95 transition-all flex items-center gap-1 cursor-pointer border border-white/10'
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
            exit={{ opacity: 0, y: -20 }}
            className='fixed top-3 left-1/2 -translate-x-1/2 z-50 max-w-md w-[92%] bg-[#06180d]/95 border border-sky-400/50 shadow-2xl rounded-md p-2.5 flex items-center gap-2.5 backdrop-blur-xl'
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
        <aside className='order-last land:order-first land:w-[152px] shortland:w-[148px] lg:w-[166px] shrink-0 land:h-full land:min-h-0 land:overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar'>
          <Panel className='p-1 shortland:p-0.5 grid grid-cols-5 land:grid-cols-1 gap-1 shrink-0'>
            <TabButton
              active={tab === 'main'}
              onClick={() => setTab('main')}
              icon={<FmMatchBallIcon size={16} className={tab === 'main' ? 'text-[#041109]' : 'text-emerald-300'} />}
              label='Partido'
            />
            <TabButton
              active={tab === 'squad'}
              onClick={() => setTab('squad')}
              icon={<FmTacticsIcon size={16} className={tab === 'squad' ? 'text-[#041109]' : 'text-amber-300'} />}
              label='Plantilla'
              badge={`${(career.tactic || base).att}-${(career.tactic || base).opp}-${(career.tactic || base).def}`}
            />
            <TabButton
              active={tab === 'competitions'}
              onClick={() => setTab('competitions')}
              icon={<FmTrophyLaurelIcon size={16} className={tab === 'competitions' ? 'text-[#041109]' : 'text-yellow-300'} />}
              label='Torneos'
              badge={isNationalCareer ? (wcInfo?.phaseLabel || 'Mundial') : isClAlive ? 'UCL' : isUelAlive ? 'UEL' : isClQualified ? 'UCL' : isUelQualified ? 'UEL' : (hasLeagueStarted && position ? `${position}º` : 'Pre')}
            />
            <TabButton
              active={tab === 'market'}
              onClick={() => setTab('market')}
              icon={<FmTransferArrowsIcon size={16} className={tab === 'market' ? 'text-[#041109]' : 'text-sky-300'} />}
              label='Mercado'
              badge={(career.offers || []).length > 0 ? career.offers.length : (isMarketOpen ? 'ON' : null)}
            />
            <TabButton
              active={tab === 'career'}
              onClick={() => setTab('career')}
              icon={<FmManagerIcon size={16} className={tab === 'career' ? 'text-[#041109]' : 'text-cyan-300'} />}
              label='Carrera'
              badge={`${coreMet}/${coreObjectives.length}`}
            />
          </Panel>

          {/* CUADRO COMPACTO DE MARCADORES EN VIVO (SOLO EN VISTA HORIZONTAL DEBAJO DE LAS OPCIONES DE CARRERA) */}
          <div className='hidden land:block mt-1.5'>
            <CareerLiveTicker
              items={careerTickerItems}
              careerMatchSignature={careerMatchSignature}
              variant='sidebar-square'
            />
          </div>
        </aside>

        <div className='flex-1 min-h-0 min-w-0 flex flex-col gap-1.5 overflow-hidden'>
          {/* COCKPIT EN 3 ESCALAS VERTICALES EN HORIZONTAL (2 COLUMNAS DE SCROLL INDEPENDIENTE + RAIL LATERAL) */}
          <div className='flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar flex flex-col gap-1.5 pr-0.5 pb-2 land:pb-0 land:overflow-hidden land:grid land:grid-cols-12 land:grid-rows-[minmax(0,1fr)] land:pr-0'>
            <div className='shrink-0 land:shrink land:h-full land:min-h-0 land:col-span-7 shortland:col-span-6 land:overflow-y-auto land:overscroll-y-contain land:touch-pan-y custom-scrollbar space-y-1.5 land:pr-0.5'>
              {/* BANNER COMPACTO DEL CLUB SOLO EN MÓVIL HORIZONTAL (SCROLLEABLE CON EL COCKPIT) */}
              <Panel className='hidden shortland:block px-2 py-1'>
                <div className='flex flex-wrap items-center justify-between gap-x-2 gap-y-1'>
                  <div className='flex items-center gap-1.5 min-w-[130px] flex-1'>
                    <Shield color1={team?.color1} color2={team?.color2} initial={team?.name} size='xs' isFlag={team?.isFlag} />
                    <div className='min-w-0'>
                      <div className='flex items-center gap-1.5 flex-wrap'>
                        <h2 className='text-[11px] font-black uppercase italic text-white leading-tight break-words'>{team?.name}</h2>
                        <span className='text-[8px] font-black uppercase text-amber-400 shrink-0'>{isNationalCareer ? 'Selección' : `${career.div === 2 ? '2ª' : '1ª'} Div`}</span>
                        {activeInjury && (
                          <span className='text-[7.5px] font-black uppercase text-red-300 bg-red-500/20 px-1 rounded-sm shrink-0'>-1 {activeInjury.label}</span>
                        )}
                      </div>
                      <p className='text-[8px] font-bold uppercase text-slate-300 leading-tight break-words'>
                        {comp?.name} · Tier {tier} · {team?.att}/{team?.opp}/{team?.def}
                      </p>
                    </div>
                  </div>
                  <div className='flex items-center gap-1.5 shrink-0'>
                    <button
                      type='button'
                      onClick={() => setTab('career')}
                      className={`px-1.5 py-0.5 rounded border text-[8.5px] font-black tabular-nums cursor-pointer ${
                        moraleStatus.hasUltimoAliento
                          ? 'bg-amber-950/85 border-amber-400/45 text-amber-200'
                          : moraleStatus.isCrisis
                          ? 'bg-rose-950/85 border-rose-400/45 text-rose-200'
                          : 'bg-[#041109]/85 border-emerald-400/25 text-emerald-200'
                      }`}
                    >
                      Moral {moraleStatus.score}%
                    </button>
                    <span className='px-1.5 py-0.5 rounded bg-[#041109]/85 border border-amber-400/30 text-[8.5px] font-black text-amber-300 tabular-nums'>Rep {career.reputation}</span>
                    <span className='px-1.5 py-0.5 rounded bg-[#041109]/85 border border-cyan-400/30 text-[8.5px] font-black text-cyan-300 tabular-nums'>{maxed ? 'PE Max' : `${career.pe} PE`}</span>
                    <span className='px-1.5 py-0.5 rounded bg-[#041109]/85 border border-blue-400/30 text-[8.5px] font-black text-blue-300 tabular-nums'>{hasLeagueStarted && position ? `${position}º` : '—'}</span>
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
                      <span className='text-[8px] font-black uppercase tracking-wider text-cyan-300 block'>
                        {marketNotice?.type === 'OPENING'
                          ? `Apertura de Mercado · Sem. ${careerCurrentWeek}`
                          : marketNotice?.type === 'CLOSING'
                            ? `Cierre de Mercado · Sem. ${careerCurrentWeek}`
                            : `Mercado Activo · Quedan ${marketWindow.weeksRemaining} sem.`}
                      </span>
                      <p className='text-[9.5px] font-black uppercase italic text-white leading-tight break-words'>
                        {marketNotice?.title || `${marketWindow.label} (${marketWindow.rangeLabel})`}
                      </p>
                    </div>
                  </div>
                  <button
                    type='button'
                    onClick={() => setTab('market')}
                    className='px-2 py-1 rounded-sm bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-[8.5px] font-black uppercase italic tracking-wider shrink-0 active:scale-95 transition-all cursor-pointer'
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
                      <p className='text-[8px] font-black uppercase tracking-wider text-amber-300 leading-tight break-words'>
                        Ultimátum Activo · {career.activeUltimatum.matchesLeft} {career.activeUltimatum.matchesLeft === 1 ? 'partido restante' : 'partidos restantes'}
                      </p>
                      <p className='text-[10px] font-black italic text-white leading-tight break-words'>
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
                          className={`w-5 h-5 rounded-xs text-[8.5px] font-black flex items-center justify-center border ${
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

              {career.fired && !divisionFinished ? (
                <Panel className='p-3 text-center relative overflow-hidden space-y-2.5 border-rose-500/45'>
                  <div className='flex items-center justify-center gap-2'>
                    <AlertOctagon size={20} className='text-rose-400 shrink-0' />
                    <h3 className='text-xs sm:text-sm font-black uppercase italic text-white'>
                      Has sido cesado del club
                    </h3>
                  </div>
                  <p className='text-[9.5px] font-bold text-slate-300 leading-snug'>
                    {team?.name || 'Tu club'} rescindió tu contrato. Revisa el Buzón para ofertas de rescate o archiva tu carrera.
                  </p>
                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5'>
                    <button
                      onClick={() => setTab('inbox')}
                      className='w-full cn-primary-cta py-2 px-3 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer'
                    >
                      <FmBriefcaseIcon size={15} className='text-[#041109]' />
                      <span>Ofertas de Rescate ({career.offers?.length || 0})</span>
                    </button>
                    {(onSimulateGlobalMatchday || onSimulateWorld) && (
                      <button
                        onClick={onSimulateGlobalMatchday || onSimulateWorld}
                        className='w-full bg-slate-800 hover:bg-slate-700 text-white py-2 px-3 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all border border-white/15 flex items-center justify-center gap-1.5 cursor-pointer'
                      >
                        <FastForward size={13} />
                        <span>Avanzar Semana {displayCareerWeek}</span>
                      </button>
                    )}
                  </div>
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
              ) : divisionFinished ? (
                <Panel className={`p-2.5 sm:p-3 text-center relative overflow-hidden space-y-2.5 ${isNationalCareer ? 'border-cyan-400/35 bg-gradient-to-br from-[#061c24]/95 via-[#071f29]/85 to-[#041118]/95' : ''}`}>
                  <div className='flex items-center justify-center gap-2'>
                    {isNationalCareer ? (
                      <div className='w-6 h-6 rounded-sm bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 flex items-center justify-center shrink-0'>
                        <FmGlobeIcon size={14} className='text-cyan-300' />
                      </div>
                    ) : (
                      <FmTrophyLaurelIcon size={18} className='text-amber-300' />
                    )}
                    <h3 className='text-xs sm:text-sm font-black uppercase italic text-white'>
                      {career.fired
                        ? 'Has sido cesado del club'
                        : isWcEliminatedEarly
                          ? `Participación Concluida · ${wcInfo?.phaseLabel || 'Mundial'}`
                          : isGlobalSeasonOver
                            ? (isNationalCareer ? `Copa del Mundo ${season} Finalizada` : `Temporada ${season} Finalizada`)
                            : hasPendingEuropeanMatches
                              ? 'Liga Finalizada · Europa en Curso'
                              : (isNationalCareer ? 'Mundial Finalizado · Ligas en Curso' : 'Liga Finalizada · Temporada en Curso')}
                    </h3>
                  </div>
                  <p className='text-[9.5px] font-bold text-slate-300 shortland:hidden'>
                    {career.fired
                      ? 'Contrato rescindido. Revisa el Buzón o Balance Completo para cambiar de club.'
                        : isWcEliminatedEarly
                          ? (contractSigned
                            ? `Continuidad confirmada en ${team?.name || 'tu selección'}. Avanza a la próxima temporada.`
                            : `Eliminado del Mundial. Revisa balance, ofertas${isWorldCupSeason((season || 1) + 1) ? ', sigue en el cargo' : ''} o cierra ciclo.`)
                          : !isGlobalSeasonOver
                            ? (isClPending || isUelPending
                                ? 'Compromiso continental pendiente esta semana.'
                                : isClActiveForMe || isUelActiveForMe
                                  ? `Liga concluida. Siguiente cita europea: ${isClActiveForMe ? `UCL Sem. ${nextClWeek}` : `UEL Sem. ${nextUelWeek}`}.`
                                  : `Sem. ${displayCareerWeek}/42${!uelFinished ? ' · UEL Sem. 39' : ''}${!clTournamentFinished ? ' · UCL Sem. 41' : ''}.`)
                            : contractSigned
                              ? 'Contrato firmado: balance de temporada cerrado.'
                              : isNationalCareer
                                ? (onContinueWorldCup
                                    ? 'Mundial concluido. Sigue con tu selección, acepta una oferta o elige nuevo destino.'
                                    : `Mundial concluido (próx. Temp. ${getNextWorldCupSeason((season || 1) + 1)}). Firma oferta o elige nuevo club.`)
                                : reviewDone
                                  ? 'Balance de temporada resuelto.'
                                  : 'Temporada completada. Abre el Balance o inicia la siguiente temporada.'}
                  </p>

                  {isWcEliminatedEarly && (
                    <div className='space-y-1.5'>
                      {onContinueWorldCup && !contractSigned && (
                        <button
                          onClick={onContinueWorldCup}
                          className='w-full py-2.5 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer cn-primary-cta shadow-md'
                        >
                          <Globe size={13} className='stroke-[2.5]' />
                          <span>Continuar en {team?.name || 'Selección'} · Próximo Mundial</span>
                        </button>
                      )}

                      {onNewSeason && (
                        <button
                          onClick={!contractSigned ? (onFinishWorldCup || onNewSeason) : onNewSeason}
                          className={`w-full py-2.5 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                            !contractSigned && onContinueWorldCup
                              ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-400/35 shadow-md'
                              : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md border border-amber-300/60'
                          }`}
                        >
                          <RotateCcw size={13} className='stroke-[2.5]' />
                          <span>
                            {!contractSigned
                              ? 'Finalizar Mundial · Elegir Equipo'
                              : 'Sortear Próximo Mundial'}
                          </span>
                        </button>
                      )}

                      <div className='grid grid-cols-2 gap-1.5'>
                        <button
                          onClick={() => setTab('market')}
                          className='w-full bg-gradient-to-r from-amber-500 to-yellow-600 text-slate-950 py-2 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all shadow-md cursor-pointer'
                        >
                          Buzón {career.offers?.length > 0 && `(${career.offers.length})`}
                        </button>
                        <button
                          onClick={onOpenReview}
                          className='w-full bg-cyan-950/75 hover:bg-cyan-900/75 text-cyan-100 py-2 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all border border-cyan-400/40 cursor-pointer'
                        >
                          Ver balance
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Panel de sincronización de Temporada Global si otras ligas europeas aún tienen jornadas pendientes */}
                  {!allLeaguesFinished && (
                    <div className='p-2.5 bg-slate-950/60 rounded-md border border-amber-500/30 space-y-2 text-left'>
                      <div className='flex items-center justify-between gap-2'>
                        <div className='flex items-center gap-2 min-w-0'>
                          <div className='w-7 h-7 rounded-sm bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30 shrink-0'>
                            <Globe size={14} />
                          </div>
                          <div className='min-w-0'>
                            <p className='text-[8.5px] font-black uppercase tracking-widest text-emerald-400 leading-tight break-words'>
                              Temporada Global · Sem. {displayCareerWeek}/42 (J.{currentGlobalMd}/{maxLeagueRounds})
                            </p>
                            <p className='text-[9.5px] font-bold text-slate-200 leading-tight break-words'>
                              Otras ligas continúan en juego
                            </p>
                          </div>
                        </div>
                        <span className='px-2 py-0.5 rounded-sm bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[8px] font-black uppercase tracking-wider shrink-0'>
                          {remainingGlobalMatchdays} J. rest.
                        </span>
                      </div>
                      <p className='text-[8.5px] font-bold text-slate-300 leading-snug shortland:hidden'>
                        {isNationalCareer
                          ? 'Las ligas europeas siguen su calendario. Avanza semana a semana o simula el resto.'
                          : `Liga completada (${totalRoundsCount} J.). Avanza por semanas o simula las jornadas restantes.`}
                      </p>
                      <div className='grid grid-cols-2 gap-1.5'>
                        <button
                          onClick={onSimulateGlobalMatchday || onSimulateWorld}
                          className='w-full bg-slate-800/70 hover:bg-slate-700/80 text-slate-200 py-2 px-2 rounded-md text-[8.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 border border-white/10 cursor-pointer'
                        >
                          <Dices size={12} className='text-slate-300 shrink-0' /> Sim. Semana {displayCareerWeek}
                        </button>
                        <button
                          onClick={onSimulateAllRemainingLeagues}
                          className='w-full bg-slate-800/70 hover:bg-slate-700/80 text-slate-200 py-2 px-2 rounded-md text-[8.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 border border-white/10 cursor-pointer'
                        >
                          <FastForward size={12} className='text-slate-300 shrink-0' /> Sim. Resto ({remainingGlobalMatchdays} J)
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Avance semanal tras concluir ligas mientras queden finales europeas o cierre semanal (p. ej. Semana 40 -> 41 Gran Final UCL, Semana 42 cierre) */}
                  {allLeaguesFinished && !isGlobalSeasonOver && !isClPending && !isUelPending && careerCurrentWeek <= 42 && (onSimulateGlobalMatchday || onSimulateWorld) && (
                    <div className='p-2.5 bg-slate-950/60 rounded-md border border-sky-400/35 space-y-2 text-left'>
                      <div className='flex items-center justify-between gap-2'>
                        <div className='min-w-0'>
                          <p className='text-[8.5px] font-black uppercase tracking-widest text-sky-300 leading-tight break-words'>
                            Calendario Oficial · Semana {displayCareerWeek}/42
                          </p>
                          <p className='text-[9.5px] font-bold text-slate-200 leading-tight break-words'>
                            {!uelFinished
                              ? 'Pendiente: Final UEFA Europa League (Sem. 39)'
                              : !clTournamentFinished
                                ? 'Pendiente: Final UEFA Champions League (Sem. 41)'
                                : isWorldCupActive(allComps?.['C2'])
                                  ? 'Pendiente: Copa del Mundo en curso (Sem. 42)'
                                  : 'Pendiente: Cierre de Temporada (Sem. 42)'}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={onSimulateGlobalMatchday || onSimulateWorld}
                        className='cn-primary-cta w-full py-2 px-3 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                      >
                        <FastForward size={13} /> {displayCareerWeek >= 42 ? 'Cerrar Semana 42 → Fin de Temporada' : `Avanzar Semana ${displayCareerWeek} → ${displayCareerWeek + 1}`}
                      </button>
                    </div>
                  )}

                  <div className='space-y-1.5'>
                    {isClDrawWeek && isClQualified && !clTournamentFinished && careerCurrentWeek < 40 && (
                      <div className='w-full bg-blue-950/60 text-blue-100 px-2.5 py-1.5 rounded-md text-[8.5px] font-black uppercase italic tracking-wider flex items-center justify-between gap-2 border border-blue-400/35'>
                        <span className='flex items-center gap-1.5 min-w-0 leading-tight break-words'>
                          <Calendar size={12} className='text-amber-300 shrink-0' />
                          <span className='leading-tight break-words'>
                            {careerCurrentWeek === 2
                              ? 'Sorteo Grupos UEFA · Sem. 2'
                              : 'Sorteo Octavos UEFA · Sem. 20'}
                          </span>
                        </span>
                        <span className='text-[7.5px] font-black not-italic px-1.5 py-0.5 rounded-sm bg-blue-500/20 text-blue-200 border border-blue-400/30 shrink-0'>
                          Automático
                        </span>
                      </div>
                    )}

                    {isClQualified && !clTournamentFinished && careerCurrentWeek <= 42 && clInfo?.alive && (
                      <div className='space-y-1.5'>
                        {isClPending ? (
                          <div className='grid grid-cols-2 gap-1.5'>
                            <button
                              onClick={() => {
                                if (onPlayChampionsMatch) {
                                  onPlayChampionsMatch();
                                } else {
                                  if (onOpenChampions) onOpenChampions();
                                  setTab('cl');
                                }
                              }}
                              className='w-full py-2 rounded-md text-[9.5px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1.5 border bg-blue-600 hover:bg-blue-500 text-white border-blue-400/40 active:scale-95 shadow-md cursor-pointer'
                            >
                              <FmMatchBallIcon size={15} className='text-white' />
                              <span>Jugar UCL</span>
                            </button>
                            {onSimulateChampionsMatch && (
                              <button
                                data-sfx='action'
                                onClick={onSimulateChampionsMatch}
                                className='w-full py-2 rounded-md text-[9.5px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1.5 border bg-blue-700 hover:bg-blue-600 text-white border-blue-400/30 active:scale-95 shadow-md cursor-pointer'
                              >
                                <Dices size={13} className='text-blue-200' />
                                <span>Simular UCL</span>
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className='px-2.5 py-1.5 rounded-md bg-blue-950/50 border border-blue-400/30 text-[8.5px] font-black uppercase tracking-wider text-blue-200'>
                            Próxima ronda UCL ({clInfo?.phaseLabel || 'Eliminatoria'}){nextClWeek ? ` · Semana ${nextClWeek}` : ''}
                          </div>
                        )}
                        <button
                          onClick={() => setTab('cl')}
                          className='w-full py-1.5 rounded-md text-[8.5px] font-black uppercase tracking-wider bg-blue-950/40 hover:bg-blue-900/50 text-blue-300 border border-blue-500/20 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                        >
                          <FmTrophyLaurelIcon size={14} className='text-blue-300' /> Ver Hub de Champions League
                        </button>
                      </div>
                    )}

                    {isClQualified && (clTournamentFinished || careerCurrentWeek > 42 || !clInfo?.alive) && (
                      <button
                        onClick={() => setTab('cl')}
                        className='w-full bg-slate-800 hover:bg-slate-700 text-white py-2 rounded-md text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all shadow-md flex items-center justify-center gap-1.5 border border-blue-400/20 cursor-pointer'
                      >
                        <FmTrophyLaurelIcon size={15} className='text-amber-300' />
                        <span>Ver Hub UCL {clTournamentFinished ? '(Finalizada)' : ''}</span>
                      </button>
                    )}

                    {isUelQualified && (
                      <div>
                        {!uelFinished && isUelPending && careerCurrentWeek <= 42 && uelInfo?.alive ? (
                          <div className='space-y-1.5'>
                            <div className='grid grid-cols-2 gap-1.5'>
                              <button
                                onClick={() => {
                                  if (onPlayUelMatch) {
                                    onPlayUelMatch();
                                  } else {
                                    if (onOpenUel) onOpenUel();
                                    setTab('uel');
                                  }
                                }}
                                className='w-full py-2 rounded-md text-[9.5px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1.5 border bg-gradient-to-r from-amber-600 to-orange-700 hover:from-amber-500 hover:to-orange-600 text-white border-amber-400/40 active:scale-95 shadow-md cursor-pointer'
                              >
                                <FmMatchBallIcon size={15} className='text-white' />
                                <span>Jugar UEL</span>
                              </button>
                              {onSimulateUelMatch && (
                                <button
                                  data-sfx='action'
                                  onClick={onSimulateUelMatch}
                                  className='w-full py-2 rounded-md text-[9.5px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1.5 border bg-slate-800 hover:bg-slate-700 text-amber-300 border-amber-500/30 active:scale-95 shadow-md cursor-pointer'
                                >
                                  <Dices size={13} className='text-amber-400' />
                                  <span>Simular UEL</span>
                                </button>
                              )}
                            </div>
                            <button
                              onClick={() => setTab('uel')}
                              className='w-full py-1.5 rounded-md text-[8.5px] font-black uppercase tracking-wider bg-amber-950/40 hover:bg-amber-900/50 text-amber-300 border border-amber-500/20 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                            >
                              <FmFlameIcon size={13} className='text-amber-400' /> Ver Hub de Europa League
                            </button>
                          </div>
                        ) : (
                          <div className='space-y-1'>
                            {!uelFinished && uelInfo?.alive && (
                              <div className='px-2.5 py-1 rounded-md bg-amber-950/40 border border-amber-500/25 text-[8.5px] font-black uppercase tracking-wider text-amber-200'>
                                Próxima ronda UEL ({uelPhaseLabel(uelComp?.phase)}){nextUelWeek ? ` · Semana ${nextUelWeek}` : ''}
                              </div>
                            )}
                            <button
                              onClick={() => setTab('uel')}
                              className='w-full bg-slate-800 hover:bg-slate-700 text-white py-2 rounded-md text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all shadow-md flex items-center justify-center gap-1.5 border border-amber-500/20 cursor-pointer'
                            >
                              <FmFlameIcon size={14} className='text-amber-400' />
                              <span>Ver Hub UEL {uelFinished ? '(Finalizada)' : ''}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {!isWcEliminatedEarly && onContinueWorldCup && isNationalCareer && !contractSigned && divisionFinished && (
                      <button
                        onClick={onContinueWorldCup}
                        className='w-full py-2.5 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer cn-primary-cta shadow-md'
                      >
                        <FmGlobeIcon size={14} className='text-[#041109]' />
                        <span>Continuar en {team?.name || 'Selección'} · Próximo Mundial</span>
                      </button>
                    )}

                    {!isWcEliminatedEarly && onNewSeason && isGlobalSeasonOver && (
                      <button
                        onClick={isNationalCareer && !contractSigned ? (onFinishWorldCup || onNewSeason) : onNewSeason}
                        className={`w-full py-2.5 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          isNationalCareer && !contractSigned && onContinueWorldCup
                            ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-400/35 shadow-md'
                            : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md border border-amber-300/60'
                        }`}
                      >
                        <RotateCcw size={13} className='stroke-[2.5]' />
                        <span>
                          {isNationalCareer && !contractSigned
                            ? 'Finalizar Mundial · Elegir Equipo'
                            : isNationalCareer && contractSigned
                              ? 'Sortear Próximo Mundial'
                              : 'Iniciar Nueva Temporada Global'}
                        </span>
                      </button>
                    )}

                    {!isWcEliminatedEarly && (
                      <div className='grid grid-cols-2 gap-1.5'>
                        <button
                          onClick={() => setTab('market')}
                          className='w-full bg-gradient-to-r from-amber-500 to-yellow-600 text-slate-950 py-2 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all shadow-md cursor-pointer'
                        >
                          Buzón {career.offers?.length > 0 && `(${career.offers.length})`}
                        </button>
                        <button
                          onClick={onOpenReview}
                          className='w-full bg-slate-800 hover:bg-slate-700 text-white py-2 rounded-md text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all border border-white/10 cursor-pointer'
                        >
                          Ver balance
                        </button>
                      </div>
                    )}
                    {career.fired && onArchiveAndResetCareer && (
                      <button
                        type='button'
                        onClick={onArchiveAndResetCareer}
                        className='w-full py-2 px-3 rounded-md bg-rose-950/65 hover:bg-rose-900/75 text-rose-200 border border-rose-500/40 text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                      >
                        <Trash2 size={12} />
                        <span>No aceptar ofertas · Archivar Carrera y Salir</span>
                      </button>
                    )}
                  </div>
                </Panel>

              ) : isPreseasonWeek ? (
                /* PRETEMPORADA NO BLOQUEANTE Y VENTANA DE MERCADO DE VERANO */
                <Panel className='p-2.5 space-y-2 border-cyan-400/35 bg-gradient-to-br from-[#082012] via-[#0d2d1b] to-cyan-950/55'>
                  <div className='flex items-center justify-between gap-2'>
                    <div className='min-w-0'>
                      <span className='text-[8px] font-black uppercase tracking-wider text-cyan-300 block'>
                        Semana {displayCareerWeek} de 42 · {isNationalCareer ? 'Concentración Mundialista' : 'Pretemporada'}
                      </span>
                      <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-0.5 leading-tight break-words'>
                        {isNationalCareer
                          ? (careerCurrentWeek === 2 ? 'Recta Final Pre-Mundial' : 'Concentración FIFA')
                          : (careerCurrentWeek === 2 ? 'Sorteo UEFA · Mercado' : 'Mercado de Verano')}
                      </h3>
                      <p className='text-[8.5px] font-bold text-slate-300 mt-0.5 leading-snug break-words shortland:hidden'>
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
                      <p className='text-[8px] font-black uppercase text-white'>Entreno</p>
                      <p className='text-[7px] font-bold text-amber-300'>{career.pe} PE</p>
                    </button>
                    <button
                      onClick={() => setTab('squad')}
                      className='p-1.5 bg-[#041109]/70 hover:bg-[#0b2817]/90 rounded-md border border-emerald-400/20 text-center active:scale-95 transition-all cursor-pointer'
                    >
                      <FmTacticsIcon size={16} className='text-amber-300 mx-auto mb-0.5' />
                      <p className='text-[8px] font-black uppercase text-white'>Táctica</p>
                      <p className='text-[7px] font-bold text-sky-300'>{(career.tactic || base).att}-{(career.tactic || base).opp}-{(career.tactic || base).def}</p>
                    </button>
                    <button
                      onClick={() => setTab('jobs')}
                      className='p-1.5 rounded-md border text-center active:scale-95 transition-all bg-sky-500/20 hover:bg-sky-500/30 border-sky-400/40 text-sky-300 cursor-pointer'
                    >
                      <FmTransferArrowsIcon size={16} className='text-sky-300 mx-auto mb-0.5' />
                      <p className='text-[8px] font-black uppercase text-white'>Mercado</p>
                      <p className='text-[7px] font-black text-sky-300'>{isNationalCareer ? 'Selecciones' : 'Verano Abierto'}</p>
                    </button>
                  </div>

                  {/* Botón ágil para avanzar (sin manipulación del sorteo UCL) */}
                  <div className='space-y-1'>
                    {!isNationalCareer && isClDrawWeek && isClQualified && !championsFinished && (
                      <div className='w-full bg-blue-950/60 text-blue-100 px-2.5 py-1 rounded-sm text-[8px] font-black uppercase italic tracking-wider flex items-center justify-between gap-2 border border-blue-400/35'>
                        <span className='flex items-center gap-1.5 min-w-0 leading-tight break-words'>
                          <Calendar size={11} className='text-amber-300 shrink-0' />
                          Sorteo UCL · Sem. {careerCurrentWeek}
                        </span>
                        <span className='text-[7.5px] font-black not-italic text-blue-300 shrink-0'>Automático</span>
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
                      className='cn-primary-cta w-full py-2 rounded-md text-[9.5px] font-black uppercase italic tracking-widest active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                    >
                      <FastForward size={13} /> Avanzar Semana {careerCurrentWeek} → {careerCurrentWeek + 1}
                    </button>
                  </div>
                </Panel>

              ) : totalPendingMatchesThisWeek > 0 ? (
                <div className='space-y-2'>
                  {/* COMPROMISO INTERNACIONAL: COPA DEL MUNDO (si está pendiente esta semana) */}
                  {isWcPending && (
                    <Panel className='p-2.5 border-cyan-500/40 border-l-2 border-l-cyan-400 bg-gradient-to-br from-slate-900/95 via-cyan-950/50 to-emerald-950/40 space-y-2'>
                      <div className='flex items-center justify-between gap-2'>
                        <p className='text-[8.5px] font-black uppercase tracking-widest text-cyan-300 flex items-center gap-1.5 leading-tight break-words'>
                          <Globe size={12} className='text-cyan-400 shrink-0' /> Mundial · {wcInfo?.phaseLabel || 'Fase de Grupos'}
                        </p>
                        <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-sm bg-cyan-900/60 text-cyan-200 border border-cyan-400/40 shrink-0'>
                          Sem. {displayCareerWeek}/42
                        </span>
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
                                  className='text-[11px] sm:text-xs font-black uppercase italic tracking-wider text-white leading-none'
                                >
                                  {getTeamCode(team)}
                                </p>
                              </div>
                              <p className={`mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0 text-[7.5px] font-black uppercase leading-tight tabular-nums ${activeInjury ? 'text-rose-300' : 'text-cyan-300'}`}>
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
                                  className='text-[11px] sm:text-xs font-black uppercase italic tracking-wider text-cyan-200 leading-none'
                                >
                                  {getTeamCode(wcInfo?.rivalTeam || wcInfo?.rivalName || 'Rival')}
                                </p>
                              </div>
                              {wcInfo?.rivalTeam && (
                                <p className='mt-0.5 flex flex-wrap items-center justify-end gap-x-1.5 gap-y-0 text-[7.5px] font-bold uppercase text-slate-300 leading-tight tabular-nums'>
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
                        <p className='text-[8px] font-bold text-slate-300 text-center pt-1 border-t border-white/5'>
                          {wcInfo?.groupName
                            ? `${wcInfo.groupName} · Jornada ${wcInfo?.groupRoundNumber || ((wcComp?.matchday || 0) + 1)} de 3`
                            : `Eliminatoria Directa · ${wcInfo?.phaseLabel || 'Mundial'}`}
                        </p>
                      </div>

                      {/* Táctica rápida de 1 toque */}
                      <div className='bg-[#041109]/70 rounded-md p-1.5 border border-emerald-400/20 space-y-1'>
                        <div className='flex items-center justify-between px-0.5'>
                          <span className='text-[7.5px] font-black uppercase tracking-widest text-cyan-300'>Táctica Rápida</span>
                          <button
                            onClick={() => setTab('squad')}
                            className='text-[7.5px] font-bold text-amber-300/90 hover:text-amber-200 uppercase cursor-pointer'
                          >
                            Plantilla & PE →
                          </button>
                        </div>
                        <div className='flex flex-nowrap items-center gap-1 overflow-x-auto no-scrollbar'>
                          {options.map(o => {
                            const active = sameDist(career.tactic || base, o);
                            return (
                              <button
                                key={`wqt-${o.att}-${o.opp}-${o.def}`}
                                onClick={() => onSetTactic(o)}
                                className={`px-2 py-0.5 rounded-sm border text-[9px] font-black italic tabular-nums shrink-0 whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                                  active
                                    ? 'bg-cyan-400 text-[#041109] border-cyan-200'
                                    : 'bg-[#082012]/85 hover:bg-[#0e311d] text-slate-200 border-emerald-400/20'
                                }`}
                              >
                                {o.att}-{o.opp}-{o.def}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {activeInjury && (
                        <div className='bg-red-950/50 border border-red-500/40 rounded-md px-2 py-1 flex items-center gap-2'>
                          <AlertTriangle size={12} className='text-red-400 shrink-0' />
                          <p className='text-[8px] font-bold text-red-200 leading-tight break-words'>
                            <span className='text-white font-black uppercase'>Baja: -1 {activeInjury.label}</span> · Solo este partido
                          </p>
                        </div>
                      )}

                      {(moraleMods.rerollAvailable || moraleMods.crisisDefPenalty > 0 || moraleMods.protectedFromStatPenalty) && (
                        <div className={`rounded-md px-2 py-1 flex items-center gap-2 border ${
                          moraleMods.rerollAvailable
                            ? 'bg-amber-950/45 border-amber-400/40 text-amber-200'
                            : moraleMods.crisisDefPenalty > 0
                            ? 'bg-rose-950/50 border-rose-500/45 text-rose-200'
                            : 'bg-orange-950/45 border-orange-400/40 text-orange-200'
                        }`}>
                          {moraleMods.rerollAvailable ? <FmFlameIcon size={12} className='text-amber-300 shrink-0' /> : <FmDismissalWarningIcon size={12} className='text-rose-300 shrink-0' />}
                          <p className='text-[8px] font-bold leading-tight break-words'>
                            {moraleMods.rerollAvailable
                              ? 'Último Aliento: 1 reintento si fallas un dado.'
                              : moraleMods.crisisDefPenalty > 0
                              ? 'Crisis Vestuario: -1 DEF hasta superar 20% moral.'
                              : 'Crisis Vestuario: base intacta, -3 conf. directiva.'}
                          </p>
                        </div>
                      )}

                      <div className='bg-gradient-to-r from-cyan-950/35 via-[#082012]/90 to-amber-950/25 rounded-md px-2 py-1.5 border border-emerald-400/20 flex items-center justify-between gap-2'>
                        <div className='flex items-center gap-1.5 min-w-0'>
                          <Dumbbell size={12} className='text-amber-400 shrink-0' />
                          <div className='min-w-0'>
                            <p className='text-[8px] font-black uppercase tracking-widest text-amber-300'>Entreno</p>
                            <p className='text-[8.5px] font-bold text-slate-200 leading-tight break-words'>
                              {hasTrainedThisMatchday ? 'Sesión completada' : 'Intensidad 1D6 o PE'}
                            </p>
                          </div>
                        </div>
                        <div className='flex items-center gap-1 shrink-0'>
                          <button
                            onClick={() => setShowDrillModal(true)}
                            disabled={hasTrainedThisMatchday}
                            className='px-2 py-1 rounded-sm bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-[8px] font-black uppercase italic tracking-wider disabled:opacity-30 disabled:pointer-events-none flex items-center gap-1 active:scale-95 cursor-pointer'
                          >
                            <Dices size={10} /> 1D6
                          </button>
                          <button
                            onClick={() => setShowTrainingModal(true)}
                            className='px-2 py-1 rounded-sm bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/45 text-cyan-200 text-[8px] font-black uppercase italic tracking-wider flex items-center gap-1 active:scale-95 cursor-pointer'
                          >
                            <Zap size={10} /> PE
                          </button>
                        </div>
                      </div>

                      <div className='grid grid-cols-3 gap-1.5'>
                        <button
                          onClick={onPlayWcMatch || onPlayMatch}
                          className='bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-[#041109] py-2 px-1.5 rounded-md text-[9px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
                        >
                          <FmMatchBallIcon size={15} className='text-[#041109]' /> Jugar Mundial
                        </button>
                        <button
                          data-sfx='action'
                          onClick={onSimulateWcMatch || onSimulateMatch}
                          className='bg-slate-800/90 hover:bg-slate-700 text-slate-200 hover:text-white py-2 px-1.5 rounded-md text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 border border-white/10 cursor-pointer'
                        >
                          <FastForward size={12} className='text-cyan-400' /> Simular
                        </button>
                        <button
                          onClick={() => setTab('wc')}
                          className='bg-cyan-950/60 hover:bg-cyan-900/60 text-cyan-300 hover:text-cyan-100 py-2 px-1.5 rounded-md text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 border border-cyan-500/30 cursor-pointer'
                        >
                          <FmGlobeIcon size={13} className='text-cyan-300' /> Grupos
                        </button>
                      </div>
                    </Panel>
                  )}

                  {/* COMPROMISO EUROPEO: UEFA CHAMPIONS LEAGUE (si está pendiente esta semana) */}
                  {isClPending && (
                    <Panel className='p-2.5 border-blue-500/40 border-l-2 border-l-blue-400 bg-gradient-to-br from-slate-900/95 via-blue-950/50 to-indigo-950/40 space-y-2'>
                      <div className='flex items-center justify-between gap-2'>
                        <p className='text-[8.5px] font-black uppercase tracking-widest text-blue-400 flex items-center gap-1.5 leading-tight break-words'>
                          <FmTrophyLaurelIcon size={14} className='text-blue-300' /> UCL · {clInfo?.phaseLabel || 'Fase Continental'}
                        </p>
                        <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-sm bg-blue-900/60 text-blue-200 border border-blue-400/40 shrink-0'>
                          Sem. {displayCareerWeek}/42
                        </span>
                      </div>

                      <div className='bg-black/40 rounded-md px-2 py-1.5 shortland:px-1.5 shortland:py-1 border border-blue-500/25 space-y-1'>
                        <div className='flex items-center justify-between gap-1.5 shortland:gap-1'>
                          <div className='flex items-center gap-1.5 shortland:gap-1 min-w-0 flex-1'>
                            <Shield color1={team?.color1} color2={team?.color2} initial={team?.name} size='sm' isFlag={team?.isFlag} />
                            <div className='min-w-0 flex-1'>
                              <p
                                title={team?.name}
                                aria-label={team?.name}
                                className='text-[11px] sm:text-xs font-black uppercase italic tracking-wider text-white leading-none'
                              >
                                {getTeamCode(team)}
                              </p>
                              <p className={`mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0 text-[7.5px] font-black uppercase leading-tight tabular-nums ${activeInjury ? 'text-rose-300' : 'text-blue-300'}`}>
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
                                className='text-[11px] sm:text-xs font-black uppercase italic tracking-wider text-blue-200 leading-none'
                              >
                                {getTeamCode(clInfo?.rivalTeam || clInfo?.rivalName || 'Rival')}
                              </p>
                              {clInfo?.rivalTeam && (
                                <p className='mt-0.5 flex flex-wrap items-center justify-end gap-x-1.5 gap-y-0 text-[7.5px] font-bold uppercase text-slate-300 leading-tight tabular-nums'>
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
                        <p className='text-[8px] font-bold text-slate-300 text-center pt-1 border-t border-white/5'>
                          {clInfo?.groupName ? `Fase de Grupos · Grupo ${clInfo.groupName}` : `Eliminatoria Directa · ${clInfo?.phaseLabel}`}
                        </p>
                      </div>

                      {(moraleMods.rerollAvailable || moraleMods.crisisDefPenalty > 0) && (
                        <div className={`rounded-md px-2 py-1 flex items-center gap-2 border ${
                          moraleMods.rerollAvailable
                            ? 'bg-amber-950/45 border-amber-400/40 text-amber-200'
                            : 'bg-rose-950/50 border-rose-500/45 text-rose-200'
                        }`}>
                          {moraleMods.rerollAvailable ? <FmFlameIcon size={13} className='text-amber-300 shrink-0' /> : <AlertTriangle size={12} className='text-rose-300 shrink-0' />}
                          <p className='text-[8px] font-bold leading-tight break-words'>
                            {moraleMods.rerollAvailable
                              ? 'Último Aliento: 1 reintento si fallas un dado.'
                              : 'Crisis Vestuario: -1 DEF temporal en este partido.'}
                          </p>
                        </div>
                      )}

                      <div className='grid grid-cols-3 gap-1.5'>
                        <button
                          onClick={onPlayChampionsMatch}
                          className='bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white py-2 px-1.5 rounded-md text-[9px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
                        >
                          <FmMatchBallIcon size={15} className='text-white' /> Jugar UCL
                        </button>
                        <button
                          data-sfx='action'
                          onClick={onSimulateChampionsMatch}
                          className='bg-slate-800/90 hover:bg-slate-700 text-slate-200 hover:text-white py-2 px-1.5 rounded-md text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 border border-white/10 cursor-pointer'
                        >
                          <FastForward size={12} className='text-blue-400' /> Simular
                        </button>
                        <button
                          onClick={() => setTab('cl')}
                          className='bg-blue-950/60 hover:bg-blue-900/60 text-blue-300 hover:text-blue-100 py-2 px-1.5 rounded-md text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 border border-blue-500/30 cursor-pointer'
                        >
                          <FmTrophyLaurelIcon size={14} className='text-blue-300' /> Hub UCL
                        </button>
                      </div>
                    </Panel>
                  )}

                  {/* COMPROMISO EUROPEO: UEFA EUROPA LEAGUE (si está pendiente esta semana) */}
                  {isUelPending && (
                    <Panel className='p-2.5 border-amber-500/40 border-l-2 border-l-amber-400 bg-gradient-to-br from-slate-900/95 via-amber-950/50 to-orange-950/40 space-y-2'>
                      <div className='flex items-center justify-between gap-2'>
                        <p className='text-[8.5px] font-black uppercase tracking-widest text-amber-400 flex items-center gap-1.5 leading-tight break-words'>
                          <FmFlameIcon size={13} className='text-amber-400 shrink-0' /> UEL · {uelPhaseLabel(uelComp?.phase)}
                        </p>
                        <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-sm bg-amber-900/60 text-amber-200 border border-amber-400/40 shrink-0'>
                          Sem. {displayCareerWeek}/42
                        </span>
                      </div>

                      <div className='bg-black/40 rounded-md px-2 py-1.5 shortland:px-1.5 shortland:py-1 border border-amber-500/25 space-y-1'>
                        <div className='flex items-center justify-between gap-1.5 shortland:gap-1'>
                          <div className='flex items-center gap-1.5 shortland:gap-1 min-w-0 flex-1'>
                            <Shield color1={team?.color1} color2={team?.color2} initial={team?.name} size='sm' isFlag={team?.isFlag} />
                            <div className='min-w-0 flex-1'>
                              <p
                                title={team?.name}
                                aria-label={team?.name}
                                className='text-[11px] sm:text-xs font-black uppercase italic tracking-wider text-white leading-none'
                              >
                                {getTeamCode(team)}
                              </p>
                              <p className={`mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0 text-[7.5px] font-black uppercase leading-tight tabular-nums ${activeInjury ? 'text-rose-300' : 'text-amber-300'}`}>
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
                                className='text-[11px] sm:text-xs font-black uppercase italic tracking-wider text-amber-200 leading-none'
                              >
                                {getTeamCode(uelInfo?.rivalTeam || uelInfo?.rivalName || 'Rival')}
                              </p>
                              {uelInfo?.rivalTeam && (
                                <p className='mt-0.5 flex flex-wrap items-center justify-end gap-x-1.5 gap-y-0 text-[7.5px] font-bold uppercase text-slate-300 leading-tight tabular-nums'>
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
                        <p className='text-[8px] font-bold text-slate-300 text-center pt-1 border-t border-white/5'>
                          Eliminatoria Directa · {uelPhaseLabel(uelComp?.phase)}
                        </p>
                      </div>

                      {(moraleMods.rerollAvailable || moraleMods.crisisDefPenalty > 0) && (
                        <div className={`rounded-md px-2 py-1 flex items-center gap-2 border ${
                          moraleMods.rerollAvailable
                            ? 'bg-amber-950/45 border-amber-400/40 text-amber-200'
                            : 'bg-rose-950/50 border-rose-500/45 text-rose-200'
                        }`}>
                          {moraleMods.rerollAvailable ? <FmFlameIcon size={13} className='text-amber-300 shrink-0' /> : <AlertTriangle size={12} className='text-rose-300 shrink-0' />}
                          <p className='text-[8px] font-bold leading-tight break-words'>
                            {moraleMods.rerollAvailable
                              ? 'Último Aliento: 1 reintento si fallas un dado.'
                              : 'Crisis Vestuario: -1 DEF temporal en este partido.'}
                          </p>
                        </div>
                      )}

                      <div className='grid grid-cols-3 gap-1.5'>
                        <button
                          onClick={onPlayUelMatch || onOpenUel}
                          className='bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 py-2 px-1.5 rounded-md text-[9px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
                        >
                          <FmMatchBallIcon size={15} className='text-slate-950' /> Jugar UEL
                        </button>
                        <button
                          data-sfx='action'
                          onClick={onSimulateUelMatch}
                          className='bg-slate-800/90 hover:bg-slate-700 text-slate-200 hover:text-white py-2 px-1.5 rounded-md text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 border border-white/10 cursor-pointer'
                        >
                          <FastForward size={12} className='text-amber-400' /> Simular
                        </button>
                        <button
                          onClick={() => setTab('uel')}
                          className='bg-amber-950/60 hover:bg-amber-900/60 text-amber-300 hover:text-amber-100 py-2 px-1.5 rounded-md text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 border border-amber-500/30 cursor-pointer'
                        >
                          <FmFlameIcon size={13} className='text-amber-300' /> Hub UEL
                        </button>
                      </div>
                    </Panel>
                  )}

                  {/* PARTIDO DE LIGA REGULAR (si está pendiente esta semana) */}
                  {isLeaguePending && (
                    <Panel className='p-2 sm:p-2.5 shortland:p-1.5 border-l-2 border-l-emerald-400 space-y-1.5 shortland:space-y-1'>
                      <div className='flex items-center justify-between gap-2'>
                        <p className='text-[8.5px] font-black uppercase tracking-widest text-emerald-400 leading-tight break-words'>
                          Próximo partido · J.{(career.div === 2 ? (comp?.matchday2 || 0) : (comp?.matchday || 0)) + 1}/{totalRoundsCount}
                        </p>
                        <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-sm bg-slate-800 text-slate-300 border border-white/10 shrink-0'>
                          Sem. {displayCareerWeek}/42
                        </span>
                      </div>

                      {hasPendingEuropeanMatch && (
                        <div className='bg-amber-500/10 border border-amber-500/30 rounded-md p-1.5 flex items-center gap-2'>
                          <div className='w-5 h-5 rounded-sm bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0'>
                            <Lock size={11} />
                          </div>
                          <div className='text-left min-w-0'>
                            <p className='text-[8px] font-black uppercase tracking-wider text-amber-300 leading-tight break-words'>
                              Liga en espera · Resuelve {isClPending ? 'Champions League' : 'Europa League'}
                            </p>
                          </div>
                        </div>
                      )}

                      <div className='bg-black/40 rounded-md px-2 py-1.5 shortland:px-1.5 shortland:py-1 border border-white/5 flex items-center justify-between gap-1.5 shortland:gap-1'>
                        <div className='flex items-center gap-1.5 shortland:gap-1 min-w-0 flex-1'>
                          <Shield color1={team?.color1} color2={team?.color2} initial={team?.name} size='sm' isFlag={team?.isFlag} />
                          <div className='min-w-0 flex-1'>
                            <div className='flex items-center gap-1 flex-wrap'>
                              <p
                                title={team?.name}
                                aria-label={team?.name}
                                className='text-[11px] sm:text-xs font-black uppercase italic tracking-wider text-white leading-none'
                              >
                                {getTeamCode(team)}
                              </p>
                              {hasLeagueStarted && position > 0 && (
                                <span className='bg-amber-500/20 text-amber-300 border border-amber-400/35 text-[7.5px] font-black px-1 rounded-sm shrink-0 tabular-nums leading-tight'>
                                  {position}º
                                </span>
                              )}
                            </div>
                            <p className={`mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0 text-[7.5px] font-black uppercase leading-tight tabular-nums ${activeInjury ? 'text-rose-300' : 'text-amber-400'}`}>
                              <span className='shrink-0'>{isHome ? 'Local' : 'Visitante'}</span>
                              <span className='shrink-0'>{effectiveTactic.att}/{effectiveTactic.opp}/{effectiveTactic.def}</span>
                            </p>
                          </div>
                        </div>

                        <span className='text-[11px] sm:text-xs font-black italic text-slate-200 px-1.5 py-0.5 bg-slate-900/90 rounded-sm border border-white/10 shrink-0'>VS</span>

                        <div className='flex items-center justify-end gap-1.5 shortland:gap-1 min-w-0 flex-1 text-right'>
                          <div className='min-w-0 flex-1'>
                            <div className='flex items-center justify-end gap-1 flex-wrap'>
                              {hasLeagueStarted && (() => {
                                const rivalPos = (standings || []).findIndex((t: any) => t.id === rival?.id) + 1;
                                return rivalPos > 0 ? (
                                  <span className='bg-slate-800 text-slate-300 border border-white/15 text-[7.5px] font-black px-1 rounded-sm shrink-0 tabular-nums leading-tight'>
                                    {rivalPos}º
                                  </span>
                                ) : null;
                              })()}
                              <p
                                title={rival?.name}
                                aria-label={rival?.name}
                                className='text-[11px] sm:text-xs font-black uppercase italic tracking-wider text-white leading-none'
                              >
                                {getTeamCode(rival)}
                              </p>
                            </div>
                            <p className='mt-0.5 flex flex-wrap items-center justify-end gap-x-1.5 gap-y-0 text-[7.5px] font-bold uppercase text-slate-300 leading-tight tabular-nums'>
                              <span className='shrink-0'>{isHome ? 'Visitante' : 'Local'}</span>
                              <span className='shrink-0'>{rival?.att}/{rival?.opp}/{rival?.def} (F.{strengthOf(rival)})</span>
                            </p>
                          </div>
                          <Shield color1={rival?.color1} color2={rival?.color2} initial={rival?.name} size='sm' isFlag={rival?.isFlag} />
                        </div>
                      </div>

                      {/* Táctica rápida de 1 toque deslizable horizontalmente */}
                      <div className='bg-[#041109]/70 rounded-md p-1.5 shortland:p-1 border border-emerald-400/20 space-y-1 shortland:space-y-0.5'>
                        <div className='flex items-center justify-between px-0.5'>
                          <span className='text-[7.5px] font-black uppercase tracking-widest text-cyan-300'>Táctica Rápida</span>
                          <button
                            onClick={() => setTab('squad')}
                            className='text-[7.5px] font-bold text-amber-300/90 hover:text-amber-200 uppercase cursor-pointer'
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
                                      ? 'bg-cyan-400 text-[#041109] border-cyan-200'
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

                      {/* Aviso de baja temporal por lesión si aplica */}
                      {activeInjury && (
                        <div className='bg-red-950/50 border border-red-500/40 rounded-md px-2 py-1 flex items-center gap-2'>
                          <FmInjuryKitIcon size={12} className='text-red-400 shrink-0' />
                          <p className='text-[8px] font-bold text-red-200 leading-tight break-words'>
                            <span className='text-white font-black uppercase'>Baja: -1 {activeInjury.label}</span> · Solo este partido
                          </p>
                        </div>
                      )}

                      {(moraleMods.rerollAvailable || moraleMods.crisisDefPenalty > 0 || moraleMods.protectedFromStatPenalty) && (
                        <div className={`rounded-md px-2 py-1 flex items-center gap-2 border ${
                          moraleMods.rerollAvailable
                            ? 'bg-amber-950/45 border-amber-400/40 text-amber-200'
                            : moraleMods.crisisDefPenalty > 0
                            ? 'bg-rose-950/50 border-rose-500/45 text-rose-200'
                            : 'bg-orange-950/45 border-orange-400/40 text-orange-200'
                        }`}>
                          {moraleMods.rerollAvailable ? <FmFlameIcon size={12} className='text-amber-300 shrink-0' /> : <FmDismissalWarningIcon size={12} className='text-rose-300 shrink-0' />}
                          <p className='text-[8px] font-bold leading-tight break-words'>
                            {moraleMods.rerollAvailable
                              ? 'Último Aliento: 1 reintento si fallas un dado.'
                              : moraleMods.crisisDefPenalty > 0
                              ? 'Crisis Vestuario: -1 DEF hasta superar 20% moral.'
                              : 'Crisis Vestuario: base intacta, -3 conf. directiva.'}
                          </p>
                        </div>
                      )}

                      {/* Previa y atajo de entrenamiento */}
                      <div className='bg-gradient-to-r from-cyan-950/35 via-[#082012]/90 to-amber-950/25 rounded-md px-2 py-1.5 shortland:py-1 border border-emerald-400/20 flex items-center justify-between gap-2'>
                        <div className='flex items-center gap-1.5 min-w-0'>
                          <Dumbbell size={12} className='text-amber-400 shrink-0' />
                          <div className='min-w-0'>
                            <div className='flex items-center gap-1'>
                              <p className='text-[8px] font-black uppercase tracking-widest text-amber-300'>
                                Entreno
                              </p>
                              {career.medicalImmunityWeeks > 0 && (
                                <span className='text-[7px] font-black uppercase px-1 rounded-sm bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-0.5'>
                                  <ShieldCheck size={8} /> {career.medicalImmunityWeeks}s
                                </span>
                              )}
                            </div>
                            <p className='text-[8.5px] font-bold text-slate-200 leading-tight break-words'>
                              {hasTrainedThisMatchday ? 'Sesión completada' : 'Intensidad 1D6 o PE'}
                            </p>
                          </div>
                        </div>
                        <div className='flex items-center gap-1 shrink-0'>
                          <button
                            onClick={() => setShowDrillModal(true)}
                            disabled={hasTrainedThisMatchday}
                            className='px-2 py-1 rounded-sm bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-[8px] font-black uppercase italic tracking-wider disabled:opacity-30 disabled:pointer-events-none flex items-center gap-1 active:scale-95 cursor-pointer'
                          >
                            <Dices size={10} /> 1D6
                          </button>
                          <button
                            onClick={() => setShowTrainingModal(true)}
                            className='px-2 py-1 rounded-sm bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/45 text-cyan-200 text-[8px] font-black uppercase italic tracking-wider flex items-center gap-1 active:scale-95 cursor-pointer'
                          >
                            <Zap size={10} /> PE
                          </button>
                        </div>
                      </div>

                      {hasPendingEuropeanMatch ? (
                        <div className='space-y-1'>
                          <div className='w-full py-1.5 px-2 rounded-md bg-[#041109]/85 border border-cyan-400/35 text-cyan-200 text-center flex items-center justify-center gap-1.5 text-[8px] font-black uppercase tracking-wider'>
                            <FmLockClosedIcon size={12} className='text-sky-400 shrink-0' />
                            <span className='leading-tight break-words'>Liga en pausa · Resuelve partido continental</span>
                          </div>
                          <button
                            onClick={isClPending ? onPlayChampionsMatch : (onPlayUelMatch || onOpenUel)}
                            className='cn-primary-cta w-full py-2 rounded-md text-[9.5px] font-black uppercase italic tracking-widest active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                          >
                            <FmMatchBallIcon size={15} className='text-[#041109]' />
                            <span>Ir al Partido de {isClPending ? 'Champions League' : 'Europa League'}</span>
                          </button>
                        </div>
                      ) : (
                        <div className='grid grid-cols-2 gap-1.5'>
                          <button
                            onClick={onPlayMatch}
                            className='cn-primary-cta py-2 shortland:py-1.5 rounded-md text-[9.5px] font-black uppercase italic tracking-widest active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                          >
                            <FmMatchBallIcon size={15} className='text-[#041109]' /> Jugar Partido
                          </button>
                          <button
                            data-sfx='action'
                            onClick={onSimulateMatch}
                            className='bg-slate-800/85 hover:bg-slate-700 text-slate-100 py-2 shortland:py-1.5 rounded-md text-[9.5px] font-black uppercase italic tracking-widest shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 border border-sky-400/25 cursor-pointer'
                          >
                            <FastForward size={13} className='text-sky-400' /> Simular Partido
                          </button>
                        </div>
                      )}
                    </Panel>
                  )}
                </div>
              ) : isGlobalSeasonOver ? (
                <Panel className='p-2.5 sm:p-3 border-amber-500/30 bg-gradient-to-br from-slate-900/90 via-slate-900/60 to-amber-950/30 text-center space-y-2.5'>
                  <div className='flex items-center justify-center gap-2'>
                    <div className='w-8 h-8 rounded-md bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center shrink-0'>
                      <FmTrophyLaurelIcon size={18} className='text-amber-300' />
                    </div>
                    <h3 className='text-xs sm:text-sm font-black uppercase italic tracking-wider text-white'>
                      {isNationalCareer
                        ? `Copa del Mundo ${seasonState?.season || 1} Finalizada`
                        : `Temporada ${seasonState?.season || 1} Finalizada`}
                    </h3>
                  </div>
                  <p className='text-[9.5px] font-bold text-slate-300 max-w-md mx-auto shortland:hidden'>
                    {contractSigned
                      ? isNationalCareer
                        ? `Continuidad confirmada en ${team?.name || 'tu selección'}. Inicia Temp. ${(seasonState?.season || 1) + 1} para sortear el Mundial.`
                        : `Temporada completada y contrato renovado para T.${(seasonState?.season || 1) + 1}.`
                      : isNationalCareer
                        ? 'Mundial concluido. Sigue con tu selección, revisa ofertas o elige nuevo destino.'
                        : reviewDone
                          ? `Temporada completada y contrato regularizado para T.${(seasonState?.season || 1) + 1}.`
                          : 'Calendario completado. Revisa el balance directivo y define tu futuro.'}
                  </p>
                  {isNationalCareer && !contractSigned && onContinueWorldCup && (
                    <button
                      onClick={onContinueWorldCup}
                      className='w-full cn-primary-cta py-2.5 px-3 rounded-md text-[10px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                    >
                      <FmGlobeIcon size={14} className='text-[#041109]' /> Continuar en {team?.name || 'Selección'} · Próximo Mundial
                    </button>
                  )}
                  <div className='grid grid-cols-2 gap-1.5'>
                    <button
                      onClick={isNationalCareer && !contractSigned ? (onFinishWorldCup || onNewSeason) : onNewSeason}
                      className={`${
                        isNationalCareer && !contractSigned && onContinueWorldCup
                          ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-400/35'
                          : 'bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950'
                      } py-2 px-2 rounded-md text-[9.5px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer`}
                    >
                      <RotateCcw size={13} /> {isNationalCareer && !contractSigned ? 'Finalizar · Elegir Equipo' : (isNationalCareer ? `Sortear Mundial T.${(seasonState?.season || 1) + 1}` : `Iniciar Temp. ${(seasonState?.season || 1) + 1}`)}
                    </button>
                    <button
                      onClick={onOpenReview}
                      className='bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white py-2 px-2 rounded-md text-[9.5px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 border border-white/10 cursor-pointer'
                    >
                      <Award size={13} /> {contractSigned ? 'Ver Balance' : (isNationalCareer ? 'Balance & Ofertas' : reviewDone ? 'Ver Balance' : 'Balance & Contratos')}
                    </button>
                  </div>
                </Panel>
              ) : divisionFinished ? (
                <Panel className='p-2.5 sm:p-3 border-amber-500/30 bg-gradient-to-br from-slate-900/90 via-slate-900/60 to-amber-950/30 text-center space-y-2.5'>
                  <div className='flex items-center justify-center gap-2'>
                    <div className='w-8 h-8 rounded-md bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center shrink-0'>
                      <FmTrophyLaurelIcon size={18} className='text-amber-300' />
                    </div>
                    <h3 className='text-xs sm:text-sm font-black uppercase italic tracking-wider text-white'>
                      {isNationalCareer ? `Copa del Mundo Concluida · Sem. ${displayCareerWeek}/42` : `Temporada Liguera Concluida · Sem. ${displayCareerWeek}/42`}
                    </h3>
                  </div>
                  <p className='text-[9.5px] font-bold text-slate-300 max-w-md mx-auto shortland:hidden'>
                    {isNationalCareer
                      ? (!allLeaguesFinished
                        ? 'Mundial concluido. Avanza hasta el cierre liguero para ver veredicto y ofertas.'
                        : 'Avanza al cierre de Semana 42 para concluir la temporada.')
                      : (!allLeaguesFinished
                        ? 'Liga finalizada. Avanza o simula las ligas restantes.'
                        : !uelFinished
                          ? 'Pendiente: Gran Final UEFA Europa League (Sem. 39).'
                          : !clTournamentFinished
                            ? 'Pendiente: Gran Final UEFA Champions League (Sem. 41).'
                            : 'Avanza al cierre oficial de Semana 42.')}
                  </p>
                  <div className='space-y-1.5'>
                    {!allLeaguesFinished && (onSimulateGlobalMatchday || onSimulateWorld) && (
                      <div className='grid grid-cols-2 gap-1.5'>
                        <button
                          data-sfx='action'
                          onClick={onSimulateGlobalMatchday || onSimulateWorld}
                          className='cn-primary-cta py-2 px-2 rounded-md text-[9.5px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
                        >
                          <Dices size={13} /> Sim. Sem. {displayCareerWeek}
                        </button>
                        {onSimulateAllRemainingLeagues && (
                          <button
                            data-sfx='action'
                            onClick={onSimulateAllRemainingLeagues}
                            className='bg-slate-800 hover:bg-slate-700 text-slate-100 py-2 px-2 rounded-md text-[9.5px] font-black uppercase italic tracking-wider border border-white/15 active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
                          >
                            <FastForward size={13} className='text-sky-400' /> Sim. Resto
                          </button>
                        )}
                      </div>
                    )}
                    {allLeaguesFinished && !isGlobalSeasonOver && careerCurrentWeek <= 42 && (onSimulateGlobalMatchday || onSimulateWorld) && (
                      <button
                        data-sfx='action'
                        onClick={onSimulateGlobalMatchday || onSimulateWorld}
                        className='cn-primary-cta w-full py-2 rounded-md text-[9.5px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                      >
                        <FastForward size={13} /> {displayCareerWeek >= 42 ? 'Cerrar Semana 42 → Fin de Temporada' : `Avanzar Semana ${displayCareerWeek} → ${displayCareerWeek + 1}`}
                      </button>
                    )}
                    <div className='grid grid-cols-2 gap-1.5'>
                      {onOpenUel && isUelQualified && !uelFinished && careerCurrentWeek <= 42 && uelInfo?.alive && !(isClQualified && !championsFinished) ? (
                        <button
                          onClick={onOpenUel}
                          className='bg-amber-600 hover:bg-amber-500 text-white py-2 px-2 rounded-md text-[9px] font-black uppercase italic tracking-wider shadow-md active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
                        >
                          <FmMatchBallIcon size={13} className='text-white' /> Jugar UEL
                        </button>
                      ) : null}
                      <button
                        onClick={onOpenReview}
                        className='bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white py-2 px-2 rounded-md text-[9px] font-black uppercase italic tracking-wider shadow-md active:scale-95 transition-all flex items-center justify-center gap-1 border border-white/10 cursor-pointer col-span-full sm:col-span-1'
                      >
                        <Award size={12} /> Balance
                      </button>
                    </div>
                  </div>
                </Panel>
              ) : totalPendingMatchesThisWeek === 0 && careerCurrentWeek <= 42 && !isNationalCareer ? (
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
                    onClick={onSimulateMatch}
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
                          ? (onAdvanceToNextWcMatch || onSimulateAllRemainingLeagues || onSimulateMatch)
                          : onSimulateMatch
                      }
                      className='col-span-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white py-2 px-2.5 rounded-md text-[9.5px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 border border-blue-400/30 cursor-pointer'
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
                      onClick={() => setTab('jobs')}
                      className='bg-slate-800 hover:bg-slate-700 text-slate-200 py-2 px-2 rounded-md text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 border border-white/10 cursor-pointer'
                    >
                      <FmBriefcaseIcon size={14} className='text-sky-300' /> <span>Empleo</span>
                    </button>
                  </div>
                </Panel>
              )}

              {/* CARD(S) DE ÚLTIMO(S) PARTIDO(S) DISPUTADO(S) CON SU RESULTADO (COMPACTO DEBAJO DE LA ACCIÓN ACTIVA) */}
              {lastPlayedMatchesOverall.length > 0 && (
                <div className='space-y-1.5'>
                  {lastPlayedMatchesOverall.map((match: any, idx: number) => {
                    const isWin = match.result === 'W';
                    const isDraw = match.result === 'D';
                    const isCl = Boolean(match.isChampions);
                    const isUel = Boolean(match.isEuropaLeague);
                    const isWc = Boolean(match.isWorldCup);

                    return (
                      <div key={idx} className='cn-stadium-panel rounded-lg p-2 space-y-1.5'>
                        <div className='flex items-center justify-between gap-1.5'>
                          <div className='flex items-center gap-1.5 min-w-0'>
                            <span className={`text-[7.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-sm border shrink-0 ${
                              isCl
                                ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                                : isUel
                                ? 'bg-orange-500/20 text-orange-300 border-orange-500/40'
                                : isWc
                                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                                : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            }`}>
                              {isCl ? 'UCL' : isUel ? 'UEL' : isWc ? 'Mundial' : 'Liga'}
                            </span>
                            <span className='text-[8px] font-bold text-slate-400 leading-tight break-words'>
                              {match.competitionLabel}
                            </span>
                          </div>
                          <span className={`text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-sm shrink-0 inline-flex items-center gap-1 ${
                            isWin
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : isDraw
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                          }`}>
                            {isWin ? (
                              <FmVictoryHandshakeIcon size={10} className='text-emerald-300' />
                            ) : isDraw ? (
                              <FmDrawEqualsIcon size={9} className='text-amber-300' />
                            ) : (
                              <FmLossCrossIcon size={9} className='text-rose-300' />
                            )}
                            <span>{isWin ? 'Victoria' : isDraw ? 'Empate' : 'Derrota'}</span>
                          </span>
                        </div>

                        <div className='bg-black/40 rounded-md px-2 py-1.5 border border-white/5 flex items-center justify-between gap-1.5'>
                          <div className='flex items-center gap-1.5 min-w-0 flex-1'>
                            <Shield
                              color1={match.homeTeam?.color1}
                              color2={match.homeTeam?.color2}
                              initial={match.homeTeam?.name}
                              size='xs'
                              isFlag={match.homeTeam?.isFlag}
                            />
                            <span className={`text-[9.5px] font-black uppercase leading-tight break-words ${match.isHome ? 'text-amber-300' : 'text-white'}`}>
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
                            <span className={`text-[9.5px] font-black uppercase leading-tight break-words ${!match.isHome ? 'text-amber-300' : 'text-white'}`}>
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
                          <div className={`${isCl ? 'bg-blue-950/70 border-blue-400/30' : 'bg-orange-950/70 border-orange-400/30'} rounded-md p-1.5 border flex flex-wrap items-center justify-between gap-1.5 text-[7.5px] font-bold text-slate-200`}>
                            <span className={`${isCl ? 'bg-blue-600' : 'bg-orange-600'} px-2 py-0.5 rounded-sm font-black text-white text-[8.5px] tracking-wide`}>
                              GLOBAL: {match.aggregateInfo.globalScoreText || match.aggregateInfo.leg1Score} {match.aggregateInfo.penaltiesText || ''}
                            </span>
                            {match.aggregateInfo.qualified !== null && (
                              <span className={`text-[7.5px] font-black px-1.5 py-0.5 rounded-sm uppercase ${match.aggregateInfo.qualified ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'}`}>
                                {match.aggregateInfo.qualified ? 'Clasificado' : 'Eliminado'}
                              </span>
                            )}
                          </div>
                        )}

                        <div className='flex items-center justify-between text-[7.5px] font-bold text-slate-400 px-0.5'>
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
                            className={`flex items-center gap-1 text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-sm border ${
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
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

                    <Panel className='shrink-0 land:shrink land:h-full land:min-h-0 land:col-span-5 shortland:col-span-6 flex flex-col overflow-hidden p-2 sm:p-2.5'>
                      {/* SELECTOR FTS UNIFICADO: EVITA SCROLL ANIDADO Y DA ACCESO INSTANTÁNEO A TABLA, OBJETIVOS Y PRENSA */}
                      <div className='grid grid-cols-3 gap-1 bg-[#041109]/85 p-0.5 rounded-md border border-emerald-400/20 shrink-0'>
                        <button
                          type='button'
                          onClick={() => setRightPanelTab('table')}
                          className={`px-1.5 py-1.5 rounded-sm text-[8.5px] font-black uppercase italic flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                            rightPanelTab === 'table'
                              ? 'bg-cyan-400 text-[#041109] shadow-sm'
                              : 'text-slate-300 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          <BarChart3 size={11} className='shrink-0' />
                          <span>Tabla</span>
                          <span className={`px-1 py-0.2 rounded-xs text-[7.5px] font-black not-italic tabular-nums ${
                            rightPanelTab === 'table' ? 'bg-slate-950/20 text-[#041109]' : 'bg-white/10 text-cyan-300'
                          }`}>
                            {hasLeagueStarted && position ? `${position}º` : (standings || []).length || 20}
                          </span>
                        </button>

                        <button
                          type='button'
                          onClick={() => setRightPanelTab('board')}
                          className={`px-1.5 py-1.5 rounded-sm text-[8.5px] font-black uppercase italic flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                            rightPanelTab === 'board'
                              ? 'bg-amber-400 text-[#041109] shadow-sm'
                              : 'text-slate-300 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          {boardConfidence.score >= 70 ? (
                            <CheckCircle size={11} className={`shrink-0 ${rightPanelTab === 'board' ? 'text-[#041109]' : boardConfidence.score >= 85 ? 'text-emerald-400' : 'text-sky-400'}`} />
                          ) : boardConfidence.score >= 50 ? (
                            <TrendingUp size={11} className={`shrink-0 ${rightPanelTab === 'board' ? 'text-[#041109]' : 'text-amber-400'}`} />
                          ) : (
                            <AlertTriangle size={11} className={`shrink-0 ${rightPanelTab === 'board' ? 'text-[#041109]' : 'text-rose-400'}`} />
                          )}
                          <span>Directiva</span>
                          <span className={`px-1 py-0.2 rounded-xs text-[7.5px] font-black not-italic tabular-nums ${
                            rightPanelTab === 'board' ? 'bg-slate-950/20 text-[#041109]' : 'bg-white/10 text-amber-300'
                          }`}>
                            {boardConfidence.score}%
                          </span>
                        </button>

                        <button
                          type='button'
                          onClick={() => setRightPanelTab('news')}
                          className={`px-1.5 py-1.5 rounded-sm text-[8.5px] font-black uppercase italic flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                            rightPanelTab === 'news'
                              ? 'bg-orange-400 text-[#041109] shadow-sm'
                              : 'text-slate-300 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          <Megaphone size={11} className='shrink-0' />
                          <span>Prensa</span>
                          <span className={`px-1 py-0.2 rounded-xs text-[7.5px] font-black not-italic tabular-nums ${
                            rightPanelTab === 'news' ? 'bg-slate-950/20 text-[#041109]' : 'bg-white/10 text-orange-300'
                          }`}>
                            {news.length}
                          </span>
                        </button>
                      </div>

                      {/* CUERPO ÚNICO SCROLLEABLE EN HORIZONTAL (EN PORTRAIT FLUYE CON EL SCROLL GENERAL SIN PATINAR) */}
                      <div className='flex-1 min-h-0 land:overflow-y-auto land:overscroll-y-contain land:touch-pan-y custom-scrollbar pt-1.5 pr-0.5'>
                        {rightPanelTab === 'table' && (
                          <div className='space-y-1'>
                            <div className='flex items-center justify-between gap-1.5 px-0.5 pb-1'>
                              <p className='text-[9px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1 whitespace-nowrap'>
                                <BarChart3 size={11} className='shrink-0' />{' '}
                                {isNationalCareer
                                  ? `${wcGroup?.name || 'Mundial'} · ${wcGroupStandings.length || 4} sel.`
                                  : `${career.div === 2 ? '2ª' : '1ª'} Div · ${(standings || []).length} clubes`}
                              </p>
                              <button
                                type='button'
                                onClick={() => setTab(isNationalCareer ? 'wc' : 'table')}
                                className='px-2 py-0.5 rounded-sm bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-[8.5px] font-black uppercase tracking-wider flex items-center gap-1 active:scale-95 transition-all cursor-pointer shrink-0'
                              >
                                Completa <ArrowRight size={9} />
                              </button>
                            </div>
                            <div className='space-y-0.5'>
                              <div className='grid grid-cols-[26px_1fr_24px_30px_30px] gap-1 px-1.5 py-1 border-b border-emerald-400/20 text-[8px] font-black uppercase text-slate-300 sticky top-0 bg-[#092214]/95 z-10'>
                                <span>#</span>
                                <span>{isNationalCareer ? 'Sel.' : 'Club'}</span>
                                <span className='text-center'>PJ</span>
                                <span className='text-center'>DG</span>
                                <span className='text-right text-amber-300'>Pts</span>
                              </div>
                              {(() => {
                                const rows = isNationalCareer ? wcGroupStandings : (standings || []);
                                const leagueHist = career.div === 2 ? (comp?.history2 || []) : (comp?.history || []);
                                const careerTableDeltas = !isNationalCareer
                                  ? computeStandingsPositionDeltas(rows, leagueHist)
                                  : {};
                                return rows.map((t, idx) => {
                                  const rank = idx + 1;
                                  const zone = isNationalCareer
                                    ? { rankClass: rank <= 2 ? 'text-emerald-400' : 'text-slate-400' }
                                    : getLeagueZoneMeta(rank, rows.length || 20, career.div === 2);
                                  const gd = (t.gf || 0) - (t.ga || 0);
                                  const isMine = t.id === career.teamId || (team?.name && t.name === team.name);
                                  const move = !isNationalCareer && t?.id != null ? careerTableDeltas[String(t.id)] : undefined;
                                  return (
                                    <div
                                      key={t.id}
                                      className={`grid grid-cols-[26px_1fr_24px_30px_30px] items-center gap-1 px-1.5 py-1 rounded-sm ${
                                        isMine ? 'bg-sky-500/20 border border-sky-400/40' : idx % 2 ? 'bg-black/25' : ''
                                      }`}
                                    >
                                      <span className={`flex items-center gap-[3px] text-[9px] font-black tabular-nums ${zone.rankClass}`}>
                                        <span className='min-w-[12px]'>{rank}</span>
                                        {!isNationalCareer && (
                                          <StandingsMovementArrow direction={move?.direction} delta={move?.delta} />
                                        )}
                                      </span>
                                      <div className='flex items-center gap-1.5 min-w-0'>
                                        <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' isFlag={t.isFlag} />
                                        <span className={`text-[9.5px] font-black uppercase italic leading-tight break-words ${isMine ? 'text-amber-300' : 'text-white'}`}>{t.name}</span>
                                      </div>
                                      <span className='text-[9px] font-bold text-slate-300 tabular-nums text-center'>{t.p}</span>
                                      <span className={`text-[9px] font-bold tabular-nums text-center ${gd > 0 ? 'text-emerald-300' : gd < 0 ? 'text-rose-300' : 'text-slate-400'}`}>
                                        {formatGoalDiff(t.gf, t.ga)}
                                      </span>
                                      <span className='text-[9.5px] font-black text-emerald-400 tabular-nums text-right'>{t.pts}</span>
                                    </div>
                                  );
                                });
                              })()}
                            </div>
                            {isNationalCareer && wcActiveTie?.rivalTeam && (
                              <button
                                type='button'
                                onClick={() => setTab('wcBracket')}
                                className='w-full mt-1.5 px-2 py-1.5 rounded-sm bg-cyan-950/60 hover:bg-cyan-900/60 border border-cyan-400/35 flex items-center justify-between gap-2 transition-all active:scale-[0.99] cursor-pointer'
                              >
                                <div className='flex items-center gap-1.5 min-w-0'>
                                  <span className='text-[8px] font-black uppercase text-cyan-300 shrink-0'>
                                    {wcActiveTie.compactLabel}
                                  </span>
                                  <Shield
                                    color1={wcActiveTie.rivalTeam.color1}
                                    color2={wcActiveTie.rivalTeam.color2}
                                    initial={wcActiveTie.rivalTeam.name}
                                    size='xs'
                                    isFlag={wcActiveTie.rivalTeam.isFlag ?? true}
                                  />
                                  <span className='text-[9px] font-black uppercase italic text-white leading-tight break-words'>
                                    vs {getTeamCode(wcActiveTie.rivalTeam)}
                                  </span>
                                </div>
                                <span className='text-[8px] font-black uppercase text-amber-300 flex items-center gap-0.5 shrink-0'>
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
                                  onClick={() => setTab('objectives')}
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
                                <div className='flex items-center justify-between gap-1.5 pt-1 border-t border-amber-500/20 text-[8.5px] font-black text-amber-300'>
                                  <span className='flex items-center gap-1 leading-tight break-words min-w-0'>
                                    <Flame size={10} className='shrink-0' /> Ultimátum: {career.activeUltimatum.pointsEarned}/{career.activeUltimatum.targetPoints} pts
                                  </span>
                                  <span className='shrink-0 text-slate-300'>
                                    {career.activeUltimatum.matchesLeft} part.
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
                                  obj.key === 'position' ? Trophy :
                                  obj.key === 'wins' ? Flame :
                                  obj.key === 'development' ? Dumbbell :
                                  obj.key === 'continental' ? Globe :
                                  Star;
                                const shortTitle =
                                  obj.key === 'position' ? 'Liga' :
                                  obj.key === 'wins' ? 'Victorias' :
                                  obj.key === 'development' ? 'Plantilla' :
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
                                    onClick={() => setTab('objectives')}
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
                            <div className='flex items-center justify-between gap-2 px-0.5 pb-0.5'>
                              <p className='text-[9px] font-black uppercase tracking-widest text-amber-400 flex items-center gap-1'>
                                <Megaphone size={11} /> Titulares y Prensa
                              </p>
                              <button
                                type='button'
                                onClick={() => setShowCareerNewsModal(true)}
                                className='px-2 py-0.5 rounded-sm bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/35 text-amber-200 text-[8.5px] font-black uppercase tracking-wider flex items-center gap-1 active:scale-95 transition-all cursor-pointer shrink-0'
                              >
                                Edición ({news.length}) <ArrowRight size={9} />
                              </button>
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
                                      <span className={`text-[7px] font-black uppercase px-1.5 py-0.2 rounded-sm border ${sectionStyle}`}>
                                        {item.section}
                                      </span>
                                      <span className='text-[7px] font-black uppercase px-1.5 py-0.2 rounded-sm bg-slate-800/90 text-slate-200 border border-white/10'>
                                        {item.tag}
                                      </span>
                                    </div>
                                    <NewsIcon type={item.type} />
                                  </div>
                                  <p className='text-[10px] font-black italic text-white leading-snug'>{item.title}</p>
                                  <p className='text-[9px] font-semibold text-slate-300 mt-0.5 leading-snug'>{item.desc}</p>
                                  {leadDialogue && (
                                    <div className='mt-1.5 bg-[#041109]/85 rounded px-2 py-1 border-l-2 border-amber-400/60'>
                                      <p className='text-[8px] font-black uppercase text-amber-300 flex items-center gap-1'>
                                        <MessageCircle size={9} /> {leadDialogue.speaker} · <span className='text-slate-400'>{leadDialogue.role}</span>
                                      </p>
                                      <p className='text-[8.5px] italic font-semibold text-slate-200 leading-snug mt-0.5'>{leadDialogue.quote}</p>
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
          >
            <div className='space-y-2.5 shortland:space-y-1.5'>
          {/* PESTAÑA CARRERA: SUB-NAVEGACIÓN OBJETIVOS / LEYENDA */}
          {tab === 'career' && (
            <div className='space-y-2.5 shortland:space-y-1.5'>
              <div className='grid grid-cols-2 gap-1 p-1 shortland:p-0.5 bg-[#041109]/90 rounded-md border border-emerald-400/20'>
                <button
                  onClick={() => setCareerSubTab('objectives')}
                  className={`py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    careerSubTab === 'objectives'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <Target size={12} /> Objetivos ({coreMet}/{coreObjectives.length})
                </button>
                <button
                  onClick={() => setCareerSubTab('legend')}
                  className={`py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    careerSubTab === 'legend'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <Award size={12} /> Perfil de Leyenda
                </button>
              </div>

              {careerSubTab === 'objectives' && (
                <div className='space-y-2.5 shortland:space-y-1.5'>
              {/* CABECERA Y PANEL DE CONFIANZA DE LA DIRECTIVA */}
              <Panel className='p-2.5 sm:p-3 shortland:p-2 space-y-2 shortland:space-y-1.5 bg-gradient-to-br from-[#06180d] via-[#041109] to-amber-950/25 border-amber-500/35'>
                <div className='flex items-center justify-between gap-2'>
                  <div className='min-w-0'>
                    <div className='flex items-center gap-1.5 flex-wrap'>
                      <span className='text-[8px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-amber-500/20 text-amber-300 border border-amber-500/35'>
                        Temporada {career.season} · {team?.name}
                      </span>
                      <span className='text-[8px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-slate-800/90 text-slate-200 border border-white/10'>
                        {coreMet}/{coreObjectives.length} En Ruta
                      </span>
                    </div>
                    <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-1 leading-tight'>
                      Centro de Objetivos y Directiva
                    </h3>
                  </div>
                  <div className='w-8 h-8 rounded-sm bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0 border border-amber-500/35'>
                    <FmManagerIcon size={17} className='text-amber-300' />
                  </div>
                </div>

                {/* Tarjeta de Confianza + Exigencia compacta en 2 columnas para horizontal */}
                <div className='grid grid-cols-1 land:grid-cols-12 gap-2'>
                  <div className={`${onSetBoardStrictness ? 'land:col-span-7' : 'land:col-span-12'} bg-[#041109]/85 rounded-sm p-2.5 shortland:p-2 border border-white/10 space-y-1.5`}>
                    <div className='flex items-center justify-between gap-2'>
                      <div>
                        <p className='text-[8px] font-black uppercase tracking-widest text-slate-400'>
                          Confianza de la Directiva
                        </p>
                        <h4 className={`text-sm sm:text-base font-black italic mt-0.5 ${
                          boardConfidence.score >= 85 ? 'text-emerald-400' :
                          boardConfidence.score >= 70 ? 'text-sky-400' :
                          boardConfidence.score >= 50 ? 'text-amber-400' : 'text-red-400'
                        }`}>
                          {boardConfidence.score}% · {boardConfidence.badge}
                        </h4>
                      </div>
                      <p className='text-[8px] font-bold text-slate-300 text-right max-w-[140px] leading-tight'>
                        {career.fired ? (
                          <span className='inline-flex items-center justify-end gap-1 text-rose-300'>
                            <FmLossCrossIcon size={11} className='text-rose-400 shrink-0' />
                            <span>Cese ejecutado</span>
                          </span>
                        ) : boardConfidence.score >= 85 ? 'Puesto seguro y respaldado' :
                         boardConfidence.score >= 70 ? 'Respaldo sólido de la directiva' :
                         boardConfidence.score >= 50 ? 'Bajo observación deportiva' : (
                          <span className='inline-flex items-center justify-end gap-1 text-rose-300'>
                            <FmDismissalWarningIcon size={11} className='text-rose-400 shrink-0' />
                            <span>Riesgo de despido</span>
                          </span>
                        )}
                      </p>
                    </div>

                    <div className='h-2 w-full bg-slate-800 rounded-xs overflow-hidden'>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${boardConfidence.score}%` }}
                        className={`h-full rounded-xs ${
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

                    <p className='text-[8.5px] font-semibold text-slate-300 leading-snug'>
                      Evalúa los <strong>{coreObjectives.length} pilares</strong> ({isNationalCareer ? 'Mundial, Victorias y Prestigio' : 'Liga, Victorias, Desarrollo y Prestigio'}) para decidir continuidad y ofertas.
                    </p>
                  </div>

                  {onSetBoardStrictness && (
                    <div className='land:col-span-5 bg-[#041109]/85 rounded-sm p-2.5 shortland:p-2 border border-white/10 flex flex-col justify-between gap-1.5'>
                      <div>
                        <p className='text-[8px] font-black uppercase tracking-widest text-amber-300'>
                          Exigencia de Directiva
                        </p>
                        <p className='text-[8.5px] font-semibold text-slate-300 mt-0.5 leading-snug'>
                          {BOARD_STRICTNESS_OPTIONS.find(o => o.id === (career.boardStrictness || 'exigente'))?.shortDesc}
                        </p>
                      </div>
                      <div className='grid grid-cols-3 gap-1 shrink-0'>
                        {BOARD_STRICTNESS_OPTIONS.map(opt => {
                          const active = (career.boardStrictness || 'exigente') === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type='button'
                              onClick={() => onSetBoardStrictness(opt.id)}
                              className={`px-1.5 py-1.5 rounded-sm text-[8px] font-black uppercase tracking-wider border transition-all cursor-pointer ${
                                active
                                  ? opt.id === 'implacable'
                                    ? 'bg-rose-500 text-white border-rose-300'
                                    : opt.id === 'exigente'
                                    ? 'bg-amber-400 text-slate-950 border-amber-200'
                                    : 'bg-emerald-400 text-slate-950 border-emerald-200'
                                  : 'bg-black/45 text-slate-300 border-white/15 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </Panel>

              {/* MORAL DEL VESTUARIO Y CHARLA DE VESTUARIO */}
              <Panel
                data-testid='career-morale-card'
                className='p-2.5 sm:p-3 shortland:p-2 space-y-2 border-emerald-400/25 bg-gradient-to-br from-[#06180d] via-[#041109] to-sky-950/20'
              >
                <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-2'>
                  <div className='min-w-0'>
                    <p className='text-[8px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5'>
                      <FmLockerIcon size={13} className='text-sky-300' />
                      <span>Clima Interno · Moral del Vestuario</span>
                    </p>
                    <div className='flex items-center gap-2 flex-wrap mt-0.5'>
                      <div className='flex items-center gap-1.5 shrink-0'>
                        <h4 className={`text-sm sm:text-base font-black italic ${
                          moraleStatus.tier === 'euphoric'
                            ? 'text-amber-300'
                            : moraleStatus.tier === 'high'
                            ? 'text-emerald-400'
                            : moraleStatus.tier === 'stable'
                            ? 'text-sky-300'
                            : moraleStatus.tier === 'tense'
                            ? 'text-orange-300'
                            : 'text-rose-400'
                        }`}>
                          {moraleStatus.score}% · {moraleStatus.label}
                        </h4>
                        <img
                          src={moraleArrow.src}
                          alt={moraleArrow.label}
                          title={`${moraleStatus.score}% · ${moraleArrow.label}`}
                          data-testid='career-morale-arrow'
                          className='w-4 h-4 sm:w-[18px] sm:h-[18px] rounded-full object-contain shrink-0 select-none'
                        />
                      </div>
                      {career.lastMoraleEvent?.reason && (
                        <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-xs border ${
                          (career.lastMoraleEvent.delta || 0) >= 0
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                            : 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                        }`}>
                          {(career.lastMoraleEvent.delta || 0) > 0 ? `+${career.lastMoraleEvent.delta}` : career.lastMoraleEvent.delta}% · {career.lastMoraleEvent.reason}
                        </span>
                      )}
                    </div>
                  </div>

                  {onMoraleTalk && (
                    <button
                      type='button'
                      data-testid='morale-talk-btn'
                      data-sfx='action'
                      onClick={onMoraleTalk}
                      disabled={
                        (career.moraleTalkCooldown || 0) > 0 ||
                        Boolean(career.fired) ||
                        moraleStatus.score >= 100 ||
                        (career.pe || 0) < MORALE_TALK_PE_COST
                      }
                      className='px-3 py-1.5 rounded-sm bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 text-[8.5px] font-black uppercase italic tracking-wider shadow-md active:scale-95 transition-all disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-1.5 shrink-0 cursor-pointer'
                    >
                      <MessageCircle size={12} />
                      <span>
                        {(career.moraleTalkCooldown || 0) > 0
                          ? `Charla en ${career.moraleTalkCooldown} part.`
                          : moraleStatus.score >= 100
                          ? 'Moral al Máximo'
                          : (career.pe || 0) < MORALE_TALK_PE_COST
                          ? `Requiere ${MORALE_TALK_PE_COST} P/E`
                          : `Charla de Vestuario (+${MORALE_TALK_BOOST}% · ${MORALE_TALK_PE_COST} P/E)`}
                      </span>
                    </button>
                  )}
                </div>

                <div className='h-2 w-full bg-slate-800 rounded-xs overflow-hidden'>
                  <div
                    className={`h-full rounded-xs transition-all duration-500 ${
                      moraleStatus.tier === 'euphoric'
                        ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                        : moraleStatus.tier === 'high'
                        ? 'bg-gradient-to-r from-emerald-500 to-green-400'
                        : moraleStatus.tier === 'stable'
                        ? 'bg-gradient-to-r from-sky-500 to-cyan-400'
                        : moraleStatus.tier === 'tense'
                        ? 'bg-gradient-to-r from-orange-500 to-amber-400'
                        : 'bg-gradient-to-r from-rose-600 to-red-400'
                    }`}
                    style={{ width: `${Math.max(4, moraleStatus.score)}%` }}
                  />
                </div>

                <p className='text-[8.5px] font-semibold text-slate-300 leading-snug'>
                  {moraleMods.protectedFromStatPenalty
                    ? 'Vestuario en crisis: tu club modesto protege sus atributos base, pero la directiva resta -3 pts de confianza.'
                    : moraleMods.crisisDefPenalty > 0
                    ? 'Castigo B activo: el peso del vestuario resta -1 DEF temporal hasta que superes el 20% de moral.'
                    : moraleStatus.description}
                </p>
              </Panel>

              {/* LISTA DETALLADA DE OBJETIVOS POR PILARES */}
              <div className='grid grid-cols-1 land:grid-cols-2 gap-2 shortland:gap-1.5'>
                {objectives.map((obj, idx) => {
                  const isDone = obj.done || obj.status === 'completed';
                  const isOnTrack = obj.status === 'on_track';
                  const isAtRisk = obj.status === 'at_risk';

                  return (
                    <Panel
                      key={idx}
                      className={`p-2.5 shortland:p-2 space-y-1.5 border transition-all ${
                        isDone
                          ? 'border-emerald-500/40 bg-gradient-to-br from-emerald-950/25 to-[#041109]'
                          : isOnTrack
                          ? 'border-sky-500/35 bg-gradient-to-br from-sky-950/25 to-[#041109]'
                          : isAtRisk
                          ? 'border-amber-500/35 bg-gradient-to-br from-amber-950/25 to-[#041109]'
                          : 'border-red-500/35 bg-gradient-to-br from-red-950/25 to-[#041109]'
                      }`}
                    >
                      {/* Encabezado del Objetivo */}
                      <div className='flex items-start justify-between gap-2'>
                        <div className='min-w-0'>
                          <div className='flex items-center gap-1 flex-wrap'>
                            <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-slate-800 text-amber-300 border border-white/10'>
                              {obj.category}
                            </span>
                            <span className={`text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs ${
                              obj.priority === 'Crítica'
                                ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                                : obj.priority === 'Muy Alta'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                            }`}>
                              {obj.priority}
                            </span>
                            {obj.extra && (
                              <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-blue-600/30 text-blue-200 border border-blue-400/40'>
                                Continental
                              </span>
                            )}
                          </div>
                          <h4 className='text-[11px] font-black uppercase italic text-white mt-1 leading-snug'>
                            {obj.label}
                          </h4>
                        </div>

                        <div className='shrink-0 text-right'>
                          <div className={`px-2 py-0.5 rounded-xs text-[7.5px] font-black uppercase tracking-wider flex items-center gap-1 ${
                            isDone
                              ? 'bg-emerald-500 text-slate-950'
                              : isOnTrack
                              ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                              : isAtRisk
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : 'bg-red-500/20 text-red-300 border border-red-500/30'
                          }`}>
                            {isDone ? <CheckCircle size={10} /> : isAtRisk ? <AlertTriangle size={10} /> : null}
                            {obj.statusLabel}
                          </div>
                        </div>
                      </div>

                      {/* Barra de Progreso y Valores */}
                      <div className='bg-black/45 rounded-sm p-2 border border-white/10 space-y-1.5'>
                        <div className='flex items-center justify-between text-[8.5px] font-bold gap-2'>
                          <span className='text-slate-400 leading-tight break-words'>{obj.detail}</span>
                          <span className='text-amber-400 font-black tabular-nums shrink-0'>
                            {obj.currentValue} / {obj.targetValue}
                          </span>
                        </div>
                        <div className='h-1.5 w-full bg-slate-800 rounded-xs overflow-hidden'>
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.max(5, Math.min(100, obj.progress || 0))}%` }}
                            className={`h-full rounded-xs ${
                              isDone
                                ? 'bg-gradient-to-r from-emerald-500 to-green-400'
                                : isOnTrack
                                ? 'bg-gradient-to-r from-sky-500 to-blue-400'
                                : isAtRisk
                                ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                                : 'bg-gradient-to-r from-red-500 to-rose-400'
                            }`}
                          />
                        </div>
                      </div>

                      {/* Acciones contextuales */}
                      {obj.key === 'development' && (
                        <div className='pt-0.5 flex items-center justify-between gap-2'>
                          <span className='text-[8px] font-bold text-slate-400'>
                            {career.pe} PE disponibles
                          </span>
                          <button
                            onClick={() => setShowTrainingModal(true)}
                            className='px-2.5 py-1 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 rounded-sm border border-cyan-400/45 text-[8px] font-black uppercase italic tracking-wider flex items-center gap-1 active:scale-95 transition-all cursor-pointer'
                          >
                            <Zap size={10} /> Entrenar Plantilla
                          </button>
                        </div>
                      )}

                      {obj.key === 'position' && (
                        <div className='pt-0.5 flex items-center justify-between gap-2'>
                          <span className='text-[8px] font-bold text-slate-400'>
                            Puesto actual: {position ? `${position}º` : '—'} de {standings?.length || 20}
                          </span>
                          <button
                            onClick={() => setTab('table')}
                            className='px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded-sm border border-white/15 text-[8px] font-black uppercase italic tracking-wider flex items-center gap-1 active:scale-95 transition-all cursor-pointer'
                          >
                            <BarChart3 size={10} /> Ver Tabla
                          </button>
                        </div>
                      )}
                    </Panel>
                  );
                })}
              </div>

              {/* ACCIONES RÁPIDAS DEL MÁNAGER */}
              <Panel className='p-2.5 shortland:p-2 space-y-1.5'>
                <p className='text-[8px] font-black uppercase tracking-widest text-slate-400'>
                  Accesos Rápidos del Mánager
                </p>
                <div className='grid grid-cols-3 gap-1.5'>
                  <button
                    onClick={() => setTab('tactic')}
                    className='p-2 bg-black/35 hover:bg-black/55 rounded-sm border border-white/10 flex flex-col land:flex-row items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer'
                  >
                    <FmTacticsIcon size={15} className='text-amber-300' />
                    <span className='text-[8.5px] font-black uppercase text-white'>Pizarra Táctica</span>
                  </button>
                  <button
                    onClick={() => setShowTrainingModal(true)}
                    className='p-2 bg-black/35 hover:bg-black/55 rounded-sm border border-white/10 flex flex-col land:flex-row items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer'
                  >
                    <Dumbbell size={14} className='text-emerald-400 shrink-0' />
                    <span className='text-[8.5px] font-black uppercase text-white'>Entrenamiento</span>
                  </button>
                  <button
                    onClick={() => setTab('jobs')}
                    className='p-2 bg-black/35 hover:bg-black/55 rounded-sm border border-white/10 flex flex-col land:flex-row items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer'
                  >
                    <FmBriefcaseIcon size={15} className='text-sky-300' />
                    <span className='text-[8.5px] font-black uppercase text-white'>Bolsa de Empleo</span>
                  </button>
                </div>
              </Panel>
            </div>
              )}

              {/* HISTORIAL DE LEYENDA INTEGRADO */}
              {careerSubTab === 'legend' && (
                <CareerLegendProfile
                  career={career}
                  team={team}
                  ui={ui}
                  isModal={false}
                  onOpenArchiveModal={() => setShowArchiveModal(true)}
                  onOpenDeleteCareerModal={() => setShowDeleteCareerModal(true)}
                  pastCareersCount={pastCareers?.length || 0}
                />
              )}
            </div>
          )}

          {tab === 'squad' && (
            <div className='grid grid-cols-1 land:grid-cols-12 gap-2 items-start'>
            <Panel className='land:col-span-5 p-2.5 shortland:p-2 space-y-2 shortland:space-y-1.5'>
              <div className='flex items-center justify-between gap-2'>
                <div className='min-w-0'>
                  <p className='text-[8.5px] font-black uppercase tracking-widest text-amber-400 leading-tight break-words'>
                    Pizarra Táctica · {totalTeamStrength} Pts Fuerza
                  </p>
                  <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-0.5'>
                    Distribución Táctica Libre
                  </h3>
                </div>
                <div className='w-8 h-8 rounded-sm bg-amber-500/20 text-amber-300 flex items-center justify-center border border-amber-500/35 shrink-0'>
                  <FmTacticsIcon size={18} className='text-amber-300' />
                </div>
              </div>

              <div className='bg-black/35 rounded-sm p-2 border border-white/10'>
                <p className='text-[9px] font-semibold text-slate-300 leading-snug'>
                  Total a distribuir: <strong className='text-amber-300'>{base.att} + {base.opp} + {base.def} = {totalTeamStrength} pts</strong> (máx. 5-5-4).
                </p>
              </div>

              <div className='grid grid-cols-3 gap-1.5'>
                {options.map(o => {
                  const active = sameDist(career.tactic || base, o);
                  return (
                    <button key={`${o.att}-${o.opp}-${o.def}`} onClick={() => onSetTactic(o)}
                      className={`py-2 shortland:py-1.5 rounded-sm border text-center transition-all active:scale-95 shadow cursor-pointer ${
                        active ? 'bg-gradient-to-br from-amber-400 to-amber-500 border-amber-300 text-slate-950 font-black' : 'bg-[#041109]/85 hover:bg-slate-800 border-white/15 text-white'
                      }`}>
                      <p className='text-sm font-black italic tabular-nums leading-tight'>{o.att}-{o.opp}-{o.def}</p>
                      <p className={`text-[7px] font-black uppercase tracking-wider ${active ? 'text-slate-900/80' : 'text-slate-400'}`}>ATT · OPP · DEF</p>
                    </button>
                  );
                })}
              </div>
            </Panel>

            <Panel className='land:col-span-7 p-2.5 shortland:p-2 space-y-2 shortland:space-y-1.5'>
              <div className='flex items-center justify-between gap-2'>
                <div className='flex items-center gap-2 min-w-0'>
                  <div className='shrink-0 p-1 rounded-sm bg-black/45 border border-white/10'>
                    <Shield
                      color1={team?.color1}
                      color2={team?.color2}
                      initial={team?.name}
                      size='xs'
                      isFlag={team?.isFlag}
                    />
                  </div>
                  <div className='min-w-0'>
                    <div className='flex items-center gap-1.5 flex-wrap'>
                      <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-amber-500/20 text-amber-300 border border-amber-500/35'>
                        Tier {tier}
                      </span>
                      <p className='text-[8.5px] font-black uppercase tracking-widest text-emerald-400'>
                        {career.pe} PE Disponibles
                      </p>
                    </div>
                    <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-0.5 leading-tight break-words'>
                      {team?.name} · Atributos ({totalTeamStrength} pts)
                    </h3>
                  </div>
                </div>
                <div className='w-8 h-8 rounded-sm bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/35 shrink-0'>
                  <Dumbbell size={15} />
                </div>
              </div>

              {isWcEliminated ? (
                <p className='text-[8.5px] font-bold text-amber-300/90 bg-amber-950/30 rounded-sm px-2.5 py-2 border border-amber-500/25 leading-snug'>
                  Tu selección ya concluyó su participación en esta Copa del Mundo. El entrenamiento está deshabilitado hasta el cierre de temporada.
                </p>
              ) : (
                <>
                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5'>
                    <button
                      onClick={() => setShowTrainingModal(true)}
                      className='w-full cn-primary-cta py-2 px-2.5 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                    >
                      <Zap size={13} /> Abrir Entrenamiento (PE)
                    </button>

                    <button
                      onClick={() => setShowDrillModal(true)}
                      disabled={hasTrainedThisMatchday}
                      className='w-full px-2.5 py-2 rounded-sm bg-amber-500 hover:bg-amber-400 disabled:opacity-35 disabled:pointer-events-none text-slate-950 text-[9.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 active:scale-95 shadow cursor-pointer'
                    >
                      <Dices size={13} /> {hasTrainedThisMatchday ? 'Entreno 1D6 Hecho' : 'Dado Semanal (1D6)'}
                    </button>
                  </div>

                  <p className='text-[8.5px] font-semibold text-slate-400 bg-black/35 rounded-sm px-2 py-1 border border-white/10 leading-snug'>
                    {hasTrainedThisMatchday
                      ? 'Sesión semanal 1D6 de esta jornada completada.'
                      : '1D6 semanal: 1 (+2 PE), 2 (+1 PE), 3-5 (Neutro), 6 (Lesión + Inmunidad 3 sem.).'}
                  </p>
                </>
              )}

              {career.medicalImmunityWeeks > 0 && (
                <div className='bg-emerald-950/45 border border-emerald-500/35 rounded-sm p-2 flex items-center gap-2'>
                  <FmImmunityShieldIcon size={16} className='text-emerald-400 shrink-0' />
                  <p className='text-[8.5px] font-bold text-emerald-200 leading-tight'>
                    <strong className='text-white uppercase'>Inmunidad Médica:</strong> Protegido contra lesiones durante {career.medicalImmunityWeeks} jornada{career.medicalImmunityWeeks > 1 ? 's' : ''}.
                  </p>
                </div>
              )}

              <div className='grid grid-cols-1 sm:grid-cols-3 gap-1.5'>
                {[
                  { key: 'att', label: 'Ataque (ATT)', cap: 5, Icon: FmAttIcon, iconClass: 'text-rose-400', labelClass: 'text-rose-300' },
                  { key: 'opp', label: 'Ocasiones (OPP)', cap: 5, Icon: FmOportIcon, iconClass: 'text-sky-400', labelClass: 'text-sky-300' },
                  { key: 'def', label: 'Defensa (DEF)', cap: 4, Icon: FmDefIcon, iconClass: 'text-emerald-400', labelClass: 'text-emerald-300' }
                ].map(a => {
                  const val = team?.[a.key] || 0;
                  const cost = peCostFor(val);
                  const capped = val >= a.cap;
                  const StatIcon = a.Icon;
                  return (
                    <div key={a.key} className='flex sm:flex-col items-center sm:items-stretch justify-between gap-2 bg-[#041109]/85 rounded-sm px-2.5 py-2 border border-white/10'>
                      <div className='flex sm:items-center sm:justify-between items-center gap-1.5 min-w-0'>
                        <p className={`text-[8px] font-black uppercase tracking-wider leading-tight break-words flex items-center gap-1.5 ${a.labelClass}`}>
                          <StatIcon size={14} className={a.iconClass} />
                          <span>{a.label}</span>
                        </p>
                        <p className='text-sm font-black italic text-white tabular-nums shrink-0'>{val}<span className='text-[8.5px] text-slate-400 font-bold'>/{a.cap}</span></p>
                      </div>
                      <button
                        onClick={() => setShowTrainingModal(true)}
                        className='px-2 py-1 rounded-xs bg-slate-800 hover:bg-slate-700 text-white text-[8px] font-black uppercase italic tracking-wider border border-white/15 active:scale-95 transition-all cursor-pointer text-center shrink-0'
                      >
                        {capped ? 'Máximo' : `Subir · ${cost} PE`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </Panel>
            </div>
          )}

          {/* PESTAÑA TORNEOS: SUB-NAVEGACIÓN TABLA / CALENDARIO / CHAMPIONS / EUROPA LEAGUE / MUNDIAL */}
          {tab === 'competitions' && (
            <div className='space-y-2.5 shortland:space-y-1.5'>
              <div className='flex items-center gap-1 p-1 shortland:p-0.5 bg-[#041109]/90 rounded-md border border-emerald-400/20 overflow-x-auto no-scrollbar'>
                {isNationalCareer ? (
                  <>
                    <button
                      onClick={() => setCompSubTab('wc')}
                      className={`flex-1 py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer ${
                        compSubTab === 'wc' || compSubTab === 'table'
                          ? 'bg-cyan-400 text-[#041109] shadow'
                          : 'text-slate-300 hover:bg-white/5'
                      }`}
                    >
                      <FmGlobeIcon size={13} className={compSubTab === 'wc' || compSubTab === 'table' ? 'text-[#041109]' : 'text-cyan-300'} /> Grupos ({wcInfo?.phaseLabel || 'Grupos'})
                    </button>
                    <button
                      onClick={() => setCompSubTab('wcBracket')}
                      className={`flex-1 py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer ${
                        compSubTab === 'wcBracket'
                          ? 'bg-amber-400 text-[#041109] shadow'
                          : 'text-cyan-200 hover:bg-cyan-500/10'
                      }`}
                    >
                      <Swords size={12} /> Llaves {wcBracketData?.isProjected ? '· Octavos' : wcComp?.phase ? `· ${wcComp.phase}` : ''}
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setCompSubTab('table')}
                    className={`flex-1 py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer ${
                      compSubTab === 'table'
                        ? 'bg-cyan-400 text-[#041109] shadow'
                        : 'text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <BarChart3 size={12} /> Tabla ({hasLeagueStarted && position ? `${position}º` : '—'})
                  </button>
                )}
                <button
                  onClick={() => setCompSubTab('calendar')}
                  className={`flex-1 py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer ${
                    compSubTab === 'calendar'
                      ? 'bg-amber-400 text-[#041109] shadow'
                      : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <Calendar size={12} /> Calendario
                </button>
                {isClQualified && (
                  <button
                    onClick={() => setCompSubTab('cl')}
                    className={`flex-1 py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer ${
                      compSubTab === 'cl'
                        ? 'bg-blue-500 text-white shadow'
                        : 'text-blue-300 hover:bg-blue-500/10'
                    }`}
                  >
                    <FmTrophyLaurelIcon size={14} className={compSubTab === 'cl' ? 'text-white' : 'text-blue-300'} /> UCL {clPhaseText ? `· ${clPhaseText}` : ''}
                  </button>
                )}
                {isUelQualified && (
                  <button
                    onClick={() => setCompSubTab('uel')}
                    className={`flex-1 py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer ${
                      compSubTab === 'uel'
                        ? 'bg-amber-500 text-slate-950 shadow'
                        : 'text-amber-300 hover:bg-amber-500/10'
                    }`}
                  >
                    <FmFlameIcon size={13} className={compSubTab === 'uel' ? 'text-slate-950' : 'text-amber-300'} /> UEL {uelPhaseText ? `· ${uelPhaseText}` : ''}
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
                      : `${comp?.name} · ${career.div === 2 ? '2ª División' : '1ª División'}`}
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
                        ? 'bg-amber-500 text-slate-950 border-amber-400 shadow'
                        : f.color
                    }`}
                  >
                    <span className='inline-flex items-center'>
                      {f.key === 'LIGA' && (
                        <FmLeagueTrophyIcon size={10} className={`mr-1 ${calendarFilter === f.key ? 'text-slate-950' : 'text-amber-300'}`} />
                      )}
                      {f.key === 'VICTORIA' && (
                        <FmVictoryHandshakeIcon size={10} className={`mr-1 ${calendarFilter === f.key ? 'text-slate-950' : 'text-emerald-300'}`} />
                      )}
                      {f.key === 'EMPATE' && (
                        <FmDrawEqualsIcon size={10} className={`mr-1 ${calendarFilter === f.key ? 'text-slate-950' : 'text-amber-300'}`} />
                      )}
                      {f.key === 'DERROTA' && (
                        <FmLossCrossIcon size={10} className={`mr-1 ${calendarFilter === f.key ? 'text-slate-950' : 'text-rose-400'}`} />
                      )}
                      {f.label}
                    </span>
                    <span className={`px-1 rounded-xs text-[7.5px] font-black ${calendarFilter === f.key ? 'bg-slate-950/30 text-slate-950' : 'bg-black/40 text-slate-300'}`}>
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

                      {/* CUADRÍCULA HORIZONTAL */}
                      <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5'>
                        {filteredItems.map((item, idx) => {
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
                          const isL = item.result === 'L';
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
                  onDrawChampions={onDrawChampions}
                  onPerformKnockoutDraw={onPerformKnockoutDraw}
                  onOpenNewSeason={isGlobalSeasonOver ? onNewSeason : undefined}
                  onBackToCareer={() => setTab('main')}
                  onOpenDrill={() => setShowDrillModal(true)}
                  onOpenTraining={() => setShowTrainingModal(true)}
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
                  onBackToCareer={() => setTab('main')}
                  onOpenDrill={() => setShowDrillModal(true)}
                  onOpenTraining={() => setShowTrainingModal(true)}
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
                    currentMatchday={currentMatchday}
                    totalRoundsCount={totalRoundsCount}
                    ui={{ Shield, FormBadges }}
                  />
                )
              )}
            </div>
          )}

          {/* PESTAÑA MERCADO (2 VENTANAS AL AÑO: VERANO SEM. 1-2 · INVIERNO SEM. 21-24) */}
          {tab === 'market' && (
            <div className='space-y-2.5 shortland:space-y-1.5'>
              {/* BANNER DE VENTANAS ANUALES DE TRASPASOS */}
              <Panel className={`p-2.5 shortland:p-2 border ${
                marketWindow.isOpen
                  ? 'border-emerald-500/40 bg-gradient-to-r from-emerald-950/40 via-[#06180d] to-sky-950/35'
                  : 'border-white/15 bg-[#06180d]'
              } space-y-2`}>
                <div className='flex items-center justify-between gap-2 flex-wrap'>
                  <div className='flex items-center gap-2'>
                    <span className={`px-1.5 py-0.5 rounded-xs text-[8px] font-black uppercase border inline-flex items-center gap-1 ${
                      marketWindow.isOpen
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                        : 'bg-slate-800 text-slate-300 border-white/10'
                    }`}>
                      {marketWindow.isOpen ? (
                        <>
                          <FmLockOpenIcon size={11} className='text-emerald-300' />
                          <span>{marketWindow.label} Abierto</span>
                        </>
                      ) : (
                        <>
                          <FmLockClosedIcon size={11} className='text-slate-300' />
                          <span>Mercado Cerrado</span>
                        </>
                      )}
                    </span>
                    <span className='text-[8.5px] font-bold text-slate-300'>
                      Semana {careerCurrentWeek}/42
                    </span>
                  </div>
                  <span className='text-[8px] font-black uppercase text-amber-300'>
                    {marketWindow.isOpen
                      ? `Quedan ${marketWindow.weeksRemaining} sem.`
                      : `Próximo: ${marketWindow.nextWindowLabel}`}
                  </span>
                </div>

                <div className='grid grid-cols-2 gap-1.5 text-[8px] font-bold uppercase'>
                  <div className={`px-2 py-1 rounded-sm border flex items-center justify-between gap-1 ${
                    marketWindow.windowId === 'SUMMER'
                      ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                      : 'bg-black/35 border-white/10 text-slate-400'
                  }`}>
                    <span className='leading-tight break-words'>1ª Ventana · Verano</span>
                    <span className='font-black shrink-0'>Sem. {TRANSFER_WINDOWS.SUMMER.startWeek}-{TRANSFER_WINDOWS.SUMMER.endWeek}</span>
                  </div>
                  <div className={`px-2 py-1 rounded-sm border flex items-center justify-between gap-1 ${
                    marketWindow.windowId === 'WINTER'
                      ? 'bg-sky-500/20 border-sky-400/40 text-sky-200'
                      : 'bg-black/35 border-white/10 text-slate-400'
                  }`}>
                    <span className='leading-tight break-words'>2ª Ventana · Invierno</span>
                    <span className='font-black shrink-0'>Sem. {TRANSFER_WINDOWS.WINTER.startWeek}-{TRANSFER_WINDOWS.WINTER.endWeek}</span>
                  </div>
                </div>
              </Panel>

              {/* Sub-pestañas Mercado: Bolsa de Empleo / Buzón */}
              <div className='grid grid-cols-2 gap-1 p-1 shortland:p-0.5 bg-[#041109]/90 rounded-md border border-emerald-400/20'>
                <button
                  onClick={() => setMarketSubTab('jobs')}
                  className={`py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    marketSubTab === 'jobs'
                      ? 'bg-sky-500 text-slate-950 shadow'
                      : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <FmBriefcaseIcon size={14} className={marketSubTab === 'jobs' ? 'text-slate-950' : 'text-sky-300'} /> Bolsa de Empleo ({marketVacancies?.length || 0})
                </button>
                <button
                  onClick={() => setMarketSubTab('inbox')}
                  className={`py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    marketSubTab === 'inbox'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <Sparkles size={12} /> Buzón ({(career.offers || []).length})
                </button>
              </div>

              {marketSubTab === 'jobs' && (
                <div className='space-y-2.5 shortland:space-y-1.5'>
              {/* TICKER DE RUMORES DE MERCADO */}
              <RumorsTicker rumors={dynamicRumors} />

              {/* POSTULACIÓN ACTIVA EN CURSO */}
              {career.activeApplication && (
                <Panel className='p-2.5 sm:p-3 shortland:p-2 bg-gradient-to-br from-sky-950/35 to-[#041109] border-sky-500/35 space-y-2'>
                  <div className='flex items-center justify-between gap-2'>
                    <div className='flex items-center gap-1.5'>
                      <span className='inline-block w-2 h-2 rounded-full bg-sky-400' />
                      <span className='text-[10.5px] font-black uppercase tracking-wider text-sky-300'>
                        Candidatura en Revisión Activa
                      </span>
                    </div>
                    <span className='text-[8px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-sky-500/20 text-sky-200 border border-sky-500/35'>
                      {career.activeApplication.weeksRemaining ?? 3} {career.activeApplication.weeksRemaining === 1 ? 'sem. restante' : 'sem. restantes'}
                    </span>
                  </div>

                  <div className='flex items-center gap-2.5 bg-black/40 rounded-sm p-2 border border-white/10'>
                    <Shield
                      color1={career.activeApplication.color1}
                      color2={career.activeApplication.color2}
                      initial={career.activeApplication.teamName}
                      size='sm'
                      isFlag={career.activeApplication.isFlag}
                    />
                    <div className='min-w-0 flex-grow'>
                      <h4 className='text-xs font-black uppercase italic text-white leading-tight break-words'>
                        {career.activeApplication.teamName}
                      </h4>
                      <p className='text-[8.5px] font-bold uppercase text-slate-400'>
                        {career.activeApplication.compName} · {career.activeApplication.div === 2 ? '2ª División' : '1ª División'} · Tier {career.activeApplication.tier}
                      </p>
                    </div>
                    <div className='text-right shrink-0'>
                      <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-sky-900/50 text-sky-200 border border-sky-500/35'>
                        En Evaluación
                      </span>
                    </div>
                  </div>

                  <div className='text-[8px] font-bold uppercase text-sky-300/90 tracking-wider flex items-center gap-1.5 bg-black/35 p-2 rounded-sm border border-sky-500/25'>
                    <FmLockClosedIcon size={12} className='text-sky-300 shrink-0' /> Proceso a ciegas: el dictamen llegará a tu buzón al concluir el plazo (otras postulaciones bloqueadas).
                  </div>
                </Panel>
              )}

              {/* LISTA DE VACANTES DISPONIBLES (HASTA 10 CLUBES PARECIDOS EN TIER Y POSICIÓN) */}
              <Panel className='p-2.5 sm:p-3 shortland:p-2 space-y-2.5 shortland:space-y-1.5'>
                <div className='flex items-center justify-between gap-2'>
                  <div className='min-w-0'>
                    <div className='flex items-center gap-1.5 flex-wrap'>
                      <p className='text-[8.5px] font-black uppercase tracking-widest text-sky-400'>Ofertas y Banquillos</p>
                      {isMarketOpen ? (
                        <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 flex items-center gap-1'>
                          <FmLockOpenIcon size={10} className='text-emerald-300' />
                          Mercado Abierto (Sem. {careerCurrentWeek})
                        </span>
                      ) : (
                        <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-slate-800 text-slate-400 border border-white/10 flex items-center gap-1'>
                          <FmLockClosedIcon size={10} className='text-slate-400' /> Mercado Cerrado (Sem. {careerCurrentWeek})
                        </span>
                      )}
                    </div>
                    <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-0.5'>Bolsa de Empleo ({marketVacancies?.length || 0}/10)</h3>
                  </div>
                  <div className='w-8 h-8 rounded-sm bg-sky-500/20 text-sky-300 flex items-center justify-center shrink-0 border border-sky-500/35'>
                    <FmBriefcaseIcon size={17} className='text-sky-300' />
                  </div>
                </div>

                {(() => {
                  const alreadyTransferredOrSigned = career.transferredInSeason === (seasonState?.season || 1) || career.signedForSeason === (seasonState?.season || 1);

                  return (
                    <>
                      {alreadyTransferredOrSigned ? (
                        <div className='bg-emerald-950/35 border border-emerald-500/35 rounded-sm p-2.5 flex items-center gap-2.5'>
                          <div className='w-7 h-7 rounded-sm bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0'>
                            <Check size={14} />
                          </div>
                          <div>
                            <p className='text-[8.5px] font-black uppercase text-emerald-300'>Contrato Recién Firmado</p>
                            <p className='text-[8.5px] font-semibold text-slate-200 mt-0.5 leading-snug'>
                              Has firmado contrato con <strong className='text-white uppercase'>{team?.name}</strong>. Ya no tienes postulaciones disponibles esta temporada.
                            </p>
                          </div>
                        </div>
                      ) : isMarketOpen ? (
                        <div className='bg-emerald-950/35 border border-emerald-500/35 rounded-sm p-2.5 flex items-center gap-2.5'>
                          <div className='w-7 h-7 rounded-sm bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0'>
                            <FmLockOpenIcon size={15} className='text-emerald-300' />
                          </div>
                          <p className='text-[8.5px] font-semibold text-emerald-100 leading-snug'>
                            <strong className='text-white uppercase'>Ventana Activa:</strong> Puedes enviar candidatura a <strong className='text-white'>1 vacante</strong> (evaluación de <strong className='text-white'>3 semanas</strong>).
                          </p>
                        </div>
                      ) : (
                        <div className='bg-[#041109]/85 border border-amber-500/35 rounded-sm p-2.5 flex items-center gap-2.5'>
                          <div className='w-7 h-7 rounded-sm bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0'>
                            <FmLockClosedIcon size={15} className='text-amber-400' />
                          </div>
                          <div>
                            <p className='text-[8.5px] font-black uppercase text-amber-300'>Mercado Laboral Cerrado</p>
                            <p className='text-[8.5px] font-semibold text-slate-300 mt-0.5 leading-snug'>
                              Postulaciones abiertas en <strong>Semanas 1-2 (Verano)</strong> y <strong>21-24 (Invierno)</strong>.
                            </p>
                          </div>
                        </div>
                      )}

                      {marketVacancies?.length ? (
                        <div className='grid grid-cols-1 land:grid-cols-2 gap-2'>
                          {marketVacancies.map((v, vIdx) => {
                            const isMyCurrentTeam = v.teamId === career.teamId && v.compId === career.compId && v.div === career.div;
                            const isThisApplied = career.activeApplication && career.activeApplication.teamId === v.teamId;
                            const isLocked = !!career.activeApplication && !isThisApplied;
                            const isMarketClosed = !isMarketOpen;

                            return (
                              <div
                                key={v.id ? `vac-${v.id}-${vIdx}` : `vac-${vIdx}`}
                                className={`bg-[#041109]/85 rounded-sm p-2.5 border transition-all space-y-2 ${
                                  isThisApplied ? 'border-sky-500/50 bg-sky-950/20' : isMyCurrentTeam ? 'border-emerald-500/40 bg-emerald-950/20' : 'border-white/10 hover:border-white/20'
                                }`}
                              >
                                <div className='flex items-center justify-between gap-2'>
                                  <div className='flex items-center gap-2 min-w-0'>
                                    <Shield color1={v.color1} color2={v.color2} initial={v.teamName} size='sm' isFlag={v.isFlag} />
                                    <div className='min-w-0'>
                                      <h4 className='text-[11px] font-black uppercase italic text-white leading-tight break-words'>{v.teamName}</h4>
                                      <p className='text-[8.5px] font-bold uppercase text-slate-400 leading-tight break-words'>
                                        {v.compName} · {v.div === 2 ? '2ª Div' : '1ª Div'} · Tier {v.tier} ({getTierDisplayName(v.tier, v.div)})
                                      </p>
                                    </div>
                                  </div>
                                  <div className='text-right shrink-0'>
                                    <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-slate-800 text-sky-300 border border-white/10'>
                                      {v.standingStatus}
                                    </span>
                                    <p className='text-[7.5px] font-bold text-amber-300/90 mt-0.5 uppercase'>
                                      {v.profile}
                                    </p>
                                  </div>
                                </div>

                                {/* Contexto y crisis del club */}
                                <div className='bg-black/45 rounded-sm p-2 border border-white/10 space-y-1'>
                                  <p className='text-[8.5px] font-bold italic text-slate-200 leading-snug'>
                                    "{v.directiveQuote}"
                                  </p>
                                  <p className='text-[8px] font-bold text-slate-400'>
                                    {v.crisisText}
                                  </p>
                                  <div className='flex items-center justify-between pt-1 border-t border-white/10 text-[8px] font-bold'>
                                    <span className='text-slate-400 uppercase'>Objetivo Principal:</span>
                                    <span className='text-amber-300'>{v.requiredObjective}</span>
                                  </div>

                                  {v.contractObjectives?.length > 0 && (
                                    <div className='mt-1.5 space-y-1 bg-black/50 rounded-sm p-1.5 border border-white/10'>
                                      <p className='text-[7px] font-black uppercase text-sky-400 tracking-wider flex items-center gap-1'>
                                        <Target size={9} /> Objetivos al Contratar:
                                      </p>
                                      <div className='grid grid-cols-1 sm:grid-cols-2 gap-1'>
                                        {v.contractObjectives.map((obj, oi) => (
                                          <div key={oi} className='text-[7.5px] font-bold text-slate-300 flex items-center justify-between gap-1 bg-slate-900/70 px-1.5 py-0.5 rounded-xs'>
                                            <span className='leading-tight break-words text-slate-200'>{obj.label}</span>
                                            <span className='text-amber-400 font-black shrink-0'>{obj.targetValue}</span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>

                                {/* Botón de postulación / estado según reglas de mercado */}
                                {isMyCurrentTeam ? (
                                  <div className='w-full bg-emerald-950/60 text-emerald-300 py-2 rounded-sm text-[8.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 border border-emerald-500/40'>
                                    <Check size={11} /> Tu Club Actual
                                  </div>
                                ) : alreadyTransferredOrSigned ? (
                                  <button
                                    disabled
                                    className='w-full bg-slate-900/60 text-slate-500 py-2 rounded-sm text-[8.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 border border-white/10 cursor-not-allowed opacity-50'
                                  >
                                    <FmLockClosedIcon size={11} /> Contrato Firmado
                                  </button>
                                ) : isThisApplied ? (
                                  <div className='w-full bg-sky-950/60 text-sky-300 py-2 rounded-sm text-[8.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-2 border border-sky-500/40'>
                                    <span className='w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping' />
                                    En Revisión ({career.activeApplication.weeksRemaining} sem)
                                  </div>
                                ) : isLocked ? (
                                  <button
                                    disabled
                                    className='w-full bg-slate-900/60 text-slate-500 py-2 rounded-sm text-[8.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 border border-white/10 cursor-not-allowed opacity-50'
                                  >
                                    <FmLockClosedIcon size={11} /> Bloqueada (1 Activa)
                                  </button>
                                ) : isMarketClosed ? (
                                  <button
                                    disabled
                                    className='w-full bg-slate-900/60 text-slate-500 py-2 rounded-sm text-[8.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 border border-white/10 cursor-not-allowed opacity-50'
                                  >
                                    <FmLockClosedIcon size={11} /> Mercado Cerrado
                                  </button>
                                ) : (
                                  <button
                                    data-sfx='signing'
                                    onClick={() => handleApplyToJob(v)}
                                    className='w-full bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white py-2 rounded-sm text-[8.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 shadow cursor-pointer'
                                  >
                                    <FmBriefcaseIcon size={14} className='text-white' /> Postularse al Club (3 Semanas)
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className='text-center py-5 bg-black/25 rounded-sm border border-white/10'>
                          <FmBriefcaseIcon size={22} className='text-slate-400 mx-auto mb-1.5 opacity-60' />
                          <p className='text-[9.5px] font-bold text-slate-300'>No hay vacantes abiertas afines a tu jerarquía en este momento.</p>
                        </div>
                      )}
                    </>
                  );
                })()}
              </Panel>
                </div>
              )}

              {/* BUZÓN Y PROPUESTAS DE CONTRATO */}
              {marketSubTab === 'inbox' && (
                <>
              {/* BUZÓN DE PROPUESTAS FORMALES */}
              <Panel className='p-2.5 sm:p-3 shortland:p-2 space-y-2.5 shortland:space-y-1.5'>
                <div className='flex items-center justify-between gap-2 flex-wrap'>
                  <div className='min-w-0'>
                    <p className='text-[8.5px] font-black uppercase tracking-widest text-amber-400'>
                      {career.fired ? 'Buzón del Técnico · Redención' : 'Buzón del Técnico'}
                    </p>
                    <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-0.5'>
                      {career.fired ? '🛟 Ofertas de Rescate y Nuevo Proyecto' : 'Propuestas de Contrato'}
                    </h3>
                  </div>
                  <div className='flex items-center gap-1.5'>
                    {career.fired && onArchiveAndResetCareer && (
                      <button
                        type='button'
                        onClick={onArchiveAndResetCareer}
                        className='px-2 py-1 rounded-sm bg-rose-950/75 hover:bg-rose-900/80 text-rose-200 border border-rose-500/45 text-[8px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center gap-1 cursor-pointer'
                      >
                        <Trash2 size={10} />
                        <span>Archivar Carrera</span>
                      </button>
                    )}
                    <div className='hidden sm:flex items-center gap-1 px-2 py-1 rounded-xs bg-amber-500/10 border border-amber-500/25 text-amber-300 text-[8px] font-bold'>
                      <Clock size={10} className='text-amber-400' />
                      <span>Caduca en 2 sem.</span>
                    </div>
                    <div className='w-8 h-8 rounded-sm bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/35'>
                      <Sparkles size={15} />
                    </div>
                  </div>
                </div>

                {(() => {
                  const allOffers = career.offers || [];
                  const expiredOffers = allOffers.filter(o => typeof o.weeksRemaining === 'number' && o.weeksRemaining <= 0);

                  return allOffers.length > 0 ? (
                    <div className='space-y-2 mt-2'>
                      {expiredOffers.length > 0 && (
                        <div className='bg-rose-500/15 border border-rose-500/35 rounded-sm p-2.5 flex items-center gap-2 text-rose-200'>
                          <AlertOctagon size={14} className='text-rose-400 shrink-0' />
                          <div className='text-[8.5px] font-bold leading-tight'>
                            <span className='font-black uppercase tracking-wider text-rose-300 block'>Aviso de Caducidad:</span>
                            Tienes {expiredOffers.length} propuesta(s) expiradas (2 semanas).
                          </div>
                        </div>
                      )}

                      <div className='grid grid-cols-1 land:grid-cols-2 gap-2'>

                      {allOffers.map((o, oIdx) => {
                        const weeksLeft = o.weeksRemaining !== undefined && o.weeksRemaining !== null ? o.weeksRemaining : 2;
                        const isExpired = weeksLeft <= 0 || o.expired;

                        return (
                          <div
                            key={o.id ? `offer-${o.id}-${oIdx}` : `offer-${oIdx}`}
                            className={`rounded-sm p-2.5 border space-y-2 transition-all ${
                              isExpired
                                ? 'bg-gradient-to-br from-rose-950/20 via-black/40 to-[#041109] border-rose-500/30 opacity-90'
                                : 'bg-[#041109]/85 border-white/10'
                            }`}
                          >
                            <div className='flex items-center justify-between gap-2'>
                              <div className='flex items-center gap-2 min-w-0'>
                                <Shield color1={o.color1} color2={o.color2} initial={o.teamName} size='sm' isFlag={o.isFlag} />
                                <div className='min-w-0'>
                                  <h4 className='text-[11px] font-black uppercase italic text-white leading-tight break-words'>{o.teamName}</h4>
                                  <p className='text-[8.5px] font-bold uppercase text-slate-400 leading-tight break-words'>
                                    {o.compName} · {o.div === 2 ? '2ª Div' : '1ª Div'} · Tier {o.tier}
                                  </p>
                                </div>
                              </div>
                              <div className='text-right space-y-0.5 shrink-0'>
                                <span className={`text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs border ${
                                  isExpired
                                    ? 'bg-slate-900 text-slate-400 border-white/10'
                                    : 'bg-slate-800 text-amber-300 border-white/10'
                                }`}>
                                  {o.profile}
                                </span>
                                <div>
                                  {isExpired ? (
                                    <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-rose-500/20 text-rose-300 border border-rose-500/40 inline-flex items-center gap-1'>
                                      <AlertOctagon size={9} className='text-rose-400' />
                                      Expirada
                                    </span>
                                  ) : weeksLeft > 1 ? (
                                    <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 inline-flex items-center gap-1'>
                                      <Clock size={9} className='text-emerald-400' />
                                      {weeksLeft} sem.
                                    </span>
                                  ) : (
                                    <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-amber-500/20 text-amber-300 border border-amber-500/40 inline-flex items-center gap-1'>
                                      <AlertTriangle size={9} className='text-amber-400' />
                                      ¡Última sem.!
                                    </span>
                                  )}
                                </div>
                                {o.position && (
                                  <p className='text-[7.5px] font-bold text-slate-400'>
                                    Puesto: {o.position}º ({o.pts} pts)
                                  </p>
                                )}
                              </div>
                            </div>

                            {isExpired && (
                              <div className='bg-rose-500/10 rounded-sm p-2 border border-rose-500/25 text-[8px] font-bold text-rose-300 flex items-start gap-1.5'>
                                <Clock size={11} className='text-rose-400 shrink-0 mt-0.5' />
                                <div>
                                  <p className='font-black uppercase tracking-wider text-rose-300'>Propuesta Retirada</p>
                                  <p className='text-rose-200/80 mt-0.5'>
                                    El plazo reglamentario de 2 semanas concluyó sin firma.
                                  </p>
                                </div>
                              </div>
                            )}

                            <div className='bg-black/40 rounded-sm p-2 border border-white/10 space-y-1'>
                              {o.standingStatus && (
                                <div className='flex items-center justify-between text-[8px] font-black uppercase'>
                                  <span className='text-slate-400'>Estado:</span>
                                  <span className={isExpired ? 'text-slate-400' : 'text-amber-300'}>{o.standingStatus}</span>
                                </div>
                              )}
                              {o.requiredObjective && (
                                <div className='flex items-center justify-between text-[8px] font-bold'>
                                  <span className='text-slate-400 uppercase'>Exigencia:</span>
                                  <span className='text-slate-200'>{o.requiredObjective}</span>
                                </div>
                              )}

                              {o.contractObjectives?.length > 0 && (
                                <div className='mt-1.5 space-y-1 bg-black/45 rounded-sm p-1.5 border border-white/10'>
                                  <p className={`text-[7px] font-black uppercase tracking-wider flex items-center gap-1 ${
                                    isExpired ? 'text-slate-400' : 'text-amber-400'
                                  }`}>
                                    <Target size={9} /> Objetivos del Proyecto:
                                  </p>
                                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-1'>
                                    {o.contractObjectives.map((obj, oi) => (
                                      <div key={oi} className='text-[7.5px] font-bold text-slate-300 flex items-center justify-between gap-1 bg-slate-900/80 px-1.5 py-0.5 rounded-xs border border-white/5'>
                                        <span className='leading-tight break-words text-slate-200'>{obj.label}</span>
                                        <span className={`font-black shrink-0 ${isExpired ? 'text-slate-400' : 'text-amber-400'}`}>{obj.targetValue}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>

                            <p className='text-[8.5px] font-semibold text-slate-300 leading-snug italic'>
                              "{o.reason}"
                            </p>

                            <div className='flex items-center gap-1.5 pt-0.5'>
                              {isExpired ? (
                                <>
                                  <div className='flex-grow bg-slate-800/80 text-slate-500 py-2 rounded-sm text-[8.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 border border-white/10 cursor-not-allowed'>
                                    <XCircle size={12} /> Oferta Caducada
                                  </div>
                                  {onRejectOffer && (
                                    <button
                                      onClick={() => onRejectOffer(o.id)}
                                      className='px-3 py-2 rounded-sm bg-rose-600/30 hover:bg-rose-600/50 text-rose-200 border border-rose-500/40 text-[8.5px] font-black uppercase tracking-wider active:scale-95 transition-all flex items-center gap-1 shrink-0 cursor-pointer'
                                    >
                                      <Trash2 size={11} /> Retirar
                                    </button>
                                  )}
                                </>
                              ) : (
                                <>
                                  <button
                                    onClick={() => setPendingSigningOffer(o)}
                                    className='flex-grow bg-gradient-to-r from-amber-500 to-yellow-600 text-slate-950 py-2 rounded-sm text-[8.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 shadow-md cursor-pointer'
                                  >
                                    <FileSignature size={12} /> Firmar ({CONTRACT_SEASONS} Temp.)
                                  </button>
                                  {onRejectOffer && (
                                    <button
                                      onClick={() => onRejectOffer(o.id)}
                                      className='px-3 py-2 rounded-sm bg-slate-800 hover:bg-red-950/60 text-slate-300 hover:text-red-300 border border-white/15 text-[8.5px] font-black uppercase active:scale-95 transition-all cursor-pointer'
                                    >
                                      Rechazar
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      </div>
                    </div>
                  ) : (
                    <div className='text-center py-4 bg-black/25 rounded-sm border border-white/10'>
                      <Sparkles size={20} className='text-slate-600 mx-auto mb-1' />
                      <p className='text-[9.5px] font-bold text-slate-300'>El buzón está vacío en este momento.</p>
                      <p className='text-[8px] font-bold text-slate-500 mt-0.5'>Las ofertas recibidas permanecen 2 semanas antes de expirar.</p>
                    </div>
                  );
                })()}
              </Panel>

              {/* CARTAS DE RESOLUCIÓN DE CANDIDATURAS RECIENTES */}
              {career.applicationHistory?.length > 0 && (
                <Panel className='p-2.5 sm:p-3 shortland:p-2 space-y-2'>
                  <p className='text-[8.5px] font-black uppercase tracking-widest text-slate-300 flex items-center gap-1.5'>
                    <FmBriefcaseIcon size={12} className='text-sky-300' /> Resoluciones de Candidatura
                  </p>
                  <div className='space-y-1.5'>
                    {career.applicationHistory.map((res, resIdx) => (
                      <div
                        key={res.id ? `appres-${res.id}-${resIdx}` : `appres-${resIdx}`}
                        className={`rounded-sm p-2.5 border space-y-1 ${
                          res.accepted
                            ? 'bg-emerald-950/30 border-emerald-500/35'
                            : 'bg-red-950/20 border-red-500/25'
                        }`}
                      >
                        <div className='flex items-center justify-between gap-2'>
                          <h4 className={`text-[10px] font-black uppercase italic ${res.accepted ? 'text-emerald-300' : 'text-red-300'}`}>
                            {res.teamName} ({res.compName})
                          </h4>
                          <span className={`text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs ${
                            res.accepted ? 'bg-emerald-900/50 text-emerald-200' : 'bg-red-900/50 text-red-200'
                          }`}>
                            {res.accepted ? 'Aceptada' : 'No Seleccionado'}
                          </span>
                        </div>
                        <p className='text-[8.5px] font-semibold text-slate-300 leading-snug'>
                          {res.message}
                        </p>
                      </div>
                    ))}
                  </div>
                </Panel>
              )}

              {/* DIAGNÓSTICO Y TRAYECTORIA EN 2 COLUMNAS */}
              <div className='grid grid-cols-1 land:grid-cols-2 gap-2'>
                <Panel className='p-2.5 sm:p-3 shortland:p-2 space-y-1.5'>
                  <p className='text-[8.5px] font-black uppercase tracking-widest text-amber-400 flex items-center gap-1.5'>
                    <AlertTriangle size={12} /> Diagnóstico de Candidaturas
                  </p>
                  <div className='bg-red-950/25 border border-red-500/25 rounded-sm p-2.5 space-y-1'>
                    <div className='flex items-center gap-1.5'>
                      <Lock size={12} className='text-red-400 shrink-0' />
                      <h4 className='text-[10px] font-black uppercase italic text-red-300'>
                        {rejectionDiagnostic.title}
                      </h4>
                    </div>
                    <p className='text-[9px] font-semibold text-slate-300 leading-snug'>
                      {rejectionDiagnostic.message}
                    </p>
                  </div>
                </Panel>

                <Panel className='p-2.5 sm:p-3 shortland:p-2'>
                  <p className='text-[8.5px] font-black uppercase tracking-widest text-slate-300 flex items-center gap-1.5'><History size={12} /> Trayectoria de Clubes</p>
                  {spells.length ? (
                    <div className='space-y-1.5 mt-2'>
                      {spells.map((s, i) => (
                        <div key={i} className='bg-black/30 rounded-sm px-2.5 py-1.5 border border-white/10'>
                          <p className='text-[10px] font-black uppercase italic text-white'>
                            {s.from === s.to ? `T${s.from}` : `T${s.from}–T${s.to}`} · {s.teamName}
                          </p>
                          <p className='text-[8.5px] font-bold text-slate-300'>
                            {s.compName || '—'} · {s.seasons} temporada{s.seasons === 1 ? '' : 's'} · mejor {s.bestPosition}º
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className='text-[9.5px] font-semibold text-slate-300 mt-1.5'>Tu primera etapa aún está en marcha.</p>
                  )}
                </Panel>
              </div>
                </>
              )}
            </div>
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
            pastCareersCount={pastCareers?.length || 0}
          />
        )}
      </AnimatePresence>

      {/* MODAL COMPLETO DE PRENSA DE CARRERA (PRIMICIAS, LA PREVIA, LO QUE PASÓ Y DIÁLOGOS) */}
      <AnimatePresence>
        {showCareerNewsModal && (() => {
          const filteredNews = news.filter((item) => {
            if (newsFilter === 'ALL') return true;
            if (newsFilter === 'RESTO') return item.section === 'VESTUARIO' || item.section === 'MERCADO';
            return item.section === newsFilter;
          });
          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className='fixed inset-0 z-[72] flex items-end sm:items-center justify-center bg-black/90 backdrop-blur-md'
              onClick={() => setShowCareerNewsModal(false)}
            >
              <motion.div
                initial={{ y: 24, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 24, opacity: 0 }}
                transition={{ duration: 0.16 }}
                onClick={(e) => e.stopPropagation()}
                role='dialog'
                aria-modal='true'
                aria-label='Prensa de Carrera'
                className='bg-[#06180d] w-full max-w-3xl rounded-md border border-amber-500/35 shadow-2xl relative overflow-hidden max-h-[92dvh] shortland:max-h-[96dvh] flex flex-col'
              >
                <div className='absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-rose-500 via-amber-400 to-sky-400' />
                <div className='p-3 sm:p-4 shortland:p-2.5 flex flex-col flex-1 min-h-0'>
                  <div className='flex items-center justify-between gap-2 mb-2.5 shortland:mb-1.5 shrink-0'>
                    <div className='flex items-center gap-2 min-w-0'>
                      <div className='w-8 h-8 bg-amber-500/20 border border-amber-400/35 rounded-sm flex items-center justify-center shrink-0'>
                        <FmPressIcon size={17} className='text-amber-300' />
                      </div>
                      <div className='min-w-0'>
                        <h2 className='text-sm sm:text-base font-black italic uppercase text-white leading-tight break-words'>
                          Prensa y Primicias · {team?.name}
                        </h2>
                        <p className='text-[8.5px] font-bold text-slate-400 uppercase tracking-widest leading-tight break-words'>
                          {isNationalCareer
                            ? `T${season} Sem. ${displayCareerWeek}/42 · ${wcComp?.name || 'Copa del Mundo'} · ${wcInfo?.phaseLabel || 'Fase de Grupos'}`
                            : `T${season} Sem. ${displayCareerWeek}/42 · ${comp?.name} · J${leaguePlayed}`}
                        </p>
                      </div>
                    </div>
                    <button
                      type='button'
                      onClick={() => setShowCareerNewsModal(false)}
                      aria-label='Cerrar prensa'
                      className='p-1.5 bg-slate-800/80 hover:bg-slate-700 rounded-sm border border-white/10 active:scale-95 transition-all cursor-pointer shrink-0'
                    >
                      <X size={15} className='text-slate-300' />
                    </button>
                  </div>

                  {/* FILTROS POR SECCIÓN */}
                  <div className='flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-2 mb-2 shortland:pb-1 shortland:mb-1.5 shrink-0'>
                    {[
                      { id: 'ALL', label: `Todas (${news.length})`, Icon: FmPressIcon, iconClass: 'text-amber-300' },
                      { id: 'PRIMICIA', label: 'Primicias', Icon: FmFlameIcon, iconClass: 'text-rose-400' },
                      { id: 'PREVIA', label: 'La Previa', Icon: FmBoltIcon, iconClass: 'text-cyan-300' },
                      { id: 'LO QUE PASÓ', label: 'Lo Que Pasó', Icon: FmMicIcon, iconClass: 'text-emerald-300' },
                      { id: 'EUROPA', label: `${isNationalCareer ? 'Panorama Mundial' : 'Europa y Ligas'} (${news.filter(n => n.section === 'EUROPA').length})`, Icon: FmGlobeIcon, iconClass: 'text-blue-300' },
                      { id: 'RESTO', label: isNationalCareer ? 'Concentración' : 'Vestuario y Mercado', Icon: FmLockerIcon, iconClass: 'text-amber-300' }
                    ].map((f) => {
                      const active = newsFilter === f.id;
                      const FilterIcon = f.Icon;
                      return (
                        <button
                          key={f.id}
                          type='button'
                          onClick={() => setNewsFilter(f.id as any)}
                          className={`px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-wider whitespace-nowrap border transition-all cursor-pointer shrink-0 inline-flex items-center gap-1.5 ${
                            active
                              ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-md'
                              : 'bg-black/40 text-slate-300 border-white/10 hover:border-amber-400/40'
                          }`}
                        >
                          <FilterIcon size={12} className={active ? 'text-slate-950' : f.iconClass} />
                          <span>{f.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* LISTA SCROLLEABLE */}
                  <div className='grid grid-cols-1 md:grid-cols-2 gap-2.5 overflow-y-auto overscroll-y-contain touch-pan-y flex-1 min-h-0 pr-1 custom-scrollbar'>
                    {filteredNews.length === 0 ? (
                      <div className='md:col-span-2 text-center py-8'>
                        <FmPressIcon size={26} className='text-slate-500 mx-auto mb-2' />
                        <p className='text-[11px] font-bold text-slate-400 uppercase italic'>
                          No hay noticias en esta sección todavía. ¡Simula o juega la próxima jornada!
                        </p>
                      </div>
                    ) : (
                      filteredNews.map((item) => {
                        const badgeClass =
                          item.section === 'PRIMICIA' ? 'bg-rose-500/25 text-rose-200 border-rose-500/45' :
                          item.section === 'PREVIA' ? 'bg-cyan-500/25 text-cyan-200 border-cyan-500/45' :
                          item.section === 'LO QUE PASÓ' ? 'bg-emerald-500/25 text-emerald-200 border-emerald-500/45' :
                          item.section === 'EUROPA' ? 'bg-blue-500/25 text-blue-200 border-blue-500/45' :
                          item.section === 'MERCADO' ? 'bg-purple-500/25 text-purple-200 border-purple-500/45' :
                          'bg-amber-500/25 text-amber-200 border-amber-500/45';
                        return (
                          <div
                            key={item.id}
                            className='bg-black/45 backdrop-blur-md rounded-sm p-2.5 border transition-all flex flex-col justify-between gap-1.5'
                            style={{ borderColor: item.team?.color1 || '#f59e0b', borderWidth: '1px', borderLeftWidth: '4px' }}
                          >
                            <div>
                              <div className='flex items-start justify-between gap-2 mb-1'>
                                <div className='flex items-center gap-1.5 flex-wrap'>
                                  <span className={`text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs border ${badgeClass}`}>
                                    {item.section}
                                  </span>
                                  <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-slate-800 text-slate-200 border border-white/10'>
                                    {item.tag}
                                  </span>
                                </div>
                                <div className='shrink-0'>
                                  <NewsIcon type={item.type} />
                                </div>
                              </div>
                              <h3 className='text-[11px] font-black italic text-white leading-snug mb-1'>
                                {item.title}
                              </h3>
                              <p className='text-[10px] font-semibold text-slate-300 leading-snug'>
                                {item.desc}
                              </p>
                            </div>

                            {item.dialogues && item.dialogues.length > 0 && (
                              <div className='space-y-1 pt-1 border-t border-white/10'>
                                {item.dialogues.map((d, dIdx) => (
                                  <div key={dIdx} className='bg-[#041109]/85 rounded-xs px-2 py-1 border-l-2 border-amber-400/70'>
                                    <p className='text-[8px] font-black uppercase text-amber-300 flex items-center flex-wrap gap-1'>
                                      <MessageCircle size={10} className='shrink-0' />
                                      <span className='leading-tight break-words'>{d.speaker}</span>
                                      <span className='text-slate-400 font-bold'>· {d.role}</span>
                                    </p>
                                    <p className='text-[9px] italic font-semibold text-slate-100 leading-snug mt-0.5'>
                                      {d.quote}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}

                            {item.team && (
                              <div className='flex items-center gap-1.5 pt-0.5'>
                                <div className='w-2.5 h-2.5 rounded-xs shrink-0' style={{ background: `linear-gradient(135deg, ${item.team.color1 || '#38bdf8'}, ${item.team.color2 || '#0284c7'})` }} />
                                <span className='text-[8.5px] font-black text-slate-400 uppercase tracking-wider leading-tight break-words'>{item.team.name}</span>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>

                  <button
                    type='button'
                    onClick={() => setShowCareerNewsModal(false)}
                    className='w-full mt-2.5 shortland:hidden shrink-0 bg-slate-800/90 hover:bg-slate-700 border border-white/15 text-slate-100 py-2.5 rounded-sm text-[10px] font-black uppercase italic tracking-widest active:scale-95 transition-all cursor-pointer'
                  >
                    Cerrar Prensa
                  </button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* MODAL DE LIGA TERMINADA */}
      <EndSeasonModal
        isOpen={showEndSeasonModal}
        onClose={() => setShowEndSeasonModal(false)}
        onGoToInbox={() => setTab('market')}
        onOpenReview={onOpenReview}
        onOpenUel={() => {
          setShowEndSeasonModal(false);
          if (onOpenUel) onOpenUel();
          setTab('main');
        }}
        onNewSeason={isGlobalSeasonOver ? (isNationalCareer && !contractSigned ? (onFinishWorldCup || onNewSeason) : onNewSeason) : undefined}
        onContinueWorldCup={isNationalCareer && onContinueWorldCup ? onContinueWorldCup : undefined}
        contractSigned={contractSigned}
        isClQualified={isClQualified}
        championsFinished={championsFinished}
        isUelQualified={isUelQualified && !!uelInfo?.alive}
        uelFinished={uelFinished || !!uelInfo?.eliminated}
        allLeaguesFinished={allLeaguesFinished}
        isGlobalSeasonOver={isGlobalSeasonOver}
        team={team}
        position={position}
        totalTeams={standings?.length || 20}
        objectivesMet={coreMet}
        objectivesTotal={coreObjectives.length}
        season={season}
        isChampion={isNationalCareer ? Boolean(wcInfo?.champion) : position === 1}
        isPromoted={!isNationalCareer && career.div === 2 && position <= 3}
        offersCount={career.offers?.length || 0}
        standings={isNationalCareer ? [] : standings}
        isDiv2={!isNationalCareer && career.div === 2}
        compName={comp?.name}
        isWorldCup={isNationalCareer}
        wcPhaseLabel={wcInfo?.phaseLabel}
        wcStats={wcModalStats}
        isEliminatedEarly={isWcEliminatedEarly}
        ui={ui}
      />

      {/* CONFIRMACIÓN DE FIRMA DESDE BUZÓN */}
      <AnimatePresence>
        {pendingSigningOffer && (
          <ConfirmSignModal
            title='¿Firmar nuevo contrato?'
            teamName={pendingSigningOffer.teamName}
            detail={`${pendingSigningOffer.compName} · ${pendingSigningOffer.compId === 'C2' ? 'Selección Nacional' : `${pendingSigningOffer.div === 2 ? '2ª' : '1ª'} División`} · Tier ${pendingSigningOffer.tier}`}
            contractObjectives={pendingSigningOffer.contractObjectives || []}
            note={(() => {
              const bonus = signingRepBonus({ fromTier: career.tier || 1, toTier: pendingSigningOffer.tier || 1 });
              const baseNote = `Firmarás ${CONTRACT_SEASONS} temporadas y dejarás ${team?.name}. Tu reputación viaja contigo; los PE del club actual no.`;
              return bonus > 0 ? `${baseNote} Plus por dar el salto: +${bonus} de reputación.` : baseNote;
            })()}
            onCancel={() => setPendingSigningOffer(null)}
            onConfirm={() => {
              const o = pendingSigningOffer;
              setPendingSigningOffer(null);
              onAcceptOffer && onAcceptOffer(o);
            }}
          />
        )}
      </AnimatePresence>

      {/* MODAL DE ALERTA EMERGENTE DE RESOLUCIÓN DE CANDIDATURA */}
      <ApplicationResolutionModal
        isOpen={!!career.pendingAppResolutionModal}
        resolution={career.pendingAppResolutionModal}
        career={career}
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
          <div className='fixed inset-0 z-[80] bg-black/85 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4'>
            <motion.div
              initial={{ scale: 0.94, y: 12, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              role='dialog'
              aria-modal='true'
              aria-label='Candidatura Registrada'
              className='w-full max-w-sm land:max-w-md max-h-[95dvh] bg-[#06180d] rounded-md border border-cyan-400/45 p-3.5 sm:p-4 shadow-2xl space-y-2.5 overflow-hidden'
            >
              <div className='flex items-center gap-2.5 pb-2 border-b border-white/10'>
                <div className='w-9 h-9 rounded-sm bg-sky-500/20 text-sky-300 border border-sky-500/35 flex items-center justify-center shrink-0'>
                  <FmBriefcaseIcon size={18} className='text-sky-300' />
                </div>
                <div className='min-w-0 text-left'>
                  <span className='px-1.5 py-0.5 rounded-xs bg-sky-500/20 text-sky-300 border border-sky-500/35 text-[8px] font-black uppercase tracking-wider'>
                    Candidatura Registrada
                  </span>
                  <h3 className='text-sm sm:text-base font-black uppercase italic text-white leading-tight break-words mt-0.5'>
                    {submissionModal.teamName}
                  </h3>
                  <p className='text-[8.5px] font-bold text-slate-300 uppercase leading-tight break-words'>
                    {submissionModal.compName} · Tier {submissionModal.tier}
                  </p>
                </div>
              </div>

              <div className='bg-black/45 rounded-sm p-2.5 border border-white/10 space-y-1.5 text-left'>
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
                className='w-full bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white py-2.5 rounded-sm text-[10px] font-black uppercase italic tracking-widest active:scale-95 transition-all shadow-lg cursor-pointer'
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
    </div>
  );
};

/* ========================== BALANCE DE TEMPORADA ========================== */
export const CareerSeasonReviewModal = ({
  review,
  onAcceptOffer,
  onRenew,
  onStay,
  onDeclineFired,
  pendingNewSeason = false,
  onProceedNewSeason,
  onFinishWorldCup,
  onContinueWorldCup,
  standings = [],
  wcTeam = null,
  teamId = null,
  isDiv2 = false,
  compName = '',
  ui
}: {
  review: any;
  onAcceptOffer: any;
  onRenew: any;
  onStay: any;
  onDeclineFired?: () => void;
  pendingNewSeason?: boolean;
  onProceedNewSeason?: () => void;
  onFinishWorldCup?: () => void;
  onContinueWorldCup?: () => void;
  standings?: any[];
  wcTeam?: any;
  teamId?: any;
  isDiv2?: boolean;
  compName?: string;
  ui: any;
}) => {
  const { Shield } = ui || {};
  const [pendingOffer, setPendingOffer] = useState(null);
  const [confirmRenew, setConfirmRenew] = useState(false);
  const [reviewTab, setReviewTab] = useState<'summary' | 'table'>('summary');
  useBackHandler(!!pendingOffer, () => setPendingOffer(null));
  useBackHandler(confirmRenew, () => setConfirmRenew(false));
  const lastSoundKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!review) {
      lastSoundKeyRef.current = null;
      return;
    }
    const key = `${review.season}:${review.teamName}:${review.position}:${review.fired ? 'fired' : 'ok'}`;
    if (lastSoundKeyRef.current !== key) {
      lastSoundKeyRef.current = key;
      playBoardNotification();
    }
  }, [review]);

  if (!review) return null;

  const isWc = Boolean(review.isWorldCup);
  const isWcChampion = isWc && review.position === 1;
  const isWcRunnerUp = isWc && review.position === 2;
  const wcPhaseText = wcPhaseLabel(review.wcPhaseReached || 'groups');
  const wcBadgeText = review.wcResult || (
    isWcChampion
      ? '🏆 Campeón de la Copa del Mundo'
      : isWcRunnerUp
        ? '🥈 Subcampeón del Mundo'
        : `Mundial · ${wcPhaseText}`
  );

  const hasStandings = Array.isArray(standings) && standings.length > 0;
  const myTeamRow = hasStandings
    ? standings.find(t => (teamId != null && t?.id === teamId) || (review.teamName && t?.name === review.teamName))
    : null;
  const myTeamStats = myTeamRow ? computeClubTableStats(myTeamRow) : null;
  const wcStats = isWc
    ? (review.wcStats || (wcTeam ? computeClubTableStats(wcTeam) : null))
    : null;
  const displayStats = myTeamStats || wcStats;
  const legendItems = hasStandings ? getLeagueZoneLegend(standings.length, isDiv2) : [];

  const marketTitle = review.fired
    ? '🛟 Banquillos de Rescate Disponibles'
    : review.contractEnd
      ? 'Fin de contrato: renovar o cambiar de aires'
      : 'Mercado de entrenadores';

  return (
    <div className='fixed inset-0 z-50 bg-[#030c06]/88 backdrop-blur-md flex items-center justify-center p-1.5 sm:p-3 shortland:p-1'>
      <motion.div
        initial={{ scale: 0.94, y: 12 }}
        animate={{ scale: 1, y: 0 }}
        role='dialog'
        aria-modal='true'
        aria-label={`Balance de temporada ${review.season}`}
        className={`w-full ${reviewTab === 'table' ? 'max-w-3xl' : 'max-w-2xl'} ${
          isWc
            ? 'bg-gradient-to-b from-[#061c24]/98 via-[#051820]/98 to-[#041118]/98 border-cyan-400/45 shadow-[0_0_45px_rgba(34,211,238,0.16)]'
            : 'bg-[#06180d]/98 border-amber-500/40 shadow-2xl'
        } rounded-md border max-h-[95dvh] shortland:max-h-[97dvh] flex flex-col overflow-hidden transition-[max-width] duration-150`}
      >
        {/* CABECERA FIJA */}
        <div className={`shrink-0 px-3 py-2 shortland:py-1.5 flex items-center justify-between gap-2 ${
          isWc
            ? 'bg-gradient-to-r from-[#072633] via-[#092b38] to-[#0b2630] border-b border-cyan-400/30'
            : 'bg-[#0b2817] border-b border-emerald-400/20'
        }`}>
          <div className='flex items-center gap-2 min-w-0'>
            {isWc && (
              <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-sm flex items-center justify-center shrink-0 border ${
                isWcChampion
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                  : 'bg-cyan-500/20 border-cyan-400/40 text-cyan-300'
              }`}>
                {isWcChampion ? <Trophy size={15} /> : <Globe size={15} />}
              </div>
            )}
            <div className='min-w-0'>
              <p className={`text-[8.5px] font-black uppercase tracking-widest leading-tight break-words ${isWc ? (isWcChampion ? 'text-amber-300' : 'text-cyan-300') : 'text-amber-400'}`}>
                {isWc
                  ? `Copa del Mundo · Temporada ${review.season}`
                  : `Balance Temporada ${review.season}${(compName || review.compName) ? ` · ${compName || review.compName}` : ''}`}
              </p>
              <h3 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words mt-0.5'>
                {isWc
                  ? `${review.teamName} — ${isWcChampion ? 'Campeón del Mundo' : isWcRunnerUp ? 'Subcampeón del Mundo' : wcPhaseText}`
                  : `${review.teamName} — ${review.position}º`}
              </h3>
              <p className='text-[8.5px] font-bold uppercase text-slate-300 leading-tight break-words shortland:hidden'>
                {isWc
                  ? `${review.performance} · ${review.wcEndedEarly ? 'Eliminación en Copa del Mundo' : 'Copa del Mundo'}`
                  : `${review.performance} · esperado ${review.expected}º`}
              </p>
            </div>
          </div>
          <div className='flex items-center gap-1.5 shrink-0'>
            {hasStandings && (
              <div
                role='tablist'
                aria-label='Vistas de balance'
                className='flex bg-[#041109] p-0.5 rounded-sm border border-emerald-400/25'
              >
                <button
                  type='button'
                  role='tab'
                  aria-selected={reviewTab === 'summary'}
                  onClick={() => setReviewTab('summary')}
                  className={`px-2 py-1 text-[9px] font-black uppercase italic rounded-xs transition-all cursor-pointer ${
                    reviewTab === 'summary' ? 'bg-amber-400 text-[#041109]' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Balance
                </button>
                <button
                  type='button'
                  role='tab'
                  aria-selected={reviewTab === 'table'}
                  onClick={() => setReviewTab('table')}
                  className={`px-2 py-1 text-[9px] font-black uppercase italic rounded-xs transition-all cursor-pointer ${
                    reviewTab === 'table' ? 'bg-amber-400 text-[#041109]' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Clasificación
                </button>
              </div>
            )}

            <button
              type='button'
              data-sfx='back'
              onClick={review.fired ? (onDeclineFired || onStay) : onStay}
              className='hidden sm:flex px-2 py-1 rounded-sm bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white active:scale-95 transition-all border border-white/10 items-center gap-1 text-[9px] font-black uppercase tracking-wider cursor-pointer'
              title={review.fired ? 'Salir sin aceptar ofertas y archivar carrera' : 'Volver a la vista del club sin perder nada'}
            >
              <ChevronLeft size={13} /> {review.fired ? 'Salir y Archivar' : 'Atrás'}
            </button>
            <button
              type='button'
              onClick={review.fired ? (onDeclineFired || onStay) : onStay}
              aria-label={review.fired ? 'Salir sin aceptar y archivar carrera' : 'Cerrar balance'}
              className='p-1.5 shortland:p-1 rounded-sm bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-200 active:scale-95 transition-all border border-white/10 cursor-pointer'
              title={review.fired ? 'Salir sin aceptar ofertas y archivar carrera' : 'Cerrar balance'}
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* CUERPO SCROLLEABLE */}
        <div className='flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar p-2.5 sm:p-3.5 shortland:p-2 space-y-2.5'>
          {reviewTab === 'summary' ? (
            <>
              <div className={`grid gap-2 ${displayStats && displayStats.played > 0 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2'}`}>
                <Stat label='Reputación' value={review.repAfter} hint={`${review.repDelta > 0 ? '+' : ''}${review.repDelta}`} accent='amber' />
                <Stat
                  label='PE ganados'
                  value={`+${review.peGain}`}
                  hint={review.peRoom === 0 ? 'Sin margen' : review.peGain === 0 ? 'Al máximo' : (isWc ? 'De selección' : 'Del club')}
                />
                {displayStats && displayStats.played > 0 && (
                  isWc ? (
                    <div
                      data-testid='wc-review-stats-card'
                      className='col-span-2 sm:col-span-1 bg-[#041820]/90 rounded-md px-2.5 py-1.5 border border-cyan-400/35 flex items-center justify-between gap-2 tabular-nums'
                    >
                      <div>
                        <p className='text-[8px] font-black uppercase tracking-wider text-cyan-300 flex items-center gap-1'>
                          <Globe size={9} /> Mundial
                        </p>
                        <p className='text-[11px] font-black text-white'>{displayStats.played} PJ</p>
                      </div>
                      <div className='text-right'>
                        <p className='text-[9.5px] font-bold text-cyan-100'>{displayStats.won}V-{displayStats.drawn}E-{displayStats.lost}D</p>
                        <p className='text-[8.5px] font-bold text-slate-300'>Goles {displayStats.gf}:{displayStats.ga} ({displayStats.gdText})</p>
                      </div>
                    </div>
                  ) : (
                    <div className='col-span-2 sm:col-span-1 bg-[#041109]/85 rounded-md px-2.5 py-1.5 border border-emerald-400/20 flex items-center justify-between gap-2 tabular-nums'>
                      <div>
                        <p className='text-[8px] font-black uppercase tracking-wider text-emerald-400'>Liga</p>
                        <p className='text-[11px] font-black text-white'>{displayStats.pts} PTS</p>
                      </div>
                      <div className='text-right'>
                        <p className='text-[9.5px] font-bold text-slate-200'>{displayStats.won}V-{displayStats.drawn}E-{displayStats.lost}D</p>
                        <p className='text-[8.5px] font-bold text-slate-400'>{displayStats.gf}:{displayStats.ga} ({displayStats.gdText})</p>
                      </div>
                    </div>
                  )
                )}
              </div>

              <div className={`rounded-sm px-3 py-2 border space-y-1.5 ${
                isWc
                  ? 'bg-[#041820]/90 border-cyan-400/30'
                  : 'bg-[#05140b] border-emerald-400/20'
              }`}>
                <p className={`text-[8.5px] font-black uppercase tracking-widest ${isWc ? 'text-cyan-300' : 'text-slate-400'}`}>
                  Veredicto
                </p>
                <p className='text-[10.5px] font-bold text-white leading-snug'>{review.note}</p>
                <div className='flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-0.5'>
                  {typeof review.objectivesMet === 'number' && (
                    <p className={`text-[9.5px] font-black uppercase italic ${review.objectivesMet === 0 ? 'text-red-400' : review.objectivesMet === review.objectivesTotal ? 'text-emerald-400' : 'text-amber-300'}`}>
                      Objetivos: {review.objectivesMet}/{review.objectivesTotal}
                    </p>
                  )}
                  {isWc ? (
                    <span
                      data-testid='wc-review-phase-badge'
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-xs border text-[9px] font-black uppercase italic ${
                        isWcChampion || isWcRunnerUp
                          ? 'bg-amber-500/15 text-amber-200 border-amber-400/40'
                          : 'bg-cyan-500/15 text-cyan-200 border-cyan-400/35'
                      }`}
                    >
                      {isWcChampion ? <Trophy size={10} /> : <Globe size={10} />}
                      <span>{wcBadgeText}</span>
                    </span>
                  ) : (
                    review.clResult && <p className='text-[9.5px] font-black uppercase italic text-blue-300'>{review.clResult}</p>
                  )}
                  {review.clQualified && <p className='text-[9.5px] font-black uppercase italic text-blue-400'>Clasificado Champions</p>}
                  {review.uelQualified && !review.clQualified && <p className='text-[9.5px] font-black uppercase italic text-amber-400'>Clasificado Europa League</p>}
                  {review.promote && (
                    <p className='text-[9.5px] font-black uppercase italic text-emerald-400 inline-flex items-center gap-1'>
                      <FmPromotionArrowIcon size={11} className='text-emerald-400' />
                      <span>Ascenso a Tier {review.newTier}</span>
                    </p>
                  )}
                </div>
                {review.fired && (
                  <p className='text-[9.5px] font-black uppercase italic text-red-400 flex items-center gap-1 pt-0.5'>
                    <AlertTriangle size={12} /> Has sido despedido — Clubes de rescate disponibles
                  </p>
                )}
                {review.unemployed && <p className='text-[9.5px] font-black uppercase italic text-red-300'>Ningún club te ofrece banquillo.</p>}
                {!review.fired && isWc && (
                  <p className='text-[9.5px] font-black uppercase italic text-cyan-300 flex items-center gap-1'>
                    <Globe size={12} /> {review.wcEndedEarly ? 'Participación en Copa del Mundo concluida' : 'Copa del Mundo concluida'} — Continúa con tu selección, firma por un club o finaliza para elegir equipo
                  </p>
                )}
                {!review.fired && !isWc && review.contractEnd && (
                  <p className='text-[9.5px] font-black uppercase italic text-amber-300 flex items-center gap-1'>
                    <FileSignature size={12} /> Contrato cumplido ({CONTRACT_SEASONS} temporadas)
                  </p>
                )}
              </div>

              {review.offers?.length > 0 && (
                <div>
                  <div className='flex items-center justify-between mb-1.5'>
                    <p className='text-[8.5px] font-black uppercase tracking-widest text-amber-400'>{marketTitle}</p>
                    {review.fired && (
                      <span className='text-[8px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-xs border border-emerald-500/20'>
                        {review.offers.length} proyectos
                      </span>
                    )}
                  </div>
                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5'>
                    {review.offers.map((o, oIdx) => (
                      <button
                        key={o.id ? `renew-${o.id}-${oIdx}` : `renew-${oIdx}`}
                        type='button'
                        onClick={() => setPendingOffer(o)}
                        className='w-full flex items-center gap-2.5 bg-[#05140b] hover:bg-amber-600/20 rounded-sm p-2 border border-emerald-400/20 text-left active:scale-95 transition-all cursor-pointer'
                      >
                        <Shield color1={o.color1} color2={o.color2} initial={o.teamName} size='sm' isFlag={o.isFlag} />
                        <div className='flex-grow min-w-0'>
                          <div className='flex items-center gap-1 flex-wrap'>
                            <p className='text-[10px] font-black uppercase italic text-white leading-tight break-words'>{o.teamName}</p>
                            {o.isRescue && (
                              <span className='text-[7px] font-black uppercase px-1 rounded-xs bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0'>
                                Rescate
                              </span>
                            )}
                          </div>
                          <p className='text-[8px] font-bold uppercase text-slate-300 leading-tight break-words'>
                            {o.compName} · {o.compId === 'C2' ? 'Selección' : (o.div === 2 ? '2ª' : '1ª')} · T{o.tier}
                          </p>
                        </div>
                        <Check size={13} className='text-emerald-400 shrink-0' />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className='space-y-2'>
              <div className='flex items-center justify-between gap-2'>
                <p className='text-[10.5px] font-black uppercase italic text-emerald-300'>
                  Clasificación Final · {isDiv2 ? '2ª División' : '1ª División'}
                </p>
                <span className='text-[9px] font-bold text-slate-400 tabular-nums'>
                  {standings.length} clubes
                </span>
              </div>

              <div className='bg-[#05140b] rounded-md border border-emerald-400/25 overflow-x-auto overscroll-x-contain custom-scrollbar'>
                <table className='w-full text-left border-collapse min-w-[490px]'>
                  <thead>
                    <tr className='bg-[#092214] border-b border-emerald-400/20 text-[9px] font-black uppercase tracking-wider text-slate-300'>
                      <th className='sticky left-0 z-30 bg-[#092214] px-1.5 py-1.5 text-center w-[32px] min-w-[32px]'>#</th>
                      <th className='sticky left-[32px] z-30 bg-[#092214] px-2 py-1.5 min-w-[178px] sm:min-w-[205px] border-r border-emerald-400/15'>Club</th>
                      <th className='px-1.5 py-1.5 text-center w-[30px]'>PJ</th>
                      <th className='px-1.5 py-1.5 text-center w-[28px] text-emerald-300'>G</th>
                      <th className='px-1.5 py-1.5 text-center w-[28px]'>E</th>
                      <th className='px-1.5 py-1.5 text-center w-[28px] text-rose-300'>P</th>
                      <th className='px-1.5 py-1.5 text-center w-[36px] text-amber-300'>PTS</th>
                      <th className='px-1.5 py-1.5 text-center w-[34px]'>DG</th>
                      <th className='px-1.5 py-1.5 text-center w-[32px]'>GF</th>
                      <th className='px-1.5 py-1.5 text-center w-[32px]'>GC</th>
                    </tr>
                  </thead>
                  <tbody className='divide-y divide-white/[0.06]'>
                    {standings.map((row: any, idx: number) => {
                      const rank = idx + 1;
                      const isUser = (teamId != null && row?.id === teamId) || (review.teamName && row?.name === review.teamName);
                      const zoneMeta = getLeagueZoneMeta(rank, standings.length, isDiv2);
                      const stats = computeClubTableStats(row);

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
                        <tr key={row?.id || idx} className={rowBg}>
                          <td className={`sticky left-0 z-20 ${stickyBg} px-1 py-1.5 text-center w-[32px] min-w-[32px]`}>
                            <div className='flex items-center justify-center gap-1'>
                              <span className={`w-[2.5px] h-3.5 rounded-xs shrink-0 ${zoneMeta.markerClass}`} />
                              <span className={`text-[9.5px] font-black tabular-nums ${zoneMeta.rankClass}`}>
                                {rank}
                              </span>
                            </div>
                          </td>
                          <td className={`sticky left-[32px] z-20 ${stickyBg} px-2 py-1.5 min-w-[178px] sm:min-w-[205px] border-r border-white/10`}>
                            <div className='flex items-center gap-1.5 min-w-0'>
                              {Shield && <Shield color1={row?.color1} color2={row?.color2} initial={row?.name} size='xs' isFlag={row?.isFlag} />}
                              <span className={`text-[10px] font-black uppercase italic whitespace-nowrap leading-tight ${
                                isUser ? 'text-amber-300' : rank === 1 ? 'text-yellow-200' : 'text-white'
                              }`}>
                                {row?.name}
                              </span>
                              {rank === 1 && <Trophy size={9} className='text-amber-400 shrink-0' />}
                              {isUser && <span className='text-[7px] font-black uppercase text-sky-300 shrink-0'>TÚ</span>}
                            </div>
                          </td>
                          <td className='px-1.5 py-1.5 text-center text-[10px] font-bold text-slate-200 tabular-nums'>{stats.played}</td>
                          <td className='px-1.5 py-1.5 text-center text-[10px] font-bold text-emerald-300 tabular-nums'>{stats.won}</td>
                          <td className='px-1.5 py-1.5 text-center text-[10px] font-bold text-slate-300 tabular-nums'>{stats.drawn}</td>
                          <td className='px-1.5 py-1.5 text-center text-[10px] font-bold text-rose-300 tabular-nums'>{stats.lost}</td>
                          <td className='px-1.5 py-1.5 text-center text-[10.5px] font-black text-amber-300 tabular-nums'>{stats.pts}</td>
                          <td className={`px-1.5 py-1.5 text-center text-[10px] font-bold tabular-nums ${
                            stats.gd > 0 ? 'text-emerald-300' : stats.gd < 0 ? 'text-rose-300' : 'text-slate-400'
                          }`}>
                            {stats.gdText}
                          </td>
                          <td className='px-1.5 py-1.5 text-center text-[10px] font-semibold text-slate-300 tabular-nums'>{stats.gf}</td>
                          <td className='px-1.5 py-1.5 text-center text-[10px] font-semibold text-slate-400 tabular-nums'>{stats.ga}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className='flex flex-wrap items-center gap-x-3 gap-y-1 text-[9px] font-semibold text-slate-300'>
                {legendItems.map(item => (
                  <div key={item.zone} className='flex items-center gap-1.5'>
                    <span className={`w-2 h-2 rounded-xs shrink-0 ${item.dotClass}`} />
                    <span className='font-bold text-white tabular-nums'>{item.range}</span>
                    <span className='text-slate-400'>{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* FOOTER FIJO SIEMPRE VISIBLE SIN SCROLL */}
        <div className={`shrink-0 px-3 py-2 shortland:py-1.5 border-t ${isWc ? 'bg-[#041218] border-cyan-400/25' : 'bg-[#041109] border-emerald-400/20'}`}>
          <div className={`grid gap-1.5 ${
            review.fired && !(pendingNewSeason && onProceedNewSeason)
              ? 'grid-cols-1'
              : 'grid-cols-1 sm:grid-cols-2 shortland:grid-cols-2'
          }`}>
            {!review.fired && !review.isWorldCup && review.contractEnd && (
              <button
                type='button'
                onClick={() => setConfirmRenew(true)}
                className='w-full cn-primary-cta py-2 px-3 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer'
              >
                Renovar {CONTRACT_SEASONS} Temp. en {review.teamName}
              </button>
            )}
            {pendingNewSeason && !review.fired && !review.isWorldCup && onProceedNewSeason && (
              <button
                type='button'
                onClick={onProceedNewSeason}
                className='w-full bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 py-2 px-3 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
              >
                <RotateCcw size={13} /> {review.contractEnd ? `Decidir luego · Temp. ${review.season + 1}` : `Iniciar Temporada ${review.season + 1}`}
              </button>
            )}
            {review.fired ? (
              <>
                {pendingNewSeason && onProceedNewSeason && (
                  <button
                    type='button'
                    onClick={onProceedNewSeason}
                    className='w-full bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 py-2 px-3 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                  >
                    <RotateCcw size={13} /> Archivar e Iniciar Temp. {review.season + 1}
                  </button>
                )}
                <button
                  type='button'
                  onClick={onDeclineFired || onStay}
                  className='w-full bg-rose-950/75 hover:bg-rose-900/80 text-rose-100 py-2 px-3 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 border border-rose-500/45 cursor-pointer'
                >
                  <Trash2 size={13} className='text-rose-300' />
                  <span>{pendingNewSeason ? 'No aceptar · Archivar y Salir' : 'No aceptar ofertas · Archivar Carrera y Salir'}</span>
                </button>
              </>
            ) : review.isWorldCup ? (
              <>
                {onContinueWorldCup ? (
                  <button
                    type='button'
                    onClick={onContinueWorldCup}
                    className='w-full sm:col-span-2 shortland:col-span-2 cn-primary-cta py-2 px-3 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                  >
                    <Globe size={13} /> Continuar en {review.teamName} · Próximo Mundial
                  </button>
                ) : (
                  <div className='w-full sm:col-span-2 shortland:col-span-2 px-2.5 py-1.5 rounded-sm bg-cyan-950/50 border border-cyan-400/30 text-cyan-200 text-[9px] font-bold text-center'>
                    El Mundial se disputa cada 4 temporadas · Próxima edición: Temp. {getNextWorldCupSeason((review.season || 1) + 1)}
                  </div>
                )}
                <button
                  type='button'
                  onClick={onFinishWorldCup || onProceedNewSeason || onStay}
                  className={`w-full ${
                    onContinueWorldCup
                      ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-400/35'
                      : 'bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950'
                  } py-2 px-3 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer`}
                >
                  <RotateCcw size={13} /> Finalizar Mundial · Elegir Equipo
                </button>
                <button
                  type='button'
                  data-sfx='back'
                  onClick={onStay}
                  className='w-full bg-black/50 hover:bg-black/70 text-slate-300 hover:text-white border border-white/10 py-2 px-3 rounded-sm text-[9px] font-black uppercase tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
                >
                  <ChevronLeft size={12} /> Volver / Ver Buzón
                </button>
              </>
            ) : (
              <>
                {!pendingNewSeason && (
                  <button
                    type='button'
                    onClick={onStay}
                    className='w-full bg-slate-800 hover:bg-slate-700 text-white py-2 px-3 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all border border-white/10 cursor-pointer'
                  >
                    {review.contractEnd ? 'Decidir más tarde' : 'Continuar en el club'}
                  </button>
                )}
                <button
                  type='button'
                  data-sfx='back'
                  onClick={onStay}
                  className='w-full bg-black/50 hover:bg-black/70 text-slate-300 hover:text-white border border-white/10 py-2 px-3 rounded-sm text-[9px] font-black uppercase tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
                >
                  <ChevronLeft size={12} /> Volver al club
                </button>
              </>
            )}
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {pendingOffer && (
          <ConfirmSignModal
            title='¿Estás seguro?'
            teamName={pendingOffer.teamName}
            detail={`${pendingOffer.compName} · ${pendingOffer.compId === 'C2' ? 'Selección Nacional' : `${pendingOffer.div === 2 ? '2ª' : '1ª'} División`} · Tier ${pendingOffer.tier}`}
            contractObjectives={pendingOffer.contractObjectives || []}
            note={(() => {
              const bonus = signingRepBonus({ fromTier: review.currentTier || 1, toTier: pendingOffer.tier || 1 });
              const base = `Firmarás ${CONTRACT_SEASONS} temporadas y dejarás ${review.teamName}. Tu reputación viaja contigo; los PE del club actual no.`;
              return bonus > 0 ? `${base} Plus por dar el salto: +${bonus} de reputación.` : base;
            })()}
            onCancel={() => setPendingOffer(null)}
            onConfirm={() => { const o = pendingOffer; setPendingOffer(null); onAcceptOffer(o); }}
          />
        )}
        {confirmRenew && (
          <ConfirmSignModal
            title='¿Renovar contrato?'
            teamName={review.teamName}
            detail={`Nuevo contrato de ${CONTRACT_SEASONS} temporadas`}
            onCancel={() => setConfirmRenew(false)}
            onConfirm={() => { setConfirmRenew(false); onRenew && onRenew(); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

/* ============================ PARTIDO DE CARRERA ============================ */
export const CareerMatchView = ({
  matchState,
  rolling,
  onRoll,
  onMoraleReroll = null,
  onSkipMoraleReroll = null,
  onFinish,
  onBack,
  ui
}) => {
  const { Shield, DieIcon, PenaltyDots } = ui || {};
  if (!matchState) return null;

  const isChampions = matchState.isChampions || matchState.careerChampionsMatch;
  const isEuropaLeague = matchState.isEuropaLeague || matchState.careerUelMatch;
  const isWorldCup = matchState.isWorldCup || matchState.careerWcMatch;
  const pendingMoraleReroll = matchState.pendingMoraleReroll || null;

  return (
    <div className='h-full min-h-0 flex flex-col px-2 sm:px-4 py-1.5 shortland:py-1 gap-1.5 shortland:gap-1 overflow-hidden'>
      <div className='flex justify-between items-center shrink-0'>
        {onBack ? (
          <button
            type='button'
            data-sfx='back'
            onClick={onBack}
            aria-label='Atrás'
            className='min-h-[32px] px-2.5 py-1 bg-[#082012]/90 hover:bg-[#0e311d] backdrop-blur-md border border-emerald-400/25 rounded-md text-slate-100 active:scale-95 transition-all flex items-center gap-1 text-[10px] font-black uppercase italic tracking-wider cursor-pointer'
          >
            <ChevronLeft size={14} />
            <span>Atrás</span>
          </button>
        ) : (
          <div className='w-14' />
        )}
        <div className='flex items-center gap-2 min-w-0'>
          <div className={`px-2 py-0.5 backdrop-blur-md rounded-sm text-[9px] font-black uppercase italic shadow-sm shrink-0 inline-flex items-center gap-1 ${
            isChampions
              ? 'bg-blue-900/70 text-white border border-blue-400/35'
              : isEuropaLeague
                ? 'bg-amber-900/70 text-amber-100 border border-amber-400/35'
                : isWorldCup
                  ? 'bg-cyan-900/70 text-cyan-100 border border-cyan-400/35'
                  : 'bg-red-900/70 text-white border border-red-500/35'
          }`}>
            {isChampions ? (
              <>
                <FmTrophyLaurelIcon size={12} className='text-blue-200' />
                <span>UEFA Champions League</span>
              </>
            ) : isEuropaLeague ? (
              <>
                <FmFlameIcon size={12} className='text-amber-300' />
                <span>UEFA Europa League</span>
              </>
            ) : isWorldCup ? (
              <>
                <FmGlobeIcon size={12} className='text-cyan-200' />
                <span>Copa del Mundo</span>
              </>
            ) : (
              'En Directo'
            )}
          </div>
          {matchState.careerMoraleRerollAvailable && (
            <span
              data-testid='match-morale-reroll-badge'
              className={`px-2 py-0.5 rounded-sm text-[8px] font-black uppercase tracking-wider border shrink-0 hidden sm:inline-flex items-center gap-1 ${
                matchState.careerMoraleRerollUsed
                  ? 'bg-slate-800/80 text-slate-400 border-white/10'
                  : 'bg-amber-500/20 text-amber-200 border-amber-400/45'
              }`}
            >
              <FmFlameIcon size={11} className={matchState.careerMoraleRerollUsed ? 'text-slate-500' : 'text-amber-300'} />
              {matchState.careerMoraleRerollUsed ? 'Último Aliento usado' : 'Último Aliento (1x)'}
            </span>
          )}
          <span className='text-[9.5px] font-black uppercase italic text-slate-300 tracking-wider hidden sm:inline leading-tight break-words'>
            {isChampions
              ? `${matchState.championsPhase ? clPhaseLabel(matchState.championsPhase) : 'Noche Europea'}${
                  matchState.isVuelta ? ' · Vuelta' : matchState.championsPhase === 'Final' ? ' · Final' : ' · Ida'
                }`
              : isEuropaLeague
                ? `${matchState.uelPhase ? uelPhaseLabel(matchState.uelPhase) : 'Europa League'}${
                    matchState.isVuelta ? ' · Vuelta' : matchState.uelPhase === 'Final' ? ' · Final' : ' · Ida'
                  }`
                : isWorldCup
                  ? wcPhaseLabel(matchState.wcPhase || 'groups')
                  : 'Jornada de Liga'}
          </span>
        </div>
        <MusicTriggerButton compact />
      </div>

      {/* MARCADOR COMPACTO HORIZONTAL */}
      <div className={`backdrop-blur-md rounded-lg px-3 sm:px-4 py-1.5 shortland:py-1 shortland:px-2 border relative shadow-xl shrink-0 ${
        isChampions
          ? 'bg-gradient-to-br from-blue-950/70 via-slate-900/75 to-indigo-950/70 border-blue-500/40 shadow-blue-500/10'
          : isEuropaLeague
            ? 'bg-gradient-to-br from-amber-950/70 via-slate-900/75 to-orange-950/70 border-amber-500/40 shadow-amber-500/10'
            : isWorldCup
              ? 'bg-gradient-to-br from-cyan-950/70 via-slate-900/75 to-emerald-950/70 border-cyan-500/40 shadow-cyan-500/10'
              : 'cn-stadium-panel border-sky-400/20'
      }`}>
        <div className='flex items-center'>
          <div className='flex-1 flex items-center justify-end gap-2 text-right min-w-0'>
            <div className='min-w-0'>
              {matchState.phase === 'penalties' && PenaltyDots && <div className='flex justify-end mb-0.5'><PenaltyDots history={matchState.penalties?.historyH} /></div>}
              <p className='text-xs sm:text-sm font-black uppercase italic leading-tight break-words text-white drop-shadow-md'>{matchState.home?.name}</p>
              <p className='text-[8.5px] font-bold text-slate-300 bg-black/45 inline-block px-1.5 rounded-sm mt-0.5 tabular-nums'>{(matchState.home?.att ?? 3) + '/' + (matchState.home?.opp ?? 3) + '/' + (matchState.home?.def ?? 3)}</p>
            </div>
            <Shield color1={matchState.home?.color1} color2={matchState.home?.color2} initial={matchState.home?.name} size='sm' isFlag={matchState.home?.isFlag} />
          </div>

          <div className='px-2.5 sm:px-5 flex flex-col items-center shrink-0 min-w-[96px] sm:min-w-[120px]'>
            {matchState.aggregate && (
              <div className='mb-0.5 bg-gradient-to-r from-blue-600/60 via-indigo-600/70 to-blue-600/60 border border-blue-400/50 px-2 py-0.5 rounded-sm flex items-center gap-1 shadow-lg'>
                <span className='text-[8px] font-black uppercase italic text-amber-300 tracking-wider whitespace-nowrap'>
                  Global: {matchState.aggregate.sh + matchState.scoreH}-{matchState.aggregate.sa + matchState.scoreA}
                </span>
              </div>
            )}
            <div className='text-2xl sm:text-3xl shortland:text-xl font-black italic tracking-tighter flex gap-2 tabular-nums drop-shadow-[0_0_15px_rgba(0,0,0,0.8)] text-white leading-none'>
              <span>{matchState.scoreH}</span>
              <span className='text-slate-400'>-</span>
              <span>{matchState.scoreA}</span>
            </div>
            {!matchState.finished && (
              <div className='text-[8.5px] font-black text-sky-300 uppercase italic mt-0.5 bg-black/45 px-2 py-0.5 rounded-sm backdrop-blur-sm tabular-nums whitespace-nowrap'>
                {matchState.oppH} vs {matchState.oppA} tiros
              </div>
            )}
          </div>

          <div className='flex-1 flex items-center justify-start gap-2 text-left min-w-0'>
            <Shield color1={matchState.away?.color1} color2={matchState.away?.color2} initial={matchState.away?.name} size='sm' isFlag={matchState.away?.isFlag} />
            <div className='min-w-0'>
              {matchState.phase === 'penalties' && PenaltyDots && <div className='flex justify-start mb-0.5'><PenaltyDots history={matchState.penalties?.historyA} /></div>}
              <p className='text-xs sm:text-sm font-black uppercase italic leading-tight break-words text-white drop-shadow-md'>{matchState.away?.name}</p>
              <p className='text-[8.5px] font-bold text-slate-300 bg-black/45 inline-block px-1.5 rounded-sm mt-0.5 tabular-nums'>{(matchState.away?.att ?? 3) + '/' + (matchState.away?.opp ?? 3) + '/' + (matchState.away?.def ?? 3)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* COCKPIT 2 COLUMNAS: TERRENO + DADO IZQUIERDA | CRÓNICA EN VIVO DERECHA */}
      <div className='flex-1 min-h-0 flex flex-col land:grid land:grid-cols-12 land:grid-rows-[minmax(0,1fr)] gap-1.5 overflow-hidden'>
        <div className='flex-1 min-h-[150px] land:h-full land:col-span-7 bg-[#2e7d32]/80 rounded-lg border-2 border-slate-900/70 relative overflow-hidden flex flex-col items-center justify-center shadow-[inset_0_0_30px_rgba(0,0,0,0.8)] land:min-h-0 p-2.5 shortland:p-1.5'>
          <div className='absolute top-1/2 left-0 w-full h-[2px] bg-white/20 -translate-y-1/2'></div>
          <div className='absolute top-1/2 left-1/2 w-24 h-24 sm:w-32 sm:h-32 border-[2px] border-white/20 rounded-full -translate-x-1/2 -translate-y-1/2'></div>
          <div className='absolute top-1/2 left-1/2 w-2 h-2 bg-white/20 rounded-full -translate-x-1/2 -translate-y-1/2'></div>

          {!matchState.finished ? (
            <div className='z-10 flex flex-col items-center gap-2 shortland:gap-1.5'>
              <LiveDice3D
                value={matchState.lastDie}
                rolling={rolling}
                rollSeq={matchState.rollSeq || 0}
                latestLog={matchState.logs?.[0]}
              />
              {pendingMoraleReroll ? (
                <div
                  data-testid='morale-reroll-prompt'
                  className='bg-black/75 border border-amber-400/55 rounded-lg p-2.5 max-w-xs w-full text-center space-y-2 shadow-2xl'
                >
                  <p className='text-[9px] font-black uppercase tracking-wider text-amber-300 flex items-center justify-center gap-1'>
                    <FmFlameIcon size={12} className='text-amber-300' />
                    {pendingMoraleReroll.phase === 'att'
                      ? '¡Ocasión fallada! ¿Usar Último Aliento?'
                      : '¡Paradón rival! ¿Usar Último Aliento?'}
                  </p>
                  <div className='grid grid-cols-2 gap-1.5'>
                    <button
                      type='button'
                      data-testid='morale-reroll-btn'
                      data-sfx='action'
                      onClick={onMoraleReroll}
                      disabled={rolling}
                      className='bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 px-2.5 py-1.5 rounded-md text-[9px] font-black uppercase italic tracking-wider shadow active:scale-95 transition-all disabled:opacity-50 cursor-pointer'
                    >
                      {rolling ? 'Repitiendo...' : 'Repetir Dado'}
                    </button>
                    <button
                      type='button'
                      data-testid='morale-skip-reroll-btn'
                      onClick={onSkipMoraleReroll}
                      disabled={rolling}
                      className='bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1.5 rounded-md text-[9px] font-black uppercase italic tracking-wider border border-white/15 active:scale-95 transition-all disabled:opacity-50 cursor-pointer'
                    >
                      Seguir Turno
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  data-sfx='action'
                  onClick={onRoll}
                  disabled={rolling}
                  className='bg-white/95 hover:bg-white backdrop-blur-sm text-emerald-950 px-6 sm:px-8 shortland:px-5 py-2 shortland:py-1.5 rounded-md text-xs font-black uppercase italic tracking-widest shadow-[0_10px_20px_rgba(0,0,0,0.5)] active:scale-90 transition-transform disabled:opacity-50 cursor-pointer border border-emerald-200'
                >
                  {rolling ? 'Lanzando...' : 'Lanzar Dado'}
                </button>
              )}
            </div>
          ) : (
            <div className='z-10 text-center p-3.5 shortland:p-2.5 bg-black/65 backdrop-blur-md rounded-lg border border-white/25 max-w-xs w-full shadow-2xl'>
              <FmFinishFlagIcon size={28} className='text-emerald-300 mx-auto mb-1 drop-shadow-[0_0_10px_rgba(16,185,129,0.45)]' />
              <h3 className='text-sm font-black uppercase italic mb-2 text-white drop-shadow-md'>¡Fin del Partido!</h3>
              <button
                onClick={onFinish}
                className='w-full cn-primary-cta py-2 rounded-md text-xs font-black uppercase italic tracking-widest active:scale-95 transition-all shadow-md cursor-pointer'
              >
                Finalizar
              </button>
            </div>
          )}
        </div>

        <div className='shrink-0 h-[135px] land:h-full land:col-span-5 cn-stadium-panel rounded-lg p-2.5 shortland:p-2 land:min-h-0 shadow-lg flex flex-col overflow-hidden'>
          <p className='text-[9px] font-black uppercase tracking-widest text-sky-300 border-b border-white/10 pb-1 mb-1.5 shrink-0'>Minuto a Minuto</p>
          <div className='space-y-1.5 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar pr-1 flex-1 min-h-0'>
            {matchState.logs?.map((log, i) => (
              <div key={i} className={'text-[10px] font-bold italic flex gap-2 leading-snug ' + (i === 0 ? 'text-white drop-shadow-md' : 'text-slate-300')}>
                <FmMatchLogIcon log={log} size={12} className='mt-0.5 shrink-0' />
                <p>{stripLeadingLogEmoji(log)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
