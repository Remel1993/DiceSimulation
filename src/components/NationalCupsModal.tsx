import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Check, X } from 'lucide-react';
import { Shield } from './ui/GameUI';
import { NationalCupsLogo } from './CompetitionLogo';
import { NATIONAL_CUP_MATCH_WEEKS } from '../lib/seasonCalendar';
import { NationalCupId, ncPhaseLabel } from '../lib/nationalCups';
import { resolveKnockoutMatchWinnerId } from '../lib/cupProgression';
import {
  getNationalCupsOverview,
  NationalCupActiveStage
} from '../lib/nationalCupsOverview';

interface NationalCupsModalProps {
  isOpen: boolean;
  onClose: () => void;
  comps: Record<string, any>;
  currentWeek: number;
  seasonNumber?: number;
  careerActive?: boolean;
  careerNcId?: string | null;
  careerTeamName?: string | null;
  careerTeamId?: number | null;
  onOpenCup?: (cupId: NationalCupId) => void;
}

const shortStageLabel = (stage: NationalCupActiveStage): string => {
  switch (stage) {
    case 'RondaPreliminar':
      return 'Prelim.';
    case 'PrimeraRonda':
      return '1ª Ronda';
    case 'Dieciseisavos':
      return '1/16';
    case 'Octavos':
      return 'Octavos';
    case 'Cuartos':
      return 'Cuartos';
    case 'Semis':
      return 'Semis';
    case 'Final':
      return 'Final';
  }
};

export const NationalCupsModal: React.FC<NationalCupsModalProps> = ({
  isOpen,
  onClose,
  comps,
  currentWeek,
  seasonNumber = 1,
  careerActive = false,
  careerNcId = null,
  careerTeamName = null,
  careerTeamId = null,
  onOpenCup
}) => {
  const overview = useMemo(
    () =>
      getNationalCupsOverview({
        comps,
        currentWeek,
        careerActive,
        careerNcId,
        careerTeamName,
        careerTeamId
      }),
    [comps, currentWeek, careerActive, careerNcId, careerTeamName, careerTeamId]
  );

  const defaultSelectedCupId: NationalCupId =
    (careerActive && careerNcId && overview.items.some((i) => i.id === careerNcId)
      ? (careerNcId as NationalCupId)
      : 'NC1');

  const [selectedCupId, setSelectedCupId] = useState<NationalCupId>(defaultSelectedCupId);
  const [selectedStage, setSelectedStage] = useState<NationalCupActiveStage>('PrimeraRonda');

  useEffect(() => {
    if (!isOpen) return;
    if (careerActive && careerNcId && overview.items.some((i) => i.id === careerNcId)) {
      setSelectedCupId(careerNcId as NationalCupId);
    }
  }, [isOpen, careerActive, careerNcId]);

  const selectedCup = useMemo(
    () => overview.items.find((i) => i.id === selectedCupId) || overview.items[0],
    [overview.items, selectedCupId]
  );

  useEffect(() => {
    if (!selectedCup) return;
    if (!selectedCup.isStarted) {
      setSelectedStage(selectedCup.stages[0] || 'PrimeraRonda');
      return;
    }
    if (selectedCup.isFinished || selectedCup.phase === 'Terminado') {
      setSelectedStage('Final');
      return;
    }
    const validStage = selectedCup.stages.find((s) => s === selectedCup.phase);
    if (validStage) {
      setSelectedStage(validStage);
    }
  }, [selectedCup?.id, selectedCup?.isStarted, selectedCup?.isFinished, selectedCup?.phase]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !selectedCup) return null;

  const rawStageMatches = selectedCup.comp?.bracket?.[selectedStage];
  const stageMatches: any[] = Array.isArray(rawStageMatches)
    ? rawStageMatches
    : rawStageMatches
      ? [rawStageMatches]
      : [];

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 shortland:p-1.5 bg-[#030c06]/60'
      onClick={onClose}
    >
      <div
        role='dialog'
        aria-modal='true'
        aria-label='Progreso de Copas Nacionales'
        onClick={(e) => e.stopPropagation()}
        className='bg-[#06180d]/88 sim-modal-shell sim-view-enter border border-teal-400/35 rounded-md w-full max-w-4xl max-h-[94dvh] shortland:max-h-[96dvh] flex flex-col shadow-[0_24px_64px_rgba(4,17,9,0.8)] overflow-hidden'
      >
        {/* HEADER */}
        <div className='p-3 sm:p-4 shortland:p-2 border-b border-teal-400/20 flex items-center justify-between gap-2 bg-[#0b2817]/75 shrink-0'>
          <div className='flex items-center gap-2.5 min-w-0'>
            <div className='w-8 h-8 shortland:w-7 shortland:h-7 rounded-sm bg-[#041412] border border-teal-400/40 p-0.5 flex items-center justify-center text-white shrink-0'>
              <NationalCupsLogo size={24} className='w-full h-full' />
            </div>
            <div className='min-w-0'>
              <div className='flex items-center gap-1.5 text-[8.5px] font-black uppercase tracking-wider flex-wrap'>
                <span className='text-teal-300'>Temp. {seasonNumber}</span>
                <span aria-hidden='true' className='text-slate-500'>·</span>
                <span className='text-slate-300 tabular-nums'>
                  {overview.finishedCount}/8 Finalizadas
                </span>
                <span aria-hidden='true' className='text-slate-500'>·</span>
                <span className='text-emerald-300 tabular-nums'>
                  Sem. {Math.min(42, Math.max(1, currentWeek))}/42
                </span>
              </div>
              <h2 className='text-sm sm:text-base font-black uppercase italic text-white leading-tight break-words'>
                Copas Nacionales
              </h2>
            </div>
          </div>

          <button
            type='button'
            onClick={onClose}
            aria-label='Cerrar ventana de copas'
            className='p-1.5 rounded-sm bg-white/5 hover:bg-white/15 border border-white/15 text-slate-200 hover:text-white transition-colors shrink-0 cursor-pointer'
          >
            <X size={16} />
          </button>
        </div>

        {/* BODY */}
        <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar p-2.5 sm:p-3.5 space-y-3'>
          {/* 8 CUPS SELECTOR GRID */}
          <div className='grid grid-cols-2 sm:grid-cols-4 gap-1.5'>
            {overview.items.map((cup) => {
              const isSelected = cup.id === selectedCup.id;
              return (
                <button
                  key={cup.id}
                  type='button'
                  onClick={() => setSelectedCupId(cup.id)}
                  className={`p-2 rounded-md border text-left transition-all active:scale-[0.98] cursor-pointer flex flex-col gap-1.5 ${
                    isSelected
                      ? 'bg-[#093228]/90 border-teal-400/70 shadow-[0_0_16px_rgba(20,184,166,0.2)]'
                      : 'bg-[#04140b]/65 hover:bg-[#082417]/80 border-white/10 hover:border-teal-400/35'
                  }`}
                >
                  <div className='flex items-center justify-between gap-1'>
                    <span className='text-[8px] font-black uppercase tracking-wider text-teal-300 whitespace-nowrap'>
                      {cup.config.tag}
                    </span>
                    <div className='flex items-center gap-1 shrink-0'>
                      {cup.isUserCup && (
                        <span className='px-1 py-0.2 rounded-xs bg-amber-500/20 border border-amber-400/45 text-amber-200 text-[7px] font-black uppercase whitespace-nowrap'>
                          Tu Club
                        </span>
                      )}
                      {cup.isFinished ? (
                        <span className='px-1 py-0.2 rounded-xs bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[7px] font-black uppercase whitespace-nowrap flex items-center gap-0.5'>
                          <Check size={8} /> Fin
                        </span>
                      ) : cup.isDateActiveForCup ? (
                        <span className='px-1 py-0.2 rounded-xs bg-rose-500/25 border border-rose-400/45 text-rose-200 text-[7px] font-black uppercase whitespace-nowrap'>
                          Hoy
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className='min-w-0'>
                    <p className='text-[10.5px] font-black uppercase italic text-white leading-tight break-words'>
                      {cup.config.shortName}
                    </p>
                    <p className='text-[8.5px] font-bold text-[#c6d0ca] leading-tight break-words mt-0.5'>
                      {cup.isFinished && cup.champion
                        ? `Campeón: ${cup.champion.name}`
                        : cup.phaseLabel}
                    </p>
                  </div>

                  {/* STAGE PROGRESS BAR */}
                  <div className='flex items-center gap-0.5 pt-0.5'>
                    {cup.stages.map((stageKey, sIdx) => {
                      const isDone = sIdx < cup.completedRounds;
                      const isCurrent =
                        !cup.isFinished &&
                        cup.isStarted &&
                        cup.phase === stageKey;
                      const stageWk = cup.matchWeeks[sIdx] ?? NATIONAL_CUP_MATCH_WEEKS[sIdx] ?? 38;
                      return (
                        <span
                          key={stageKey}
                          title={`${shortStageLabel(stageKey)} · Sem. ${stageWk}`}
                          className={`h-1.5 flex-1 rounded-xs transition-colors ${
                            isDone
                              ? 'bg-emerald-400'
                              : isCurrent
                                ? 'bg-amber-400'
                                : 'bg-white/10'
                          }`}
                        />
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>

          {/* SELECTED CUP PROGRESS & BRACKET */}
          <div className='bg-[#04140b]/75 border border-teal-400/25 rounded-md p-2.5 sm:p-3 space-y-2.5'>
            <div className='flex items-center justify-between gap-2 flex-wrap'>
              <div className='min-w-0'>
                <div className='flex items-center gap-1.5 text-[8.5px] font-black uppercase tracking-wider text-teal-300 flex-wrap'>
                  <span>{selectedCup.config.country}</span>
                  <span aria-hidden='true' className='text-slate-500'>·</span>
                  <span className='text-slate-300'>{selectedCup.leagueName}</span>
                  {selectedCup.teamsCount > 0 && (
                    <>
                      <span aria-hidden='true' className='text-slate-500'>·</span>
                      <span className='text-emerald-300 tabular-nums'>
                        {selectedCup.teamsCount} clubes
                      </span>
                    </>
                  )}
                </div>
                <h3 className='text-sm sm:text-base font-black uppercase italic text-white leading-tight'>
                  {selectedCup.config.name}
                </h3>
              </div>

              <div className='flex items-center gap-1.5 shrink-0'>
                <span
                  className={`px-2 py-0.5 rounded-sm border text-[8.5px] font-black uppercase whitespace-nowrap tabular-nums ${
                    selectedCup.isFinished
                      ? 'bg-amber-500/20 border-amber-400/45 text-amber-200'
                      : selectedCup.isDateActiveForCup
                        ? 'bg-rose-500/20 border-rose-400/45 text-rose-200'
                        : 'bg-teal-500/15 border-teal-400/35 text-teal-200'
                  }`}
                >
                  {selectedCup.phaseLabel} · {selectedCup.completedRounds}/{selectedCup.totalRounds}
                </span>
                {onOpenCup && (
                  <button
                    type='button'
                    onClick={() => onOpenCup(selectedCup.id)}
                    className='px-2.5 py-1 rounded-sm bg-teal-950/80 hover:bg-teal-900/90 border border-teal-400/45 text-teal-100 text-[8.5px] font-black uppercase tracking-wider flex items-center gap-1 active:scale-95 transition-all cursor-pointer whitespace-nowrap'
                  >
                    <span>Ver Torneo</span>
                    <ArrowUpRight size={12} />
                  </button>
                )}
              </div>
            </div>

            {/* CHAMPION BANNER */}
            {selectedCup.isFinished && selectedCup.champion && (
              <div className='p-2.5 rounded-md bg-gradient-to-r from-amber-500/20 via-teal-500/15 to-amber-500/20 border border-amber-400/45 flex items-center justify-between gap-2 flex-wrap'>
                <div className='flex items-center gap-2 min-w-0'>
                  <Shield
                    color1={selectedCup.champion.color1}
                    color2={selectedCup.champion.color2}
                    initial={selectedCup.champion.name}
                    size='sm'
                  />
                  <div className='min-w-0'>
                    <p className='text-[8px] font-black uppercase tracking-wider text-amber-300'>
                      Campeón Vigente
                    </p>
                    <p className='text-xs sm:text-sm font-black uppercase italic text-white break-words leading-tight'>
                      {selectedCup.champion.name}
                    </p>
                  </div>
                </div>
                {selectedCup.runnerUp && (
                  <div className='text-right shrink-0'>
                    <p className='text-[7.5px] font-bold uppercase text-slate-400'>
                      Subcampeón
                    </p>
                    <p className='text-[10px] font-black uppercase text-slate-200'>
                      {selectedCup.runnerUp.name}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* CAREER CLUB STATUS IN THIS CUP */}
            {selectedCup.userStatus && !selectedCup.userStatus.notQualified && (
              <div className='p-2 rounded-sm bg-teal-950/45 border border-amber-400/35 flex items-center justify-between gap-2 flex-wrap'>
                <div className='min-w-0'>
                  <p className='text-[8px] font-black uppercase tracking-wider text-amber-300'>
                    Tu Club · {selectedCup.userStatus.teamMember?.name}
                  </p>
                  <p className='text-[10px] font-bold text-slate-100 leading-snug'>
                    {selectedCup.userStatus.champion
                      ? `¡Campeón de ${selectedCup.config.shortName}!`
                      : selectedCup.userStatus.hasByeThisRound
                        ? `Exento en ${ncPhaseLabel(selectedCup.userStatus.phase)} · Debutas en ${ncPhaseLabel(selectedCup.userStatus.exemptUntilPhase || 'Dieciseisavos')}.`
                        : selectedCup.userStatus.alive && selectedCup.userStatus.rivalName
                          ? `Próximo cruce (${ncPhaseLabel(selectedCup.userStatus.phase)}): vs ${selectedCup.userStatus.rivalName} (${selectedCup.userStatus.isHome ? 'Local' : 'Visitante'})`
                          : selectedCup.userStatus.runnerUp
                            ? 'Subcampeón en la Gran Final.'
                            : `Eliminado en ${selectedCup.userStatus.eliminatedPhase || ncPhaseLabel(selectedCup.userStatus.phase)}.`}
                  </p>
                </div>
                <span className='px-1.5 py-0.5 rounded-xs bg-black/45 border border-white/15 text-[8px] font-black uppercase text-teal-200 whitespace-nowrap'>
                  {selectedCup.userStatus.champion
                    ? 'Campeón'
                    : selectedCup.userStatus.alive
                      ? 'En Competición'
                      : 'Eliminado'}
                </span>
              </div>
            )}

            {/* ROUND TIMELINE & STAGE SELECTOR */}
            <div className={`grid grid-cols-3 ${selectedCup.stages.length >= 7 ? 'sm:grid-cols-7' : 'sm:grid-cols-6'} gap-1`}>
              {selectedCup.stages.map((stageKey, idx) => {
                const weekNum = selectedCup.matchWeeks[idx] ?? NATIONAL_CUP_MATCH_WEEKS[idx] ?? 38;
                const rawArr = selectedCup.comp?.bracket?.[stageKey];
                const matchesArr: any[] = Array.isArray(rawArr)
                  ? rawArr
                  : rawArr
                    ? [rawArr]
                    : [];
                const stageCompleted = idx < selectedCup.completedRounds;
                const isActiveTab = selectedStage === stageKey;
                const isCurrentStage =
                  !selectedCup.isFinished &&
                  selectedCup.isStarted &&
                  selectedCup.phase === stageKey;

                return (
                  <button
                    key={stageKey}
                    type='button'
                    onClick={() => setSelectedStage(stageKey)}
                    className={`px-2 py-1.5 rounded-sm border text-left transition-all cursor-pointer ${
                      isActiveTab
                        ? 'bg-[#0a362b] border-teal-400/65 text-white'
                        : 'bg-black/35 hover:bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    <div className='flex items-center justify-between gap-1'>
                      <span className='text-[7.5px] font-black uppercase text-slate-400 tabular-nums'>
                        S.{weekNum}
                      </span>
                      {stageCompleted ? (
                        <Check size={10} className='text-emerald-400 shrink-0' />
                      ) : isCurrentStage ? (
                        <span className='text-[6.5px] font-black uppercase text-amber-300'>
                          Actual
                        </span>
                      ) : null}
                    </div>
                    <p className='text-[9px] font-black uppercase italic break-words leading-tight mt-0.5'>
                      {shortStageLabel(stageKey)}
                      {matchesArr.length > 0 ? ` (${matchesArr.length})` : ''}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* FORMAT NOTE */}
            <p className='text-[8px] font-bold text-teal-300/80 uppercase tracking-wide'>
              {selectedCup.config.formatLabel}
            </p>

            {/* BYES IN EARLY ROUNDS */}
            {selectedCup.isStarted &&
              ((selectedStage === 'RondaPreliminar' && selectedCup.prelimByes.length > 0) ||
                (selectedStage === 'PrimeraRonda' && (selectedCup.byes.length > 0 || selectedCup.octavosByes.length > 0)) ||
                (selectedStage === 'Dieciseisavos' && selectedCup.octavosByes.length > 0)) && (() => {
                const displayByeIds =
                  selectedStage === 'RondaPreliminar'
                    ? selectedCup.prelimByes
                    : selectedStage === 'Dieciseisavos'
                      ? selectedCup.octavosByes
                      : (selectedCup.octavosByes.length > 0 ? selectedCup.octavosByes : selectedCup.byes);
                const byeTitle =
                  selectedStage === 'RondaPreliminar'
                    ? `Exentos en Ronda Preliminar (${displayByeIds.length})`
                    : selectedCup.octavosByes.length > 0
                      ? `Exentos directos a Octavos (${displayByeIds.length})`
                      : `Exentos directos a Dieciseisavos (${displayByeIds.length})`;
                return (
                <div className='bg-teal-950/35 border border-teal-500/25 rounded-sm p-2 space-y-1'>
                  <p className='text-[8px] font-black uppercase tracking-wider text-teal-300'>
                    {byeTitle}
                  </p>
                  <div className='flex flex-wrap gap-1 max-h-24 overflow-y-auto custom-scrollbar pr-0.5'>
                    {displayByeIds.map((bId) => {
                      const bt = selectedCup.teams.find((t: any) => t.id === bId);
                      if (!bt) return null;
                      const isMine =
                        Boolean(careerTeamName) &&
                        bt.name?.toLowerCase() === careerTeamName?.toLowerCase() &&
                        selectedCup.isUserCup;
                      return (
                        <span
                          key={bId}
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs border text-[8px] font-black uppercase ${
                            isMine
                              ? 'bg-amber-500/20 text-amber-200 border-amber-400/45'
                              : 'bg-black/40 text-slate-200 border-white/10'
                          }`}
                        >
                          <Shield
                            color1={bt.color1}
                            color2={bt.color2}
                            initial={bt.name}
                            size='xs'
                          />
                          <span>{bt.name}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
                );
              })()}

            {/* MATCHES LIST */}
            {!selectedCup.isStarted ? (
              <div className='p-4 rounded-sm bg-black/30 border border-white/10 text-center space-y-1'>
                <p className='text-[10px] font-black uppercase italic text-teal-200'>
                  Sorteo y Debut en Semana {selectedCup.matchWeeks[0] ?? 6}
                </p>
                <p className='text-[8.5px] font-semibold text-slate-300'>
                  {selectedCup.teamsCount > 0
                    ? `Participan los ${selectedCup.teamsCount} clubes de ${selectedCup.leagueName} en formato eliminatorio a partido único.`
                    : `Esta copa reúne a las divisiones de ${selectedCup.leagueName} a partir de la Semana 6.`}
                </p>
              </div>
            ) : stageMatches.length > 0 ? (
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[34dvh] overflow-y-auto custom-scrollbar pr-0.5'>
                {stageMatches.map((m: any, mIdx: number) => {
                  const h = selectedCup.teams.find((t: any) => t.id === m.hId);
                  const a = selectedCup.teams.find((t: any) => t.id === m.aId);
                  const hasScore =
                    m.sh !== null &&
                    m.sh !== undefined &&
                    m.sa !== null &&
                    m.sa !== undefined;
                  const winnerId = hasScore
                    ? resolveKnockoutMatchWinnerId(m, false)
                    : null;
                  const hMine = Boolean(
                    selectedCup.isUserCup &&
                      careerTeamName &&
                      h?.name?.toLowerCase() === careerTeamName.toLowerCase()
                  );
                  const aMine = Boolean(
                    selectedCup.isUserCup &&
                      careerTeamName &&
                      a?.name?.toLowerCase() === careerTeamName.toLowerCase()
                  );

                  return (
                    <div
                      key={m.id || mIdx}
                      className={`rounded-sm p-2 border space-y-1 ${
                        hMine || aMine
                          ? 'bg-teal-950/50 border-amber-400/50'
                          : 'bg-black/35 border-white/10'
                      }`}
                    >
                      <div className='flex items-center justify-between gap-2 text-[9px]'>
                        <div className='flex items-center gap-1.5 min-w-0 flex-1'>
                          <Shield
                            color1={h?.color1}
                            color2={h?.color2}
                            initial={h?.name || '?'}
                            size='xs'
                          />
                          <span
                            className={`break-words leading-tight font-black uppercase italic ${
                              hMine
                                ? 'text-amber-300'
                                : winnerId === m.hId
                                  ? 'text-[#22c55e]'
                                  : 'text-white'
                            }`}
                          >
                            {h?.name || 'Por definir'}
                          </span>
                          {h?.originDiv && (
                            <span className='text-[7.5px] font-bold text-[#89938d] shrink-0 tabular-nums'>
                              {h.originDiv}ª
                            </span>
                          )}
                        </div>

                        <span className='font-black tabular-nums text-white px-1.5 py-0.5 rounded bg-[#0b1511] border border-white/10 shrink-0'>
                          {hasScore ? `${m.sh}-${m.sa}` : 'vs'}
                        </span>

                        <div className='flex items-center justify-end gap-1.5 min-w-0 flex-1 text-right'>
                          {a?.originDiv && (
                            <span className='text-[7.5px] font-bold text-[#89938d] shrink-0 tabular-nums'>
                              {a.originDiv}ª
                            </span>
                          )}
                          <span
                            className={`break-words leading-tight font-black uppercase italic ${
                              aMine
                                ? 'text-amber-300'
                                : winnerId === m.aId
                                  ? 'text-[#22c55e]'
                                  : 'text-white'
                            }`}
                          >
                            {a?.name || 'Por definir'}
                          </span>
                          <Shield
                            color1={a?.color1}
                            color2={a?.color2}
                            initial={a?.name || '?'}
                            size='xs'
                          />
                        </div>
                      </div>

                      {hasScore &&
                        m.penH !== null &&
                        m.penH !== undefined &&
                        m.penA !== null &&
                        m.penA !== undefined && (
                          <p className='text-[7.5px] font-black text-center text-teal-300 uppercase tabular-nums'>
                            Penaltis: {m.penH} - {m.penA}
                          </p>
                        )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className='p-3 rounded-sm bg-black/30 border border-white/10 text-center text-[9px] font-bold text-slate-400'>
                Cruces de {ncPhaseLabel(selectedStage)} pendientes de definir.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
