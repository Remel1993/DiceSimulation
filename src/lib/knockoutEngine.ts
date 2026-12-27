// Knockout tournaments engine (Champions League, Europa League, World Cup) - offline-ready
import { PRESETS, PRESETS_2, PRESETS_3 } from '@/lib/presets';
import { getAuthenticTeamStats } from '@/lib/teamStats';
import { extractChampionsRepescados } from '@/lib/championsSanitizer';
import { ALL_WORLD_CUP_TEAMS, buildDynamicWCPool } from '@/lib/worldCup';
import { isLeagueFinished, buildStandingsSnapshot, sortStandings } from '@/lib/leagueEngine';
import { NATIONAL_CUP_CONFIGS, NATIONAL_CUP_IDS, buildNationalCupFromLeague, buildSeedOrder } from '@/lib/nationalCups';
import { CLUB_HISTORY } from '@/lib/teamHistory';
import { normalizeTeamCodeKey } from '@/lib/teamCodes';

// Genera los 24 clubes y el cuadro de eliminatoria directa para la UEFA Europa League
// Formato de eliminatoria directa:
// - 16 equipos de ligas (5.º, 6.º, 7.º, 8.º de España, Italia, Inglaterra, Alemania)
// - 8 Repescados de la UEFA Champions League (3.er lugar de cada uno de los 8 grupos de Champions).
// - Dieciseisavos: 8 cruces a Ida y Vuelta entre 5.ºs y 6.ºs de ligas distintas (sin cruce nacional en 1/16).
// - Octavos: Los 8 ganadores de Dieciseisavos se enfrentan a los 8 Repescados de la Champions League.
// - Cuartos, Semifinales y Gran Final.
export const buildUELKnockout = (compsState: any, forceNames: string[] = []) => {
  const leagueConfigs = [
    { id: 'L1', country: 'España', code: 'ES' },
    { id: 'L3', country: 'Inglaterra', code: 'EN' },
    { id: 'L2', country: 'Italia', code: 'IT' },
    { id: 'L4', country: 'Alemania', code: 'DE' },
    { id: 'L6', country: 'Francia', code: 'FR' },
    { id: 'L5', country: 'Países Bajos', code: 'NL' },
    { id: 'L7', country: 'Miscelánea A', code: 'MI' },
    { id: 'L8', country: 'Miscelánea B', code: 'MB' }
  ];

  const leagueTeamsByRank: Record<string, Record<number, any>> = {};

  leagueConfigs.forEach(cfg => {
    const comp = compsState?.[cfg.id];
    let sourceTeams: any[] = [];
    
    // Prioridad 1: Si la liga ha terminado en la temporada actual, usar la tabla final real
    if (isLeagueFinished(comp)) {
      sourceTeams = sortStandings(comp.teams);
    } else if (Array.isArray(comp?.previousStandings) && comp.previousStandings.length >= 6) {
      // Prioridad 2: Si la nueva temporada está en juego, usar la clasificación oficial de la última temporada finalizada
      sourceTeams = [...comp.previousStandings];
    } else if (Array.isArray(comp?.teams) && comp.teams.length >= 6) {
      // Prioridad 3: Temporada 1 inicial sin historial previo, ordenar canónicamente por plantilla
      sourceTeams = [...comp.teams].sort((a: any, b: any) => {
        const authA = getAuthenticTeamStats(a);
        const authB = getAuthenticTeamStats(b);
        const pA = (authA.att || 1) + (authA.opp || 1) + (authA.def || 1);
        const pB = (authB.att || 1) + (authB.opp || 1) + (authB.def || 1);
        return pB - pA;
      });
    } else {
      sourceTeams = (PRESETS[cfg.code] || []).map((t, i) => ({ ...t, id: i + 1 }));
    }

    // Asegurar un pool completo de al menos 7 equipos con presets si fuese necesario
    if (sourceTeams.length < 7) {
      const presetPool = (PRESETS[cfg.code] || []).filter(t => !sourceTeams.some(x => x.name === t.name));
      sourceTeams = [...sourceTeams, ...presetPool];
    }

    // Extracción estricta y determinista de plazas europeas de liga:
    // Puestos 1, 2, 3, 4 (índices 0..3) van a Champions League (C1)
    // Puestos 5 y 6 (índices 4 y 5) van a UEFA Europa League (C3)
    // Puesto 7 (índice 6) sirve como reserva provisional para Octavos de UEL
    let t5 = sourceTeams[4] || sourceTeams[0];
    let t6 = sourceTeams[5] || sourceTeams[1];
    let t7 = sourceTeams[6] || sourceTeams[2];

    // Si el usuario en Modo Carrera clasificó a UEL en esta liga, asegurar su presencia en la 5.ª plaza
    (forceNames || []).forEach((fn: string) => {
      if (!fn) return;
      const foundInComp = sourceTeams.find((t: any) => t.name === fn) || (comp?.teams || []).find((t: any) => t.name === fn);
      if (foundInComp) {
        if (t5?.name !== fn && t6?.name !== fn) {
          t5 = foundInComp;
        }
      }
    });

    const wrapTeam = (raw: any, rank: number) => {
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
        clOrigin: `${cfg.country} (${rank}.º puesto)`
      };
    };

    leagueTeamsByRank[cfg.code] = {
      5: wrapTeam(t5, 5),
      6: wrapTeam(t6, 6),
      7: wrapTeam(t7, 7)
    };
  });

  // Los 16 equipos de liga (IDs 1 al 16): 5.º y 6.º de cada una de las 8 ligas europeas
  const leagueTeams: any[] = [
    { ...leagueTeamsByRank['ES'][5], id: 1 },
    { ...leagueTeamsByRank['ES'][6], id: 2 },
    { ...leagueTeamsByRank['EN'][5], id: 3 },
    { ...leagueTeamsByRank['EN'][6], id: 4 },
    { ...leagueTeamsByRank['IT'][5], id: 5 },
    { ...leagueTeamsByRank['IT'][6], id: 6 },
    { ...leagueTeamsByRank['DE'][5], id: 7 },
    { ...leagueTeamsByRank['DE'][6], id: 8 },
    { ...leagueTeamsByRank['FR'][5], id: 9 },
    { ...leagueTeamsByRank['FR'][6], id: 10 },
    { ...leagueTeamsByRank['NL'][5], id: 11 },
    { ...leagueTeamsByRank['NL'][6], id: 12 },
    { ...leagueTeamsByRank['MI'][5], id: 13 },
    { ...leagueTeamsByRank['MI'][6], id: 14 },
    { ...leagueTeamsByRank['MB'][5], id: 15 },
    { ...leagueTeamsByRank['MB'][6], id: 16 }
  ];

  // 8 Repescados de Champions League (3.º de cada grupo de Champions A..H)
  const c1 = compsState?.['C1'];
  const repescados: any[] = [];
  const existingLeagueTeamNames = new Set(leagueTeams.map(t => t.name));
  const isC1Done = Boolean(c1 && (c1.phase !== 'groups' || (c1.matchday || 0) >= 6));
  const extracted = isC1Done ? extractChampionsRepescados(c1) : [];

  for (let i = 0; i < 8; i++) {
    const groupLetter = String.fromCharCode(65 + i);
    const cand = extracted[i];
    if (cand && cand.name && !existingLeagueTeamNames.has(cand.name)) {
      const auth = getAuthenticTeamStats(cand);
      const hasValidCandStats =
        Number.isFinite(Number(cand?.att)) && Number(cand?.att) > 0 &&
        Number.isFinite(Number(cand?.opp)) && Number(cand?.opp) > 0 &&
        Number.isFinite(Number(cand?.def)) && Number(cand?.def) > 0;
      repescados.push({
        ...cand,
        ...auth,
        att: hasValidCandStats ? Number(cand.att) : auth.att,
        opp: hasValidCandStats ? Number(cand.opp) : auth.opp,
        def: hasValidCandStats ? Number(cand.def) : auth.def,
        id: 17 + i,
        isRepesca: true,
        isPlaceholder: false,
        clOrigin: `Champions League (3.º Grupo ${groupLetter})`
      });
    } else {
      // Placeholder legítimo para los 3.ºs de Champions League hasta que concluyan las 6 jornadas de grupos
      repescados.push({
        id: 17 + i,
        name: `3.º Grupo ${groupLetter} (UCL)`,
        att: 3,
        opp: 3,
        def: 3,
        color1: '#1e3a8a',
        color2: '#3b82f6',
        isRepesca: true,
        isPlaceholder: true,
        clOrigin: `Champions League (3.º Grupo ${groupLetter})`
      });
    }
  }

  const allTeams = [...leagueTeams, ...repescados].map(t => ({
    ...t,
    p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0
  }));

  // Dieciseisavos: Cruces 5.º vs 6.º entre ligas europeas diferentes y cuadro sembrado por fuerza:
  // Los 5.º más fuertes se separan en cuartos/mitades opuestas y juegan la vuelta en casa (aId).
  // Además se evita que el 5.º y el 6.º de un mismo país caigan en la misma mitad del cuadro.
  const uelStr = (t: any) => (Number(t?.att) || 1) + (Number(t?.opp) || 1) + (Number(t?.def) || 1);
  const fifthsSorted = [0, 2, 4, 6, 8, 10, 12, 14]
    .map((idx) => leagueTeams[idx])
    .sort((a, b) => uelStr(b) - uelStr(a));
  const sixthsPool = [1, 3, 5, 7, 9, 11, 13, 15]
    .map((idx) => leagueTeams[idx])
    .sort((a, b) => uelStr(a) - uelStr(b));

  const seedOrder8 = buildSeedOrder(8);
  const seededFifths = seedOrder8.map((seedIdx) => fifthsSorted[seedIdx]);
  const fifthSlotByLeague = new Map<string, number>();
  seededFifths.forEach((t, slotIdx) => {
    if (t?.league) fifthSlotByLeague.set(t.league, slotIdx);
  });

  const assignSixths = (strictOppositeHalf: boolean): any[] | null => {
    const used = new Set<number>();
    const chosen: any[] = Array(8).fill(null);
    const solve = (slotIdx: number): boolean => {
      if (slotIdx === 8) return true;
      const f = seededFifths[slotIdx];
      const half = Math.floor(slotIdx / 4);
      const candidates = sixthsPool.filter((s) => {
        if (used.has(s.id)) return false;
        if (s.league && f.league && s.league === f.league) return false;
        if (strictOppositeHalf && s.league) {
          const compatriotSlot = fifthSlotByLeague.get(s.league);
          if (compatriotSlot !== undefined && Math.floor(compatriotSlot / 4) === half) {
            return false;
          }
        }
        return true;
      });
      for (const s of candidates) {
        used.add(s.id);
        chosen[slotIdx] = s;
        if (solve(slotIdx + 1)) return true;
        used.delete(s.id);
      }
      return false;
    };
    return solve(0) ? chosen : null;
  };

  const pairedSixths = assignSixths(true) || assignSixths(false) || sixthsPool;
  const dieciseisavosMatches = seededFifths.map((fifthTeam, i) => {
    const sixthTeam = pairedSixths[i];
    return {
      id: 'D' + (i + 1),
      hId: sixthTeam.id,
      aId: fifthTeam.id,
      label: `${sixthTeam.clOrigin || sixthTeam.name} vs ${fifthTeam.clOrigin || fifthTeam.name}`,
      sh: null, sa: null, sh2: null, sa2: null, penH: null, penA: null
    };
  });

  const isC1DoneComplete = Boolean(c1 && (c1.phase !== 'groups' || (c1.matchday || 0) >= 6) && repescados.length >= 8);
  // Octavos: Los 8 ganadores de Dieciseisavos se enfrentan a los 8 Repescados de Champions League
  // Permanecen estrictamente en null (Por Definir) hasta que se disputen y concluyan las fases correspondientes
  const octavosMatches = Array(8).fill(null).map((_, i) => ({
    id: 'O' + (i + 1),
    hId: null,
    aId: isC1DoneComplete ? (17 + i) : null,
    sh: null, sa: null, sh2: null, sa2: null, penH: null, penA: null
  }));

  const cuartosMatches = Array(4).fill(null).map((_, i) => ({
    id: 'C' + (i + 1),
    hId: null, aId: null,
    sh: null, sa: null, sh2: null, sa2: null, penH: null, penA: null
  }));

  const semisMatches = Array(2).fill(null).map((_, i) => ({
    id: 'S' + (i + 1),
    hId: null, aId: null,
    sh: null, sa: null, sh2: null, sa2: null, penH: null, penA: null
  }));

  const finalMatch = [{
    id: 'F1',
    hId: null, aId: null,
    sh: null, sa: null, penH: null, penA: null
  }];

  const bracket = {
    Dieciseisavos: dieciseisavosMatches,
    Octavos: octavosMatches,
    Cuartos: cuartosMatches,
    Semis: semisMatches,
    Final: finalMatch
  };

  return {
    teams: allTeams,
    bracket,
    phase: 'Dieciseisavos',
    matchday: 0,
    history: [],
    showWinner: false,
    userTeamId: 1
  };
};

export const buildCLPool = (compsState: any, forceNames: string[] = []) => {
  const leagueConfigs = [
    { id: 'L1', country: 'España', code: 'ES' },
    { id: 'L3', country: 'Inglaterra', code: 'EN' },
    { id: 'L2', country: 'Italia', code: 'IT' },
    { id: 'L4', country: 'Alemania', code: 'DE' },
    { id: 'L6', country: 'Francia', code: 'FR' },
    { id: 'L5', country: 'Países Bajos', code: 'NL' },
    { id: 'L7', country: 'Miscelánea A', code: 'MI' },
    { id: 'L8', country: 'Miscelánea B', code: 'MB' }
  ];

  const getSource = (compKey: string) => {
    const comp = compsState?.[compKey];
    if (!comp || !Array.isArray(comp.teams) || comp.teams.length === 0) return null;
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
    return { origin: 'sim', table: buildStandingsSnapshot(sim.map((t, i) => ({ ...t, pts: 1000 - i }))), teams: comp.teams };
  };

  const pool: any[] = [];
  const seen = new Set<string>();

  leagueConfigs.forEach(cfg => {
    const src = getSource(cfg.id);
    if (!src) return;
    const resolve = (row: any, rank: number) => {
      const live = src.teams.find((t: any) => t.id === row.id) || src.teams.find((t: any) => t.name === row.name);
      const base = live || row;
      const auth = getAuthenticTeamStats(base);
      const hasValidLiveStats =
        Number.isFinite(Number(base?.att)) && Number(base?.att) > 0 &&
        Number.isFinite(Number(base?.opp)) && Number(base?.opp) > 0 &&
        Number.isFinite(Number(base?.def)) && Number(base?.def) > 0;
      return {
        ...base,
        att: hasValidLiveStats ? Number(base.att) : auth.att,
        opp: hasValidLiveStats ? Number(base.opp) : auth.opp,
        def: hasValidLiveStats ? Number(base.def) : auth.def,
        color1: auth.color1 || base.color1,
        color2: auth.color2 || base.color2,
        isFlag: base.isFlag ?? false,
        league: cfg.code,
        originCountry: cfg.country,
        clOrigin: `${cfg.country} (${rank}.º puesto)`,
        clProvisional: src.origin === 'sim'
      };
    };

    let leagueQualified = src.table.map((row: any, idx: number) => resolve(row, idx + 1)).slice(0, 4);

    (forceNames || []).forEach((forcedName: string) => {
      if (!forcedName) return;
      const foundInLeague = (src.teams || []).find((t: any) => t.name === forcedName);
      if (foundInLeague && !leagueQualified.some((t: any) => t.name === forcedName)) {
        const forcedWrapped = resolve(foundInLeague, 4);
        if (leagueQualified.length >= 4) {
          leagueQualified[3] = forcedWrapped;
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
  });

  return pool.slice(0, 32);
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
  if (isUEL) {
    return buildUELKnockout(compsState, forceNames);
  }
  let pool: any[] = [];
  if (isWC) {
    const existingWcTeams: any[] = Array.isArray(compsState?.C2?.teams) ? compsState.C2.teams : [];
    const customTeams = (forceNames || [])
      .map((name) => {
        const lower = (name || '').toLowerCase();
        return existingWcTeams.find((t: any) => (t.name || '').toLowerCase() === lower) ||
          ALL_WORLD_CUP_TEAMS.find((t) => t.name.toLowerCase() === lower) ||
          null;
      })
      .filter(Boolean);
    pool = buildDynamicWCPool({ randomize: true, customTeams });
  } else {
    pool = buildCLPool(compsState, forceNames);
  }
  pool = pool.map((t, i) => ({ ...t, id: i + 1, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }));
  return drawKnockoutGroups(pool, isWC, true);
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
  const c3Data = buildUELKnockout(leagues);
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
    ...nationalCups
  };
};

export const getShuffleData = (compId: string, compsState: any) => {
  const isWC = compId === 'C2';
  const isUEL = compId === 'C3';
  if (isUEL) {
    const base = buildUELKnockout(compsState);
    const uelTeams = base.teams || [];
    const teamMap = new Map<number, any>(uelTeams.map((t: any) => [t.id, t]));
    const fifthIds = [1, 3, 5, 7, 9, 11, 13, 15];
    const sixthIds = [2, 4, 6, 8, 10, 12, 14, 16];
    const seeded5 = buildSeedOrder(8).map((sIdx) => {
      const sorted5 = [...fifthIds]
        .map((id) => teamMap.get(id))
        .filter(Boolean)
        .sort((a, b) => ((b.att + b.opp + b.def) - (a.att + a.opp + a.def)));
      return sorted5[sIdx]?.id ?? fifthIds[sIdx];
    });
    let shuffled6 = [...sixthIds].sort(() => Math.random() - 0.5);
    for (let attempts = 0; attempts < 120; attempts++) {
      const hasClash = seeded5.some((sId, idx) => {
        const fTeam = teamMap.get(sId);
        const sTeam = teamMap.get(shuffled6[idx]);
        return fTeam?.league && sTeam?.league ? fTeam.league === sTeam.league : shuffled6[idx] === sId + 1;
      });
      if (!hasClash) break;
      shuffled6 = [...sixthIds].sort(() => Math.random() - 0.5);
    }
    const shuffledD = seeded5.map((aId, idx) => {
      const hId = shuffled6[idx];
      const hTeam = teamMap.get(hId);
      const aTeam = teamMap.get(aId);
      return {
        id: 'D' + (idx + 1),
        hId,
        aId,
        label: `${hTeam?.name || 'Local'} vs ${aTeam?.name || 'Visitante'}`,
        sh: null,
        sa: null,
        sh2: null,
        sa2: null,
        penH: null,
        penA: null
      };
    });
    const shuffledO = Array(8).fill(null).map((_, i) => ({
      id: 'O' + (i + 1),
      hId: null,
      aId: null,
      sh: null,
      sa: null,
      sh2: null,
      sa2: null,
      penH: null,
      penA: null
    }));
    return {
      ...base,
      bracket: {
        ...base.bracket,
        Dieciseisavos: shuffledD,
        Octavos: shuffledO
      }
    };
  }
  let pool = isWC ? buildDynamicWCPool({ randomize: true }) : buildCLPool(compsState);
  pool = pool.map((t, i) => ({ ...t, id: i + 1, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }));
  return drawKnockoutGroups(pool, isWC, true);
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
