import { PRESETS, PRESETS_2, PRESETS_3, type TeamPreset } from './presets';
import { ALL_WORLD_CUP_TEAMS } from './worldCup';
import { normalizeCountryName } from './countries';
import { getTeamCode } from './teamCodes';
import { type ClubBankState } from './clubBank';
import { getTeamOverrideKey, type CustomTeamOverridesMap } from './saveSlots';
import { buildStandingsSnapshot, isLeagueFinished } from './leagueEngine';
import {
  generateSwissSchedule,
  normalizeSwissRules,
  type SwissMatchdays,
  type SwissSize
} from './swissEngine';

export type CustomTournamentFormat = 'league10' | 'league20' | 'knockout' | 'groups8' | 'swiss';
export type CustomKnockoutSize = 4 | 8 | 16;
export type CustomSelectionMode = 'manual' | 'autofill' | 'mixed';
export type CustomLeagueSourceId = 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'L7' | 'L8' | 'L9' | 'L10' | 'BANK';

export interface CustomClubOption {
  key: string;
  sourceId: CustomLeagueSourceId;
  sourceLabel: string;
  leagueCode: string;
  div: 1 | 2 | 3;
  name: string;
  code: string;
  att: number;
  opp: number;
  def: number;
  color1: string;
  color2: string;
  logoUrl?: string | null;
  crestStyle?: any;
  isCustom?: boolean;
}

export interface CustomTournamentConfig {
  name: string;
  format: CustomTournamentFormat;
  knockoutSize?: CustomKnockoutSize;
  swissSize?: SwissSize;
  swissMatchdays?: SwissMatchdays;
  swissTwoLegged?: boolean;
  swissAvoidSameCountry?: boolean;
  selectionMode: CustomSelectionMode;
  selectedClubs: CustomClubOption[];
  allowedSources?: CustomLeagueSourceId[];
  userTeamKey?: string | null;
}

export const CUSTOM_LEAGUE_SOURCES: Array<{
  id: CustomLeagueSourceId;
  presetKey?: string;
  label: string;
  shortLabel: string;
}> = [
  { id: 'L1', presetKey: 'ES', label: 'Liga Española', shortLabel: 'España' },
  { id: 'L2', presetKey: 'IT', label: 'Liga Italiana', shortLabel: 'Italia' },
  { id: 'L3', presetKey: 'EN', label: 'Liga Inglesa', shortLabel: 'Inglaterra' },
  { id: 'L4', presetKey: 'DE', label: 'Liga Alemana', shortLabel: 'Alemania' },
  { id: 'L5', presetKey: 'NL', label: 'Liga Holandesa', shortLabel: 'Holanda' },
  { id: 'L6', presetKey: 'FR', label: 'Liga Francesa', shortLabel: 'Francia' },
  { id: 'L7', presetKey: 'MI', label: 'Miscelánea A', shortLabel: 'Misc. A' },
  { id: 'L8', presetKey: 'MB', label: 'Miscelánea B', shortLabel: 'Misc. B' },
  { id: 'L9', presetKey: 'MC', label: 'Miscelánea C', shortLabel: 'Misc. C' },
  { id: 'L10', presetKey: 'MD', label: 'Miscelánea D', shortLabel: 'Misc. D' },
  { id: 'BANK', label: 'Banco de Equipos', shortLabel: 'Banco' }
];

const EXTRA_NATIONAL_TEAM_NAMES = [
  'argentina', 'brasil', 'brazil', 'uruguay', 'colombia', 'chile', 'ecuador', 'peru',
  'paraguay', 'bolivia', 'venezuela', 'guyana', 'surinam', 'suriname',
  'mexico', 'estados unidos', 'usa', 'eeuu', 'united states', 'canada', 'costa rica',
  'panama', 'honduras', 'el salvador', 'guatemala', 'jamaica', 'cuba', 'haiti',
  'republica dominicana', 'dominican republic', 'trinidad y tobago', 'trinidad and tobago',
  'curazao', 'curacao', 'nicaragua', 'belice', 'belize', 'puerto rico',
  'espana', 'spain', 'francia', 'france', 'alemania', 'germany', 'inglaterra', 'england',
  'italia', 'italy', 'portugal', 'paises bajos', 'netherlands', 'holanda', 'holland',
  'belgica', 'belgium', 'croacia', 'croatia', 'suiza', 'switzerland', 'dinamarca', 'denmark',
  'suecia', 'sweden', 'noruega', 'norway', 'polonia', 'poland', 'serbia', 'austria',
  'turquia', 'turkey', 'grecia', 'greece', 'ucrania', 'ukraine', 'republica checa',
  'czech republic', 'chequia', 'czechia', 'escocia', 'scotland', 'gales', 'wales',
  'irlanda', 'ireland', 'irlanda del norte', 'northern ireland', 'hungria', 'hungary',
  'rumania', 'romania', 'bulgaria', 'finlandia', 'finland', 'eslovaquia', 'slovakia',
  'eslovenia', 'slovenia', 'islandia', 'iceland', 'bosnia', 'bosnia y herzegovina',
  'bosnia and herzegovina', 'albania', 'macedonia del norte', 'north macedonia',
  'montenegro', 'georgia', 'armenia', 'azerbaiyan', 'azerbaijan', 'chipre', 'cyprus',
  'israel', 'kazajistan', 'kazakhstan', 'rusia', 'russia', 'bielorrusia', 'belarus',
  'luxemburgo', 'luxembourg', 'letonia', 'latvia', 'lituania', 'lithuania', 'estonia',
  'kosovo', 'malta', 'moldavia', 'moldova', 'andorra', 'san marino', 'gibraltar',
  'marruecos', 'morocco', 'senegal', 'nigeria', 'camerun', 'cameroon', 'ghana',
  'egipto', 'egypt', 'costa de marfil', 'ivory coast', 'cote d ivoire', 'tunez', 'tunisia',
  'argelia', 'algeria', 'sudafrica', 'south africa', 'mali', 'burkina faso', 'rd congo',
  'dr congo', 'congo', 'guinea', 'guinea ecuatorial', 'equatorial guinea', 'gabon',
  'angola', 'zambia', 'cabo verde', 'cape verde', 'uganda', 'kenia', 'kenya',
  'mozambique', 'madagascar', 'tanzania', 'benin', 'togo', 'mauritania', 'etiopia',
  'ethiopia', 'libia', 'libya', 'sudan', 'zimbabue', 'zimbabwe', 'namibia',
  'japon', 'japan', 'corea del sur', 'south korea', 'korea', 'arabia saudita',
  'saudi arabia', 'arabia saudi', 'iran', 'qatar', 'catar', 'emiratos arabes unidos',
  'emiratos arabes', 'uae', 'irak', 'iraq', 'australia', 'china', 'uzbekistan',
  'jordania', 'jordan', 'oman', 'barein', 'bahrein', 'bahrain', 'siria', 'syria',
  'kuwait', 'palestina', 'palestine', 'libano', 'lebanon', 'vietnam', 'tailandia',
  'thailand', 'indonesia', 'malasia', 'malaysia', 'india', 'corea del norte', 'north korea',
  'nueva zelanda', 'new zealand', 'fiyi', 'fiji', 'tahiti'
];

const NATIONAL_TEAM_EXACT_KEYS = new Set<string>([
  ...ALL_WORLD_CUP_TEAMS.map((t) => normalizeCountryName(t.name)),
  ...EXTRA_NATIONAL_TEAM_NAMES.map((n) => normalizeCountryName(n))
]);

export function normalizeCustomClubKey(name: string): string {
  return normalizeCountryName(name || '');
}

/**
 * Excluye estrictamente selecciones nacionales (flags, ligas WC y coincidencias exactas de país)
 * sin producir falsos positivos en clubes reales como "Austria Viena" o "Sporting CP".
 */
export function isNationalTeamCandidate(team: any): boolean {
  if (!team || typeof team !== 'object') return false;
  if (team.isFlag === true) return true;
  const league = String(team.league || '').trim().toUpperCase();
  const targetLeague = String(team.targetLeague || '').trim().toUpperCase();
  const country = String(team.country || '').trim().toUpperCase();
  if (league === 'WC' || targetLeague === 'WC' || country === 'WC') return true;
  const norm = normalizeCountryName(String(team.name || ''));
  if (!norm) return false;
  if (norm.startsWith('seleccion ') || norm.startsWith('seleccion de ')) return true;
  return NATIONAL_TEAM_EXACT_KEYS.has(norm);
}

export function getCustomTargetTeamCount(
  format: CustomTournamentFormat,
  knockoutSize: CustomKnockoutSize = 8,
  swissSize: SwissSize = 36
): number {
  if (format === 'league10') return 10;
  if (format === 'league20') return 20;
  if (format === 'groups8') return 8;
  if (format === 'swiss') return swissSize === 16 || swissSize === 24 || swissSize === 36 ? swissSize : 36;
  return knockoutSize === 4 || knockoutSize === 16 ? knockoutSize : 8;
}

export function getDefaultCustomTournamentName(
  format: CustomTournamentFormat,
  knockoutSize: CustomKnockoutSize = 8,
  swissSize: SwissSize = 36
): string {
  switch (format) {
    case 'league10':
      return 'Liga Personalizada (10)';
    case 'league20':
      return 'Liga Personalizada (20)';
    case 'groups8':
      return 'Copa de Grupos (8)';
    case 'swiss':
      return `Champions Suizo (${swissSize})`;
    case 'knockout':
      return `Copa Eliminatoria (${knockoutSize})`;
    default:
      return 'Torneo Personalizado';
  }
}

export function formatCustomTournamentSubtitle(comp: any): string {
  if (!comp) return 'Torneo Personalizado';
  switch (comp.customFormat) {
    case 'league10':
      return 'Liga · 10 Clubes';
    case 'league20':
      return 'Liga · 20 Clubes';
    case 'groups8':
      return 'Grupos (2×4) · 8 Clubes';
    case 'swiss':
      return `Formato Suizo · ${(comp.teams || []).length || comp.swissRules?.size || 36} Clubes`;
    case 'knockout':
      return `Eliminatoria · ${(comp.teams || []).length || 8} Clubes`;
    default:
      return comp.type === 'league' ? 'Liga Personalizada' : 'Copa Personalizada';
  }
}

function clampAttr(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function buildCustomClubCatalog(params: {
  clubBank?: ClubBankState | null;
  teamOverrides?: CustomTeamOverridesMap | null;
} = {}): CustomClubOption[] {
  const { clubBank, teamOverrides } = params;
  const catalog: CustomClubOption[] = [];
  const seenKeys = new Set<string>();

  const divisions: Array<{ div: 1 | 2 | 3; presets: Record<string, TeamPreset[]> }> = [
    { div: 1, presets: PRESETS },
    { div: 2, presets: PRESETS_2 },
    { div: 3, presets: PRESETS_3 }
  ];

  CUSTOM_LEAGUE_SOURCES.forEach((source) => {
    if (!source.presetKey) return;
    divisions.forEach(({ div, presets }) => {
      const list = presets[source.presetKey!] || [];
      list.forEach((preset) => {
        if (!preset?.name || isNationalTeamCandidate(preset)) return;
        const key = normalizeCustomClubKey(preset.name);
        if (!key || seenKeys.has(key)) return;
        seenKeys.add(key);

        const ovKey = getTeamOverrideKey(source.id, div, preset.name);
        const ov = teamOverrides?.[ovKey];
        catalog.push({
          key,
          sourceId: source.id,
          sourceLabel: `${source.label} · ${div}ª`,
          leagueCode: preset.league || source.presetKey!,
          div,
          name: preset.name,
          code: preset.code || getTeamCode(preset.name),
          att: clampAttr(ov?.att ?? preset.att, 1, 5, preset.att),
          opp: clampAttr(ov?.opp ?? preset.opp, 1, 5, preset.opp),
          def: clampAttr(ov?.def ?? preset.def, 1, 4, preset.def),
          color1: ov?.color1 || preset.color1 || '#0c321c',
          color2: ov?.color2 || preset.color2 || '#ffffff',
          isCustom: false
        });
      });
    });
  });

  // Banco de Equipos (excluyendo cualquier selección nacional que pudiera haberse guardado manualmente)
  const bankClubs = Array.isArray(clubBank?.clubs) ? clubBank!.clubs : [];
  bankClubs.forEach((entry) => {
    if (!entry || entry.enabled === false) return;
    if (isNationalTeamCandidate(entry)) return;
    const key = normalizeCustomClubKey(entry.name);
    if (!key || seenKeys.has(key)) return;
    seenKeys.add(key);

    catalog.push({
      key,
      sourceId: 'BANK',
      sourceLabel: 'Banco de Equipos',
      leagueCode: entry.targetLeague && entry.targetLeague !== 'ANY' ? entry.targetLeague : 'BK',
      div: 1,
      name: entry.name,
      code: entry.code || getTeamCode(entry.name),
      att: clampAttr(entry.att, 1, 5, 3),
      opp: clampAttr(entry.opp, 1, 5, 3),
      def: clampAttr(entry.def, 1, 4, 2),
      color1: entry.color1 || '#0c321c',
      color2: entry.color2 || '#ffffff',
      logoUrl: entry.logoUrl || null,
      crestStyle: entry.crestStyle || null,
      isCustom: true
    });
  });

  return catalog;
}

export function resolveCustomTournamentParticipants(params: {
  catalog: CustomClubOption[];
  targetCount: number;
  selectionMode: CustomSelectionMode;
  manualKeys?: string[];
  allowedSources?: CustomLeagueSourceId[];
  randomize?: boolean;
}): CustomClubOption[] {
  const {
    catalog,
    targetCount,
    selectionMode,
    manualKeys = [],
    allowedSources,
    randomize = true
  } = params;

  const byKey = new Map<string, CustomClubOption>();
  catalog.forEach((club) => {
    if (!isNationalTeamCandidate(club) && !byKey.has(club.key)) {
      byKey.set(club.key, club);
    }
  });

  const selected: CustomClubOption[] = [];
  const usedKeys = new Set<string>();

  if (selectionMode !== 'autofill') {
    manualKeys.forEach((rawKey) => {
      if (selected.length >= targetCount) return;
      const key = normalizeCustomClubKey(rawKey);
      const match = byKey.get(key);
      if (match && !usedKeys.has(match.key)) {
        usedKeys.add(match.key);
        selected.push(match);
      }
    });
  }

  if (selectionMode === 'manual') {
    return selected.slice(0, targetCount);
  }

  const remainingNeeded = targetCount - selected.length;
  if (remainingNeeded <= 0) return selected.slice(0, targetCount);

  const allowedSet =
    Array.isArray(allowedSources) && allowedSources.length > 0 ? new Set(allowedSources) : null;

  let pool = catalog.filter(
    (club) =>
      !usedKeys.has(club.key) &&
      !isNationalTeamCandidate(club) &&
      (!allowedSet || allowedSet.has(club.sourceId))
  );

  // Si la selección filtrada de ligas no alcanza para cubrir el cupo pedido, completar con todo el catálogo de clubes
  if (pool.length < remainingNeeded && allowedSet) {
    const fallbackPool = catalog.filter(
      (club) => !usedKeys.has(club.key) && !isNationalTeamCandidate(club) && !allowedSet.has(club.sourceId)
    );
    pool = [...pool, ...fallbackPool];
  }

  const orderedPool = randomize ? [...pool].sort(() => Math.random() - 0.5) : [...pool];
  for (const club of orderedPool) {
    if (selected.length >= targetCount) break;
    if (usedKeys.has(club.key)) continue;
    usedKeys.add(club.key);
    selected.push(club);
  }

  return selected;
}

const makeEmptyTie = (id: string, hId: number | null = null, aId: number | null = null) => ({
  id,
  hId,
  aId,
  sh: null,
  sa: null,
  penH: null,
  penA: null,
  sh2: null,
  sa2: null
});

const toCompTeam = (club: CustomClubOption, id: number) => ({
  id,
  name: club.name,
  code: club.code || getTeamCode(club.name),
  att: club.att,
  opp: club.opp,
  def: club.def,
  color1: club.color1,
  color2: club.color2,
  league: club.leagueCode,
  sourceId: club.sourceId,
  isCustom: Boolean(club.isCustom),
  isFlag: false,
  ...(club.logoUrl ? { logoUrl: club.logoUrl } : {}),
  ...(club.crestStyle ? { crestStyle: club.crestStyle } : {}),
  p: 0,
  w: 0,
  d: 0,
  l: 0,
  gf: 0,
  ga: 0,
  pts: 0
});

export function buildCustomCompetitionState(
  config: CustomTournamentConfig,
  options: { randomize?: boolean } = {}
): Record<string, any> {
  const randomize = options.randomize !== false;
  const format = config.format;
  const swissSize = config.swissSize || 36;
  const targetCount = getCustomTargetTeamCount(format, config.knockoutSize || 8, swissSize);
  const cleanClubs = (config.selectedClubs || []).filter((c) => !isNationalTeamCandidate(c)).slice(0, targetCount);
  const teams = cleanClubs.map((club, idx) => toCompTeam(club, idx + 1));

  const userTeamKeyNorm = config.userTeamKey ? normalizeCustomClubKey(config.userTeamKey) : '';
  const matchedUserTeam = userTeamKeyNorm
    ? teams.find((t) => normalizeCustomClubKey(t.name) === userTeamKeyNorm)
    : null;
  const userTeamId = matchedUserTeam?.id ?? null;

  const cleanName =
    (config.name || '').trim() ||
    getDefaultCustomTournamentName(format, (teams.length as CustomKnockoutSize) || 8, swissSize);

  if (format === 'league10' || format === 'league20') {
    return {
      id: 'CUSTOM',
      type: 'league',
      isCustomTournament: true,
      customFormat: format,
      name: cleanName,
      season: 1,
      matchday: 0,
      teams,
      history: [],
      championsHistory: [],
      showWinner: false,
      userTeamId
    };
  }

  if (format === 'swiss') {
    const swissRules = normalizeSwissRules({
      size: (teams.length === 16 || teams.length === 24 || teams.length === 36
        ? teams.length
        : swissSize) as SwissSize,
      matchdays: config.swissMatchdays,
      twoLegged: config.swissTwoLegged,
      avoidSameCountry: config.swissAvoidSameCountry
    });
    const { pots, schedule, sameCountryClashes } = generateSwissSchedule(teams, swissRules, { randomize });
    return {
      id: 'CUSTOM',
      type: 'cup',
      isCustomTournament: true,
      customFormat: 'swiss',
      name: cleanName,
      season: 1,
      matchday: 0,
      phase: 'swiss',
      groupMatchdays: swissRules.matchdays,
      swissRules,
      swissPots: pots,
      swissSchedule: schedule,
      swissCountryClashes: sameCountryClashes,
      teams,
      groups: [],
      bracket: null,
      history: [],
      championsHistory: [],
      showWinner: false,
      userTeamId
    };
  }

  if (format === 'groups8') {
    const ordered = randomize ? [...teams].sort(() => Math.random() - 0.5) : [...teams];
    return {
      id: 'CUSTOM',
      type: 'cup',
      isCustomTournament: true,
      customFormat: 'groups8',
      name: cleanName,
      season: 1,
      matchday: 0,
      phase: 'groups',
      groupMatchdays: 3,
      teams,
      groups: [
        { name: 'Grupo A', teamIds: ordered.slice(0, 4).map((t) => t.id) },
        { name: 'Grupo B', teamIds: ordered.slice(4, 8).map((t) => t.id) }
      ],
      bracket: null,
      history: [],
      championsHistory: [],
      showWinner: false,
      userTeamId
    };
  }

  // Eliminatoria Directa (4, 8 o 16 clubes)
  const ordered = randomize ? [...teams].sort(() => Math.random() - 0.5) : [...teams];
  const n = ordered.length;
  const bracket: Record<string, any> = {
    Octavos: null,
    Cuartos: null,
    Semis: null,
    TercerPuesto: null,
    Final: [makeEmptyTie('F1')]
  };

  let initialPhase: 'Octavos' | 'Cuartos' | 'Semis' = 'Cuartos';
  if (n >= 16) {
    initialPhase = 'Octavos';
    bracket.Octavos = Array.from({ length: 8 }, (_, i) =>
      makeEmptyTie(`O${i + 1}`, ordered[i * 2]?.id ?? null, ordered[i * 2 + 1]?.id ?? null)
    );
    bracket.Cuartos = Array.from({ length: 4 }, (_, i) => makeEmptyTie(`Q${i + 1}`));
    bracket.Semis = Array.from({ length: 2 }, (_, i) => makeEmptyTie(`S${i + 1}`));
  } else if (n >= 8) {
    initialPhase = 'Cuartos';
    bracket.Cuartos = Array.from({ length: 4 }, (_, i) =>
      makeEmptyTie(`Q${i + 1}`, ordered[i * 2]?.id ?? null, ordered[i * 2 + 1]?.id ?? null)
    );
    bracket.Semis = Array.from({ length: 2 }, (_, i) => makeEmptyTie(`S${i + 1}`));
  } else {
    initialPhase = 'Semis';
    bracket.Semis = Array.from({ length: 2 }, (_, i) =>
      makeEmptyTie(`S${i + 1}`, ordered[i * 2]?.id ?? null, ordered[i * 2 + 1]?.id ?? null)
    );
  }

  return {
    id: 'CUSTOM',
    type: 'cup',
    isCustomTournament: true,
    customFormat: 'knockout',
    name: cleanName,
    season: 1,
    matchday: 0,
    phase: initialPhase,
    teams,
    groups: [],
    bracket,
    history: [],
    championsHistory: [],
    showWinner: false,
    userTeamId
  };
}

export function isCustomTournamentCompleted(comp: any): boolean {
  if (!comp || typeof comp !== 'object') return false;
  if (comp.showWinner === true || comp.phase === 'Terminado') return true;
  if (comp.type === 'league') {
    return isLeagueFinished(comp);
  }
  const finalRaw = comp.bracket?.Final;
  const finalMatch = Array.isArray(finalRaw) ? finalRaw[0] : finalRaw;
  return Boolean(
    finalMatch &&
    finalMatch.sh !== null &&
    finalMatch.sh !== undefined &&
    finalMatch.sa !== null &&
    finalMatch.sa !== undefined
  );
}

export function resolveCustomTournamentResetPlan(
  prevComp: any
): { currentSeason: number; nextSeason: number; isCompleted: boolean } {
  const prevHist = Array.isArray(prevComp?.championsHistory) ? prevComp.championsHistory : [];
  const currentSeason = Math.max(1, Number(prevComp?.season) || 1);
  const maxHistorySeason = prevHist.reduce(
    (max: number, r: any) => Math.max(max, Number(r?.season) || 0),
    0
  );
  const hasCurrentSeasonRecorded = prevHist.some(
    (r: any) => Number(r?.season) === currentSeason
  );
  const isCompleted = Boolean(isCustomTournamentCompleted(prevComp) || hasCurrentSeasonRecorded);
  const nextSeason = isCompleted ? Math.max(currentSeason, maxHistorySeason) + 1 : currentSeason;
  return { currentSeason, nextSeason, isCompleted };
}

export function resetCustomCompetitionPreservingTeams(
  prevComp: any,
  nextSeason: number,
  options: { randomize?: boolean } = {}
): Record<string, any> {
  const randomize = options.randomize !== false;
  const resetTeams = (prevComp?.teams || []).map((t: any) => ({
    ...t,
    p: 0,
    w: 0,
    d: 0,
    l: 0,
    gf: 0,
    ga: 0,
    pts: 0
  }));

  const format: CustomTournamentFormat =
    prevComp?.customFormat ||
    (prevComp?.type === 'league'
      ? (resetTeams.length <= 10 ? 'league10' : 'league20')
      : prevComp?.phase === 'swiss' || Array.isArray(prevComp?.swissSchedule)
        ? 'swiss'
        : Array.isArray(prevComp?.groups) && prevComp.groups.length === 2
          ? 'groups8'
          : 'knockout');

  const shouldSavePrevStandings = prevComp?.type === 'league' && isLeagueFinished(prevComp);

  const baseCommon = {
    ...prevComp,
    id: 'CUSTOM',
    isCustomTournament: true,
    customFormat: format,
    season: nextSeason,
    matchday: 0,
    teams: resetTeams,
    history: [],
    showWinner: false,
    championsHistory: Array.isArray(prevComp?.championsHistory) ? prevComp.championsHistory : [],
    ...(shouldSavePrevStandings ? { previousStandings: buildStandingsSnapshot(prevComp.teams) } : {})
  };

  if (format === 'league10' || format === 'league20') {
    return {
      ...baseCommon,
      type: 'league'
    };
  }

  if (format === 'swiss') {
    const swissRules = normalizeSwissRules({
      ...(prevComp?.swissRules || {}),
      size: (resetTeams.length === 16 || resetTeams.length === 24 || resetTeams.length === 36
        ? resetTeams.length
        : prevComp?.swissRules?.size || 36) as SwissSize
    });
    const { pots, schedule, sameCountryClashes } = generateSwissSchedule(resetTeams, swissRules, { randomize });
    return {
      ...baseCommon,
      type: 'cup',
      phase: 'swiss',
      groupMatchdays: swissRules.matchdays,
      swissRules,
      swissPots: pots,
      swissSchedule: schedule,
      swissCountryClashes: sameCountryClashes,
      groups: [],
      bracket: null
    };
  }

  const ordered = randomize ? [...resetTeams].sort(() => Math.random() - 0.5) : [...resetTeams];
  if (format === 'groups8') {
    return {
      ...baseCommon,
      type: 'cup',
      phase: 'groups',
      groupMatchdays: 3,
      groups: [
        { name: 'Grupo A', teamIds: ordered.slice(0, 4).map((t: any) => t.id) },
        { name: 'Grupo B', teamIds: ordered.slice(4, 8).map((t: any) => t.id) }
      ],
      bracket: null
    };
  }

  const n = ordered.length;
  const bracket: Record<string, any> = {
    Octavos: null,
    Cuartos: null,
    Semis: null,
    TercerPuesto: null,
    Final: [makeEmptyTie('F1')]
  };
  let initialPhase: 'Octavos' | 'Cuartos' | 'Semis' = 'Cuartos';
  if (n >= 16) {
    initialPhase = 'Octavos';
    bracket.Octavos = Array.from({ length: 8 }, (_, i) =>
      makeEmptyTie(`O${i + 1}`, ordered[i * 2]?.id ?? null, ordered[i * 2 + 1]?.id ?? null)
    );
    bracket.Cuartos = Array.from({ length: 4 }, (_, i) => makeEmptyTie(`Q${i + 1}`));
    bracket.Semis = Array.from({ length: 2 }, (_, i) => makeEmptyTie(`S${i + 1}`));
  } else if (n >= 8) {
    initialPhase = 'Cuartos';
    bracket.Cuartos = Array.from({ length: 4 }, (_, i) =>
      makeEmptyTie(`Q${i + 1}`, ordered[i * 2]?.id ?? null, ordered[i * 2 + 1]?.id ?? null)
    );
    bracket.Semis = Array.from({ length: 2 }, (_, i) => makeEmptyTie(`S${i + 1}`));
  } else {
    initialPhase = 'Semis';
    bracket.Semis = Array.from({ length: 2 }, (_, i) =>
      makeEmptyTie(`S${i + 1}`, ordered[i * 2]?.id ?? null, ordered[i * 2 + 1]?.id ?? null)
    );
  }

  return {
    ...baseCommon,
    type: 'cup',
    phase: initialPhase,
    groups: [],
    bracket
  };
}

export interface InlineMatchOutcome {
  hId: any;
  aId: any;
  sh: number;
  sa: number;
  penH?: number | null;
  penA?: number | null;
}

export interface InlineRoundResultSummary {
  roundLabel: string;
  userMatch: InlineMatchOutcome | null;
  userOutcome: 'W' | 'D' | 'L' | null;
  otherMatches: InlineMatchOutcome[];
  allMatches: InlineMatchOutcome[];
}

export function formatHistoryDayLabel(day: unknown): string {
  if (typeof day === 'number' || /^\d+$/.test(String(day ?? ''))) {
    return `Jornada ${day}`;
  }
  const str = String(day || '').trim();
  return str || 'Última Ronda';
}

export function resolveMatchOutcomeForTeam(
  match: InlineMatchOutcome | null | undefined,
  teamId: any
): 'W' | 'D' | 'L' | null {
  if (!match || teamId == null) return null;
  const isHome = match.hId === teamId;
  const isAway = match.aId === teamId;
  if (!isHome && !isAway) return null;
  const gf = isHome ? Number(match.sh) : Number(match.sa);
  const ga = isHome ? Number(match.sa) : Number(match.sh);
  if (gf > ga) return 'W';
  if (gf < ga) return 'L';
  if (match.penH != null && match.penA != null) {
    const pf = isHome ? Number(match.penH) : Number(match.penA);
    const pa = isHome ? Number(match.penA) : Number(match.penH);
    if (pf > pa) return 'W';
    if (pf < pa) return 'L';
  }
  return 'D';
}

export function buildInlineRoundResultView(
  history: any[] | null | undefined,
  historyIndex = 0,
  userTeamId?: any
): InlineRoundResultSummary | null {
  if (!Array.isArray(history) || history.length === 0) return null;
  const safeIndex = Math.max(0, Math.min(history.length - 1, historyIndex));
  const entry = history[safeIndex];
  if (!entry) return null;
  const allMatches: InlineMatchOutcome[] = Array.isArray(entry.results)
    ? entry.results.filter((r: any) => r && r.hId != null && r.aId != null)
    : [];
  const userIdx = userTeamId != null
    ? allMatches.findIndex((r) => r.hId === userTeamId || r.aId === userTeamId)
    : -1;
  const userMatch = userIdx >= 0 ? allMatches[userIdx] : null;
  const otherMatches = userIdx >= 0
    ? allMatches.filter((_, idx) => idx !== userIdx)
    : allMatches;

  return {
    roundLabel: formatHistoryDayLabel(entry.day),
    userMatch,
    userOutcome: resolveMatchOutcomeForTeam(userMatch, userTeamId),
    otherMatches,
    allMatches
  };
}

