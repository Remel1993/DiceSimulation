import React from 'react';
import { motion } from 'motion/react';
import {
  Target,
  Award,
  AlertTriangle,
  CheckCircle,
  Dumbbell,
  Zap,
  BarChart3,
  MessageCircle,
  Activity
} from 'lucide-react';
import { BOARD_STRICTNESS_OPTIONS, type BoardStrictness } from '@/lib/career';
import {
  LOCKER_ROOM_TALK_OPTIONS,
  MORALE_TALK_COOLDOWN_MATCHES,
  getLockerRoomTalkBoost,
  type LockerRoomTalkTone
} from '@/lib/careerMorale';
import {
  FmManagerIcon,
  FmLossCrossIcon,
  FmDismissalWarningIcon,
  FmLockerIcon,
  FmTacticsIcon,
  FmBriefcaseIcon
} from '@/components/ui/FmIcons';
import { CareerLegendProfile } from '@/components/CareerLegendProfile';
import { CareerClubXray } from './CareerClubXray';
import { CareerPromisesCard } from './CareerPromisesCard';
import { CareerTraitsPanel } from './CareerTraitsPanel';
import { Panel } from './CareerSharedUI';
import type { PromiseKind } from '@/lib/careerPromises';
import type { ManagerTraitId } from '@/lib/careerTraits';

export interface CareerObjectivesTabProps {
  career: any;
  team: any;
  careerSubTab: 'objectives' | 'club' | 'legend';
  setCareerSubTab: (sub: 'objectives' | 'club' | 'legend') => void;
  coreMet: number;
  coreObjectives: any[];
  boardConfidence: { score: number; badge: string };
  isNationalCareer: boolean;
  divisionLabel?: string;
  base?: { att: number; opp: number; def: number };
  effectiveTactic?: { att: number; opp: number; def: number };
  activeInjury?: { label?: string; penalty?: number; fromExtremeFatigue?: boolean } | null;
  onSetBoardStrictness?: (strictness: BoardStrictness) => void;
  moraleStatus: any;
  moraleArrow: { src: string; label: string };
  moraleMods: any;
  fatigueStatus?: any;
  fatigueArrow?: { src: string; label: string };
  fatigueMods?: any;
  onMoraleTalk?: ((tone?: LockerRoomTalkTone) => void) | null;
  objectives: any[];
  position: number;
  standings: any[];
  onOpenTrainingModal: () => void;
  onOpenSquadTab: () => void;
  onOpenTableTab: () => void;
  onOpenJobsTab: () => void;
  onOpenArchiveModal: () => void;
  onOpenDeleteCareerModal: () => void;
  onStartPromise?: (kind: PromiseKind) => void;
  onDismissResolvedPromise?: () => void;
  onToggleTrait?: (traitId: ManagerTraitId) => void;
  pastCareersCount: number;
  ui: any;
}

export const CareerObjectivesTab: React.FC<CareerObjectivesTabProps> = ({
  career,
  team,
  careerSubTab,
  setCareerSubTab,
  coreMet,
  coreObjectives,
  boardConfidence,
  isNationalCareer,
  divisionLabel = 'Liga',
  base,
  effectiveTactic,
  activeInjury = null,
  onSetBoardStrictness,
  moraleStatus,
  moraleArrow,
  moraleMods,
  fatigueStatus,
  fatigueArrow,
  fatigueMods,
  onMoraleTalk,
  objectives,
  position,
  standings,
  onOpenTrainingModal,
  onOpenSquadTab,
  onOpenTableTab,
  onOpenJobsTab,
  onOpenArchiveModal,
  onOpenDeleteCareerModal,
  onStartPromise,
  onDismissResolvedPromise,
  onToggleTrait,
  pastCareersCount,
  ui
}) => (
  <div className='space-y-2.5 shortland:space-y-1.5'>
    <div className='grid grid-cols-3 gap-1 p-1 shortland:p-0.5 bg-[#041109]/90 rounded-md border border-emerald-400/20'>
      <button
        onClick={() => setCareerSubTab('objectives')}
        className={`py-1.5 shortland:py-1 px-1.5 rounded-sm text-[9.5px] sm:text-[10px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 cursor-pointer border ${
          careerSubTab === 'objectives'
            ? 'bg-[#241c09] text-amber-200 border-amber-400/45 shadow-sm'
            : 'text-slate-300 border-transparent hover:bg-white/5'
        }`}
      >
        <Target size={11} className='shrink-0' /> <span className='truncate'>Objetivos ({coreMet}/{coreObjectives.length})</span>
      </button>
      <button
        type='button'
        data-testid='career-subtab-club-xray'
        onClick={() => setCareerSubTab('club')}
        className={`py-1.5 shortland:py-1 px-1.5 rounded-sm text-[9.5px] sm:text-[10px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 cursor-pointer border ${
          careerSubTab === 'club'
            ? 'bg-[#241c09] text-amber-200 border-amber-400/45 shadow-sm'
            : 'text-slate-300 border-transparent hover:bg-white/5'
        }`}
      >
        <Activity size={11} className='shrink-0' /> <span className='truncate'>Gestión</span>
      </button>
      <button
        onClick={() => setCareerSubTab('legend')}
        className={`py-1.5 shortland:py-1 px-1.5 rounded-sm text-[9.5px] sm:text-[10px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1 cursor-pointer border ${
          careerSubTab === 'legend'
            ? 'bg-[#241c09] text-amber-200 border-amber-400/45 shadow-sm'
            : 'text-slate-300 border-transparent hover:bg-white/5'
        }`}
      >
        <Award size={11} className='shrink-0' /> <span className='truncate'>Leyenda</span>
      </button>
    </div>

    {careerSubTab === 'objectives' && (
      <div className='space-y-2.5 shortland:space-y-1.5'>
        {/* CABECERA Y PANEL DE CONFIANZA DE LA DIRECTIVA */}
        <Panel className='p-2.5 sm:p-3 shortland:p-2 space-y-2 shortland:space-y-1.5 bg-gradient-to-br from-[#06180d] via-[#041109] to-amber-950/25 border-amber-500/35'>
          <div className='flex items-center justify-between gap-2'>
            <div className='min-w-0'>
              <div className='flex items-center gap-2 flex-wrap text-[9.5px] font-black uppercase tracking-wider'>
                <span className='text-amber-300'>
                  Temporada {career.season} · {team?.name}
                </span>
                <span className='text-slate-500'>·</span>
                <span className='text-slate-200'>
                  {coreMet}/{coreObjectives.length} En Ruta
                </span>
              </div>
              <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-0.5 leading-tight'>
                Centro de Objetivos y Directiva
              </h3>
            </div>
            <div className='w-8 h-8 rounded-sm bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0 border border-amber-500/35'>
              <FmManagerIcon size={17} className='text-amber-300' />
            </div>
          </div>

          <div className='grid grid-cols-1 land:grid-cols-12 gap-2'>
            <div className={`${onSetBoardStrictness ? 'land:col-span-7' : 'land:col-span-12'} bg-[#041109]/85 rounded-sm p-2.5 shortland:p-2 border border-white/10 space-y-1.5`}>
              <div className='flex items-center justify-between gap-2'>
                <div>
                  <p className='text-[9.5px] font-black uppercase tracking-widest text-slate-300'>
                    Confianza de la Directiva
                  </p>
                  <h4 className={`text-sm sm:text-base font-black italic mt-0.5 ${
                    boardConfidence.score >= 85 ? 'text-emerald-400' :
                    boardConfidence.score >= 70 ? 'text-sky-400' :
                    boardConfidence.score >= 50 ? 'text-amber-400' : 'text-red-400'
                  }`}>
                    {boardConfidence.score}% · {boardConfidence.badge}
                  </h4>
                </div>
                <p className='text-[9.5px] font-bold text-slate-200 text-right max-w-[155px] leading-tight'>
                  {career.fired ? (
                    <span className='inline-flex items-center justify-end gap-1 text-rose-300'>
                      <FmLossCrossIcon size={11} className='text-rose-400 shrink-0' />
                      <span>Cese ejecutado</span>
                    </span>
                  ) : boardConfidence.score >= 85 ? 'Puesto seguro y respaldado' :
                   boardConfidence.score >= 70 ? 'Respaldo sólido de la directiva' :
                   boardConfidence.score >= 50 ? 'Bajo observación deportiva' : (
                    <span className='inline-flex items-center justify-end gap-1 text-rose-300'>
                      <FmDismissalWarningIcon size={11} className='text-rose-400 shrink-0' />
                      <span>Riesgo de despido</span>
                    </span>
                  )}
                </p>
              </div>

              <div className='h-2 w-full bg-slate-800 rounded-xs overflow-hidden'>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${boardConfidence.score}%` }}
                  className={`h-full rounded-xs ${
                    boardConfidence.score >= 85
                      ? 'bg-gradient-to-r from-emerald-500 to-green-400'
                      : boardConfidence.score >= 70
                      ? 'bg-gradient-to-r from-sky-500 to-cyan-400'
                      : boardConfidence.score >= 50
                      ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                      : 'bg-gradient-to-r from-red-500 to-rose-400'
                  }`}
                />
              </div>

              <p className='text-[10px] font-semibold text-slate-300 leading-snug'>
                Evalúa los <strong>{coreObjectives.length} pilares</strong> ({isNationalCareer ? 'Mundial, Victorias y Prestigio' : 'Liga, Victorias, Desarrollo y Prestigio'}) para decidir continuidad y ofertas.
              </p>
            </div>

            {onSetBoardStrictness && (() => {
              const isStrictnessLocked = Boolean(
                career.fired ||
                career.activeUltimatum ||
                career.pendingUltimatumModal ||
                (Array.isArray(career.seasonLog) && career.seasonLog.length > 0)
              );
              return (
                <div className='land:col-span-5 bg-[#041109]/85 rounded-sm p-2.5 shortland:p-2 border border-white/10 flex flex-col justify-between gap-1.5'>
                  <div>
                    <div className='flex items-center justify-between gap-1.5 flex-wrap'>
                      <p className='text-[9.5px] font-black uppercase tracking-widest text-amber-300'>
                        Exigencia de Directiva
                      </p>
                      {isStrictnessLocked && (
                        <span className='text-[9px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-amber-500/15 text-amber-200 border border-amber-400/30'>
                          {career.activeUltimatum || career.pendingUltimatumModal ? 'Ultimátum activo' : 'Bloqueado en curso'}
                        </span>
                      )}
                    </div>
                    <p className='text-[10px] font-semibold text-slate-300 mt-0.5 leading-snug'>
                      {BOARD_STRICTNESS_OPTIONS.find(o => o.id === (career.boardStrictness || 'exigente'))?.shortDesc}
                    </p>
                  </div>
                  <div className='grid grid-cols-3 gap-1 shrink-0'>
                    {BOARD_STRICTNESS_OPTIONS.map(opt => {
                      const active = (career.boardStrictness || 'exigente') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type='button'
                          disabled={isStrictnessLocked}
                          title={isStrictnessLocked ? 'Solo puedes cambiar la exigencia en pretemporada sin ultimátum activo' : undefined}
                          onClick={() => onSetBoardStrictness(opt.id)}
                          className={`px-1.5 py-1.5 rounded-sm text-[9.5px] font-black uppercase tracking-wider border transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                            !isStrictnessLocked ? 'cursor-pointer' : ''
                          } ${
                            active
                              ? opt.id === 'implacable'
                                ? 'bg-[#2b0c14] text-rose-200 border-rose-400/55'
                                : opt.id === 'exigente'
                                ? 'bg-[#241c09] text-amber-200 border-amber-400/55'
                                : 'bg-[#0c321c] text-emerald-200 border-emerald-400/55'
                              : 'bg-black/45 text-slate-300 border-white/15 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        </Panel>

        {/* MORAL DEL VESTUARIO Y CHARLA DE VESTUARIO */}
        <Panel
          data-testid='career-morale-card'
          className='p-2.5 sm:p-3 shortland:p-2 space-y-2 border-emerald-400/25 bg-gradient-to-br from-[#06180d] via-[#041109] to-sky-950/20'
        >
          <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-2'>
            <div className='min-w-0'>
              <p className='text-[9.5px] font-black uppercase tracking-widest text-slate-300 flex items-center gap-1.5'>
                <FmLockerIcon size={13} className='text-sky-300' />
                <span>Clima Interno · Moral del Vestuario</span>
              </p>
              <div className='flex items-center gap-2 flex-wrap mt-0.5'>
                <div className='flex items-center gap-1.5 shrink-0'>
                  <h4 className={`text-sm sm:text-base font-black italic ${
                    moraleStatus.tier === 'euphoric'
                      ? 'text-amber-300'
                      : moraleStatus.tier === 'high'
                      ? 'text-emerald-400'
                      : moraleStatus.tier === 'stable'
                      ? 'text-sky-300'
                      : moraleStatus.tier === 'tense'
                      ? 'text-orange-300'
                      : 'text-rose-400'
                  }`}>
                    {moraleStatus.score}% · {moraleStatus.label}
                  </h4>
                  <img
                    src={moraleArrow.src}
                    alt={moraleArrow.label}
                    title={`${moraleStatus.score}% · ${moraleArrow.label}`}
                    data-testid='career-morale-arrow'
                    className='w-4 h-4 sm:w-[18px] sm:h-[18px] rounded-full object-contain shrink-0 select-none'
                  />
                </div>
                {career.lastMoraleEvent?.reason && (
                  <span className={`text-[9.5px] font-black px-1.5 py-0.5 rounded-xs border ${
                    (career.lastMoraleEvent.delta || 0) >= 0
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                      : 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                  }`}>
                    {(career.lastMoraleEvent.delta || 0) > 0 ? `+${career.lastMoraleEvent.delta}` : career.lastMoraleEvent.delta}% · {career.lastMoraleEvent.reason}
                  </span>
                )}
                {career.pendingMoraleTalk && (
                  <span className='text-[9px] font-black uppercase px-1.5 py-0.5 rounded-xs border bg-sky-500/20 text-sky-200 border-sky-400/40'>
                    {career.pendingMoraleTalk.label} activa
                  </span>
                )}
                {(career.ultimoAlientoCooldown || 0) > 0 && (
                  <span className='text-[9.5px] font-black px-1.5 py-0.5 rounded-xs border bg-amber-500/15 text-amber-300 border-amber-500/35'>
                    Último Aliento en enfriamiento ({career.ultimoAlientoCooldown} part.)
                  </span>
                )}
              </div>
            </div>

            {onMoraleTalk && (
              <div className='text-right shrink-0'>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-xs border text-[9px] font-black uppercase tracking-wider ${
                  (career.moraleTalkCooldown || 0) > 0
                    ? 'bg-slate-800/80 text-slate-300 border-white/15'
                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40'
                }`}>
                  <MessageCircle size={11} />
                  {(career.moraleTalkCooldown || 0) > 0
                    ? `Charla en ${career.moraleTalkCooldown} part.`
                    : `Charla gratis · 0 PE (enfr. ${MORALE_TALK_COOLDOWN_MATCHES}p)`}
                </span>
              </div>
            )}
          </div>

          {onMoraleTalk && (
            <div className='grid grid-cols-1 sm:grid-cols-3 gap-1.5'>
              {LOCKER_ROOM_TALK_OPTIONS.map(opt => {
                const boost = getLockerRoomTalkBoost(moraleStatus.score, opt.tone);
                const disabled =
                  (career.moraleTalkCooldown || 0) > 0 ||
                  Boolean(career.fired) ||
                  (moraleStatus.score >= 100 && opt.tone === 'motivate');
                const toneClasses =
                  opt.tone === 'demand'
                    ? 'bg-amber-950/55 hover:bg-amber-900/65 border-amber-400/40 text-amber-100'
                    : opt.tone === 'calm'
                    ? 'bg-sky-950/55 hover:bg-sky-900/65 border-sky-400/40 text-sky-100'
                    : 'bg-emerald-950/60 hover:bg-emerald-900/65 border-emerald-400/45 text-emerald-100';
                return (
                  <button
                    key={opt.tone}
                    type='button'
                    data-testid={opt.tone === 'motivate' ? 'morale-talk-btn' : `morale-talk-btn-${opt.tone}`}
                    data-sfx='action'
                    onClick={() => onMoraleTalk(opt.tone)}
                    disabled={disabled}
                    title={opt.effectHint}
                    className={`p-2 rounded-sm border text-left transition-all active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none cursor-pointer flex flex-col justify-between gap-1 ${toneClasses}`}
                  >
                    <div className='flex items-center justify-between gap-1'>
                      <span className='text-[9.5px] font-black uppercase italic leading-tight'>{opt.title}</span>
                      <span className='text-[9px] font-black px-1 py-0.5 rounded-xs bg-black/45 border border-white/15 tabular-nums shrink-0'>
                        +{boost}% · 0 PE
                      </span>
                    </div>
                    <p className='text-[8.5px] font-semibold text-slate-300 leading-snug'>
                      {opt.shortTag} · {opt.effectHint}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          <div className='h-2 w-full bg-slate-800 rounded-xs overflow-hidden'>
            <div
              className={`h-full rounded-xs transition-all duration-500 ${
                moraleStatus.tier === 'euphoric'
                  ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                  : moraleStatus.tier === 'high'
                  ? 'bg-gradient-to-r from-emerald-500 to-green-400'
                  : moraleStatus.tier === 'stable'
                  ? 'bg-gradient-to-r from-sky-500 to-cyan-400'
                  : moraleStatus.tier === 'tense'
                  ? 'bg-gradient-to-r from-orange-500 to-amber-400'
                  : 'bg-gradient-to-r from-rose-600 to-red-400'
              }`}
              style={{ width: `${Math.max(4, moraleStatus.score)}%` }}
            />
          </div>

          <p className='text-[10px] font-semibold text-slate-300 leading-snug'>
            {moraleMods.protectedFromStatPenalty
              ? 'Vestuario en crisis (club modesto): -1 OPP en derbis y duelos directos, +4% desgaste físico y -5 pts confianza directiva.'
              : moraleMods.crisisDefPenalty > 0
              ? 'Castigo activo por crisis: -1 DEF temporal, +4% desgaste físico y presión directiva hasta superar el 20% de moral.'
              : moraleMods.blockedByFatigue
              ? 'Moral eufórica, pero Último Aliento está bloqueado por fatiga (>=66%). Descansa o rota la plantilla para reactivarlo.'
              : moraleMods.euphoricSustainedBonus
              ? 'Euforia Máxima (>=90%): Último Aliento listo, +4 respaldo directivo y -3% desgaste físico por partido.'
              : moraleStatus.hasUltimoAliento && !moraleMods.rerollAvailable && (career.ultimoAlientoCooldown || 0) > 0
              ? `Vestuario eufórico (+1 intento disponible en ${career.ultimoAlientoCooldown} partido${career.ultimoAlientoCooldown > 1 ? 's' : ''} por enfriamiento de Último Aliento).`
              : moraleStatus.description}
          </p>
        </Panel>

        {/* LISTA DETALLADA DE OBJETIVOS POR PILARES */}
        <div className='grid grid-cols-1 land:grid-cols-2 gap-2 shortland:gap-1.5'>
          {objectives.map((obj: any, idx: number) => {
            const isDone = obj.done || obj.status === 'completed';
            const isOnTrack = obj.status === 'on_track';
            const isAtRisk = obj.status === 'at_risk';

            return (
              <Panel
                key={idx}
                className={`p-2.5 shortland:p-2 space-y-1.5 border transition-all ${
                  isDone
                    ? 'border-emerald-500/40 bg-gradient-to-br from-emerald-950/25 to-[#041109]'
                    : isOnTrack
                    ? 'border-sky-500/35 bg-gradient-to-br from-sky-950/25 to-[#041109]'
                    : isAtRisk
                    ? 'border-amber-500/35 bg-gradient-to-br from-amber-950/25 to-[#041109]'
                    : 'border-red-500/35 bg-gradient-to-br from-red-950/25 to-[#041109]'
                }`}
              >
                <div className='flex items-start justify-between gap-2'>
                  <div className='min-w-0'>
                    <p className='text-[9.5px] font-black uppercase tracking-wider flex items-center gap-1.5 flex-wrap'>
                      <span className='text-amber-300'>{obj.category}</span>
                      <span className='text-slate-500'>·</span>
                      <span className={
                        obj.priority === 'Crítica'
                          ? 'text-rose-300'
                          : obj.priority === 'Muy Alta'
                          ? 'text-amber-200'
                          : 'text-sky-300'
                      }>
                        {obj.priority}
                      </span>
                      {obj.extra && (
                        <>
                          <span className='text-slate-500'>·</span>
                          <span className='text-cyan-300'>Continental</span>
                        </>
                      )}
                    </p>
                    <h4 className='text-xs font-black uppercase italic text-white mt-0.5 leading-snug'>
                      {obj.label}
                    </h4>
                  </div>

                  <div className='shrink-0 text-right'>
                    <div className={`px-2 py-0.5 rounded-xs text-[9.5px] font-black uppercase tracking-wider flex items-center gap-1 ${
                      isDone
                        ? 'bg-emerald-500 text-slate-950'
                        : isOnTrack
                        ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                        : isAtRisk
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-red-500/20 text-red-300 border border-red-500/30'
                    }`}>
                      {isDone ? <CheckCircle size={10} /> : isAtRisk ? <AlertTriangle size={10} /> : null}
                      {obj.statusLabel}
                    </div>
                  </div>
                </div>

                <div className='bg-black/45 rounded-sm p-2 border border-white/10 space-y-1.5'>
                  <div className='flex items-center justify-between text-[10px] font-bold gap-2'>
                    <span className='text-slate-300 leading-tight break-words'>{obj.detail}</span>
                    <span className='text-amber-400 font-black tabular-nums shrink-0'>
                      {obj.currentValue} / {obj.targetValue}
                    </span>
                  </div>
                  <div className='h-1.5 w-full bg-slate-800 rounded-xs overflow-hidden'>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(5, Math.min(100, obj.progress || 0))}%` }}
                      className={`h-full rounded-xs ${
                        isDone
                          ? 'bg-gradient-to-r from-emerald-500 to-green-400'
                          : isOnTrack
                          ? 'bg-gradient-to-r from-sky-500 to-blue-400'
                          : isAtRisk
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                          : 'bg-gradient-to-r from-red-500 to-rose-400'
                      }`}
                    />
                  </div>
                </div>

                {obj.key === 'development' && (
                  <div className='pt-0.5 flex items-center justify-between gap-2'>
                    <span className='text-[9.5px] font-bold text-slate-300'>
                      {career.pe} PE disponibles
                    </span>
                    <button
                      onClick={onOpenTrainingModal}
                      className='px-2.5 py-1 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 rounded-sm border border-cyan-400/45 text-[9.5px] font-black uppercase italic tracking-wider flex items-center gap-1 active:scale-95 transition-all cursor-pointer'
                    >
                      <Zap size={10} /> Entrenar Plantilla
                    </button>
                  </div>
                )}

                {obj.key === 'position' && (
                  <div className='pt-0.5 flex items-center justify-between gap-2'>
                    <span className='text-[9.5px] font-bold text-slate-300'>
                      Puesto actual: {position ? `${position}º` : '—'} de {standings?.length || 20}
                    </span>
                    <button
                      onClick={onOpenTableTab}
                      className='px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded-sm border border-white/15 text-[9.5px] font-black uppercase italic tracking-wider flex items-center gap-1 active:scale-95 transition-all cursor-pointer'
                    >
                      <BarChart3 size={10} /> Ver Tabla
                    </button>
                  </div>
                )}
              </Panel>
            );
          })}
        </div>

        {/* RETOS CORTOS / PROMESAS */}
        <CareerPromisesCard
          career={career}
          onStartPromise={onStartPromise}
          onDismissResolvedPromise={onDismissResolvedPromise}
        />

        {/* ACCIONES RÁPIDAS DEL MÁNAGER */}
        <Panel className='p-2.5 shortland:p-2 space-y-1.5'>
          <p className='text-[9.5px] font-black uppercase tracking-widest text-slate-300'>
            Accesos Rápidos del Mánager
          </p>
          <div className='grid grid-cols-3 gap-1.5'>
            <button
              onClick={onOpenSquadTab}
              className='p-2 bg-black/35 hover:bg-black/55 rounded-sm border border-white/10 flex flex-col land:flex-row items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer'
            >
              <FmTacticsIcon size={15} className='text-amber-300' />
              <span className='text-[9.5px] font-black uppercase text-white'>Pizarra Táctica</span>
            </button>
            <button
              onClick={onOpenTrainingModal}
              className='p-2 bg-black/35 hover:bg-black/55 rounded-sm border border-white/10 flex flex-col land:flex-row items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer'
            >
              <Dumbbell size={14} className='text-emerald-400 shrink-0' />
              <span className='text-[9.5px] font-black uppercase text-white'>Entrenamiento</span>
            </button>
            <button
              onClick={onOpenJobsTab}
              className='p-2 bg-black/35 hover:bg-black/55 rounded-sm border border-white/10 flex flex-col land:flex-row items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer'
            >
              <FmBriefcaseIcon size={15} className='text-sky-300' />
              <span className='text-[9.5px] font-black uppercase text-white'>Bolsa de Empleo</span>
            </button>
          </div>
        </Panel>
      </div>
    )}

    {careerSubTab === 'club' && fatigueStatus && fatigueArrow && fatigueMods && base && effectiveTactic && (
      <CareerClubXray
        career={career}
        team={team}
        base={base}
        effectiveTactic={effectiveTactic}
        standings={standings}
        divisionLabel={divisionLabel}
        isNationalCareer={isNationalCareer}
        boardConfidence={boardConfidence}
        moraleStatus={moraleStatus}
        moraleArrow={moraleArrow}
        moraleMods={moraleMods}
        fatigueStatus={fatigueStatus}
        fatigueArrow={fatigueArrow}
        fatigueMods={fatigueMods}
        activeInjury={activeInjury}
        onOpenSquadTab={onOpenSquadTab}
        onOpenTrainingModal={onOpenTrainingModal}
      />
    )}

    {careerSubTab === 'legend' && (
      <div className='space-y-2.5 shortland:space-y-1.5'>
        <CareerTraitsPanel
          career={career}
          onToggleTrait={onToggleTrait}
        />
        <CareerLegendProfile
          career={career}
          team={team}
          ui={ui}
          isModal={false}
          onOpenArchiveModal={onOpenArchiveModal}
          onOpenDeleteCareerModal={onOpenDeleteCareerModal}
          pastCareersCount={pastCareersCount}
        />
      </div>
    )}
  </div>
);
