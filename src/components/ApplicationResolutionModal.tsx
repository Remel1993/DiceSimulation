// Application Resolution Modal
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CheckCircle, XCircle, Sparkles, AlertTriangle, FileSignature,
  Clock, Check, X, ChevronRight, Mail, Shield as ShieldIcon, Target
} from 'lucide-react';
import { CONTRACT_SEASONS, signingRepBonus } from '../lib/career';
import { useBackHandler } from '@/lib/backNavigation';
import { playBoardNotification } from '@/lib/audio';
import { FmBriefcaseIcon, FmManagerIcon } from './ui/FmIcons';
import { ModalBackgroundLayer } from './ui/ModalBackgroundLayer';
import type { ContractTakeoverTimingResult } from '@/lib/seasonSync';

interface ApplicationResolutionModalProps {
  isOpen: boolean;
  resolution: {
    accepted: boolean;
    teamName: string;
    compName: string;
    div?: number;
    tier?: number;
    color1?: string;
    color2?: string;
    isFlag?: boolean;
    standingStatus?: string;
    requiredObjective?: string;
    message?: string;
    rejectionType?: string | null;
    offer?: any;
  } | null;
  career?: any;
  takeoverTiming?: ContractTakeoverTimingResult | null;
  onAccept: (offer: any) => void;
  onReject: (offer: any) => void;
  onDecideLater: (offer: any) => void;
  onDismiss: () => void;
  ui: any;
}

export const ApplicationResolutionModal: React.FC<ApplicationResolutionModalProps> = ({
  isOpen,
  resolution,
  career,
  takeoverTiming,
  onAccept,
  onReject,
  onDecideLater,
  onDismiss,
  ui
}) => {
  const [confirmReject, setConfirmReject] = useState(false);
  const [confirmAccept, setConfirmAccept] = useState(false);

  useBackHandler(isOpen && confirmAccept, () => setConfirmAccept(false));
  useBackHandler(isOpen && confirmReject, () => setConfirmReject(false));
  const lastSoundKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isOpen || !resolution) {
      lastSoundKeyRef.current = null;
      return;
    }
    const key = `${resolution.teamName}:${resolution.accepted ? 'accepted' : 'rejected'}:${resolution.compName}`;
    if (lastSoundKeyRef.current !== key) {
      lastSoundKeyRef.current = key;
      playBoardNotification();
    }
  }, [isOpen, resolution]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (resolution && resolution.accepted && resolution.offer) {
          onDecideLater(resolution.offer);
        } else {
          onDismiss();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, resolution, onDecideLater, onDismiss]);

  if (!isOpen || !resolution) return null;

  const { Shield } = ui || {};
  const isAccepted = resolution.accepted;
  const offer = resolution.offer || {
    teamName: resolution.teamName,
    compName: resolution.compName,
    div: resolution.div || 1,
    tier: resolution.tier || 1,
    color1: resolution.color1,
    color2: resolution.color2,
    isFlag: resolution.isFlag,
    standingStatus: resolution.standingStatus,
    requiredObjective: resolution.requiredObjective
  };

  const repBonus = isAccepted
    ? signingRepBonus({
        fromTier: career?.tier || 1,
        toTier: offer.tier || 1
      })
    : 0;

  return (
    <div className="fixed inset-0 z-[80] bg-[#030c06]/55 flex items-center justify-center p-2 sm:p-3 shortland:p-1.5">
      <motion.div
        initial={{ scale: 0.96, y: 8, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.96, opacity: 0 }}
        transition={{ duration: 0.12 }}
        role="dialog"
        aria-modal="true"
        aria-label={isAccepted ? 'Propuesta de Contrato Formal' : 'Resolución de Candidatura'}
        className={`relative w-full ${isAccepted ? 'max-w-md land:max-w-xl' : 'max-w-sm land:max-w-md'} max-h-[96dvh] sim-modal-shell rounded-md border flex flex-col overflow-hidden shadow-2xl ${
          isAccepted
            ? 'bg-[#06180d]/82 border-amber-400/45 shadow-[0_0_40px_rgba(245,158,11,0.18)]'
            : 'bg-[#06180d]/82 border-red-500/45 shadow-[0_0_40px_rgba(239,68,68,0.18)]'
        }`}
      >
        <ModalBackgroundLayer kind="market" />
        {/* Cabecera del Modal */}
        <div
          className={`relative z-10 shrink-0 px-3 py-2.5 border-b flex items-center justify-between gap-2 ${
            isAccepted
              ? 'bg-emerald-950/50 border-emerald-500/25'
              : 'bg-red-950/50 border-red-500/25'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {Shield && (
              <Shield
                color1={resolution.color1}
                color2={resolution.color2}
                initial={resolution.teamName}
                size="sm"
                isFlag={resolution.isFlag}
              />
            )}
            <div className="min-w-0">
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs text-[8px] font-black uppercase tracking-wider border ${
                  isAccepted
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35'
                    : 'bg-red-500/20 text-red-300 border-red-500/35'
                }`}
              >
                <FmBriefcaseIcon size={11} />
                {isAccepted ? 'Propuesta de Contrato' : 'Resolución'}
              </span>
              <h3 className="text-sm sm:text-base font-black uppercase italic text-white leading-tight break-words mt-0.5">
                {resolution.teamName}
              </h3>
              <p className="text-[8.5px] font-bold uppercase text-slate-300 leading-tight break-words">
                {resolution.compName} · {`${resolution.div || 1}ª Div`} · Tier {resolution.tier || 1}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={isAccepted ? () => onDecideLater(offer) : onDismiss}
            className="p-1.5 rounded-sm bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-all border border-white/10 shrink-0 cursor-pointer"
            title="Cerrar"
            aria-label="Cerrar"
          >
            <X size={14} />
          </button>
        </div>

        {/* Cuerpo del Modal */}
        <div className={`relative z-10 p-3 space-y-2.5 overflow-hidden ${isAccepted ? 'grid grid-cols-1 land:grid-cols-12 gap-2.5 space-y-0' : ''}`}>
          {/* Carta + Objetivos */}
          <div className={isAccepted ? 'land:col-span-7 space-y-2' : 'space-y-2'}>
            <div
              className={`rounded-sm p-2.5 border space-y-1.5 ${
                isAccepted
                  ? 'bg-emerald-950/30 border-emerald-500/25'
                  : 'bg-red-950/25 border-red-500/25'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p
                  className={`text-[8.5px] font-black uppercase tracking-wider ${
                    isAccepted ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {isAccepted ? '¡Candidatura Aprobada!' : 'Candidatura No Seleccionada'}
                </p>
                {resolution.standingStatus && (
                  <span className="text-[7.5px] font-bold uppercase px-1.5 py-0.5 rounded-xs bg-black/45 text-slate-300 border border-white/10">
                    {resolution.standingStatus}
                  </span>
                )}
              </div>

              <p className="text-[10.5px] font-bold text-slate-100 leading-snug italic">
                "{resolution.message}"
              </p>

              {isAccepted && (
                <div className="pt-1.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[9px] font-bold text-slate-300">
                  <span>Contrato: <strong className="text-white">{CONTRACT_SEASONS} Temp.</strong></span>
                  {takeoverTiming?.badgeLabel && (
                    <span className={`px-1.5 py-0.5 rounded-xs text-[7.5px] font-black uppercase border ${
                      takeoverTiming.mode === 'next_season'
                        ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                        : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                    }`}>
                      {takeoverTiming.badgeLabel}
                    </span>
                  )}
                  {repBonus > 0 && (
                    <span className="text-amber-300 font-black">Salto: +{repBonus} Rep.</span>
                  )}
                </div>
              )}
            </div>

            {isAccepted && offer.contractObjectives && offer.contractObjectives.length > 0 && (
              <div className="bg-black/45 rounded-sm p-2 border border-white/10 space-y-1">
                <p className="text-[8px] font-black uppercase text-amber-400 tracking-wider flex items-center gap-1">
                  <Target size={11} /> Objetivos Exigidos:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 land:grid-cols-1 gap-1">
                  {offer.contractObjectives.slice(0, 3).map((obj: any, i: number) => (
                    <div key={i} className="text-[8px] font-bold text-slate-200 flex items-center justify-between gap-2 bg-slate-900/80 px-2 py-1 rounded-xs border border-white/5">
                      <span className="leading-tight break-words">{obj.label}</span>
                      <span className="text-amber-400 font-black shrink-0">{obj.targetValue}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Aviso + Acciones */}
          {isAccepted ? (
            <div className="land:col-span-5 flex flex-col justify-between gap-2">
              <div className="bg-indigo-950/35 border border-indigo-500/25 rounded-sm p-2 flex items-start gap-2">
                <Clock size={13} className="text-indigo-400 shrink-0 mt-0.5" />
                <p className="text-[8.5px] font-bold text-indigo-200 leading-snug">
                  Guarda la oferta <strong>2 semanas</strong> en tu buzón.
                </p>
              </div>

              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmAccept(true)}
                  className="w-full cn-primary-cta py-2.5 rounded-sm text-[10px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Check size={14} /> Aceptar y Firmar
                </button>

                <button
                  type="button"
                  onClick={() => onDecideLater(offer)}
                  className="w-full bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white py-2 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider shadow-md active:scale-95 transition-all flex items-center justify-center gap-1.5 border border-indigo-400/35 cursor-pointer"
                >
                  <Clock size={12} /> Decidir Más Tarde
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmReject(true)}
                  className="w-full bg-black/50 hover:bg-red-950/60 text-slate-300 hover:text-red-300 border border-white/10 hover:border-red-500/35 py-2 rounded-sm text-[9px] font-black uppercase tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  <X size={12} /> Rechazar Oferta
                </button>
              </div>
            </div>
          ) : (
            <div className="pt-0.5">
              <button
                type="button"
                onClick={onDismiss}
                className="w-full bg-slate-800 hover:bg-slate-700 text-white py-2.5 rounded-sm text-[10px] font-black uppercase italic tracking-widest active:scale-95 transition-all flex items-center justify-center gap-1.5 border border-white/15 cursor-pointer"
              >
                <Check size={14} /> Continuar
              </button>
            </div>
          )}
        </div>
      </motion.div>

      {/* Modal de confirmación para aceptar y firmar */}
      <AnimatePresence>
        {confirmAccept && (
          <div className="fixed inset-0 z-[90] bg-[#030c06]/60 flex items-center justify-center p-3">
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.11 }}
              className="relative overflow-hidden w-full max-w-xs bg-[#06180d]/84 sim-modal-shell rounded-md border border-amber-400/45 p-4 text-center space-y-3 shadow-2xl"
            >
              <ModalBackgroundLayer kind="market" />
              <FmManagerIcon size={26} className="relative z-10 text-amber-300 mx-auto" />
              <div className="relative z-10">
                <h4 className="text-sm font-black uppercase italic text-white">
                  {takeoverTiming?.mode === 'next_season'
                    ? `¿Firmar precontrato con ${resolution.teamName}?`
                    : `¿Firmar con ${resolution.teamName}?`}
                </h4>
                <p className="text-[10px] font-bold text-slate-300 mt-1">
                  {takeoverTiming?.mode === 'next_season'
                    ? `Precontrato de ${CONTRACT_SEASONS} temp.: asumirás el mando al inicio de la Temp. ${takeoverTiming.startSeason}.`
                    : `Contrato de ${CONTRACT_SEASONS} temp. con mando inmediato.`}
                </p>
              </div>
              <div className="relative z-10 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmAccept(false)}
                  className="py-2 rounded-sm bg-slate-800 text-slate-200 border border-white/10 text-[9.5px] font-black uppercase active:scale-95 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  data-sfx="signing"
                  onClick={() => {
                    setConfirmAccept(false);
                    onAccept(offer);
                  }}
                  className="py-2 rounded-sm cn-primary-cta text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 shadow-md cursor-pointer"
                >
                  {takeoverTiming?.mode === 'next_season' ? 'Firmar Precontrato' : 'Firmar Ahora'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal de confirmación para rechazar */}
      <AnimatePresence>
        {confirmReject && (
          <div className="fixed inset-0 z-[90] bg-[#030c06]/60 flex items-center justify-center p-3">
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.11 }}
              className="relative overflow-hidden w-full max-w-xs bg-[#06180d]/84 sim-modal-shell rounded-md border border-red-500/45 p-4 text-center space-y-3 shadow-2xl"
            >
              <ModalBackgroundLayer kind="market" />
              <AlertTriangle size={26} className="relative z-10 text-red-400 mx-auto" />
              <div className="relative z-10">
                <h4 className="text-sm font-black uppercase italic text-white">
                  ¿Rechazar propuesta de {resolution.teamName}?
                </h4>
                <p className="text-[10px] font-bold text-slate-300 mt-1">
                  Se descartará de forma permanente.
                </p>
              </div>
              <div className="relative z-10 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-sfx="back"
                  onClick={() => setConfirmReject(false)}
                  className="py-2 rounded-sm bg-slate-800 text-slate-200 border border-white/10 text-[9.5px] font-black uppercase active:scale-95 cursor-pointer"
                >
                  Volver
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReject(false);
                    onReject(offer);
                  }}
                  className="py-2 rounded-sm bg-red-600 hover:bg-red-500 text-white text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 shadow-md cursor-pointer"
                >
                  Confirmar Rechazo
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
