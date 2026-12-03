import React, { useMemo, useState, useEffect } from 'react';
import { AnimatePresence } from 'motion/react';
import { ChevronLeft, Dices, Target, FileSignature } from 'lucide-react';
import {
  CONTRACT_SEASONS,
  getContractObjectivesForTeam,
  BOARD_STRICTNESS_OPTIONS,
  type BoardStrictness
} from '@/lib/career';
import { FmManagerIcon, FmTrophyLaurelIcon } from '@/components/ui/FmIcons';
import { useBackHandler } from '@/lib/backNavigation';
import { CareerHistoryArchiveModal } from '@/components/CareerHistoryArchiveModal';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { buildStarterDrawPool, drawLuckyStarterClub, getTeamStrength, type LuckyStarterCandidate } from '@/lib/careerDraw';
import { MusicTriggerButton } from '@/components/MusicPlayer';
import { Panel, ConfirmSignModal } from './CareerSharedUI';

export interface CareerSelectViewProps {
  comps: any;
  candidates: any[];
  leagueName?: string;
  onBack: () => void;
  onStart: (teamId: any, managerName: string, compId: string, boardStrictness: BoardStrictness) => void;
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
  pastCareers = [],
  onDeletePastCareer,
  ui
}) => {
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
      <div className='flex items-center justify-between px-2.5 py-1.5 cn-stadium-panel rounded-lg shrink-0'>
        <div className='flex items-center gap-2 min-w-0'>
          <button data-sfx='back' onClick={onBack} aria-label='Volver al menú principal' className='p-1.5 bg-[#082012]/60 hover:bg-[#0d311c]/80 rounded-md active:scale-95 transition-transform border border-emerald-400/25 text-slate-200 hover:text-amber-200 shrink-0'><ChevronLeft size={15} /></button>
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
                  {selectedObjectives.map((obj: any, i: number) => (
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
                className={`px-2 py-1 rounded-sm text-[8.5px] font-black uppercase tracking-wider whitespace-nowrap shrink-0 transition-all cursor-pointer border flex items-center gap-1 ${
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
