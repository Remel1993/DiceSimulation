import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowDown, ArrowUp, CheckCircle2, ChevronRight, Minus, X } from 'lucide-react';
import { useBackHandler } from '@/lib/backNavigation';
import { playBoardNotification } from '@/lib/audio';
import {
  buildCurrentDecisionStats,
  extractLastMatchSummary,
  type ActiveCareerDilemma,
  type DilemmaCategory,
  type DilemmaTablePosition
} from '@/lib/careerDilemmas';
import lockerRoomImg from '@/assets/images/dilemma_locker_room_1796446641859.webp';
import pressConfImg from '@/assets/images/dilemma_press_conference_1796446642083.webp';
import trainingPitchImg from '@/assets/images/dilemma_training_pitch_1796446642076.webp';
import boardroomImg from '@/assets/images/dilemma_boardroom_office_1796446643272.webp';
import tunnelPrematchImg from '@/assets/images/dilemma_tunnel_prematch_1796446642332.webp';

const DILEMMA_SCENE_IMAGES: Record<DilemmaCategory, { src: string; alt: string; fallbackBg: string }> = {
  locker: {
    src: lockerRoomImg,
    alt: 'Vestuario profesional iluminado antes del partido',
    fallbackBg: 'from-emerald-950 via-[#071a0f] to-[#040e08]'
  },
  press: {
    src: pressConfImg,
    alt: 'Sala de prensa del estadio con micrófonos y focos',
    fallbackBg: 'from-slate-900 via-[#071510] to-[#040e08]'
  },
  training: {
    src: trainingPitchImg,
    alt: 'Campo de entrenamiento bajo lluvia y reflectores',
    fallbackBg: 'from-sky-950 via-[#061812] to-[#040e08]'
  },
  board: {
    src: boardroomImg,
    alt: 'Sala ejecutiva del club con vistas al estadio iluminado',
    fallbackBg: 'from-amber-950 via-[#0b170f] to-[#040e08]'
  },
  tunnel: {
    src: tunnelPrematchImg,
    alt: 'Túnel de vestuarios hacia el césped iluminado del estadio',
    fallbackBg: 'from-emerald-900 via-[#07160d] to-[#040e08]'
  }
};

let preloadedDilemmaImages = false;

export function preloadDilemmaSceneImages(): void {
  if (preloadedDilemmaImages || typeof window === 'undefined' || typeof Image === 'undefined') return;
  preloadedDilemmaImages = true;
  for (const scene of Object.values(DILEMMA_SCENE_IMAGES)) {
    try {
      const img = new Image();
      img.decoding = 'async';
      img.src = scene.src;
      if (typeof img.decode === 'function') {
        void img.decode().catch(() => {});
      }
    } catch {
      // Ignore preload errors in restricted environments
    }
  }
}

export interface CareerDilemmaModalProps {
  isOpen: boolean;
  dilemma: ActiveCareerDilemma | null;
  career?: any;
  boardConfidenceScore?: number | null;
  tablePosition?: DilemmaTablePosition | null;
  currentSeason?: number;
  onSelectChoice: (choice: 'A' | 'B') => void;
  onDismissResolved: () => void;
  onSkipDilemma: () => void;
}

export const CareerDilemmaModal: React.FC<CareerDilemmaModalProps> = ({
  isOpen,
  dilemma,
  career,
  boardConfidenceScore = null,
  tablePosition = null,
  currentSeason,
  onSelectChoice,
  onDismissResolved,
  onSkipDilemma
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const lastSoundKeyRef = useRef<string | null>(null);

  const isResolved = Boolean(dilemma?.resolvedChoice);
  const handleBackAction = () => {
    if (isResolved) {
      onDismissResolved();
    } else {
      onSkipDilemma();
    }
  };

  useBackHandler(isOpen, handleBackAction);

  const scene = dilemma
    ? (DILEMMA_SCENE_IMAGES[dilemma.category] || DILEMMA_SCENE_IMAGES.locker)
    : DILEMMA_SCENE_IMAGES.locker;

  useLayoutEffect(() => {
    setImgFailed(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setImgLoaded(true);
    } else {
      setImgLoaded(false);
    }
  }, [scene.src, dilemma?.id, dilemma?.week]);

  useEffect(() => {
    if (!isOpen || !dilemma || dilemma.resolvedChoice) {
      if (!isOpen) lastSoundKeyRef.current = null;
      return;
    }
    const key = `${dilemma.id}:${dilemma.week}`;
    if (lastSoundKeyRef.current !== key) {
      lastSoundKeyRef.current = key;
      playBoardNotification();
    }
  }, [isOpen, dilemma]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isResolved) {
          onDismissResolved();
        } else {
          onSkipDilemma();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isResolved, onDismissResolved, onSkipDilemma]);

  if (!isOpen || !dilemma) return null;

  const resolvedDeltas = Array.isArray(dilemma.resolvedDeltas) ? dilemma.resolvedDeltas : [];
  const lastMatch = career ? extractLastMatchSummary(career) : null;
  const currentStats = career
    ? buildCurrentDecisionStats({
        career,
        effectsList: [dilemma.optionA?.effects, dilemma.optionB?.effects],
        boardConfidenceScore,
        currentSeason
      })
    : [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, pointerEvents: 'none' }}
      transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
      data-testid='career-dilemma-modal'
      onClick={(e) => {
        if (e.target === e.currentTarget) handleBackAction();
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
        aria-label={dilemma.title}
        className='relative w-full max-w-md land:max-w-lg max-h-[92dvh] shortland:max-h-[95dvh] rounded-lg bg-[#05140b]/88 sim-modal-shell border border-emerald-400/35 shadow-[0_24px_70px_rgba(0,0,0,0.88)] flex flex-col overflow-hidden transform-gpu will-change-transform'
      >
        {/* Escena IA de fondo completo para el modal de dilema (data-modal-bg evita doble fondo en index.css) */}
        <div
          data-modal-bg='true'
          aria-hidden='true'
          className={`absolute inset-0 z-0 pointer-events-none overflow-hidden select-none bg-gradient-to-br ${scene.fallbackBg}`}
        >
          {!imgFailed && (
            <img
              ref={imgRef}
              src={scene.src}
              alt={scene.alt}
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
          <div className='absolute inset-0 bg-gradient-to-b from-[#041209]/20 via-[#05140b]/70 to-[#030e07]/92' />
        </div>

        {/* Cabecera escénica superior */}
        <div className='relative z-10 w-full min-h-[144px] sm:min-h-[172px] shortland:min-h-[96px] shrink-0 flex flex-col justify-end p-4 shortland:p-2.5'>
          <div className='absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#05140b]/88 via-[#05140b]/45 to-transparent pointer-events-none' />

          <button
            type='button'
            data-sfx='back'
            onClick={(e) => {
              e.stopPropagation();
              handleBackAction();
            }}
            aria-label={isResolved ? 'Cerrar' : 'Omitir dilema'}
            className='absolute top-2.5 right-2.5 z-30 w-10 h-10 rounded-md bg-[#0b1511]/85 hover:bg-[#17211d] border border-white/20 text-white flex items-center justify-center cursor-pointer transition-transform active:scale-95'
          >
            <X size={17} />
          </button>

          <div className='relative z-10 pr-12'>
            <p className='text-[11px] font-semibold tracking-wide text-amber-300 drop-shadow-sm'>
              {dilemma.tag} · Semana {dilemma.week} · {dilemma.teamName}
            </p>
            <h2 className='text-base sm:text-lg font-black italic text-white leading-tight mt-0.5 [text-wrap:balance] drop-shadow-sm'>
              {dilemma.title}
            </h2>
            {dilemma.isFollowup && dilemma.originLabel && (
              <p
                data-testid='dilemma-followup-origin'
                className='text-[10.5px] font-semibold text-emerald-300/95 mt-0.5 leading-snug drop-shadow-sm'
              >
                {dilemma.originLabel}
              </p>
            )}
            {(lastMatch || tablePosition) && (
              <div className='mt-1.5 flex flex-wrap items-center gap-1.5 max-w-full'>
                {lastMatch && (
                  <div
                    data-testid='dilemma-last-match'
                    className='inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-black/50 border border-white/10 text-[11px] leading-tight text-slate-200 tabular-nums max-w-full'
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
                {tablePosition && (() => {
                  const steps = Math.abs(tablePosition.delta);
                  const movementTitle =
                    tablePosition.direction === 'up'
                      ? `Subió ${steps} ${steps === 1 ? 'puesto' : 'puestos'}`
                      : tablePosition.direction === 'down'
                        ? `Bajó ${steps} ${steps === 1 ? 'puesto' : 'puestos'}`
                        : 'Sin cambios en la tabla';
                  return (
                    <div
                      data-testid='dilemma-table-position'
                      data-movement={tablePosition.direction}
                      title={movementTitle}
                      aria-label={`Posición ${tablePosition.position} de ${tablePosition.totalTeams}. ${movementTitle}`}
                      className='inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/50 border border-white/10 text-[11px] leading-tight text-slate-200 tabular-nums shrink-0'
                    >
                      <span className='text-slate-400 font-semibold'>Tabla:</span>
                      <span className='font-black text-white'>
                        {tablePosition.position}º
                      </span>
                      <span className='text-[10px] text-slate-400'>/{tablePosition.totalTeams}</span>
                      {tablePosition.direction === 'up' ? (
                        <span className='inline-flex items-center gap-0.5 font-black text-emerald-400 ml-0.5'>
                          <ArrowUp size={11} strokeWidth={2.75} aria-hidden='true' />
                          {steps > 0 && <span className='text-[10px]'>{steps}</span>}
                        </span>
                      ) : tablePosition.direction === 'down' ? (
                        <span className='inline-flex items-center gap-0.5 font-black text-rose-400 ml-0.5'>
                          <ArrowDown size={11} strokeWidth={2.75} aria-hidden='true' />
                          {steps > 0 && <span className='text-[10px]'>{steps}</span>}
                        </span>
                      ) : (
                        <span className='inline-flex items-center text-slate-400 ml-0.5'>
                          <Minus size={11} strokeWidth={2.5} aria-hidden='true' />
                        </span>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>

        {/* Cuerpo narrativo y decisiones */}
        <div className='relative z-10 p-4 pt-3 shortland:p-3 shortland:pt-2 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar bg-gradient-to-b from-[#05140b]/55 via-[#041209]/76 to-[#030e07]/88 border-t border-emerald-400/15'>
          <AnimatePresence mode='wait' initial={false}>
            {!isResolved ? (
              <motion.div
                key='dilemma-choices'
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                className='space-y-3.5 shortland:space-y-2'
              >
                <p className='text-xs sm:text-sm text-slate-100 leading-relaxed'>
                  {dilemma.prompt}
                </p>

                {currentStats.length > 0 && (
                  <div
                    data-testid='dilemma-current-stats'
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
                    data-testid='dilemma-choice-a'
                    data-sfx='action'
                    onClick={() => onSelectChoice('A')}
                    className='w-full min-h-[52px] px-3.5 py-2.5 rounded-md bg-[#0a2414]/88 hover:bg-[#103620]/95 border border-emerald-400/35 text-left flex items-center justify-between gap-3 cursor-pointer transition-all duration-150 active:scale-[0.99]'
                  >
                    <div className='min-w-0'>
                      <div className='text-xs sm:text-[13px] font-bold text-white leading-snug'>
                        {dilemma.optionA.label}
                      </div>
                      <div className='text-[11px] font-semibold text-emerald-300 tabular-nums mt-0.5'>
                        {dilemma.optionA.hint}
                      </div>
                    </div>
                    <ChevronRight size={16} className='text-emerald-300 shrink-0' />
                  </button>

                  <button
                    type='button'
                    data-testid='dilemma-choice-b'
                    data-sfx='action'
                    onClick={() => onSelectChoice('B')}
                    className='w-full min-h-[52px] px-3.5 py-2.5 rounded-md bg-[#0e1b14]/88 hover:bg-[#16291f]/95 border border-amber-400/30 text-left flex items-center justify-between gap-3 cursor-pointer transition-all duration-150 active:scale-[0.99]'
                  >
                    <div className='min-w-0'>
                      <div className='text-xs sm:text-[13px] font-bold text-white leading-snug'>
                        {dilemma.optionB.label}
                      </div>
                      <div className='text-[11px] font-semibold text-amber-300 tabular-nums mt-0.5'>
                        {dilemma.optionB.hint}
                      </div>
                    </div>
                    <ChevronRight size={16} className='text-amber-300 shrink-0' />
                  </button>
                </div>

                <div className='pt-0.5 flex justify-end'>
                  <button
                    type='button'
                    data-sfx='back'
                    onClick={onSkipDilemma}
                    className='min-h-[36px] px-2 text-[11px] font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer'
                  >
                    No intervenir esta semana
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key='dilemma-outcome'
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                data-testid='dilemma-outcome-panel'
                className='space-y-3'
              >
                <div className='flex items-start gap-2.5'>
                  <CheckCircle2 size={18} className='text-emerald-400 shrink-0 mt-0.5' />
                  <div className='space-y-1'>
                    <p className='text-xs font-bold text-emerald-300'>
                      Decisión tomada · {dilemma.resolvedChoice === 'A' ? dilemma.optionA.label : dilemma.optionB.label}
                    </p>
                    <p className='text-xs sm:text-sm text-slate-100 leading-relaxed'>
                      {dilemma.resolvedText}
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

                {dilemma.followupScheduledHint && (
                  <p
                    data-testid='dilemma-followup-hint'
                    className='text-[11px] font-semibold text-emerald-300/90 bg-emerald-950/45 border border-emerald-400/25 rounded px-2.5 py-1.5'
                  >
                    {dilemma.followupScheduledHint}
                  </p>
                )}

                <button
                  type='button'
                  data-testid='dilemma-continue-btn'
                  onClick={onDismissResolved}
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
