import React from 'react';
import {
  Activity,
  Award,
  Briefcase,
  Check,
  Flame,
  Lock,
  Shield,
  Trophy
} from 'lucide-react';
import {
  MANAGER_TRAITS_CATALOG,
  getEquippedTraitIds,
  getMaxEquippedTraits,
  type ManagerTraitId
} from '@/lib/careerTraits';
import { Panel } from './CareerSharedUI';

const TRAIT_ICONS: Record<ManagerTraitId, React.ReactNode> = {
  motivator: <Flame size={14} className='text-emerald-300' />,
  fitness_guru: <Activity size={14} className='text-cyan-300' />,
  tactician: <Award size={14} className='text-sky-300' />,
  cup_hunter: <Trophy size={14} className='text-amber-300' />,
  board_whisperer: <Briefcase size={14} className='text-violet-300' />,
  iron_manager: <Shield size={14} className='text-rose-300' />
};

export interface CareerTraitsPanelProps {
  career: any;
  onToggleTrait?: (traitId: ManagerTraitId) => void;
}

export const CareerTraitsPanel: React.FC<CareerTraitsPanelProps> = ({
  career,
  onToggleTrait
}) => {
  if (!career) return null;

  const equipped = getEquippedTraitIds(career);
  const maxSlots = getMaxEquippedTraits(career);

  return (
    <Panel
      data-testid='career-traits-panel'
      className='p-2.5 sm:p-3 shortland:p-2 space-y-2 shortland:space-y-1.5 border-amber-400/30 bg-gradient-to-br from-[#06180d] via-[#041109] to-amber-950/20'
    >
      <div className='flex items-start justify-between gap-2 flex-wrap'>
        <div className='min-w-0'>
          <div className='flex items-center gap-1.5 text-[9.5px] font-black uppercase tracking-wider text-amber-300'>
            <Award size={11} className='shrink-0' />
            <span>Estilo y Rasgos de DT</span>
          </div>
          <p className='text-[10px] font-semibold text-slate-300 leading-tight mt-0.5'>
            {maxSlots === 1
              ? 'Equipa 1 rasgo pasivo. 2º hueco: Rep. ≥ 25, 1 temporada o 1 título.'
              : 'Puedes equipar hasta 2 rasgos pasivos activos en paralelo.'}
          </p>
        </div>
        <span className='text-[10px] font-black uppercase tabular-nums px-2 py-0.5 rounded-xs bg-black/50 border border-amber-400/35 text-amber-200 shrink-0'>
          Activos {equipped.length}/{maxSlots}
        </span>
      </div>

      {career.lastTraitBonusNote && (
        <div className='text-[10px] font-bold text-emerald-200 bg-emerald-950/50 border border-emerald-400/30 rounded-xs px-2 py-1 tabular-nums'>
          Último efecto: {career.lastTraitBonusNote}
        </div>
      )}

      <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5'>
        {MANAGER_TRAITS_CATALOG.map((trait) => {
          const unlocked = trait.isUnlocked(career);
          const isEquipped = equipped.includes(trait.id);

          return (
            <button
              key={trait.id}
              type='button'
              disabled={!unlocked || !onToggleTrait}
              data-sfx={unlocked ? 'action' : undefined}
              data-testid={`manager-trait-${trait.id}`}
              onClick={() => unlocked && onToggleTrait?.(trait.id)}
              className={`text-left rounded-sm p-2 border transition-all flex items-start justify-between gap-2 ${
                isEquipped
                  ? 'bg-emerald-950/65 border-emerald-400/65 shadow-sm cursor-pointer'
                  : unlocked
                    ? 'bg-black/40 border-white/12 hover:border-amber-400/45 cursor-pointer active:scale-[0.99]'
                    : 'bg-black/25 border-white/5 opacity-60 cursor-not-allowed'
              }`}
            >
              <div className='flex items-start gap-2 min-w-0'>
                <div className={`w-7 h-7 rounded-xs flex items-center justify-center shrink-0 border ${
                  isEquipped
                    ? 'bg-emerald-500/20 border-emerald-400/45'
                    : 'bg-black/50 border-white/10'
                }`}>
                  {unlocked ? TRAIT_ICONS[trait.id] : <Lock size={12} className='text-slate-400' />}
                </div>
                <div className='min-w-0 space-y-0.5'>
                  <p className='text-[11px] font-black uppercase italic text-white leading-tight'>
                    {trait.name}
                  </p>
                  <p className='text-[10px] text-emerald-200/95 font-semibold leading-snug'>
                    {trait.effectSummary}
                  </p>
                  {!unlocked && (
                    <p className='text-[9.5px] font-bold text-amber-300/85'>
                      Desbloqueo: {trait.unlockLabel}
                    </p>
                  )}
                </div>
              </div>
              <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-xs shrink-0 border ${
                isEquipped
                  ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200 inline-flex items-center gap-0.5'
                  : unlocked
                    ? 'bg-white/5 border-white/15 text-slate-300'
                    : 'bg-black/40 border-white/10 text-slate-500'
              }`}>
                {isEquipped ? (
                  <>
                    <Check size={9} /> Activo
                  </>
                ) : unlocked ? (
                  'Equipar'
                ) : (
                  'Bloq.'
                )}
              </span>
            </button>
          );
        })}
      </div>
    </Panel>
  );
};
