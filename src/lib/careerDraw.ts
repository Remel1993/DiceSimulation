import { LEAGUE_IDS, sortStandings } from './leagueEngine';
import { worstTeams } from './career';

export interface LuckyStarterCandidate {
  team: any;
  compId: string;
  leagueName: string;
  totalTeams: number;
  totalRounds: number;
  strength: number;
  weight: number;
  probability: number;
  rankLabel: string;
}

export const getTeamStrength = (team: any): number =>
  (Number(team?.att) || 0) + (Number(team?.opp) || 0) + (Number(team?.def) || 0);

/**
 * Peso inversamente exponencial según la fuerza del club:
 * cada punto menos de fuerza multiplica por 3 las probabilidades respecto al nivel superior.
 */
export const computeStarterCandidateWeight = (
  strength: number,
  maxStrengthInPool: number
): number => {
  const diff = Math.max(0, maxStrengthInPool - strength);
  return Math.pow(3, Math.min(diff, 10));
};

/**
 * Construye el bombo con los 5 peores rankeados de la 3ª División de todas
 * las ligas nacionales (L1-L6) y ambas Misceláneas (L7-L8).
 */
export const buildStarterDrawPool = (
  comps: Record<string, any> | null | undefined
): LuckyStarterCandidate[] => {
  if (!comps || typeof comps !== 'object') return [];

  const rawEntries: Array<Omit<LuckyStarterCandidate, 'weight' | 'probability'>> = [];

  for (const compId of LEAGUE_IDS) {
    const comp = comps[compId];
    const hasDiv3 = Array.isArray(comp?.teams3) && comp.teams3.length > 0;
    const poolTeams = hasDiv3 ? comp.teams3 : comp?.teams2;
    const poolMatchday = hasDiv3 ? (comp.matchday3 || 0) : (comp?.matchday2 || 0);
    if (!comp || !Array.isArray(poolTeams) || poolTeams.length === 0) continue;

    const validTeams = poolTeams.filter(
      (t: any) => t && !t.isFlag && !t.region && !t.wcOrigin
    );
    if (validTeams.length === 0) continue;

    const playedAny =
      poolMatchday > 0 || validTeams.some((t: any) => (t.p || 0) > 0);

    let worstFive: any[];
    let rankIndices: number[];
    if (playedAny) {
      const sorted = sortStandings(validTeams);
      const start = Math.max(0, sorted.length - 5);
      worstFive = sorted.slice(start);
      rankIndices = worstFive.map((_, idx) => start + idx + 1);
    } else {
      worstFive = worstTeams(validTeams, 5);
      rankIndices = worstFive.map((_, idx) => idx + 1);
    }

    const totalTeams = validTeams.length;
    const totalRounds = totalTeams >= 2 ? (totalTeams - 1) * 2 : 38;
    const leagueName = comp.name || compId;

    worstFive.forEach((team, idx) => {
      rawEntries.push({
        team,
        compId,
        leagueName,
        totalTeams,
        totalRounds,
        strength: getTeamStrength(team),
        rankLabel: playedAny ? `${rankIndices[idx]}º en tabla` : `Top ${rankIndices[idx]} menor fuerza`
      });
    });
  }

  if (rawEntries.length === 0) return [];

  const maxStrength = rawEntries.reduce(
    (max, item) => Math.max(max, item.strength),
    rawEntries[0].strength
  );

  const weighted = rawEntries.map(item => ({
    ...item,
    weight: computeStarterCandidateWeight(item.strength, maxStrength)
  }));

  const totalWeight = weighted.reduce((sum, item) => sum + item.weight, 0);

  return weighted.map(item => ({
    ...item,
    probability: totalWeight > 0 ? item.weight / totalWeight : 1 / weighted.length
  }));
};

/**
 * Selecciona un club al azar ponderado por menor fuerza dentro del bombo.
 */
export const drawLuckyStarterClub = (
  pool: LuckyStarterCandidate[],
  rng: () => number = Math.random
): LuckyStarterCandidate | null => {
  if (!Array.isArray(pool) || pool.length === 0) return null;

  const totalWeight = pool.reduce((sum, item) => sum + Math.max(0, item.weight || 0), 0);
  if (totalWeight <= 0) {
    const idx = Math.min(pool.length - 1, Math.max(0, Math.floor(rng() * pool.length)));
    return pool[idx];
  }

  const rawRoll = Math.min(0.999999999, Math.max(0, rng()));
  let cursor = rawRoll * totalWeight;

  for (const item of pool) {
    const w = Math.max(0, item.weight || 0);
    if (cursor < w) return item;
    cursor -= w;
  }

  return pool[pool.length - 1];
};
