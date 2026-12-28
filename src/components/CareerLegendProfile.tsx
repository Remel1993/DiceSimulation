// Career Legend Profile
import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { Trophy, Award, TrendingUp, CheckCircle, Flame, ChevronRight, X, Star, Calendar, Shield as ShieldIcon, Sparkles, Target, Trash2, Archive, ShieldAlert, Globe } from 'lucide-react';
import { repBand, REPUTATION_BANDS, normalizeCareerStats } from '../lib/career';
import {
  FmLeagueTrophyIcon,
  FmManagerIcon,
  FmPromotionArrowIcon,
  FmTrophyLaurelIcon
} from './ui/FmIcons';

interface CareerLegendProfileProps {
  career: any;
  team: any;
  onClose?: () => void;
  ui: any;
  isModal?: boolean;
  onOpenArchiveModal?: () => void;
  onOpenDeleteCareerModal?: () => void;
  onOpenWcPalmares?: () => void;
  pastCareersCount?: number;
}

export const CareerLegendProfile: React.FC<CareerLegendProfileProps> = ({
  career,
  team,
  onClose,
  ui,
  isModal = false,
  onOpenArchiveModal,
  onOpenDeleteCareerModal,
  onOpenWcPalmares,
  pastCareersCount = 0
}) => {
  const { Shield } = ui || {};

  useEffect(() => {
    if (!isModal || !onClose) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModal, onClose]);

  const managerName = career.manager || 'Entrenador';
  const reputation = Math.max(0, Math.min(100, Math.round(((career.reputation ?? 10)) * 10) / 10));
  const band = repBand(reputation);

  // Siguiente rango de reputación y cálculo exacto de puntos restantes
  let nextBand: { label: string; min: number } | null = null;
  let pointsToNext = 0;

  if (reputation < 20) {
    nextBand = { label: 'Prometedor', min: 20 };
    pointsToNext = +(20 - reputation).toFixed(1);
  } else if (reputation < 40) {
    nextBand = { label: 'Consolidado', min: 40 };
    pointsToNext = +(40 - reputation).toFixed(1);
  } else if (reputation < 60) {
    nextBand = { label: 'Reconocido', min: 60 };
    pointsToNext = +(60 - reputation).toFixed(1);
  } else if (reputation < 70) {
    nextBand = { label: 'Élite mundial', min: 70 };
    pointsToNext = +(70 - reputation).toFixed(1);
  } else if (reputation < 100) {
    nextBand = { label: 'Leyenda Máxima (100)', min: 100 };
    pointsToNext = +(100 - reputation).toFixed(1);
  } else {
    nextBand = null;
    pointsToNext = 0;
  }

  // Estadísticas acumuladas (compatibilidad completa entre formatos históricos)
  const stats = normalizeCareerStats(career.stats);
  const matches = stats.matches || (career.seasonLog?.length || 0);
  const wins = stats.wins;
  const draws = stats.draws;
  const losses = stats.losses;
  const winRate = matches > 0 ? ((wins / matches) * 100).toFixed(1) : '0.0';

  // Trofeos
  const trophies = career.trophies || { leagues: 0, champions: 0, uel: 0, uecl: 0, nationalCups: 0, worldCup: 0, promotions: 0 };

  // Historial cronológico de temporadas (más reciente arriba)
  const history = career.seasonHistory || [];

  const content = (
    <div className="grid grid-cols-1 land:grid-cols-12 gap-2.5 items-start">
      {/* CABECERA DE LEYENDA */}
      <div className="land:col-span-7 bg-gradient-to-br from-[#06180d]/75 via-[#041109]/70 to-amber-950/30 border border-amber-500/40 rounded-md p-2.5 sm:p-3 shortland:p-2 shadow-2xl relative overflow-hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-sm bg-slate-800/90 border border-amber-500/35 flex items-center justify-center shrink-0">
              <FmManagerIcon size={20} className="text-amber-300" />
            </div>
            <div className="min-w-0">
              <p className="text-[8px] font-black uppercase tracking-widest text-amber-400">Perfil y Rango</p>
              <h2 className="text-sm sm:text-base font-black uppercase italic text-white leading-tight break-words">{managerName}</h2>
              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-amber-500/25 text-amber-300 border border-amber-500/40 flex items-center gap-1">
                  <Star size={8} className="fill-amber-400 text-amber-400" /> {band.label}
                </span>
                <span className="text-[9.5px] font-extrabold text-slate-200 tabular-nums">
                  Rep. <strong className="text-amber-400">{reputation}</strong>/100
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {onClose && isModal && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className="p-1.5 rounded-sm bg-slate-800/80 text-slate-300 hover:text-white border border-white/10 active:scale-95 transition-all cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* ACCIONES DE PROYECTO */}
        {(onOpenArchiveModal || onOpenDeleteCareerModal) && (
          <div className="mt-2 flex items-center gap-1.5 flex-wrap pt-2 border-t border-white/10">
            {onOpenArchiveModal && (
              <button
                type="button"
                onClick={onOpenArchiveModal}
                className="flex-1 bg-gradient-to-r from-amber-500/20 to-yellow-500/10 hover:from-amber-500/30 hover:to-yellow-500/20 border border-amber-500/40 rounded-sm px-2.5 py-1.5 text-[8.5px] font-black uppercase tracking-wider text-amber-300 flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
              >
                <Archive size={12} /> Historial {pastCareersCount > 0 && `(${pastCareersCount})`}
              </button>
            )}

            {onOpenDeleteCareerModal && (
              <button
                type="button"
                onClick={onOpenDeleteCareerModal}
                className="bg-red-500/15 hover:bg-red-500/25 border border-red-500/35 rounded-sm px-2.5 py-1.5 text-[8.5px] font-black uppercase tracking-wider text-red-300 flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                title="Eliminar o archivar proyecto de carrera actual"
              >
                <Trash2 size={12} /> Eliminar Proyecto
              </button>
            )}
          </div>
        )}

        {/* BARRA DE PROGRESO DINÁMICA DE LEYENDA */}
        <div className="mt-2 bg-black/45 rounded-sm p-2 border border-white/10 space-y-1.5">
          <div className="flex items-center justify-between text-[8.5px] font-black uppercase tracking-wider">
            <span className="text-slate-300 flex items-center gap-1">
              <Sparkles size={10} className="text-yellow-400" /> Progreso de Reputación
            </span>
            <span className="text-amber-300 font-extrabold text-[11px] tabular-nums">
              {reputation}%
            </span>
          </div>

          <div className="relative h-2 w-full bg-slate-900 rounded-xs overflow-hidden border border-white/10 shadow-inner">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, Math.max(4, reputation))}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 rounded-xs relative"
            />
          </div>

          <div className="grid grid-cols-5 gap-1 pt-0.5 text-[7px] font-black uppercase text-center text-slate-400">
            <div className={`p-1 rounded-xs border transition-all ${reputation <= 20 ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-black/25 border-white/5'}`}>
              0-20<br />Desconocido
            </div>
            <div className={`p-1 rounded-xs border transition-all ${reputation > 20 && reputation <= 40 ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-black/25 border-white/5'}`}>
              21-40<br />Promesa
            </div>
            <div className={`p-1 rounded-xs border transition-all ${reputation > 40 && reputation <= 60 ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-black/25 border-white/5'}`}>
              41-60<br />Consolidado
            </div>
            <div className={`p-1 rounded-xs border transition-all ${reputation > 60 && reputation <= 70 ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-black/25 border-white/5'}`}>
              61-70<br />Reconocido
            </div>
            <div className={`p-1 rounded-xs border transition-all ${reputation > 70 ? 'bg-yellow-500/25 text-yellow-300 border-yellow-500/50' : 'bg-black/25 border-white/5'}`}>
              71-100<br />Élite
            </div>
          </div>

          <div className="flex items-center justify-between text-[8px] font-bold text-slate-300 pt-1 border-t border-white/5">
            <span>Rango: <strong className="text-white">{band.label}</strong></span>
            {nextBand ? (
              <span className="text-amber-300">Faltan <strong>{pointsToNext} pts</strong> para {nextBand.label}</span>
            ) : (
              <span className="text-yellow-400 font-black">👑 ¡MÁXIMO PRESTIGIO!</span>
            )}
          </div>
        </div>

        {/* VITRINA DE TROFEOS */}
        <div className="mt-2 pt-2 border-t border-white/10 grid grid-cols-4 sm:grid-cols-7 gap-1.5 text-center">
          <div className="bg-black/35 rounded-sm p-1.5 border border-white/10">
            <FmLeagueTrophyIcon size={15} className="text-amber-300 mx-auto mb-0.5" />
            <p className="text-sm font-black italic text-white tabular-nums leading-none">{trophies.leagues || 0}</p>
            <p className="text-[7.5px] font-black uppercase tracking-wider text-slate-400 mt-0.5">Ligas</p>
          </div>
          <div className="bg-black/35 rounded-sm p-1.5 border border-white/10">
            <Trophy size={13} className="text-teal-300 mx-auto mb-0.5" />
            <p className="text-sm font-black italic text-teal-200 tabular-nums leading-none">{trophies.nationalCups || 0}</p>
            <p className="text-[7.5px] font-black uppercase tracking-wider text-slate-400 mt-0.5">Copas</p>
          </div>
          <div className="bg-black/35 rounded-sm p-1.5 border border-white/10">
            <Award size={13} className="text-blue-400 mx-auto mb-0.5" />
            <p className="text-sm font-black italic text-white tabular-nums leading-none">{trophies.champions || 0}</p>
            <p className="text-[7.5px] font-black uppercase tracking-wider text-slate-400 mt-0.5">UCL</p>
          </div>
          <div className="bg-black/35 rounded-sm p-1.5 border border-white/10">
            <Award size={13} className="text-amber-500 mx-auto mb-0.5" />
            <p className="text-sm font-black italic text-white tabular-nums leading-none">{trophies.uel || 0}</p>
            <p className="text-[7.5px] font-black uppercase tracking-wider text-slate-400 mt-0.5">UEL</p>
          </div>
          <div className="bg-black/35 rounded-sm p-1.5 border border-white/10">
            <Award size={13} className="text-emerald-400 mx-auto mb-0.5" />
            <p className="text-sm font-black italic text-emerald-200 tabular-nums leading-none">{trophies.uecl || 0}</p>
            <p className="text-[7.5px] font-black uppercase tracking-wider text-emerald-300/90 mt-0.5">UECL</p>
          </div>
          {onOpenWcPalmares ? (
            <button
              type="button"
              onClick={onOpenWcPalmares}
              title="Ver historial y palmarés de la Copa del Mundo"
              className="bg-cyan-950/45 hover:bg-cyan-900/50 rounded-sm p-1.5 border border-cyan-400/35 hover:border-cyan-300/60 transition-all active:scale-95 cursor-pointer"
            >
              <Globe size={13} className="text-cyan-300 mx-auto mb-0.5" />
              <p className="text-sm font-black italic text-cyan-200 tabular-nums leading-none">{trophies.worldCup || 0}</p>
              <p className="text-[7.5px] font-black uppercase tracking-wider text-cyan-300/90 mt-0.5">Mundial</p>
            </button>
          ) : (
            <div className="bg-cyan-950/35 rounded-sm p-1.5 border border-cyan-400/25">
              <Globe size={13} className="text-cyan-300 mx-auto mb-0.5" />
              <p className="text-sm font-black italic text-cyan-200 tabular-nums leading-none">{trophies.worldCup || 0}</p>
              <p className="text-[7.5px] font-black uppercase tracking-wider text-cyan-300/80 mt-0.5">Mundial</p>
            </div>
          )}
          <div className="bg-black/35 rounded-sm p-1.5 border border-white/10">
            <FmPromotionArrowIcon size={14} className="text-emerald-400 mx-auto mb-0.5" />
            <p className="text-sm font-black italic text-white tabular-nums leading-none">{trophies.promotions || 0}</p>
            <p className="text-[7.5px] font-black uppercase tracking-wider text-slate-400 mt-0.5">Ascensos</p>
          </div>
        </div>

        {/* DATOS AGREGADOS */}
        <div className="mt-2 bg-black/45 rounded-sm p-2 border border-white/10 grid grid-cols-4 gap-1 text-center">
          <div>
            <p className="text-[7.5px] font-black uppercase text-slate-400">PJ</p>
            <p className="text-xs font-black text-white tabular-nums">{matches}</p>
          </div>
          <div>
            <p className="text-[7.5px] font-black uppercase text-slate-400">V / E / D</p>
            <p className="text-[10.5px] font-black text-slate-200 tabular-nums">
              <span className="text-emerald-400">{wins}</span>/<span className="text-slate-400">{draws}</span>/<span className="text-red-400">{losses}</span>
            </p>
          </div>
          <div>
            <p className="text-[7.5px] font-black uppercase text-slate-400">% Vic.</p>
            <p className="text-xs font-black text-emerald-400 tabular-nums">{winRate}%</p>
          </div>
          <div>
            <p className="text-[7.5px] font-black uppercase text-slate-400">Goles</p>
            <p className="text-[10px] font-black text-slate-200 tabular-nums">{stats.gf || 0}:{stats.ga || 0}</p>
          </div>
        </div>
      </div>

      {/* LÍNEA DEL TIEMPO (TIMELINE DE TEMPORADAS) */}
      <div className="land:col-span-5 bg-[#041109]/70 border border-emerald-400/20 rounded-md p-2.5 sm:p-3 shortland:p-2 shadow-xl">
        <p className="text-[8.5px] font-black uppercase tracking-widest text-amber-400 flex items-center gap-1.5 mb-2">
          <Calendar size={12} /> Trayectoria por Temporada
        </p>

        {history.length > 0 ? (
          <div className="space-y-2 max-h-[56vh] overflow-y-auto custom-scrollbar pr-0.5">
            {history.map((h: any, i: number) => {
              const isWc = h.compId === 'C2' || Boolean(h.isWcChampion);
              const isWcChamp = Boolean(h.isWcChampion);
              const isChamp = h.position === 1 || isWcChamp;
              const isPromo = !isWc && (h.promoted || (h.position <= 3 && h.div === 2));
              return (
                <div
                  key={i}
                  className={`rounded-sm p-2 border transition-all ${
                    isWcChamp
                      ? 'bg-cyan-500/10 border-cyan-400/45'
                      : isChamp
                      ? 'bg-yellow-500/10 border-yellow-500/35'
                      : isPromo
                      ? 'bg-emerald-500/10 border-emerald-500/35'
                      : 'bg-black/35 border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-slate-800 text-amber-300 border border-white/10">
                        Temporada {h.season}
                      </span>
                      <h4 className="text-[11px] font-black uppercase italic text-white mt-1 leading-tight break-words">
                        {h.teamName}
                      </h4>
                      <p className="text-[8.5px] font-bold text-slate-400 leading-tight break-words">
                        {isWc
                          ? 'Copa del Mundo · Selección'
                          : `${h.compName || 'Liga'} · ${h.div === 3 ? '3ª División' : h.div === 2 ? '2ª División' : '1ª División'}`}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span className={`text-xs font-black italic tabular-nums ${isWcChamp ? 'text-cyan-300' : isChamp ? 'text-yellow-400' : 'text-emerald-400'}`}>
                        {isWcChamp ? '1º' : (h.position ? `${h.position}º` : '—')}
                      </span>
                      <p className="text-[8px] font-bold text-slate-400">
                        {h.pts ? `${h.pts} pts · ` : ''}Rep {h.repAfter || '—'}
                      </p>
                    </div>
                  </div>

                  {/* Logros destacados de la temporada */}
                  <div className="mt-1.5 pt-1.5 border-t border-white/10 flex flex-wrap gap-1">
                    {isWcChamp && (
                      <span className="text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 flex items-center gap-1">
                        <Globe size={9} /> Campeón del Mundo
                      </span>
                    )}
                    {isChamp && !isWc && (
                      <span className="text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-yellow-500/20 text-yellow-300 border border-yellow-500/30 flex items-center gap-1">
                        <Trophy size={9} /> Campeón
                      </span>
                    )}
                    {isPromo && !isChamp && (
                      <span className="text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                        <FmPromotionArrowIcon size={10} className="text-emerald-300" /> Ascenso
                      </span>
                    )}
                    {h.clResult && (
                      <span className="text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-blue-500/20 text-blue-300 border border-blue-500/30 flex items-center gap-1">
                        <Award size={9} /> {h.clResult}
                      </span>
                    )}
                    {h.ncResult && (
                      <span className="text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-teal-500/20 text-teal-300 border border-teal-500/30 flex items-center gap-1">
                        <Trophy size={9} /> {h.ncResult}
                      </span>
                    )}
                    {h.objectivesMet >= 2 && (
                      <span className="text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                        <CheckCircle size={9} /> Obj. ({h.objectivesMet}/{h.objectivesTotal || 3})
                      </span>
                    )}
                    {h.fired && (
                      <span className="text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-red-500/20 text-red-300 border border-red-500/30">
                        Cese de club
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-4 bg-black/25 rounded-sm border border-white/10">
            <Trophy size={22} className="text-slate-600 mx-auto mb-1" />
            <p className="text-[9.5px] font-bold text-slate-300">Primera temporada en curso.</p>
            <p className="text-[8px] font-bold text-slate-500 mt-0.5">Tus logros aparecerán al cierre de campaña.</p>
          </div>
        )}
      </div>
    </div>
  );

  if (isModal) {
    return (
      <div className="fixed inset-0 z-[70] bg-[#030c06]/55 flex items-center justify-center p-2 sm:p-3 shortland:p-1.5">
        <motion.div
          initial={{ scale: 0.96, y: 8, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.96, opacity: 0 }}
          transition={{ duration: 0.12 }}
          role="dialog"
          aria-modal="true"
          aria-label="Perfil y Rango de Leyenda"
          className="w-full max-w-md land:max-w-3xl max-h-[94dvh] overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar bg-[#06180d]/82 sim-modal-shell border border-emerald-400/30 rounded-md p-2.5 sm:p-3.5 shortland:p-2 shadow-2xl"
        >
          {content}
        </motion.div>
      </div>
    );
  }

  return content;
};
