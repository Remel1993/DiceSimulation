import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, MessageCircle } from 'lucide-react';
import { type CareerNewsItem } from '@/lib/careerNews';
import { NewsIcon, Shield } from '@/components/ui/GameUI';
import {
  matchesWeeklyKeyEventFilter,
  type WeeklyKeyEvent,
  type WeeklyKeyEventFilter
} from '@/lib/weeklyKeyEvents';
import {
  FmPressIcon,
  FmFlameIcon,
  FmBoltIcon,
  FmMicIcon,
  FmGlobeIcon,
  FmLockerIcon
} from '@/components/ui/FmIcons';
import { ModalBackgroundLayer } from '@/components/ui/ModalBackgroundLayer';

export type CareerNewsFilter =
  | 'ALL'
  | 'PRIMICIA'
  | 'PREVIA'
  | 'LO QUE PASÓ'
  | 'EUROPA'
  | 'OTRAS_LIGAS'
  | 'RESTO';

export interface CareerPressNewsModalProps {
  team: any;
  isNationalCareer: boolean;
  season: number;
  displayCareerWeek: number;
  wcComp: any;
  wcInfo: any;
  comp: any;
  leaguePlayed: number;
  news: CareerNewsItem[];
  otherLeagueEvents?: WeeklyKeyEvent[];
  newsFilter: CareerNewsFilter;
  setNewsFilter: (f: CareerNewsFilter) => void;
  onClose: () => void;
}

export const CareerPressNewsModal: React.FC<CareerPressNewsModalProps> = ({
  team,
  isNationalCareer,
  season,
  displayCareerWeek,
  wcComp,
  wcInfo,
  comp,
  leaguePlayed,
  news,
  otherLeagueEvents = [],
  newsFilter,
  setNewsFilter,
  onClose
}) => {
  const [otherEventFilter, setOtherEventFilter] = useState<WeeklyKeyEventFilter>('ALL');

  const filteredNews = news.filter((item) => {
    if (newsFilter === 'ALL') return true;
    if (newsFilter === 'RESTO') return item.section === 'VESTUARIO' || item.section === 'MERCADO';
    return item.section === newsFilter;
  });

  const filteredOtherEvents = otherLeagueEvents.filter((ev) =>
    matchesWeeklyKeyEventFilter(ev.category, otherEventFilter)
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.12 }}
      className='fixed inset-0 z-[72] flex items-end sm:items-center justify-center bg-[#030c06]/55'
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 12, opacity: 0 }}
        transition={{ duration: 0.12 }}
        onClick={(e) => e.stopPropagation()}
        role='dialog'
        aria-modal='true'
        aria-label='Prensa de Carrera'
        className='bg-[#06180d]/80 sim-modal-shell w-full max-w-3xl rounded-md border border-amber-500/35 shadow-2xl relative overflow-hidden max-h-[92dvh] shortland:max-h-[96dvh] flex flex-col'
      >
        <ModalBackgroundLayer kind='press' />
        <div className='relative z-10 top-0 left-0 w-full h-1 bg-gradient-to-r from-rose-500 via-amber-400 to-sky-400 shrink-0' />
        <div className='relative z-10 p-3 sm:p-4 shortland:p-2.5 flex flex-col flex-1 min-h-0'>
          <div className='flex items-center justify-between gap-2 mb-2.5 shortland:mb-1.5 shrink-0'>
            <div className='flex items-center gap-2 min-w-0'>
              <div className='w-8 h-8 bg-amber-500/20 border border-amber-400/35 rounded-sm flex items-center justify-center shrink-0'>
                <FmPressIcon size={17} className='text-amber-300' />
              </div>
              <div className='min-w-0'>
                <h2 className='text-sm sm:text-base font-black italic uppercase text-white leading-tight break-words'>
                  Prensa y Primicias · {team?.name}
                </h2>
                <p className='text-[8.5px] font-bold text-slate-400 uppercase tracking-widest leading-tight break-words'>
                  {isNationalCareer
                    ? `T${season} Sem. ${displayCareerWeek}/42 · ${wcComp?.name || 'Copa del Mundo'} · ${wcInfo?.phaseLabel || 'Fase de Grupos'}`
                    : `T${season} Sem. ${displayCareerWeek}/42 · ${comp?.name} · J${leaguePlayed}`}
                </p>
              </div>
            </div>
            <button
              type='button'
              onClick={onClose}
              aria-label='Cerrar prensa'
              className='p-1.5 bg-slate-800/80 hover:bg-slate-700 rounded-sm border border-white/10 active:scale-95 transition-all cursor-pointer shrink-0'
            >
              <X size={15} className='text-slate-300' />
            </button>
          </div>

          <div className='flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-2 mb-2 shortland:pb-1 shortland:mb-1.5 shrink-0'>
            {[
              { id: 'ALL' as const, label: `Todas (${news.length})`, Icon: FmPressIcon, iconClass: 'text-amber-300' },
              { id: 'PRIMICIA' as const, label: 'Primicias', Icon: FmFlameIcon, iconClass: 'text-rose-400' },
              { id: 'PREVIA' as const, label: 'La Previa', Icon: FmBoltIcon, iconClass: 'text-cyan-300' },
              { id: 'LO QUE PASÓ' as const, label: 'Lo Que Pasó', Icon: FmMicIcon, iconClass: 'text-emerald-300' },
              { id: 'EUROPA' as const, label: `${isNationalCareer ? 'Panorama Mundial' : 'Europa y Ligas'} (${news.filter(n => n.section === 'EUROPA').length})`, Icon: FmGlobeIcon, iconClass: 'text-blue-300' },
              { id: 'OTRAS_LIGAS' as const, label: `Otras Ligas (${otherLeagueEvents.length})`, Icon: FmGlobeIcon, iconClass: 'text-cyan-300' },
              { id: 'RESTO' as const, label: isNationalCareer ? 'Concentración' : 'Vestuario y Mercado', Icon: FmLockerIcon, iconClass: 'text-amber-300' }
            ].map((f) => {
              const active = newsFilter === f.id;
              const FilterIcon = f.Icon;
              return (
                <button
                  key={f.id}
                  type='button'
                  onClick={() => setNewsFilter(f.id)}
                  className={`px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-wider whitespace-nowrap border transition-all cursor-pointer shrink-0 inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-[#241c09] text-amber-200 border-amber-400/50 shadow-sm'
                      : 'bg-black/40 text-slate-300 border-white/10 hover:border-amber-400/40'
                  }`}
                >
                  <FilterIcon size={12} className={f.iconClass} />
                  <span>{f.label}</span>
                </button>
              );
            })}
          </div>

          {newsFilter === 'OTRAS_LIGAS' && otherLeagueEvents.length > 0 && (
            <div className='flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2 mb-1.5 shrink-0'>
              {([
                { id: 'ALL', label: 'Todo' },
                { id: 'leader', label: 'Líderes' },
                { id: 'upset', label: 'Sorpresas' },
                { id: 'clinch', label: 'Clasificados' }
              ] as const).map((chip) => (
                <button
                  key={chip.id}
                  type='button'
                  onClick={() => setOtherEventFilter(chip.id)}
                  className={`px-2 py-0.5 rounded-xs text-[8px] font-black uppercase tracking-wider border transition-colors cursor-pointer shrink-0 ${
                    otherEventFilter === chip.id
                      ? 'bg-[#08262e] text-cyan-200 border-cyan-400/50'
                      : 'bg-black/30 text-slate-400 border-white/10 hover:text-slate-200'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          )}

          <div className='grid grid-cols-1 md:grid-cols-2 gap-2.5 overflow-y-auto overscroll-y-contain touch-pan-y flex-1 min-h-0 pr-1 custom-scrollbar'>
            {newsFilter === 'OTRAS_LIGAS' ? (
              otherLeagueEvents.length === 0 ? (
                <div className='md:col-span-2 text-center py-8'>
                  <FmGlobeIcon size={26} className='text-slate-500 mx-auto mb-2' />
                  <p className='text-[11px] font-bold text-slate-400 uppercase italic'>
                    Aún no hay eventos clave en otras ligas. ¡Avanza la próxima semana para ver el resumen!
                  </p>
                </div>
              ) : filteredOtherEvents.length === 0 ? (
                <div className='md:col-span-2 text-center py-8'>
                  <FmGlobeIcon size={26} className='text-slate-500 mx-auto mb-2' />
                  <p className='text-[11px] font-bold text-slate-400 uppercase italic'>
                    No hay eventos en esta categoría durante la última jornada.
                  </p>
                </div>
              ) : (
                filteredOtherEvents.map((ev) => {
                  const badgeStyle =
                    ev.badge === 'Campeón' || ev.badge === 'Campeón Mat.'
                      ? 'bg-amber-500/25 text-amber-200 border-amber-400/45'
                      : ev.badge === 'Champions'
                        ? 'bg-blue-500/25 text-blue-200 border-blue-400/45'
                        : ev.badge === 'Descenso' || ev.badge === 'Líder Cae'
                          ? 'bg-rose-500/25 text-rose-200 border-rose-400/45'
                          : ev.badge === 'Nuevo Líder'
                            ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/45'
                            : ev.badge === 'Sorpresa'
                              ? 'bg-purple-500/25 text-purple-200 border-purple-400/45'
                              : 'bg-emerald-500/25 text-emerald-200 border-emerald-400/45';
                  return (
                    <div
                      key={ev.id}
                      className='bg-[#04140a]/48 rounded-sm p-2.5 border transition-colors flex flex-col justify-between gap-1.5'
                      style={{ borderColor: ev.team?.color1 || '#22d3ee', borderWidth: '1px', borderLeftWidth: '4px' }}
                    >
                      <div>
                        <div className='flex items-start justify-between gap-2 mb-1'>
                          <div className='flex items-center gap-1.5 flex-wrap'>
                            <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs border bg-cyan-500/20 text-cyan-200 border-cyan-400/40'>
                              {ev.tag} · {ev.leagueName}
                            </span>
                            <span className={`text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs border ${badgeStyle}`}>
                              {ev.badge}
                            </span>
                          </div>
                          <span className='text-[8px] font-black text-slate-400 tabular-nums shrink-0'>
                            J.{ev.matchday}
                          </span>
                        </div>
                        <h3 className='text-[11px] font-black italic text-white leading-snug mb-1'>
                          {ev.headline}
                        </h3>
                        <p className='text-[10px] font-semibold text-slate-300 leading-snug'>
                          {ev.detail}
                        </p>
                      </div>
                      {ev.team && (
                        <div className='flex items-center gap-1.5 pt-1 border-t border-white/10'>
                          <Shield
                            color1={ev.team.color1}
                            color2={ev.team.color2}
                            initial={ev.team.name}
                            size='xs'
                            isFlag={ev.team.isFlag}
                          />
                          <span className='text-[8.5px] font-black text-slate-300 uppercase tracking-wider leading-tight break-words'>
                            {ev.team.name}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })
              )
            ) : filteredNews.length === 0 ? (
              <div className='md:col-span-2 text-center py-8'>
                <FmPressIcon size={26} className='text-slate-500 mx-auto mb-2' />
                <p className='text-[11px] font-bold text-slate-400 uppercase italic'>
                  No hay noticias en esta sección todavía. ¡Simula o juega la próxima jornada!
                </p>
              </div>
            ) : (
              filteredNews.map((item) => {
                const badgeClass =
                  item.section === 'PRIMICIA' ? 'bg-rose-500/25 text-rose-200 border-rose-500/45' :
                  item.section === 'PREVIA' ? 'bg-cyan-500/25 text-cyan-200 border-cyan-500/45' :
                  item.section === 'LO QUE PASÓ' ? 'bg-emerald-500/25 text-emerald-200 border-emerald-500/45' :
                  item.section === 'EUROPA' ? 'bg-blue-500/25 text-blue-200 border-blue-500/45' :
                  item.section === 'MERCADO' ? 'bg-purple-500/25 text-purple-200 border-purple-500/45' :
                  'bg-amber-500/25 text-amber-200 border-amber-500/45';
                return (
                  <div
                    key={item.id}
                    className='bg-[#04140a]/48 rounded-sm p-2.5 border transition-colors flex flex-col justify-between gap-1.5'
                    style={{ borderColor: item.team?.color1 || '#f59e0b', borderWidth: '1px', borderLeftWidth: '4px' }}
                  >
                    <div>
                      <div className='flex items-start justify-between gap-2 mb-1'>
                        <div className='flex items-center gap-1.5 flex-wrap'>
                          <span className={`text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs border ${badgeClass}`}>
                            {item.section}
                          </span>
                          <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-slate-800 text-slate-200 border border-white/10'>
                            {item.tag}
                          </span>
                        </div>
                        <div className='shrink-0'>
                          <NewsIcon type={item.type} />
                        </div>
                      </div>
                      <h3 className='text-[11px] font-black italic text-white leading-snug mb-1'>
                        {item.title}
                      </h3>
                      <p className='text-[10px] font-semibold text-slate-300 leading-snug'>
                        {item.desc}
                      </p>
                    </div>

                    {item.dialogues && item.dialogues.length > 0 && (
                      <div className='space-y-1 pt-1 border-t border-white/10'>
                        {item.dialogues.map((d, dIdx) => (
                          <div key={dIdx} className='bg-[#041109]/85 rounded-xs px-2 py-1 border-l-2 border-amber-400/70'>
                            <p className='text-[8px] font-black uppercase text-amber-300 flex items-center flex-wrap gap-1'>
                              <MessageCircle size={10} className='shrink-0' />
                              <span className='leading-tight break-words'>{d.speaker}</span>
                              <span className='text-slate-400 font-bold'>· {d.role}</span>
                            </p>
                            <p className='text-[9px] italic font-semibold text-slate-100 leading-snug mt-0.5'>
                              {d.quote}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {item.team && (
                      <div className='flex items-center gap-1.5 pt-0.5'>
                        <div className='w-2.5 h-2.5 rounded-xs shrink-0' style={{ background: `linear-gradient(135deg, ${item.team.color1 || '#38bdf8'}, ${item.team.color2 || '#0284c7'})` }} />
                        <span className='text-[8.5px] font-black text-slate-400 uppercase tracking-wider leading-tight break-words'>{item.team.name}</span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <button
            type='button'
            onClick={onClose}
            className='w-full mt-2.5 shortland:hidden shrink-0 bg-slate-800/90 hover:bg-slate-700 border border-white/15 text-slate-100 py-2.5 rounded-sm text-[10px] font-black uppercase italic tracking-widest active:scale-95 transition-all cursor-pointer'
          >
            Cerrar Prensa
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

