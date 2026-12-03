// Salón de la Fama / Archive View (offline-ready)
import React, { useState, useMemo } from 'react';
import { ChevronLeft, Trophy, History, ArrowRight, BarChart3, Swords } from 'lucide-react';
import { Shield } from '@/components/ui/GameUI';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { ChampionsHistoryModal } from '@/components/ChampionsHistoryModal';
import { resolveTeamVisuals, sanitizeArchive } from '@/lib/palmaresHelper';
import { sortStandings } from '@/lib/leagueEngine';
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
  const [archiveLeagueDiv, setArchiveLeagueDiv] = useState<1 | 2 | 3>(1);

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
  <div className={embedded ? 'flex flex-col gap-2' : 'flex-grow flex flex-col px-2.5 py-2.5'}>

    {!embedded && (
      <header className='flex items-center justify-between gap-2.5 mb-2.5 fm-panel rounded-md px-2.5 py-2'>
        <div className='flex items-center gap-2'>
          <button data-sfx='back' onClick={() => selectedArchiveEntry ? setSelectedArchiveEntry(null) : setView('hub')} className='p-1.5 bg-[#082012]/85 hover:bg-[#0e311d] rounded-sm text-slate-200 hover:text-amber-200 active:scale-95 transition-all border border-emerald-400/25 cursor-pointer'>
            <ChevronLeft size={15} />
          </button>
          <div>
            <h2 className='text-xs sm:text-sm font-black uppercase italic text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-sky-300 leading-none'>
              Salón de la Fama
            </h2>
            <p className='text-[8.5px] font-bold text-slate-400 uppercase tracking-wider mt-0.5'>
              Palmarés y Campeones
            </p>
          </div>
        </div>
      </header>
    )}
    {embedded && selectedArchiveEntry && (
      <div className='flex items-center justify-between'>
        <button data-sfx='back' onClick={() => setSelectedArchiveEntry(null)} className='px-2.5 py-1 bg-[#082012]/90 hover:bg-slate-800 rounded-sm text-amber-200 hover:text-white text-[9.5px] font-black uppercase tracking-wider flex items-center gap-1 border border-amber-400/30 active:scale-95 transition-all cursor-pointer'>
          <ChevronLeft size={13} /> Volver al listado
        </button>
      </div>
    )}

    <div className='flex-grow'>
      {!selectedArchiveEntry ? (
        <div className='grid grid-cols-1 land:grid-cols-12 md:grid-cols-12 gap-2.5 items-start'>
          {/* COLUMNA IZQUIERDA: PALMARES Y ESTRELLAS POR COMPETICIÓN */}
          <div className='land:col-span-6 md:col-span-6 fm-panel rounded-md p-2.5 shortland:p-2'>
            <div className='flex items-center justify-between mb-2'>
              <div className='flex items-center gap-1.5'>
                <Trophy size={13} className='text-amber-300' />
                <h3 className='text-[10.5px] font-black text-sky-200 uppercase tracking-wider italic'>Palmarés y Estrellas</h3>
              </div>
              <div className='flex bg-[#041109]/90 rounded-sm p-0.5 border border-emerald-400/25'>
                <button
                  onClick={() => setArchiveLeagueDiv(1)}
                  className={`px-2 py-0.5 rounded-xs text-[8.5px] font-black uppercase tracking-wider transition-all cursor-pointer ${archiveLeagueDiv === 1 ? 'bg-[#0c321c] text-white border border-emerald-400/50 shadow-sm' : 'text-slate-300 hover:text-white border border-transparent'}`}
                >
                  1ª Div
                </button>
                <button
                  onClick={() => setArchiveLeagueDiv(2)}
                  className={`px-2 py-0.5 rounded-xs text-[8.5px] font-black uppercase tracking-wider transition-all cursor-pointer ${archiveLeagueDiv === 2 ? 'bg-[#08262e] text-cyan-200 border border-cyan-400/50 font-black shadow-sm' : 'text-slate-300 hover:text-white border border-transparent'}`}
                >
                  2ª Div
                </button>
                <button
                  onClick={() => setArchiveLeagueDiv(3)}
                  className={`px-2 py-0.5 rounded-xs text-[8.5px] font-black uppercase tracking-wider transition-all cursor-pointer ${archiveLeagueDiv === 3 ? 'bg-[#211a08] text-amber-200 border border-amber-400/50 font-black shadow-sm' : 'text-slate-300 hover:text-white border border-transparent'}`}
                >
                  3ª Div
                </button>
              </div>
            </div>

            {/* Torneos Internacionales (Champions, Europa League, Mundial) */}
            <div className='grid grid-cols-3 gap-1.5 mb-2'>
              <button onClick={() => setPalmaresModal({ title: 'Palmarés Champions League', compId: 'C1', div: 1 })} className='flex items-center gap-1.5 rounded-sm border border-blue-400/30 bg-gradient-to-r from-blue-500/20 to-indigo-500/10 px-2 py-1.5 text-left active:scale-95 transition-all hover:border-blue-400/60 cursor-pointer'>
                <div className='w-5 h-5 rounded-xs bg-white border border-slate-200/90 shadow-sm flex items-center justify-center p-0.5 shrink-0'>
                  <CompetitionLogo compId="C1" size={14} showBackground={false} />
                </div>
                <span className='text-[9px] font-black uppercase italic text-blue-200 leading-tight break-words'>Champions</span>
              </button>
              
              <button onClick={() => setPalmaresModal({ title: 'Palmarés UEFA Europa League', compId: 'C3', div: 1 })} className='flex items-center gap-1.5 rounded-sm border border-amber-400/40 bg-gradient-to-r from-amber-500/20 to-orange-500/15 px-2 py-1.5 text-left active:scale-95 transition-all hover:border-amber-400/70 cursor-pointer'>
                <div className='w-5 h-5 rounded-xs bg-white border border-slate-200/90 shadow-sm flex items-center justify-center p-0.5 shrink-0'>
                  <CompetitionLogo compId="C3" size={14} showBackground={false} />
                </div>
                <span className='text-[9px] font-black uppercase italic text-amber-300 leading-tight break-words'>Europa</span>
              </button>

              <button onClick={() => setPalmaresModal({ title: 'Palmarés Copa del Mundo', compId: 'C2', div: 1 })} className='flex items-center gap-1.5 rounded-sm border border-sky-400/30 bg-gradient-to-r from-sky-500/20 to-blue-500/10 px-2 py-1.5 text-left active:scale-95 transition-all hover:border-sky-400/60 cursor-pointer'>
                <div className='w-5 h-5 rounded-xs bg-white border border-slate-200/90 shadow-sm flex items-center justify-center p-0.5 shrink-0'>
                  <CompetitionLogo compId="C2" size={15} showBackground={false} />
                </div>
                <span className='text-[9px] font-black uppercase italic text-sky-200 leading-tight break-words'>Mundial</span>
              </button>
            </div>

            {/* Ligas Nacionales */}
            <div className='grid grid-cols-2 sm:grid-cols-4 land:grid-cols-2 lg:grid-cols-4 gap-1.5'>
              {nationalLeagues.map(l => (
                <button
                  key={l.id}
                  onClick={() => setPalmaresModal({ title: `Palmarés ${l.fullName} (${archiveLeagueDiv}ª Div)`, compId: l.id, div: archiveLeagueDiv })}
                  className='flex items-center gap-1.5 rounded-sm border border-white/10 bg-[#041109]/48 hover:bg-amber-500/15 hover:border-amber-400/35 px-2 py-1.5 text-left active:scale-95 transition-colors cursor-pointer'
                >
                  <div className='w-5 h-5 rounded-xs bg-white border border-slate-200/90 shadow-sm flex items-center justify-center p-0.5 shrink-0'>
                    <CompetitionLogo compId={l.id} size={15} showBackground={false} />
                  </div>
                  <div className='min-w-0 flex-grow'>
                    <p className='text-[9.5px] font-black uppercase italic leading-tight break-words text-slate-200'>{l.name}</p>
                    <p className='text-[8px] font-bold text-amber-400/85 uppercase tracking-wider'>{archiveLeagueDiv}ª Div</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* COLUMNA DERECHA: ÚLTIMA EDICIÓN */}
          <div className='land:col-span-6 md:col-span-6 fm-panel rounded-md p-2.5 shortland:p-2 space-y-2'>
            <p className="text-[10px] text-slate-300 font-black uppercase italic tracking-wider">Última Edición</p>
            {latestArchive.length === 0 ? (
              <div className='text-center py-5 bg-[#041109]/70 rounded-sm border border-white/10'>
                <History size={22} className='mx-auto mb-1.5 text-slate-400' />
                <p className='text-[10.5px] font-black uppercase italic text-slate-300'>Sin registros aún</p>
                <p className='text-[9.5px] font-medium text-slate-400 mt-1 px-3'>Los campeones aparecerán al cerrar cada torneo.</p>
              </div>
            ) : (
              <div className='grid grid-cols-1 sm:grid-cols-2 land:grid-cols-1 lg:grid-cols-2 gap-1.5 max-h-[62vh] overflow-y-auto custom-scrollbar pr-0.5'>
                {latestArchive.map((entry, idx) => {
                  const winnerVis = resolveTeamVisuals(entry.winner?.name, entry.winner);
                  return (
                    <button
                      key={entry.id ? `arch-entry-${entry.id}-${idx}` : `arch-entry-${entry.compId || 'c'}-${entry.div || 1}-${idx}`}
                      onClick={() => setSelectedArchiveEntry(entry)}
                      className='w-full p-2 bg-[#041109]/48 rounded-sm border border-white/10 flex items-center gap-2 hover:bg-[#0b2817]/65 active:scale-95 transition-colors text-left group cursor-pointer'
                    >
                      <div className='w-8 h-8 rounded-xs bg-white border border-slate-200/90 shadow-sm flex items-center justify-center p-1 shrink-0'>
                        <CompetitionLogo compId={entry.compId || 'C1'} size={20} showBackground={false} />
                      </div>
                      <div className='flex-grow min-w-0'>
                        <div className='flex items-center gap-1 flex-wrap'>
                          <h3 className='text-[10.5px] font-black uppercase italic leading-tight break-words text-white'>{entry.name} {entry.div === 3 ? '(3ª)' : entry.div === 2 ? '(2ª)' : ''}</h3>
                          {entry.season && (
                            <span className='text-[8px] font-black uppercase text-amber-400 bg-amber-500/15 border border-amber-500/30 px-1 rounded-xs shrink-0'>
                              T.{entry.season}
                            </span>
                          )}
                        </div>
                        <div className='text-[9px] text-amber-300 font-bold mt-0.5 flex items-center gap-1 min-w-0'>
                          <Shield color1={winnerVis.color1} color2={winnerVis.color2} initial={winnerVis.name} size='xs' isFlag={winnerVis.isFlag} />
                          <span className='leading-tight break-words font-black'>🏆 {winnerVis.name || 'Desconocido'}</span>
                        </div>
                      </div>
                      <ArrowRight size={12} className='text-slate-400 shrink-0 group-hover:text-yellow-400 transition-colors' />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className='fm-panel rounded-md border border-yellow-500/40 p-2.5 sm:p-3 shortland:p-2 relative overflow-hidden shadow-xl'>
          <div className='grid grid-cols-1 land:grid-cols-12 md:grid-cols-12 gap-3 items-center relative z-10'>
            <div className='land:col-span-5 md:col-span-5 text-center bg-[#041109]/52 rounded-sm p-2.5 sm:p-3 border border-white/10'>
              <div className='w-10 h-10 rounded-sm bg-white border border-slate-200/90 shadow-md mx-auto mb-1.5 flex items-center justify-center p-1'>
                <CompetitionLogo compId={selectedArchiveEntry.compId || 'C1'} size={28} showBackground={false} />
              </div>
              <h3 className='text-xs sm:text-sm font-black italic uppercase text-white'>{selectedArchiveEntry.name} {selectedArchiveEntry.div === 3 ? '(3ª Div)' : selectedArchiveEntry.div === 2 ? '(2ª Div)' : ''}</h3>
              <p className='text-[9px] font-bold text-slate-300 uppercase tracking-wider mb-2'>{selectedArchiveEntry.date} {selectedArchiveEntry.season ? `• Temporada ${selectedArchiveEntry.season}` : ''}</p>
              {(() => {
                const winVis = resolveTeamVisuals(selectedArchiveEntry.winner?.name, selectedArchiveEntry.winner);
                return (
                  <div className='flex flex-col items-center justify-center gap-1.5 pt-2 border-t border-white/10'>
                    <span className='text-[8.5px] font-black uppercase text-yellow-400 tracking-wider'>Campeón del Torneo</span>
                    <Shield color1={winVis.color1} color2={winVis.color2} initial={winVis.name} size='sm' isFlag={winVis.isFlag} />
                    <span className='text-xs font-black uppercase italic text-yellow-300'>{winVis.name}</span>
                  </div>
                );
              })()}
            </div>

            <div className='land:col-span-7 md:col-span-7 space-y-2'>
              {selectedArchiveEntry.type === 'league' && selectedArchiveEntry.teams && (
                <div className="bg-[#041109]/85 rounded-sm p-2.5 border border-white/10 text-left">
                  <h4 className='text-[9.5px] font-black uppercase text-slate-200 mb-1.5 flex items-center gap-1.5'><BarChart3 size={12}/> Top 4 Clasificación</h4>
                  <div className="space-y-1">
                    {sortStandings(selectedArchiveEntry.teams).slice(0, 4).map((t, i) => (
                      <div key={`arch-top-${t.id || t.name || i}-${i}`} className={`flex items-center justify-between text-[10px] px-2 py-1.5 rounded-xs ${i===0 ? 'bg-yellow-500/20 text-yellow-100 font-black' : 'bg-black/30 text-slate-200 font-bold'}`}>
                          <div className="flex items-center gap-2 min-w-0">
                              <span className="w-4 text-slate-400">{i+1}</span>
                              <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' isFlag={t.isFlag}/>
                              <span className="uppercase italic leading-tight break-words">{t.name}</span>
                          </div>
                          <span className="text-emerald-400 shrink-0 tabular-nums">{t.pts} pts</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedArchiveEntry.type !== 'league' && selectedArchiveEntry.bracket?.Final && (
                 <div className="bg-[#041109]/85 rounded-sm p-2.5 border border-white/10">
                   <h4 className='text-[9.5px] font-black uppercase text-slate-200 mb-1.5 flex items-center gap-1.5'><Swords size={12}/> La Gran Final</h4>
                   {(() => {
                     const finalMatch = Array.isArray(selectedArchiveEntry.bracket.Final) ? selectedArchiveEntry.bracket.Final[0] : selectedArchiveEntry.bracket.Final;
                     if (!finalMatch) return null;
                     const home = selectedArchiveEntry.teams?.find((t: any) => t.id === finalMatch.hId);
                     const away = selectedArchiveEntry.teams?.find((t: any) => t.id === finalMatch.aId);
                     return (
                       <div className="flex items-center justify-between gap-2 bg-black/40 p-2 rounded-sm border border-white/10">
                          <div className="flex items-center gap-1.5 min-w-0 flex-1">
                             <Shield color1={home?.color1} color2={home?.color2} initial={home?.name} size='xs' isFlag={home?.isFlag}/>
                             <span className="text-[10px] font-bold uppercase leading-tight break-words">{home?.name || 'Local'}</span>
                          </div>
                          <div className="flex flex-col items-center px-1.5 shrink-0">
                             <span className="bg-slate-900/80 px-2.5 py-0.5 rounded-xs text-[11px] font-black tabular-nums">{finalMatch.sh ?? '-'} - {finalMatch.sa ?? '-'}</span>
                             {finalMatch.penH !== null && finalMatch.penH !== undefined && (
                               <span className="text-[8px] text-amber-300 font-bold mt-0.5">(pen {finalMatch.penH}-{finalMatch.penA})</span>
                             )}
                          </div>
                          <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-end">
                             <span className="text-[10px] font-bold uppercase leading-tight break-words text-right">{away?.name || 'Visitante'}</span>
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
        championsHistory={comps?.[palmaresModal.compId]?.[palmaresModal.div === 3 ? 'championsHistory3' : palmaresModal.div === 2 ? 'championsHistory2' : 'championsHistory'] || []} 
        archive={archive}
        comps={comps}
        showTopWinners={true} 
        onClose={() => setPalmaresModal(null)} 
      />
    )}
  </div>
  );
};


