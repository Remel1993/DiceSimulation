// Training Modal
import React, { useState, useEffect } from 'react';
import {
  X, Dumbbell, Zap, Check, RotateCcw, Plus, Minus, HeartPulse
} from 'lucide-react';
import { peCostFor, MAX_SQUAD_CAPS } from '../lib/career';
import { FmAttIcon, FmOportIcon, FmDefIcon, FmImmunityShieldIcon } from './ui/FmIcons';
import { ModalBackgroundLayer } from './ui/ModalBackgroundLayer';

export interface TrainingModalProps {
  isOpen: boolean;
  onClose: () => void;
  team: any;
  career: any;
  maxLeagueStrength?: number;
  onApplyStats: (newStats: { att: number; opp: number; def: number }, peSpent: number) => void;
  ui: {
    Shield: React.ComponentType<any>;
    DieIcon: React.ComponentType<any>;
  };
}

export const TrainingModal: React.FC<TrainingModalProps> = ({
  isOpen,
  onClose,
  team,
  career,
  maxLeagueStrength = 14,
  onApplyStats,
  ui
}) => {
  const { Shield } = ui || {};
  const tier = career?.tier || 1;
  const currentPE = career?.pe || 0;

  const currentAtt = team?.att || 1;
  const currentOpp = team?.opp || 1;
  const currentDef = team?.def || 1;
  const currentStrength = currentAtt + currentOpp + currentDef;

  const [stagedAtt, setStagedAtt] = useState(currentAtt);
  const [stagedOpp, setStagedOpp] = useState(currentOpp);
  const [stagedDef, setStagedDef] = useState(currentDef);

  useEffect(() => {
    if (isOpen) {
      setStagedAtt(team?.att || 1);
      setStagedOpp(team?.opp || 1);
      setStagedDef(team?.def || 1);
    }
  }, [isOpen, team?.att, team?.opp, team?.def]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const caps = MAX_SQUAD_CAPS; // { att: 5, opp: 5, def: 4 }
  const effectiveMaxStrength = Math.max(14, maxLeagueStrength);

  const calculateTotalCost = (fromVal: number, toVal: number) => {
    let cost = 0;
    for (let v = fromVal; v < toVal; v++) {
      cost += peCostFor(v);
    }
    return cost;
  };

  const attCost = calculateTotalCost(currentAtt, stagedAtt);
  const oppCost = calculateTotalCost(currentOpp, stagedOpp);
  const defCost = calculateTotalCost(currentDef, stagedDef);
  const totalCost = attCost + oppCost + defCost;
  const remainingPE = currentPE - totalCost;

  const stagedStrength = stagedAtt + stagedOpp + stagedDef;
  const hasChanges = stagedAtt !== currentAtt || stagedOpp !== currentOpp || stagedDef !== currentDef;
  const canAfford = remainingPE >= 0;
  const leagueCeilingHit = stagedStrength >= effectiveMaxStrength;

  const handleIncrement = (attr: 'att' | 'opp' | 'def') => {
    if (stagedStrength >= effectiveMaxStrength) return;

    if (attr === 'att' && stagedAtt < caps.att) {
      const nextCost = peCostFor(stagedAtt);
      if (remainingPE >= nextCost) setStagedAtt(prev => prev + 1);
    } else if (attr === 'opp' && stagedOpp < caps.opp) {
      const nextCost = peCostFor(stagedOpp);
      if (remainingPE >= nextCost) setStagedOpp(prev => prev + 1);
    } else if (attr === 'def' && stagedDef < caps.def) {
      const nextCost = peCostFor(stagedDef);
      if (remainingPE >= nextCost) setStagedDef(prev => prev + 1);
    }
  };

  const handleDecrement = (attr: 'att' | 'opp' | 'def') => {
    if (attr === 'att' && stagedAtt > currentAtt) setStagedAtt(prev => prev - 1);
    if (attr === 'opp' && stagedOpp > currentOpp) setStagedOpp(prev => prev - 1);
    if (attr === 'def' && stagedDef > currentDef) setStagedDef(prev => prev - 1);
  };

  const handleReset = () => {
    setStagedAtt(currentAtt);
    setStagedOpp(currentOpp);
    setStagedDef(currentDef);
  };

  const handleApply = () => {
    if (!hasChanges || !canAfford) return;
    onApplyStats({ att: stagedAtt, opp: stagedOpp, def: stagedDef }, totalCost);
    onClose();
  };

  if (!isOpen) return null;

  const statConfigs = [
    {
      key: 'att' as const,
      short: 'ATT',
      label: 'Ataque (ATT)',
      val: stagedAtt,
      cur: currentAtt,
      cap: caps.att,
      accentText: 'text-rose-300',
      barColor: 'bg-rose-400',
      Icon: FmAttIcon,
      iconClass: 'text-rose-400',
    },
    {
      key: 'opp' as const,
      short: 'OPP',
      label: 'Ocasiones (OPP)',
      val: stagedOpp,
      cur: currentOpp,
      cap: caps.opp,
      accentText: 'text-sky-300',
      barColor: 'bg-sky-400',
      Icon: FmOportIcon,
      iconClass: 'text-sky-400',
    },
    {
      key: 'def' as const,
      short: 'DEF',
      label: 'Defensa (DEF)',
      val: stagedDef,
      cur: currentDef,
      cap: caps.def,
      accentText: 'text-emerald-300',
      barColor: 'bg-emerald-400',
      Icon: FmDefIcon,
      iconClass: 'text-emerald-400',
    },
  ];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-3 shortland:p-1.5 bg-[#030c06]/55">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Centro de Entrenamiento"
        className="relative w-full max-w-md land:max-w-2xl bg-[#06180d]/82 sim-modal-shell sim-view-enter border border-emerald-400/30 rounded-md shadow-2xl overflow-hidden flex flex-col max-h-[96dvh]"
      >
        <ModalBackgroundLayer kind="training" />
        {/* Cabecera compacta */}
        <div className="relative z-10 px-3 py-2 shortland:px-2.5 shortland:py-1.5 border-b border-emerald-400/20 flex items-center justify-between gap-2 shrink-0 bg-[#0b2817]/72">
          <div className="flex items-center gap-2 min-w-0">
            <Shield
              color1={team?.color1}
              color2={team?.color2}
              initial={team?.name}
              size="xs"
              isFlag={team?.isFlag}
            />
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words">
                Centro de Entrenamiento · PE
              </h2>
              <p className="text-[8.5px] font-semibold text-slate-300 flex items-center flex-wrap gap-x-1.5 gap-y-0.5 leading-tight">
                <span className="break-words">{team?.name}</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-amber-300 shrink-0">Tier {tier}</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="shrink-0">{career?.div === 2 ? '2ª Div.' : '1ª Div.'}</span>
                {career?.medicalImmunityWeeks > 0 && (
                  <>
                    <span aria-hidden="true" className="text-slate-500">·</span>
                    <span className="text-emerald-300 inline-flex items-center gap-1 shrink-0">
                      <FmImmunityShieldIcon size={12} className="text-emerald-300" /> {career.medicalImmunityWeeks}s
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-7 h-7 rounded-sm bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-white/15 flex items-center justify-center active:scale-95 transition-all shrink-0 cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        {/* Cuerpo compacto sin necesidad de scroll */}
        <div className="relative z-10 p-2.5 sm:p-3 shortland:p-2 space-y-2 shortland:space-y-1.5 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar flex-1 min-h-0">
          {/* Resumen compacto de Fuerza y PE */}
          <div className="grid grid-cols-2 gap-1.5">
            <div className="bg-[#041109] rounded-sm px-2.5 py-1.5 border border-emerald-400/15">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[8.5px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Dumbbell size={10} className="text-sky-400 shrink-0" /> Fuerza
                </span>
                <span className="text-[8.5px] font-bold text-slate-400 tabular-nums">
                  {stagedAtt}-{stagedOpp}-{stagedDef} · Máx {effectiveMaxStrength}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 mt-1">
                <div className="flex items-baseline gap-1">
                  <span className="text-base sm:text-lg font-black italic text-white tabular-nums leading-none">
                    {stagedStrength}
                  </span>
                  {stagedStrength > currentStrength && (
                    <span className="text-[10px] font-black text-emerald-400 tabular-nums">
                      +{stagedStrength - currentStrength}
                    </span>
                  )}
                </div>
                <div className="flex-1 bg-slate-800 h-1.5 rounded-xs overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-cyan-400 to-amber-400 h-full rounded-xs transition-all duration-300"
                    style={{ width: `${Math.min(100, (stagedStrength / effectiveMaxStrength) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="bg-[#041109] rounded-sm px-2.5 py-1.5 border border-emerald-400/15 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[8.5px] font-black uppercase tracking-wider text-emerald-400 flex items-center gap-1">
                  <Zap size={10} className="text-amber-400 shrink-0" /> Banco PE
                </span>
                {totalCost > 0 ? (
                  <span className="text-[9px] font-black text-amber-300 tabular-nums">
                    -{totalCost} PE
                  </span>
                ) : (
                  <span className="text-[8px] font-bold text-slate-400 tabular-nums">
                    15·35·70·120
                  </span>
                )}
              </div>
              <div className="flex items-baseline justify-between gap-1 mt-0.5">
                <div className="flex items-baseline gap-1">
                  <span
                    className={`text-base sm:text-lg font-black italic tabular-nums leading-none ${
                      remainingPE < 0 ? 'text-rose-400' : remainingPE === 0 && totalCost > 0 ? 'text-amber-300' : 'text-emerald-400'
                    }`}
                  >
                    {remainingPE}
                  </span>
                  <span className="text-[9px] font-bold text-slate-400 tabular-nums">
                    / {currentPE} PE
                  </span>
                </div>
                {leagueCeilingHit && (
                  <span className="text-[8px] font-black uppercase text-amber-300">Tope</span>
                )}
              </div>
            </div>
          </div>

          {/* Controles de atributos ATT / OPP / DEF */}
          <div className="grid grid-cols-1 land:grid-cols-3 gap-1.5">
            {statConfigs.map(stat => {
              const isCapped = stat.val >= stat.cap;
              const nextCost = !isCapped ? peCostFor(stat.val) : 0;
              const canAdd = !isCapped && remainingPE >= nextCost && !leagueCeilingHit;
              const canSub = stat.val > stat.cur;
              const diff = stat.val - stat.cur;

              return (
                <div
                  key={stat.key}
                  className={`bg-[#041109] rounded-sm px-2.5 py-1.5 border transition-colors ${
                    diff > 0 ? 'border-amber-400/55 bg-amber-950/20' : 'border-emerald-400/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 land:flex-col land:items-stretch land:gap-1">
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className={`text-[10px] font-black uppercase italic leading-tight break-words inline-flex items-center gap-1.5 ${stat.accentText}`}>
                          <stat.Icon size={14} className={stat.iconClass} />
                          <span>{stat.label}</span>
                        </span>
                        {diff > 0 && (
                          <span className="text-[9px] font-black text-emerald-300 tabular-nums shrink-0">
                            +{diff}
                          </span>
                        )}
                      </div>
                      <p className="text-[8.5px] font-semibold text-slate-400 leading-tight break-words">
                        {isCapped ? (
                          <span className="text-amber-300 font-bold">Máximo ({stat.cap})</span>
                        ) : leagueCeilingHit ? (
                          <span className="text-amber-300 font-bold">Techo alcanzado</span>
                        ) : (
                          <span>
                            Subir a {stat.val + 1}: <strong className="text-emerald-300 tabular-nums">{nextCost} PE</strong>
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center justify-end land:justify-between gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDecrement(stat.key)}
                        disabled={!canSub}
                        aria-label={`Bajar ${stat.short}`}
                        className="w-7 h-7 rounded-sm bg-slate-800 hover:bg-slate-700 disabled:opacity-25 disabled:pointer-events-none text-slate-200 border border-white/15 flex items-center justify-center active:scale-95 transition-all cursor-pointer"
                      >
                        <Minus size={13} />
                      </button>

                      <div className="w-9 text-center tabular-nums">
                        <span className={`text-base font-black italic ${diff > 0 ? 'text-emerald-300' : 'text-white'}`}>
                          {stat.val}
                        </span>
                        <span className="text-[9px] font-bold text-slate-500">/{stat.cap}</span>
                      </div>

                      <button
                        type="button"
                        data-sfx="action"
                        onClick={() => handleIncrement(stat.key)}
                        disabled={!canAdd}
                        aria-label={`Subir ${stat.short}`}
                        className="w-7 h-7 rounded-sm bg-[#08262e] hover:bg-[#0b3540] disabled:opacity-25 disabled:pointer-events-none text-cyan-200 border border-cyan-400/50 flex items-center justify-center active:scale-95 transition-all cursor-pointer"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Barra de segmentos del nivel */}
                  <div className="flex items-center gap-1 mt-1.5">
                    {Array.from({ length: stat.cap }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`flex-1 h-1 rounded-xs ${
                          idx < stat.val ? stat.barColor : 'bg-slate-800'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Resumen de cambios preparados */}
          {hasChanges && (
            <div className="bg-emerald-950/40 border border-emerald-500/35 rounded-sm px-2.5 py-1.5 flex items-center justify-between gap-2">
              <p className="text-[9px] font-bold text-slate-200 leading-tight break-words">
                Nuevo: <strong className="text-white tabular-nums">{stagedAtt}/{stagedOpp}/{stagedDef}</strong> (F.{stagedStrength}) · <strong className="text-amber-300 tabular-nums">-{totalCost} PE</strong>
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="px-2 py-0.5 rounded-sm bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/15 text-[8.5px] font-black uppercase tracking-wider flex items-center gap-1 active:scale-95 shrink-0 cursor-pointer"
              >
                <RotateCcw size={10} /> Deshacer
              </button>
            </div>
          )}
        </div>

        {/* Pie del modal siempre visible */}
        <div className="relative z-10 px-3 py-2 shortland:px-2.5 shortland:py-1.5 border-t border-emerald-400/20 bg-[#0b2817]/82 shrink-0 flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2 shortland:py-1.5 rounded-sm bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/15 text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer"
          >
            Cerrar
          </button>
          <button
            type="button"
            data-sfx="action"
            onClick={handleApply}
            disabled={!hasChanges || !canAfford}
            className="flex-[2] py-2 shortland:py-1.5 rounded-sm cn-primary-cta font-black text-[10px] uppercase italic tracking-wider shadow-lg active:scale-95 transition-all disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Check size={14} /> Aplicar {totalCost > 0 ? `(${totalCost} PE)` : ''}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TrainingModal;
