import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Award,
  Briefcase,
  Calendar,
  Globe,
  RotateCcw,
  Shield as ShieldIcon,
  TrendingDown,
  Trophy,
  X
} from 'lucide-react';
import { Shield } from '@/components/ui/GameUI';
import { ModalBackgroundLayer } from '@/components/ui/ModalBackgroundLayer';
import { useBackHandler } from '@/lib/backNavigation';
import { sortStandings } from '@/lib/leagueEngine';
import { getLocalFlagUrlForCode } from '@/lib/countries';
import {
  CONFEDERATION_CONFIGS,
  CONFEDERATION_MAP,
  ROW_CUP_SCHEDULE_WEEKS,
  ROW_TOTAL_CLUBS,
  ROW_TOTAL_LEAGUES,
  getCupNextScheduledWeek,
  getEuropeComparisonMeta,
  isRoWStateAheadOfCalendar,
  isRoWStateSyncedToCalendar,
  loadRestOfWorldStateAsync,
  loadRestOfWorldStateSync,
  resetAllRoWToCalendar,
  resolveContextualStats,
  saveRestOfWorldState,
  syncRestOfWorldToWeek,
  type ConfederationId,
  type RestOfWorldState,
  type RoWTeam,
  type RoWTie
} from '@/lib/restOfWorld';
import {
  loadClubWorldCupStateAsync,
  loadClubWorldCupStateSync,
  saveClubWorldCupState,
  type ClubWorldCupState
} from '@/lib/clubWorldCup';
import {
  createRoWCareer,
  loadRoWCareerAsync,
  loadRoWCareerSync,
  saveRoWCareer,
  type EuropeanBridgeOffer,
  type RoWCareerState
} from '@/lib/rowCareer';
import { RoWLeagueView } from '@/components/RoWLeagueView';
import { ClubWorldCupView } from '@/components/ClubWorldCupView';
import { RoWCareerFullView } from '@/components/RoWCareerFullView';

interface RestOfWorldModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentWeek?: number;
  rawCurrentWeek?: number;
  seasonNumber?: number;
  isGlobalSeasonOver?: boolean;
  onSimulateWeek?: () => void;
  onNewSeason?: () => void;
  initialConfedId?: ConfederationId;
  initialMode?: 'confed' | 'cwc' | 'career';
  europeanComps?: any;
  onAcceptEuropeanOffer?: (offer: EuropeanBridgeOffer, rowCareer: RoWCareerState) => void;
}

type ActiveTab = 'CUP' | 'PALMARES' | string;
type ModalMode = 'confed' | 'cwc' | 'career';

const PHASE_LABEL: Record<string, string> = {
  swiss: 'Fase de Liga (Suizo)',
  Dieciseisavos: 'Play-offs (5º–12º)',
  Cuartos: 'Cuartos de Final',
  Semis: 'Semifinales',
  Final: 'Gran Final',
  Terminado: 'Finalizado'
};

const FlagBadge: React.FC<{ code: string; label: string }> = ({ code, label }) => {
  const [failed, setFailed] = useState(false);
  const src = getLocalFlagUrlForCode(code);
  if (!src || failed) {
    return (
      <span className='inline-flex items-center justify-center w-5 h-3.5 rounded-[2px] bg-white/10 text-[8px] font-black text-emerald-200 uppercase shrink-0'>
        {code}
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={label}
      className='w-5 h-3.5 rounded-[2px] object-cover border border-white/15 shrink-0'
      onError={() => setFailed(true)}
    />
  );
};

const TieCard: React.FC<{
  tie: RoWTie;
  teamMap: Map<number, RoWTeam>;
  twoLegged: boolean;
}> = ({ tie, teamMap, twoLegged }) => {
  const home = tie.hId != null ? teamMap.get(tie.hId) : undefined;
  const away = tie.aId != null ? teamMap.get(tie.aId) : undefined;
  const played = tie.sh != null && tie.sa != null;
  const totalH = played ? (tie.sh ?? 0) + (twoLegged && tie.sa2 != null ? tie.sa2 : 0) : null;
  const totalA = played ? (tie.sa ?? 0) + (twoLegged && tie.sh2 != null ? tie.sh2 : 0) : null;
  const hWon = tie.winnerId != null && home && tie.winnerId === home.id;
  const aWon = tie.winnerId != null && away && tie.winnerId === away.id;

  return (
    <div className='cn-stadium-panel rounded-lg border border-emerald-400/20 px-2.5 py-2 space-y-1.5'>
      <div className='flex items-center justify-between text-[9px] font-black uppercase tracking-wider text-slate-400'>
        <span>{tie.label || tie.id}</span>
        {played && tie.penH != null && tie.penA != null && (
          <span className='text-amber-300'>Pen. {tie.penH}–{tie.penA}</span>
        )}
      </div>

      <div className='flex items-center justify-between gap-2'>
        <div className={`flex items-center gap-2 min-w-0 ${hWon ? 'text-emerald-300' : 'text-white'}`}>
          {home ? (
            <Shield color1={home.color1} color2={home.color2} initial={home.name} size='xs' />
          ) : (
            <span className='w-5 h-5 rounded-full bg-white/10 shrink-0' />
          )}
          <span className={`text-[11px] font-bold truncate ${hWon ? 'font-black' : ''}`}>
            {home?.name || 'Por definir'}
          </span>
        </div>
        <div className='flex items-center gap-1.5 shrink-0 tabular-nums text-[11px]'>
          {played && twoLegged && tie.sa2 != null && (
            <span className='text-[9px] text-slate-400'>({tie.sh}/{tie.sa2})</span>
          )}
          <span className={`min-w-[18px] text-center font-black ${hWon ? 'text-emerald-300' : 'text-slate-200'}`}>
            {totalH ?? '–'}
          </span>
        </div>
      </div>

      <div className='flex items-center justify-between gap-2'>
        <div className={`flex items-center gap-2 min-w-0 ${aWon ? 'text-emerald-300' : 'text-white'}`}>
          {away ? (
            <Shield color1={away.color1} color2={away.color2} initial={away.name} size='xs' />
          ) : (
            <span className='w-5 h-5 rounded-full bg-white/10 shrink-0' />
          )}
          <span className={`text-[11px] font-bold truncate ${aWon ? 'font-black' : ''}`}>
            {away?.name || 'Por definir'}
          </span>
        </div>
        <div className='flex items-center gap-1.5 shrink-0 tabular-nums text-[11px]'>
          {played && twoLegged && tie.sh2 != null && (
            <span className='text-[9px] text-slate-400'>({tie.sa}/{tie.sh2})</span>
          )}
          <span className={`min-w-[18px] text-center font-black ${aWon ? 'text-emerald-300' : 'text-slate-200'}`}>
            {totalA ?? '–'}
          </span>
        </div>
      </div>
    </div>
  );
};

export const RestOfWorldModal: React.FC<RestOfWorldModalProps> = ({
  isOpen,
  onClose,
  currentWeek = 1,
  rawCurrentWeek,
  seasonNumber = 1,
  isGlobalSeasonOver = false,
  onSimulateWeek,
  onNewSeason,
  initialConfedId = 'CONMEBOL',
  initialMode = 'confed',
  europeanComps,
  onAcceptEuropeanOffer
}) => {
  const [state, setState] = useState<RestOfWorldState>(() => loadRestOfWorldStateSync());
  const [cwcState, setCwcState] = useState<ClubWorldCupState>(() =>
    loadClubWorldCupStateSync(loadRestOfWorldStateSync(), europeanComps, seasonNumber)
  );
  const [rowCareer, setRowCareer] = useState<RoWCareerState | null>(() => loadRoWCareerSync());
  const [hydrated, setHydrated] = useState(false);
  const [modalMode, setModalMode] = useState<ModalMode>(initialMode);
  const [activeConfedId, setActiveConfedId] = useState<ConfederationId>(initialConfedId);
  const [activeTab, setActiveTab] = useState<ActiveTab>('CUP');
  const [cupView, setCupView] = useState<'table' | 'bracket' | 'results'>(() =>
    CONFEDERATION_MAP[initialConfedId].cupFormat === 'ko8' ? 'bracket' : 'table'
  );
  const [confirmRealign, setConfirmRealign] = useState(false);

  const safeRawWeek = Math.max(1, rawCurrentWeek ?? currentWeek ?? 1);
  const displayWeek = Math.min(42, safeRawWeek);
  const safeSeason = Math.max(1, seasonNumber || 1);

  useBackHandler(isOpen, onClose);

  useEffect(() => {
    if (!isOpen) return;
    setModalMode(initialMode);
    setActiveConfedId(initialConfedId);
    setActiveTab('CUP');
    setCupView(CONFEDERATION_MAP[initialConfedId].cupFormat === 'ko8' ? 'bracket' : 'table');
  }, [isOpen, initialConfedId, initialMode]);

  const europeanCompsRef = useRef(europeanComps);
  europeanCompsRef.current = europeanComps;

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    Promise.all([
      loadRestOfWorldStateAsync(),
      loadRoWCareerAsync()
    ]).then(async ([loaded, loadedCareer]) => {
      if (cancelled) return;
      const { state: synced, changed } = syncRestOfWorldToWeek(loaded, safeRawWeek, safeSeason, {
        isSeasonOver: isGlobalSeasonOver
      });
      if (changed) saveRestOfWorldState(synced);
      const loadedCwc = await loadClubWorldCupStateAsync(synced, europeanCompsRef.current, safeSeason);
      if (cancelled) return;
      setState(synced);
      setCwcState(loadedCwc);
      setRowCareer(loadedCareer);
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, safeRawWeek, safeSeason, isGlobalSeasonOver]);

  const updateState = (next: RestOfWorldState) => {
    setState(next);
    if (hydrated || typeof window !== 'undefined') {
      saveRestOfWorldState(next);
    }
  };

  const updateCwcState = (next: ClubWorldCupState) => {
    setCwcState(next);
    if (hydrated || typeof window !== 'undefined') {
      saveClubWorldCupState(next);
    }
  };

  const updateRowCareer = (next: RoWCareerState | null) => {
    setRowCareer(next);
    if (hydrated || typeof window !== 'undefined') {
      saveRoWCareer(next);
    }
  };

  const isAheadOfCalendar = useMemo(
    () => isRoWStateAheadOfCalendar(state, safeRawWeek, safeSeason, isGlobalSeasonOver),
    [state, safeRawWeek, safeSeason, isGlobalSeasonOver]
  );
  const isSynced = useMemo(
    () => isRoWStateSyncedToCalendar(state, safeRawWeek, safeSeason, isGlobalSeasonOver),
    [state, safeRawWeek, safeSeason, isGlobalSeasonOver]
  );

  const confedCfg = CONFEDERATION_MAP[activeConfedId];
  const confed = state.confederations[activeConfedId];
  const cup = confed.cup;
  const isKoOnly = cup.format === 'ko8';

  const cupStandings = useMemo(() => sortStandings(cup.teams), [cup.teams]);
  const cupTeamMap = useMemo(
    () => new Map<number, RoWTeam>(cup.teams.map((t) => [t.id, t])),
    [cup.teams]
  );

  const selectedLeague =
    modalMode === 'confed' && activeTab !== 'CUP' && activeTab !== 'PALMARES'
      ? confed.leagues[activeTab] || null
      : null;

  if (!isOpen) return null;

  const handleSelectConfed = (id: ConfederationId) => {
    setModalMode('confed');
    setActiveConfedId(id);
    setActiveTab('CUP');
    setConfirmRealign(false);
    setCupView(CONFEDERATION_MAP[id].cupFormat === 'ko8' ? 'bracket' : 'table');
  };

  const quotaSummary = confed.leagueOrder
    .map((code) => `${code} ${confed.leagues[code].cupQuota}`)
    .join(' · ');

  if (modalMode === 'career') {
    return (
      <RoWCareerFullView
        rowState={state}
        career={rowCareer}
        cwcState={cwcState}
        europeanComps={europeanComps}
        seasonNumber={safeSeason}
        currentWeek={displayWeek}
        onUpdateRowState={updateState}
        onUpdateCareer={updateRowCareer}
        onUpdateCwcState={updateCwcState}
        onAcceptEuropeanOffer={onAcceptEuropeanOffer}
        onBack={() => {
          if (initialMode === 'career') onClose();
          else setModalMode('confed');
        }}
        onOpenExploreRoW={(cid, code) => {
          if (cid) setActiveConfedId(cid);
          if (code) setActiveTab(code);
          setModalMode('confed');
        }}
      />
    );
  }

  return (
    <div
      className='fixed inset-0 z-[140] flex items-center justify-center p-2 sm:p-4 bg-black/75'
      onClick={onClose}
    >
      <div
        role='dialog'
        aria-modal='true'
        aria-label='Resto del mundo'
        data-testid='rest-of-world-modal'
        onClick={(e) => e.stopPropagation()}
        className='relative career-glass-ui sim-view-enter w-full max-w-6xl max-h-[93dvh] bg-[#06180d]/90 sim-modal-shell border border-emerald-400/40 rounded-xl shadow-[0_28px_70px_rgba(0,0,0,0.88)] flex flex-col overflow-hidden text-white'
      >
        <ModalBackgroundLayer
          kind={modalMode === 'cwc' ? 'training' : 'careerTab'}
        />
        {/* Header */}
        <div className='relative z-10 shrink-0 px-3.5 sm:px-5 py-2.5 bg-[#04140b]/78 border-b border-emerald-400/25 flex items-center justify-between gap-3'>
          <div className='flex items-center gap-2.5 min-w-0'>
            <div className='w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/45 flex items-center justify-center text-emerald-300 shrink-0'>
              <Globe size={17} />
            </div>
            <div className='min-w-0'>
              <div className='flex items-center gap-2 min-w-0'>
                <h2 className='text-xs sm:text-sm font-black uppercase italic tracking-wide leading-tight truncate'>
                  Resto del mundo · 5 Confederaciones
                </h2>
                <span
                  data-testid='row-sync-status-badge'
                  className={`hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] font-black uppercase tracking-wider shrink-0 tabular-nums ${
                    isAheadOfCalendar
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                      : isSynced
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                        : 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                  }`}
                >
                  <CheckCircle2 size={10} />
                  {isAheadOfCalendar ? 'Adelantado' : isSynced ? `Sinc. S.${displayWeek}/42` : `Pend. S.${displayWeek}`}
                </span>
              </div>
              <p className='text-[9.5px] font-bold text-emerald-300/85 truncate tabular-nums'>
                {ROW_TOTAL_LEAGUES} ligas · {ROW_TOTAL_CLUBS} clubes · Temporada {safeSeason} · Sem. {displayWeek}/42 · Sincronizado con Europa
              </p>
            </div>
          </div>

          <div className='flex items-center gap-1.5 sm:gap-2 shrink-0'>
            {isAheadOfCalendar && (
              confirmRealign ? (
                <div className='flex items-center gap-1'>
                  <button
                    type='button'
                    onClick={() => setConfirmRealign(false)}
                    className='h-8 px-2 rounded-md bg-white/10 hover:bg-white/20 text-[10px] font-bold uppercase cursor-pointer'
                  >
                    No
                  </button>
                  <button
                    type='button'
                    data-testid='row-confirm-realign-btn'
                    onClick={() => {
                      updateState(
                        resetAllRoWToCalendar(safeRawWeek, safeSeason, {
                          isSeasonOver: isGlobalSeasonOver
                        })
                      );
                      setConfirmRealign(false);
                    }}
                    className='h-8 px-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-[#06180d] text-[10px] font-black uppercase cursor-pointer'
                  >
                    Alinear
                  </button>
                </div>
              ) : (
                <button
                  type='button'
                  data-testid='row-realign-btn'
                  onClick={() => setConfirmRealign(true)}
                  title='Al menos una liga estaba adelantada respecto al calendario global. Realignar las 5 confederaciones con la semana actual.'
                  className='h-8 px-2.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors'
                >
                  <RotateCcw size={12} />
                  <span className='hidden sm:inline'>Alinear S.{displayWeek}</span>
                </button>
              )
            )}

            {!isAheadOfCalendar && !isSynced && (
              <button
                type='button'
                data-testid='row-sync-calendar-btn'
                onClick={() => {
                  const { state: synced } = syncRestOfWorldToWeek(state, safeRawWeek, safeSeason, {
                    isSeasonOver: isGlobalSeasonOver
                  });
                  updateState(synced);
                }}
                title={`Sincronizar las 5 confederaciones con la Semana ${displayWeek}/42`}
                className='h-8 px-2.5 rounded-md bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/45 text-cyan-200 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors tabular-nums'
              >
                <Calendar size={12} />
                Sinc. S.{displayWeek}
              </button>
            )}

            {isGlobalSeasonOver && onNewSeason && (
              <button
                type='button'
                data-testid='row-global-new-season-btn'
                data-sfx='action'
                onClick={onNewSeason}
                title={`Archivar campeones de Europa y Resto del Mundo e iniciar Temporada ${safeSeason + 1}`}
                className='cn-primary-cta h-8 px-2.5 sm:px-3 rounded-md text-[10px] font-black uppercase italic tracking-wider flex items-center gap-1.5 cursor-pointer tabular-nums'
              >
                <RotateCcw size={12} />
                <span>Temp. {safeSeason + 1}</span>
              </button>
            )}

            <button
              type='button'
              data-sfx='back'
              onClick={onClose}
              aria-label='Cerrar Resto del mundo'
              className='p-1.5 rounded-md bg-gradient-to-b from-[#23612e] to-[#123719] hover:from-[#2b7538] hover:to-[#174520] border border-[#439652]/80 text-white cursor-pointer'
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Confederation + Mundial de Clubes + Career Switcher */}
        <div className='relative z-10 shrink-0 px-3 sm:px-5 py-2 bg-[#041109]/68 border-b border-emerald-400/18 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5'>
          {CONFEDERATION_CONFIGS.map((cfg) => {
            const cState = state.confederations[cfg.id];
            const isSelected = modalMode === 'confed' && activeConfedId === cfg.id;
            return (
              <button
                key={cfg.id}
                type='button'
                data-testid={`confed-tab-${cfg.id}`}
                onClick={() => handleSelectConfed(cfg.id)}
                className={`px-2.5 py-2 rounded-lg text-left border transition-all cursor-pointer min-w-0 ${
                  isSelected
                    ? `bg-gradient-to-r ${cfg.accentBg} border-amber-300/80 shadow-md`
                    : 'bg-white/5 border-white/10 hover:bg-white/10'
                }`}
              >
                <div className='flex items-center justify-between gap-1'>
                  <span className='text-[10.5px] font-black uppercase italic text-white truncate'>
                    {cfg.name}
                  </span>
                  <span className='text-[8px] font-bold text-slate-300 tabular-nums shrink-0'>
                    T.{cState.season}
                  </span>
                </div>
                <p className='text-[8.5px] font-semibold text-emerald-200/85 truncate mt-0.5'>
                  {cfg.shortName} · {cfg.leagues.length} ligas
                </p>
              </button>
            );
          })}

          <button
            type='button'
            data-testid='row-tab-cwc'
            onClick={() => setModalMode('cwc')}
            className={`px-2.5 py-2 rounded-lg text-left border transition-all cursor-pointer min-w-0 ${
              modalMode === 'cwc'
                ? 'bg-gradient-to-r from-[#082c1a] to-[#0c3b23] border-amber-300 shadow-md'
                : 'bg-[#0b1511]/85 border-emerald-400/30 hover:bg-[#12261c]'
            }`}
          >
            <div className='flex items-center gap-1'>
              <Trophy size={11} className='text-amber-300 shrink-0' />
              <span className='text-[10.5px] font-black uppercase italic text-amber-200 truncate'>
                Mundial Clubes
              </span>
            </div>
            <p className='text-[8.5px] font-semibold text-emerald-200/85 truncate mt-0.5'>
              32 clubes · A–H · c/4T
            </p>
          </button>

          <button
            type='button'
            data-testid='row-tab-career'
            onClick={() => setModalMode('career')}
            className={`px-2.5 py-2 rounded-lg text-left border transition-all cursor-pointer min-w-0 ${
              'bg-[#241c09]/75 border-amber-400/40 hover:bg-[#33270d]'
            }`}
          >
            <div className='flex items-center gap-1'>
              <Briefcase size={11} className='text-amber-300 shrink-0' />
              <span className='text-[10.5px] font-black uppercase italic text-amber-200 truncate'>
                Modo Carrera
              </span>
            </div>
            <p className='text-[8.5px] font-semibold text-emerald-200/90 truncate mt-0.5'>
              {rowCareer ? rowCareer.teamName : '310 clubes disp.'}
            </p>
          </button>
        </div>

        {/* League & Cup tabs for selected confederation */}
        {modalMode === 'confed' && (
          <div className='relative z-10 shrink-0 px-3 sm:px-5 py-2 bg-[#04120a]/62 border-b border-white/10 flex items-center gap-1.5 overflow-x-auto custom-scrollbar'>
            <button
              type='button'
              onClick={() => setActiveTab('CUP')}
              className={`px-3 py-1.5 rounded-md text-[10.5px] font-black uppercase italic tracking-wide flex items-center gap-1.5 whitespace-nowrap cursor-pointer border transition-colors ${
                activeTab === 'CUP'
                  ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Trophy size={12} />
              {confedCfg.cupShortName} ({confedCfg.cupTargetSize})
            </button>

            {confed.leagueOrder.map((code) => {
              const lg = confed.leagues[code];
              const isSelected = activeTab === code;
              return (
                <button
                  key={code}
                  type='button'
                  data-testid={`row-league-tab-${code}`}
                  onClick={() => setActiveTab(code)}
                  className={`px-2.5 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wide flex items-center gap-1.5 whitespace-nowrap cursor-pointer border transition-colors ${
                    isSelected
                      ? 'bg-emerald-600/30 border-emerald-400 text-white'
                      : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <FlagBadge code={lg.flagCode} label={lg.country} />
                  <span>{lg.shortName}</span>
                  <span className='text-[9px] text-emerald-300/80 tabular-nums'>
                    {lg.matchday}/{lg.schedule.length}
                  </span>
                </button>
              );
            })}

            <button
              type='button'
              onClick={() => setActiveTab('PALMARES')}
              className={`px-2.5 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wide flex items-center gap-1.5 whitespace-nowrap cursor-pointer border transition-colors ${
                activeTab === 'PALMARES'
                  ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Award size={12} />
              Palmarés ({confed.palmares.length})
            </button>
          </div>
        )}

        {/* Body */}
        <div className='relative z-10 flex-1 min-h-0 overflow-y-auto custom-scrollbar p-3 sm:p-4 space-y-3'>
          {modalMode === 'cwc' && (
            <ClubWorldCupView
              state={cwcState}
              currentSeason={safeSeason}
              highlightClubName={rowCareer?.teamName ?? null}
            />
          )}

          {modalMode === 'confed' && activeTab === 'CUP' && (
            <>
              <div className={`rounded-lg bg-gradient-to-r ${confedCfg.accentBg} border border-amber-400/25 p-3 flex flex-col md:flex-row md:items-center justify-between gap-3`}>
                <div className='space-y-1 min-w-0'>
                  <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
                    <span className='text-xs sm:text-sm font-black uppercase italic text-amber-300'>
                      {confedCfg.cupName} · {PHASE_LABEL[cup.phase] || cup.phase}
                    </span>
                    {cup.phase === 'swiss' && (
                      <span className='text-[10px] font-bold text-emerald-300 tabular-nums'>
                        · Jornada {cup.matchday}/{cup.swissSchedule.length}
                      </span>
                    )}
                    {(() => {
                      const nextW = getCupNextScheduledWeek(cup);
                      if (nextW == null) {
                        return (
                          <span className='px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/35 text-[9px] font-black uppercase text-emerald-200'>
                            Finalizado
                          </span>
                        );
                      }
                      const isThisWeek = !isGlobalSeasonOver && nextW === displayWeek;
                      return (
                        <span
                          className={`px-1.5 py-0.5 rounded border text-[9px] font-black uppercase tabular-nums ${
                            isThisWeek
                              ? 'bg-amber-500/25 border-amber-400/50 text-amber-200'
                              : 'bg-cyan-500/20 border-cyan-400/35 text-cyan-200'
                          }`}
                        >
                          {isThisWeek ? `Esta semana (S.${nextW})` : `Próx. fecha: Sem. ${nextW}`}
                        </span>
                      );
                    })()}
                  </div>
                  <p className='text-[10px] font-semibold text-slate-200'>
                    Cupos garantizados ({confedCfg.cupTargetSize}):{' '}
                    <span className='text-white font-bold'>{quotaSummary}</span>
                    <span className='text-cyan-200/80'>
                      {' '}· Fechas: S.{ROW_CUP_SCHEDULE_WEEKS[cup.format].join(', S.')}
                    </span>
                  </p>
                  {cup.champion && (
                    <p className='text-[11px] font-black text-amber-300 flex items-center gap-1.5'>
                      <Trophy size={13} />
                      Campeón: {cup.champion}
                      {cup.runnerUp ? ` · Subcampeón: ${cup.runnerUp}` : ''}
                    </p>
                  )}
                </div>

                <div className='flex flex-wrap items-center gap-2 shrink-0'>
                  <span className='px-2.5 py-1.5 rounded-md bg-black/40 border border-emerald-400/25 text-[9.5px] font-bold text-emerald-200 flex items-center gap-1.5'>
                    <Calendar size={12} className='text-cyan-300 shrink-0' />
                    Sincronizado con calendario oficial
                  </span>
                </div>
              </div>

              {!isKoOnly && (
                <div className='flex items-center gap-1.5'>
                  {(['table', 'bracket', 'results'] as const).map((v) => (
                    <button
                      key={v}
                      type='button'
                      onClick={() => setCupView(v)}
                      className={`px-3 py-1 rounded-md text-[10px] font-black uppercase tracking-wider cursor-pointer border ${
                        cupView === v
                          ? 'bg-emerald-600/35 border-emerald-400/80 text-white'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {v === 'table' ? `Tabla (${confedCfg.cupTargetSize})` : v === 'bracket' ? 'Llaves' : 'Resultados'}
                    </button>
                  ))}
                </div>
              )}

              {!isKoOnly && cupView === 'table' && (
                <div className='cn-stadium-panel rounded-xl border border-emerald-400/22 p-2.5 sm:p-3 space-y-2 shadow-xl'>
                  <div className='bg-[#0b1511]/88 rounded-lg border border-emerald-400/22 max-h-[58dvh] overflow-auto overscroll-x-contain custom-scrollbar relative pb-1'>
                    <table className='w-full text-left border-collapse min-w-[680px]'>
                      <thead className='sticky top-0 z-30 bg-[#0a2215]'>
                        <tr className='bg-[#0a2215] border-b border-emerald-400/25 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[#d9e4dd]'>
                          <th className='sticky top-0 left-0 z-50 bg-[#0a2215] px-1.5 py-2 text-center w-[38px] min-w-[38px]'>#</th>
                          <th className='sticky top-0 left-[38px] z-50 bg-[#0a2215] px-2 py-2 min-w-[185px] border-r border-white/10'>Club</th>
                          <th className='sticky top-0 z-30 bg-[#0a2215] px-1.5 py-2 w-14 text-center'>Liga</th>
                          <th className='sticky top-0 z-30 bg-[#0a2215] px-1.5 py-2 w-20 text-center' title='Ataque / Oportunidades / Defensa'>A/O/D</th>
                          <th className='sticky top-0 z-30 bg-[#0a2215] px-1.5 py-2 w-24 text-center' title='Equivalencia frente a ligas europeas'>Nivel EU</th>
                          <th className='sticky top-0 z-30 bg-[#0a2215] px-1.5 py-2 w-9 text-center'>PJ</th>
                          <th className='sticky top-0 z-30 bg-[#0a2215] px-1.5 py-2 w-9 text-center text-[#22c55e]'>G</th>
                          <th className='sticky top-0 z-30 bg-[#0a2215] px-1.5 py-2 w-9 text-center'>E</th>
                          <th className='sticky top-0 z-30 bg-[#0a2215] px-1.5 py-2 w-9 text-center text-rose-300'>P</th>
                          <th className='sticky top-0 z-30 bg-[#0a2215] px-2 py-2 w-12 text-center text-amber-300'>PTS</th>
                          <th className='sticky top-0 z-30 bg-[#0a2215] px-1.5 py-2 w-11 text-center'>DG</th>
                          <th className='sticky top-0 z-30 bg-[#0a2215] px-1.5 py-2 w-10 text-center'>GF</th>
                          <th className='sticky top-0 z-30 bg-[#0a2215] px-1.5 py-2 w-10 text-center'>GC</th>
                        </tr>
                      </thead>
                      <tbody className='divide-y divide-white/[0.06] text-[10.5px]'>
                        {cupStandings.map((team, idx) => {
                          const pos = idx + 1;
                          const isUser = rowCareer && rowCareer.teamName === team.name;
                          const cupEff = resolveContextualStats(team, 'confederation');
                          const euMeta = getEuropeComparisonMeta(cupEff.att, cupEff.opp, cupEff.def);
                          const dg = team.gf - team.ga;
                          const isTop4 = pos <= 4;
                          const isPlayoff = pos > 4 && pos <= 12;
                          const stickyBg = isUser
                            ? 'bg-[#064e3b]'
                            : isTop4
                              ? 'bg-[#0c2118]'
                              : isPlayoff
                                ? 'bg-[#0c1b24]'
                                : idx % 2 === 1
                                  ? 'bg-[#121c18]'
                                  : 'bg-[#0b1511]';
                          const rowBg = isUser
                            ? 'bg-[#064e3b]/80'
                            : isTop4
                              ? 'bg-[#0c2118]/90 hover:bg-[#17211d]'
                              : isPlayoff
                                ? 'bg-[#0c1b24]/90 hover:bg-[#17211d]'
                                : idx % 2 === 1
                                  ? 'bg-[#121c18] hover:bg-[#17211d]'
                                  : 'bg-[#0b1511] hover:bg-[#17211d]';
                          const markerClass = isTop4 ? 'bg-emerald-400' : isPlayoff ? 'bg-sky-400' : 'bg-transparent';
                          const rankClass = isTop4 ? 'text-emerald-300' : isPlayoff ? 'text-sky-300' : 'text-slate-400';

                          return (
                            <tr key={team.id} className={`${rowBg} transition-colors`}>
                              <td className={`sticky left-0 z-20 ${stickyBg} px-1.5 py-1.5 text-center w-[38px] min-w-[38px]`}>
                                <div className='flex items-center justify-center gap-1'>
                                  <span className={`w-[2.5px] h-3.5 rounded-full shrink-0 ${markerClass}`} />
                                  <span className={`text-[10px] font-black tabular-nums w-[14px] text-right ${rankClass}`}>{pos}</span>
                                </div>
                              </td>
                              <td className={`sticky left-[38px] z-20 ${stickyBg} px-2 py-1.5 border-r border-white/10`}>
                                <div className='flex items-center gap-1.5 min-w-0'>
                                  <Shield color1={team.color1} color2={team.color2} initial={team.name} size='xs' />
                                  <span className={`text-[10.5px] font-bold uppercase truncate ${isUser ? 'text-amber-300' : 'text-white'}`}>
                                    {team.name}
                                  </span>
                                  {pos === 1 && <Trophy size={10} className='text-amber-400 shrink-0' />}
                                  {isUser && <span className='text-[8.5px] font-black uppercase text-[#22c55e] shrink-0'>TÚ</span>}
                                </div>
                              </td>
                              <td className='py-1.5 px-1.5 text-center'>
                                <span className='text-[9.5px] font-black uppercase text-emerald-300/90'>{team.league}</span>
                              </td>
                              <td className='py-1.5 px-1.5 text-center tabular-nums text-[10px] font-bold text-slate-200'>
                                <span
                                  title={cupEff.isNerfed ? `Base local ${cupEff.baseAtt}/${cupEff.baseOpp}/${cupEff.baseDef} → Copa ${cupEff.att}/${cupEff.opp}/${cupEff.def} (${cupEff.nerfDelta})` : 'Sin ajuste'}
                                  className={cupEff.isNerfed ? 'inline-flex items-center gap-0.5 text-rose-200' : ''}
                                >
                                  {cupEff.isNerfed && <TrendingDown size={9} />}
                                  {cupEff.att}/{cupEff.opp}/{cupEff.def}
                                </span>
                              </td>
                              <td className='py-1.5 px-1.5 text-center'>
                                <span
                                  title={`OVR ${euMeta.total}/14 · ${euMeta.tierLabel}`}
                                  className={`inline-block px-1.5 py-0.5 rounded border text-[8.5px] font-black uppercase whitespace-nowrap ${euMeta.colorCls}`}
                                >
                                  {euMeta.shortLabel} · {euMeta.total}
                                </span>
                              </td>
                              <td className='py-1.5 px-1.5 text-center font-bold tabular-nums text-slate-200'>{team.p}</td>
                              <td className='py-1.5 px-1.5 text-center font-bold tabular-nums text-emerald-300'>{team.w}</td>
                              <td className='py-1.5 px-1.5 text-center font-bold tabular-nums text-slate-300'>{team.d}</td>
                              <td className='py-1.5 px-1.5 text-center font-bold tabular-nums text-rose-300'>{team.l}</td>
                              <td className='py-1.5 px-2 text-center font-black tabular-nums text-emerald-400 text-[11px]'>{team.pts}</td>
                              <td className={`py-1.5 px-1.5 text-center font-bold tabular-nums ${dg > 0 ? 'text-emerald-300' : dg < 0 ? 'text-rose-300' : 'text-slate-400'}`}>
                                {dg > 0 ? `+${dg}` : dg}
                              </td>
                              <td className='py-1.5 px-1.5 text-center font-semibold tabular-nums text-slate-300'>{team.gf}</td>
                              <td className='py-1.5 px-1.5 text-center font-semibold tabular-nums text-slate-400'>{team.ga}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div className='flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[9.5px] sm:text-[10px] font-semibold text-slate-300'>
                    <div className='flex flex-wrap items-center gap-x-3.5 gap-y-1'>
                      <span className='flex items-center gap-1.5'>
                        <span className='w-2 h-2 rounded-xs bg-emerald-400' />
                        <span className='font-bold text-white tabular-nums'>1º–4º</span>
                        <span className='text-slate-400'>Directo a Cuartos</span>
                      </span>
                      <span className='flex items-center gap-1.5'>
                        <span className='w-2 h-2 rounded-xs bg-sky-400' />
                        <span className='font-bold text-white tabular-nums'>5º–12º</span>
                        <span className='text-slate-400'>Play-offs (ida y vuelta)</span>
                      </span>
                    </div>
                    <span className='text-slate-400 text-[9px]'>G: Victoria · E: Empate · P: Derrota</span>
                  </div>
                </div>
              )}

              {(isKoOnly || cupView === 'bracket') && (
                <div className='space-y-3'>
                  {!cup.bracket ? (
                    <div className='rounded-lg border border-white/10 bg-black/30 p-6 text-center text-xs font-bold text-slate-300'>
                      Completa las {cup.swissSchedule.length} jornadas de la Fase de Liga para sortear las eliminatorias.
                    </div>
                  ) : (
                    <div className={`grid grid-cols-1 md:grid-cols-2 ${isKoOnly ? 'lg:grid-cols-3' : 'lg:grid-cols-4'} gap-3`}>
                      {!isKoOnly && cup.bracket.Dieciseisavos.length > 0 && (
                        <div className='space-y-2'>
                          <h3 className='text-[10px] font-black uppercase tracking-wider text-sky-300'>
                            Play-offs (5º–12º)
                          </h3>
                          {cup.bracket.Dieciseisavos.map((tie) => (
                            <TieCard key={tie.id} tie={tie} teamMap={cupTeamMap} twoLegged />
                          ))}
                        </div>
                      )}
                      <div className='space-y-2'>
                        <h3 className='text-[10px] font-black uppercase tracking-wider text-emerald-300'>
                          Cuartos de Final
                        </h3>
                        {cup.bracket.Cuartos.map((tie) => (
                          <TieCard key={tie.id} tie={tie} teamMap={cupTeamMap} twoLegged />
                        ))}
                      </div>
                      <div className='space-y-2'>
                        <h3 className='text-[10px] font-black uppercase tracking-wider text-amber-300'>
                          Semifinales
                        </h3>
                        {cup.bracket.Semis.map((tie) => (
                          <TieCard key={tie.id} tie={tie} teamMap={cupTeamMap} twoLegged />
                        ))}
                      </div>
                      <div className='space-y-2'>
                        <h3 className='text-[10px] font-black uppercase tracking-wider text-amber-200'>
                          Gran Final
                        </h3>
                        {cup.bracket.Final.map((tie) => (
                          <TieCard key={tie.id} tie={tie} teamMap={cupTeamMap} twoLegged={false} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {!isKoOnly && cupView === 'results' && (
                <div className='space-y-2.5'>
                  {cup.history.length === 0 ? (
                    <div className='rounded-lg border border-white/10 bg-black/30 p-6 text-center text-xs font-bold text-slate-300'>
                      Aún no se han jugado partidos en esta edición.
                    </div>
                  ) : (
                    cup.history.map((rd) => (
                      <div key={rd.round} className='rounded-lg border border-white/10 bg-black/30 overflow-hidden'>
                        <div className='px-3 py-1.5 bg-white/5 border-b border-white/10 text-[10px] font-black uppercase tracking-wider text-emerald-300'>
                          Jornada {rd.round}
                        </div>
                        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-white/5'>
                          {rd.results.map((r, i) => {
                            const h = cupTeamMap.get(r.homeId);
                            const a = cupTeamMap.get(r.awayId);
                            return (
                              <div key={i} className='bg-[#071a0f] px-2.5 py-2 flex items-center justify-between gap-2 text-[10.5px]'>
                                <div className='flex items-center gap-1.5 min-w-0 flex-1'>
                                  {h && <Shield color1={h.color1} color2={h.color2} initial={h.name} size='xs' />}
                                  <span className='truncate font-bold'>{r.homeName}</span>
                                </div>
                                <span className='px-1.5 py-0.5 rounded bg-black/50 font-black tabular-nums text-emerald-200 shrink-0'>
                                  {r.sh}–{r.sa}
                                </span>
                                <div className='flex items-center justify-end gap-1.5 min-w-0 flex-1'>
                                  <span className='truncate font-bold text-right'>{r.awayName}</span>
                                  {a && <Shield color1={a.color1} color2={a.color2} initial={a.name} size='xs' />}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}

          {modalMode === 'confed' && selectedLeague && (
            <RoWLeagueView
              key={`${activeConfedId}_${selectedLeague.code}`}
              league={selectedLeague}
              confedCfg={confedCfg}
              userTeamId={rowCareer && rowCareer.confedId === activeConfedId && rowCareer.leagueCode === selectedLeague.code ? rowCareer.teamId : null}
              onStartCareerWithClub={(team) => {
                const created = createRoWCareer({
                  managerName: rowCareer?.managerName || 'Míster',
                  rowState: state,
                  confedId: activeConfedId,
                  leagueCode: selectedLeague.code,
                  teamId: team.id
                });
                if (created) {
                  updateRowCareer(created);
                  setModalMode('career');
                }
              }}
              onOpenCareerMatch={() => setModalMode('career')}
            />
          )}

          {modalMode === 'confed' && activeTab === 'PALMARES' && (
            <div className='space-y-2.5'>
              {confed.palmares.length === 0 ? (
                <div className='rounded-lg border border-white/10 bg-black/30 p-8 text-center space-y-2'>
                  <ShieldIcon size={24} className='mx-auto text-emerald-400/60' />
                  <p className='text-xs font-bold text-slate-300'>
                    Cuando cierres la temporada global e inicies la{' '}
                    <span className='text-amber-300'>Temporada {safeSeason + 1}</span>, se archivarán aquí automáticamente los campeones de {confedCfg.name}.
                  </p>
                </div>
              ) : (
                confed.palmares.map((entry) => (
                  <div
                    key={entry.season}
                    className='rounded-lg border border-white/10 bg-black/35 p-3 space-y-2'
                  >
                    <div className='flex flex-wrap items-center justify-between gap-2'>
                      <h3 className='text-xs font-black uppercase italic text-amber-300'>
                        Temporada {entry.season}
                      </h3>
                      {entry.cupWinner && (
                        <span className='text-[11px] font-black text-white flex items-center gap-1'>
                          <Trophy size={12} className='text-amber-300' />
                          {confedCfg.cupName}: {entry.cupWinner}
                        </span>
                      )}
                    </div>
                    <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 text-[10px]'>
                      {confed.leagueOrder.map((code) => {
                        const champ = entry.leagueChampions[code];
                        if (!champ) return null;
                        return (
                          <div key={code} className='rounded bg-white/5 px-2 py-1.5 border border-white/5'>
                            <div className='text-[8.5px] font-black uppercase text-emerald-300'>
                              {confed.leagues[code]?.shortName || code}
                            </div>
                            <div className='font-bold text-white truncate'>{champ}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
