import React from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Flame, ShieldAlert, Sparkles, X } from 'lucide-react';
import {
  getAvailablePromiseTemplates,
  type ActiveCareerPromise,
  type PromiseKind
} from '@/lib/careerPromises';
import type { ActiveBoardChallenge } from '@/lib/careerBoardEvents';
import { Panel } from './CareerSharedUI';

export interface CareerPromisesCardProps {
  career: any;
  onStartPromise?: (kind: PromiseKind) => void;
  onDismissResolvedPromise?: () => void;
}

export const CareerPromisesCard: React.FC<CareerPromisesCardProps> = ({
  career,
  onStartPromise,
  onDismissResolvedPromise
}) => {
  if (!career?.active) return null;

  const activePromise: ActiveCareerPromise | null = career?.activePromise || null;
  const activeBoardChallenge: ActiveBoardChallenge | null = !career?.fired ? (career?.activeBoardChallenge || null) : null;
  const activeUltimatum = !career?.fired ? (career?.activeUltimatum || null) : null;
  const lastResolved: ActiveCareerPromise | null = career?.lastResolvedPromise || null;
  const completedCount = Number(career?.promisesCompleted || 0);
  const failedCount = Number(career?.promisesFailed || 0);
  const availableTemplates = !activePromise && !career?.fired
    ? getAvailablePromiseTemplates(career)
    : [];

  return (
    <Panel
      data-testid='career-promises-card'
      className='p-2.5 sm:p-3 shortland:p-2 space-y-2 shortland:space-y-1.5 border-emerald-400/30 bg-gradient-to-br from-[#06180d] via-[#041109] to-emerald-950/20'
    >
      <div className='flex items-center justify-between gap-2'>
        <div className='min-w-0'>
          <div className='flex items-center gap-1.5 text-[9.5px] font-black uppercase tracking-wider text-emerald-300'>
            <Flame size={11} className='shrink-0' />
            <span>Compromisos y Retos Activos</span>
          </div>
          <p className='text-[10px] font-semibold text-slate-300 leading-tight mt-0.5'>
            Seguimiento de ultimátum, retos de directiva y promesas cortas (3–5 partidos).
          </p>
        </div>
        {(completedCount > 0 || failedCount > 0) && (
          <div className='text-[9.5px] font-black tabular-nums px-2 py-0.5 rounded-xs bg-black/45 border border-white/10 text-slate-200 shrink-0'>
            <span className='text-emerald-300'>{completedCount}✓</span>
            <span className='text-slate-500 mx-1'>·</span>
            <span className='text-rose-300'>{failedCount}✗</span>
          </div>
        )}
      </div>

      {activeUltimatum && (
        <div
          data-testid='active-ultimatum-commitment'
          className='rounded-sm p-2 border bg-rose-950/45 border-rose-400/45 space-y-1.5'
        >
          <div className='flex items-center justify-between gap-2'>
            <span className='text-[9.5px] font-black uppercase tracking-wider text-rose-200 flex items-center gap-1'>
              <ShieldAlert size={12} className='shrink-0 text-rose-300' /> Ultimátum de Directiva
            </span>
            <span className='text-[9.5px] font-black tabular-nums text-white'>
              {activeUltimatum.pointsEarned}/{activeUltimatum.targetPoints} pts · {activeUltimatum.matchesLeft} PJ rest.
            </span>
          </div>
          <div className='h-1.5 w-full bg-black/50 rounded-xs overflow-hidden'>
            <div
              className='h-full bg-gradient-to-r from-rose-500 to-amber-400 rounded-xs transition-all duration-300'
              style={{
                width: `${Math.min(100, Math.round(((activeUltimatum.pointsEarned || 0) / Math.max(1, activeUltimatum.targetPoints || 1)) * 100))}%`
              }}
            />
          </div>
        </div>
      )}

      {activeBoardChallenge && (
        <div
          data-testid='active-board-challenge-commitment'
          className='rounded-sm p-2 border bg-amber-950/40 border-amber-400/45 space-y-1.5'
        >
          <div className='flex items-center justify-between gap-2 flex-wrap'>
            <span className='text-[9.5px] font-black uppercase tracking-wider text-amber-200 flex items-center gap-1'>
              <Sparkles size={12} className='shrink-0 text-amber-300' /> Reto de la Directiva
            </span>
            <span className='text-[9.5px] font-black tabular-nums text-white'>
              {activeBoardChallenge.pointsEarned}/{activeBoardChallenge.targetPoints} pts · {activeBoardChallenge.matchesLeft}/{activeBoardChallenge.matchesTotal} PJ rest.
            </span>
          </div>
          <div className='h-1.5 w-full bg-black/50 rounded-xs overflow-hidden'>
            <div
              className='h-full bg-gradient-to-r from-amber-400 to-emerald-400 rounded-xs transition-all duration-300'
              style={{
                width: `${Math.min(100, Math.round(((activeBoardChallenge.pointsEarned || 0) / Math.max(1, activeBoardChallenge.targetPoints || 1)) * 100))}%`
              }}
            />
          </div>
          <div className='flex items-center justify-between gap-2 flex-wrap text-[9px] font-bold'>
            <span className='text-emerald-200/90'>
              Premio: +{activeBoardChallenge.rewardPe} PE · +{activeBoardChallenge.rewardRep} rep · +6% moral · +2 dir
            </span>
            {Array.isArray(activeBoardChallenge.results) && activeBoardChallenge.results.length > 0 && (
              <div className='flex items-center gap-1'>
                {activeBoardChallenge.results.map((r, idx) => (
                  <span
                    key={idx}
                    className={`px-1 py-0.2 rounded-xs text-[8.5px] font-black border ${
                      r === 'W'
                        ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                        : r === 'D'
                        ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                        : 'bg-rose-500/20 text-rose-200 border-rose-400/40'
                    }`}
                  >
                    {r === 'W' ? 'V' : r === 'D' ? 'E' : 'D'}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {lastResolved && (
        <div
          data-testid='promise-resolved-banner'
          className={`rounded-sm p-2 border flex items-start justify-between gap-2 ${
            lastResolved.status === 'completed'
              ? 'bg-emerald-950/55 border-emerald-400/40'
              : 'bg-rose-950/45 border-rose-400/35'
          }`}
        >
          <div className='flex items-start gap-2 min-w-0'>
            {lastResolved.status === 'completed' ? (
              <CheckCircle2 size={14} className='text-emerald-300 shrink-0 mt-0.5' />
            ) : (
              <ShieldAlert size={14} className='text-rose-300 shrink-0 mt-0.5' />
            )}
            <div className='min-w-0 space-y-0.5'>
              <p className={`text-[10.5px] font-black uppercase italic leading-tight ${
                lastResolved.status === 'completed' ? 'text-emerald-200' : 'text-rose-200'
              }`}>
                {lastResolved.status === 'completed' ? 'Promesa cumplida' : 'Promesa incumplida'} · {lastResolved.title}
              </p>
              <p className='text-[10px] text-slate-200 tabular-nums'>
                Marca: {lastResolved.currentValue}/{lastResolved.targetValue} {lastResolved.unitLabel} ({lastResolved.matchesPlayed}/{lastResolved.windowMatches} PJ)
              </p>
              {Array.isArray(lastResolved.resolvedDeltas) && lastResolved.resolvedDeltas.length > 0 && (
                <p className='text-[10px] font-bold text-amber-200 tabular-nums'>
                  {lastResolved.resolvedDeltas.join(' · ')}
                </p>
              )}
            </div>
          </div>
          {onDismissResolvedPromise && (
            <button
              type='button'
              data-sfx='back'
              onClick={onDismissResolvedPromise}
              aria-label='Cerrar aviso de promesa'
              className='w-6 h-6 rounded-xs bg-black/40 hover:bg-black/65 border border-white/10 text-slate-300 flex items-center justify-center shrink-0 cursor-pointer'
            >
              <X size={12} />
            </button>
          )}
        </div>
      )}

      {activePromise ? (
        <div
          data-testid='promise-active-box'
          className='rounded-sm bg-black/45 border border-amber-400/35 p-2.5 space-y-2'
        >
          <div className='flex items-start justify-between gap-2'>
            <div className='min-w-0'>
              <div className='flex items-center gap-1.5 flex-wrap text-[9.5px] font-black uppercase tracking-wider'>
                <span className='text-amber-300'>{activePromise.audience}</span>
                <span className='text-slate-500'>·</span>
                <span className='text-slate-300 tabular-nums'>
                  Partido {activePromise.matchesPlayed}/{activePromise.windowMatches}
                </span>
              </div>
              <h4 className='text-xs sm:text-[13px] font-black uppercase italic text-white leading-tight mt-0.5'>
                {activePromise.title}
              </h4>
              <p className='text-[10.5px] text-slate-300 leading-snug mt-0.5'>
                {activePromise.description}
              </p>
            </div>
            <span className='text-[11px] font-black text-amber-300 tabular-nums shrink-0 bg-amber-500/10 border border-amber-400/30 rounded-xs px-2 py-0.5'>
              {activePromise.currentValue}/{activePromise.targetValue} {activePromise.unitLabel}
            </span>
          </div>

          <div className='h-1.5 w-full bg-slate-800 rounded-xs overflow-hidden'>
            <motion.div
              initial={{ width: 0 }}
              animate={{
                width: `${Math.max(
                  4,
                  Math.min(100, Math.round((activePromise.currentValue / Math.max(1, activePromise.targetValue)) * 100))
                )}%`
              }}
              className='h-full rounded-xs bg-gradient-to-r from-amber-400 to-emerald-400'
            />
          </div>

          <div className='flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[9.5px] font-bold tabular-nums'>
            <span className='text-emerald-300'>Premio: {activePromise.rewardHint}</span>
            <span className='text-rose-300/90'>Fallo: {activePromise.penaltyHint}</span>
          </div>
        </div>
      ) : career?.fired ? (
        <p className='text-[10.5px] text-slate-400 italic'>
          Firma por un nuevo club para asumir una promesa a corto plazo.
        </p>
      ) : (
        <div className='grid grid-cols-1 sm:grid-cols-3 gap-1.5'>
          {availableTemplates.map((tpl) => (
            <div
              key={tpl.kind}
              className='rounded-sm bg-black/40 border border-white/10 hover:border-emerald-400/40 p-2 flex flex-col justify-between gap-2 transition-colors'
            >
              <div className='space-y-0.5'>
                <div className='flex items-center justify-between gap-1 text-[9px] font-black uppercase tracking-wider'>
                  <span className='text-amber-300'>{tpl.audience}</span>
                  <span className='text-slate-400 tabular-nums'>{tpl.windowMatches} PJ</span>
                </div>
                <h4 className='text-[11.5px] font-black uppercase italic text-white leading-tight'>
                  {tpl.title}
                </h4>
                <p className='text-[10px] text-slate-300 leading-snug'>
                  {tpl.description}
                </p>
              </div>
              <div className='space-y-1.5 pt-1 border-t border-white/10'>
                <div className='text-[9.5px] leading-tight space-y-0.5 tabular-nums'>
                  <p className='font-bold text-emerald-300'>{tpl.rewardHint}</p>
                  <p className='font-semibold text-rose-300/85'>Fallo: {tpl.penaltyHint}</p>
                </div>
                {onStartPromise && (
                  <button
                    type='button'
                    data-sfx='action'
                    data-testid={`start-promise-${tpl.kind}`}
                    onClick={() => onStartPromise(tpl.kind)}
                    className='w-full py-1.5 px-2 rounded-xs bg-emerald-600/85 hover:bg-emerald-500 text-white text-[9.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1 cursor-pointer active:scale-[0.98] transition-all'
                  >
                    <Sparkles size={10} /> Comprometerme
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
};
