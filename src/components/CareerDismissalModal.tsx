// Career Dismissal Alert Modal
import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { AlertOctagon, FileText, X, TrendingDown, ShieldAlert } from 'lucide-react';
import { useBackHandler } from '@/lib/backNavigation';
import { playBoardNotification } from '@/lib/audio';

export interface CareerDismissalData {
  id?: string;
  season: number;
  matchday?: number;
  isEndOfSeason?: boolean;
  teamName: string;
  compName?: string;
  div?: number;
  tier?: number;
  color1?: string;
  color2?: string;
  isFlag?: boolean;
  position: number;
  expected?: number;
  totalTeams?: number;
  boardConfidenceScore?: number;
  previousBoardConfidenceScore?: number;
  reason: string;
  repPenalty: number;
  repAfter: number;
  offersCount?: number;
}

interface CareerDismissalModalProps {
  isOpen: boolean;
  dismissal: CareerDismissalData | null;
  onViewRescueOffers: () => void;
  onViewSeasonReview?: () => void;
  onDeclineAndArchive?: () => void;
  onDismiss: () => void;
  ui?: {
    Shield?: React.ComponentType<any>;
  };
}

export const CareerDismissalModal: React.FC<CareerDismissalModalProps> = ({
  isOpen,
  dismissal,
  onViewRescueOffers,
  onViewSeasonReview,
  onDeclineAndArchive,
  onDismiss,
  ui
}) => {
  useBackHandler(isOpen, onDismiss);
  const lastSoundKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isOpen || !dismissal) {
      lastSoundKeyRef.current = null;
      return;
    }
    const key = `${dismissal.id || ''}:${dismissal.teamName}:${dismissal.season}:${dismissal.matchday ?? 'eos'}`;
    if (lastSoundKeyRef.current !== key) {
      lastSoundKeyRef.current = key;
      playBoardNotification();
    }
  }, [isOpen, dismissal]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onDismiss]);

  if (!isOpen || !dismissal) return null;

  const { Shield } = ui || {};
  const offersCount = dismissal.offersCount ?? 0;

  return (
    <div className='fixed inset-0 z-[85] bg-black/88 backdrop-blur-md flex items-center justify-center p-2 sm:p-3 shortland:p-1.5'>
      <motion.div
        initial={{ scale: 0.94, y: 12, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.94, y: 12, opacity: 0 }}
        transition={{ duration: 0.16 }}
        role='dialog'
        aria-modal='true'
        aria-label='Alerta de Despido de la Directiva'
        className='w-full max-w-md land:max-w-lg max-h-[95dvh] rounded-md bg-[#06180d] border border-rose-500/55 shadow-[0_0_45px_rgba(244,63,94,0.28)] flex flex-col overflow-hidden'
      >
        {/* Cabecera */}
        <div className='shrink-0 px-3 py-2.5 bg-gradient-to-r from-rose-950/90 via-red-950/75 to-[#06180d] border-b border-rose-500/35 flex items-center justify-between gap-2'>
          <div className='flex items-center gap-2.5 min-w-0'>
            {Shield ? (
              <Shield
                color1={dismissal.color1}
                color2={dismissal.color2}
                initial={dismissal.teamName}
                size='sm'
                isFlag={dismissal.isFlag}
              />
            ) : (
              <div className='w-8 h-8 rounded-sm bg-rose-500/20 text-rose-400 border border-rose-500/40 flex items-center justify-center shrink-0'>
                <AlertOctagon size={18} />
              </div>
            )}
            <div className='min-w-0'>
              <span className='inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs text-[8px] font-black uppercase tracking-wider bg-rose-500/25 text-rose-200 border border-rose-400/45'>
                <ShieldAlert size={10} />
                {dismissal.isEndOfSeason ? 'Cese de Fin de Temporada' : 'Despido Inmediato'}
              </span>
              <h3 className='text-sm sm:text-base font-black uppercase italic text-white leading-tight truncate mt-0.5'>
                Cese en {dismissal.teamName}
              </h3>
              <p className='text-[8.5px] font-bold uppercase text-slate-300 truncate'>
                {dismissal.compName ? `${dismissal.compName} · ` : ''}
                {dismissal.div === 2 ? '2ª Div' : '1ª Div'} · Temp. {dismissal.season}
                {!dismissal.isEndOfSeason && dismissal.matchday ? ` · Jornada ${dismissal.matchday}` : ''}
              </p>
            </div>
          </div>

          <button
            type='button'
            onClick={onDismiss}
            className='p-1.5 rounded-sm bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-all border border-white/10 shrink-0 cursor-pointer'
            title='Cerrar alerta'
            aria-label='Cerrar alerta'
          >
            <X size={14} />
          </button>
        </div>

        {/* Contenido */}
        <div className='p-3 space-y-2.5 overflow-y-auto overscroll-y-contain custom-scrollbar'>
          <div className='rounded-sm p-2.5 bg-rose-950/35 border border-rose-500/35 space-y-1'>
            <p className='text-[8.5px] font-black uppercase tracking-wider text-rose-300 flex items-center gap-1'>
              <AlertOctagon size={11} /> Comunicado Oficial de la Junta Directiva
            </p>
            <p className='text-[11px] font-bold text-slate-100 leading-snug'>
              {dismissal.reason}
            </p>
          </div>

          <div className='grid grid-cols-3 gap-1.5 text-center'>
            <div className='bg-black/45 rounded-sm p-2 border border-white/10'>
              <p className='text-[7.5px] font-black uppercase tracking-wider text-slate-400'>Clasificación</p>
              <p className='text-xs font-black italic text-white tabular-nums mt-0.5'>
                {dismissal.position}º
                {typeof dismissal.expected === 'number' && (
                  <span className='text-[9px] font-bold text-slate-400 not-italic'> / Esp. {dismissal.expected}º</span>
                )}
              </p>
            </div>
            <div className='bg-black/45 rounded-sm p-2 border border-white/10'>
              <p className='text-[7.5px] font-black uppercase tracking-wider text-slate-400'>Confianza</p>
              <p className='text-xs font-black italic text-rose-400 tabular-nums mt-0.5'>
                {typeof dismissal.boardConfidenceScore === 'number' ? `${dismissal.boardConfidenceScore}%` : 'Crítica'}
              </p>
              {typeof dismissal.boardConfidenceScore === 'number' &&
                typeof dismissal.previousBoardConfidenceScore === 'number' &&
                dismissal.previousBoardConfidenceScore !== dismissal.boardConfidenceScore && (
                <p className='text-[7.5px] font-bold text-slate-400 tabular-nums leading-tight mt-0.5'>
                  Antes: {dismissal.previousBoardConfidenceScore}% ({dismissal.boardConfidenceScore - dismissal.previousBoardConfidenceScore > 0 ? `+${dismissal.boardConfidenceScore - dismissal.previousBoardConfidenceScore}` : dismissal.boardConfidenceScore - dismissal.previousBoardConfidenceScore}%)
                </p>
              )}
            </div>
            <div className='bg-black/45 rounded-sm p-2 border border-white/10'>
              <p className='text-[7.5px] font-black uppercase tracking-wider text-slate-400'>Reputación</p>
              <p className='text-xs font-black italic text-rose-400 tabular-nums mt-0.5 flex items-center justify-center gap-0.5'>
                <TrendingDown size={11} />
                -{dismissal.repPenalty} → {dismissal.repAfter}
              </p>
            </div>
          </div>

          <p className='text-[9.5px] font-bold text-amber-200/90 bg-amber-950/30 border border-amber-500/25 rounded-sm px-2.5 py-1.5 leading-snug'>
            Tu etapa en el club ha concluido y los PE acumulados en la plantilla se pierden.{' '}
            {offersCount > 0
              ? `Tienes ${offersCount} oferta${offersCount === 1 ? '' : 's'} de rescate en tu Buzón.`
              : 'Revisa el Mercado y tu Buzón para negociar un nuevo banquillo.'}
          </p>

          <div className='space-y-1.5 pt-0.5'>
            <button
              type='button'
              onClick={onViewRescueOffers}
              className='w-full cn-primary-cta py-2.5 rounded-sm text-[10px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
            >
              <img
                src='/assets/aistudio/market-briefcase-clean.png'
                alt=''
                aria-hidden='true'
                className='w-4 h-4 object-contain shrink-0 select-none'
              />
              <span>Ver Ofertas de Rescate {offersCount > 0 ? `(${offersCount})` : ''}</span>
            </button>

            <div className={`grid gap-1.5 ${
              (dismissal.isEndOfSeason && onViewSeasonReview && onDeclineAndArchive)
                ? 'grid-cols-3'
                : ((dismissal.isEndOfSeason && onViewSeasonReview) || onDeclineAndArchive)
                ? 'grid-cols-2'
                : 'grid-cols-1'
            }`}>
              {dismissal.isEndOfSeason && onViewSeasonReview && (
                <button
                  type='button'
                  onClick={onViewSeasonReview}
                  className='w-full py-2 px-1.5 rounded-sm bg-slate-800 hover:bg-slate-700 text-white border border-white/15 text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
                >
                  <FileText size={12} />
                  <span>Ver Balance</span>
                </button>
              )}
              {onDeclineAndArchive && (
                <button
                  type='button'
                  onClick={onDeclineAndArchive}
                  className='w-full py-2 px-1.5 rounded-sm bg-rose-950/70 hover:bg-rose-900/80 text-rose-200 border border-rose-500/40 text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer truncate'
                >
                  No aceptar · Archivar
                </button>
              )}
              <button
                type='button'
                onClick={onDismiss}
                className='w-full py-2 px-1.5 rounded-sm bg-black/50 hover:bg-slate-800 text-slate-200 border border-white/15 text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer'
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
