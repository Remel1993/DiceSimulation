import React from 'react';
import { X, Swords, Trophy, Flame, Shield as ShieldIcon } from 'lucide-react';
import { useBackHandler } from '@/lib/backNavigation';
import { findDerby } from '@/lib/presets';
import { getTeamCode } from '@/lib/teamCodes';
import { computeH2HStreakLabel, type H2HRecord } from '@/lib/h2h';
import { ModalBackgroundLayer } from './ui/ModalBackgroundLayer';

export interface CareerH2HModalProps {
  isOpen: boolean;
  onClose: () => void;
  team: any;
  rival: any;
  isHome: boolean;
  competitionLabel: string;
  myPosition?: number | null;
  rivalPosition?: number | null;
  myTactic?: { att: number; opp: number; def: number } | null;
  record: H2HRecord;
  Shield: React.ComponentType<any>;
}

export const CareerH2HModal: React.FC<CareerH2HModalProps> = ({
  isOpen,
  onClose,
  team,
  rival,
  isHome,
  competitionLabel,
  myPosition,
  rivalPosition,
  myTactic,
  record,
  Shield
}) => {
  useBackHandler(isOpen, onClose);

  if (!isOpen || !team || !rival) return null;

  const myAtt = myTactic?.att ?? team.att ?? 1;
  const myOpp = myTactic?.opp ?? team.opp ?? 1;
  const myDef = myTactic?.def ?? team.def ?? 1;
  const myStrength = myAtt + myOpp + myDef;

  const rivalAtt = rival.att ?? 1;
  const rivalOpp = rival.opp ?? 1;
  const rivalDef = rival.def ?? 1;
  const rivalStrength = rivalAtt + rivalOpp + rivalDef;

  const played = record?.played || 0;
  const wins = record?.wins || 0;
  const draws = record?.draws || 0;
  const losses = record?.losses || 0;
  const gf = record?.gf || 0;
  const ga = record?.ga || 0;
  const goalDiff = gf - ga;

  const winPct = played > 0 ? Math.round((wins / played) * 100) : 0;
  const drawPct = played > 0 ? Math.round((draws / played) * 100) : 0;
  const lossPct = played > 0 ? Math.max(0, 100 - winPct - drawPct) : 0;

  const streakLabel = computeH2HStreakLabel(record?.recent);
  const derby = findDerby(team?.name, rival?.name);
  const isFlagMatch = Boolean(team?.isFlag || rival?.isFlag);

  return (
    <div
      className='fixed inset-0 z-[82] bg-[#030c06]/60 flex items-center justify-center p-2 sm:p-4 shortland:p-1.5'
      onClick={onClose}
    >
      <div
        role='dialog'
        aria-modal='true'
        aria-label={`Cara a Cara: ${team.name} vs ${rival.name}`}
        onClick={(e) => e.stopPropagation()}
        className='relative w-full max-w-md land:max-w-2xl max-h-[94dvh] shortland:max-h-[96dvh] bg-[#06180d]/84 sim-modal-shell border border-emerald-400/40 rounded-lg shadow-[0_24px_70px_rgba(0,0,0,0.88)] overflow-hidden flex flex-col sim-view-enter'
      >
        <ModalBackgroundLayer kind='careerTab' />

        {/* Cabecera */}
        <div className='relative z-10 shrink-0 px-3 py-2 shortland:px-2.5 shortland:py-1.5 bg-[#092815]/75 border-b border-emerald-400/25 flex items-center justify-between gap-2'>
          <div className='flex items-center gap-2 min-w-0'>
            <div className='w-7 h-7 rounded-sm bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 flex items-center justify-center shrink-0'>
              <Swords size={15} />
            </div>
            <div className='min-w-0'>
              <h3 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>
                Cara a Cara · H2H
              </h3>
              <p className='text-[8.5px] font-bold uppercase tracking-wider text-amber-300 leading-tight truncate'>
                {competitionLabel}{derby ? ` · ${derby.emoji} ${derby.name}` : ''}
              </p>
            </div>
          </div>
          <button
            type='button'
            data-sfx='back'
            onClick={onClose}
            aria-label='Cerrar Cara a Cara'
            className='w-7 h-7 rounded-sm bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-200 border border-white/15 hover:border-rose-400/40 flex items-center justify-center active:scale-95 transition-colors cursor-pointer shrink-0'
          >
            <X size={15} />
          </button>
        </div>

        {/* Contenido */}
        <div className='relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar p-2.5 sm:p-3.5 shortland:p-2 space-y-2.5 shortland:space-y-1.5'>
          {/* Escudos grandes frente a frente */}
          <div className='bg-[#041109]/78 border border-emerald-400/25 rounded-md p-2.5 sm:p-3.5 shortland:p-2'>
            <div className='grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4'>
              {/* Tu equipo */}
              <div className='flex flex-col items-center text-center min-w-0 space-y-1.5 shortland:space-y-1'>
                <div className='p-1.5 rounded-md bg-black/35 border border-emerald-400/25 shadow-lg'>
                  <Shield
                    color1={team.color1}
                    color2={team.color2}
                    initial={team.name}
                    size='lg'
                    isFlag={isFlagMatch && Boolean(team.isFlag)}
                  />
                </div>
                <div className='min-w-0 w-full'>
                  <div className='flex items-center justify-center gap-1 flex-wrap'>
                    <span className='text-[9px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'>
                      {isHome ? 'Local' : 'Visitante'}
                    </span>
                    {myPosition && myPosition > 0 && (
                      <span className='text-[9px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-amber-500/20 text-amber-300 border border-amber-400/35 tabular-nums'>
                        {myPosition}º
                      </span>
                    )}
                  </div>
                  <p className='mt-1 text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>
                    {team.name}
                  </p>
                  <p className='text-[8.5px] font-bold uppercase text-amber-300 tabular-nums mt-0.5'>
                    {getTeamCode(team)} · {myAtt}/{myOpp}/{myDef} (F.{myStrength})
                  </p>
                </div>
              </div>

              {/* Centro VS + Total de duelos */}
              <div className='flex flex-col items-center justify-center gap-1.5 px-1 shrink-0'>
                <span className='text-base sm:text-lg font-black italic text-white px-2.5 py-1 rounded-md bg-[#092815]/90 border border-emerald-400/40 shadow-md'>
                  VS
                </span>
                <span className='text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-sm bg-black/55 text-slate-200 border border-white/15 tabular-nums text-center whitespace-nowrap'>
                  {played > 0 ? `${played} ${played === 1 ? 'duelo' : 'duelos'}` : '1.er duelo'}
                </span>
              </div>

              {/* Rival */}
              <div className='flex flex-col items-center text-center min-w-0 space-y-1.5 shortland:space-y-1'>
                <div className='p-1.5 rounded-md bg-black/35 border border-white/15 shadow-lg'>
                  <Shield
                    color1={rival.color1 || '#334155'}
                    color2={rival.color2 || '#64748b'}
                    initial={rival.name}
                    size='lg'
                    isFlag={isFlagMatch && Boolean(rival.isFlag)}
                  />
                </div>
                <div className='min-w-0 w-full'>
                  <div className='flex items-center justify-center gap-1 flex-wrap'>
                    <span className='text-[9px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-slate-800/90 text-slate-200 border border-white/15'>
                      {isHome ? 'Visitante' : 'Local'}
                    </span>
                    {rivalPosition && rivalPosition > 0 && (
                      <span className='text-[9px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-slate-800/90 text-slate-200 border border-white/15 tabular-nums'>
                        {rivalPosition}º
                      </span>
                    )}
                  </div>
                  <p className='mt-1 text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>
                    {rival.name}
                  </p>
                  <p className='text-[8.5px] font-bold uppercase text-slate-300 tabular-nums mt-0.5'>
                    {getTeamCode(rival)} · {rivalAtt}/{rivalOpp}/{rivalDef} (F.{rivalStrength})
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Resumen numérico clave */}
          {played > 0 ? (
            <>
              <div className='bg-[#041109]/78 border border-white/10 rounded-md p-2.5 space-y-2'>
                <div className='grid grid-cols-4 gap-1.5 text-center'>
                  <div className='bg-emerald-950/45 border border-emerald-400/30 rounded-sm py-1.5 px-1'>
                    <p className='text-[8px] font-black uppercase text-emerald-300'>Victorias</p>
                    <p className='text-base sm:text-lg font-black italic text-white tabular-nums leading-tight'>{wins}</p>
                    <p className='text-[7.5px] font-bold text-emerald-300/80 tabular-nums'>{winPct}%</p>
                  </div>
                  <div className='bg-slate-900/65 border border-white/15 rounded-sm py-1.5 px-1'>
                    <p className='text-[8px] font-black uppercase text-slate-300'>Empates</p>
                    <p className='text-base sm:text-lg font-black italic text-white tabular-nums leading-tight'>{draws}</p>
                    <p className='text-[7.5px] font-bold text-slate-400 tabular-nums'>{drawPct}%</p>
                  </div>
                  <div className='bg-rose-950/45 border border-rose-400/30 rounded-sm py-1.5 px-1'>
                    <p className='text-[8px] font-black uppercase text-rose-300'>Derrotas</p>
                    <p className='text-base sm:text-lg font-black italic text-white tabular-nums leading-tight'>{losses}</p>
                    <p className='text-[7.5px] font-bold text-rose-300/80 tabular-nums'>{lossPct}%</p>
                  </div>
                  <div className='bg-amber-950/35 border border-amber-400/25 rounded-sm py-1.5 px-1'>
                    <p className='text-[8px] font-black uppercase text-amber-300'>Goles</p>
                    <p className='text-sm sm:text-base font-black italic text-white tabular-nums leading-tight mt-0.5'>
                      {gf}-{ga}
                    </p>
                    <p className={`text-[7.5px] font-bold tabular-nums ${goalDiff > 0 ? 'text-emerald-300' : goalDiff < 0 ? 'text-rose-300' : 'text-slate-300'}`}>
                      Dif. {goalDiff > 0 ? `+${goalDiff}` : goalDiff}
                    </p>
                  </div>
                </div>

                {/* Barra visual de dominio */}
                <div className='h-2 w-full rounded-full overflow-hidden bg-slate-900 flex border border-white/10'>
                  {wins > 0 && <div className='bg-emerald-400 h-full' style={{ width: `${(wins / played) * 100}%` }} />}
                  {draws > 0 && <div className='bg-slate-400 h-full' style={{ width: `${(draws / played) * 100}%` }} />}
                  {losses > 0 && <div className='bg-rose-400 h-full' style={{ width: `${(losses / played) * 100}%` }} />}
                </div>

                {/* Highlights clave */}
                {(streakLabel || record.bestWin || record.worstLoss) && (
                  <div className='flex flex-wrap items-center gap-1.5 pt-0.5'>
                    {streakLabel && (
                      <span className='px-2 py-0.5 rounded-sm bg-amber-500/15 border border-amber-400/35 text-amber-200 text-[8.5px] font-black uppercase inline-flex items-center gap-1'>
                        <Flame size={10} className='text-amber-300' /> {streakLabel}
                      </span>
                    )}
                    {record.bestWin && (
                      <span className='px-2 py-0.5 rounded-sm bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-[8.5px] font-bold inline-flex items-center gap-1'>
                        <Trophy size={10} className='text-emerald-300' /> Mejor: <strong className='text-white tabular-nums'>{record.bestWin.score}</strong> (T{record.bestWin.season})
                      </span>
                    )}
                    {record.worstLoss && (
                      <span className='px-2 py-0.5 rounded-sm bg-rose-500/15 border border-rose-400/35 text-rose-200 text-[8.5px] font-bold inline-flex items-center gap-1'>
                        <ShieldIcon size={10} className='text-rose-300' /> Peor: <strong className='text-white tabular-nums'>{record.worstLoss.score}</strong> (T{record.worstLoss.season})
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Últimos enfrentamientos */}
              {record.recent && record.recent.length > 0 && (
                <div className='bg-[#041109]/78 border border-white/10 rounded-md p-2.5 space-y-1.5'>
                  <p className='text-[8.5px] font-black uppercase tracking-widest text-cyan-300'>
                    Últimos enfrentamientos ({record.recent.length})
                  </p>
                  <div className='space-y-1'>
                    {record.recent.map((m, idx) => {
                      const badgeCls =
                        m.result === 'W'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                          : m.result === 'D'
                          ? 'bg-slate-700/70 text-slate-200 border-white/15'
                          : 'bg-rose-500/20 text-rose-300 border-rose-400/40';
                      const resLabel = m.result === 'W' ? 'V' : m.result === 'D' ? 'E' : 'D';
                      const hasPens = m.myPen !== null && m.myPen !== undefined && m.rivalPen !== null && m.rivalPen !== undefined;

                      return (
                        <div
                          key={idx}
                          className='flex items-center justify-between gap-2 px-2 py-1.5 rounded-sm bg-black/35 border border-white/10 text-[9.5px]'
                        >
                          <div className='flex items-center gap-1.5 min-w-0'>
                            <span className={`w-5 h-5 rounded-xs border flex items-center justify-center text-[9px] font-black shrink-0 ${badgeCls}`}>
                              {resLabel}
                            </span>
                            <div className='min-w-0'>
                              <p className='font-black text-white leading-tight truncate'>
                                T{m.season} · {m.competition}{m.phase ? ` (${m.phase})` : ''}
                              </p>
                              <p className='text-[8px] font-bold uppercase text-slate-400 leading-tight'>
                                {m.isHome ? 'Local' : 'Visitante'}
                              </p>
                            </div>
                          </div>

                          <div className='text-right shrink-0'>
                            <span className='text-xs sm:text-sm font-black italic text-white tabular-nums'>
                              {m.myGf} - {m.myGa}
                            </span>
                            {hasPens && (
                              <span className='ml-1 text-[8px] font-bold text-amber-300 tabular-nums'>
                                ({m.myPen}-{m.rivalPen} p.)
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          ) : (
            /* Primer enfrentamiento: comparativa táctica útil */
            <div className='bg-[#041109]/78 border border-white/10 rounded-md p-3 space-y-2.5 text-center'>
              <p className='text-[10px] font-black uppercase tracking-wider text-amber-300'>
                Primer duelo oficial registrado en esta carrera
              </p>
              <div className='grid grid-cols-3 gap-1.5 text-center'>
                <div className='bg-black/35 border border-white/10 rounded-sm p-2'>
                  <p className='text-[8px] font-black uppercase text-slate-400'>Ataque</p>
                  <p className='text-xs font-black text-white tabular-nums mt-0.5'>
                    <span className={myAtt >= rivalAtt ? 'text-emerald-300' : 'text-slate-200'}>{myAtt}</span>
                    <span className='text-slate-500 mx-1'>vs</span>
                    <span className={rivalAtt > myAtt ? 'text-rose-300' : 'text-slate-200'}>{rivalAtt}</span>
                  </p>
                </div>
                <div className='bg-black/35 border border-white/10 rounded-sm p-2'>
                  <p className='text-[8px] font-black uppercase text-slate-400'>Oport.</p>
                  <p className='text-xs font-black text-white tabular-nums mt-0.5'>
                    <span className={myOpp >= rivalOpp ? 'text-emerald-300' : 'text-slate-200'}>{myOpp}</span>
                    <span className='text-slate-500 mx-1'>vs</span>
                    <span className={rivalOpp > myOpp ? 'text-rose-300' : 'text-slate-200'}>{rivalOpp}</span>
                  </p>
                </div>
                <div className='bg-black/35 border border-white/10 rounded-sm p-2'>
                  <p className='text-[8px] font-black uppercase text-slate-400'>Defensa</p>
                  <p className='text-xs font-black text-white tabular-nums mt-0.5'>
                    <span className={myDef >= rivalDef ? 'text-emerald-300' : 'text-slate-200'}>{myDef}</span>
                    <span className='text-slate-500 mx-1'>vs</span>
                    <span className={rivalDef > myDef ? 'text-rose-300' : 'text-slate-200'}>{rivalDef}</span>
                  </p>
                </div>
              </div>
              <p className='text-[9px] font-semibold text-slate-300'>
                Los resultados de Liga, Copas y Mundial ante {rival.name} se irán guardando aquí automáticamente.
              </p>
            </div>
          )}
        </div>

        {/* Pie */}
        <div className='relative z-10 shrink-0 px-3 py-2 shortland:px-2.5 shortland:py-1.5 border-t border-emerald-400/20 bg-[#092815]/75'>
          <button
            type='button'
            onClick={onClose}
            className='w-full py-2 shortland:py-1.5 rounded-sm bg-slate-800/90 hover:bg-slate-700 text-white border border-white/15 text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-colors cursor-pointer'
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

export default CareerH2HModal;
