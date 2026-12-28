// End Season Modal
import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Trophy,
  CheckCircle2,
  XCircle,
  Inbox,
  FileText,
  ArrowRight,
  Shield as ShieldIcon,
  RotateCcw,
  X,
  ChevronLeft,
  Flame,
} from 'lucide-react';
import {
  computeClubTableStats,
  getLeagueZoneMeta,
  getLeagueZoneLegend,
} from '../lib/careerStandingsView';
import { FmTrophyLaurelIcon, FmManagerIcon, FmBriefcaseIcon, FmPromotionArrowIcon } from './ui/FmIcons';

interface EndSeasonModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGoToInbox: () => void;
  onOpenReview: () => void;
  onOpenUel?: () => void;
  onNewSeason?: () => void;
  onContinueWorldCup?: () => void;
  contractSigned?: boolean;
  pendingContractTeam?: { teamName: string; startSeason: number } | null;
  isClQualified?: boolean;
  championsFinished?: boolean;
  isUelQualified?: boolean;
  uelFinished?: boolean;
  isUeclQualified?: boolean;
  ueclFinished?: boolean;
  onOpenUecl?: () => void;
  allLeaguesFinished?: boolean;
  isGlobalSeasonOver?: boolean;
  team: any;
  position: number;
  totalTeams: number;
  objectivesMet: number;
  objectivesTotal: number;
  season: number;
  isChampion: boolean;
  isPromoted: boolean;
  offersCount: number;
  standings?: any[];
  isDiv2?: boolean;
  div?: 1 | 2 | 3;
  compId?: string;
  compName?: string;
  isWorldCup?: boolean;
  wcPhaseLabel?: string;
  wcStats?: {
    played: number;
    won: number;
    drawn: number;
    lost: number;
    gf: number;
    ga: number;
    gd: number;
    gdText: string;
    pts: number;
  } | null;
  isEliminatedEarly?: boolean;
  ui: any;
}

export const EndSeasonModal: React.FC<EndSeasonModalProps> = ({
  isOpen,
  onClose,
  onGoToInbox,
  onOpenReview,
  onOpenUel,
  onNewSeason,
  onContinueWorldCup,
  contractSigned = false,
  pendingContractTeam = null,
  isClQualified = false,
  championsFinished,
  isUelQualified = false,
  uelFinished = false,
  isUeclQualified = false,
  ueclFinished = false,
  onOpenUecl,
  allLeaguesFinished,
  isGlobalSeasonOver = false,
  team,
  position,
  totalTeams,
  objectivesMet,
  objectivesTotal,
  season,
  isChampion,
  isPromoted,
  offersCount,
  standings = [],
  isDiv2 = false,
  div,
  compId,
  compName = '',
  isWorldCup = false,
  wcPhaseLabel = '',
  wcStats = null,
  isEliminatedEarly = false,
  ui,
}) => {
  const [activeTab, setActiveTab] = useState<'summary' | 'table'>('summary');
  const resolvedDiv: 1 | 2 | 3 = div ?? (isDiv2 ? 2 : 1);
  const endTableScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (endTableScrollRef.current) {
      endTableScrollRef.current.scrollTop = 0;
      endTableScrollRef.current.scrollLeft = 0;
    }
  }, [isOpen, activeTab, resolvedDiv, season]);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab('summary');
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  const { Shield } = ui || {};

  const allMet = objectivesMet >= objectivesTotal && objectivesTotal > 0;
  const partialMet = objectivesMet > 0;
  const hasStandings = Array.isArray(standings) && standings.length > 0;
  const teamStats = (isWorldCup && wcStats) ? wcStats : (team ? computeClubTableStats(team) : null);
  const legendItems = hasStandings ? getLeagueZoneLegend(standings.length, resolvedDiv, compId) : [];

  return (
    <div className="fixed inset-0 z-[70] bg-[#030c06]/55 flex items-center justify-center p-1.5 sm:p-3 shortland:p-1">
      <motion.div
        initial={{ scale: 0.96, y: 8, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.96, opacity: 0 }}
        transition={{ duration: 0.12 }}
        role="dialog"
        aria-modal="true"
        aria-label={isWorldCup ? (isEliminatedEarly ? 'Participación Mundialista Concluida' : 'Mundial Terminado') : 'Liga Terminada'}
        className={`w-full ${
          activeTab === 'table' ? 'max-w-3xl' : 'max-w-lg land:max-w-2xl'
        } max-h-[95dvh] shortland:max-h-[97dvh] sim-modal-shell ${isWorldCup ? 'bg-[#051820]/84 border-cyan-400/45 shadow-[0_0_40px_rgba(34,211,238,0.16)]' : 'bg-[#06180d]/82 border-amber-500/45 shadow-[0_0_40px_rgba(245,158,11,0.18)]'} rounded-md border flex flex-col overflow-hidden transition-[max-width] duration-150`}
      >
        {/* Header compacto responsive */}
        <div className={`shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2 px-3 py-2 shortland:py-1.5 ${isWorldCup ? 'bg-[#072633]/72 border-b border-cyan-400/25' : 'bg-[#0b2817]/72 border-b border-amber-500/25'}`}>
          <div className="flex items-center justify-between gap-2 min-w-0 flex-1">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-sm flex items-center justify-center shrink-0 ${isWorldCup ? 'bg-cyan-500/20 border border-cyan-400/40' : 'bg-amber-500/20 border border-amber-400/40'}`}>
                {isChampion ? (
                  <FmTrophyLaurelIcon size={18} className={isWorldCup ? 'text-cyan-300' : 'text-amber-300'} />
                ) : (
                  <FmManagerIcon size={17} className={isWorldCup ? 'text-cyan-300' : 'text-amber-300'} />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className={`text-[9px] sm:text-[9.5px] font-black uppercase tracking-widest leading-tight break-words ${isWorldCup ? 'text-cyan-300' : 'text-amber-400'}`}>
                  Temporada {season}{compName ? ` · ${compName}` : ''}{!isGlobalSeasonOver && !isWorldCup ? ' · Cierre Parcial' : ''}
                </p>
                <h2 className="text-xs sm:text-sm font-black uppercase italic text-white tracking-tight leading-tight break-words mt-0.5">
                  {isWorldCup
                    ? (isEliminatedEarly ? '¡Participación Concluida!' : '¡Mundial Terminado!')
                    : isGlobalSeasonOver
                      ? `¡Temporada ${season} Terminada!`
                      : '¡Liga Terminada!'}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="sm:hidden p-1.5 rounded-sm bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-200 active:scale-95 transition-all border border-white/10 shrink-0 cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>

          <div className={`items-center gap-1.5 shrink-0 ${hasStandings ? 'flex' : 'hidden sm:flex'}`}>
            {hasStandings && (
              <div
                role="tablist"
                aria-label="Vista fin de liga"
                className="grid grid-cols-2 sm:flex w-full sm:w-auto bg-[#041109] p-0.5 rounded-sm border border-emerald-400/25 gap-0.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'summary'}
                  onClick={() => setActiveTab('summary')}
                  className={`px-2 py-1 text-[9px] font-black uppercase italic rounded-xs transition-all cursor-pointer text-center ${
                    activeTab === 'summary' ? 'bg-[#241c09] text-amber-200 border border-amber-400/50 shadow-sm' : 'text-slate-300 hover:text-white border border-transparent'
                  }`}
                >
                  Resumen
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'table'}
                  onClick={() => setActiveTab('table')}
                  className={`px-2 py-1 text-[9px] font-black uppercase italic rounded-xs transition-all cursor-pointer text-center ${
                    activeTab === 'table' ? 'bg-[#241c09] text-amber-200 border border-amber-400/50 shadow-sm' : 'text-slate-300 hover:text-white border border-transparent'
                  }`}
                >
                  Clasificación
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="hidden sm:flex p-1.5 rounded-sm bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-200 active:scale-95 transition-all border border-white/10 shrink-0 cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Contenido scrolleable */}
        <div
          className={
            activeTab === 'table'
              ? 'flex-1 min-h-0 flex flex-col overflow-hidden p-2.5 sm:p-3.5 shortland:p-2'
              : 'flex-1 min-h-0 overflow-y-auto overscroll-y-contain [touch-action:pan-x_pan-y] custom-scrollbar p-2.5 pb-4 sm:p-3.5 sm:pb-4 shortland:p-2 shortland:pb-3'
          }
        >
          {activeTab === 'summary' ? (
            <div className="grid grid-cols-1 land:grid-cols-12 gap-2.5">
              {/* Columna Izquierda: Resumen y Aviso */}
              <div className="land:col-span-6 space-y-2 flex flex-col justify-between">
                <div className="bg-[#05140b] border border-emerald-400/25 rounded-sm p-2.5 text-left space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {Shield && <Shield color1={team?.color1} color2={team?.color2} initial={team?.name} size="sm" isFlag={team?.isFlag} />}
                      <div className="min-w-0">
                        <p className="text-[11px] font-black uppercase italic text-white leading-tight break-words">{team?.name}</p>
                        <p className='text-[9.5px] font-bold text-slate-400'>
                          {isWorldCup
                            ? `Copa del Mundo · ${wcPhaseLabel || 'Fase Final'}`
                            : `${resolvedDiv}ª División · Posición Final`}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className={`text-base font-black italic tabular-nums ${isChampion ? 'text-yellow-400' : 'text-emerald-400'}`}>
                        {isWorldCup ? (isChampion ? '1º' : (wcPhaseLabel || 'Fin')) : (position ? `${position}º` : '—')}
                      </span>
                      <p className="text-[9px] font-bold text-slate-400">
                        {isWorldCup ? '32 selecciones' : `de ${totalTeams}`}
                      </p>
                    </div>
                  </div>

                  {teamStats && teamStats.played > 0 && (
                    <div className="grid grid-cols-4 gap-1 bg-[#081d11] rounded-xs p-1.5 border border-white/10 text-center tabular-nums">
                      <div>
                        <p className="text-[9px] font-bold uppercase text-slate-400">{isWorldCup ? 'PJ' : 'PTS'}</p>
                        <p className="text-[11px] font-black text-amber-300">{isWorldCup ? teamStats.played : teamStats.pts}</p>
                      </div>
                      <div>
                        <p className="text-[9px] font-bold uppercase text-slate-400">Balance</p>
                        <p className="text-[10.5px] font-black text-white">
                          {teamStats.won}-{teamStats.drawn}-{teamStats.lost}
                        </p>
                      </div>
                      <div>
                        <p className="text-[9px] font-bold uppercase text-slate-400">Goles</p>
                        <p className="text-[10.5px] font-black text-slate-200">
                          {teamStats.gf}:{teamStats.ga}
                        </p>
                      </div>
                      <div>
                        <p className="text-[9px] font-bold uppercase text-slate-400">DG</p>
                        <p className={`text-[10.5px] font-black ${
                          teamStats.gd > 0 ? 'text-emerald-300' : teamStats.gd < 0 ? 'text-rose-300' : 'text-slate-300'
                        }`}>
                          {teamStats.gdText}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-0.5 border-t border-white/10">
                    <span className="text-[9.5px] font-bold uppercase text-slate-300">Objetivos</span>
                    <span className={`px-2 py-0.5 rounded-xs text-[9.5px] font-black uppercase italic flex items-center gap-1 ${
                      allMet
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : partialMet
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-red-500/20 text-red-300 border border-red-500/30'
                    }`}>
                      {allMet || partialMet ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
                      {allMet ? 'Cumplido' : partialMet ? 'Parcial' : 'No Alcanzado'}
                    </span>
                  </div>

                  {isChampion && (
                    <div className="bg-yellow-500/15 border border-yellow-500/35 rounded-xs px-2 py-1 text-center">
                      <p className="text-[10px] font-black uppercase italic text-yellow-300 inline-flex items-center justify-center gap-1">
                        <FmTrophyLaurelIcon size={12} className="text-yellow-300" />
                        <span>{isWorldCup ? '¡CAMPEÓN DEL MUNDO!' : '¡CAMPEÓN DE LIGA!'}</span>
                      </p>
                    </div>
                  )}

                  {isPromoted && !isChampion && (
                    <div className="bg-emerald-500/15 border border-emerald-500/35 rounded-xs px-2 py-1 text-center">
                      <p className="text-[10px] font-black uppercase italic text-emerald-300 inline-flex items-center justify-center gap-1">
                        <FmPromotionArrowIcon size={12} className="text-emerald-300" />
                        <span>{resolvedDiv === 3 ? '¡ASCENSO DIRECTO A 2ª DIVISIÓN!' : '¡ASCENSO DIRECTO A 1ª DIVISIÓN!'}</span>
                      </p>
                    </div>
                  )}
                </div>

                <div className="bg-[#081d11] border border-amber-400/30 rounded-sm p-2.5 text-left">
                  <p className="text-[9.5px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1 mb-0.5">
                    <FmBriefcaseIcon size={12} className="text-amber-300" /> {isGlobalSeasonOver ? 'Aviso de Contrataciones' : 'Calendario Global en Curso'}
                  </p>
                  <p className="text-[10px] font-bold text-slate-100 leading-snug">
                    {pendingContractTeam
                      ? `Precontrato confirmado con ${pendingContractTeam.teamName}: asumirás el mando al iniciar la Temporada ${pendingContractTeam.startSeason}.`
                      : isWorldCup
                        ? (isGlobalSeasonOver
                            ? 'Sigue en tu selección rumbo al próximo Mundial, firma en Buzón o cambia de proyecto.'
                            : 'Participación mundialista cerrada. Avanza las semanas restantes para desbloquear el cierre global.')
                        : isGlobalSeasonOver
                          ? 'Revisa tu Buzón de ofertas, consulta tu balance o inicia la nueva temporada.'
                          : !allLeaguesFinished
                            ? 'Tu liga ha concluido, pero otras ligas europeas siguen en juego. Avanza o simula el resto para iniciar la siguiente temporada.'
                            : isClQualified && !championsFinished
                              ? 'Tu campaña liguera terminó, pero sigues disputando la Champions League. Resuelve la competición antes del cierre.'
                              : isUelQualified && !uelFinished
                                ? 'Tu campaña liguera terminó, pero sigues disputando la Europa League. Resuelve la competición antes del cierre.'
                                : isUeclQualified && !ueclFinished
                                  ? 'Tu campaña liguera terminó, pero sigues disputando la Conference League. Resuelve la competición antes del cierre.'
                                  : 'Quedan finales oficiales por resolverse hasta la Semana 42. Revisa ofertas o avanza la semana.'}
                  </p>
                </div>
              </div>

              {/* Columna Derecha: Acciones directas */}
              <div className="land:col-span-6 flex flex-col justify-center gap-1.5">
                {onOpenUel && isUelQualified && !uelFinished && !(isClQualified && !championsFinished) && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenUel();
                    }}
                    className="w-full cn-primary-cta py-2.5 px-3 rounded-sm text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <Flame size={14} className="text-amber-300" />
                    Jugar Europa League <ArrowRight size={13} />
                  </button>
                )}
                {onOpenUecl && isUeclQualified && !ueclFinished && !(isClQualified && !championsFinished) && !(isUelQualified && !uelFinished) && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenUecl();
                    }}
                    className="w-full cn-primary-cta py-2.5 px-3 rounded-sm text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <Trophy size={14} className="text-emerald-300" />
                    Jugar Conference League <ArrowRight size={13} />
                  </button>
                )}

                {isWorldCup && onContinueWorldCup && !contractSigned && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onContinueWorldCup();
                    }}
                    className="w-full cn-primary-cta py-2.5 px-3 rounded-sm text-[10px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw size={14} /> Continuar en {team?.name || 'Selección'} · Próximo Mundial
                  </button>
                )}

                {onNewSeason && isGlobalSeasonOver && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNewSeason();
                    }}
                    className={`w-full ${isWorldCup && onContinueWorldCup && !contractSigned ? 'bg-[#092214] hover:bg-[#0e311d] text-amber-300 border border-amber-400/35' : 'cn-primary-cta'} py-2.5 px-3 rounded-sm text-[10px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer`}
                  >
                    <RotateCcw size={14} /> {pendingContractTeam ? `Asumir ${pendingContractTeam.teamName} · Temp. ${pendingContractTeam.startSeason}` : isWorldCup && !contractSigned ? 'Finalizar Mundial · Elegir Equipo' : 'Iniciar Nueva Temporada'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoToInbox();
                  }}
                  className="w-full bg-[#221808]/90 hover:bg-[#33240c] text-amber-200 border border-amber-400/40 py-2.5 px-3 rounded-sm text-[10px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Inbox size={14} className="text-amber-300" /> Buzón de Ofertas {offersCount > 0 && `(${offersCount})`} <ArrowRight size={13} />
                </button>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenReview();
                    }}
                    className="w-full bg-[#092214] hover:bg-[#0e311d] text-slate-100 border border-emerald-400/25 py-2 px-2 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <FileText size={13} className="text-amber-300" /> Balance
                  </button>

                  <button
                    type="button"
                    data-sfx="back"
                    onClick={onClose}
                    className="w-full bg-black/50 hover:bg-black/70 text-slate-300 hover:text-white border border-white/15 py-2 px-2 rounded-sm text-[9.5px] font-black uppercase tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <ChevronLeft size={13} /> Volver
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 min-h-0 flex flex-col space-y-2">
              <div className="shrink-0 flex items-center justify-between gap-2">
                <p className="text-[10.5px] font-black uppercase italic text-emerald-300">
                  Tabla Final · {resolvedDiv}ª División
                </p>
                <span className="text-[9px] font-bold text-slate-400 tabular-nums">
                  {standings.length} clubes
                </span>
              </div>

              <div ref={endTableScrollRef} className="flex-1 min-h-0 bg-[#05140b] rounded-md border border-emerald-400/25 overflow-auto overscroll-x-contain [touch-action:pan-x_pan-y] custom-scrollbar pb-1">
                <table className="w-full text-left border-collapse min-w-[316px] sm:min-w-[470px]">
                  <thead className="sticky top-0 z-30 bg-[#092214]">
                    <tr className="bg-[#092214] border-b border-emerald-400/20 text-[8.5px] sm:text-[9px] font-black uppercase tracking-wider text-slate-300">
                      <th className="sticky top-0 left-0 z-50 bg-[#092214] px-1 py-1.5 text-center w-[28px] min-w-[28px] sm:w-[32px] sm:min-w-[32px]">#</th>
                      <th className="sticky top-0 left-[28px] sm:left-[32px] z-50 bg-[#092214] px-1.5 sm:px-2 py-1.5 w-[98px] min-w-[98px] max-w-[98px] sm:w-auto sm:min-w-[196px] sm:max-w-none border-r border-emerald-400/15">Club</th>
                      <th className="sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-1.5 text-center w-[22px] sm:w-[30px]">PJ</th>
                      <th className="sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-1.5 text-center w-[21px] sm:w-[28px] text-emerald-300">G</th>
                      <th className="sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-1.5 text-center w-[21px] sm:w-[28px]">E</th>
                      <th className="sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-1.5 text-center w-[21px] sm:w-[28px] text-rose-300">P</th>
                      <th className="sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-1.5 text-center w-[28px] sm:w-[36px] text-amber-300">PTS</th>
                      <th className="sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-1.5 text-center w-[26px] sm:w-[34px]">DG</th>
                      <th className="sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-1.5 text-center w-[23px] sm:w-[32px]">GF</th>
                      <th className="sticky top-0 z-30 bg-[#092214] px-0.5 sm:px-1.5 py-1.5 text-center w-[23px] sm:w-[32px]">GC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {standings.map((row: any, idx: number) => {
                      const rank = idx + 1;
                      const isUser = row?.id === team?.id;
                      const zoneMeta = getLeagueZoneMeta(rank, standings.length, resolvedDiv, compId);
                      const stats = computeClubTableStats(row);

                      const stickyBg = isUser
                        ? 'bg-[#144428]'
                        : idx % 2 === 1
                        ? 'bg-[#081d11]'
                        : 'bg-[#05140b]';
                      const rowBg = isUser
                        ? 'bg-[#144428]'
                        : idx % 2 === 1
                        ? 'bg-[#081d11]/85'
                        : 'bg-transparent';

                      return (
                        <tr key={row?.id || idx} className={rowBg}>
                          <td className={`sticky left-0 z-20 ${stickyBg} px-0.5 sm:px-1 py-1.5 text-center w-[28px] min-w-[28px] sm:w-[32px] sm:min-w-[32px]`}>
                            <div className="flex items-center justify-center gap-0.5 sm:gap-1">
                              <span className={`w-[2px] sm:w-[2.5px] h-3.5 rounded-xs shrink-0 ${zoneMeta.markerClass}`} />
                              <span className={`text-[9px] sm:text-[9.5px] font-black tabular-nums ${zoneMeta.rankClass}`}>
                                {rank}
                              </span>
                            </div>
                          </td>
                          <td className={`sticky left-[28px] sm:left-[32px] z-20 ${stickyBg} px-1 sm:px-2 py-1.5 w-[98px] min-w-[98px] max-w-[98px] sm:w-auto sm:min-w-[196px] sm:max-w-none border-r border-white/10`}>
                            <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                              {Shield && <Shield color1={row?.color1} color2={row?.color2} initial={row?.name} size="xs" isFlag={row?.isFlag} />}
                              <span className={`text-[9.5px] sm:text-[10px] font-black uppercase italic break-words sm:whitespace-nowrap leading-[1.1] ${
                                isUser ? 'text-amber-300' : rank === 1 ? 'text-yellow-200' : 'text-white'
                              }`}>
                                {row?.name}
                              </span>
                              {rank === 1 && <Trophy size={9} className="text-amber-400 shrink-0 hidden sm:inline" />}
                              {isUser && <span className="text-[8px] sm:text-[8.5px] font-black uppercase text-sky-300 shrink-0">TÚ</span>}
                            </div>
                          </td>
                          <td className="px-0.5 sm:px-1.5 py-1.5 text-center text-[9.5px] sm:text-[10px] font-bold text-slate-200 tabular-nums">{stats.played}</td>
                          <td className="px-0.5 sm:px-1.5 py-1.5 text-center text-[9.5px] sm:text-[10px] font-bold text-emerald-300 tabular-nums">{stats.won}</td>
                          <td className="px-0.5 sm:px-1.5 py-1.5 text-center text-[9.5px] sm:text-[10px] font-bold text-slate-300 tabular-nums">{stats.drawn}</td>
                          <td className="px-0.5 sm:px-1.5 py-1.5 text-center text-[9.5px] sm:text-[10px] font-bold text-rose-300 tabular-nums">{stats.lost}</td>
                          <td className="px-0.5 sm:px-1.5 py-1.5 text-center text-[10px] sm:text-[10.5px] font-black text-amber-300 tabular-nums">{stats.pts}</td>
                          <td className={`px-0.5 sm:px-1.5 py-1.5 text-center text-[9.5px] sm:text-[10px] font-bold tabular-nums ${
                            stats.gd > 0 ? 'text-emerald-300' : stats.gd < 0 ? 'text-rose-300' : 'text-slate-400'
                          }`}>
                            {stats.gdText}
                          </td>
                          <td className="px-0.5 sm:px-1.5 py-1.5 text-center text-[9.5px] sm:text-[10px] font-semibold text-slate-300 tabular-nums">{stats.gf}</td>
                          <td className="px-0.5 sm:px-1.5 py-1.5 text-center text-[9.5px] sm:text-[10px] font-semibold text-slate-400 tabular-nums">{stats.ga}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="shrink-0 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[9px] font-semibold text-slate-300">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {legendItems.map(item => (
                    <div key={item.zone} className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-xs shrink-0 ${item.dotClass}`} />
                      <span className="font-bold text-white tabular-nums">{item.range}</span>
                      <span className="text-slate-400">{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
