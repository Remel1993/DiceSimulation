// Delete Career Modal
import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, Trash2, X, Trophy, ArrowRight } from 'lucide-react';
import { FmManagerIcon } from './ui/FmIcons';

interface DeleteCareerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmArchiveAndReset?: () => void;
  onArchiveAndReset?: () => void;
  onConfirmHardDelete?: () => void;
  onHardDelete?: () => void;
  career: any;
  team: any;
  ui?: any;
}

export const DeleteCareerModal: React.FC<DeleteCareerModalProps> = ({
  isOpen,
  onClose,
  onConfirmArchiveAndReset,
  onArchiveAndReset,
  onConfirmHardDelete,
  onHardDelete,
  career,
  team
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const managerName = career?.manager || 'Mánager';
  const teamName = team?.name || 'Club';
  const leagues = career?.trophies?.leagues || 0;
  const champions = career?.trophies?.champions || 0;
  const uel = career?.trophies?.uel || 0;
  const promotions = career?.trophies?.promotions || 0;
  const hasHistory = leagues > 0 || champions > 0 || uel > 0 || promotions > 0 || (career?.seasonHistory?.length || 0) > 0 || (career?.stats?.matches || 0) > 0;

  const handleArchive = () => {
    if (typeof onConfirmArchiveAndReset === 'function') {
      onConfirmArchiveAndReset();
    } else if (typeof onArchiveAndReset === 'function') {
      onArchiveAndReset();
    }
    onClose();
  };

  const handleHard = () => {
    if (typeof onConfirmHardDelete === 'function') {
      onConfirmHardDelete();
    } else if (typeof onHardDelete === 'function') {
      onHardDelete();
    }
    onClose();
  };

  return (
    <div className='fixed inset-0 z-[90] bg-[#030c06]/55 flex items-center justify-center p-2.5 sm:p-4'>
      <motion.div
        initial={{ scale: 0.96, y: 8, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.12 }}
        role='dialog'
        aria-modal='true'
        aria-label='Finalizar o eliminar proyecto de carrera'
        className='w-full max-w-md land:max-w-lg max-h-[96dvh] bg-[#06180d]/82 sim-modal-shell rounded-md border border-red-500/45 p-3 sm:p-4 shadow-2xl flex flex-col gap-2.5 overflow-hidden'
      >
        <div className='flex items-center justify-between gap-2.5 pb-2 border-b border-white/10 shrink-0'>
          <div className='flex items-center gap-2.5 min-w-0'>
            <div className='w-9 h-9 rounded-sm bg-red-500/20 text-red-400 border border-red-500/35 flex items-center justify-center shrink-0'>
              <Trash2 size={18} />
            </div>
            <div className='min-w-0'>
              <h3 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>
                ¿Finalizar o Eliminar Proyecto?
              </h3>
              <p className='text-[10px] font-bold text-amber-300 uppercase tracking-wider leading-tight break-words'>
                {managerName} · {teamName}
              </p>
            </div>
          </div>
          <button
            type='button'
            onClick={onClose}
            aria-label='Cerrar modal'
            className='p-1.5 rounded-sm bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 active:scale-95 transition-all shrink-0 cursor-pointer'
          >
            <X size={14} />
          </button>
        </div>

        <p className='text-[10px] font-bold text-slate-300 leading-snug shrink-0'>
          Cierra tu ciclo actual. Puedes archivar tus logros en el <strong className='text-amber-300'>Salón de la Fama</strong> antes de iniciar otro proyecto.
        </p>

        {hasHistory && (
          <div className='bg-black/45 rounded-sm px-3 py-2 border border-white/10 shrink-0'>
            <div className='grid grid-cols-3 gap-2 text-center'>
              <div>
                <p className='text-xs font-black text-white tabular-nums'>{career?.reputation || 10}</p>
                <p className='text-[7.5px] text-slate-400 uppercase font-bold'>Reputación</p>
              </div>
              <div>
                <p className='text-[11px] font-black text-yellow-300 tabular-nums'>
                  🏆 {leagues}L · ⭐ {champions}UCL {uel > 0 && `· 🛡️ ${uel}UEL`}
                </p>
                <p className='text-[7.5px] text-slate-400 uppercase font-bold'>Palmarés</p>
              </div>
              <div>
                <p className='text-xs font-black text-emerald-300 tabular-nums'>{career?.seasonHistory?.length || 1} Temp.</p>
                <p className='text-[7.5px] text-slate-400 uppercase font-bold'>Trayectoria</p>
              </div>
            </div>
          </div>
        )}

        <div className='space-y-1.5 pt-0.5 shrink-0'>
          <button
            type='button'
            onClick={handleArchive}
            className='w-full bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 py-2.5 rounded-sm text-[10px] font-black uppercase tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
          >
            <FmManagerIcon size={14} className='text-slate-950' /> Archivar y Nueva Carrera
          </button>

          <div className='grid grid-cols-1 sm:grid-cols-2 shortland:grid-cols-2 gap-1.5'>
            <button
              type='button'
              onClick={handleHard}
              className='w-full bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/40 py-2 rounded-sm text-[9.5px] font-black uppercase tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
            >
              <Trash2 size={13} /> Eliminar Sin Guardar
            </button>

            <button
              type='button'
              onClick={onClose}
              className='w-full bg-slate-800/85 hover:bg-slate-700 text-slate-200 border border-white/10 py-2 rounded-sm text-[9.5px] font-black uppercase tracking-wider active:scale-95 transition-all cursor-pointer'
            >
              Cancelar
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
