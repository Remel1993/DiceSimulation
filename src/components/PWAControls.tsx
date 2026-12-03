import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, Share, PlusSquare, X } from 'lucide-react';
import { usePWAInstall, useOnlineStatus } from '@/hooks/usePWA';
import { useBackHandler } from '@/lib/backNavigation';

export const PWAInstallButton: React.FC<{ variant?: 'default' | 'welcome' }> = ({ variant = 'default' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useBackHandler(showIOSGuide, () => setShowIOSGuide(false));

  if (isInstalled) {
    return null;
  }

  const isWelcome = variant === 'welcome';

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className={
          isWelcome
            ? 'mt-2.5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#23612e]/92 via-[#1a4c23]/94 to-[#123719]/95 hover:from-[#2b7538] hover:to-[#174520] border border-[#439652]/80 px-3.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-white shadow-[0_6px_14px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(220,252,231,0.2),inset_0_-2px_0_rgba(3,14,6,0.55)] transition-all active:translate-y-[1px] active:scale-95 cursor-pointer'
            : 'mt-2.5 inline-flex items-center gap-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 px-3.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-amber-200 shadow-md transition-all active:scale-95 cursor-pointer'
        }
        title="Instalar en el teléfono para jugar sin conexión"
      >
        <Download size={13} className={isWelcome ? 'text-emerald-200 shrink-0' : 'text-amber-300 shrink-0'} />
        <span>Instalar App Offline</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className={
            isWelcome
              ? 'mt-2.5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#23612e]/92 via-[#1a4c23]/94 to-[#123719]/95 hover:from-[#2b7538] hover:to-[#174520] border border-[#439652]/80 px-3.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-white shadow-[0_6px_14px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(220,252,231,0.2),inset_0_-2px_0_rgba(3,14,6,0.55)] transition-all active:translate-y-[1px] active:scale-95 cursor-pointer'
              : 'mt-2.5 inline-flex items-center gap-2 rounded-xl bg-blue-500/20 hover:bg-blue-500/30 border border-blue-400/40 px-3.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-blue-300 shadow-md transition-all active:scale-95 cursor-pointer'
          }
        >
          <Smartphone size={13} className={isWelcome ? 'text-emerald-200 shrink-0' : 'text-blue-400 shrink-0'} />
          <span>Instalar en iPhone</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#030c06]/55 p-3">
            <div className="w-full max-w-sm rounded-md bg-[#06180d]/82 sim-modal-shell sim-view-enter border border-emerald-400/30 p-3.5 shadow-2xl text-left space-y-2.5">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                <h3 className="text-xs sm:text-sm font-black uppercase italic text-white">
                  Instalar en iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Cerrar guía"
                  className="p-1 rounded-sm bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                Instala Dice Simulation en tu pantalla de inicio para jugar sin conexión a Internet:
              </p>
              <ol className="space-y-1.5 text-[11px] text-slate-200">
                <li className="flex items-center gap-2 bg-slate-800/70 p-2 rounded-sm border border-white/10">
                  <Share size={15} className="text-blue-400 shrink-0" />
                  <span>1. Toca <strong>Compartir</strong> en la barra inferior de Safari.</span>
                </li>
                <li className="flex items-center gap-2 bg-slate-800/70 p-2 rounded-sm border border-white/10">
                  <PlusSquare size={15} className="text-emerald-400 shrink-0" />
                  <span>2. Selecciona <strong>Agregar a inicio</strong>.</span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-sm cn-primary-cta py-2.5 text-[11px] font-black uppercase tracking-wider transition-colors cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-500/95 border border-amber-300/50 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-950 shadow-xl">
      <WifiOff size={12} className="shrink-0" />
      <span>Modo Offline · Sin Conexión</span>
    </div>
  );
};
