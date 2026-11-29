// Pure helpers for Career Mode league standings & statistics presentation

export type LeagueZoneType = 'ucl' | 'uel' | 'promotion' | 'relegation' | 'mid';

export interface LeagueZoneMeta {
  zone: LeagueZoneType;
  label: string;
  shortLabel: string;
  rankClass: string;
  markerClass: string;
  badgeClass: string;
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

export function getLeagueZoneMeta(rank: number, totalTeams: number, isDiv2: boolean): LeagueZoneMeta {
  if (isDiv2) {
    if (rank >= 1 && rank <= 3) {
      return {
        zone: 'promotion',
        label: rank === 1 ? 'Líder · Ascenso' : 'Ascenso a 1ª Div.',
        shortLabel: 'Ascenso',
        rankClass: rank === 1 ? 'text-amber-300' : 'text-emerald-400',
        markerClass: rank === 1 ? 'bg-amber-400' : 'bg-emerald-400',
        badgeClass: 'text-emerald-300',
      };
    }
    return {
      zone: 'mid',
      label: 'Permanencia en 2ª',
      shortLabel: '2ª Div.',
      rankClass: 'text-slate-400',
      markerClass: 'bg-transparent',
      badgeClass: 'text-slate-300',
    };
  }

  if (rank >= 1 && rank <= 4) {
    return {
      zone: 'ucl',
      label: rank === 1 ? 'Líder · Champions' : 'Champions League',
      shortLabel: 'UCL',
      rankClass: rank === 1 ? 'text-amber-300' : 'text-sky-400',
      markerClass: rank === 1 ? 'bg-amber-400' : 'bg-sky-400',
      badgeClass: rank === 1 ? 'text-amber-300' : 'text-sky-300',
    };
  }

  if (rank >= 5 && rank <= 6) {
    return {
      zone: 'uel',
      label: 'Europa League',
      shortLabel: 'UEL',
      rankClass: 'text-amber-400',
      markerClass: 'bg-amber-500',
      badgeClass: 'text-amber-300',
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
    };
  }

  return {
    zone: 'mid',
    label: 'Zona Media',
    shortLabel: 'Media',
    rankClass: 'text-slate-400',
    markerClass: 'bg-transparent',
    badgeClass: 'text-slate-300',
  };
}

export function getLeagueZoneLegend(totalTeams: number, isDiv2: boolean): LeagueLegendItem[] {
  if (isDiv2) {
    return [
      {
        zone: 'promotion',
        range: '1º–3º',
        label: 'Ascenso directo a 1ª Div.',
        dotClass: 'bg-emerald-400',
      },
    ];
  }

  const items: LeagueLegendItem[] = [
    {
      zone: 'ucl',
      range: '1º–4º',
      label: 'Champions League',
      dotClass: 'bg-sky-400',
    },
    {
      zone: 'uel',
      range: '5º–6º',
      label: 'Europa League',
      dotClass: 'bg-amber-500',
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
