import { getClSpots } from './career';
import { LEAGUE_IDS, divTotalRounds, sortStandings } from './leagueEngine';

export type WeeklyKeyEventCategory =
  | 'clinch'
  | 'leader'
  | 'upset'
  | 'thrashing'
  | 'streak';

export type WeeklyKeyEventFilter = 'ALL' | 'leader' | 'upset' | 'clinch';

export interface WeeklyKeyEvent {
  id: string;
  compId: string;
  tag: string;
  leagueName: string;
  matchday: number;
  category: WeeklyKeyEventCategory;
  badge: string;
  headline: string;
  detail: string;
  team: any;
  priority: number;
  score: number;
}

export interface ExtractWeeklyKeyEventsOptions {
  excludeCompId?: string;
  maxPerLeague?: number;
  limit?: number;
}

const LEAGUE_META: Record<string, { tag: string; leagueName: string; priorityBonus: number }> = {
  L1: { tag: 'ESP', leagueName: 'LaLiga', priorityBonus: 6 },
  L3: { tag: 'ING', leagueName: 'Premier', priorityBonus: 5 },
  L2: { tag: 'ITA', leagueName: 'Serie A', priorityBonus: 4 },
  L4: { tag: 'ALE', leagueName: 'Bundesliga', priorityBonus: 3 },
  L6: { tag: 'FRA', leagueName: 'Ligue 1', priorityBonus: 2 },
  L5: { tag: 'NED', leagueName: 'Eredivisie', priorityBonus: 1 },
  L7: { tag: 'EUR', leagueName: 'Miscelánea', priorityBonus: 0 },
  L8: { tag: 'EUR', leagueName: 'Miscelánea B', priorityBonus: 0 }
};

function teamPower(t: any): number {
  return (t?.att || 0) + (t?.opp || 0) + (t?.def || 0);
}

function getConsecutiveWinStreak(teamId: number, history: any[] = []): number {
  if (!Array.isArray(history) || history.length === 0 || !teamId) return 0;
  let streak = 0;
  for (let i = 0; i < history.length; i++) {
    const res = history[i]?.results?.find((r: any) => r && (r.hId === teamId || r.aId === teamId));
    if (!res || res.sh === null || res.sh === undefined || res.sa === null || res.sa === undefined) continue;
    const isHome = res.hId === teamId;
    const gf = isHome ? res.sh : res.sa;
    const ga = isHome ? res.sa : res.sh;
    if (gf > ga) streak += 1;
    else break;
  }
  return streak;
}

function buildPreviousTable(teams: any[], lastDay: any): any[] | null {
  if (!lastDay?.results || !Array.isArray(teams) || teams.length === 0) return null;
  const map = new Map<number, any>();
  teams.forEach((t) => {
    if (!t) return;
    map.set(t.id, {
      id: t.id,
      name: t.name,
      pts: t.pts || 0,
      gf: t.gf || 0,
      ga: t.ga || 0,
      w: t.w || 0,
      d: t.d || 0,
      l: t.l || 0,
      att: t.att || 0,
      opp: t.opp || 0,
      def: t.def || 0,
      color1: t.color1,
      color2: t.color2,
      isFlag: t.isFlag
    });
  });

  let touched = false;
  for (const r of lastDay.results) {
    if (!r || r.sh === null || r.sh === undefined || r.sa === null || r.sa === undefined) continue;
    const h = map.get(r.hId);
    const a = map.get(r.aId);
    if (!h || !a) continue;
    touched = true;
    h.gf -= r.sh;
    h.ga -= r.sa;
    a.gf -= r.sa;
    a.ga -= r.sh;
    if (r.sh > r.sa) {
      h.pts -= 3;
      h.w -= 1;
      a.l -= 1;
    } else if (r.sa > r.sh) {
      a.pts -= 3;
      a.w -= 1;
      h.l -= 1;
    } else {
      h.pts -= 1;
      a.pts -= 1;
      h.d -= 1;
      a.d -= 1;
    }
  }

  if (!touched) return null;
  return sortStandings([...map.values()]);
}

export function matchesWeeklyKeyEventFilter(
  category: WeeklyKeyEventCategory,
  filter: WeeklyKeyEventFilter
): boolean {
  if (filter === 'ALL') return true;
  if (filter === 'upset') return category === 'upset' || category === 'thrashing';
  if (filter === 'leader') return category === 'leader' || category === 'streak';
  return category === filter;
}

export function extractWeeklyKeyEvents(
  comps: Record<string, any> | null | undefined,
  options: ExtractWeeklyKeyEventsOptions = {}
): WeeklyKeyEvent[] {
  if (!comps || typeof comps !== 'object') return [];
  const {
    excludeCompId,
    maxPerLeague = 2,
    limit = 24
  } = options;

  const allCandidates: WeeklyKeyEvent[] = [];

  for (const compId of LEAGUE_IDS) {
    if (excludeCompId && compId === excludeCompId) continue;
    const comp = comps[compId];
    if (!comp || comp.type !== 'league' || !Array.isArray(comp.teams) || comp.teams.length < 4) {
      continue;
    }

    const meta = LEAGUE_META[compId] || {
      tag: compId,
      leagueName: comp.name || compId,
      priorityBonus: 0
    };
    const leagueName = comp.name ? meta.leagueName || comp.name : meta.leagueName;
    const teams = comp.teams;
    const sorted = sortStandings(teams);
    const totalTeams = sorted.length;
    const totalRounds = divTotalRounds(teams);
    const matchday = comp.matchday || 0;
    if (matchday <= 0 || totalRounds <= 0) continue;

    const history = Array.isArray(comp.history) ? comp.history : [];
    const lastDay = history[0];
    const rows = Array.isArray(lastDay?.results)
      ? lastDay.results.filter(
          (r: any) =>
            r &&
            r.sh !== null &&
            r.sh !== undefined &&
            r.sa !== null &&
            r.sa !== undefined
        )
      : [];

    const prevTable = lastDay ? buildPreviousTable(teams, lastDay) : null;
    const teamById = (id: number) => sorted.find((t: any) => t && t.id === id);
    const prevPos = (id: number) => (prevTable ? prevTable.findIndex((t: any) => t.id === id) + 1 : 0);

    const remainingNow = Math.max(0, totalRounds - matchday);
    const remainingPrev = Math.max(0, totalRounds - Math.max(0, matchday - 1));
    const maxPtsNow = (t: any) => (t?.pts || 0) + remainingNow * 3;
    const maxPtsPrev = (t: any) => (t?.pts || 0) + remainingPrev * 3;

    const leagueEvents: WeeklyKeyEvent[] = [];
    const bonus = meta.priorityBonus;

    // 1. Hitos matemáticos (Campeón, Champions Top 4, Descenso)
    if (sorted[0] && sorted[1]) {
      const champNow = (sorted[0].pts || 0) > maxPtsNow(sorted[1]);
      const champPrev = prevTable && prevTable[0] && prevTable[1]
        ? (prevTable[0].pts || 0) > maxPtsPrev(prevTable[1])
        : false;
      const isSeasonFinalRound = matchday >= totalRounds;

      if (champNow && (!champPrev || isSeasonFinalRound)) {
        const gap = (sorted[0].pts || 0) - (sorted[1].pts || 0);
        leagueEvents.push({
          id: `key-champ-${compId}-${matchday}-${sorted[0].id}`,
          compId,
          tag: meta.tag,
          leagueName,
          matchday,
          category: 'clinch',
          badge: isSeasonFinalRound ? 'Campeón' : 'Campeón Mat.',
          headline: `${sorted[0].name} conquista ${leagueName}`,
          detail: isSeasonFinalRound
            ? `${sorted[0].pts} pts · +${gap} sobre ${sorted[1].name}`
            : `Título matemático en J.${matchday} (${sorted[0].pts} pts)`,
          team: sorted[0],
          priority: 1,
          score: 120 + bonus
        });
      }
    }

    const compClSpots = getClSpots(compId);
    if (sorted.length > compClSpots && remainingNow > 0) {
      const cutoffNow = sorted[compClSpots];
      const cutoffPrev = prevTable?.[compClSpots];
      for (let i = 0; i < compClSpots; i++) {
        const cand = sorted[i];
        if (!cand) continue;
        // Avoid duplicating the champion card if they already got Campeón Mat.
        if (i === 0 && sorted[1] && (sorted[0].pts || 0) > maxPtsNow(sorted[1])) continue;
        const clinchedNow = (cand.pts || 0) > maxPtsNow(cutoffNow);
        const prevSelf = prevTable?.find((t: any) => t.id === cand.id);
        const clinchedPrev = cutoffPrev && prevSelf ? (prevSelf.pts || 0) > maxPtsPrev(cutoffPrev) : false;

        if (clinchedNow && !clinchedPrev) {
          leagueEvents.push({
            id: `key-ucl-${compId}-${matchday}-${cand.id}`,
            compId,
            tag: meta.tag,
            leagueName,
            matchday,
            category: 'clinch',
            badge: 'Champions',
            headline: `${cand.name} asegura Champions`,
            detail: `Billete matemático Top ${compClSpots} en J.${matchday} (${cand.pts} pts)`,
            team: cand,
            priority: 1,
            score: 108 + bonus - i
          });
          break;
        }
      }
    }

    if (Array.isArray(comp.teams2) && comp.teams2.length >= 3 && sorted.length >= 6 && remainingNow > 0) {
      const safeNow = sorted[sorted.length - 4];
      const safePrev = prevTable?.[prevTable.length - 4];
      for (let i = sorted.length - 3; i < sorted.length; i++) {
        const cand = sorted[i];
        if (!cand || !safeNow) continue;
        const relNow = maxPtsNow(cand) < (safeNow.pts || 0);
        const prevSelf = prevTable?.find((t: any) => t.id === cand.id);
        const relPrev = safePrev && prevSelf ? maxPtsPrev(prevSelf) < (safePrev.pts || 0) : false;

        if (relNow && !relPrev) {
          leagueEvents.push({
            id: `key-rel-${compId}-${matchday}-${cand.id}`,
            compId,
            tag: meta.tag,
            leagueName,
            matchday,
            category: 'clinch',
            badge: 'Descenso',
            headline: `${cand.name} desciende a 2ª`,
            detail: `Descenso matemático en J.${matchday} (${cand.pts} pts)`,
            team: cand,
            priority: 2,
            score: 102 + bonus
          });
          break;
        }
      }
    }

    // 2. Cambio de líder o caída del líder
    if (rows.length > 0 && sorted[0]) {
      if (prevTable && prevTable[0] && prevTable[0].id !== sorted[0].id) {
        const oldLeader = teamById(prevTable[0].id);
        const newLeader = sorted[0];
        if (oldLeader) {
          const oldPosNow = sorted.findIndex((t: any) => t.id === oldLeader.id) + 1;
          leagueEvents.push({
            id: `key-leadchange-${compId}-${matchday}-${newLeader.id}`,
            compId,
            tag: meta.tag,
            leagueName,
            matchday,
            category: 'leader',
            badge: 'Nuevo Líder',
            headline: `${newLeader.name} nuevo líder`,
            detail: `Destrona a ${oldLeader.name} (${oldPosNow}º) · ${newLeader.pts} pts`,
            team: newLeader,
            priority: 1,
            score: 112 + bonus
          });
        }
      } else {
        const lRes = rows.find((r: any) => r.hId === sorted[0].id || r.aId === sorted[0].id);
        if (lRes) {
          const isHome = lRes.hId === sorted[0].id;
          const lgf = isHome ? lRes.sh : lRes.sa;
          const lga = isHome ? lRes.sa : lRes.sh;
          if (lgf < lga) {
            const killer = teamById(isHome ? lRes.aId : lRes.hId);
            const gap = sorted[1] ? (sorted[0].pts || 0) - (sorted[1].pts || 0) : 0;
            leagueEvents.push({
              id: `key-leaderfall-${compId}-${matchday}-${sorted[0].id}`,
              compId,
              tag: meta.tag,
              leagueName,
              matchday,
              category: 'leader',
              badge: 'Líder Cae',
              headline: `Cae el líder ${sorted[0].name} (${lgf}-${lga})`,
              detail: `${killer ? `Ante ${killer.name}` : 'Tropiezo'}${sorted[1] ? ` · ${sorted[1].name} a ${gap} pt${gap === 1 ? '' : 's'}` : ''}`,
              team: killer || sorted[0],
              priority: 2,
              score: 96 + bonus
            });
          }
        }
      }
    }

    // 3. Sorpresas / Batacazos
    let upsetMatchKey: string | null = null;
    if (rows.length > 0) {
      const topCut = Math.max(4, Math.round(totalTeams * 0.3));
      const upsets = rows
        .map((r: any) => {
          if (r.sh === r.sa) return null;
          const homeWon = r.sh > r.sa;
          const winner = teamById(homeWon ? r.hId : r.aId);
          const loser = teamById(homeWon ? r.aId : r.hId);
          if (!winner || !loser) return null;
          const pw = prevPos(winner.id) || (sorted.findIndex((t: any) => t.id === winner.id) + 1);
          const pl = prevPos(loser.id) || (sorted.findIndex((t: any) => t.id === loser.id) + 1);
          const posGapUpset = pl > 0 && pw > 0 && pl <= topCut && pw >= Math.ceil(totalTeams * 0.6);
          const powerGapUpset = teamPower(loser) - teamPower(winner) >= 3 && pl <= 6;
          if (!posGapUpset && !powerGapUpset) return null;
          const gf = homeWon ? r.sh : r.sa;
          const ga = homeWon ? r.sa : r.sh;
          const upsetScore = (pw - pl) + (teamPower(loser) - teamPower(winner)) * 2 + (gf - ga) * 3;
          return { winner, loser, pw, pl, gf, ga, upsetScore };
        })
        .filter(Boolean)
        .sort((a: any, b: any) => b.upsetScore - a.upsetScore);

      if (upsets.length > 0) {
        const u: any = upsets[0];
        upsetMatchKey = `${u.winner.id}-${u.loser.id}`;
        leagueEvents.push({
          id: `key-upset-${compId}-${matchday}-${u.winner.id}`,
          compId,
          tag: meta.tag,
          leagueName,
          matchday,
          category: 'upset',
          badge: 'Sorpresa',
          headline: `${u.winner.name} tumba a ${u.loser.name} (${u.gf}-${u.ga})`,
          detail: `${u.winner.name} (${u.pw}º) golpea al ${u.pl}º en J.${matchday}`,
          team: u.winner,
          priority: 2,
          score: 92 + bonus + Math.min(10, Math.round(u.upsetScore / 4))
        });
      }
    }

    // 4. Goleadas (>= 3 goles de diferencia)
    if (rows.length > 0) {
      const thrashings = rows
        .map((r: any) => {
          const margin = Math.abs(r.sh - r.sa);
          if (margin < 3) return null;
          const homeWon = r.sh > r.sa;
          const winner = teamById(homeWon ? r.hId : r.aId);
          const loser = teamById(homeWon ? r.aId : r.hId);
          if (!winner || !loser) return null;
          if (upsetMatchKey === `${winner.id}-${loser.id}`) return null;
          const gf = homeWon ? r.sh : r.sa;
          const ga = homeWon ? r.sa : r.sh;
          return { winner, loser, gf, ga, margin };
        })
        .filter(Boolean)
        .sort((a: any, b: any) => b.margin - a.margin || b.gf - a.gf);

      if (thrashings.length > 0) {
        const th: any = thrashings[0];
        leagueEvents.push({
          id: `key-thrash-${compId}-${matchday}-${th.winner.id}`,
          compId,
          tag: meta.tag,
          leagueName,
          matchday,
          category: 'thrashing',
          badge: 'Goleada',
          headline: `${th.winner.name} golea ${th.gf}-${th.ga} a ${th.loser.name}`,
          detail: `Paliza en J.${matchday} de ${leagueName}`,
          team: th.winner,
          priority: 3,
          score: 82 + th.margin * 3 + bonus
        });
      }
    }

    // 5. Racha imparable (4+ victorias seguidas) si aún hay cupo para la liga
    if (matchday >= 4 && leagueEvents.length === 0) {
      const hotClub = sorted.find((t: any) => t && getConsecutiveWinStreak(t.id, history) >= 4);
      if (hotClub) {
        const streak = getConsecutiveWinStreak(hotClub.id, history);
        leagueEvents.push({
          id: `key-streak-${compId}-${matchday}-${hotClub.id}`,
          compId,
          tag: meta.tag,
          leagueName,
          matchday,
          category: 'streak',
          badge: 'Racha',
          headline: `${hotClub.name} suma ${streak} seguidas`,
          detail: `${hotClub.pts} pts en ${leagueName} (J.${matchday})`,
          team: hotClub,
          priority: 4,
          score: 70 + streak + bonus
        });
      }
    }

    leagueEvents.sort((a, b) => b.score - a.score || a.priority - b.priority);
    allCandidates.push(...leagueEvents.slice(0, maxPerLeague));
  }

  allCandidates.sort((a, b) => b.score - a.score || a.priority - b.priority);
  return allCandidates.slice(0, limit);
}
