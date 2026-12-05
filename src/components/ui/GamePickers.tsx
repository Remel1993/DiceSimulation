import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Palette, Search, Shield as ShieldIcon, X } from 'lucide-react';
import { Shield } from './GameUI';
import type { CustomCrestStyle } from '@/lib/customClubCrests';
import { useBackHandler } from '@/lib/backNavigation';
import { filterAndSortBySearch } from '@/lib/textSearch';
import {
  dismissMobileKeyboard,
  isKeyboardCancelEvent,
  isKeyboardCommitEvent
} from '@/lib/mobileKeyboard';

export interface GameSelectOption {
  value: string;
  label: string;
  badge?: string;
  subtitle?: string;
  stats?: { att: number; opp: number; def: number };
  shield?: {
    name?: string;
    color1?: string;
    color2?: string;
    isFlag?: boolean;
    logoUrl?: string | null;
    crestStyle?: CustomCrestStyle | null;
  };
}

interface GameSelectButtonProps {
  value: string;
  options: GameSelectOption[];
  onChange: (nextValue: string) => void;
  modalTitle: string;
  modalSubtitle?: string;
  placeholder?: string;
  ariaLabel?: string;
  accent?: 'emerald' | 'amber' | 'indigo';
  searchable?: boolean;
  className?: string;
  disabled?: boolean;
}

const ACCENT_STYLES = {
  emerald: {
    trigger: 'border-emerald-400/35 hover:border-emerald-400/65 text-emerald-100',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35',
    selectedCard: 'bg-emerald-950/65 border-emerald-400/60 shadow-[0_0_16px_rgba(16,185,129,0.18)]',
    headerIcon: 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300',
    focusBorder: 'focus:border-emerald-400'
  },
  amber: {
    trigger: 'border-amber-400/35 hover:border-amber-400/65 text-amber-100',
    badge: 'bg-amber-500/20 text-amber-300 border-amber-400/35',
    selectedCard: 'bg-amber-950/55 border-amber-400/60 shadow-[0_0_16px_rgba(245,158,11,0.18)]',
    headerIcon: 'bg-amber-500/20 border-amber-400/40 text-amber-300',
    focusBorder: 'focus:border-amber-400'
  },
  indigo: {
    trigger: 'border-indigo-400/35 hover:border-indigo-400/65 text-indigo-100',
    badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/35',
    selectedCard: 'bg-indigo-950/55 border-indigo-400/60 shadow-[0_0_16px_rgba(99,102,241,0.2)]',
    headerIcon: 'bg-indigo-500/20 border-indigo-400/40 text-indigo-300',
    focusBorder: 'focus:border-indigo-400'
  }
} as const;

export const GameSelectButton: React.FC<GameSelectButtonProps> = ({
  value,
  options,
  onChange,
  modalTitle,
  modalSubtitle,
  placeholder = 'Seleccionar...',
  ariaLabel,
  accent = 'emerald',
  searchable,
  className = '',
  disabled = false
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  useBackHandler(open, () => setOpen(false));

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const selected = useMemo(
    () => options.find((o) => o.value === value) || null,
    [options, value]
  );

  const showSearch = searchable ?? options.length >= 6;

  const filtered = useMemo(
    () =>
      filterAndSortBySearch(options, query, (o) => [
        o.label,
        o.badge,
        o.subtitle
      ]),
    [options, query]
  );

  const styles = ACCENT_STYLES[accent];

  const modalNode =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            className='fixed inset-0 z-[185] bg-[#030c06]/65 flex items-center justify-center p-2.5 sm:p-4 shortland:p-1.5'
            onClick={() => setOpen(false)}
          >
            <div
              role='dialog'
              aria-modal='true'
              aria-label={modalTitle}
              onClick={(e) => e.stopPropagation()}
              className='w-full max-w-lg max-h-[88dvh] bg-[#06180d]/92 sim-modal-shell sim-view-enter border border-emerald-400/35 rounded-xl shadow-[0_24px_60px_rgba(0,0,0,0.88)] flex flex-col overflow-hidden'
            >
              {/* Header */}
              <div className='shrink-0 px-3.5 py-2.5 bg-[#092418]/75 border-b border-emerald-400/25 flex items-center justify-between gap-2'>
                <div className='flex items-center gap-2.5 min-w-0'>
                  <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${styles.headerIcon}`}>
                    <ShieldIcon size={15} />
                  </div>
                  <div className='min-w-0'>
                    <h3 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>
                      {modalTitle}
                    </h3>
                    {modalSubtitle && (
                      <p className='text-[9px] font-bold uppercase tracking-wider text-slate-300 leading-tight break-words'>
                        {modalSubtitle}
                      </p>
                    )}
                  </div>
                </div>
                <div className='flex items-center gap-1.5 shrink-0'>
                  <span className='text-[9px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-black/45 border border-white/15 text-slate-300 tabular-nums'>
                    {filtered.length}
                  </span>
                  <button
                    type='button'
                    data-sfx='back'
                    onClick={() => setOpen(false)}
                    aria-label='Cerrar selector'
                    className='p-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer'
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>

              {/* Search bar */}
              {showSearch && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    dismissMobileKeyboard(searchInputRef.current);
                  }}
                  className='shrink-0 px-3.5 pt-2.5 pb-1.5 border-b border-white/10 bg-black/25'
                >
                  <div className='relative'>
                    <Search size={13} className='absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none' />
                    <input
                      ref={searchInputRef}
                      type='search'
                      enterKeyHint='search'
                      autoComplete='off'
                      autoCorrect='off'
                      autoCapitalize='none'
                      spellCheck={false}
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (isKeyboardCommitEvent(e) || isKeyboardCancelEvent(e)) {
                          e.preventDefault();
                          e.stopPropagation();
                          dismissMobileKeyboard(e.currentTarget);
                        }
                      }}
                      placeholder='Buscar por nombre o sigla (sin tildes)...'
                      aria-label='Buscar opción'
                      className={`w-full bg-black/55 border border-white/15 ${styles.focusBorder} rounded-md pl-8 pr-8 py-1.5 text-[11px] font-bold text-white placeholder:text-slate-500 outline-none`}
                    />
                    {query && (
                      <button
                        type='button'
                        onClick={() => setQuery('')}
                        aria-label='Limpiar búsqueda'
                        className='absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-slate-400 hover:text-white cursor-pointer'
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                </form>
              )}

              {/* Option list */}
              <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar p-2.5 sm:p-3 space-y-1.5'>
                {filtered.length === 0 ? (
                  <div className='py-8 text-center text-xs font-bold uppercase text-slate-400'>
                    Sin coincidencias para &quot;{query}&quot;
                  </div>
                ) : (
                  filtered.map((opt) => {
                    const isSelected = opt.value === value;
                    const strength = opt.stats ? opt.stats.att + opt.stats.opp + opt.stats.def : null;
                    return (
                      <button
                        key={opt.value}
                        type='button'
                        data-sfx='action'
                        onClick={() => {
                          onChange(opt.value);
                          setOpen(false);
                        }}
                        className={`w-full text-left p-2 rounded-lg border flex items-center justify-between gap-2.5 transition-all cursor-pointer active:scale-[0.99] ${
                          isSelected
                            ? styles.selectedCard
                            : 'bg-black/40 hover:bg-black/60 border-white/10 hover:border-emerald-400/35'
                        }`}
                      >
                        <div className='flex items-center gap-2.5 min-w-0 flex-1'>
                          {opt.shield && (
                            <Shield
                              color1={opt.shield.color1}
                              color2={opt.shield.color2}
                              initial={opt.shield.name || opt.label}
                              size='xs'
                              isFlag={opt.shield.isFlag}
                              logoUrl={opt.shield.logoUrl ?? null}
                              crestStyle={opt.shield.logoUrl ? null : (opt.shield.crestStyle ?? null)}
                            />
                          )}
                          <div className='min-w-0 flex-1'>
                            <div className='flex items-center gap-1.5 flex-wrap'>
                              {opt.badge && (
                                <span className={`text-[8.5px] font-black px-1.5 py-0.5 rounded-xs border shrink-0 uppercase ${styles.badge}`}>
                                  {opt.badge}
                                </span>
                              )}
                              <span className='text-[11px] font-black uppercase italic text-white leading-tight break-words'>
                                {opt.label}
                              </span>
                            </div>
                            {opt.subtitle && (
                              <p className='text-[8.5px] font-bold text-slate-300 uppercase mt-0.5 leading-tight'>
                                {opt.subtitle}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className='flex items-center gap-2 shrink-0'>
                          {opt.stats && (
                            <div className='flex items-center gap-1 text-[8.5px] font-black tabular-nums'>
                              <span className='px-1.5 py-0.5 rounded-xs bg-black/50 border border-white/10 text-emerald-300'>
                                {opt.stats.att}/{opt.stats.opp}/{opt.stats.def}
                              </span>
                              {strength !== null && (
                                <span className='px-1.5 py-0.5 rounded-xs bg-amber-500/15 border border-amber-400/30 text-amber-300'>
                                  F{strength}
                                </span>
                              )}
                            </div>
                          )}
                          <div
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300'
                                : 'bg-black/40 border-white/10 text-transparent'
                            }`}
                          >
                            <Check size={12} strokeWidth={3} />
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Footer */}
              <div className='shrink-0 px-3.5 py-2 bg-[#041109] border-t border-white/10 flex justify-end'>
                <button
                  type='button'
                  data-sfx='back'
                  onClick={() => setOpen(false)}
                  className='px-3.5 py-1.5 rounded-md bg-slate-800/90 hover:bg-slate-700 border border-white/15 text-[10px] font-black uppercase italic text-slate-200 cursor-pointer active:scale-95 transition-all'
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type='button'
        disabled={disabled}
        aria-label={ariaLabel || modalTitle}
        aria-haspopup='dialog'
        aria-expanded={open}
        onClick={() => !disabled && setOpen(true)}
        className={`w-full bg-[#041109]/85 hover:bg-[#082012] border rounded-sm px-2 py-1.5 flex items-center justify-between gap-2 text-left transition-all cursor-pointer active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed ${styles.trigger} ${className}`}
      >
        <div className='flex items-center gap-2 min-w-0 flex-1'>
          {selected?.shield && (
            <Shield
              color1={selected.shield.color1}
              color2={selected.shield.color2}
              initial={selected.shield.name || selected.label}
              size='xs'
              isFlag={selected.shield.isFlag}
              logoUrl={selected.shield.logoUrl ?? null}
              crestStyle={selected.shield.logoUrl ? null : (selected.shield.crestStyle ?? null)}
            />
          )}
          <div className='min-w-0 flex-1'>
            <div className='flex items-center gap-1 min-w-0'>
              {selected?.badge && (
                <span className={`text-[8px] font-black px-1 py-0.5 rounded-xs border shrink-0 uppercase ${styles.badge}`}>
                  {selected.badge}
                </span>
              )}
              <span className='text-[10.5px] font-black uppercase italic break-words leading-tight text-white'>
                {selected ? selected.label : placeholder}
              </span>
            </div>
            {selected?.stats && (
              <span className='text-[8px] font-bold text-slate-300 tabular-nums block leading-tight'>
                ATK {selected.stats.att} · OPP {selected.stats.opp} · DEF {selected.stats.def}
              </span>
            )}
          </div>
        </div>
        <ChevronDown size={13} className='shrink-0 opacity-80' />
      </button>
      {modalNode}
    </>
  );
};

const KIT_COLOR_PALETTE: { hex: string; name: string }[] = [
  { hex: '#ffffff', name: 'Blanco' },
  { hex: '#e2e8f0', name: 'Plata' },
  { hex: '#94a3b8', name: 'Gris' },
  { hex: '#1e293b', name: 'Antracita' },
  { hex: '#000000', name: 'Negro' },
  { hex: '#e30613', name: 'Rojo Club' },
  { hex: '#cb3524', name: 'Carmesí' },
  { hex: '#8b0000', name: 'Granate' },
  { hex: '#a71930', name: 'Burdeos' },
  { hex: '#6c1d45', name: 'Vino' },
  { hex: '#f97316', name: 'Naranja' },
  { hex: '#f68712', name: 'Ámbar' },
  { hex: '#facc15', name: 'Amarillo' },
  { hex: '#fde100', name: 'Dorado' },
  { hex: '#00a650', name: 'Verde' },
  { hex: '#006532', name: 'Esmeralda' },
  { hex: '#16a34a', name: 'Césped' },
  { hex: '#0c321c', name: 'Bosque' },
  { hex: '#14b8a6', name: 'Turquesa' },
  { hex: '#00bfff', name: 'Celeste' },
  { hex: '#87ceeb', name: 'Cielo' },
  { hex: '#009fe3', name: 'Azuli' },
  { hex: '#00529f', name: 'Azul Real' },
  { hex: '#0033a0', name: 'Azul Intenso' },
  { hex: '#1e3a8a', name: 'Marino' },
  { hex: '#001489', name: 'Azul Oscuro' },
  { hex: '#542f88', name: 'Violeta' },
  { hex: '#4b2e83', name: 'Púrpura' },
  { hex: '#951b81', name: 'Magenta' },
  { hex: '#ec4899', name: 'Rosa' },
  { hex: '#ffc0cb', name: 'Rosa Claro' },
  { hex: '#754b29', name: 'Marrón' }
];

interface GameColorSwatchProps {
  value: string;
  onChange: (nextHex: string) => void;
  ariaLabel?: string;
  title?: string;
  size?: 'xs' | 'sm' | 'md';
  previewName?: string;
  previewIsFlag?: boolean;
  partnerColor?: string;
  roleInPair?: 'primary' | 'secondary';
}

const SWATCH_SIZE = {
  xs: 'w-4 h-4 rounded-xs',
  sm: 'w-5 h-5 rounded-xs',
  md: 'w-6 h-6 rounded-sm'
} as const;

export const GameColorSwatch: React.FC<GameColorSwatchProps> = ({
  value,
  onChange,
  ariaLabel = 'Elegir color',
  title,
  size = 'sm',
  previewName = 'Club',
  previewIsFlag = false,
  partnerColor = '#ffffff',
  roleInPair = 'primary'
}) => {
  const [open, setOpen] = useState(false);
  const [draftHex, setDraftHex] = useState(value || '#0033a0');

  useBackHandler(open, () => setOpen(false));

  useEffect(() => {
    if (open) {
      setDraftHex(/^#[0-9a-fA-F]{6}$/.test(value) ? value.toLowerCase() : '#0033a0');
    }
  }, [open, value]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const validHex = /^#[0-9a-fA-F]{6}$/.test(draftHex) ? draftHex.toLowerCase() : value;
  const previewC1 = roleInPair === 'primary' ? validHex : partnerColor;
  const previewC2 = roleInPair === 'primary' ? partnerColor : validHex;

  const modalNode =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            className='fixed inset-0 z-[190] bg-[#030c06]/65 flex items-center justify-center p-2.5 sm:p-4 shortland:p-1.5'
            onClick={() => setOpen(false)}
          >
            <div
              role='dialog'
              aria-modal='true'
              aria-label={title || ariaLabel}
              onClick={(e) => e.stopPropagation()}
              className='w-full max-w-sm max-h-[88dvh] bg-[#06180d]/92 sim-modal-shell sim-view-enter border border-emerald-400/35 rounded-xl shadow-[0_24px_60px_rgba(0,0,0,0.88)] flex flex-col overflow-hidden'
            >
              <div className='shrink-0 px-3.5 py-2.5 bg-[#092418]/75 border-b border-emerald-400/25 flex items-center justify-between gap-2'>
                <div className='flex items-center gap-2 min-w-0'>
                  <div className='w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0'>
                    <Palette size={14} />
                  </div>
                  <div className='min-w-0'>
                    <h3 className='text-xs font-black uppercase italic text-white leading-tight'>
                      {roleInPair === 'primary' ? 'Color Principal' : 'Color Secundario'}
                    </h3>
                    <p className='text-[9px] font-bold uppercase tracking-wider text-[#c6d0ca] break-words leading-tight'>
                      {previewName}
                    </p>
                  </div>
                </div>
                <button
                  type='button'
                  data-sfx='back'
                  onClick={() => setOpen(false)}
                  aria-label='Cerrar selector de color'
                  className='p-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 hover:text-white cursor-pointer'
                >
                  <X size={14} />
                </button>
              </div>

              <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar p-3.5 space-y-3'>
                {/* Live Shield preview */}
                <div className='flex items-center gap-3 bg-black/45 p-2.5 rounded-lg border border-white/10'>
                  <Shield
                    color1={previewC1}
                    color2={previewC2}
                    initial={previewName}
                    size='md'
                    isFlag={previewIsFlag}
                  />
                  <div className='flex-1 min-w-0 space-y-1'>
                    <span className='text-[9px] font-black uppercase text-slate-400 block'>
                      Código Hexadecimal
                    </span>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        dismissMobileKeyboard();
                      }}
                      className='flex items-center gap-2'
                    >
                      <span
                        className='w-6 h-6 rounded-sm border border-white/25 shrink-0'
                        style={{ backgroundColor: validHex }}
                      />
                      <input
                        type='text'
                        enterKeyHint='done'
                        autoComplete='off'
                        autoCorrect='off'
                        autoCapitalize='characters'
                        spellCheck={false}
                        maxLength={7}
                        value={draftHex}
                        onChange={(e) => {
                          let raw = e.target.value.trim();
                          if (raw && !raw.startsWith('#')) raw = `#${raw}`;
                          setDraftHex(raw);
                        }}
                        onKeyDown={(e) => {
                          if (isKeyboardCommitEvent(e) || isKeyboardCancelEvent(e)) {
                            e.preventDefault();
                            e.stopPropagation();
                            dismissMobileKeyboard(e.currentTarget);
                          }
                        }}
                        aria-label='Código hex del color'
                        className='flex-1 min-w-0 bg-black/60 border border-white/15 focus:border-emerald-400 rounded-md px-2 py-1 text-xs font-mono font-bold uppercase text-white outline-none'
                      />
                    </form>
                  </div>
                </div>

                {/* Football Kit Palette */}
                <div>
                  <span className='text-[8.5px] font-black uppercase text-slate-400 block mb-1.5'>
                    Paleta Oficial de Clubes:
                  </span>
                  <div className='grid grid-cols-8 gap-1.5'>
                    {KIT_COLOR_PALETTE.map((swatch) => {
                      const active = validHex.toLowerCase() === swatch.hex.toLowerCase();
                      return (
                        <button
                          key={swatch.hex}
                          type='button'
                          title={`${swatch.name} (${swatch.hex})`}
                          aria-label={swatch.name}
                          onClick={() => {
                            setDraftHex(swatch.hex);
                            onChange(swatch.hex);
                            setOpen(false);
                          }}
                          className={`h-7 rounded-md border transition-transform cursor-pointer active:scale-95 flex items-center justify-center ${
                            active
                              ? 'border-emerald-400 ring-2 ring-emerald-400/60 scale-105'
                              : 'border-white/20 hover:scale-105'
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                        >
                          {active && (
                            <Check
                              size={12}
                              strokeWidth={3}
                              className={swatch.hex === '#ffffff' || swatch.hex === '#fde100' || swatch.hex === '#facc15' || swatch.hex === '#e2e8f0' ? 'text-slate-950' : 'text-white'}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className='shrink-0 px-3.5 py-2.5 bg-[#041109] border-t border-white/10 flex items-center justify-end gap-2'>
                <button
                  type='button'
                  data-sfx='back'
                  onClick={() => setOpen(false)}
                  className='px-3 py-1.5 rounded-md bg-slate-800/90 hover:bg-slate-700 border border-white/15 text-[10px] font-black uppercase italic text-slate-200 cursor-pointer'
                >
                  Cancelar
                </button>
                <button
                  type='button'
                  data-sfx='action'
                  onClick={() => {
                    onChange(validHex);
                    setOpen(false);
                  }}
                  className='px-3.5 py-1.5 rounded-md cn-primary-cta text-[10px] font-black uppercase italic flex items-center gap-1 cursor-pointer'
                >
                  <Check size={12} className='text-emerald-300' /> Aplicar
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type='button'
        aria-label={ariaLabel}
        title={title || ariaLabel}
        onClick={() => setOpen(true)}
        className={`${SWATCH_SIZE[size]} border border-white/25 hover:border-emerald-300 shadow-inner cursor-pointer shrink-0 transition-transform active:scale-95`}
        style={{ backgroundColor: value }}
      />
      {modalNode}
    </>
  );
};
