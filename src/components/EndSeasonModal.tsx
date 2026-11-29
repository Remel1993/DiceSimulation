// End Season Modal
import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { Trophy, CheckCircle2, XCircle, Inbox, FileText, ArrowRight, Shield as ShieldIcon, RotateCcw, X, ChevronLeft, Flame } from 'lucide-react';

interface EndSeasonModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGoToInbox: () => void;
  onOpenReview: () => void;
  onOpenUel?: () => void;
  onNewSeason?: () => void;
  isClQualified?: boolean;
  championsFinished?: boolean;
  isUelQualified?: boolean;
  uelFinished?: boolean;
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
  ui: any;
}

export const EndSeasonModal: React.FC<EndSeasonModalProps> = ({
  isOpen,
  onClose,
  onGoToInbox,
  onOpenReview,
  onOpenUel,
  onNewSeason,
  isClQualified = false,
  championsFinished,
  isUelQualified = false,
  uelFinished = false,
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
  ui
}) => {
  useEffect(() => {
    if (!isOpen) return;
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

  return (
    <div className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-3 shortland:p-1.5">
      <motion.div
        initial={{ scale: 0.94, y: 12, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.94, opacity: 0 }}
        role="dialog"
        aria-modal="true"
        aria-label="Liga Terminada"
        className="w-full max-w-md land:max-w-xl max-h-[96dvh] bg-[#0B1426] rounded-md border border-amber-500/45 shadow-[0_0_40px_rgba(245,158,11,0.18)] flex flex-col overflow-hidden"
      >
        {/* Header compacto */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-2 bg-[#0E1A33] border-b border-amber-500/25">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-sm bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
              {isChampion ? (
                <Trophy size={17} className="text-yellow-400" />
              ) : (
                <ShieldIcon size={17} className="text-amber-400" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[8.5px] font-black uppercase tracking-widest text-amber-400 leading-none">
                Temporada {season} Finalizada
              </p>
              <h2 className="text-sm font-black uppercase italic text-white tracking-tight truncate mt-0.5">
                ¡Liga Terminada!
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-sm bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white active:scale-95 transition-all border border-white/10 shrink-0 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>

        {/* Contenido 2 columnas en horizontal, apilado compacto en vertical */}
        <div className="p-2.5 sm:p-3.5 grid grid-cols-1 land:grid-cols-12 gap-2.5 overflow-hidden">
          {/* Columna Izquierda: Resumen y Aviso */}
          <div className="land:col-span-6 space-y-2 flex flex-col justify-between">
            <div className="bg-slate-900/75 border border-white/10 rounded-sm p-2.5 text-left space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {Shield && <Shield color1={team?.color1} color2={team?.color2} initial={team?.name} size="sm" isFlag={team?.isFlag} />}
                  <div className="min-w-0">
                    <p className="text-[11px] font-black uppercase italic text-white truncate">{team?.name}</p>
                    <p className="text-[8.5px] font-bold text-slate-400">Posición Final</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className={`text-sm font-black italic tabular-nums ${isChampion ? 'text-yellow-400' : 'text-emerald-400'}`}>
                    {position ? `${position}º` : '—'}
                  </span>
                  <p className="text-[8px] font-bold text-slate-400">de {totalTeams}</p>
                </div>
              </div>

              <div className="h-[1px] bg-white/10" />

              <div className="flex items-center justify-between gap-2">
                <span className="text-[9px] font-bold uppercase text-slate-300">Objetivos</span>
                <span className={`px-2 py-0.5 rounded-sm text-[8.5px] font-black uppercase italic flex items-center gap-1 ${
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
                <div className="bg-yellow-500/15 border border-yellow-500/35 rounded-sm px-2 py-1 text-center">
                  <p className="text-[9.5px] font-black uppercase italic text-yellow-300">🏆 ¡CAMPEÓN DE LIGA!</p>
                </div>
              )}

              {isPromoted && !isChampion && (
                <div className="bg-emerald-500/15 border border-emerald-500/35 rounded-sm px-2 py-1 text-center">
                  <p className="text-[9.5px] font-black uppercase italic text-emerald-300">🚀 ¡ASCENSO DIRECTO A 1ª DIVISIÓN!</p>
                </div>
              )}
            </div>

            <div className="bg-slate-800/60 border border-amber-400/30 rounded-sm p-2.5 text-left">
              <p className="text-[8.5px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1 mb-0.5">
                <Inbox size={12} /> Aviso de Contrataciones
              </p>
              <p className="text-[10px] font-bold text-slate-100 leading-snug">
                {isClQualified && !championsFinished
                  ? 'Revisa tu Buzón de ofertas, consulta tu balance o continúa hacia la siguiente temporada.'
                  : isUelQualified && !uelFinished
                  ? 'Disputa tus eliminatorias de Europa League, revisa tu Buzón o inicia la siguiente temporada.'
                  : 'Revisa tu Buzón de ofertas y firma tu nuevo contrato, consulta tu balance o inicia la siguiente temporada.'}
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
                className="w-full bg-amber-600 hover:bg-amber-500 text-white py-2.5 px-3 rounded-sm text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 border border-amber-400/40 shadow-md cursor-pointer"
              >
                <Flame size={14} className="text-yellow-200" />
                Jugar Europa League <ArrowRight size={13} />
              </button>
            )}

            {onNewSeason && isGlobalSeasonOver && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNewSeason();
                }}
                className="w-full bg-gradient-to-r from-yellow-500 to-amber-600 hover:from-yellow-400 hover:to-amber-500 text-slate-950 py-2.5 px-3 rounded-sm text-[10px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw size={14} /> Iniciar Nueva Temporada
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onGoToInbox();
              }}
              className="w-full bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 py-2.5 px-3 rounded-sm text-[10px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Inbox size={14} /> Buzón de Ofertas {offersCount > 0 && `(${offersCount})`} <ArrowRight size={13} />
            </button>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenReview();
                }}
                className="w-full bg-slate-800/90 hover:bg-slate-700 text-slate-100 border border-white/10 py-2 px-2 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <FileText size={13} /> Balance
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-full bg-black/50 hover:bg-black/70 text-slate-300 hover:text-white border border-white/10 py-2 px-2 rounded-sm text-[9.5px] font-black uppercase tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <ChevronLeft size={13} /> Volver
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
