/**
 * Fuente única de verdad para los cupos europeos por liga nacional (36 UCL + 36 UEL + 36 UECL = 108 clubes).
 * Garantiza coherencia total entre la clasificación en tabla (colores/leyenda),
 * el Modo Carrera y la generación automática de Champions, Europa League y Conference League.
 */

export interface EuropeanLeagueConfig {
  id: string;
  country: string;
  code: string;
  clQuota: number;
  uelQuota: number;
  ueclQuota: number;
}

export const EUROPEAN_LEAGUE_CONFIGS: readonly EuropeanLeagueConfig[] = [
  { id: 'L1', country: 'España', code: 'ES', clQuota: 5, uelQuota: 4, ueclQuota: 3 },
  { id: 'L3', country: 'Inglaterra', code: 'EN', clQuota: 5, uelQuota: 4, ueclQuota: 3 },
  { id: 'L2', country: 'Italia', code: 'IT', clQuota: 5, uelQuota: 4, ueclQuota: 3 },
  { id: 'L4', country: 'Alemania', code: 'DE', clQuota: 4, uelQuota: 4, ueclQuota: 4 },
  { id: 'L6', country: 'Francia', code: 'FR', clQuota: 4, uelQuota: 4, ueclQuota: 3 },
  { id: 'L5', country: 'Países Bajos', code: 'NL', clQuota: 3, uelQuota: 3, ueclQuota: 4 },
  { id: 'L7', country: 'Miscelánea A', code: 'MI', clQuota: 3, uelQuota: 3, ueclQuota: 4 },
  { id: 'L8', country: 'Miscelánea B', code: 'MB', clQuota: 3, uelQuota: 3, ueclQuota: 4 },
  { id: 'L9', country: 'Miscelánea C', code: 'MC', clQuota: 2, uelQuota: 4, ueclQuota: 4 },
  { id: 'L10', country: 'Miscelánea D', code: 'MD', clQuota: 2, uelQuota: 3, ueclQuota: 4 }
];

const DEFAULT_FALLBACK_QUOTAS = {
  clQuota: 4,
  uelQuota: 4,
  ueclQuota: 4
};

export interface EuropeanQuotaRanges {
  clQuota: number;
  uelQuota: number;
  ueclQuota: number;
  clStart: number;
  clEnd: number;
  uelStart: number;
  uelEnd: number;
  ueclStart: number;
  ueclEnd: number;
}

export function getEuropeanQuotas(compId?: string | null): EuropeanQuotaRanges {
  const cfg = compId
    ? EUROPEAN_LEAGUE_CONFIGS.find((c) => c.id === compId || c.code === compId)
    : undefined;
  const clQuota = cfg?.clQuota ?? DEFAULT_FALLBACK_QUOTAS.clQuota;
  const uelQuota = cfg?.uelQuota ?? DEFAULT_FALLBACK_QUOTAS.uelQuota;
  const ueclQuota = cfg?.ueclQuota ?? DEFAULT_FALLBACK_QUOTAS.ueclQuota;
  return {
    clQuota,
    uelQuota,
    ueclQuota,
    clStart: 1,
    clEnd: clQuota,
    uelStart: clQuota + 1,
    uelEnd: clQuota + uelQuota,
    ueclStart: clQuota + uelQuota + 1,
    ueclEnd: clQuota + uelQuota + ueclQuota
  };
}

export type EuropeanCompetitionZone = 'ucl' | 'uel' | 'uecl' | null;

export function getEuropeanCompetitionForRank(
  rank: number,
  compId?: string | null
): EuropeanCompetitionZone {
  if (!Number.isFinite(rank) || rank < 1) return null;
  const q = getEuropeanQuotas(compId);
  if (rank <= q.clEnd) return 'ucl';
  if (rank <= q.uelEnd) return 'uel';
  if (rank <= q.ueclEnd) return 'uecl';
  return null;
}
