import { generateLeagueSchedule } from './leagueEngine';
import { generateKnockoutBrackets } from './knockoutEngine';
import { simMatchGoals, simPenaltyShootout } from './career';
import {
  hasValidDistinctPenalties,
  resolveCupFinalWinnerTeam,
  resolveKnockoutMatchWinnerId,
  resolveCupKnockoutUserOverride
} from './cupResolution';
export { resolveCupFinalWinnerTeam, resolveKnockoutMatchWinnerId };
import { sanitizeChampionsBracket } from './championsSanitizer';
import { advanceNationalCupPhaseMatches, ncPhaseLabel } from './nationalCups';
import {
  advanceSwissKnockoutAfterPlayoffs,
  generateSwissKnockoutBracket,
  isSwissCustomComp,
  isSwissTwoLeggedRound
} from './swissEngine';

export function simulateSingleCupStage(
  initialComp: any,
  compId: string = 'C1',
  c1Override: any = null,
  userMatchOverride: any = null
) {
  if (!initialComp || initialComp.type === 'league') return initialComp;
  let comp = JSON.parse(JSON.stringify(initialComp));
  const targetId = comp.id || compId || (comp.name?.includes('Champions') || (Array.isArray(comp.groups) && comp.groups.length === 8) ? 'C1' : 'C2');
  comp.id = targetId;
  const isNationalCup = Boolean(comp.isNationalCup || targetId.startsWith('NC'));
  const isCustomTournament = Boolean(comp.isCustomTournament || targetId === 'CUSTOM');
  const isChampions = !isNationalCup && !isCustomTournament && (targetId === 'C1' || targetId === 'C3' || targetId === 'C4' || comp.name?.includes('Champions') || comp.name?.includes('Europa') || comp.name?.includes('Conference')) && targetId !== 'C2' && !comp.name?.includes('Mundial') && !comp.name?.includes('World');
  const isWorldCup = !isNationalCup && !isCustomTournament && (targetId === 'C2' || comp.name?.includes('Mundial') || comp.name?.includes('World'));

  if (comp.phase === 'Terminado' || comp.showWinner) return comp;

  // Control cronológico estricto (solo formato legado con repescados): UEL Octavos no puede disputarse si Champions League aún está en fase de grupos y los emparejamientos están incompletos
  if (targetId === 'C3' && !isSwissCustomComp(comp) && comp.phase !== 'Dieciseisavos') {
    const c1 = c1Override;
    const octavosMatches = comp.bracket?.Octavos || [];
    const octavosMissingTeams = Array.isArray(octavosMatches) && octavosMatches.some((m: any) => m.aId === null || m.hId === null);
    const isC1Done = !c1 || c1.phase !== 'groups' || (c1.matchday || 0) >= 6;
    if (octavosMissingTeams && !isC1Done) {
      return comp;
    }
  }

  if (comp.phase === 'groups') {
    const maxMatchdays = Number(comp.groupMatchdays) || (isWorldCup ? 3 : 6);
    const twoLeggedGroups = maxMatchdays > 3;
    const results: any[] = [];

    (comp.groups || []).forEach((group: any) => {
      const groupTeams = (comp.teams || []).filter((t: any) => group.teamIds?.includes(t.id));
      const schedule = generateLeagueSchedule(groupTeams, twoLeggedGroups);
      const currentRound = schedule[(comp.matchday || 0) % maxMatchdays];
      if (currentRound) {
        currentRound.forEach((m: any) => {
          const isUserMatch = userMatchOverride && (
            (m.homeId === userMatchOverride.homeId && m.awayId === userMatchOverride.awayId) ||
            (m.homeId === userMatchOverride.awayId && m.awayId === userMatchOverride.homeId)
          );

          if (isUserMatch) {
            const isDirect = m.homeId === userMatchOverride.homeId;
            const matchSh = isDirect ? userMatchOverride.sh : userMatchOverride.sa;
            const matchSa = isDirect ? userMatchOverride.sa : userMatchOverride.sh;
            results.push({ hId: m.homeId, aId: m.awayId, sh: matchSh, sa: matchSa, penH: null, penA: null });
          } else {
            const h = (comp.teams || []).find((t: any) => t.id === m.homeId);
            const a = (comp.teams || []).find((t: any) => t.id === m.awayId);
            const { sh, sa } = simMatchGoals(h?.opp, h?.att, a?.def, a?.opp, a?.att, h?.def);
            results.push({ hId: m.homeId, aId: m.awayId, sh, sa, penH: null, penA: null });
          }
        });
      }
    });

    const updatedTeams = (comp.teams || []).map((t: any) => {
      const res = results.find(r => r.hId === t.id || r.aId === t.id);
      if (!res) return t;
      const isHome = res.hId === t.id;
      const gf = isHome ? res.sh : res.sa;
      const ga = isHome ? res.sa : res.sh;
      const w = gf > ga ? 1 : 0;
      const d = gf === ga ? 1 : 0;
      const l = gf < ga ? 1 : 0;
      return {
        ...t,
        p: (t.p || 0) + 1,
        w: (t.w || 0) + w,
        d: (t.d || 0) + d,
        l: (t.l || 0) + l,
        gf: (t.gf || 0) + gf,
        ga: (t.ga || 0) + ga,
        pts: (t.pts || 0) + (w * 3 + d)
      };
    });

    const nextMatchday = (comp.matchday || 0) + 1;
    const isEndOfGroups = nextMatchday >= maxMatchdays;
    let newBracket = comp.bracket;
    if (isEndOfGroups) {
      newBracket = generateKnockoutBrackets({ ...comp, teams: updatedTeams });
    }

    comp = {
      ...comp,
      teams: updatedTeams,
      history: [{ day: 'Jornada ' + nextMatchday, results }, ...(comp.history || [])],
      matchday: nextMatchday,
      phase: isEndOfGroups
        ? (Array.isArray(newBracket?.Octavos) && newBracket.Octavos.length > 0
            ? 'Octavos'
            : Array.isArray(newBracket?.Dieciseisavos) && newBracket.Dieciseisavos.length > 0
              ? 'Dieciseisavos'
              : Array.isArray(newBracket?.Cuartos) && newBracket.Cuartos.length > 0
                ? 'Cuartos'
                : 'Semis')
        : 'groups',
      bracket: newBracket
    };
  } else if (comp.phase === 'swiss') {
    const schedule = Array.isArray(comp.swissSchedule) ? comp.swissSchedule : [];
    const maxMatchdays = Number(comp.swissRules?.matchdays || comp.groupMatchdays || schedule.length || 8);
    const mdIdx = Math.max(0, Number(comp.matchday) || 0);
    const currentRound = schedule[mdIdx] || [];
    const results: any[] = [];

    currentRound.forEach((m: any) => {
      const isUserMatch = userMatchOverride && (
        (m.homeId === userMatchOverride.homeId && m.awayId === userMatchOverride.awayId) ||
        (m.homeId === userMatchOverride.awayId && m.awayId === userMatchOverride.homeId)
      );
      if (isUserMatch) {
        const isDirect = m.homeId === userMatchOverride.homeId;
        const matchSh = isDirect ? userMatchOverride.sh : userMatchOverride.sa;
        const matchSa = isDirect ? userMatchOverride.sa : userMatchOverride.sh;
        results.push({ hId: m.homeId, aId: m.awayId, sh: matchSh, sa: matchSa, penH: null, penA: null });
      } else {
        const h = (comp.teams || []).find((t: any) => t.id === m.homeId);
        const a = (comp.teams || []).find((t: any) => t.id === m.awayId);
        const { sh, sa } = simMatchGoals(h?.opp, h?.att, a?.def, a?.opp, a?.att, h?.def);
        results.push({ hId: m.homeId, aId: m.awayId, sh, sa, penH: null, penA: null });
      }
    });

    const updatedTeams = (comp.teams || []).map((t: any) => {
      const res = results.find(r => r.hId === t.id || r.aId === t.id);
      if (!res) return t;
      const isHome = res.hId === t.id;
      const gf = isHome ? res.sh : res.sa;
      const ga = isHome ? res.sa : res.sh;
      const w = gf > ga ? 1 : 0;
      const d = gf === ga ? 1 : 0;
      const l = gf < ga ? 1 : 0;
      return {
        ...t,
        p: (t.p || 0) + 1,
        w: (t.w || 0) + w,
        d: (t.d || 0) + d,
        l: (t.l || 0) + l,
        gf: (t.gf || 0) + gf,
        ga: (t.ga || 0) + ga,
        pts: (t.pts || 0) + (w * 3 + d)
      };
    });

    const nextMatchday = mdIdx + 1;
    const isEndOfSwiss = nextMatchday >= maxMatchdays;
    const newBracket = isEndOfSwiss
      ? generateSwissKnockoutBracket({ ...comp, teams: updatedTeams })
      : comp.bracket;

    comp = {
      ...comp,
      teams: updatedTeams,
      history: [{ day: 'Jornada ' + nextMatchday, results }, ...(comp.history || [])],
      matchday: nextMatchday,
      phase: isEndOfSwiss ? 'Dieciseisavos' : 'swiss',
      bracket: newBracket
    };
  } else {
    // Knockout
    const phase = comp.phase;
    const isSwiss = isSwissCustomComp(comp);
    const isTwoLeggedComp = isChampions || isSwissTwoLeggedRound(comp, phase);
    const isVuelta = isTwoLeggedComp && (comp.matchday || 0) % 2 !== 0 && phase !== 'Final' && phase !== 'TercerPuesto';
    const newBracket = { ...comp.bracket };
    const matchesToProcess = Array.isArray(newBracket[phase]) ? newBracket[phase] : [newBracket[phase]].filter(Boolean);
    if (matchesToProcess.length === 0) {
      return comp;
    }
    if (!isNationalCup && matchesToProcess.some((m: any) => !m || m.hId === null || m.hId === undefined || m.aId === null || m.aId === undefined)) {
      return comp;
    }
    const allResults: any[] = [];

    matchesToProcess.forEach((m: any) => {
      if (!m) return;
      const homeId = isVuelta ? m.aId : m.hId;
      const awayId = isVuelta ? m.hId : m.aId;
      const h = (comp.teams || []).find((t: any) => t.id === homeId);
      const a = (comp.teams || []).find((t: any) => t.id === awayId);

      const isUserMatch = userMatchOverride && (
        (homeId === userMatchOverride.homeId && awayId === userMatchOverride.awayId) ||
        (homeId === userMatchOverride.awayId && awayId === userMatchOverride.homeId) ||
        (m.hId === userMatchOverride.homeId && m.aId === userMatchOverride.awayId) ||
        (m.hId === userMatchOverride.awayId && m.aId === userMatchOverride.homeId)
      );

      let matchSh: number;
      let matchSa: number;
      let penH: any = null, penA: any = null;

      if (isUserMatch) {
        const resolved = resolveCupKnockoutUserOverride(m, userMatchOverride);
        matchSh = resolved.matchSh;
        matchSa = resolved.matchSa;
        penH = resolved.penH;
        penA = resolved.penA;
      } else {
        const { sh: simH, sa: simA } = simMatchGoals(h?.opp, h?.att, a?.def, a?.opp, a?.att, h?.def);
        matchSh = isVuelta ? simA : simH;
        matchSa = isVuelta ? simH : simA;
      }

      const isDraw = (isTwoLeggedComp && isVuelta && phase !== 'Final' && phase !== 'TercerPuesto')
        ? ((m.sh || 0) + matchSh === (m.sa || 0) + matchSa)
        : (matchSh === matchSa);

      const isDecisive = !isTwoLeggedComp || isVuelta || phase === 'Final' || phase === 'TercerPuesto';
      if (isDecisive && isDraw && !hasValidDistinctPenalties({ penH, penA })) {
        const penShootout = simPenaltyShootout(h?.att || 1, a?.def || 1, a?.att || 1, h?.def || 1);
        penH = isVuelta ? penShootout.scoreA : penShootout.scoreH;
        penA = isVuelta ? penShootout.scoreH : penShootout.scoreA;
      }

      if (isVuelta) {
        m.sh2 = matchSh;
        m.sa2 = matchSa;
      } else {
        m.sh = matchSh;
        m.sa = matchSa;
      }
      if (hasValidDistinctPenalties({ penH, penA })) {
        m.penH = penH;
        m.penA = penA;
      }
      allResults.push(isVuelta
        ? { hId: m.aId, aId: m.hId, sh: matchSa, sa: matchSh, penH: penA, penA: penH }
        : { hId: m.hId, aId: m.aId, sh: matchSh, sa: matchSa, penH, penA }
      );
    });

    let nextPhase = phase;
    let showWinner = false;
    if (!isTwoLeggedComp || isVuelta || phase === 'Final' || phase === 'TercerPuesto') {
      const isTwoLeggedRound = isTwoLeggedComp && phase !== 'Final' && phase !== 'TercerPuesto';
      const winners = matchesToProcess.map((m: any) => resolveKnockoutMatchWinnerId(m, isTwoLeggedRound));

      if (isNationalCup) {
        const adv = advanceNationalCupPhaseMatches({ cup: { ...comp, bracket: newBracket }, phase, winners });
        nextPhase = adv.nextPhase;
        showWinner = adv.showWinner;
        if (nextPhase !== 'Terminado') {
          newBracket[nextPhase] = adv.nextMatches;
        }
      } else if (phase === 'PrimeraRonda') {
        nextPhase = 'Dieciseisavos';
        const byes: any[] = Array.isArray(newBracket.byeTeamIds) ? newBracket.byeTeamIds : [];
        const qualified = [...byes, ...winners].filter((id) => id !== null && id !== undefined);
        const r32Matches: any[] = [];
        for (let i = 0; i < Math.floor(qualified.length / 2); i++) {
          r32Matches.push({
            id: 'D' + (i + 1),
            hId: qualified[i * 2] ?? null,
            aId: qualified[i * 2 + 1] ?? null,
            sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null
          });
        }
        newBracket.Dieciseisavos = r32Matches;
      } else if (phase === 'Dieciseisavos') {
        if (isSwiss) {
          const adv = advanceSwissKnockoutAfterPlayoffs(newBracket, winners);
          nextPhase = adv.nextPhase;
          newBracket[adv.nextPhase] = adv.nextMatches;
        } else {
          nextPhase = 'Octavos';
          const repescadoTeams = (comp.teams || []).filter((t: any) => t.isRepesca || (t.clOrigin && t.clOrigin.includes('Repesca')));
          newBracket.Octavos = Array(8).fill(0).map((_, i) => ({
            id: 'O' + (i + 1),
            hId: winners[i] ?? null,
            aId: newBracket.Octavos?.[i]?.aId ?? repescadoTeams[i]?.id ?? (17 + i),
            sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null
          }));
        }
      } else if (phase === 'Octavos') {
        nextPhase = 'Cuartos';
        newBracket.Cuartos = Array(4).fill(0).map((_, i) => ({
          id: 'C' + (i + 1),
          hId: winners[i * 2] ?? null,
          aId: winners[i * 2 + 1] ?? null,
          sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null
        }));
      } else if (phase === 'Cuartos') {
        nextPhase = 'Semis';
        newBracket.Semis = Array(2).fill(0).map((_, i) => ({
          id: 'S' + (i + 1),
          hId: winners[i * 2] ?? null,
          aId: winners[i * 2 + 1] ?? null,
          sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null
        }));
      } else if (phase === 'Semis') {
        const losers = matchesToProcess.map((m: any, i: number) => {
          return m.hId === winners[i] ? m.aId : m.hId;
        });
        newBracket.Final = [{
          id: 'F1',
          hId: winners[0] ?? null,
          aId: winners[1] ?? null,
          sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null
        }];
        if (isWorldCup) {
          newBracket.TercerPuesto = [{
            id: 'TP1',
            hId: losers[0] ?? null,
            aId: losers[1] ?? null,
            sh: null, sa: null, penH: null, penA: null, sh2: null, sa2: null
          }];
          nextPhase = 'TercerPuesto';
        } else {
          nextPhase = 'Final';
        }
      } else if (phase === 'TercerPuesto') {
        nextPhase = 'Final';
      } else {
        nextPhase = 'Terminado';
        showWinner = true;
      }
    }

    const dayLabel = phase === 'Final'
      ? 'Gran Final'
      : phase === 'TercerPuesto'
      ? 'Tercer Puesto'
      : isNationalCup
      ? ncPhaseLabel(phase)
      : (isSwiss && phase === 'Dieciseisavos' ? 'Play-offs (1/16)' : phase) +
        (isTwoLeggedComp ? (isVuelta ? ' (Vuelta)' : ' (Ida)') : '');

    comp = {
      ...comp,
      history: [{ day: dayLabel, results: allResults }, ...(comp.history || [])],
      matchday: (comp.matchday || 0) + 1,
      phase: nextPhase,
      bracket: newBracket,
      showWinner
    };
  }

  if (isChampions && comp.bracket) {
    comp.bracket = sanitizeChampionsBracket(comp.bracket, comp.teams);
  }

  return comp;
}

export function simulateEntireCupToFinish(
  initialComp: any,
  compId: string = 'C1',
  c1Override: any = null
) {
  if (!initialComp || initialComp.type === 'league') return initialComp;
  let comp = initialComp;
  let guard = 0;
  while (guard++ < 40) {
    if (comp.phase === 'Terminado' || comp.showWinner) break;
    const prevPhase = comp.phase;
    const prevMd = comp.matchday;
    comp = simulateSingleCupStage(comp, compId, c1Override);
    if (comp.phase === prevPhase && comp.matchday === prevMd) {
      break;
    }
  }
  return comp;
}
