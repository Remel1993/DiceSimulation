import React from 'react';
import { motion } from 'motion/react';
import { Target } from 'lucide-react';
import { FmManagerIcon } from '@/components/ui/FmIcons';
import { ModalBackgroundLayer } from '@/components/ui/ModalBackgroundLayer';

export interface PanelProps {
  children: React.ReactNode;
  className?: string;
}

export const Panel: React.FC<PanelProps> = ({ children, className = '' }) => (
  <div className={`cn-stadium-panel rounded-lg ${className}`}>
    {children}
  </div>
);

export interface StatProps {
  label: string;
  value: React.ReactNode;
  hint?: string;
  accent?: string;
}

export const Stat: React.FC<StatProps> = ({ label, value, hint, accent = 'sky' }) => (
  <div className='flex-1 bg-[#041109]/48 rounded-md px-2 py-1 border border-emerald-400/20 min-w-0'>
    <p className={`text-[8px] font-black uppercase tracking-wider text-${accent}-400 leading-tight break-words`}>{label}</p>
    <p className='text-xs sm:text-sm font-black italic text-white tabular-nums leading-tight'>{value}</p>
    {hint && <p className='text-[8px] font-bold uppercase text-slate-400 tracking-wide leading-tight break-words shortland:hidden'>{hint}</p>}
  </div>
);

export interface TabButtonProps {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  badge?: React.ReactNode;
}

export const TabButton: React.FC<TabButtonProps> = ({ active, onClick, icon, label, badge }) => (
  <button
    onClick={onClick}
    className={`px-1 land:px-2 land:py-1.5 shortland:px-2 shortland:py-1 py-1.5 flex flex-col land:flex-row items-center justify-center land:justify-between gap-0.5 land:gap-1.5 rounded-md shrink-0 transition-all relative w-full ${
      active ? 'bg-[#0c321c]/90 text-white border border-emerald-400/45 shadow-sm' : 'text-slate-200 hover:text-white hover:bg-amber-400/10 border border-transparent hover:border-amber-400/25'
    }`}
  >
    <span className='flex flex-col land:flex-row items-center gap-0.5 land:gap-1.5 min-w-0'>
      <span className='shrink-0'>{icon}</span>
      <span className='text-[8px] land:text-[9.5px] shortland:text-[9px] font-black uppercase italic tracking-wide land:tracking-wider shortland:tracking-normal whitespace-nowrap'>{label}</span>
    </span>
    {badge != null && badge !== 0 && badge !== '' && (
      <span className={`land:static absolute -top-0.5 right-0.5 px-1 py-0.5 rounded-sm text-[7px] font-black leading-none shadow-sm shrink-0 ${
        active ? 'bg-[#041109] text-amber-300 border border-amber-400/40' : 'bg-[#08262e] text-cyan-200 border border-cyan-400/40'
      }`}>
        {badge}
      </span>
    )}
  </button>
);

export const strengthOf = (t: any): number => (t?.att || 0) + (t?.opp || 0) + (t?.def || 0);

export interface ConfirmSignModalProps {
  title: string;
  teamName: string;
  detail: string;
  takeoverBadge?: string;
  note?: string;
  contractObjectives?: any[];
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmSignModal: React.FC<ConfirmSignModalProps> = ({
  title,
  teamName,
  detail,
  takeoverBadge,
  note,
  contractObjectives = [],
  onCancel,
  onConfirm
}) => (
  <div className='fixed inset-0 z-[80] bg-[#030c06]/55 flex items-center justify-center p-2 sm:p-4 overflow-hidden'>
    <motion.div
      initial={{ scale: 0.96, y: 8, opacity: 0 }}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.12 }}
      className='relative w-full max-w-md max-h-[92dvh] flex flex-col bg-[#06180d]/82 sim-modal-shell rounded-lg border border-amber-500/45 p-3 sm:p-4 text-center shadow-2xl overflow-hidden'
    >
      <ModalBackgroundLayer kind='market' />
      <div className='relative z-10 shrink-0 flex items-center justify-center gap-2.5 pb-2 border-b border-white/10'>
        <div className='w-8 h-8 rounded-md bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0 border border-amber-500/30'>
          <FmManagerIcon size={17} className='text-amber-300' />
        </div>
        <div className='text-left min-w-0'>
          <h4 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>{title}</h4>
          <p className='text-xs sm:text-sm font-black uppercase italic text-amber-300 leading-tight break-words'>{teamName}</p>
        </div>
      </div>

      <div className='relative z-10 flex-1 min-h-0 overflow-y-auto custom-scrollbar py-2 space-y-2 pr-0.5'>
        {takeoverBadge && (
          <div className='flex justify-center'>
            <span className={`px-2 py-0.5 rounded-xs text-[8px] font-black uppercase tracking-wider border ${
              takeoverBadge.toLowerCase().includes('precontrato')
                ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
            }`}>
              {takeoverBadge}
            </span>
          </div>
        )}
        <p className='text-[9.5px] font-bold uppercase tracking-wider text-slate-300'>{detail}</p>
        {note && <p className='text-[9.5px] font-bold text-slate-300 leading-relaxed'>{note}</p>}

        {/* Resumen de objetivos de contrato estilo FIFA / PES */}
        {contractObjectives?.length > 0 && (
          <div className='bg-black/50 rounded-md p-2 border border-white/10 text-left space-y-1.5'>
            <p className='text-[8px] font-black uppercase tracking-widest text-amber-400 flex items-center gap-1'>
              <Target size={11} /> Objetivos Clave de la Temporada:
            </p>
            <div className='space-y-1'>
              {contractObjectives.map((obj: any, i: number) => (
                <div key={i} className='bg-slate-900/80 rounded-sm p-1.5 sm:p-2 border border-white/10 flex items-center justify-between gap-2'>
                  <div className='min-w-0'>
                    <div className='flex items-center gap-1'>
                      <span className='text-[7px] font-black uppercase px-1 py-0.2 rounded-sm bg-slate-800 text-amber-300'>
                        {obj.category}
                      </span>
                      <span className='text-[7px] font-black uppercase px-1 py-0.2 rounded-sm bg-amber-500/20 text-amber-200'>
                        {obj.priority}
                      </span>
                    </div>
                    <p className='text-[9px] font-black text-slate-100 mt-0.5 leading-tight'>{obj.label}</p>
                  </div>
                  <span className='text-[8.5px] font-black text-amber-400 shrink-0'>
                    {obj.targetValue}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className='relative z-10 shrink-0 grid grid-cols-2 gap-2 pt-2 border-t border-white/10'>
        <button onClick={onCancel} className='bg-slate-800 hover:bg-slate-700 text-white py-2 rounded-md text-[10px] font-black uppercase italic tracking-widest active:scale-95 transition-all cursor-pointer border border-white/10'>
          Cancelar
        </button>
        <button data-sfx='signing' onClick={onConfirm} className='cn-primary-cta py-2 rounded-md text-[10px] font-black uppercase italic tracking-widest active:scale-95 transition-all cursor-pointer'>
          Sí, firmar
        </button>
      </div>
    </motion.div>
  </div>
);
