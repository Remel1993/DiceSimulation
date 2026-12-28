import { findDerby } from '@/lib/presets';
import { getClSpots, expectedPosition, tierOf } from '@/lib/career';
import { sortStandings } from '@/lib/leagueEngine';
import { resolveWorldCupMatchForTeam } from './worldCup';

export type CareerNewsSection =
  | 'PRIMICIA'
  | 'PREVIA'
  | 'LO QUE PASÓ'
  | 'VESTUARIO'
  | 'MERCADO'
  | 'EUROPA';

export interface CareerNewsDialogue {
  speaker: string;
  role: string;
  quote: string;
}

export interface CareerNewsItem {
  id: string;
  section: CareerNewsSection;
  type: string;
  tag: string;
  leagueName?: string;
  title: string;
  desc: string;
  dialogues: CareerNewsDialogue[];
  team?: any;
  priority: number;
}

export interface CareerNewsInput {
  managerName?: string;
  team?: any;
  comp?: any;
  allComps?: Record<string, any>;
  standings?: any[];
  position?: number;
  expected?: number;
  rival?: any;
  isHome?: boolean;
  career?: any;
  seasonState?: any;
  clInfo?: any;
  clComp?: any;
  uelInfo?: any;
  uelComp?: any;
  ueclInfo?: any;
  ueclComp?: any;
  divisionFinished?: boolean;
  isPreseasonWeek?: boolean;
  leaguePlayed?: number;
  activeInjury?: any;
  wcInfo?: any;
  wcComp?: any;
  isWorldCup?: boolean;
  boardConfidence?: { score: number; badge?: string };
}

function pickSeeded<T>(arr: T[], seed: number): T {
  if (!arr || arr.length === 0) return arr[0];
  const idx = Math.abs(Math.floor(seed)) % arr.length;
  return arr[idx];
}

function getLeagueStreak(teamId: number, history: any[] = []): { type: 'W' | 'D' | 'L' | 'none'; count: number; results: string } {
  if (!Array.isArray(history) || history.length === 0 || !teamId) {
    return { type: 'none', count: 0, results: '' };
  }
  const seq: string[] = [];
  for (let i = 0; i < history.length; i++) {
    const res = history[i]?.results?.find((r: any) => r && (r.hId === teamId || r.aId === teamId));
    if (!res || res.sh === null || res.sh === undefined || res.sa === null || res.sa === undefined) continue;
    const isHome = res.hId === teamId;
    const gf = isHome ? res.sh : res.sa;
    const ga = isHome ? res.sa : res.sh;
    seq.push(gf > ga ? 'W' : gf === ga ? 'D' : 'L');
  }
  if (!seq.length) return { type: 'none', count: 0, results: '' };
  const type = seq[0] as 'W' | 'D' | 'L';
  let count = 1;
  while (count < seq.length && seq[count] === type) count++;
  return { type, count, results: seq.slice(0, 5).reverse().join('') };
}

function buildPreviousTable(teams: any[], lastDay: any) {
  if (!lastDay?.results || !Array.isArray(teams) || teams.length === 0) return null;
  const map = new Map<number, any>();
  teams.forEach(t => {
    if (!t) return;
    map.set(t.id, {
      id: t.id,
      name: t.name,
      pts: t.pts || 0,
      gf: t.gf || 0,
      ga: t.ga || 0,
      w: t.w || 0,
      d: t.d || 0,
      l: t.l || 0
    });
  });
  let touched = false;
  for (const r of lastDay.results) {
    const h = map.get(r.hId);
    const a = map.get(r.aId);
    if (!h || !a || r.sh === null || r.sh === undefined || r.sa === null || r.sa === undefined) continue;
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

export function buildCareerNews(input: CareerNewsInput = {}): CareerNewsItem[] {
  const {
    managerName = 'Míster',
    team,
    comp,
    allComps,
    standings = [],
    position = 0,
    expected = 0,
    rival,
    isHome = true,
    career = {},
    seasonState = {},
    clInfo,
    clComp,
    uelInfo,
    uelComp,
    ueclInfo,
    ueclComp,
    divisionFinished = false,
    isPreseasonWeek = false,
    leaguePlayed = 0,
    activeInjury,
    wcInfo,
    wcComp,
    isWorldCup = false,
    boardConfidence
  } = input;

  const compId = career?.compId || comp?.id;
  const isWcMode = Boolean(isWorldCup || compId === 'C2' || comp?.isWorldCup);
  const teamName = team?.name || (isWcMode ? 'Tu Selección' : 'Tu Club');
  const div = career?.div || 1;
  const compName = isWcMode ? (wcComp?.name || comp?.name || 'Copa del Mundo') : (comp?.name || 'Liga');

  const wcUserGroup = isWcMode && Array.isArray(wcComp?.groups)
    ? wcComp.groups.find((g: any) =>
        Array.isArray(g.teamIds) && (
          (team?.id != null && g.teamIds.includes(team.id)) ||
          (team?.name && (wcComp?.teams || []).some((t: any) => t.name === team.name && g.teamIds.includes(t.id)))
        )
      )
    : null;
  const wcGroupSorted = wcUserGroup && Array.isArray(wcComp?.teams)
    ? sortStandings(wcComp.teams.filter((t: any) => wcUserGroup.teamIds.includes(t.id)))
    : [];

  const sorted = isWcMode
    ? (wcGroupSorted.length > 0 ? wcGroupSorted : (standings && standings.length <= 8 ? standings : []))
    : ((standings && standings.length > 0)
        ? standings
        : sortStandings((div === 3 ? comp?.teams3 : div === 2 ? comp?.teams2 : comp?.teams) || []));
  const totalTeams = isWcMode ? (sorted.length || 4) : (sorted.length || 20);
  const history = isWcMode ? (wcComp?.history || []) : ((div === 3 ? comp?.history3 : div === 2 ? comp?.history2 : comp?.history) || []);
  const log = career?.seasonLog || [];
  const wcLoggedCount = log.filter((l: any) => l?.isWorldCup).length;
  const matchday = isWcMode
    ? (wcComp?.matchday || leaguePlayed || wcLoggedCount || 0)
    : (div === 3 ? (comp?.matchday3 || leaguePlayed || 0) : div === 2 ? (comp?.matchday2 || leaguePlayed || 0) : (comp?.matchday || leaguePlayed || 0));
  const totalRounds = isWcMode ? 7 : Math.max(1, (totalTeams - 1) * 2);
  const progress = matchday / totalRounds;
  const phase = progress < 0.25 ? 'early' : progress < 0.55 ? 'mid' : progress < 0.8 ? 'late' : 'final';
  const jLeft = Math.max(0, totalRounds - matchday);
  const week = seasonState?.currentWeek || 1;
  const season = seasonState?.season || career?.season || 1;
  const lastMatch = log[0];
  const hasLeagueStarted = isWcMode ? matchday > 0 : (leaguePlayed || matchday || 0) > 0;
  const tier = career?.tier || 1;
  const reputation = career?.reputation || 10;
  const seasonsLeft = Math.max(0, (career?.contractStart || season) + (career?.contractSeasons || 3) - season);
  const effectivePosition = isWcMode && wcGroupSorted.length > 0 && team?.id
    ? (wcGroupSorted.findIndex((t: any) => t.id === team.id) + 1)
    : position;

  const seedBase = season * 97 + week * 31 + matchday * 17 + (team?.id || 1) * 7 + log.length * 13;
  const boardStrictness = (career?.boardStrictness || 'exigente') as 'paciente' | 'exigente' | 'implacable';
  const boardMomentum = typeof career?.boardMoraleMomentum === 'number' ? career.boardMoraleMomentum : 0;
  const activeUltimatum = career?.activeUltimatum || null;
  const fallbackBoardScore = (() => {
    let est = 68 + boardMomentum * 4;
    if (expected > 0 && position > 0) {
      est += Math.max(-18, Math.min(18, (expected - position) * 3));
    }
    if (activeUltimatum) est -= 24;
    if ((career?.badStreak || 0) >= 2) est -= 14;
    return Math.max(5, Math.min(99, Math.round(est)));
  })();
  const boardConfidenceScore = typeof boardConfidence?.score === 'number' ? boardConfidence.score : fallbackBoardScore;
  const boardBadge = boardConfidence?.badge || (
    boardConfidenceScore >= 85 ? 'Blindado' :
    boardConfidenceScore >= 70 ? 'Sólido' :
    boardConfidenceScore >= 50 ? 'En observación' : 'En la cuerda floja'
  );
  const strictnessLabel = boardStrictness === 'implacable'
    ? 'una directiva implacable'
    : boardStrictness === 'paciente'
      ? 'una junta paciente pero atenta'
      : 'una cúpula exigente';
  const items: CareerNewsItem[] = [];
  const usedTeamIds = new Set<number>();

  const pushItem = (item: CareerNewsItem, trackTeam = true) => {
    items.push(item);
    if (trackTeam && item.team?.id) usedTeamIds.add(item.team.id);
  };

  // ------------------------------------------------------------------
  // 1. LO QUE PASÓ — CRÓNICA PICANTE DEL ÚLTIMO PARTIDO DEL MÁNAGER
  // ------------------------------------------------------------------
  if (lastMatch) {
    const score = `${lastMatch.gf}-${lastMatch.ga}`;
    const rivalStr = lastMatch.rival || 'el rival';
    const diff = (lastMatch.gf || 0) - (lastMatch.ga || 0);
    const derbyPlayed = findDerby(teamName, rivalStr);
    const isCup = Boolean(lastMatch.isChampions || lastMatch.isEuropaLeague || lastMatch.isUel || lastMatch.isWorldCup || isWcMode);
    const cupName = lastMatch.isChampions
      ? 'Champions League'
      : (lastMatch.isEuropaLeague || lastMatch.isUel)
        ? 'Europa League'
        : (lastMatch.isWorldCup || isWcMode)
          ? 'Copa del Mundo'
          : compName;
    const isWin = lastMatch.result === 'W';
    const isDraw = lastMatch.result === 'D';

    if (derbyPlayed) {
      if (isWin) {
        pushItem({
          id: `last-derby-win-${log.length}`,
          section: 'LO QUE PASÓ',
          type: 'derby',
          tag: `LO QUE PASÓ · ${derbyPlayed.name.toUpperCase()}`,
          title: `${derbyPlayed.emoji} ¡${teamName.toUpperCase()} ARDE DE GLORIA! Triunfo ${score} ante ${rivalStr}`,
          desc: `Locura total tras el ${derbyPlayed.name}. ${teamName} tumbó a ${rivalStr} (${score}) y dejó el orgullo de la ciudad teñido con sus colores. En los pasillos del estadio todavía retumban los gritos.`,
          dialogues: [
            {
              speaker: managerName,
              role: 'Zona mixta',
              quote: `«Hoy no se jugó con el manual, se jugó con el corazón en la mano. Que lo celebren hasta que se queden sin voz.»`
            },
            {
              speaker: `Vestuario de ${rivalStr}`,
              role: 'Filtración caliente',
              quote: `«Nos duele en el alma perder este clásico así. La revancha ya la tenemos marcada en rojo.»`
            }
          ],
          team,
          priority: 1
        }, false);
      } else if (isDraw) {
        pushItem({
          id: `last-derby-draw-${log.length}`,
          section: 'LO QUE PASÓ',
          type: 'derby',
          tag: `LO QUE PASÓ · ${derbyPlayed.name.toUpperCase()}`,
          title: `${derbyPlayed.emoji} ¡CHISPAS Y EMPATE ${score}! Nadie cedió en el ${derbyPlayed.name}`,
          desc: `Batalla sin tregua entre ${teamName} y ${rivalStr}. Un ${score} que dejó los nervios de punta, roces hasta el último segundo y cuentas pendientes para la vuelta.`,
          dialogues: [
            {
              speaker: managerName,
              role: 'Rueda de prensa',
              quote: `«Fue una guerra deportiva. Nos vamos con rabia porque merecimos el golpe final, pero aquí nadie agacha la cabeza.»`
            },
            {
              speaker: `Prensa local`,
              role: 'Tertulia postpartido',
              quote: `«Si un empate en el clásico deja este incendio en las gradas, imaginen cuando vuelvan a cruzarse.»`
            }
          ],
          team,
          priority: 1
        }, false);
      } else {
        pushItem({
          id: `last-derby-loss-${log.length}`,
          section: 'LO QUE PASÓ',
          type: 'derby',
          tag: `LO QUE PASÓ · ${derbyPlayed.name.toUpperCase()}`,
          title: `${derbyPlayed.emoji} ¡GOLPE EN EL CLÁSICO! ${rivalStr} se lleva el ${derbyPlayed.name} (${score})`,
          desc: `Noche amarga para ${teamName}. Caer ${score} ante el eterno rival deja heridas abiertas en la grada y presión máxima sobre la pizarra de ${managerName}.`,
          dialogues: [
            {
              speaker: managerName,
              role: 'Sala de prensa',
              quote: `«No me escondo: duele muchísimo perder un clásico. El que quiera bajarse del barco que lo diga hoy; los demás, a dar la cara.»`
            },
            {
              speaker: `Afición de ${teamName}`,
              role: 'Radio en vivo',
              quote: `«¡Al rival de toda la vida no se le puede regalar ni el saludo! Exigimos respuesta inmediata.»`
            }
          ],
          team,
          priority: 1
        }, false);
      }
    } else if (isWin) {
      const headline = diff >= 3
        ? `💣 ¡PALIZA Y SHOW! ${teamName} aplasta ${score} a ${rivalStr} en ${cupName}`
        : `🔥 ¡GOLPE SOBRE LA MESA! ${teamName} tumba ${score} a ${rivalStr}`;
      const body = diff >= 3
        ? `Exhibición sin piedad en ${cupName}. ${teamName} destrozó ${score} a ${rivalStr} con los dados al rojo vivo y dejó a todo el torneo tomando nota.`
        : isWcMode
          ? `Triunfo de peso para ${teamName} frente a ${rivalStr} (${score}) en ${cupName}. Un paso clave para el objetivo mundialista.`
          : `Triunfo de peso para ${teamName} frente a ${rivalStr} (${score}) en ${cupName}. Tres puntos que saben a gasolina pura para el vestuario.`;
      const winDialogues = pickSeeded([
        [
          { speaker: managerName, role: 'Rueda de prensa', quote: `«Cuando el equipo sale con esta hambre, no hay dado que nos frene. ¡Que venga el siguiente!»` },
          { speaker: `Vestuario de ${teamName}`, role: 'Tras el pitido final', quote: `«El míster nos pidió mordida desde el minuto uno y salimos a comernos la cancha.»` }
        ],
        [
          { speaker: managerName, role: 'Zona mixta', quote: `«Dijeron que ${rivalStr} nos iba a pasar por encima... bueno, aquí está el ${score} para el que lo quiera leer.»` },
          { speaker: `DT de ${rivalStr}`, role: 'Autocrítica', quote: `«Nos sorprendieron en cada cruce. Hoy fueron más listos y mucho más contundentes.»` }
        ]
      ], seedBase);
      pushItem({
        id: `last-win-${log.length}`,
        section: 'LO QUE PASÓ',
        type: isCup ? 'cupRound' : 'momentum',
        tag: isCup ? `LO QUE PASÓ · ${cupName.toUpperCase()}` : 'LO QUE PASÓ · CRÓNICA',
        title: headline,
        desc: body,
        dialogues: winDialogues,
        team,
        priority: 1
      }, false);
    } else if (isDraw) {
      pushItem({
        id: `last-draw-${log.length}`,
        section: 'LO QUE PASÓ',
        type: isCup ? 'cupRound' : 'rivalry',
        tag: isCup ? `LO QUE PASÓ · ${cupName.toUpperCase()}` : 'LO QUE PASÓ · TABLAS',
        title: `⚡ ¡TENSIÓN AL LÍMITE! ${teamName} y ${rivalStr} firman un ${score} que deja chispas`,
        desc: `Partido eléctrico en ${cupName}. ${teamName} y ${rivalStr} empataron ${score} en un duelo que dejó sensaciones encontradas y debate caliente en la tertulia.`,
        dialogues: [
          {
            speaker: managerName,
            role: 'Zona mixta',
            quote: `«Nos vamos con la espina clavada: tuvimos la última para liquidarlos y el dado nos cerró la puerta en la cara.»`
          },
          {
            speaker: `Analista de radio`,
            role: 'Postpartido',
            quote: `«Un punto que suma, sí, pero a ${teamName} se le notaron ganas de llevarse el botín completo.»`
          }
        ],
        team,
        priority: 1
      }, false);
    } else {
      const heavy = diff <= -3;
      pushItem({
        id: `last-loss-${log.length}`,
        section: 'LO QUE PASÓ',
        type: isCup ? 'cupRound' : 'crisis',
        tag: isCup ? `LO QUE PASÓ · ${cupName.toUpperCase()}` : 'LO QUE PASÓ · ALARMA',
        title: heavy
          ? `🚨 ¡TERREMOTO! ${rivalStr} golea ${lastMatch.ga}-${lastMatch.gf} a un ${teamName} irreconocible`
          : `💥 ¡TROPIEZO QUE DUELE! ${teamName} cae ${score} ante ${rivalStr}`,
        desc: heavy
          ? `Duro mazazo en ${cupName}. El ${lastMatch.ga}-${lastMatch.gf} frente a ${rivalStr} encendió todas las alarmas y la prensa ya pide explicaciones urgentes a ${managerName}.`
          : `Derrota amarga por ${score} contra ${rivalStr}. El vestuario salió cabizbajo y la afición exige un cambio de chip inmediato en la próxima cita.`,
        dialogues: [
          {
            speaker: managerName,
            role: 'Rueda de prensa',
            quote: heavy
              ? `«Asumo toda la culpa. Hoy no estuvimos a la altura de esta camiseta, pero el que nos dé por muertos se equivoca.»`
              : `«Perdimos por detalles y por falta de colmillo. Esto no se arregla llorando, se arregla en el próximo partido.»`
          },
          {
            speaker: `Prensa deportiva`,
            role: 'Edición nocturna',
            quote: `«¿Falta de puntería o aviso serio para ${managerName}? La semana va a ser larguísima en ${teamName}.»`
          }
        ],
        team,
        priority: 1
      }, false);
    }
  }

  // ------------------------------------------------------------------
  // 2. LA PREVIA — DUELO QUE VIENE (UCL / UEL / LIGA / DERBY)
  // ------------------------------------------------------------------
  const clActiveRival = !isWcMode && clInfo?.alive && clInfo?.rivalTeam ? clInfo.rivalTeam : null;
  const uelActiveRival = !isWcMode && uelInfo?.alive && uelInfo?.rivalTeam ? uelInfo.rivalTeam : null;
  const ueclActiveRival = !isWcMode && ueclInfo?.alive && ueclInfo?.rivalTeam ? ueclInfo.rivalTeam : null;
  let wcActiveRival = isWcMode && !wcInfo?.eliminated && !wcInfo?.champion ? (wcInfo?.rivalTeam || null) : null;
  if (isWcMode && !wcActiveRival && wcComp && team && !wcInfo?.eliminated && !wcInfo?.champion) {
    const resolvedWc = resolveWorldCupMatchForTeam(wcComp, team);
    if (resolvedWc.isAlive && resolvedWc.rivalTeam) {
      wcActiveRival = resolvedWc.rivalTeam;
    }
  }
  const wcPhaseTxt = wcInfo?.phaseLabel || (wcComp?.phase && wcComp.phase !== 'groups' ? wcComp.phase : 'Fase de Grupos');

  const previewRival = isWcMode
    ? (wcActiveRival && !wcInfo?.eliminated && !wcInfo?.champion
        ? { team: wcActiveRival, compLabel: `Copa del Mundo · ${wcPhaseTxt}`, isCup: true, cupType: 'WC' }
        : null)
    : clInfo?.pendingThisWeek && clActiveRival
      ? { team: clActiveRival, compLabel: `Champions League · ${clInfo.phaseLabel || 'Europa'}`, isCup: true, cupType: 'UCL' }
      : uelInfo?.pendingThisWeek && uelActiveRival
        ? { team: uelActiveRival, compLabel: `Europa League · ${uelInfo.phaseLabel || 'Europa'}`, isCup: true, cupType: 'UEL' }
        : ueclInfo?.pendingThisWeek && ueclActiveRival
          ? { team: ueclActiveRival, compLabel: `Conference League · ${ueclInfo.phaseLabel || 'Europa'}`, isCup: true, cupType: 'UECL' }
          : rival
            ? { team: rival, compLabel: `${compName} · Jornada ${(matchday || 0) + 1}`, isCup: false, cupType: 'LIGA' }
            : null;

  if (!divisionFinished && previewRival?.team) {
    const rTeam = previewRival.team;
    const derbyNext = findDerby(teamName, rTeam.name);
    const rPos = sorted.findIndex(t => t.id === rTeam.id) + 1;
    const myStreak = getLeagueStreak(team?.id, history);
    const rivalStreak = getLeagueStreak(rTeam?.id, history);
    const injuryHook = activeInjury
      ? ` Ojo: ${teamName} llega tocado con baja de -1 en ${activeInjury.label}.`
      : '';

    if (derbyNext) {
      const myPosTag = !isWcMode && effectivePosition > 0 ? ` (${effectivePosition}º)` : '';
      const rPosTag = !isWcMode && rPos > 0 ? ` (${rPos}º)` : '';
      pushItem({
        id: `prev-derby-${matchday}-${rTeam.id}`,
        section: 'PREVIA',
        type: 'derby',
        tag: `LA PREVIA · ${derbyNext.name.toUpperCase()}`,
        title: `${derbyNext.emoji} ¡LA CIUDAD HIERVE! ${teamName} vs ${rTeam.name} en el ${derbyNext.name}`,
        desc: `Se paraliza el calendario en ${previewRival.compLabel}. ${teamName}${myPosTag} ${isHome ? 'recibe en su caldera a' : 'visita el infierno de'} ${rTeam.name}${rPosTag}.${injuryHook}`,
        dialogues: [
          {
            speaker: `DT de ${rTeam.name}`,
            role: 'Calentando la previa',
            quote: `«Vamos a su cancha sin miedo. Sabemos cómo hacerles daño y no pensamos regalarles ni el aire.»`
          },
          {
            speaker: managerName,
            role: 'Respuesta tajante',
            quote: `«Que hablen todo lo que quieran en los micrófonos. En la cancha hablamos nosotros con fútbol y dados.»`
          }
        ],
        team: rTeam,
        priority: 2
      }, false);
    } else if (previewRival.isCup) {
      const isWcPreview = previewRival.cupType === 'WC';
      pushItem({
        id: `prev-cup-${previewRival.cupType}-${week}-${rTeam.id || 'wc'}`,
        section: 'PREVIA',
        type: 'cupNext',
        tag: isWcPreview ? 'LA PREVIA · MUNDIAL' : `LA PREVIA · ${previewRival.cupType}`,
        title: isWcPreview
          ? `🌍 ¡CITA MUNDIALISTA DE INFARTO! ${teamName} se mide ante ${rTeam.name}`
          : `✨ ¡NOCHE EUROPEA DE INFARTO! ${teamName} se mide ante ${rTeam.name}`,
        desc: isWcPreview
          ? `Duelo oficial en ${previewRival.compLabel}. ${rTeam.name} (${rTeam.att || '?'}/${rTeam.opp || '?'}/${rTeam.def || '?'}) pone a prueba las ambiciones de ${managerName} en la Copa del Mundo.${injuryHook}`
          : `Cita continental en ${previewRival.compLabel}. ${rTeam.name} (${rTeam.att || '?'}/${rTeam.opp || '?'}/${rTeam.def || '?'}) pone a prueba las ambiciones de ${managerName} en Europa.${injuryHook}`,
        dialogues: isWcPreview
          ? [
              {
                speaker: managerName,
                role: 'Previa del Mundial',
                quote: `«En una Copa del Mundo no hay margen para pestañear. Salimos a morder desde el saque inicial.»`
              },
              {
                speaker: `Prensa internacional`,
                role: 'Análisis',
                quote: `«${rTeam.name} ya avisó que viene por todo. Duelo de pizarra, bandera y nervios de acero.»`
              }
            ]
          : [
              {
                speaker: managerName,
                role: 'Previa UEFA',
                quote: `«Estas noches son las que separan a los equipos buenos de los inolvidables. Salimos a morder desde el saque inicial.»`
              },
              {
                speaker: `Prensa continental`,
                role: 'Análisis',
                quote: `«${rTeam.name} ya avisó que no viene de turista. Duelo de pizarra y nervios de acero.»`
              }
            ],
        team: rTeam,
        priority: 2
      }, false);
    } else {
      const topClash = position > 0 && rPos > 0 && position <= 4 && rPos <= 4;
      const vsTitle = !hasLeagueStarted
        ? `🎬 ¡ESTRENAMOS LIGA! ${teamName} abre fuego frente a ${rTeam.name}`
        : topClash
          ? `⚡ ¡CHOQUE DE TRENES! ${teamName} (${position}º) vs ${rTeam.name} (${rPos}º)`
          : `🔜 LA PREVIA J${matchday + 1}: ${teamName} ${isHome ? 'recibe a' : 'visita a'} ${rTeam.name}`;
      const streakNote = myStreak.count >= 2 && myStreak.type === 'W'
        ? ` ${teamName} llega embalado con ${myStreak.count} victorias al hilo.`
        : rivalStreak.count >= 2 && rivalStreak.type === 'W'
          ? ` Ojo: ${rTeam.name} suma ${rivalStreak.count} triunfos seguidos.`
          : '';
      const previewQuotes = pickSeeded([
        [
          { speaker: managerName, role: 'Previa del partido', quote: isHome ? `«En nuestra casa mandamos nosotros. El que quiera llevarse algo que sude sangre.»` : `«Salimos de visita sin complejos: vamos a buscar los tres puntos desde el primer dado.»` },
          { speaker: `Entorno de ${rTeam.name}`, role: 'Desde el vestuario rival', quote: `«Tenemos estudiada la táctica de ${managerName}. Si caen en nuestra trampa, no salen vivos.»` }
        ],
        [
          { speaker: `Periodista`, role: 'Rueda de prensa', quote: `«Míster, ${rTeam.name} dice que su ataque (${rTeam.att}/${rTeam.opp}/${rTeam.def}) les va a hacer mucho daño...»` },
          { speaker: managerName, role: 'Réplica con sonrisa', quote: `«Perfecto, que ataquen. Nosotros también sabemos dónde les duele y no vamos a perdonar.»` }
        ]
      ], seedBase + 3);
      pushItem({
        id: `prev-league-${matchday}-${rTeam.id}`,
        section: 'PREVIA',
        type: topClash ? 'rivalry' : 'preview',
        tag: `LA PREVIA · J${matchday + 1}`,
        title: vsTitle,
        desc: `${previewRival.compLabel}. ${isHome ? 'Factor cancha a favor' : 'Salida brava a domicilio'} frente a un rival de fuerza ${rTeam.att || 3}/${rTeam.opp || 3}/${rTeam.def || 3}.${streakNote}${injuryHook}`,
        dialogues: previewQuotes,
        team: rTeam,
        priority: 2
      }, false);
    }
  }

  // ------------------------------------------------------------------
  // 3. PRIMICIAS — BOMBAZOS EXCLUSIVOS DE TU BANQUILLO Y MERCADO
  // ------------------------------------------------------------------
  const overachieving = !isWcMode && hasLeagueStarted && position > 0 && expected > 0 && expected - position >= 3;
  const underachieving = !isWcMode && hasLeagueStarted && position > 0 && expected > 0 && position - expected >= 3;
  const recentLosses = log.slice(0, 5).filter((l: any) => l.result === 'L').length;
  const recentWins = log.slice(0, 5).filter((l: any) => l.result === 'W').length;

  if (career?.fired) {
    pushItem({
      id: `scoop-fired-${season}-${week}`,
      section: 'PRIMICIA',
      type: 'crisis',
      tag: '🚨 PRIMICIA · ÚLTIMA HORA',
      title: `💣 ¡BOMBAZO! ${teamName} fulmina a ${managerName} y el teléfono echa humo`,
      desc: `Terremoto en los despachos: la directiva ha roto el contrato de ${managerName}. Sin embargo, su agente ya filtra ${(career?.offers || []).length} propuestas de rescate sobre la mesa.`,
      dialogues: [
        { speaker: `Agente de ${managerName}`, role: 'Exclusiva en directo', quote: `«El fútbol da mil vueltas. Ya tengo tres presidentes llamándome para firmar esta misma semana.»` },
        { speaker: managerName, role: 'Primeras palabras', quote: `«Me voy con la cabeza alta. El que crea que esto es el final, que espere a verme en el próximo banquillo.»` }
      ],
      team,
      priority: 0
    }, false);
  } else if (career?.activeApplication) {
    pushItem({
      id: `scoop-app-${career.activeApplication.teamId}`,
      section: 'PRIMICIA',
      type: 'scoop',
      tag: '🚨 PRIMICIA · DESPACHOS',
      title: `🕵️ ¡FILTRACIÓN BOMBA! ${career.activeApplication.teamName} espía a ${managerName}`,
      desc: `Fuentes internas confirman que la junta de ${career.activeApplication.teamName} evalúa en secreto el expediente de ${managerName} (${career.activeApplication.weeksRemaining ?? 3} sem. restantes).`,
      dialogues: [
        { speaker: `Directivo anónimo`, role: 'Filtración de despacho', quote: `«Su nombre está subrayado en rojo en la pizarra. Si mantiene el pulso estas semanas, hay fumata blanca.»` },
        { speaker: managerName, role: 'Esquivando micrófonos', quote: `«Yo solo pienso en ${teamName} hoy... aunque en el fútbol nadie puede cerrar la puerta al futuro.»` }
      ],
      team,
      priority: 1
    }, false);
  } else if (activeUltimatum && (activeUltimatum.matchesLeft || 0) > 0) {
    const ptsLeft = Math.max(1, (activeUltimatum.targetPoints || 0) - (activeUltimatum.pointsEarned || 0));
    const mLeft = activeUltimatum.matchesLeft || 1;
    const ultVariant = pickSeeded([
      {
        title: isWcMode
          ? `⏳ ¡RELOJ EN MARCHA EN LA FEDERACIÓN! ${teamName} se juega el ciclo en ${mLeft} duelo(s)`
          : `⏳ ¡ULTIMÁTUM OFICIAL! La directiva da ${mLeft} partido(s) a ${managerName} para sumar ${ptsLeft} pt(s)`,
        desc: isWcMode
          ? `La federación activó examen directo (${boardConfidenceScore}% de respaldo): ${teamName} necesita ${ptsLeft} punto(s) en ${mLeft} partido(s) para sostener el proyecto de ${managerName}.`
          : `No hay margen de maniobra en el palco (${boardConfidenceScore}% · ${boardBadge}). La junta exige ${ptsLeft} punto(s) en las próximas ${mLeft} jornada(s) o habrá relevo inmediato.`,
        dialogues: [
          {
            speaker: isWcMode ? `Presidente de la Federación` : `Presidente de ${teamName}`,
            role: 'Comunicado oficial',
            quote: boardStrictness === 'implacable'
              ? `«Las cuentas son claras: ${ptsLeft} punto(s) en ${mLeft} cita(s). No habrá una segunda prórroga.»`
              : `«Queremos estabilidad, pero la tabla manda. Necesitamos ver esa reacción en los próximos ${mLeft} partido(s).»`
          },
          {
            speaker: managerName,
            role: 'Sala de prensa',
            quote: `«Acepto el reto de frente. Este vestuario tiene orgullo de sobra para sacar esos puntos.»`
          }
        ]
      },
      {
        title: isWcMode
          ? `🚨 ¡EXAMEN CRÍTICO! La cúpula exige ${ptsLeft} pt(s) a ${managerName} en ${mLeft} partido(s)`
          : `🚨 ¡CONTRA LAS CUERDAS! El palco fija ${ptsLeft} pt(s) límite para salvar a ${managerName}`,
        desc: `Máxima tensión institucional con ${strictnessLabel}. En los despachos ya circulan informes mientras ${teamName} apura sus opciones (${activeUltimatum.pointsEarned || 0}/${activeUltimatum.targetPoints || 0} pts logrados).`,
        dialogues: [
          {
            speaker: `Periodista de despachos`,
            role: 'Última hora',
            quote: `«El crédito está al ${boardConfidenceScore}%. Cada pelota dividida de las próximas ${mLeft} fecha(s) decide el banquillo.»`
          },
          {
            speaker: `Capitán de ${teamName}`,
            role: 'Vestuario cerrado',
            quote: `«Esto lo sacamos entre todos en el césped. Vamos a morir por el míster en cada jugada.»`
          }
        ]
      }
    ], seedBase + 11);
    pushItem({
      id: `scoop-active-ultimatum-${matchday}-${mLeft}`,
      section: 'PRIMICIA',
      type: 'crisis',
      tag: '🚨 PRIMICIA · ULTIMÁTUM',
      title: ultVariant.title,
      desc: ultVariant.desc,
      dialogues: ultVariant.dialogues,
      team,
      priority: 1
    }, false);
  } else if (underachieving || recentLosses >= 3 || (career?.badStreak || 0) >= 2) {
    const crisisBoardVariant = pickSeeded([
      {
        title: isWcMode
          ? `🔥 ¡PRESIÓN MÁXIMA EN EL BANQUILLO! ${teamName} bajo la lupa en el Mundial`
          : `🔥 ¡CUMBRE EN EL PALCO! La directiva pierde paciencia con ${teamName}`,
        desc: isWcMode
          ? `La racha reciente en la ${compName} enciende las alarmas de la federación (confianza al ${boardConfidenceScore}%). ${managerName} y los referentes mantuvieron una cumbre de urgencia.`
          : `Con el equipo ${position}º (se esperaba ${expected}º) y respaldo al ${boardConfidenceScore}%, ${strictnessLabel} pide explicaciones urgentes a puerta cerrada.`,
        dialogues: [
          {
            speaker: isWcMode ? `Directivo de la Federación` : `Fuente del palco`,
            role: 'Exclusiva',
            quote: boardStrictness === 'implacable'
              ? `«La paciencia se agota ya. Aquí se exigen victorias inmediatas, no excusas con la mala suerte de los dados.»`
              : `«Respaldamos el trabajo diario, pero la clasificación aprieta y necesitamos un golpe de timón pronto.»`
          },
          { speaker: managerName, role: 'Cara a cara', quote: `«Si exigen carácter, tendrán trabajo y entrega total. No pienso bajar los brazos ni un milímetro.»` }
        ]
      },
      {
        title: isWcMode
          ? `⚠️ ¡DEBATE INTERNO EN LA FEDERACIÓN! Duda sobre el rumbo de ${teamName}`
          : `⚠️ ¡JUNTA DIVIDIDA EN ${teamName.toUpperCase()}! El nombre de ${managerName} sobre la mesa`,
        desc: isWcMode
          ? `Directivos de la federación analizaron el bache de ${teamName} tras los últimos resultados en la ${compName}. El crédito de ${managerName} cae al ${boardConfidenceScore}%.`
          : `Voces críticas en la cúpula cuestionan el margen de maniobra de ${managerName} (${boardBadge}, ${boardConfidenceScore}%), aunque otro sector pide esperar al próximo partido.`,
        dialogues: [
          {
            speaker: `Vocal del palco`,
            role: 'Filtración interna',
            quote: boardMomentum <= -1
              ? `«Además de los resultados, ciertos desplantes recientes no gustaron nada arriba.»`
              : `«Todavía hay confianza en que enderece el barco, pero la siguiente jornada es clave.»`
          },
          { speaker: `Prensa deportiva`, role: 'Tertulia nocturna', quote: `«El termómetro del despacho marca alerta naranja para ${managerName}.»` }
        ]
      },
      {
        title: isWcMode
          ? `🎙️ ¡TOQUE DE ATENCIÓN! La federación pide reacción inmediata a ${teamName}`
          : `🎙️ ¡AVISO DESDE PRESIDENCIA! ${teamName} necesita respuesta ya para calmar al palco`,
        desc: isWcMode
          ? `La cúpula federativa trasladó un mensaje directo a ${managerName}: el margen de error en la ${compName} se redujo al mínimo.`
          : `El presidente habló con ${managerName} tras el bache deportivo (${position}º frente al ${expected}º previsto). El vestuario sabe que el palco observa cada detalle.`,
        dialogues: [
          { speaker: isWcMode ? `Portavoz federativo` : `Presidente de ${teamName}`, role: 'Mensaje directo', quote: `«Este escudo exige competir cada semana. Esperamos ver otra cara desde el pitazo inicial.»` },
          { speaker: managerName, role: 'Respuesta firme', quote: `«Escuché a la cúpula con respeto. La respuesta que buscan va a llegar en el campo.»` }
        ]
      }
    ], seedBase + 5);
    pushItem({
      id: `scoop-ultimatum-${matchday}`,
      section: 'PRIMICIA',
      type: 'crisis',
      tag: '🚨 PRIMICIA · TENSIÓN',
      title: crisisBoardVariant.title,
      desc: crisisBoardVariant.desc,
      dialogues: crisisBoardVariant.dialogues,
      team,
      priority: 1
    }, false);
  } else if (overachieving || (!isWcMode && (recentWins >= 4 || reputation >= 50)) || (isWcMode && recentWins >= 4)) {
    const nextTier = Math.min(4, tier + 1);
    const hotCoachVariant = pickSeeded([
      {
        title: isWcMode
          ? `🌟 ¡SELECCIÓN EN LLAMAS! ${teamName} deslumbra al planeta bajo ${managerName}`
          : `🌟 ¡COTIZACIÓN POR LAS NUBES! Gigantes Tier ${nextTier} siguen a ${managerName}`,
        desc: isWcMode
          ? `La racha imparable de ${teamName} en la ${compName} acapara portadas y llena de orgullo a la federación (${boardConfidenceScore}% de respaldo).`
          : `El milagro de ${teamName} (${position}º frente al ${expected}º previsto) disparó la confianza del palco al ${boardConfidenceScore}%, mientras ojeadores de élite siguen a ${managerName}.`,
        dialogues: [
          { speaker: isWcMode ? `Prensa internacional` : `Director Deportivo rival`, role: 'Off the record', quote: `«Lo que está haciendo ${managerName} con ese grupo es de locos. Nadie quiere cruzarse con ellos ahora.»` },
          { speaker: `Capitán de ${teamName}`, role: 'Vestuario', quote: `«Mientras estemos aquí nos tiramos de cabeza con el míster en cada jugada.»` }
        ]
      },
      {
        title: isWcMode
          ? `🏛️ ¡EUFORIA EN LA FEDERACIÓN! Respaldo absoluto al ciclo de ${managerName}`
          : `🏛️ ¡EL PALCO SE RINDE A ${managerName.toUpperCase()}! Sintonía total en ${teamName}`,
        desc: isWcMode
          ? `Los despachos de la federación celebran la solidez de ${teamName} y ya hablan de consolidar el proyecto a largo plazo.`
          : `La directiva presume de la apuesta por ${managerName} (${boardBadge} · ${boardConfidenceScore}%). El ambiente en los despachos es el mejor del curso.`,
        dialogues: [
          {
            speaker: isWcMode ? `Presidente de la Federación` : `Presidente de ${teamName}`,
            role: 'Declaración oficial',
            quote: `«Elegimos a ${managerName} para liderar un proyecto ganador y los hechos nos están dando toda la razón.»`
          },
          { speaker: managerName, role: 'Agradecimiento', quote: `«Cuando club y vestuario empujan hacia el mismo lado, todo se vuelve mucho más sencillo.»` }
        ]
      }
    ], seedBase + 7);
    pushItem({
      id: `scoop-hot-coach-${matchday}`,
      section: 'PRIMICIA',
      type: 'promotion',
      tag: isWcMode ? '🚨 PRIMICIA · MUNDIAL' : '🚨 PRIMICIA · MERCADO',
      title: hotCoachVariant.title,
      desc: hotCoachVariant.desc,
      dialogues: hotCoachVariant.dialogues,
      team,
      priority: 1
    }, false);
  } else if (!hasLeagueStarted || isPreseasonWeek) {
    pushItem({
      id: `scoop-preseason-${season}`,
      section: 'PRIMICIA',
      type: 'scoop',
      tag: isWcMode ? '🚨 PRIMICIA · CONCENTRACIÓN' : '🚨 PRIMICIA · PRETEMPORADA',
      title: isWcMode
        ? `🌍 ¡PACTO MUNDIALISTA! ${managerName} enciende a ${teamName} rumbo al debut en Semana 5`
        : `📣 ¡PACTO DE VESTUARIO! ${managerName} avisa a toda la ${compName} antes del debut`,
      desc: isWcMode
        ? `Concentración a puerta cerrada antes del estreno en la ${compName}. ${teamName} ajusta detalles tácticos para llegar al 100% al primer partido mundialista.`
        : `Se filtra el discurso encendido de ${managerName} en el último entrenamiento de ${teamName}. Las apuestas los ubican cerca del ${expected || '?'}º puesto, pero el grupo quiere dar la campanada.`,
      dialogues: isWcMode
        ? [
            { speaker: managerName, role: 'Charla filtrada', quote: `«Vestir esta camiseta en un Mundial lo exige todo. Vamos a competir desde el primer balón en la Semana 5.»` },
            { speaker: `Referente del plantel`, role: 'Zona mixta', quote: `«El grupo está mentalizado al cien por cien. Este país va a dar pelea ante cualquiera.»` }
          ]
        : [
            { speaker: managerName, role: 'Charla filtrada', quote: `«Nos ponen ${expected || '?'}º en los papeles. Vamos a agarrar esas previsiones y romperlas desde la Jornada 1.»` },
            { speaker: `Referente del plantel`, role: 'Zona mixta', quote: `«El ambiente está eléctrico. Este equipo va a incomodar a más de un grande.»` }
          ],
      team,
      priority: 1
    }, false);
  } else {
    pushItem({
      id: `scoop-locker-${matchday}`,
      section: 'PRIMICIA',
      type: 'scoop',
      tag: '🚨 PRIMICIA · VESTUARIO',
      title: isWcMode
        ? `🎙️ ¡CHARLA EN CONCENTRACIÓN! Lo que pasó puertas adentro en ${teamName}`
        : `🎙️ ¡CHARLA CALIENTE! Lo que pasó puertas adentro en ${teamName}`,
      desc: isWcMode
        ? `Tras ${matchday} partido(s) en la ${compName} (${wcPhaseTxt}), ${managerName} reunió al plantel para ajustar la pizarra rumbo a la siguiente fecha FIFA.`
        : `Tras ${matchday} jornadas en la ${compName}, ${teamName} marcha ${position}º. Un periodista cazó parte de la reunión táctica previa de ${managerName}.`,
      dialogues: [
        { speaker: managerName, role: 'Pizarra táctica', quote: `«Aquí no se regala un metro ni se especula. Cada partido vale oro y quiero hambre en cada duelo.»` },
        { speaker: `Segundo entrenador`, role: 'Apunte técnico', quote: `«La plantilla captó el mensaje. Se nota otra chispa en los entrenamientos semanales.»` }
      ],
      team,
      priority: 2
    }, false);
  }

  // Alerta médica si hay lesión activa
  if (activeInjury) {
    pushItem({
      id: `scoop-injury-${week}`,
      section: 'VESTUARIO',
      type: 'crisis',
      tag: '🏥 PARTE MÉDICO',
      title: `🩹 ¡BAJA SENSIBLE! ${teamName} pierde 1 punto de ${activeInjury.label} para esta cita`,
      desc: `Susto en el entrenamiento semanal de 1D6. El parte médico confirma la baja temporal (-1 ${activeInjury.label}) justo antes de un choque clave.`,
      dialogues: [
        { speaker: `Jefe médico`, role: 'Parte oficial', quote: `«Solo será por este partido, pero toca apretar los dientes y ajustar la táctica.»` },
        { speaker: managerName, role: 'Pizarra de emergencia', quote: `«Sin excusas. Si falta uno, los demás corremos el doble.»` }
      ],
      team,
      priority: 3
    }, false);
  }

  // Pulso emocional de la Moral del Vestuario
  const moraleScore = typeof career?.morale === 'number' ? career.morale : 60;
  if (moraleScore >= 80) {
    pushItem({
      id: `vestuario-morale-euphoria-${week}`,
      section: 'VESTUARIO',
      type: 'promotion',
      tag: '🔥 VESTUARIO · EUFORIA TOTAL',
      title: `🔥 ¡VESTUARIO ENCHUFADO! ${teamName} llega al partido con moral al ${moraleScore}%`,
      desc: `El grupo cree ciegamente en ${managerName}. Con la moral eufórica, el plantel desbloquea "Último Aliento" para repetir 1 dado fallado en un momento clave.`,
      dialogues: [
        { speaker: `Capitán de ${teamName}`, role: 'Vestuario unido', quote: `«Hoy entramos volando. Si falla una jugada, nadie baja los brazos.»` },
        { speaker: managerName, role: 'Liderazgo', quote: `«Esta energía es nuestro diferencial cuando los partidos se ponen cerrados.»` }
      ],
      team,
      priority: 2
    }, false);
  } else if (moraleScore < 20) {
    pushItem({
      id: `vestuario-morale-crisis-${week}`,
      section: 'VESTUARIO',
      type: 'crisis',
      tag: '⚠️ VESTUARIO · EN CRISIS',
      title: `⚠️ ¡ALARMA INTERNA! La moral de ${teamName} cae al ${moraleScore}% y crece la presión`,
      desc: `Momento delicado puertas adentro bajo la gestión de ${managerName}. Urge sumar o dar una charla de vestuario para evitar que la directiva pierda la paciencia.`,
      dialogues: [
        { speaker: `Referente del plantel`, role: 'Zona mixta', quote: `«Nos está pesando la racha. Necesitamos unirnos ya antes de que esto se rompa.»` },
        { speaker: managerName, role: 'Autocrítica', quote: `«Toca hablar claro en el vestuario y responder en la cancha desde el próximo pitazo.»` }
      ],
      team,
      priority: 1
    }, false);
  }

  // ------------------------------------------------------------------
  // 4. LO QUE PASÓ EN LA LIGA INTERNA (LÍDER CAE, CAMBIO DE LÍDER, BATACAZOS)
  // ------------------------------------------------------------------
  const lastDay = history && history.length > 0 ? history[0] : null;
  const teamById = (id: number) => sorted.find(t => t && t.id === id);
  const prevTable = lastDay ? buildPreviousTable(sorted, lastDay) : null;
  const prevPos = (id: number) => (prevTable ? prevTable.findIndex(t => t.id === id) + 1 : 0);

  if (!isWcMode && lastDay?.results && hasLeagueStarted) {
    const rows = lastDay.results.filter((r: any) => r && r.sh !== null && r.sh !== undefined && r.sa !== null && r.sa !== undefined);

    // Cambio de líder
    if (prevTable && prevTable[0] && sorted[0] && prevTable[0].id !== sorted[0].id) {
      const oldLeader = teamById(prevTable[0].id);
      const newLeader = sorted[0];
      if (oldLeader && newLeader) {
        pushItem({
          id: `league-lead-change-${matchday}`,
          section: 'LO QUE PASÓ',
          type: 'leadChange',
          tag: '👑 CAMBIO DE LÍDER',
          title: `🚨 ¡TERREMOTO EN LA CIMA! ${newLeader.name} destrona al ${oldLeader.name}`,
          desc: `La ${compName} cambia de dueño tras la última fecha. ${newLeader.name} (${newLeader.pts} pts) asalta el trono mientras ${oldLeader.name} cae al ${sorted.findIndex(t => t.id === oldLeader.id) + 1}º puesto.`,
          dialogues: [
            { speaker: `DT de ${newLeader.name}`, role: 'Euforia total', quote: `«Nos decían que no nos iba a dar la gasolina... ¡miren quién manda ahora en la tabla!»` },
            { speaker: `Vestuario de ${oldLeader.name}`, role: 'Tensión máxima', quote: `«Regalamos la punta como novatos. Esto no se queda así.»` }
          ],
          team: newLeader,
          priority: 2
        });
      }
    } else if (sorted[0]) {
      // ¿Perdió el líder aunque siga primero?
      const leaderRes = rows.find((r: any) => r.hId === sorted[0].id || r.aId === sorted[0].id);
      if (leaderRes) {
        const isLHome = leaderRes.hId === sorted[0].id;
        const lgf = isLHome ? leaderRes.sh : leaderRes.sa;
        const lga = isLHome ? leaderRes.sa : leaderRes.sh;
        if (lgf < lga) {
          const killer = teamById(isLHome ? leaderRes.aId : leaderRes.hId);
          const gap = sorted[1] ? sorted[0].pts - sorted[1].pts : 0;
          pushItem({
            id: `league-leader-fall-${matchday}`,
            section: 'LO QUE PASÓ',
            type: 'leaderFall',
            tag: '💥 EL LÍDER CAE',
            title: `💥 ¡EL PUNTERO TROPIEZA! ${sorted[0].name} cae ${lgf}-${lga}${killer ? ` ante ${killer.name}` : ''}`,
            desc: `Sustazo arriba en ${compName}. ${sorted[1] ? `${sorted[1].name} queda a ${gap} punto(s) y huele sangre en la pelea por el título.` : 'Aviso serio para el líder.'}`,
            dialogues: [
              { speaker: `DT de ${killer?.name || 'Rival'}`, role: 'Sarcasmo en zona mixta', quote: `«Decían que eran invencibles... pues parece que los dados también saben pinchar globos.»` },
              { speaker: `DT de ${sorted[0].name}`, role: 'Cara seria', quote: `«Un accidente y punto. Seguimos líderes y el que quiera la corona tendrá que sudarla.»` }
            ],
            team: sorted[0],
            priority: 3
          });
        }
      }
    }

    // Batacazo o goleada ajena de la jornada
    if (prevTable) {
      const topCut = Math.max(4, Math.round(totalTeams * 0.3));
      const upsets = rows.map((r: any) => {
        if (r.sh === r.sa) return null;
        const homeWon = r.sh > r.sa;
        const winner = teamById(homeWon ? r.hId : r.aId);
        const loser = teamById(homeWon ? r.aId : r.hId);
        if (!winner || !loser || winner.id === team?.id || loser.id === team?.id) return null;
        const pw = prevPos(winner.id);
        const pl = prevPos(loser.id);
        const isUpset = pl > 0 && pw > 0 && pl <= topCut && pw > totalTeams - topCut;
        const isThrash = Math.abs(r.sh - r.sa) >= 3;
        if (!isUpset && !isThrash) return null;
        return { winner, loser, pw, pl, isUpset, gf: homeWon ? r.sh : r.sa, ga: homeWon ? r.sa : r.sh };
      }).filter(Boolean) as any[];

      if (upsets.length > 0) {
        const u = upsets[0];
        pushItem({
          id: `league-upset-${matchday}-${u.winner.id}`,
          section: 'LO QUE PASÓ',
          type: 'bigLoss',
          tag: u.isUpset ? '😱 BATACAZO EN LA LIGA' : '💣 GOLEADA DE JORNADA',
          title: u.isUpset
            ? `😱 ¡CAMPANADA HISTÓRICA! ${u.winner.name} (${u.pw}º) tumba ${u.gf}-${u.ga} al ${u.loser.name}`
            : `💣 ¡DEMOSTRACIÓN BRUTAL! ${u.winner.name} destroza ${u.gf}-${u.ga} a ${u.loser.name}`,
          desc: `La jornada dejó boquiabierta a toda la ${compName}. ${u.loser.name} salió señalado tras un ${u.gf}-${u.ga} que ya es la comidilla de todos los vestuarios.`,
          dialogues: [
            { speaker: `Vestuario de ${u.winner.name}`, role: 'Celebración', quote: `«Decían que veníamos de relleno... ¡tomen ${u.gf}-${u.ga} para que nos respeten!»` },
            { speaker: `Afición de ${u.loser.name}`, role: 'Indignación', quote: `«¿Esto fue un partido de fútbol o un simulacro? ¡Que alguien salga a pedir perdón!»` }
          ],
          team: u.winner,
          priority: 4
        });
      }
    }
  }

  // ------------------------------------------------------------------
  // 5. VESTUARIO, EUROPA, CONTRATO Y TEMPERATURA DE LA TABLA
  // ------------------------------------------------------------------
  if (isWcMode) {
    if (wcInfo && (wcInfo.champion || wcInfo.eliminated || (wcComp?.phase && wcComp.phase !== 'groups'))) {
      pushItem({
        id: `wc-status-${week}-${wcComp?.phase || 'groups'}`,
        section: 'VESTUARIO',
        type: wcInfo.champion ? 'promotion' : wcInfo.eliminated ? 'crisis' : 'cupNext',
        tag: '🌍 COPA DEL MUNDO',
        title: wcInfo.champion
          ? `👑 ¡CAMPEONES DEL MUNDO! ${teamName} levanta el trofeo bajo la pizarra de ${managerName}`
          : wcInfo.eliminated
            ? `💔 Fin del sueño mundialista para ${teamName} (${wcPhaseTxt})`
            : `🌍 ${teamName} avanza con paso firme en ${wcPhaseTxt}`,
        desc: wcInfo.champion
          ? `Hazaña histórica en la Copa del Mundo. ${teamName} conquista el planeta y grava el nombre de ${managerName} en oro.`
          : wcInfo.eliminated
            ? `El torneo llegó a su fin para ${teamName} en ${wcPhaseTxt}. Quedan ${jLeft === 0 ? '0 partidos pendientes' : 'lecciones clave'} tras la eliminación.`
            : `Cada cruce es a todo o nada en la Copa del Mundo. ${teamName} se mantiene vivo en ${wcPhaseTxt}.`,
        dialogues: [
          {
            speaker: managerName,
            role: 'Concentración FIFA',
            quote: wcInfo.champion
              ? `«¡Este título es de todo un país! Hicimos historia partido a partido.»`
              : wcInfo.eliminated
                ? `«Duele quedar fuera, pero este grupo defendió la bandera hasta el último minuto.»`
                : `«Estamos en la fase decisiva del Mundial. Nadie nos va a regalar nada y vamos por más.»`
          }
        ],
        team,
        priority: 3
      }, false);
    }
  } else if (clInfo && !clInfo.notQualified) {
    pushItem({
      id: `europe-cl-${week}`,
      section: 'EUROPA',
      type: 'cupNext',
      tag: '🏆 CHAMPIONS LEAGUE',
      title: clInfo.champion
        ? `👑 ¡REYES DE EUROPA! ${teamName} toca el cielo en la Champions League`
        : clInfo.eliminated
          ? `💔 Adiós amargo de ${teamName} a la Champions League (${clInfo.phaseLabel || 'Europa'})`
          : `🌍 ${teamName} respira aire de Champions (${clInfo.phaseLabel || 'Fase Europea'})`,
      desc: clInfo.champion
        ? `Hazaña eterna de ${managerName}. La Orejona descansa en las vitrinas de ${teamName} y su nombre ya retumba en todo el continente.`
        : clInfo.eliminated
          ? `Se apagó el sueño europeo en ${clInfo.phaseLabel || 'eliminatoria'}. Toca lamerse las heridas y volcar toda la rabia en la liga.`
          : `Europa exige máxima tensión. Con ${clComp?.phase === 'groups' ? 'la fase de grupos al rojo' : 'eliminatorias a todo o nada'}, cada cruce es historia viva.`,
      dialogues: [
        {
          speaker: managerName,
          role: 'Micrófonos UEFA',
          quote: clInfo.champion
            ? `«¡Lo prometimos y lo cumplimos! Esta copa es para toda la gente que creyó desde el primer día.»`
            : clInfo.eliminated
              ? `«Caímos peleando. Ahora el vestuario está herido y eso nos hace el doble de peligrosos en casa.»`
              : `«Escuchar el himno de la Champions te enciende la sangre. Aquí no venimos a sacarnos fotos.»`
        }
      ],
      team,
      priority: 5
    }, false);
  } else if (uelInfo && !uelInfo.notQualified) {
    pushItem({
      id: `europe-uel-${week}`,
      section: 'EUROPA',
      type: 'cupNext',
      tag: '🔥 EUROPA LEAGUE',
      title: uelInfo.champion
        ? `🏆 ¡CAMPEONES DE LA EUROPA LEAGUE! ${teamName} levanta el trofeo`
        : uelInfo.eliminated
          ? `🚪 Fin del viaje de ${teamName} en la Europa League`
          : `🔥 ${teamName} pisa fuerte en la Europa League (${uelInfo.phaseLabel || 'Cruces'})`,
      desc: uelInfo.champion
        ? `Noche dorada para ${managerName} y ${teamName}. Un título europeo que dispara el prestigio del proyecto.`
        : uelInfo.eliminated
          ? `Eliminación dolorosa en ${uelInfo.phaseLabel || 'Europa'}. La directiva ahora exige cerrar la liga con orgullo.`
          : `La Europa League no perdona pestañeos: eliminatorias calientes y gloria continental en juego.`,
      dialogues: [
        {
          speaker: managerName,
          role: 'Postpartido',
          quote: `«La Europa League se gana con carácter y nervios fríos. Este grupo tiene hambre de plata.»`
        }
      ],
      team,
      priority: 5
    }, false);
  } else if (ueclInfo && !ueclInfo.notQualified) {
    pushItem({
      id: `europe-uecl-${week}`,
      section: 'EUROPA',
      type: 'cupNext',
      tag: '🟢 CONFERENCE LEAGUE',
      title: ueclInfo.champion
        ? `🏆 ¡CAMPEONES DE LA CONFERENCE LEAGUE! ${teamName} levanta el trofeo`
        : ueclInfo.eliminated
          ? `🚪 Fin del viaje de ${teamName} en la Conference League`
          : `🟢 ${teamName} pisa fuerte en la Conference League (${ueclInfo.phaseLabel || 'Fase de Liga'})`,
      desc: ueclInfo.champion
        ? `Noche histórica para ${managerName} y ${teamName}. La gloria continental llega en la Conference League.`
        : ueclInfo.eliminated
          ? `Eliminación dolorosa en ${ueclInfo.phaseLabel || 'Europa'}. La directiva ahora exige cerrar la liga con orgullo.`
          : `La Conference League exige máxima regularidad: fase de liga y cruces directos por un trofeo europeo.`,
      dialogues: [
        {
          speaker: managerName,
          role: 'Postpartido',
          quote: `«Cada noche europea suma historia para este club. Salimos a competir con alma y ambición.»`
        }
      ],
      team,
      priority: 5
    }, false);
  } else if (div === 1 && hasLeagueStarted) {
    const clSpots = getClSpots(compId);
    if (position > 0 && position <= clSpots + 2) {
      pushItem({
        id: `europe-race-${matchday}`,
        section: 'EUROPA',
        type: 'rivalry',
        tag: '🎯 ZONA CHAMPIONS',
        title: `✨ ${teamName} (${position}º) huele a Champions: quedan ${jLeft} jornadas de infarto`,
        desc: `Las ${clSpots} primeras plazas dan billete directo a la próxima Champions League. ${teamName} está en plena batalla cuerpo a cuerpo con la élite.`,
        dialogues: [
          {
            speaker: `Vestuario de ${teamName}`,
            role: 'Declaración',
            quote: `«Miramos la tabla todos los días al despertar. Queremos escuchar ese himno la próxima temporada.»`
          }
        ],
        team,
        priority: 6
      }, false);
    }
  }

  // Racha en llamas o caída libre en la liga (cualquier equipo si no es el usuario ya cubierto)
  if (!isWcMode && hasLeagueStarted && matchday >= 3) {
    const hotClub = sorted.find(t => t && !usedTeamIds.has(t.id) && getLeagueStreak(t.id, history).type === 'W' && getLeagueStreak(t.id, history).count >= 3);
    if (hotClub) {
      const hs = getLeagueStreak(hotClub.id, history);
      pushItem({
        id: `league-hot-${hotClub.id}-${matchday}`,
        section: 'VESTUARIO',
        type: 'momentum',
        tag: '🔥 RACHA IMPARABLE',
        title: `🔥 ¡${hotClub.name} METE MIEDO! ${hs.count} victorias seguidas sin piedad`,
        desc: `Los rivales ya miran el calendario con nervios cuando toca enfrentar a ${hotClub.name}. Suma ${hotClub.pts} pts y no suelta el acelerador.`,
        dialogues: [
          { speaker: `DT de ${hotClub.name}`, role: 'Sobra confianza', quote: `«El dado rueda para quien lo busca. Ahora mismo nos sentimos imparables.»` }
        ],
        team: hotClub,
        priority: 6
      });
    }
  }

  // ------------------------------------------------------------------
  // 5B. DRAMA DE PROGRESIÓN EN LA TABLA (1ER LUGAR, ASCENSO, DESCENSO, ESCALADAS)
  // ------------------------------------------------------------------
  const myPrevPos = team?.id ? prevPos(team.id) : 0;
  const myPts = team?.pts ?? (sorted.find(t => t?.id === team?.id)?.pts || 0);
  const leaderTeam = sorted[0];
  const secondTeam = sorted[1];
  const gapToLeader = leaderTeam ? Math.max(0, (leaderTeam.pts || 0) - myPts) : 0;
  const gapToSecond = secondTeam ? Math.max(0, myPts - (secondTeam.pts || 0)) : 0;

  if (!isWcMode && hasLeagueStarted && position > 0) {
    // Subida o defensa del 1er lugar
    if (position === 1) {
      if (myPrevPos > 1) {
        const oldLeaderName = prevTable?.[0]?.name || 'el puntero anterior';
        pushItem({
          id: `career-climb-first-${matchday}`,
          section: 'PRIMICIA',
          type: 'leadChange',
          tag: '👑 ¡NUEVO LÍDER!',
          title: `👑 ¡${managerName.toUpperCase()} SUBE AL PRIMER LUGAR! ${teamName} asalta la cima de ${compName}`,
          desc: `¡Golpe de autoridad en la jornada ${matchday}! ${teamName} escala del ${myPrevPos}º al 1º puesto (${myPts} pts), destrona a ${oldLeaderName}${secondTeam ? ` y toma ${gapToSecond === 0 ? 'ventaja por goles sobre' : `${gapToSecond} pt(s) sobre`} ${secondTeam.name}` : ''}.`,
          dialogues: [
            {
              speaker: managerName,
              role: 'En la cima',
              quote: `«Subir al primer lugar demuestra de qué está hecho este vestuario. Ahora que nadie nos baje de aquí.»`
            },
            {
              speaker: `Prensa de ${compName}`,
              role: 'Portada del día',
              quote: `«${managerName} completó la remontada hasta el trono. El campeonato entra en ebullición.»`
            }
          ],
          team,
          priority: 1
        }, false);
      } else if (matchday >= 2 && (gapToSecond <= 3 || jLeft <= 10 || matchday >= 5)) {
        pushItem({
          id: `career-hold-first-${matchday}`,
          section: 'VESTUARIO',
          type: 'leadChange',
          tag: '👑 LÍDER EN PUGNA',
          title: gapToSecond <= 2
            ? `👑 ¡PRIMER LUGAR AL ROJO VIVO! ${managerName} sostiene a ${teamName} en la cima (${myPts} pts)`
            : `👑 ¡${managerName.toUpperCase()} MANDA EN EL PRIMER LUGAR! ${teamName} marca el paso`,
          desc: secondTeam
            ? `${teamName} defiende el liderato de ${compName} con ${gapToSecond === 0 ? 'igualdad de puntos' : `${gapToSecond} pt(s) de margen`} sobre ${secondTeam.name}. Restan ${jLeft} jornadas de máxima presión.`
            : `${teamName} continúa en lo más alto de ${compName} a falta de ${jLeft} jornadas.`,
          dialogues: [
            {
              speaker: managerName,
              role: 'Vestuario líder',
              quote: `«Estar primeros no nos da derecho a relajarnos. Quedan ${jLeft} batallas y cada una vale oro.»`
            }
          ],
          team,
          priority: gapToSecond <= 2 || jLeft <= 8 ? 1 : 2
        }, false);
      }
    } else if (position <= 4 && matchday >= 2 && gapToLeader <= 3 && leaderTeam) {
      pushItem({
        id: `career-chase-first-${matchday}`,
        section: 'VESTUARIO',
        type: 'rivalry',
        tag: '⚔️ ACECHO AL LÍDER',
        title: `⚔️ ¡A TIRO DEL PRIMER LUGAR! ${managerName} deja a ${teamName} (${position}º) a ${gapToLeader === 0 ? 'goles' : `${gapToLeader} pt(s)`} de la cima`,
        desc: `${leaderTeam.name} siente el aliento de ${teamName} en la nuca. Con ${jLeft} fechas por delante, el asalto al liderato de ${compName} está más vivo que nunca.`,
        dialogues: [
          {
            speaker: managerName,
            role: 'Zona mixta',
            quote: `«Estamos ahí, oliendo la cima. Si mantenemos este pulso, el primer lugar va a caer.»`
          }
        ],
        team,
        priority: gapToLeader <= 1 || jLeft <= 8 ? 1 : 2
      }, false);
    }

    // Gran escalada en la tabla (sin duplicar si ya subió al 1º)
    if (myPrevPos > 0 && myPrevPos - position >= 2 && position > 1) {
      const climb = myPrevPos - position;
      pushItem({
        id: `career-climb-${matchday}`,
        section: 'VESTUARIO',
        type: 'promotion',
        tag: '📈 ESCALADA EN LA TABLA',
        title: `📈 ¡${managerName.toUpperCase()} REMONTANDO POSICIONES! ${teamName} sube ${climb} puestos (${myPrevPos}º → ${position}º)`,
        desc: `Impulso clave en ${compName}: ${teamName} adelanta a varios rivales directos tras la jornada ${matchday} y cambia por completo el pulso de su temporada.`,
        dialogues: [
          {
            speaker: `Analista de ${compName}`,
            role: 'Lectura de la tabla',
            quote: `«El equipo de ${managerName} viene como un cohete desde atrás. Nadie quiere cruzárselo ahora.»`
          }
        ],
        team,
        priority: climb >= 3 ? 1 : 2
      }, false);
    } else if (myPrevPos > 0 && position - myPrevPos >= 3 && matchday >= 2) {
      const drop = position - myPrevPos;
      pushItem({
        id: `career-drop-${matchday}`,
        section: 'VESTUARIO',
        type: 'crisis',
        tag: '📉 CAÍDA EN LA TABLA',
        title: `📉 ¡FRENAZO QUE PESA! ${teamName} cae ${drop} puestos (${myPrevPos}º → ${position}º)`,
        desc: `La última jornada castigó duro a ${managerName}: ${teamName} cede terreno en ${compName} y necesita reaccionar cuanto antes para no perder el rumbo.`,
        dialogues: [
          {
            speaker: managerName,
            role: 'Autocrítica',
            quote: `«Regalamos posiciones que costaron muchísimo sudor. Toca apretar los dientes desde mañana.»`
          }
        ],
        team,
        priority: 2
      }, false);
    }

    // Pelea dramática de ascenso (2ª y 3ª División: puestos 1º-3º ascienden)
    if ((div === 2 || div === 3) && totalTeams >= 6) {
      const targetUpperName = div === 3 ? '2ª División' : 'Primera';
      const targetUpperFull = div === 3 ? '2ª División' : '1ª División';
      const currentDivLabel = div === 3 ? '3ª División' : '2ª División';
      const promoSpotTeam = sorted[2]; // 3º puesto (límite ascenso directo)
      const fourthTeam = sorted[3];    // 4º puesto (primer perseguidor fuera)
      if (position <= 3) {
        const promoCushion = fourthTeam ? Math.max(0, myPts - (fourthTeam.pts || 0)) : 0;
        pushItem({
          id: `career-promo-zone-${matchday}`,
          section: 'VESTUARIO',
          type: 'promotion',
          tag: '⬆️ ZONA DE ASCENSO',
          title: position === 1
            ? `🚀 ¡LÍDER RUMBO A ${targetUpperName.toUpperCase()}! ${managerName} dispara a ${teamName} hacia el ascenso`
            : `🚀 ¡EN ZONA DE ASCENSO! ${teamName} (${position}º) toca la puerta de ${targetUpperFull}`,
          desc: `Con ${jLeft} jornadas por delante en ${currentDivLabel}, ${teamName} ocupa billete directo a ${targetUpperName} (${myPts} pts)${fourthTeam ? ` con ${promoCushion === 0 ? 'golaverage' : `${promoCushion} pt(s)`} sobre ${fourthTeam.name} (4º)` : ''}.`,
          dialogues: [
            { speaker: managerName, role: 'Mensaje a la grada', quote: `«El ascenso no se pide por favor, se arranca a mordiscos. ¡Todos juntos hasta el último pitido!»` },
            { speaker: `Afición`, role: 'Bandera en mano', quote: `«¡Este año damos el salto a ${targetUpperName}, cueste lo que cueste!»` }
          ],
          team,
          priority: jLeft <= 12 || promoCushion <= 2 ? 1 : 2
        }, false);
      } else {
        const gapToPromo = promoSpotTeam ? Math.max(0, (promoSpotTeam.pts || 0) - myPts) : 99;
        if (position <= 6 || gapToPromo <= 4) {
          pushItem({
            id: `career-promo-near-${matchday}`,
            section: 'VESTUARIO',
            type: 'promotion',
            tag: '🔥 PRÓXIMO AL ASCENSO',
            title: `🔥 ¡PRÓXIMO PARA EL ASCENSO! ${managerName} deja a ${teamName} (${position}º) a ${gapToPromo === 0 ? 'goles' : `${gapToPromo} pt(s)`} de ${targetUpperName}`,
            desc: `Tensión máxima en ${currentDivLabel}: ${promoSpotTeam?.name || 'el 3º'} marca el último billete directo de ascenso y ${teamName} está a un paso de dar el zarpazo con ${jLeft} fechas restantes.`,
            dialogues: [
              { speaker: managerName, role: 'Vestuario encendido', quote: `«Estamos a un suspiro del ascenso. Si ganamos la próxima cita, le prendemos fuego a la tabla.»` },
              { speaker: `Prensa local`, role: 'Tertulia', quote: `«La ciudad ya sueña con ${targetUpperName}. El margen con la 3ª plaza es mínimo.»` }
            ],
            team,
            priority: gapToPromo <= 2 || jLeft <= 10 ? 1 : 2
          }, false);
        }
      }
    }

    // Pelea dramática de descenso (1ª y 2ª División: últimos 3 descienden cuando hay >= 10 clubes)
    if ((div === 1 || div === 2) && totalTeams >= 8) {
      const relegCutoff = totalTeams >= 10 ? totalTeams - 2 : totalTeams - 1;
      const safeTeam = sorted[relegCutoff - 2];
      const topDropTeam = sorted[relegCutoff - 1];

      if (position >= relegCutoff) {
        const ptsToSave = safeTeam ? Math.max(0, (safeTeam.pts || 0) - myPts) : 0;
        pushItem({
          id: `career-releg-alarm-${matchday}`,
          section: 'VESTUARIO',
          type: 'relegation',
          tag: '🆘 ZONA DE DESCENSO',
          title: `🆘 ¡EN ZONA DE DESCENSO! ${managerName} y ${teamName} (${position}º) al borde del abismo`,
          desc: `Máxima alerta en ${compName}: quedan ${jLeft} fechas y ${teamName} (${myPts} pts) necesita recortar ${ptsToSave === 0 ? 'la diferencia de goles' : `${ptsToSave} pt(s)`} frente a ${safeTeam?.name || 'la salvación'} para evitar el descenso.`,
          dialogues: [
            { speaker: `Capitán de ${teamName}`, role: 'Vestuario cerrado', quote: `«Aquí nadie se esconde. Si hay que ganar feo y sufriendo, se gana, pero este club no desciende.»` },
            { speaker: managerName, role: 'Mensaje urgente', quote: `«Cada punto de aquí al final es una cuestión de supervivencia.»` }
          ],
          team,
          priority: 1
        }, false);
      } else if (myPrevPos >= relegCutoff && position < relegCutoff) {
        pushItem({
          id: `career-releg-escape-${matchday}`,
          section: 'VESTUARIO',
          type: 'promotion',
          tag: '💨 SALE DEL POZO',
          title: `💨 ¡${teamName.toUpperCase()} RESPIRA! ${managerName} saca al equipo del descenso (${myPrevPos}º → ${position}º)`,
          desc: `Alivio inmenso tras la jornada ${matchday}: ${teamName} abandona la zona roja de ${compName}, aunque quedan ${jLeft} fechas sin margen para pestañear.`,
          dialogues: [
            { speaker: managerName, role: 'Alivio en zona mixta', quote: `«Salimos del pozo a base de carácter, pero esto todavía no termina.»` }
          ],
          team,
          priority: 1
        }, false);
      } else {
        const ptsAboveDrop = topDropTeam ? Math.max(0, myPts - (topDropTeam.pts || 0)) : 99;
        if ((relegCutoff - position <= 2 || ptsAboveDrop <= 3) && matchday >= 2) {
          pushItem({
            id: `career-releg-near-${matchday}`,
            section: 'VESTUARIO',
            type: 'relegation',
            tag: '⚠️ AL BORDE DEL DESCENSO',
            title: `⚠️ ¡PRÓXIMO AL DESCENSO! ${teamName} (${position}º) camina sobre la cuerda floja a ${ptsAboveDrop === 0 ? 'goles' : `${ptsAboveDrop} pt(s)`} del pozo`,
            desc: `El descenso respira en la nuca de ${managerName}: ${topDropTeam?.name || 'la zona roja'} (${relegCutoff}º) acecha muy de cerca con ${jLeft} jornadas por jugarse. Un resbalón puede hundir al equipo.`,
            dialogues: [
              { speaker: managerName, role: 'Aviso al plantel', quote: `«No podemos jugar con fuego. Estamos demasiado cerca del descenso y quiero intensidad de final.»` },
              { speaker: `Afición de ${teamName}`, role: 'Tensión en la grada', quote: `«¡Despierten ya antes de caer en zona roja!»` }
            ],
            team,
            priority: ptsAboveDrop <= 2 || jLeft <= 10 ? 1 : 2
          }, false);
        }
      }
    }
  }

  // Situación institucional, pulso de la directiva y contrato (variado por confianza, perfil y momento)
  if (!isWcMode && (seasonsLeft <= 1 || hasLeagueStarted)) {
    const expPos = expected || expectedPosition(sorted, team?.id);
    let boardCard: { tag: string; title: string; desc: string; dialogues: CareerNewsDialogue[]; priority: number; type: string };

    if (career?.ultimatumCooldownUntilMatchday && matchday > 0 && matchday <= career.ultimatumCooldownUntilMatchday && !activeUltimatum) {
      boardCard = pickSeeded([
        {
          tag: '🛡️ EXAMEN SUPERADO',
          type: 'promotion',
          priority: 2,
          title: `🛡️ ¡EL PALCO RESPIRA! La directiva levanta el ultimátum tras la reacción de ${teamName}`,
          desc: `${managerName} superó la prueba de fuego impuesta por la junta (${boardConfidenceScore}% · ${boardBadge}). La tregua llega a los despachos, aunque la exigencia sigue alta.`,
          dialogues: [
            { speaker: `Presidente de ${teamName}`, role: 'Postura oficial', quote: `«El equipo respondió cuando más quemaba la silla. Renovamos el voto de confianza para seguir creciendo.»` },
            { speaker: managerName, role: 'Alivio controlado', quote: `«Superar ese examen nos hace más fuertes, pero no podemos volver a relajarnos.»` }
          ]
        },
        {
          tag: '🏛️ TREGUA DIRECTIVA',
          type: 'contract',
          priority: 2,
          title: `🏛️ ¡CRÉDITO RECUPERADO! La junta archiva las dudas sobre ${managerName}`,
          desc: `Tras cumplir el objetivo de emergencia, los directivos de ${teamName} cerraron el expediente de crisis y devuelven calma al entorno deportivo.`,
          dialogues: [
            { speaker: `Director Deportivo`, role: 'Despachos', quote: `«Demostró temple bajo presión máxima. Ahora toca consolidar esta línea en la tabla.»` }
          ]
        }
      ], seedBase + 19);
    } else if (boardMomentum <= -2 || (boardConfidenceScore < 50 && hasLeagueStarted)) {
      boardCard = pickSeeded([
        {
          tag: '⚡ PULSO EN EL PALCO',
          type: 'crisis',
          priority: 2,
          title: `⚡ ¡ROCE EN LOS DESPACHOS! La directiva marca de cerca a ${managerName} (${boardConfidenceScore}%)`,
          desc: `Las últimas decisiones y el pulso deportivo (${position}º frente al ${expPos}º previsto) tensaron la relación con ${strictnessLabel}. En el palco piden sintonía y resultados.`,
          dialogues: [
            {
              speaker: `Presidente de ${teamName}`,
              role: 'En el palco',
              quote: boardStrictness === 'implacable'
                ? `«No toleramos desvíos ni pulsos públicos. Aquí manda el escudo y exigimos puntos ya.»`
                : `«Hay diferencias de criterio en la gestión semanal, pero los resultados mandan sobre todo.»`
            },
            { speaker: `Prensa local`, role: 'Crónica institucional', quote: `«El respaldo del palco cayó al ${boardConfidenceScore}%. Conviene cuidar cada gesto hacia arriba.»` }
          ]
        },
        {
          tag: '🏛️ PALCO INQUIETO',
          type: 'crisis',
          priority: 2,
          title: `🏛️ ¡SILENCIO INCÓMODO ARRIBA! La junta evalúa semana a semana el crédito de ${managerName}`,
          desc: `Con ${seasonsLeft} temp. de vínculo y confianza en ${boardConfidenceScore}% (${boardBadge}), varios directivos siguen con lupa cada rueda de prensa y planteamiento.`,
          dialogues: [
            { speaker: `Vocal de la junta`, role: 'Off the record', quote: `«Queremos ver unidad con la línea del club. Un par de tropiezos más complicarían mucho el escenario.»` },
            { speaker: managerName, role: 'Zona mixta', quote: `«Yo trabajo para defender al vestuario y ganar partidos. Lo demás se arregla sumando de a tres.»` }
          ]
        }
      ], seedBase + 23);
    } else if (seasonsLeft <= 1) {
      boardCard = boardConfidenceScore >= 75
        ? pickSeeded([
            {
              tag: '✍️ RENOVACIÓN EN MARCHA',
              type: 'contract',
              priority: 4,
              title: `✍️ ¡LA DIRECTIVA MUEVE FICHA! ${teamName} prepara oferta para renovar a ${managerName}`,
              desc: `Con el respaldo disparado al ${boardConfidenceScore}% (${boardBadge}) en su último año de contrato, el presidente quiere atar la continuidad antes del verano.`,
              dialogues: [
                { speaker: `Presidente de ${teamName}`, role: 'En el palco', quote: `«Estamos encantados con ${managerName}. Queremos que siga liderando este proyecto varios años más.»` },
                { speaker: `Agente de ${managerName}`, role: 'Mercado', quote: `«El club ya nos llamó. Si el proyecto deportivo acompaña, hay sintonía para sentarnos.»` }
              ]
            },
            {
              tag: '🏛️ PLAN DE FUTURO',
              type: 'contract',
              priority: 4,
              title: `🏛️ ¡BLINDAJE EN AGENDA! El palco prioriza retener a ${managerName} más allá de este curso`,
              desc: `Último año de contrato en ${teamName}, pero con viento a favor (${position}º vs ${expPos}º previsto). La cúpula teme que otros clubes vengan a tentarlo.`,
              dialogues: [
                { speaker: `Director Deportivo`, role: 'Despachos', quote: `«No vamos a esperar a junio viendo su reputación (${reputation}/100). Queremos cerrar su continuidad pronto.»` }
              ]
            }
          ], seedBase + 29)
        : pickSeeded([
            {
              tag: '✍️ ÚLTIMO AÑO',
              type: 'contract',
              priority: 4,
              title: `✍️ ¡CUENTA REGRESIVA! Última temporada de ${managerName} bajo contrato (${boardConfidenceScore}%)`,
              desc: `Último año de contrato para ${managerName} en ${teamName}. Con ${strictnessLabel} al mando, la tabla dictará renovación o cambio de ciclo en verano.`,
              dialogues: [
                { speaker: `Presidente de ${teamName}`, role: 'En el palco', quote: `«Cuando termine el curso nos sentamos a hablar. Los hechos en la tabla dictarán la oferta.»` }
              ]
            },
            {
              tag: '⚖️ FUTURO ABIERTO',
              type: 'contract',
              priority: 4,
              title: `⚖️ ¡SIN PRISA EN EL PALCO! La junta congela la renovación de ${managerName} hasta ver objetivos`,
              desc: `El vínculo entra en su recta final con el equipo ${position}º (previsto ${expPos}º). La directiva prefiere esperar notas de final de temporada antes de mover ficha.`,
              dialogues: [
                { speaker: `Portavoz del club`, role: 'Declaración', quote: `«Nadie duda del compromiso diario, pero las renovaciones aquí se ganan cumpliendo metas.»` }
              ]
            }
          ], seedBase + 31);
    } else if (boardConfidenceScore >= 80 || boardMomentum >= 2) {
      boardCard = pickSeeded([
        {
          tag: '🏛️ RESPALDO TOTAL',
          type: 'promotion',
          priority: 4,
          title: `🏛️ ¡CHAPA DE BLINDADO! La directiva respalda al 100% la hoja de ruta de ${managerName}`,
          desc: `Sintonía envidiable entre palco y banquillo (${boardConfidenceScore}% · ${boardBadge}). La cúpula valora tanto la marcha en ${compName} como la sintonía institucional.`,
          dialogues: [
            { speaker: `Presidente de ${teamName}`, role: 'Entrevista', quote: `«Hoy ${managerName} tiene las llaves deportivas del club. Confiamos a ciegas en su criterio.»` },
            { speaker: `Director Deportivo`, role: 'Apunte interno', quote: `«Trabajar con esta paz institucional nos permite planificar mucho mejor cada paso.»` }
          ]
        },
        {
          tag: '🌟 PALCO ENCANTADO',
          type: 'contract',
          priority: 5,
          title: `🌟 ¡LUNA DE MIEL EN ${teamName.toUpperCase()}! La junta presume del proyecto de ${managerName}`,
          desc: `Con ${boardConfidenceScore}% de apoyo y ${seasonsLeft} temp. de contrato por delante, los despachos celebran el rumbo deportivo y el prestigio (${reputation}/100) del técnico.`,
          dialogues: [
            { speaker: `Vocal de la junta`, role: 'Zona VIP', quote: `«Da gusto bajar al vestuario y ver esta unión entre jugadores, técnico y directiva.»` }
          ]
        }
      ], seedBase + 37);
    } else {
      boardCard = pickSeeded([
        {
          tag: '📋 PULSO DIRECTIVO',
          type: 'contract',
          priority: 6,
          title: `📊 Radiografía de ${teamName}: ${hasLeagueStarted ? `${position}º (previsto ${expPos}º)` : 'Listos para la batalla'} · Junta al ${boardConfidenceScore}%`,
          desc: `Contrato vigente (${seasonsLeft} temp. restantes) bajo ${strictnessLabel}. Reputación actual del técnico: ${reputation}/100 (${boardBadge}).`,
          dialogues: [
            {
              speaker: `Presidente de ${teamName}`,
              role: 'En el palco',
              quote: boardStrictness === 'paciente'
                ? `«Creemos en los procesos estables. Trabaja con calma, pero sin perder de vista la meta del curso.»`
                : `«Confiamos en el proyecto de ${managerName}, pero aquí la exigencia no descansa ni un lunes.»`
            }
          ]
        },
        {
          tag: '🏛️ DESPACHOS AL DÍA',
          type: 'contract',
          priority: 6,
          title: `🏛️ Mesa técnica en ${teamName}: la dirección deportiva sigue la evolución del once`,
          desc: `Balance intermedio en las oficinas del club (${boardConfidenceScore}% de crédito). Se valora el trabajo de plantilla (reputación ${reputation}/100) y se vigilan las próximas jornadas.`,
          dialogues: [
            {
              speaker: `Director Deportivo`,
              role: 'Informe semanal',
              quote: `«Vamos paso a paso. Si mantenemos regularidad en ${compName}, el palco estará del lado del míster.»`
            }
          ]
        },
        {
          tag: '💼 GESTIÓN Y METAS',
          type: 'contract',
          priority: 6,
          title: `💼 La cúpula de ${teamName} recuerda la hoja de ruta: objetivo ${expPos}º y calma en el vestuario`,
          desc: `Con ${seasonsLeft} temp. por delante y respaldo en ${boardConfidenceScore}%, la directiva mide de cerca tanto los resultados como la gestión semanal de ${managerName}.`,
          dialogues: [
            {
              speaker: `Portavoz de la junta`,
              role: 'Declaración',
              quote: `«Cada decisión entre semana suma o resta. Queremos ver al equipo sólido en los momentos clave.»`
            }
          ]
        }
      ], seedBase + 41);
    }

    pushItem({
      id: `career-contract-${season}-${week}`,
      section: 'MERCADO',
      type: boardCard.type,
      tag: boardCard.tag,
      title: boardCard.title,
      desc: boardCard.desc,
      dialogues: boardCard.dialogues,
      team,
      priority: boardCard.priority
    }, false);
  } else if (isWcMode && hasLeagueStarted && !activeUltimatum && !wcInfo?.eliminated) {
    if (boardMomentum <= -2 || boardConfidenceScore < 50) {
      pushItem({
        id: `wc-board-tension-${week}`,
        section: 'VESTUARIO',
        type: 'crisis',
        tag: '🏛️ PULSO EN LA FEDERACIÓN',
        title: `⚡ ¡MIRADAS CRUZADAS EN LA CONCENTRACIÓN! La federación exige firmeza a ${managerName}`,
        desc: `Con el respaldo federativo en ${boardConfidenceScore}%, los dirigentes siguen de cerca cada decisión de ${managerName} en la ${compName}.`,
        dialogues: [
          { speaker: `Comité Técnico`, role: 'Concentración', quote: `«En un torneo tan corto no hay margen para distracciones. Todo el foco debe estar en el próximo partido.»` }
        ],
        team,
        priority: 3
      }, false);
    } else if (boardConfidenceScore >= 82 || boardMomentum >= 2) {
      pushItem({
        id: `wc-board-backing-${week}`,
        section: 'VESTUARIO',
        type: 'promotion',
        tag: '🏛️ RESPALDO FEDERATIVO',
        title: `🏛️ ¡CONFIANZA PLENA EN EL BÚNKER! La federación blinda el plan de ${managerName}`,
        desc: `Clima ideal en la expedición de ${teamName}: los dirigentes destacan la unidad del grupo y respaldan sin fisuras al seleccionador (${boardConfidenceScore}%).`,
        dialogues: [
          { speaker: `Presidente de la Federación`, role: 'Desde la concentración', quote: `«El país y esta federación confían plenamente en ${managerName} para llegar lo más lejos posible.»` }
        ],
        team,
        priority: 4
      }, false);
    }
  }

  // ------------------------------------------------------------------
  // 6. PANORAMA DE LAS DEMÁS LIGAS DE EUROPA Y COPAS GLOBALES
  // (Quién destrona, goleadas/golpeadas, batacazos, derbis y crisis)
  // ------------------------------------------------------------------
  const europeanLeagueItems: CareerNewsItem[] = [];

  if (isWcMode) {
    // Panorama Mundialista exclusivo para selecciones (sin ligas domésticas ni copas de clubes UEFA)
    const wcAllTeams: any[] = Array.isArray(wcComp?.teams) ? wcComp.teams : [];
    const wcHist = Array.isArray(wcComp?.history) ? wcComp.history[0] : null;
    if (wcHist?.results && wcHist.results.length > 0 && wcAllTeams.length > 0) {
      const wcRows = wcHist.results.filter((r: any) => r && r.sh !== null && r.sh !== undefined && r.sa !== null && r.sa !== undefined);
      const topWcMatch = [...wcRows]
        .filter((r: any) => r.hId !== team?.id && r.aId !== team?.id)
        .sort((a: any, b: any) => Math.abs(b.sh - b.sa) - Math.abs(a.sh - a.sa))[0];
      if (topWcMatch) {
        const hw = topWcMatch.sh >= topWcMatch.sa;
        const wT = wcAllTeams.find((t: any) => t.id === (hw ? topWcMatch.hId : topWcMatch.aId));
        const lT = wcAllTeams.find((t: any) => t.id === (hw ? topWcMatch.aId : topWcMatch.hId));
        const gf = hw ? topWcMatch.sh : topWcMatch.sa;
        const ga = hw ? topWcMatch.sa : topWcMatch.sh;
        const margin = gf - ga;
        if (wT && lT) {
          europeanLeagueItems.push({
            id: `wc-global-match-${wcComp?.matchday || 1}-${wT.id}`,
            section: 'EUROPA',
            type: margin >= 3 ? 'bigLoss' : 'cupRound',
            tag: '🌍 COPA DEL MUNDO · GLOBAL',
            leagueName: 'Copa del Mundo',
            title: margin >= 3
              ? `💣 ¡EXHIBICIÓN MUNDIALISTA! ${wT.name} golea ${gf}-${ga} a ${lT.name}`
              : `🌍 ¡PULSO EN EL MUNDIAL! ${wT.name} supera ${gf}-${ga} a ${lT.name}`,
            desc: `Impacto en la Copa del Mundo (${wcHist.day || wcPhaseTxt}). ${wT.name} lanza un aviso serio al resto de selecciones favoritas.`,
            dialogues: [
              {
                speaker: `DT de ${wT.name}`,
                role: 'Zona mixta FIFA',
                quote: margin >= 3
                  ? `«En un Mundial hay que golpear cuando se abre el partido. Hoy fuimos letales.»`
                  : `«Triunfo trabajado ante un rival durísimo. Seguimos firmes en la pelea.»`
              }
            ],
            team: wT,
            priority: 3
          });
        }
      }
    }

    if (Array.isArray(wcComp?.groups) && wcAllTeams.length > 0) {
      const otherGroups = wcComp.groups.filter((g: any) => g.name !== wcUserGroup?.name).slice(0, 3);
      otherGroups.forEach((g: any, gIdx: number) => {
        const gTeams = sortStandings(
          wcAllTeams.filter((t: any) => Array.isArray(g.teamIds) && g.teamIds.includes(t.id))
        );
        const leader = gTeams[0];
        const runner = gTeams[1];
        if (!leader) return;
        const gPlayed = gTeams.some((t: any) => (t.p || 0) > 0);
        europeanLeagueItems.push({
          id: `wc-group-pulse-${gIdx}-${wcComp?.matchday || 0}`,
          section: 'EUROPA',
          type: gPlayed ? 'leadChange' : 'preview',
          tag: `🌍 ${String(g.name || `GRUPO ${gIdx + 1}`).toUpperCase()}`,
          leagueName: 'Copa del Mundo',
          title: gPlayed
            ? `👑 ${leader.name} lidera el ${g.name} (${leader.pts || 0} pts)${runner ? ` seguido de ${runner.name}` : ''}`
            : `🌍 ${g.name} al detalle: ${leader.name}${runner ? ` y ${runner.name}` : ''} parten como amenazas`,
          desc: gPlayed
            ? `El ${g.name} entra al rojo vivo en la Copa del Mundo. Solo los dos mejores avanzan a Octavos de Final.`
            : `Expectación máxima en el ${g.name} de cara al arranque de la Fase de Grupos en la Semana 5.`,
          dialogues: [
            {
              speaker: `Prensa FIFA`,
              role: `Seguimiento ${g.name}`,
              quote: gPlayed
                ? `«Cada gol y cada punto cuentan oro para asegurar el boleto a Octavos.»`
                : `«Un grupo bravo donde cualquier descuido se paga caro desde la fecha 1.»`
            }
          ],
          team: leader,
          priority: 4 + gIdx
        });
      });
    }
  } else {
    const otherLeagues = Object.entries(allComps || {})
      .map(([key, c]: [string, any]) => ({ oKey: c?.id || key, other: c }))
      .filter(({ oKey, other }) =>
        other &&
        other.type === 'league' &&
        oKey !== compId &&
        oKey !== 'C2' &&
        oKey !== 'WC' &&
        Array.isArray(other.teams) &&
        other.teams.length > 0
      );

    const euroCandidates: Array<{ score: number; compKey: string; item: CareerNewsItem }> = [];
    const leaguePriorityBonus: Record<string, number> = {
      L1: 6, // Liga Española
      L3: 5, // Liga Inglesa
      L2: 4, // Liga Italiana
      L4: 3, // Liga Alemana
      L6: 2, // Liga Francesa
      L5: 1  // Liga Holandesa
    };

    otherLeagues.forEach(({ oKey, other }) => {
      const oId = oKey;
      const oTeams: any[] = other.teams || [];
      const oSorted = sortStandings(oTeams);
      const oTotal = oSorted.length;
      const oHistory: any[] = other.history || [];
      const oMd = other.matchday || 0;
      const oLastDay = oHistory[0];
      const oName = other.name || oId || 'Europa';
      const oTeamById = (id: number) => oTeams.find(t => t && t.id === id);
      const oPrevTable = oLastDay ? buildPreviousTable(oTeams, oLastDay) : null;
      const oPrevPos = (id: number) => (oPrevTable ? oPrevTable.findIndex(t => t.id === id) + 1 : 0);
      const bonus = leaguePriorityBonus[oId] || 0;

      if (oMd > 0 && oLastDay?.results) {
        const oRows = oLastDay.results.filter((r: any) => r && r.sh !== null && r.sh !== undefined && r.sa !== null && r.sa !== undefined);

        // A. Cambio de líder (quién destrona al puntero)
        if (oPrevTable && oPrevTable[0] && oSorted[0] && oPrevTable[0].id !== oSorted[0].id) {
          const oldLeader = oTeamById(oPrevTable[0].id);
          const newLeader = oSorted[0];
          if (oldLeader && newLeader) {
            const oldRes = oRows.find((r: any) => r.hId === oldLeader.id || r.aId === oldLeader.id);
            const oldPosNow = oSorted.findIndex(t => t.id === oldLeader.id) + 1;
            const oldScoreTxt = oldRes
              ? (oldRes.hId === oldLeader.id ? `${oldRes.sh}-${oldRes.sa}` : `${oldRes.sa}-${oldRes.sh}`)
              : null;
            euroCandidates.push({
              score: 100 + bonus,
              compKey: oId,
              item: {
                id: `euro-dethrone-${oId}-${oMd}-${newLeader.id}`,
                section: 'EUROPA',
                type: 'leadChange',
                tag: `👑 DESTRONADO · ${oName.toUpperCase()}`,
                leagueName: oName,
                title: `🚨 ¡${newLeader.name.toUpperCase()} DESTRONA A ${oldLeader.name.toUpperCase()} EN ${oName.toUpperCase()}!`,
                desc: `Vuelco en la cima de ${oName} (J${oMd}). ${newLeader.name} (${newLeader.pts} pts) asalta el liderato mientras ${oldLeader.name}${oldScoreTxt ? ` (${oldScoreTxt})` : ''} cae al ${oldPosNow}º puesto.`,
                dialogues: [
                  {
                    speaker: `DT de ${newLeader.name}`,
                    role: `Nuevo líder en ${oName}`,
                    quote: `«Nos decían que el trono tenía dueño fijo. Pues hoy ${newLeader.name} manda en la tabla.»`
                  },
                  {
                    speaker: `Prensa de ${oName}`,
                    role: 'Edición europea',
                    quote: `«${oldLeader.name} perdió la corona por dormirse. La pelea por el título acaba de estallar.»`
                  }
                ],
                team: newLeader,
                priority: 2
              }
            });
          }
        }

        // B. Campeón vigente destronado en la lucha por el título
        const reigningChamp = other.championsHistory?.[0]?.champion;
        if (reigningChamp && oMd >= 3 && oSorted[0] && reigningChamp.name && reigningChamp.name !== oSorted[0].name) {
          const champIdx = oSorted.findIndex(t => t.name === reigningChamp.name);
          const champTeam = champIdx >= 0 ? oSorted[champIdx] : null;
          if (champTeam && champIdx >= 2 && (oSorted[0].pts - (champTeam.pts || 0)) >= 3) {
            euroCandidates.push({
              score: 92 + bonus,
              compKey: oId,
              item: {
                id: `euro-champ-dethroned-${oId}-${oMd}`,
                section: 'EUROPA',
                type: 'leaderFall',
                tag: `👑 CAMPEÓN EN APRIETOS · ${oName.toUpperCase()}`,
                leagueName: oName,
                title: `👑 ¡TAMBALEA EL CAMPEÓN EN ${oName.toUpperCase()}! ${oSorted[0].name} destrona a ${champTeam.name}`,
                desc: `El vigente campeón ${champTeam.name} marcha ${champIdx + 1}º (${champTeam.pts} pts), a ${oSorted[0].pts - (champTeam.pts || 0)} puntos del nuevo mandamás ${oSorted[0].name}.`,
                dialogues: [
                  {
                    speaker: `Analista de ${oName}`,
                    role: 'Mesa europea',
                    quote: `«A ${champTeam.name} le están pasando por encima. Si no reacciona ya, entrega la corona antes de tiempo.»`
                  },
                  {
                    speaker: `Vestuario de ${oSorted[0].name}`,
                    role: 'Confianza arriba',
                    quote: `«Respetamos al campeón, pero esta liga ya tiene nuevo dueño.»`
                  }
                ],
                team: oSorted[0],
                priority: 2
              }
            });
          }
        }

        // C. Goleadas / "Golpeadas" brutales (diferencia >= 3)
        const thrashings = oRows
          .map((r: any) => {
            const margin = Math.abs(r.sh - r.sa);
            if (margin < 3) return null;
            const homeWon = r.sh > r.sa;
            const winner = oTeamById(homeWon ? r.hId : r.aId);
            const loser = oTeamById(homeWon ? r.aId : r.hId);
            if (!winner || !loser) return null;
            const gf = homeWon ? r.sh : r.sa;
            const ga = homeWon ? r.sa : r.sh;
            return { winner, loser, gf, ga, margin };
          })
          .filter(Boolean)
          .sort((a: any, b: any) => b.margin - a.margin || b.gf - a.gf);

        if (thrashings.length > 0) {
          const th: any = thrashings[0];
          euroCandidates.push({
            score: 86 + th.margin * 3 + bonus,
            compKey: oId,
            item: {
              id: `euro-thrash-${oId}-${oMd}-${th.winner.id}`,
              section: 'EUROPA',
              type: 'bigLoss',
              tag: `💣 GOLEADA · ${oName.toUpperCase()}`,
              leagueName: oName,
              title: `💣 ¡PALIZA EN ${oName.toUpperCase()}! ${th.winner.name} aplasta ${th.gf}-${th.ga} a ${th.loser.name}`,
              desc: `Escándalo en la Jornada ${oMd} de ${oName}. ${th.winner.name} pasó por encima de ${th.loser.name} con un contundente ${th.gf}-${th.ga} que sacude Europa.`,
              dialogues: [
                {
                  speaker: `DT de ${th.winner.name}`,
                  role: `Tras el ${th.gf}-${th.ga}`,
                  quote: `«Cuando nos dejan espacios y el dado acompaña, somos una trituradora. Gran mensaje al continente.»`
                },
                {
                  speaker: `Afición de ${th.loser.name}`,
                  role: 'Grada furiosa',
                  quote: `«¡Nos pasaron por encima sin meter las manos! Ese ${th.gf}-${th.ga} es una vergüenza.»`
                }
              ],
              team: th.winner,
              priority: 2
            }
          });
        }

        // D. El líder cae en otra liga europea
        if (oSorted[0]) {
          const lRes = oRows.find((r: any) => r.hId === oSorted[0].id || r.aId === oSorted[0].id);
          if (lRes) {
            const isLH = lRes.hId === oSorted[0].id;
            const lgf = isLH ? lRes.sh : lRes.sa;
            const lga = isLH ? lRes.sa : lRes.sh;
            if (lgf < lga) {
              const killer = oTeamById(isLH ? lRes.aId : lRes.hId);
              const gap = oSorted[1] ? oSorted[0].pts - oSorted[1].pts : 0;
              euroCandidates.push({
                score: 82 + bonus,
                compKey: oId,
                item: {
                  id: `euro-leaderfall-${oId}-${oMd}`,
                  section: 'EUROPA',
                  type: 'leaderFall',
                  tag: `💥 CAE EL LÍDER · ${oName.toUpperCase()}`,
                  leagueName: oName,
                  title: `💥 ¡GOLPE EN ${oName.toUpperCase()}! ${killer?.name || 'Un tapado'} tumba ${lga}-${lgf} al líder ${oSorted[0].name}`,
                  desc: `Saltan chispas en ${oName} (J${oMd}). El puntero ${oSorted[0].name} tropezó${oSorted[1] ? ` y ${oSorted[1].name} ya acecha a ${gap} pt(s)` : ''}.`,
                  dialogues: [
                    {
                      speaker: `DT de ${killer?.name || 'Rival'}`,
                      role: 'Sorpresa europea',
                      quote: `«Vinimos a mirarles a los ojos y les demostramos que nadie es invencible en ${oName}.»`
                    },
                    {
                      speaker: `DT de ${oSorted[0].name}`,
                      role: 'Tono serio',
                      quote: `«Nos dieron un golpe duro, pero seguimos arriba y el vestuario sabe responder.»`
                    }
                  ],
                  team: killer || oSorted[0],
                  priority: 3
                }
              });
            }
          }
        }

        // E. Batacazo / Upset en otra liga europea
        if (oPrevTable) {
          const oTopCut = Math.max(4, Math.round(oTotal * 0.3));
          const upsetMatch = oRows.map((r: any) => {
            if (r.sh === r.sa) return null;
            const homeWon = r.sh > r.sa;
            const winner = oTeamById(homeWon ? r.hId : r.aId);
            const loser = oTeamById(homeWon ? r.aId : r.hId);
            if (!winner || !loser) return null;
            const pw = oPrevPos(winner.id);
            const pl = oPrevPos(loser.id);
            if (!(pl > 0 && pw > 0 && pl <= oTopCut && pw > oTotal - oTopCut)) return null;
            return { winner, loser, pw, pl, gf: homeWon ? r.sh : r.sa, ga: homeWon ? r.sa : r.sh };
          }).filter(Boolean)[0] as any;

          if (upsetMatch) {
            euroCandidates.push({
              score: 78 + bonus,
              compKey: oId,
              item: {
                id: `euro-upset-${oId}-${oMd}-${upsetMatch.winner.id}`,
                section: 'EUROPA',
                type: 'surprise',
                tag: `😱 BATACAZO · ${oName.toUpperCase()}`,
                leagueName: oName,
                title: `😱 ¡BOMBARDERO EN ${oName.toUpperCase()}! ${upsetMatch.winner.name} (${upsetMatch.pw}º) derriba ${upsetMatch.gf}-${upsetMatch.ga} a ${upsetMatch.loser.name}`,
                desc: `Nadie lo vio venir en ${oName}. Un equipo de zona baja sorprendió ${upsetMatch.gf}-${upsetMatch.ga} a ${upsetMatch.loser.name} (${upsetMatch.pl}º) y encendió todas las tertulias.`,
                dialogues: [
                  {
                    speaker: `Capitán de ${upsetMatch.winner.name}`,
                    role: 'Euforia en vestuario',
                    quote: `«Nos daban por muertos antes del pitido inicial... ¡pues aquí tienen la campanada de la semana!»`
                  }
                ],
                team: upsetMatch.winner,
                priority: 3
              }
            });
          }
        }

        // F. Derby jugado en otra liga europea
        for (const r of oRows) {
          const hT = oTeamById(r.hId);
          const aT = oTeamById(r.aId);
          if (!hT || !aT) continue;
          const derbyEuro = findDerby(hT.name, aT.name);
          if (derbyEuro) {
            const w = r.sh > r.sa ? hT : r.sa > r.sh ? aT : null;
            const l = r.sh > r.sa ? aT : r.sa > r.sh ? hT : null;
            const sc = `${r.sh}-${r.sa}`;
            euroCandidates.push({
              score: 84 + bonus,
              compKey: oId,
              item: {
                id: `euro-derby-${oId}-${oMd}-${hT.id}`,
                section: 'EUROPA',
                type: 'derby',
                tag: `${derbyEuro.emoji} ${derbyEuro.name.toUpperCase()} · ${oName.toUpperCase()}`,
                leagueName: oName,
                title: w
                  ? `${derbyEuro.emoji} ¡${w.name.toUpperCase()} GANA EL ${derbyEuro.name.toUpperCase()} (${sc}) EN ${oName.toUpperCase()}!`
                  : `${derbyEuro.emoji} ¡EMPATE ARDIENTE (${sc}) EN EL ${derbyEuro.name.toUpperCase()}!`,
                desc: w
                  ? `Clásico inolvidable en ${oName}: ${w.name} sometió ${sc} a ${l?.name} y se adueñó de la ciudad.`
                  : `Chispas y tensión máxima en ${oName}: ${hT.name} y ${aT.name} firmaron tablas (${sc}) en un duelo eléctrico.`,
                dialogues: [
                  {
                    speaker: `Prensa de ${oName}`,
                    role: 'Crónica del clásico',
                    quote: w
                      ? `«${w.name} celebró como si fuera una final y dejó a ${l?.name} tocado en el orgullo.»`
                      : `«Nadie regaló un centímetro. La vuelta promete ser dinamita pura.»`
                  }
                ],
                team: w || hT,
                priority: 3
              }
            });
            break;
          }
        }

        // G. Racha imparable o gigante europeo en crisis
        if (oMd >= 3) {
          const hotEuro = oSorted.find(t => t && getLeagueStreak(t.id, oHistory).type === 'W' && getLeagueStreak(t.id, oHistory).count >= 4);
          if (hotEuro) {
            const hs = getLeagueStreak(hotEuro.id, oHistory);
            euroCandidates.push({
              score: 72 + hs.count + bonus,
              compKey: oId,
              item: {
                id: `euro-hot-${oId}-${oMd}-${hotEuro.id}`,
                section: 'EUROPA',
                type: 'momentum',
                tag: `🔥 RACHA EN ${oName.toUpperCase()}`,
                leagueName: oName,
                title: `🔥 ¡APISONADORA EN ${oName.toUpperCase()}! ${hotEuro.name} suma ${hs.count} victorias seguidas`,
                desc: `${hotEuro.name} mete miedo en Europa con ${hs.count} triunfos al hilo y ${hotEuro.pts} pts acumulados en ${oName}.`,
                dialogues: [
                  {
                    speaker: `DT de ${hotEuro.name}`,
                    role: 'En racha',
                    quote: `«No miramos atrás. Mientras el dado siga respondiendo, vamos por todo.»`
                  }
                ],
                team: hotEuro,
                priority: 4
              }
            });
          }

          const fallenGiant = oSorted.find((t, idx) => t && tierOf(t) >= 3 && idx >= Math.floor(oTotal * 0.6));
          if (fallenGiant) {
            const fgPos = oSorted.findIndex(t => t.id === fallenGiant.id) + 1;
            euroCandidates.push({
              score: 74 + bonus,
              compKey: oId,
              item: {
                id: `euro-crisis-${oId}-${oMd}-${fallenGiant.id}`,
                section: 'EUROPA',
                type: 'crisis',
                tag: `💀 CRISIS EN ${oName.toUpperCase()}`,
                leagueName: oName,
                title: `💀 ¡ESCÁNDALO EN ${oName.toUpperCase()}! El gigante ${fallenGiant.name} se hunde al ${fgPos}º puesto`,
                desc: `Alarma roja en Europa: con plantilla de élite (${fallenGiant.att}/${fallenGiant.opp}/${fallenGiant.def}), ${fallenGiant.name} solo suma ${fallenGiant.pts} pts tras ${oMd} fechas.`,
                dialogues: [
                  {
                    speaker: `Directiva de ${fallenGiant.name}`,
                    role: 'Rumores de cese',
                    quote: `«Estar ${fgPos}º con este plantel es inaceptable. El banquillo está bajo lupa total.»`
                  }
                ],
                team: fallenGiant,
                priority: 4
              }
            });
          }
        }

        // H. Pulso general de la cima en esa liga si aún no tuvo otro suceso destacado
        if (oSorted[0] && oSorted[1]) {
          const gapTop = oSorted[0].pts - oSorted[1].pts;
          euroCandidates.push({
            score: 52 + bonus,
            compKey: oId,
            item: {
              id: `euro-pulse-${oId}-${oMd}`,
              section: 'EUROPA',
              type: 'leadChange',
              tag: `🌍 PULSO · ${oName.toUpperCase()}`,
              leagueName: oName,
              title: gapTop >= 4
                ? `🚀 ¡${oSorted[0].name.toUpperCase()} SE ESCAPA EN ${oName.toUpperCase()}! (${oSorted[0].pts} pts)`
                : `⚔️ ¡PELEA AL ROJO EN ${oName.toUpperCase()}! ${oSorted[0].name} y ${oSorted[1].name} en un puño`,
              desc: gapTop >= 4
                ? `Tras ${oMd} fechas de ${oName}, ${oSorted[0].name} manda con ${gapTop} puntos de ventaja sobre ${oSorted[1].name}.`
                : `Codo a codo en ${oName} (J${oMd}): ${oSorted[0].name} (${oSorted[0].pts} pts) aguanta la presión de ${oSorted[1].name} (${oSorted[1].pts} pts).`,
              dialogues: [
                {
                  speaker: `Prensa de ${oName}`,
                  role: 'Resumen continental',
                  quote: gapTop >= 4
                    ? `«Si nadie frena pronto a ${oSorted[0].name}, esta liga se rompe antes del invierno.»`
                    : `«Cada jornada en ${oName} es una batalla directa por el trono.»`
                }
              ],
              team: oSorted[0],
              priority: 4
            }
          });
        }
      } else if (oSorted[0]) {
        // Pretemporada europea (antes de J1)
        const champPrev = other.championsHistory?.[0]?.champion;
        const favorite = oSorted[0];
        euroCandidates.push({
          score: 40 + bonus,
          compKey: oId,
          item: {
            id: `euro-pre-${oId}-${season}`,
            section: 'EUROPA',
            type: 'preview',
            tag: `🌍 EUROPA · ${oName.toUpperCase()}`,
            leagueName: oName,
            title: champPrev
              ? `🌍 ¡${oName.toUpperCase()} ARRANCA CALIENTE! Todos contra ${champPrev.name}`
              : `🌍 ¡EXPECTACIÓN EN ${oName.toUpperCase()}! ${favorite.name} parte como gran amenaza`,
            desc: champPrev
              ? `${champPrev.name} defiende la corona en ${oName}, pero varios gigantes prometen destronarlo desde la Jornada 1.`
              : `Arranca una nueva batalla en ${oName}. Los focos apuntan a ${favorite.name} y al pulso por los puestos de Champions.`,
            dialogues: [
              {
                speaker: `Prensa de ${oName}`,
                role: 'Previas de Europa',
                quote: `«Esta temporada nadie regala la corona. Desde la fecha 1 habrá pólvora en cada estadio.»`
              }
            ],
            team: champPrev || favorite,
            priority: 5
          }
        });
      }
    });

    // También cubrir resultados globales de Champions League / Europa League si ya jugaron
    [
      { c: clComp, label: 'Champions League', tag: '🏆 CHAMPIONS GLOBAL', idKey: 'cl' },
      { c: uelComp, label: 'Europa League', tag: '🟠 EUROPA LEAGUE GLOBAL', idKey: 'uel' },
      { c: ueclComp, label: 'Conference League', tag: '🟢 CONFERENCE GLOBAL', idKey: 'uecl' }
    ].forEach(({ c, label, tag, idKey }) => {
      if (!c || !Array.isArray(c.teams) || c.teams.length === 0) return;
      const cHist = c.history?.[0];
      if (cHist?.results && cHist.results.length > 0) {
        const cRows = cHist.results.filter((r: any) => r && r.sh !== null && r.sh !== undefined && r.sa !== null && r.sa !== undefined);
        const topThrash = [...cRows].sort((a: any, b: any) => Math.abs(b.sh - b.sa) - Math.abs(a.sh - a.sa))[0];
        if (topThrash) {
          const hw = topThrash.sh >= topThrash.sa;
          const wT = c.teams.find((t: any) => t.id === (hw ? topThrash.hId : topThrash.aId));
          const lT = c.teams.find((t: any) => t.id === (hw ? topThrash.aId : topThrash.hId));
          const gf = hw ? topThrash.sh : topThrash.sa;
          const ga = hw ? topThrash.sa : topThrash.sh;
          const margin = gf - ga;
          if (wT && lT) {
            euroCandidates.push({
              score: margin >= 3 ? 90 : 76,
              compKey: idKey,
              item: {
                id: `euro-cup-global-${idKey}-${c.matchday || 1}-${wT.id}`,
                section: 'EUROPA',
                type: margin >= 3 ? 'bigLoss' : 'cupRound',
                tag,
                leagueName: label,
                title: margin >= 3
                  ? `💣 ¡BAÑO EN ${label.toUpperCase()}! ${wT.name} golea ${gf}-${ga} a ${lT.name}`
                  : `🌍 ¡NOCHE GRANDE DE ${label.toUpperCase()}! ${wT.name} vence ${gf}-${ga} a ${lT.name}`,
                desc: `Impacto continental en ${label} (${cHist.day || c.phase || 'Europa'}). ${wT.name} da un golpe de autoridad frente a ${lT.name}.`,
                dialogues: [
                  {
                    speaker: `DT de ${wT.name}`,
                    role: `Sala UEFA`,
                    quote: margin >= 3
                      ? `«En Europa el que perdona muere. Hoy salimos a arrasar y el marcador lo dice todo.»`
                      : `«Noches así son las que te acercan a la gloria continental.»`
                  }
                ],
                team: wT,
                priority: 2
              }
            });
          }
        }
      }
    });

    // Seleccionar lo mejor de Europa garantizando variedad de ligas (1 por competición primero)
    euroCandidates.sort((a, b) => b.score - a.score);
    const pickedEuroComps = new Set<string>();
    for (const cand of euroCandidates) {
      if (europeanLeagueItems.length >= 5) break;
      if (!pickedEuroComps.has(cand.compKey)) {
        pickedEuroComps.add(cand.compKey);
        europeanLeagueItems.push(cand.item);
      }
    }
    for (const cand of euroCandidates) {
      if (europeanLeagueItems.length >= 5) break;
      if (!europeanLeagueItems.some(i => i.id === cand.item.id)) {
        europeanLeagueItems.push(cand.item);
      }
    }
  }

  // Combinar: mantener las noticias del club/liga propia + hasta 5 noticias de las demás ligas de Europa
  const localTop = [...items].sort((a, b) => a.priority - b.priority).slice(0, 7);
  const combined = [...localTop, ...europeanLeagueItems]
    .sort((a, b) => a.priority - b.priority);

  return combined.slice(0, 12);
}
