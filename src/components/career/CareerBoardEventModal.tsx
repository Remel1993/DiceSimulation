import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Building2, CheckCircle2, ChevronRight, Trophy, X } from 'lucide-react';
import { useBackHandler } from '@/lib/backNavigation';
import { playBoardNotification } from '@/lib/audio';
import type { ActiveBoardEvent } from '@/lib/careerBoardEvents';
import { buildCurrentDecisionStats, extractLastMatchSummary } from '@/lib/careerDilemmas';
import boardroomImg from '@/assets/images/dilemma_boardroom_office_1796446643272.webp';

export interface CareerBoardEventModalProps {
  isOpen: boolean;
  event: ActiveBoardEvent | null;
  career?: any;
  boardConfidenceScore?: number | null;
  onSelectChoice: (choice: 'A' | 'B') => void;
  onDismiss: (wasSkipped: boolean) => void;
}

export const CareerBoardEventModal: React.FC<CareerBoardEventModalProps> = ({
  isOpen,
  event,
  career,
  boardConfidenceScore = null,
  onSelectChoice,
  onDismiss
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const lastSoundKeyRef = useRef<string | null>(null);

  const isResolvedView = Boolean(event?.isResolution || event?.resolvedChoice);
  const handleClose = () => {
    onDismiss(!isResolvedView);
  };

  useBackHandler(isOpen, handleClose);

  useLayoutEffect(() => {
    setImgFailed(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setImgLoaded(true);
    } else {
      setImgLoaded(false);
    }
  }, [event?.id, event?.week]);

  useEffect(() => {
    if (!isOpen || !event || event.resolvedChoice) {
      if (!isOpen) lastSoundKeyRef.current = null;
      return;
    }
    const key = `${event.id}:${event.week}`;
    if (lastSoundKeyRef.current !== key) {
      lastSoundKeyRef.current = key;
      playBoardNotification();
    }
  }, [isOpen, event]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isResolvedView, onDismiss]);

  if (!isOpen || !event) return null;

  const isWarningOrFail = event.kind === 'midseason_warning' || event.kind === 'challenge_failed';
  const resolvedDeltas = Array.isArray(event.resolvedDeltas) ? event.resolvedDeltas : [];
  const challengeResults = Array.isArray(event.challengeMeta?.results) ? event.challengeMeta.results : [];
  const challengeMatchLabels = Array.isArray(event.challengeMeta?.matchLabels) ? event.challengeMeta.matchLabels : [];
  const lastMatch = career ? extractLastMatchSummary(career) : null;
  const displayBoardConfidence =
    typeof boardConfidenceScore === 'number' && Number.isFinite(boardConfidenceScore)
      ? Math.max(0, Math.min(100, Math.round(boardConfidenceScore)))
      : event.boardConfidenceScore;
  const currentStats = career
    ? event.optionA && event.optionB
      ? buildCurrentDecisionStats({
          career,
          effectsList: [event.optionA.effects, event.optionB.effects],
          boardConfidenceScore: displayBoardConfidence,
          extendsContract: Boolean(event.optionA.extendsContractYears || event.optionB.extendsContractYears),
          currentSeason: event.season
        })
      : event.isResolution
        ? buildCurrentDecisionStats({
            career,
            effectsList: [
              event.kind === 'challenge_passed'
                ? { peDelta: 1, repDelta: 1, moraleDelta: 1, boardMomentumDelta: 1 }
                : { moraleDelta: -1, boardMomentumDelta: -1 }
            ],
            boardConfidenceScore: displayBoardConfidence,
            currentSeason: event.season
          })
        : []
    : [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, pointerEvents: 'none' }}
      transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
      data-testid='career-board-event-modal'
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className='fixed inset-0 z-[84] bg-[#020a05]/70 flex items-center justify-center p-2.5 sm:p-4 shortland:p-1.5'
    >
      <motion.div
        initial={{ scale: 0.96, y: 10, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.97, y: 6, opacity: 0 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        role='dialog'
        aria-modal='true'
        aria-label={event.title}
        className={`relative w-full max-w-md land:max-w-lg max-h-[92dvh] shortland:max-h-[95dvh] rounded-lg bg-[#05140b]/88 sim-modal-shell border ${
          isWarningOrFail ? 'border-amber-400/40' : 'border-emerald-400/35'
        } shadow-[0_24px_70px_rgba(0,0,0,0.88)] flex flex-col overflow-hidden transform-gpu will-change-transform`}
      >
        {/* Escena IA de sala ejecutiva en el palco */}
        <div
          data-modal-bg='true'
          aria-hidden='true'
          className='absolute inset-0 z-0 pointer-events-none overflow-hidden select-none bg-gradient-to-br from-amber-950 via-[#0b170f] to-[#040e08]'
        >
          {!imgFailed && (
            <img
              ref={imgRef}
              src={boardroomImg}
              alt='Sala ejecutiva del club con vistas al estadio iluminado'
              loading='eager'
              decoding='async'
              fetchPriority='high'
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgFailed(true)}
              className={`w-full h-full object-cover object-center select-none transition-opacity duration-200 ease-out will-change-opacity ${
                imgLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
          <div className='absolute inset-0 bg-gradient-to-b from-[#041209]/25 via-[#05140b]/72 to-[#030e07]/94' />
        </div>

        {/* Cabecera superior del palco */}
        <div className='relative z-10 w-full min-h-[144px] sm:min-h-[168px] shortland:min-h-[94px] shrink-0 flex flex-col justify-end p-4 shortland:p-2.5'>
          <div className='absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#05140b]/90 via-[#05140b]/45 to-transparent pointer-events-none' />

          <button
            type='button'
            data-sfx='back'
            onClick={(e) => {
              e.stopPropagation();
              handleClose();
            }}
            aria-label={isResolvedView ? 'Cerrar' : 'Posponer reunión'}
            className='absolute top-2.5 right-2.5 z-30 w-10 h-10 rounded-md bg-[#0b1511]/85 hover:bg-[#17211d] border border-white/20 text-white flex items-center justify-center cursor-pointer transition-transform active:scale-95'
          >
            <X size={17} />
          </button>

          <div className='relative z-10 pr-12'>
            <div className='flex items-center gap-2 flex-wrap'>
              <span className='inline-flex items-center gap-1 text-[11px] font-semibold tracking-wide text-amber-300 drop-shadow-sm'>
                <Building2 size={12} />
                {event.badge} · Semana {event.week}
              </span>
              <span className='text-[11px] font-bold px-1.5 py-0.5 rounded bg-black/50 border border-white/15 text-slate-200 tabular-nums'>
                Confianza {displayBoardConfidence}%
              </span>
            </div>
            <h2 className='text-base sm:text-lg font-black italic text-white leading-tight mt-1 [text-wrap:balance] drop-shadow-sm'>
              {event.title}
            </h2>
            <p className='text-[11px] font-semibold text-emerald-300/95 mt-0.5'>
              {event.subtitle}
            </p>
            {!isResolvedView && lastMatch && (
              <div
                data-testid='board-event-last-match'
                className='mt-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-black/50 border border-white/10 text-[11px] leading-tight text-slate-200 tabular-nums max-w-full'
              >
                <span className='text-slate-400 font-semibold shrink-0'>Último:</span>
                <span
                  className={`font-black shrink-0 ${
                    lastMatch.result === 'W'
                      ? 'text-emerald-300'
                      : lastMatch.result === 'D'
                        ? 'text-amber-300'
                        : 'text-red-300'
                  }`}
                >
                  {lastMatch.result === 'W' ? 'G' : lastMatch.result === 'D' ? 'E' : 'P'}
                </span>
                {lastMatch.scoreLabel && (
                  <span className='font-bold text-white shrink-0'>{lastMatch.scoreLabel}</span>
                )}
                <span className='text-[#e5ebe8] break-words leading-tight'>
                  {lastMatch.venueLabel === 'Fuera' ? '@' : 'vs'} {lastMatch.rival}
                </span>
                {lastMatch.competitionLabel && (
                  <span className='text-[10px] text-slate-400 shrink-0'>· {lastMatch.competitionLabel}</span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Cuerpo y opciones */}
        <div className='relative z-10 p-4 pt-3 shortland:p-3 shortland:pt-2 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar bg-gradient-to-b from-[#05140b]/55 via-[#041209]/76 to-[#030e07]/90 border-t border-emerald-400/15'>
          <AnimatePresence mode='wait' initial={false}>
            {!isResolvedView && event.optionA && event.optionB ? (
              <motion.div
                key='board-choices'
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                className='space-y-3.5 shortland:space-y-2'
              >
                <p className='text-xs sm:text-sm text-slate-100 leading-relaxed'>
                  {event.prompt}
                </p>

                {currentStats.length > 0 && (
                  <div
                    data-testid='board-event-current-stats'
                    className='rounded-md bg-black/35 border border-white/10 px-2.5 py-2 shortland:py-1.5'
                  >
                    <p className='text-[10px] font-bold uppercase tracking-wider text-slate-300/90 mb-1'>
                      Valores actuales en decisión
                    </p>
                    <div className='flex flex-wrap items-center gap-x-3.5 gap-y-1'>
                      {currentStats.map(stat => (
                        <div key={stat.key} className='flex items-baseline gap-1.5 text-xs tabular-nums'>
                          <span className='text-[11px] font-semibold text-slate-300'>{stat.label}</span>
                          <span
                            className={`font-black ${
                              stat.tone === 'good'
                                ? 'text-emerald-300'
                                : stat.tone === 'warn'
                                  ? 'text-amber-300'
                                  : stat.tone === 'bad'
                                    ? 'text-red-300'
                                    : 'text-slate-100'
                            }`}
                          >
                            {stat.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className='space-y-2'>
                  <button
                    type='button'
                    data-testid='board-event-choice-a'
                    data-sfx='action'
                    onClick={() => onSelectChoice('A')}
                    className='w-full min-h-[52px] px-3.5 py-2.5 rounded-md bg-[#0a2414]/88 hover:bg-[#103620]/95 border border-emerald-400/35 text-left flex items-center justify-between gap-3 cursor-pointer transition-all duration-150 active:scale-[0.99]'
                  >
                    <div className='min-w-0'>
                      <div className='text-xs sm:text-[13px] font-bold text-white leading-snug'>
                        {event.optionA.label}
                      </div>
                      <div className='text-[11px] font-semibold text-emerald-300 tabular-nums mt-0.5'>
                        {event.optionA.hint}
                      </div>
                    </div>
                    <ChevronRight size={16} className='text-emerald-300 shrink-0' />
                  </button>

                  <button
                    type='button'
                    data-testid='board-event-choice-b'
                    data-sfx='action'
                    onClick={() => onSelectChoice('B')}
                    className='w-full min-h-[52px] px-3.5 py-2.5 rounded-md bg-[#0e1b14]/88 hover:bg-[#16291f]/95 border border-amber-400/30 text-left flex items-center justify-between gap-3 cursor-pointer transition-all duration-150 active:scale-[0.99]'
                  >
                    <div className='min-w-0'>
                      <div className='text-xs sm:text-[13px] font-bold text-white leading-snug'>
                        {event.optionB.label}
                      </div>
                      <div className='text-[11px] font-semibold text-amber-300 tabular-nums mt-0.5'>
                        {event.optionB.hint}
                      </div>
                    </div>
                    <ChevronRight size={16} className='text-amber-300 shrink-0' />
                  </button>
                </div>

                <div className='pt-0.5 flex justify-end'>
                  <button
                    type='button'
                    data-sfx='back'
                    onClick={() => onDismiss(true)}
                    className='min-h-[36px] px-2 text-[11px] font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer'
                  >
                    Posponer esta reunión
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key='board-outcome'
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                data-testid='board-event-outcome-panel'
                className='space-y-3'
              >
                {event.isResolution && (
                  <p className='text-xs sm:text-sm text-slate-100 leading-relaxed'>
                    {event.prompt}
                  </p>
                )}

                {challengeResults.length > 0 && (
                  <div className='flex items-center gap-2 flex-wrap pt-0.5'>
                    <span className='text-[11px] font-semibold text-slate-300'>Serie:</span>
                    <div className='flex items-center gap-1.5 flex-wrap'>
                      {challengeResults.map((res, idx) => (
                        <span
                          key={`${res}-${idx}`}
                          className={`px-2 py-0.5 rounded text-[11px] font-black ${
                            res === 'W'
                              ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                              : res === 'D'
                                ? 'bg-amber-500/25 text-amber-300 border border-amber-400/40'
                                : 'bg-red-500/25 text-red-300 border border-red-400/40'
                          }`}
                        >
                          {res === 'W' ? 'G' : res === 'D' ? 'E' : 'P'}
                          {challengeMatchLabels[idx] ? ` · ${challengeMatchLabels[idx]}` : ''}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className='flex items-start gap-2.5'>
                  {event.kind === 'challenge_failed' ? (
                    <AlertTriangle size={18} className='text-amber-400 shrink-0 mt-0.5' />
                  ) : event.kind === 'challenge_passed' ? (
                    <Trophy size={18} className='text-emerald-400 shrink-0 mt-0.5' />
                  ) : (
                    <CheckCircle2 size={18} className='text-emerald-400 shrink-0 mt-0.5' />
                  )}
                  <div className='space-y-1'>
                    {event.resolvedChoice && event.optionA && event.optionB && (
                      <p className='text-xs font-bold text-emerald-300'>
                        Postura tomada · {event.resolvedChoice === 'A' ? event.optionA.label : event.optionB.label}
                      </p>
                    )}
                    <p className='text-xs sm:text-sm text-slate-100 leading-relaxed'>
                      {event.resolvedText}
                    </p>
                  </div>
                </div>

                {resolvedDeltas.length > 0 && (
                  <div className='space-y-1 pt-1 border-t border-white/10'>
                    <p className='text-xs font-bold text-amber-200 tabular-nums'>
                      Impacto: {resolvedDeltas.join(' · ')}
                    </p>
                    {currentStats.length > 0 && (
                      <div className='flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-300 tabular-nums'>
                        <span className='font-semibold text-slate-400'>Ahora:</span>
                        {currentStats.map(stat => (
                          <span key={stat.key} className='inline-flex items-baseline gap-1'>
                            <span className='text-slate-300'>{stat.label}</span>
                            <span
                              className={`font-bold ${
                                stat.tone === 'good'
                                  ? 'text-emerald-300'
                                  : stat.tone === 'warn'
                                    ? 'text-amber-300'
                                    : stat.tone === 'bad'
                                      ? 'text-red-300'
                                      : 'text-slate-100'
                              }`}
                            >
                              {stat.value}
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <button
                  type='button'
                  data-testid='board-event-continue-btn'
                  onClick={() => onDismiss(false)}
                  className='w-full min-h-[44px] px-4 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-black uppercase tracking-wide cursor-pointer transition-all duration-150 active:scale-[0.99]'
                >
                  Continuar
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
};
