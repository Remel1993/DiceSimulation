import React from 'react';
import { Dumbbell, Zap, Dices, BatteryCharging, RefreshCw } from 'lucide-react';
import { peCostFor, sameDist } from '@/lib/career';
import {
  getFatigueStatus,
  getFatigueArrow,
  FATIGUE_BASE_WEEKLY_RECOVERY,
  FATIGUE_REST_RECOVERY,
  FATIGUE_ROTATION_RELIEF
} from '@/lib/careerFatigue';
import {
  FmTacticsIcon,
  FmAttIcon,
  FmDefIcon,
  FmOportIcon,
  FmImmunityShieldIcon
} from '@/components/ui/FmIcons';
import { Panel } from './CareerSharedUI';

export interface CareerSquadTabProps {
  totalTeamStrength: number;
  base: { att: number; opp: number; def: number };
  options: Array<{ att: number; opp: number; def: number }>;
  career: any;
  onSetTactic: (dist: { att: number; opp: number; def: number }) => void;
  team: any;
  tier: number;
  Shield: React.ComponentType<any>;
  isWcEliminated: boolean;
  hasTrainedThisMatchday: boolean;
  onOpenTrainingModal: () => void;
  onOpenDrillModal: () => void;
  onToggleRotation?: (() => void) | null;
  onRestSquad?: (() => void) | null;
}

export const CareerSquadTab: React.FC<CareerSquadTabProps> = ({
  totalTeamStrength,
  base,
  options,
  career,
  onSetTactic,
  team,
  tier,
  Shield,
  isWcEliminated,
  hasTrainedThisMatchday,
  onOpenTrainingModal,
  onOpenDrillModal,
  onToggleRotation = null,
  onRestSquad = null
}) => {
  const fatigueStatus = getFatigueStatus(career?.fatigue);
  const fatigueArrow = getFatigueArrow(fatigueStatus.score);
  const rotationActive = Boolean(career?.fatigueRotationActive);
  const fatigueBarClass =
    fatigueStatus.tier === 'critical'
      ? 'bg-gradient-to-r from-rose-600 to-red-400'
      : fatigueStatus.tier === 'loaded'
      ? 'bg-gradient-to-r from-amber-500 to-orange-400'
      : fatigueStatus.tier === 'normal'
      ? 'bg-gradient-to-r from-sky-500 to-cyan-400'
      : 'bg-gradient-to-r from-emerald-500 to-green-400';

  return (
    <div className='grid grid-cols-1 land:grid-cols-12 gap-2 items-start'>
      <Panel className='land:col-span-5 p-2.5 shortland:p-2 space-y-2 shortland:space-y-1.5'>
        <div className='flex items-center justify-between gap-2'>
          <div className='min-w-0'>
            <p className='text-[9.5px] sm:text-[10px] font-black uppercase tracking-widest text-amber-400 leading-tight break-words'>
              Pizarra Táctica · {totalTeamStrength} Pts Fuerza
            </p>
            <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-0.5'>
              Distribución Táctica Libre
            </h3>
          </div>
          <div className='w-8 h-8 rounded-sm bg-amber-500/20 text-amber-300 flex items-center justify-center border border-amber-500/35 shrink-0'>
            <FmTacticsIcon size={18} className='text-amber-300' />
          </div>
        </div>

        <div className='bg-black/35 rounded-sm p-2 border border-white/10'>
          <p className='text-[10px] font-semibold text-slate-200 leading-snug'>
            Total a distribuir: <strong className='text-amber-300'>{base.att} + {base.opp} + {base.def} = {totalTeamStrength} pts</strong> (máx. 5-5-4).
          </p>
        </div>

        <div className='grid grid-cols-3 gap-1.5'>
          {options.map(o => {
            const active = sameDist(career.tactic || base, o);
            return (
              <button
                key={`${o.att}-${o.opp}-${o.def}`}
                onClick={() => onSetTactic(o)}
                className={`py-2 shortland:py-1.5 rounded-sm border text-center transition-all active:scale-95 shadow cursor-pointer ${
                  active ? 'bg-[#241c09] border-amber-400/55 text-amber-200 font-black' : 'bg-[#041109]/85 hover:bg-slate-800 border-white/15 text-white'
                }`}
              >
                <p className='text-sm font-black italic tabular-nums leading-tight'>{o.att}-{o.opp}-{o.def}</p>
                <p className={`text-[9px] font-black uppercase tracking-wider ${active ? 'text-amber-300' : 'text-slate-300'}`}>ATT · OPP · DEF</p>
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel className='land:col-span-7 p-2.5 shortland:p-2 space-y-2 shortland:space-y-1.5'>
        <div className='flex items-center justify-between gap-2'>
          <div className='flex items-center gap-2 min-w-0'>
            <div className='shrink-0 p-1 rounded-sm bg-black/45 border border-white/10'>
              <Shield
                color1={team?.color1}
                color2={team?.color2}
                initial={team?.name}
                size='xs'
                isFlag={team?.isFlag}
              />
            </div>
            <div className='min-w-0'>
              <div className='flex items-center gap-1.5 flex-wrap'>
                <span className='text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-amber-500/20 text-amber-300 border border-amber-500/35'>
                  Tier {tier}
                </span>
                <p className='text-[9.5px] font-black uppercase tracking-widest text-emerald-400'>
                  {career.pe} PE Disponibles
                </p>
              </div>
              <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-0.5 leading-tight break-words'>
                {team?.name} · Atributos ({totalTeamStrength} pts)
              </h3>
            </div>
          </div>
          <div className='w-8 h-8 rounded-sm bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/35 shrink-0'>
            <Dumbbell size={15} />
          </div>
        </div>

        {/* Estado Físico y Fatiga */}
        <div
          data-testid='career-fatigue-card'
          className='bg-[#041109]/85 rounded-sm p-2.5 border border-white/10 space-y-2'
        >
          <div className='flex items-center justify-between gap-2 flex-wrap'>
            <div className='flex items-center gap-1.5 min-w-0'>
              <BatteryCharging
                size={14}
                className={
                  fatigueStatus.tier === 'critical'
                    ? 'text-rose-400 shrink-0'
                    : fatigueStatus.tier === 'loaded'
                    ? 'text-amber-300 shrink-0'
                    : fatigueStatus.tier === 'normal'
                    ? 'text-sky-300 shrink-0'
                    : 'text-emerald-300 shrink-0'
                }
              />
              <span className='text-[9.5px] font-black uppercase tracking-wider text-slate-300'>
                Estado Físico y Fatiga:
              </span>
              <span
                className={`text-[10.5px] font-black italic tabular-nums ${
                  fatigueStatus.tier === 'critical'
                    ? 'text-rose-400'
                    : fatigueStatus.tier === 'loaded'
                    ? 'text-amber-300'
                    : fatigueStatus.tier === 'normal'
                    ? 'text-sky-300'
                    : 'text-emerald-300'
                }`}
              >
                {fatigueStatus.score}% · {fatigueStatus.label}
              </span>
              <img
                src={fatigueArrow.src}
                alt={fatigueArrow.label}
                title={`${fatigueStatus.score}% · ${fatigueArrow.label}`}
                data-testid='career-fatigue-arrow'
                className='w-4 h-4 sm:w-[18px] sm:h-[18px] rounded-full object-contain shrink-0 select-none'
              />
            </div>
            {career?.lastFatigueEvent?.reason && (
              <span className='text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-black/45 text-slate-300 border border-white/10'>
                {career.lastFatigueEvent.reason}
              </span>
            )}
          </div>

          <div className='h-1.5 w-full bg-slate-800 rounded-xs overflow-hidden'>
            <div
              className={`h-full rounded-xs transition-all duration-500 ${fatigueBarClass}`}
              style={{ width: `${Math.max(4, fatigueStatus.score)}%` }}
            />
          </div>

          <p className='text-[9.5px] font-semibold text-slate-300 leading-snug'>
            {fatigueStatus.description}
          </p>

          {!isWcEliminated && (onRestSquad || onToggleRotation) && (
            <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5'>
              {onRestSquad && (
                <button
                  type='button'
                  data-testid='squad-rest-btn'
                  data-sfx='action'
                  onClick={onRestSquad}
                  disabled={hasTrainedThisMatchday || fatigueStatus.score <= 0}
                  className='w-full px-2.5 py-1.5 rounded-sm bg-emerald-950/70 hover:bg-emerald-900/75 border border-emerald-400/40 disabled:opacity-40 disabled:pointer-events-none text-emerald-200 text-[9.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer'
                >
                  <BatteryCharging size={12} />
                  <span>
                    {hasTrainedThisMatchday
                      ? 'Descanso / Entreno hecho'
                      : `Descansar (-${FATIGUE_REST_RECOVERY}% Fatiga)`}
                  </span>
                </button>
              )}

              {onToggleRotation && (
                <button
                  type='button'
                  data-testid='squad-rotation-btn'
                  data-sfx='action'
                  onClick={onToggleRotation}
                  title={`Se mantiene activa en cada partido hasta que la desactives (-1 ATT y -${FATIGUE_ROTATION_RELIEF}% fatiga tras el encuentro)`}
                  className={`w-full px-2.5 py-1.5 rounded-sm border text-[9.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer ${
                    rotationActive
                      ? 'bg-sky-600/35 hover:bg-sky-600/45 border-sky-300/70 text-white shadow-sm'
                      : 'bg-slate-800/85 hover:bg-slate-700/85 border-white/15 text-slate-200'
                  }`}
                >
                  <RefreshCw size={12} className={rotationActive ? 'text-sky-200' : 'text-slate-300'} />
                  <span>
                    {rotationActive
                      ? `Rotación Activa · Fija (-1 ATT · -${FATIGUE_ROTATION_RELIEF}% Fat.)`
                      : `Rotar Titulares (-1 ATT · -${FATIGUE_ROTATION_RELIEF}% Fat.)`}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        {isWcEliminated ? (
          <p className='text-[10px] font-bold text-amber-300 bg-amber-950/35 rounded-sm px-2.5 py-2 border border-amber-500/25 leading-snug'>
            Tu selección ya concluyó su participación en esta Copa del Mundo. El entrenamiento está deshabilitado hasta el cierre de temporada.
          </p>
        ) : (
          <>
            <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5'>
              <button
                onClick={onOpenTrainingModal}
                className='w-full cn-primary-cta py-2 px-2.5 rounded-sm text-[10px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
              >
                <Zap size={13} /> Abrir Entrenamiento (PE)
              </button>

              <button
                onClick={onOpenDrillModal}
                disabled={hasTrainedThisMatchday}
                className='w-full px-2.5 py-2 rounded-sm bg-[#221808]/95 hover:bg-[#33240c] border border-amber-400/45 disabled:opacity-35 disabled:pointer-events-none text-amber-200 text-[10px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer'
              >
                <Dices size={13} /> {hasTrainedThisMatchday ? 'Entreno 1D6 Hecho' : 'Dado Semanal (1D6)'}
              </button>
            </div>

            <p className='text-[9.5px] font-semibold text-slate-300 bg-black/35 rounded-sm px-2 py-1.5 border border-white/10 leading-snug'>
              {hasTrainedThisMatchday
                ? 'Sesión semanal de esta jornada completada.'
                : `1D6 semanal (+4% a +8% fatiga): 1 (+2 PE), 2 (+1 PE), 3-5 (Neutro), 6 (Lesión + Inmunidad 3 sem.). Descansar reduce -${FATIGUE_REST_RECOVERY}% y cada semana normal recupera -${FATIGUE_BASE_WEEKLY_RECOVERY}% base.`}
            </p>
          </>
        )}

        {career.medicalImmunityWeeks > 0 && (
          <div className='bg-emerald-950/45 border border-emerald-500/35 rounded-sm p-2 flex items-center gap-2'>
            <FmImmunityShieldIcon size={16} className='text-emerald-400 shrink-0' />
            <p className='text-[10px] font-bold text-emerald-200 leading-tight'>
              <strong className='text-white uppercase'>Inmunidad Médica:</strong> Protegido contra lesiones durante {career.medicalImmunityWeeks} jornada{career.medicalImmunityWeeks > 1 ? 's' : ''}.
            </p>
          </div>
        )}

        <div className='grid grid-cols-1 sm:grid-cols-3 gap-1.5'>
          {[
            { key: 'att', label: 'Ataque (ATT)', cap: 5, Icon: FmAttIcon, iconClass: 'text-rose-400', labelClass: 'text-rose-300' },
            { key: 'opp', label: 'Ocasiones (OPP)', cap: 5, Icon: FmOportIcon, iconClass: 'text-sky-400', labelClass: 'text-sky-300' },
            { key: 'def', label: 'Defensa (DEF)', cap: 4, Icon: FmDefIcon, iconClass: 'text-emerald-400', labelClass: 'text-emerald-300' }
          ].map(a => {
            const val = team?.[a.key] || 0;
            const cost = peCostFor(val);
            const capped = val >= a.cap;
            const StatIcon = a.Icon;
            const canAfford = !capped && (career?.pe || 0) >= cost;
            const missingPe = Math.max(0, cost - (career?.pe || 0));
            return (
              <div key={a.key} className='flex sm:flex-col items-center sm:items-stretch justify-between gap-2 bg-[#041109]/85 rounded-sm px-2.5 py-2 border border-white/10'>
                <div className='flex sm:items-center sm:justify-between items-center gap-1.5 min-w-0'>
                  <p className={`text-[9.5px] font-black uppercase tracking-wider leading-tight break-words flex items-center gap-1.5 ${a.labelClass}`}>
                    <StatIcon size={14} className={a.iconClass} />
                    <span>{a.label}</span>
                  </p>
                  <p className='text-sm font-black italic text-white tabular-nums shrink-0'>{val}<span className='text-[10px] text-slate-300 font-bold'>/{a.cap}</span></p>
                </div>
                <span
                  className={`px-2 py-1 rounded-xs text-[9px] font-black uppercase tracking-wider border text-center shrink-0 tabular-nums ${
                    capped
                      ? 'bg-amber-500/15 text-amber-300 border-amber-400/35'
                      : canAfford
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35'
                      : 'bg-black/40 text-slate-400 border-white/10'
                  }`}
                >
                  {capped ? 'Al tope' : canAfford ? `Listo · ${cost} PE` : `Faltan ${missingPe} PE`}
                </span>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
};
