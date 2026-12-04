import React, { useEffect, useState } from 'react';
import {
  Settings, FolderOpen, X, Trash2, Play, Pause, SkipForward, Music, Calendar, AlertTriangle, Lock, BookOpen,
  Globe, Dices, Trophy, ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield } from '@/components/ui/GameUI';
import { FmManagerIcon } from '@/components/ui/FmIcons';
import { PWAInstallButton } from '@/components/PWAControls';
import { useMusicPlayer } from '@/components/MusicPlayer';
import { WelcomeSettingsModal } from '@/components/WelcomeSettingsModal';
import { WelcomeRulesModal } from '@/components/WelcomeRulesModal';
import { CustomTournamentModal } from '@/components/CustomTournamentModal';
import { useBackHandler } from '@/lib/backNavigation';
import { getMoraleArrow } from '@/lib/careerMorale';
import type { CustomTournamentConfig } from '@/lib/customTournament';
import {
  type CustomTeamOverridesMap,
  type GameMode,
  type SaveSlotSummary,
  type SlotId
} from '@/lib/saveSlots';
import type { ClubBankState } from '@/lib/clubBank';

interface WelcomeScreenProps {
  slotSummaries: SaveSlotSummary[];
  activeSlotId: SlotId | null;
  onStartNewGame: (mode: GameMode, replaceSlotId?: SlotId, customConfig?: CustomTournamentConfig) => void;
  onLoadSlot: (slotId: SlotId) => void;
  onDeleteSlot: (slotId: SlotId) => void;
  teamOverrides: CustomTeamOverridesMap;
  onSaveTeamOverrides: (next: CustomTeamOverridesMap) => void;
  onResetAllTeamOverrides: () => void;
  clubBank: ClubBankState;
  onSaveClubBank: (next: ClubBankState) => void;
  onResetClubBank: () => void;
}

const WelcomeStadiumIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox='0 0 64 64' fill='none' className={className} aria-hidden='true'>
    <defs>
      <linearGradient id='welcomeStadiumGlow' x1='0' y1='0' x2='1' y2='1'>
        <stop offset='0%' stopColor='#34d399' stopOpacity='0.45' />
        <stop offset='75%' stopColor='#10b981' stopOpacity='0.14' />
        <stop offset='100%' stopColor='#10b981' stopOpacity='0' />
      </linearGradient>
    </defs>
    {/* Soft top-left duotone square backdrop matching original icon */}
    <rect x='4' y='5' width='33' height='36' rx='2' fill='url(#welcomeStadiumGlow)' />

    {/* Left & right flags + center scoreboard */}
    <path
      d='M12 9.5L5.5 13L12 15.5Z'
      fill='#064e3b'
      stroke='#34d399'
      strokeWidth='2.8'
      strokeLinejoin='round'
    />
    <path d='M12 9.5V21.5' stroke='#d1fae5' strokeWidth='3.2' strokeLinecap='round' />

    <path
      d='M52 9.5L58.5 13L52 15.5Z'
      fill='#064e3b'
      stroke='#34d399'
      strokeWidth='2.8'
      strokeLinejoin='round'
    />
    <path d='M52 9.5V21.5' stroke='#d1fae5' strokeWidth='3.2' strokeLinecap='round' />

    <path d='M26.5 15.5V19.5M37.5 15.5V19.5' stroke='#d1fae5' strokeWidth='3' strokeLinecap='round' />
    <rect
      x='22.5'
      y='8.5'
      width='19'
      height='7'
      rx='1.6'
      fill='#062d1f'
      stroke='#34d399'
      strokeWidth='3'
    />

    {/* Stadium outer shell */}
    <path
      d='M4.5 26.5V45C4.5 52.5 16.5 56 32 56C47.5 56 59.5 52.5 59.5 45V26.5'
      fill='#071f16'
      stroke='#d1fae5'
      strokeWidth='3.4'
      strokeLinejoin='round'
    />

    {/* Mid exterior tier divider */}
    <path
      d='M4.5 36C4.5 42.5 16.5 45.5 32 45.5C47.5 45.5 59.5 42.5 59.5 36'
      stroke='#d1fae5'
      strokeWidth='3'
      fill='none'
    />

    {/* 7 vertical facade windows/ribs */}
    <path
      d='M9.5 33.6V36.4M16.5 36V38.8M24 37.8V40.6M32 38.3V41.1M40 37.8V40.6M47.5 36V38.8M54.5 33.6V36.4'
      stroke='#34d399'
      strokeWidth='2.8'
      strokeLinecap='round'
    />

    {/* Bottom center entrance gate */}
    <path
      d='M26 55.2V49.5H38V55.2'
      fill='#10b981'
      fillOpacity='0.22'
      stroke='#d1fae5'
      strokeWidth='3'
      strokeLinejoin='round'
    />

    {/* Upper rim ellipse & inner bowl */}
    <ellipse
      cx='32'
      cy='26.5'
      rx='27.5'
      ry='8'
      fill='#08261a'
      stroke='#d1fae5'
      strokeWidth='3.4'
    />
    <path
      d='M16 24.4L20 27.4M32 22V27M48 24.4L44 27.4'
      stroke='#34d399'
      strokeWidth='2.8'
      strokeLinecap='round'
    />
    <path
      d='M8 29C15 25 49 25 56 29'
      stroke='#d1fae5'
      strokeWidth='3'
      strokeLinecap='round'
      fill='none'
    />
  </svg>
);

const WelcomeLoadDiskIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox='0 0 64 64' fill='none' className={className} aria-hidden='true'>
    {/* Floppy disk body with chamfered top-right corner */}
    <path
      d='M12 5H39L57 23V54A5 5 0 0 1 52 59H12A5 5 0 0 1 7 54V10A5 5 0 0 1 12 5Z'
      fill='#08261a'
      stroke='#d1fae5'
      strokeWidth='3.4'
      strokeLinejoin='round'
    />

    {/* Top shutter sleeve + divider + emerald notch */}
    <path
      d='M14 5V17A4 4 0 0 0 18 21H33A4 4 0 0 0 37 17V5'
      fill='#10b981'
      fillOpacity='0.16'
      stroke='#d1fae5'
      strokeWidth='3'
      strokeLinejoin='round'
    />
    <path d='M20 5V21' stroke='#d1fae5' strokeWidth='2.8' />
    <path
      d='M24.5 5V13.5A2.5 2.5 0 0 0 27 16H29.5A2.5 2.5 0 0 0 32 13.5V5Z'
      fill='#34d399'
    />

    {/* Bottom label pocket */}
    <path
      d='M16 59V45A4 4 0 0 1 20 41H44A4 4 0 0 1 48 45V59'
      fill='#10b981'
      fillOpacity='0.16'
      stroke='#d1fae5'
      strokeWidth='3'
      strokeLinejoin='round'
    />

    {/* Upward load arrow (flipped upward per user request) */}
    <path
      d='M32 27.2L41.2 36.4A1.7 1.7 0 0 1 40 39.3H36.3V51.4A2 2 0 0 1 34.3 53.4H29.7A2 2 0 0 1 27.7 51.4V39.3H24A1.7 1.7 0 0 1 22.8 36.4Z'
      fill='#34d399'
      stroke='#08261a'
      strokeWidth='3.2'
      strokeLinejoin='round'
      style={{ paintOrder: 'stroke' }}
    />
  </svg>
);

const DSBrandEmblem: React.FC = () => (
  <svg
    viewBox='0 0 400 220'
    className='w-[176px] sm:w-[225px] md:w-[260px] shortland:w-[155px] h-auto drop-shadow-[0_14px_28px_rgba(0,0,0,0.88)] select-none'
    role='img'
    aria-label='DS Dice Simulation'
  >
    <defs>
      <linearGradient id='dsDMetal' x1='0' y1='0' x2='0' y2='1'>
        <stop offset='0%' stopColor='#ffffff' />
        <stop offset='55%' stopColor='#e2e8f0' />
        <stop offset='100%' stopColor='#94a3b8' />
      </linearGradient>
      <linearGradient id='dsSEmerald' x1='0' y1='0' x2='1' y2='1'>
        <stop offset='0%' stopColor='#86efac' />
        <stop offset='42%' stopColor='#22c55e' />
        <stop offset='100%' stopColor='#15803d' />
      </linearGradient>
      <linearGradient id='dsRingGlow' x1='0' y1='0' x2='1' y2='1'>
        <stop offset='0%' stopColor='#bbf7d0' />
        <stop offset='55%' stopColor='#22c55e' />
        <stop offset='100%' stopColor='#15803d' />
      </linearGradient>
    </defs>

    {/* Soccer ball tucked behind upper-right of S */}
    <g transform='translate(256, 74)'>
      <circle cx='0' cy='0' r='55' fill='#f8fafc' stroke='#031109' strokeWidth='5' />
      <polygon points='-4,-18 17,-10 15,12 -7,18 -20,0' fill='#09130d' />
      <polygon points='-24,-48 10,-52 6,-32 -18,-28' fill='#09130d' />
      <polygon points='38,-34 52,-6 32,-2 22,-22' fill='#09130d' />
      <polygon points='46,24 24,48 16,28 34,12' fill='#09130d' />
      <polygon points='-16,52 -44,34 -28,20 -8,32' fill='#09130d' />
      <polygon points='-52,-10 -44,-36 -26,-24 -32,-2' fill='#09130d' />
      <path
        d='M-4 -18 L-18 -28 M17 -10 L22 -22 M15 12 L34 12 M-7 18 L-8 32 M-20 0 L-32 -2'
        stroke='#09130d'
        strokeWidth='3'
      />
      <circle cx='0' cy='0' r='54' fill='none' stroke='#4ade80' strokeWidth='2.5' opacity='0.6' />
    </g>

    {/* Dynamic emerald swoosh orbiting the emblem */}
    <path
      d='M178 14 C272 2 330 42 320 112 C312 168 248 198 148 200 C236 188 294 156 302 106 C310 48 256 18 178 14 Z'
      fill='url(#dsRingGlow)'
    />
    <path
      d='M72 178 L142 110 L162 110 L96 178 Z'
      fill='#22c55e'
      opacity='0.75'
    />

    {/* Bold italic metallic white D */}
    <path
      fillRule='evenodd'
      clipRule='evenodd'
      d='M84 56 H170 C212 56 234 78 226 118 C218 158 188 180 146 180 H60 L84 56 Z M114 82 L100 154 H142 C166 154 182 142 187 118 C192 94 180 82 156 82 H114 Z'
      fill='url(#dsDMetal)'
      stroke='#031109'
      strokeWidth='7'
      strokeLinejoin='round'
    />

    {/* Bold italic emerald S cleanly overlapping right of D */}
    <path
      d='M312 60 H238 C208 60 188 76 184 98 C180 120 194 132 220 132 H256 C268 132 272 138 270 146 C268 154 260 158 246 158 H182 L176 182 H250 C282 182 304 166 308 142 C312 120 298 108 270 108 H236 C224 108 220 102 222 94 C224 86 232 82 246 82 H306 L312 60 Z'
      fill='url(#dsSEmerald)'
      stroke='#031109'
      strokeWidth='6.5'
      strokeLinejoin='round'
    />
  </svg>
);

function formatSavedDate(ts: number | null): string {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return '';
  }
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  slotSummaries,
  activeSlotId,
  onStartNewGame,
  onLoadSlot,
  onDeleteSlot,
  teamOverrides,
  onSaveTeamOverrides,
  onResetAllTeamOverrides,
  clubBank,
  onSaveClubBank,
  onResetClubBank
}) => {
  const [showLoadModal, setShowLoadModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showNewGameModeModal, setShowNewGameModeModal] = useState(false);
  const [showCustomTournamentModal, setShowCustomTournamentModal] = useState(false);
  const [pendingNewGame, setPendingNewGame] = useState<{ mode: GameMode; customConfig?: CustomTournamentConfig } | null>(null);
  const [showOverwriteModal, setShowOverwriteModal] = useState(false);
  const [confirmDeleteSlotId, setConfirmDeleteSlotId] = useState<SlotId | null>(null);
  const musicCtx = useMusicPlayer();

  useBackHandler(showLoadModal, () => {
    setConfirmDeleteSlotId(null);
    setShowLoadModal(false);
  });
  useBackHandler(showNewGameModeModal, () => setShowNewGameModeModal(false));
  useBackHandler(showOverwriteModal, () => {
    setShowOverwriteModal(false);
    setPendingNewGame(null);
  });

  const occupiedCount = slotSummaries.filter((s) => !s.isEmpty).length;
  const allSlotsFull = occupiedCount === 3;

  const handleNewGameClick = () => {
    setShowNewGameModeModal(true);
  };

  const handleSelectNewGameMode = (mode: GameMode) => {
    setShowNewGameModeModal(false);
    if (mode === 'custom') {
      setShowCustomTournamentModal(true);
      return;
    }
    if (allSlotsFull) {
      setPendingNewGame({ mode });
      setShowOverwriteModal(true);
      return;
    }
    onStartNewGame(mode);
  };

  const handleConfirmCustomTournament = (config: CustomTournamentConfig) => {
    setShowCustomTournamentModal(false);
    if (allSlotsFull) {
      setPendingNewGame({ mode: 'custom', customConfig: config });
      setShowOverwriteModal(true);
      return;
    }
    onStartNewGame('custom', undefined, config);
  };

  // Support Enter / Space shortcut on the welcome screen when no modal is open
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showLoadModal || showSettingsModal || showRulesModal || showNewGameModeModal || showCustomTournamentModal || showOverwriteModal || musicCtx?.isModalOpen) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'BUTTON' || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNewGameClick();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  return (
    <div className='relative h-dvh w-full overflow-hidden bg-[#020b06] text-white select-none flex flex-col'>
      {/* Stadium Night Backdrop */}
      <div
        className='fixed inset-0 bg-cover bg-center bg-no-repeat z-0 pointer-events-none'
        style={{
          backgroundImage: `url('/backgrounds/welcome-stadium.jpg')`
        }}
      />

      {/* Light Contrast Scrim so stadium floodlights & turf shine vividly */}
      <div className='fixed inset-0 z-0 pointer-events-none bg-gradient-to-b from-black/22 via-transparent to-black/44' />

      {/* Foreground Safe Container */}
      <div className='relative z-10 flex-1 min-h-0 flex flex-col cn-safe-screen p-3 sm:p-5 shortland:px-4 shortland:py-2'>
        {/* Top Bar: Optional PWA Install on left, Chamfered Settings Gear on right */}
        <header className='shrink-0 flex items-center justify-between gap-3 pt-3 px-3 sm:pt-4 sm:px-5 shortland:pt-3.5 shortland:px-6'>
          <div className='flex items-center gap-2'>
            <PWAInstallButton variant='welcome' />
          </div>

          <div className='relative flex flex-col items-end shrink-0'>
            <button
              type='button'
              onClick={() => setShowSettingsModal(true)}
              aria-label='Configuración'
              title='Configuración (Sonido y Atributos de Equipos)'
              className='group relative w-11 h-11 shortland:w-9 shortland:h-9 shortland:mt-1 shortland:mr-1.5 flex items-center justify-center text-white hover:text-emerald-100 active:translate-y-[1px] active:scale-95 transition-transform cursor-pointer'
            >
              <svg
                viewBox='0 0 48 48'
                className='absolute inset-0 w-full h-full drop-shadow-[0_6px_14px_rgba(0,0,0,0.78)]'
                aria-hidden='true'
              >
                <polygon
                  points='10,2 46,2 46,38 38,46 2,46 2,10'
                  className='fill-[#1a4c23]/92 stroke-[#489e57]/85 group-hover:fill-[#23612e] group-hover:stroke-[#6ec77d] transition-colors'
                  strokeWidth='2.2'
                  strokeLinejoin='round'
                />
              </svg>
              <Settings size={19} className='relative z-10 shortland:w-4 shortland:h-4 group-hover:rotate-45 transition-transform duration-300' />
            </button>

            <button
              type='button'
              data-testid='welcome-rules-btn'
              data-sfx='action'
              onClick={() => setShowRulesModal(true)}
              aria-label='Reglas y Manual'
              title='Reglas y Manual de Usuario'
              className='group absolute top-full right-0 mt-2 shortland:mt-1.5 w-11 h-11 shortland:w-9 shortland:h-9 shortland:mr-1.5 flex items-center justify-center text-white hover:text-emerald-100 active:translate-y-[1px] active:scale-95 transition-transform cursor-pointer'
            >
              <svg
                viewBox='0 0 48 48'
                className='absolute inset-0 w-full h-full drop-shadow-[0_6px_14px_rgba(0,0,0,0.78)]'
                aria-hidden='true'
              >
                <polygon
                  points='10,2 46,2 46,38 38,46 2,46 2,10'
                  className='fill-[#1a4c23]/92 stroke-[#489e57]/85 group-hover:fill-[#23612e] group-hover:stroke-[#6ec77d] transition-colors'
                  strokeWidth='2.2'
                  strokeLinejoin='round'
                />
              </svg>
              <BookOpen size={18} className='relative z-10 shortland:w-4 shortland:h-4 group-hover:scale-110 transition-transform duration-200' />
            </button>
          </div>
        </header>

        {/* Center Hero Lockup & 2 Main Actions */}
        <main className='flex-1 min-h-0 flex flex-col items-center justify-center px-3 pb-8 sm:pb-12 shortland:px-4 shortland:pb-10'>
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className='w-full max-w-md shortland:max-w-2xl flex flex-col shortland:flex-row items-center justify-center text-center shortland:gap-7'
          >
            {/* Brand Lockup */}
            <div className='flex flex-col items-center text-center shrink-0'>
              {/* DS Soccer Emblem */}
              <DSBrandEmblem />

              {/* Game Title */}
              <h1 className='mt-1 text-2xl sm:text-3xl md:text-4xl shortland:text-2xl font-black italic uppercase tracking-tight leading-none drop-shadow-[0_4px_14px_rgba(0,0,0,0.9)]'>
                <span className='text-white'>DICE </span>
                <span className='text-emerald-400'>SIMULATION</span>
              </h1>

              {/* Subtitle (unboxed, typographic separators) */}
              <p className='mt-1.5 shortland:mt-1 text-[9px] sm:text-[11px] shortland:text-[9px] font-bold uppercase tracking-[0.22em] sm:tracking-[0.26em] shortland:tracking-[0.18em] text-slate-200/90 drop-shadow'>
                FOOTBALL · SIMULATION · COMPETITION
              </p>
            </div>

            {/* Two Primary Skewed Action Buttons (complete 4-edge glowing border) */}
            <div className='mt-5 sm:mt-6 shortland:mt-0 w-full max-w-[270px] sm:max-w-[310px] shortland:max-w-[260px] px-2 shortland:px-0 flex flex-col gap-2.5 shrink-0'>
              <button
                type='button'
                data-start='true'
                data-sfx='action'
                onClick={handleNewGameClick}
                className='group relative w-full h-11 sm:h-12 shortland:h-11 -skew-x-[12deg] rounded-[4px] bg-gradient-to-b from-[#23612e]/92 via-[#1a4c23]/94 to-[#123719]/95 hover:from-[#2b7538]/95 hover:via-[#215c2b]/95 hover:to-[#174520]/95 border-2 border-[#439652]/80 hover:border-[#69c278] shadow-[0_8px_18px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(220,252,231,0.22),inset_0_-3px_0_rgba(3,14,6,0.65)] active:translate-y-[1px] active:scale-[0.985] transition-all cursor-pointer text-left px-4 sm:px-5 shortland:px-4 flex items-center'
              >
                <div className='skew-x-[12deg] flex items-center w-full'>
                  <div className='w-7 sm:w-8 shortland:w-6 flex items-center justify-center shrink-0'>
                    <WelcomeStadiumIcon className='w-6 h-6 sm:w-[26px] sm:h-[26px] shortland:w-5 shortland:h-5 drop-shadow-sm group-hover:scale-110 transition-transform' />
                  </div>
                  <div className='h-5 sm:h-6 shortland:h-5 w-[1.5px] bg-emerald-200/30 mx-2.5 sm:mx-3 shortland:mx-2.5 shrink-0' aria-hidden='true' />
                  <span className='text-sm sm:text-base shortland:text-sm font-black italic uppercase tracking-wider text-white drop-shadow'>
                    NUEVA PARTIDA
                  </span>
                </div>
              </button>

              <button
                type='button'
                onClick={() => setShowLoadModal(true)}
                className='group relative w-full h-11 sm:h-12 shortland:h-11 -skew-x-[12deg] rounded-[4px] bg-gradient-to-b from-[#23612e]/92 via-[#1a4c23]/94 to-[#123719]/95 hover:from-[#2b7538]/95 hover:via-[#215c2b]/95 hover:to-[#174520]/95 border-2 border-[#439652]/80 hover:border-[#69c278] shadow-[0_8px_18px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(220,252,231,0.22),inset_0_-3px_0_rgba(3,14,6,0.65)] active:translate-y-[1px] active:scale-[0.985] transition-all cursor-pointer text-left px-4 sm:px-5 shortland:px-4 flex items-center'
              >
                <div className='skew-x-[12deg] flex items-center w-full'>
                  <div className='w-7 sm:w-8 shortland:w-6 flex items-center justify-center shrink-0'>
                    <WelcomeLoadDiskIcon className='w-6 h-6 sm:w-[26px] sm:h-[26px] shortland:w-5 shortland:h-5 drop-shadow-sm group-hover:scale-110 transition-transform' />
                  </div>
                  <div className='h-5 sm:h-6 shortland:h-5 w-[1.5px] bg-emerald-200/30 mx-2.5 sm:mx-3 shortland:mx-2.5 shrink-0' aria-hidden='true' />
                  <div className='flex items-center justify-between flex-1 min-w-0 pr-1'>
                    <span className='text-sm sm:text-base shortland:text-sm font-black italic uppercase tracking-wider text-white drop-shadow'>
                      CARGAR PARTIDA
                    </span>
                    {occupiedCount > 0 && (
                      <span className='text-[10px] font-black text-emerald-200 tabular-nums drop-shadow-sm'>
                        {occupiedCount}/3
                      </span>
                    )}
                  </div>
                </div>
              </button>
            </div>
          </motion.div>
        </main>
      </div>

      {/* Botón flotante compacto de música en la interfaz de bienvenida (pausar/reproducir, pasar canción y abrir playlist) */}
      {musicCtx && (() => {
        const { prefs, isPlaying, awaitingGesture, directTogglePlay, nextTrack, openModal, currentTrack } = musicCtx;
        const activeSound = prefs.enabled && !prefs.muted;
        const showPauseIcon = prefs.enabled && (isPlaying || !awaitingGesture);

        return (
          <div
            role='region'
            aria-label='Control de música'
            data-testid='welcome-floating-music'
            style={{
              bottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.65rem)',
              right: 'calc(env(safe-area-inset-right, 0px) + 0.75rem)'
            }}
            className='fixed z-20 inline-flex items-stretch rounded-full bg-gradient-to-b from-[#23612e]/92 via-[#1a4c23]/94 to-[#123719]/95 border border-[#439652]/80 shadow-[0_8px_18px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(220,252,231,0.2),inset_0_-2px_0_rgba(3,14,6,0.6)] overflow-hidden shortland:scale-90 shortland:origin-bottom-right'
          >
            <button
              type='button'
              data-music-direct-toggle='true'
              data-running={activeSound ? 'true' : undefined}
              onClick={directTogglePlay}
              aria-label={showPauseIcon ? 'Pausar música' : 'Reproducir música'}
              title={showPauseIcon ? 'Pausar música' : 'Reproducir música'}
              className={`px-3 py-2 flex items-center justify-center transition-colors duration-150 active:scale-95 cursor-pointer border-r ${
                activeSound
                  ? 'border-[#439652]/55 text-white'
                  : 'border-[#439652]/45 bg-black/15 text-emerald-50/90 hover:bg-white/10 hover:text-white'
              }`}
            >
              {showPauseIcon ? <Pause size={15} /> : <Play size={15} fill='currentColor' />}
            </button>

            <button
              type='button'
              onClick={openModal}
              aria-label='Abrir reproductor de música'
              title={currentTrack ? `${currentTrack.title} · Abrir reproductor` : 'Música'}
              data-music-playing={isPlaying && !prefs.muted ? 'true' : 'false'}
              className='px-2.5 py-2 flex items-center gap-1.5 hover:bg-white/10 text-left transition-colors duration-150 active:scale-95 cursor-pointer border-r border-[#439652]/45'
            >
              <Music size={14} className={`shrink-0 ${activeSound ? 'text-emerald-200' : 'text-emerald-100/80'}`} />
              <span className='text-[9.5px] sm:text-[10px] font-black uppercase italic tracking-wide text-white whitespace-nowrap drop-shadow-sm'>
                {currentTrack?.title || 'Música'}
              </span>
            </button>

            <button
              type='button'
              onClick={nextTrack}
              aria-label='Pasar a la siguiente canción'
              title='Siguiente canción'
              className='px-3 py-2 flex items-center justify-center text-white hover:bg-white/10 active:scale-95 transition-colors cursor-pointer'
            >
              <SkipForward size={15} />
            </button>
          </div>
        );
      })()}

      {/* Sub-interfaz: Cargar Partida (3 Slots, vacíos atenuados sin permitir iniciar partida nueva) */}
      <AnimatePresence>
        {showLoadModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className='fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-4 bg-black/55'
            onClick={() => {
              setConfirmDeleteSlotId(null);
              setShowLoadModal(false);
            }}
          >
            <motion.div
              initial={{ scale: 0.97, y: 8, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.97, y: 8, opacity: 0 }}
              transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
              role='dialog'
              aria-modal='true'
              aria-labelledby='load-slots-title'
              onClick={(e) => e.stopPropagation()}
              className='w-full max-w-[340px] sm:max-w-[390px] shortland:max-w-[440px] max-h-[88dvh] shortland:max-h-[92dvh] bg-[#06180d]/82 sim-modal-shell border border-emerald-400/35 rounded-xl shadow-[0_24px_60px_rgba(0,0,0,0.8)] flex flex-col overflow-hidden'
            >
              {/* Modal Header */}
              <div className='shrink-0 px-3.5 py-2.5 shortland:py-2 bg-gradient-to-r from-[#092418] to-[#06180d] border-b border-emerald-400/20 flex items-center justify-between gap-2'>
                <div className='flex items-center gap-2 min-w-0'>
                  <div className='w-7 h-7 shortland:w-6 shortland:h-6 rounded-md bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0'>
                    <FolderOpen size={14} />
                  </div>
                  <div className='min-w-0'>
                    <h2 id='load-slots-title' className='text-xs sm:text-[13px] font-black uppercase italic text-white leading-tight break-words'>
                      Cargar Partida
                    </h2>
                    <p className='text-[8.5px] font-bold uppercase tracking-wider text-emerald-300/85 leading-tight break-words'>
                      {occupiedCount}/3 ranuras guardadas
                    </p>
                  </div>
                </div>
                <button
                  type='button'
                  data-sfx='back'
                  onClick={() => {
                    setConfirmDeleteSlotId(null);
                    setShowLoadModal(false);
                  }}
                  aria-label='Cerrar cargar partida'
                  className='p-1 rounded-md bg-gradient-to-b from-[#23612e] to-[#123719] hover:from-[#2b7538] hover:to-[#174520] border border-[#439652]/80 text-white shadow-[inset_0_1px_0_rgba(220,252,231,0.2),inset_0_-1px_0_rgba(3,14,6,0.55)] transition-colors cursor-pointer shrink-0'
                >
                  <X size={14} />
                </button>
              </div>

              {/* 3 Save Slots List */}
              <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar p-2.5 sm:p-3 space-y-2 shortland:space-y-1.5'>
                {slotSummaries.map((slot) => {
                  const isConfirmingDelete = confirmDeleteSlotId === slot.slotId;
                  const isCurrentActive = activeSlotId === slot.slotId;

                  if (slot.isEmpty) {
                    return (
                      <div
                        key={slot.slotId}
                        aria-disabled='true'
                        data-testid={`save-slot-${slot.slotId}`}
                        data-slot-empty='true'
                        className='rounded-lg px-3 py-2.5 shortland:py-2 border border-white/10 bg-black/35 opacity-45 flex items-center justify-between gap-2.5 select-none'
                      >
                        <div className='flex items-center gap-2.5 min-w-0'>
                          <div className='w-8 h-8 shortland:w-7 shortland:h-7 rounded-md bg-slate-900/80 border border-white/10 flex items-center justify-center text-slate-500 shrink-0'>
                            <Lock size={13} />
                          </div>
                          <div className='min-w-0'>
                            <p className='text-[11px] font-black uppercase italic text-slate-300 leading-tight'>
                              Ranura {slot.slotId} · Vacía
                            </p>
                            <p className='text-[9.5px] font-bold text-slate-500'>
                              Sin partida guardada
                            </p>
                          </div>
                        </div>
                        <span className='text-[8.5px] font-bold uppercase tracking-wider text-slate-500 shrink-0'>
                          Vacía
                        </span>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={slot.slotId}
                      data-testid={`save-slot-${slot.slotId}`}
                      data-slot-empty='false'
                      className={`rounded-lg px-3 py-2.5 shortland:py-2 border transition-all space-y-2 shortland:space-y-1.5 ${
                        isCurrentActive
                          ? 'bg-emerald-950/55 border-emerald-400/55'
                          : 'bg-black/40 border-emerald-400/25 hover:border-emerald-400/45'
                      }`}
                    >
                      <div className='flex items-center justify-between gap-2'>
                        <div className='flex items-center gap-2 min-w-0'>
                          {slot.careerActive && slot.careerTeamName ? (
                            <div className='flex items-center gap-1.5 shrink-0'>
                              <Shield
                                color1={slot.careerTeamColor1 || '#10b981'}
                                color2={slot.careerTeamColor2 || '#ffffff'}
                                initial={slot.careerTeamName}
                                size='sm'
                                isFlag={slot.careerIsFlag}
                                logoUrl={slot.careerLogoUrl || null}
                                crestStyle={slot.careerCrestStyle || null}
                              />
                              {slot.careerMorale !== null && (() => {
                                const arrow = getMoraleArrow(slot.careerMorale);
                                return (
                                  <img
                                    src={arrow.src}
                                    alt={`Moral ${slot.careerMorale}% (${arrow.label})`}
                                    title={`Moral ${slot.careerMorale}% · ${arrow.label}`}
                                    data-testid={`save-slot-morale-arrow-${slot.slotId}`}
                                    className='w-3.5 h-3.5 rounded-full object-contain shrink-0 select-none'
                                  />
                                );
                              })()}
                            </div>
                          ) : (
                            <div className='w-8 h-8 shortland:w-7 shortland:h-7 rounded-md bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 font-black text-[11px] shrink-0'>
                              {slot.slotId}
                            </div>
                          )}

                          <div className='min-w-0'>
                            <div className='flex flex-wrap items-center gap-x-1.5 gap-y-0.5'>
                              <h3 className='text-[11px] sm:text-xs font-black uppercase italic text-white leading-tight break-words'>
                                {slot.name}
                              </h3>
                              {isCurrentActive && (
                                <span className='text-[8.5px] font-black uppercase text-emerald-300 shrink-0'>
                                  · Reciente
                                </span>
                              )}
                            </div>

                            <div className='mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[9.5px] font-bold text-slate-300 tabular-nums leading-tight'>
                              {slot.gameMode === 'worldcup' ? (
                                <>
                                  <span className='inline-flex items-center gap-1 text-sky-300'>
                                    <Globe size={10} />
                                    Copa del Mundo
                                  </span>
                                  <span aria-hidden='true' className='text-slate-500'>·</span>
                                  <span className='text-emerald-300'>
                                    {slot.wcPhase === 'Terminado'
                                      ? 'Torneo Finalizado'
                                      : slot.wcPhase && slot.wcPhase !== 'groups'
                                        ? slot.wcPhase
                                        : 'Fase de Grupos'}
                                  </span>
                                </>
                              ) : slot.gameMode === 'custom' ? (
                                <>
                                  <span className='inline-flex items-center gap-1 text-amber-300'>
                                    <Trophy size={10} />
                                    {slot.customCompName || 'Torneo Personalizado'}
                                  </span>
                                  {slot.customPhase && (
                                    <>
                                      <span aria-hidden='true' className='text-slate-500'>·</span>
                                      <span className='text-emerald-300'>{slot.customPhase}</span>
                                    </>
                                  )}
                                </>
                              ) : (
                                <>
                                  <span className='inline-flex items-center gap-1 text-amber-300'>
                                    <Calendar size={10} />
                                    Temp. {slot.season} · Sem. {slot.currentWeek}/42
                                  </span>
                                  <span aria-hidden='true' className='text-slate-500'>·</span>
                                  {slot.careerActive ? (
                                    <span className='inline-flex items-center gap-1 text-cyan-300 leading-tight break-words'>
                                      <FmManagerIcon size={13} className='text-cyan-300 shrink-0' />
                                      {slot.careerTeamName || 'Carrera DT'} ({slot.careerManager})
                                    </span>
                                  ) : (
                                    <span className='text-slate-400'>8 Ligas · Copas</span>
                                  )}
                                </>
                              )}
                            </div>

                            {slot.updatedAt && (
                              <p className='text-[8.5px] font-semibold text-slate-400 mt-0.5 leading-tight'>
                                Guardado: {formatSavedDate(slot.updatedAt)}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      {isConfirmingDelete ? (
                        <div className='flex items-center justify-between gap-2 pt-1.5 border-t border-red-500/25 px-1.5'>
                          <span className='text-[9.5px] font-bold text-red-300'>
                            ¿Eliminar Ranura {slot.slotId}?
                          </span>
                          <div className='flex items-center gap-2'>
                            <button
                              type='button'
                              onClick={() => setConfirmDeleteSlotId(null)}
                              className='h-7 px-2.5 -skew-x-[12deg] rounded-[4px] bg-gradient-to-b from-[#23612e]/92 via-[#1a4c23]/94 to-[#123719]/95 hover:from-[#2b7538]/95 hover:to-[#174520]/95 border-2 border-[#439652]/80 hover:border-[#69c278] text-white shadow-[0_4px_10px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(220,252,231,0.2),inset_0_-2px_0_rgba(3,14,6,0.55)] active:translate-y-[1px] active:scale-[0.985] transition-all cursor-pointer flex items-center justify-center'
                            >
                              <span className='skew-x-[12deg] text-[9.5px] font-black italic uppercase tracking-wider'>
                                Cancelar
                              </span>
                            </button>
                            <button
                              type='button'
                              onClick={() => {
                                onDeleteSlot(slot.slotId);
                                setConfirmDeleteSlotId(null);
                              }}
                              className='h-7 px-2.5 -skew-x-[12deg] rounded-[4px] bg-gradient-to-r from-[#240b10]/95 to-[#18070a]/95 hover:from-red-950/90 hover:to-rose-950/90 border-2 border-red-400/45 hover:border-red-300/75 text-red-200 hover:text-white shadow-[0_6px_14px_-5px_rgba(0,0,0,0.75)] active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center'
                            >
                              <span className='skew-x-[12deg] text-[9.5px] font-black italic uppercase tracking-wider'>
                                Eliminar
                              </span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className='flex items-center gap-2.5 pt-0.5 px-1.5'>
                          <button
                            type='button'
                            data-sfx='action'
                            onClick={() => {
                              setShowLoadModal(false);
                              onLoadSlot(slot.slotId);
                            }}
                            className='group relative flex-1 min-w-0 h-8 sm:h-9 shortland:h-8 -skew-x-[12deg] rounded-[4px] bg-gradient-to-b from-[#23612e]/92 via-[#1a4c23]/94 to-[#123719]/95 hover:from-[#2b7538]/95 hover:via-[#215c2b]/95 hover:to-[#174520]/95 border-2 border-[#439652]/80 hover:border-[#69c278] shadow-[0_6px_14px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(220,252,231,0.22),inset_0_-2px_0_rgba(3,14,6,0.6)] active:translate-y-[1px] active:scale-[0.985] transition-all cursor-pointer text-left px-3 flex items-center'
                          >
                            <div className='skew-x-[12deg] flex items-center w-full min-w-0'>
                              <div className='w-4 flex items-center justify-center shrink-0'>
                                <Play size={12} fill='currentColor' className='text-emerald-200 drop-shadow-sm group-hover:scale-110 transition-transform' />
                              </div>
                              <div className='h-3.5 w-[1.5px] bg-emerald-200/30 mx-2 shrink-0' aria-hidden='true' />
                              <span className='text-[11px] sm:text-xs font-black italic uppercase tracking-wider text-white drop-shadow leading-tight'>
                                Cargar Ranura {slot.slotId}
                              </span>
                            </div>
                          </button>
                          <button
                            type='button'
                            onClick={() => setConfirmDeleteSlotId(slot.slotId)}
                            aria-label={`Eliminar Ranura ${slot.slotId}`}
                            title={`Eliminar Ranura ${slot.slotId}`}
                            className='h-8 sm:h-9 shortland:h-8 px-2.5 -skew-x-[12deg] rounded-[4px] bg-gradient-to-r from-[#0a1d14]/95 via-[#180c0f]/95 to-[#120709]/95 hover:from-red-950/90 hover:to-red-900/90 border-2 border-red-400/50 hover:border-red-300/85 text-red-200 hover:text-white shadow-[0_8px_16px_-6px_rgba(0,0,0,0.8)] active:scale-[0.98] transition-all cursor-pointer shrink-0 flex items-center justify-center'
                          >
                            <span className='skew-x-[12deg] flex items-center justify-center'>
                              <Trash2 size={13} />
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className='shrink-0 px-3.5 py-2 bg-[#041109] border-t border-white/10 text-center'>
                <p className='text-[9px] font-semibold text-slate-400'>
                  Usa <strong className='text-emerald-300'>Nueva Partida</strong> en inicio para crear otra.
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal de Selección de Modo al pulsar Nueva Partida */}
      <AnimatePresence>
        {showNewGameModeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className='fixed inset-0 z-[132] flex items-center justify-center p-3 sm:p-4 bg-black/55'
            onClick={() => setShowNewGameModeModal(false)}
          >
            <motion.div
              initial={{ scale: 0.97, y: 8, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.97, y: 8, opacity: 0 }}
              transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
              role='dialog'
              aria-modal='true'
              aria-labelledby='new-game-mode-title'
              data-testid='new-game-mode-modal'
              onClick={(e) => e.stopPropagation()}
              className='w-full max-w-[320px] sm:max-w-[355px] shortland:max-w-[545px] max-h-[90dvh] bg-[#06180d]/82 sim-modal-shell border border-emerald-400/40 rounded-xl shadow-[0_24px_60px_rgba(0,0,0,0.8)] flex flex-col overflow-hidden'
            >
              <div className='shrink-0 px-3.5 py-2.5 shortland:py-2 bg-gradient-to-r from-[#092418] to-[#06180d] border-b border-emerald-400/20 flex items-center justify-between gap-2'>
                <div className='flex items-center gap-2 min-w-0'>
                  <div className='w-7 h-7 shortland:w-6 shortland:h-6 rounded-md bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0'>
                    <Trophy size={14} />
                  </div>
                  <div className='min-w-0'>
                    <h2 id='new-game-mode-title' className='text-xs sm:text-[13px] font-black uppercase italic text-white leading-tight break-words'>
                      Nueva Partida
                    </h2>
                    <p className='text-[8.5px] font-bold uppercase tracking-wider text-emerald-300/85 leading-tight break-words'>
                      Elige modo
                    </p>
                  </div>
                </div>
                <button
                  type='button'
                  data-sfx='back'
                  onClick={() => setShowNewGameModeModal(false)}
                  aria-label='Cerrar selector de modo'
                  className='p-1 rounded-md bg-gradient-to-b from-[#23612e] to-[#123719] hover:from-[#2b7538] hover:to-[#174520] border border-[#439652]/80 text-white shadow-[inset_0_1px_0_rgba(220,252,231,0.2),inset_0_-1px_0_rgba(3,14,6,0.55)] transition-colors cursor-pointer shrink-0'
                >
                  <X size={14} />
                </button>
              </div>

              <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar'>
                <div className='px-4 sm:px-5 pt-3 pb-2.5 shortland:px-5 shortland:pt-3 shortland:pb-2 grid grid-cols-1 shortland:grid-cols-2 gap-2.5 shortland:gap-3'>
                  <button
                    type='button'
                    data-testid='mode-select-technical'
                    data-sfx='action'
                    onClick={() => handleSelectNewGameMode('technical')}
                    className='group relative w-full min-h-[46px] py-2 -skew-x-[12deg] rounded-[4px] bg-gradient-to-b from-[#23612e]/92 via-[#1a4c23]/94 to-[#123719]/95 hover:from-[#2b7538]/95 hover:via-[#215c2b]/95 hover:to-[#174520]/95 border-2 border-[#439652]/80 hover:border-[#69c278] shadow-[0_7px_16px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(220,252,231,0.22),inset_0_-3px_0_rgba(3,14,6,0.65)] active:translate-y-[1px] active:scale-[0.985] transition-all cursor-pointer text-left px-3.5 shortland:px-3 flex items-center'
                  >
                    <div className='skew-x-[12deg] flex items-center w-full min-w-0'>
                      <div className='w-5 flex items-center justify-center shrink-0'>
                        <Dices size={17} className='text-emerald-200 drop-shadow-sm group-hover:scale-110 transition-transform' />
                      </div>
                      <div className='h-6 w-[1.5px] bg-emerald-200/30 mx-2 shortland:mx-1.5 shrink-0' aria-hidden='true' />
                      <div className='min-w-0 flex-1 pr-1'>
                        <h3 className='text-xs sm:text-[13px] shortland:text-[11.5px] font-black italic uppercase tracking-wider shortland:tracking-wide text-white drop-shadow leading-tight break-words'>
                          Simulación Técnica
                        </h3>
                        <p className='text-[8.5px] font-bold text-emerald-100/85 leading-snug mt-0.5'>
                          8 Ligas, Copas, DT y Mundial.
                        </p>
                      </div>
                      <ChevronRight size={14} className='text-emerald-200 shrink-0 group-hover:translate-x-0.5 transition-transform' />
                    </div>
                  </button>

                  <button
                    type='button'
                    data-testid='mode-select-worldcup'
                    data-sfx='action'
                    onClick={() => handleSelectNewGameMode('worldcup')}
                    className='group relative w-full min-h-[46px] py-2 -skew-x-[12deg] rounded-[4px] bg-gradient-to-b from-[#23612e]/92 via-[#1a4c23]/94 to-[#123719]/95 hover:from-[#2b7538]/95 hover:via-[#215c2b]/95 hover:to-[#174520]/95 border-2 border-[#439652]/80 hover:border-[#69c278] shadow-[0_7px_16px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(220,252,231,0.22),inset_0_-3px_0_rgba(3,14,6,0.65)] active:translate-y-[1px] active:scale-[0.985] transition-all cursor-pointer text-left px-3.5 shortland:px-3 flex items-center'
                  >
                    <div className='skew-x-[12deg] flex items-center w-full min-w-0'>
                      <div className='w-5 flex items-center justify-center shrink-0'>
                        <Globe size={17} className='text-emerald-200 group-hover:text-white transition-colors' />
                      </div>
                      <div className='h-6 w-[1.5px] bg-emerald-200/30 mx-2 shortland:mx-1.5 shrink-0' aria-hidden='true' />
                      <div className='min-w-0 flex-1 pr-1'>
                        <h3 className='text-xs sm:text-[13px] shortland:text-[11.5px] font-black italic uppercase tracking-wider shortland:tracking-wide text-white drop-shadow leading-tight break-words'>
                          Copa del Mundo
                        </h3>
                        <p className='text-[8.5px] font-semibold text-emerald-100/85 leading-snug mt-0.5'>
                          32 selecciones · Grupos y llaves.
                        </p>
                      </div>
                      <ChevronRight size={14} className='text-emerald-200 shrink-0 group-hover:translate-x-0.5 transition-transform' />
                    </div>
                  </button>

                  <button
                    type='button'
                    data-testid='mode-select-custom'
                    data-sfx='action'
                    onClick={() => handleSelectNewGameMode('custom')}
                    className='group relative w-full shortland:col-span-2 min-h-[46px] py-2 -skew-x-[12deg] rounded-[4px] bg-gradient-to-b from-[#2c6835]/92 via-[#1d5126]/94 to-[#123719]/95 hover:from-[#367d41]/95 hover:via-[#25632f]/95 hover:to-[#174520]/95 border-2 border-amber-400/70 hover:border-amber-300 shadow-[0_7px_16px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(254,243,199,0.22),inset_0_-3px_0_rgba(3,14,6,0.65)] active:translate-y-[1px] active:scale-[0.985] transition-all cursor-pointer text-left px-3.5 shortland:px-3 flex items-center'
                  >
                    <div className='skew-x-[12deg] flex items-center w-full min-w-0'>
                      <div className='w-5 flex items-center justify-center shrink-0'>
                        <Trophy size={17} className='text-amber-300 group-hover:scale-110 transition-transform' />
                      </div>
                      <div className='h-6 w-[1.5px] bg-amber-200/30 mx-2 shortland:mx-1.5 shrink-0' aria-hidden='true' />
                      <div className='min-w-0 flex-1 pr-1'>
                        <h3 className='text-xs sm:text-[13px] shortland:text-[11.5px] font-black italic uppercase tracking-wider shortland:tracking-wide text-white drop-shadow leading-tight break-words'>
                          Torneo Personalizado
                        </h3>
                        <p className='text-[8.5px] font-semibold text-amber-100/85 leading-snug mt-0.5'>
                          Liga 10/20, Eliminatoria o Grupos (8) con clubes.
                        </p>
                      </div>
                      <ChevronRight size={14} className='text-amber-300 shrink-0 group-hover:translate-x-0.5 transition-transform' />
                    </div>
                  </button>
                </div>

                <div className='px-4 sm:px-5 pb-3 shortland:pb-2.5 flex justify-center'>
                  <button
                    type='button'
                    data-sfx='back'
                    onClick={() => setShowNewGameModeModal(false)}
                    className='w-full shortland:max-w-[200px] h-8 sm:h-9 shortland:h-8 -skew-x-[12deg] rounded-[4px] bg-gradient-to-b from-[#23612e]/92 via-[#1a4c23]/94 to-[#123719]/95 hover:from-[#2b7538]/95 hover:via-[#215c2b]/95 hover:to-[#174520]/95 border-2 border-[#439652]/80 hover:border-[#69c278] text-white shadow-[0_6px_14px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(220,252,231,0.22),inset_0_-2px_0_rgba(3,14,6,0.6)] active:translate-y-[1px] active:scale-[0.985] transition-all cursor-pointer flex items-center justify-center'
                  >
                    <span className='skew-x-[12deg] text-[10.5px] font-black italic uppercase tracking-wider'>
                      Cancelar
                    </span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal de Reemplazo (Solo si las 3 ranuras están llenas al pulsar Nueva Partida) */}
      <AnimatePresence>
        {showOverwriteModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className='fixed inset-0 z-[135] flex items-center justify-center p-3 sm:p-4 bg-black/60'
            onClick={() => {
              setShowOverwriteModal(false);
              setPendingNewGame(null);
            }}
          >
            <motion.div
              initial={{ scale: 0.97, y: 8, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.97, y: 8, opacity: 0 }}
              transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
              role='dialog'
              aria-modal='true'
              aria-labelledby='overwrite-slot-title'
              onClick={(e) => e.stopPropagation()}
              className='w-full max-w-[330px] sm:max-w-[370px] shortland:max-w-[440px] max-h-[90dvh] bg-[#06180d]/84 sim-modal-shell border border-amber-400/45 rounded-xl shadow-2xl flex flex-col overflow-hidden'
            >
              <div className='shrink-0 px-3.5 py-2.5 shortland:py-2 bg-amber-950/45 border-b border-amber-400/25 flex items-center justify-between gap-2'>
                <div className='flex items-center gap-2 min-w-0'>
                  <div className='w-7 h-7 shortland:w-6 shortland:h-6 rounded-md bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0'>
                    <AlertTriangle size={14} />
                  </div>
                  <div className='min-w-0'>
                    <h2 id='overwrite-slot-title' className='text-xs sm:text-[13px] font-black uppercase italic text-white leading-tight break-words'>
                      Ranuras Llenas (3/3)
                    </h2>
                    <p className='text-[8.5px] font-bold text-amber-200/90 leading-tight break-words'>
                      Elige ranura a reemplazar ({pendingNewGame?.mode === 'worldcup' ? 'Mundial' : pendingNewGame?.mode === 'custom' ? 'Torneo Pers.' : 'Sim. Técnica'})
                    </p>
                  </div>
                </div>
                <button
                  type='button'
                  data-sfx='back'
                  onClick={() => {
                    setShowOverwriteModal(false);
                    setPendingNewGame(null);
                  }}
                  aria-label='Cancelar nueva partida'
                  className='p-1 rounded-md bg-gradient-to-b from-[#23612e] to-[#123719] hover:from-[#2b7538] hover:to-[#174520] border border-[#439652]/80 text-white shadow-[inset_0_1px_0_rgba(220,252,231,0.2),inset_0_-1px_0_rgba(3,14,6,0.55)] cursor-pointer shrink-0'
                >
                  <X size={14} />
                </button>
              </div>

              <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar'>
                <div className='px-4 sm:px-5 pt-3 pb-2 space-y-2 shortland:space-y-1.5'>
                  {slotSummaries.map((slot) => (
                    <button
                      key={slot.slotId}
                      type='button'
                      data-sfx='action'
                      onClick={() => {
                        const modeToStart = pendingNewGame?.mode || 'technical';
                        const customCfg = pendingNewGame?.customConfig;
                        setShowOverwriteModal(false);
                        setPendingNewGame(null);
                        onStartNewGame(modeToStart, slot.slotId, customCfg);
                      }}
                      className='w-full min-h-[42px] py-1.5 px-3.5 -skew-x-[12deg] rounded-[4px] bg-gradient-to-b from-[#23612e]/92 via-[#1a4c23]/94 to-[#123719]/95 hover:from-red-950/75 hover:to-red-900/60 border-2 border-[#439652]/80 hover:border-red-400/75 shadow-[0_6px_14px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(220,252,231,0.2),inset_0_-2px_0_rgba(3,14,6,0.6)] active:translate-y-[1px] active:scale-[0.985] transition-all cursor-pointer text-left flex items-center'
                    >
                      <div className='skew-x-[12deg] flex items-center justify-between gap-2 w-full min-w-0'>
                        <div className='min-w-0'>
                          <p className='text-[11px] font-black uppercase italic tracking-wider text-white leading-tight break-words'>
                            Reemplazar {slot.name}
                          </p>
                          <p className='text-[9px] font-bold text-emerald-100/85 tabular-nums leading-tight break-words'>
                            {slot.gameMode === 'worldcup'
                              ? `Copa del Mundo · ${slot.wcPhase === 'Terminado' ? 'Finalizado' : (slot.wcPhase || 'Grupos')}`
                              : slot.gameMode === 'custom'
                                ? `${slot.customCompName || 'Torneo Personalizado'}${slot.customPhase ? ` · ${slot.customPhase}` : ''}`
                                : `Temp. ${slot.season} · Sem. ${slot.currentWeek}/42${slot.careerActive && slot.careerTeamName ? ` · ${slot.careerTeamName}` : ''}`}
                          </p>
                        </div>
                        <span className='text-[9px] font-black italic uppercase text-amber-200 shrink-0'>
                          Sobreescribir
                        </span>
                      </div>
                    </button>
                  ))}
                </div>

                <div className='px-4 sm:px-5 pb-3 shortland:pb-2.5 flex justify-center'>
                  <button
                    type='button'
                    data-sfx='back'
                    onClick={() => {
                      setShowOverwriteModal(false);
                      setPendingNewGame(null);
                    }}
                    className='w-full shortland:max-w-[200px] h-8 sm:h-9 shortland:h-8 -skew-x-[12deg] rounded-[4px] bg-gradient-to-b from-[#23612e]/92 via-[#1a4c23]/94 to-[#123719]/95 hover:from-[#2b7538]/95 hover:via-[#215c2b]/95 hover:to-[#174520]/95 border-2 border-[#439652]/80 hover:border-[#69c278] text-white shadow-[0_6px_14px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(220,252,231,0.22),inset_0_-2px_0_rgba(3,14,6,0.6)] active:translate-y-[1px] active:scale-[0.985] transition-all cursor-pointer flex items-center justify-center'
                  >
                    <span className='skew-x-[12deg] text-[10.5px] font-black italic uppercase tracking-wider'>
                      Cancelar
                    </span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal de Configuración (Sonido + Atributos de Equipos) */}
      <AnimatePresence>
        {showSettingsModal && (
          <WelcomeSettingsModal
            isOpen={showSettingsModal}
            onClose={() => setShowSettingsModal(false)}
            overrides={teamOverrides}
            onSaveOverrides={onSaveTeamOverrides}
            onResetAllOverrides={onResetAllTeamOverrides}
            clubBank={clubBank}
            onSaveClubBank={onSaveClubBank}
            onResetClubBank={onResetClubBank}
          />
        )}
      </AnimatePresence>

      {/* Modal de Reglas y Manual de Usuario */}
      <AnimatePresence>
        {showRulesModal && (
          <WelcomeRulesModal
            isOpen={showRulesModal}
            onClose={() => setShowRulesModal(false)}
          />
        )}
      </AnimatePresence>

      {/* Modal de Configuración de Torneo Personalizado */}
      <AnimatePresence>
        {showCustomTournamentModal && (
          <CustomTournamentModal
            isOpen={showCustomTournamentModal}
            onClose={() => setShowCustomTournamentModal(false)}
            onConfirm={handleConfirmCustomTournament}
            teamOverrides={teamOverrides}
            clubBank={clubBank}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
