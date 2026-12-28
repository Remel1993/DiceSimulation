import React from 'react';
import { ChevronLeft } from 'lucide-react';
import { clPhaseLabel, uelPhaseLabel, ueclPhaseLabel, wcPhaseLabel } from '@/lib/career';
import { getNationalCupConfig, ncPhaseLabel } from '@/lib/nationalCups';
import { LiveDice3D } from '@/components/ui/LiveDice3D';
import {
  FmTrophyLaurelIcon,
  FmFlameIcon,
  FmGlobeIcon,
  FmFinishFlagIcon,
  FmMatchLogIcon,
  stripLeadingLogEmoji
} from '@/components/ui/FmIcons';
import { MusicTriggerButton } from '@/components/MusicPlayer';

export interface CareerMatchViewProps {
  matchState: any;
  rolling: boolean;
  onRoll: () => void;
  onMoraleReroll?: (() => void) | null;
  onSkipMoraleReroll?: (() => void) | null;
  onFinish: () => void;
  onBack?: () => void;
  ui: any;
}

export const CareerMatchView: React.FC<CareerMatchViewProps> = ({
  matchState,
  rolling,
  onRoll,
  onMoraleReroll = null,
  onSkipMoraleReroll = null,
  onFinish,
  onBack,
  ui
}) => {
  const { Shield, PenaltyDots } = ui || {};
  if (!matchState) return null;

  const isChampions = matchState.isChampions || matchState.careerChampionsMatch;
  const isEuropaLeague = matchState.isEuropaLeague || matchState.careerUelMatch;
  const isConferenceLeague = Boolean(matchState.isConferenceLeague || matchState.careerUeclMatch);
  const isWorldCup = matchState.isWorldCup || matchState.careerWcMatch;
  const isNationalCup = Boolean(matchState.isNationalCup || matchState.careerNcMatch || matchState.isNc);
  const ncCupConfig = isNationalCup ? getNationalCupConfig(matchState.ncCompId) : null;
  const pendingMoraleReroll = matchState.pendingMoraleReroll || null;

  return (
    <div className='h-full min-h-0 flex flex-col px-2 sm:px-4 py-1.5 shortland:py-1 gap-1.5 shortland:gap-1 overflow-hidden'>
      <div className='flex justify-between items-start gap-2 shrink-0'>
        {onBack ? (
          <button
            type='button'
            data-sfx='back'
            onClick={onBack}
            aria-label='Atrás'
            className='min-h-[34px] px-2.5 py-1 bg-[#082012]/78 hover:bg-[#0e311d]/90 border border-emerald-400/30 rounded-md text-slate-100 active:scale-95 transition-transform flex items-center gap-1 text-[11px] font-black uppercase italic tracking-wider cursor-pointer shrink-0'
          >
            <ChevronLeft size={14} />
            <span>Atrás</span>
          </button>
        ) : (
          <div className='w-14 shrink-0' />
        )}
        <div className='flex flex-wrap items-center justify-center gap-1.5 min-w-0 flex-1'>
          <div className={`px-2 py-0.5 rounded-sm text-[10px] font-black uppercase italic shadow-sm shrink-0 inline-flex items-center gap-1 ${
            isChampions
              ? 'bg-blue-900/80 text-white border border-blue-400/40'
              : isEuropaLeague
                ? 'bg-amber-900/80 text-amber-100 border border-amber-400/40'
                : isConferenceLeague
                  ? 'bg-emerald-900/85 text-emerald-100 border border-emerald-400/45'
                  : isNationalCup
                    ? 'bg-teal-900/80 text-teal-100 border border-teal-400/40'
                    : isWorldCup
                      ? 'bg-cyan-900/80 text-cyan-100 border border-cyan-400/40'
                      : 'bg-red-900/80 text-white border border-red-500/40'
          }`}>
            {isChampions ? (
              <>
                <FmTrophyLaurelIcon size={12} className='text-blue-200' />
                <span>UEFA Champions League</span>
              </>
            ) : isEuropaLeague ? (
              <>
                <FmFlameIcon size={12} className='text-amber-300' />
                <span>UEFA Europa League</span>
              </>
            ) : isConferenceLeague ? (
              <>
                <FmTrophyLaurelIcon size={12} className='text-emerald-300' />
                <span>UEFA Conference League</span>
              </>
            ) : isNationalCup ? (
              <>
                <FmTrophyLaurelIcon size={12} className='text-teal-200' />
                <span>{ncCupConfig?.name || matchState.ncCompName || 'Copa Nacional'}</span>
              </>
            ) : isWorldCup ? (
              <>
                <FmGlobeIcon size={12} className='text-cyan-200' />
                <span>Copa del Mundo</span>
              </>
            ) : (
              'En Directo'
            )}
          </div>
          <span className='text-[10px] font-black uppercase italic text-slate-200 tracking-wider leading-tight break-words text-center'>
            {isChampions
              ? `${matchState.championsPhase ? clPhaseLabel(matchState.championsPhase) : 'Noche Europea'}${
                  matchState.isVuelta ? ' · Vuelta' : matchState.championsPhase === 'Final' ? ' · Partido Único' : ' · Ida'
                }`
              : isEuropaLeague
                ? `${matchState.uelPhase ? uelPhaseLabel(matchState.uelPhase) : 'Europa League'}${
                    matchState.isVuelta ? ' · Vuelta' : matchState.uelPhase === 'Final' ? ' · Partido Único' : ' · Ida'
                  }`
                : isConferenceLeague
                  ? `${matchState.ueclPhase ? ueclPhaseLabel(matchState.ueclPhase) : 'Conference League'}${
                      matchState.ueclPhase === 'swiss'
                        ? ''
                        : matchState.ueclPhase === 'Final'
                          ? ' · Partido Único'
                          : matchState.isVuelta
                            ? ' · Vuelta'
                            : ' · Ida'
                    }`
                  : isNationalCup
                    ? `${ncPhaseLabel(matchState.ncPhase || 'PrimeraRonda')} · Partido Único`
                    : isWorldCup
                      ? wcPhaseLabel(matchState.wcPhase || 'groups')
                      : 'Jornada de Liga'}
          </span>
          {matchState.careerMoraleRerollAvailable && (
            <span
              data-testid='match-morale-reroll-badge'
              className={`px-2 py-0.5 rounded-sm text-[9.5px] font-black uppercase tracking-wider border shrink-0 inline-flex items-center gap-1 ${
                matchState.careerMoraleRerollUsed
                  ? 'bg-slate-800/85 text-slate-300 border-white/15'
                  : 'bg-amber-500/25 text-amber-200 border-amber-400/50'
              }`}
            >
              <FmFlameIcon size={11} className={matchState.careerMoraleRerollUsed ? 'text-slate-400' : 'text-amber-300'} />
              {matchState.careerMoraleRerollUsed ? 'Último Aliento usado' : 'Último Aliento (1x)'}
            </span>
          )}
          {matchState.careerMoraleRerollBlockedByFatigue && !matchState.careerMoraleRerollAvailable && (
            <span
              data-testid='match-morale-blocked-fatigue-badge'
              className='px-2 py-0.5 rounded-sm text-[9.5px] font-black uppercase tracking-wider border shrink-0 inline-flex items-center gap-1 bg-amber-950/75 text-amber-200 border-amber-400/45'
            >
              Último Aliento bloq. (fatiga)
            </span>
          )}
          {matchState.careerFatigueRotation && (
            <span
              data-testid='match-fatigue-rotation-badge'
              className='px-2 py-0.5 rounded-sm text-[9.5px] font-black uppercase tracking-wider border shrink-0 inline-flex items-center gap-1 bg-sky-500/20 text-sky-200 border-sky-400/45'
            >
              Rotación (-1 ATT)
            </span>
          )}
          {(matchState.careerFatigueScore ?? 0) >= 85 && (
            <span
              data-testid='match-critical-fatigue-badge'
              className='px-2 py-0.5 rounded-sm text-[9.5px] font-black uppercase tracking-wider border shrink-0 inline-flex items-center gap-1 bg-rose-500/25 text-rose-200 border-rose-400/50'
            >
              Fatiga Crítica {matchState.careerFatigueScore}% (-1)
            </span>
          )}
        </div>
        <div className='shrink-0'>
          <MusicTriggerButton compact />
        </div>
      </div>

      {/* MARCADOR COMPACTO HORIZONTAL */}
      <div className={`rounded-lg px-3 sm:px-4 py-1.5 shortland:py-1 shortland:px-2 border relative shadow-xl shrink-0 ${
        isChampions
          ? 'bg-gradient-to-br from-blue-950/75 via-slate-900/80 to-indigo-950/75 border-blue-500/45 shadow-blue-500/10'
          : isEuropaLeague
            ? 'bg-gradient-to-br from-amber-950/75 via-slate-900/80 to-orange-950/75 border-amber-500/45 shadow-amber-500/10'
            : isNationalCup
              ? 'bg-gradient-to-br from-teal-950/75 via-slate-900/80 to-emerald-950/75 border-teal-500/45 shadow-teal-500/10'
              : isWorldCup
                ? 'bg-gradient-to-br from-cyan-950/75 via-slate-900/80 to-emerald-950/75 border-cyan-500/45 shadow-cyan-500/10'
                : 'cn-stadium-panel border-sky-400/25'
      }`}>
        <div className='flex items-center'>
          <div className='flex-1 flex items-center justify-end gap-2 text-right min-w-0'>
            <div className='min-w-0'>
              {matchState.phase === 'penalties' && PenaltyDots && <div className='flex justify-end mb-0.5'><PenaltyDots history={matchState.penalties?.historyH} /></div>}
              <p className='text-xs sm:text-sm font-black uppercase italic leading-tight break-words text-white drop-shadow-md'>{matchState.home?.name}</p>
              <p className='text-[10px] font-bold text-slate-200 bg-black/55 inline-block px-1.5 rounded-sm mt-0.5 tabular-nums'>{(matchState.home?.att ?? 3) + '/' + (matchState.home?.opp ?? 3) + '/' + (matchState.home?.def ?? 3)}</p>
            </div>
            <Shield color1={matchState.home?.color1} color2={matchState.home?.color2} initial={matchState.home?.name} size='sm' isFlag={matchState.home?.isFlag} />
          </div>

          <div className='px-2.5 sm:px-5 flex flex-col items-center shrink-0 min-w-[96px] sm:min-w-[120px]'>
            {matchState.aggregate && (
              <div className='mb-0.5 bg-gradient-to-r from-blue-600/75 via-indigo-600/80 to-blue-600/75 border border-blue-400/55 px-2 py-0.5 rounded-sm flex items-center gap-1 shadow-lg'>
                <span className='text-[9.5px] font-black uppercase italic text-amber-300 tracking-wider whitespace-nowrap'>
                  Global: {matchState.aggregate.sh + matchState.scoreH}-{matchState.aggregate.sa + matchState.scoreA}
                </span>
              </div>
            )}
            <div className='text-2xl sm:text-3xl shortland:text-xl font-black italic tracking-tighter flex gap-2 tabular-nums drop-shadow-[0_0_15px_rgba(0,0,0,0.8)] text-white leading-none'>
              <span>{matchState.scoreH}</span>
              <span className='text-slate-400'>-</span>
              <span>{matchState.scoreA}</span>
            </div>
            {!matchState.finished && (
              <div className='text-[10px] font-black text-sky-300 uppercase italic mt-0.5 bg-black/55 px-2 py-0.5 rounded-sm tabular-nums whitespace-nowrap'>
                {matchState.oppH} vs {matchState.oppA} tiros
              </div>
            )}
          </div>

          <div className='flex-1 flex items-center justify-start gap-2 text-left min-w-0'>
            <Shield color1={matchState.away?.color1} color2={matchState.away?.color2} initial={matchState.away?.name} size='sm' isFlag={matchState.away?.isFlag} />
            <div className='min-w-0'>
              {matchState.phase === 'penalties' && PenaltyDots && <div className='flex justify-start mb-0.5'><PenaltyDots history={matchState.penalties?.historyA} /></div>}
              <p className='text-xs sm:text-sm font-black uppercase italic leading-tight break-words text-white drop-shadow-md'>{matchState.away?.name}</p>
              <p className='text-[10px] font-bold text-slate-200 bg-black/55 inline-block px-1.5 rounded-sm mt-0.5 tabular-nums'>{(matchState.away?.att ?? 3) + '/' + (matchState.away?.opp ?? 3) + '/' + (matchState.away?.def ?? 3)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* COCKPIT 2 COLUMNAS: TERRENO + DADO IZQUIERDA | CRÓNICA EN VIVO DERECHA */}
      <div className='flex-1 min-h-0 flex flex-col land:grid land:grid-cols-12 land:grid-rows-[minmax(0,1fr)] gap-1.5 overflow-hidden'>
        <div className='flex-1 min-h-[150px] land:h-full land:col-span-7 bg-[#166534]/42 rounded-lg border border-emerald-400/35 relative overflow-hidden flex flex-col items-center justify-center shadow-[inset_0_0_24px_rgba(0,0,0,0.45)] land:min-h-0 p-2.5 shortland:p-1.5'>
          <div className='absolute top-1/2 left-0 w-full h-[2px] bg-white/20 -translate-y-1/2'></div>
          <div className='absolute top-1/2 left-1/2 w-24 h-24 sm:w-32 sm:h-32 border-[2px] border-white/20 rounded-full -translate-x-1/2 -translate-y-1/2'></div>
          <div className='absolute top-1/2 left-1/2 w-2 h-2 bg-white/20 rounded-full -translate-x-1/2 -translate-y-1/2'></div>

          {!matchState.finished ? (
            <div className='z-10 flex flex-col items-center gap-2 shortland:gap-1.5'>
              <LiveDice3D
                value={matchState.lastDie}
                rolling={rolling}
                rollSeq={matchState.rollSeq || 0}
                latestLog={matchState.logs?.[0]}
              />
              {pendingMoraleReroll ? (
                <div
                  data-testid='morale-reroll-prompt'
                  className='bg-black/82 border border-amber-400/60 rounded-lg p-2.5 max-w-xs w-full text-center space-y-2 shadow-2xl'
                >
                  <p className='text-[10.5px] font-black uppercase tracking-wider text-amber-300 flex items-center justify-center gap-1'>
                    <FmFlameIcon size={13} className='text-amber-300' />
                    {pendingMoraleReroll.phase === 'att'
                      ? '¡Ocasión fallada! ¿Usar Último Aliento?'
                      : '¡Paradón rival! ¿Usar Último Aliento?'}
                  </p>
                  <div className='grid grid-cols-2 gap-1.5'>
                    <button
                      type='button'
                      data-testid='morale-reroll-btn'
                      data-sfx='action'
                      data-running={rolling ? 'true' : undefined}
                      onClick={() => onMoraleReroll && onMoraleReroll()}
                      disabled={rolling}
                      className='cn-primary-cta px-2.5 py-1.5 rounded-md text-[10.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all disabled:opacity-50 cursor-pointer'
                    >
                      {rolling ? 'Repitiendo...' : 'Repetir Dado'}
                    </button>
                    <button
                      type='button'
                      data-testid='morale-skip-reroll-btn'
                      onClick={() => onSkipMoraleReroll && onSkipMoraleReroll()}
                      disabled={rolling}
                      className='bg-slate-800 hover:bg-slate-700 text-slate-100 px-2.5 py-1.5 rounded-md text-[10.5px] font-black uppercase italic tracking-wider border border-white/15 active:scale-95 transition-all disabled:opacity-50 cursor-pointer'
                    >
                      Seguir Turno
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  data-sfx='action'
                  data-running={rolling ? 'true' : undefined}
                  onClick={onRoll}
                  disabled={rolling}
                  className='cn-primary-cta px-6 sm:px-8 shortland:px-5 py-2 shortland:py-1.5 rounded-md text-xs font-black uppercase italic tracking-widest active:scale-90 transition-transform disabled:opacity-50 cursor-pointer'
                >
                  {rolling ? 'Lanzando...' : 'Lanzar Dado'}
                </button>
              )}
            </div>
          ) : (
            <div className='z-10 text-center p-3.5 shortland:p-2.5 bg-[#04140a]/86 sim-modal-shell rounded-lg border border-emerald-400/35 max-w-xs w-full shadow-2xl'>
              <FmFinishFlagIcon size={28} className='text-emerald-300 mx-auto mb-1 drop-shadow-[0_0_10px_rgba(16,185,129,0.45)]' />
              <h3 className='text-sm font-black uppercase italic mb-2 text-white drop-shadow-md'>¡Fin del Partido!</h3>
              <button
                onClick={onFinish}
                className='w-full cn-primary-cta py-2 rounded-md text-xs font-black uppercase italic tracking-widest active:scale-95 transition-all shadow-md cursor-pointer'
              >
                Finalizar
              </button>
            </div>
          )}
        </div>

        <div className='shrink-0 h-[135px] land:h-full land:col-span-5 cn-stadium-panel rounded-lg p-2.5 shortland:p-2 land:min-h-0 shadow-lg flex flex-col overflow-hidden'>
          <p className='text-[10.5px] font-black uppercase tracking-widest text-sky-300 border-b border-white/10 pb-1 mb-1.5 shrink-0'>Minuto a Minuto</p>
          <div className='space-y-1.5 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar pr-1 flex-1 min-h-0'>
            {matchState.logs?.map((log: string, i: number) => (
              <div key={i} className={'text-[11px] sm:text-xs font-bold italic flex gap-2 leading-snug ' + (i === 0 ? 'text-white drop-shadow-md' : 'text-slate-300')}>
                <FmMatchLogIcon log={log} size={13} className='mt-0.5 shrink-0' />
                <p>{stripLeadingLogEmoji(log)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
