// Training Drill Modal
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { roll1D6, strengthOf, trainingDrillPeForStrength } from '../lib/career';
import { getFatigueStatus, FATIGUE_REST_RECOVERY } from '../lib/careerFatigue';
import {
  Dumbbell, Dices, HeartPulse, AlertTriangle, ShieldCheck, Check,
  X, Zap, Sparkles, Award, ArrowRight, ShieldAlert, Activity, RotateCcw,
  UserX, Stethoscope, Coins, BatteryCharging
} from 'lucide-react';
import { playInjuryAlert } from '@/lib/audio';
import { FmImmunityShieldIcon, FmInjuryKitIcon } from './ui/FmIcons';
import { ModalBackgroundLayer } from './ui/ModalBackgroundLayer';

export interface TrainingDrillModalProps {
  isOpen: boolean;
  onClose: () => void;
  career: any;
  team: any;
  onApplyDrillResult: (result: {
    die: number;
    peGained: number;
    peCost?: number;
    physioPaid?: boolean;
    injuryOccurred: boolean;
    immunityPrevented: boolean;
    affectedAttr?: 'att' | 'opp' | 'def';
    statLost?: boolean;
    newImmunityWeeks?: number;
    message?: string;
  }) => void;
  onRestSquad?: (() => void) | null;
  hasTrainedThisMatchday?: boolean;
  ui: {
    DieIcon: React.ComponentType<any>;
    Shield: React.ComponentType<any>;
  };
}

export const TrainingDrillModal: React.FC<TrainingDrillModalProps> = ({
  isOpen,
  onClose,
  career,
  team,
  onApplyDrillResult,
  onRestSquad = null,
  hasTrainedThisMatchday = false,
  ui
}) => {
  const { DieIcon } = ui || {};
  const [rolling, setRolling] = useState(false);
  const [diceValue, setDiceValue] = useState<number | null>(null);
  const [drillOutcome, setDrillOutcome] = useState<any | null>(null);
  const [pendingDecision, setPendingDecision] = useState<any | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !rolling) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, rolling, onClose]);

  const currentPE = career?.pe || 0;
  const immunityWeeks = career?.medicalImmunityWeeks || 0;

  // Cálculo de categoría y costo de Fisioterapia de Élite
  const isLowerDiv = career?.div === 2 || career?.div === 3;
  const isChampionsOrElite = (career?.tier >= 5) || (career?.inChampions);
  const physioCost = isLowerDiv ? 12 : isChampionsOrElite ? 30 : 20;
  const categoryLabel = career?.div === 3
    ? '3ª División'
    : career?.div === 2
    ? '2ª División'
    : isChampionsOrElite
    ? 'Champions / Élite'
    : '1ª División';
  const canAffordPhysio = currentPE >= physioCost;
  const ownStrength = strengthOf(team || career?.baseDist);
  const peOn1 = trainingDrillPeForStrength(1, ownStrength);
  const peOn2 = trainingDrillPeForStrength(2, ownStrength);
  const fatigueStatus = getFatigueStatus(career?.fatigue);

  // Resetear siempre el estado cuando se abre el modal en cualquier jornada
  useEffect(() => {
    if (isOpen) {
      setRolling(false);
      setDiceValue(null);
      setDrillOutcome(null);
      setPendingDecision(null);
    }
  }, [isOpen]);

  const handleRollDrill = () => {
    if (rolling) return;
    setRolling(true);
    setDiceValue(1);
    setDrillOutcome(null);
    setPendingDecision(null);

    let rollCount = 0;
    const maxRolls = 14;
    const interval = setInterval(() => {
      setDiceValue(roll1D6());
      rollCount++;
      if (rollCount >= maxRolls) {
        clearInterval(interval);
        const finalVal = roll1D6();
        setDiceValue(finalVal);
        setRolling(false);
        processDrillOutcome(finalVal);
      }
    }, 75);
  };

  const processDrillOutcome = (die: number) => {
    if (die === 1) {
      // Dado 1: PE escalados según fuerza del club
      setDrillOutcome({
        die,
        type: peOn1 > 0 ? 'master' : 'neutral',
        title: peOn1 > 0 ? '¡Sesión Sobresaliente!' : 'Sesión de Mantenimiento',
        desc: peOn1 > 0
          ? 'Entrenamiento táctico y físico de máxima intensidad.'
          : 'Trabajo óptimo, pero una plantilla de élite ya no genera PE extra en sesiones semanales.',
        peGained: peOn1,
        badge: peOn1 > 0 ? `+${peOn1} PE Ganado${peOn1 > 1 ? 's' : ''}` : '0 PE (Plantilla Élite)',
        injuryOccurred: false,
        immunityPrevented: false
      });
    } else if (die === 2) {
      // Dado 2: PE escalados según fuerza del club
      setDrillOutcome({
        die,
        type: peOn2 > 0 ? 'good' : 'neutral',
        title: peOn2 > 0 ? '¡Buen Entrenamiento!' : 'Sesión Controlada',
        desc: peOn2 > 0
          ? 'Gran respuesta del plantel a las indicaciones tácticas.'
          : 'Buen ritmo semanal sin ganancia de PE dado el alto nivel actual de tu club.',
        peGained: peOn2,
        badge: peOn2 > 0 ? `+${peOn2} PE Ganado${peOn2 > 1 ? 's' : ''}` : '0 PE (Plantilla Élite)',
        injuryOccurred: false,
        immunityPrevented: false
      });
    } else if (die === 3 || die === 4 || die === 5) {
      // Dado 3, 4, 5: Neutro
      setDrillOutcome({
        die,
        type: 'neutral',
        title: 'Sesión Rutinaria',
        desc: 'Trabajo semanal completado sin cambios ni bajas.',
        peGained: 0,
        badge: '0 PE (Neutro)',
        injuryOccurred: false,
        immunityPrevented: false
      });
    } else if (die === 6) {
      // Dado 6: Lesión -> Selección de atributo al azar
      const attrs: Array<'att' | 'opp' | 'def'> = [];
      if ((team?.att || 1) > 1) attrs.push('att');
      if ((team?.opp || 1) > 1) attrs.push('opp');
      if ((team?.def || 1) > 1) attrs.push('def');
      if (attrs.length === 0) attrs.push('att');

      const affected = attrs[Math.floor(Math.random() * attrs.length)];
      const attrNames: Record<string, string> = {
        att: 'Ataque (ATT)',
        opp: 'Ocasiones (OPP)',
        def: 'Defensa (DEF)'
      };

      if (immunityWeeks > 0) {
        // La Inmunidad Médica activa previene la lesión automáticamente
        setDrillOutcome({
          die,
          type: 'immunity',
          title: 'Inmunidad Médica',
          desc: `El cuerpo médico evitó la baja en ${attrNames[affected]} gracias al escudo activo.`,
          peGained: 0,
          immunityPrevented: true,
          injuryOccurred: true,
          badge: `Protegido (${immunityWeeks} sem.)`
        });
      } else {
        // Sin inmunidad: Se abre el Modal de Decisión médica con 2 opciones
        playInjuryAlert();
        setPendingDecision({
          die,
          affectedAttr: affected,
          attrLabel: attrNames[affected],
          physioCost,
          categoryLabel,
          canAffordPhysio
        });
      }
    }
  };

  const handleSelectDecision = (option: 'accept_injury' | 'physio_elite') => {
    if (!pendingDecision) return;
    const { affectedAttr, attrLabel, physioCost: cost } = pendingDecision;

    if (option === 'accept_injury') {
      setDrillOutcome({
        die: 6,
        type: 'injury_accepted',
        title: 'Baja Médica Aceptada',
        desc: `Juegas el próximo duelo con -1 ${attrLabel}. Alta automática al terminar + Escudo médico 3 semanas.`,
        peGained: 0,
        peCost: 0,
        affectedAttr,
        statLost: true,
        physioPaid: false,
        injuryOccurred: true,
        immunityPrevented: false,
        newImmunityWeeks: 3,
        badge: '-1 Stat (1 partido) + Escudo 3 sem.'
      });
    } else {
      // Fisioterapia de Élite
      setDrillOutcome({
        die: 6,
        type: 'physio_treated',
        title: 'Fisioterapia de Élite',
        desc: `Tratamiento completado (-${cost} PE · ${categoryLabel}). Sin déficit de atributos + Escudo médico 3 semanas.`,
        peGained: 0,
        peCost: cost,
        affectedAttr,
        statLost: false,
        physioPaid: true,
        injuryOccurred: true,
        immunityPrevented: false,
        newImmunityWeeks: 3,
        badge: `Lesión Cancelada (-${cost} PE) + Escudo 3 sem.`
      });
    }
    setPendingDecision(null);
  };

  const handleConfirmResult = () => {
    if (!drillOutcome) return;

    onApplyDrillResult?.({
      die: drillOutcome.die,
      peGained: drillOutcome.peGained || 0,
      peCost: drillOutcome.peCost || 0,
      physioPaid: !!drillOutcome.physioPaid,
      injuryOccurred: !!drillOutcome.injuryOccurred,
      immunityPrevented: !!drillOutcome.immunityPrevented,
      affectedAttr: drillOutcome.affectedAttr,
      statLost: !!drillOutcome.statLost,
      newImmunityWeeks: drillOutcome.newImmunityWeeks || (drillOutcome.type?.includes('injury') || drillOutcome.type === 'physio_treated' ? 3 : 0),
      message: drillOutcome.desc
    });

    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[75] flex items-center justify-center p-2 sm:p-3 shortland:p-1.5 bg-[#030c06]/55">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={{ duration: 0.12 }}
          role="dialog"
          aria-modal="true"
          aria-label="Entrenamiento Voluntario"
          className="relative w-full max-w-md land:max-w-2xl bg-[#06180d]/82 sim-modal-shell border border-emerald-400/30 rounded-md shadow-2xl flex flex-col max-h-[96dvh] overflow-hidden"
        >
          <ModalBackgroundLayer
            kind={
              pendingDecision || (!rolling && drillOutcome?.type?.includes('injury'))
                ? 'injury'
                : 'training'
            }
          />
          {/* Barra superior de acento */}
          <div className="relative z-10 h-1 w-full bg-gradient-to-r from-amber-400 via-cyan-400 to-amber-500 shrink-0" />

          {/* Cabecera compacta */}
          <div className="relative z-10 px-3 py-2 shortland:px-2.5 shortland:py-1.5 border-b border-emerald-400/20 flex items-center justify-between gap-2 shrink-0 bg-[#0b2817]/72">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-sm bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/35 shrink-0">
                <Dumbbell size={15} />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words">
                  Entrenamiento 1D6
                </h3>
                <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-300 leading-tight break-words">
                  {immunityWeeks > 0
                    ? `Escudo médico (${immunityWeeks}s) · Fatiga: ${fatigueStatus.score}%`
                    : `Banco: ${currentPE} PE · Fatiga: ${fatigueStatus.score}% (${fatigueStatus.shortLabel})`}
                </p>
              </div>
            </div>
            {!rolling && !pendingDecision && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className="w-7 h-7 rounded-sm bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-white/15 flex items-center justify-center active:scale-95 transition-all shrink-0 cursor-pointer"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {/* Cuerpo compacto */}
          <div className="relative z-10 p-2.5 sm:p-3 shortland:p-2 space-y-2 shortland:space-y-1.5 flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar">
            {/* Si hay decisión médica (Cara 6), priorizar vista directa sin scroll */}
            {pendingDecision && !rolling ? (
              <div className="space-y-2">
                <div className="bg-red-950/60 border border-red-500/45 rounded-sm p-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-sm bg-red-500/20 text-red-400 flex items-center justify-center border border-red-500/40 shrink-0">
                      <DieIcon value={6} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-black uppercase italic text-white leading-tight break-words">
                        Dado 6 · Sobrecarga en {pendingDecision.attrLabel}
                      </h4>
                      <p className="text-[9px] text-red-200 font-bold leading-tight break-words">
                        Elige tratamiento · Banco: {currentPE} PE
                      </p>
                    </div>
                  </div>
                  <FmInjuryKitIcon size={18} className="text-red-400 shrink-0" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 shortland:grid-cols-2 gap-2">
                  {/* OPCIÓN A: ACEPTAR LA BAJA */}
                  <button
                    type="button"
                    onClick={() => handleSelectDecision('accept_injury')}
                    className="p-2.5 rounded-sm bg-slate-900/90 hover:bg-slate-800 border border-white/15 hover:border-amber-400/50 text-left transition-all active:scale-[0.98] flex flex-col justify-between gap-1.5 cursor-pointer"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-slate-800 text-slate-300 border border-white/10">
                          Opción A
                        </span>
                        <span className="text-[9.5px] font-black uppercase text-emerald-400">0 PE</span>
                      </div>
                      <h5 className="text-[11px] font-black uppercase italic text-white flex items-center gap-1.5">
                        <UserX size={13} className="text-red-400 shrink-0" /> Aceptar la Baja
                      </h5>
                      <p className="text-[9.5px] text-slate-300 font-bold leading-snug">
                        <strong>-1 {pendingDecision.attrLabel}</strong> en el próximo partido. Alta automática tras jugar.
                      </p>
                    </div>
                    <div className="pt-1 border-t border-white/10 flex items-center gap-1 text-[9px] font-black uppercase text-emerald-300">
                      <FmImmunityShieldIcon size={12} className="text-emerald-400" /> +3 sem. Inmunidad
                    </div>
                  </button>

                  {/* OPCIÓN B: FISIOTERAPIA DE ÉLITE */}
                  <button
                    type="button"
                    onClick={() => handleSelectDecision('physio_elite')}
                    disabled={!pendingDecision.canAffordPhysio}
                    className={`p-2.5 rounded-sm text-left transition-all flex flex-col justify-between gap-1.5 border ${
                      pendingDecision.canAffordPhysio
                        ? 'bg-cyan-950/75 hover:bg-cyan-900/70 border-cyan-400/45 hover:border-cyan-300 active:scale-[0.98] cursor-pointer'
                        : 'bg-slate-900/60 border-white/10 opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-cyan-500/20 text-cyan-200 border border-cyan-400/35">
                          Opción B · Élite
                        </span>
                        <span className={`text-[9.5px] font-black uppercase ${pendingDecision.canAffordPhysio ? 'text-amber-400' : 'text-red-400'}`}>
                          -{pendingDecision.physioCost} PE
                        </span>
                      </div>
                      <h5 className="text-[11px] font-black uppercase italic text-white flex items-center gap-1.5">
                        <Stethoscope size={13} className="text-cyan-400 shrink-0" /> Fisioterapia Élite
                      </h5>
                      <p className="text-[9.5px] text-slate-300 font-bold leading-snug">
                        Anula la lesión: juegas al <strong>100% sin déficit</strong> de atributos.
                      </p>
                    </div>
                    <div className="pt-1 border-t border-white/10 flex items-center justify-between text-[9px] font-black uppercase">
                      <span className="flex items-center gap-1 text-cyan-200">
                        <FmImmunityShieldIcon size={12} className="text-cyan-300" /> +3 sem. Inmunidad
                      </span>
                      {!pendingDecision.canAffordPhysio && (
                        <span className="text-red-400">Sin PE</span>
                      )}
                    </div>
                  </button>
                </div>
              </div>
            ) : (
              /* Escenario compacto Dado + Reglas/Resultado lado a lado en horizontal */
              <div className="grid grid-cols-1 land:grid-cols-12 gap-2 items-stretch">
                {/* Columna Dado */}
                <div className="land:col-span-5 bg-[#041109] border border-emerald-400/15 rounded-sm p-2.5 flex flex-col items-center justify-center text-center gap-1.5">
                  {diceValue === null ? (
                    <>
                      <div className="w-11 h-11 rounded-sm bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/35">
                        <Dices size={24} />
                      </div>
                      <p className="text-[9.5px] font-bold text-slate-300 leading-snug">
                        Pon a prueba la intensidad semanal con 1D6.
                      </p>
                    </>
                  ) : (
                    <>
                      <motion.div
                        animate={rolling ? { scale: [1, 1.12, 1], rotate: [0, 360] } : { scale: 1, rotate: 0 }}
                        transition={rolling ? { repeat: Infinity, duration: 0.45, ease: 'linear' } : { duration: 0.2 }}
                        className={`w-14 h-14 rounded-sm flex items-center justify-center border-2 border-white/40 p-2 shadow-xl ${
                          rolling
                            ? 'bg-gradient-to-br from-amber-400 to-yellow-500 text-slate-950'
                            : diceValue === 1 || diceValue === 2
                            ? 'bg-gradient-to-br from-emerald-400 to-green-600 text-slate-950'
                            : diceValue === 6
                            ? 'bg-gradient-to-br from-red-500 to-rose-700 text-white'
                            : 'bg-gradient-to-br from-slate-700 to-slate-900 text-white'
                        }`}
                      >
                        <DieIcon value={diceValue} className="w-9 h-9" />
                      </motion.div>
                      <p className="text-[10px] font-black uppercase italic text-amber-300">
                        {rolling ? 'Rodando dado...' : `Resultado: Dado ${diceValue}`}
                      </p>
                    </>
                  )}
                </div>

                {/* Columna Reglas / Resultado */}
                <div className="land:col-span-7 flex flex-col justify-center">
                  {drillOutcome && !rolling ? (
                    <div
                      className={`rounded-sm p-2.5 border h-full flex flex-col justify-center gap-1.5 ${
                        drillOutcome.type === 'master' || drillOutcome.type === 'good' || drillOutcome.type === 'physio_treated'
                          ? 'bg-emerald-950/50 border-emerald-500/40'
                          : drillOutcome.type === 'neutral'
                          ? 'bg-slate-900/80 border-slate-700/40'
                          : drillOutcome.type === 'immunity'
                          ? 'bg-blue-950/50 border-blue-400/40'
                          : 'bg-red-950/50 border-red-500/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 flex-wrap">
                        <h4 className="text-xs font-black uppercase italic text-white flex items-center gap-1.5">
                          {drillOutcome.peGained > 0 && <Zap size={13} className="text-amber-400" />}
                          {drillOutcome.type === 'immunity' && <FmImmunityShieldIcon size={15} className="text-emerald-400" />}
                          {drillOutcome.type === 'physio_treated' && <Sparkles size={13} className="text-emerald-400" />}
                          {drillOutcome.type?.includes('injury') && <FmInjuryKitIcon size={14} className="text-red-400" />}
                          {drillOutcome.title}
                        </h4>
                        <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-black/40 text-amber-300 border border-white/10">
                          {drillOutcome.badge}
                        </span>
                      </div>
                      <p className="text-[10px] font-bold text-slate-200 leading-snug">
                        {drillOutcome.desc}
                      </p>
                    </div>
                  ) : (
                    <div className="bg-[#041109] border border-emerald-400/15 rounded-sm p-2.5 space-y-1.5 h-full flex flex-col justify-center">
                      <div className="grid grid-cols-3 gap-1 text-[9px] font-black uppercase text-center">
                        <span className="bg-amber-950/60 text-amber-300 p-1.5 rounded-xs border border-amber-500/25">1: +{peOn1} PE</span>
                        <span className="bg-cyan-950/60 text-cyan-300 p-1.5 rounded-xs border border-cyan-500/25">2: +{peOn2} PE</span>
                        <span className="bg-slate-800/80 text-slate-300 p-1.5 rounded-xs border border-white/10">3-5: 0 PE</span>
                      </div>
                      <div className="text-[9px] font-black uppercase text-center text-red-300 bg-red-950/45 p-1.5 rounded-xs border border-red-500/25">
                        Dado 6: Lesión / Decisión Médica (+3 sem. Escudo)
                      </div>
                      <div className="text-[8.5px] font-bold text-center text-slate-300 bg-black/35 p-1.5 rounded-xs border border-white/10">
                        Carga física del entreno: <span className="text-amber-300 font-black">+4% a +8% fatiga</span> · Descansar hoy recupera <span className="text-emerald-300 font-black">-{FATIGUE_REST_RECOVERY}%</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Pie de acción fijo siempre visible sin scroll */}
          <div className="relative z-10 px-3 py-2 shortland:px-2.5 shortland:py-1.5 border-t border-emerald-400/20 bg-[#0b2817] shrink-0">
            {diceValue === null ? (
              <div className={onRestSquad ? "grid grid-cols-1 sm:grid-cols-2 gap-1.5" : ""}>
                <button
                  type="button"
                  data-sfx="action"
                  onClick={handleRollDrill}
                  disabled={rolling || hasTrainedThisMatchday}
                  className="w-full cn-primary-cta py-2.5 shortland:py-1.5 rounded-sm text-[10px] font-black uppercase italic tracking-widest shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
                >
                  <Dices size={15} /> Lanzar Dado (1D6)
                </button>
                {onRestSquad && (
                  <button
                    type="button"
                    data-testid="drill-modal-rest-btn"
                    data-sfx="action"
                    onClick={() => {
                      onRestSquad();
                      onClose();
                    }}
                    disabled={rolling || hasTrainedThisMatchday || fatigueStatus.score <= 0}
                    className="w-full py-2.5 shortland:py-1.5 rounded-sm bg-emerald-950/80 hover:bg-emerald-900/80 border border-emerald-400/45 text-emerald-200 text-[10px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  >
                    <BatteryCharging size={14} /> Descansar (-{FATIGUE_REST_RECOVERY}% Fatiga)
                  </button>
                )}
              </div>
            ) : rolling ? (
              <button
                type="button"
                disabled
                className="w-full bg-slate-800 text-slate-400 py-2.5 shortland:py-1.5 rounded-sm text-[10px] font-black uppercase italic tracking-widest flex items-center justify-center gap-1.5"
              >
                <Dices size={15} className="animate-spin" /> Rodando...
              </button>
            ) : pendingDecision ? (
              <p className="text-center text-[9.5px] font-bold uppercase tracking-wider text-slate-300 py-1">
                Toca Opción A u Opción B para continuar
              </p>
            ) : (
              <button
                type="button"
                onClick={handleConfirmResult}
                className="w-full cn-primary-cta py-2.5 shortland:py-1.5 rounded-sm text-[10px] font-black uppercase italic tracking-widest shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check size={15} /> Aplicar y Continuar
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default TrainingDrillModal;
