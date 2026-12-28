import { LEAGUE_IDS, sortStandings } from './leagueEngine';
import { findDerby } from './presets';
import { clPhaseLabel, uelPhaseLabel, ueclPhaseLabel, wcPhaseLabel } from './career';

export type CareerTickerKind = 'career-result' | 'career-upcoming' | 'league-leader' | 'derby';

export interface CareerTickerItem {
  id: string;
  kind: CareerTickerKind;
  tag: string;
  compLabel: string;
  subLabel?: string;
  homeName?: string;
  awayName?: string;
  scoreH?: number;
  scoreA?: number;
  isHome?: boolean;
  result?: 'W' | 'D' | 'L';
  moraleRerollUsed?: boolean;
  moraleRerollSavedGoal?: boolean;
  leaderName?: string;
  leaderPts?: number;
  runnerUpName?: string;
  runnerUpPts?: number;
  derbyName?: string;
  derbyEmoji?: string;
  isUpcoming?: boolean;
  text: string;
}

const formatCareerEntryLabel = (entry: any, compName: string): string => {
  if (entry?.isChampions) return `UCL · ${clPhaseLabel(entry.phase || 'groups')}`;
  if (entry?.isEuropaLeague || entry?.isUel) return `UEL · ${uelPhaseLabel(entry.phase || 'Dieciseisavos')}`;
  if (entry?.isConferenceLeague || entry?.isUecl) return `UECL · ${ueclPhaseLabel(entry.phase || 'swiss')}`;
  if (entry?.isWorldCup) return `Mundial · ${wcPhaseLabel(entry.phase || 'groups')}`;
  return `${compName || 'Liga'} · J${entry?.matchday ?? ''}`;
};

const resultWord = (res?: string): string => {
  if (res === 'W') return 'Victoria';
  if (res === 'D') return 'Empate';
  return 'Derrota';
};

const shortLeagueName = (name?: string): string => {
  if (!name) return 'Liga';
  return name.replace(/\s*\([^)]*\)\s*/g, '').trim() || name;
};

export function buildCareerLiveTickerItems(params: {
  allComps: Record<string, any> | null | undefined;
  career: any;
  team: any;
  seasonState?: any;
  nextFixture?: { homeId: number; awayId: number } | null;
  rival?: any;
  isHome?: boolean;
}): CareerTickerItem[] {
  const { allComps, career, team, seasonState, rival, isHome } = params;
  const comps = allComps || {};
  const items: CareerTickerItem[] = [];

  const userComp = career?.compId ? comps[career.compId] : null;
  const userCompName = shortLeagueName(userComp?.name || (career?.compId === 'C2' ? 'Copa del Mundo' : 'Liga'));
  const log = Array.isArray(career?.seasonLog) ? career.seasonLog : [];

  // 1. SIEMPRE PRIMERO: Último(s) partido(s) de la carrera del usuario
  if (log.length > 0) {
    const isSimultaneous = Boolean(career?.lastSimulationFeedback?.isSimultaneous);
    const count = isSimultaneous && log.length >= 2 ? 2 : 1;
    const latestEntries = log.slice(0, count);

    latestEntries.forEach((entry: any, idx: number) => {
      const entryIsHome = entry?.isHome !== undefined ? Boolean(entry.isHome) : true;
      const myName = team?.name || (entryIsHome ? entry?.homeName : entry?.awayName) || 'Tu Equipo';
      const rivalName = entry?.rival?.name || entry?.rival || (entryIsHome ? entry?.awayName : entry?.homeName) || 'Rival';
      const homeName = entry?.homeName || (entryIsHome ? myName : rivalName);
      const awayName = entry?.awayName || (entryIsHome ? rivalName : myName);
      const scoreH = entry?.scoreH !== undefined ? Number(entry.scoreH) : Number(entryIsHome ? (entry?.gf ?? 0) : (entry?.ga ?? 0));
      const scoreA = entry?.scoreA !== undefined ? Number(entry.scoreA) : Number(entryIsHome ? (entry?.ga ?? 0) : (entry?.gf ?? 0));
      const res: 'W' | 'D' | 'L' = entry?.result === 'W' || entry?.result === 'D' || entry?.result === 'L'
        ? entry.result
        : (entryIsHome ? (scoreH > scoreA ? 'W' : scoreH < scoreA ? 'L' : 'D') : (scoreA > scoreH ? 'W' : scoreA < scoreH ? 'L' : 'D'));

      const compLabel = formatCareerEntryLabel(entry, userCompName);
      const feedbackFallback = idx === 0 ? career?.lastSimulationFeedback : null;
      const moraleRerollUsed = entry?.moraleRerollUsed !== undefined
        ? Boolean(entry.moraleRerollUsed)
        : Boolean(feedbackFallback?.moraleRerollUsed);
      const moraleRerollSavedGoal = entry?.moraleRerollSavedGoal !== undefined
        ? Boolean(entry.moraleRerollSavedGoal)
        : Boolean(feedbackFallback?.moraleRerollSavedGoal);

      const rescueSuffix = moraleRerollSavedGoal
        ? ' · 🔥 Rescate Último Aliento: ¡Gol!'
        : moraleRerollUsed
        ? ' · 🔥 Último Aliento lanzado'
        : '';

      items.push({
        id: `career-last-${idx}-${entry?.matchday ?? 'm'}-${homeName}-${awayName}`,
        kind: 'career-result',
        tag: idx === 0 ? 'MI PARTIDO' : 'SIMULTÁNEO',
        compLabel,
        subLabel: resultWord(res),
        homeName,
        awayName,
        scoreH,
        scoreA,
        isHome: entryIsHome,
        result: res,
        moraleRerollUsed,
        moraleRerollSavedGoal,
        text: `${compLabel}: ${homeName} ${scoreH}-${scoreA} ${awayName} (${resultWord(res)})${rescueSuffix}`
      });
    });
  } else if (team?.name) {
    const currentWeek = seasonState?.currentWeek || 1;
    const hName = rival?.name ? (isHome ? team.name : rival.name) : team.name;
    const aName = rival?.name ? (isHome ? rival.name : team.name) : undefined;
    const text = aName
      ? `${userCompName} · Sem. ${Math.min(42, currentWeek)}/42: Próximo partido ${hName} vs ${aName}`
      : `${userCompName} · Sem. ${Math.min(42, currentWeek)}/42: ${team.name} listo para debutar`;

    items.push({
      id: `career-upcoming-${team.id ?? team.name}`,
      kind: 'career-upcoming',
      tag: 'MI CARRERA',
      compLabel: `${userCompName} · Sem. ${Math.min(42, currentWeek)}/42`,
      subLabel: rival?.name ? 'Próximo duelo' : 'Pretemporada',
      homeName: hName,
      awayName: aName,
      isHome: Boolean(isHome ?? true),
      isUpcoming: true,
      text
    });
  }

  // 2. LÍDERES DE LAS LIGAS NACIONALES (priorizando la liga del usuario primero, luego el resto)
  const orderedLeagueIds = [
    ...(career?.compId && LEAGUE_IDS.includes(career.compId) ? [career.compId] : []),
    ...LEAGUE_IDS.filter(id => id !== career?.compId)
  ];

  orderedLeagueIds.forEach(compId => {
    const comp = comps[compId];
    if (!comp || comp.type !== 'league' || !Array.isArray(comp.teams) || comp.teams.length === 0) return;

    const leagueTitle = shortLeagueName(comp.name);
    const md = comp.matchday || 0;
    const sorted = sortStandings(comp.teams);
    const leader = sorted[0];
    const runnerUp = sorted[1];

    if (leader) {
      const mdLabel = md > 0 ? `J${md}` : 'Pre';
      const ptsPart = `${leader.pts || 0} pts`;
      const runnerPart = runnerUp ? ` · 2º ${runnerUp.name} (${runnerUp.pts || 0})` : '';
      items.push({
        id: `leader-${compId}-d1-${leader.id ?? leader.name}`,
        kind: 'league-leader',
        tag: `LÍDER · ${leagueTitle.toUpperCase()}`,
        compLabel: `${leagueTitle} (${mdLabel})`,
        subLabel: md > 0 ? `Jornada ${md}` : 'Por iniciar',
        leaderName: leader.name,
        leaderPts: leader.pts || 0,
        runnerUpName: runnerUp?.name,
        runnerUpPts: runnerUp?.pts || 0,
        text: `${leagueTitle} (${mdLabel}): 1º ${leader.name} (${ptsPart})${runnerPart}`
      });
    }

    // Si el mánager está en 2ª División de esta liga, incluir también el líder de 2ª Div
    if (career?.compId === compId && career?.div === 2 && Array.isArray(comp.teams2) && comp.teams2.length > 0) {
      const md2 = comp.matchday2 || 0;
      const sorted2 = sortStandings(comp.teams2);
      const leader2 = sorted2[0];
      const runnerUp2 = sorted2[1];
      if (leader2) {
        const md2Label = md2 > 0 ? `J${md2}` : 'Pre';
        const runner2Part = runnerUp2 ? ` · 2º ${runnerUp2.name} (${runnerUp2.pts || 0})` : '';
        items.push({
          id: `leader-${compId}-d2-${leader2.id ?? leader2.name}`,
          kind: 'league-leader',
          tag: `LÍDER 2ª · ${leagueTitle.toUpperCase()}`,
          compLabel: `${leagueTitle} 2ª (${md2Label})`,
          subLabel: md2 > 0 ? `Jornada ${md2}` : 'Por iniciar',
          leaderName: leader2.name,
          leaderPts: leader2.pts || 0,
          runnerUpName: runnerUp2?.name,
          runnerUpPts: runnerUp2?.pts || 0,
          text: `${leagueTitle} 2ª (${md2Label}): 1º ${leader2.name} (${leader2.pts || 0} pts)${runner2Part}`
        });
      }
    }
  });

  // 3. DERBYS Y CLÁSICOS (primero resultados recién disputados, luego próximos clásicos)
  const seenDerbyKeys = new Set<string>();
  const playedDerbies: CareerTickerItem[] = [];
  const upcomingDerbies: CareerTickerItem[] = [];

  const scanHistoryForDerbies = (
    teamsList: any[],
    historyList: any[],
    compName: string,
    compKey: string
  ) => {
    if (!Array.isArray(teamsList) || !Array.isArray(historyList) || historyList.length === 0) return;
    const teamMap = new Map<any, any>();
    teamsList.forEach(t => {
      if (t && t.id !== undefined) teamMap.set(t.id, t);
    });

    historyList.slice(0, 2).forEach((day: any, dayIdx: number) => {
      if (!day || !Array.isArray(day.results)) return;
      day.results.forEach((r: any) => {
        if (r?.sh === null || r?.sh === undefined || r?.sa === null || r?.sa === undefined) return;
        const hTeam = teamMap.get(r.hId);
        const aTeam = teamMap.get(r.aId);
        if (!hTeam?.name || !aTeam?.name) return;
        const derby = findDerby(hTeam.name, aTeam.name);
        if (!derby) return;

        const pairKey = [hTeam.name, aTeam.name].sort().join('__');
        const dedupeKey = `${compKey}__${pairKey}`;
        if (seenDerbyKeys.has(dedupeKey)) return;
        seenDerbyKeys.add(dedupeKey);

        const dayLabel = typeof day.day === 'number' ? `J${day.day}` : String(day.day || (dayIdx === 0 ? 'Reciente' : 'Anterior'));
        playedDerbies.push({
          id: `derby-played-${compKey}-${dayLabel}-${hTeam.id}-${aTeam.id}`,
          kind: 'derby',
          tag: `${derby.emoji} ${derby.name.toUpperCase()}`,
          compLabel: `${compName} · ${dayLabel}`,
          subLabel: derby.name,
          homeName: hTeam.name,
          awayName: aTeam.name,
          scoreH: Number(r.sh),
          scoreA: Number(r.sa),
          derbyName: derby.name,
          derbyEmoji: derby.emoji,
          isUpcoming: false,
          text: `${derby.emoji} ${derby.name} (${compName} ${dayLabel}): ${hTeam.name} ${r.sh}-${r.sa} ${aTeam.name}`
        });
      });
    });
  };

  orderedLeagueIds.forEach(compId => {
    const comp = comps[compId];
    if (!comp || comp.type !== 'league') return;
    const leagueTitle = shortLeagueName(comp.name);
    scanHistoryForDerbies(comp.teams || [], comp.history || [], leagueTitle, `${compId}-d1`);
    scanHistoryForDerbies(comp.teams2 || [], comp.history2 || [], `${leagueTitle} 2ª`, `${compId}-d2`);
  });

  ['C1', 'C3', 'C4', 'C2'].forEach(cupId => {
    const cup = comps[cupId];
    if (!cup || !Array.isArray(cup.teams) || !Array.isArray(cup.history)) return;
    const cupTitle = cupId === 'C1' ? 'UCL' : cupId === 'C3' ? 'UEL' : cupId === 'C4' ? 'UECL' : 'Mundial';
    scanHistoryForDerbies(cup.teams, cup.history, cupTitle, cupId);
  });

  // Próximos derbys en la jornada siguiente de las ligas nacionales
  orderedLeagueIds.forEach(compId => {
    const comp = comps[compId];
    if (!comp || comp.type !== 'league') return;
    const leagueTitle = shortLeagueName(comp.name);

    const checkSchedule = (teamsList: any[], schedule: any[][], md: number, divLabel: string, divKey: string) => {
      if (!Array.isArray(teamsList) || !Array.isArray(schedule)) return;
      const round = schedule[md || 0];
      if (!Array.isArray(round)) return;
      const teamMap = new Map<any, any>();
      teamsList.forEach(t => { if (t && t.id !== undefined) teamMap.set(t.id, t); });

      round.forEach((m: any) => {
        const hTeam = teamMap.get(m.homeId);
        const aTeam = teamMap.get(m.awayId);
        if (!hTeam?.name || !aTeam?.name) return;
        const derby = findDerby(hTeam.name, aTeam.name);
        if (!derby) return;
        const pairKey = [hTeam.name, aTeam.name].sort().join('__');
        const dedupeKey = `${divKey}__${pairKey}`;
        if (seenDerbyKeys.has(dedupeKey)) return;
        seenDerbyKeys.add(dedupeKey);

        const nextJ = (md || 0) + 1;
        upcomingDerbies.push({
          id: `derby-next-${divKey}-j${nextJ}-${hTeam.id}-${aTeam.id}`,
          kind: 'derby',
          tag: `${derby.emoji} PRÓX. ${derby.name.toUpperCase()}`,
          compLabel: `${divLabel} · J${nextJ}`,
          subLabel: `${derby.name} · Próxima fecha`,
          homeName: hTeam.name,
          awayName: aTeam.name,
          derbyName: derby.name,
          derbyEmoji: derby.emoji,
          isUpcoming: true,
          text: `${derby.emoji} Próximo ${derby.name} (${divLabel} J${nextJ}): ${hTeam.name} vs ${aTeam.name}`
        });
      });
    };

    checkSchedule(comp.teams, comp.schedule, comp.matchday, leagueTitle, `${compId}-d1-next`);
    checkSchedule(comp.teams2, comp.schedule2, comp.matchday2, `${leagueTitle} 2ª`, `${compId}-d2-next`);
  });

  const maxDerbies = 10;
  [...playedDerbies, ...upcomingDerbies].slice(0, maxDerbies).forEach(d => items.push(d));

  return items;
}
