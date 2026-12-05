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
  <div className={`cn-stadium-panel rounded-xl ${className}`}>
    {children}
  </div>
);

export interface StatProps {
  label: string;
  value: React.ReactNode;
  hint?: string;
  accent?: string;
}

const STAT_ACCENT_TEXT: Record<string, string> = {
  amber: 'text-amber-300',
  sky: 'text-emerald-300',
  blue: 'text-sky-300',
  emerald: 'text-emerald-300',
  rose: 'text-rose-300'
};

export const Stat: React.FC<StatProps> = ({ label, value, hint, accent = 'sky' }) => (
  <div className='flex-1 bg-[#0b1511]/80 border border-white/[0.06] rounded-lg px-2.5 py-1.5 min-w-0 text-center sm:text-left'>
    <p className={`text-[10px] font-bold uppercase tracking-wider ${STAT_ACCENT_TEXT[accent] || 'text-[#22c55e]'} leading-none`}>{label}</p>
    <p className='text-sm sm:text-base font-black text-white tabular-nums leading-tight mt-0.5'>{value}</p>
    {hint && <p className='text-[9.5px] font-medium text-[#89938d] break-words leading-tight shortland:hidden'>{hint}</p>}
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
    type='button'
    onClick={onClick}
    title={label}
    aria-label={label}
    aria-current={active ? 'page' : undefined}
    className={`min-h-[44px] land:min-h-[40px] shortland:min-h-[42px] px-1 land:px-2.5 land:py-2 shortland:px-1 shortland:py-1.5 py-1.5 flex flex-col land:flex-row shortland:flex-col items-center justify-center land:justify-between shortland:justify-center gap-0.5 land:gap-2 rounded-lg shrink-0 transition-all relative w-full cursor-pointer ${
      active
        ? 'bg-[#064e3b]/80 text-white border border-[#22c55e]/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
        : 'text-[#c6d0ca] hover:text-white hover:bg-white/[0.06] border border-transparent'
    }`}
  >
    {active && (
      <span
        aria-hidden='true'
        className='land:hidden absolute top-0 left-1/2 -translate-x-1/2 w-6 h-[2.5px] rounded-full bg-[#22c55e]'
      />
    )}
    <span className='flex flex-col land:flex-row shortland:flex-col items-center gap-0.5 land:gap-2 min-w-0'>
      <span className={`shrink-0 transition-transform ${active ? 'scale-105 text-[#22c55e]' : 'opacity-85'}`}>{icon}</span>
      <span className={`shortland:hidden text-[10px] land:text-[11px] font-bold tracking-tight land:tracking-normal whitespace-nowrap leading-none ${active ? 'text-white' : 'text-[#c6d0ca]'}`}>
        {label}
      </span>
    </span>
    {badge != null && badge !== 0 && badge !== '' && (
      <span className={`land:static shortland:hidden absolute top-0.5 right-0.5 text-[9px] font-black leading-none tabular-nums shrink-0 ${
        active
          ? 'text-amber-300 land:px-1.5 land:py-0.5 land:rounded land:bg-[#0b1511]/70'
          : 'text-[#89938d]'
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
  <div className='fixed inset-0 z-[80] bg-[#030c06]/68 flex items-center justify-center p-2 sm:p-4 overflow-hidden'>
    <motion.div
      initial={{ scale: 0.96, y: 8, opacity: 0 }}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.12 }}
      className='relative w-full max-w-md max-h-[92dvh] flex flex-col bg-[#06180d]/92 sim-modal-shell rounded-lg border border-amber-500/45 p-3 sm:p-4 text-center shadow-2xl overflow-hidden'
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
            <span className={`px-2 py-0.5 rounded-xs text-[10px] font-black uppercase tracking-wider border ${
              takeoverBadge.toLowerCase().includes('precontrato')
                ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
            }`}>
              {takeoverBadge}
            </span>
          </div>
        )}
        <p className='text-[11px] font-bold uppercase tracking-wider text-slate-200'>{detail}</p>
        {note && <p className='text-[11px] font-bold text-slate-300 leading-relaxed'>{note}</p>}

        {/* Resumen de objetivos de contrato estilo FIFA / PES */}
        {contractObjectives?.length > 0 && (
          <div className='bg-black/60 rounded-md p-2 border border-white/10 text-left space-y-1.5'>
            <p className='text-[10px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1'>
              <Target size={12} /> Objetivos Clave de la Temporada:
            </p>
            <div className='space-y-1'>
              {contractObjectives.map((obj: any, i: number) => (
                <div key={i} className='bg-slate-900/85 rounded-sm p-2 border border-white/10 flex items-center justify-between gap-2'>
                  <div className='min-w-0'>
                    <p className='text-[9.5px] font-black uppercase tracking-wide text-amber-300/90'>
                      {obj.category} · <span className='text-slate-300'>{obj.priority}</span>
                    </p>
                    <p className='text-[11px] font-black text-slate-100 mt-0.5 leading-tight'>{obj.label}</p>
                  </div>
                  <span className='text-[10.5px] font-black text-amber-300 shrink-0 tabular-nums'>
                    {obj.targetValue}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className='relative z-10 shrink-0 grid grid-cols-2 gap-2 pt-2 border-t border-white/10'>
        <button onClick={onCancel} className='bg-slate-800 hover:bg-slate-700 text-white py-2 rounded-md text-[11px] font-black uppercase italic tracking-widest active:scale-95 transition-all cursor-pointer border border-white/15'>
          Cancelar
        </button>
        <button data-sfx='signing' onClick={onConfirm} className='cn-primary-cta py-2 rounded-md text-[11px] font-black uppercase italic tracking-widest active:scale-95 transition-all cursor-pointer'>
          Sí, firmar
        </button>
      </div>
    </motion.div>
  </div>
);
