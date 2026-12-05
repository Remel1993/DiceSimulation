import React, { useEffect, useMemo, useState } from 'react';
import { X, Trophy, Swords, Shield as ShieldIcon, Sparkles, Award, Star, Landmark, Calendar, MapPin } from 'lucide-react';
import { useBackHandler } from '@/lib/backNavigation';
import type { ClubBankState } from '@/lib/clubBank';
import type { CustomTeamOverridesMap } from '@/lib/saveSlots';
import {
  closeTeamSpotlight,
  resolveTeamSpotlightInfo,
  subscribeTeamSpotlight,
  type TeamSpotlightTarget,
} from '@/lib/teamSpotlight';
import { Shield, FormBadges } from './ui/GameUI';
import { ModalBackgroundLayer } from './ui/ModalBackgroundLayer';

export interface TeamSpotlightModalProps {
  comps?: Record<string, any> | null;
  clubBank?: ClubBankState | null;
  teamOverrides?: CustomTeamOverridesMap | null;
  career?: any;
  palmaresVersion?: number;
}

const StatBar = ({
  label,
  value,
  max,
  barClass,
  textClass,
}: {
  label: string;
  value: number;
  max: number;
  barClass: string;
  textClass: string;
}) => {
  const pct = Math.max(0, Math.min(100, Math.round((value / max) * 100)));
  return (
    <div className='space-y-1'>
      <div className='flex items-center justify-between text-[10px] font-black uppercase tracking-wider'>
        <span className='text-slate-300'>{label}</span>
        <span className={textClass}>
          {value} <span className='text-slate-500 text-[9px]'>/ {max}</span>
        </span>
      </div>
      <div className='h-2 w-full rounded-full bg-black/50 border border-white/10 overflow-hidden'>
        <div
          className={`h-full rounded-full transition-all duration-300 ${barClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

export const TeamSpotlightModal: React.FC<TeamSpotlightModalProps> = ({
  comps,
  clubBank,
  teamOverrides,
  career,
  palmaresVersion = 0,
}) => {
  const [target, setTarget] = useState<TeamSpotlightTarget | null>(null);

  useEffect(() => subscribeTeamSpotlight(setTarget), []);

  useBackHandler(Boolean(target), closeTeamSpotlight);

  const info = useMemo(() => {
    if (!target) return null;
    return resolveTeamSpotlightInfo({
      target,
      comps,
      clubBank,
      teamOverrides,
      career,
    });
  }, [target, comps, clubBank, teamOverrides, career, palmaresVersion]);

  if (!target || !info) return null;

  const visibleTitles = info.titles.slice(0, 6);
  const extraTitlesCount = Math.max(0, info.titles.length - visibleTitles.length);

  return (
    <div
      className='fixed inset-0 z-[160] bg-[#030c06]/72 flex items-center justify-center p-2.5 sm:p-4 shortland:p-1.5'
      onClick={closeTeamSpotlight}
    >
      <div
        role='dialog'
        aria-modal='true'
        aria-label={`Ficha de ${info.name}`}
        onClick={(e) => e.stopPropagation()}
        className='relative w-full max-w-md land:max-w-2xl max-h-[94dvh] shortland:max-h-[96dvh] bg-[#06180d]/88 sim-modal-shell border border-emerald-400/40 rounded-lg shadow-[0_24px_75px_rgba(0,0,0,0.92)] overflow-hidden flex flex-col sim-view-enter'
      >
        <ModalBackgroundLayer kind='careerTab' />

        {/* Cabecera */}
        <div className='relative z-10 shrink-0 px-3 py-2 shortland:px-2.5 shortland:py-1.5 bg-[#092815]/78 border-b border-emerald-400/25 flex items-center justify-between gap-2'>
          <div className='flex items-center gap-2 min-w-0'>
            <span className='px-1.5 py-0.5 rounded-sm bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[10px] font-black tracking-widest uppercase shrink-0'>
              {info.code}
            </span>
            <div className='min-w-0'>
              <h3 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>
                {info.isFlag ? 'Ficha de Selección' : 'Ficha del Club'}
              </h3>
              <p className='text-[9px] font-bold uppercase tracking-wider text-amber-300 leading-tight break-words'>
                {info.competitionLabel}
              </p>
            </div>
          </div>
          <button
            type='button'
            data-sfx='back'
            onClick={closeTeamSpotlight}
            aria-label='Cerrar ficha'
            className='w-7 h-7 rounded-sm bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-200 border border-white/15 hover:border-rose-400/40 flex items-center justify-center active:scale-95 transition-colors cursor-pointer shrink-0'
          >
            <X size={15} />
          </button>
        </div>

        {/* Contenido */}
        <div className='relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar p-2.5 sm:p-3.5 shortland:p-2'>
          <div className='flex flex-col land:grid land:grid-cols-[225px_1fr] gap-2.5 sm:gap-3 shortland:gap-2 items-stretch'>
            {/* Columna izquierda / Hero con logotipo en grande */}
            <div
              className='relative overflow-hidden rounded-md border border-emerald-400/30 bg-[#041109]/82 p-3 sm:p-4 shortland:p-2.5 flex flex-col items-center justify-center text-center space-y-2.5'
              style={{
                backgroundImage: `radial-gradient(circle at 50% 35%, ${info.color1}38 0%, ${info.color2}18 46%, rgba(4, 17, 9, 0.92) 85%)`,
              }}
            >
              {/* Aura sutil del escudo */}
              <div className='p-2.5 sm:p-3 rounded-xl bg-black/35 border border-white/15 shadow-[0_12px_34px_rgba(0,0,0,0.65)] flex items-center justify-center'>
                <Shield
                  color1={info.color1}
                  color2={info.color2}
                  initial={info.name}
                  size='2xl'
                  isFlag={info.isFlag}
                  logoUrl={info.logoUrl}
                  crestStyle={info.crestStyle}
                  inspectable={false}
                />
              </div>

              <div className='space-y-1 w-full min-w-0'>
                <h2 className='text-base sm:text-lg font-black uppercase italic text-white leading-tight break-words drop-shadow'>
                  {info.name}
                </h2>
                <div className='flex flex-wrap items-center justify-center gap-1'>
                  <span className='inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-black/50 border border-white/15 text-[9px] font-black uppercase tracking-wider text-slate-200'>
                    <span
                      className='w-2.5 h-2.5 rounded-full border border-white/40 inline-block'
                      style={{ backgroundColor: info.color1 }}
                    />
                    <span
                      className='w-2.5 h-2.5 rounded-full border border-white/40 inline-block -ml-1.5'
                      style={{ backgroundColor: info.color2 }}
                    />
                    <span>{info.kindLabel}</span>
                  </span>

                  {info.isCareerClub && (
                    <span className='inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-amber-500/20 border border-amber-400/45 text-[8.5px] font-black uppercase tracking-wider text-amber-200'>
                      <Star size={10} className='text-amber-300' />
                      Tu Club
                    </span>
                  )}
                </div>
              </div>

              <div className='flex flex-wrap items-center justify-center gap-1 pt-0.5'>
                {info.history.founded && (
                  <span className='inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-white/8 border border-white/20 text-[8.5px] font-black uppercase tracking-wider text-slate-100'>
                    <Calendar size={9} className='text-amber-300' />
                    <span>Fundado {info.history.founded}</span>
                  </span>
                )}
                <span className='px-2 py-0.5 rounded-sm bg-emerald-500/15 border border-emerald-400/35 text-[9px] font-black uppercase tracking-wider text-emerald-200'>
                  {info.tierLabel}
                </span>
                {info.leagueClassLabel && (
                  <span className='px-2 py-0.5 rounded-sm bg-slate-800/80 border border-white/15 text-[8.5px] font-bold uppercase tracking-wider text-slate-300'>
                    {info.leagueClassLabel}
                  </span>
                )}
                {info.europeanCupBadge && (
                  <span className='px-2 py-0.5 rounded-sm bg-cyan-500/15 border border-cyan-400/35 text-[8.5px] font-black uppercase tracking-wider text-cyan-200'>
                    {info.europeanCupBadge}
                  </span>
                )}
                {info.inBankEntry && (
                  <span className='px-2 py-0.5 rounded-sm bg-amber-500/15 border border-amber-400/30 text-[8.5px] font-bold uppercase tracking-wider text-amber-200'>
                    Banco{info.inBankEntry.country ? ` · ${info.inBankEntry.country}` : ''}
                  </span>
                )}
              </div>
            </div>

            {/* Columna derecha / Stats, Temporada, Palmarés y Derbis */}
            <div className='space-y-2.5 shortland:space-y-2 min-w-0'>
              {/* Atributos */}
              <div className='bg-[#041109]/80 border border-emerald-400/25 rounded-md p-2.5 sm:p-3 space-y-2'>
                <div className='flex items-center justify-between gap-2 border-b border-white/10 pb-1.5'>
                  <div className='flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-300'>
                    <ShieldIcon size={12} />
                    <span>Atributos del Equipo</span>
                  </div>
                  <div className='inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-amber-500/15 border border-amber-400/35 text-[10px] font-black uppercase text-amber-200'>
                    <Sparkles size={10} className='text-amber-300' />
                    <span>Fuerza {info.strength}</span>
                  </div>
                </div>

                <div className='grid grid-cols-1 sm:grid-cols-3 gap-2'>
                  <StatBar
                    label='ATK · Ataque'
                    value={info.att}
                    max={5}
                    barClass='bg-gradient-to-r from-emerald-500 to-lime-400'
                    textClass='text-emerald-300'
                  />
                  <StatBar
                    label='OPP · Ocasión'
                    value={info.opp}
                    max={5}
                    barClass='bg-gradient-to-r from-cyan-500 to-sky-400'
                    textClass='text-cyan-300'
                  />
                  <StatBar
                    label='DEF · Defensa'
                    value={info.def}
                    max={4}
                    barClass='bg-gradient-to-r from-amber-500 to-orange-400'
                    textClass='text-amber-300'
                  />
                </div>
              </div>

              {/* Historia y Origen */}
              <div className='bg-[#041109]/80 border border-emerald-400/25 rounded-md p-2.5 sm:p-3 space-y-2'>
                <div className='flex items-center justify-between gap-2 border-b border-white/10 pb-1.5'>
                  <div className='flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-300'>
                    <Landmark size={12} />
                    <span>{info.isFlag ? 'Historia y Confederación' : 'Historia y Origen'}</span>
                  </div>
                  {info.history.founded && (
                    <span className='px-1.5 py-0.5 rounded-sm bg-amber-500/15 border border-amber-400/30 text-[9px] font-black uppercase tracking-wider text-amber-200'>
                      Est. {info.history.founded}
                    </span>
                  )}
                </div>

                <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5'>
                  <div className='bg-[#0b1511]/85 border border-white/10 rounded-md px-2.5 py-1.5 min-w-0'>
                    <div className='text-[8.5px] font-bold uppercase tracking-wider text-[#89938d]'>
                      {info.isFlag ? 'Confederación' : 'Liga de Origen'}
                    </div>
                    <div className='text-[11px] font-bold text-white break-words leading-tight mt-0.5'>
                      {info.history.originLeague}
                    </div>
                  </div>

                  {(info.history.city || info.history.country) && (
                    <div className='bg-[#0b1511]/85 border border-white/10 rounded-md px-2.5 py-1.5 min-w-0'>
                      <div className='flex items-center gap-1 text-[8.5px] font-bold uppercase tracking-wider text-[#89938d]'>
                        <MapPin size={9} className='text-[#22c55e] shrink-0' />
                        <span>{info.isFlag ? 'País' : 'Ciudad / País'}</span>
                      </div>
                      <div className='text-[11px] font-bold text-white break-words leading-tight mt-0.5'>
                        {info.history.city && info.history.country && info.history.city !== info.history.country
                          ? `${info.history.city}, ${info.history.country}`
                          : info.history.city || info.history.country}
                      </div>
                    </div>
                  )}

                  {info.history.stadium && (
                    <div className='bg-[#0b1511]/85 border border-white/10 rounded-md px-2.5 py-1.5 min-w-0'>
                      <div className='text-[8.5px] font-bold uppercase tracking-wider text-[#89938d]'>
                        Estadio
                      </div>
                      <div className='text-[10.5px] font-bold text-[#e5ebe8] break-words leading-tight mt-0.5'>
                        {info.history.stadium}
                      </div>
                    </div>
                  )}

                  {info.history.nickname && (
                    <div className='bg-[#0b1511]/85 border border-white/10 rounded-md px-2.5 py-1.5 min-w-0'>
                      <div className='text-[8.5px] font-bold uppercase tracking-wider text-[#89938d]'>
                        Apodo Histórico
                      </div>
                      <div className='text-[10.5px] font-bold text-amber-200 break-words leading-tight mt-0.5'>
                        {info.history.nickname}
                      </div>
                    </div>
                  )}
                </div>

                <p className='rounded-md bg-[#0b1511]/70 border border-white/[0.07] px-3 py-2 text-[11px] leading-relaxed text-[#e5ebe8] italic'>
                  {info.history.legend}
                </p>
              </div>

              {/* Temporada actual (si participa en torneo activo) */}
              {info.seasonStats && (
                <div className='bg-[#041109]/80 border border-emerald-400/25 rounded-md p-2.5 sm:p-3 space-y-2'>
                  <div className='flex items-center justify-between gap-2'>
                    <span className='text-[10px] font-black uppercase tracking-wider text-emerald-300'>
                      Temporada Actual
                    </span>
                    <span className='px-2 py-0.5 rounded-sm bg-emerald-500/20 border border-emerald-400/35 text-[10px] font-black text-white'>
                      Posición {info.seasonStats.position}º / {info.seasonStats.totalTeams}
                    </span>
                  </div>

                  <div className='grid grid-cols-5 gap-1.5 text-center'>
                    <div className='bg-black/40 border border-white/10 rounded-sm py-1.5 px-1'>
                      <div className='text-[8px] font-bold uppercase text-slate-400'>PJ</div>
                      <div className='text-xs font-black text-white'>{info.seasonStats.p}</div>
                    </div>
                    <div className='bg-black/40 border border-white/10 rounded-sm py-1.5 px-1'>
                      <div className='text-[8px] font-bold uppercase text-slate-400'>G-E-P</div>
                      <div className='text-[10px] sm:text-xs font-black text-slate-100'>
                        {info.seasonStats.w}-{info.seasonStats.d}-{info.seasonStats.l}
                      </div>
                    </div>
                    <div className='bg-black/40 border border-white/10 rounded-sm py-1.5 px-1'>
                      <div className='text-[8px] font-bold uppercase text-slate-400'>GF:GC</div>
                      <div className='text-[10px] sm:text-xs font-black text-slate-100'>
                        {info.seasonStats.gf}:{info.seasonStats.ga}
                      </div>
                    </div>
                    <div className='bg-black/40 border border-white/10 rounded-sm py-1.5 px-1'>
                      <div className='text-[8px] font-bold uppercase text-slate-400'>DG</div>
                      <div
                        className={`text-xs font-black ${
                          info.seasonStats.dg > 0
                            ? 'text-emerald-300'
                            : info.seasonStats.dg < 0
                              ? 'text-rose-300'
                              : 'text-slate-300'
                        }`}
                      >
                        {info.seasonStats.dg > 0 ? `+${info.seasonStats.dg}` : info.seasonStats.dg}
                      </div>
                    </div>
                    <div className='bg-amber-500/15 border border-amber-400/35 rounded-sm py-1.5 px-1'>
                      <div className='text-[8px] font-black uppercase text-amber-300'>PTS</div>
                      <div className='text-xs font-black text-amber-200'>{info.seasonStats.pts}</div>
                    </div>
                  </div>

                  <div className='flex items-center justify-between pt-0.5'>
                    <span className='text-[9px] font-bold uppercase tracking-wider text-slate-400'>
                      Racha (últimos 5)
                    </span>
                    <FormBadges form={info.seasonStats.form} />
                  </div>
                </div>
              )}

              {/* Palmarés & Derbis */}
              <div className='bg-[#041109]/80 border border-emerald-400/25 rounded-md p-2.5 sm:p-3 space-y-2'>
                <div className='flex items-center justify-between gap-2'>
                  <div className='flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-300'>
                    <Trophy size={12} />
                    <span>Palmarés en Partida ({info.titles.length})</span>
                  </div>
                  {extraTitlesCount > 0 && (
                    <span className='text-[9px] font-bold text-slate-400'>+{extraTitlesCount} anteriores</span>
                  )}
                </div>

                {visibleTitles.length > 0 ? (
                  <div className='flex flex-wrap gap-1.5'>
                    {visibleTitles.map((entry, idx) => (
                      <div
                        key={entry.id ?? `${entry.compId}-${entry.season}-${idx}`}
                        className='inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-amber-500/12 border border-amber-400/30 text-[9px] font-black text-amber-100'
                      >
                        <Award size={11} className='text-amber-300 shrink-0' />
                        <span>T{entry.season}</span>
                        <span className='text-amber-300/80'>·</span>
                        <span>{entry.compName}</span>
                        {(entry.div === 2 || entry.div === 3) && <span className='text-amber-300/80'>({entry.div}ª)</span>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className='text-[10px] text-slate-400 italic'>
                    Sin títulos oficiales registrados todavía en esta partida.
                  </p>
                )}

                {info.rivalries.length > 0 && (
                  <div className='pt-1.5 border-t border-white/10 space-y-1.5'>
                    <div className='flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-rose-300'>
                      <Swords size={12} />
                      <span>Clásicos y Rivalidades</span>
                    </div>
                    <div className='flex flex-wrap gap-1.5'>
                      {info.rivalries.map((riv, idx) => (
                        <div
                          key={`${riv.rivalName}-${idx}`}
                          className='inline-flex items-center gap-1.5 px-2 py-1 rounded-sm bg-rose-500/12 border border-rose-400/30 text-[9px] font-bold text-rose-100'
                        >
                          <span>{riv.emoji}</span>
                          <span className='font-black text-white'>{riv.derbyName}</span>
                          <span className='text-rose-200/80'>vs {riv.rivalName}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
