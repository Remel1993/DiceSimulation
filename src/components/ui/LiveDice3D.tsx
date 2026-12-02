import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  computeNextDieAngle,
  getDieOutcomeVisual,
  getDiePipPositions,
  normalizeDieValue,
  type DieOutcomeTone,
  type DieRotation
} from '@/lib/dice3d';
import {
  FmGoalkeeperSaveIcon,
  FmMatchBallIcon,
  FmMissWhistleIcon,
  FmPenaltyTargetIcon
} from './FmIcons';

interface LiveDice3DProps {
  value?: number | null;
  rolling: boolean;
  rollSeq?: number;
  latestLog?: string | null;
}

const FACE_DEFINITIONS: ReadonlyArray<{ face: 1 | 2 | 3 | 4 | 5 | 6; faceTransform: string }> = [
  { face: 1, faceTransform: 'rotateY(0deg) translateZ(calc(var(--die-size) / 2))' },
  { face: 2, faceTransform: 'rotateX(90deg) translateZ(calc(var(--die-size) / 2))' },
  { face: 3, faceTransform: 'rotateY(90deg) translateZ(calc(var(--die-size) / 2))' },
  { face: 4, faceTransform: 'rotateY(-90deg) translateZ(calc(var(--die-size) / 2))' },
  { face: 5, faceTransform: 'rotateX(-90deg) translateZ(calc(var(--die-size) / 2))' },
  { face: 6, faceTransform: 'rotateY(180deg) translateZ(calc(var(--die-size) / 2))' }
];

const OUTCOME_RING_CLASSES: Record<DieOutcomeTone, string> = {
  idle: 'border-white/15',
  rolling: 'border-amber-300/60',
  goal: 'border-emerald-300 shadow-[0_0_24px_rgba(16,185,129,0.75)]',
  target: 'border-sky-300 shadow-[0_0_20px_rgba(56,189,248,0.65)]',
  save: 'border-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.65)]',
  miss: 'border-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.6)]'
};

const OUTCOME_BADGE_CLASSES: Record<DieOutcomeTone, string> = {
  idle: 'bg-black/45 text-slate-300 border-white/15',
  rolling: 'bg-amber-500/20 text-amber-200 border-amber-400/45',
  goal: 'bg-emerald-500/90 text-slate-950 border-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.75)]',
  target: 'bg-sky-500/85 text-slate-950 border-sky-200 shadow-[0_0_14px_rgba(56,189,248,0.6)]',
  save: 'bg-amber-400/90 text-slate-950 border-amber-200 shadow-[0_0_14px_rgba(251,191,36,0.6)]',
  miss: 'bg-rose-600/90 text-white border-rose-300/80 shadow-[0_0_14px_rgba(244,63,94,0.55)]'
};

const DieFace: React.FC<{ face: 1 | 2 | 3 | 4 | 5 | 6; faceTransform: string }> = ({ face, faceTransform }) => {
  const pips = getDiePipPositions(face);
  const cells = new Map<string, boolean>();
  for (const [r, c] of pips) {
    cells.set(`${r},${c}`, true);
  }

  return (
    <div
      style={{
        transform: faceTransform,
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden'
      }}
      className='absolute inset-0 rounded-[16%] bg-gradient-to-br from-white via-[#f8fafc] to-[#dce4ee] border border-slate-300/95 shadow-[inset_0_1px_3px_rgba(255,255,255,0.9),inset_0_-2px_4px_rgba(15,23,42,0.18)] p-[16%] grid grid-cols-3 grid-rows-3 place-items-center'
    >
      {Array.from({ length: 9 }).map((_, idx) => {
        const r = Math.floor(idx / 3);
        const c = idx % 3;
        const active = cells.has(`${r},${c}`);
        if (!active) return <span key={idx} className='w-full h-full' />;
        return (
          <span
            key={idx}
            className={
              face === 1
                ? 'w-[78%] h-[78%] rounded-full bg-gradient-to-b from-rose-500 to-red-700'
                : 'w-[68%] h-[68%] rounded-full bg-slate-900'
            }
          />
        );
      })}
    </div>
  );
};

const INITIAL_DIE_ANGLE: DieRotation = { rx: -16, ry: 22 };

export const LiveDice3D: React.FC<LiveDice3DProps> = ({
  value,
  rolling,
  rollSeq = 0,
  latestLog = null
}) => {
  const safeValue = normalizeDieValue(value);
  const hasRolled = rollSeq > 0;
  const [rollState, setRollState] = useState<{ seq: number; angle: DieRotation }>(() => ({
    seq: rollSeq,
    angle: rollSeq > 0 ? computeNextDieAngle(INITIAL_DIE_ANGLE, safeValue, rollSeq) : INITIAL_DIE_ANGLE
  }));

  if (rollSeq !== rollState.seq) {
    setRollState({
      seq: rollSeq,
      angle: rollSeq === 0
        ? INITIAL_DIE_ANGLE
        : computeNextDieAngle(rollState.angle, safeValue, rollSeq)
    });
  }

  const angle = rollState.angle;
  const [impactTick, setImpactTick] = useState(0);
  const wasRollingRef = useRef(rolling);

  useEffect(() => {
    if (wasRollingRef.current && !rolling && hasRolled) {
      setImpactTick((t) => t + 1);
    }
    wasRollingRef.current = rolling;
  }, [rolling, hasRolled]);

  const outcome = getDieOutcomeVisual(latestLog, rolling, hasRolled);

  return (
    <div
      data-testid='live-dice-3d'
      data-dice-value={safeValue}
      data-dice-rolling={rolling ? 'true' : 'false'}
      data-dice-outcome={outcome.tone}
      aria-label={rolling ? 'Lanzando dado' : `Dado 1D6: ${safeValue}`}
      className='relative flex flex-col items-center justify-center select-none [--die-size:60px] shortland:[--die-size:46px]'
    >
      {/* Escenario 3D con perspectiva */}
      <div
        className='relative flex items-center justify-center w-[76px] h-[74px] shortland:w-[60px] shortland:h-[58px]'
        style={{ perspective: '460px' }}
      >
        {/* Sombra dinámica en el césped */}
        <motion.div
          aria-hidden='true'
          animate={
            rolling
              ? {
                  scaleX: [1, 0.58, 1.06, 0.82, 1],
                  scaleY: [1, 0.55, 1.05, 0.8, 1],
                  opacity: [0.55, 0.22, 0.62, 0.38, 0.55]
                }
              : { scaleX: 1, scaleY: 1, opacity: 0.55 }
          }
          transition={
            rolling
              ? { duration: 0.7, times: [0, 0.34, 0.64, 0.82, 1], ease: 'easeInOut' }
              : { duration: 0.2 }
          }
          className='absolute bottom-1 w-12 h-3.5 shortland:w-10 shortland:h-2.5 rounded-full bg-black/75 blur-[3px] pointer-events-none'
        />

        {/* Onda expansiva de impacto al caer */}
        {impactTick > 0 && !rolling && (
          <motion.div
            key={impactTick}
            aria-hidden='true'
            initial={{ scale: 0.55, opacity: 0.9 }}
            animate={{ scale: 1.55, opacity: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className={`absolute bottom-0.5 w-14 h-5 shortland:w-11 shortland:h-4 rounded-full border-2 pointer-events-none ${OUTCOME_RING_CLASSES[outcome.tone]}`}
          />
        )}

        {/* Trayectoria vertical (sin scale para no romper ni frenar preserve-3d en GPU móvil) */}
        <motion.div
          animate={
            rolling
              ? { y: [0, -24, 2, -7, 0] }
              : { y: 0 }
          }
          transition={
            rolling
              ? { duration: 0.7, times: [0, 0.34, 0.64, 0.82, 1], ease: [0.22, 0.82, 0.36, 1] }
              : { duration: 0.2 }
          }
          className='relative flex items-center justify-center'
          style={{ transformStyle: 'preserve-3d', willChange: 'transform' }}
        >
          {/* Cubo 3D con las 6 caras reales y giro en 3 ejes */}
          <div
            data-testid='live-dice-cube'
            style={{
              width: 'var(--die-size)',
              height: 'var(--die-size)',
              transformStyle: 'preserve-3d',
              willChange: 'transform',
              transform: `rotateX(${angle.rx}deg) rotateY(${angle.ry}deg) rotateZ(${rollSeq * 360}deg)`,
              transition: 'transform 700ms cubic-bezier(0.22, 0.82, 0.36, 1)'
            }}
            className='relative'
          >
            {FACE_DEFINITIONS.map((def) => (
              <DieFace key={def.face} face={def.face} faceTransform={def.faceTransform} />
            ))}
          </div>
        </motion.div>
      </div>

      {/* Etiqueta de resultado fija (sin saltos verticales de layout) */}
      <div className='h-5 shortland:h-4 mt-0.5 flex items-center justify-center'>
        {rolling ? (
          <span className='px-2 py-0.5 rounded-sm border text-[8.5px] font-black uppercase italic tracking-wider bg-amber-500/20 text-amber-200 border-amber-400/45'>
            Rodando...
          </span>
        ) : outcome.accentLabel ? (
          <motion.span
            key={`${rollSeq}-${outcome.tone}`}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.18 }}
            className={`px-2 py-0.5 rounded-sm border text-[8.5px] font-black uppercase italic tracking-wider inline-flex items-center gap-1 ${OUTCOME_BADGE_CLASSES[outcome.tone]}`}
          >
            {outcome.tone === 'goal' && <FmMatchBallIcon size={10} className='text-slate-950' />}
            {outcome.tone === 'target' && <FmPenaltyTargetIcon size={10} className='text-slate-950' />}
            {outcome.tone === 'save' && <FmGoalkeeperSaveIcon size={10} className='text-slate-950' />}
            {outcome.tone === 'miss' && <FmMissWhistleIcon size={10} className='text-white' />}
            <span>{outcome.accentLabel} · {safeValue}</span>
          </motion.span>
        ) : hasRolled ? (
          <span className={`px-2 py-0.5 rounded-sm border text-[8.5px] font-black uppercase italic tracking-wider ${OUTCOME_BADGE_CLASSES.idle}`}>
            Dado {safeValue}
          </span>
        ) : (
          <span className='text-[8px] font-bold uppercase tracking-widest text-emerald-100/65'>
            1D6 Listo
          </span>
        )}
      </div>
    </div>
  );
};
