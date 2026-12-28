import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BatteryCharging,
  Briefcase,
  Calendar,
  Check,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Dices,
  Dumbbell,
  FastForward,
  Megaphone,
  Pencil,
  RefreshCw,
  RotateCcw,
  Shield as ShieldIcon,
  ShieldCheck,
  Shuffle,
  Trophy,
  X,
  Zap
} from 'lucide-react';
import careerStadiumBg from '@/assets/images/career_stadium_bg_1796057909034.webp';
import { Shield, FormBadges, GameModal, DieIcon, PenaltyDots } from '@/components/ui/GameUI';
import {
  FmDrawEqualsIcon,
  FmFlameIcon,
  FmGlobeIcon,
  FmLossCrossIcon,
  FmManagerIcon,
  FmMatchBallIcon,
  FmPressIcon,
  FmTacticsIcon,
  FmTransferArrowsIcon,
  FmTrophyLaurelIcon,
  FmVictoryHandshakeIcon
} from '@/components/ui/FmIcons';
import { Panel, Stat, TabButton } from '@/components/career/CareerSharedUI';
import { CareerMatchView } from '@/components/career/CareerMatchView';
import { CareerSquadTab } from '@/components/career/CareerSquadTab';
import { CareerMarketTab } from '@/components/career/CareerMarketTab';
import { CareerObjectivesTab } from '@/components/career/CareerObjectivesTab';
import { CareerPressNewsModal, type CareerNewsFilter } from '@/components/career/CareerPressNewsModal';
import { CareerLegendProfile } from '@/components/CareerLegendProfile';
import { CareerStandingsTable } from '@/components/CareerStandingsTable';
import { TrainingModal } from '@/components/TrainingModal';
import { TrainingDrillModal } from '@/components/TrainingDrillModal';
import { MusicTriggerButton } from '@/components/MusicPlayer';
import { ClubWorldCupView } from '@/components/ClubWorldCupView';
import { sortStandings } from '@/lib/leagueEngine';
import {
  roll1D6,
  tacticalOptions,
  tierOf,
  describeBoardConfidenceScore,
  type BoardStrictness
} from '@/lib/career';
import {
  getFatigueStatus,
  getFatigueArrow,
  applyRestRecovery,
  computePostMatchFatigueUpdate,
  resolveCareerFatigueMatchModifiers,
  FATIGUE_EXTREME_THRESHOLD,
  FATIGUE_REST_RECOVERY,
  FATIGUE_ROTATION_RELIEF
} from '@/lib/careerFatigue';
import {
  getMoraleStatus,
  getMoraleArrow,
  applyLockerRoomTalk,
  resolveCareerMoraleMatchModifiers,
  MORALE_TALK_COOLDOWN_MATCHES,
  type LockerRoomTalkTone
} from '@/lib/careerMorale';
import { getTransferMarketWindow } from '@/lib/seasonCalendar';
import { type CareerNewsItem } from '@/lib/careerNews';
import { type ManagerTraitId } from '@/lib/careerTraits';
import {
  CONFEDERATION_CONFIGS,
  CONFEDERATION_MAP,
  getEuropeComparisonMeta,
  simulateRoWLeagueRound,
  type ConfederationId,
  type RestOfWorldState,
  type RoWTeam
} from '@/lib/restOfWorld';
import {
  type ClubWorldCupState
} from '@/lib/clubWorldCup';
import {
  awardRoWCareerTrophyIfEligible,
  computeRoWObjective,
  createRoWCareer,
  drawRandomRoWClub,
  generateEuropeanBridgeOffers,
  generateRoWJobOffers,
  getNextRoWLeagueFixture,
  getRoWCareerEffectiveStats,
  getRoWCareerPosition,
  recordRoWCareerMatch,
  type EuropeanBridgeOffer,
  type RoWCareerState,
  type RoWJobOffer
} from '@/lib/rowCareer';

export interface RoWCareerFullViewProps {
  rowState: RestOfWorldState;
  career: RoWCareerState | null;
  cwcState: ClubWorldCupState;
  europeanComps?: any;
  seasonNumber: number;
  currentWeek: number;
  onUpdateRowState: (next: RestOfWorldState) => void;
  onUpdateCareer: (next: RoWCareerState | null) => void;
  onUpdateCwcState: (next: ClubWorldCupState) => void;
  onBack: () => void;
  onOpenExploreRoW: (confedId?: ConfederationId, leagueCode?: string) => void;
  onAcceptEuropeanOffer?: (offer: EuropeanBridgeOffer, rowCareer: RoWCareerState) => void;
}

function formatGoalDiff(gf: number, ga: number): string {
  const d = (gf || 0) - (ga || 0);
  return d > 0 ? `+${d}` : String(d);
}

function simQuick1D6(h: { att: number; opp: number; def: number }, a: { att: number; opp: number; def: number }) {
  let sh = 0;
  let sa = 0;
  for (let i = 0; i < h.opp; i++) {
    if (roll1D6() <= h.att && roll1D6() > a.def) sh++;
  }
  for (let i = 0; i < a.opp; i++) {
    if (roll1D6() <= a.att && roll1D6() > h.def) sa++;
  }
  return { sh, sa };
}

function advanceRoWMatchTurn(prev: any) {
  const nextOppH = prev.turn === 'H' ? prev.oppH - 1 : prev.oppH;
  const nextOppA = prev.turn === 'A' ? prev.oppA - 1 : prev.oppA;
  let nextTurn: 'H' | 'A' = prev.turn === 'H' ? 'A' : 'H';
  if (nextTurn === 'H' && nextOppH <= 0) nextTurn = 'A';
  if (nextTurn === 'A' && nextOppA <= 0) nextTurn = 'H';

  if (nextOppH <= 0 && nextOppA <= 0) {
    return {
      ...prev,
      oppH: 0,
      oppA: 0,
      turn: nextTurn,
      phase: 'att',
      finished: true,
      logs: [`🏁 Final del partido: ${prev.home.name} ${prev.scoreH}-${prev.scoreA} ${prev.away.name}`, ...prev.logs]
    };
  }

  return {
    ...prev,
    oppH: nextOppH,
    oppA: nextOppA,
    turn: nextTurn,
    phase: 'att'
  };
}

/**
 * Full-screen Resto del Mundo Career Mode using the EXACT real European Career Mode
 * views and sub-windows:
 * - CareerMatchView (live 3D dice match window)
 * - CareerSquadTab + TrainingModal + TrainingDrillModal
 * - CareerMarketTab (Transfer Windows + Bolsa de Empleo + Buzón + Llamadas de Europa)
 * - CareerObjectivesTab (Objetivos | Gestión | Leyenda)
 * - CareerPressNewsModal
 * - CareerLegendProfile
 * - CareerStandingsTable + ClubWorldCupView
 */
export const RoWCareerFullView: React.FC<RoWCareerFullViewProps> = ({
  rowState,
  career,
  cwcState,
  europeanComps,
  seasonNumber,
  currentWeek,
  onUpdateRowState,
  onUpdateCareer,
  onUpdateCwcState,
  onBack,
  onOpenExploreRoW,
  onAcceptEuropeanOffer
}) => {
  // Club Selection state (mirrors CareerSelectView)
  const [managerDraft, setManagerDraft] = useState('Míster');
  const [pickConfed, setPickConfed] = useState<ConfederationId>('CONCACAF');
  const [pickLeague, setPickLeague] = useState<string>('NI');
  const [pickTeamId, setPickTeamId] = useState<number | null>(null);

  // Active Career navigation state (mirrors CareerMode.tsx)
  const [tab, setTab] = useState<'main' | 'squad' | 'competitions' | 'market' | 'career'>('main');
  const [rightPanelTab, setRightPanelTab] = useState<'table' | 'board' | 'news'>('table');
  const [compSubTab, setCompSubTab] = useState<'table' | 'calendar' | 'cwc'>('table');
  const [marketSubTab, setMarketSubTab] = useState<'jobs' | 'inbox'>('jobs');
  const [careerSubTab, setCareerSubTab] = useState<'objectives' | 'club' | 'legend'>('objectives');
  const [newsFilter, setNewsFilter] = useState<CareerNewsFilter>('ALL');

  // Modals & UI state
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(career?.managerName || '');
  const [euRefreshSeed, setEuRefreshSeed] = useState(0);
  const [offers, setOffers] = useState<RoWJobOffer[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showLegendModal, setShowLegendModal] = useState(false);
  const [showNewsModal, setShowNewsModal] = useState(false);
  const [showTrainingModal, setShowTrainingModal] = useState(false);
  const [showDrillModal, setShowDrillModal] = useState(false);

  // REAL CareerMatchView live match state
  const [activeMatch, setActiveMatch] = useState<any | null>(null);
  const [rolling, setRolling] = useState(false);
  const rollingRef = useRef(false);
  const rollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const careerUi = useMemo(() => ({ Shield, DieIcon, FormBadges, PenaltyDots }), []);

  const selectedConfedCfg = CONFEDERATION_MAP[pickConfed];
  const validLeagueCode = rowState.confederations[pickConfed]?.leagues[pickLeague]
    ? pickLeague
    : rowState.confederations[pickConfed]?.leagueOrder[0] || '';
  const creationLeague = rowState.confederations[pickConfed]?.leagues[validLeagueCode] || null;
  const creationTeams = creationLeague?.teams || [];
  const chosenTeam: RoWTeam | undefined =
    creationTeams.find((t) => t.id === pickTeamId) || creationTeams[0];

  const myLeague = career ? rowState.confederations[career.confedId]?.leagues[career.leagueCode] : null;
  const myTeam = myLeague?.teams.find((t) => t.id === career?.teamId) || null;
  const myConfedCfg = career ? CONFEDERATION_MAP[career.confedId] : null;

  const standings = useMemo(
    () => (myLeague ? sortStandings(myLeague.teams) : []),
    [myLeague]
  );

  const myPosition = useMemo(
    () => (career ? getRoWCareerPosition(rowState, career) : null),
    [rowState, career]
  );

  const nextFixture = useMemo(
    () => (career ? getNextRoWLeagueFixture(rowState, career) : null),
    [rowState, career]
  );

  const euroBridge = useMemo(
    () => (career ? generateEuropeanBridgeOffers(career, europeanComps) : null),
    [career, europeanComps, euRefreshSeed]
  );

  const adaptedCompForTable = useMemo(() => {
    if (!myLeague) return null;
    const adaptedHistory = (myLeague.history || []).map((rd) => ({
      round: rd.round,
      results: (rd.results || []).map((r) => ({
        hId: r.homeId,
        aId: r.awayId,
        homeId: r.homeId,
        awayId: r.awayId,
        sh: r.sh,
        sa: r.sa
      }))
    }));
    return {
      name: `${myLeague.name} (${myLeague.country})`,
      type: 'league',
      history: adaptedHistory,
      teams: myLeague.teams
    };
  }, [myLeague]);

  const marketWindow = useMemo(() => getTransferMarketWindow(currentWeek), [currentWeek]);

  // Common Full-Screen Stadium Backdrop (EXACT same image & scrim as European Career Mode!)
  const renderBackdrop = () => (
    <>
      <div className='fixed inset-0 z-0 pointer-events-none overflow-hidden [contain:strict]' aria-hidden='true'>
        <img
          src={careerStadiumBg}
          alt=''
          decoding='async'
          referrerPolicy='no-referrer'
          className='w-full h-full object-cover object-center'
        />
      </div>
      <div
        className='fixed inset-0 z-0 pointer-events-none bg-gradient-to-b from-[#030d07]/22 via-transparent to-[#030d07]/36'
        aria-hidden='true'
      />
    </>
  );

  // =========================================================================
  // 1) CLUB SELECTOR — EXACT MIRROR OF CareerSelectView.tsx
  // =========================================================================
  if (!career || !myTeam || !myLeague || !myConfedCfg) {
    return (
      <div className='fixed inset-0 z-[165] career-glass-ui bg-[#0B1511] text-white flex flex-col overflow-hidden'>
        {renderBackdrop()}
        <div className='relative z-10 h-full min-h-0 flex flex-col px-2 sm:px-4 py-1.5 shortland:py-1 gap-1.5 overflow-hidden'>
          <header className='flex items-center justify-between gap-2 px-2.5 py-1.5 cn-stadium-panel rounded-lg shrink-0'>
            <div className='flex items-center gap-2 min-w-0'>
              <button
                type='button'
                data-sfx='back'
                onClick={onBack}
                aria-label='Volver'
                className='p-1.5 bg-[#082012]/60 hover:bg-[#0d311c]/80 rounded-md active:scale-95 transition-transform border border-emerald-400/25 text-slate-200 hover:text-amber-200 shrink-0 cursor-pointer'
              >
                <ChevronLeft size={15} />
              </button>
              <div className='min-w-0 flex items-center gap-2 flex-wrap'>
                <FmManagerIcon size={15} className='text-amber-300 shrink-0' />
                <h1 className='text-[13px] sm:text-base font-black uppercase italic tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-amber-100 to-amber-300 whitespace-nowrap'>
                  Carrera DT · Resto del Mundo
                </h1>
                <span className='text-[8.5px] sm:text-[9px] font-black uppercase px-1.5 py-0.5 rounded-sm bg-amber-500/15 text-amber-300 border border-amber-500/30 whitespace-nowrap tabular-nums'>
                  32 ligas · 310 clubes
                </span>
              </div>
            </div>
            <div className='flex items-center gap-1.5 shrink-0'>
              <MusicTriggerButton compact />
              <button
                type='button'
                onClick={() => onOpenExploreRoW(pickConfed, validLeagueCode)}
                className='px-2 py-1 rounded-md bg-[#082012]/70 hover:bg-[#0d311c]/90 border border-emerald-400/25 text-emerald-200 text-[9.5px] font-black uppercase flex items-center gap-1 cursor-pointer'
              >
                <FmGlobeIcon size={13} className='text-emerald-300' />
                <span className='hidden sm:inline'>Explorar Ligas</span>
              </button>
            </div>
          </header>

          <div className='flex-1 min-h-0 flex flex-col gap-2 overflow-y-auto custom-scrollbar land:overflow-hidden land:grid land:grid-cols-12 land:grid-rows-[minmax(0,1fr)]'>
            <div className='land:col-span-5 shrink-0 land:h-full land:min-h-0 flex flex-col gap-1.5 land:overflow-y-auto custom-scrollbar'>
              <Panel className='p-2.5 sm:p-3 space-y-2.5'>
                <div className='flex items-center justify-between gap-2'>
                  <label htmlFor='row-manager-input' className='text-[9.5px] font-black uppercase tracking-widest text-slate-300'>
                    Nombre del técnico
                  </label>
                  <span className='text-[9px] font-black uppercase text-amber-300'>T.{seasonNumber} · S.{currentWeek}/42</span>
                </div>
                <input
                  id='row-manager-input'
                  type='text'
                  value={managerDraft}
                  maxLength={24}
                  onChange={(e) => setManagerDraft(e.target.value)}
                  placeholder='Tu nombre'
                  className='w-full h-9 px-3 rounded-md bg-[#041109]/85 border border-emerald-400/25 text-xs font-bold text-white outline-none focus:border-amber-400'
                />

                <div className='grid grid-cols-1 sm:grid-cols-2 gap-2'>
                  <label className='block space-y-1'>
                    <span className='text-[9px] font-black uppercase tracking-wider text-slate-300'>Confederación</span>
                    <select
                      value={pickConfed}
                      onChange={(e) => {
                        const id = e.target.value as ConfederationId;
                        setPickConfed(id);
                        setPickLeague(rowState.confederations[id]?.leagueOrder[0] || '');
                        setPickTeamId(null);
                      }}
                      className='w-full h-9 px-2.5 rounded-md bg-[#041109]/85 border border-emerald-400/25 text-[11px] font-bold text-white outline-none focus:border-amber-400'
                    >
                      {CONFEDERATION_CONFIGS.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className='block space-y-1'>
                    <span className='text-[9px] font-black uppercase tracking-wider text-slate-300'>
                      Liga ({selectedConfedCfg.leagues.length})
                    </span>
                    <select
                      value={validLeagueCode}
                      onChange={(e) => {
                        setPickLeague(e.target.value);
                        setPickTeamId(null);
                      }}
                      className='w-full h-9 px-2.5 rounded-md bg-[#041109]/85 border border-emerald-400/25 text-[11px] font-bold text-white outline-none focus:border-amber-400'
                    >
                      {rowState.confederations[pickConfed].leagueOrder.map((code) => {
                        const lg = rowState.confederations[pickConfed].leagues[code];
                        return (
                          <option key={code} value={code}>
                            {lg.country} — {lg.name}
                          </option>
                        );
                      })}
                    </select>
                  </label>
                </div>

                <div className='grid grid-cols-2 gap-1.5'>
                  <button
                    type='button'
                    onClick={() => {
                      const pick = drawRandomRoWClub(rowState, { onlyMinor: true });
                      if (!pick) return;
                      setPickConfed(pick.confedId);
                      setPickLeague(pick.leagueCode);
                      setPickTeamId(pick.team.id);
                    }}
                    className='h-8 px-2.5 rounded-md bg-[#082012]/80 hover:bg-[#0d311c] border border-emerald-400/30 text-emerald-200 text-[9.5px] font-black uppercase flex items-center justify-center gap-1 cursor-pointer'
                  >
                    <Shuffle size={12} /> Azar Liga Menor
                  </button>
                  <button
                    type='button'
                    onClick={() => {
                      const pick = drawRandomRoWClub(rowState);
                      if (!pick) return;
                      setPickConfed(pick.confedId);
                      setPickLeague(pick.leagueCode);
                      setPickTeamId(pick.team.id);
                    }}
                    className='h-8 px-2.5 rounded-md bg-[#241c09]/80 hover:bg-[#33270d] border border-amber-400/40 text-amber-200 text-[9.5px] font-black uppercase flex items-center justify-center gap-1 cursor-pointer'
                  >
                    <Dices size={12} /> Sorteo Global
                  </button>
                </div>
              </Panel>

              {chosenTeam && (
                <Panel className='p-3 space-y-2.5 border border-amber-400/30'>
                  <div className='flex items-center gap-3'>
                    <Shield color1={chosenTeam.color1} color2={chosenTeam.color2} initial={chosenTeam.name} size='lg' />
                    <div className='min-w-0 flex-1'>
                      <p className='text-[9px] font-black uppercase tracking-widest text-amber-300'>
                        {creationLeague?.country} · {selectedConfedCfg.shortName}
                      </p>
                      <h2 className='text-sm sm:text-base font-black uppercase italic text-white truncate'>
                        {chosenTeam.name}
                      </h2>
                      <p className='text-[10px] font-bold text-slate-300'>
                        {creationLeague?.name}
                      </p>
                    </div>
                  </div>
                  <div className='grid grid-cols-3 gap-1.5'>
                    <Stat label='ATT' value={chosenTeam.att} accent='amber' />
                    <Stat label='OPP' value={chosenTeam.opp} accent='sky' />
                    <Stat label='DEF' value={chosenTeam.def} accent='emerald' />
                  </div>
                  <p className='text-[9.5px] font-semibold text-slate-300 leading-snug'>
                    Comienza tu carrera aquí y, si destacas (45+ de reputación, 4 victorias o 1 título), recibirás <span className='text-amber-300 font-bold'>Llamadas de Europa</span> para dar el salto al Modo Carrera europeo.
                  </p>
                  <button
                    type='button'
                    data-sfx='signing'
                    onClick={() => {
                      const created = createRoWCareer({
                        managerName: managerDraft,
                        rowState,
                        confedId: pickConfed,
                        leagueCode: validLeagueCode,
                        teamId: chosenTeam.id
                      });
                      if (created) onUpdateCareer(created);
                    }}
                    className='cn-primary-cta w-full h-10 rounded-lg text-xs font-black uppercase italic tracking-widest flex items-center justify-center gap-2 cursor-pointer shadow-lg'
                  >
                    <Briefcase size={15} />
                    Firmar Contrato
                  </button>
                </Panel>
              )}
            </div>

            <Panel className='land:col-span-7 shrink-0 land:shrink land:h-full land:min-h-0 p-2.5 sm:p-3 flex flex-col overflow-hidden'>
              <div className='flex items-center justify-between gap-2 pb-2 mb-2 border-b border-white/10 shrink-0'>
                <div className='min-w-0'>
                  <h3 className='text-xs font-black uppercase italic text-white truncate'>
                    {creationLeague?.name} · {creationTeams.length} clubes disponibles
                  </h3>
                  <p className='text-[9.5px] font-bold text-slate-400'>
                    Selecciona el club donde iniciarás tu trayectoria
                  </p>
                </div>
                <span className='text-[9px] font-black uppercase px-2 py-0.5 rounded bg-[#082012] border border-emerald-400/25 text-emerald-300 shrink-0'>
                  {selectedConfedCfg.shortName}
                </span>
              </div>
              <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 pr-0.5 content-start'>
                {creationTeams.map((t) => {
                  const selected = chosenTeam?.id === t.id;
                  const ovr = t.att + t.opp + t.def;
                  const euMeta = getEuropeComparisonMeta(t.att, t.opp, t.def);
                  return (
                    <button
                      key={t.id}
                      type='button'
                      onClick={() => setPickTeamId(t.id)}
                      className={`p-2 rounded-lg border text-left transition-all cursor-pointer flex items-center gap-2 min-w-0 ${
                        selected
                          ? 'bg-[#064e3b]/85 border-amber-300 shadow-md'
                          : 'bg-[#0b1511]/80 border-white/[0.08] hover:bg-[#17211d]'
                      }`}
                    >
                      <Shield color1={t.color1} color2={t.color2} initial={t.name} size='sm' />
                      <div className='min-w-0 flex-1'>
                        <div className={`text-[10.5px] font-black uppercase italic truncate ${selected ? 'text-amber-300' : 'text-white'}`}>
                          {t.name}
                        </div>
                        <div className='text-[9px] font-bold text-emerald-300 tabular-nums'>
                          {t.att}/{t.opp}/{t.def} · OVR {ovr}
                        </div>
                        <div className='text-[8.5px] font-semibold text-slate-400 truncate'>
                          Eq. {euMeta.shortLabel} Europa
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Panel>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2) COMPUTED CAREER ADAPTERS FOR EXACT REAL EUROPEAN COMPONENTS
  // =========================================================================
  const baseTeamBoosted = {
    id: myTeam.id,
    name: myTeam.name,
    color1: myTeam.color1,
    color2: myTeam.color2,
    att: Math.min(5, myTeam.att + career.upgrades.att),
    opp: Math.min(5, myTeam.opp + career.upgrades.opp),
    def: Math.min(4, myTeam.def + career.upgrades.def)
  };
  const totalTeamStrength = baseTeamBoosted.att + baseTeamBoosted.opp + baseTeamBoosted.def;
  const teamTier = tierOf(baseTeamBoosted);
  const tacticChoices = tacticalOptions(baseTeamBoosted, teamTier);

  const domStats = getRoWCareerEffectiveStats(career, myTeam, 'domestic');
  const cupStats = getRoWCareerEffectiveStats(career, myTeam, 'confederation');
  const cwcStats = getRoWCareerEffectiveStats(career, myTeam, 'clubWorldCup');

  const totalRounds = myLeague.schedule.length;
  const isFinished = myLeague.matchday >= totalRounds && totalRounds > 0;
  const hasLeagueStarted = (myTeam.p || 0) > 0;
  const hasTrainedThisMatchday = career.lastTrainedMatchday === myLeague.matchday;

  const moraleStatus = getMoraleStatus(career.morale);
  const moraleArrow = getMoraleArrow(career.morale);
  const fatigueStatus = getFatigueStatus(career.fatigue ?? 0);
  const fatigueArrow = getFatigueArrow(career.fatigue ?? 0);

  const moraleMods = resolveCareerMoraleMatchModifiers({
    morale: career.morale,
    tier: teamTier,
    baseDist: baseTeamBoosted,
    ultimoAlientoCooldown: career.ultimoAlientoCooldown ?? 0,
    fatigueBlockedUltimoAliento: fatigueStatus.blocksUltimoAliento
  });
  const fatigueMods = resolveCareerFatigueMatchModifiers({
    fatigue: career.fatigue ?? 0,
    rotationActive: Boolean(career.fatigueRotationActive),
    effectiveDist: domStats
  });

  const boardScore = (() => {
    let score = 70;
    if (myPosition != null) {
      if (myPosition <= myLeague.cupQuota) score = 92;
      else if (myPosition <= Math.ceil(myLeague.teams.length / 2)) score = 76;
      else score = 56;
    }
    if (career.trophies.length > 0) score = Math.min(100, score + 6);
    if ((career.morale ?? 75) >= 85) score = Math.min(100, score + 3);
    return score;
  })();
  const boardConfidence = describeBoardConfidenceScore(boardScore);

  const adaptedCareer = {
    ...career,
    manager: career.managerName,
    teamId: career.teamId,
    compId: `ROW_${career.confedId}_${career.leagueCode}`,
    div: 1,
    tier: teamTier,
    pe: career.pe,
    morale: career.morale,
    fatigue: career.fatigue ?? 0,
    fatigueRotationActive: Boolean(career.fatigueRotationActive),
    lastFatigueEvent: career.lastFatigueEvent || null,
    medicalImmunityWeeks: career.medicalImmunityWeeks ?? 0,
    tactic: career.tactic || baseTeamBoosted,
    boardStrictness: career.boardStrictness || 'normal',
    moraleTalkCooldown: career.moraleTalkCooldown ?? 0,
    lastTalkOutcome: career.lastTalkOutcome || null,
    stats: {
      matches: career.careerStats.p,
      wins: career.careerStats.w,
      draws: career.careerStats.d,
      losses: career.careerStats.l,
      goalsFor: career.careerStats.gf,
      goalsAgainst: career.careerStats.ga
    },
    trophies: {
      leagues: career.trophies.filter((t) => t.scope === 'league').length,
      champions: career.trophies.filter((t) => t.scope === 'cup').length,
      uel: 0,
      uecl: 0,
      nationalCups: 0,
      worldCup: career.trophies.filter((t) => t.scope === 'cwc').length,
      promotions: 0
    },
    seasonLog: career.matchLog.map((m) => ({
      week: currentWeek,
      matchday: m.roundLabel,
      comp: m.compLabel,
      result: m.outcome,
      isHome: m.isHome,
      homeName: m.isHome ? career.teamName : m.opponentName,
      awayName: m.isHome ? m.opponentName : career.teamName,
      scoreH: m.isHome ? m.gf : m.ga,
      scoreA: m.isHome ? m.ga : m.gf,
      score: `${m.gf}-${m.ga}`,
      opponent: m.opponentName,
      rival: m.opponentName,
      pe: m.peEarned,
      rep: m.repEarned ?? 0,
      moraleRerollUsed: Boolean(m.moraleRerollUsed),
      moraleRerollSavedGoal: Boolean(m.moraleRerollSavedGoal)
    })),
    seasonHistory: career.seasonHistory || [],
    offers: [] as any[],
    activeApplication: null,
    traits: career.traits || []
  };

  // Objectives for real CareerObjectivesTab
  const objTargetMet = myPosition != null && myPosition <= career.objective.targetPos;
  const objProgress = myPosition != null
    ? Math.max(10, Math.min(100, Math.round((career.objective.targetPos / myPosition) * 100)))
    : 10;
  const euUnlocked = Boolean(euroBridge?.unlocked);

  const realObjectives = [
    {
      key: 'position',
      category: myLeague.shortName,
      priority: 'Crítica',
      label: career.objective.label,
      detail: `Terminar en puesto ${career.objective.targetPos}º o mejor en ${myLeague.name}.`,
      currentValue: myPosition ? `${myPosition}º` : '—',
      targetValue: `Top ${career.objective.targetPos}`,
      progress: objProgress,
      done: isFinished && objTargetMet,
      status: isFinished && objTargetMet ? 'completed' : objTargetMet ? 'on_track' : myPosition && myPosition > career.objective.targetPos + 2 ? 'at_risk' : 'pending',
      statusLabel: objTargetMet ? 'En Ruta' : 'En Lucha'
    },
    {
      key: 'cup',
      category: 'Continental',
      priority: 'Alta',
      extra: true,
      label: `Clasificar a ${myConfedCfg.cupName}`,
      detail: `Acabar entre los ${myLeague.cupQuota} primeros de ${myLeague.country}.`,
      currentValue: myPosition ? `${myPosition}º` : '—',
      targetValue: `Top ${myLeague.cupQuota}`,
      progress: myPosition ? Math.max(10, Math.min(100, Math.round((myLeague.cupQuota / myPosition) * 100))) : 10,
      done: isFinished && myPosition != null && myPosition <= myLeague.cupQuota,
      status: myPosition != null && myPosition <= myLeague.cupQuota ? 'on_track' : 'pending',
      statusLabel: myPosition != null && myPosition <= myLeague.cupQuota ? 'En Cupo' : 'Pendiente'
    },
    {
      key: 'europe',
      category: 'Salto a Europa',
      priority: 'Muy Alta',
      extra: true,
      label: 'Desbloquear Llamadas de Europa',
      detail: euroBridge?.progressLabel || 'Alcanza 45+ reputación, 4 victorias o 1 título.',
      currentValue: `${career.reputation} Rep`,
      targetValue: '45 Rep / 4V / 1T',
      progress: euroBridge?.repPct ?? 0,
      done: euUnlocked,
      status: euUnlocked ? 'completed' : 'pending',
      statusLabel: euUnlocked ? '¡Activo!' : 'En Progreso'
    }
  ];

  // Dynamic Press News for real CareerPressNewsModal
  const pressNews: CareerNewsItem[] = [
    ...(euUnlocked
      ? [{
          id: 'eu-bridge-news',
          section: 'PRIMICIA' as const,
          type: 'transfer',
          tag: 'EUROPA',
          leagueName: 'Mercado Europeo',
          title: `Ojeadores europeos siguen a ${career.managerName} tras su paso por ${myTeam.name}`,
          desc: `Con ${career.reputation} de reputación y ${career.careerStats.w} victorias, clubes de 2ª y 3ª división de Europa ya tienen tu carpeta en el buzón del Mercado.`,
          dialogues: [],
          team: myTeam,
          priority: 10
        }]
      : []),
    ...(nextFixture
      ? [{
          id: `preview-${nextFixture.round}`,
          section: 'PREVIA' as const,
          type: 'preview',
          tag: `J.${nextFixture.round}`,
          leagueName: myLeague.name,
          title: `Previa: ${nextFixture.isHome ? myTeam.name : nextFixture.opponent.name} vs ${nextFixture.isHome ? nextFixture.opponent.name : myTeam.name}`,
          desc: `Duelo clave en ${myLeague.name}. Tu equipo llega con moral ${moraleStatus.label.toLowerCase()} (${career.morale}%) y fatiga ${fatigueStatus.label.toLowerCase()} (${career.fatigue ?? 0}%).`,
          dialogues: [],
          team: nextFixture.opponent,
          priority: 8
        }]
      : []),
    ...career.matchLog.slice(0, 8).map((m, idx) => ({
      id: `log-${m.id}`,
      section: 'LO QUE PASÓ' as const,
      type: m.outcome === 'W' ? 'win' : m.outcome === 'D' ? 'draw' : 'loss',
      tag: m.roundLabel,
      leagueName: m.compLabel,
      title: `${m.outcome === 'W' ? 'Victoria' : m.outcome === 'D' ? 'Empate' : 'Derrota'} ${m.gf}-${m.ga} ${m.isHome ? 'ante' : 'en casa de'} ${m.opponentName}`,
      desc: `Se sumaron +${m.peEarned} PE tras el encuentro de ${m.compLabel}.`,
      dialogues: [],
      team: myTeam,
      priority: 6 - idx * 0.1
    })),
    {
      id: 'locker-news',
      section: 'VESTUARIO',
      type: 'morale',
      tag: 'VESTUARIO',
      leagueName: myLeague.name,
      title: `Pulso del vestuario: ${moraleStatus.label} (${career.morale}%)`,
      desc: fatigueStatus.description,
      dialogues: [],
      team: myTeam,
      priority: 4
    }
  ];

  // Dynamic Market Vacancies (Resto del Mundo) & Inbox Offers (Llamadas de Europa!)
  const adaptedVacancies = offers.map((of, i) => ({
    id: `row-vac-${of.confedId}-${of.team.id}-${i}`,
    teamId: of.team.id,
    compId: `ROW_${of.confedId}_${of.leagueCode}`,
    confedId: of.confedId,
    leagueCode: of.leagueCode,
    rawTeam: of.team,
    teamName: of.team.name,
    color1: of.team.color1,
    color2: of.team.color2,
    compName: `${of.leagueName} (${of.confedName})`,
    div: 1,
    tier: tierOf(of.team),
    standingStatus: `OVR ${of.team.att + of.team.opp + of.team.def}`,
    profile: `${of.team.att}/${of.team.opp}/${of.team.def}`,
    directiveQuote: `Queremos un técnico capaz de liderar nuestro proyecto en ${of.leagueName}.`,
    crisisText: `Confederación ${of.confedName} · Traspaso directo dentro de Resto del Mundo.`,
    requiredObjective: 'Pelear por cupos continentales',
    contractObjectives: [
      { label: 'Ataque / Ocas. / Def.', targetValue: `${of.team.att}/${of.team.opp}/${of.team.def}` }
    ]
  }));

  const adaptedEuroOffers = (euroBridge?.offers || []).map((eo, i) => ({
    id: `eu-bridge-${eo.compId}-${eo.div}-${eo.teamId}-${i}`,
    rawEuroOffer: eo,
    teamId: eo.teamId,
    teamName: eo.teamName,
    color1: eo.color1,
    color2: eo.color2,
    compId: eo.compId,
    compName: eo.leagueName,
    div: eo.div,
    tier: tierOf({ att: eo.att, opp: eo.opp, def: eo.def }),
    profile: eo.tierLabel,
    standingStatus: 'Oferta Europea Directa',
    requiredObjective: `Salto al Modo Carrera Europeo (${eo.att}/${eo.opp}/${eo.def})`,
    reason: eo.reason,
    weeksRemaining: 2,
    contractObjectives: [
      { label: 'Stats iniciales', targetValue: `${eo.att}/${eo.opp}/${eo.def}` },
      { label: 'Nivel', targetValue: eo.tierLabel }
    ]
  }));

  const adaptedCareerForMarket = {
    ...adaptedCareer,
    offers: adaptedEuroOffers
  };

  // Commit finished match result (shared by interactive CareerMatchView & quick Simular)
  const commitMatchResult = (
    homeId: number,
    awayId: number,
    sh: number,
    sa: number,
    usedMoraleReroll = false,
    moraleRerollSavedGoal = false
  ) => {
    const isHome = homeId === career.teamId;
    const opp = myLeague.teams.find((t) => t.id === (isHome ? awayId : homeId));
    const gf = isHome ? sh : sa;
    const ga = isHome ? sa : sh;

    const nextRow = simulateRoWLeagueRound(rowState, career.confedId, career.leagueCode, {
      homeId,
      awayId,
      sh,
      sa
    });
    onUpdateRowState(nextRow);

    let nextCareer = recordRoWCareerMatch(career, {
      compLabel: myLeague.name,
      scope: 'league',
      roundLabel: `J.${myLeague.matchday + 1}`,
      isHome,
      opponentName: opp?.name || 'Rival',
      opponentId: opp?.id,
      opponentColor1: opp?.color1,
      opponentColor2: opp?.color2,
      gf,
      ga,
      moraleRerollUsed: usedMoraleReroll,
      moraleRerollSavedGoal
    });

    // Update fatigue, cooldowns, and immunity post-match
    const fatRes = computePostMatchFatigueUpdate({
      currentFatigue: career.fatigue ?? 0,
      competitionType: 'league',
      rotationApplied: Boolean(career.fatigueRotationActive)
    });

    nextCareer = {
      ...nextCareer,
      fatigue: fatRes.nextFatigue,
      lastFatigueEvent: { reason: fatRes.reason, delta: fatRes.delta },
      medicalImmunityWeeks: Math.max(0, (career.medicalImmunityWeeks ?? 0) - 1),
      moraleTalkCooldown: Math.max(0, (career.moraleTalkCooldown ?? 0) - 1),
      ultimoAlientoCooldown: usedMoraleReroll
        ? 3
        : Math.max(0, (career.ultimoAlientoCooldown ?? 0) - 1)
    };

    const updatedLeague = nextRow.confederations[career.confedId].leagues[career.leagueCode];
    if (updatedLeague.champion === career.teamName) {
      nextCareer = awardRoWCareerTrophyIfEligible(nextCareer, myLeague.name, 'league');
    }

    onUpdateCareer(nextCareer);
  };

  // Start REAL interactive CareerMatchView live match!
  const handleStartLiveMatch = () => {
    if (!nextFixture) return;
    const hBase = nextFixture.isHome ? myTeam : nextFixture.opponent;
    const aBase = nextFixture.isHome ? nextFixture.opponent : myTeam;
    const hEff = nextFixture.isHome ? domStats : { att: hBase.att, opp: hBase.opp, def: hBase.def };
    const aEff = !nextFixture.isHome ? domStats : { att: aBase.att, opp: aBase.opp, def: aBase.def };

    const homeMatchObj = { ...hBase, att: hEff.att, opp: hEff.opp, def: hEff.def };
    const awayMatchObj = { ...aBase, att: aEff.att, opp: aEff.opp, def: aEff.def };

    setActiveMatch({
      careerMatch: true,
      home: homeMatchObj,
      away: awayMatchObj,
      userSide: nextFixture.isHome ? 'H' : 'A',
      scoreH: 0,
      scoreA: 0,
      oppH: homeMatchObj.opp,
      oppA: awayMatchObj.opp,
      turn: 'H' as 'H' | 'A',
      phase: 'att' as 'att' | 'gk',
      lastDie: 1,
      rollSeq: 0,
      finished: false,
      round: nextFixture.round,
      compLabel: myLeague.name,
      careerMoraleRerollAvailable: moraleMods.rerollAvailable,
      careerMoraleRerollUsed: false,
      careerMoraleRerollBlockedByFatigue: fatigueStatus.blocksUltimoAliento,
      careerFatigueRotation: Boolean(career.fatigueRotationActive),
      careerFatigueScore: career.fatigue ?? 0,
      pendingMoraleReroll: null,
      logs: [`🏟️ ¡Comienza el partido! ${homeMatchObj.name} vs ${awayMatchObj.name} (${myLeague.name} · J.${nextFixture.round})`]
    });
  };

  const handleQuickSimMatch = () => {
    if (!nextFixture) return;
    const hBase = nextFixture.isHome ? myTeam : nextFixture.opponent;
    const aBase = nextFixture.isHome ? nextFixture.opponent : myTeam;
    const hEff = nextFixture.isHome ? domStats : { att: hBase.att, opp: hBase.opp, def: hBase.def };
    const aEff = !nextFixture.isHome ? domStats : { att: aBase.att, opp: aBase.opp, def: aBase.def };
    const { sh, sa } = simQuick1D6(hEff, aEff);
    commitMatchResult(hBase.id, aBase.id, sh, sa, false, false);
  };

  const handleLiveRoll = () => {
    if (rollingRef.current || rolling || !activeMatch || activeMatch.finished || activeMatch.pendingMoraleReroll) return;
    rollingRef.current = true;
    setRolling(true);
    if (rollTimeoutRef.current) clearTimeout(rollTimeoutRef.current);

    const die = roll1D6();
    setActiveMatch((prev: any) => (prev ? { ...prev, lastDie: die, rollSeq: (prev.rollSeq || 0) + 1 } : prev));

    rollTimeoutRef.current = setTimeout(() => {
      rollTimeoutRef.current = null;
      setActiveMatch((prev: any) => {
        if (!prev) return prev;
        const isHome = prev.turn === 'H';
        const attacker = isHome ? prev.home : prev.away;
        const defender = isHome ? prev.away : prev.home;
        const newLogs = [...prev.logs];
        const canOfferUltimoAliento = Boolean(
          prev.careerMoraleRerollAvailable && !prev.careerMoraleRerollUsed && prev.userSide === prev.turn
        );

        if (prev.phase === 'att') {
          if (die <= attacker.att) {
            newLogs.unshift(`🎯 ${attacker.name} saca ${die}. ¡Va a portería!`);
            return { ...prev, lastDie: die, logs: newLogs, phase: 'gk' };
          }
          if (canOfferUltimoAliento) {
            newLogs.unshift(`❌ ${attacker.name} falla (Dado: ${die}). 🔥 ¡Último Aliento disponible!`);
            return {
              ...prev,
              lastDie: die,
              logs: newLogs,
              phase: 'att',
              pendingMoraleReroll: { phase: 'att', die, attackerName: attacker.name }
            };
          }
          newLogs.unshift(`❌ ${attacker.name} falla (Dado: ${die}).`);
          return advanceRoWMatchTurn({ ...prev, lastDie: die, logs: newLogs, phase: 'att' });
        }

        // GK phase
        if (die > defender.def) {
          newLogs.unshift(`⚽ ¡GOL de ${attacker.name}! (Dado: ${die})`);
          return advanceRoWMatchTurn({
            ...prev,
            lastDie: die,
            logs: newLogs,
            scoreH: isHome ? prev.scoreH + 1 : prev.scoreH,
            scoreA: !isHome ? prev.scoreA + 1 : prev.scoreA,
            phase: 'att'
          });
        }
        if (canOfferUltimoAliento) {
          newLogs.unshift(`🧤 ¡PARADÓN! Evitó el gol (Dado: ${die}). 🔥 ¡Último Aliento disponible!`);
          return {
            ...prev,
            lastDie: die,
            logs: newLogs,
            phase: 'gk',
            pendingMoraleReroll: { phase: 'gk', die, attackerName: attacker.name }
          };
        }
        newLogs.unshift(`🧤 ¡PARADÓN! Evitó el gol (Dado: ${die}).`);
        return advanceRoWMatchTurn({ ...prev, lastDie: die, logs: newLogs, phase: 'att' });
      });
      rollingRef.current = false;
      setRolling(false);
    }, 760);
  };

  const handleUseMoraleReroll = () => {
    if (rollingRef.current || rolling || !activeMatch?.pendingMoraleReroll) return;
    rollingRef.current = true;
    setRolling(true);
    if (rollTimeoutRef.current) clearTimeout(rollTimeoutRef.current);

    const die = roll1D6();
    setActiveMatch((prev: any) => (prev ? { ...prev, lastDie: die, rollSeq: (prev.rollSeq || 0) + 1 } : prev));

    rollTimeoutRef.current = setTimeout(() => {
      rollTimeoutRef.current = null;
      setActiveMatch((prev: any) => {
        if (!prev || !prev.pendingMoraleReroll) return prev;
        const isHome = prev.turn === 'H';
        const attacker = isHome ? prev.home : prev.away;
        const defender = isHome ? prev.away : prev.home;
        const newLogs = [...prev.logs];
        const rerollPhase = prev.pendingMoraleReroll.phase;

        if (rerollPhase === 'att') {
          if (die <= attacker.att) {
            newLogs.unshift(`🔥 ¡Último Aliento! ${attacker.name} saca ${die} y va a portería.`);
            return { ...prev, lastDie: die, logs: newLogs, phase: 'gk', careerMoraleRerollUsed: true, pendingMoraleReroll: null };
          }
          newLogs.unshift(`❌ Último Aliento fallado (Dado: ${die}).`);
          return advanceRoWMatchTurn({ ...prev, lastDie: die, logs: newLogs, phase: 'att', careerMoraleRerollUsed: true, pendingMoraleReroll: null });
        }

        if (die > defender.def) {
          newLogs.unshift(`🔥⚽ ¡GOL con Último Aliento de ${attacker.name}! (Dado: ${die})`);
          return advanceRoWMatchTurn({
            ...prev,
            lastDie: die,
            logs: newLogs,
            scoreH: isHome ? prev.scoreH + 1 : prev.scoreH,
            scoreA: !isHome ? prev.scoreA + 1 : prev.scoreA,
            phase: 'att',
            careerMoraleRerollUsed: true,
            careerMoraleRerollSavedGoal: true,
            pendingMoraleReroll: null
          });
        }
        newLogs.unshift(`🧤 Paradón ante Último Aliento (Dado: ${die}).`);
        return advanceRoWMatchTurn({ ...prev, lastDie: die, logs: newLogs, phase: 'att', careerMoraleRerollUsed: true, pendingMoraleReroll: null });
      });
      rollingRef.current = false;
      setRolling(false);
    }, 760);
  };

  const handleSkipMoraleReroll = () => {
    setActiveMatch((prev: any) => {
      if (!prev || !prev.pendingMoraleReroll) return prev;
      return advanceRoWMatchTurn({ ...prev, pendingMoraleReroll: null, phase: 'att' });
    });
  };

  const handleFinishLiveMatch = () => {
    if (!activeMatch) return;
    commitMatchResult(
      activeMatch.home.id,
      activeMatch.away.id,
      activeMatch.scoreH,
      activeMatch.scoreA,
      Boolean(activeMatch.careerMoraleRerollUsed),
      Boolean(activeMatch.careerMoraleRerollSavedGoal)
    );
    setActiveMatch(null);
  };

  // EXACT mirror of CareerMode.tsx renderLastPlayedResults()
  const renderLastPlayedResults = () => {
    const latest = career.matchLog[0];
    if (!latest) return null;

    const oppObj = myLeague.teams.find(
      (t) => (latest.opponentId != null && t.id === latest.opponentId) || t.name === latest.opponentName
    );
    const homeTeam = latest.isHome
      ? myTeam
      : oppObj || { name: latest.opponentName, color1: latest.opponentColor1 || '#334155', color2: latest.opponentColor2 || '#64748b' };
    const awayTeam = !latest.isHome
      ? myTeam
      : oppObj || { name: latest.opponentName, color1: latest.opponentColor1 || '#334155', color2: latest.opponentColor2 || '#64748b' };
    const scoreH = latest.isHome ? latest.gf : latest.ga;
    const scoreA = latest.isHome ? latest.ga : latest.gf;
    const isWin = latest.outcome === 'W';
    const isDraw = latest.outcome === 'D';
    const outcomeTone: 'win' | 'draw' | 'loss' = isWin ? 'win' : isDraw ? 'draw' : 'loss';
    const outcomeLabel = isWin ? 'Victoria' : isDraw ? 'Empate' : 'Derrota';
    const repDelta = latest.repEarned ?? (isWin ? 1 : isDraw ? 0 : -1);
    const isCup = latest.scope === 'cup';
    const isCwc = latest.scope === 'cwc';

    return (
      <div
        data-testid='career-last-match-card'
        className={`cn-stadium-panel rounded-lg p-1.5 sm:p-2 space-y-1 border-l-2 ${
          outcomeTone === 'win' ? 'border-l-emerald-400' : outcomeTone === 'draw' ? 'border-l-amber-400' : 'border-l-rose-400'
        }`}
      >
        <div className='flex items-center justify-between gap-1.5'>
          <div className='flex items-center gap-1.5 min-w-0'>
            <span className={`text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-sm border shrink-0 ${
              isCwc
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                : isCup
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
            }`}>
              Último · {isCwc ? 'MdC' : isCup ? 'Copa' : 'Liga'}
            </span>
            <span className='text-[9.5px] font-bold text-[#c6d0ca] leading-tight truncate'>
              {latest.compLabel} · {latest.roundLabel}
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
            <Shield color1={homeTeam.color1} color2={homeTeam.color2} initial={homeTeam.name} size='xs' />
            <span className={`text-[10px] font-black uppercase leading-tight truncate ${latest.isHome ? 'text-amber-300' : 'text-white'}`}>
              {homeTeam.name}
            </span>
          </div>

          <div className='text-center shrink-0 px-2.5 py-0.5 bg-black/60 rounded-sm border border-white/10'>
            <span className='text-xs font-black italic tabular-nums tracking-wider'>
              <span className={scoreH > scoreA ? 'text-emerald-400' : scoreH < scoreA ? 'text-rose-400' : 'text-amber-400'}>
                {scoreH}
              </span>
              <span className='text-slate-500 mx-1'>-</span>
              <span className={scoreA > scoreH ? 'text-emerald-400' : scoreA < scoreH ? 'text-rose-400' : 'text-amber-400'}>
                {scoreA}
              </span>
            </span>
          </div>

          <div className='flex items-center justify-end gap-1.5 min-w-0 flex-1 text-right'>
            <span className={`text-[10px] font-black uppercase leading-tight truncate ${!latest.isHome ? 'text-amber-300' : 'text-white'}`}>
              {awayTeam.name}
            </span>
            <Shield color1={awayTeam.color1} color2={awayTeam.color2} initial={awayTeam.name} size='xs' />
          </div>
        </div>

        <div className='flex items-center justify-between text-[9px] font-bold text-slate-300 px-0.5'>
          <span>
            Balance: <strong className={latest.peEarned > 0 ? 'text-emerald-400 font-black' : 'text-slate-400 font-bold'}>+{latest.peEarned} PE</strong>
          </span>
          <span className={repDelta > 0 ? 'text-emerald-400 font-black' : repDelta < 0 ? 'text-rose-400 font-black' : 'text-slate-400 font-bold'}>
            {repDelta > 0 ? `+${repDelta}` : repDelta} Rep.
          </span>
        </div>

        {latest.moraleRerollUsed && (
          <div className={`flex items-center gap-1 text-[9px] font-black uppercase px-1.5 py-0.5 rounded-sm border ${
            latest.moraleRerollSavedGoal
              ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
              : 'bg-amber-500/10 text-amber-300 border-amber-400/30'
          }`}>
            <FmFlameIcon size={11} className='shrink-0 text-amber-400' />
            <span className='leading-tight'>
              {latest.moraleRerollSavedGoal
                ? 'Último Aliento: ¡Gol de rescate!'
                : 'Dado Último Aliento lanzado (sin gol)'}
            </span>
          </div>
        )}

        {(career.fatigue ?? 0) >= FATIGUE_EXTREME_THRESHOLD && (
          <div className='flex items-center gap-1.5 text-[9px] font-bold px-1.5 py-0.5 rounded-sm border bg-rose-950/55 text-rose-200 border-rose-500/45'>
            <AlertTriangle size={11} className='shrink-0 text-rose-400' />
            <span className='leading-tight'>
              Plantilla sobrecargada ({fatigueStatus.score}%): considera descansar o activar Rotación.
            </span>
          </div>
        )}
      </div>
    );
  };

  // EXACT mirror of CareerMode.tsx renderQuickTacticsAndTrainingPanel()
  const renderQuickTacticsAndTrainingPanel = () => {
    const activeTactic = career.tactic || baseTeamBoosted;
    const isSameDist = (a: { att: number; opp: number; def: number }, b: { att: number; opp: number; def: number }) =>
      a.att === b.att && a.opp === b.opp && a.def === b.def;

    return (
      <Panel className='p-2 sm:p-2.5 shortland:p-1.5 border-l-2 border-l-cyan-400/70 space-y-1.5 shortland:space-y-1'>
        <div className='bg-[#041109]/70 rounded-md p-1.5 shortland:p-1 border border-emerald-400/20 space-y-1 shortland:space-y-0.5'>
          <div className='flex items-center justify-between px-0.5'>
            <span className='text-[9px] font-black uppercase tracking-widest text-cyan-300'>Táctica Rápida</span>
            <button
              type='button'
              onClick={() => setTab('squad')}
              className='text-[9px] font-bold text-amber-300/95 hover:text-amber-200 uppercase cursor-pointer'
            >
              Plantilla & PE →
            </button>
          </div>
          <div className='relative'>
            <div className='flex flex-nowrap items-center gap-1 overflow-x-auto overscroll-x-contain touch-pan-x no-scrollbar pr-6 scroll-smooth'>
              {tacticChoices.map((o) => {
                const active = isSameDist(activeTactic, o);
                return (
                  <button
                    key={`qt-${o.att}-${o.opp}-${o.def}`}
                    type='button'
                    onClick={() => onUpdateCareer({ ...career, tactic: o })}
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

        <div className='bg-gradient-to-r from-cyan-950/35 via-[#082012]/90 to-amber-950/25 rounded-md px-2 py-1.5 shortland:py-1 border border-emerald-400/20 flex flex-wrap items-center justify-between gap-1.5'>
          <div className='flex items-center gap-1.5 min-w-0'>
            <Dumbbell size={12} className='text-amber-400 shrink-0' />
            <div className='min-w-0'>
              <div className='flex items-center gap-1 flex-wrap'>
                <p className='text-[8px] font-black uppercase tracking-widest text-amber-300'>Entreno y Físico</p>
                {(career.medicalImmunityWeeks ?? 0) > 0 && (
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
                    className='w-2.5 h-2.5 rounded-full object-contain shrink-0 select-none'
                  />
                  Fat. {fatigueStatus.score}%
                </span>
              </div>
              <p className='text-[8.5px] font-bold text-slate-200 leading-tight'>
                {hasTrainedThisMatchday
                  ? 'Sesión completada esta jornada'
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
            <button
              type='button'
              data-sfx='action'
              onClick={() => {
                if (hasTrainedThisMatchday || fatigueStatus.score <= 0) return;
                const res = applyRestRecovery(career.fatigue ?? 0);
                onUpdateCareer({
                  ...career,
                  fatigue: res.nextFatigue,
                  lastTrainedMatchday: myLeague.matchday,
                  lastFatigueEvent: { reason: res.reason, delta: res.delta }
                });
              }}
              disabled={hasTrainedThisMatchday || fatigueStatus.score <= 0}
              className='px-2 py-1 rounded-sm bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-emerald-200 text-[8px] font-black uppercase italic tracking-wider disabled:opacity-30 disabled:pointer-events-none flex items-center gap-1 active:scale-95 cursor-pointer'
            >
              <BatteryCharging size={10} /> -{FATIGUE_REST_RECOVERY}%
            </button>
            <button
              type='button'
              data-sfx='action'
              onClick={() =>
                onUpdateCareer({
                  ...career,
                  fatigueRotationActive: !career.fatigueRotationActive
                })
              }
              title={`Rotación táctica (-1 ATT y -${FATIGUE_ROTATION_RELIEF}% fatiga tras cada partido)`}
              className={`px-2 py-1 rounded-sm border text-[8px] font-black uppercase italic tracking-wider flex items-center gap-1 active:scale-95 cursor-pointer transition-all ${
                career.fatigueRotationActive
                  ? 'bg-sky-500/35 text-white border-sky-300/70 shadow-sm'
                  : 'bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 border-white/15'
              }`}
            >
              <RefreshCw size={10} /> {career.fatigueRotationActive ? 'Rot. ON' : 'Rotar'}
            </button>
          </div>
        </div>
      </Panel>
    );
  };

  // =========================================================================
  // 3) FULL-SCREEN LIVE MATCH WINDOW — EXACT <CareerMatchView />
  // =========================================================================
  if (activeMatch) {
    return (
      <div className='fixed inset-0 z-[170] career-glass-ui bg-[#0B1511] text-white flex flex-col overflow-hidden'>
        {renderBackdrop()}
        <div className='relative z-10 flex-1 min-h-0 overflow-hidden'>
          <CareerMatchView
            matchState={activeMatch}
            rolling={rolling}
            onRoll={handleLiveRoll}
            onMoraleReroll={handleUseMoraleReroll}
            onSkipMoraleReroll={handleSkipMoraleReroll}
            onFinish={handleFinishLiveMatch}
            onBack={() => {
              if (!rolling) setActiveMatch(null);
            }}
            ui={careerUi}
          />
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4) ACTIVE CAREER COCKPIT — EXACT MIRROR OF CareerMode.tsx
  // =========================================================================
  return (
    <div className='fixed inset-0 z-[165] career-glass-ui bg-[#0B1511] text-white flex flex-col overflow-hidden'>
      {renderBackdrop()}
      <div className='relative z-10 h-full min-h-0 flex flex-col px-2 sm:px-4 py-1.5 shortland:py-1 gap-1.5 shortland:gap-1 overflow-hidden'>
        {/* EXACT HEADER FROM CareerMode.tsx */}
        <header className='flex items-center justify-between gap-1.5 sm:gap-2 px-2 sm:px-2.5 py-1.5 shortland:py-1 cn-stadium-panel rounded-lg shrink-0'>
          <div className='flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 overflow-hidden'>
            <button
              type='button'
              data-sfx='back'
              onClick={onBack}
              aria-label='Volver'
              className='p-1.5 bg-[#082012]/60 hover:bg-[#0d311c]/80 rounded-md active:scale-95 transition-transform border border-emerald-400/25 text-slate-200 hover:text-amber-200 shrink-0 cursor-pointer'
            >
              <ChevronLeft size={15} />
            </button>
            <div className='min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-2 overflow-hidden'>
              <div className='flex items-center gap-x-1.5 gap-y-0.5 flex-wrap min-w-0'>
                <FmManagerIcon size={14} className='text-amber-300 shrink-0' />
                <h1 className='text-[12.5px] sm:text-base font-black uppercase italic tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-amber-100 to-amber-300 drop-shadow-md leading-tight whitespace-nowrap'>
                  Carrera DT
                </h1>
                <span className='text-[8.5px] sm:text-[9px] font-black uppercase px-1.5 py-0.5 rounded-sm bg-amber-500/15 text-amber-300 border border-amber-500/30 whitespace-nowrap shrink-0 tabular-nums leading-none'>
                  T.{seasonNumber} · S.{currentWeek}/42
                </span>
              </div>
              {editingName ? (
                <div className='flex items-center gap-1.5'>
                  <input
                    type='text'
                    value={nameDraft}
                    maxLength={24}
                    autoFocus
                    onChange={(e) => setNameDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        onUpdateCareer({ ...career, managerName: nameDraft.trim() || career.managerName });
                        setEditingName(false);
                      } else if (e.key === 'Escape') {
                        setNameDraft(career.managerName);
                        setEditingName(false);
                      }
                    }}
                    className='bg-[#082012] border border-emerald-400/35 rounded-md px-2 py-0.5 text-[10px] font-bold text-white outline-none focus:border-amber-400'
                  />
                  <button
                    type='button'
                    onClick={() => {
                      onUpdateCareer({ ...career, managerName: nameDraft.trim() || career.managerName });
                      setEditingName(false);
                    }}
                    className='p-1 rounded-md bg-[#0c321c] border border-emerald-400/45 text-emerald-300 cursor-pointer'
                  >
                    <Check size={11} />
                  </button>
                  <button
                    type='button'
                    onClick={() => { setNameDraft(career.managerName); setEditingName(false); }}
                    className='p-1 rounded-md bg-slate-800 text-slate-300 cursor-pointer'
                  >
                    <X size={11} />
                  </button>
                </div>
              ) : (
                <button
                  type='button'
                  onClick={() => { setNameDraft(career.managerName); setEditingName(true); }}
                  className='flex items-center gap-1 text-[9px] sm:text-[9.5px] font-bold uppercase tracking-wider text-slate-300 min-w-0 max-w-full cursor-pointer'
                >
                  <span className='truncate'>{career.managerName} · {myConfedCfg.shortName}</span>
                  <Pencil size={10} className='text-sky-400 shrink-0' />
                </button>
              )}
            </div>
          </div>

          <div className='flex items-center gap-1.5 shrink-0'>
            <MusicTriggerButton compact />
            <button
              type='button'
              onClick={() => setShowNewsModal(true)}
              className='px-2 py-1 rounded-md bg-gradient-to-tr from-rose-500/20 via-amber-500/20 to-sky-500/15 border border-amber-400/40 flex items-center gap-1 text-amber-200 hover:text-white shrink-0 shadow-md active:scale-95 transition-all text-[9.5px] font-black uppercase cursor-pointer'
            >
              <FmPressIcon size={14} className='text-amber-300' />
              <span className='hidden sm:inline'>Prensa</span>
              {pressNews.length > 0 && (
                <span className='px-1 py-0.5 rounded-sm bg-amber-400 text-slate-950 text-[8.5px] font-black leading-none'>
                  {pressNews.length}
                </span>
              )}
            </button>
            <button
              type='button'
              onClick={() => setShowLegendModal(true)}
              className='px-2 py-1 rounded-md bg-gradient-to-tr from-sky-500/20 to-amber-400/15 border border-sky-400/35 flex items-center gap-1 text-amber-300 shrink-0 shadow-md active:scale-95 transition-all text-[9.5px] font-black uppercase cursor-pointer'
            >
              <FmTrophyLaurelIcon size={15} className='text-amber-300' />
              <span className='hidden sm:inline'>Leyenda</span>
            </button>
          </div>
        </header>

        {/* WORKSPACE: RAIL IZQUIERDO + COCKPIT */}
        <div className='flex-1 min-h-0 flex flex-col land:flex-row gap-1.5 overflow-hidden'>
          <aside className='order-last land:order-first land:w-[156px] shortland:w-[58px] lg:w-[172px] shrink-0 land:h-full land:min-h-0 land:overflow-y-auto custom-scrollbar'>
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
                badge={`${domStats.att}-${domStats.opp}-${domStats.def}`}
              />
              <TabButton
                active={tab === 'competitions'}
                onClick={() => setTab('competitions')}
                icon={<FmTrophyLaurelIcon size={16} className='text-yellow-300' />}
                label='Torneos'
                badge={hasLeagueStarted && myPosition ? `${myPosition}º` : 'MdC'}
              />
              <TabButton
                active={tab === 'market'}
                onClick={() => {
                  setOffers(generateRoWJobOffers(career, rowState));
                  setMarketSubTab(euUnlocked ? 'inbox' : 'jobs');
                  setTab('market');
                }}
                icon={<FmTransferArrowsIcon size={16} className='text-sky-300' />}
                label='Mercado'
                badge={euUnlocked ? 'EU' : career.reputation >= 40 ? `${career.reputation}` : null}
              />
              <TabButton
                active={tab === 'career'}
                onClick={() => setTab('career')}
                icon={<FmManagerIcon size={16} className='text-cyan-300' />}
                label='Carrera'
                badge={`${career.trophies.length}T`}
              />
            </Panel>
          </aside>

          {/* COCKPIT: col-span-7 + col-span-5 */}
          <div className='flex-1 min-h-0 min-w-0 flex flex-col gap-1.5 overflow-hidden'>
            <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar flex flex-col gap-1.5 pr-0.5 pb-4 land:pb-0 land:overflow-hidden land:grid land:grid-cols-12 land:grid-rows-[minmax(0,1fr)] land:pr-0'>
              {/* LEFT COCKPIT */}
              <div className='shrink-0 land:shrink land:h-full land:min-h-0 land:col-span-7 shortland:col-span-6 land:overflow-y-auto custom-scrollbar space-y-1.5 land:pr-0.5'>
                <Panel className='p-2.5 space-y-2'>
                  <div className='flex items-center justify-between gap-2'>
                    <div className='flex items-center gap-2.5 min-w-0'>
                      <Shield color1={myTeam.color1} color2={myTeam.color2} initial={myTeam.name} size='md' />
                      <div className='min-w-0'>
                        <div className='flex items-center gap-1.5 flex-wrap'>
                          <h2 className='text-sm sm:text-base font-black uppercase italic text-white leading-tight truncate'>
                            {myTeam.name}
                          </h2>
                          <span className='text-[9px] font-black uppercase text-amber-400 shrink-0'>
                            {myConfedCfg.shortName}
                          </span>
                        </div>
                        <p className='text-[9.5px] font-bold uppercase text-slate-300 truncate'>
                          {myLeague.country} · {myLeague.name} · {domStats.att}/{domStats.opp}/{domStats.def}
                        </p>
                      </div>
                    </div>
                    <div className='flex items-center gap-1 shrink-0'>
                      <button
                        type='button'
                        onClick={() => {
                          setCompSubTab('cwc');
                          setTab('competitions');
                        }}
                        className='px-2 py-1 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 text-[9px] font-black uppercase flex items-center gap-1 shrink-0 cursor-pointer'
                      >
                        <Trophy size={11} className='text-amber-300' />
                        <span className='hidden sm:inline'>MdC</span>
                      </button>
                      <button
                        type='button'
                        onClick={() => onOpenExploreRoW(career.confedId, career.leagueCode)}
                        className='px-2 py-1 rounded-md bg-[#082012]/80 hover:bg-[#0d311c] border border-emerald-400/25 text-emerald-200 text-[9px] font-black uppercase flex items-center gap-1 shrink-0 cursor-pointer'
                      >
                        <FmGlobeIcon size={12} className='text-emerald-300' />
                        <span className='hidden sm:inline'>32 Ligas</span>
                      </button>
                    </div>
                  </div>
                  <div className='grid grid-cols-4 gap-1.5'>
                    <Stat label='Moral' value={`${career.morale}%`} accent='emerald' />
                    <Stat label='Rep.' value={career.reputation} accent='amber' />
                    <Stat label='PE' value={career.pe} accent='sky' />
                    <Stat label='Pos.' value={hasLeagueStarted && myPosition ? `${myPosition}º` : '—'} accent='blue' />
                  </div>
                </Panel>

                {euUnlocked && (
                  <div className='bg-gradient-to-r from-cyan-950/90 via-slate-900/95 to-emerald-950/85 border border-cyan-400/45 rounded-lg px-2.5 py-1.5 shadow-lg flex items-center justify-between gap-2'>
                    <div className='flex items-center gap-2 min-w-0'>
                      <div className='w-6 h-6 rounded-sm bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 flex items-center justify-center shrink-0'>
                        <FmTransferArrowsIcon size={14} className='text-cyan-300' />
                      </div>
                      <div className='min-w-0'>
                        <span className='text-[8.5px] font-black uppercase tracking-wider text-cyan-300 block'>
                          ¡Ojeadores Europeos Activos!
                        </span>
                        <p className='text-[10px] font-black uppercase italic text-white leading-tight truncate'>
                          Tienes ofertas para saltar al Modo Carrera europeo
                        </p>
                      </div>
                    </div>
                    <button
                      type='button'
                      onClick={() => {
                        setMarketSubTab('inbox');
                        setOffers(generateRoWJobOffers(career, rowState));
                        setTab('market');
                      }}
                      className='px-2 py-1 rounded-sm bg-cyan-400 text-[#041109] text-[9px] font-black uppercase shrink-0 cursor-pointer'
                    >
                      Ver
                    </button>
                  </div>
                )}

                {/* MATCH HERO CARD — Opens REAL CareerMatchView! */}
                <div className='cn-match-hero rounded-xl p-2.5 sm:p-3 space-y-2.5'>
                  <div className='flex items-center justify-between gap-2'>
                    <p className='text-[10.5px] font-bold uppercase tracking-wider text-emerald-300 leading-tight truncate'>
                      {isFinished ? 'Temporada Finalizada' : `Próximo partido · J.${myLeague.matchday + 1}/${totalRounds}`}
                    </p>
                    <span className='text-[10px] font-bold text-slate-300 tabular-nums shrink-0'>
                      S.{currentWeek}/42
                    </span>
                  </div>

                  {nextFixture ? (
                    <>
                      <div className='bg-black/32 rounded-xl px-2.5 py-2.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2'>
                        <div className='flex flex-col items-center text-center min-w-0 gap-1'>
                          <Shield
                            color1={nextFixture.isHome ? myTeam.color1 : nextFixture.opponent.color1}
                            color2={nextFixture.isHome ? myTeam.color2 : nextFixture.opponent.color2}
                            initial={nextFixture.isHome ? myTeam.name : nextFixture.opponent.name}
                            size='md'
                          />
                          <p className='text-xs sm:text-[13px] font-black uppercase italic text-white leading-tight break-words w-full'>
                            {nextFixture.isHome ? myTeam.name : nextFixture.opponent.name}
                          </p>
                          <p className={`text-[10px] font-bold leading-none tabular-nums ${nextFixture.isHome ? 'text-amber-300' : 'text-slate-300'}`}>
                            {nextFixture.isHome
                              ? `${hasLeagueStarted && myPosition ? `${myPosition}º · ` : ''}${domStats.att}/${domStats.opp}/${domStats.def}`
                              : `${nextFixture.opponent.att}/${nextFixture.opponent.opp}/${nextFixture.opponent.def}`}
                          </p>
                        </div>

                        <div className='flex flex-col items-center justify-center gap-0.5 shrink-0 px-1'>
                          <span className='text-base sm:text-lg font-black italic text-emerald-300 tracking-widest leading-none drop-shadow-[0_2px_10px_rgba(16,185,129,0.45)]'>
                            VS
                          </span>
                          <span className='text-[8.5px] font-bold uppercase tracking-wider text-slate-400 leading-none'>
                            {nextFixture.isHome ? 'Casa' : 'Fuera'}
                          </span>
                        </div>

                        <div className='flex flex-col items-center text-center min-w-0 gap-1'>
                          <Shield
                            color1={!nextFixture.isHome ? myTeam.color1 : nextFixture.opponent.color1}
                            color2={!nextFixture.isHome ? myTeam.color2 : nextFixture.opponent.color2}
                            initial={!nextFixture.isHome ? myTeam.name : nextFixture.opponent.name}
                            size='md'
                          />
                          <p className='text-xs sm:text-[13px] font-black uppercase italic text-white leading-tight break-words w-full'>
                            {!nextFixture.isHome ? myTeam.name : nextFixture.opponent.name}
                          </p>
                          <p className={`text-[10px] font-bold leading-none tabular-nums ${!nextFixture.isHome ? 'text-amber-300' : 'text-slate-300'}`}>
                            {!nextFixture.isHome
                              ? `${hasLeagueStarted && myPosition ? `${myPosition}º · ` : ''}${domStats.att}/${domStats.opp}/${domStats.def}`
                              : `${nextFixture.opponent.att}/${nextFixture.opponent.opp}/${nextFixture.opponent.def}`}
                          </p>
                        </div>
                      </div>

                      <div className='grid grid-cols-2 gap-1.5'>
                        <button
                          type='button'
                          data-sfx='action'
                          onClick={handleStartLiveMatch}
                          className='cn-primary-cta min-h-[40px] py-2 shortland:py-1.5 px-3 rounded-lg text-[11px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                        >
                          <FmMatchBallIcon size={14} className='shrink-0' />
                          <span>Jugar Partido</span>
                        </button>
                        <button
                          type='button'
                          data-sfx='action'
                          onClick={handleQuickSimMatch}
                          className='cn-secondary-cta min-h-[40px] py-2 shortland:py-1.5 px-3 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                        >
                          <FastForward size={13} className='text-emerald-300 shrink-0' />
                          <span>Simular</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className='bg-black/32 rounded-xl p-4 text-center space-y-1.5'>
                      <Trophy size={24} className='mx-auto text-amber-300' />
                      <p className='text-xs font-black uppercase italic text-white'>
                        Liga Finalizada · Campeón: {myLeague.champion}
                      </p>
                      <p className='text-[10px] text-slate-300'>
                        Revisa ofertas en <span className='text-amber-300 font-bold'>Mercado</span> o abre el <span className='text-emerald-300 font-bold'>Mundial de Clubes</span>.
                      </p>
                    </div>
                  )}
                </div>

                {/* ÚLTIMO RESULTADO INMEDIATAMENTE DEBAJO DEL PRÓXIMO PARTIDO (IGUAL QUE CAREERMODE) */}
                {renderLastPlayedResults()}

                {/* TÁCTICA RÁPIDA Y ENTRENO/FÍSICO (IGUAL QUE CAREERMODE) */}
                {nextFixture && renderQuickTacticsAndTrainingPanel()}

                {/* Escala de Fuerza (Liga vs Copa Confed. vs Mundial Clubes) */}
                <Panel className='p-2.5 space-y-2'>
                  <div className='flex items-center justify-between'>
                    <h4 className='text-[10px] font-black uppercase tracking-wider text-slate-200 flex items-center gap-1.5'>
                      <ShieldIcon size={12} className='text-emerald-400' />
                      Escala de Fuerza (Liga vs Internacional)
                    </h4>
                    <span className='text-[9px] font-bold text-slate-400 flex items-center gap-1'>
                      Fatiga {fatigueStatus.score}%
                      <img src={fatigueArrow.src} alt={fatigueArrow.label} className='w-3.5 h-3.5 rounded-full object-contain' />
                    </span>
                  </div>
                  <div className='grid grid-cols-3 gap-1.5 text-center'>
                    {[domStats, cupStats, cwcStats].map((st) => (
                      <div
                        key={st.context}
                        className={`rounded-md px-2 py-1.5 border ${
                          st.isNerfed
                            ? 'bg-rose-950/35 border-rose-500/30'
                            : 'bg-[#041109]/80 border-emerald-400/20'
                        }`}
                      >
                        <div className='text-[8.5px] font-bold uppercase text-slate-400'>
                          {st.context === 'domestic' ? 'Liga Local' : st.context === 'confederation' ? 'Copa Confed.' : 'Mundial Cl.'}
                        </div>
                        <div className='text-xs font-black text-white tabular-nums mt-0.5'>
                          {st.att}/{st.opp}/{st.def}
                        </div>
                        <div className={`text-[9px] font-black tabular-nums ${st.isNerfed ? 'text-rose-300' : 'text-emerald-300'}`}>
                          {st.isNerfed ? `Nerf ${st.nerfDelta}` : `OVR ${st.total}`}
                        </div>
                      </div>
                    ))}
                  </div>
                </Panel>
              </div>

              {/* RIGHT COCKPIT — EXACT 3-TAB RAIL (Tabla | Directiva | Prensa) */}
              <Panel className='shrink-0 land:shrink land:h-full land:min-h-0 land:col-span-5 shortland:col-span-6 flex flex-col land:overflow-hidden p-2 sm:p-2.5'>
                <div className='grid grid-cols-3 gap-1 bg-black/38 p-1 rounded-lg shrink-0'>
                  <button
                    type='button'
                    onClick={() => setRightPanelTab('table')}
                    className={`px-1.5 py-1.5 rounded-md text-[10.5px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                      rightPanelTab === 'table'
                        ? 'bg-emerald-500/22 text-white shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <BarChart3 size={13} className={rightPanelTab === 'table' ? 'text-emerald-300 shrink-0' : 'shrink-0'} />
                    <span className='shortland:hidden'>Tabla</span>
                    <span className='text-[10px] font-black text-emerald-300 tabular-nums'>
                      {hasLeagueStarted && myPosition ? `${myPosition}º` : standings.length}
                    </span>
                  </button>

                  <button
                    type='button'
                    onClick={() => setRightPanelTab('board')}
                    className={`px-1.5 py-1.5 rounded-md text-[10.5px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                      rightPanelTab === 'board'
                        ? 'bg-amber-500/22 text-white shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <CheckCircle size={13} className={`shrink-0 ${boardScore >= 70 ? 'text-emerald-400' : 'text-amber-400'}`} />
                    <span className='shortland:hidden'>Directiva</span>
                    <span className='text-[10px] font-black text-amber-300 tabular-nums'>
                      {boardScore}%
                    </span>
                  </button>

                  <button
                    type='button'
                    onClick={() => setRightPanelTab('news')}
                    className={`px-1.5 py-1.5 rounded-md text-[10.5px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                      rightPanelTab === 'news'
                        ? 'bg-white/14 text-white shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Megaphone size={13} className={rightPanelTab === 'news' ? 'text-amber-300 shrink-0' : 'shrink-0'} />
                    <span className='shortland:hidden'>Prensa</span>
                    <span className='text-[10px] font-black text-slate-200 tabular-nums'>
                      {career.matchLog.length}
                    </span>
                  </button>
                </div>

                <div className='flex-1 min-h-0 land:overflow-y-auto custom-scrollbar pt-1.5 pb-2 pr-0.5'>
                  {rightPanelTab === 'table' && (
                    <div className='space-y-1'>
                      <div className='flex items-center justify-between gap-1.5 px-0.5 pb-1'>
                        <div className='min-w-0'>
                          <p className='text-[9.5px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1 whitespace-nowrap'>
                            <BarChart3 size={11} className='shrink-0' />
                            {myLeague.shortName} · {standings.length} clubes
                          </p>
                          <p className='text-[8.5px] font-bold text-slate-400'>Top {myLeague.cupQuota} a {myConfedCfg.cupShortName}</p>
                        </div>
                        <button
                          type='button'
                          onClick={() => {
                            setCompSubTab('table');
                            setTab('competitions');
                          }}
                          className='px-2 py-0.5 rounded-sm bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-[9px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer shrink-0'
                        >
                          Completa <ArrowRight size={9} />
                        </button>
                      </div>

                      <div className='space-y-0.5'>
                        <div className='grid grid-cols-[26px_1fr_24px_30px_30px] gap-1 px-1.5 py-1 border-b border-emerald-400/20 text-[9px] font-black uppercase text-slate-300 sticky top-0 bg-[#092214]/95 z-10'>
                          <span>#</span>
                          <span>Club</span>
                          <span className='text-center'>PJ</span>
                          <span className='text-center'>DG</span>
                          <span className='text-right text-amber-300'>Pts</span>
                        </div>
                        {standings.map((t, idx) => {
                          const rank = idx + 1;
                          const gd = (t.gf || 0) - (t.ga || 0);
                          const isMine = t.id === career.teamId;
                          const qualifies = rank <= myLeague.cupQuota;
                          return (
                            <div
                              key={t.id}
                              className={`w-full text-left grid grid-cols-[26px_1fr_24px_30px_30px] items-center gap-1 px-1.5 py-1 rounded-sm transition-colors ${
                                isMine
                                  ? 'bg-[#064e3b]/85 border border-emerald-400/45'
                                  : idx % 2
                                    ? 'bg-black/25'
                                    : ''
                              }`}
                            >
                              <span className={`text-[9.5px] font-black tabular-nums ${qualifies ? 'text-amber-300' : 'text-slate-400'}`}>
                                {rank}
                              </span>
                              <div className='flex items-center gap-1.5 min-w-0'>
                                <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' />
                                <span className={`text-[10px] font-black uppercase italic leading-tight truncate ${isMine ? 'text-amber-300' : 'text-white'}`}>
                                  {t.name}
                                </span>
                              </div>
                              <span className='text-[9.5px] font-bold text-slate-300 tabular-nums text-center'>{t.p}</span>
                              <span className={`text-[9.5px] font-bold tabular-nums text-center ${gd > 0 ? 'text-emerald-300' : gd < 0 ? 'text-rose-300' : 'text-slate-400'}`}>
                                {formatGoalDiff(t.gf, t.ga)}
                              </span>
                              <span className='text-[10px] font-black text-emerald-400 tabular-nums text-right'>{t.pts}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {rightPanelTab === 'board' && (
                    <div className='space-y-2'>
                      <div className='bg-black/35 rounded-md p-2.5 border border-amber-500/20 space-y-1.5'>
                        <div className='flex items-center justify-between'>
                          <span className='text-[10px] font-black uppercase text-amber-300'>Confianza Directiva</span>
                          <span className='text-sm font-black text-emerald-300 tabular-nums'>{boardScore}%</span>
                        </div>
                        <div className='h-2 rounded-full bg-black/60 overflow-hidden border border-white/10'>
                          <div
                            className='h-full bg-gradient-to-r from-emerald-500 to-amber-400'
                            style={{ width: `${boardScore}%` }}
                          />
                        </div>
                        <p className='text-[10px] font-bold text-slate-200'>
                          Objetivo: <span className='text-white'>{career.objective.label}</span>
                        </p>
                      </div>
                      <div className='bg-black/35 rounded-md p-2.5 border border-white/10 space-y-1'>
                        <span className='text-[9.5px] font-black uppercase text-sky-300'>Salto a Europa</span>
                        <p className='text-[10px] text-slate-300 leading-snug'>
                          {euroBridge?.progressLabel}
                        </p>
                      </div>
                    </div>
                  )}

                  {rightPanelTab === 'news' && (
                    <div className='space-y-1.5'>
                      <div className='flex items-center justify-between px-0.5 pb-1'>
                        <p className='text-[9.5px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1'>
                          <Megaphone size={11} className='shrink-0' />
                          Portada y Prensa
                        </p>
                        <button
                          type='button'
                          onClick={() => setShowNewsModal(true)}
                          className='px-2 py-0.5 rounded-sm bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-[9px] font-black uppercase cursor-pointer'
                        >
                          Ver todas →
                        </button>
                      </div>
                      {pressNews.length === 0 ? (
                        <p className='text-[10px] text-slate-400 text-center py-6'>
                          Aún no hay noticias ni resultados registrados.
                        </p>
                      ) : (
                        pressNews.slice(0, 8).map((item) => (
                          <button
                            key={item.id}
                            type='button'
                            onClick={() => setShowNewsModal(true)}
                            className='w-full text-left bg-black/35 hover:bg-white/[0.06] rounded-md px-2 py-1.5 border border-white/[0.06] space-y-0.5 transition-colors cursor-pointer'
                          >
                            <div className='flex items-center justify-between gap-1.5'>
                              <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded-xs ${
                                item.type === 'win'
                                  ? 'bg-emerald-500/25 text-emerald-300'
                                  : item.type === 'loss'
                                    ? 'bg-rose-500/25 text-rose-300'
                                    : item.type === 'draw'
                                      ? 'bg-amber-500/25 text-amber-300'
                                      : item.type === 'transfer'
                                        ? 'bg-cyan-500/25 text-cyan-300'
                                        : 'bg-white/10 text-slate-200'
                              }`}>
                                {item.tag}
                              </span>
                              <span className='text-[8px] font-bold text-slate-400 truncate'>{item.leagueName}</span>
                            </div>
                            <p className='text-[10px] font-bold text-white leading-snug line-clamp-2'>
                              {item.title}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </Panel>
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* EXACT <GameModal> SUB-WINDOWS MOUNTING REAL EUROPEAN COMPONENTS!  */}
        {/* ================================================================= */}
        <AnimatePresence>
          {tab !== 'main' && (
            <GameModal
              title={
                tab === 'squad' ? 'Plantilla y Táctica' :
                tab === 'competitions' ? 'Torneos y Clasificación' :
                tab === 'market' ? 'Mercado y Buzón' :
                'Carrera y Objetivos'
              }
              subtitle={`${myTeam.name} · T${seasonNumber} Sem. ${currentWeek}/42`}
              onClose={() => setTab('main')}
              maxWidth='max-w-4xl'
              bgKind={tab === 'squad' ? 'squad' : tab === 'market' ? 'careerMarket' : tab === 'career' ? 'careerTab' : undefined}
            >
              <div className='space-y-2.5 shortland:space-y-1.5'>
                {/* REAL <CareerSquadTab /> */}
                {tab === 'squad' && (
                  <CareerSquadTab
                    totalTeamStrength={totalTeamStrength}
                    base={baseTeamBoosted}
                    options={tacticChoices}
                    career={adaptedCareer}
                    onSetTactic={(dist) => onUpdateCareer({ ...career, tactic: dist })}
                    team={{ ...myTeam, att: domStats.att, opp: domStats.opp, def: domStats.def }}
                    tier={teamTier}
                    Shield={Shield}
                    isWcEliminated={false}
                    hasTrainedThisMatchday={hasTrainedThisMatchday}
                    onOpenTrainingModal={() => setShowTrainingModal(true)}
                    onOpenDrillModal={() => setShowDrillModal(true)}
                    onToggleRotation={() =>
                      onUpdateCareer({
                        ...career,
                        fatigueRotationActive: !career.fatigueRotationActive,
                        lastFatigueEvent: {
                          reason: !career.fatigueRotationActive ? `Rotación activa (-${FATIGUE_ROTATION_RELIEF}% fatiga)` : 'Titulares de vuelta',
                          delta: 0
                        }
                      })
                    }
                    onRestSquad={() => {
                      if (hasTrainedThisMatchday) return;
                      const res = applyRestRecovery(career.fatigue ?? 0);
                      onUpdateCareer({
                        ...career,
                        fatigue: res.nextFatigue,
                        lastTrainedMatchday: myLeague.matchday,
                        lastFatigueEvent: { reason: res.reason, delta: res.delta }
                      });
                    }}
                  />
                )}

                {/* TORNEOS — Real <CareerStandingsTable /> + Calendario + Real <ClubWorldCupView /> */}
                {tab === 'competitions' && (
                  <div className='space-y-2.5'>
                    <div className='flex items-center gap-1 p-1 bg-[#041109]/90 rounded-md border border-emerald-400/20 overflow-x-auto no-scrollbar'>
                      <button
                        type='button'
                        onClick={() => setCompSubTab('table')}
                        className={`flex-1 py-1.5 px-2.5 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1 shrink-0 cursor-pointer border ${
                          compSubTab === 'table'
                            ? 'bg-[#08262e] text-cyan-200 border-cyan-400/45'
                            : 'text-slate-300 border-transparent hover:bg-white/5'
                        }`}
                      >
                        <BarChart3 size={12} /> Tabla ({hasLeagueStarted && myPosition ? `${myPosition}º` : '—'})
                      </button>
                      <button
                        type='button'
                        onClick={() => setCompSubTab('calendar')}
                        className={`flex-1 py-1.5 px-2.5 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1 shrink-0 cursor-pointer border ${
                          compSubTab === 'calendar'
                            ? 'bg-[#241c09] text-amber-200 border-amber-400/45'
                            : 'text-slate-300 border-transparent hover:bg-white/5'
                        }`}
                      >
                        <Calendar size={12} /> Calendario
                      </button>
                      <button
                        type='button'
                        onClick={() => setCompSubTab('cwc')}
                        className={`flex-1 py-1.5 px-2.5 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1 shrink-0 cursor-pointer border ${
                          compSubTab === 'cwc'
                            ? 'bg-[#082c1a] text-emerald-200 border-amber-400/50'
                            : 'text-amber-200 border-transparent hover:bg-white/5'
                        }`}
                      >
                        <Trophy size={12} className='text-amber-300' /> Mundial Clubes
                      </button>
                      <button
                        type='button'
                        onClick={() => onOpenExploreRoW(career.confedId, career.leagueCode)}
                        className='py-1.5 px-2.5 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1 shrink-0 cursor-pointer border border-emerald-400/25 bg-[#082012]/80 text-emerald-200 hover:bg-[#0d311c]'
                      >
                        <FmGlobeIcon size={12} className='text-emerald-300' /> 32 Ligas
                      </button>
                    </div>

                    {compSubTab === 'table' && adaptedCompForTable && (
                      <CareerStandingsTable
                        comp={adaptedCompForTable}
                        compId={`ROW_${career.confedId}_${career.leagueCode}`}
                        standings={standings}
                        teamId={career.teamId}
                        isDiv2={false}
                        div={1}
                        currentMatchday={myLeague.matchday}
                        totalRoundsCount={totalRounds}
                        ui={careerUi}
                        rowConfig={{
                          cupQuota: myLeague.cupQuota,
                          cupLabel: myConfedCfg.cupName,
                          flagCode: myLeague.flagCode,
                          country: myLeague.country
                        }}
                      />
                    )}

                    {compSubTab === 'calendar' && (
                      <Panel className='p-2.5 space-y-2 max-h-[60dvh] overflow-y-auto custom-scrollbar'>
                        {myLeague.schedule.map((roundFixtures, rIdx) => {
                          const rNum = rIdx + 1;
                          const hist = myLeague.history.find((h) => h.round === rNum);
                          const teamMap = new Map(myLeague.teams.map((t) => [t.id, t]));
                          return (
                            <div key={rNum} className='bg-[#0b1511]/85 rounded-lg border border-white/10 overflow-hidden'>
                              <div className='px-2.5 py-1 bg-[#0a2215] border-b border-emerald-400/20 flex items-center justify-between text-[9.5px] font-black uppercase text-emerald-300'>
                                <span>Jornada {rNum}</span>
                                <span className='text-slate-400'>{hist ? 'Jugada' : rNum === myLeague.matchday + 1 ? 'Próxima' : 'Pendiente'}</span>
                              </div>
                              <div className='divide-y divide-white/[0.06]'>
                                {roundFixtures.map((fx, i) => {
                                  const h = teamMap.get(fx.homeId);
                                  const a = teamMap.get(fx.awayId);
                                  const res = hist?.results.find((x) => x.homeId === fx.homeId && x.awayId === fx.awayId);
                                  const mine = fx.homeId === career.teamId || fx.awayId === career.teamId;
                                  return (
                                    <div key={i} className={`px-2.5 py-1.5 flex items-center justify-between gap-2 text-[10px] ${mine ? 'bg-[#064e3b]/55' : ''}`}>
                                      <span className={`flex-1 truncate font-bold uppercase ${mine && fx.homeId === career.teamId ? 'text-amber-300' : 'text-white'}`}>
                                        {h?.name}
                                      </span>
                                      <span className='px-2 py-0.5 rounded bg-[#041109] font-black tabular-nums text-emerald-300 shrink-0'>
                                        {res ? `${res.sh} - ${res.sa}` : 'vs'}
                                      </span>
                                      <span className={`flex-1 truncate font-bold uppercase text-right ${mine && fx.awayId === career.teamId ? 'text-amber-300' : 'text-white'}`}>
                                        {a?.name}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </Panel>
                    )}

                    {compSubTab === 'cwc' && (
                      <ClubWorldCupView
                        state={cwcState}
                        currentSeason={seasonNumber}
                        highlightClubName={career.teamName}
                      />
                    )}
                  </div>
                )}

                {/* REAL <CareerMarketTab /> (Llamadas de Europa in Buzón + Resto del Mundo in Bolsa de Empleo) */}
                {tab === 'market' && (
                  <div className='space-y-2'>
                    <div className='flex flex-wrap items-center justify-between gap-2 bg-[#041109]/80 border border-emerald-400/20 rounded-md px-3 py-1.5 text-[10px]'>
                      <span className='font-bold text-slate-200'>
                        {euroBridge?.progressLabel}
                      </span>
                      <button
                        type='button'
                        onClick={() => {
                          setOffers(generateRoWJobOffers(career, rowState));
                          setEuRefreshSeed((n) => n + 1);
                        }}
                        className='px-2 py-0.5 rounded bg-[#082012] border border-emerald-400/35 text-emerald-200 font-black uppercase text-[9px] cursor-pointer'
                      >
                        Refrescar Ofertas
                      </button>
                    </div>
                    <CareerMarketTab
                      marketWindow={marketWindow}
                      careerCurrentWeek={currentWeek}
                      marketSubTab={marketSubTab}
                      setMarketSubTab={setMarketSubTab}
                      marketVacancies={adaptedVacancies}
                      career={adaptedCareerForMarket}
                      dynamicRumors={[
                        euUnlocked
                          ? `¡${career.managerName} recibe llamadas de Europa!`
                          : `Ojeadores europeos vigilan a ${myTeam.name} (${career.reputation}/45 Rep.)`,
                        `${myLeague.name}: Jornada ${myLeague.matchday}/${totalRounds}`
                      ]}
                      Shield={Shield}
                      isMarketOpen={true}
                      seasonState={{ season: seasonNumber, week: currentWeek }}
                      team={myTeam}
                      handleApplyToJob={(vac) => {
                        const targetTeams = rowState.confederations[vac.confedId]?.leagues[vac.leagueCode]?.teams || [];
                        onUpdateCareer({
                          ...career,
                          confedId: vac.confedId,
                          leagueCode: vac.leagueCode,
                          teamId: vac.rawTeam.id,
                          teamName: vac.rawTeam.name,
                          color1: vac.rawTeam.color1,
                          color2: vac.rawTeam.color2,
                          upgrades: { att: 0, opp: 0, def: 0 },
                          tactic: null,
                          morale: 75,
                          objective: computeRoWObjective(targetTeams, vac.rawTeam.id)
                        });
                        setTab('main');
                      }}
                      setPendingSigningOffer={(offer) => {
                        if (offer?.rawEuroOffer && onAcceptEuropeanOffer) {
                          onAcceptEuropeanOffer(offer.rawEuroOffer, career);
                        }
                      }}
                      rejectionDiagnostic={{
                        title: 'Sin ofertas activas de Europa',
                        message: euroBridge?.progressLabel || 'Alcanza 45+ reputación, 4 victorias o 1 título para desbloquear llamadas de Europa.'
                      }}
                      spells={[]}
                    />
                  </div>
                )}

                {/* REAL <CareerObjectivesTab /> (Objetivos | Gestión | Leyenda) */}
                {tab === 'career' && (
                  <CareerObjectivesTab
                    career={adaptedCareer}
                    team={myTeam}
                    careerSubTab={careerSubTab}
                    setCareerSubTab={setCareerSubTab}
                    coreMet={realObjectives.filter((o) => o.done || o.status === 'on_track').length}
                    coreObjectives={realObjectives}
                    boardConfidence={boardConfidence}
                    isNationalCareer={false}
                    divisionLabel={`${myLeague.name} · ${myConfedCfg.shortName}`}
                    base={baseTeamBoosted}
                    effectiveTactic={domStats}
                    activeInjury={career.activeInjury || null}
                    onSetBoardStrictness={(strictness: BoardStrictness) =>
                      onUpdateCareer({ ...career, boardStrictness: strictness })
                    }
                    moraleStatus={moraleStatus}
                    moraleArrow={moraleArrow}
                    moraleMods={moraleMods}
                    fatigueStatus={fatigueStatus}
                    fatigueArrow={fatigueArrow}
                    fatigueMods={fatigueMods}
                    onMoraleTalk={(tone?: LockerRoomTalkTone) => {
                      if ((career.moraleTalkCooldown ?? 0) > 0) return;
                      const res = applyLockerRoomTalk({
                        currentMorale: career.morale,
                        cooldown: career.moraleTalkCooldown ?? 0,
                        currentPE: career.pe,
                        tone: tone || 'motivate'
                      });
                      if (res.applied) {
                        onUpdateCareer({
                          ...career,
                          morale: res.nextMorale,
                          pe: res.nextPE,
                          moraleTalkCooldown: MORALE_TALK_COOLDOWN_MATCHES,
                          lastTalkOutcome: res.reason
                        });
                      }
                    }}
                    objectives={realObjectives}
                    position={myPosition || standings.length}
                    standings={standings}
                    onOpenTrainingModal={() => setShowTrainingModal(true)}
                    onOpenSquadTab={() => setTab('squad')}
                    onOpenTableTab={() => { setCompSubTab('table'); setTab('competitions'); }}
                    onOpenJobsTab={() => { setOffers(generateRoWJobOffers(career, rowState)); setMarketSubTab('jobs'); setTab('market'); }}
                    onOpenArchiveModal={() => setShowLegendModal(true)}
                    onOpenDeleteCareerModal={() => setConfirmReset(true)}
                    onToggleTrait={(traitId: ManagerTraitId) => {
                      const prev = career.traits || [];
                      const next = prev.includes(traitId) ? prev.filter((x) => x !== traitId) : [...prev, traitId].slice(0, 2);
                      onUpdateCareer({ ...career, traits: next });
                    }}
                    pastCareersCount={0}
                    ui={careerUi}
                  />
                )}
              </div>
            </GameModal>
          )}
        </AnimatePresence>

        {/* REAL <TrainingModal /> */}
        <TrainingModal
          isOpen={showTrainingModal}
          onClose={() => setShowTrainingModal(false)}
          team={baseTeamBoosted}
          career={adaptedCareer}
          maxLeagueStrength={14}
          onApplyStats={(newStats, peSpent) => {
            onUpdateCareer({
              ...career,
              pe: Math.max(0, career.pe - peSpent),
              upgrades: {
                att: Math.max(0, newStats.att - myTeam.att),
                opp: Math.max(0, newStats.opp - myTeam.opp),
                def: Math.max(0, newStats.def - myTeam.def)
              },
              tactic: newStats
            });
            setShowTrainingModal(false);
          }}
          ui={careerUi}
        />

        {/* REAL <TrainingDrillModal /> */}
        <TrainingDrillModal
          isOpen={showDrillModal}
          onClose={() => setShowDrillModal(false)}
          career={adaptedCareer}
          team={baseTeamBoosted}
          hasTrainedThisMatchday={hasTrainedThisMatchday}
          onRestSquad={() => {
            if (hasTrainedThisMatchday) return;
            const res = applyRestRecovery(career.fatigue ?? 0);
            onUpdateCareer({
              ...career,
              fatigue: res.nextFatigue,
              lastTrainedMatchday: myLeague.matchday,
              lastFatigueEvent: { reason: res.reason, delta: res.delta }
            });
            setShowDrillModal(false);
          }}
          onApplyDrillResult={(result) => {
            onUpdateCareer({
              ...career,
              pe: Math.max(0, career.pe + result.peGained - (result.peCost || 0)),
              lastTrainedMatchday: myLeague.matchday,
              medicalImmunityWeeks: result.newImmunityWeeks ?? career.medicalImmunityWeeks ?? 0,
              fatigue: Math.min(100, (career.fatigue ?? 0) + 5),
              activeInjury: result.injuryOccurred && !result.immunityPrevented
                ? { attr: result.affectedAttr || 'att', label: result.message || 'Molestia física', penalty: 1, weeks: 2 }
                : career.activeInjury || null,
              lastFatigueEvent: { reason: `Entreno 1D6 (${result.die})`, delta: 5 }
            });
          }}
          ui={careerUi}
        />

        {/* REAL <CareerLegendProfile /> MODAL */}
        <AnimatePresence>
          {showLegendModal && (
            <CareerLegendProfile
              career={adaptedCareer}
              team={myTeam}
              onClose={() => setShowLegendModal(false)}
              ui={careerUi}
              isModal={true}
              onOpenDeleteCareerModal={() => {
                setShowLegendModal(false);
                setConfirmReset(true);
              }}
              pastCareersCount={0}
            />
          )}
        </AnimatePresence>

        {/* REAL <CareerPressNewsModal /> */}
        <AnimatePresence>
          {showNewsModal && (
            <CareerPressNewsModal
              team={myTeam}
              isNationalCareer={false}
              season={seasonNumber}
              displayCareerWeek={currentWeek}
              wcComp={null}
              wcInfo={null}
              comp={adaptedCompForTable}
              leaguePlayed={myLeague.matchday}
              news={pressNews}
              newsFilter={newsFilter}
              setNewsFilter={setNewsFilter}
              onClose={() => setShowNewsModal(false)}
            />
          )}
        </AnimatePresence>

        {/* Confirm Reset / Change Club Modal */}
        <AnimatePresence>
          {confirmReset && (
            <GameModal
              title='Cambiar o Reiniciar Carrera'
              subtitle={`${career.managerName} · ${career.teamName}`}
              onClose={() => setConfirmReset(false)}
              maxWidth='max-w-md'
              bgKind='careerTab'
            >
              <div className='space-y-3 text-center'>
                <p className='text-xs font-bold text-slate-200'>
                  ¿Seguro que deseas finalizar tu etapa en <span className='text-amber-300'>{career.teamName}</span> y volver al selector de clubes de Resto del Mundo?
                </p>
                <div className='flex items-center justify-center gap-2'>
                  <button
                    type='button'
                    onClick={() => setConfirmReset(false)}
                    className='px-4 py-2 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-black uppercase text-white cursor-pointer'
                  >
                    Cancelar
                  </button>
                  <button
                    type='button'
                    onClick={() => {
                      onUpdateCareer(null);
                      setConfirmReset(false);
                      setTab('main');
                    }}
                    className='px-4 py-2 rounded-md bg-rose-600 hover:bg-rose-500 text-xs font-black uppercase text-white flex items-center gap-1.5 cursor-pointer'
                  >
                    <RotateCcw size={13} /> Sí, cambiar club
                  </button>
                </div>
              </div>
            </GameModal>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
