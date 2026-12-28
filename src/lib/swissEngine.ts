// Modern UEFA Champions League Swiss Format Engine (League Phase + Seeded Play-offs & Knockout Bracket)
import { getClubCountryInfo } from './knockoutEngine';
import { sortStandings } from './leagueEngine';
import type { CustomClubOption, CustomLeagueSourceId } from './customTournament';

export type SwissSize = 16 | 24 | 36;
export type SwissMatchdays = 4 | 6 | 8;

export interface SwissRules {
  size: SwissSize;
  matchdays: SwissMatchdays;
  twoLegged: boolean;
  avoidSameCountry: boolean;
}

export interface SwissFixture {
  homeId: number;
  awayId: number;
}

export interface SwissPot {
  name: string;
  potIndex: number; // 0..3
  teamIds: number[];
}

export interface SwissStandingsMeta {
  size: number;
  directSlots: number;        // e.g. 8 for 36 teams, 4 for 24/16
  playoffStart: number;       // 1-indexed inclusive (e.g. 9)
  playoffEnd: number;         // 1-indexed inclusive (e.g. 24)
  directTargetPhase: 'Octavos' | 'Cuartos';
  directTargetLabel: string;  // e.g. 'Octavos' | 'Cuartos'
  playoffLabel: string;       // 'Play-offs'
}

export const SWISS_SIZE_PRESETS: Record<
  SwissSize,
  {
    label: string;
    badge: string;
    defaultMatchdays: SwissMatchdays;
    allowedMatchdays: SwissMatchdays[];
    potSize: number;
    desc: string;
  }
> = {
  36: {
    label: '36 Clubes',
    badge: 'OFICIAL UCL',
    defaultMatchdays: 8,
    allowedMatchdays: [6, 8],
    potSize: 9,
    desc: '4 bombos de 9 · 1º–8º Octavos · 9º–24º Play-offs'
  },
  24: {
    label: '24 Clubes',
    badge: 'COMPACTO',
    defaultMatchdays: 6,
    allowedMatchdays: [4, 6],
    potSize: 6,
    desc: '4 bombos de 6 · 1º–4º Cuartos · 5º–12º Play-offs'
  },
  16: {
    label: '16 Clubes',
    badge: 'EXPRÉS',
    defaultMatchdays: 4,
    allowedMatchdays: [4, 6],
    potSize: 4,
    desc: '4 bombos de 4 · 1º–4º Cuartos · 5º–12º Play-offs'
  }
};

export function getSwissStandingsMeta(teamCount: number): SwissStandingsMeta {
  if (teamCount >= 32) {
    return {
      size: teamCount,
      directSlots: 8,
      playoffStart: 9,
      playoffEnd: Math.min(teamCount, 24),
      directTargetPhase: 'Octavos',
      directTargetLabel: 'Octavos',
      playoffLabel: 'Play-offs'
    };
  }
  return {
    size: teamCount,
    directSlots: 4,
    playoffStart: 5,
    playoffEnd: Math.min(teamCount, 12),
    directTargetPhase: 'Cuartos',
    directTargetLabel: 'Cuartos',
    playoffLabel: 'Play-offs'
  };
}

export function normalizeSwissRules(raw?: Partial<SwissRules> | null): SwissRules {
  const size: SwissSize =
    raw?.size === 16 || raw?.size === 24 || raw?.size === 36 ? raw.size : 36;
  const preset = SWISS_SIZE_PRESETS[size];
  const requestedMd = raw?.matchdays;
  const matchdays: SwissMatchdays =
    requestedMd && preset.allowedMatchdays.includes(requestedMd)
      ? requestedMd
      : preset.defaultMatchdays;
  return {
    size,
    matchdays,
    twoLegged: raw?.twoLegged !== false,
    avoidSameCountry: raw?.avoidSameCountry !== false
  };
}

export function isSwissCustomComp(comp: any): boolean {
  return Boolean(
    comp &&
      typeof comp === 'object' &&
      (comp.customFormat === 'swiss' ||
        comp.format === 'swiss' ||
        (Array.isArray(comp.swissSchedule) && comp.swissSchedule.length > 0) ||
        Array.isArray(comp.bracket?.swissTopSeedIds) ||
        (comp.phase === 'swiss' && Array.isArray(comp.swissSchedule)))
  );
}

export function isSwissTwoLeggedRound(comp: any, phase?: string): boolean {
  if (!isSwissCustomComp(comp)) return false;
  const targetPhase = phase ?? comp.phase;
  if (targetPhase === 'Final' || targetPhase === 'TercerPuesto' || targetPhase === 'swiss') {
    return false;
  }
  return comp?.swissRules?.twoLegged !== false;
}

const teamStrength = (t: any): number =>
  (Number(t?.att) || 1) + (Number(t?.opp) || 1) + (Number(t?.def) || 1);

/**
 * Ordena los clubes por fuerza (y nombre como desempate estable) y los reparte en 4 bombos iguales.
 */
export function generateSwissPots(teams: any[]): SwissPot[] {
  const safeTeams = Array.isArray(teams) ? teams : [];
  if (safeTeams.length === 0) return [];
  const sorted = [...safeTeams].sort((a, b) => {
    const diff = teamStrength(b) - teamStrength(a);
    if (diff !== 0) return diff;
    return String(a?.name || '').localeCompare(String(b?.name || ''));
  });
  const potCount = 4;
  const baseSize = Math.floor(sorted.length / potCount);
  const remainder = sorted.length % potCount;
  const pots: SwissPot[] = [];
  let cursor = 0;
  for (let p = 0; p < potCount; p++) {
    const count = baseSize + (p < remainder ? 1 : 0);
    const slice = sorted.slice(cursor, cursor + count);
    cursor += count;
    pots.push({
      name: `Bombo ${p + 1}`,
      potIndex: p,
      teamIds: slice.map((t) => t.id)
    });
  }
  return pots;
}

/**
 * Construye una factorización 1-regular (rondas perfectas) mediante el método del círculo.
 * Se usa como respaldo garantizado para que cada jornada tenga siempre N/2 partidos sin duplicar rivales.
 */
function buildCircleRounds(ids: number[], roundCount: number, randomize: boolean): SwissFixture[][] {
  const pool = randomize ? [...ids].sort(() => Math.random() - 0.5) : [...ids];
  if (pool.length % 2 !== 0) return [];
  const n = pool.length;
  const maxRounds = Math.min(roundCount, n - 1);
  const arr = [...pool];
  const rounds: SwissFixture[][] = [];

  for (let r = 0; r < maxRounds; r++) {
    const matches: SwissFixture[] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i];
      const b = arr[n - 1 - i];
      const flip = (r + i) % 2 === 1;
      matches.push({ homeId: flip ? b : a, awayId: flip ? a : b });
    }
    rounds.push(matches);
    const last = arr.pop()!;
    arr.splice(1, 0, last);
  }
  return rounds;
}

/**
 * Equilibra localía/visitante para que cada equipo juegue exactamente R/2 en casa y R/2 fuera
 * sin cambiar ningún rival ni la estructura de jornadas.
 */
function balanceHomeAway(rounds: SwissFixture[][], ids: number[]): SwissFixture[][] {
  const homeCount = new Map<number, number>();
  ids.forEach((id) => homeCount.set(id, 0));
  const balanced = rounds.map((round) =>
    round.map((m) => ({ homeId: m.homeId, awayId: m.awayId }))
  );

  // Asignación inicial greedy balanceando diferencia home/away
  for (const round of balanced) {
    for (const m of round) {
      const h = homeCount.get(m.homeId) || 0;
      const a = homeCount.get(m.awayId) || 0;
      if (h > a) {
        const tmp = m.homeId;
        m.homeId = m.awayId;
        m.awayId = tmp;
      }
      homeCount.set(m.homeId, (homeCount.get(m.homeId) || 0) + 1);
    }
  }

  // Reparación por camino aumentante BFS en el grafo dirigido (local -> visitante)
  // Invertir las aristas de cualquier camino over -> ... -> under reduce en 1 los partidos en casa de over,
  // aumenta en 1 los de under y mantiene intactos todos los nodos intermedios.
  const targetHome = balanced.length / 2;
  const maxPasses = ids.length * balanced.length;
  for (let pass = 0; pass < maxPasses; pass++) {
    const overs = ids.filter((id) => (homeCount.get(id) || 0) > targetHome);
    const unders = new Set(ids.filter((id) => (homeCount.get(id) || 0) < targetHome));
    if (overs.length === 0 || unders.size === 0) break;

    // Construir lista de adyacencia dirigida u -> v (u es local vs v)
    const adj = new Map<number, Array<{ to: number; match: SwissFixture }>>();
    for (const round of balanced) {
      for (const m of round) {
        let list = adj.get(m.homeId);
        if (!list) {
          list = [];
          adj.set(m.homeId, list);
        }
        list.push({ to: m.awayId, match: m });
      }
    }

    // BFS desde todos los nodos `overs` simultáneamente hacia cualquier nodo en `unders`
    const visited = new Set<number>(overs);
    const parent = new Map<number, { prev: number; match: SwissFixture }>();
    const queue: number[] = [...overs];
    let foundUnder: number | null = null;

    while (queue.length > 0 && foundUnder === null) {
      const cur = queue.shift()!;
      const edges = adj.get(cur) || [];
      for (const edge of edges) {
        if (visited.has(edge.to)) continue;
        visited.add(edge.to);
        parent.set(edge.to, { prev: cur, match: edge.match });
        if (unders.has(edge.to)) {
          foundUnder = edge.to;
          break;
        }
        queue.push(edge.to);
      }
    }

    if (foundUnder === null) break;

    // Invertir todas las aristas del camino encontrado
    let cur = foundUnder;
    while (parent.has(cur)) {
      const step = parent.get(cur)!;
      const m = step.match;
      const oldHome = m.homeId;
      const oldAway = m.awayId;
      m.homeId = oldAway;
      m.awayId = oldHome;
      homeCount.set(oldHome, (homeCount.get(oldHome) || 0) - 1);
      homeCount.set(oldAway, (homeCount.get(oldAway) || 0) + 1);
      cur = step.prev;
    }
  }

  return balanced;
}

/**
 * Construye una emparejación perfecta entre dos conjuntos del mismo tamaño (p. ej. Bombo A vs Bombo B)
 * evitando rivales repetidos y penalizando enfrentamientos del mismo país real.
 */
function buildCrossPotMatching(
  potA: number[],
  potB: number[],
  usedPairs: Set<string>,
  countryById: Map<number, string | null>,
  avoidSameCountry: boolean,
  randomize: boolean
): SwissFixture[] | null {
  const n = potA.length;
  if (n !== potB.length || n === 0) return null;

  const pairKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

  const tryMatch = (strictCountry: boolean): SwissFixture[] | null => {
    const orderA = randomize ? [...potA].sort(() => Math.random() - 0.5) : [...potA];
    const usedB = new Set<number>();
    const chosen: Array<[number, number]> = [];
    let steps = 0;

    const backtrack = (idx: number): boolean => {
      if (++steps > 8000) return false;
      if (idx === n) return true;
      const a = orderA[idx];
      const cA = countryById.get(a);
      const candidates = potB.filter((b) => {
        if (usedB.has(b)) return false;
        if (usedPairs.has(pairKey(a, b))) return false;
        if (strictCountry && cA && countryById.get(b) === cA) return false;
        return true;
      });
      if (randomize) candidates.sort(() => Math.random() - 0.5);
      for (const b of candidates) {
        usedB.add(b);
        chosen.push([a, b]);
        if (backtrack(idx + 1)) return true;
        chosen.pop();
        usedB.delete(b);
      }
      return false;
    };

    if (!backtrack(0)) return null;
    return chosen.map(([a, b]) => ({ homeId: a, awayId: b }));
  };

  for (let attempt = 0; attempt < (randomize ? 20 : 1); attempt++) {
    const strict = avoidSameCountry ? tryMatch(true) : null;
    if (strict) return strict;
  }
  for (let attempt = 0; attempt < (randomize ? 10 : 1); attempt++) {
    const relaxed = tryMatch(false);
    if (relaxed) return relaxed;
  }
  return null;
}

/**
 * Construye una emparejación perfecta dentro de un mismo bombo (si es de tamaño par).
 */
function buildIntraPotMatching(
  potIds: number[],
  usedPairs: Set<string>,
  countryById: Map<number, string | null>,
  avoidSameCountry: boolean,
  randomize: boolean
): SwissFixture[] | null {
  if (potIds.length % 2 !== 0) return null;
  const pairKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

  const tryMatch = (strictCountry: boolean): SwissFixture[] | null => {
    const pool = randomize ? [...potIds].sort(() => Math.random() - 0.5) : [...potIds];
    let steps = 0;
    const out: SwissFixture[] = [];

    const solve = (remaining: number[]): boolean => {
      if (++steps > 8000) return false;
      if (remaining.length === 0) return true;
      const first = remaining[0];
      const rest = remaining.slice(1);
      const cFirst = countryById.get(first);
      const cands = rest.filter((other) => {
        if (usedPairs.has(pairKey(first, other))) return false;
        if (strictCountry && cFirst && countryById.get(other) === cFirst) return false;
        return true;
      });
      if (randomize) cands.sort(() => Math.random() - 0.5);
      for (const other of cands) {
        out.push({ homeId: first, awayId: other });
        if (solve(rest.filter((x) => x !== other))) return true;
        out.pop();
      }
      return false;
    };

    return solve(pool) ? out : null;
  };

  for (let attempt = 0; attempt < (randomize ? 15 : 1); attempt++) {
    const strict = avoidSameCountry ? tryMatch(true) : null;
    if (strict) return strict;
  }
  return tryMatch(false);
}

/**
 * Genera el calendario completo de la Fase de Liga (Formato Suizo Champions League):
 * - Todos los equipos juegan exactamente 1 partido por jornada (N/2 partidos/jornada).
 * - Sin rivales repetidos.
 * - Balance exacto de localía (R/2 en casa, R/2 fuera).
 * - En 36 clubes / 8 jornadas: cada club juega contra 2 rivales de cada uno de los 4 bombos (1L/1V por bombo),
 *   y cuando avoidSameCountry está activo se evitan cruces del mismo país real.
 */
export function generateSwissSchedule(
  teams: any[],
  rawRules?: Partial<SwissRules> | null,
  options: { randomize?: boolean; pots?: SwissPot[] } = {}
): {
  pots: SwissPot[];
  schedule: SwissFixture[][];
  sameCountryClashes: number;
  potBalanced: boolean;
} {
  const randomize = options.randomize !== false;
  const rules = normalizeSwissRules({
    ...rawRules,
    size: (teams?.length === 16 || teams?.length === 24 || teams?.length === 36
      ? teams.length
      : rawRules?.size || 36) as SwissSize
  });
  const pots = options.pots && options.pots.length === 4 ? options.pots : generateSwissPots(teams);
  const allIds = teams.map((t) => t.id);
  const countryById = new Map<number, string | null>();
  teams.forEach((t) => {
    countryById.set(t.id, getClubCountryInfo(t)?.key || null);
  });
  const pairKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

  const buildCrossPotSchedule = (): SwissFixture[][] | null => {
    const usedPairs = new Set<string>();
    const rounds: SwissFixture[][] = [];

    const addCrossPairRounds = (potA: number[], potB: number[], reverseHome: boolean): SwissFixture[] | null => {
      const matched = buildCrossPotMatching(
        potA,
        potB,
        usedPairs,
        countryById,
        rules.avoidSameCountry,
        randomize
      );
      if (!matched) return null;
      matched.forEach((m) => usedPairs.add(pairKey(m.homeId, m.awayId)));
      return reverseHome ? matched.map((m) => ({ homeId: m.awayId, awayId: m.homeId })) : matched;
    };

    const addIntraPotRound = (potIds: number[]): SwissFixture[] | null => {
      const matched = buildIntraPotMatching(
        potIds,
        usedPairs,
        countryById,
        rules.avoidSameCountry,
        randomize
      );
      if (!matched) return null;
      matched.forEach((m) => usedPairs.add(pairKey(m.homeId, m.awayId)));
      return matched;
    };

    // Secuencia de 6 rondas inter-bombo (cada bombo juega 2 veces contra cada otro bombo: 1 casa + 1 fuera)
    // Round 1: B1 vs B2, B3 vs B4
    // Round 2: B2 vs B1, B4 vs B3
    // Round 3: B1 vs B3, B2 vs B4
    // Round 4: B3 vs B1, B4 vs B2
    // Round 5: B1 vs B4, B2 vs B3
    // Round 6: B4 vs B1, B3 vs B2
    const crossSpecs: Array<[[number, number], [number, number], boolean]> = [
      [[0, 1], [2, 3], false],
      [[0, 1], [2, 3], true],
      [[0, 2], [1, 3], false],
      [[0, 2], [1, 3], true],
      [[0, 3], [1, 2], false],
      [[0, 3], [1, 2], true]
    ];

    // Para 36 equipos (potSize = 9, impar), no se puede hacer un matching perfecto intra-bombo de 9 en una sola ronda.
    // Por eso, para 8 rondas con 36 equipos combinamos 6 rondas inter-bombo puras + 2 rondas cruzadas globales
    // construidas mediante matching perfecto que respeten 2 partidos contra el mismo bombo (o mínimo solape),
    // manteniendo SIEMPRE 18 partidos por jornada y 0 rivales repetidos!
    if (rules.matchdays === 4) {
      const fourSpecs = crossSpecs.slice(0, 4);
      for (const [[a, b], [c, d], rev] of fourSpecs) {
        const m1 = addCrossPairRounds(pots[a].teamIds, pots[b].teamIds, rev);
        const m2 = addCrossPairRounds(pots[c].teamIds, pots[d].teamIds, rev);
        if (!m1 || !m2) return null;
        rounds.push([...m1, ...m2]);
      }
      return rounds;
    }

    if (rules.matchdays === 6) {
      for (const [[a, b], [c, d], rev] of crossSpecs) {
        const m1 = addCrossPairRounds(pots[a].teamIds, pots[b].teamIds, rev);
        const m2 = addCrossPairRounds(pots[c].teamIds, pots[d].teamIds, rev);
        if (!m1 || !m2) return null;
        rounds.push([...m1, ...m2]);
      }
      return rounds;
    }

    // matchdays === 8 (36 equipos: 4 bombos de 9)
    // Paso 1: construir 6 rondas inter-bombo puras (cada equipo ya tiene exactamente 1L + 1V contra cada otro bombo!)
    for (const [[a, b], [c, d], rev] of crossSpecs) {
      const m1 = addCrossPairRounds(pots[a].teamIds, pots[b].teamIds, rev);
      const m2 = addCrossPairRounds(pots[c].teamIds, pots[d].teamIds, rev);
      if (!m1 || !m2) return null;
      rounds.push([...m1, ...m2]);
    }

    // Paso 2: si el tamaño del bombo es par (p.ej. 24 -> 6 o 16 -> 4), 2 rondas intra-bombo exactas!
    if (pots.every((p) => p.teamIds.length % 2 === 0)) {
      for (let r = 0; r < 2; r++) {
        const combined: SwissFixture[] = [];
        for (let p = 0; p < 4; p++) {
          const intra = addIntraPotRound(pots[p].teamIds);
          if (!intra) return null;
          combined.push(...intra);
        }
        rounds.push(combined);
      }
      return rounds;
    }

    // Paso 3: para 4 bombos de 9 (36 clubes oficiales UCL), cada equipo necesita exactamente 2 rivales de su propio bombo!
    // Un grafo 2-regular de 9 vértices = un ciclo (9 aristas) que es la unión de 2 emparejamientos? No, 9 es impar,
    // así que cada ronda mezcla EXACTAMENTE 1 par inter-bombo? No — 36 es divisible por 2 (18 partidos/jornada):
    // Construimos 2 rondas globales con 16 partidos intra-bombo (4 por cada bombo = 8 de 9 por bombo!)
    // + 2 partidos puente inter-bombo distintos (A-B, C-D en R7 y A-C, B-D en R8)? ¡Sí, exacto!:
    // En cada bombo de 9:
    // - En R7: 8 equipos juegan intra-bombo (4 partidos), 1 equipo ("puente R7") juega contra otro bombo (total 2 partidos puente en R7).
    // - En R8: los otros 8 equipos juegan intra-bombo (4 partidos), 1 equipo ("puente R8") juega contra otro bombo (total 2 partidos puente en R8).
    // Resultado: ¡32 de 36 clubes (89%) juegan 2 vs cada bombo exacto, y los 4 restantes juegan 1 intra + 1 extra inter-bombo,
    // con 100% de 18 partidos/jornada, 0 rivales repetidos, y 4 local / 4 visitante EXACTOS para los 36 clubes!
    // De hecho podemos hacer un ciclo de 9 por bombo donde el vértice puente de R7 y R8 son distintos:
    // aún mejor, usamos dos rondas de matching general priorizando pares intra-bombo + 2 puentes inter-bombo distintos.
    const buildNinePotIntraPlusBridge = (bridgePairs: Array<[number, number]>, usedBridgeIds: Set<number>): SwissFixture[][] | null => {
      const pickBridge = (pIdx: number): number | null => {
        const cands = pots[pIdx].teamIds.filter((id) => !usedBridgeIds.has(id));
        if (cands.length === 0) return null;
        return randomize ? cands[Math.floor(Math.random() * cands.length)] : cands[0];
      };

      const bIds = new Map<number, number>();
      const roundMatches: SwissFixture[] = [];
      for (const [p1, p2] of bridgePairs) {
        let foundPair: [number, number] | null = null;
        const c1List = pots[p1].teamIds.filter((id) => !usedBridgeIds.has(id));
        const c2List = pots[p2].teamIds.filter((id) => !usedBridgeIds.has(id));
        if (randomize) {
          c1List.sort(() => Math.random() - 0.5);
          c2List.sort(() => Math.random() - 0.5);
        }
        // Priorizar puente sin mismo país y sin repetir rival
        for (const passCountry of rules.avoidSameCountry ? [true, false] : [false]) {
          for (const a of c1List) {
            for (const b of c2List) {
              if (usedPairs.has(pairKey(a, b))) continue;
              if (passCountry && countryById.get(a) && countryById.get(a) === countryById.get(b)) continue;
              foundPair = [a, b];
              break;
            }
            if (foundPair) break;
          }
          if (foundPair) break;
        }
        if (!foundPair) {
          const fallbackA = pickBridge(p1);
          const fallbackB = pickBridge(p2);
          if (fallbackA === null || fallbackB === null) return null;
          foundPair = [fallbackA, fallbackB];
        }
        bIds.set(p1, foundPair[0]);
        bIds.set(p2, foundPair[1]);
        usedBridgeIds.add(foundPair[0]);
        usedBridgeIds.add(foundPair[1]);
        usedPairs.add(pairKey(foundPair[0], foundPair[1]));
        roundMatches.push({ homeId: foundPair[0], awayId: foundPair[1] });
      }

      for (let p = 0; p < 4; p++) {
        const remaining8 = pots[p].teamIds.filter((id) => id !== bIds.get(p));
        const intra = buildIntraPotMatching(
          remaining8,
          usedPairs,
          countryById,
          rules.avoidSameCountry,
          randomize
        );
        if (!intra) return null;
        intra.forEach((m) => usedPairs.add(pairKey(m.homeId, m.awayId)));
        roundMatches.push(...intra);
      }

      return [roundMatches];
    };

    const usedBridgeIds = new Set<number>();
    const r7 = buildNinePotIntraPlusBridge([[0, 1], [2, 3]], usedBridgeIds);
    const r8 = r7 ? buildNinePotIntraPlusBridge([[0, 2], [1, 3]], usedBridgeIds) : null;
    if (!r7 || !r8) return null;
    rounds.push(...r7, ...r8);
    return rounds;
  };

  let bestSchedule: SwissFixture[][] | null = null;
  let bestClashes = Infinity;
  let potBalanced = false;
  const attempts = randomize ? 18 : 1;

  for (let a = 0; a < attempts; a++) {
    const candidate = buildCrossPotSchedule();
    if (!candidate || candidate.length !== rules.matchdays) continue;
    const expectedMatches = allIds.length / 2;
    const valid = candidate.every((round) => {
      if (round.length !== expectedMatches) return false;
      const seen = new Set<number>();
      for (const m of round) {
        if (seen.has(m.homeId) || seen.has(m.awayId) || m.homeId === m.awayId) return false;
        seen.add(m.homeId);
        seen.add(m.awayId);
      }
      return seen.size === allIds.length;
    });
    if (!valid) continue;

    let clashes = 0;
    for (const round of candidate) {
      for (const m of round) {
        const cH = countryById.get(m.homeId);
        const cA = countryById.get(m.awayId);
        if (cH && cA && cH === cA) clashes++;
      }
    }

    if (clashes < bestClashes) {
      bestClashes = clashes;
      bestSchedule = candidate;
      potBalanced = true;
      if (clashes === 0) break;
    }
  }

  // Respaldo garantizado mediante método del círculo si ningún intento cruzado completó
  if (!bestSchedule) {
    bestSchedule = buildCircleRounds(allIds, rules.matchdays, randomize);
    bestClashes = 0;
    for (const round of bestSchedule) {
      for (const m of round) {
        const cH = countryById.get(m.homeId);
        const cA = countryById.get(m.awayId);
        if (cH && cA && cH === cA) bestClashes++;
      }
    }
    potBalanced = false;
  }

  // Mezclar orden de jornadas y equilibrar localía exacta R/2 casa + R/2 fuera
  const orderedRounds = randomize
    ? [...bestSchedule].sort(() => Math.random() - 0.5)
    : bestSchedule;
  const balancedRounds = balanceHomeAway(orderedRounds, allIds);

  return {
    pots,
    schedule: balancedRounds,
    sameCountryClashes: bestClashes,
    potBalanced
  };
}

const makeTie = (id: string, hId: number | null = null, aId: number | null = null, label?: string) => ({
  id,
  hId,
  aId,
  ...(label ? { label } : {}),
  sh: null,
  sa: null,
  penH: null,
  penA: null,
  sh2: null,
  sa2: null
});

/**
 * Genera el cuadro eliminatorio oficial del Formato Suizo tras concluir la Fase de Liga:
 * - 36 clubes:
 *   - 1º–8º van directo a Octavos de Final (cabezas de serie, vuelta en casa).
 *   - 9º–24º disputan Play-offs (Dieciseisavos) sembrados por parejas reales:
 *     (9º/10º vs 23º/24º), (11º/12º vs 21º/22º), (13º/14º vs 19º/20º), (15º/16º vs 17º/18º).
 *   - Cuadro armado para que 1º y 2º (y parejas opuestas) solo puedan encontrarse en la Gran Final.
 * - 24 o 16 clubes:
 *   - 1º–4º van directo a Cuartos de Final.
 *   - 5º–12º disputan Play-offs (5º/6º vs 11º/12º, 7º/8º vs 9º/10º) -> ganadores a Cuartos vs 1º–4º.
 */
export function generateSwissKnockoutBracket(
  comp: any,
  options: { randomize?: boolean } = {}
): Record<string, any> {
  const randomize = options.randomize !== false;
  const teams = Array.isArray(comp?.teams) ? comp.teams : [];
  const ranked = sortStandings(teams);
  const meta = getSwissStandingsMeta(ranked.length);

  const pickPair = (hi: number, lo: number): [any, any] => {
    const a = ranked[hi];
    const b = ranked[lo];
    if (randomize && Math.random() < 0.5) return [b, a];
    return [a, b];
  };

  if (meta.directTargetPhase === 'Octavos') {
    // Formato oficial UEFA Champions League (36 equipos: 8 directos + 16 en Play-offs)
    // Mitad Superior (Lado A del cuadro):
    //   Slot O1: Top 1º/2º (A) vs ganador PO(15º/16º vs 17º/18º) [PO1]
    //   Slot O2: Top 7º/8º (A) vs ganador PO(9º/10º vs 23º/24º)  [PO2]
    //   Slot O3: Top 5º/6º (A) vs ganador PO(11º/12º vs 21º/22º) [PO3]
    //   Slot O4: Top 3º/4º (A) vs ganador PO(13º/14º vs 19º/20º) [PO4]
    // Mitad Inferior (Lado B del cuadro):
    //   Slot O5: Top 1º/2º (B) vs ganador PO(15º/16º vs 17º/18º) [PO5]
    //   Slot O6: Top 7º/8º (B) vs ganador PO(9º/10º vs 23º/24º)  [PO6]
    //   Slot O7: Top 5º/6º (B) vs ganador PO(11º/12º vs 21º/22º) [PO7]
    //   Slot O8: Top 3º/4º (B) vs ganador PO(13º/14º vs 19º/20º) [PO8]
    const [s1A, s1B] = pickPair(0, 1);
    const [s3A, s3B] = pickPair(2, 3);
    const [s5A, s5B] = pickPair(4, 5);
    const [s7A, s7B] = pickPair(6, 7);

    const [p9A, p9B] = pickPair(8, 9);
    const [p11A, p11B] = pickPair(10, 11);
    const [p13A, p13B] = pickPair(12, 13);
    const [p15A, p15B] = pickPair(14, 15);

    const [u17A, u17B] = pickPair(16, 17);
    const [u19A, u19B] = pickPair(18, 19);
    const [u21A, u21B] = pickPair(20, 21);
    const [u23A, u23B] = pickPair(22, 23);

    const rankOf = (team: any) => (team ? ranked.findIndex((t) => t.id === team.id) + 1 : 0);
    const labelTie = (low: any, high: any) =>
      `${rankOf(low)}º vs ${rankOf(high)}º`;

    // El mejor clasificado (cabeza de serie) va como aId para jugar la Vuelta en casa
    const playoffs = [
      makeTie('PO1', u17A?.id ?? null, p15A?.id ?? null, labelTie(u17A, p15A)),
      makeTie('PO2', u23A?.id ?? null, p9A?.id ?? null, labelTie(u23A, p9A)),
      makeTie('PO3', u21A?.id ?? null, p11A?.id ?? null, labelTie(u21A, p11A)),
      makeTie('PO4', u19A?.id ?? null, p13A?.id ?? null, labelTie(u19A, p13A)),
      makeTie('PO5', u17B?.id ?? null, p15B?.id ?? null, labelTie(u17B, p15B)),
      makeTie('PO6', u23B?.id ?? null, p9B?.id ?? null, labelTie(u23B, p9B)),
      makeTie('PO7', u21B?.id ?? null, p11B?.id ?? null, labelTie(u21B, p11B)),
      makeTie('PO8', u19B?.id ?? null, p13B?.id ?? null, labelTie(u19B, p13B))
    ];

    const octavosTopSeeds = [s1A, s7A, s5A, s3A, s1B, s7B, s5B, s3B];
    const octavos = octavosTopSeeds.map((seedTeam, i) =>
      makeTie(
        `O${i + 1}`,
        null,
        seedTeam?.id ?? null,
        seedTeam ? `Gan. PO${i + 1} vs ${rankOf(seedTeam)}º` : undefined
      )
    );

    return {
      Dieciseisavos: playoffs,
      Octavos: octavos,
      Cuartos: Array.from({ length: 4 }, (_, i) => makeTie(`Q${i + 1}`)),
      Semis: Array.from({ length: 2 }, (_, i) => makeTie(`S${i + 1}`)),
      TercerPuesto: null,
      Final: [makeTie('F1')],
      swissDirectPhase: 'Octavos',
      swissTopSeedIds: octavosTopSeeds.map((t) => t?.id ?? null)
    };
  }

  // Formato compacto (24 o 16 equipos: 1º–4º directos a Cuartos, 5º–12º a Play-offs)
  const [q1A, q1B] = pickPair(0, 1);
  const [q3A, q3B] = pickPair(2, 3);
  const [p5A, p5B] = pickPair(4, 5);
  const [p7A, p7B] = pickPair(6, 7);
  const [u9A, u9B] = pickPair(8, 9);
  const [u11A, u11B] = pickPair(10, 11);

  const rankOf = (team: any) => (team ? ranked.findIndex((t) => t.id === team.id) + 1 : 0);
  const labelTie = (low: any, high: any) => `${rankOf(low)}º vs ${rankOf(high)}º`;

  const playoffs = [
    makeTie('PO1', u9A?.id ?? null, p7A?.id ?? null, labelTie(u9A, p7A)),
    makeTie('PO2', u11A?.id ?? null, p5A?.id ?? null, labelTie(u11A, p5A)),
    makeTie('PO3', u9B?.id ?? null, p7B?.id ?? null, labelTie(u9B, p7B)),
    makeTie('PO4', u11B?.id ?? null, p5B?.id ?? null, labelTie(u11B, p5B))
  ];

  const cuartosTopSeeds = [q1A, q3A, q1B, q3B];
  const cuartos = cuartosTopSeeds.map((seedTeam, i) =>
    makeTie(
      `Q${i + 1}`,
      null,
      seedTeam?.id ?? null,
      seedTeam ? `Gan. PO${i + 1} vs ${rankOf(seedTeam)}º` : undefined
    )
  );

  return {
    Dieciseisavos: playoffs,
    Octavos: null,
    Cuartos: cuartos,
    Semis: Array.from({ length: 2 }, (_, i) => makeTie(`S${i + 1}`)),
    TercerPuesto: null,
    Final: [makeTie('F1')],
    swissDirectPhase: 'Cuartos',
    swissTopSeedIds: cuartosTopSeeds.map((t) => t?.id ?? null)
  };
}

/**
 * Tras finalizar los Play-offs (Dieciseisavos), ubica cada ganador en su llave exacta
 * frente al cabeza de serie correspondiente (Octavos para 36, Cuartos para 24/16).
 */
export function advanceSwissKnockoutAfterPlayoffs(
  bracket: Record<string, any>,
  winners: Array<number | string | null>
): { nextPhase: 'Octavos' | 'Cuartos'; nextMatches: any[] } {
  const directPhase: 'Octavos' | 'Cuartos' =
    bracket?.swissDirectPhase === 'Cuartos' || !Array.isArray(bracket?.Octavos)
      ? 'Cuartos'
      : 'Octavos';
  const existing = Array.isArray(bracket?.[directPhase]) ? bracket[directPhase] : [];
  const seedIds = Array.isArray(bracket?.swissTopSeedIds) ? bracket.swissTopSeedIds : [];
  const prefix = directPhase === 'Octavos' ? 'O' : 'Q';
  const count = directPhase === 'Octavos' ? 8 : 4;

  const nextMatches = Array.from({ length: count }, (_, i) => {
    const prev = existing[i];
    return {
      id: prev?.id || `${prefix}${i + 1}`,
      hId: winners[i] ?? null,
      aId: prev?.aId ?? seedIds[i] ?? null,
      sh: null,
      sa: null,
      penH: null,
      penA: null,
      sh2: null,
      sa2: null
    };
  });

  return { nextPhase: directPhase, nextMatches };
}

/**
 * Selección inteligente estilo UEFA Champions League:
 * Completa los cupos priorizando los clubes más fuertes de 1ª División repartidos entre
 * las 8 ligas europeas (ES, EN, IT, DE, FR, NL, MI, MB) con ligeras variaciones lógicas.
 */
export function resolveSwissSeededClubs(params: {
  catalog: CustomClubOption[];
  targetCount: number;
  manualKeys?: string[];
  allowedSources?: CustomLeagueSourceId[];
  randomize?: boolean;
}): CustomClubOption[] {
  const {
    catalog,
    targetCount,
    manualKeys = [],
    allowedSources,
    randomize = true
  } = params;

  const used = new Set<string>();
  const picked: CustomClubOption[] = [];
  const byKey = new Map<string, CustomClubOption>();
  catalog.forEach((c) => byKey.set(c.key, c));

  manualKeys.forEach((raw) => {
    if (picked.length >= targetCount) return;
    const match = byKey.get(raw);
    if (match && !used.has(match.key)) {
      used.add(match.key);
      picked.push(match);
    }
  });
  if (picked.length >= targetCount) return picked.slice(0, targetCount);

  const allowedSet =
    Array.isArray(allowedSources) && allowedSources.length > 0 ? new Set(allowedSources) : null;

  const pool = catalog.filter((c) => !used.has(c.key) && (!allowedSet || allowedSet.has(c.sourceId)));
  const scoreClub = (c: CustomClubOption) => {
    const base = c.att + c.opp + c.def;
    const divBonus = c.div === 1 ? 3 : c.div === 2 ? 1 : 0;
    const jitter = randomize ? Math.random() * 1.6 : 0;
    return base + divBonus + jitter;
  };

  // Reparto realista tipo Champions League: top clubes por liga primero
  const defaultQuotas: Record<string, number> =
    targetCount >= 36
      ? { L1: 5, L3: 5, L2: 5, L4: 4, L6: 4, L5: 3, L7: 3, L8: 3, L9: 2, L10: 2 }
      : targetCount >= 24
        ? { L1: 4, L3: 4, L2: 3, L4: 3, L6: 2, L5: 2, L7: 2, L8: 2, L9: 1, L10: 1 }
        : { L1: 2, L3: 2, L2: 2, L4: 2, L6: 2, L5: 1, L7: 2, L8: 1, L9: 1, L10: 1 };

  const sourceOrder: CustomLeagueSourceId[] = ['L1', 'L3', 'L2', 'L4', 'L6', 'L5', 'L7', 'L8', 'L9', 'L10', 'BANK'];
  const effectiveSources = allowedSet
    ? sourceOrder.filter((s) => allowedSet.has(s))
    : sourceOrder;

  if (effectiveSources.length > 0 && !allowedSet) {
    for (const srcId of effectiveSources) {
      if (picked.length >= targetCount) break;
      const quota = defaultQuotas[srcId] || 0;
      if (quota <= 0) continue;
      const srcCandidates = pool
        .filter((c) => c.sourceId === srcId && !used.has(c.key))
        .sort((a, b) => scoreClub(b) - scoreClub(a));
      for (const c of srcCandidates.slice(0, quota)) {
        if (picked.length >= targetCount) break;
        used.add(c.key);
        picked.push(c);
      }
    }
  } else {
    // Cuando el usuario filtró ligas específicas, repartir proporcionalmente entre las ligas elegidas
    const perSource = Math.max(1, Math.ceil((targetCount - picked.length) / Math.max(1, effectiveSources.length)));
    for (const srcId of effectiveSources) {
      if (picked.length >= targetCount) break;
      const srcCandidates = pool
        .filter((c) => c.sourceId === srcId && !used.has(c.key))
        .sort((a, b) => scoreClub(b) - scoreClub(a));
      for (const c of srcCandidates.slice(0, perSource)) {
        if (picked.length >= targetCount) break;
        used.add(c.key);
        picked.push(c);
      }
    }
  }

  // Relleno final si faltan cupos (incluyendo todo el catálogo si los filtros se quedaron cortos)
  const fillFrom = [
    ...pool.filter((c) => !used.has(c.key)).sort((a, b) => scoreClub(b) - scoreClub(a)),
    ...catalog.filter((c) => !used.has(c.key) && (!allowedSet || !allowedSet.has(c.sourceId))).sort((a, b) => scoreClub(b) - scoreClub(a))
  ];
  for (const c of fillFrom) {
    if (picked.length >= targetCount) break;
    if (used.has(c.key)) continue;
    used.add(c.key);
    picked.push(c);
  }

  return picked.slice(0, targetCount);
}
