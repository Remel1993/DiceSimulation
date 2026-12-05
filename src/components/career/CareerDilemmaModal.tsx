import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, ChevronRight, X } from 'lucide-react';
import { useBackHandler } from '@/lib/backNavigation';
import { playBoardNotification } from '@/lib/audio';
import type { ActiveCareerDilemma, DilemmaCategory } from '@/lib/careerDilemmas';
import lockerRoomImg from '@/assets/images/dilemma_locker_room_1796446641859.jpg';
import pressConfImg from '@/assets/images/dilemma_press_conference_1796446642083.jpg';
import trainingPitchImg from '@/assets/images/dilemma_training_pitch_1796446642076.jpg';
import boardroomImg from '@/assets/images/dilemma_boardroom_office_1796446643272.jpg';
import tunnelPrematchImg from '@/assets/images/dilemma_tunnel_prematch_1796446642332.jpg';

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

export interface CareerDilemmaModalProps {
  isOpen: boolean;
  dilemma: ActiveCareerDilemma | null;
  onSelectChoice: (choice: 'A' | 'B') => void;
  onDismissResolved: () => void;
  onSkipDilemma: () => void;
}

export const CareerDilemmaModal: React.FC<CareerDilemmaModalProps> = ({
  isOpen,
  dilemma,
  onSelectChoice,
  onDismissResolved,
  onSkipDilemma
}) => {
  const [imgFailed, setImgFailed] = useState(false);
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

  useEffect(() => {
    setImgFailed(false);
  }, [dilemma?.id, dilemma?.week]);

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
        handleBackAction();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!isOpen || !dilemma) return null;

  const scene = DILEMMA_SCENE_IMAGES[dilemma.category] || DILEMMA_SCENE_IMAGES.locker;
  const resolvedDeltas = Array.isArray(dilemma.resolvedDeltas) ? dilemma.resolvedDeltas : [];

  return (
    <div
      data-testid='career-dilemma-modal'
      className='fixed inset-0 z-[84] bg-[#020805]/75 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4 shortland:p-1.5'
    >
      <motion.div
        initial={{ scale: 0.96, y: 8, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.96, y: 8, opacity: 0 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        role='dialog'
        aria-modal='true'
        aria-label={dilemma.title}
        className='relative w-full max-w-md land:max-w-lg max-h-[92dvh] rounded-lg bg-[#05120a] border border-emerald-400/25 shadow-2xl flex flex-col overflow-hidden'
      >
        {/* Escena IA superior con degradado de contraste */}
        <div className={`relative w-full aspect-[16/9] max-h-48 shortland:max-h-28 shrink-0 overflow-hidden bg-gradient-to-br ${scene.fallbackBg}`}>
          {!imgFailed && (
            <img
              src={scene.src}
              alt={scene.alt}
              referrerPolicy='no-referrer'
              onError={() => setImgFailed(true)}
              className='w-full h-full object-cover object-center select-none'
            />
          )}
          <div className='absolute inset-0 bg-gradient-to-t from-[#05120a] via-[#05120a]/45 to-black/35' />

          <button
            type='button'
            data-sfx='back'
            onClick={handleBackAction}
            aria-label={isResolved ? 'Cerrar' : 'Omitir dilema'}
            className='absolute top-2.5 right-2.5 w-9 h-9 rounded-md bg-black/55 hover:bg-black/75 border border-white/15 text-slate-200 flex items-center justify-center cursor-pointer transition-transform active:scale-95'
          >
            <X size={16} />
          </button>

          <div className='absolute bottom-2.5 left-4 right-4'>
            <p className='text-[11px] font-semibold tracking-wide text-amber-300'>
              {dilemma.tag} · Semana {dilemma.week} · {dilemma.teamName}
            </p>
            <h2 className='text-base sm:text-lg font-black italic text-white leading-tight mt-0.5 [text-wrap:balance]'>
              {dilemma.title}
            </h2>
          </div>
        </div>

        {/* Cuerpo narrativo y decisiones */}
        <div className='p-4 shortland:p-3 space-y-3.5 shortland:space-y-2 overflow-y-auto'>
          {!isResolved ? (
            <>
              <p className='text-xs sm:text-sm text-slate-200 leading-relaxed'>
                {dilemma.prompt}
              </p>

              <div className='space-y-2'>
                <button
                  type='button'
                  data-testid='dilemma-choice-a'
                  data-sfx='action'
                  onClick={() => onSelectChoice('A')}
                  className='w-full min-h-[52px] px-3.5 py-2.5 rounded-md bg-[#0a2414]/90 hover:bg-[#103620] border border-emerald-400/35 text-left flex items-center justify-between gap-3 cursor-pointer transition-transform duration-150 active:scale-[0.99]'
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
                  className='w-full min-h-[52px] px-3.5 py-2.5 rounded-md bg-[#0e1b14]/90 hover:bg-[#16291f] border border-amber-400/30 text-left flex items-center justify-between gap-3 cursor-pointer transition-transform duration-150 active:scale-[0.99]'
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
                  className='min-h-[36px] px-2 text-[11px] font-semibold text-slate-400 hover:text-slate-200 transition-colors cursor-pointer'
                >
                  No intervenir esta semana
                </button>
              </div>
            </>
          ) : (
            <div data-testid='dilemma-outcome-panel' className='space-y-3'>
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
                <p className='text-xs font-bold text-amber-200 tabular-nums pt-1 border-t border-white/10'>
                  Impacto: {resolvedDeltas.join(' · ')}
                </p>
              )}

              <button
                type='button'
                data-testid='dilemma-continue-btn'
                onClick={onDismissResolved}
                className='w-full min-h-[44px] px-4 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-black uppercase tracking-wide cursor-pointer transition-transform duration-150 active:scale-[0.99]'
              >
                Continuar
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
