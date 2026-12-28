// Pure helpers for Career Mode league standings & statistics presentation

import { getEuropeanQuotas } from './europeanQuotas.ts';

export type LeagueZoneType = 'ucl' | 'uel' | 'uecl' | 'promotion' | 'relegation' | 'mid';

export interface LeagueZoneMeta {
  zone: LeagueZoneType;
  label: string;
  shortLabel: string;
  rankClass: string;
  markerClass: string;
  badgeClass: string;
  rowBgClass: string;
  stickyBgClass: string;
}

export interface LeagueLegendItem {
  zone: LeagueZoneType;
  range: string;
  label: string;
  dotClass: string;
}

export interface ClubTableStats {
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  gdText: string;
  pts: number;
  ppg: string;
  winRate: number;
}

export function formatGoalDiff(gf: number = 0, ga: number = 0): string {
  const diff = (Number(gf) || 0) - (Number(ga) || 0);
  if (diff > 0) return `+${diff}`;
  return `${diff}`;
}

export function computeClubTableStats(team: any): ClubTableStats {
  const played = Math.max(0, Number(team?.p) || 0);
  const won = Math.max(0, Number(team?.w) || 0);
  const drawn = Math.max(0, Number(team?.d) || 0);
  const lost = Math.max(0, Number(team?.l) || 0);
  const gf = Math.max(0, Number(team?.gf) || 0);
  const ga = Math.max(0, Number(team?.ga) || 0);
  const pts = Math.max(0, Number(team?.pts) || 0);
  const gd = gf - ga;

  return {
    played,
    won,
    drawn,
    lost,
    gf,
    ga,
    gd,
    gdText: formatGoalDiff(gf, ga),
    pts,
    ppg: played > 0 ? (pts / played).toFixed(2) : '0.00',
    winRate: played > 0 ? Math.round((won / played) * 100) : 0,
  };
}

export function getLeagueZoneMeta(
  rank: number,
  totalTeams: number,
  divOrIsDiv2: boolean | number,
  compId?: string | null
): LeagueZoneMeta {
  const div = typeof divOrIsDiv2 === 'number' ? divOrIsDiv2 : (divOrIsDiv2 ? 2 : 1);

  if (div === 3) {
    if (rank >= 1 && rank <= 3) {
      return {
        zone: 'promotion',
        label: rank === 1 ? 'Líder · Ascenso a 2ª' : 'Ascenso a 2ª Div.',
        shortLabel: 'Ascenso',
        rankClass: rank === 1 ? 'text-amber-300' : 'text-emerald-400',
        markerClass: rank === 1 ? 'bg-amber-400' : 'bg-emerald-400',
        badgeClass: 'text-emerald-300',
        rowBgClass: 'bg-emerald-900/20',
        stickyBgClass: 'bg-[#082c1a]',
      };
    }
    return {
      zone: 'mid',
      label: 'Permanencia en 3ª',
      shortLabel: '3ª Div.',
      rankClass: 'text-slate-400',
      markerClass: 'bg-transparent',
      badgeClass: 'text-slate-300',
      rowBgClass: '',
      stickyBgClass: '',
    };
  }

  if (div === 2) {
    if (rank >= 1 && rank <= 3) {
      return {
        zone: 'promotion',
        label: rank === 1 ? 'Líder · Ascenso' : 'Ascenso a 1ª Div.',
        shortLabel: 'Ascenso',
        rankClass: rank === 1 ? 'text-amber-300' : 'text-emerald-400',
        markerClass: rank === 1 ? 'bg-amber-400' : 'bg-emerald-400',
        badgeClass: 'text-emerald-300',
        rowBgClass: 'bg-emerald-900/20',
        stickyBgClass: 'bg-[#082c1a]',
      };
    }
    if (totalTeams >= 10 && rank > totalTeams - 3) {
      return {
        zone: 'relegation',
        label: 'Descenso a 3ª Div.',
        shortLabel: 'Descenso',
        rankClass: 'text-rose-400',
        markerClass: 'bg-rose-500',
        badgeClass: 'text-rose-300',
        rowBgClass: 'bg-rose-900/20',
        stickyBgClass: 'bg-[#311219]',
      };
    }
    return {
      zone: 'mid',
      label: 'Permanencia en 2ª',
      shortLabel: '2ª Div.',
      rankClass: 'text-slate-400',
      markerClass: 'bg-transparent',
      badgeClass: 'text-slate-300',
      rowBgClass: '',
      stickyBgClass: '',
    };
  }

  const q = getEuropeanQuotas(compId);

  if (rank >= 1 && rank <= q.clEnd) {
    return {
      zone: 'ucl',
      label: rank === 1 ? 'Líder · Champions' : 'Champions League',
      shortLabel: 'UCL',
      rankClass: rank === 1 ? 'text-amber-300' : 'text-sky-400',
      markerClass: rank === 1 ? 'bg-amber-400' : 'bg-sky-400',
      badgeClass: rank === 1 ? 'text-amber-300' : 'text-sky-300',
      rowBgClass: 'bg-sky-950/25',
      stickyBgClass: 'bg-[#0a2335]',
    };
  }

  if (rank >= q.uelStart && rank <= q.uelEnd) {
    return {
      zone: 'uel',
      label: 'Europa League',
      shortLabel: 'UEL',
      rankClass: 'text-amber-400',
      markerClass: 'bg-amber-500',
      badgeClass: 'text-amber-300',
      rowBgClass: 'bg-amber-950/22',
      stickyBgClass: 'bg-[#281e09]',
    };
  }

  if (rank >= q.ueclStart && rank <= q.ueclEnd) {
    return {
      zone: 'uecl',
      label: 'Conference League',
      shortLabel: 'UECL',
      rankClass: 'text-emerald-400',
      markerClass: 'bg-emerald-400',
      badgeClass: 'text-emerald-300',
      rowBgClass: 'bg-emerald-950/22',
      stickyBgClass: 'bg-[#082c1a]',
    };
  }

  if (totalTeams >= 10 && rank > totalTeams - 3) {
    return {
      zone: 'relegation',
      label: 'Zona de Descenso',
      shortLabel: 'Descenso',
      rankClass: 'text-rose-400',
      markerClass: 'bg-rose-500',
      badgeClass: 'text-rose-300',
      rowBgClass: 'bg-rose-900/20',
      stickyBgClass: 'bg-[#311219]',
    };
  }

  return {
    zone: 'mid',
    label: 'Zona Media',
    shortLabel: 'Media',
    rankClass: 'text-slate-400',
    markerClass: 'bg-transparent',
    badgeClass: 'text-slate-300',
    rowBgClass: '',
    stickyBgClass: '',
  };
}

export function getLeagueZoneLegend(
  totalTeams: number,
  divOrIsDiv2: boolean | number,
  compId?: string | null
): LeagueLegendItem[] {
  const div = typeof divOrIsDiv2 === 'number' ? divOrIsDiv2 : (divOrIsDiv2 ? 2 : 1);

  if (div === 3) {
    return [
      {
        zone: 'promotion',
        range: '1º–3º',
        label: 'Ascenso directo a 2ª Div.',
        dotClass: 'bg-emerald-400',
      },
    ];
  }

  if (div === 2) {
    const items: LeagueLegendItem[] = [
      {
        zone: 'promotion',
        range: '1º–3º',
        label: 'Ascenso directo a 1ª Div.',
        dotClass: 'bg-emerald-400',
      },
    ];
    if (totalTeams >= 10) {
      items.push({
        zone: 'relegation',
        range: `${totalTeams - 2}º–${totalTeams}º`,
        label: 'Descenso a 3ª Div.',
        dotClass: 'bg-rose-500',
      });
    }
    return items;
  }

  const q = getEuropeanQuotas(compId);
  const items: LeagueLegendItem[] = [
    {
      zone: 'ucl',
      range: `1º–${q.clEnd}º`,
      label: 'Champions League',
      dotClass: 'bg-sky-400',
    },
    {
      zone: 'uel',
      range: `${q.uelStart}º–${q.uelEnd}º`,
      label: 'Europa League',
      dotClass: 'bg-amber-500',
    },
    {
      zone: 'uecl',
      range: `${q.ueclStart}º–${q.ueclEnd}º`,
      label: 'Conference League',
      dotClass: 'bg-emerald-400',
    },
  ];

  if (totalTeams >= 10) {
    items.push({
      zone: 'relegation',
      range: `${totalTeams - 2}º–${totalTeams}º`,
      label: 'Descenso a 2ª Div.',
      dotClass: 'bg-rose-500',
    });
  }

  return items;
}

export type StandingsMovementDirection = 'up' | 'down' | 'same';

export interface StandingsPositionDelta {
  direction: StandingsMovementDirection;
  delta: number;
}

function compareStandingsCanonical(a: any, b: any): number {
  return (
    ((b?.pts || 0) - (a?.pts || 0)) ||
    (((b?.gf || 0) - (b?.ga || 0)) - ((a?.gf || 0) - (a?.ga || 0))) ||
    ((b?.gf || 0) - (a?.gf || 0)) ||
    String(a?.name || '').localeCompare(String(b?.name || ''))
  );
}

/**
 * Calcula el movimiento de posición (sube / baja / estático) comparando la clasificación
 * actual contra el estado inmediatamente anterior a la última jornada registrada en history[0].
 * En jornadas 0 o 1 (cuando aún no hay 2 jornadas jugadas) devuelve {} para mostrar estado neutro.
 */
export function computeStandingsPositionDeltas(
  rows: any[],
  leagueHistory: any[]
): Record<string, StandingsPositionDelta> {
  if (!Array.isArray(rows) || rows.length === 0) return {};
  if (!Array.isArray(leagueHistory) || leagueHistory.length < 2) return {};

  const latestResults = leagueHistory[0]?.results;
  if (!Array.isArray(latestResults) || latestResults.length === 0) return {};

  const latestImpactById = new Map<
    string,
    { p: number; w: number; d: number; l: number; gf: number; ga: number; pts: number }
  >();

  for (const r of latestResults) {
    if (!r || r.sh == null || r.sa == null) continue;
    const sh = Number(r.sh) || 0;
    const sa = Number(r.sa) || 0;

    if (r.hId != null) {
      const wH = sh > sa ? 1 : 0;
      const dH = sh === sa ? 1 : 0;
      const lH = sh < sa ? 1 : 0;
      const keyH = String(r.hId);
      const prevH = latestImpactById.get(keyH) || { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };
      latestImpactById.set(keyH, {
        p: prevH.p + 1,
        w: prevH.w + wH,
        d: prevH.d + dH,
        l: prevH.l + lH,
        gf: prevH.gf + sh,
        ga: prevH.ga + sa,
        pts: prevH.pts + (wH * 3 + dH),
      });
    }

    if (r.aId != null) {
      const wA = sa > sh ? 1 : 0;
      const dA = sa === sh ? 1 : 0;
      const lA = sa < sh ? 1 : 0;
      const keyA = String(r.aId);
      const prevA = latestImpactById.get(keyA) || { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };
      latestImpactById.set(keyA, {
        p: prevA.p + 1,
        w: prevA.w + wA,
        d: prevA.d + dA,
        l: prevA.l + lA,
        gf: prevA.gf + sa,
        ga: prevA.ga + sh,
        pts: prevA.pts + (wA * 3 + dA),
      });
    }
  }

  if (latestImpactById.size === 0) return {};

  const prevRows = rows
    .filter((t) => t && t.id != null)
    .map((t) => {
      const imp = latestImpactById.get(String(t.id));
      if (!imp) return t;
      return {
        ...t,
        p: Math.max(0, (Number(t.p) || 0) - imp.p),
        w: Math.max(0, (Number(t.w) || 0) - imp.w),
        d: Math.max(0, (Number(t.d) || 0) - imp.d),
        l: Math.max(0, (Number(t.l) || 0) - imp.l),
        gf: Math.max(0, (Number(t.gf) || 0) - imp.gf),
        ga: Math.max(0, (Number(t.ga) || 0) - imp.ga),
        pts: Math.max(0, (Number(t.pts) || 0) - imp.pts),
      };
    })
    .sort(compareStandingsCanonical);

  const prevRankById = new Map<string, number>();
  prevRows.forEach((t, idx) => {
    if (t?.id != null) {
      prevRankById.set(String(t.id), idx + 1);
    }
  });

  const out: Record<string, StandingsPositionDelta> = {};
  rows.forEach((t, idx) => {
    if (!t || t.id == null) return;
    const key = String(t.id);
    const prevRank = prevRankById.get(key);
    const currentRank = idx + 1;
    if (typeof prevRank !== 'number') {
      out[key] = { direction: 'same', delta: 0 };
      return;
    }
    const delta = prevRank - currentRank;
    out[key] = {
      direction: delta > 0 ? 'up' : delta < 0 ? 'down' : 'same',
      delta,
    };
  });

  return out;
}
