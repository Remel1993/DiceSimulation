import React from 'react';
import { Dumbbell, Zap, Dices } from 'lucide-react';
import { peCostFor, sameDist } from '@/lib/career';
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
  onOpenDrillModal
}) => (
  <div className='grid grid-cols-1 land:grid-cols-12 gap-2 items-start'>
    <Panel className='land:col-span-5 p-2.5 shortland:p-2 space-y-2 shortland:space-y-1.5'>
      <div className='flex items-center justify-between gap-2'>
        <div className='min-w-0'>
          <p className='text-[8.5px] font-black uppercase tracking-widest text-amber-400 leading-tight break-words'>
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
        <p className='text-[9px] font-semibold text-slate-300 leading-snug'>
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
              <p className={`text-[7px] font-black uppercase tracking-wider ${active ? 'text-amber-300/80' : 'text-slate-400'}`}>ATT · OPP · DEF</p>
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
              <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-amber-500/20 text-amber-300 border border-amber-500/35'>
                Tier {tier}
              </span>
              <p className='text-[8.5px] font-black uppercase tracking-widest text-emerald-400'>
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

      {isWcEliminated ? (
        <p className='text-[8.5px] font-bold text-amber-300/90 bg-amber-950/30 rounded-sm px-2.5 py-2 border border-amber-500/25 leading-snug'>
          Tu selección ya concluyó su participación en esta Copa del Mundo. El entrenamiento está deshabilitado hasta el cierre de temporada.
        </p>
      ) : (
        <>
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5'>
            <button
              onClick={onOpenTrainingModal}
              className='w-full cn-primary-cta py-2 px-2.5 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
            >
              <Zap size={13} /> Abrir Entrenamiento (PE)
            </button>

            <button
              onClick={onOpenDrillModal}
              disabled={hasTrainedThisMatchday}
              className='w-full px-2.5 py-2 rounded-sm bg-[#221808]/95 hover:bg-[#33240c] border border-amber-400/45 disabled:opacity-35 disabled:pointer-events-none text-amber-200 text-[9.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer'
            >
              <Dices size={13} /> {hasTrainedThisMatchday ? 'Entreno 1D6 Hecho' : 'Dado Semanal (1D6)'}
            </button>
          </div>

          <p className='text-[8.5px] font-semibold text-slate-400 bg-black/35 rounded-sm px-2 py-1 border border-white/10 leading-snug'>
            {hasTrainedThisMatchday
              ? 'Sesión semanal 1D6 de esta jornada completada.'
              : '1D6 semanal: 1 (+2 PE), 2 (+1 PE), 3-5 (Neutro), 6 (Lesión + Inmunidad 3 sem.).'}
          </p>
        </>
      )}

      {career.medicalImmunityWeeks > 0 && (
        <div className='bg-emerald-950/45 border border-emerald-500/35 rounded-sm p-2 flex items-center gap-2'>
          <FmImmunityShieldIcon size={16} className='text-emerald-400 shrink-0' />
          <p className='text-[8.5px] font-bold text-emerald-200 leading-tight'>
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
          return (
            <div key={a.key} className='flex sm:flex-col items-center sm:items-stretch justify-between gap-2 bg-[#041109]/85 rounded-sm px-2.5 py-2 border border-white/10'>
              <div className='flex sm:items-center sm:justify-between items-center gap-1.5 min-w-0'>
                <p className={`text-[8px] font-black uppercase tracking-wider leading-tight break-words flex items-center gap-1.5 ${a.labelClass}`}>
                  <StatIcon size={14} className={a.iconClass} />
                  <span>{a.label}</span>
                </p>
                <p className='text-sm font-black italic text-white tabular-nums shrink-0'>{val}<span className='text-[8.5px] text-slate-400 font-bold'>/{a.cap}</span></p>
              </div>
              <button
                onClick={onOpenTrainingModal}
                className='px-2 py-1 rounded-xs bg-slate-800 hover:bg-slate-700 text-white text-[8px] font-black uppercase italic tracking-wider border border-white/15 active:scale-95 transition-all cursor-pointer text-center shrink-0'
              >
                {capped ? 'Máximo' : `Subir · ${cost} PE`}
              </button>
            </div>
          );
        })}
      </div>
    </Panel>
  </div>
);
