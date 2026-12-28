import { SEASON_KEY } from './leagueEngine';
import { getAutoFillData, getDefaultComps } from './knockoutEngine';
import { getNextWorldCupSeason, isWorldCupSeason } from './seasonCalendar';
import { getPresetStatsForTeam } from './teamStats';
import { sanitizeChampionsBracket, sanitizeEuropaLeagueTeams } from './championsSanitizer';
import { applyTeamOverridesToComps, type CustomTeamOverridesMap, type GameMode } from './saveSlots';

export function isAutostartRequested(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  } catch {
    return false;
  }
}

export function createDormantWorldCupComp(prevC2: any, seasonNumber: number) {
  return {
    id: 'C2',
    name: prevC2?.name || 'Copa del Mundo',
    type: 'cup',
    isWorldCup: true,
    teams: [],
    groups: [],
    bracket: null,
    matchday: 0,
    history: [],
    phase: 'Inactivo',
    showWinner: false,
    inactiveForSeason: true,
    nextWorldCupSeason: getNextWorldCupSeason(seasonNumber),
    championsHistory: prevC2?.championsHistory || []
  };
}

export function readInitialSeasonMeta(): { season: number; gameMode: GameMode } {
  try {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(SEASON_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return {
            season: Number(parsed.season) || 1,
            gameMode:
              parsed.gameMode === 'worldcup'
                ? 'worldcup'
                : parsed.gameMode === 'custom'
                  ? 'custom'
                  : 'technical'
          };
        }
      }
    }
  } catch {}
  return { season: 1, gameMode: 'technical' };
}

export function restoreCompsSnapshot(
  parsed: any,
  overrides: CustomTeamOverridesMap,
  preserveCareerTeamName?: string | null,
  seasonNumber: number = 1,
  gameMode: GameMode = 'technical'
) {
  const defaultComps = getDefaultComps();
  const wcAllowed = gameMode === 'worldcup' || isWorldCupSeason(seasonNumber);
  if (!parsed || typeof parsed !== 'object') {
    const fresh = applyTeamOverridesToComps(defaultComps, overrides);
    if (!wcAllowed) {
      fresh['C2'] = createDormantWorldCupComp(fresh['C2'], seasonNumber);
    }
    return fresh;
  }

  const merged: any = { ...defaultComps };
  const syncList = (list: any[], defaultList?: any[]) => {
    if (!Array.isArray(list)) return defaultList || [];
    if (defaultList && Array.isArray(defaultList) && defaultList.length > 0 && list.length !== defaultList.length) {
      return defaultList;
    }
    return list.map((t: any) => {
      if (t?.isCustom || (preserveCareerTeamName && t?.name === preserveCareerTeamName)) {
        return t;
      }
      const preset = getPresetStatsForTeam(t?.name);
      if (preset) {
        return {
          ...t,
          att: preset.att,
          opp: preset.opp,
          def: preset.def,
          color1: preset.color1 || t.color1,
          color2: preset.color2 || t.color2,
          league: preset.league || t.league
        };
      }
      return t;
    });
  };

  Object.keys(defaultComps).forEach(key => {
    if (parsed[key]) {
      const savedComp = parsed[key];
      if (key === 'C2' && !wcAllowed) {
        merged['C2'] = createDormantWorldCupComp(savedComp, seasonNumber);
        return;
      }
      const hasValidTeams1 = Array.isArray(savedComp.teams) && savedComp.teams.length > 0;
      const hasValidTeams2 = Array.isArray(savedComp.teams2) && savedComp.teams2.length > 0;
      const hasValidTeams3 = Array.isArray(savedComp.teams3) && savedComp.teams3.length > 0;

      const isUnstartedMisc =
        (key === 'L7' || key === 'L8' || key === 'L9' || key === 'L10') &&
        Number(savedComp.matchday || 0) === 0 &&
        Number(savedComp.matchday2 || 0) === 0 &&
        Number(savedComp.matchday3 || 0) === 0 &&
        (!Array.isArray(savedComp.history) || savedComp.history.length === 0) &&
        (!Array.isArray(savedComp.history2) || savedComp.history2.length === 0) &&
        (!Array.isArray(savedComp.history3) || savedComp.history3.length === 0) &&
        !(Array.isArray(savedComp.teams) && savedComp.teams.some((t: any) => t?.isCustom)) &&
        !(Array.isArray(savedComp.teams2) && savedComp.teams2.some((t: any) => t?.isCustom)) &&
        !(Array.isArray(savedComp.teams3) && savedComp.teams3.some((t: any) => t?.isCustom)) &&
        (!preserveCareerTeamName ||
          [...(defaultComps[key].teams || []), ...(defaultComps[key].teams2 || []), ...(defaultComps[key].teams3 || [])].some(
            (t: any) => t?.name === preserveCareerTeamName
          ));

      if (isUnstartedMisc) {
        merged[key] = { ...defaultComps[key], id: key };
        return;
      }

      merged[key] = {
        ...defaultComps[key],
        ...savedComp,
        teams: hasValidTeams1 ? syncList(savedComp.teams, defaultComps[key].teams) : defaultComps[key].teams,
        teams2: hasValidTeams2 ? syncList(savedComp.teams2, defaultComps[key].teams2) : defaultComps[key].teams2,
        teams3: hasValidTeams3 ? syncList(savedComp.teams3, defaultComps[key].teams3) : defaultComps[key].teams3,
        id: key
      };
    }
  });

  const hasValidSwissComp = (comp: any) =>
    Boolean(
      comp &&
        Array.isArray(comp.teams) &&
        comp.teams.length > 0 &&
        (comp.customFormat === 'swiss' ||
          comp.format === 'swiss' ||
          comp.phase === 'swiss' ||
          Array.isArray(comp.swissSchedule) ||
          Array.isArray(comp.bracket?.swissTopSeedIds))
    );

  const isUnstartedLegacyCup = (comp: any) =>
    Boolean(
      comp &&
        !hasValidSwissComp(comp) &&
        Number(comp.matchday || 0) === 0 &&
        (!Array.isArray(comp.history) || comp.history.length === 0)
    );

  if (!merged['C1']?.teams?.length || (!hasValidSwissComp(merged['C1']) && (!merged['C1']?.groups || isUnstartedLegacyCup(merged['C1'])))) {
    const clData = getAutoFillData('C1', merged);
    if (clData) {
      merged['C1'] = {
        ...defaultComps['C1'],
        ...merged['C1'],
        ...clData,
        id: 'C1',
        name: 'Champions League',
        type: 'cup'
      };
    }
  }
  if (merged['C1']?.bracket) {
    merged['C1'].bracket = sanitizeChampionsBracket(merged['C1'].bracket, merged['C1'].teams);
  }
  if (merged['C3']) {
    const needsUelInit =
      !merged['C3'].teams?.length ||
      isUnstartedLegacyCup(merged['C3']) ||
      (!hasValidSwissComp(merged['C3']) && (!merged['C3'].bracket || !merged['C3'].bracket.Dieciseisavos || merged['C3'].phase === 'groups'));
    if (needsUelInit) {
      const uelData = getAutoFillData('C3', merged);
      merged['C3'] = {
        ...defaultComps['C3'],
        ...merged['C3'],
        ...uelData,
        id: 'C3',
        name: 'UEFA Europa League',
        type: 'cup'
      };
    }
    if (!hasValidSwissComp(merged['C3'])) {
      merged['C3'] = sanitizeEuropaLeagueTeams(merged['C3'], merged['C1']);
    }
    if (merged['C3']?.bracket) {
      merged['C3'].bracket = sanitizeChampionsBracket(merged['C3'].bracket, merged['C3'].teams);
    }
  }
  if (!merged['C4']?.teams?.length || !hasValidSwissComp(merged['C4'])) {
    const ueclData = getAutoFillData('C4', merged);
    if (ueclData) {
      merged['C4'] = {
        ...defaultComps['C4'],
        ...merged['C4'],
        ...ueclData,
        id: 'C4',
        name: 'UEFA Conference League',
        type: 'cup'
      };
    }
  }
  if (merged['C4']?.bracket) {
    merged['C4'].bracket = sanitizeChampionsBracket(merged['C4'].bracket, merged['C4'].teams);
  }
  if (!wcAllowed) {
    merged['C2'] = createDormantWorldCupComp(merged['C2'], seasonNumber);
  } else if (!merged['C2']?.teams?.length || !merged['C2']?.groups) {
    const wcData = getAutoFillData('C2', merged);
    if (wcData) {
      merged['C2'] = {
        ...defaultComps['C2'],
        ...merged['C2'],
        ...wcData,
        id: 'C2',
        name: merged['C2']?.name || 'Copa del Mundo',
        type: 'cup',
        isWorldCup: true,
        inactiveForSeason: false,
        matchday: 0,
        history: [],
        phase: 'groups',
        bracket: null,
        showWinner: false
      };
    }
  } else if (merged['C2']) {
    merged['C2'] = {
      ...merged['C2'],
      inactiveForSeason: false
    };
  }

  if (parsed['CUSTOM'] && typeof parsed['CUSTOM'] === 'object') {
    merged['CUSTOM'] = {
      ...parsed['CUSTOM'],
      id: 'CUSTOM',
      isCustomTournament: true
    };
  }

  return applyTeamOverridesToComps(merged, overrides);
}
