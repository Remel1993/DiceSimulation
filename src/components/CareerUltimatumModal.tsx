// Career Board Ultimatum Modal
import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Flame, ShieldCheck, Target, X } from 'lucide-react';
import { useBackHandler } from '@/lib/backNavigation';
import { playBoardNotification } from '@/lib/audio';
import type { UltimatumModalData } from '@/lib/career';

interface CareerUltimatumModalProps {
  isOpen: boolean;
  ultimatum: UltimatumModalData | null;
  onDismiss: () => void;
  ui?: {
    Shield?: React.ComponentType<any>;
  };
}

export const CareerUltimatumModal: React.FC<CareerUltimatumModalProps> = ({
  isOpen,
  ultimatum,
  onDismiss,
  ui
}) => {
  useBackHandler(isOpen, onDismiss);
  const lastSoundKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isOpen || !ultimatum) {
      lastSoundKeyRef.current = null;
      return;
    }
    const key = `${ultimatum.id || ''}:${ultimatum.kind}:${ultimatum.season}:${ultimatum.matchday}`;
    if (lastSoundKeyRef.current !== key) {
      lastSoundKeyRef.current = key;
      playBoardNotification();
    }
  }, [isOpen, ultimatum]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onDismiss]);

  if (!isOpen || !ultimatum) return null;

  const { Shield } = ui || {};
  const isPassed = ultimatum.kind === 'passed';

  return (
    <div className='fixed inset-0 z-[84] bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-3 shortland:p-1.5'>
      <motion.div
        initial={{ scale: 0.94, y: 12, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.94, y: 12, opacity: 0 }}
        transition={{ duration: 0.16 }}
        role='dialog'
        aria-modal='true'
        aria-label={isPassed ? 'Ultimátum Superado' : 'Ultimátum de la Directiva'}
        className={`w-full max-w-md land:max-w-lg max-h-[94dvh] rounded-md bg-[#06180d] border flex flex-col overflow-hidden ${
          isPassed
            ? 'border-emerald-500/55 shadow-[0_0_40px_rgba(16,185,129,0.24)]'
            : 'border-amber-500/60 shadow-[0_0_40px_rgba(245,158,11,0.28)]'
        }`}
      >
        {/* Cabecera */}
        <div
          className={`shrink-0 px-3 py-2.5 border-b flex items-center justify-between gap-2 ${
            isPassed
              ? 'bg-gradient-to-r from-emerald-950/90 via-green-950/70 to-[#06180d] border-emerald-500/35'
              : 'bg-gradient-to-r from-amber-950/90 via-orange-950/75 to-[#06180d] border-amber-500/35'
          }`}
        >
          <div className='flex items-center gap-2.5 min-w-0'>
            {Shield ? (
              <Shield
                color1={ultimatum.color1}
                color2={ultimatum.color2}
                initial={ultimatum.teamName}
                size='sm'
                isFlag={ultimatum.isFlag}
              />
            ) : (
              <div
                className={`w-8 h-8 rounded-sm border flex items-center justify-center shrink-0 ${
                  isPassed
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                }`}
              >
                {isPassed ? <ShieldCheck size={18} /> : <Flame size={18} />}
              </div>
            )}

            <div className='min-w-0'>
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs text-[8px] font-black uppercase tracking-wider border ${
                  isPassed
                    ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/45'
                    : 'bg-amber-500/25 text-amber-200 border-amber-400/45'
                }`}
              >
                {isPassed ? <ShieldCheck size={10} /> : <Flame size={10} />}
                {isPassed ? 'Puesto Salvado' : 'Ultimátum Oficial'}
              </span>
              <h3 className='text-sm sm:text-base font-black uppercase italic text-white leading-tight truncate mt-0.5'>
                {isPassed ? `Respaldo en ${ultimatum.teamName}` : `Reunión de Urgencia · ${ultimatum.teamName}`}
              </h3>
              <p className='text-[8.5px] font-bold uppercase text-slate-300 truncate'>
                {ultimatum.compName ? `${ultimatum.compName} · ` : ''}
                {ultimatum.div === 2 ? '2ª Div' : '1ª Div'} · Temp. {ultimatum.season} · Jornada {ultimatum.matchday}
              </p>
            </div>
          </div>

          <button
            type='button'
            onClick={onDismiss}
            className='p-1.5 rounded-sm bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-all border border-white/10 shrink-0 cursor-pointer'
            aria-label='Cerrar aviso'
          >
            <X size={14} />
          </button>
        </div>

        {/* Cuerpo */}
        <div className='p-3 space-y-2.5 overflow-y-auto overscroll-y-contain custom-scrollbar'>
          <div
            className={`rounded-sm p-2.5 border space-y-1 ${
              isPassed
                ? 'bg-emerald-950/30 border-emerald-500/35'
                : 'bg-amber-950/35 border-amber-500/35'
            }`}
          >
            <p
              className={`text-[8.5px] font-black uppercase tracking-wider flex items-center gap-1 ${
                isPassed ? 'text-emerald-300' : 'text-amber-300'
              }`}
            >
              <Target size={11} />
              {isPassed ? 'Resolución de la Junta Directiva' : 'Aviso de la Junta Directiva'}
            </p>
            <p className='text-[11px] font-bold text-slate-100 leading-snug'>
              {ultimatum.reason}
            </p>
          </div>

          <div className='grid grid-cols-3 gap-1.5 text-center'>
            <div className='bg-black/45 rounded-sm p-2 border border-white/10'>
              <p className='text-[7.5px] font-black uppercase tracking-wider text-slate-400'>Meta en Liga</p>
              <p className={`text-xs font-black italic tabular-nums mt-0.5 ${isPassed ? 'text-emerald-300' : 'text-amber-300'}`}>
                {isPassed
                  ? `${ultimatum.pointsEarned}/${ultimatum.targetPoints} pts`
                  : `${ultimatum.targetPoints} pts / ${ultimatum.matchesTotal} J.`}
              </p>
            </div>
            <div className='bg-black/45 rounded-sm p-2 border border-white/10'>
              <p className='text-[7.5px] font-black uppercase tracking-wider text-slate-400'>Clasificación</p>
              <p className='text-xs font-black italic text-white tabular-nums mt-0.5'>
                {ultimatum.position}º
                {typeof ultimatum.expected === 'number' && (
                  <span className='text-[9px] font-bold text-slate-400 not-italic'> / Esp. {ultimatum.expected}º</span>
                )}
              </p>
            </div>
            <div className='bg-black/45 rounded-sm p-2 border border-white/10'>
              <p className='text-[7.5px] font-black uppercase tracking-wider text-slate-400'>Confianza</p>
              <p className={`text-xs font-black italic tabular-nums mt-0.5 ${isPassed ? 'text-emerald-400' : 'text-rose-400'}`}>
                {ultimatum.boardConfidenceScore}%
              </p>
              {typeof ultimatum.previousBoardConfidenceScore === 'number' &&
                ultimatum.previousBoardConfidenceScore !== ultimatum.boardConfidenceScore && (
                <p className='text-[7.5px] font-bold text-slate-400 tabular-nums leading-tight mt-0.5'>
                  Antes: {ultimatum.previousBoardConfidenceScore}% ({ultimatum.boardConfidenceScore - ultimatum.previousBoardConfidenceScore > 0 ? `+${ultimatum.boardConfidenceScore - ultimatum.previousBoardConfidenceScore}` : ultimatum.boardConfidenceScore - ultimatum.previousBoardConfidenceScore}%)
                </p>
              )}
            </div>
          </div>

          {!isPassed && (
            <p className='text-[9.5px] font-bold text-rose-200/95 bg-rose-950/35 border border-rose-500/30 rounded-sm px-2.5 py-1.5 leading-snug'>
              Tienes exactamente <strong>{ultimatum.matchesTotal} jornadas de liga</strong> para sumar al menos{' '}
              <strong>{ultimatum.targetPoints} puntos</strong>. Si resulta matemáticamente imposible alcanzarlos, serás cesado al instante.
            </p>
          )}

          <button
            type='button'
            onClick={onDismiss}
            className={`w-full py-2.5 rounded-sm text-[10px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all cursor-pointer ${
              isPassed
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                : 'cn-primary-cta'
            }`}
          >
            {isPassed ? 'Continuar en el Banquillo' : 'Aceptar Reto de la Directiva'}
          </button>
        </div>
      </motion.div>
    </div>
  );
};
