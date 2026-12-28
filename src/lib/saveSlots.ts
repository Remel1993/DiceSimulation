// 3-Slot Save System & Global Team Attribute Overrides (IndexedDB + localStorage fallback, 100% offline)
import { APP_ID, DEFAULT_SEASON_STATE, LEAGUE_IDS, pruneCompsForStorage } from './leagueEngine';
import { PALMARES_STORAGE_KEY } from './palmares';
import { clampMorale } from './careerMorale';
import { clampFatigue } from './careerFatigue';
import { idbRemove, idbSet } from './idbStorage';

export type SlotId = 1 | 2 | 3;
export type GameMode = 'technical' | 'worldcup' | 'custom';
export const SAVE_SLOT_IDS: SlotId[] = [1, 2, 3];
export const SAVE_SLOTS_KEY = `${APP_ID}_save_slots`;
export const ACTIVE_SLOT_KEY = `${APP_ID}_active_slot`;
export const CUSTOM_TEAM_OVERRIDES_KEY = `${APP_ID}_custom_team_overrides`;

export interface SaveSlotSnapshot {
  slotId: SlotId;
  name: string;
  updatedAt: number;
  gameMode?: GameMode;
  comps: any;
  seasonState: any;
  archive: any[];
  career: any;
  pastCareers: any[];
  palmares: any[];
}

export interface SaveSlotsRegistry {
  version: number;
  slots: Partial<Record<SlotId, SaveSlotSnapshot>>;
}

export interface SaveSlotSummary {
  slotId: SlotId;
  isEmpty: boolean;
  name: string;
  gameMode: GameMode;
  wcPhase?: string | null;
  wcMatchday?: number;
  customCompName?: string | null;
  customFormat?: string | null;
  customPhase?: string | null;
  season: number;
  currentWeek: number;
  globalMatchday: number;
  careerActive: boolean;
  careerManager: string | null;
  careerTeamName: string | null;
  careerTeamColor1: string | null;
  careerTeamColor2: string | null;
  careerIsFlag: boolean;
  careerLogoUrl?: string | null;
  careerCrestStyle?: any;
  careerMorale: number | null;
  careerFatigue: number | null;
  updatedAt: number | null;
}

export interface CustomTeamOverride {
  att: number;
  opp: number;
  def: number;
  color1?: string;
  color2?: string;
}

export type CustomTeamOverridesMap = Record<string, CustomTeamOverride>;

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function getDefaultStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function createEmptyRegistry(): SaveSlotsRegistry {
  return { version: 1, slots: {} };
}

export function isSlotId(val: unknown): val is SlotId {
  return val === 1 || val === 2 || val === 3;
}

export function normalizeSlotId(val: unknown): SlotId | null {
  const num = Number(val);
  return isSlotId(num) ? num : null;
}

export function hasMeaningfulLegacyProgress(params: {
  comps?: any;
  seasonState?: any;
  career?: any;
  archive?: any[];
  pastCareers?: any[];
  palmares?: any[];
}): boolean {
  const { comps, seasonState, career, archive, pastCareers, palmares } = params;
  if ((seasonState?.season || 1) > 1) return true;
  if ((seasonState?.currentWeek || 1) > 1) return true;
  if ((seasonState?.globalMatchday || 1) > 1) return true;
  if (career?.active) return true;
  if (Array.isArray(archive) && archive.length > 0) return true;
  if (Array.isArray(pastCareers) && pastCareers.length > 0) return true;
  if (Array.isArray(palmares) && palmares.length > 0) return true;

  if (comps && typeof comps === 'object') {
    for (const id of [...LEAGUE_IDS, 'C1', 'C2', 'C3', 'CUSTOM']) {
      const c = comps[id];
      if (!c) continue;
      if ((c.matchday || 0) > 0 || (c.matchday2 || 0) > 0 || (c.matchday3 || 0) > 0) return true;
      if (Array.isArray(c.history) && c.history.length > 0) return true;
      if (Array.isArray(c.history2) && c.history2.length > 0) return true;
      if (Array.isArray(c.history3) && c.history3.length > 0) return true;
      if (Array.isArray(c.championsHistory) && c.championsHistory.length > 0) return true;
    }
  }
  return false;
}

function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const prunedCompsCache = new WeakSet<object>();

function ensurePrunedComps(comps: any): any {
  if (!comps || typeof comps !== 'object') return comps;
  if (prunedCompsCache.has(comps)) return comps;
  const pruned = pruneCompsForStorage(comps, 38);
  if (pruned && typeof pruned === 'object') {
    prunedCompsCache.add(pruned);
  }
  return pruned;
}

function safeGetItem(storage: StorageLike, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

export function loadSaveSlotsRegistry(storage: StorageLike | null = getDefaultStorage()): SaveSlotsRegistry {
  if (!storage) return createEmptyRegistry();

  const rawRegistry = safeGetItem(storage, SAVE_SLOTS_KEY);
  if (rawRegistry) {
    const parsed = safeParseJson<SaveSlotsRegistry | null>(rawRegistry, null);
    if (parsed && typeof parsed === 'object' && parsed.slots && typeof parsed.slots === 'object') {
      const normalized: SaveSlotsRegistry = { version: 1, slots: {} };
      for (const id of SAVE_SLOT_IDS) {
        const slot = (parsed.slots as Record<string, SaveSlotSnapshot | undefined>)[String(id)];
        if (slot && typeof slot === 'object' && slot.comps) {
          if (typeof slot.comps === 'object') {
            prunedCompsCache.add(slot.comps);
          }
          const resolvedMode: GameMode =
            slot.gameMode === 'worldcup' || slot.seasonState?.gameMode === 'worldcup'
              ? 'worldcup'
              : slot.gameMode === 'custom' || slot.seasonState?.gameMode === 'custom' || Boolean(slot.comps?.CUSTOM)
                ? 'custom'
                : 'technical';
          normalized.slots[id] = {
            ...slot,
            slotId: id,
            name: typeof slot.name === 'string' && slot.name.trim() ? slot.name : `Partida ${id}`,
            updatedAt: typeof slot.updatedAt === 'number' ? slot.updatedAt : Date.now(),
            gameMode: resolvedMode,
            seasonState: { ...DEFAULT_SEASON_STATE, ...(slot.seasonState || {}), gameMode: resolvedMode },
            archive: Array.isArray(slot.archive) ? slot.archive : [],
            pastCareers: Array.isArray(slot.pastCareers) ? slot.pastCareers : [],
            palmares: Array.isArray(slot.palmares) ? slot.palmares : []
          };
        }
      }
      return normalized;
    }
  }

  // Legacy single-save auto-migration into Slot 1 (if real progress exists)
  const legacyComps = safeParseJson<any>(
    safeGetItem(storage, `${APP_ID}_comps`) || safeGetItem(storage, 'dice-football-hub-elite-v6_comps'),
    null
  );
  const legacySeason = safeParseJson<any>(safeGetItem(storage, `${APP_ID}_season`), null);
  const legacyCareer = safeParseJson<any>(safeGetItem(storage, `${APP_ID}_career`), null);
  const legacyArchive = safeParseJson<any[]>(safeGetItem(storage, `${APP_ID}_archive`), []);
  const legacyPastCareers = safeParseJson<any[]>(safeGetItem(storage, `${APP_ID}_career_history`), []);
  const legacyPalmares = safeParseJson<any[]>(safeGetItem(storage, PALMARES_STORAGE_KEY), []);

  if (
    hasMeaningfulLegacyProgress({
      comps: legacyComps,
      seasonState: legacySeason,
      career: legacyCareer,
      archive: legacyArchive,
      pastCareers: legacyPastCareers,
      palmares: legacyPalmares
    }) &&
    legacyComps
  ) {
    const migrated: SaveSlotsRegistry = {
      version: 1,
      slots: {
        1: {
          slotId: 1,
          name: 'Partida 1',
          updatedAt: Date.now(),
          comps: ensurePrunedComps(legacyComps),
          seasonState: { ...DEFAULT_SEASON_STATE, ...(legacySeason || {}) },
          archive: Array.isArray(legacyArchive) ? legacyArchive : [],
          career: legacyCareer || null,
          pastCareers: Array.isArray(legacyPastCareers) ? legacyPastCareers : [],
          palmares: Array.isArray(legacyPalmares) ? legacyPalmares : []
        }
      }
    };
    persistSaveSlotsRegistry(migrated, storage);
    return migrated;
  }

  return createEmptyRegistry();
}

export function persistSaveSlotsRegistry(
  registry: SaveSlotsRegistry,
  storage: StorageLike | null = getDefaultStorage()
): void {
  const isDefaultBrowserStorage = storage === getDefaultStorage();
  if (isDefaultBrowserStorage) {
    try {
      const fullSlots: Partial<Record<SlotId, SaveSlotSnapshot>> = {};
      for (const id of SAVE_SLOT_IDS) {
        const slot = registry.slots[id];
        if (slot && slot.comps) {
          fullSlots[id] = { ...slot, slotId: id };
        }
      }
      void idbSet(SAVE_SLOTS_KEY, JSON.stringify({ version: 1, slots: fullSlots }));
    } catch {
      // Ignore IndexedDB serialization issues
    }
  }
  if (!storage) return;
  const writeWithHistoryLimit = (limit: number | null): boolean => {
    try {
      const cleanSlots: Partial<Record<SlotId, SaveSlotSnapshot>> = {};
      for (const id of SAVE_SLOT_IDS) {
        const slot = registry.slots[id];
        if (slot && slot.comps) {
          cleanSlots[id] = {
            ...slot,
            slotId: id,
            comps: limit === null ? ensurePrunedComps(slot.comps) : pruneCompsForStorage(slot.comps, limit)
          };
        }
      }
      storage.setItem(SAVE_SLOTS_KEY, JSON.stringify({ version: 1, slots: cleanSlots }));
      return true;
    } catch {
      return false;
    }
  };
  // Si las 3 ranuras llenan la cuota de localStorage, reintentar recortando historial antiguo antes de descartar
  if (writeWithHistoryLimit(null)) return;
  if (writeWithHistoryLimit(12)) return;
  writeWithHistoryLimit(4);
}

export function loadActiveSlotId(storage: StorageLike | null = getDefaultStorage()): SlotId | null {
  if (!storage) return null;
  return normalizeSlotId(safeGetItem(storage, ACTIVE_SLOT_KEY));
}

export function saveActiveSlotId(
  slotId: SlotId | null,
  storage: StorageLike | null = getDefaultStorage()
): void {
  if (storage === getDefaultStorage()) {
    if (slotId === null) void idbRemove(ACTIVE_SLOT_KEY);
    else void idbSet(ACTIVE_SLOT_KEY, String(slotId));
  }
  if (!storage) return;
  try {
    if (slotId === null) {
      storage.removeItem(ACTIVE_SLOT_KEY);
    } else {
      storage.setItem(ACTIVE_SLOT_KEY, String(slotId));
    }
  } catch {
    // Ignore storage errors
  }
}

export function findFirstFreeSlotId(registry: SaveSlotsRegistry): SlotId | null {
  for (const id of SAVE_SLOT_IDS) {
    if (!registry.slots[id]) return id;
  }
  return null;
}

export function hasAnyOccupiedSlot(registry: SaveSlotsRegistry): boolean {
  return SAVE_SLOT_IDS.some((id) => Boolean(registry.slots[id]));
}

export function saveSlotInRegistry(
  registry: SaveSlotsRegistry,
  snapshot: SaveSlotSnapshot
): SaveSlotsRegistry {
  return {
    version: 1,
    slots: {
      ...registry.slots,
      [snapshot.slotId]: {
        ...snapshot,
        comps: ensurePrunedComps(snapshot.comps)
      }
    }
  };
}

export function deleteSlotInRegistry(
  registry: SaveSlotsRegistry,
  slotId: SlotId
): SaveSlotsRegistry {
  const nextSlots = { ...registry.slots };
  delete nextSlots[slotId];
  return {
    version: 1,
    slots: nextSlots
  };
}

function resolveCareerTeamSummary(slot: SaveSlotSnapshot): {
  name: string | null;
  color1: string | null;
  color2: string | null;
  isFlag: boolean;
  logoUrl: string | null;
  crestStyle: any;
} {
  const c = slot.career;
  if (!c?.active || !c?.compId || (!c?.teamId && !c?.teamName)) {
    return { name: null, color1: null, color2: null, isFlag: false, logoUrl: null, crestStyle: null };
  }
  const comp = slot.comps?.[c.compId];
  const pool = c.div === 3 ? comp?.teams3 : c.div === 2 ? comp?.teams2 : comp?.teams;
  const team = Array.isArray(pool)
    ? (c.teamId != null ? pool.find((t: any) => t?.id === c.teamId) : null) ||
      (c.teamName ? pool.find((t: any) => t?.name === c.teamName) : null)
    : null;
  const isFlag = c.compId === 'C2' || Boolean(comp?.isWorldCup) || Boolean(team?.isFlag);
  if (!team) {
    return {
      name: c.teamName || null,
      color1: null,
      color2: null,
      isFlag,
      logoUrl: null,
      crestStyle: null
    };
  }
  return {
    name: team.name || c.teamName || null,
    color1: team.color1 || null,
    color2: team.color2 || null,
    isFlag,
    logoUrl: team.logoUrl || null,
    crestStyle: team.crestStyle || null
  };
}

export function buildSlotSummaries(registry: SaveSlotsRegistry): SaveSlotSummary[] {
  return SAVE_SLOT_IDS.map((slotId) => {
    const slot = registry.slots[slotId];
    if (!slot) {
      return {
        slotId,
        isEmpty: true,
        name: `Ranura ${slotId}`,
        gameMode: 'technical',
        wcPhase: null,
        wcMatchday: 0,
        customCompName: null,
        customFormat: null,
        customPhase: null,
        season: 1,
        currentWeek: 1,
        globalMatchday: 1,
        careerActive: false,
        careerManager: null,
        careerTeamName: null,
        careerTeamColor1: null,
        careerTeamColor2: null,
        careerIsFlag: false,
        careerLogoUrl: null,
        careerCrestStyle: null,
        careerMorale: null,
        careerFatigue: null,
        updatedAt: null
      };
    }

    const resolvedMode: GameMode =
      slot.gameMode === 'worldcup' || slot.seasonState?.gameMode === 'worldcup'
        ? 'worldcup'
        : slot.gameMode === 'custom' || slot.seasonState?.gameMode === 'custom' || Boolean(slot.comps?.CUSTOM)
          ? 'custom'
          : 'technical';
    const wcComp = slot.comps?.C2;
    const customComp = slot.comps?.CUSTOM;
    const customPhase =
      customComp?.type === 'league'
        ? (customComp?.showWinner
            ? 'Finalizada'
            : `J.${customComp?.matchday || 0}/${Math.max(1, ((customComp?.teams?.length || 10) - 1) * 2)}`)
        : (customComp?.phase || null);
    const teamInfo = resolveCareerTeamSummary(slot);
    return {
      slotId,
      isEmpty: false,
      name: slot.name || `Partida ${slotId}`,
      gameMode: resolvedMode,
      wcPhase: wcComp?.phase || null,
      wcMatchday: Number(wcComp?.matchday || 0),
      customCompName: customComp?.name || null,
      customFormat: customComp?.customFormat || null,
      customPhase,
      season: slot.seasonState?.season || 1,
      currentWeek: Math.min(42, Math.max(1, slot.seasonState?.currentWeek || 1)),
      globalMatchday: slot.seasonState?.globalMatchday || 1,
      careerActive: Boolean(slot.career?.active),
      careerManager: slot.career?.active ? (slot.career.manager || 'Mánager') : null,
      careerTeamName: teamInfo.name,
      careerTeamColor1: teamInfo.color1,
      careerTeamColor2: teamInfo.color2,
      careerIsFlag: teamInfo.isFlag,
      careerLogoUrl: teamInfo.logoUrl,
      careerCrestStyle: teamInfo.crestStyle,
      careerMorale: slot.career?.active ? clampMorale(slot.career.morale) : null,
      careerFatigue: slot.career?.active ? clampFatigue(slot.career.fatigue) : null,
      updatedAt: slot.updatedAt || null
    };
  });
}

// ===== Global Custom Team Attribute Overrides =====

export function getTeamOverrideKey(compId: string, div: 1 | 2 | 3, teamName: string): string {
  return `${compId}:${div}:${(teamName || '').trim().toLowerCase()}`;
}

export function loadCustomTeamOverrides(
  storage: StorageLike | null = getDefaultStorage()
): CustomTeamOverridesMap {
  if (!storage) return {};
  const parsed = safeParseJson<CustomTeamOverridesMap>(
    storage.getItem(CUSTOM_TEAM_OVERRIDES_KEY),
    {}
  );
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
  return parsed;
}

export function saveCustomTeamOverrides(
  overrides: CustomTeamOverridesMap,
  storage: StorageLike | null = getDefaultStorage()
): void {
  if (storage === getDefaultStorage()) {
    try {
      void idbSet(CUSTOM_TEAM_OVERRIDES_KEY, JSON.stringify(overrides || {}));
    } catch {
      // Ignore IDB errors
    }
  }
  if (!storage) return;
  try {
    storage.setItem(CUSTOM_TEAM_OVERRIDES_KEY, JSON.stringify(overrides || {}));
  } catch {
    // Ignore storage errors
  }
}

export function clearCustomTeamOverrides(
  storage: StorageLike | null = getDefaultStorage()
): void {
  if (storage === getDefaultStorage()) {
    void idbRemove(CUSTOM_TEAM_OVERRIDES_KEY);
  }
  if (!storage) return;
  try {
    storage.removeItem(CUSTOM_TEAM_OVERRIDES_KEY);
  } catch {
    // Ignore storage errors
  }
}

function clampAttr(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function applyTeamOverridesToComps(
  comps: any,
  overrides: CustomTeamOverridesMap
): any {
  if (!comps || typeof comps !== 'object' || !overrides || Object.keys(overrides).length === 0) {
    return comps;
  }

  const next = { ...comps };
  Object.keys(next).forEach((compId) => {
    const comp = next[compId];
    if (!comp || typeof comp !== 'object') return;

    const mapList = (list: any[], div: 1 | 2 | 3) => {
      if (!Array.isArray(list)) return list;
      let changed = false;
      const mapped = list.map((team: any) => {
        if (!team?.name) return team;
        const key = getTeamOverrideKey(compId, div, team.name);
        const ov = overrides[key];
        if (!ov) return team;
        changed = true;
        return {
          ...team,
          att: clampAttr(ov.att, 1, 5, team.att),
          opp: clampAttr(ov.opp, 1, 5, team.opp),
          def: clampAttr(ov.def, 1, 4, team.def),
          color1: ov.color1 || team.color1,
          color2: ov.color2 || team.color2
        };
      });
      return changed ? mapped : list;
    };

    const nextTeams = mapList(comp.teams, 1);
    const nextTeams2 = mapList(comp.teams2, 2);
    const nextTeams3 = mapList(comp.teams3, 3);
    if (nextTeams !== comp.teams || nextTeams2 !== comp.teams2 || nextTeams3 !== comp.teams3) {
      next[compId] = {
        ...comp,
        teams: nextTeams,
        teams2: nextTeams2,
        teams3: nextTeams3
      };
    }
  });

  return next;
}

function findDefaultTeamForOverride(
  defaultComps: any,
  compId: string,
  div: 1 | 2 | 3,
  normalizedName: string
): any | null {
  const comp = defaultComps?.[compId];
  if (comp) {
    const primaryList = div === 3 ? comp.teams3 : div === 2 ? comp.teams2 : comp.teams;
    const secondaryLists = [comp.teams, comp.teams2, comp.teams3].filter(l => l !== primaryList);
    for (const list of [primaryList, ...secondaryLists]) {
      if (Array.isArray(list)) {
        const hit = list.find((t: any) => (t?.name || '').trim().toLowerCase() === normalizedName);
        if (hit) return hit;
      }
    }
  }
  for (const anyComp of Object.values(defaultComps || {}) as any[]) {
    for (const list of [anyComp?.teams, anyComp?.teams2, anyComp?.teams3]) {
      if (Array.isArray(list)) {
        const hit = list.find((t: any) => (t?.name || '').trim().toLowerCase() === normalizedName);
        if (hit) return hit;
      }
    }
  }
  return null;
}

export function reconcileTeamOverridesInComps(
  comps: any,
  prevOverrides: CustomTeamOverridesMap,
  nextOverrides: CustomTeamOverridesMap,
  defaultComps: any
): any {
  if (!comps || typeof comps !== 'object') return comps;

  const removedKeys = Object.keys(prevOverrides || {}).filter(
    (key) => !nextOverrides || !Object.prototype.hasOwnProperty.call(nextOverrides, key)
  );

  let working = comps;
  if (removedKeys.length > 0 && defaultComps && typeof defaultComps === 'object') {
    const revertedMap = new Map<string, any>();
    for (const key of removedKeys) {
      const firstColon = key.indexOf(':');
      const secondColon = key.indexOf(':', firstColon + 1);
      if (firstColon === -1 || secondColon === -1) continue;
      const compId = key.slice(0, firstColon);
      const rawDiv = Number(key.slice(firstColon + 1, secondColon));
      const div = (rawDiv === 3 ? 3 : rawDiv === 2 ? 2 : 1) as 1 | 2 | 3;
      const normalizedName = key.slice(secondColon + 1).trim().toLowerCase();
      const baseTeam = findDefaultTeamForOverride(defaultComps, compId, div, normalizedName);
      if (baseTeam) {
        revertedMap.set(`${compId}:${normalizedName}`, baseTeam);
      }
    }

    if (revertedMap.size > 0) {
      const next = { ...working };
      Object.keys(next).forEach((compId) => {
        const comp = next[compId];
        if (!comp || typeof comp !== 'object') return;
        const restoreList = (list: any[]) => {
          if (!Array.isArray(list)) return list;
          let changed = false;
          const mapped = list.map((team: any) => {
            const norm = (team?.name || '').trim().toLowerCase();
            const base = revertedMap.get(`${compId}:${norm}`);
            if (!base) return team;
            changed = true;
            return {
              ...team,
              att: base.att,
              opp: base.opp,
              def: base.def,
              color1: base.color1 || team.color1,
              color2: base.color2 || team.color2
            };
          });
          return changed ? mapped : list;
        };
        const t1 = restoreList(comp.teams);
        const t2 = restoreList(comp.teams2);
        const t3 = restoreList(comp.teams3);
        if (t1 !== comp.teams || t2 !== comp.teams2 || t3 !== comp.teams3) {
          next[compId] = { ...comp, teams: t1, teams2: t2, teams3: t3 };
        }
      });
      working = next;
    }
  }

  return applyTeamOverridesToComps(working, nextOverrides || {});
}

