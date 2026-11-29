// @ts-nocheck
// Training Modal
import React, { useState, useEffect } from 'react';
import {
  X, Dumbbell, Zap, Check, RotateCcw, Plus, Minus, HeartPulse
} from 'lucide-react';
import { peCostFor, MAX_SQUAD_CAPS } from '../lib/career';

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
    },
  ];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-2.5 sm:p-4 shortland:p-1.5 bg-slate-950/85 backdrop-blur-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Centro de Entrenamiento"
        className="relative w-full max-w-md shortland:max-w-2xl bg-[#0B1426] border border-white/15 rounded-2xl shortland:rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90dvh] shortland:max-h-[96dvh]"
      >
        {/* Cabecera compacta */}
        <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 shortland:px-3 shortland:py-1.5 border-b border-white/10 flex items-center justify-between gap-2 shrink-0 bg-[#070E1C]">
          <div className="flex items-center gap-2.5 min-w-0">
            <Shield
              color1={team?.color1}
              color2={team?.color2}
              initial={team?.name}
              size="sm"
              isFlag={team?.isFlag}
            />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base shortland:text-xs font-black uppercase italic text-white leading-tight truncate">
                Centro de Entrenamiento
              </h2>
              <p className="text-[9.5px] shortland:text-[8.5px] font-semibold text-slate-300 flex items-center gap-1.5 truncate">
                <span className="truncate">{team?.name}</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-amber-300 shrink-0">Tier {tier}</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="shrink-0">{career?.div === 2 ? '2ª Div.' : '1ª Div.'}</span>
                {career?.medicalImmunityWeeks > 0 && (
                  <>
                    <span aria-hidden="true" className="text-slate-500">·</span>
                    <span className="text-emerald-300 inline-flex items-center gap-0.5 shrink-0">
                      <HeartPulse size={10} /> {career.medicalImmunityWeeks}s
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
            className="w-8 h-8 shortland:w-7 shortland:h-7 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-white/10 flex items-center justify-center active:scale-95 transition-all shrink-0 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Cuerpo compacto y scrolleable */}
        <div className="p-3 sm:p-4 shortland:p-2 space-y-2.5 sm:space-y-3 shortland:space-y-1.5 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar flex-1 min-h-0">
          {/* Resumen compacto de Fuerza y PE */}
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-[#070E1C] rounded-xl px-3 py-2 shortland:px-2.5 shortland:py-1.5 border border-white/10">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Dumbbell size={11} className="text-sky-400 shrink-0" /> Fuerza
                </span>
                <span className="text-[9px] font-bold text-slate-400 tabular-nums">
                  Techo {effectiveMaxStrength}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-1.5 mt-0.5">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl sm:text-2xl shortland:text-lg font-black italic text-white tabular-nums leading-none">
                    {stagedStrength}
                  </span>
                  {stagedStrength > currentStrength && (
                    <span className="text-[11px] font-black text-emerald-400 tabular-nums">
                      +{stagedStrength - currentStrength}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-black text-slate-300 tabular-nums">
                  {stagedAtt}-{stagedOpp}-{stagedDef}
                </span>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mt-1.5 shortland:mt-1">
                <div
                  className="bg-gradient-to-r from-sky-500 to-emerald-400 h-full rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, (stagedStrength / effectiveMaxStrength) * 100)}%` }}
                />
              </div>
            </div>

            <div className="bg-[#070E1C] rounded-xl px-3 py-2 shortland:px-2.5 shortland:py-1.5 border border-white/10 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[9px] font-black uppercase tracking-wider text-emerald-400 flex items-center gap-1">
                  <Zap size={11} className="text-amber-400 shrink-0" /> Banco PE
                </span>
                {totalCost > 0 && (
                  <span className="text-[9.5px] font-black text-amber-300 tabular-nums">
                    -{totalCost} PE
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span
                  className={`text-xl sm:text-2xl shortland:text-lg font-black italic tabular-nums leading-none ${
                    remainingPE < 0 ? 'text-rose-400' : remainingPE === 0 && totalCost > 0 ? 'text-amber-300' : 'text-emerald-400'
                  }`}
                >
                  {remainingPE}
                </span>
                <span className="text-[10px] font-bold text-slate-400 tabular-nums">
                  / {currentPE} PE
                </span>
              </div>
              <p className="text-[8.5px] font-semibold text-slate-400 truncate mt-1 shortland:hidden">
                {leagueCeilingHit ? 'Techo máximo de liga alcanzado' : 'Sube ATT, OPP o DEF con tus PE'}
              </p>
            </div>
          </div>

          {/* Referencia de precios en 1 sola línea limpia */}
          <div className="flex items-center justify-between gap-2 px-1 text-[9px] font-semibold text-slate-400">
            <span>Tarifa por mejora: <strong className="text-slate-200 tabular-nums">1→2 (15) · 2→3 (35) · 3→4 (70) · 4→5 (120) PE</strong></span>
          </div>

          {/* Controles de atributos ATT / OPP / DEF */}
          <div className="grid grid-cols-1 shortland:grid-cols-3 gap-2 shortland:gap-1.5">
            {statConfigs.map(stat => {
              const isCapped = stat.val >= stat.cap;
              const nextCost = !isCapped ? peCostFor(stat.val) : 0;
              const canAdd = !isCapped && remainingPE >= nextCost && !leagueCeilingHit;
              const canSub = stat.val > stat.cur;
              const diff = stat.val - stat.cur;

              return (
                <div
                  key={stat.key}
                  className={`bg-[#070E1C] rounded-xl px-3 py-2 sm:py-2.5 shortland:px-2.5 shortland:py-1.5 border transition-colors ${
                    diff > 0 ? 'border-emerald-400/50 bg-emerald-950/20' : 'border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 shortland:flex-col shortland:items-stretch shortland:gap-1.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[11px] font-black uppercase italic truncate ${stat.accentText}`}>
                          {stat.label}
                        </span>
                        {diff > 0 && (
                          <span className="text-[9.5px] font-black text-emerald-300 tabular-nums shrink-0">
                            +{diff}
                          </span>
                        )}
                      </div>
                      <p className="text-[9px] font-semibold text-slate-400 mt-0.5 truncate">
                        {isCapped ? (
                          <span className="text-amber-300 font-bold">Nivel máximo ({stat.cap})</span>
                        ) : leagueCeilingHit ? (
                          <span className="text-amber-300 font-bold">Techo de liga alcanzado</span>
                        ) : (
                          <span>
                            Subir a {stat.val + 1}: <strong className="text-emerald-300 tabular-nums">{nextCost} PE</strong>
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end shortland:justify-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDecrement(stat.key)}
                        disabled={!canSub}
                        aria-label={`Bajar ${stat.short}`}
                        className="w-8 h-8 shortland:w-7 shortland:h-7 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-25 disabled:pointer-events-none text-slate-200 border border-white/10 flex items-center justify-center active:scale-95 transition-all cursor-pointer"
                      >
                        <Minus size={14} />
                      </button>

                      <div className="w-10 text-center tabular-nums">
                        <span className={`text-lg sm:text-xl shortland:text-base font-black italic ${diff > 0 ? 'text-emerald-300' : 'text-white'}`}>
                          {stat.val}
                        </span>
                        <span className="text-[9.5px] font-bold text-slate-500">/{stat.cap}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleIncrement(stat.key)}
                        disabled={!canAdd}
                        aria-label={`Subir ${stat.short}`}
                        className="w-8 h-8 shortland:w-7 shortland:h-7 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-25 disabled:pointer-events-none text-white border border-emerald-400/40 flex items-center justify-center active:scale-95 transition-all cursor-pointer"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Barra de segmentos del nivel */}
                  <div className="flex items-center gap-1 mt-1.5 shortland:mt-1">
                    {Array.from({ length: stat.cap }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`flex-1 h-1 rounded-full ${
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
            <div className="bg-emerald-950/40 border border-emerald-500/35 rounded-xl px-3 py-2 shortland:py-1 flex items-center justify-between gap-2">
              <p className="text-[9.5px] font-bold text-slate-200 truncate">
                Nuevo perfil: <strong className="text-white tabular-nums">{stagedAtt}/{stagedOpp}/{stagedDef}</strong> (Fuerza {stagedStrength}) · Coste: <strong className="text-amber-300 tabular-nums">{totalCost} PE</strong>
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 text-[9px] font-black uppercase tracking-wider flex items-center gap-1 active:scale-95 shrink-0 cursor-pointer"
              >
                <RotateCcw size={10} /> Deshacer
              </button>
            </div>
          )}
        </div>

        {/* Pie del modal compacto */}
        <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 shortland:px-3 shortland:py-1.5 border-t border-white/10 bg-[#070E1C] shrink-0 flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 shortland:py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer"
          >
            Cerrar
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={!hasChanges || !canAfford}
            className="flex-[2] py-2.5 shortland:py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-400 hover:to-green-400 text-slate-950 font-black text-[10px] uppercase italic tracking-wider shadow-lg active:scale-95 transition-all disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Check size={14} /> Aplicar {totalCost > 0 ? `(${totalCost} PE)` : ''}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TrainingModal;
