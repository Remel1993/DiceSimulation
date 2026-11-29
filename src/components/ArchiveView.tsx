// Salón de la Fama / Archive View (offline-ready)
import React, { useState, useMemo } from 'react';
import { ChevronLeft, Trophy, History, ArrowRight, BarChart3, Swords } from 'lucide-react';
import { Shield } from '@/components/ui/GameUI';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { ChampionsHistoryModal } from '@/components/ChampionsHistoryModal';
import { resolveTeamVisuals, sanitizeArchive } from '@/lib/palmaresHelper';
import { useBackHandler } from '@/lib/backNavigation';

export const ArchiveView = ({ setView, archive = [], selectedArchiveEntry, setSelectedArchiveEntry, comps = {}, embedded = false }: {
  setView: (v: string) => void;
  archive?: any[];
  selectedArchiveEntry: any;
  setSelectedArchiveEntry: (e: any) => void;
  comps?: Record<string, any>;
  embedded?: boolean;
}) => {
  const [palmaresModal, setPalmaresModal] = useState<null | { title: string; compId: string; div: number }>(null);
  const [archiveLeagueDiv, setArchiveLeagueDiv] = useState<1 | 2>(1);

  useBackHandler(!!palmaresModal, () => setPalmaresModal(null));

  // Asegurar que en el historial scroleable solo aparezca la última edición registrada de cada competición
  const latestArchive = useMemo(() => sanitizeArchive(archive), [archive]);

  const nationalLeagues = [
    { id: 'L1', name: 'España', fullName: 'Liga Española', flag: '🇪🇸' },
    { id: 'L2', name: 'Italia', fullName: 'Liga Italiana', flag: '🇮🇹' },
    { id: 'L3', name: 'Inglaterra', fullName: 'Liga Inglesa', flag: '🇬🇧' },
    { id: 'L4', name: 'Alemania', fullName: 'Liga Alemana', flag: '🇩🇪' },
    { id: 'L5', name: 'Países Bajos', fullName: 'Liga Holandesa', flag: '🇳🇱' },
    { id: 'L6', name: 'Francia', fullName: 'Liga Francesa', flag: '🇫🇷' },
    { id: 'L7', name: 'Miscelánea', fullName: 'Liga Miscelánea', flag: '🇵🇹' },
    { id: 'L8', name: 'Miscelánea B', fullName: 'Liga Miscelánea B', flag: '🌍' }
  ];

  return (
  <div className={embedded ? 'flex flex-col gap-2.5' : 'flex-grow flex flex-col px-3 py-3'}>

    {!embedded && (
      <header className='flex items-center justify-between gap-3 mb-3 fm-panel rounded-xl px-3 py-2'>
        <div className='flex items-center gap-2.5'>
          <button data-sfx='back' onClick={() => selectedArchiveEntry ? setSelectedArchiveEntry(null) : setView('hub')} className='p-1.5 bg-[#082012]/85 hover:bg-[#0e311d] rounded-lg text-slate-200 hover:text-amber-200 active:scale-95 transition-all border border-emerald-400/25'>
            <ChevronLeft size={16} />
          </button>
          <div>
            <h2 className='text-sm sm:text-base font-black uppercase italic text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-sky-300 leading-none'>
              Salón de la Fama
            </h2>
            <p className='text-[9.5px] font-bold text-slate-400 uppercase tracking-wider mt-0.5'>
              Palmarés Histórico y Últimos Campeones
            </p>
          </div>
        </div>
      </header>
    )}
    {embedded && selectedArchiveEntry && (
      <div className='flex items-center justify-between'>
        <button data-sfx='back' onClick={() => setSelectedArchiveEntry(null)} className='px-2.5 py-1 bg-slate-800/80 hover:bg-slate-700 rounded-lg text-slate-200 hover:text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1 border border-white/10 active:scale-95 transition-all'>
          <ChevronLeft size={14} /> Volver al listado
        </button>
      </div>
    )}

    <div className='flex-grow'>
      {!selectedArchiveEntry ? (
        <div className='grid grid-cols-1 md:grid-cols-12 gap-3 items-start'>
          {/* COLUMNA IZQUIERDA: PALMARES Y ESTRELLAS POR COMPETICIÓN */}
          <div className='md:col-span-6 fm-panel backdrop-blur-xl rounded-2xl p-3'>
            <div className='flex items-center justify-between mb-2.5'>
              <div className='flex items-center gap-1.5'>
                <Trophy size={14} className='text-amber-300' />
                <h3 className='text-[11px] font-black text-sky-200 uppercase tracking-wider italic'>Palmarés y Estrellas</h3>
              </div>
              <div className='flex bg-[#041109]/90 rounded-lg p-0.5 border border-emerald-400/25'>
                <button
                  onClick={() => setArchiveLeagueDiv(1)}
                  className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider transition-all ${archiveLeagueDiv === 1 ? 'cn-primary-cta shadow-sm' : 'text-slate-300 hover:text-white'}`}
                >
                  1ª Div
                </button>
                <button
                  onClick={() => setArchiveLeagueDiv(2)}
                  className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider transition-all ${archiveLeagueDiv === 2 ? 'bg-gradient-to-b from-cyan-400 to-blue-500 text-[#041109] font-black shadow-sm' : 'text-slate-300 hover:text-white'}`}
                >
                  2ª Div
                </button>
              </div>
            </div>

            {/* Torneos Internacionales (Champions, Europa League, Mundial) */}
            <div className='grid grid-cols-3 gap-1.5 mb-2.5'>
              <button onClick={() => setPalmaresModal({ title: 'Palmarés Champions League', compId: 'C1', div: 1 })} className='flex items-center gap-1.5 rounded-xl border border-blue-400/30 bg-gradient-to-r from-blue-500/20 to-indigo-500/10 px-2 py-2 text-left active:scale-95 transition-all hover:border-blue-400/60'>
                <div className='w-6 h-6 rounded-md bg-white border border-slate-200/90 shadow-sm flex items-center justify-center p-0.5 shrink-0'>
                  <CompetitionLogo compId="C1" size={16} showBackground={false} />
                </div>
                <span className='text-[9.5px] font-black uppercase italic text-blue-200 truncate'>Champions</span>
              </button>
              
              <button onClick={() => setPalmaresModal({ title: 'Palmarés UEFA Europa League', compId: 'C3', div: 1 })} className='flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-gradient-to-r from-amber-500/20 to-orange-500/15 px-2 py-2 text-left active:scale-95 transition-all hover:border-amber-400/70'>
                <div className='w-6 h-6 rounded-md bg-white border border-slate-200/90 shadow-sm flex items-center justify-center p-0.5 shrink-0'>
                  <CompetitionLogo compId="C3" size={16} showBackground={false} />
                </div>
                <span className='text-[9.5px] font-black uppercase italic text-amber-300 truncate'>Europa</span>
              </button>

              <button onClick={() => setPalmaresModal({ title: 'Palmarés Copa del Mundo', compId: 'C2', div: 1 })} className='flex items-center gap-1.5 rounded-xl border border-sky-400/30 bg-gradient-to-r from-sky-500/20 to-blue-500/10 px-2 py-2 text-left active:scale-95 transition-all hover:border-sky-400/60'>
                <div className='w-6 h-6 rounded-md bg-white border border-slate-200/90 shadow-sm flex items-center justify-center p-0.5 shrink-0'>
                  <CompetitionLogo compId="C2" size={18} showBackground={false} />
                </div>
                <span className='text-[9.5px] font-black uppercase italic text-sky-200 truncate'>Mundial</span>
              </button>
            </div>

            {/* Ligas Nacionales */}
            <div className='grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 lg:grid-cols-4 gap-1.5'>
              {nationalLeagues.map(l => (
                <button
                  key={l.id}
                  onClick={() => setPalmaresModal({ title: `Palmarés ${l.fullName} (${archiveLeagueDiv}ª Div)`, compId: l.id, div: archiveLeagueDiv })}
                  className='flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-950/60 hover:bg-amber-500/10 hover:border-amber-400/30 px-2 py-1.5 text-left active:scale-95 transition-all'
                >
                  <div className='w-6 h-6 rounded-md bg-white border border-slate-200/90 shadow-sm flex items-center justify-center p-0.5 shrink-0'>
                    <CompetitionLogo compId={l.id} size={18} showBackground={false} />
                  </div>
                  <div className='min-w-0 flex-grow'>
                    <p className='text-[10px] font-black uppercase italic truncate text-slate-200'>{l.name}</p>
                    <p className='text-[8.5px] font-bold text-amber-400/85 uppercase tracking-wider'>{archiveLeagueDiv}ª Div</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* COLUMNA DERECHA: ÚLTIMA EDICIÓN */}
          <div className='md:col-span-6 fm-panel rounded-2xl p-3 space-y-2'>
            <p className="text-[10px] text-slate-300 font-black uppercase italic tracking-wider">Última Edición de Cada Campeonato</p>
            {latestArchive.length === 0 ? (
              <div className='text-center py-8 bg-slate-900/30 rounded-xl border border-white/10'>
                <History size={28} className='mx-auto mb-2 text-slate-400' />
                <p className='text-[11px] font-black uppercase italic text-slate-300'>No hay registros guardados</p>
                <p className='text-[10px] font-medium text-slate-400 mt-1 px-4'>Los campeones de ligas, Champions, Europa League y Mundial aparecerán aquí automáticamente.</p>
              </div>
            ) : (
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[68vh] overflow-y-auto custom-scrollbar pr-0.5'>
                {latestArchive.map((entry, idx) => {
                  const winnerVis = resolveTeamVisuals(entry.winner?.name, entry.winner);
                  return (
                    <button
                      key={entry.id ? `arch-entry-${entry.id}-${idx}` : `arch-entry-${entry.compId || 'c'}-${entry.div || 1}-${idx}`}
                      onClick={() => setSelectedArchiveEntry(entry)}
                      className='w-full p-2.5 bg-slate-900/50 rounded-xl border border-white/10 flex items-center gap-2.5 hover:bg-slate-800/60 active:scale-95 transition-all text-left group'
                    >
                      <div className='w-9 h-9 rounded-lg bg-white border border-slate-200/90 shadow-sm flex items-center justify-center p-1 shrink-0'>
                        <CompetitionLogo compId={entry.compId || 'C1'} size={22} showBackground={false} />
                      </div>
                      <div className='flex-grow min-w-0'>
                        <div className='flex items-center gap-1.5'>
                          <h3 className='text-[11px] font-black uppercase italic truncate text-white'>{entry.name} {entry.div === 2 ? '(2ª)' : ''}</h3>
                          {entry.season && (
                            <span className='text-[8.5px] font-black uppercase text-amber-400 bg-amber-500/15 border border-amber-500/30 px-1 py-0.2 rounded shrink-0'>
                              T.{entry.season}
                            </span>
                          )}
                        </div>
                        <div className='text-[9.5px] text-amber-300 font-bold mt-0.5 flex items-center gap-1 min-w-0'>
                          <Shield color1={winnerVis.color1} color2={winnerVis.color2} initial={winnerVis.name} size='xs' isFlag={winnerVis.isFlag} />
                          <span className='truncate font-black'>🏆 {winnerVis.name || 'Desconocido'}</span>
                        </div>
                      </div>
                      <ArrowRight size={13} className='text-slate-400 shrink-0 group-hover:text-yellow-400 transition-colors' />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className='fm-panel backdrop-blur-md rounded-2xl border border-yellow-500/40 p-4 relative overflow-hidden shadow-2xl'>
          <div className='grid grid-cols-1 md:grid-cols-12 gap-4 items-center relative z-10'>
            <div className='md:col-span-5 text-center bg-black/30 rounded-2xl p-4 border border-white/10'>
              <div className='w-12 h-12 rounded-xl bg-white border border-slate-200/90 shadow-lg mx-auto mb-2 flex items-center justify-center p-1.5'>
                <CompetitionLogo compId={selectedArchiveEntry.compId || 'C1'} size={34} showBackground={false} />
              </div>
              <h3 className='text-base font-black italic uppercase text-white'>{selectedArchiveEntry.name} {selectedArchiveEntry.div === 2 ? '(2ª Div)' : ''}</h3>
              <p className='text-[9.5px] font-bold text-slate-300 uppercase tracking-wider mb-3'>{selectedArchiveEntry.date} {selectedArchiveEntry.season ? `• Temporada ${selectedArchiveEntry.season}` : ''}</p>
              {(() => {
                const winVis = resolveTeamVisuals(selectedArchiveEntry.winner?.name, selectedArchiveEntry.winner);
                return (
                  <div className='flex flex-col items-center justify-center gap-2 pt-2 border-t border-white/10'>
                    <span className='text-[9px] font-black uppercase text-yellow-400 tracking-widest'>Campeón del Torneo</span>
                    <Shield color1={winVis.color1} color2={winVis.color2} initial={winVis.name} size='md' isFlag={winVis.isFlag} />
                    <span className='text-sm font-black uppercase italic text-yellow-300'>{winVis.name}</span>
                  </div>
                );
              })()}
            </div>

            <div className='md:col-span-7 space-y-3'>
              {selectedArchiveEntry.type === 'league' && selectedArchiveEntry.teams && (
                <div className="bg-slate-800/35 rounded-xl p-3 border border-white/10 text-left">
                  <h4 className='text-[10px] font-black uppercase text-slate-200 mb-2 flex items-center gap-1.5'><BarChart3 size={13}/> Top 4 Clasificación</h4>
                  <div className="space-y-1.5">
                    {[...selectedArchiveEntry.teams].sort((a,b)=>b.pts-a.pts || (b.gf-b.ga)-(a.gf-a.ga)).slice(0, 4).map((t, i) => (
                      <div key={`arch-top-${t.id || t.name || i}-${i}`} className={`flex items-center justify-between text-[10.5px] p-2 rounded-lg ${i===0 ? 'bg-yellow-500/20 text-yellow-100 font-black' : 'bg-black/25 text-slate-200 font-bold'}`}>
                          <div className="flex items-center gap-2">
                              <span className="w-4 text-slate-400">{i+1}</span>
                              <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' isFlag={t.isFlag}/>
                              <span className="uppercase italic">{t.name}</span>
                          </div>
                          <span className="text-emerald-400">{t.pts} pts</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedArchiveEntry.type !== 'league' && selectedArchiveEntry.bracket?.Final && (
                 <div className="bg-slate-800/35 rounded-xl p-3 border border-white/10">
                   <h4 className='text-[10px] font-black uppercase text-slate-200 mb-2 flex items-center gap-1.5'><Swords size={13}/> La Gran Final</h4>
                   {(() => {
                     const finalMatch = Array.isArray(selectedArchiveEntry.bracket.Final) ? selectedArchiveEntry.bracket.Final[0] : selectedArchiveEntry.bracket.Final;
                     if (!finalMatch) return null;
                     const home = selectedArchiveEntry.teams?.find((t: any) => t.id === finalMatch.hId);
                     const away = selectedArchiveEntry.teams?.find((t: any) => t.id === finalMatch.aId);
                     return (
                       <div className="flex items-center justify-between bg-black/35 p-3 rounded-xl border border-white/10">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                             <Shield color1={home?.color1} color2={home?.color2} initial={home?.name} size='xs' isFlag={home?.isFlag}/>
                             <span className="text-[10.5px] font-bold uppercase truncate">{home?.name || 'Local'}</span>
                          </div>
                          <div className="flex flex-col items-center px-3">
                             <span className="bg-slate-900/70 px-3 py-1 rounded text-xs font-black tabular-nums">{finalMatch.sh ?? '-'} - {finalMatch.sa ?? '-'}</span>
                             {finalMatch.penH !== null && finalMatch.penH !== undefined && (
                               <span className="text-[8.5px] text-amber-300 font-bold mt-1">(pen {finalMatch.penH}-{finalMatch.penA})</span>
                             )}
                          </div>
                          <div className="flex items-center gap-2 min-w-0 flex-1 justify-end">
                             <span className="text-[10.5px] font-bold uppercase truncate text-right">{away?.name || 'Visitante'}</span>
                             <Shield color1={away?.color1} color2={away?.color2} initial={away?.name} size='xs' isFlag={away?.isFlag}/>
                          </div>
                       </div>
                     );
                   })()}
                 </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>

    {palmaresModal && (
      <ChampionsHistoryModal 
        compId={palmaresModal.compId} 
        div={palmaresModal.div} 
        title={palmaresModal.title} 
        championsHistory={comps?.[palmaresModal.compId]?.[palmaresModal.div === 2 ? 'championsHistory2' : 'championsHistory'] || []} 
        archive={archive}
        comps={comps}
        showTopWinners={true} 
        onClose={() => setPalmaresModal(null)} 
      />
    )}
  </div>
  );
};


