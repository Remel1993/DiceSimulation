import React, { useMemo, useState, useEffect, useRef } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  ChevronLeft, Dices, Target, FileSignature, ShieldPlus, Upload, Palette, Trash2, Sparkles, Globe
} from 'lucide-react';
import {
  CONTRACT_SEASONS,
  getContractObjectivesForTeam,
  BOARD_STRICTNESS_OPTIONS,
  type BoardStrictness
} from '@/lib/career';
import { FmManagerIcon, FmTrophyLaurelIcon } from '@/components/ui/FmIcons';
import { GameColorSwatch } from '@/components/ui/GamePickers';
import { useBackHandler } from '@/lib/backNavigation';
import {
  dismissMobileKeyboard,
  isKeyboardCancelEvent,
  isKeyboardCommitEvent
} from '@/lib/mobileKeyboard';
import { CareerHistoryArchiveModal } from '@/components/CareerHistoryArchiveModal';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { buildStarterDrawPool, drawLuckyStarterClub, getTeamStrength, type LuckyStarterCandidate } from '@/lib/careerDraw';
import { MusicTriggerButton } from '@/components/MusicPlayer';
import { getTeamCode } from '@/lib/teamCodes';
import {
  CUSTOM_CLUB_BUDGET,
  CUSTOM_CLUB_STAT_MIN,
  CUSTOM_CLUB_STAT_MAX,
  DEFAULT_CREST_STYLE,
  CREST_COLOR_PRESETS,
  CREST_SHAPE_OPTIONS as SHAPE_OPTIONS,
  CREST_PATTERN_OPTIONS as PATTERN_OPTIONS,
  CREST_SYMBOL_OPTIONS as SYMBOL_OPTIONS,
  sanitizeCustomClubStats,
  pickReplacementTargetForCustomClub,
  compressClubLogoFile,
  type CustomCrestStyle,
  type CustomClubConfig
} from '@/lib/customClubCrests';
import { Panel, ConfirmSignModal } from './CareerSharedUI';

export interface CareerSelectViewProps {
  comps: any;
  candidates: any[];
  leagueName?: string;
  onBack: () => void;
  onStart: (teamId: any, managerName: string, compId: string, boardStrictness: BoardStrictness) => void;
  onStartCustomClub?: (config: CustomClubConfig, managerName: string, boardStrictness: BoardStrictness) => void;
  onOpenRestOfWorldCareer?: () => void;
  pastCareers?: any[];
  onDeletePastCareer?: (idOrIndex: string | number) => void;
  ui: any;
}

export const CareerSelectView: React.FC<CareerSelectViewProps> = ({
  comps,
  candidates,
  leagueName,
  onBack,
  onStart,
  onStartCustomClub,
  onOpenRestOfWorldCareer,
  pastCareers = [],
  onDeletePastCareer,
  ui
}) => {
  const { Shield } = ui;
  const [mode, setMode] = useState<'draw' | 'create'>('draw');
  const [manager, setManager] = useState('');
  const [boardStrictness, setBoardStrictness] = useState<BoardStrictness>('exigente');
  const [drawnCandidate, setDrawnCandidate] = useState<LuckyStarterCandidate | null>(null);
  const [isRolling, setIsRolling] = useState(false);
  const [rollingCandidate, setRollingCandidate] = useState<LuckyStarterCandidate | null>(null);
  const [leagueFilter, setLeagueFilter] = useState<string>('ALL');
  const [confirming, setConfirming] = useState(false);
  const [showArchiveModal, setShowArchiveModal] = useState(false);

  // Estado para "Fundar Mi Club"
  const [customName, setCustomName] = useState('');
  const [customCode, setCustomCode] = useState('');
  const [customCompId, setCustomCompId] = useState('L1');
  const [customStats, setCustomStats] = useState({ att: 2, opp: 3, def: 2 });
  const [customColor1, setCustomColor1] = useState(CREST_COLOR_PRESETS[0].color1);
  const [customColor2, setCustomColor2] = useState(CREST_COLOR_PRESETS[0].color2);
  const [customCrestStyle, setCustomCrestStyle] = useState<CustomCrestStyle>({ ...DEFAULT_CREST_STYLE });
  const [customLogoUrl, setCustomLogoUrl] = useState<string | null>(null);
  const [crestEditorTab, setCrestEditorTab] = useState<'design' | 'upload'>('design');
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useBackHandler(confirming, () => setConfirming(false));
  useBackHandler(showArchiveModal, () => setShowArchiveModal(false));

  const starterPool = useMemo(() => {
    const built = buildStarterDrawPool(comps);
    if (built.length > 0) return built;
    const fallbackList = (candidates || []).filter(Boolean);
    if (fallbackList.length === 0) return [];
    const maxStrength = fallbackList.reduce((m: number, t: any) => Math.max(m, getTeamStrength(t)), getTeamStrength(fallbackList[0]));
    const raw = fallbackList.map((t: any, idx: number) => ({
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
    const totalW = raw.reduce((s: number, r: any) => s + r.weight, 0);
    return raw.map((r: any) => ({ ...r, probability: totalW > 0 ? r.weight / totalW : 1 / raw.length }));
  }, [comps, candidates, leagueName]);

  const creatableLeagues = useMemo(() => {
    if (!comps || typeof comps !== 'object') return [];
    return Object.entries(comps)
      .filter(([, c]: any) => c?.type === 'league' && ((Array.isArray(c.teams3) && c.teams3.length > 0) || (Array.isArray(c.teams2) && c.teams2.length > 0)))
      .map(([id, c]: any) => {
        const hasDiv3 = Array.isArray(c.teams3) && c.teams3.length > 0;
        const pool = hasDiv3 ? c.teams3 : c.teams2;
        return {
          id,
          name: c.name || id,
          div: (hasDiv3 ? 3 : 2) as 2 | 3,
          totalTeams: pool.length,
          totalRounds: Math.max(2, (pool.length - 1) * 2),
          replacement: pickReplacementTargetForCustomClub(pool)
        };
      });
  }, [comps]);

  useEffect(() => {
    if (creatableLeagues.length > 0 && !creatableLeagues.some(l => l.id === customCompId)) {
      setCustomCompId(creatableLeagues[0].id);
    }
  }, [creatableLeagues, customCompId]);

  const selectedLeagueEntry = useMemo(
    () => creatableLeagues.find(l => l.id === customCompId) || creatableLeagues[0] || null,
    [creatableLeagues, customCompId]
  );

  const sanitizedCustomStats = useMemo(() => sanitizeCustomClubStats(customStats), [customStats]);
  const usedStatPoints = sanitizedCustomStats.att + sanitizedCustomStats.opp + sanitizedCustomStats.def;
  const remainingStatPoints = Math.max(0, CUSTOM_CLUB_BUDGET - usedStatPoints);

  const resolvedCustomCode = useMemo(() => {
    const clean = customCode.trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
    if (clean.length === 3) return clean;
    return getTeamCode(customName.trim() || 'Club');
  }, [customCode, customName]);

  const previewCustomTeam = useMemo(() => ({
    id: selectedLeagueEntry?.replacement?.id ?? 999,
    name: customName.trim() || 'Tu Nuevo Club',
    code: resolvedCustomCode,
    att: sanitizedCustomStats.att,
    opp: sanitizedCustomStats.opp,
    def: sanitizedCustomStats.def,
    color1: customColor1,
    color2: customColor2,
    isFlag: false,
    isCustom: true,
    logoUrl: customLogoUrl,
    crestStyle: customCrestStyle
  }), [selectedLeagueEntry, customName, resolvedCustomCode, sanitizedCustomStats, customColor1, customColor2, customLogoUrl, customCrestStyle]);

  const customObjectives = useMemo(() => {
    if (!selectedLeagueEntry) return [];
    return getContractObjectivesForTeam({
      team: previewCustomTeam,
      div: selectedLeagueEntry.div || 3,
      tier: 1,
      totalTeams: selectedLeagueEntry.totalTeams || 20,
      coachRep: 10,
      totalRounds: selectedLeagueEntry.totalRounds || 38,
      compId: selectedLeagueEntry.id
    });
  }, [previewCustomTeam, selectedLeagueEntry]);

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
      div: 3,
      tier: 1,
      totalTeams: drawnCandidate.totalTeams || 20,
      coachRep: 10,
      totalRounds: drawnCandidate.totalRounds || 38,
      compId: drawnCandidate.compId
    });
  }, [drawnCandidate]);

  const handleDrawClub = () => {
    if (isRolling || starterPool.length === 0) return;
    setConfirming(false);
    setIsRolling(true);
  };

  const handleAttrChange = (field: 'att' | 'opp' | 'def', delta: 1 | -1) => {
    setCustomStats(prev => {
      const cur = prev[field];
      const nextVal = cur + delta;
      if (nextVal < CUSTOM_CLUB_STAT_MIN || nextVal > CUSTOM_CLUB_STAT_MAX) return prev;
      const nextTotal = prev.att + prev.opp + prev.def + delta;
      if (nextTotal > CUSTOM_CLUB_BUDGET) return prev;
      return { ...prev, [field]: nextVal };
    });
  };

  const handleLogoFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadBusy(true);
    setUploadError(null);
    try {
      const compressed = await compressClubLogoFile(file);
      setCustomLogoUrl(compressed);
      setCrestEditorTab('upload');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'No se pudo procesar la imagen.');
    } finally {
      setUploadBusy(false);
    }
  };

  const canFoundClub = Boolean(
    onStartCustomClub &&
    selectedLeagueEntry?.replacement &&
    customName.trim().length >= 2 &&
    usedStatPoints <= CUSTOM_CLUB_BUDGET
  );

  return (
    <div className='h-full min-h-0 flex flex-col px-2.5 sm:px-4 py-1.5 gap-1.5 overflow-hidden'>
      <div className='flex items-center justify-between px-2.5 py-1.5 cn-stadium-panel rounded-lg shrink-0 gap-2'>
        <div className='flex items-center gap-2 min-w-0'>
          <button data-sfx='back' onClick={onBack} aria-label='Volver al menú principal' className='p-1.5 bg-[#082012]/60 hover:bg-[#0d311c]/80 rounded-md active:scale-95 transition-transform border border-emerald-400/25 text-slate-200 hover:text-amber-200 shrink-0'><ChevronLeft size={15} /></button>
          <div className='w-7 h-7 rounded-md bg-amber-500/15 border border-amber-400/35 flex items-center justify-center shrink-0'>
            <FmManagerIcon size={16} className='text-amber-300' />
          </div>
          <div className='min-w-0'>
            <h2 className='text-sm sm:text-base font-black italic uppercase text-transparent bg-clip-text bg-gradient-to-r from-white via-amber-100 to-amber-300 drop-shadow-md leading-tight break-words'>Modo Carrera</h2>
            <p className='text-[8.5px] font-bold uppercase tracking-widest text-cyan-300 leading-tight break-words'>
              {mode === 'create'
                ? `Fundar Club · ${selectedLeagueEntry?.div || 3}ª División (${creatableLeagues.length || 8} Ligas)`
                : `Sorteo de Club · 3ª División (${leagueTabs.length || 8} Ligas)`}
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

      {/* Selector de modo: Sorteo 3ª Div vs Fundar Mi Club vs Resto del Mundo */}
      {(onStartCustomClub || onOpenRestOfWorldCareer) && (
        <div className={`grid gap-1.5 shrink-0 ${onStartCustomClub && onOpenRestOfWorldCareer ? 'grid-cols-3' : 'grid-cols-2'}`}>
          <button
            type='button'
            onClick={() => { setConfirming(false); setMode('draw'); }}
            className={`py-1.5 px-2 rounded-md text-[9.5px] font-black uppercase tracking-wider border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              mode === 'draw'
                ? 'bg-[#241c09] text-amber-200 border-amber-400/60 shadow-md'
                : 'bg-[#041109]/80 text-slate-300 border-emerald-400/20 hover:text-white'
            }`}
          >
            <Dices size={13} className='shrink-0' />
            Sorteo 3ª Div
          </button>
          {onStartCustomClub && (
            <button
              type='button'
              onClick={() => { setConfirming(false); setMode('create'); }}
              className={`py-1.5 px-2 rounded-md text-[9.5px] font-black uppercase tracking-wider border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                mode === 'create'
                  ? 'bg-[#0d331d] text-emerald-200 border-emerald-400/60 shadow-md'
                  : 'bg-[#041109]/80 text-slate-300 border-emerald-400/20 hover:text-white'
              }`}
            >
              <ShieldPlus size={13} className='shrink-0' />
              Fundar Mi Club
            </button>
          )}
          {onOpenRestOfWorldCareer && (
            <button
              type='button'
              data-testid='career-select-row-btn'
              onClick={onOpenRestOfWorldCareer}
              className='py-1.5 px-2 rounded-md text-[9.5px] font-black uppercase tracking-wider border flex items-center justify-center gap-1.5 transition-all cursor-pointer bg-sky-950/70 text-sky-200 border-sky-400/45 hover:bg-sky-900/70 hover:text-white shadow-sm'
            >
              <Globe size={13} className='shrink-0' />
              Resto del Mundo
            </button>
          )}
        </div>
      )}

      <div className='flex-1 min-h-0 flex flex-col gap-2 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar pr-0.5 land:overflow-hidden land:pr-0 land:grid land:grid-cols-12 land:grid-rows-[minmax(0,1fr)]'>
        {/* COLUMNA IZQUIERDA: DATOS DEL TÉCNICO + RESUMEN + CTA */}
        <div className='land:col-span-5 shrink-0 land:h-full land:min-h-0 flex flex-col gap-1.5 land:overflow-hidden'>
          <div className='land:flex-1 land:min-h-0 land:overflow-y-auto land:overscroll-y-contain land:touch-pan-y custom-scrollbar space-y-1.5 land:pr-0.5 pb-0.5'>
            <Panel className='p-2 shortland:p-1.5'>
              <div className='flex items-center justify-between gap-2 mb-1 shortland:mb-0.5'>
                <label htmlFor='career-manager-input' className='text-[9.5px] font-black uppercase tracking-widest text-slate-300'>
                  Nombre del técnico
                </label>
                <span className='text-[9px] font-black uppercase text-sky-400'>3ª Div · Tier 1</span>
              </div>
              <input
                id='career-manager-input'
                type='text'
                enterKeyHint='done'
                autoComplete='off'
                value={manager}
                onChange={e => setManager(e.target.value)}
                onKeyDown={e => {
                  if (isKeyboardCommitEvent(e) || isKeyboardCancelEvent(e)) {
                    e.preventDefault();
                    dismissMobileKeyboard(e.currentTarget);
                  }
                }}
                placeholder='Tu nombre'
                className='w-full bg-[#041109]/85 border border-emerald-400/25 rounded-md px-2.5 py-1.5 shortland:py-1 text-xs font-bold text-white placeholder:text-slate-500 outline-none focus:border-amber-400'
              />
              <div className='mt-2 pt-1.5 border-t border-emerald-400/15 space-y-1'>
                <div className='flex items-center justify-between gap-2'>
                  <span className='text-[9.5px] font-black uppercase tracking-widest text-slate-300'>
                    Exigencia de Directiva
                  </span>
                  <span className='text-[9px] font-bold text-amber-300/95 leading-tight break-words text-right'>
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
                        className={`py-1 px-1.5 rounded-sm text-[9.5px] font-black uppercase tracking-wider border transition-all cursor-pointer ${
                          active
                            ? opt.id === 'implacable'
                              ? 'bg-[#2b0c14] text-rose-200 border-rose-400/55 shadow-sm'
                              : opt.id === 'exigente'
                              ? 'bg-[#241c09] text-amber-200 border-amber-400/55 shadow-sm'
                              : 'bg-[#0c321c] text-emerald-200 border-emerald-400/55 shadow-sm'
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

            {mode === 'draw' ? (
              <>
                {activePreview ? (
                  <div className={`bg-[#05140b]/95 rounded-md p-2.5 shortland:p-2 border ${isRolling ? 'border-cyan-400/60' : 'border-amber-400/45'} shadow-xl space-y-2`}>
                    <div className='flex items-center justify-between gap-2'>
                      <span className='text-[9.5px] font-black uppercase tracking-widest text-amber-300'>
                        {isRolling ? 'Sorteando destino...' : 'Club Asignado por Suerte'}
                      </span>
                      <span className='text-[9.5px] font-bold uppercase text-emerald-300 tabular-nums'>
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
                          <span className='text-[10px] font-bold uppercase text-cyan-300 leading-tight break-words'>
                            {activePreview.leagueName} · 3ª División
                          </span>
                        </div>
                        <div className='flex items-center gap-2 mt-1 text-[9.5px] font-black uppercase text-slate-200 tabular-nums'>
                          <span>ATT {activePreview.team.att ?? 1} / OPP {activePreview.team.opp ?? 1} / DEF {activePreview.team.def ?? 1}</span>
                          <span className='text-amber-300'>· Fuerza {activePreview.strength}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <Panel className='p-2.5 shortland:p-2 border border-amber-400/25'>
                    <p className='text-[9.5px] font-black uppercase tracking-widest text-amber-300'>
                      Destino Ponderado
                    </p>
                    <h3 className='text-xs sm:text-sm font-black italic uppercase text-white mt-0.5'>
                      La suerte decide tu primer banquillo
                    </h3>
                    <p className='text-[10.5px] font-bold text-slate-300 mt-1 leading-snug'>
                      Bombo con los 5 peores de 3ª División en las 8 ligas ({starterPool.length} clubes). Menor fuerza = más probabilidad.
                    </p>
                  </Panel>
                )}

                {!isRolling && drawnCandidate && selectedObjectives.length > 0 && (
                  <div className='bg-[#05140b]/95 rounded-md p-2 shortland:p-1.5 border border-amber-500/35 shadow-xl space-y-1.5 shortland:space-y-1'>
                    <div className='flex items-center justify-between gap-2'>
                      <p className='text-[9.5px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5 leading-tight break-words'>
                        <Target size={11} className='shrink-0' /> Objetivos · {drawnCandidate.team.name}
                      </p>
                      <span className='text-[9px] font-black uppercase px-1.5 py-0.5 rounded-sm bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0'>
                        {CONTRACT_SEASONS} Temp.
                      </span>
                    </div>
                    <div className='space-y-1'>
                      {selectedObjectives.map((obj: any, i: number) => (
                        <div key={i} className='bg-[#092214]/80 rounded-sm p-1.5 shortland:px-1.5 shortland:py-1 border border-white/10 flex items-center justify-between gap-2'>
                          <div className='min-w-0'>
                            <div className='flex items-center gap-1.5 text-[8.5px] font-black uppercase text-slate-300'>
                              <span className='text-amber-300'>{obj.category}</span>
                              <span>·</span>
                              <span className={obj.priority === 'Crítica' ? 'text-red-300' : 'text-sky-300'}>
                                {obj.priority}
                              </span>
                            </div>
                            <p className='text-[10px] font-black text-white mt-0.5 leading-tight'>{obj.label}</p>
                          </div>
                          <span className='text-[9.5px] font-black text-amber-400 shrink-0 bg-amber-500/10 px-1.5 py-0.5 rounded-sm border border-amber-500/20 tabular-nums'>
                            {obj.targetValue}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                {/* Tarjeta de vista previa del club fundado */}
                <div className='bg-[#05140b]/95 rounded-md p-2.5 shortland:p-2 border border-emerald-400/45 shadow-xl space-y-2'>
                  <div className='flex items-center justify-between gap-2'>
                    <span className='text-[9.5px] font-black uppercase tracking-widest text-emerald-300 flex items-center gap-1'>
                      <Sparkles size={11} /> Vista Previa del Club
                    </span>
                    <span className='text-[9px] font-black uppercase px-1.5 py-0.5 rounded-sm bg-emerald-500/15 text-emerald-200 border border-emerald-400/30'>
                      {previewCustomTeam.code}
                    </span>
                  </div>
                  <div className='flex items-center gap-2.5 bg-[#092214] border border-emerald-400/20 rounded-sm p-2 shortland:p-1.5'>
                    <Shield
                      color1={previewCustomTeam.color1}
                      color2={previewCustomTeam.color2}
                      initial={previewCustomTeam.name}
                      size='md'
                      logoUrl={customLogoUrl}
                      crestStyle={customLogoUrl ? null : customCrestStyle}
                    />
                    <div className='min-w-0 flex-1'>
                      <p className='text-sm shortland:text-xs font-black uppercase italic text-white leading-tight break-words'>
                        {previewCustomTeam.name}
                      </p>
                      {selectedLeagueEntry && (
                        <div className='flex items-center gap-1.5 mt-0.5 min-w-0'>
                          <div className='w-4 h-4 rounded-sm bg-white p-0.5 flex items-center justify-center shrink-0'>
                            <CompetitionLogo compId={selectedLeagueEntry.id} size={12} showBackground={false} />
                          </div>
                          <span className='text-[10px] font-bold uppercase text-cyan-300 leading-tight break-words'>
                            {selectedLeagueEntry.name} · {selectedLeagueEntry.div || 3}ª División
                          </span>
                        </div>
                      )}
                      <div className='flex items-center gap-2 mt-1 text-[9.5px] font-black uppercase text-slate-200 tabular-nums'>
                        <span>ATT {sanitizedCustomStats.att} / OPP {sanitizedCustomStats.opp} / DEF {sanitizedCustomStats.def}</span>
                        <span className='text-amber-300'>· Fuerza {usedStatPoints}</span>
                      </div>
                    </div>
                  </div>
                  {selectedLeagueEntry?.replacement && (
                    <p className='text-[9.5px] font-bold text-slate-300 leading-snug'>
                      Ocupará la plaza de <span className='text-amber-200 font-black'>{selectedLeagueEntry.replacement.name}</span> en {selectedLeagueEntry.div || 3}ª División para mantener el calendario oficial.
                    </p>
                  )}
                </div>

                {/* Objetivos del nuevo club */}
                {customObjectives.length > 0 && (
                  <div className='bg-[#05140b]/95 rounded-md p-2 shortland:p-1.5 border border-amber-500/35 shadow-xl space-y-1.5 shortland:space-y-1'>
                    <div className='flex items-center justify-between gap-2'>
                      <p className='text-[9.5px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5 leading-tight break-words'>
                        <Target size={11} className='shrink-0' /> Objetivos Iniciales
                      </p>
                      <span className='text-[9px] font-black uppercase px-1.5 py-0.5 rounded-sm bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0'>
                        {CONTRACT_SEASONS} Temp.
                      </span>
                    </div>
                    <div className='space-y-1'>
                      {customObjectives.map((obj: any, i: number) => (
                        <div key={i} className='bg-[#092214]/80 rounded-sm p-1.5 shortland:px-1.5 shortland:py-1 border border-white/10 flex items-center justify-between gap-2'>
                          <div className='min-w-0'>
                            <div className='flex items-center gap-1.5 text-[8.5px] font-black uppercase text-slate-300'>
                              <span className='text-amber-300'>{obj.category}</span>
                              <span>·</span>
                              <span className={obj.priority === 'Crítica' ? 'text-red-300' : 'text-sky-300'}>
                                {obj.priority}
                              </span>
                            </div>
                            <p className='text-[10px] font-black text-white mt-0.5 leading-tight'>{obj.label}</p>
                          </div>
                          <span className='text-[9.5px] font-black text-amber-400 shrink-0 bg-amber-500/10 px-1.5 py-0.5 rounded-sm border border-amber-500/20 tabular-nums'>
                            {obj.targetValue}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* BOTONERA DE ACCIÓN FIJA */}
          {mode === 'draw' ? (
            !drawnCandidate || isRolling ? (
              <button
                type='button'
                data-sfx='action'
                onClick={handleDrawClub}
                data-running={isRolling ? 'true' : undefined}
                disabled={isRolling || starterPool.length === 0}
                className='shrink-0 w-full cn-primary-cta py-2 rounded-md text-[10.5px] font-black uppercase italic tracking-widest active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer'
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
                  className='flex-1 cn-primary-cta py-2 rounded-md text-[10.5px] font-black uppercase italic tracking-widest active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer'
                >
                  <FileSignature size={15} className='text-emerald-300 shrink-0' /> Firmar contrato
                </button>
              </div>
            )
          ) : (
            <button
              type='button'
              data-sfx='action'
              onClick={() => setConfirming(true)}
              disabled={!canFoundClub}
              className='shrink-0 w-full cn-primary-cta py-2 rounded-md text-[10.5px] font-black uppercase italic tracking-widest active:scale-95 transition-all disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer'
            >
              <ShieldPlus size={15} className='text-emerald-300 shrink-0' />
              {customName.trim().length < 2 ? 'Escribe el nombre del club' : 'Fundar Club y Firmar'}
            </button>
          )}
        </div>

        {/* COLUMNA DERECHA */}
        {mode === 'draw' ? (
          <Panel className='land:col-span-7 shrink-0 land:shrink land:flex-1 land:min-h-0 land:h-full flex flex-col p-2.5 shortland:p-2 land:overflow-hidden'>
            <div className='flex items-center justify-between gap-2 mb-1.5 px-0.5 shrink-0'>
              <p className='text-[10px] font-black uppercase tracking-widest text-sky-300 leading-tight break-words'>
                Bombo de Destino ({visiblePool.length}/{starterPool.length} clubes)
              </p>
              <span className='text-[9px] font-bold uppercase text-amber-300/95 shrink-0'>
                Menor fuerza = mayor suerte
              </span>
            </div>

            <div className='flex items-center gap-1 overflow-x-auto sm:overflow-visible sm:flex-wrap custom-scrollbar pb-1.5 shrink-0'>
              <button
                type='button'
                onClick={() => setLeagueFilter('ALL')}
                className={`px-2 py-1 rounded-sm text-[9.5px] font-black uppercase tracking-wider whitespace-nowrap shrink-0 transition-all cursor-pointer border ${
                  leagueFilter === 'ALL'
                    ? 'bg-[#241c09] text-amber-200 border-amber-400/50'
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
                  className={`px-2 py-1 rounded-sm text-[9.5px] font-black uppercase tracking-wider whitespace-nowrap shrink-0 transition-all cursor-pointer border flex items-center gap-1 ${
                    leagueFilter === tab.id
                      ? 'bg-[#241c09] text-amber-200 border-amber-400/50'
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

            <div className='grid grid-cols-1 sm:grid-cols-2 shortland:grid-cols-2 md:grid-cols-2 gap-1.5 land:flex-1 land:min-h-0 land:overflow-y-auto land:overscroll-y-contain land:touch-pan-y custom-scrollbar land:pr-1'>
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
                        <p className='text-[10.5px] font-black uppercase italic text-white leading-tight break-words'>{t.name}</p>
                        <span className={`text-[9px] font-black tabular-nums shrink-0 ${
                          entry.strength <= 5 ? 'text-emerald-300' : 'text-amber-300'
                        }`}>
                          {(entry.probability * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className='flex items-center flex-wrap gap-x-1.5 gap-y-0.5 mt-0.5 text-[9px] font-bold text-slate-300 uppercase tabular-nums'>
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
        ) : (
          <Panel className='land:col-span-7 shrink-0 land:shrink land:flex-1 land:min-h-0 land:h-full flex flex-col p-2.5 shortland:p-2 land:overflow-hidden'>
            <div className='flex items-center justify-between gap-2 mb-1.5 px-0.5 shrink-0'>
              <p className='text-[10px] font-black uppercase tracking-widest text-emerald-300 leading-tight'>
                Editor de Nuevo Club · {selectedLeagueEntry?.div || 3}ª División
              </p>
              <span className='text-[9px] font-bold uppercase text-amber-300 shrink-0'>
                Presupuesto Inicial Equilibrado
              </span>
            </div>

            <div className='land:flex-1 land:min-h-0 land:overflow-y-auto land:overscroll-y-contain land:touch-pan-y custom-scrollbar space-y-2.5 land:pr-1 pb-1'>
              {/* Identidad: Nombre y Siglas */}
              <div className='bg-[#041109]/80 border border-emerald-400/20 rounded-md p-2 space-y-2'>
                <div className='grid grid-cols-1 sm:grid-cols-12 gap-2'>
                  <div className='sm:col-span-8'>
                    <label htmlFor='custom-club-name' className='block text-[9px] font-black uppercase tracking-widest text-slate-300 mb-1'>
                      Nombre del club (máx. 22)
                    </label>
                    <input
                      id='custom-club-name'
                      type='text'
                      enterKeyHint='done'
                      autoComplete='off'
                      maxLength={22}
                      value={customName}
                      onChange={e => setCustomName(e.target.value)}
                      onKeyDown={e => {
                        if (isKeyboardCommitEvent(e) || isKeyboardCancelEvent(e)) {
                          e.preventDefault();
                          dismissMobileKeyboard(e.currentTarget);
                        }
                      }}
                      placeholder='Ej: Atlético Horizonte'
                      className='w-full bg-[#071c10] border border-emerald-400/25 rounded-sm px-2.5 py-1.5 text-xs font-bold text-white placeholder:text-slate-500 outline-none focus:border-emerald-400'
                    />
                  </div>
                  <div className='sm:col-span-4'>
                    <label htmlFor='custom-club-code' className='block text-[9px] font-black uppercase tracking-widest text-slate-300 mb-1'>
                      Siglas (3 letras)
                    </label>
                    <input
                      id='custom-club-code'
                      type='text'
                      enterKeyHint='done'
                      autoComplete='off'
                      autoCorrect='off'
                      autoCapitalize='characters'
                      spellCheck={false}
                      maxLength={3}
                      value={customCode}
                      onChange={e => setCustomCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3))}
                      onKeyDown={e => {
                        if (isKeyboardCommitEvent(e) || isKeyboardCancelEvent(e)) {
                          e.preventDefault();
                          dismissMobileKeyboard(e.currentTarget);
                        }
                      }}
                      placeholder={resolvedCustomCode}
                      className='w-full bg-[#071c10] border border-emerald-400/25 rounded-sm px-2.5 py-1.5 text-xs font-black uppercase tracking-widest text-amber-200 placeholder:text-slate-500 outline-none focus:border-emerald-400 text-center'
                    />
                  </div>
                </div>

                {/* Selección de Liga de inicio */}
                <div>
                  <div className='flex items-center justify-between gap-2 mb-1'>
                    <span className='text-[9px] font-black uppercase tracking-widest text-slate-300'>
                      Liga de Debut ({selectedLeagueEntry?.div || 3}ª División)
                    </span>
                    {selectedLeagueEntry?.replacement && (
                      <span className='text-[9px] font-bold text-amber-300/95'>
                        Reemplaza a {selectedLeagueEntry.replacement.name}
                      </span>
                    )}
                  </div>
                  <div className='grid grid-cols-2 sm:grid-cols-4 gap-1'>
                    {creatableLeagues.map(entry => {
                      const active = entry.id === selectedLeagueEntry?.id;
                      return (
                        <button
                          key={entry.id}
                          type='button'
                          onClick={() => setCustomCompId(entry.id)}
                          className={`px-2 py-1.5 rounded-sm border text-[9.5px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                            active
                              ? 'bg-[#0d331d] text-emerald-200 border-emerald-400/60 shadow-sm'
                              : 'bg-[#071c10]/70 text-slate-300 border-white/10 hover:text-white'
                          }`}
                        >
                          <span className='w-3.5 h-3.5 rounded-sm bg-white p-[1px] flex items-center justify-center shrink-0'>
                            <CompetitionLogo compId={entry.id} size={10} showBackground={false} />
                          </span>
                          <span className='break-words leading-tight text-left'>{entry.name.replace('Liga ', '')}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Atributos iniciales equilibrados */}
              <div className='bg-[#041109]/80 border border-emerald-400/20 rounded-md p-2 space-y-1.5'>
                <div className='flex items-center justify-between gap-2'>
                  <span className='text-[9.5px] font-black uppercase tracking-widest text-slate-200'>
                    Atributos Iniciales (Tope {selectedLeagueEntry?.div || 3}ª Div: 1–3)
                  </span>
                  <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-sm border tabular-nums ${
                    remainingStatPoints === 0
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35'
                      : 'bg-amber-500/15 text-amber-200 border-amber-400/35'
                  }`}>
                    {usedStatPoints}/{CUSTOM_CLUB_BUDGET} pts · {remainingStatPoints} libres
                  </span>
                </div>
                <div className='grid grid-cols-3 gap-1.5'>
                  {([
                    { key: 'att', label: 'ATT · Ataque', val: sanitizedCustomStats.att },
                    { key: 'opp', label: 'OPP · Ocasiones', val: sanitizedCustomStats.opp },
                    { key: 'def', label: 'DEF · Defensa', val: sanitizedCustomStats.def }
                  ] as const).map(stat => (
                    <div key={stat.key} className='bg-[#071c10] border border-white/10 rounded-sm p-1.5 flex flex-col items-center gap-1'>
                      <span className='text-[9px] font-black uppercase text-slate-300 text-center'>{stat.label}</span>
                      <div className='flex items-center gap-2'>
                        <button
                          type='button'
                          onClick={() => handleAttrChange(stat.key, -1)}
                          disabled={stat.val <= CUSTOM_CLUB_STAT_MIN}
                          className='w-6 h-6 rounded-sm bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-white text-xs font-black flex items-center justify-center cursor-pointer active:scale-95'
                          aria-label={`Reducir ${stat.label}`}
                        >
                          -
                        </button>
                        <span className='text-sm font-black text-amber-300 tabular-nums w-4 text-center'>{stat.val}</span>
                        <button
                          type='button'
                          onClick={() => handleAttrChange(stat.key, 1)}
                          disabled={stat.val >= CUSTOM_CLUB_STAT_MAX || remainingStatPoints <= 0}
                          className='w-6 h-6 rounded-sm bg-emerald-800/80 hover:bg-emerald-700 disabled:opacity-35 text-white text-xs font-black flex items-center justify-center cursor-pointer active:scale-95'
                          aria-label={`Subir ${stat.label}`}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Escudo del Club: Diseñador SVG o Subir Imagen */}
              <div className='bg-[#041109]/80 border border-emerald-400/20 rounded-md p-2 space-y-2'>
                <div className='flex items-center justify-between gap-2 flex-wrap'>
                  <span className='text-[9.5px] font-black uppercase tracking-widest text-slate-200'>
                    Escudo Oficial del Club
                  </span>
                  <div className='flex items-center gap-1'>
                    <button
                      type='button'
                      onClick={() => setCrestEditorTab('design')}
                      className={`px-2 py-1 rounded-sm text-[9px] font-black uppercase tracking-wider border flex items-center gap-1 cursor-pointer ${
                        crestEditorTab === 'design'
                          ? 'bg-[#241c09] text-amber-200 border-amber-400/50'
                          : 'bg-[#071c10] text-slate-300 border-white/10 hover:text-white'
                      }`}
                    >
                      <Palette size={11} /> Diseñar SVG
                    </button>
                    <button
                      type='button'
                      onClick={() => setCrestEditorTab('upload')}
                      className={`px-2 py-1 rounded-sm text-[9px] font-black uppercase tracking-wider border flex items-center gap-1 cursor-pointer ${
                        crestEditorTab === 'upload'
                          ? 'bg-[#0d331d] text-emerald-200 border-emerald-400/50'
                          : 'bg-[#071c10] text-slate-300 border-white/10 hover:text-white'
                      }`}
                    >
                      <Upload size={11} /> Subir Imagen
                    </button>
                  </div>
                </div>

                {crestEditorTab === 'design' ? (
                  <div className='space-y-2'>
                    {customLogoUrl && (
                      <div className='flex items-center justify-between gap-2 bg-amber-500/10 border border-amber-400/35 rounded-sm px-2 py-1.5'>
                        <span className='text-[9px] font-bold text-amber-200'>
                          Actualmente usas una imagen subida. Al elegir cualquier ajuste SVG o pulsar el botón se usará el escudo diseñado.
                        </span>
                        <button
                          type='button'
                          onClick={() => setCustomLogoUrl(null)}
                          className='px-2 py-1 rounded-sm bg-amber-500/20 hover:bg-amber-500/30 text-[9px] font-black uppercase text-amber-100 border border-amber-400/40 shrink-0 cursor-pointer'
                        >
                          Usar SVG
                        </button>
                      </div>
                    )}

                    {/* Forma / Patrón / Símbolo */}
                    <div className='grid grid-cols-1 sm:grid-cols-3 gap-2'>
                      <div>
                        <span className='block text-[9px] font-black uppercase text-slate-400 mb-1'>Forma</span>
                        <div className='flex flex-wrap gap-1'>
                          {SHAPE_OPTIONS.map(opt => (
                            <button
                              key={opt.id}
                              type='button'
                              onClick={() => {
                                setCustomLogoUrl(null);
                                setCustomCrestStyle(s => ({ ...s, shape: opt.id }));
                              }}
                              className={`px-2 py-1 rounded-sm text-[9px] font-black uppercase border cursor-pointer ${
                                !customLogoUrl && customCrestStyle.shape === opt.id
                                  ? 'bg-emerald-700/60 text-white border-emerald-400/60'
                                  : 'bg-[#071c10] text-slate-300 border-white/10 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <span className='block text-[9px] font-black uppercase text-slate-400 mb-1'>Diseño</span>
                        <div className='flex flex-wrap gap-1'>
                          {PATTERN_OPTIONS.map(opt => (
                            <button
                              key={opt.id}
                              type='button'
                              onClick={() => {
                                setCustomLogoUrl(null);
                                setCustomCrestStyle(s => ({ ...s, pattern: opt.id }));
                              }}
                              className={`px-1.5 py-1 rounded-sm text-[9px] font-black uppercase border cursor-pointer ${
                                !customLogoUrl && customCrestStyle.pattern === opt.id
                                  ? 'bg-emerald-700/60 text-white border-emerald-400/60'
                                  : 'bg-[#071c10] text-slate-300 border-white/10 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <span className='block text-[9px] font-black uppercase text-slate-400 mb-1'>Símbolo</span>
                        <div className='flex flex-wrap gap-1'>
                          {SYMBOL_OPTIONS.map(opt => (
                            <button
                              key={opt.id}
                              type='button'
                              onClick={() => {
                                setCustomLogoUrl(null);
                                setCustomCrestStyle(s => ({ ...s, symbol: opt.id }));
                              }}
                              className={`px-1.5 py-1 rounded-sm text-[9px] font-black uppercase border cursor-pointer ${
                                !customLogoUrl && customCrestStyle.symbol === opt.id
                                  ? 'bg-emerald-700/60 text-white border-emerald-400/60'
                                  : 'bg-[#071c10] text-slate-300 border-white/10 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Colores y combinaciones rápidas */}
                    <div className='flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10'>
                      <div className='flex items-center gap-2'>
                        <div className='flex items-center gap-1.5 text-[9px] font-black uppercase text-slate-300'>
                          <span>Principal</span>
                          <GameColorSwatch
                            value={customColor1}
                            onChange={hex => setCustomColor1(hex)}
                            ariaLabel='Color Principal'
                            size='md'
                            previewName={customName || 'Tu Club'}
                            partnerColor={customColor2}
                            roleInPair='primary'
                          />
                        </div>
                        <div className='flex items-center gap-1.5 text-[9px] font-black uppercase text-slate-300'>
                          <span>Secundario</span>
                          <GameColorSwatch
                            value={customColor2}
                            onChange={hex => setCustomColor2(hex)}
                            ariaLabel='Color Secundario'
                            size='md'
                            previewName={customName || 'Tu Club'}
                            partnerColor={customColor1}
                            roleInPair='secondary'
                          />
                        </div>
                      </div>
                      <div className='flex items-center flex-wrap gap-1'>
                        {CREST_COLOR_PRESETS.map(preset => (
                          <button
                            key={preset.label}
                            type='button'
                            title={preset.label}
                            onClick={() => {
                              setCustomColor1(preset.color1);
                              setCustomColor2(preset.color2);
                            }}
                            className='w-5 h-5 rounded-sm border border-white/25 overflow-hidden flex shrink-0 cursor-pointer hover:scale-110 transition-transform'
                          >
                            <span className='w-1/2 h-full' style={{ backgroundColor: preset.color1 }} />
                            <span className='w-1/2 h-full' style={{ backgroundColor: preset.color2 }} />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className='space-y-2'>
                    <input
                      ref={fileInputRef}
                      type='file'
                      accept='image/png,image/jpeg,image/webp,image/svg+xml'
                      onChange={handleLogoFileSelected}
                      className='hidden'
                    />
                    <div className='flex items-center gap-3 bg-[#071c10] border border-white/10 rounded-sm p-2.5'>
                      <div className='w-12 h-14 rounded-sm bg-black/40 border border-white/10 flex items-center justify-center shrink-0'>
                        <Shield
                          color1={customColor1}
                          color2={customColor2}
                          initial={previewCustomTeam.name}
                          size='md'
                          logoUrl={customLogoUrl}
                          crestStyle={customLogoUrl ? null : customCrestStyle}
                        />
                      </div>
                      <div className='flex-1 min-w-0 space-y-1.5'>
                        <p className='text-[9.5px] font-bold text-slate-300 leading-snug'>
                          Sube un PNG, JPG, WebP o SVG desde tu dispositivo. Se optimiza automáticamente (96×96) para guardarse dentro de tu partida offline.
                        </p>
                        <div className='flex flex-wrap items-center gap-1.5'>
                          <button
                            type='button'
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploadBusy}
                            className='px-2.5 py-1.5 rounded-sm bg-emerald-600/85 hover:bg-emerald-500 text-white text-[9.5px] font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-50'
                          >
                            <Upload size={12} />
                            {uploadBusy ? 'Procesando...' : customLogoUrl ? 'Cambiar imagen' : 'Elegir archivo'}
                          </button>
                          {customLogoUrl && (
                            <button
                              type='button'
                              onClick={() => { setCustomLogoUrl(null); setUploadError(null); }}
                              className='px-2.5 py-1.5 rounded-sm bg-rose-950/70 hover:bg-rose-900 text-rose-200 border border-rose-400/35 text-[9.5px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer'
                            >
                              <Trash2 size={11} /> Quitar imagen
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                    {uploadError && (
                      <p className='text-[9.5px] font-bold text-rose-300 bg-rose-950/60 border border-rose-400/35 rounded-sm px-2.5 py-1.5'>
                        {uploadError}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </Panel>
        )}
      </div>

      <AnimatePresence>
        {confirming && mode === 'draw' && drawnCandidate && selected && (
          <ConfirmSignModal
            title='Confirmar Proyecto'
            teamName={selected.name}
            detail={`${drawnCandidate.leagueName} · 3ª División · Contrato de ${CONTRACT_SEASONS} temporadas`}
            contractObjectives={selectedObjectives}
            onCancel={() => setConfirming(false)}
            onConfirm={() => {
              setConfirming(false);
              onStart(selected.id, manager.trim() || 'Nuevo Técnico', drawnCandidate.compId, boardStrictness);
            }}
          />
        )}
        {confirming && mode === 'create' && canFoundClub && selectedLeagueEntry && onStartCustomClub && (
          <ConfirmSignModal
            title='Confirmar Fundación de Club'
            teamName={previewCustomTeam.name}
            detail={`${selectedLeagueEntry.name} · ${selectedLeagueEntry.div || 3}ª División (sustituye a ${selectedLeagueEntry.replacement?.name}) · Contrato de ${CONTRACT_SEASONS} temporadas`}
            contractObjectives={customObjectives}
            onCancel={() => setConfirming(false)}
            onConfirm={() => {
              setConfirming(false);
              onStartCustomClub(
                {
                  name: previewCustomTeam.name,
                  code: resolvedCustomCode,
                  compId: selectedLeagueEntry.id,
                  att: sanitizedCustomStats.att,
                  opp: sanitizedCustomStats.opp,
                  def: sanitizedCustomStats.def,
                  color1: customColor1,
                  color2: customColor2,
                  logoUrl: customLogoUrl,
                  crestStyle: customLogoUrl ? undefined : customCrestStyle
                },
                manager.trim() || 'Nuevo Técnico',
                boardStrictness
              );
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
