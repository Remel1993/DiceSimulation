// Career History Archive Modal
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Award, TrendingUp, Calendar, Trash2, X, Star, ChevronDown, ChevronUp, CheckCircle, Shield as ShieldIcon, Briefcase, Sparkles, Filter, Globe } from 'lucide-react';
import { repBand } from '../lib/career';
import { useBackHandler } from '@/lib/backNavigation';
import { filterAndSortBySearch } from '@/lib/textSearch';
import {
  dismissMobileKeyboard,
  isKeyboardCancelEvent,
  isKeyboardCommitEvent
} from '@/lib/mobileKeyboard';
import {
  FmLeagueTrophyIcon,
  FmPromotionArrowIcon,
  FmTrophyLaurelIcon
} from './ui/FmIcons';

export interface ArchivedCareer {
  id: string;
  manager: string;
  reputation: number;
  tier: number;
  teamName: string;
  teamId?: number;
  compId?: string;
  div?: number;
  startedSeason: number;
  finalSeason: number;
  seasonsCount: number;
  stats: {
    matches: number;
    wins: number;
    draws: number;
    losses: number;
    gf: number;
    ga: number;
  };
  trophies: {
    leagues: number;
    champions: number;
    uel?: number;
    uecl?: number;
    nationalCups?: number;
    worldCup?: number;
    promotions: number;
  };
  seasonHistory: any[];
  archivedAt: string;
  isChampion: boolean;
  status: string;
}

interface CareerHistoryArchiveModalProps {
  isOpen: boolean;
  onClose: () => void;
  pastCareers: ArchivedCareer[];
  onDeletePastCareer: (careerId: string) => void;
  ui: any;
}

export const CareerHistoryArchiveModal: React.FC<CareerHistoryArchiveModalProps> = ({
  isOpen,
  onClose,
  pastCareers = [],
  onDeletePastCareer,
  ui
}) => {
  const { Shield } = ui || {};
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [filterQuery, setFilterQuery] = useState('');

  useBackHandler(isOpen && confirmDeleteId !== null, () => setConfirmDeleteId(null));

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const safePastCareers = Array.isArray(pastCareers) ? pastCareers : [];

  const filteredCareers = filterAndSortBySearch(safePastCareers, filterQuery, (c) => [
    c.manager,
    c.teamName,
    c.status,
    c.compId
  ]);

  // Estadísticas globales históricas acumuladas
  const totalCareers = safePastCareers.length;
  const totalLeagues = safePastCareers.reduce((acc, c) => acc + (c.trophies?.leagues || 0), 0);
  const totalChampions = safePastCareers.reduce((acc, c) => acc + (c.trophies?.champions || 0), 0);
  const totalUel = safePastCareers.reduce((acc, c) => acc + (c.trophies?.uel || 0), 0);
  const totalUecl = safePastCareers.reduce((acc, c) => acc + (c.trophies?.uecl || 0), 0);
  const totalNationalCups = safePastCareers.reduce((acc, c) => acc + (c.trophies?.nationalCups || 0), 0);
  const totalWorldCups = safePastCareers.reduce((acc, c) => acc + (c.trophies?.worldCup || 0), 0);
  const totalPromotions = safePastCareers.reduce((acc, c) => acc + (c.trophies?.promotions || 0), 0);
  const totalMatches = safePastCareers.reduce((acc, c) => acc + (c.stats?.matches || 0), 0);
  const totalWins = safePastCareers.reduce((acc, c) => acc + (c.stats?.wins || 0), 0);
  const globalWinRate = totalMatches > 0 ? ((totalWins / totalMatches) * 100).toFixed(1) : '0.0';

  return (
    <div className='fixed inset-0 z-[85] bg-[#030c06]/55 flex items-center justify-center p-2.5 sm:p-4 shortland:p-1.5'>
      <motion.div
        initial={{ scale: 0.96, y: 8, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.96, opacity: 0 }}
        transition={{ duration: 0.12 }}
        role='dialog'
        aria-modal='true'
        aria-label='Salón de la Fama e Historial'
        className='w-full max-w-2xl land:max-w-3xl bg-[#06180d]/82 sim-modal-shell rounded-md border border-amber-500/45 p-2.5 sm:p-3 shortland:p-2 shadow-2xl space-y-2 shortland:space-y-1.5 max-h-[95dvh] flex flex-col overflow-hidden'
      >
        {/* CABECERA */}
        <div className='flex items-center justify-between gap-2 pb-1.5 border-b border-white/10 shrink-0'>
          <div className='flex items-center gap-2 min-w-0'>
            <div className='w-8 h-8 rounded-sm bg-amber-500/20 border border-amber-400/45 flex items-center justify-center shrink-0'>
              <Trophy size={16} className='text-yellow-400' />
            </div>
            <div className='min-w-0'>
              <div className='flex items-center gap-1.5 flex-wrap'>
                <h3 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>
                  Salón de la Fama
                </h3>
                <span className='text-[8px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-amber-500/20 text-amber-300 border border-amber-500/35 shrink-0'>
                  {totalCareers} {totalCareers === 1 ? 'Carrera' : 'Carreras'}
                </span>
              </div>
              <p className='text-[8px] font-bold uppercase tracking-wider text-slate-400 leading-tight break-words'>
                Proyectos finalizados y vitrina
              </p>
            </div>
          </div>

          <button
            type='button'
            onClick={onClose}
            className='p-1.5 rounded-sm bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-white/10 active:scale-95 transition-all shrink-0 cursor-pointer'
            title='Cerrar historial'
            aria-label='Cerrar historial'
          >
            <X size={15} />
          </button>
        </div>

        {/* RESUMEN GLOBAL HISTÓRICO */}
        {totalCareers > 0 && (
          <div className='grid grid-cols-3 sm:grid-cols-9 gap-1.5 shrink-0'>
            <div className='bg-black/45 rounded-sm p-1.5 border border-white/10 text-center'>
              <p className='text-[7.5px] font-black uppercase text-slate-400'>Proyectos</p>
              <p className='text-sm font-black italic text-white tabular-nums'>{totalCareers}</p>
            </div>
            <div className='bg-black/45 rounded-sm p-1.5 border border-white/10 text-center'>
              <p className='text-[7.5px] font-black uppercase text-yellow-400 flex items-center justify-center gap-0.5'>
                <FmLeagueTrophyIcon size={11} className='text-yellow-400' /> Ligas
              </p>
              <p className='text-sm font-black italic text-yellow-300 tabular-nums'>{totalLeagues}</p>
            </div>
            <div className='bg-black/45 rounded-sm p-1.5 border border-white/10 text-center'>
              <p className='text-[7.5px] font-black uppercase text-teal-400 flex items-center justify-center gap-0.5'>
                <Trophy size={10} /> Copas
              </p>
              <p className='text-sm font-black italic text-teal-300 tabular-nums'>{totalNationalCups}</p>
            </div>
            <div className='bg-black/45 rounded-sm p-1.5 border border-white/10 text-center'>
              <p className='text-[7.5px] font-black uppercase text-blue-400 flex items-center justify-center gap-0.5'>
                <Award size={10} /> UCL
              </p>
              <p className='text-sm font-black italic text-blue-300 tabular-nums'>{totalChampions}</p>
            </div>
            <div className='bg-black/45 rounded-sm p-1.5 border border-white/10 text-center'>
              <p className='text-[7.5px] font-black uppercase text-amber-400 flex items-center justify-center gap-0.5'>
                <Award size={10} /> UEL
              </p>
              <p className='text-sm font-black italic text-amber-300 tabular-nums'>{totalUel}</p>
            </div>
            <div className='bg-black/45 rounded-sm p-1.5 border border-emerald-400/25 text-center'>
              <p className='text-[7.5px] font-black uppercase text-emerald-400 flex items-center justify-center gap-0.5'>
                <Award size={10} /> UECL
              </p>
              <p className='text-sm font-black italic text-emerald-300 tabular-nums'>{totalUecl}</p>
            </div>
            <div className='bg-black/45 rounded-sm p-1.5 border border-cyan-400/25 text-center'>
              <p className='text-[7.5px] font-black uppercase text-cyan-300 flex items-center justify-center gap-0.5'>
                <Globe size={10} /> Mundial
              </p>
              <p className='text-sm font-black italic text-cyan-200 tabular-nums'>{totalWorldCups}</p>
            </div>
            <div className='bg-black/45 rounded-sm p-1.5 border border-white/10 text-center'>
              <p className='text-[7.5px] font-black uppercase text-emerald-400 flex items-center justify-center gap-0.5'>
                <FmPromotionArrowIcon size={11} className='text-emerald-400' /> Ascensos
              </p>
              <p className='text-sm font-black italic text-emerald-300 tabular-nums'>{totalPromotions}</p>
            </div>
            <div className='bg-black/45 rounded-sm p-1.5 border border-white/10 text-center'>
              <p className='text-[7.5px] font-black uppercase text-slate-400'>% Vic.</p>
              <p className='text-sm font-black italic text-emerald-400 tabular-nums'>{globalWinRate}%</p>
            </div>
          </div>
        )}

        {/* BUSCADOR */}
        {totalCareers > 2 && (
          <form
            onSubmit={e => {
              e.preventDefault();
              dismissMobileKeyboard();
            }}
            className='relative shrink-0'
          >
            <input
              type='search'
              enterKeyHint='search'
              autoComplete='off'
              autoCorrect='off'
              autoCapitalize='none'
              spellCheck={false}
              value={filterQuery}
              onChange={e => setFilterQuery(e.target.value)}
              onKeyDown={e => {
                if (isKeyboardCommitEvent(e) || isKeyboardCancelEvent(e)) {
                  e.preventDefault();
                  dismissMobileKeyboard(e.currentTarget);
                }
              }}
              placeholder='Buscar por mánager, equipo o logro...'
              className='w-full bg-slate-900/70 border border-white/15 rounded-sm px-3 pr-8 py-1.5 text-xs font-bold text-white placeholder:text-slate-500 outline-none focus:border-amber-400/60'
            />
            {filterQuery && (
              <button
                type='button'
                onClick={() => setFilterQuery('')}
                aria-label='Limpiar búsqueda'
                className='absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-slate-400 hover:text-white cursor-pointer'
              >
                <X size={12} />
              </button>
            )}
          </form>
        )}

        {/* LISTADO DE CARRERAS */}
        <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar space-y-2.5 pr-1'>
          {filteredCareers.length > 0 ? (
            filteredCareers.map((c, idx) => {
              const band = repBand(c.reputation || 10);
              const isExpanded = expandedId === c.id;
              const hasTrophies = (c.trophies?.leagues || 0) > 0 || (c.trophies?.nationalCups || 0) > 0 || (c.trophies?.champions || 0) > 0 || (c.trophies?.uel || 0) > 0 || (c.trophies?.uecl || 0) > 0 || (c.trophies?.worldCup || 0) > 0 || (c.trophies?.promotions || 0) > 0;
              const winRate = (c.stats?.matches || 0) > 0 ? (((c.stats?.wins || 0) / c.stats.matches) * 100).toFixed(1) : '0.0';

              return (
                <div
                  key={c.id ? `carch-${c.id}-${idx}` : `carch-${idx}`}
                  className={`rounded-sm border transition-all overflow-hidden ${
                    (c.trophies?.champions || 0) > 0 || (c.trophies?.worldCup || 0) > 0
                      ? 'bg-gradient-to-br from-blue-950/40 via-slate-900/90 to-yellow-950/20 border-yellow-500/40 shadow-lg'
                      : hasTrophies
                      ? 'bg-slate-900/80 border-amber-500/30'
                      : 'bg-slate-900/60 border-white/10'
                  }`}
                >
                  {/* CABECERA DE LA CARRERA ARCHIVADA */}
                  <div className='p-3 space-y-2'>
                    <div className='flex items-start justify-between gap-2'>
                      <div className='min-w-0'>
                        <div className='flex items-center gap-1.5 flex-wrap'>
                          <h4 className='text-sm font-black uppercase italic text-white leading-tight break-words'>
                            {c.manager || 'Mánager Legendario'}
                          </h4>
                          <span className='text-[8px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1'>
                            <Star size={9} className='fill-amber-400 text-amber-400' /> {band.label}
                          </span>
                          <span className='text-[8px] font-bold text-slate-400'>
                            Rep. <strong className='text-amber-400'>{c.reputation}</strong>/100
                          </span>
                        </div>

                        <div className='flex items-center gap-1.5 text-[9px] font-bold text-slate-300 mt-0.5 flex-wrap'>
                          <span className='text-amber-400 font-black uppercase'>{c.teamName}</span>
                          <span>·</span>
                          <span>{c.seasonsCount} {c.seasonsCount === 1 ? 'temp.' : 'temps.'} (T{c.startedSeason}-T{c.finalSeason})</span>
                          <span>·</span>
                          <span className='text-slate-400'>{new Date(c.archivedAt).toLocaleDateString()}</span>
                        </div>
                      </div>

                      <div className='text-right shrink-0'>
                        <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-xs border inline-block ${
                          (c.trophies?.champions || 0) > 0
                            ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40'
                            : (c.trophies?.leagues || 0) > 0
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                            : (c.trophies?.promotions || 0) > 0
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : 'bg-slate-800 text-slate-300 border-white/10'
                        }`}>
                          {c.status}
                        </span>
                      </div>
                    </div>

                    {/* VITRINA Y ESTADÍSTICAS DEL PROYECTO */}
                    <div className='grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-center text-[9px]'>
                      <div className='bg-black/35 rounded-sm p-1.5 border border-white/10'>
                        <p className='text-[7.5px] font-black uppercase text-slate-400'>Títulos Ganados</p>
                        <p className='text-[11px] font-black text-amber-300 tabular-nums flex items-center justify-center gap-1.5 mt-0.5 flex-wrap'>
                          <span className='inline-flex items-center gap-0.5'>
                            <FmLeagueTrophyIcon size={11} className='text-amber-300' /> {c.trophies?.leagues || 0}L
                          </span>
                          {(c.trophies?.nationalCups || 0) > 0 && (
                            <span className='inline-flex items-center gap-0.5 text-teal-300'>
                              <Trophy size={10} className='text-teal-300' /> {c.trophies?.nationalCups || 0}C
                            </span>
                          )}
                          <span className='inline-flex items-center gap-0.5 text-blue-300'>
                            <Star size={10} className='fill-blue-300 text-blue-300' /> {c.trophies?.champions || 0}UCL
                          </span>
                          {(c.trophies?.uel || 0) > 0 && (
                            <span className='inline-flex items-center gap-0.5 text-orange-300'>
                              <ShieldIcon size={10} className='text-orange-300' /> {c.trophies?.uel || 0}UEL
                            </span>
                          )}
                          {(c.trophies?.uecl || 0) > 0 && (
                            <span className='inline-flex items-center gap-0.5 text-emerald-300'>
                              <ShieldIcon size={10} className='text-emerald-300' /> {c.trophies?.uecl || 0}UECL
                            </span>
                          )}
                          {(c.trophies?.worldCup || 0) > 0 && (
                            <span className='inline-flex items-center gap-0.5 text-cyan-300'>
                              <Globe size={10} className='text-cyan-300' /> {c.trophies?.worldCup || 0}M
                            </span>
                          )}
                          <span className='inline-flex items-center gap-0.5 text-emerald-300'>
                            <FmPromotionArrowIcon size={11} className='text-emerald-400' /> {c.trophies?.promotions || 0}A
                          </span>
                        </p>
                      </div>

                      <div className='bg-black/35 rounded-sm p-1.5 border border-white/10'>
                        <p className='text-[7.5px] font-black uppercase text-slate-400'>Partidos</p>
                        <p className='text-[11px] font-black text-white tabular-nums mt-0.5'>
                          {c.stats?.matches || 0} PJ
                        </p>
                      </div>

                      <div className='bg-black/35 rounded-sm p-1.5 border border-white/10'>
                        <p className='text-[7.5px] font-black uppercase text-slate-400'>V / E / D</p>
                        <p className='text-[11px] font-black text-slate-200 tabular-nums mt-0.5'>
                          <span className='text-emerald-400'>{c.stats?.wins || 0}</span>/
                          <span className='text-slate-400'>{c.stats?.draws || 0}</span>/
                          <span className='text-red-400'>{c.stats?.losses || 0}</span>
                        </p>
                      </div>

                      <div className='bg-black/35 rounded-sm p-1.5 border border-white/10'>
                        <p className='text-[7.5px] font-black uppercase text-slate-400'>Rendimiento</p>
                        <p className='text-[11px] font-black text-emerald-400 tabular-nums mt-0.5'>
                          {winRate}%
                        </p>
                      </div>
                    </div>

                    {/* BOTONES DE ACCIÓN */}
                    <div className='flex items-center justify-between pt-1 border-t border-white/5'>
                      <button
                        type='button'
                        onClick={() => setExpandedId(isExpanded ? null : c.id)}
                        className='text-[9px] font-black uppercase tracking-wider text-amber-400 hover:text-amber-300 flex items-center gap-1 active:scale-95 transition-all cursor-pointer'
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp size={13} /> Ocultar Trayectoria
                          </>
                        ) : (
                          <>
                            <ChevronDown size={13} /> Ver Detalle ({c.seasonHistory?.length || c.seasonsCount} Temp.)
                          </>
                        )}
                      </button>

                      {confirmDeleteId === c.id ? (
                        <div className='flex items-center gap-1.5'>
                          <span className='text-[8px] font-bold text-red-400'>¿Eliminar?</span>
                          <button
                            type='button'
                            onClick={() => {
                              onDeletePastCareer?.(c.id);
                              setConfirmDeleteId(null);
                            }}
                            className='px-2 py-0.5 rounded-xs bg-red-600 hover:bg-red-500 text-white text-[8px] font-black uppercase active:scale-95 transition-all cursor-pointer'
                          >
                            Sí, Borrar
                          </button>
                          <button
                            type='button'
                            onClick={() => setConfirmDeleteId(null)}
                            className='px-2 py-0.5 rounded-xs bg-slate-800 text-slate-300 text-[8px] font-black uppercase active:scale-95 transition-all cursor-pointer'
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type='button'
                          onClick={() => setConfirmDeleteId(c.id)}
                          className='text-[9px] font-bold text-slate-500 hover:text-red-400 flex items-center gap-1 p-1 rounded-xs hover:bg-red-500/10 transition-all cursor-pointer'
                          title='Eliminar del historial'
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* LÍNEA DEL TIEMPO DESPLEGABLE */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className='bg-black/50 border-t border-white/10 p-3 space-y-2'
                      >
                        <p className='text-[8px] font-black uppercase tracking-widest text-amber-400 flex items-center gap-1.5'>
                          <Calendar size={11} /> Registro Cronológico de Temporadas:
                        </p>

                        {c.seasonHistory && c.seasonHistory.length > 0 ? (
                          <div className='space-y-1.5'>
                            {c.seasonHistory.map((s: any, si: number) => {
                              const isWc = s.compId === 'C2' || Boolean(s.isWcChampion);
                              const isWcChamp = Boolean(s.isWcChampion);
                              const isChamp = s.position === 1 || isWcChamp;
                              const isPromo = !isWc && (s.promoted || (s.position <= 3 && (s.div === 2 || s.div === 3)));

                              return (
                                <div
                                  key={si}
                                  className={`rounded-sm p-2 border text-[9px] ${
                                    isWcChamp
                                      ? 'bg-cyan-500/10 border-cyan-400/40'
                                      : isChamp
                                      ? 'bg-yellow-500/10 border-yellow-500/30'
                                      : isPromo
                                      ? 'bg-emerald-500/10 border-emerald-500/30'
                                      : 'bg-slate-900/60 border-white/10'
                                  }`}
                                >
                                  <div className='flex items-center justify-between'>
                                    <div>
                                      <div className='flex items-center gap-1.5 flex-wrap'>
                                        <span className='font-black text-amber-300 uppercase'>
                                          T{s.season}
                                        </span>
                                        <span>·</span>
                                        <span className='font-bold text-white uppercase'>{s.teamName}</span>
                                        <span className='text-slate-400'>
                                          {isWc ? '(Copa del Mundo · Selección)' : `(${s.compName || 'Liga'} · ${s.div || 1}ª Div)`}
                                        </span>
                                      </div>
                                    </div>

                                    <div className='text-right shrink-0'>
                                      <span className={`font-black italic ${isWcChamp ? 'text-cyan-300' : isChamp ? 'text-yellow-400' : 'text-emerald-400'}`}>
                                        {isWcChamp ? '1º' : (s.position ? `${s.position}º` : '—')}
                                      </span>
                                      {s.pts && <span className='text-slate-400 font-bold ml-1'>({s.pts} pts)</span>}
                                    </div>
                                  </div>

                                  <div className='flex items-center gap-1.5 mt-1 flex-wrap'>
                                    {isWcChamp && (
                                      <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 inline-flex items-center gap-1'>
                                        <Globe size={10} className='text-cyan-300' /> Campeón del Mundo
                                      </span>
                                    )}
                                    {isChamp && !isWc && (
                                      <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-yellow-500/20 text-yellow-300 border border-yellow-500/30 inline-flex items-center gap-1'>
                                        <FmTrophyLaurelIcon size={10} className='text-yellow-300' /> Campeón
                                      </span>
                                    )}
                                    {isPromo && !isChamp && (
                                      <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 inline-flex items-center gap-1'>
                                        <FmPromotionArrowIcon size={10} className='text-emerald-300' /> Ascenso
                                      </span>
                                    )}
                                    {s.clResult && (
                                      <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-blue-500/20 text-blue-300 border border-blue-500/30'>
                                        ⭐ {s.clResult}
                                      </span>
                                    )}
                                    {s.ncResult && (
                                      <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-teal-500/20 text-teal-300 border border-teal-500/30'>
                                        🏆 {s.ncResult}
                                      </span>
                                    )}
                                    {s.repAfter && (
                                      <span className='text-[7.5px] font-bold text-slate-400'>
                                        Rep: {s.repAfter}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className='text-[9px] font-bold text-slate-400'>
                            Proyecto archivado durante el transcurso de la temporada {c.finalSeason}.
                          </p>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          ) : (
            <div className='bg-[#041109]/80 rounded-sm p-4 text-center space-y-1.5 border border-white/10'>
              <Trophy size={24} className='text-slate-600 mx-auto' />
              <h4 className='text-xs font-black uppercase italic text-slate-300'>
                {filterQuery ? 'Sin resultados para ese filtro' : 'Historial vacío'}
              </h4>
              <p className='text-[10px] font-bold text-slate-400 max-w-sm mx-auto leading-snug'>
                Los proyectos finalizados o archivados se guardarán aquí.
              </p>
            </div>
          )}
        </div>

        {/* PIE */}
        <div className='pt-2 border-t border-white/10 shrink-0 flex justify-end'>
          <button
            type='button'
            onClick={onClose}
            className='w-full sm:w-auto px-6 py-2 bg-[#0b2817]/90 hover:bg-[#103821] text-slate-100 border border-emerald-400/35 rounded-sm text-[10px] font-black uppercase tracking-wider active:scale-95 transition-all cursor-pointer'
          >
            Cerrar
          </button>
        </div>
      </motion.div>
    </div>
  );
};
