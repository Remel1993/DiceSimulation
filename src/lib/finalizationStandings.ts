// Pure helpers for competition finalization modals (podiums, cup rankings, goal diff formatting)
import { isSwissCustomComp } from './swissEngine';

export interface CupStandingRow {
  team: any;
  rank: number;
  stageLabel: string;
  stageOrder: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  gdText: string;
  pts: number;
}

export interface CupPodium {
  champion: any | null;
  runnerUp: any | null;
  thirdPlace: any | null;
  semifinalists: any[];
  finalScoreText: string | null;
  thirdScoreText: string | null;
}

export function formatSignedDiff(gf: number = 0, ga: number = 0): string {
  const diff = (Number(gf) || 0) - (Number(ga) || 0);
  if (diff > 0) return `+${diff}`;
  return `${diff}`;
}

function resolveMatchWinnerId(match: any, isTwoLegged: boolean): number | null {
  if (!match) return null;
  const hasIda = match.sh !== null && match.sh !== undefined;
  const hasVuelta = isTwoLegged && match.sh2 !== null && match.sh2 !== undefined;
  if (isTwoLegged ? !hasVuelta : !hasIda) return null;

  const totalH = isTwoLegged ? (match.sh || 0) + (match.sh2 || 0) : (match.sh || 0);
  const totalA = isTwoLegged ? (match.sa || 0) + (match.sa2 || 0) : (match.sa || 0);
  if (totalH > totalA) return match.hId ?? null;
  if (totalA > totalH) return match.aId ?? null;
  if (
    match.penH !== null &&
    match.penH !== undefined &&
    match.penA !== null &&
    match.penA !== undefined &&
    match.penH !== match.penA
  ) {
    return match.penH > match.penA ? (match.hId ?? null) : (match.aId ?? null);
  }
  return null;
}

function formatFinalScoreText(match: any): string | null {
  if (!match || match.sh === null || match.sh === undefined || match.sa === null || match.sa === undefined) {
    return null;
  }
  const base = `${match.sh}-${match.sa}`;
  if (match.penH !== null && match.penH !== undefined && match.penA !== null && match.penA !== undefined) {
    return `${base} (${match.penH}-${match.penA} pen)`;
  }
  return base;
}

export function computeCupPodium(comp: any, compId?: string): CupPodium {
  const teams: any[] = Array.isArray(comp?.teams) ? comp.teams : [];
  const bracket = comp?.bracket || {};
  const isTwoLeggedKnockout =
    compId === 'C1' || compId === 'C3' || compId === 'C4' || (isSwissCustomComp(comp) && comp?.swissRules?.twoLegged !== false);

  const finalMatch = Array.isArray(bracket.Final) ? bracket.Final[0] : bracket.Final;
  const thirdMatch = Array.isArray(bracket.TercerPuesto) ? bracket.TercerPuesto[0] : bracket.TercerPuesto;
  const semisRaw = Array.isArray(bracket.Semis) ? bracket.Semis : bracket.Semis ? [bracket.Semis] : [];

  const champId = resolveMatchWinnerId(finalMatch, false);
  const champion = champId != null ? teams.find(t => t.id === champId) || null : null;

  let runnerUpId: number | null = null;
  if (finalMatch && champId != null) {
    runnerUpId = finalMatch.hId === champId ? finalMatch.aId : finalMatch.hId;
  }
  const runnerUp = runnerUpId != null ? teams.find(t => t.id === runnerUpId) || null : null;

  const thirdId = resolveMatchWinnerId(thirdMatch, false);
  const thirdPlace = thirdId != null ? teams.find(t => t.id === thirdId) || null : null;

  const semifinalists: any[] = [];
  semisRaw.forEach((m: any) => {
    const wId = resolveMatchWinnerId(m, isTwoLeggedKnockout);
    if (!m || wId == null) return;
    const loserId = m.hId === wId ? m.aId : m.hId;
    const loser = teams.find(t => t.id === loserId);
    if (loser && loser.id !== thirdPlace?.id && !semifinalists.some(s => s.id === loser.id)) {
      semifinalists.push(loser);
    }
  });

  return {
    champion,
    runnerUp,
    thirdPlace,
    semifinalists,
    finalScoreText: formatFinalScoreText(finalMatch),
    thirdScoreText: formatFinalScoreText(thirdMatch),
  };
}

export function computeCupTournamentStandings(comp: any, compId?: string): CupStandingRow[] {
  const teams: any[] = Array.isArray(comp?.teams) ? comp.teams : [];
  if (teams.length === 0) return [];

  const history: any[] = Array.isArray(comp?.history) ? comp.history : [];
  const bracket = comp?.bracket || {};
  const isTwoLeggedKnockout =
    compId === 'C1' || compId === 'C3' || compId === 'C4' || (isSwissCustomComp(comp) && comp?.swissRules?.twoLegged !== false);

  // Aggregate per-team match stats from history if team.p is 0 (e.g., knockout-only cups like Europa League C3)
  const statsByTeam = new Map<number, { p: number; w: number; d: number; l: number; gf: number; ga: number; pts: number }>();
  teams.forEach(t => {
    statsByTeam.set(t.id, { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 });
  });

  history.forEach((dayEntry: any) => {
    const results = Array.isArray(dayEntry?.results) ? dayEntry.results : [];
    results.forEach((r: any) => {
      if (r.sh === null || r.sh === undefined || r.sa === null || r.sa === undefined) return;
      const hStats = statsByTeam.get(r.hId);
      const aStats = statsByTeam.get(r.aId);
      if (hStats) {
        hStats.p += 1;
        hStats.gf += Number(r.sh) || 0;
        hStats.ga += Number(r.sa) || 0;
        if (r.sh > r.sa) {
          hStats.w += 1;
          hStats.pts += 3;
        } else if (r.sh === r.sa) {
          hStats.d += 1;
          hStats.pts += 1;
        } else {
          hStats.l += 1;
        }
      }
      if (aStats) {
        aStats.p += 1;
        aStats.gf += Number(r.sa) || 0;
        aStats.ga += Number(r.sh) || 0;
        if (r.sa > r.sh) {
          aStats.w += 1;
          aStats.pts += 3;
        } else if (r.sa === r.sh) {
          aStats.d += 1;
          aStats.pts += 1;
        } else {
          aStats.l += 1;
        }
      }
    });
  });

  // Determine highest bracket stage reached for each team
  const stageByTeam = new Map<number, { order: number; label: string }>();
  const setStage = (teamId: any, order: number, label: string) => {
    if (teamId == null) return;
    const prev = stageByTeam.get(teamId);
    if (!prev || order > prev.order) {
      stageByTeam.set(teamId, { order, label });
    }
  };

  const phaseOrder: Array<{ key: string; order: number; label: string }> = [
    { key: 'Dieciseisavos', order: 1, label: '1/16 Final' },
    { key: 'Octavos', order: 2, label: 'Octavos' },
    { key: 'Cuartos', order: 3, label: 'Cuartos' },
    { key: 'Semis', order: 4, label: 'Semifinales' },
    { key: 'TercerPuesto', order: 5, label: '4º Puesto' },
    { key: 'Final', order: 6, label: 'Subcampeón' },
  ];

  phaseOrder.forEach(({ key, order, label }) => {
    const raw = bracket[key];
    if (!raw) return;
    const matches = Array.isArray(raw) ? raw : [raw];
    matches.forEach((m: any) => {
      if (!m) return;
      setStage(m.hId, order, label);
      setStage(m.aId, order, label);
    });
  });

  const podium = computeCupPodium(comp, compId);
  if (podium.thirdPlace) setStage(podium.thirdPlace.id, 5.5, '3º Puesto');
  if (podium.runnerUp) setStage(podium.runnerUp.id, 6, 'Subcampeón');
  if (podium.champion) setStage(podium.champion.id, 7, 'Campeón');

  // If a team entered via group stage only
  const rows: CupStandingRow[] = teams.map(t => {
    const agg = statsByTeam.get(t.id);
    const useTeamRow = (Number(t.p) || 0) > 0 && (agg?.p || 0) === 0;
    const played = useTeamRow ? Number(t.p) || 0 : agg?.p || 0;
    const won = useTeamRow ? Number(t.w) || 0 : agg?.w || 0;
    const drawn = useTeamRow ? Number(t.d) || 0 : agg?.d || 0;
    const lost = useTeamRow ? Number(t.l) || 0 : agg?.l || 0;
    const gf = useTeamRow ? Number(t.gf) || 0 : agg?.gf || 0;
    const ga = useTeamRow ? Number(t.ga) || 0 : agg?.ga || 0;
    const pts = useTeamRow ? Number(t.pts) || 0 : agg?.pts || 0;
    const gd = gf - ga;
    const stage =
      stageByTeam.get(t.id) || {
        order: 0,
        label: isSwissCustomComp(comp)
          ? 'Fase de Liga'
          : comp?.groups?.length
            ? 'Fase Grupos'
            : 'Participante'
      };

    return {
      team: t,
      rank: 0,
      stageLabel: stage.label,
      stageOrder: stage.order,
      played,
      won,
      drawn,
      lost,
      gf,
      ga,
      gd,
      gdText: formatSignedDiff(gf, ga),
      pts,
    };
  });

  rows.sort((a, b) => {
    if (b.stageOrder !== a.stageOrder) return b.stageOrder - a.stageOrder;
    if (b.pts !== a.pts) return b.pts - a.pts;
    if (b.gd !== a.gd) return b.gd - a.gd;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return String(a.team?.name || '').localeCompare(String(b.team?.name || ''));
  });

  // Also ensure any tie-breaker on bracket Final/Semis respects aggregate winner
  if (isTwoLeggedKnockout && podium.champion) {
    // stageOrder 7 already places champion #1 and runnerUp #2
  }

  return rows.map((row, idx) => ({ ...row, rank: idx + 1 }));
}
