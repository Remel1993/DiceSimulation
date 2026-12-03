// Simulation Injury Alert Modal
import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle, HeartPulse, ShieldCheck, Stethoscope, Coins,
  Zap, Check, ArrowRight, ShieldAlert, Sparkles, Dices
} from 'lucide-react';
import { playInjuryAlert } from '@/lib/audio';
import { FmInjuryKitIcon, FmImmunityShieldIcon, FmManagerIcon } from './ui/FmIcons';
import { ModalBackgroundLayer } from './ui/ModalBackgroundLayer';

export interface SimulationInjuryAlertModalProps {
  isOpen: boolean;
  affectedAttr: 'att' | 'opp' | 'def';
  attrLabel: string;
  die?: number;
  physioCost?: number;
  categoryLabel?: string;
  career: any;
  team: any;
  onSelectOption: (option: 'accept_injury' | 'physio_elite') => void;
  onCancel?: () => void;
  ui: {
    DieIcon: React.ComponentType<any>;
    Shield: React.ComponentType<any>;
  };
}

export const SimulationInjuryAlertModal: React.FC<SimulationInjuryAlertModalProps> = ({
  isOpen,
  affectedAttr,
  attrLabel,
  die = 6,
  career,
  team,
  onSelectOption,
  onCancel,
  ui
}) => {
  const { DieIcon, Shield } = ui;
  const lastSoundKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      lastSoundKeyRef.current = null;
      return;
    }
    const key = `${affectedAttr}:${die}`;
    if (lastSoundKeyRef.current !== key) {
      lastSoundKeyRef.current = key;
      playInjuryAlert();
    }
  }, [isOpen, affectedAttr, die]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (onCancel) onCancel();
        else onSelectOption('accept_injury');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel, onSelectOption]);

  if (!isOpen) return null;

  const currentPE = career?.pe || 0;
  const isDiv2 = career?.div === 2;
  const isChampionsOrElite = (career?.tier >= 5) || (career?.inChampions);
  const physioCost = isDiv2 ? 12 : isChampionsOrElite ? 30 : 20;
  const categoryLabel = isDiv2
    ? '2ª División'
    : isChampionsOrElite
    ? 'Champions / Élite'
    : '1ª División';
  const canAffordPhysio = currentPE >= physioCost;

  return (
    <div className='fixed inset-0 z-50 bg-[#030c06]/55 flex items-center justify-center p-2 sm:p-3 shortland:p-1.5'>
      <motion.div
        initial={{ scale: 0.96, opacity: 0, y: 8 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0, y: 8 }}
        transition={{ duration: 0.12 }}
        role='dialog'
        aria-modal='true'
        aria-label='Alerta Médica Previa a Simular'
        className='relative w-full max-w-lg land:max-w-2xl bg-[#06180d]/82 sim-modal-shell rounded-md border border-red-500/45 shadow-2xl overflow-hidden max-h-[96dvh] flex flex-col'
      >
        <ModalBackgroundLayer kind='injury' />
        {/* CABECERA COMPACTA DE ALERTA MÉDICA */}
        <div className='relative z-10 shrink-0 px-3 py-2 shortland:py-1.5 bg-gradient-to-r from-red-950/75 via-red-900/45 to-[#041109]/72 border-b border-red-500/35 flex items-center justify-between gap-2'>
          <div className='flex items-center gap-2 min-w-0'>
            <div className='w-8 h-8 rounded-sm bg-red-500/20 text-red-400 border border-red-500/40 flex items-center justify-center shrink-0'>
              <DieIcon value={die} className='w-5 h-5' />
            </div>
            <div className='min-w-0'>
              <span className='text-[8.5px] font-black uppercase tracking-wider text-red-400 flex items-center gap-1 leading-tight'>
                <FmInjuryKitIcon size={12} className='text-red-400 shrink-0' /> Dado {die} · Alerta Médica
              </span>
              <h3 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>
                Baja en {attrLabel}
              </h3>
            </div>
          </div>

          <div className='px-2 py-1 rounded-sm bg-black/50 border border-white/10 flex items-center gap-1.5 shrink-0'>
            <Coins size={12} className='text-amber-400' />
            <span className='text-[10px] font-black italic text-emerald-400 tabular-nums'>{currentPE} PE</span>
          </div>
        </div>

        {/* CONTENIDO COMPACTO SIN NECESIDAD DE SCROLL */}
        <div className='relative z-10 flex-1 min-h-0 p-2.5 sm:p-3 shortland:p-2 space-y-2 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar'>
          <p className='text-[9.5px] font-bold text-slate-300 leading-snug bg-red-950/30 border border-red-500/25 rounded-sm px-2.5 py-1.5'>
            Dado <strong className='text-white'>{die}</strong> previo al partido. Elige respuesta médica:
          </p>

          <div className='grid grid-cols-1 sm:grid-cols-2 shortland:grid-cols-2 gap-2'>
            {/* OPCIÓN A: ACEPTAR LA BAJA (GRATIS) */}
            <button
              type='button'
              onClick={() => onSelectOption('accept_injury')}
              className='w-full text-left bg-slate-900/90 hover:bg-slate-800 border border-white/15 hover:border-amber-500/55 rounded-sm p-2.5 transition-all active:scale-[0.98] flex flex-col justify-between gap-2 cursor-pointer'
            >
              <div className='space-y-1.5'>
                <div className='flex items-center justify-between gap-1'>
                  <span className='text-[8px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-amber-500/20 text-amber-300 border border-amber-500/35'>
                    Opción A
                  </span>
                  <span className='text-[9.5px] font-black italic text-emerald-400'>0 PE</span>
                </div>
                <h4 className='text-xs font-black uppercase italic text-white flex items-center gap-1.5'>
                  <FmManagerIcon size={14} className='text-amber-400 shrink-0' /> Aceptar Baja Médica
                </h4>
                <ul className='text-[9px] font-bold text-slate-300 space-y-1 border-t border-white/10 pt-1.5'>
                  <li className='text-red-300'>• Juegas con <strong className='text-white'>-1 {attrLabel}</strong> este partido.</li>
                  <li className='text-emerald-300 flex items-center gap-1'><FmImmunityShieldIcon size={12} className='text-emerald-300 shrink-0' /><span>Escudo médico <strong className='text-white'>3 semanas</strong> + alta automática.</span></li>
                </ul>
              </div>
              <span className='w-full py-1.5 rounded-xs bg-slate-800 border border-white/10 text-center text-[9px] font-black uppercase italic text-amber-300'>
                Elegir Opción A
              </span>
            </button>

            {/* OPCIÓN B: FISIOTERAPIA DE ÉLITE */}
            <button
              type='button'
              onClick={() => {
                if (canAffordPhysio) onSelectOption('physio_elite');
              }}
              disabled={!canAffordPhysio}
              className={`w-full text-left rounded-sm p-2.5 transition-all border flex flex-col justify-between gap-2 ${
                canAffordPhysio
                  ? 'bg-cyan-950/65 hover:bg-cyan-900/60 border-cyan-400/45 hover:border-cyan-300 cursor-pointer active:scale-[0.98]'
                  : 'bg-slate-950/60 border-white/10 opacity-50 cursor-not-allowed'
              }`}
            >
              <div className='space-y-1.5'>
                <div className='flex items-center justify-between gap-1'>
                  <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded-xs border ${
                    canAffordPhysio
                      ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/35'
                      : 'bg-slate-800 text-slate-400 border-white/10'
                  }`}>
                    Opción B · {categoryLabel}
                  </span>
                  <span className={`text-[9.5px] font-black italic tabular-nums ${
                    canAffordPhysio ? 'text-cyan-300' : 'text-red-400'
                  }`}>
                    -{physioCost} PE
                  </span>
                </div>
                <h4 className='text-xs font-black uppercase italic text-white flex items-center gap-1.5'>
                  <Stethoscope size={14} className='text-cyan-400 shrink-0' /> Fisioterapia Élite
                </h4>
                <ul className='text-[9px] font-bold text-slate-300 space-y-1 border-t border-white/10 pt-1.5'>
                  <li className='text-cyan-200'>• <strong className='text-white'>Anula la lesión:</strong> 100% sin déficit.</li>
                  <li className='text-cyan-200 flex items-center gap-1'><FmImmunityShieldIcon size={12} className='text-cyan-300 shrink-0' /><span>Escudo médico <strong className='text-white'>3 semanas</strong>.</span></li>
                  {!canAffordPhysio && (
                    <li className='text-red-400 font-bold'>• Faltan {physioCost - currentPE} PE.</li>
                  )}
                </ul>
              </div>
              <span className={`w-full py-1.5 rounded-xs border text-center text-[9px] font-black uppercase italic ${
                canAffordPhysio
                  ? 'bg-[#08262e] text-cyan-200 border-cyan-400/50'
                  : 'bg-slate-800 text-slate-500 border-white/10'
              }`}>
                {canAffordPhysio ? `Pagar ${physioCost} PE` : 'PE Insuficientes'}
              </span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
