// Banco de Equipos persistente para surtir y rotar en todas las Ligas (L1 - L8)
import { APP_ID } from './leagueEngine';
import { getTeamCode, normalizeTeamCodeKey } from './teamCodes';
import {
  normalizeCrestStyle,
  normalizeLogoDataUrl,
  type CustomCrestStyle
} from './customClubCrests';

export const CLUB_BANK_STORAGE_KEY = `${APP_ID}_club_bank`;

export type BankCompLeagueCode = 'ES' | 'IT' | 'EN' | 'NL' | 'DE' | 'FR' | 'MI' | 'MB' | 'MC' | 'MD';
export type BankTargetLeague = 'ANY' | BankCompLeagueCode;

export interface ClubBankEntry {
  id: string;
  name: string;
  code: string;
  att: number;
  opp: number;
  def: number;
  color1: string;
  color2: string;
  targetLeague: BankTargetLeague;
  country?: string;
  enabled: boolean;
  isSeeded?: boolean;
  logoUrl?: string | null;
  crestStyle?: CustomCrestStyle | null;
}

export interface ClubBankState {
  version: number;
  autoRotateMisc: boolean;
  clubs: ClubBankEntry[];
}

export const CLUB_BANK_VERSION = 4;

const LEGACY_SEEDED_BANK_KEYS = new Set([
  'slovan bratislava',
  'sabah fk',
  'viking fk',
  'lask',
  'pafos fc',
  'kairat almaty',
  'sd huesca',
  'eldense',
  'cd tenerife',
  'sudtirol',
  'reggiana',
  'cittadella',
  'preston ne',
  'sheffield wed',
  'millwall',
  'helmond sport',
  'top oss',
  'vitesse',
  'e braunschweig',
  'ssv ulm',
  'jahn regensburg',
  'clermont foot',
  'grenoble foot',
  'ac ajaccio',
  'boavista fc',
  'sivasspor',
  'antalyaspor',
  'kilmarnock fc',
  'aberdeen fc',
  'dundee united'
]);

// Banco vacío por defecto (0 clubes iniciales) para incorporar rotaciones de 4ª División si el usuario lo desea
export const SEEDED_BANK_CLUBS: ClubBankEntry[] = [];

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function getDefaultStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function clampStat(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function normalizeColor(val: unknown, fallback: string): string {
  const s = typeof val === 'string' ? val.trim() : '';
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toLowerCase() : fallback;
}

export function normalizeBankCode(code: unknown, name: string): string {
  const raw = typeof code === 'string' ? code.trim().toUpperCase().replace(/[^A-Z]/g, '') : '';
  if (raw.length === 3) return raw;
  return getTeamCode(name);
}

const VALID_TARGETS = new Set<BankTargetLeague>([
  'ANY', 'ES', 'IT', 'EN', 'NL', 'DE', 'FR', 'MI', 'MB', 'MC', 'MD'
]);

export function normalizeTargetLeague(val: unknown): BankTargetLeague {
  if (typeof val === 'string' && VALID_TARGETS.has(val as BankTargetLeague)) {
    return val as BankTargetLeague;
  }
  return 'ANY';
}

export function normalizeBankEntry(raw: Partial<ClubBankEntry>, fallbackIdx = 0): ClubBankEntry | null {
  const name = typeof raw?.name === 'string' ? raw.name.trim().slice(0, 32) : '';
  if (!name) return null;
  const normKey = normalizeTeamCodeKey(name).replace(/\s+/g, '_') || `club_${fallbackIdx}`;
  const logoUrl = normalizeLogoDataUrl(raw.logoUrl);
  const crestStyle = normalizeCrestStyle(raw.crestStyle);
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `bank_${normKey}_${Date.now()}`,
    name,
    code: normalizeBankCode(raw.code, name),
    att: clampStat(raw.att, 1, 5, 3),
    opp: clampStat(raw.opp, 1, 5, 3),
    def: clampStat(raw.def, 1, 4, 2),
    color1: normalizeColor(raw.color1, '#0c321c'),
    color2: normalizeColor(raw.color2, '#ffffff'),
    targetLeague: normalizeTargetLeague(raw.targetLeague),
    country: typeof raw.country === 'string' ? raw.country.trim().toUpperCase().slice(0, 4) : undefined,
    enabled: raw.enabled !== false,
    isSeeded: Boolean(raw.isSeeded),
    ...(logoUrl ? { logoUrl } : {}),
    ...(crestStyle ? { crestStyle } : {})
  };
}

export function createDefaultClubBank(): ClubBankState {
  return {
    version: CLUB_BANK_VERSION,
    autoRotateMisc: true,
    clubs: SEEDED_BANK_CLUBS.map((c) => ({ ...c }))
  };
}

export function loadClubBank(storage: StorageLike | null = getDefaultStorage()): ClubBankState {
  if (!storage) return createDefaultClubBank();
  try {
    const raw = storage.getItem(CLUB_BANK_STORAGE_KEY);
    if (!raw) {
      const initial = createDefaultClubBank();
      saveClubBank(initial, storage);
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.clubs)) {
      return createDefaultClubBank();
    }
    const seenNames = new Set<string>();
    const clubs: ClubBankEntry[] = [];
    parsed.clubs.forEach((item: any, idx: number) => {
      const normalized = normalizeBankEntry(item, idx);
      if (!normalized) return;
      const key = normalizeTeamCodeKey(normalized.name);
      if (!key || seenNames.has(key)) return;
      seenNames.add(key);
      clubs.push(normalized);
    });

    const parsedVersion = Number(parsed.version) || 1;
    if (parsedVersion < CLUB_BANK_VERSION) {
      // Migración v1/v2/v3 -> v4: el banco inicia en cero, conservando solo clubes personalizados agregados por el usuario
      const customExtras = clubs.filter((c) => {
        const k = normalizeTeamCodeKey(c.name);
        return !c.isSeeded && !LEGACY_SEEDED_BANK_KEYS.has(k);
      });
      const migrated: ClubBankState = {
        version: CLUB_BANK_VERSION,
        autoRotateMisc: parsed.autoRotateMisc !== false,
        clubs: customExtras
      };
      return saveClubBank(migrated, storage);
    }

    return {
      version: CLUB_BANK_VERSION,
      autoRotateMisc: parsed.autoRotateMisc !== false,
      clubs
    };
  } catch {
    return createDefaultClubBank();
  }
}

export function saveClubBank(state: ClubBankState, storage: StorageLike | null = getDefaultStorage()): ClubBankState {
  const seenNames = new Set<string>();
  const normalizedClubs: ClubBankEntry[] = [];
  (Array.isArray(state?.clubs) ? state.clubs : []).forEach((item, idx) => {
    const norm = normalizeBankEntry(item, idx);
    if (!norm) return;
    const key = normalizeTeamCodeKey(norm.name);
    if (!key || seenNames.has(key)) return;
    seenNames.add(key);
    normalizedClubs.push(norm);
  });
  const clean: ClubBankState = {
    version: CLUB_BANK_VERSION,
    autoRotateMisc: state?.autoRotateMisc !== false,
    clubs: normalizedClubs
  };
  if (storage) {
    try {
      storage.setItem(CLUB_BANK_STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }
  return clean;
}

export function restoreSeededBankClubs(
  current: ClubBankState,
  options: { keepCustomClubs?: boolean } = {}
): ClubBankState {
  const keepCustomClubs = options.keepCustomClubs !== false;
  const seededKeys = new Set(SEEDED_BANK_CLUBS.map((c) => normalizeTeamCodeKey(c.name)));
  const customExtras = keepCustomClubs
    ? (current.clubs || []).filter((c) => !seededKeys.has(normalizeTeamCodeKey(c.name)))
    : [];
  return {
    version: CLUB_BANK_VERSION,
    autoRotateMisc: current?.autoRotateMisc !== false,
    clubs: [...SEEDED_BANK_CLUBS.map((c) => ({ ...c })), ...customExtras]
  };
}

export function collectLeagueTeamNameKeys(comps: Record<string, any> | null | undefined): Set<string> {
  const keys = new Set<string>();
  if (!comps || typeof comps !== 'object') return keys;
  ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10'].forEach((id) => {
    const c = comps[id];
    if (!c) return;
    [
      ...(Array.isArray(c.teams) ? c.teams : []),
      ...(Array.isArray(c.teams2) ? c.teams2 : []),
      ...(Array.isArray(c.teams3) ? c.teams3 : [])
    ].forEach((t: any) => {
      const k = normalizeTeamCodeKey(t?.name || '');
      if (k) keys.add(k);
    });
  });
  return keys;
}

const COMP_ID_TO_LEAGUE_CODE: Record<string, BankCompLeagueCode> = {
  L1: 'ES',
  L2: 'IT',
  L3: 'EN',
  L4: 'DE',
  L5: 'NL',
  L6: 'FR',
  L7: 'MI',
  L8: 'MB',
  L9: 'MC',
  L10: 'MD'
};

export function getCompLeagueCode(compId: string): BankCompLeagueCode | null {
  return COMP_ID_TO_LEAGUE_CODE[compId] || null;
}

export function getCompMiscCode(compId: string): 'MI' | 'MB' | 'MC' | 'MD' | null {
  if (compId === 'L7') return 'MI';
  if (compId === 'L8') return 'MB';
  if (compId === 'L9') return 'MC';
  if (compId === 'L10') return 'MD';
  return null;
}

export function isBankClubEligibleForLeague(club: ClubBankEntry, compCode: BankCompLeagueCode): boolean {
  if (!club.enabled) return false;
  if (compCode === 'MI' || compCode === 'MB' || compCode === 'MC' || compCode === 'MD') {
    return club.targetLeague === 'ANY' || club.targetLeague === compCode;
  }
  return club.targetLeague === compCode;
}

export function teamToBankEntry(team: any, targetLeague: BankTargetLeague = 'ANY'): ClubBankEntry | null {
  if (!team?.name) return null;
  const name = String(team.name).trim();
  const key = normalizeTeamCodeKey(name);
  if (!key) return null;
  const seededMatch = SEEDED_BANK_CLUBS.find((c) => normalizeTeamCodeKey(c.name) === key);
  const logoUrl = normalizeLogoDataUrl(team.logoUrl);
  const crestStyle = normalizeCrestStyle(team.crestStyle);
  return {
    id: seededMatch?.id || `bank_${key.replace(/\s+/g, '_')}`,
    name,
    code: normalizeBankCode(team.code || seededMatch?.code, name),
    att: clampStat(team.att, 1, 5, 2),
    opp: clampStat(team.opp, 1, 5, 3),
    def: clampStat(team.def, 1, 4, 2),
    color1: normalizeColor(team.color1, seededMatch?.color1 || '#0c321c'),
    color2: normalizeColor(team.color2, seededMatch?.color2 || '#ffffff'),
    targetLeague: seededMatch ? seededMatch.targetLeague : targetLeague,
    country: seededMatch?.country,
    enabled: true,
    isSeeded: Boolean(seededMatch),
    ...(logoUrl ? { logoUrl } : {}),
    ...(crestStyle ? { crestStyle } : {})
  };
}

export function bankEntryToLeagueTeam(
  entry: ClubBankEntry,
  id: number,
  leagueCode: BankCompLeagueCode
): Record<string, any> {
  const logoUrl = normalizeLogoDataUrl(entry.logoUrl);
  const crestStyle = normalizeCrestStyle(entry.crestStyle);
  return {
    id,
    name: entry.name,
    code: normalizeBankCode(entry.code, entry.name),
    att: clampStat(entry.att, 1, 5, 3),
    opp: clampStat(entry.opp, 1, 5, 3),
    def: clampStat(entry.def, 1, 4, 2),
    color1: normalizeColor(entry.color1, '#0c321c'),
    color2: normalizeColor(entry.color2, '#ffffff'),
    league: leagueCode,
    isCustom: true,
    ...(logoUrl ? { logoUrl } : {}),
    ...(crestStyle ? { crestStyle } : {}),
    p: 0,
    w: 0,
    d: 0,
    l: 0,
    gf: 0,
    ga: 0,
    pts: 0
  };
}

export interface MiscRotationResult {
  teams2: any[];
  teams3?: any[];
  bankState: ClubBankState;
  rotatedIn: string[];
  rotatedOut: string[];
}

/**
 * Rota automáticamente los últimos 3 clubes de la división inferior activa (3ª División si existe;
 * si no, 2ª División por compatibilidad) hacia el Banco de Equipos, e ingresa hasta 3 clubes
 * compatibles disponibles del Banco. Protege siempre al club activo en Modo Carrera.
 */
export function rotateMiscelaneaBottom3WithBank(params: {
  compId: string;
  prevTeams1: any[];
  prevTeams2Sorted: any[];
  prevTeams3Sorted?: any[];
  nextTeams1: any[];
  nextTeams2: any[];
  nextTeams3?: any[];
  bankState: ClubBankState;
  occupiedLeagueKeys: Set<string>;
  protectedCareerTeamId?: number | null;
  protectedCareerTeamName?: string | null;
  maxRotate?: number;
}): MiscRotationResult {
  const {
    compId,
    prevTeams1,
    prevTeams2Sorted,
    prevTeams3Sorted,
    nextTeams1,
    nextTeams2,
    nextTeams3,
    bankState,
    occupiedLeagueKeys,
    protectedCareerTeamId,
    protectedCareerTeamName,
    maxRotate = 3
  } = params;

  const hasDiv3 = Array.isArray(prevTeams3Sorted) && prevTeams3Sorted.length >= 6 && Array.isArray(nextTeams3);
  const sourceSorted = hasDiv3 ? prevTeams3Sorted! : prevTeams2Sorted;
  const targetNextPool = hasDiv3 ? nextTeams3! : nextTeams2;

  const compCode = getCompLeagueCode(compId);
  if (!compCode || !bankState?.autoRotateMisc || !Array.isArray(sourceSorted) || sourceSorted.length < 6) {
    return {
      teams2: nextTeams2,
      ...(Array.isArray(nextTeams3) ? { teams3: nextTeams3 } : {}),
      bankState,
      rotatedIn: [],
      rotatedOut: []
    };
  }

  // Los 3 primeros de la división rotada acaban de ascender; nunca salen al banco.
  const promotedIds = new Set(sourceSorted.slice(0, 3).map((t) => t?.id));
  const protectedKey = protectedCareerTeamName ? normalizeTeamCodeKey(protectedCareerTeamName) : '';

  const isProtected = (t: any): boolean => {
    if (!t) return true;
    if (promotedIds.has(t.id)) return true;
    if (protectedCareerTeamId != null && t.id === protectedCareerTeamId) return true;
    if (protectedKey && normalizeTeamCodeKey(t.name || '') === protectedKey) return true;
    return false;
  };

  // Candidatos a salir desde el fondo de la categoría (#último hacia arriba), excluyendo ascendidos y club DT
  const eligibleOutgoing: any[] = [];
  for (let i = sourceSorted.length - 1; i >= 3; i--) {
    const candidate = sourceSorted[i];
    if (!candidate || isProtected(candidate)) continue;
    eligibleOutgoing.push(candidate);
    if (eligibleOutgoing.length >= maxRotate) break;
  }

  if (eligibleOutgoing.length === 0) {
    return {
      teams2: nextTeams2,
      ...(Array.isArray(nextTeams3) ? { teams3: nextTeams3 } : {}),
      bankState,
      rotatedIn: [],
      rotatedOut: []
    };
  }

  // Candidatos disponibles en el banco (priorizando targetLeague === compCode sobre 'ANY')
  const availableBank = (bankState.clubs || []).filter((club) => {
    if (!isBankClubEligibleForLeague(club, compCode)) return false;
    const key = normalizeTeamCodeKey(club.name);
    return Boolean(key) && !occupiedLeagueKeys.has(key);
  });

  const specificMatches = availableBank.filter((c) => c.targetLeague === compCode);
  const anyMatches = availableBank.filter((c) => c.targetLeague === 'ANY');
  const prioritizedIncoming = [...specificMatches, ...anyMatches];

  const rotateCount = Math.min(maxRotate, eligibleOutgoing.length, prioritizedIncoming.length);
  if (rotateCount <= 0) {
    return {
      teams2: nextTeams2,
      ...(Array.isArray(nextTeams3) ? { teams3: nextTeams3 } : {}),
      bankState,
      rotatedIn: [],
      rotatedOut: []
    };
  }

  const outgoingClubs = eligibleOutgoing.slice(0, rotateCount);
  const incomingClubs = prioritizedIncoming.slice(0, rotateCount);

  const outgoingIds = new Set(outgoingClubs.map((t) => t.id));
  const incomingIds = new Set(incomingClubs.map((c) => c.id));

  let maxTeamId = [
    ...(prevTeams1 || []),
    ...(prevTeams2Sorted || []),
    ...(prevTeams3Sorted || []),
    ...(nextTeams1 || []),
    ...(nextTeams2 || []),
    ...(nextTeams3 || [])
  ].reduce((max, t) => Math.max(max, Number(t?.id) || 0), 0);

  const keptTargetTeams = (targetNextPool || []).filter((t) => !outgoingIds.has(t?.id));
  const incomingLeagueTeams = incomingClubs.map((entry) => {
    maxTeamId += 1;
    occupiedLeagueKeys.add(normalizeTeamCodeKey(entry.name));
    return bankEntryToLeagueTeam(entry, maxTeamId, compCode);
  });

  const updatedTargetPool = [...keptTargetTeams, ...incomingLeagueTeams];

  // Actualizar cola del banco: salen los que entraron a liga y entran al final los 3 últimos de la categoría
  const remainingBank = (bankState.clubs || []).filter((c) => !incomingIds.has(c.id));
  const existingBankKeys = new Set(remainingBank.map((c) => normalizeTeamCodeKey(c.name)));
  const returningToBank: ClubBankEntry[] = [];
  const defaultReturnTarget: BankTargetLeague =
    compCode === 'MI' || compCode === 'MB' || compCode === 'MC' || compCode === 'MD' ? 'ANY' : compCode;

  outgoingClubs.forEach((team) => {
    occupiedLeagueKeys.delete(normalizeTeamCodeKey(team.name || ''));
    const entry = teamToBankEntry(team, defaultReturnTarget);
    if (!entry) return;
    const key = normalizeTeamCodeKey(entry.name);
    if (!existingBankKeys.has(key)) {
      existingBankKeys.add(key);
      returningToBank.push(entry);
    }
  });

  const nextBankState: ClubBankState = {
    ...bankState,
    clubs: [...remainingBank, ...returningToBank]
  };

  return {
    teams2: hasDiv3 ? nextTeams2 : updatedTargetPool,
    ...(hasDiv3 ? { teams3: updatedTargetPool } : Array.isArray(nextTeams3) ? { teams3: nextTeams3 } : {}),
    bankState: nextBankState,
    rotatedIn: incomingClubs.map((c) => c.name),
    rotatedOut: outgoingClubs.map((t) => t.name)
  };
}

export const rotateLeagueBottom3WithBank = rotateMiscelaneaBottom3WithBank;

