// Rumors Ticker
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Radio, Pause, Play, ChevronLeft, ChevronRight, List, X } from 'lucide-react';
import { useBackHandler } from '@/lib/backNavigation';
import { FmFlameIcon, FmBriefcaseIcon, FmPressIcon } from './ui/FmIcons';
import { ModalBackgroundLayer } from './ui/ModalBackgroundLayer';

export interface Rumor {
  id: string;
  type: 'danger' | 'vacancy' | 'press' | 'rumor';
  tag: string;
  text: string;
}

interface RumorsTickerProps {
  rumors: Rumor[];
}

export const RumorsTicker: React.FC<RumorsTickerProps> = ({ rumors }) => {
  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [showAllModal, setShowAllModal] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useBackHandler(showAllModal, () => setShowAllModal(false));

  // Intervalo suave y amplio de 8.5 segundos por rumor para lectura tranquila
  useEffect(() => {
    if (!rumors || rumors.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setIndex(prev => (prev + 1) % rumors.length);
    }, 8500);
    return () => clearInterval(timer);
  }, [rumors, isPaused]);

  if (!rumors || rumors.length === 0) return null;

  const current = rumors[index % rumors.length] || rumors[0];

  const getTagColor = (type: string) => {
    switch (type) {
      case 'danger':
        return 'bg-red-500/20 text-red-300 border-red-500/40';
      case 'vacancy':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      case 'press':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/40';
      default:
        return 'bg-purple-500/20 text-purple-300 border-purple-500/40';
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'danger':
        return <FmFlameIcon size={12} className="text-red-400 shrink-0" />;
      case 'vacancy':
        return <FmBriefcaseIcon size={12} className="text-amber-400 shrink-0" />;
      case 'press':
        return <FmPressIcon size={12} className="text-blue-400 shrink-0" />;
      default:
        return <Radio size={12} className="text-purple-400 shrink-0" />;
    }
  };

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIndex(prev => (prev - 1 + rumors.length) % rumors.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIndex(prev => (prev + 1) % rumors.length);
  };

  return (
    <>
      <div
        className="w-full bg-[#06180d]/52 border border-amber-500/25 rounded-md px-2.5 py-1.5 shadow-lg mb-2 select-none transition-colors hover:border-amber-500/40"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setTimeout(() => setIsPaused(false), 3000)}
      >
        <div className="flex items-center gap-2 min-w-0">
          {/* Indicador EN VIVO y Etiqueta */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
            </span>
            <span className="text-[8px] font-black tracking-widest uppercase text-amber-400 flex items-center gap-1">
              RUMORES
            </span>
          </div>

          <div className="h-3.5 w-[1px] bg-white/15 shrink-0" />

          {/* CONTENEDOR DE TEXTO CORREDIZO Y LEGIBLE */}
          <button
            type="button"
            ref={containerRef as any}
            className="relative flex-grow min-w-0 h-7 overflow-hidden flex items-center text-left cursor-pointer touch-manipulation"
            onClick={() => setShowAllModal(true)}
            title="Toca para ver todos los rumores completos"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={current?.id ? `${current.id}-${index}` : `current-rumor-${index}`}
                initial={{ opacity: 0, x: 25 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -25 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                className="flex items-center gap-2 whitespace-nowrap min-w-0 overflow-x-auto no-scrollbar py-0.5"
              >
                <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded-xs border shrink-0 flex items-center gap-1 shadow-sm ${getTagColor(current.type)}`}>
                  {getIcon(current.type)}
                  {current.tag}
                </span>

                {/* Texto suave y claro con tipografía nítida */}
                <span className="text-[10.5px] font-semibold text-slate-100 drop-shadow-sm tracking-tight leading-none whitespace-nowrap">
                  {current.text}
                </span>
              </motion.div>
            </AnimatePresence>
          </button>

          {/* CONTROLES INTERACTIVOS (PAUSA, ANTERIOR, SIGUIENTE, VER TODOS) */}
          <div className="flex items-center gap-1 shrink-0 bg-[#041109]/85 rounded-sm p-0.5 border border-white/10">
            <button
              type="button"
              onClick={handlePrev}
              className="p-1 rounded-xs text-slate-400 hover:text-white hover:bg-white/10 active:scale-95 transition-all"
              title="Rumor anterior"
            >
              <ChevronLeft size={13} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsPaused(p => !p);
              }}
              className={`p-1 rounded-xs active:scale-95 transition-all ${
                isPaused ? 'text-amber-400 bg-amber-500/20' : 'text-slate-400 hover:text-white'
              }`}
              title={isPaused ? 'Reanudar lectura automática' : 'Pausar para leer con calma'}
            >
              {isPaused ? <Play size={11} className="fill-current" /> : <Pause size={11} />}
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="p-1 rounded-xs text-slate-400 hover:text-white hover:bg-white/10 active:scale-95 transition-all"
              title="Siguiente rumor"
            >
              <ChevronRight size={13} />
            </button>

            <div className="h-3 w-[1px] bg-white/10 mx-0.5" />

            <button
              type="button"
              onClick={() => setShowAllModal(true)}
              className="px-2 py-1 rounded-xs text-amber-400 hover:text-amber-300 hover:bg-amber-500/15 text-[8px] font-black uppercase tracking-wider flex items-center gap-1 active:scale-95 transition-all"
              title="Ver lista completa de rumores"
            >
              <List size={12} />
              <span className="hidden xs:inline">Ver Todo</span>
            </button>
          </div>
        </div>
      </div>

      {/* MODAL DE LECTURA COMPLETA DE RUMORES */}
      <AnimatePresence>
        {showAllModal && (
          <div className="fixed inset-0 z-[80] bg-[#030c06]/55 flex items-center justify-center p-2.5 sm:p-4 shortland:p-1.5">
            <motion.div
              initial={{ scale: 0.96, y: 8, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.12 }}
              role="dialog"
              aria-modal="true"
              aria-label="Mercado y Rumores de Prensa"
              className="relative w-full max-w-md land:max-w-lg bg-[#06180d]/82 sim-modal-shell rounded-md border border-amber-500/40 p-3 sm:p-4 shadow-2xl max-h-[94dvh] flex flex-col overflow-hidden"
            >
              <ModalBackgroundLayer kind="market" />
              <div className="relative z-10 flex items-center justify-between pb-2.5 border-b border-white/10 mb-2.5 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-sm bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/35 shrink-0">
                    <Radio size={15} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words">Mercado y Rumores</h3>
                    <p className="text-[8px] font-bold uppercase tracking-wider text-slate-400 leading-tight break-words">En directo ({rumors.length})</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAllModal(false)}
                  aria-label="Cerrar rumores"
                  className="p-1.5 rounded-sm bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white active:scale-95 transition-all border border-white/10 shrink-0 cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="relative z-10 flex-1 min-h-0 overflow-y-auto custom-scrollbar space-y-2 pr-1">
                {rumors.map((r, i) => (
                  <div
                    key={r.id ? `${r.id}-${i}` : `rumor-card-${i}`}
                    className="p-2.5 bg-[#041109]/85 border border-white/10 rounded-sm space-y-1 hover:border-amber-500/30 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded-xs border flex items-center gap-1 ${getTagColor(r.type)}`}>
                        {getIcon(r.type)}
                        {r.tag}
                      </span>
                      <span className="text-[8px] font-bold uppercase text-slate-500">Jornada Activa</span>
                    </div>
                    <p className="text-[11px] font-semibold text-slate-100 leading-snug">
                      {r.text}
                    </p>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowAllModal(false)}
                className="relative z-10 mt-2.5 shrink-0 w-full bg-slate-800 hover:bg-slate-700 text-white py-2.5 rounded-sm text-[10px] font-black uppercase italic tracking-widest active:scale-95 transition-all border border-white/10 cursor-pointer"
              >
                Cerrar
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
