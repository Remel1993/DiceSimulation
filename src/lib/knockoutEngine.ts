// Knockout tournaments engine (Champions League, Europa League, World Cup) - offline-ready
import { PRESETS, PRESETS_2, PRESETS_3 } from '@/lib/presets';
import { getAuthenticTeamStats } from '@/lib/teamStats';
import { extractChampionsRepescados } from '@/lib/championsSanitizer';
import { ALL_WORLD_CUP_TEAMS, buildDynamicWCPool } from '@/lib/worldCup';
import { isLeagueFinished, buildStandingsSnapshot, sortStandings } from '@/lib/leagueEngine';
import { NATIONAL_CUP_CONFIGS, NATIONAL_CUP_IDS, buildNationalCupFromLeague, buildSeedOrder } from '@/lib/nationalCups';
import { CLUB_HISTORY } from '@/lib/teamHistory';
import { normalizeTeamCodeKey } from '@/lib/teamCodes';
import { generateSwissPots, generateSwissSchedule } from '@/lib/swissEngine';

const EUROPEAN_LEAGUE_CONFIGS = [
  { id: 'L1', country: 'España', code: 'ES', clQuota: 5, uelQuota: 5, ueclQuota: 5 },
  { id: 'L3', country: 'Inglaterra', code: 'EN', clQuota: 5, uelQuota: 5, ueclQuota: 5 },
  { id: 'L2', country: 'Italia', code: 'IT', clQuota: 5, uelQuota: 5, ueclQuota: 5 },
  { id: 'L4', country: 'Alemania', code: 'DE', clQuota: 5, uelQuota: 5, ueclQuota: 4 },
  { id: 'L6', country: 'Francia', code: 'FR', clQuota: 4, uelQuota: 4, ueclQuota: 5 },
  { id: 'L5', country: 'Países Bajos', code: 'NL', clQuota: 3, uelQuota: 3, ueclQuota: 4 },
  { id: 'L7', country: 'Miscelánea A', code: 'MI', clQuota: 5, uelQuota: 5, ueclQuota: 4 },
  { id: 'L8', country: 'Miscelánea B', code: 'MB', clQuota: 4, uelQuota: 4, ueclQuota: 4 }
];

const getLeagueSourceRanking = (compsState: any, compKey: string, fallbackCode: string) => {
  const comp = compsState?.[compKey];
  if (comp && Array.isArray(comp.teams) && comp.teams.length > 0) {
    if (isLeagueFinished(comp)) {
      return { origin: 'real', table: buildStandingsSnapshot(comp.teams), teams: comp.teams };
    }
    if (Array.isArray(comp.previousStandings) && comp.previousStandings.length > 0) {
      return { origin: 'previous', table: comp.previousStandings, teams: comp.teams };
    }
    const sim = [...comp.teams].sort((a, b) => {
      const authA = getAuthenticTeamStats(a);
      const authB = getAuthenticTeamStats(b);
      const pA = (authA.att || 1) + (authA.opp || 1) + (authA.def || 1);
      const pB = (authB.att || 1) + (authB.opp || 1) + (authB.def || 1);
      return pB - pA;
    });
    return {
      origin: 'sim',
      table: buildStandingsSnapshot(sim.map((t, i) => ({ ...t, pts: 1000 - i }))),
      teams: comp.teams
    };
  }
  const fallbackTeams = (PRESETS[fallbackCode] || []).map((t, i) => ({ ...t, id: i + 1 }));
  return {
    origin: 'sim',
    table: buildStandingsSnapshot(fallbackTeams.map((t, i) => ({ ...t, pts: 1000 - i }))),
    teams: fallbackTeams
  };
};

const wrapEuropeanClub = (raw: any, cfg: { country: string; code: string }, rank: number, origin: string) => {
  const auth = getAuthenticTeamStats(raw);
  const hasValidLiveStats =
    Number.isFinite(Number(raw?.att)) && Number(raw?.att) > 0 &&
    Number.isFinite(Number(raw?.opp)) && Number(raw?.opp) > 0 &&
    Number.isFinite(Number(raw?.def)) && Number(raw?.def) > 0;
  return {
    ...raw,
    att: hasValidLiveStats ? Number(raw.att) : auth.att,
    opp: hasValidLiveStats ? Number(raw.opp) : auth.opp,
    def: hasValidLiveStats ? Number(raw.def) : auth.def,
    color1: auth.color1 || raw.color1,
    color2: auth.color2 || raw.color2,
    isFlag: raw.isFlag ?? false,
    league: cfg.code,
    leagueRank: rank,
    originCountry: cfg.country,
    clOrigin: `${cfg.country} (${rank}.º puesto)`,
    clProvisional: origin === 'sim'
  };
};

const buildSwissEuropeanCompetition = (pool: any[], forceNames: string[] = [], matchdays: 6 | 8 = 8) => {
  const rules = {
    size: 36 as const,
    matchdays,
    twoLegged: true,
    avoidSameCountry: true
  };
  const initialized = pool.slice(0, 36).map((t, i) => ({
    ...t,
    id: i + 1,
    p: 0,
    w: 0,
    d: 0,
    l: 0,
    gf: 0,
    ga: 0,
    pts: 0
  }));
  const generated = generateSwissSchedule(initialized, rules, { randomize: true });
  const swissPots = generated.pots;
  const swissSchedule = generated.schedule;
  const forcedMatch = (forceNames || [])
    .map((fn) => initialized.find((t) => t.name === fn))
    .find(Boolean);

  return {
    teams: initialized,
    customFormat: 'swiss' as const,
    format: 'swiss' as const,
    swissRules: rules,
    swissPots,
    swissSchedule,
    groupMatchdays: matchdays,
    groups: null,
    bracket: null,
    phase: 'swiss',
    matchday: 0,
    history: [],
    showWinner: false,
    userTeamId: forcedMatch ? forcedMatch.id : (initialized[0]?.id || 1)
  };
};

const buildUELPool = (compsState: any, forceNames: string[] = []) => {
  const clTeams = Array.isArray(compsState?.C1?.teams) && compsState.C1.teams.length > 0
    ? compsState.C1.teams
    : buildCLPool(compsState);
  const excludeNames = new Set<string>(
    clTeams
      .map((t: any) => String(t?.name || '').trim())
      .filter(Boolean)
  );
  const forcedSet = new Set<string>((forceNames || []).map((n) => String(n || '').trim()).filter(Boolean));
  const pool: any[] = [];
  const seen = new Set<string>();
  const overflowByLeague: any[] = [];

  EUROPEAN_LEAGUE_CONFIGS.forEach((cfg) => {
    const src = getLeagueSourceRanking(compsState, cfg.id, cfg.code);
    const ranked = src.table.map((row: any, idx: number) => {
      const live = src.teams.find((t: any) => t.id === row.id) || src.teams.find((t: any) => t.name === row.name);
      return wrapEuropeanClub(live || row, cfg, idx + 1, src.origin);
    });

    const eligible = ranked.filter((t: any) => t?.name && (!excludeNames.has(t.name) || forcedSet.has(t.name)));
    let picked = eligible.slice(0, cfg.uelQuota);

    // Garantizar presencia de clubes forzados (ej. Modo Carrera)
    forcedSet.forEach((fn) => {
      const found = ranked.find((t: any) => t.name === fn);
      if (found && !picked.some((t: any) => t.name === fn)) {
        if (picked.length >= cfg.uelQuota && picked.length > 0) {
          picked[picked.length - 1] = found;
        } else {
          picked.push(found);
        }
      }
    });

    picked.forEach((t: any) => {
      if (t?.name && !seen.has(t.name)) {
        seen.add(t.name);
        pool.push({ ...t, isRepesca: false });
      }
    });
    eligible.slice(cfg.uelQuota).forEach((t: any) => {
      if (t?.name && !seen.has(t.name)) {
        overflowByLeague.push({ ...t, isRepesca: false });
      }
    });
  });

  for (const extra of overflowByLeague) {
    if (pool.length >= 36) break;
    if (extra?.name && !seen.has(extra.name)) {
      seen.add(extra.name);
      pool.push(extra);
    }
  }

  return pool.slice(0, 36);
};

// Genera los 36 clubes y el formato moderno UEFA Fase de Liga (suizo) para la UEFA Europa League:
// - 36 clubes clasificados de las 8 ligas europeas (excluyendo los 36 de Champions League)
// - 8 jornadas únicas (4 local / 4 visitante), 4 bombos de 9
// - 1º–8º directos a Octavos de Final, 9º–24º Play-offs (ida y vuelta), 25º–36º eliminados
export const buildUELKnockout = (compsState: any, forceNames: string[] = []) => {
  const pool = buildUELPool(compsState, forceNames);
  return buildSwissEuropeanCompetition(pool, forceNames, 8);
};

export const buildUECLPool = (compsState: any, forceNames: string[] = []) => {
  const clTeams = Array.isArray(compsState?.C1?.teams) && compsState.C1.teams.length > 0
    ? compsState.C1.teams
    : buildCLPool(compsState);
  const uelTeams = Array.isArray(compsState?.C3?.teams) && compsState.C3.teams.length > 0
    ? compsState.C3.teams
    : buildUELPool({ ...compsState, C1: { teams: clTeams } });
  const excludeNames = new Set<string>(
    [...clTeams, ...uelTeams]
      .map((t: any) => String(t?.name || '').trim())
      .filter(Boolean)
  );
  const forcedSet = new Set<string>((forceNames || []).map((n) => String(n || '').trim()).filter(Boolean));
  const pool: any[] = [];
  const seen = new Set<string>();
  const overflowByLeague: any[] = [];

  EUROPEAN_LEAGUE_CONFIGS.forEach((cfg) => {
    const src = getLeagueSourceRanking(compsState, cfg.id, cfg.code);
    const ranked = src.table.map((row: any, idx: number) => {
      const live = src.teams.find((t: any) => t.id === row.id) || src.teams.find((t: any) => t.name === row.name);
      return wrapEuropeanClub(live || row, cfg, idx + 1, src.origin);
    });

    const eligible = ranked.filter((t: any) => t?.name && (!excludeNames.has(t.name) || forcedSet.has(t.name)));
    let picked = eligible.slice(0, cfg.ueclQuota);

    forcedSet.forEach((fn) => {
      const found = ranked.find((t: any) => t.name === fn);
      if (found && !picked.some((t: any) => t.name === fn)) {
        if (picked.length >= cfg.ueclQuota && picked.length > 0) {
          picked[picked.length - 1] = found;
        } else {
          picked.push(found);
        }
      }
    });

    picked.forEach((t: any) => {
      if (t?.name && !seen.has(t.name)) {
        seen.add(t.name);
        pool.push({ ...t, isRepesca: false });
      }
    });
    eligible.slice(cfg.ueclQuota).forEach((t: any) => {
      if (t?.name && !seen.has(t.name)) {
        overflowByLeague.push({ ...t, isRepesca: false });
      }
    });
  });

  for (const extra of overflowByLeague) {
    if (pool.length >= 36) break;
    if (extra?.name && !seen.has(extra.name)) {
      seen.add(extra.name);
      pool.push(extra);
    }
  }

  return pool.slice(0, 36);
};

// Genera los 36 clubes y el formato oficial UEFA Fase de Liga (suizo, 6 jornadas) para la UEFA Conference League:
// - 36 clubes distintos (excluyendo Champions y Europa League)
// - 6 jornadas únicas (3 local / 3 visitante), 4 bombos de 9
// - 1º–8º directos a Octavos de Final, 9º–24º Play-offs (ida y vuelta), 25º–36º eliminados
export const buildUECLKnockout = (compsState: any, forceNames: string[] = []) => {
  const pool = buildUECLPool(compsState, forceNames);
  return buildSwissEuropeanCompetition(pool, forceNames, 6);
};

export const buildCLPool = (compsState: any, forceNames: string[] = [], targetSize: number = 36) => {
  const pool: any[] = [];
  const seen = new Set<string>();
  const overflow: any[] = [];

  EUROPEAN_LEAGUE_CONFIGS.forEach((cfg) => {
    const src = getLeagueSourceRanking(compsState, cfg.id, cfg.code);
    const ranked = src.table.map((row: any, idx: number) => {
      const live = src.teams.find((t: any) => t.id === row.id) || src.teams.find((t: any) => t.name === row.name);
      return wrapEuropeanClub(live || row, cfg, idx + 1, src.origin);
    });

    const quota = targetSize >= 36 ? cfg.clQuota : Math.min(4, cfg.clQuota);
    const leagueQualified = ranked.slice(0, quota);

    (forceNames || []).forEach((forcedName: string) => {
      if (!forcedName) return;
      const foundInLeague = (src.teams || []).find((t: any) => t.name === forcedName);
      if (foundInLeague && !leagueQualified.some((t: any) => t.name === forcedName)) {
        const forcedWrapped = wrapEuropeanClub(foundInLeague, cfg, quota, src.origin);
        if (leagueQualified.length >= quota && leagueQualified.length > 0) {
          leagueQualified[quota - 1] = forcedWrapped;
        } else {
          leagueQualified.push(forcedWrapped);
        }
      }
    });

    leagueQualified.forEach((t: any) => {
      if (t && t.name && !seen.has(t.name)) {
        seen.add(t.name);
        pool.push(t);
      }
    });

    ranked.slice(quota).forEach((t: any) => {
      if (t && t.name && !seen.has(t.name)) {
        overflow.push(t);
      }
    });
  });

  for (const extra of overflow) {
    if (pool.length >= targetSize) break;
    if (extra?.name && !seen.has(extra.name)) {
      seen.add(extra.name);
      pool.push(extra);
    }
  }

  return pool.slice(0, targetSize);
};

const WC_REGION_LABELS: Record<string, string> = {
  EU: 'UEFA',
  SA: 'CONMEBOL',
  NA: 'CONCACAF',
  AF: 'CAF',
  AS: 'AFC',
  OC: 'OFC'
};

export interface GroupConstraintConflict {
  group: string;
  region: string;
  label: string;
  count: number;
  limit: number;
}

const LEAGUE_COUNTRY_LABELS: Record<string, string> = {
  ES: 'España',
  EN: 'Inglaterra',
  IT: 'Italia',
  DE: 'Alemania',
  FR: 'Francia',
  NL: 'Países Bajos'
};

const COUNTRY_CODE_LABELS: Record<string, string> = {
  ES: 'España', ESP: 'España',
  IT: 'Italia', ITA: 'Italia',
  EN: 'Inglaterra', ENG: 'Inglaterra', GBR: 'Reino Unido', UK: 'Reino Unido',
  DE: 'Alemania', GER: 'Alemania', DEU: 'Alemania',
  NL: 'Países Bajos', NED: 'Países Bajos', NLD: 'Países Bajos',
  FR: 'Francia', FRA: 'Francia',
  PT: 'Portugal', POR: 'Portugal', PRT: 'Portugal',
  TR: 'Turquía', TUR: 'Turquía',
  BE: 'Bélgica', BEL: 'Bélgica',
  CZ: 'República Checa', CZE: 'República Checa',
  SC: 'Escocia', SCO: 'Escocia',
  GR: 'Grecia', GRE: 'Grecia',
  DK: 'Dinamarca', DEN: 'Dinamarca', DNK: 'Dinamarca',
  AT: 'Austria', AUT: 'Austria',
  CH: 'Suiza', SUI: 'Suiza', CHE: 'Suiza',
  HR: 'Croacia', CRO: 'Croacia', HRV: 'Croacia',
  RS: 'Serbia', SRB: 'Serbia',
  UA: 'Ucrania', UKR: 'Ucrania',
  PL: 'Polonia', POL: 'Polonia',
  NO: 'Noruega', NOR: 'Noruega',
  SE: 'Suecia', SWE: 'Suecia',
  HU: 'Hungría', HUN: 'Hungría',
  RO: 'Rumania', ROU: 'Rumania',
  BG: 'Bulgaria', BGR: 'Bulgaria',
  AZ: 'Azerbaiyán', AZE: 'Azerbaiyán',
  SK: 'Eslovaquia', SVK: 'Eslovaquia',
  IL: 'Israel', ISR: 'Israel',
  KZ: 'Kazajistán', KAZ: 'Kazajistán',
  MD: 'Moldavia', MDA: 'Moldavia',
  CY: 'Chipre', CYP: 'Chipre'
};

// Resuelve el país real del club para la protección de bombos de Champions League.
// En las 6 ligas nacionales (ES, EN, IT, DE, FR, NL) manda la federación de la liga
// (ej. AS Monaco juega por Francia, FC Andorra por España, Swansea/Wrexham/Cardiff por Inglaterra).
// En Miscelánea A/B (MI/MB) se obtiene el país real desde CLUB_HISTORY o metadatos del club,
// evitando cruces del mismo país entre MI y MB (ej. Galatasaray y Fenerbahçe -> Turquía).
export const getClubCountryInfo = (team: any): { key: string; label: string } | null => {
  if (!team) return null;
  const leagueCode = String(team.league || '').trim().toUpperCase();
  if (leagueCode && LEAGUE_COUNTRY_LABELS[leagueCode]) {
    const label = LEAGUE_COUNTRY_LABELS[leagueCode];
    return { key: normalizeTeamCodeKey(label), label };
  }
  const nameKey = normalizeTeamCodeKey(String(team.name || ''));
  const historyRow = nameKey ? CLUB_HISTORY[nameKey] : null;
  if (historyRow && historyRow[1]) {
    const label = historyRow[1];
    return { key: normalizeTeamCodeKey(label), label };
  }
  const rawCountry = String(team.country || '').trim();
  if (rawCountry && !['WC', 'EU'].includes(rawCountry.toUpperCase())) {
    const label = COUNTRY_CODE_LABELS[rawCountry.toUpperCase()] || rawCountry;
    return { key: normalizeTeamCodeKey(label), label };
  }
  const originCountry = String(team.originCountry || '').trim();
  if (
    originCountry &&
    !/^miscel[aá]nea/i.test(originCountry) &&
    !/^europa$/i.test(originCountry) &&
    !/^internacional$/i.test(originCountry)
  ) {
    return { key: normalizeTeamCodeKey(originCountry), label: originCountry };
  }
  return null;
};

const hasSameClubCountry = (a: any, b: any): boolean => {
  const cA = getClubCountryInfo(a);
  const cB = getClubCountryInfo(b);
  return Boolean(cA && cB && cA.key === cB.key);
};

const detectPoolConstraintImpossibility = (pool: any[], isWC?: boolean) => {
  const sample = (Array.isArray(pool) ? pool : []).slice(0, 32);
  if (isWC) {
    const counts: Record<string, number> = {};
    sample.forEach((t) => {
      const reg = t?.region || 'EU';
      counts[reg] = (counts[reg] || 0) + 1;
    });
    const excessRegions = Object.entries(counts)
      .map(([region, count]) => ({
        region,
        label: WC_REGION_LABELS[region] || region,
        count,
        limit: region === 'EU' ? 16 : 8
      }))
      .filter((item) => item.count > item.limit);
    return {
      impossible: excessRegions.length > 0,
      excessRegions
    };
  }

  const countryCounts: Record<string, { label: string; count: number }> = {};
  const leagueCounts: Record<string, { count: number; uniqueCountries: Set<string> }> = {};
  sample.forEach((t) => {
    const cInfo = getClubCountryInfo(t);
    if (cInfo) {
      const entry = countryCounts[cInfo.key] || { label: cInfo.label, count: 0 };
      entry.count += 1;
      countryCounts[cInfo.key] = entry;
    }
    const lg = t?.league;
    if (lg) {
      const entry = leagueCounts[lg] || { count: 0, uniqueCountries: new Set<string>() };
      entry.count += 1;
      if (cInfo) entry.uniqueCountries.add(cInfo.key);
      leagueCounts[lg] = entry;
    }
  });
  const excessRegions = [
    ...Object.entries(countryCounts)
      .map(([key, info]) => ({
        region: key,
        label: info.label,
        count: info.count,
        limit: 8
      }))
      .filter((item) => item.count > item.limit),
    ...Object.entries(leagueCounts)
      .filter(([, info]) => info.count > 8 && info.uniqueCountries.size > 1)
      .map(([league, info]) => ({
        region: league,
        label: league,
        count: info.count,
        limit: 8
      }))
  ];
  return {
    impossible: excessRegions.length > 0,
    excessRegions
  };
};

const analyzeGroupConstraints = (groups: any[][], isWC?: boolean): GroupConstraintConflict[] => {
  const conflicts: GroupConstraintConflict[] = [];
  groups.forEach((group, idx) => {
    const groupName = 'Grupo ' + String.fromCharCode(65 + idx);
    if (isWC) {
      const regCounts: Record<string, number> = {};
      (group || []).forEach((t) => {
        const reg = t?.region || 'EU';
        regCounts[reg] = (regCounts[reg] || 0) + 1;
      });
      Object.entries(regCounts).forEach(([region, count]) => {
        const limit = region === 'EU' ? 2 : 1;
        if (count > limit) {
          conflicts.push({
            group: groupName,
            region,
            label: WC_REGION_LABELS[region] || region,
            count,
            limit
          });
        }
      });
    } else {
      const countryCounts: Record<string, { label: string; count: number }> = {};
      const leagueCounts: Record<string, { count: number; uniqueCountries: Set<string> }> = {};
      (group || []).forEach((t) => {
        const cInfo = getClubCountryInfo(t);
        if (cInfo) {
          const entry = countryCounts[cInfo.key] || { label: cInfo.label, count: 0 };
          entry.count += 1;
          countryCounts[cInfo.key] = entry;
        }
        const lg = t?.league;
        if (lg) {
          const entry = leagueCounts[lg] || { count: 0, uniqueCountries: new Set<string>() };
          entry.count += 1;
          if (cInfo) entry.uniqueCountries.add(cInfo.key);
          leagueCounts[lg] = entry;
        }
      });
      Object.entries(countryCounts).forEach(([countryKey, { label, count }]) => {
        if (count > 1) {
          conflicts.push({
            group: groupName,
            region: countryKey,
            label,
            count,
            limit: 1
          });
        }
      });
      Object.entries(leagueCounts).forEach(([league, { count, uniqueCountries }]) => {
        // Evita duplicar conflictos de ligas nacionales donde todos los clubes ya comparten país
        if (count > 1 && uniqueCountries.size > 1) {
          conflicts.push({
            group: groupName,
            region: league,
            label: league,
            count,
            limit: 1
          });
        }
      });
    }
  });
  return conflicts;
};

const assignMinConflictGroups = (basePots: any[][], isWC?: boolean, randomize: boolean = true): any[][] => {
  const groups: any[][] = Array.from({ length: 8 }, () => []);
  const allTeams = basePots.flat();
  const regionTotals: Record<string, number> = {};
  const countryTotals: Record<string, number> = {};
  allTeams.forEach((t) => {
    const key = isWC ? (t?.region || 'EU') : (t?.league || '');
    if (key) regionTotals[key] = (regionTotals[key] || 0) + 1;
    if (!isWC) {
      const cKey = getClubCountryInfo(t)?.key;
      if (cKey) countryTotals[cKey] = (countryTotals[cKey] || 0) + 1;
    }
  });

  for (let potIdx = 0; potIdx < 4; potIdx++) {
    const pot = [...(basePots[potIdx] || [])];
    if (randomize) {
      pot.sort(() => Math.random() - 0.5);
    }
    // Place harder-to-fit (non-EU / high-frequency) teams earlier within the pot
    pot.sort((a, b) => {
      if (isWC) {
        const regA = a?.region || 'EU';
        const regB = b?.region || 'EU';
        const prioA = regA === 'EU' ? 0 : (regionTotals[regA] || 0) + 10;
        const prioB = regB === 'EU' ? 0 : (regionTotals[regB] || 0) + 10;
        return prioB - prioA;
      }
      const cA = countryTotals[getClubCountryInfo(a)?.key || ''] || 0;
      const cB = countryTotals[getClubCountryInfo(b)?.key || ''] || 0;
      if (cB !== cA) return cB - cA;
      const lA = regionTotals[a?.league || ''] || 0;
      const lB = regionTotals[b?.league || ''] || 0;
      return lB - lA;
    });

    for (const team of pot) {
      const candidateIndices = [0, 1, 2, 3, 4, 5, 6, 7].filter((gIdx) => groups[gIdx].length === potIdx);
      if (randomize) {
        candidateIndices.sort(() => Math.random() - 0.5);
      }
      let bestGIdx = candidateIndices[0] ?? 0;
      let bestPenalty = Infinity;

      for (const gIdx of candidateIndices) {
        let penalty = 0;
        if (isWC) {
          const reg = team?.region || 'EU';
          const regCount = groups[gIdx].filter((t) => (t?.region || 'EU') === reg).length;
          if (reg === 'EU') {
            penalty = regCount >= 2 ? (regCount - 1) * 1000 : regCount * 10;
          } else {
            penalty = regCount >= 1 ? regCount * 1000 : 0;
          }
        } else {
          const sameCountry = groups[gIdx].filter((t) => hasSameClubCountry(t, team)).length;
          const lg = team?.league;
          const sameLeague = lg ? groups[gIdx].filter((t) => t?.league === lg).length : 0;
          penalty = sameCountry * 10000 + sameLeague * 1000;
        }
        if (penalty < bestPenalty) {
          bestPenalty = penalty;
          bestGIdx = gIdx;
        }
      }

      groups[bestGIdx].push(team);
    }
  }

  return groups;
};

export const drawKnockoutGroups = (pool: any[], isWC?: boolean, randomize: boolean = true) => {
  const leagueCodeMap: Record<string, string> = { L1: 'ES', L2: 'IT', L3: 'EN', L4: 'DE', L5: 'NL', L6: 'FR', L7: 'MI', L8: 'MB' };
  
  const normalizedPool = pool.map((t) => ({
    ...t,
    league: t.league || leagueCodeMap[t.compId] || 'EU',
    p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0
  }));

  const sortedPool = [...normalizedPool].sort((a, b) => {
    const powerA = (a.att || 1) + (a.opp || 1) + (a.def || 1);
    const powerB = (b.att || 1) + (b.opp || 1) + (b.def || 1);
    if (powerB !== powerA) return powerB - powerA;
    return (b.pts || 0) - (a.pts || 0);
  });

  const basePots = [
    sortedPool.slice(0, 8),
    sortedPool.slice(8, 16),
    sortedPool.slice(16, 24),
    sortedPool.slice(24, 32)
  ];

  const impossibility = detectPoolConstraintImpossibility(sortedPool, isWC);
  let finalGroups: any[][] | null = null;
  const maxAttempts = randomize ? 250 : 1;

  if (!impossibility.impossible) {
    if (isWC) {
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const pots = basePots.map(pot => randomize ? [...pot].sort(() => Math.random() - 0.5) : [...pot]);
        const groups: any[][] = Array.from({ length: 8 }, () => []);
        let steps = 0;
        const solveWC = (potIdx: number, teamIdx: number): boolean => {
          if (++steps > 5000) return false;
          if (potIdx === 4) return true;
          if (teamIdx === 8) return solveWC(potIdx + 1, 0);
          const team = pots[potIdx][teamIdx];
          const teamRegion = team?.region || 'EU';
          const validGroupIndices = [0, 1, 2, 3, 4, 5, 6, 7]
            .filter(gIdx => groups[gIdx].length === potIdx)
            .filter(gIdx => {
              const regCount = groups[gIdx].filter(t => (t?.region || 'EU') === teamRegion).length;
              if (teamRegion === 'EU' && regCount >= 2) return false;
              if (teamRegion !== 'EU' && regCount >= 1) return false;
              return true;
            });
          if (randomize) {
            validGroupIndices.sort(() => Math.random() - 0.5);
          }
          for (const gIdx of validGroupIndices) {
            groups[gIdx].push(team);
            if (solveWC(potIdx, teamIdx + 1)) return true;
            groups[gIdx].pop();
          }
          return false;
        };
        if (solveWC(0, 0)) {
          finalGroups = groups;
          break;
        }
      }
    } else {
      const runCLDraw = (avoidSameLeague: boolean, avoidSameCountry: boolean): any[][] | null => {
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
          const pots = basePots.map(pot => randomize ? [...pot].sort(() => Math.random() - 0.5) : [...pot]);
          const groups: any[][] = Array.from({ length: 8 }, () => []);
          let steps = 0;
          const solveCL = (potIdx: number, teamIdx: number): boolean => {
            if (++steps > 15000) return false;
            if (potIdx === 4) return true;
            if (teamIdx === 8) return solveCL(potIdx + 1, 0);
            const team = pots[potIdx][teamIdx];
            const validGroupIndices = [0, 1, 2, 3, 4, 5, 6, 7]
              .filter(gIdx => groups[gIdx].length === potIdx)
              .filter(gIdx => !groups[gIdx].some(existing => {
                if (avoidSameCountry && hasSameClubCountry(existing, team)) return true;
                if (avoidSameLeague && existing.league && team.league && existing.league === team.league) return true;
                return false;
              }));
            if (randomize) {
              validGroupIndices.sort(() => Math.random() - 0.5);
            }
            for (const gIdx of validGroupIndices) {
              groups[gIdx].push(team);
              if (solveCL(potIdx, teamIdx + 1)) return true;
              groups[gIdx].pop();
            }
            return false;
          };
          if (solveCL(0, 0)) {
            return groups;
          }
        }
        return null;
      };
      // Prioridad 1: evitar tanto el mismo país real como la misma liga de origen (incluida separación MI/MB).
      // Prioridad 2: si por forma de bombos no cabe todo a la vez, priorizar siempre no juntar equipos del mismo país.
      finalGroups = runCLDraw(true, true) || runCLDraw(false, true);
    }
  }

  if (!finalGroups) {
    finalGroups = assignMinConflictGroups(basePots, isWC, randomize);
  }

  finalGroups = finalGroups.map(group =>
    [...group].sort((a, b) => {
      const pA = (a.att || 1) + (a.opp || 1) + (a.def || 1);
      const pB = (b.att || 1) + (b.opp || 1) + (b.def || 1);
      return pB - pA;
    })
  );

  const confederationConflicts = analyzeGroupConstraints(finalGroups, isWC);
  const regionalSeparationRespected = confederationConflicts.length === 0;
  let drawWarning: string | null = null;

  if (!regionalSeparationRespected) {
    if (isWC && impossibility.impossible) {
      const detail = impossibility.excessRegions
        .map((r) => `${r.label}: ${r.count}/${r.limit} máx.`)
        .join(', ');
      drawWarning = `No es matemáticamente posible separar confederaciones en 8 grupos (${detail}). Se aplicó el sorteo con menor coincidencia regional posible.`;
    } else if (isWC) {
      drawWarning = 'La distribución actual de bombos impide evitar todas las coincidencias regionales; se aplicó la asignación con menor conflicto.';
    } else if (impossibility.impossible) {
      const detail = impossibility.excessRegions
        .map((r) => `${r.label}: ${r.count}/${r.limit} máx.`)
        .join(', ');
      drawWarning = `No es posible separar todos los clubes por país/liga en 8 grupos (${detail}). Se aplicó el sorteo con menor coincidencia.`;
    } else {
      drawWarning = 'Algunos grupos comparten país o liga de origen por restricción de bombos.';
    }
  }

  const allTeams = finalGroups.flat();
  const reindexedTeams = allTeams.map((t, idx) => ({ ...t, id: idx + 1, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }));
  let cursor = 0;
  const formattedGroups = finalGroups.map((g, i) => {
    const groupTeamIds: number[] = [];
    for (let k = 0; k < g.length; k++) {
      groupTeamIds.push(reindexedTeams[cursor].id);
      cursor++;
    }
    return {
      name: 'Grupo ' + String.fromCharCode(65 + i),
      teamIds: groupTeamIds
    };
  });

  return {
    teams: reindexedTeams,
    groups: formattedGroups,
    matchday: 0,
    history: [],
    phase: 'groups',
    showWinner: false,
    disqualified: false,
    userTeamId: reindexedTeams[0]?.id || 1,
    bracket: null,
    participantsFrozen: true,
    participantsLockedAt: Date.now(),
    participantsSources: reindexedTeams.map(t => ({
      name: t.name,
      origin: t.clOrigin || 'preset',
      provisional: !!t.clProvisional
    })),
    regionalSeparationRespected,
    confederationImpossible: impossibility.impossible,
    confederationConflicts,
    drawWarning
  };
};

export const syncKnockoutGroupsAfterTeamEdit = ({
  prevDraft,
  nextTeams,
  isWC,
  forceRedraw = false,
  randomize = true
}: {
  prevDraft: any;
  nextTeams: any[];
  isWC: boolean;
  forceRedraw?: boolean;
  randomize?: boolean;
}) => {
  const safeTeams = Array.isArray(nextTeams) ? nextTeams : [];
  const teamById = new Map<any, any>();
  safeTeams.forEach((t) => {
    if (t && t.id != null) teamById.set(t.id, t);
  });

  const prevUserTeam = prevDraft?.userTeamId != null
    ? (prevDraft?.teams || []).find((t: any) => t?.id === prevDraft.userTeamId)
    : null;
  const prevCareerTeam = prevDraft?.careerTeamName
    ? { name: prevDraft.careerTeamName }
    : (prevDraft?.careerTeamId != null
      ? (prevDraft?.teams || []).find((t: any) => t?.id === prevDraft.careerTeamId)
      : null);

  const cleanedGroups = Array.isArray(prevDraft?.groups)
    ? prevDraft.groups.map((g: any) => ({
        ...g,
        teamIds: Array.isArray(g?.teamIds)
          ? g.teamIds.filter((id: any) => teamById.has(id))
          : []
      }))
    : [];

  if (safeTeams.length !== 32) {
    const keptUser = prevDraft?.userTeamId != null && teamById.has(prevDraft.userTeamId)
      ? prevDraft.userTeamId
      : (safeTeams[0]?.id ?? null);
    const keptCareer = prevCareerTeam?.name
      ? safeTeams.find((t) => String(t?.name || '').toLowerCase() === String(prevCareerTeam.name).toLowerCase()) || null
      : null;

    return {
      teams: safeTeams,
      groups: cleanedGroups,
      userTeamId: keptUser,
      careerTeamId: keptCareer ? keptCareer.id : null,
      careerTeamName: keptCareer ? keptCareer.name : (prevDraft?.careerTeamName ?? null),
      drawWarning: null as string | null,
      regionalSeparationRespected: null as boolean | null,
      confederationImpossible: false,
      confederationConflicts: [] as GroupConstraintConflict[]
    };
  }

  const assignedIds = new Set<any>();
  const hasEightValidGroups =
    cleanedGroups.length === 8 &&
    cleanedGroups.every((g: any) => Array.isArray(g.teamIds) && g.teamIds.length === 4);
  if (hasEightValidGroups) {
    cleanedGroups.forEach((g: any) => g.teamIds.forEach((id: any) => assignedIds.add(id)));
  }
  const allTeamsCovered = hasEightValidGroups && assignedIds.size === 32 && safeTeams.every((t) => assignedIds.has(t.id));

  const currentConflicts = allTeamsCovered
    ? analyzeGroupConstraints(
        cleanedGroups.map((g: any) => g.teamIds.map((id: any) => teamById.get(id)).filter(Boolean)),
        isWC
      )
    : [];

  if (!forceRedraw && allTeamsCovered && currentConflicts.length === 0) {
    const keptUser = prevDraft?.userTeamId != null && teamById.has(prevDraft.userTeamId)
      ? prevDraft.userTeamId
      : (safeTeams[0]?.id ?? 1);
    const keptCareer = prevCareerTeam?.name
      ? safeTeams.find((t) => String(t?.name || '').toLowerCase() === String(prevCareerTeam.name).toLowerCase()) || null
      : null;

    return {
      teams: safeTeams,
      groups: cleanedGroups,
      userTeamId: keptUser,
      careerTeamId: keptCareer ? keptCareer.id : null,
      careerTeamName: keptCareer ? keptCareer.name : (prevDraft?.careerTeamName ?? null),
      drawWarning: null as string | null,
      regionalSeparationRespected: true,
      confederationImpossible: false,
      confederationConflicts: [] as GroupConstraintConflict[]
    };
  }

  const drawData = drawKnockoutGroups(safeTeams, isWC, randomize);
  const remappedUser = prevUserTeam?.name
    ? drawData.teams.find((t: any) => String(t?.name || '').toLowerCase() === String(prevUserTeam.name).toLowerCase()) || null
    : null;
  const remappedCareer = prevCareerTeam?.name
    ? drawData.teams.find((t: any) => String(t?.name || '').toLowerCase() === String(prevCareerTeam.name).toLowerCase()) || null
    : null;

  return {
    teams: drawData.teams,
    groups: drawData.groups,
    userTeamId: remappedUser ? remappedUser.id : (drawData.teams[0]?.id || 1),
    careerTeamId: remappedCareer ? remappedCareer.id : null,
    careerTeamName: remappedCareer ? remappedCareer.name : (prevDraft?.careerTeamName ?? null),
    drawWarning: drawData.drawWarning,
    regionalSeparationRespected: drawData.regionalSeparationRespected,
    confederationImpossible: drawData.confederationImpossible,
    confederationConflicts: drawData.confederationConflicts
  };
};

export const getAutoFillData = (compId: string, compsState: any, forceNames: string[] = []) => {
  const isWC = compId === 'C2';
  const isUEL = compId === 'C3';
  const isUECL = compId === 'C4';
  if (isUEL) {
    return buildUELKnockout(compsState, forceNames);
  }
  if (isUECL) {
    return buildUECLKnockout(compsState, forceNames);
  }
  if (!isWC) {
    const pool = buildCLPool(compsState, forceNames, 36);
    return buildSwissEuropeanCompetition(pool, forceNames, 8);
  }
  const existingWcTeams: any[] = Array.isArray(compsState?.C2?.teams) ? compsState.C2.teams : [];
  const customTeams = (forceNames || [])
    .map((name) => {
      const lower = (name || '').toLowerCase();
      return existingWcTeams.find((t: any) => (t.name || '').toLowerCase() === lower) ||
        ALL_WORLD_CUP_TEAMS.find((t) => t.name.toLowerCase() === lower) ||
        null;
    })
    .filter(Boolean);
  let pool = buildDynamicWCPool({ randomize: true, customTeams });
  pool = pool.map((t, i) => ({ ...t, id: i + 1, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }));
  return drawKnockoutGroups(pool, true, true);
};

export const buildProtectedWorldCupResetData = ({
  protectedTeam,
  prevHistory = []
}: {
  protectedTeam?: any | null;
  prevHistory?: any[];
} = {}) => {
  const customTeams = protectedTeam?.name
    ? [{ ...protectedTeam, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }]
    : [];
  const fresh = buildDynamicWCPool({ randomize: true, customTeams });
  const pool = fresh
    .slice(0, 32)
    .map((t, i) => ({ ...t, id: i + 1, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }));
  pool.sort((a, b) => (b.att + b.opp + b.def) - (a.att + a.opp + a.def));
  const drawData = drawKnockoutGroups(pool, true, true);

  const protectedNameLower = protectedTeam?.name ? String(protectedTeam.name).trim().toLowerCase() : '';
  const protectedInDraw = protectedNameLower
    ? (drawData.teams || []).find((t: any) => String(t?.name || '').trim().toLowerCase() === protectedNameLower) || null
    : null;

  return {
    teams: drawData.teams,
    groups: drawData.groups,
    phase: 'groups',
    matchday: 0,
    history: [],
    bracket: null,
    showWinner: false,
    userTeamId: protectedInDraw ? protectedInDraw.id : (drawData.teams?.[0]?.id || 1),
    careerTeamId: protectedInDraw ? protectedInDraw.id : null,
    careerTeamName: protectedInDraw ? protectedInDraw.name : null,
    championsHistory: Array.isArray(prevHistory) ? prevHistory : []
  };
};

// Genera el estado inicial completo de todas las ligas y torneos europeos
export const getDefaultComps = () => {
  const baseTeam = (preset: string, div: 1 | 2 | 3 | boolean = 1) => {
    const resolvedDiv = div === true ? 2 : div === false ? 1 : div;
    const list = resolvedDiv === 3 ? PRESETS_3[preset] : resolvedDiv === 2 ? PRESETS_2[preset] : PRESETS[preset];
    if (!list) return [];
    const offset = resolvedDiv === 3 ? 200 : resolvedDiv === 2 ? 100 : 0;
    return list.map((t, i) => ({ ...t, id: i + 1 + offset, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }));
  };
  const getLeagueData = (name: string, code: string) => {
    const t2 = baseTeam(code, 2);
    const t3 = baseTeam(code, 3);
    return {
      type: 'league', name, 
      teams: baseTeam(code, 1), matchday: 0, history: [], showWinner: false, 
      teams2: t2, matchday2: 0, history2: [], showWinner2: false,
      teams3: t3, matchday3: 0, history3: [], showWinner3: false,
      userTeamId: 1, userTeamId2: t2[0]?.id || 101, userTeamId3: t3[0]?.id || 201, disqualified: false,
      promotionsLogs: null,
      previousStandings: null, previousStandings2: null, previousStandings3: null
    };
  };

  const leagues: any = {
    'L1': getLeagueData('Liga Española', 'ES'),
    'L2': getLeagueData('Liga Italiana', 'IT'),
    'L3': getLeagueData('Liga Inglesa', 'EN'),
    'L4': getLeagueData('Liga Alemana', 'DE'),
    'L5': getLeagueData('Liga Holandesa', 'NL'),
    'L6': getLeagueData('Liga Francesa', 'FR'),
    'L7': getLeagueData('Miscelánea', 'MI'),
    'L8': getLeagueData('Miscelánea B', 'MB')
  };

  const c1Data = getAutoFillData('C1', leagues);
  const c2Data = getAutoFillData('C2', leagues);
  const c3Data = buildUELKnockout({ ...leagues, C1: c1Data });
  const c4Data = buildUECLKnockout({ ...leagues, C1: c1Data, C3: c3Data });
  const nationalCups: Record<string, any> = {};
  NATIONAL_CUP_IDS.forEach((ncId) => {
    const cfg = NATIONAL_CUP_CONFIGS[ncId];
    const cup = buildNationalCupFromLeague(leagues[cfg.leagueId], ncId, null, 1);
    if (cup) {
      nationalCups[ncId] = cup;
    }
  });

  return {
    ...leagues,
    'C1': { id: 'C1', type: 'cup', name: 'Champions League', ...c1Data, disqualified: false },
    'C2': { id: 'C2', type: 'cup', name: 'Copa del Mundo', ...c2Data, isWorldCup: true, disqualified: false },
    'C3': { id: 'C3', type: 'cup', name: 'UEFA Europa League', ...c3Data, disqualified: false },
    'C4': { id: 'C4', type: 'cup', name: 'UEFA Conference League', ...c4Data, disqualified: false },
    ...nationalCups
  };
};

export const getShuffleData = (compId: string, compsState: any) => {
  const isWC = compId === 'C2';
  const isUEL = compId === 'C3';
  const isUECL = compId === 'C4';
  if (isUEL) {
    return buildUELKnockout(compsState);
  }
  if (isUECL) {
    return buildUECLKnockout(compsState);
  }
  if (!isWC) {
    const pool = buildCLPool(compsState, [], 36);
    return buildSwissEuropeanCompetition(pool, [], 8);
  }
  let pool = buildDynamicWCPool({ randomize: true });
  pool = pool.map((t, i) => ({ ...t, id: i + 1, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }));
  return drawKnockoutGroups(pool, true, true);
};

export const generateKnockoutBrackets = (comp: any) => {
  if (!comp || !Array.isArray(comp.groups) || !Array.isArray(comp.teams)) return null;
  const groupResults = comp.groups.map((g: any) => {
    const teams = sortStandings(comp.teams.filter((t: any) => g.teamIds && g.teamIds.includes(t.id)));
    return { first: teams[0], second: teams[1] };
  });
  const numGroups = groupResults.length;
  const isExplicitWC =
    !comp.isCustomTournament &&
    comp.id !== 'CUSTOM' &&
    (comp.id === 'C2' || Boolean(comp.isWorldCup) || (comp.name || '').includes('Mundial') || (comp.name || '').includes('World'));
  const isWC = isExplicitWC;
  const bracket: any = {
    Octavos: [],
    Cuartos: [],
    Semis: [],
    TercerPuesto: isWC ? [{ id: 'TP1', hId: null, aId: null, sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null }] : null,
    Final: [{ id: 'F1', hId: null, aId: null, sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null }]
  };
  if (numGroups === 8) {
    if (isExplicitWC) {
      for (let i = 0; i < 8; i += 2) {
        if (groupResults[i] && groupResults[i + 1]) {
          bracket.Octavos.push({ id: 'O' + (i + 1), hId: groupResults[i].first?.id, aId: groupResults[i + 1].second?.id, sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null });
          bracket.Octavos.push({ id: 'O' + (i + 2), hId: groupResults[i + 1].first?.id, aId: groupResults[i].second?.id, sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null });
        }
      }
    } else {
      // UEFA Champions League authentic seeded Octavos draw:
      // 1. Group winners (1º) are ranked by group performance + team strength and separated via buildSeedOrder(8)
      //    so #1 & #2 meet at earliest in the Final, and #1..#4 in Semis.
      // 2. Group winners play Leg 2 at home (hId = 2º, aId = 1º).
      // 3. Runners-up (2º) avoid same group, same domestic league (when solvable), and sit in the opposite half
      //    from their group's winner where possible.
      const indexedEntries = groupResults.map((gr: any, gIdx: number) => ({ ...gr, gIdx }));
      const seedMetric = (t: any) =>
        (Number(t?.pts) || 0) * 10000 +
        ((Number(t?.gf) || 0) - (Number(t?.ga) || 0)) * 100 +
        (Number(t?.att) || 1) + (Number(t?.opp) || 1) + (Number(t?.def) || 1);

      const rankedWinners = [...indexedEntries].sort((a, b) => seedMetric(b.first) - seedMetric(a.first));
      const seedOrder8 = buildSeedOrder(8);
      const slottedWinners = seedOrder8.map((seedIdx) => rankedWinners[seedIdx]);
      const winnerSlotByGroup = new Map<number, number>();
      slottedWinners.forEach((entry, slotIdx) => {
        winnerSlotByGroup.set(entry.gIdx, slotIdx);
      });

      const runners = indexedEntries.map((entry: any) => ({ team: entry.second, gIdx: entry.gIdx }));

      const solveOctavos = (avoidSameLeague: boolean, avoidSameHalfGroup: boolean) => {
        const usedGroups = new Set<number>();
        const assigned: Array<{ team: any; gIdx: number } | null> = Array(8).fill(null);

        const candidatesFor = (slotIdx: number) => {
          const wEntry = slottedWinners[slotIdx];
          const wTeam = wEntry.first;
          const wHalf = Math.floor(slotIdx / 4);
          return runners
            .filter((r) => {
              if (usedGroups.has(r.gIdx)) return false;
              if (r.gIdx === wEntry.gIdx) return false;
              if (avoidSameLeague && (hasSameClubCountry(wTeam, r.team) || (wTeam?.league && r.team?.league && wTeam.league === r.team.league))) {
                return false;
              }
              if (avoidSameHalfGroup) {
                const compatriotWinnerSlot = winnerSlotByGroup.get(r.gIdx);
                if (compatriotWinnerSlot !== undefined && Math.floor(compatriotWinnerSlot / 4) === wHalf) {
                  return false;
                }
              }
              return true;
            })
            .sort((a, b) => seedMetric(a.team) - seedMetric(b.team));
        };

        const backtrack = (slotIdx: number): boolean => {
          if (slotIdx === 8) return true;
          const cands = candidatesFor(slotIdx);
          for (const c of cands) {
            usedGroups.add(c.gIdx);
            assigned[slotIdx] = c;
            if (backtrack(slotIdx + 1)) return true;
            usedGroups.delete(c.gIdx);
          }
          return false;
        };

        return backtrack(0) ? (assigned as Array<{ team: any; gIdx: number }>) : null;
      };

      const assignedRunners =
        solveOctavos(true, true) ||
        solveOctavos(true, false) ||
        solveOctavos(false, false) ||
        runners.map((_, i) => runners[(i + 1) % 8]);

      for (let i = 0; i < 8; i++) {
        const winnerTeam = slottedWinners[i]?.first;
        const runnerTeam = assignedRunners[i]?.team;
        bracket.Octavos.push({
          id: 'O' + (i + 1),
          hId: runnerTeam?.id ?? null,
          aId: winnerTeam?.id ?? null,
          sh: null,
          sa: null,
          penH: null,
          penA: null,
          sh2: null,
          sa2: null
        });
      }
    }
    bracket.Cuartos = Array(4).fill(null).map((_, i) => ({ id: 'Q' + (i + 1), hId: null, aId: null, sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null }));
    bracket.Semis = Array(2).fill(null).map((_, i) => ({ id: 'S' + (i + 1), hId: null, aId: null, sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null }));
  } else if (numGroups === 4) {
    for (let i = 0; i < 4; i += 2) {
      if (groupResults[i] && groupResults[i + 1]) {
        bracket.Cuartos.push({ id: 'Q' + (i + 1), hId: groupResults[i].first?.id, aId: groupResults[i + 1].second?.id, sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null });
        bracket.Cuartos.push({ id: 'Q' + (i + 2), hId: groupResults[i + 1].first?.id, aId: groupResults[i].second?.id, sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null });
      }
    }
    bracket.Semis = Array(2).fill(null).map((_, i) => ({ id: 'S' + (i + 1), hId: null, aId: null, sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null }));
    bracket.Octavos = null;
  } else if (numGroups === 2) {
    if (groupResults[0] && groupResults[1]) {
      bracket.Semis.push({ id: 'S1', hId: groupResults[0].first?.id, aId: groupResults[1].second?.id, sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null });
      bracket.Semis.push({ id: 'S2', hId: groupResults[1].first?.id, aId: groupResults[0].second?.id, sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null });
    }
    bracket.Octavos = null;
    bracket.Cuartos = null;
  }
  return bracket;
};
