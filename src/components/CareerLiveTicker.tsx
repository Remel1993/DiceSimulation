import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  List,
  Pause,
  Play,
  Swords,
  Trophy,
  X
} from 'lucide-react';
import { useBackHandler } from '@/lib/backNavigation';
import type { CareerTickerItem } from '@/lib/careerTicker';
import {
  FmDrawEqualsIcon,
  FmFlameIcon,
  FmLeagueTrophyIcon,
  FmLossCrossIcon,
  FmVictoryHandshakeIcon
} from './ui/FmIcons';

interface CareerLiveTickerProps {
  items: CareerTickerItem[];
  careerMatchSignature: string;
  variant: 'top-bar' | 'sidebar-square';
}

const getResultPillMeta = (result?: 'W' | 'D' | 'L') => {
  if (result === 'W') {
    return {
      short: 'G',
      label: 'Victoria',
      iconKind: 'W' as const,
      cls: 'bg-emerald-500/25 text-emerald-300 border-emerald-400/45'
    };
  }
  if (result === 'D') {
    return {
      short: 'E',
      label: 'Empate',
      iconKind: 'D' as const,
      cls: 'bg-amber-500/25 text-amber-300 border-amber-400/45'
    };
  }
  return {
    short: 'P',
    label: 'Derrota',
    iconKind: 'L' as const,
    cls: 'bg-rose-500/25 text-rose-300 border-rose-400/45'
  };
};

const renderResultPillIcon = (kind: 'W' | 'D' | 'L', size = 9) => {
  if (kind === 'W') return <FmVictoryHandshakeIcon size={size + 1} className='text-emerald-300' />;
  if (kind === 'D') return <FmDrawEqualsIcon size={size} className='text-amber-300' />;
  return <FmLossCrossIcon size={size} className='text-rose-300' />;
};

const getKindStyle = (kind: CareerTickerItem['kind']) => {
  switch (kind) {
    case 'career-result':
      return {
        dot: 'bg-emerald-400',
        ping: 'bg-emerald-400',
        badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
        accentBorder: 'border-emerald-400/35 hover:border-emerald-400/55',
        headerLabel: 'MI PARTIDO'
      };
    case 'career-upcoming':
      return {
        dot: 'bg-cyan-400',
        ping: 'bg-cyan-400',
        badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40',
        accentBorder: 'border-cyan-400/35 hover:border-cyan-400/55',
        headerLabel: 'MI CARRERA'
      };
    case 'league-leader':
      return {
        dot: 'bg-amber-400',
        ping: 'bg-amber-400',
        badge: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
        accentBorder: 'border-amber-400/30 hover:border-amber-400/50',
        headerLabel: 'LÍDERES'
      };
    case 'derby':
      return {
        dot: 'bg-rose-400',
        ping: 'bg-rose-400',
        badge: 'bg-rose-500/20 text-rose-300 border-rose-400/40',
        accentBorder: 'border-rose-400/35 hover:border-rose-400/55',
        headerLabel: 'CLÁSICO'
      };
  }
};

export const CareerLiveTicker: React.FC<CareerLiveTickerProps> = ({
  items,
  careerMatchSignature,
  variant
}) => {
  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [showAllModal, setShowAllModal] = useState(false);

  useBackHandler(showAllModal, () => setShowAllModal(false));

  // Siempre reiniciar al primer elemento (resultado de mi carrera) cuando cambia el último partido
  useEffect(() => {
    setIndex(0);
  }, [careerMatchSignature]);

  useEffect(() => {
    if (!items || items.length === 0) {
      setIndex(0);
      return;
    }
    setIndex(prev => (prev >= items.length ? 0 : prev));
  }, [items]);

  useEffect(() => {
    if (!items || items.length <= 1 || isPaused || showAllModal) return;
    const timer = setInterval(() => {
      setIndex(prev => (prev + 1) % items.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [items, isPaused, showAllModal]);

  if (!items || items.length === 0) return null;

  const safeIndex = index % items.length;
  const current = items[safeIndex] || items[0];
  const style = getKindStyle(current.kind);

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIndex(prev => (prev - 1 + items.length) % items.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIndex(prev => (prev + 1) % items.length);
  };

  const togglePause = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsPaused(p => !p);
  };

  const careerItems = items.filter(i => i.kind === 'career-result' || i.kind === 'career-upcoming');
  const leaderItems = items.filter(i => i.kind === 'league-leader');
  const derbyItems = items.filter(i => i.kind === 'derby');

  const renderTopBar = () => {
    const resMeta = current.kind === 'career-result' ? getResultPillMeta(current.result) : null;

    return (
      <div
        data-testid='career-live-ticker-top'
        className={`w-full bg-[#06180d]/52 backdrop-blur-sm border ${style.accentBorder} rounded-md px-2 py-1 shortland:py-0.5 shadow-lg select-none transition-colors flex flex-col land:flex-row land:items-center land:gap-2`}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setTimeout(() => setIsPaused(false), 3000)}
      >
        <div className='flex items-center justify-between gap-1.5 min-w-0 pb-0.5 border-b border-white/10 land:contents'>
          <div className='flex items-center gap-1.5 min-w-0 flex-wrap land:flex-nowrap land:shrink-0 land:order-1'>
            <div className='flex items-center gap-1 shrink-0'>
              <span className='relative flex h-2 w-2'>
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${style.ping} opacity-75`} />
                <span className={`relative inline-flex rounded-full h-2 w-2 ${style.dot}`} />
              </span>
              <span className='text-[8px] font-black tracking-wider uppercase text-slate-200'>
                {style.headerLabel}
              </span>
            </div>

            <span className={`text-[7.5px] font-black uppercase px-1.5 py-0.2 rounded-xs border leading-tight flex items-center gap-1 ${style.badge}`}>
              {current.kind === 'league-leader' ? (
                <Crown size={9} className='shrink-0' />
              ) : current.kind === 'derby' ? (
                <Swords size={9} className='shrink-0' />
              ) : (
                <FmLeagueTrophyIcon size={10} className='shrink-0 text-amber-300' />
              )}
              <span>{current.compLabel}</span>
            </span>

            {resMeta && (
              <span className={`text-[7.5px] font-black uppercase px-1 py-0.2 rounded-xs border shrink-0 inline-flex items-center gap-1 ${resMeta.cls}`}>
                {renderResultPillIcon(resMeta.iconKind, 9)}
                <span>{resMeta.label}</span>
              </span>
            )}

            {current.kind === 'career-result' && current.moraleRerollSavedGoal && (
              <span className='text-[7.5px] font-black uppercase px-1 py-0.2 rounded-xs bg-amber-500/25 text-amber-200 border border-amber-400/50 shrink-0 flex items-center gap-0.5'>
                <FmFlameIcon size={9} className='text-amber-300' /> ¡Gol Rescate!
              </span>
            )}
            {current.kind === 'career-result' && !current.moraleRerollSavedGoal && current.moraleRerollUsed && (
              <span className='text-[7.5px] font-black uppercase px-1 py-0.2 rounded-xs bg-amber-500/15 text-amber-300 border border-amber-400/35 shrink-0 flex items-center gap-0.5'>
                <FmFlameIcon size={9} className='text-amber-300' /> Aliento
              </span>
            )}
          </div>

          <div className='flex items-center gap-0.5 shrink-0 bg-[#041109]/80 rounded-sm p-0.5 border border-white/10 land:order-3'>
            <span className='text-[7px] font-black tabular-nums text-slate-400 px-1'>
              {safeIndex + 1}/{items.length}
            </span>
            <button
              type='button'
              onClick={handlePrev}
              className='p-0.5 rounded-xs text-slate-400 hover:text-white hover:bg-white/10 active:scale-95 transition-all cursor-pointer'
              title='Anterior'
              aria-label='Marcador anterior'
            >
              <ChevronLeft size={12} />
            </button>
            <button
              type='button'
              onClick={togglePause}
              className={`p-0.5 rounded-xs active:scale-95 transition-all cursor-pointer ${
                isPaused ? 'text-amber-400 bg-amber-500/20' : 'text-slate-400 hover:text-white'
              }`}
              title={isPaused ? 'Reanudar' : 'Pausar'}
              aria-label={isPaused ? 'Reanudar marcador' : 'Pausar marcador'}
            >
              {isPaused ? <Play size={10} className='fill-current' /> : <Pause size={10} />}
            </button>
            <button
              type='button'
              onClick={handleNext}
              className='p-0.5 rounded-xs text-slate-400 hover:text-white hover:bg-white/10 active:scale-95 transition-all cursor-pointer'
              title='Siguiente'
              aria-label='Siguiente marcador'
            >
              <ChevronRight size={12} />
            </button>
            <button
              type='button'
              onClick={() => setShowAllModal(true)}
              className='px-1 py-0.5 rounded-xs text-amber-300 hover:text-amber-200 hover:bg-amber-500/15 text-[8px] font-black uppercase flex items-center gap-0.5 active:scale-95 transition-all cursor-pointer'
              title='Ver resumen completo'
            >
              <List size={11} />
            </button>
          </div>
        </div>

        <button
          type='button'
          onClick={() => setShowAllModal(true)}
          className='relative w-full land:flex-1 land:min-w-0 min-h-[22px] land:min-h-[20px] flex items-center text-left cursor-pointer touch-manipulation pt-0.5 land:pt-0 land:order-2'
          title='Ver marcadores, líderes y clásicos'
        >
          <motion.div
            key={`${current.id}-${safeIndex}`}
            initial={{ opacity: 0.45, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className='flex items-center gap-1.5 whitespace-nowrap min-w-0 w-full overflow-x-auto no-scrollbar'
          >
            {current.kind === 'career-result' && (
              <span className='text-[10.5px] font-black text-white tracking-tight'>
                <span className={current.isHome ? 'text-amber-300' : 'text-slate-100'}>{current.homeName}</span>
                <span className='mx-1.5 px-1.5 py-0.2 rounded-xs bg-black/65 border border-white/20 font-mono text-[10.5px] text-white tabular-nums'>
                  {current.scoreH} - {current.scoreA}
                </span>
                <span className={!current.isHome ? 'text-amber-300' : 'text-slate-100'}>{current.awayName}</span>
              </span>
            )}

            {current.kind === 'career-upcoming' && (
              <span className='text-[10.5px] font-bold text-slate-100 tracking-tight'>
                {current.awayName ? `${current.homeName} vs ${current.awayName}` : current.text}
              </span>
            )}

            {current.kind === 'league-leader' && (
              <span className='text-[10.5px] font-semibold text-slate-100 tracking-tight'>
                1º <strong className='text-amber-300 font-black'>{current.leaderName}</strong> ({current.leaderPts} pts)
                {current.runnerUpName && (
                  <span className='text-slate-300'> · 2º {current.runnerUpName} ({current.runnerUpPts} pts)</span>
                )}
              </span>
            )}

            {current.kind === 'derby' && (
              <span className='text-[10.5px] font-semibold text-slate-100 tracking-tight'>
                <strong className='text-rose-300 font-black'>{current.derbyEmoji} {current.derbyName}:</strong>{' '}
                {current.homeName}{' '}
                {current.isUpcoming ? (
                  <span className='text-amber-300 font-black'>vs</span>
                ) : (
                  <span className='mx-1 px-1.5 py-0.2 rounded-xs bg-black/65 border border-white/20 font-mono text-[10px] font-black text-white tabular-nums'>
                    {current.scoreH} - {current.scoreA}
                  </span>
                )}{' '}
                {current.awayName}
              </span>
            )}
          </motion.div>
        </button>
      </div>
    );
  };

  const renderSidebarSquare = () => {
    const resMeta = current.kind === 'career-result' ? getResultPillMeta(current.result) : null;

    return (
      <div
        data-testid='career-live-ticker-square'
        className={`cn-stadium-panel w-full min-h-[124px] rounded-lg p-1.5 border ${style.accentBorder} flex flex-col justify-between gap-1 select-none shadow-lg transition-all`}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setTimeout(() => setIsPaused(false), 3000)}
      >
        {/* Cabecera del cuadro lateral */}
        <div className='flex items-center justify-between gap-1 shrink-0 pb-1 border-b border-white/10'>
          <div className='flex items-center gap-1 min-w-0'>
            <span className='relative flex h-1.5 w-1.5 shrink-0'>
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${style.ping} opacity-75`} />
              <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${style.dot}`} />
            </span>
            <span className='text-[7.5px] font-black uppercase tracking-wider text-slate-100 leading-tight break-words'>
              {style.headerLabel}
            </span>
          </div>
          <span className='text-[7px] font-black tabular-nums text-slate-400 bg-black/45 px-1 py-0.2 rounded-xs border border-white/10 shrink-0'>
            {safeIndex + 1}/{items.length}
          </span>
        </div>

        {/* Cuerpo corredizo compacto y legible */}
        <button
          type='button'
          onClick={() => setShowAllModal(true)}
          className='flex-1 min-h-0 w-full flex flex-col justify-center text-left cursor-pointer touch-manipulation'
          title='Ver marcadores, líderes y clásicos'
        >
          <motion.div
            key={`${current.id}-${safeIndex}`}
            initial={{ opacity: 0.35, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className='w-full space-y-1'
          >
              <div className='flex items-center justify-between gap-1 flex-wrap'>
                <span className={`text-[7px] font-black uppercase px-1 py-0.2 rounded-xs border leading-tight break-words ${style.badge}`}>
                  {current.compLabel}
                </span>
                {resMeta && (
                  <span className={`text-[7px] font-black uppercase px-1 py-0.2 rounded-xs border shrink-0 inline-flex items-center gap-0.5 ${resMeta.cls}`}>
                    {renderResultPillIcon(resMeta.iconKind, 8)}
                    <span>{resMeta.label}</span>
                  </span>
                )}
              </div>

              {current.kind === 'career-result' && (
                <div className='bg-black/45 rounded-sm px-1.5 py-1 border border-white/10 space-y-0.5'>
                  <div className='flex items-center justify-between gap-1'>
                    <span className={`text-[8.5px] font-black leading-tight break-words ${current.isHome ? 'text-amber-300' : 'text-slate-100'}`}>
                      {current.homeName}
                    </span>
                    <span className='text-[10.5px] font-black italic font-mono tabular-nums text-white shrink-0'>
                      {current.scoreH}
                    </span>
                  </div>
                  <div className='flex items-center justify-between gap-1'>
                    <span className={`text-[8.5px] font-black leading-tight break-words ${!current.isHome ? 'text-amber-300' : 'text-slate-100'}`}>
                      {current.awayName}
                    </span>
                    <span className='text-[10.5px] font-black italic font-mono tabular-nums text-white shrink-0'>
                      {current.scoreA}
                    </span>
                  </div>
                  {(current.moraleRerollSavedGoal || current.moraleRerollUsed) && (
                    <div className='pt-0.5 border-t border-white/10 flex items-center gap-1 text-[7px] font-black text-amber-300 leading-tight'>
                      <FmFlameIcon size={10} className='shrink-0 text-amber-400' />
                      <span>
                        {current.moraleRerollSavedGoal ? '¡Gol rescate!' : 'Aliento usado'}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {current.kind === 'career-upcoming' && (
                <div className='bg-black/45 rounded-sm px-1.5 py-1.5 border border-white/10 space-y-0.5'>
                  <p className='text-[8px] font-bold uppercase text-cyan-300 leading-tight break-words'>
                    {current.subLabel || 'Próximo'}
                  </p>
                  <p className='text-[9px] font-black text-white leading-tight break-words'>
                    {current.awayName ? `${current.homeName} vs ${current.awayName}` : current.homeName}
                  </p>
                </div>
              )}

              {current.kind === 'league-leader' && (
                <div className='bg-black/45 rounded-sm px-1.5 py-1 border border-white/10 space-y-0.5'>
                  <div className='flex items-center justify-between gap-1'>
                    <span className='text-[8.5px] font-black text-amber-300 leading-tight break-words'>
                      1º {current.leaderName}
                    </span>
                    <span className='text-[8.5px] font-black tabular-nums text-white bg-amber-500/20 px-1 rounded-xs border border-amber-400/30 shrink-0'>
                      {current.leaderPts}p
                    </span>
                  </div>
                  {current.runnerUpName && (
                    <div className='flex items-center justify-between gap-1 text-[8px] text-slate-300'>
                      <span className='leading-tight break-words'>2º {current.runnerUpName}</span>
                      <span className='tabular-nums font-bold shrink-0'>{current.runnerUpPts}p</span>
                    </div>
                  )}
                </div>
              )}

              {current.kind === 'derby' && (
                <div className='bg-black/45 rounded-sm px-1.5 py-1 border border-white/10 space-y-0.5'>
                  <p className='text-[7.5px] font-black text-rose-300 leading-tight break-words'>
                    {current.derbyEmoji} {current.derbyName}
                  </p>
                  {current.isUpcoming ? (
                    <p className='text-[8.5px] font-bold text-slate-100 leading-tight break-words'>
                      {current.homeName} <span className='text-amber-300'>vs</span> {current.awayName}
                    </p>
                  ) : (
                    <>
                      <div className='flex items-center justify-between gap-1'>
                        <span className='text-[8.5px] font-black text-white leading-tight break-words'>{current.homeName}</span>
                        <span className='text-[9.5px] font-black font-mono tabular-nums text-amber-300 shrink-0'>{current.scoreH}</span>
                      </div>
                      <div className='flex items-center justify-between gap-1'>
                        <span className='text-[8.5px] font-black text-white leading-tight break-words'>{current.awayName}</span>
                        <span className='text-[9.5px] font-black font-mono tabular-nums text-amber-300 shrink-0'>{current.scoreA}</span>
                      </div>
                    </>
                  )}
                </div>
              )}
            </motion.div>
        </button>

        {/* Controles mini */}
        <div className='flex items-center justify-between gap-1 shrink-0 pt-0.5 border-t border-white/10'>
          <div className='flex items-center gap-0.5'>
            <button
              type='button'
              onClick={handlePrev}
              className='p-0.5 rounded-xs text-slate-400 hover:text-white hover:bg-white/10 active:scale-95 transition-all cursor-pointer'
              title='Anterior'
              aria-label='Marcador anterior'
            >
              <ChevronLeft size={12} />
            </button>
            <button
              type='button'
              onClick={togglePause}
              className={`p-0.5 rounded-xs active:scale-95 transition-all cursor-pointer ${
                isPaused ? 'text-amber-400 bg-amber-500/20' : 'text-slate-400 hover:text-white'
              }`}
              title={isPaused ? 'Reanudar' : 'Pausar'}
              aria-label={isPaused ? 'Reanudar marcador' : 'Pausar marcador'}
            >
              {isPaused ? <Play size={10} className='fill-current' /> : <Pause size={10} />}
            </button>
            <button
              type='button'
              onClick={handleNext}
              className='p-0.5 rounded-xs text-slate-400 hover:text-white hover:bg-white/10 active:scale-95 transition-all cursor-pointer'
              title='Siguiente'
              aria-label='Siguiente marcador'
            >
              <ChevronRight size={12} />
            </button>
          </div>

          <button
            type='button'
            onClick={() => setShowAllModal(true)}
            className='px-1.5 py-0.5 rounded-xs bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-[7.5px] font-black uppercase text-emerald-200 flex items-center gap-0.5 active:scale-95 transition-all cursor-pointer'
            title='Ver todos los marcadores'
          >
            <List size={10} />
            <span>Todo</span>
          </button>
        </div>
      </div>
    );
  };

  const modalNode =
    showAllModal && typeof document !== 'undefined'
      ? createPortal(
          <div
            onClick={() => setShowAllModal(false)}
            className='fixed inset-0 z-[120] bg-[#030c06]/55 flex items-center justify-center p-2.5 sm:p-4 shortland:p-1.5'
          >
            <div
              onClick={e => e.stopPropagation()}
              role='dialog'
              aria-modal='true'
              aria-label='Marcador en Vivo: Carrera, Líderes y Clásicos'
              data-testid='career-live-ticker-modal'
              className='w-full max-w-md land:max-w-lg bg-[#082012]/82 sim-modal-shell sim-view-enter text-slate-100 rounded-md border border-emerald-400/55 p-3 sm:p-4 shadow-2xl max-h-[94dvh] flex flex-col overflow-hidden'
            >
              <div className='flex items-center justify-between pb-2.5 border-b border-white/10 mb-2.5 shrink-0'>
                <div className='flex items-center gap-2 min-w-0'>
                  <div className='w-8 h-8 rounded-sm bg-emerald-500/20 text-emerald-300 flex items-center justify-center border border-emerald-400/40 shrink-0'>
                    <Trophy size={15} />
                  </div>
                  <div className='min-w-0'>
                    <h3 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>
                      Marcador en Vivo
                    </h3>
                    <p className='text-[8px] font-bold uppercase tracking-wider text-slate-400 leading-tight break-words'>
                      Carrera, líderes y clásicos ({items.length})
                    </p>
                  </div>
                </div>
                <button
                  type='button'
                  onClick={() => setShowAllModal(false)}
                  aria-label='Cerrar marcador'
                  className='p-1.5 rounded-sm bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white active:scale-95 transition-all border border-white/10 shrink-0 cursor-pointer'
                >
                  <X size={15} />
                </button>
              </div>

              <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar space-y-3 pr-1'>
                {careerItems.length > 0 && (
                  <div className='space-y-1.5'>
                    <p className='text-[8.5px] font-black uppercase tracking-widest text-emerald-300'>
                      Mi Último Partido
                    </p>
                    {careerItems.map(item => {
                      const resMeta = item.kind === 'career-result' ? getResultPillMeta(item.result) : null;
                      return (
                        <div key={item.id} className='p-2 bg-[#041109]/85 border border-emerald-400/30 rounded-sm space-y-1'>
                          <div className='flex items-center justify-between gap-2'>
                            <span className='text-[8px] font-black uppercase text-emerald-300'>{item.compLabel}</span>
                            {resMeta && (
                              <span className={`text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs border inline-flex items-center gap-1 ${resMeta.cls}`}>
                                {renderResultPillIcon(resMeta.iconKind, 9)}
                                <span>{resMeta.label}</span>
                              </span>
                            )}
                          </div>
                          <p className='text-[11px] font-bold text-white'>{item.text}</p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {leaderItems.length > 0 && (
                  <div className='space-y-1.5'>
                    <p className='text-[8.5px] font-black uppercase tracking-widest text-amber-300'>
                      Líderes de Liga
                    </p>
                    <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5'>
                      {leaderItems.map(item => (
                        <div key={item.id} className='p-2 bg-[#041109]/85 border border-amber-400/25 rounded-sm space-y-0.5'>
                          <span className='text-[7.5px] font-black uppercase text-amber-400 block leading-tight break-words'>{item.compLabel}</span>
                          <p className='text-[10.5px] font-black text-white leading-tight break-words'>
                            1º {item.leaderName} <span className='text-amber-300'>({item.leaderPts} pts)</span>
                          </p>
                          {item.runnerUpName && (
                            <p className='text-[9px] font-semibold text-slate-400 leading-tight break-words'>
                              2º {item.runnerUpName} ({item.runnerUpPts} pts)
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {derbyItems.length > 0 && (
                  <div className='space-y-1.5'>
                    <p className='text-[8.5px] font-black uppercase tracking-widest text-rose-300'>
                      Derbys y Clásicos
                    </p>
                    {derbyItems.map(item => (
                      <div key={item.id} className='p-2 bg-[#041109]/85 border border-rose-400/25 rounded-sm space-y-0.5'>
                        <div className='flex items-center justify-between gap-2'>
                          <span className='text-[8px] font-black uppercase text-rose-300'>
                            {item.derbyEmoji} {item.derbyName}
                          </span>
                          <span className='text-[7.5px] font-bold text-slate-400'>{item.compLabel}</span>
                        </div>
                        <p className='text-[10.5px] font-bold text-white'>
                          {item.homeName}{' '}
                          {item.isUpcoming ? (
                            <span className='text-amber-300'>vs</span>
                          ) : (
                            <span className='font-mono text-amber-300'>{item.scoreH} - {item.scoreA}</span>
                          )}{' '}
                          {item.awayName}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type='button'
                onClick={() => setShowAllModal(false)}
                className='mt-2.5 shrink-0 w-full bg-slate-800 hover:bg-slate-700 text-white py-2.5 rounded-sm text-[10px] font-black uppercase italic tracking-widest active:scale-95 transition-all border border-white/10 cursor-pointer'
              >
                Cerrar
              </button>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      {variant === 'top-bar' ? renderTopBar() : renderSidebarSquare()}
      {modalNode}
    </>
  );
};
