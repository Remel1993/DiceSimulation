// UI Atomic Components and Badges for Dice Football
import React, { useState, useEffect, useId } from 'react';
import { 
  Trophy, TrendingUp, AlertCircle, Flame, Dice6, Swords, Eye, Star, Newspaper,
  Dice1, Dice2, Dice3, Dice4, Dice5, Dices, ChevronLeft, X 
} from 'lucide-react';
import { getCountryCode, getLocalFlagUrlForCode, getRemoteFlagUrlForCode } from '@/lib/countries';
import { getActiveCustomCrest, type CustomCrestStyle } from '@/lib/customClubCrests';
import { openTeamSpotlight } from '@/lib/teamSpotlight';
import { ModalBackgroundLayer, type ModalBgKind } from './ModalBackgroundLayer';

export const getLast5 = (teamId: any, history: any[]) => {
  if (!Array.isArray(history) || !history.length) return [];
  const out: string[] = [];
  for (let i = 0; i < history.length && out.length < 5; i++) {
    const dayResults = history[i]?.results;
    if (!Array.isArray(dayResults)) continue;
    const matches = dayResults.filter((r: any) => r && (r.hId === teamId || r.aId === teamId));
    for (let j = matches.length - 1; j >= 0 && out.length < 5; j--) {
      const res = matches[j];
      if (res.sh == null || res.sa == null) continue;
      const isHome = res.hId === teamId;
      const gf = isHome ? res.sh : res.sa;
      const ga = isHome ? res.sa : res.sh;
      let r = gf > ga ? 'W' : gf === ga ? 'D' : 'L';
      if (gf === ga && res.penH != null && res.penA != null) {
        const pf = isHome ? res.penH : res.penA;
        const pa = isHome ? res.penA : res.penH;
        if (pf !== pa) r = pf > pa ? 'W' : 'L';
      }
      out.push(r);
    }
  }
  return out.reverse();
};

export const FormBadges = ({ form }: { form: string[] }) => {
  if (!form.length) return <span className='text-[10px] font-bold text-slate-400'>—</span>;
  return (
    <div className='flex items-center justify-center gap-1'>
      {form.map((r, i) => (
        <span
          key={i}
          title={r === 'W' ? 'Victoria' : r === 'D' ? 'Empate' : 'Derrota'}
          className={`w-[18px] h-[18px] rounded-sm flex items-center justify-center text-[9.5px] font-black text-white ${r === 'W' ? 'bg-emerald-600' : r === 'D' ? 'bg-slate-600' : 'bg-rose-600'}`}
        >{r === 'W' ? 'V' : r === 'D' ? 'E' : 'D'}</span>
      ))}
    </div>
  );
};

export const getTeamLogoSlug = (name?: string): string => {
  if (!name) return '';
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
};

const renderCustomCrestShape = (shape: CustomCrestStyle['shape'], props: React.SVGProps<SVGPathElement | SVGCircleElement>) => {
  if (shape === 'round') {
    return <circle cx='32' cy='36' r='27' {...(props as React.SVGProps<SVGCircleElement>)} />;
  }
  if (shape === 'modern') {
    return <path d='M8,5 H56 L53,48 L32,67 L11,48 Z' {...(props as React.SVGProps<SVGPathElement>)} />;
  }
  return <path d='M6,5 H58 V37 C58,54 32,67 32,67 C32,67 6,54 6,37 Z' {...(props as React.SVGProps<SVGPathElement>)} />;
};

const renderCustomCrestSymbol = (symbol: CustomCrestStyle['symbol'], safeInitial: string) => {
  if (symbol === 'star') {
    return (
      <polygon
        points='32,21 35.4,29.1 44.2,29.8 37.5,35.6 39.6,44.2 32,39.6 24.4,44.2 26.5,35.6 19.8,29.8 28.6,29.1'
        fill='#fde047'
        stroke='rgba(0,0,0,0.8)'
        strokeWidth='2.2'
        strokeLinejoin='round'
      />
    );
  }
  if (symbol === 'crown') {
    return (
      <path
        d='M18,43 L20,26 L27,33 L32,22 L37,33 L44,26 L46,43 Z M18,45 H46 V48 H18 Z'
        fill='#fde047'
        stroke='rgba(0,0,0,0.8)'
        strokeWidth='2'
        strokeLinejoin='round'
      />
    );
  }
  if (symbol === 'bolt') {
    return (
      <polygon
        points='35,19 22,38 31,38 28,52 42,32 33,32'
        fill='#fde047'
        stroke='rgba(0,0,0,0.8)'
        strokeWidth='2'
        strokeLinejoin='round'
      />
    );
  }
  if (symbol === 'ball') {
    return (
      <g>
        <circle cx='32' cy='36' r='11' fill='#ffffff' stroke='rgba(0,0,0,0.85)' strokeWidth='2.2' />
        <polygon points='32,30 37.5,34 35.4,40.5 28.6,40.5 26.5,34' fill='#0f172a' />
      </g>
    );
  }
  return (
    <text
      x='32'
      y='44'
      textAnchor='middle'
      fill='#ffffff'
      stroke='rgba(0,0,0,0.82)'
      strokeWidth='4'
      paintOrder='stroke'
      fontWeight='900'
      fontStyle='italic'
      fontSize='24'
      fontFamily='system-ui, -apple-system, sans-serif'
    >
      {safeInitial}
    </text>
  );
};

const failedCrestSlugs = new Set<string>();

const ShieldComponent = ({ color1, color2, initial, size = 'md', isFlag = false, logoUrl = null, crestStyle = null, inspectable = true }: {
  color1?: string;
  color2?: string;
  initial?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  isFlag?: boolean;
  logoUrl?: string | null;
  crestStyle?: CustomCrestStyle | null;
  inspectable?: boolean;
}) => {
  const rawId = useId();
  const clipId = `crest-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const dims = size === '2xl' ? 'w-28 h-32 sm:w-32 sm:h-36' : size === 'xl' ? 'w-24 h-28' : size === 'lg' ? 'w-20 h-24' : size === 'sm' ? 'w-8 h-10' : size === 'xs' ? 'w-5 h-6' : 'w-12 h-14';
  const imgDims = size === '2xl' ? 'w-28 h-20 sm:w-32 sm:h-24' : size === 'xl' ? 'w-24 h-18' : size === 'lg' ? 'w-20 h-14' : size === 'sm' ? 'w-8 h-6' : size === 'xs' ? 'w-5 h-4' : 'w-12 h-8';
  const fontSize = size === '2xl' ? 'text-4xl' : size === 'xl' ? 'text-3xl' : size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-[10px]' : size === 'xs' ? 'text-[8px]' : 'text-sm';
  const safeInitial = initial ? initial.trim()[0]?.toUpperCase() || '?' : '?';
  const slug = !isFlag ? getTeamLogoSlug(initial) : '';
  const isKnownMissingCrest = Boolean(slug && failedCrestSlugs.has(slug));
  const [logoFailed, setLogoFailed] = useState(isKnownMissingCrest);
  const [flagStage, setFlagStage] = useState<'local' | 'remote' | 'failed'>('local');

  const registryCrest = !isFlag && initial ? getActiveCustomCrest(initial) : null;
  const hasExplicitCustom = logoUrl !== null || crestStyle !== null;
  const effectiveLogoUrl = hasExplicitCustom ? (logoUrl || null) : (registryCrest?.logoUrl || null);
  const effectiveCrestStyle = hasExplicitCustom ? (crestStyle || null) : (registryCrest?.crestStyle || null);

  const trimmedName = initial ? initial.trim() : '';
  const canInspect = inspectable !== false && Boolean(trimmedName && !['?', 'club', 'país', 'pais', 'tbd'].includes(trimmedName.toLowerCase()));
  const inspectCls = canInspect ? 'cursor-pointer hover:scale-105 active:scale-95 transition-transform' : '';
  const inspectTitle = canInspect ? `Ver ficha de ${trimmedName}` : undefined;
  const shadowCls = size === 'xs' || size === 'sm' || size === '2xl' ? '' : 'drop-shadow-sm';

  const handleInspect = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canInspect) return;
    if (e.currentTarget.closest('button, a')) return;
    e.stopPropagation();
    openTeamSpotlight({
      name: trimmedName,
      color1,
      color2,
      isFlag,
      logoUrl: effectiveLogoUrl,
      crestStyle: effectiveCrestStyle,
    });
  };

  useEffect(() => {
    setLogoFailed(!effectiveLogoUrl && isKnownMissingCrest);
    setFlagStage('local');
  }, [initial, isFlag, effectiveLogoUrl, isKnownMissingCrest]);

  if (isFlag) {
    const code = getCountryCode(initial || '');
    const flagSrc =
      flagStage === 'local'
        ? getLocalFlagUrlForCode(code)
        : flagStage === 'remote'
          ? getRemoteFlagUrlForCode(code)
          : null;
    if (code && flagSrc && flagStage !== 'failed') {
      return (
        <div
          onClick={canInspect ? handleInspect : undefined}
          title={inspectTitle}
          className={`${imgDims} relative overflow-hidden shadow-sm rounded-sm border border-white/10 shrink-0 ${inspectCls}`}
        >
          <img
            src={flagSrc}
            alt={initial}
            loading='lazy'
            decoding='async'
            className='w-full h-full object-cover'
            onError={() => {
              if (flagStage === 'local' && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
                setFlagStage('remote');
              } else {
                setFlagStage('failed');
              }
            }}
          />
        </div>
      );
    }
    return (
      <div
        onClick={canInspect ? handleInspect : undefined}
        title={inspectTitle}
        className={`${dims} relative overflow-hidden shadow-sm rounded-lg border border-white/10 shrink-0 ${inspectCls}`}
      >
        <div className='absolute inset-0 flex flex-col'>
          <div className='h-1/2 w-full' style={{ backgroundColor: color1 || '#333' }}></div>
          <div className='h-1/2 w-full' style={{ backgroundColor: color2 || '#666' }}></div>
        </div>
        <div className='absolute inset-0 flex items-center justify-center'>
          <span className={`${fontSize} font-black text-white mix-blend-difference italic`}>{safeInitial}</span>
        </div>
      </div>
    );
  }

  if (effectiveLogoUrl && !logoFailed) {
    return (
      <div
        onClick={canInspect ? handleInspect : undefined}
        title={inspectTitle}
        className={`${dims} relative flex items-center justify-center shrink-0 p-0.5 ${inspectCls}`}
      >
        <img
          src={effectiveLogoUrl}
          alt={initial || 'Escudo'}
          loading='lazy'
          decoding='async'
          className={`w-full h-full object-contain rounded-sm ${shadowCls}`}
          onError={() => setLogoFailed(true)}
        />
      </div>
    );
  }

  if (effectiveCrestStyle) {
    const c1 = color1 || '#059669';
    const c2 = color2 || '#ffffff';
    return (
      <div
        onClick={canInspect ? handleInspect : undefined}
        title={inspectTitle}
        className={`${dims} relative flex items-center justify-center shrink-0 ${inspectCls}`}
      >
        <svg viewBox='0 0 64 72' className={`w-full h-full overflow-visible ${shadowCls}`} aria-label={initial || 'Escudo'}>
          <defs>
            <clipPath id={clipId}>
              {renderCustomCrestShape(effectiveCrestStyle.shape, {})}
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            <rect x='0' y='0' width='64' height='72' fill={c1} />
            {effectiveCrestStyle.pattern === 'halves' && (
              <rect x='32' y='0' width='32' height='72' fill={c2} />
            )}
            {effectiveCrestStyle.pattern === 'stripes' && (
              <g fill={c2}>
                <rect x='11' y='0' width='9' height='72' />
                <rect x='27.5' y='0' width='9' height='72' />
                <rect x='44' y='0' width='9' height='72' />
              </g>
            )}
            {effectiveCrestStyle.pattern === 'sash' && (
              <polygon points='-6,58 58,-6 70,6 6,70' fill={c2} />
            )}
            {effectiveCrestStyle.pattern === 'hoops' && (
              <g fill={c2}>
                <rect x='0' y='14' width='64' height='10' />
                <rect x='0' y='32' width='64' height='10' />
                <rect x='0' y='50' width='64' height='10' />
              </g>
            )}
            {effectiveCrestStyle.pattern === 'cross' && (
              <g fill={c2}>
                <rect x='26' y='0' width='12' height='72' />
                <rect x='0' y='30' width='64' height='12' />
              </g>
            )}
            <path d='M0,0 H64 V32 Q32,40 0,32 Z' fill='rgba(255,255,255,0.12)' />
          </g>
          {renderCustomCrestShape(effectiveCrestStyle.shape, {
            fill: 'none',
            stroke: 'rgba(255,255,255,0.68)',
            strokeWidth: 2.5
          })}
          {renderCustomCrestSymbol(effectiveCrestStyle.symbol, safeInitial)}
        </svg>
      </div>
    );
  }

  const potentialLogo = slug && !isKnownMissingCrest ? `/crests/${slug}.png` : null;

  if (potentialLogo && !logoFailed) {
    return (
      <div
        onClick={canInspect ? handleInspect : undefined}
        title={inspectTitle}
        className={`${dims} relative flex items-center justify-center shrink-0 p-0.5 ${inspectCls}`}
      >
        <img
          src={potentialLogo}
          alt={initial || 'Escudo'}
          loading='lazy'
          decoding='async'
          className={`w-full h-full object-contain ${shadowCls}`}
          onError={() => {
            if (slug) failedCrestSlugs.add(slug);
            setLogoFailed(true);
          }}
        />
      </div>
    );
  }

  return (
    <div
      onClick={canInspect ? handleInspect : undefined}
      title={inspectTitle}
      className={`${dims} relative overflow-hidden shadow-sm shrink-0 ${inspectCls}`}
      style={{ clipPath: 'polygon(0% 0%, 100% 0%, 100% 80%, 50% 100%, 0% 80%)' }}
    >
      <div className='absolute inset-0 flex'>
        <div className='w-1/2 h-full' style={{ backgroundColor: color1 || '#333' }}></div>
        <div className='w-1/2 h-full' style={{ backgroundColor: color2 || '#666' }}></div>
      </div>
      <div className='absolute inset-0 flex items-center justify-center'>
        <span className={`${fontSize} font-black text-white mix-blend-difference italic`}>{safeInitial}</span>
      </div>
    </div>
  );
};

export const Shield = React.memo(ShieldComponent);

export const DieIcon = ({ value, className }: { value: number; className?: string }) => {
  const icons = [Dice1, Dice2, Dice3, Dice4, Dice5, Dice6];
  const Icon = icons[value - 1] || Dices;
  return <Icon className={className} strokeWidth={1.5} />;
};

export const Confetti = () => (
  <div className='fixed inset-0 pointer-events-none z-[55] overflow-hidden'>
    {[...Array(60)].map((_, i) => (
      <div 
        key={i} className='absolute animate-bounce'
        style={{
          left: (Math.random() * 100) + '%', top: '-10%', width: '8px', height: '8px',
          backgroundColor: ['#ffd700', '#ff0000', '#00ff00', '#0000ff', '#ffffff'][Math.floor(Math.random() * 5)],
          animation: `confetti-fall ${2 + Math.random() * 3}s linear infinite`, animationDelay: `${Math.random() * 2}s`
        }}
      />
    ))}
    <style>{`@keyframes confetti-fall { to { transform: translateY(110vh) rotate(720deg); } }`}</style>
  </div>
);

export const AttrStepper = ({ label, val, min, max, onUpdate }: { label: string; val: number; min: number; max: number; onUpdate: (v: number) => void }) => (
  <div className='flex flex-col items-center bg-black/45 rounded-md p-1.5 border border-white/15'>
    <span className='text-[7px] font-black uppercase text-slate-300 mb-1'>{label}</span>
    <div className='flex items-center gap-2 w-full justify-center'>
      <button type='button' onClick={() => onUpdate(Math.max(min, val - 1))} className='w-5 h-5 bg-slate-800/90 hover:bg-slate-700 rounded-sm text-white text-xs font-bold active:scale-95 flex items-center justify-center transition-all cursor-pointer'>-</button>
      <span className='text-[10px] font-black w-2 text-center text-white'>{val}</span>
      <button type='button' onClick={() => onUpdate(Math.min(max, val + 1))} className='w-5 h-5 bg-slate-800/90 hover:bg-slate-700 rounded-sm text-white text-xs font-bold active:scale-95 flex items-center justify-center transition-all cursor-pointer'>+</button>
    </div>
  </div>
);

export const MenuButton = ({ icon, label, onClick, disabled = false, isDanger = false, isWide = false }: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  isDanger?: boolean;
  isWide?: boolean;
}) => (
  <button 
    type='button'
    onClick={onClick} 
    disabled={disabled}
    className={`
      flex items-center justify-center p-2.5 rounded-md border transition-all 
      ${isWide ? 'flex-row gap-2' : 'flex-col'}
      ${disabled ? 'opacity-30 cursor-not-allowed bg-slate-900/20 border-white/5' : 
        isDanger ? 'bg-red-900/25 border-red-500/35 text-red-400 hover:bg-red-900/45 active:scale-95' : 
        'bg-[#062011]/55 border-emerald-400/25 text-white hover:bg-[#0c351d]/75 active:scale-95 hover:border-amber-400/55'}
    `}
  >
    <div className={isWide ? 'mb-0' : 'mb-1'}>{icon}</div>
    <span className='text-[10px] font-black uppercase italic tracking-wider'>{label}</span>
  </button>
);

export const NewsIcon = ({ type }: { type: string }) => {
  switch (type) {
    case 'leader': return <Trophy size={18} className='text-yellow-400' />;
    case 'crisis': case 'relegation': return <AlertCircle size={18} className='text-red-400' />;
    case 'promotion': case 'rivalry': return <TrendingUp size={18} className='text-emerald-400' />;
    case 'stats': case 'scorer': case 'defense': return <Flame size={18} className='text-orange-400' />;
    case 'momentum': return <TrendingUp size={18} className='text-yellow-400' />;
    case 'luck': return <Dice6 size={18} className='text-purple-400' />;
    case 'derby': return <Swords size={18} className='text-red-500' />;
    case 'preview': return <Eye size={18} className='text-cyan-400' />;
    case 'generic': case 'surprise': return <Star size={18} className='text-blue-400' />;
    default: return <Newspaper size={18} className='text-slate-300' />;
  }
};

export const PenaltyDots = ({ history }: { history: boolean[] }) => {
  const totalLen = history ? history.length : 0;
  const startIdx = totalLen % 5 === 0 && totalLen > 0 ? totalLen - 5 : totalLen - (totalLen % 5);
  const visibleHistory = history && totalLen > 0 ? history.slice(startIdx) : [];

  return (
    <div className="flex justify-center gap-[3px] mb-2 min-h-[14px]">
      {visibleHistory.map((h, i) => {
        const globalIdx = startIdx + i;
        const isNewest = globalIdx === totalLen - 1;
        return (
          <div
            key={globalIdx}
            style={isNewest ? { animation: 'penDotPop 0.35s cubic-bezier(0.34,1.56,0.64,1) both' } : {}}
            className={`w-3.5 h-3.5 rounded-full flex items-center justify-center ${h ? 'bg-green-500 shadow-[0_0_6px_rgba(34,197,94,0.8)]' : 'bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.8)]'}`}
          >
            <span className="text-[9px] text-white font-black">{h ? '✓' : '✗'}</span>
          </div>
        );
      })}
    </div>
  );
};

export const GameModal = ({
  title,
  subtitle,
  icon,
  headerRight,
  onClose,
  children,
  maxWidth = 'max-w-2xl',
  bgKind,
  scrollBody = true,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  headerRight?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
  bgKind?: ModalBgKind;
  scrollBody?: boolean;
}) => (
  <div
    className='fixed inset-0 z-[70] bg-[#030c06]/65 flex items-center justify-center p-2 sm:p-4 shortland:p-1.5'
    onClick={onClose}
  >
    <div
      role='dialog'
      aria-modal='true'
      aria-label={title}
      onClick={(e) => e.stopPropagation()}
      className={`relative w-full ${maxWidth} max-h-[92dvh] shortland:max-h-[96dvh] flex flex-col bg-[#06180d]/90 sim-modal-shell border border-emerald-400/35 rounded-lg shadow-[0_24px_70px_rgba(0,0,0,0.85)] overflow-hidden sim-view-enter`}
    >
      {bgKind && <ModalBackgroundLayer kind={bgKind} />}
      <div className='relative z-10 shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2 px-3 py-2 shortland:px-2.5 shortland:py-1.5 bg-[#092815]/82 border-b border-emerald-400/20'>
        <div className='flex items-center justify-between gap-2 min-w-0 flex-1'>
          <div className='flex items-center gap-2 min-w-0 flex-1'>
            <button
              type='button'
              data-sfx='back'
              onClick={onClose}
              aria-label='Cerrar ventana'
              className='p-1.5 bg-[#041109]/90 hover:bg-slate-800 rounded-md text-amber-300 hover:text-white active:scale-95 transition-all border border-amber-400/35 shrink-0 cursor-pointer'
            >
              <ChevronLeft size={15} />
            </button>
            {icon && <div className='shrink-0'>{icon}</div>}
            <div className='min-w-0 flex-1'>
              <h2 className='text-[13px] sm:text-base font-black uppercase italic text-white leading-tight break-words'>
                {title}
              </h2>
              {subtitle && (
                <p className='text-[9.5px] sm:text-[10.5px] font-bold uppercase tracking-wider text-amber-300/95 leading-tight break-words mt-0.5'>
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <div className='flex items-center gap-1.5 shrink-0 sm:hidden'>
            <button
              type='button'
              onClick={onClose}
              aria-label={`Cerrar ${title}`}
              className='p-1.5 bg-white/10 hover:bg-rose-500/25 rounded-md text-slate-200 hover:text-rose-200 active:scale-95 transition-all border border-white/15 hover:border-rose-400/40 cursor-pointer'
            >
              <X size={15} />
            </button>
          </div>
        </div>
        <div className={`items-center justify-end gap-1.5 shrink-0 ${headerRight ? 'flex' : 'hidden sm:flex'}`}>
          {headerRight}
          <button
            type='button'
            onClick={onClose}
            aria-label={`Cerrar ${title}`}
            className='hidden sm:flex p-1.5 bg-white/10 hover:bg-rose-500/25 rounded-md text-slate-200 hover:text-rose-200 active:scale-95 transition-all border border-white/15 hover:border-rose-400/40 cursor-pointer'
          >
            <X size={15} />
          </button>
        </div>
      </div>
      <div
        className={
          scrollBody
            ? 'relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-y-contain [touch-action:pan-x_pan-y] custom-scrollbar p-2.5 pb-4 sm:p-3 sm:pb-4 shortland:p-2'
            : 'relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden p-2.5 sm:p-3 shortland:p-2'
        }
      >
        {children}
      </div>
    </div>
  </div>
);

