import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Globe,
  Swords,
  Trophy,
  AlertTriangle,
  Check,
  Dices,
  ArrowRight,
  RotateCcw
} from 'lucide-react';
import type { WorldCupPlayoffState } from '@/lib/worldCup';
import { FmBriefcaseIcon, FmManagerIcon } from './ui/FmIcons';

interface WorldCupPlayoffModalProps {
  isOpen: boolean;
  playoff: WorldCupPlayoffState | null;
  onPlayMatch: () => void;
  onSkipToOffers: () => void;
  onConfirmWin: () => void;
  onAcceptOffer: (offer: any) => void;
  onExitToSelector: () => void;
  ui: any;
}

export const WorldCupPlayoffModal: React.FC<WorldCupPlayoffModalProps> = ({
  isOpen,
  playoff,
  onPlayMatch,
  onSkipToOffers,
  onConfirmWin,
  onAcceptOffer,
  onExitToSelector,
  ui
}) => {
  const [selectedOffer, setSelectedOffer] = useState<any | null>(null);

  if (!isOpen || !playoff) return null;
  const { Shield } = ui || {};

  const { userTeam, rivalTeam, status, matchResult, fallbackOffers = [] } = playoff;
  const nationalOffers = fallbackOffers.filter((o) => o?.compId === 'C2');
  const clubOffers = fallbackOffers.filter((o) => o && o.compId !== 'C2');

  const hasPens =
    matchResult &&
    matchResult.penUser !== null &&
    matchResult.penUser !== undefined &&
    matchResult.penRival !== null &&
    matchResult.penRival !== undefined;

  return (
    <div className='fixed inset-0 z-[75] bg-[#030c06]/90 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 shortland:p-1.5'>
      <motion.div
        initial={{ scale: 0.94, y: 12, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.94, opacity: 0 }}
        role='dialog'
        aria-modal='true'
        aria-label='Repechaje y Clasificación Mundialista'
        className='w-full max-w-xl max-h-[94dvh] bg-[#06180d]/98 rounded-md border border-cyan-400/45 shadow-[0_0_40px_rgba(34,211,238,0.18)] flex flex-col overflow-hidden'
      >
        {/* Header */}
        <div className='shrink-0 px-3.5 py-2.5 bg-gradient-to-r from-[#0b2817] via-[#092420] to-[#06180d] border-b border-cyan-400/25 flex items-center justify-between gap-2'>
          <div className='flex items-center gap-2.5 min-w-0'>
            <div
              className={`w-8 h-8 rounded-sm border flex items-center justify-center shrink-0 ${
                status === 'won'
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                  : status === 'lost'
                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                    : 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
              }`}
            >
              {status === 'won' ? (
                <Trophy size={16} />
              ) : status === 'lost' ? (
                <AlertTriangle size={16} />
              ) : (
                <Globe size={16} />
              )}
            </div>
            <div className='min-w-0'>
              <p className='text-[8.5px] font-black uppercase tracking-widest text-cyan-300 leading-tight break-words'>
                Temporada {playoff.season} · {playoff.regionLabel}
              </p>
              <h2 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words mt-0.5'>
                {status === 'won'
                  ? '¡Boleto al Mundial!'
                  : status === 'lost'
                    ? 'Sin Cupo al Mundial'
                    : 'Repechaje Mundialista'}
              </h2>
            </div>
          </div>
          <span className='text-[8.5px] font-black uppercase px-2 py-0.5 rounded-xs bg-black/45 border border-white/10 text-slate-300 shrink-0'>
            Partido Único
          </span>
        </div>

        {/* Body */}
        <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar p-3 sm:p-4 space-y-3'>
          {/* Notice */}
          <div
            className={`rounded-sm p-2.5 border text-[10px] font-bold leading-snug ${
              status === 'won'
                ? 'bg-emerald-950/55 border-emerald-400/40 text-emerald-100'
                : status === 'lost'
                  ? 'bg-amber-950/45 border-amber-400/35 text-amber-100'
                  : 'bg-cyan-950/45 border-cyan-400/30 text-slate-100'
            }`}
          >
            {status === 'won' ? (
              <span>
                ¡Clasificado! <strong className='text-emerald-300'>{userTeam?.name}</strong> entra al sorteo en lugar de{' '}
                <strong className='text-white'>{rivalTeam?.name}</strong> (<strong className='text-amber-300'>+2.0 Rep</strong>).
              </span>
            ) : status === 'lost' ? (
              <span>
                <strong className='text-amber-300'>{userTeam?.name}</strong> quedó fuera de los 32 cupos. Elige otra selección, un club o finaliza el ciclo.
              </span>
            ) : (
              <span>
                <strong className='text-cyan-300'>{userTeam?.name}</strong> va a partido único ante{' '}
                <strong className='text-white'>{rivalTeam?.name}</strong> por el último cupo al Mundial.
              </span>
            )}
          </div>

          {/* Matchup / Scoreboard */}
          {rivalTeam && (
            <div className='bg-[#05140b] rounded-md border border-emerald-400/25 p-3 space-y-2.5'>
              <div className='grid grid-cols-11 items-center gap-2'>
                {/* User National Team */}
                <div className='col-span-5 flex flex-col items-center text-center gap-1.5 min-w-0'>
                  {Shield && (
                    <Shield
                      color1={userTeam?.color1}
                      color2={userTeam?.color2}
                      initial={userTeam?.name}
                      size='md'
                      isFlag={true}
                    />
                  )}
                  <div className='w-full min-w-0'>
                    <p className='text-[11px] font-black uppercase italic text-white leading-tight break-words'>
                      {userTeam?.name}
                    </p>
                    <p className='text-[8px] font-bold text-cyan-300 uppercase tracking-wider'>
                      Tu Selección
                    </p>
                    <p className='text-[8.5px] font-bold text-slate-400 tabular-nums mt-0.5'>
                      ATA {userTeam?.att} · OPO {userTeam?.opp} · DEF {userTeam?.def}
                    </p>
                  </div>
                </div>

                {/* Center VS or Score */}
                <div className='col-span-1 flex flex-col items-center justify-center'>
                  {matchResult ? (
                    <div className='text-center'>
                      <p className='text-base sm:text-lg font-black italic text-amber-300 tabular-nums whitespace-nowrap'>
                        {matchResult.userGoals}-{matchResult.rivalGoals}
                      </p>
                      {hasPens && (
                        <p className='text-[8px] font-black text-cyan-300 tabular-nums whitespace-nowrap'>
                          ({matchResult.penUser}-{matchResult.penRival} p.)
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className='w-7 h-7 rounded-full bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center text-cyan-300'>
                      <Swords size={13} />
                    </div>
                  )}
                </div>

                {/* Rival National Team */}
                <div className='col-span-5 flex flex-col items-center text-center gap-1.5 min-w-0'>
                  {Shield && (
                    <Shield
                      color1={rivalTeam?.color1}
                      color2={rivalTeam?.color2}
                      initial={rivalTeam?.name}
                      size='md'
                      isFlag={true}
                    />
                  )}
                  <div className='w-full min-w-0'>
                    <p className='text-[11px] font-black uppercase italic text-white leading-tight break-words'>
                      {rivalTeam?.name}
                    </p>
                    <p className='text-[8px] font-bold text-amber-300 uppercase tracking-wider'>
                      Último Cupo
                    </p>
                    <p className='text-[8.5px] font-bold text-slate-400 tabular-nums mt-0.5'>
                      ATA {rivalTeam?.att} · OPO {rivalTeam?.opp} · DEF {rivalTeam?.def}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Fallback Offers when Lost / Skipped */}
          {status === 'lost' && (
            <div className='space-y-3'>
              {selectedOffer ? (
                <div className='bg-[#081d11] border border-amber-400/45 rounded-md p-3 space-y-2.5'>
                  <div className='flex items-center gap-2.5'>
                    {Shield && (
                      <Shield
                        color1={selectedOffer.color1}
                        color2={selectedOffer.color2}
                        initial={selectedOffer.teamName}
                        size='sm'
                        isFlag={Boolean(selectedOffer.isFlag)}
                      />
                    )}
                    <div className='min-w-0'>
                      <p className='text-[8.5px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1'>
                        <FmManagerIcon size={12} className='text-amber-300' /> Confirmar Nuevo Proyecto
                      </p>
                      <h3 className='text-xs font-black uppercase italic text-white leading-tight break-words'>
                        {selectedOffer.teamName}
                      </h3>
                      <p className='text-[9px] font-bold text-slate-300 leading-tight break-words'>
                        {selectedOffer.compName} · {selectedOffer.compId === 'C2' ? 'Selección Nacional' : `${selectedOffer.div === 2 ? '2ª' : '1ª'} Div`} · Tier {selectedOffer.tier}
                      </p>
                    </div>
                  </div>
                  <p className='text-[9.5px] text-slate-200 leading-snug'>
                    {selectedOffer.reason}
                  </p>
                  <div className='flex items-center gap-2 pt-1'>
                    <button
                      type='button'
                      data-sfx='action'
                      onClick={() => {
                        const chosen = selectedOffer;
                        setSelectedOffer(null);
                        onAcceptOffer(chosen);
                      }}
                      className='flex-1 cn-primary-cta py-2 px-3 rounded-sm text-[10px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 cursor-pointer'
                    >
                      <Check size={13} /> Firmar y Comenzar Temp. {playoff.season}
                    </button>
                    <button
                      type='button'
                      data-sfx='back'
                      onClick={() => setSelectedOffer(null)}
                      className='px-3 py-2 rounded-sm bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 text-[9.5px] font-black uppercase cursor-pointer'
                    >
                      Volver
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {nationalOffers.length > 0 && (
                    <div className='space-y-1.5'>
                      <p className='text-[8.5px] font-black uppercase tracking-widest text-cyan-300 flex items-center gap-1.5'>
                        <Globe size={11} /> Selecciones Clasificadas ({nationalOffers.length})
                      </p>
                      <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5'>
                        {nationalOffers.map((o, idx) => (
                          <button
                            key={o.id || `nat-fb-${idx}`}
                            type='button'
                            onClick={() => setSelectedOffer(o)}
                            className='w-full flex items-center gap-2.5 bg-[#05140b] hover:bg-cyan-500/15 rounded-sm p-2 border border-cyan-400/25 hover:border-cyan-300/60 text-left active:scale-95 transition-all cursor-pointer'
                          >
                            {Shield && (
                              <Shield
                                color1={o.color1}
                                color2={o.color2}
                                initial={o.teamName}
                                size='sm'
                                isFlag={true}
                              />
                            )}
                            <div className='flex-1 min-w-0'>
                              <p className='text-[10px] font-black uppercase italic text-white leading-tight break-words'>
                                {o.teamName}
                              </p>
                              <p className='text-[8px] font-bold text-cyan-300/90 leading-tight break-words'>
                                {o.standingStatus || 'Mundial · Selección'} · T{o.tier}
                              </p>
                            </div>
                            <ArrowRight size={13} className='text-cyan-300 shrink-0' />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {clubOffers.length > 0 && (
                    <div className='space-y-1.5'>
                      <p className='text-[8.5px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1.5'>
                        <FmBriefcaseIcon size={12} className='text-amber-300' /> Clubes Interesados ({clubOffers.length})
                      </p>
                      <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5'>
                        {clubOffers.map((o, idx) => (
                          <button
                            key={o.id || `club-fb-${idx}`}
                            type='button'
                            onClick={() => setSelectedOffer(o)}
                            className='w-full flex items-center gap-2.5 bg-[#05140b] hover:bg-amber-500/15 rounded-sm p-2 border border-emerald-400/25 hover:border-amber-400/55 text-left active:scale-95 transition-all cursor-pointer'
                          >
                            {Shield && (
                              <Shield
                                color1={o.color1}
                                color2={o.color2}
                                initial={o.teamName}
                                size='sm'
                                isFlag={false}
                              />
                            )}
                            <div className='flex-1 min-w-0'>
                              <p className='text-[10px] font-black uppercase italic text-white leading-tight break-words'>
                                {o.teamName}
                              </p>
                              <p className='text-[8px] font-bold text-slate-300 leading-tight break-words'>
                                {o.compName} · {o.div === 2 ? '2ª' : '1ª'} · T{o.tier}
                              </p>
                            </div>
                            <ArrowRight size={13} className='text-amber-300 shrink-0' />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className='shrink-0 px-3.5 py-2.5 bg-[#041109] border-t border-emerald-400/20'>
          {status === 'pending' && (
            <div className='grid grid-cols-1 sm:grid-cols-2 gap-2'>
              <button
                type='button'
                data-sfx='action'
                onClick={onPlayMatch}
                className='w-full cn-primary-cta py-2.5 px-3 rounded-sm text-[10px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 cursor-pointer'
              >
                <Dices size={14} /> Jugar Repechaje (Dados)
              </button>
              <button
                type='button'
                onClick={onSkipToOffers}
                className='w-full bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 py-2.5 px-3 rounded-sm text-[9.5px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer'
              >
                No disputar · Ver Ofertas
              </button>
            </div>
          )}

          {status === 'won' && (
            <button
              type='button'
              data-sfx='action'
              onClick={onConfirmWin}
              className='w-full bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-[#041109] py-2.5 px-3 rounded-sm text-[10.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 shadow-lg cursor-pointer'
            >
              <Trophy size={14} /> Ir al Mundial Temp. {playoff.season} <ArrowRight size={14} />
            </button>
          )}

          {status === 'lost' && (
            <button
              type='button'
              data-sfx='back'
              onClick={onExitToSelector}
              className='w-full bg-rose-950/75 hover:bg-rose-900/80 border border-rose-500/40 text-rose-100 py-2 px-3 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 cursor-pointer'
            >
              <RotateCcw size={13} /> Volver al Selector
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};
