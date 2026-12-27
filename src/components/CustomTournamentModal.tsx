import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  X, Trophy, Shuffle, Check, Search, Users, Trash2, Sparkles, Star, ArrowRight
} from 'lucide-react';
import { Shield } from '@/components/ui/GameUI';
import { GameSelectButton } from '@/components/ui/GamePickers';
import { useBackHandler } from '@/lib/backNavigation';
import type { ClubBankState } from '@/lib/clubBank';
import type { CustomTeamOverridesMap } from '@/lib/saveSlots';
import {
  buildCustomClubCatalog,
  CUSTOM_LEAGUE_SOURCES,
  getCustomTargetTeamCount,
  getDefaultCustomTournamentName,
  normalizeCustomClubKey,
  resolveCustomTournamentParticipants,
  type CustomClubOption,
  type CustomKnockoutSize,
  type CustomLeagueSourceId,
  type CustomSelectionMode,
  type CustomTournamentConfig,
  type CustomTournamentFormat
} from '@/lib/customTournament';
import {
  generateSwissPots,
  resolveSwissSeededClubs,
  SWISS_SIZE_PRESETS,
  type SwissMatchdays,
  type SwissSize
} from '@/lib/swissEngine';

interface CustomTournamentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (config: CustomTournamentConfig) => void;
  teamOverrides: CustomTeamOverridesMap;
  clubBank: ClubBankState;
}

const FORMAT_OPTIONS: Array<{
  id: CustomTournamentFormat;
  label: string;
  desc: string;
}> = [
  { id: 'league10', label: 'Liga 10', desc: '10 clubes · 18 jorn.' },
  { id: 'league20', label: 'Liga 20', desc: '20 clubes · 38 jorn.' },
  { id: 'knockout', label: 'Eliminatoria', desc: 'Llaves directas' },
  { id: 'groups8', label: 'Grupos (8)', desc: '2 grupos de 4 → Semis' },
  { id: 'swiss', label: 'Formato Suizo', desc: 'Liga UCL · 4 bombos' }
];

const SELECTION_MODE_OPTIONS: Array<{
  id: CustomSelectionMode;
  label: string;
  desc: string;
}> = [
  { id: 'manual', label: 'Manual', desc: 'Elige cada club' },
  { id: 'autofill', label: 'Autorrelleno', desc: 'Sorteo completo' },
  { id: 'mixed', label: 'Mixto', desc: 'Elige y completa' }
];

const KNOCKOUT_SIZES: CustomKnockoutSize[] = [4, 8, 16];
const SWISS_SIZES: SwissSize[] = [36, 24, 16];
const CATALOG_BATCH_SIZE = 48;

const POT_BADGE_STYLES: Record<number, string> = {
  0: 'bg-amber-500/25 border-amber-300/60 text-amber-200',
  1: 'bg-sky-500/25 border-sky-300/60 text-sky-200',
  2: 'bg-emerald-500/25 border-emerald-300/60 text-emerald-200',
  3: 'bg-slate-500/25 border-slate-300/50 text-slate-200'
};

interface CatalogClubCardProps {
  club: CustomClubOption;
  isSelected: boolean;
  disabled: boolean;
  onToggle: (clubKey: string) => void;
}

const CatalogClubCard = React.memo<CatalogClubCardProps>(({
  club,
  isSelected,
  disabled,
  onToggle
}) => (
  <button
    type='button'
    disabled={disabled}
    onClick={() => onToggle(club.key)}
    className={`sim-list-row flex items-center justify-between gap-1.5 px-2 py-1.5 rounded border text-left transition-colors ${
      isSelected
        ? 'bg-emerald-600/30 border-emerald-300 text-white cursor-pointer'
        : disabled
          ? 'bg-black/20 border-white/5 text-slate-500 opacity-50 cursor-not-allowed'
          : 'bg-[#081d11]/80 border-white/10 hover:border-emerald-400/50 text-slate-100 cursor-pointer'
    }`}
  >
    <div className='flex items-center gap-1.5 min-w-0'>
      <Shield
        color1={club.color1}
        color2={club.color2}
        initial={club.name}
        size='xs'
        logoUrl={club.logoUrl || null}
        crestStyle={club.crestStyle || null}
      />
      <div className='min-w-0'>
        <p className='text-[10px] font-black uppercase italic break-words leading-tight'>
          {club.name}
        </p>
        <p className='text-[8.5px] font-semibold text-[#89938d] break-words leading-tight tabular-nums'>
          {club.sourceLabel} · A{club.att}/O{club.opp}/D{club.def}
        </p>
      </div>
    </div>
    {isSelected && <Check size={12} className='text-emerald-300 shrink-0' />}
  </button>
));

export const CustomTournamentModal: React.FC<CustomTournamentModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  teamOverrides,
  clubBank
}) => {
  const [format, setFormat] = useState<CustomTournamentFormat>('league10');
  const [knockoutSize, setKnockoutSize] = useState<CustomKnockoutSize>(8);
  const [swissSize, setSwissSize] = useState<SwissSize>(36);
  const [swissMatchdays, setSwissMatchdays] = useState<SwissMatchdays>(8);
  const [swissTwoLegged, setSwissTwoLegged] = useState<boolean>(true);
  const [swissAvoidSameCountry, setSwissAvoidSameCountry] = useState<boolean>(true);
  const [showSwissPotsPreview, setShowSwissPotsPreview] = useState<boolean>(false);
  const [selectionMode, setSelectionMode] = useState<CustomSelectionMode>('mixed');
  const [tournamentName, setTournamentName] = useState<string>(() =>
    getDefaultCustomTournamentName('league10', 8, 36)
  );
  const [nameEdited, setNameEdited] = useState(false);

  const [manualKeys, setManualKeys] = useState<string[]>([]);
  const [autofillSeedKeys, setAutofillSeedKeys] = useState<string[]>([]);
  const [userTeamKey, setUserTeamKey] = useState<string | null>(null);

  const [sourceFilter, setSourceFilter] = useState<CustomLeagueSourceId | 'ALL'>('ALL');
  const [divFilter, setDivFilter] = useState<'ALL' | 1 | 2 | 3>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [autofillSources, setAutofillSources] = useState<CustomLeagueSourceId[]>([]);
  const [visibleCatalogLimit, setVisibleCatalogLimit] = useState(CATALOG_BATCH_SIZE);
  const catalogScrollRef = useRef<HTMLDivElement | null>(null);

  useBackHandler(isOpen, onClose);

  const catalog = useMemo(
    () => (isOpen ? buildCustomClubCatalog({ clubBank, teamOverrides }) : []),
    [isOpen, clubBank, teamOverrides]
  );

  const catalogByKey = useMemo(() => {
    const map = new Map<string, CustomClubOption>();
    catalog.forEach((c) => map.set(c.key, c));
    return map;
  }, [catalog]);

  const targetCount = getCustomTargetTeamCount(format, knockoutSize, swissSize);

  useEffect(() => {
    const preset = SWISS_SIZE_PRESETS[swissSize];
    if (!preset.allowedMatchdays.includes(swissMatchdays)) {
      setSwissMatchdays(preset.defaultMatchdays);
    }
  }, [swissSize, swissMatchdays]);

  useEffect(() => {
    if (!nameEdited) {
      setTournamentName(getDefaultCustomTournamentName(format, knockoutSize, swissSize));
    }
  }, [format, knockoutSize, swissSize, nameEdited]);

  // Recortar selección manual si se reduce el tamaño objetivo del torneo
  useEffect(() => {
    setManualKeys((prev) => {
      if (prev.length <= targetCount) return prev;
      const trimmed = prev.slice(0, targetCount);
      if (userTeamKey && !trimmed.includes(userTeamKey)) {
        setUserTeamKey(null);
      }
      return trimmed;
    });
  }, [targetCount, userTeamKey]);

  // Generar vista previa para autorrelleno automáticamente al entrar a autofill o cambiar tamaño/filtros
  const rerollAutofill = () => {
    const picked = resolveCustomTournamentParticipants({
      catalog,
      targetCount,
      selectionMode: 'autofill',
      allowedSources: autofillSources.length > 0 ? autofillSources : undefined,
      randomize: true
    });
    const keys = picked.map((c) => c.key);
    setAutofillSeedKeys(keys);
    if (userTeamKey && !keys.includes(userTeamKey)) {
      setUserTeamKey(null);
    }
  };

  useEffect(() => {
    if (selectionMode === 'autofill') {
      rerollAutofill();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectionMode, targetCount, autofillSources, catalog.length]);

  const activeSelectedKeys = selectionMode === 'autofill' ? autofillSeedKeys : manualKeys;
  const activeSelectedClubs = useMemo(
    () =>
      activeSelectedKeys
        .map((k) => catalogByKey.get(k))
        .filter((c): c is CustomClubOption => Boolean(c)),
    [activeSelectedKeys, catalogByKey]
  );

  const selectedSet = useMemo(() => new Set(activeSelectedKeys), [activeSelectedKeys]);

  const swissPotPreview = useMemo(() => {
    if (format !== 'swiss' || activeSelectedClubs.length === 0) {
      return { pots: [] as Array<{ name: string; potIndex: number; clubs: CustomClubOption[] }>, potByKey: new Map<string, number>() };
    }
    const synthetic = activeSelectedClubs.map((c, idx) => ({ ...c, id: idx + 1 }));
    const rawPots = generateSwissPots(synthetic);
    const byId = new Map<number, CustomClubOption>();
    synthetic.forEach((s, idx) => byId.set(s.id, activeSelectedClubs[idx]));
    const potByKey = new Map<string, number>();
    const pots = rawPots.map((p) => {
      const clubs = p.teamIds
        .map((id) => byId.get(id))
        .filter((c): c is CustomClubOption => Boolean(c));
      clubs.forEach((c) => potByKey.set(c.key, p.potIndex));
      return { name: p.name, potIndex: p.potIndex, clubs };
    });
    return { pots, potByKey };
  }, [format, activeSelectedClubs]);

  const filteredCatalog = useMemo(() => {
    const q = normalizeCustomClubKey(searchQuery);
    return catalog.filter((club) => {
      if (sourceFilter !== 'ALL' && club.sourceId !== sourceFilter) return false;
      if (divFilter !== 'ALL' && club.sourceId !== 'BANK' && club.div !== divFilter) return false;
      if (q) {
        const nameMatch = club.key.includes(q);
        const codeMatch = club.code.toLowerCase().includes(q);
        if (!nameMatch && !codeMatch) return false;
      }
      return true;
    });
  }, [catalog, sourceFilter, divFilter, searchQuery]);

  useEffect(() => {
    setVisibleCatalogLimit(CATALOG_BATCH_SIZE);
    if (catalogScrollRef.current) {
      catalogScrollRef.current.scrollTop = 0;
    }
  }, [isOpen, sourceFilter, divFilter, searchQuery]);

  const visibleCatalog = useMemo(
    () => filteredCatalog.slice(0, visibleCatalogLimit),
    [filteredCatalog, visibleCatalogLimit]
  );

  const handleCatalogScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 140) {
      setVisibleCatalogLimit((prev) =>
        prev < filteredCatalog.length ? Math.min(filteredCatalog.length, prev + CATALOG_BATCH_SIZE) : prev
      );
    }
  }, [filteredCatalog.length]);

  const bankCount = useMemo(
    () => catalog.filter((c) => c.sourceId === 'BANK').length,
    [catalog]
  );

  const toggleClub = useCallback((clubKey: string) => {
    if (selectionMode === 'autofill') return;
    setManualKeys((prev) => {
      if (prev.includes(clubKey)) {
        setUserTeamKey((curUser) => (curUser === clubKey ? null : curUser));
        return prev.filter((k) => k !== clubKey);
      }
      if (prev.length >= targetCount) return prev;
      return [...prev, clubKey];
    });
  }, [selectionMode, targetCount]);

  const handleCompleteMixedNow = () => {
    const completed = resolveCustomTournamentParticipants({
      catalog,
      targetCount,
      selectionMode: 'mixed',
      manualKeys,
      allowedSources: autofillSources.length > 0 ? autofillSources : undefined,
      randomize: true
    });
    setManualKeys(completed.map((c) => c.key));
  };

  const handleFillSwissUCL = () => {
    const keepKeys = selectionMode === 'mixed' ? manualKeys : [];
    const seeded = resolveSwissSeededClubs({
      catalog,
      targetCount,
      manualKeys: keepKeys,
      allowedSources: autofillSources.length > 0 ? autofillSources : undefined,
      randomize: true
    });
    const keys = seeded.map((c) => c.key);
    if (selectionMode === 'autofill') {
      setAutofillSeedKeys(keys);
    } else {
      setManualKeys(keys);
    }
    if (userTeamKey && !keys.includes(userTeamKey)) {
      setUserTeamKey(null);
    }
  };

  const toggleAutofillSource = (id: CustomLeagueSourceId) => {
    setAutofillSources((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const canStart =
    catalog.length >= targetCount &&
    (selectionMode === 'manual'
      ? activeSelectedClubs.length === targetCount
      : selectionMode === 'autofill'
        ? activeSelectedClubs.length === targetCount
        : true);

  const handleConfirm = () => {
    if (!canStart) return;
    const finalClubs =
      selectionMode === 'autofill'
        ? activeSelectedClubs.slice(0, targetCount)
        : format === 'swiss' && selectionMode === 'mixed'
          ? resolveSwissSeededClubs({
              catalog,
              targetCount,
              manualKeys,
              allowedSources: autofillSources.length > 0 ? autofillSources : undefined,
              randomize: true
            })
          : resolveCustomTournamentParticipants({
              catalog,
              targetCount,
              selectionMode,
              manualKeys,
              allowedSources: autofillSources.length > 0 ? autofillSources : undefined,
              randomize: true
            });
    if (finalClubs.length < targetCount) return;

    const validUserKey =
      userTeamKey && finalClubs.some((c) => c.key === userTeamKey) ? userTeamKey : null;

    onConfirm({
      name: tournamentName.trim() || getDefaultCustomTournamentName(format, knockoutSize, swissSize),
      format,
      knockoutSize: format === 'knockout' ? knockoutSize : undefined,
      swissSize: format === 'swiss' ? swissSize : undefined,
      swissMatchdays: format === 'swiss' ? swissMatchdays : undefined,
      swissTwoLegged: format === 'swiss' ? swissTwoLegged : undefined,
      swissAvoidSameCountry: format === 'swiss' ? swissAvoidSameCountry : undefined,
      selectionMode,
      selectedClubs: finalClubs,
      allowedSources: autofillSources.length > 0 ? autofillSources : undefined,
      userTeamKey: validUserKey
    });
  };

  if (!isOpen) return null;

  const missingForMixed = Math.max(0, targetCount - manualKeys.length);

  return (
    <div
      className='fixed inset-0 z-[136] flex items-center justify-center p-2 sm:p-4 bg-[#030c06]/78'
      onClick={onClose}
    >
      <div
        role='dialog'
        aria-modal='true'
        aria-labelledby='custom-tournament-title'
        data-testid='custom-tournament-modal'
        onClick={(e) => e.stopPropagation()}
        className='w-full max-w-[820px] h-[92dvh] max-h-[760px] bg-[#06180d]/95 sim-modal-shell sim-view-enter border border-emerald-400/40 rounded-xl shadow-[0_24px_60px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden text-white'
      >
        {/* Header */}
        <div className='shrink-0 px-3.5 sm:px-4 py-2.5 shortland:py-1.5 bg-gradient-to-r from-[#092418] to-[#06180d] border-b border-emerald-400/25 flex items-center justify-between gap-2'>
          <div className='flex items-center gap-2 min-w-0'>
            <div className='w-7 h-7 shortland:w-6 shortland:h-6 rounded-md bg-amber-500/20 border border-amber-400/45 flex items-center justify-center text-amber-300 shrink-0'>
              <Trophy size={14} />
            </div>
            <div className='min-w-0'>
              <h2
                id='custom-tournament-title'
                className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'
              >
                Torneo Personalizado
              </h2>
              <p className='text-[9px] font-bold text-emerald-300/85 leading-tight break-words'>
                Solo clubes de ligas y banco · Sin selecciones nacionales
              </p>
            </div>
          </div>
          <button
            type='button'
            data-sfx='back'
            onClick={onClose}
            aria-label='Cerrar torneo personalizado'
            className='p-1 rounded-md bg-gradient-to-b from-[#23612e] to-[#123719] hover:from-[#2b7538] hover:to-[#174520] border border-[#439652]/80 text-white shadow cursor-pointer shrink-0'
          >
            <X size={14} />
          </button>
        </div>

        {/* Body */}
        <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar p-3 sm:p-4 shortland:p-2.5 space-y-3 shortland:space-y-2'>
          {/* Nombre + Formato */}
          <div className='space-y-2.5'>
            <div className='grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end'>
              <div className='md:col-span-5 space-y-1'>
                <label
                  htmlFor='custom-tournament-name'
                  className='block text-[9px] font-black uppercase tracking-wider text-emerald-300/90'
                >
                  Nombre del Torneo
                </label>
                <input
                  id='custom-tournament-name'
                  type='text'
                  maxLength={40}
                  value={tournamentName}
                  onChange={(e) => {
                    setNameEdited(true);
                    setTournamentName(e.target.value);
                  }}
                  placeholder='Ej: Superliga de Clubes'
                  className='w-full px-2.5 py-1.5 rounded-md bg-black/45 border border-emerald-400/30 focus:border-emerald-300 outline-none text-xs font-bold text-white placeholder:text-slate-500'
                />
              </div>
              <div className='md:col-span-7 space-y-1'>
                <span className='block text-[9px] font-black uppercase tracking-wider text-emerald-300/90'>
                  Formato
                </span>
                <div className='grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1.5'>
                  {FORMAT_OPTIONS.map((opt) => {
                    const active = format === opt.id;
                    const isSwissOpt = opt.id === 'swiss';
                    return (
                      <button
                        key={opt.id}
                        type='button'
                        data-testid={`custom-format-${opt.id}`}
                        onClick={() => setFormat(opt.id)}
                        className={`px-2 py-1.5 rounded-md border text-left transition-all cursor-pointer ${
                          active
                            ? isSwissOpt
                              ? 'bg-amber-500/25 border-amber-300 text-white shadow-sm'
                              : 'bg-emerald-600/30 border-emerald-300 text-white shadow-sm'
                            : isSwissOpt
                              ? 'bg-indigo-950/35 border-amber-400/30 text-amber-100/90 hover:border-amber-300/70'
                              : 'bg-black/35 border-white/10 text-slate-300 hover:border-emerald-400/40'
                        }`}
                      >
                        <div className='text-[9.5px] font-black uppercase italic leading-tight'>
                          {opt.label}
                        </div>
                        <div className='text-[8px] font-semibold text-emerald-200/80 leading-tight mt-0.5'>
                          {opt.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Apartado dedicado Formato Suizo (Champions League actual) */}
            {format === 'swiss' && (
              <div
                data-testid='custom-swiss-panel'
                className='bg-gradient-to-br from-[#0b1f33]/90 via-[#081b1f]/90 to-[#06180d]/95 border border-amber-400/40 rounded-lg p-2.5 sm:p-3 space-y-2.5'
              >
                <div className='flex flex-wrap items-start justify-between gap-2'>
                  <div className='min-w-0'>
                    <div className='text-[10.5px] font-black uppercase italic tracking-wide text-amber-200 flex items-center gap-1.5'>
                      <Trophy size={12} className='text-amber-300 shrink-0' />
                      Formato Suizo · Reglas Champions League
                    </div>
                    <p className='text-[9px] font-semibold text-sky-200/85 mt-0.5'>
                      {SWISS_SIZE_PRESETS[swissSize].desc} · Top 1–2 en lados opuestos del cuadro
                    </p>
                  </div>
                  <button
                    type='button'
                    data-testid='custom-swiss-fill-ucl-btn'
                    onClick={handleFillSwissUCL}
                    className='px-2.5 py-1 rounded-md bg-amber-500/25 hover:bg-amber-500/35 border border-amber-300/70 text-[9.5px] font-black uppercase tracking-wider text-amber-100 flex items-center gap-1 cursor-pointer shrink-0'
                  >
                    <Sparkles size={11} />
                    Rellenar Lógica UCL
                  </button>
                </div>

                <div className='grid grid-cols-1 sm:grid-cols-3 gap-2'>
                  {/* Tamaño */}
                  <div className='space-y-1'>
                    <span className='block text-[8.5px] font-black uppercase tracking-wider text-amber-300/90'>
                      Clubes en Fase de Liga
                    </span>
                    <div className='grid grid-cols-3 gap-1'>
                      {SWISS_SIZES.map((sz) => {
                        const preset = SWISS_SIZE_PRESETS[sz];
                        const active = swissSize === sz;
                        return (
                          <button
                            key={sz}
                            type='button'
                            data-testid={`custom-swiss-size-${sz}`}
                            onClick={() => setSwissSize(sz)}
                            className={`px-1.5 py-1 rounded border text-center transition-all cursor-pointer ${
                              active
                                ? 'bg-amber-500/30 border-amber-300 text-amber-100'
                                : 'bg-black/35 border-white/10 text-slate-300 hover:border-amber-400/40'
                            }`}
                          >
                            <div className='text-[10px] font-black tabular-nums leading-tight'>{sz}</div>
                            <div className='text-[7px] font-bold uppercase opacity-80 leading-tight'>
                              {sz === 36 ? 'UCL' : sz === 24 ? 'Comp.' : 'Exprés'}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Jornadas */}
                  <div className='space-y-1'>
                    <span className='block text-[8.5px] font-black uppercase tracking-wider text-sky-300/90'>
                      Jornadas de Liga
                    </span>
                    <div className='grid grid-cols-2 gap-1'>
                      {SWISS_SIZE_PRESETS[swissSize].allowedMatchdays.map((md) => {
                        const active = swissMatchdays === md;
                        return (
                          <button
                            key={md}
                            type='button'
                            data-testid={`custom-swiss-md-${md}`}
                            onClick={() => setSwissMatchdays(md)}
                            className={`px-1.5 py-1.5 rounded border text-center text-[9.5px] font-black uppercase transition-all cursor-pointer ${
                              active
                                ? 'bg-sky-500/30 border-sky-300 text-sky-100'
                                : 'bg-black/35 border-white/10 text-slate-300 hover:border-sky-400/40'
                            }`}
                          >
                            {md} Jorn. ({md / 2}L/{md / 2}V)
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Eliminatorias */}
                  <div className='space-y-1'>
                    <span className='block text-[8.5px] font-black uppercase tracking-wider text-emerald-300/90'>
                      Eliminatorias
                    </span>
                    <div className='grid grid-cols-2 gap-1'>
                      <button
                        type='button'
                        data-testid='custom-swiss-twoleg-true'
                        onClick={() => setSwissTwoLegged(true)}
                        className={`px-1.5 py-1.5 rounded border text-center text-[9.5px] font-black uppercase transition-all cursor-pointer ${
                          swissTwoLegged
                            ? 'bg-emerald-500/30 border-emerald-300 text-emerald-100'
                            : 'bg-black/35 border-white/10 text-slate-300 hover:border-emerald-400/40'
                        }`}
                      >
                        Ida y Vuelta
                      </button>
                      <button
                        type='button'
                        data-testid='custom-swiss-twoleg-false'
                        onClick={() => setSwissTwoLegged(false)}
                        className={`px-1.5 py-1.5 rounded border text-center text-[9.5px] font-black uppercase transition-all cursor-pointer ${
                          !swissTwoLegged
                            ? 'bg-emerald-500/30 border-emerald-300 text-emerald-100'
                            : 'bg-black/35 border-white/10 text-slate-300 hover:border-emerald-400/40'
                        }`}
                      >
                        Partido Único
                      </button>
                    </div>
                  </div>
                </div>

                {/* Toggle evitar mismo país + vista rápida de Bombos */}
                <div className='flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-white/10'>
                  <label className='inline-flex items-center gap-1.5 text-[9.5px] font-bold text-slate-200 cursor-pointer select-none'>
                    <input
                      type='checkbox'
                      checked={swissAvoidSameCountry}
                      onChange={(e) => setSwissAvoidSameCountry(e.target.checked)}
                      className='accent-amber-400 w-3.5 h-3.5 rounded cursor-pointer'
                    />
                    Evitar cruces del mismo país en Fase de Liga
                  </label>

                  {swissPotPreview.pots.length > 0 && (
                    <button
                      type='button'
                      onClick={() => setShowSwissPotsPreview((prev) => !prev)}
                      className='text-[9px] font-black uppercase tracking-wider text-sky-300 hover:text-sky-200 underline cursor-pointer'
                    >
                      {showSwissPotsPreview ? 'Ocultar Bombos' : `Ver Bombos (1–4) · ${activeSelectedClubs.length}`}
                    </button>
                  )}
                </div>

                {showSwissPotsPreview && swissPotPreview.pots.length > 0 && (
                  <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5 pt-1'>
                    {swissPotPreview.pots.map((pot) => (
                      <div
                        key={pot.name}
                        className='rounded border border-white/10 bg-black/35 p-1.5 space-y-1'
                      >
                        <div className={`text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded border inline-block ${POT_BADGE_STYLES[pot.potIndex] || POT_BADGE_STYLES[3]}`}>
                          {pot.name} ({pot.clubs.length})
                        </div>
                        <div className='space-y-0.5 max-h-[110px] overflow-y-auto custom-scrollbar pr-0.5'>
                          {pot.clubs.map((c) => (
                            <div key={c.key} className='flex items-center gap-1 text-[8.5px] text-slate-200 truncate'>
                              <Shield
                                color1={c.color1}
                                color2={c.color2}
                                initial={c.name}
                                size='xs'
                                logoUrl={c.logoUrl || null}
                                crestStyle={c.crestStyle || null}
                              />
                              <span className='truncate font-bold uppercase'>{c.name}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Tamaño eliminatoria + Modo de selección */}
          <div className='grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start'>
            {format === 'knockout' && (
              <div className='md:col-span-4 space-y-1'>
                <span className='block text-[9px] font-black uppercase tracking-wider text-amber-300/90'>
                  Equipos en Eliminatoria
                </span>
                <div className='grid grid-cols-3 gap-1.5'>
                  {KNOCKOUT_SIZES.map((sz) => {
                    const active = knockoutSize === sz;
                    return (
                      <button
                        key={sz}
                        type='button'
                        data-testid={`custom-ko-size-${sz}`}
                        onClick={() => setKnockoutSize(sz)}
                        className={`py-1.5 rounded-md border text-center text-[10.5px] font-black uppercase transition-all cursor-pointer ${
                          active
                            ? 'bg-amber-500/25 border-amber-300 text-amber-200'
                            : 'bg-black/35 border-white/10 text-slate-300 hover:border-amber-400/40'
                        }`}
                      >
                        {sz} Clubes
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className={`${format === 'knockout' ? 'md:col-span-8' : 'md:col-span-12'} space-y-1`}>
              <span className='block text-[9px] font-black uppercase tracking-wider text-emerald-300/90'>
                Modo de Elección de Participantes ({targetCount} clubes)
              </span>
              <div className='grid grid-cols-3 gap-1.5'>
                {SELECTION_MODE_OPTIONS.map((m) => {
                  const active = selectionMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type='button'
                      data-testid={`custom-selection-${m.id}`}
                      onClick={() => setSelectionMode(m.id)}
                      className={`px-2.5 py-1.5 rounded-md border text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-sky-600/25 border-sky-300 text-white'
                          : 'bg-black/35 border-white/10 text-slate-300 hover:border-sky-400/40'
                      }`}
                    >
                      <div className='text-[10px] font-black uppercase italic leading-tight'>
                        {m.label}
                      </div>
                      <div className='text-[8.5px] font-semibold text-slate-300 leading-tight mt-0.5'>
                        {m.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Ligas para autorrelleno / mixto */}
          {selectionMode !== 'manual' && (
            <div className='bg-black/30 border border-emerald-400/20 rounded-lg p-2.5 space-y-1.5'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <span className='text-[9px] font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1'>
                  <Sparkles size={11} />
                  Ligas permitidas para autorrelleno{' '}
                  <span className='text-slate-400 font-semibold normal-case'>
                    ({autofillSources.length === 0 ? 'Todas + Banco' : `${autofillSources.length} seleccionadas`})
                  </span>
                </span>
                <div className='flex items-center gap-1.5'>
                  {autofillSources.length > 0 && (
                    <button
                      type='button'
                      onClick={() => setAutofillSources([])}
                      className='text-[9px] font-bold text-slate-300 hover:text-white underline cursor-pointer'
                    >
                      Usar todas
                    </button>
                  )}
                  {selectionMode === 'autofill' ? (
                    <button
                      type='button'
                      data-testid='custom-reroll-btn'
                      onClick={rerollAutofill}
                      className='px-2 py-1 rounded bg-emerald-600/30 hover:bg-emerald-600/45 border border-emerald-400/45 text-[9.5px] font-black uppercase tracking-wider text-emerald-200 flex items-center gap-1 cursor-pointer'
                    >
                      <Shuffle size={11} />
                      Re-sortear
                    </button>
                  ) : (
                    missingForMixed > 0 && (
                      <button
                        type='button'
                        data-testid='custom-complete-mixed-btn'
                        onClick={handleCompleteMixedNow}
                        className='px-2 py-1 rounded bg-sky-600/30 hover:bg-sky-600/45 border border-sky-400/45 text-[9.5px] font-black uppercase tracking-wider text-sky-200 flex items-center gap-1 cursor-pointer'
                      >
                        <Shuffle size={11} />
                        Completar {missingForMixed} restantes
                      </button>
                    )
                  )}
                </div>
              </div>
              <div className='flex flex-wrap gap-1'>
                {CUSTOM_LEAGUE_SOURCES.filter((s) => s.id !== 'BANK' || bankCount > 0).map((src) => {
                  const active = autofillSources.includes(src.id);
                  return (
                    <button
                      key={src.id}
                      type='button'
                      onClick={() => toggleAutofillSource(src.id)}
                      className={`px-2 py-0.5 rounded text-[9px] font-bold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-500/30 border-emerald-300 text-white'
                          : 'bg-black/35 border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {src.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Panel dividido: Seleccionados vs Catálogo de Clubes */}
          <div className='grid grid-cols-1 md:grid-cols-12 gap-2.5'>
            {/* Participantes elegidos */}
            <div className='md:col-span-5 bg-black/35 border border-emerald-400/25 rounded-lg p-2.5 flex flex-col max-h-[300px]'>
              <div className='flex items-center justify-between gap-2 pb-1.5 border-b border-white/10 shrink-0'>
                <span className='text-[9.5px] font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1'>
                  <Users size={12} />
                  Participantes ({activeSelectedClubs.length}/{targetCount})
                </span>
                {selectionMode !== 'autofill' && activeSelectedClubs.length > 0 && (
                  <button
                    type='button'
                    onClick={() => {
                      setManualKeys([]);
                      setUserTeamKey(null);
                    }}
                    className='text-[9px] font-bold text-rose-300 hover:text-rose-200 flex items-center gap-0.5 cursor-pointer'
                  >
                    <Trash2 size={10} />
                    Limpiar
                  </button>
                )}
              </div>

              <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar mt-1.5 space-y-1 pr-0.5'>
                {activeSelectedClubs.length === 0 ? (
                  <p className='text-[10px] text-slate-400 text-center py-6 px-2'>
                    {selectionMode === 'mixed'
                      ? `Selecciona manualmente los clubes que quieras a la derecha o inicia directo para rellenar los ${targetCount} al azar.`
                      : `Selecciona ${targetCount} clubes desde el catálogo de ligas y banco.`}
                  </p>
                ) : (
                  activeSelectedClubs.map((club, idx) => {
                    const isUser = userTeamKey === club.key;
                    return (
                      <div
                        key={club.key}
                        className={`flex items-center justify-between gap-1.5 px-2 py-1 rounded border ${
                          isUser
                            ? 'bg-sky-900/35 border-sky-400/50'
                            : 'bg-[#081d11]/85 border-white/10'
                        }`}
                      >
                        <div className='flex items-center gap-1.5 min-w-0'>
                          <span className='text-[9px] font-black text-slate-400 w-4 text-right tabular-nums shrink-0'>
                            {idx + 1}
                          </span>
                          <Shield
                            color1={club.color1}
                            color2={club.color2}
                            initial={club.name}
                            size='xs'
                            logoUrl={club.logoUrl || null}
                            crestStyle={club.crestStyle || null}
                          />
                          <div className='min-w-0'>
                            <div className='flex items-center gap-1'>
                              <p className='text-[10px] font-black uppercase italic text-white break-words leading-tight'>
                                {club.name}
                              </p>
                              {format === 'swiss' && swissPotPreview.potByKey.has(club.key) && (
                                <span className={`px-1 py-[1px] rounded border text-[7.5px] font-black uppercase shrink-0 ${POT_BADGE_STYLES[swissPotPreview.potByKey.get(club.key)!] || POT_BADGE_STYLES[3]}`}>
                                  B{swissPotPreview.potByKey.get(club.key)! + 1}
                                </span>
                              )}
                            </div>
                            <p className='text-[8.5px] font-semibold text-[#89938d] break-words leading-tight'>
                              {club.sourceLabel}
                            </p>
                          </div>
                        </div>
                        <div className='flex items-center gap-1 shrink-0'>
                          <button
                            type='button'
                            onClick={() => setUserTeamKey(isUser ? null : club.key)}
                            title={isUser ? 'Quitar como Tu Club' : 'Marcar como Tu Club'}
                            className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase border cursor-pointer flex items-center gap-0.5 ${
                              isUser
                                ? 'bg-sky-500/30 border-sky-300 text-sky-200'
                                : 'bg-black/35 border-white/10 text-slate-400 hover:text-amber-300'
                            }`}
                          >
                            <Star size={9} fill={isUser ? 'currentColor' : 'none'} />
                            {isUser ? 'TÚ' : ''}
                          </button>
                          {selectionMode !== 'autofill' && (
                            <button
                              type='button'
                              onClick={() => toggleClub(club.key)}
                              aria-label={`Quitar ${club.name}`}
                              className='p-0.5 rounded text-slate-400 hover:text-rose-300 cursor-pointer'
                            >
                              <X size={11} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Catálogo de Ligas + Banco */}
            <div className='md:col-span-7 bg-black/35 border border-emerald-400/25 rounded-lg p-2.5 flex flex-col max-h-[300px]'>
              <div className='space-y-1.5 pb-1.5 border-b border-white/10 shrink-0'>
                <div className='flex items-center gap-1.5'>
                  <div className='relative flex-1 min-w-0'>
                    <Search size={12} className='absolute left-2 top-1/2 -translate-y-1/2 text-slate-400' />
                    <input
                      type='text'
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder='Buscar club de cualquier liga o banco...'
                      className='w-full pl-6 pr-2 py-1 rounded bg-black/45 border border-white/15 focus:border-emerald-400 outline-none text-[10.5px] font-semibold text-white placeholder:text-slate-500'
                    />
                  </div>
                  <GameSelectButton
                    value={String(divFilter)}
                    onChange={(val) => setDivFilter(val === 'ALL' ? 'ALL' : (Number(val) as 1 | 2 | 3))}
                    modalTitle='Filtrar División'
                    modalSubtitle='Elige qué categoría mostrar en el catálogo'
                    ariaLabel='Filtrar división'
                    accent='emerald'
                    searchable={false}
                    className='!w-auto max-w-[148px] shrink-0 !py-1 !px-2 !rounded'
                    options={[
                      { value: 'ALL', label: 'Todas Div.', badge: 'TODAS', subtitle: 'Clubes de 1ª, 2ª, 3ª División y Banco' },
                      { value: '1', label: '1ª Div', badge: '1ª', subtitle: 'Solo clubes de Primera División' },
                      { value: '2', label: '2ª Div', badge: '2ª', subtitle: 'Solo clubes de Segunda División' },
                      { value: '3', label: '3ª Div', badge: '3ª', subtitle: 'Solo clubes de Tercera División' }
                    ]}
                  />
                </div>

                <div className='flex flex-wrap gap-1'>
                  <button
                    type='button'
                    onClick={() => setSourceFilter('ALL')}
                    className={`px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase border cursor-pointer ${
                      sourceFilter === 'ALL'
                        ? 'bg-emerald-500/30 border-emerald-300 text-white'
                        : 'bg-black/35 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    Todas ({catalog.length})
                  </button>
                  {CUSTOM_LEAGUE_SOURCES.map((src) => {
                    if (src.id === 'BANK' && bankCount === 0) return null;
                    const active = sourceFilter === src.id;
                    return (
                      <button
                        key={src.id}
                        type='button'
                        onClick={() => setSourceFilter(src.id)}
                        className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold border cursor-pointer ${
                          active
                            ? 'bg-emerald-500/30 border-emerald-300 text-white'
                            : 'bg-black/35 border-white/10 text-slate-400 hover:text-white'
                        }`}
                      >
                        {src.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                ref={catalogScrollRef}
                onScroll={handleCatalogScroll}
                className='flex-1 min-h-0 overflow-y-auto custom-scrollbar mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-1 pr-0.5'
              >
                {visibleCatalog.map((club) => {
                  const isSelected = selectedSet.has(club.key);
                  const disabled =
                    selectionMode === 'autofill' || (!isSelected && activeSelectedClubs.length >= targetCount);
                  return (
                    <CatalogClubCard
                      key={club.key}
                      club={club}
                      isSelected={isSelected}
                      disabled={disabled}
                      onToggle={toggleClub}
                    />
                  );
                })}
                {filteredCatalog.length > visibleCatalogLimit && (
                  <button
                    type='button'
                    onClick={() =>
                      setVisibleCatalogLimit((prev) => Math.min(filteredCatalog.length, prev + CATALOG_BATCH_SIZE))
                    }
                    className='col-span-full py-2 px-3 rounded border border-emerald-400/35 bg-emerald-950/50 hover:bg-emerald-900/60 text-[10px] font-black uppercase tracking-wider text-emerald-200 cursor-pointer'
                  >
                    Mostrar más clubes ({filteredCatalog.length - visibleCatalogLimit} restantes)
                  </button>
                )}
                {filteredCatalog.length === 0 && (
                  <div className='col-span-full py-6 text-center text-[10px] text-slate-400'>
                    No se encontraron clubes con ese filtro.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className='shrink-0 px-3.5 sm:px-4 py-2.5 shortland:py-2 bg-[#041109] border-t border-emerald-400/20 flex flex-wrap items-center justify-between gap-2'>
          <div className='text-[9.5px] font-bold text-slate-300'>
            {selectionMode === 'manual' && activeSelectedClubs.length < targetCount ? (
              <span className='text-amber-300'>
                Faltan {targetCount - activeSelectedClubs.length} clubes por elegir manualmente.
              </span>
            ) : selectionMode === 'mixed' && missingForMixed > 0 ? (
              <span className='text-sky-300'>
                {manualKeys.length} elegidos + {missingForMixed} autorrelleno al iniciar.
              </span>
            ) : (
              <span className='text-emerald-300'>
                Listo: {targetCount} clubes configurados (
                {format === 'swiss'
                  ? `Formato Suizo · ${swissMatchdays} jorn.`
                  : format === 'groups8'
                    ? '2 Grupos de 4'
                    : format === 'knockout'
                      ? 'Eliminatoria'
                      : 'Liga'}
                ).
              </span>
            )}
          </div>

          <div className='flex items-center gap-2 ml-auto'>
            <button
              type='button'
              data-sfx='back'
              onClick={onClose}
              className='px-3 py-1.5 rounded-md bg-white/5 hover:bg-white/10 border border-white/15 text-[10px] font-black uppercase tracking-wider text-slate-200 cursor-pointer'
            >
              Cancelar
            </button>
            <button
              type='button'
              data-testid='custom-start-btn'
              data-sfx='action'
              disabled={!canStart}
              onClick={handleConfirm}
              className={`px-3.5 py-1.5 rounded-md border text-[10.5px] font-black italic uppercase tracking-wider flex items-center gap-1.5 transition-all ${
                canStart
                  ? 'bg-gradient-to-b from-[#23612e] to-[#123719] hover:from-[#2b7538] hover:to-[#174520] border-[#69c278] text-white shadow cursor-pointer'
                  : 'bg-slate-800/70 border-white/10 text-slate-500 cursor-not-allowed'
              }`}
            >
              Iniciar Torneo
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
