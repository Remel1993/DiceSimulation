import React, { useMemo, useState } from 'react';
import {
  X, Volume2, VolumeX, Music, Play, Pause, SkipBack, SkipForward,
  Repeat, ListMusic, Sliders, Search, RotateCcw, Check, Shield as ShieldIcon,
  Plus, Trash2, ArrowLeftRight
} from 'lucide-react';
import { motion } from 'motion/react';
import { useMusicPlayer } from '@/components/MusicPlayer';
import { Shield, AttrStepper } from '@/components/ui/GameUI';
import { GameSelectButton, GameColorSwatch } from '@/components/ui/GamePickers';
import { useBackHandler } from '@/lib/backNavigation';
import {
  getSfxPrefs,
  setSfxPrefs,
  playActionClick,
  type SfxPrefs
} from '@/lib/audio';
import { PRESETS, PRESETS_2, PRESETS_3 } from '@/lib/presets';
import { ALL_WORLD_CUP_TEAMS } from '@/lib/worldCup';
import { getPresetStatsForTeam } from '@/lib/teamStats';
import {
  type CustomTeamOverridesMap,
  getTeamOverrideKey
} from '@/lib/saveSlots';
import {
  normalizeBankEntry,
  type BankTargetLeague,
  type ClubBankEntry,
  type ClubBankState
} from '@/lib/clubBank';
import { getTeamCode, normalizeTeamCodeKey } from '@/lib/teamCodes';
import { filterAndSortBySearch } from '@/lib/textSearch';
import {
  dismissMobileKeyboard,
  isKeyboardCancelEvent,
  isKeyboardCommitEvent
} from '@/lib/mobileKeyboard';

interface WelcomeSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  overrides: CustomTeamOverridesMap;
  onSaveOverrides: (next: CustomTeamOverridesMap) => void;
  onResetAllOverrides: () => void;
  clubBank: ClubBankState;
  onSaveClubBank: (next: ClubBankState) => void;
  onResetClubBank: () => void;
}

const COMP_TABS = [
  { id: 'L1', label: 'LaLiga', country: 'ESP', divCount: 3 },
  { id: 'L3', label: 'Premier', country: 'ING', divCount: 3 },
  { id: 'L2', label: 'Serie A', country: 'ITA', divCount: 3 },
  { id: 'L4', label: 'Bundesliga', country: 'ALE', divCount: 3 },
  { id: 'L5', label: 'Eredivisie', country: 'NED', divCount: 3 },
  { id: 'L6', label: 'Ligue 1', country: 'FRA', divCount: 3 },
  { id: 'L7', label: 'Miscelánea', country: 'EUR', divCount: 3 },
  { id: 'L8', label: 'Misc. B', country: 'EUR B', divCount: 3 },
  { id: 'C2', label: 'Selecciones', country: 'FIFA', divCount: 1 }
] as const;

const LEAGUE_CODE_MAP: Record<string, string> = {
  L1: 'ES',
  L2: 'IT',
  L3: 'EN',
  L4: 'DE',
  L5: 'NL',
  L6: 'FR',
  L7: 'MI',
  L8: 'MB'
};

interface EditableTeamRow {
  compId: string;
  div: 1 | 2 | 3;
  name: string;
  att: number;
  opp: number;
  def: number;
  color1: string;
  color2: string;
  isFlag?: boolean;
  baseAtt: number;
  baseOpp: number;
  baseDef: number;
  baseColor1: string;
  baseColor2: string;
}

function getBaseTeamsForSelection(compId: string, div: 1 | 2 | 3) {
  if (compId === 'C2') {
    return ALL_WORLD_CUP_TEAMS.map((t) => ({
      name: t.name,
      att: t.att,
      opp: t.opp,
      def: t.def,
      color1: t.color1,
      color2: t.color2,
      isFlag: true
    }));
  }
  const code = LEAGUE_CODE_MAP[compId] || 'ES';
  const raw = div === 3 ? PRESETS_3[code] || [] : div === 2 ? PRESETS_2[code] || [] : PRESETS[code] || [];
  return raw.map((t: any) => {
    const preset = getPresetStatsForTeam(t.name);
    return {
      name: t.name,
      att: preset?.att ?? t.att,
      opp: preset?.opp ?? t.opp,
      def: preset?.def ?? t.def,
      color1: preset?.color1 ?? t.color1 ?? '#16a34a',
      color2: preset?.color2 ?? t.color2 ?? '#ffffff',
      isFlag: false
    };
  });
}

export const WelcomeSettingsModal: React.FC<WelcomeSettingsModalProps> = ({
  isOpen,
  onClose,
  overrides,
  onSaveOverrides,
  onResetAllOverrides,
  clubBank,
  onSaveClubBank,
  onResetClubBank
}) => {
  const [activeTab, setActiveTab] = useState<'sound' | 'teams' | 'bank'>('sound');
  const [sfxPrefs, setSfxPrefsState] = useState<SfxPrefs>(() => getSfxPrefs());

  // Team editor state
  const [selectedCompId, setSelectedCompId] = useState<string>('L1');
  const [selectedDiv, setSelectedDiv] = useState<1 | 2 | 3>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [draftOverrides, setDraftOverrides] = useState<CustomTeamOverridesMap>(() => ({
    ...(overrides || {})
  }));
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Club Bank creation state
  const [newBankName, setNewBankName] = useState('');
  const [newBankCode, setNewBankCode] = useState('');
  const [newBankAtt, setNewBankAtt] = useState(3);
  const [newBankOpp, setNewBankOpp] = useState(3);
  const [newBankDef, setNewBankDef] = useState(2);
  const [newBankColor1, setNewBankColor1] = useState('#009fe3');
  const [newBankColor2, setNewBankColor2] = useState('#ffffff');
  const [newBankTarget, setNewBankTarget] = useState<BankTargetLeague>('ANY');
  const [bankLeagueFilter, setBankLeagueFilter] = useState<'ALL' | 'ES' | 'EN' | 'IT' | 'DE' | 'NL' | 'FR' | 'MISC'>('ALL');
  const [bankSearchQuery, setBankSearchQuery] = useState('');
  const [bankNotice, setBankNotice] = useState<string | null>(null);

  const musicCtx = useMusicPlayer();

  useBackHandler(isOpen, onClose);

  const sfxPercent = Math.round(sfxPrefs.volume * 100);
  const musicPercent = musicCtx ? Math.round(musicCtx.prefs.volume * 100) : 20;

  const updateSfx = (patch: Partial<SfxPrefs>) => {
    const next = setSfxPrefs(patch);
    setSfxPrefsState(next);
  };

  const currentCompMeta = COMP_TABS.find((c) => c.id === selectedCompId) || COMP_TABS[0];

  const teamRows = useMemo<EditableTeamRow[]>(() => {
    const effectiveDiv: 1 | 2 | 3 = currentCompMeta.divCount === 1 ? 1 : selectedDiv;
    const baseList = getBaseTeamsForSelection(selectedCompId, effectiveDiv);
    return baseList.map((base) => {
      const key = getTeamOverrideKey(selectedCompId, effectiveDiv, base.name);
      const ov = draftOverrides[key];
      return {
        compId: selectedCompId,
        div: effectiveDiv,
        name: base.name,
        att: ov?.att ?? base.att,
        opp: ov?.opp ?? base.opp,
        def: ov?.def ?? base.def,
        color1: ov?.color1 ?? base.color1,
        color2: ov?.color2 ?? base.color2,
        isFlag: base.isFlag,
        baseAtt: base.att,
        baseOpp: base.opp,
        baseDef: base.def,
        baseColor1: base.color1,
        baseColor2: base.color2
      };
    });
  }, [selectedCompId, selectedDiv, currentCompMeta.divCount, draftOverrides]);

  const filteredTeams = useMemo(
    () =>
      filterAndSortBySearch(teamRows, searchQuery, (t) => [
        t.name,
        getTeamCode(t.name)
      ]),
    [teamRows, searchQuery]
  );

  const modifiedCount = Object.keys(draftOverrides).length;

  const updateTeamField = (
    row: EditableTeamRow,
    field: 'att' | 'opp' | 'def' | 'color1' | 'color2',
    value: number | string
  ) => {
    const key = getTeamOverrideKey(row.compId, row.div, row.name);
    const nextEntry = {
      att: field === 'att' ? Number(value) : row.att,
      opp: field === 'opp' ? Number(value) : row.opp,
      def: field === 'def' ? Number(value) : row.def,
      color1: field === 'color1' ? String(value) : row.color1,
      color2: field === 'color2' ? String(value) : row.color2
    };

    const matchesBase =
      nextEntry.att === row.baseAtt &&
      nextEntry.opp === row.baseOpp &&
      nextEntry.def === row.baseDef &&
      nextEntry.color1 === row.baseColor1 &&
      nextEntry.color2 === row.baseColor2;

    setDraftOverrides((prev) => {
      const next = { ...prev };
      if (matchesBase) {
        delete next[key];
      } else {
        next[key] = nextEntry;
      }
      return next;
    });
  };

  const handleSaveTeamAttributes = () => {
    onSaveOverrides(draftOverrides);
    setSavedNotice('Atributos guardados');
    window.setTimeout(() => setSavedNotice(null), 2400);
  };

  const handleResetAll = () => {
    setDraftOverrides({});
    onResetAllOverrides();
    setSavedNotice('Valores originales restaurados');
    window.setTimeout(() => setSavedNotice(null), 2400);
  };

  const showBankFeedback = (msg: string) => {
    setBankNotice(msg);
    window.setTimeout(() => setBankNotice(null), 2600);
  };

  const handleToggleAutoRotateMisc = () => {
    onSaveClubBank({
      ...clubBank,
      autoRotateMisc: !clubBank.autoRotateMisc
    });
    showBankFeedback(!clubBank.autoRotateMisc ? 'Rotación automática activada' : 'Rotación automática pausada');
  };

  const handleAddClubToBank = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanName = newBankName.trim();
    if (!cleanName) return;
    const newKey = normalizeTeamCodeKey(cleanName);
    const exists = (clubBank.clubs || []).some((c) => normalizeTeamCodeKey(c.name) === newKey);
    if (exists) {
      showBankFeedback(`"${cleanName}" ya está en el banco`);
      return;
    }
    const created = normalizeBankEntry({
      id: `bank_custom_${newKey.replace(/\s+/g, '_')}_${Date.now()}`,
      name: cleanName,
      code: newBankCode.trim() || getTeamCode(cleanName),
      att: newBankAtt,
      opp: newBankOpp,
      def: newBankDef,
      color1: newBankColor1,
      color2: newBankColor2,
      targetLeague: newBankTarget,
      enabled: true,
      isSeeded: false
    });
    if (!created) return;
    onSaveClubBank({
      ...clubBank,
      clubs: [created, ...(clubBank.clubs || [])]
    });
    setNewBankName('');
    setNewBankCode('');
    dismissMobileKeyboard();
    showBankFeedback(`+ ${created.name} añadido al banco`);
  };

  const handleUpdateBankClub = (clubId: string, patch: Partial<ClubBankEntry>) => {
    const nextClubs = (clubBank.clubs || []).map((club) => {
      if (club.id !== clubId) return club;
      const merged = normalizeBankEntry({ ...club, ...patch });
      return merged || club;
    });
    onSaveClubBank({ ...clubBank, clubs: nextClubs });
  };

  const handleRemoveBankClub = (clubId: string) => {
    const nextClubs = (clubBank.clubs || []).filter((c) => c.id !== clubId);
    onSaveClubBank({ ...clubBank, clubs: nextClubs });
    showBankFeedback('Club retirado del banco');
  };

  const handleRestoreSeededBank = () => {
    onResetClubBank();
    showBankFeedback('24 clubes iniciales restaurados');
  };

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.12 }}
      className='fixed inset-0 z-[140] flex items-center justify-center p-2.5 sm:p-4 bg-[#030c06]/55'
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.96, y: 8, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.96, y: 8, opacity: 0 }}
        transition={{ duration: 0.12 }}
        role='dialog'
        aria-modal='true'
        aria-labelledby='welcome-settings-title'
        onClick={(e) => e.stopPropagation()}
        className='w-full max-w-2xl max-h-[92dvh] bg-[#06180d]/82 sim-modal-shell border border-emerald-400/35 rounded-xl shadow-[0_24px_60px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden'
      >
        {/* Header */}
        <div className='shrink-0 px-3.5 sm:px-4 py-2.5 bg-[#092418]/72 border-b border-emerald-400/20 flex items-center justify-between gap-2'>
          <div className='flex items-center gap-2.5 min-w-0'>
            <div className='w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0'>
              <Sliders size={16} />
            </div>
            <div className='min-w-0'>
              <h2 id='welcome-settings-title' className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>
                Configuración
              </h2>
              <p className='text-[9px] font-bold uppercase tracking-wider text-emerald-300/85 leading-tight break-words'>
                Audio, Equipos y Banco de Clubes
              </p>
            </div>
          </div>
          <button
            type='button'
            data-sfx='back'
            onClick={onClose}
            aria-label='Cerrar configuración'
            className='p-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0'
          >
            <X size={16} />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className='shrink-0 px-3.5 sm:px-4 pt-2.5 pb-2 border-b border-white/10 bg-black/25'>
          <div className='grid grid-cols-3 gap-1.5 p-1 bg-black/45 rounded-lg border border-white/10'>
            <button
              type='button'
              onClick={() => setActiveTab('sound')}
              className={`py-2 px-2 sm:px-3 rounded-md text-[10px] sm:text-xs font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap border ${
                activeTab === 'sound'
                  ? 'bg-[#0c321c] text-white border-emerald-400/50 shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-white/5 border-transparent'
              }`}
            >
              <Volume2 size={14} className={activeTab === 'sound' ? 'text-emerald-300' : ''} />
              <span>Sonido</span>
            </button>
            <button
              type='button'
              onClick={() => setActiveTab('teams')}
              className={`py-2 px-2 sm:px-3 rounded-md text-[10px] sm:text-xs font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap border ${
                activeTab === 'teams'
                  ? 'bg-[#0c321c] text-white border-emerald-400/50 shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-white/5 border-transparent'
              }`}
            >
              <ShieldIcon size={14} className={activeTab === 'teams' ? 'text-emerald-300' : ''} />
              <span>Equipos</span>
            </button>
            <button
              type='button'
              data-testid='settings-tab-bank'
              onClick={() => setActiveTab('bank')}
              className={`py-2 px-2 sm:px-3 rounded-md text-[10px] sm:text-xs font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap border ${
                activeTab === 'bank'
                  ? 'bg-[#0c321c] text-white border-emerald-400/50 shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-white/5 border-transparent'
              }`}
            >
              <ArrowLeftRight size={14} className={activeTab === 'bank' ? 'text-emerald-300' : ''} />
              <span>Banco ({(clubBank?.clubs || []).length})</span>
            </button>
          </div>
        </div>

        {/* Body */}
        {activeTab === 'sound' ? (
          <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar p-3.5 sm:p-4 space-y-3'>
            {/* SFX Section */}
            <section className='rounded-lg bg-black/35 border border-emerald-400/20 p-3 space-y-2.5'>
              <div className='flex items-center justify-between gap-2'>
                <div className='flex items-center gap-2 min-w-0'>
                  <div className='w-7 h-7 rounded-md bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-300 shrink-0'>
                    {sfxPrefs.enabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                  </div>
                  <div className='min-w-0'>
                    <h3 className='text-xs font-black uppercase italic text-white'>Efectos de Sonido (SFX)</h3>
                    <p className='text-[9px] text-slate-400 font-bold'>Interfaz, alertas y dados</p>
                  </div>
                </div>
                <button
                  type='button'
                  onClick={() => updateSfx({ enabled: !sfxPrefs.enabled })}
                  className={`px-3 py-1.5 rounded-md text-[10px] font-black uppercase italic border transition-all cursor-pointer shrink-0 ${
                    sfxPrefs.enabled
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                      : 'bg-slate-800/80 border-white/15 text-slate-400'
                  }`}
                >
                  {sfxPrefs.enabled ? 'Activado' : 'Desactivado'}
                </button>
              </div>

              <div className='flex items-center gap-2.5 pt-1'>
                <label htmlFor='sfx-volume-slider' className='text-[9.5px] font-bold uppercase text-slate-300 shrink-0'>
                  Volumen
                </label>
                <input
                  id='sfx-volume-slider'
                  type='range'
                  min={0}
                  max={100}
                  step={5}
                  disabled={!sfxPrefs.enabled}
                  value={sfxPrefs.enabled ? sfxPercent : 0}
                  onChange={(e) => updateSfx({ volume: Number(e.target.value) / 100, enabled: true })}
                  className='flex-1 accent-emerald-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg disabled:opacity-40'
                />
                <span className='text-[10px] font-black text-slate-200 tabular-nums w-9 text-right shrink-0'>
                  {sfxPrefs.enabled ? `${sfxPercent}%` : '0%'}
                </span>
                <button
                  type='button'
                  onClick={() => playActionClick()}
                  disabled={!sfxPrefs.enabled || sfxPrefs.volume <= 0}
                  className='px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-white/15 text-[9px] font-black uppercase text-amber-300 disabled:opacity-40 cursor-pointer shrink-0'
                >
                  Probar
                </button>
              </div>
            </section>

            {/* Music Section */}
            {musicCtx && (
              <section className='rounded-lg bg-black/35 border border-emerald-400/20 p-3 space-y-2.5'>
                <div className='flex items-center justify-between gap-2'>
                  <div className='flex items-center gap-2 min-w-0'>
                    <div className='w-7 h-7 rounded-md bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-300 shrink-0'>
                      <Music size={14} />
                    </div>
                    <div className='min-w-0'>
                      <h3 className='text-xs font-black uppercase italic text-white'>Música de Fondo</h3>
                      <p className='text-[9px] text-slate-400 font-bold leading-tight break-words'>
                        {musicCtx.currentTrack?.title || 'Playlist local'} · Offline
                      </p>
                    </div>
                  </div>
                  <button
                    type='button'
                    data-running={musicCtx.prefs.enabled && musicCtx.isPlaying && !musicCtx.prefs.muted ? 'true' : undefined}
                    onClick={musicCtx.togglePlay}
                    className={`px-3 py-1.5 rounded-md text-[10px] font-black uppercase italic border transition-all cursor-pointer shrink-0 flex items-center gap-1.5 ${
                      musicCtx.prefs.enabled && musicCtx.isPlaying && !musicCtx.prefs.muted
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                        : 'bg-slate-800/80 border-white/15 text-slate-300 hover:text-white'
                    }`}
                  >
                    {musicCtx.prefs.enabled ? <Pause size={12} /> : <Play size={12} />}
                    <span>{musicCtx.prefs.enabled ? 'Activa' : 'Pausada'}</span>
                  </button>
                </div>

                <div className='flex items-center gap-2.5 pt-1'>
                  <button
                    type='button'
                    onClick={musicCtx.toggleMute}
                    aria-label={musicCtx.prefs.muted ? 'Activar volumen música' : 'Silenciar música'}
                    className={`p-1.5 rounded-md border transition-colors cursor-pointer shrink-0 ${
                      musicCtx.prefs.muted
                        ? 'bg-red-500/20 border-red-400/40 text-red-300'
                        : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                    }`}
                  >
                    {musicCtx.prefs.muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                  </button>
                  <label htmlFor='welcome-music-volume' className='sr-only'>
                    Volumen de música
                  </label>
                  <input
                    id='welcome-music-volume'
                    type='range'
                    min={0}
                    max={100}
                    step={5}
                    value={musicCtx.prefs.muted ? 0 : musicPercent}
                    onChange={(e) => musicCtx.setVolume(Number(e.target.value) / 100)}
                    className='flex-1 accent-emerald-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg'
                  />
                  <span className='text-[10px] font-black text-slate-200 tabular-nums w-9 text-right shrink-0'>
                    {musicCtx.prefs.muted ? '0%' : `${musicPercent}%`}
                  </span>
                </div>

                <div className='flex items-center justify-between gap-2 pt-1.5 border-t border-white/10'>
                  <div className='flex items-center gap-1.5'>
                    <button
                      type='button'
                      onClick={musicCtx.prevTrack}
                      aria-label='Pista anterior'
                      className='p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 cursor-pointer'
                    >
                      <SkipBack size={13} />
                    </button>
                    <button
                      type='button'
                      onClick={musicCtx.nextTrack}
                      aria-label='Siguiente pista'
                      className='p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 cursor-pointer'
                    >
                      <SkipForward size={13} />
                    </button>
                  </div>
                  <button
                    type='button'
                    onClick={musicCtx.toggleLoopMode}
                    className='px-2.5 py-1 rounded-md bg-slate-800/80 hover:bg-slate-700 border border-white/15 text-[9.5px] font-black uppercase text-amber-300 flex items-center gap-1.5 cursor-pointer'
                  >
                    {musicCtx.prefs.loopMode === 'playlist' ? <ListMusic size={12} /> : <Repeat size={12} />}
                    <span>{musicCtx.prefs.loopMode === 'playlist' ? 'Playlist Continua' : 'Repetir Pista'}</span>
                  </button>
                </div>

                <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1'>
                  {musicCtx.tracks.map((track, idx) => {
                    const selected = idx === musicCtx.prefs.trackIndex;
                    return (
                      <button
                        key={track.id}
                        type='button'
                        onClick={() => musicCtx.selectTrack(idx)}
                        className={`px-2.5 py-1.5 rounded-md border flex items-center justify-between gap-2 text-left transition-all cursor-pointer ${
                          selected
                            ? 'bg-emerald-500/20 border-emerald-400/50 text-white'
                            : 'bg-black/30 hover:bg-black/50 border-white/10 text-slate-300'
                        }`}
                      >
                        <span className='text-[10px] font-black uppercase italic leading-tight break-words'>
                          {idx + 1}. {track.title}
                        </span>
                        <span className='text-[8.5px] font-bold text-slate-400 tabular-nums shrink-0'>
                          {track.durationLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        ) : activeTab === 'teams' ? (
          <div className='flex-1 min-h-0 flex flex-col overflow-hidden'>
            {/* League & Division Filters */}
            <div className='shrink-0 px-3.5 sm:px-4 pt-2.5 pb-2 space-y-2 border-b border-white/10 bg-black/20'>
              <div className='flex gap-1 overflow-x-auto no-scrollbar pb-0.5'>
                {COMP_TABS.map((tab) => {
                  const active = tab.id === selectedCompId;
                  return (
                    <button
                      key={tab.id}
                      type='button'
                      onClick={() => {
                        setSelectedCompId(tab.id);
                        if (tab.divCount === 1) setSelectedDiv(1);
                      }}
                      className={`shrink-0 px-2.5 py-1.5 rounded-md text-[9.5px] font-black uppercase italic border transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#0c321c] text-white border-emerald-400/50'
                          : 'bg-black/40 text-slate-300 border-white/10 hover:border-emerald-400/35 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className='flex flex-wrap items-center gap-2'>
                {currentCompMeta.divCount > 1 && (
                  <div className='flex bg-black/50 p-0.5 rounded-md border border-white/10 shrink-0'>
                    <button
                      type='button'
                      onClick={() => setSelectedDiv(1)}
                      className={`px-2.5 py-1 rounded-sm text-[9px] font-black uppercase italic cursor-pointer transition-all border ${
                        selectedDiv === 1 ? 'bg-[#0c321c] text-white border-emerald-400/50' : 'text-slate-300 hover:text-white border-transparent'
                      }`}
                    >
                      1ª Div
                    </button>
                    <button
                      type='button'
                      onClick={() => setSelectedDiv(2)}
                      className={`px-2.5 py-1 rounded-sm text-[9px] font-black uppercase italic cursor-pointer transition-all border ${
                        selectedDiv === 2 ? 'bg-[#08262e] text-cyan-200 border-cyan-400/50' : 'text-slate-300 hover:text-white border-transparent'
                      }`}
                    >
                      2ª Div
                    </button>
                    <button
                      type='button'
                      onClick={() => setSelectedDiv(3)}
                      className={`px-2.5 py-1 rounded-sm text-[9px] font-black uppercase italic cursor-pointer transition-all border ${
                        selectedDiv === 3 ? 'bg-[#211a08] text-amber-200 border-amber-400/50' : 'text-slate-300 hover:text-white border-transparent'
                      }`}
                    >
                      3ª Div
                    </button>
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    dismissMobileKeyboard();
                  }}
                  className='relative flex-1 min-w-[160px]'
                >
                  <Search size={13} className='absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none' />
                  <input
                    type='search'
                    enterKeyHint='search'
                    autoComplete='off'
                    autoCorrect='off'
                    autoCapitalize='none'
                    spellCheck={false}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (isKeyboardCommitEvent(e) || isKeyboardCancelEvent(e)) {
                        e.preventDefault();
                        dismissMobileKeyboard(e.currentTarget);
                      }
                    }}
                    placeholder='Buscar equipo o sigla (sin tildes)...'
                    aria-label='Buscar equipo o selección'
                    className='w-full bg-black/50 border border-white/15 focus:border-emerald-400 rounded-md pl-8 pr-8 py-1.5 text-[10.5px] font-bold text-white placeholder:text-slate-500 outline-none'
                  />
                  {searchQuery && (
                    <button
                      type='button'
                      onClick={() => setSearchQuery('')}
                      aria-label='Limpiar búsqueda'
                      className='absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-slate-400 hover:text-white cursor-pointer'
                    >
                      <X size={12} />
                    </button>
                  )}
                </form>
              </div>
            </div>

            {/* Teams List */}
            <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar p-3 sm:p-4'>
              {filteredTeams.length === 0 ? (
                <div className='py-8 text-center text-xs font-bold text-slate-400 uppercase'>
                  No se encontraron equipos con &quot;{searchQuery}&quot;
                </div>
              ) : (
                <div className='grid grid-cols-1 sm:grid-cols-2 gap-2'>
                  {filteredTeams.map((row) => {
                    const isEdited =
                      row.att !== row.baseAtt ||
                      row.opp !== row.baseOpp ||
                      row.def !== row.baseDef ||
                      row.color1 !== row.baseColor1 ||
                      row.color2 !== row.baseColor2;

                    return (
                      <div
                        key={`${row.compId}-${row.div}-${row.name}`}
                        className={`p-2.5 rounded-lg border space-y-2 transition-colors ${
                          isEdited
                            ? 'bg-emerald-950/55 border-emerald-400/50'
                            : 'bg-black/35 border-white/10'
                        }`}
                      >
                        <div className='flex items-center justify-between gap-2'>
                          <div className='flex items-center gap-2 min-w-0'>
                            <Shield
                              color1={row.color1}
                              color2={row.color2}
                              initial={row.name}
                              size='xs'
                              isFlag={row.isFlag}
                            />
                            <span className='text-[11px] font-black uppercase italic text-white leading-tight break-words'>
                              {row.name}
                            </span>
                          </div>
                          <div className='flex items-center gap-1 shrink-0'>
                            <GameColorSwatch
                              value={row.color1}
                              onChange={(hex) => updateTeamField(row, 'color1', hex)}
                              ariaLabel={`Color principal de ${row.name}`}
                              size='xs'
                              previewName={row.name}
                              previewIsFlag={row.isFlag}
                              partnerColor={row.color2}
                              roleInPair='primary'
                            />
                            <GameColorSwatch
                              value={row.color2}
                              onChange={(hex) => updateTeamField(row, 'color2', hex)}
                              ariaLabel={`Color secundario de ${row.name}`}
                              size='xs'
                              previewName={row.name}
                              previewIsFlag={row.isFlag}
                              partnerColor={row.color1}
                              roleInPair='secondary'
                            />
                          </div>
                        </div>

                        <div className='grid grid-cols-3 gap-1.5'>
                          <AttrStepper
                            label='Atk (1-5)'
                            val={row.att}
                            min={1}
                            max={5}
                            onUpdate={(v: number) => updateTeamField(row, 'att', v)}
                          />
                          <AttrStepper
                            label='Opp (1-5)'
                            val={row.opp}
                            min={1}
                            max={5}
                            onUpdate={(v: number) => updateTeamField(row, 'opp', v)}
                          />
                          <AttrStepper
                            label='Def (1-4)'
                            val={row.def}
                            min={1}
                            max={4}
                            onUpdate={(v: number) => updateTeamField(row, 'def', v)}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer actions */}
            <div className='shrink-0 px-3.5 sm:px-4 py-2.5 bg-[#041109] border-t border-white/10 flex flex-wrap items-center justify-between gap-2'>
              <div className='flex items-center gap-2'>
                <button
                  type='button'
                  onClick={handleResetAll}
                  className='px-3 py-1.5 rounded-md bg-slate-800/90 hover:bg-slate-700 border border-white/15 text-[10px] font-black uppercase italic text-slate-200 flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all'
                >
                  <RotateCcw size={12} />
                  <span>Restaurar Originales</span>
                </button>
                {savedNotice ? (
                  <span className='text-[10px] font-black uppercase text-emerald-300'>
                    {savedNotice}
                  </span>
                ) : (
                  <span className='text-[9.5px] font-bold text-slate-400 tabular-nums'>
                    {modifiedCount > 0 ? `${modifiedCount} modificados` : 'Valores oficiales'}
                  </span>
                )}
              </div>
              <button
                type='button'
                data-sfx='action'
                onClick={handleSaveTeamAttributes}
                className='px-4 py-2 rounded-md cn-primary-cta text-[10.5px] font-black uppercase italic tracking-wider flex items-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer'
              >
                <Check size={14} strokeWidth={2.8} className='text-emerald-300' />
                <span>Guardar Atributos</span>
              </button>
            </div>
          </div>
        ) : (
          <div className='flex-1 min-h-0 flex flex-col overflow-hidden'>
            <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar p-3.5 sm:p-4 space-y-3'>
              {/* Auto-rotation card */}
              <section className='rounded-lg bg-black/35 border border-emerald-400/25 p-3 flex items-center justify-between gap-2.5'>
                <div className='min-w-0'>
                  <h3 className='text-xs font-black uppercase italic text-white leading-tight'>
                    Rotación Automática por Liga (3ª Div)
                  </h3>
                  <p className='text-[9.5px] text-slate-300 font-bold leading-snug mt-0.5'>
                    Al cerrar temporada, los <strong className='text-amber-300'>últimos 3</strong> de 3ª División en cada liga pasan al banco y suben clubes de su reserva.
                  </p>
                </div>
                <button
                  type='button'
                  onClick={handleToggleAutoRotateMisc}
                  className={`px-3 py-1.5 rounded-md text-[10px] font-black uppercase italic border transition-all cursor-pointer shrink-0 ${
                    clubBank?.autoRotateMisc
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                      : 'bg-slate-800/80 border-white/15 text-slate-400'
                  }`}
                >
                  {clubBank?.autoRotateMisc ? 'Activa' : 'Pausada'}
                </button>
              </section>

              {/* Add new club form */}
              <form
                onSubmit={handleAddClubToBank}
                className='rounded-lg bg-[#041109]/85 border border-emerald-400/25 p-3 space-y-2.5'
              >
                <div className='flex items-center justify-between gap-2'>
                  <h4 className='text-[11px] font-black uppercase italic text-emerald-300 flex items-center gap-1.5'>
                    <Plus size={13} /> Añadir Club al Banco
                  </h4>
                  <span className='text-[9px] font-bold text-slate-400 uppercase tabular-nums'>
                    Sigla: {(newBankCode.trim() || getTeamCode(newBankName || 'CLB')).toUpperCase()}
                  </span>
                </div>

                <div className='flex items-center gap-2.5'>
                  <Shield
                    color1={newBankColor1}
                    color2={newBankColor2}
                    initial={newBankName || 'Club'}
                    size='sm'
                  />
                  <input
                    type='text'
                    enterKeyHint='done'
                    autoComplete='off'
                    value={newBankName}
                    onChange={(e) => setNewBankName(e.target.value)}
                    onKeyDown={(e) => {
                      if (isKeyboardCancelEvent(e)) {
                        e.preventDefault();
                        dismissMobileKeyboard(e.currentTarget);
                      }
                    }}
                    placeholder='Nombre del club (Ej: Dinamo Tbilisi, Molde FK...)'
                    aria-label='Nombre del nuevo club'
                    className='flex-1 min-w-0 bg-black/55 border border-white/15 focus:border-emerald-400 rounded-md px-2.5 py-1.5 text-[11px] font-black uppercase italic text-white placeholder:text-slate-500 outline-none'
                  />
                  <input
                    type='text'
                    enterKeyHint='done'
                    autoComplete='off'
                    autoCorrect='off'
                    autoCapitalize='characters'
                    spellCheck={false}
                    maxLength={3}
                    value={newBankCode}
                    onChange={(e) => setNewBankCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
                    onKeyDown={(e) => {
                      if (isKeyboardCancelEvent(e)) {
                        e.preventDefault();
                        dismissMobileKeyboard(e.currentTarget);
                      }
                    }}
                    placeholder={getTeamCode(newBankName || 'CLB')}
                    aria-label='Sigla de 3 letras'
                    title='Sigla de 3 letras (opcional)'
                    className='w-14 bg-black/55 border border-white/15 focus:border-emerald-400 rounded-md px-2 py-1.5 text-[11px] font-black uppercase text-center text-emerald-200 placeholder:text-slate-500 outline-none shrink-0'
                  />
                </div>

                <div className='grid grid-cols-3 gap-1.5'>
                  <AttrStepper label='Atk (1-5)' val={newBankAtt} min={1} max={5} onUpdate={(v: number) => setNewBankAtt(v)} />
                  <AttrStepper label='Opp (1-5)' val={newBankOpp} min={1} max={5} onUpdate={(v: number) => setNewBankOpp(v)} />
                  <AttrStepper label='Def (1-4)' val={newBankDef} min={1} max={4} onUpdate={(v: number) => setNewBankDef(v)} />
                </div>

                <div className='flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10'>
                  <div className='flex items-center gap-2 flex-1 min-w-[200px]'>
                    <div className='flex items-center gap-1.5 bg-black/45 px-1.5 py-1 rounded-sm border border-white/10 shrink-0'>
                      <GameColorSwatch
                        value={newBankColor1}
                        onChange={(hex) => setNewBankColor1(hex)}
                        ariaLabel='Color principal del nuevo club'
                        size='sm'
                        previewName={newBankName || 'Nuevo Club'}
                        partnerColor={newBankColor2}
                        roleInPair='primary'
                      />
                      <GameColorSwatch
                        value={newBankColor2}
                        onChange={(hex) => setNewBankColor2(hex)}
                        ariaLabel='Color secundario del nuevo club'
                        size='sm'
                        previewName={newBankName || 'Nuevo Club'}
                        partnerColor={newBankColor1}
                        roleInPair='secondary'
                      />
                    </div>
                    <div className='flex-1 min-w-0'>
                      <GameSelectButton
                        value={newBankTarget}
                        onChange={(val) => setNewBankTarget(val as BankTargetLeague)}
                        modalTitle='Liga de Destino en el Banco'
                        modalSubtitle='Elige en qué liga rotará este club al bajar los últimos 3'
                        ariaLabel='Liga de destino'
                        accent='emerald'
                        options={[
                          { value: 'ANY', label: 'Ambas Misceláneas', badge: 'MISC', subtitle: 'Elegible para Miscelánea A y B' },
                          { value: 'ES', label: 'LaLiga (España)', badge: 'ESP', subtitle: 'Reserva exclusiva de España' },
                          { value: 'EN', label: 'Premier (Inglaterra)', badge: 'ING', subtitle: 'Reserva exclusiva de Inglaterra' },
                          { value: 'IT', label: 'Serie A (Italia)', badge: 'ITA', subtitle: 'Reserva exclusiva de Italia' },
                          { value: 'DE', label: 'Bundesliga (Alemania)', badge: 'ALE', subtitle: 'Reserva exclusiva de Alemania' },
                          { value: 'NL', label: 'Eredivisie (Países Bajos)', badge: 'NED', subtitle: 'Reserva exclusiva de Países Bajos' },
                          { value: 'FR', label: 'Ligue 1 (Francia)', badge: 'FRA', subtitle: 'Reserva exclusiva de Francia' },
                          { value: 'MI', label: 'Solo Miscelánea A', badge: 'MI', subtitle: 'Reserva exclusiva de Miscelánea A' },
                          { value: 'MB', label: 'Solo Miscelánea B', badge: 'MB', subtitle: 'Reserva exclusiva de Miscelánea B' }
                        ]}
                      />
                    </div>
                  </div>

                  <button
                    type='submit'
                    disabled={!newBankName.trim()}
                    data-sfx='action'
                    className='px-3.5 py-1.5 rounded-md cn-primary-cta text-[10px] font-black uppercase italic tracking-wider flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer active:scale-95 transition-all'
                  >
                    <Plus size={13} />
                    <span>Añadir al Banco</span>
                  </button>
                </div>
              </form>

              {/* League filter bar & search for bank */}
              {(clubBank?.clubs || []).length > 0 && (
                <div className='space-y-2'>
                  <div className='flex gap-1 overflow-x-auto no-scrollbar pb-0.5'>
                    {([
                      { id: 'ALL', label: 'Todos' },
                      { id: 'ES', label: 'ESP' },
                      { id: 'EN', label: 'ING' },
                      { id: 'IT', label: 'ITA' },
                      { id: 'DE', label: 'ALE' },
                      { id: 'NL', label: 'NED' },
                      { id: 'FR', label: 'FRA' },
                      { id: 'MISC', label: 'Misc. A/B' }
                    ] as const).map((f) => {
                      const active = bankLeagueFilter === f.id;
                      return (
                        <button
                          key={f.id}
                          type='button'
                          onClick={() => setBankLeagueFilter(f.id)}
                          className={`shrink-0 px-2.5 py-1 rounded-md text-[9px] font-black uppercase italic border transition-all cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#0c321c] text-white border-emerald-400/50'
                              : 'bg-black/40 text-slate-300 border-white/10 hover:border-emerald-400/35 hover:text-white'
                          }`}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      dismissMobileKeyboard();
                    }}
                    className='relative'
                  >
                    <Search size={13} className='absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none' />
                    <input
                      type='search'
                      enterKeyHint='search'
                      autoComplete='off'
                      autoCorrect='off'
                      autoCapitalize='none'
                      spellCheck={false}
                      value={bankSearchQuery}
                      onChange={(e) => setBankSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (isKeyboardCommitEvent(e) || isKeyboardCancelEvent(e)) {
                          e.preventDefault();
                          dismissMobileKeyboard(e.currentTarget);
                        }
                      }}
                      placeholder='Buscar club del banco por nombre, sigla o país...'
                      aria-label='Buscar club en el banco'
                      className='w-full bg-black/50 border border-white/15 focus:border-emerald-400 rounded-md pl-8 pr-8 py-1.5 text-[10.5px] font-bold text-white placeholder:text-slate-500 outline-none'
                    />
                    {bankSearchQuery && (
                      <button
                        type='button'
                        onClick={() => setBankSearchQuery('')}
                        aria-label='Limpiar búsqueda del banco'
                        className='absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-slate-400 hover:text-white cursor-pointer'
                      >
                        <X size={12} />
                      </button>
                    )}
                  </form>
                </div>
              )}

              {/* Clubs list in bank */}
              {(clubBank?.clubs || []).length === 0 ? (
                <div className='py-8 text-center rounded-lg border border-dashed border-white/15 bg-black/25 space-y-2'>
                  <p className='text-xs font-bold uppercase text-slate-400'>
                    El banco de equipos está vacío
                  </p>
                  <button
                    type='button'
                    onClick={handleRestoreSeededBank}
                    className='px-3 py-1.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-black uppercase italic cursor-pointer'
                  >
                    Cargar 24 clubes iniciales
                  </button>
                </div>
              ) : (() => {
                const leagueFiltered = (clubBank?.clubs || []).filter((club) => {
                  if (bankLeagueFilter === 'ALL') return true;
                  if (bankLeagueFilter === 'MISC') {
                    return club.targetLeague === 'ANY' || club.targetLeague === 'MI' || club.targetLeague === 'MB';
                  }
                  return club.targetLeague === bankLeagueFilter;
                });
                const visibleBankClubs = filterAndSortBySearch(leagueFiltered, bankSearchQuery, (club) => [
                  club.name,
                  club.code,
                  club.country
                ]);
                if (visibleBankClubs.length === 0) {
                  return (
                    <div className='py-6 text-center text-xs font-bold text-slate-400 uppercase'>
                      Sin clubes para &quot;{bankSearchQuery}&quot;
                    </div>
                  );
                }
                return (
                <div className='grid grid-cols-1 sm:grid-cols-2 gap-2'>
                  {visibleBankClubs.map((club) => {
                    const targetLabelMap: Record<BankTargetLeague, string> = {
                      ES: 'LaLiga · ESP',
                      EN: 'Premier · ING',
                      IT: 'Serie A · ITA',
                      DE: 'Bundesliga · ALE',
                      NL: 'Eredivisie · NED',
                      FR: 'Ligue 1 · FRA',
                      MI: 'Miscelánea A',
                      MB: 'Miscelánea B',
                      ANY: 'Misc. A / B'
                    };
                    return (
                    <div
                      key={club.id}
                      className={`p-2.5 rounded-lg border space-y-2 transition-colors ${
                        club.enabled
                          ? 'bg-black/40 border-emerald-400/25'
                          : 'bg-black/25 border-white/10 opacity-65'
                      }`}
                    >
                      <div className='flex items-center justify-between gap-2'>
                        <div className='flex items-center gap-2 min-w-0'>
                          <Shield
                            color1={club.color1}
                            color2={club.color2}
                            initial={club.name}
                            size='xs'
                          />
                          <div className='min-w-0'>
                            <div className='flex items-center gap-1.5 flex-wrap'>
                              <span className='text-[11px] font-black uppercase italic text-white leading-tight break-words'>
                                {club.name}
                              </span>
                              <span className='text-[8.5px] font-black px-1 py-0.5 rounded-xs bg-white/10 text-emerald-300'>
                                {club.code}
                              </span>
                            </div>
                            <p className='text-[8.5px] font-bold text-slate-400 uppercase'>
                              {targetLabelMap[club.targetLeague] || 'Misc. A / B'}
                              {club.country ? ` · ${club.country}` : ''}
                            </p>
                          </div>
                        </div>
                        <div className='flex items-center gap-1 shrink-0'>
                          <GameColorSwatch
                            value={club.color1}
                            onChange={(hex) => handleUpdateBankClub(club.id, { color1: hex })}
                            ariaLabel={`Color principal de ${club.name}`}
                            size='xs'
                            previewName={club.name}
                            partnerColor={club.color2}
                            roleInPair='primary'
                          />
                          <GameColorSwatch
                            value={club.color2}
                            onChange={(hex) => handleUpdateBankClub(club.id, { color2: hex })}
                            ariaLabel={`Color secundario de ${club.name}`}
                            size='xs'
                            previewName={club.name}
                            partnerColor={club.color1}
                            roleInPair='secondary'
                          />
                          <button
                            type='button'
                            onClick={() => handleUpdateBankClub(club.id, { enabled: !club.enabled })}
                            title={club.enabled ? 'Pausar rotación de este club' : 'Activar rotación de este club'}
                            className={`px-1.5 py-0.5 rounded-xs text-[8px] font-black uppercase border cursor-pointer ${
                              club.enabled
                                ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-300'
                                : 'bg-slate-800 border-white/15 text-slate-400'
                            }`}
                          >
                            {club.enabled ? 'Listo' : 'Pausa'}
                          </button>
                          <button
                            type='button'
                            onClick={() => handleRemoveBankClub(club.id)}
                            aria-label={`Eliminar ${club.name} del banco`}
                            title={`Eliminar ${club.name}`}
                            className='p-1 rounded-xs bg-red-950/50 hover:bg-red-900/70 border border-red-500/35 text-red-300 cursor-pointer'
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      </div>

                      <div className='grid grid-cols-3 gap-1.5'>
                        <AttrStepper
                          label='Atk (1-5)'
                          val={club.att}
                          min={1}
                          max={5}
                          onUpdate={(v: number) => handleUpdateBankClub(club.id, { att: v })}
                        />
                        <AttrStepper
                          label='Opp (1-5)'
                          val={club.opp}
                          min={1}
                          max={5}
                          onUpdate={(v: number) => handleUpdateBankClub(club.id, { opp: v })}
                        />
                        <AttrStepper
                          label='Def (1-4)'
                          val={club.def}
                          min={1}
                          max={4}
                          onUpdate={(v: number) => handleUpdateBankClub(club.id, { def: v })}
                        />
                      </div>
                    </div>
                  );
                  })}
                </div>
                );
              })()}
            </div>

            {/* Footer */}
            <div className='shrink-0 px-3.5 sm:px-4 py-2.5 bg-[#041109] border-t border-white/10 flex flex-wrap items-center justify-between gap-2'>
              <div className='flex items-center gap-2'>
                <button
                  type='button'
                  onClick={handleRestoreSeededBank}
                  className='px-3 py-1.5 rounded-md bg-slate-800/90 hover:bg-slate-700 border border-white/15 text-[10px] font-black uppercase italic text-slate-200 flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all'
                >
                  <RotateCcw size={12} />
                  <span>Restaurar 24 Iniciales</span>
                </button>
                {bankNotice ? (
                  <span className='text-[10px] font-black uppercase text-emerald-300'>
                    {bankNotice}
                  </span>
                ) : (
                  <span className='text-[9.5px] font-bold text-slate-400 tabular-nums'>
                    {(clubBank?.clubs || []).filter((c) => c.enabled).length} activos en reserva
                  </span>
                )}
              </div>
              <button
                type='button'
                data-sfx='back'
                onClick={onClose}
                className='px-4 py-2 rounded-md cn-primary-cta text-[10.5px] font-black uppercase italic tracking-wider flex items-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer'
              >
                <Check size={14} strokeWidth={2.8} className='text-emerald-300' />
                <span>Listo</span>
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};
