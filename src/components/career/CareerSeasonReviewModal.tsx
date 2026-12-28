import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, Trophy, AlertTriangle, Trash2, Check, X, Globe, FileSignature, RotateCcw } from 'lucide-react';
import { CONTRACT_SEASONS, signingRepBonus, wcPhaseLabel } from '@/lib/career';
import { getNextWorldCupSeason } from '@/lib/seasonCalendar';
import { FmPromotionArrowIcon } from '@/components/ui/FmIcons';
import { useBackHandler } from '@/lib/backNavigation';
import { playBoardNotification } from '@/lib/audio';
import { getLeagueZoneMeta, computeClubTableStats, getLeagueZoneLegend } from '@/lib/careerStandingsView';
import { resolveContractTakeoverTiming } from '@/lib/seasonSync';
import { Stat, ConfirmSignModal } from './CareerSharedUI';

export interface CareerSeasonReviewModalProps {
  review: any;
  onAcceptOffer: (offer: any) => void;
  onRenew?: () => void;
  onStay: () => void;
  onDeclineFired?: () => void;
  pendingNewSeason?: boolean;
  isGlobalSeasonOver?: boolean;
  onProceedNewSeason?: () => void;
  onFinishWorldCup?: () => void;
  onContinueWorldCup?: () => void;
  standings?: any[];
  wcTeam?: any;
  teamId?: any;
  isDiv2?: boolean;
  div?: 1 | 2 | 3;
  compId?: string;
  compName?: string;
  allComps?: Record<string, any>;
  currentWeek?: number;
  allLeaguesFinished?: boolean;
  gameMode?: 'technical' | 'worldcup' | 'custom';
  ui: any;
}

export const CareerSeasonReviewModal: React.FC<CareerSeasonReviewModalProps> = ({
  review,
  onAcceptOffer,
  onRenew,
  onStay,
  onDeclineFired,
  pendingNewSeason = false,
  isGlobalSeasonOver = false,
  onProceedNewSeason,
  onFinishWorldCup,
  onContinueWorldCup,
  standings = [],
  wcTeam = null,
  teamId = null,
  isDiv2 = false,
  div,
  compId,
  compName = '',
  allComps,
  currentWeek = 42,
  allLeaguesFinished = true,
  gameMode = 'technical',
  ui
}) => {
  const resolvedDiv: 1 | 2 | 3 = div ?? (isDiv2 ? 2 : 1);
  const { Shield } = ui || {};
  const [pendingOffer, setPendingOffer] = useState<any | null>(null);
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
  const resolvedCompId = compId || review?.compId || (
    allComps && (compName || review?.compName)
      ? Object.values(allComps).find((c: any) => c?.name && c.name === (compName || review?.compName))?.id
      : undefined
  );
  const legendItems = hasStandings ? getLeagueZoneLegend(standings.length, resolvedDiv, resolvedCompId) : [];

  const marketTitle = review.fired
    ? '🛟 Banquillos de Rescate Disponibles'
    : review.contractEnd
      ? 'Fin de contrato: renovar o cambiar de aires'
      : 'Mercado de entrenadores';

  const getOfferTiming = (o: any) => resolveContractTakeoverTiming({
    offer: o,
    targetComp: allComps?.[o?.compId],
    currentSeason: review.season || 1,
    currentWeek,
    allLeaguesFinished,
    hasActiveCareerReview: true,
    careerFired: Boolean(review.fired),
    gameMode
  });

  return (
    <div className='fixed inset-0 z-50 bg-[#030c06]/55 flex items-center justify-center p-1.5 sm:p-3 shortland:p-1'>
      <motion.div
        initial={{ scale: 0.96, y: 8 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ duration: 0.12 }}
        role='dialog'
        aria-modal='true'
        aria-label={`Balance de temporada ${review.season}`}
        className={`w-full ${reviewTab === 'table' ? 'max-w-3xl' : 'max-w-2xl'} sim-modal-shell ${
          isWc
            ? 'bg-gradient-to-b from-[#061c24]/84 via-[#051820]/84 to-[#041118]/86 border-cyan-400/45 shadow-[0_0_45px_rgba(34,211,238,0.16)]'
            : 'bg-[#06180d]/82 border-amber-500/40 shadow-2xl'
        } rounded-md border max-h-[95dvh] shortland:max-h-[97dvh] flex flex-col overflow-hidden transition-[max-width] duration-150`}
      >
        {/* CABECERA FIJA RESPONSIVE */}
        <div className={`shrink-0 px-3 py-2 shortland:py-1.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2 ${
          isWc
            ? 'bg-[#072633]/72 border-b border-cyan-400/30'
            : 'bg-[#0b2817]/72 border-b border-emerald-400/20'
        }`}>
          <div className='flex items-center justify-between gap-2 min-w-0 flex-1'>
            <div className='flex items-center gap-2 min-w-0 flex-1'>
              {isWc && (
                <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-sm flex items-center justify-center shrink-0 border ${
                  isWcChampion
                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                    : 'bg-cyan-500/20 border-cyan-400/40 text-cyan-300'
                }`}>
                  {isWcChampion ? <Trophy size={15} /> : <Globe size={15} />}
                </div>
              )}
              <div className='min-w-0 flex-1'>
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
            <button
              type='button'
              onClick={review.fired ? (onDeclineFired || onStay) : onStay}
              aria-label={review.fired ? 'Salir sin aceptar y archivar carrera' : 'Cerrar balance'}
              className='sm:hidden p-1.5 rounded-sm bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-200 active:scale-95 transition-all border border-white/10 shrink-0 cursor-pointer'
              title={review.fired ? 'Salir sin aceptar ofertas y archivar carrera' : 'Cerrar balance'}
            >
              <X size={14} />
            </button>
          </div>
          <div className={`items-center gap-1.5 shrink-0 ${hasStandings ? 'flex' : 'hidden sm:flex'}`}>
            {hasStandings && (
              <div
                role='tablist'
                aria-label='Vistas de balance'
                className='grid grid-cols-2 sm:flex w-full sm:w-auto bg-[#041109] p-0.5 rounded-sm border border-emerald-400/25 gap-0.5'
              >
                <button
                  type='button'
                  role='tab'
                  aria-selected={reviewTab === 'summary'}
                  onClick={() => setReviewTab('summary')}
                  className={`px-2 py-1 text-[9px] font-black uppercase italic rounded-xs transition-all cursor-pointer border text-center ${
                    reviewTab === 'summary' ? 'bg-[#241c09] text-amber-200 border-amber-400/45' : 'text-slate-300 border-transparent hover:text-white'
                  }`}
                >
                  Balance
                </button>
                <button
                  type='button'
                  role='tab'
                  aria-selected={reviewTab === 'table'}
                  onClick={() => setReviewTab('table')}
                  className={`px-2 py-1 text-[9px] font-black uppercase italic rounded-xs transition-all cursor-pointer border text-center ${
                    reviewTab === 'table' ? 'bg-[#241c09] text-amber-200 border-amber-400/45' : 'text-slate-300 border-transparent hover:text-white'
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
              className='hidden sm:flex p-1.5 shortland:p-1 rounded-sm bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-200 active:scale-95 transition-all border border-white/10 cursor-pointer'
              title={review.fired ? 'Salir sin aceptar ofertas y archivar carrera' : 'Cerrar balance'}
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* CUERPO SCROLLEABLE */}
        <div
          className={
            reviewTab === 'table'
              ? 'flex-1 min-h-0 flex flex-col overflow-hidden p-2.5 sm:p-3.5 shortland:p-2'
              : 'flex-1 min-h-0 overflow-y-auto overscroll-y-contain [touch-action:pan-x_pan-y] custom-scrollbar p-2.5 pb-4 sm:p-3.5 sm:pb-4 shortland:p-2 shortland:pb-3 space-y-2.5'
          }
        >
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
                    <>
                      {review.clResult && <p className='text-[9.5px] font-black uppercase italic text-blue-300'>{review.clResult}</p>}
                      {review.ncResult && <p className='text-[9.5px] font-black uppercase italic text-teal-300'>{review.ncResult}</p>}
                    </>
                  )}
                  {review.clQualified && <p className='text-[9.5px] font-black uppercase italic text-sky-400'>Clasificado Champions</p>}
                  {review.uelQualified && !review.clQualified && <p className='text-[9.5px] font-black uppercase italic text-amber-400'>Clasificado Europa League</p>}
                  {review.ueclQualified && !review.clQualified && !review.uelQualified && <p className='text-[9.5px] font-black uppercase italic text-emerald-400'>Clasificado Conference League</p>}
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
                    {review.offers.map((o: any, oIdx: number) => {
                      const timing = getOfferTiming(o);
                      return (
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
                              {o.compName} · {o.compId === 'C2' ? 'Selección' : `${o.div || 1}ª`} · T{o.tier}
                            </p>
                            <span className={`mt-1 inline-block text-[6.5px] font-black uppercase px-1 py-0.2 rounded-xs border ${
                              timing.mode === 'next_season'
                                ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/35'
                                : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35'
                            }`}>
                              {timing.badgeLabel}
                            </span>
                          </div>
                          <Check size={13} className='text-emerald-400 shrink-0' />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className='flex-1 min-h-0 flex flex-col space-y-2'>
              <div className='shrink-0 flex items-center justify-between gap-2'>
                <p className='text-[10.5px] font-black uppercase italic text-emerald-300'>
                  Clasificación Final · {resolvedDiv}ª División
                </p>
                <span className='text-[9px] font-bold text-slate-400 tabular-nums'>
                  {standings.length} clubes
                </span>
              </div>

              <div className='flex-1 min-h-0 bg-[#05140b] rounded-md border border-emerald-400/25 overflow-auto overscroll-x-contain [touch-action:pan-x_pan-y] custom-scrollbar pb-1'>
                <table className='w-full text-left border-collapse min-w-[316px] sm:min-w-[490px]'>
                  <thead className='sticky top-0 z-30 bg-[#092214]'>
                    <tr className='bg-[#092214] border-b border-emerald-400/20 text-[8.5px] sm:text-[9px] font-black uppercase tracking-wider text-slate-300'>
                      <th className='sticky top-0 left-0 z-50 bg-[#092214] px-1 py-1.5 text-center w-[28px] min-w-[28px] sm:w-[32px] sm:min-w-[32px]'>#</th>
                      <th className='sticky top-0 left-[28px] sm:left-[32px] z-50 bg-[#092214] px-1.5 sm:px-2 py-1.5 w-[98px] min-w-[98px] max-w-[98px] sm:w-auto sm:min-w-[205px] sm:max-w-none border-r border-emerald-400/15'>Club</th>
                      <th className='sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-1.5 text-center w-[22px] sm:w-[30px]'>PJ</th>
                      <th className='sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-1.5 text-center w-[21px] sm:w-[28px] text-emerald-300'>G</th>
                      <th className='sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-1.5 text-center w-[21px] sm:w-[28px]'>E</th>
                      <th className='sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-1.5 text-center w-[21px] sm:w-[28px] text-rose-300'>P</th>
                      <th className='sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-1.5 text-center w-[28px] sm:w-[36px] text-amber-300'>PTS</th>
                      <th className='sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-1.5 text-center w-[26px] sm:w-[34px]'>DG</th>
                      <th className='sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-1.5 text-center w-[23px] sm:w-[32px]'>GF</th>
                      <th className='sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-1.5 text-center w-[23px] sm:w-[32px]'>GC</th>
                    </tr>
                  </thead>
                  <tbody className='divide-y divide-white/[0.06]'>
                    {standings.map((row: any, idx: number) => {
                      const rank = idx + 1;
                      const isUser = (teamId != null && row?.id === teamId) || (review.teamName && row?.name === review.teamName);
                      const zoneMeta = getLeagueZoneMeta(rank, standings.length, resolvedDiv, resolvedCompId);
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
                          <td className={`sticky left-0 z-20 ${stickyBg} px-0.5 sm:px-1 py-1.5 text-center w-[28px] min-w-[28px] sm:w-[32px] sm:min-w-[32px]`}>
                            <div className='flex items-center justify-center gap-0.5 sm:gap-1'>
                              <span className={`w-[2px] sm:w-[2.5px] h-3.5 rounded-xs shrink-0 ${zoneMeta.markerClass}`} />
                              <span className={`text-[9px] sm:text-[9.5px] font-black tabular-nums ${zoneMeta.rankClass}`}>
                                {rank}
                              </span>
                            </div>
                          </td>
                          <td className={`sticky left-[28px] sm:left-[32px] z-20 ${stickyBg} px-1 sm:px-2 py-1.5 w-[98px] min-w-[98px] max-w-[98px] sm:w-auto sm:min-w-[205px] sm:max-w-none border-r border-white/10`}>
                            <div className='flex items-center gap-1 sm:gap-1.5 min-w-0'>
                              {Shield && <Shield color1={row?.color1} color2={row?.color2} initial={row?.name} size='xs' isFlag={row?.isFlag} />}
                              <span className={`text-[9.5px] sm:text-[10px] font-black uppercase italic break-words sm:whitespace-nowrap leading-[1.1] ${
                                isUser ? 'text-amber-300' : rank === 1 ? 'text-yellow-200' : 'text-white'
                              }`}>
                                {row?.name}
                              </span>
                              {rank === 1 && <Trophy size={9} className='text-amber-400 shrink-0 hidden sm:inline' />}
                              {isUser && <span className='text-[7px] font-black uppercase text-sky-300 shrink-0'>TÚ</span>}
                            </div>
                          </td>
                          <td className='px-0.5 sm:px-1.5 py-1.5 text-center text-[9.5px] sm:text-[10px] font-bold text-slate-200 tabular-nums'>{stats.played}</td>
                          <td className='px-0.5 sm:px-1.5 py-1.5 text-center text-[9.5px] sm:text-[10px] font-bold text-emerald-300 tabular-nums'>{stats.won}</td>
                          <td className='px-0.5 sm:px-1.5 py-1.5 text-center text-[9.5px] sm:text-[10px] font-bold text-slate-300 tabular-nums'>{stats.drawn}</td>
                          <td className='px-0.5 sm:px-1.5 py-1.5 text-center text-[9.5px] sm:text-[10px] font-bold text-rose-300 tabular-nums'>{stats.lost}</td>
                          <td className='px-0.5 sm:px-1.5 py-1.5 text-center text-[10px] sm:text-[10.5px] font-black text-amber-300 tabular-nums'>{stats.pts}</td>
                          <td className={`px-0.5 sm:px-1.5 py-1.5 text-center text-[9.5px] sm:text-[10px] font-bold tabular-nums ${
                            stats.gd > 0 ? 'text-emerald-300' : stats.gd < 0 ? 'text-rose-300' : 'text-slate-400'
                          }`}>
                            {stats.gdText}
                          </td>
                          <td className='px-0.5 sm:px-1.5 py-1.5 text-center text-[9.5px] sm:text-[10px] font-semibold text-slate-300 tabular-nums'>{stats.gf}</td>
                          <td className='px-0.5 sm:px-1.5 py-1.5 text-center text-[9.5px] sm:text-[10px] font-semibold text-slate-400 tabular-nums'>{stats.ga}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className='shrink-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-[9px] font-semibold text-slate-300'>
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
                className={`w-full cn-primary-cta py-2 px-3 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer ${
                  pendingNewSeason && onProceedNewSeason ? '' : 'sm:col-span-1'
                }`}
              >
                Renovar {CONTRACT_SEASONS} Temp. en {review.teamName}
              </button>
            )}
            {pendingNewSeason && !review.fired && !review.isWorldCup && onProceedNewSeason && (
              <button
                type='button'
                onClick={onProceedNewSeason}
                className='w-full cn-primary-cta py-2 px-3 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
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
                    className='w-full cn-primary-cta py-2 px-3 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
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
                      : 'cn-primary-cta'
                  } py-2 px-3 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer`}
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
                {!pendingNewSeason && !review.contractEnd && (
                  <button
                    type='button'
                    onClick={isGlobalSeasonOver && onProceedNewSeason ? onProceedNewSeason : onStay}
                    className={`w-full py-2 px-3 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      isGlobalSeasonOver && onProceedNewSeason
                        ? 'cn-primary-cta'
                        : 'bg-slate-800 hover:bg-slate-700 text-white border border-white/10'
                    }`}
                  >
                    {isGlobalSeasonOver && onProceedNewSeason ? (
                      <>
                        <RotateCcw size={13} /> Continuar en el club · Temp. {review.season + 1}
                      </>
                    ) : (
                      'Continuar en el club'
                    )}
                  </button>
                )}
                {!pendingNewSeason && review.contractEnd && (
                  <button
                    type='button'
                    onClick={isGlobalSeasonOver && onProceedNewSeason ? onProceedNewSeason : onStay}
                    className='w-full bg-slate-800 hover:bg-slate-700 text-white py-2 px-3 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all border border-white/10 flex items-center justify-center gap-1.5 cursor-pointer'
                  >
                    {isGlobalSeasonOver && onProceedNewSeason ? (
                      <>
                        <RotateCcw size={13} /> Decidir luego · Temp. {review.season + 1}
                      </>
                    ) : (
                      'Decidir más tarde'
                    )}
                  </button>
                )}
                <button
                  type='button'
                  data-sfx='back'
                  onClick={onStay}
                  className={`w-full bg-black/50 hover:bg-black/70 text-slate-300 hover:text-white border border-white/10 py-2 px-3 rounded-sm text-[9px] font-black uppercase tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer ${
                    review.contractEnd ? 'sm:col-span-2 shortland:col-span-2' : ''
                  }`}
                >
                  <ChevronLeft size={12} /> Volver al club
                </button>
              </>
            )}
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {pendingOffer && (() => {
          const timing = getOfferTiming(pendingOffer);
          const bonus = signingRepBonus({ fromTier: review.currentTier || 1, toTier: pendingOffer.tier || 1 });
          const base = timing.mode === 'next_season'
            ? (review.fired
                ? `Firmarás un precontrato de ${CONTRACT_SEASONS} temporadas y asumirás el mando de ${pendingOffer.teamName} al inicio de la Temp. ${timing.startSeason}. Tu reputación viaja contigo.`
                : `Firmarás un precontrato de ${CONTRACT_SEASONS} temporadas: cerrarás la campaña en ${review.teamName} y tomarás el mando de ${pendingOffer.teamName} al inicio de la Temp. ${timing.startSeason}. Tu reputación viaja contigo; los PE del club actual no.`)
            : `Firmarás ${CONTRACT_SEASONS} temporadas y dejarás ${review.teamName}. Tu reputación viaja contigo; los PE del club actual no.`;
          return (
            <ConfirmSignModal
              title={timing.mode === 'next_season' ? '¿Firmar precontrato?' : '¿Estás seguro?'}
              teamName={pendingOffer.teamName}
              takeoverBadge={timing.badgeLabel}
              detail={`${pendingOffer.compName} · ${pendingOffer.compId === 'C2' ? 'Selección Nacional' : `${pendingOffer.div || 1}ª División`} · Tier ${pendingOffer.tier}`}
              contractObjectives={pendingOffer.contractObjectives || []}
              note={bonus > 0 ? `${base} Plus por dar el salto: +${bonus} de reputación.` : base}
              onCancel={() => setPendingOffer(null)}
              onConfirm={() => { const o = pendingOffer; setPendingOffer(null); onAcceptOffer(o); }}
            />
          );
        })()}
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
