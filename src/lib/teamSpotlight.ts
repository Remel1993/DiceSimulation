import type { CustomCrestStyle } from './customClubCrests';
import type { ClubBankEntry, ClubBankState } from './clubBank';
import { getTeamCode, normalizeTeamCodeKey } from './teamCodes';
import { getPresetStatsForTeam } from './teamStats';
import { ALL_WORLD_CUP_TEAMS } from './worldCup';
import { DERBY_PAIRS, PRESETS, PRESETS_2, PRESETS_3 } from './presets';
import { LEAGUE_IDS, sortStandings } from './leagueEngine';
import { tierOf, getTierDisplayName, classOf, CLASS_INFO } from './career';
import { getTitles, type TitleEntry } from './palmares';
import { getTeamOverrideKey, type CustomTeamOverridesMap } from './saveSlots';
import { resolveTeamHistory, type TeamHistoryInfo } from './teamHistory';

function computeLast5Form(teamId: any, history: any[]): string[] {
  if (!Array.isArray(history) || !history.length || teamId == null) return [];
  const out: string[] = [];
  for (let i = 0; i < history.length && out.length < 5; i++) {
    const dayResults = history[i]?.results;
    if (!Array.isArray(dayResults)) continue;
    const matches = dayResults.filter((r: any) => r && (r.hId === teamId || r.aId === teamId));
    for (let j = matches.length - 1; j >= 0 && out.length < 5; j--) {
      const res = matches[j];
      if (res.sh == null || res.sa == null) continue;
      const isHome = res.hId === teamId;
      const gf = isHome ? res.sh : res.sa;
      const ga = isHome ? res.sa : res.sh;
      let r = gf > ga ? 'W' : gf === ga ? 'D' : 'L';
      if (gf === ga && res.penH != null && res.penA != null) {
        const pf = isHome ? res.penH : res.penA;
        const pa = isHome ? res.penA : res.penH;
        if (pf !== pa) r = pf > pa ? 'W' : 'L';
      }
      out.push(r);
    }
  }
  return out.reverse();
}

export interface TeamSpotlightTarget {
  name: string;
  color1?: string;
  color2?: string;
  isFlag?: boolean;
  logoUrl?: string | null;
  crestStyle?: CustomCrestStyle | null;
}

type Listener = (target: TeamSpotlightTarget | null) => void;

let currentTarget: TeamSpotlightTarget | null = null;
const listeners = new Set<Listener>();

export function openTeamSpotlight(target: TeamSpotlightTarget | null) {
  currentTarget = target && target.name?.trim() ? target : null;
  listeners.forEach((cb) => cb(currentTarget));
}

export function closeTeamSpotlight() {
  if (!currentTarget) return;
  currentTarget = null;
  listeners.forEach((cb) => cb(null));
}

export function subscribeTeamSpotlight(cb: Listener): () => void {
  listeners.add(cb);
  cb(currentTarget);
  return () => {
    listeners.delete(cb);
  };
}

const COMP_DISPLAY_NAMES: Record<string, { name: string; country: string }> = {
  L1: { name: 'LaLiga', country: 'España' },
  L2: { name: 'Serie A', country: 'Italia' },
  L3: { name: 'Premier League', country: 'Inglaterra' },
  L4: { name: 'Bundesliga', country: 'Alemania' },
  L5: { name: 'Eredivisie', country: 'Países Bajos' },
  L6: { name: 'Ligue 1', country: 'Francia' },
  L7: { name: 'Miscelánea A', country: 'Resto de Europa A' },
  L8: { name: 'Miscelánea B', country: 'Resto de Europa B' },
  L9: { name: 'Miscelánea C', country: 'Europa Central / Este' },
  L10: { name: 'Miscelánea D', country: 'Europa Nórdica / Islas' },
  C1: { name: 'UEFA Champions League', country: 'Europa' },
  C2: { name: 'Copa del Mundo FIFA', country: 'Selecciones' },
  C3: { name: 'UEFA Europa League', country: 'Europa' },
  CUSTOM: { name: 'Torneo Personalizado', country: 'Competición Especial' },
  NC1: { name: 'Copa del Rey', country: 'España' },
  NC2: { name: 'Coppa Italia', country: 'Italia' },
  NC3: { name: 'FA Cup', country: 'Inglaterra' },
  NC4: { name: 'DFB-Pokal', country: 'Alemania' },
  NC5: { name: 'KNVB Beker', country: 'Países Bajos' },
  NC6: { name: 'Coupe de France', country: 'Francia' },
  NC7: { name: 'Copa Miscelánea A', country: 'Europa' },
  NC8: { name: 'Copa Miscelánea B', country: 'Europa' },
  NC9: { name: 'Copa Miscelánea C', country: 'Europa Central / Este' },
  NC10: { name: 'Copa Miscelánea D', country: 'Europa Nórdica / Islas' }
};

const REGION_LABELS: Record<string, string> = {
  EU: 'UEFA (Europa)',
  SA: 'CONMEBOL (Sudamérica)',
  NA: 'CONCACAF (Norteamérica)',
  AF: 'CAF (África)',
  AS: 'AFC (Asia)',
  OC: 'OFC (Oceanía)'
};

export interface TeamSpotlightInfo {
  name: string;
  code: string;
  color1: string;
  color2: string;
  isFlag: boolean;
  logoUrl?: string | null;
  crestStyle?: CustomCrestStyle | null;
  att: number;
  opp: number;
  def: number;
  strength: number;
  tier: number;
  tierLabel: string;
  kindLabel: string;
  competitionLabel: string;
  leagueClassLabel?: string;
  europeanCupBadge?: string | null;
  isCareerClub: boolean;
  inBankEntry?: ClubBankEntry | null;
  history: TeamHistoryInfo;
  seasonStats?: {
    position: number;
    totalTeams: number;
    p: number;
    w: number;
    d: number;
    l: number;
    gf: number;
    ga: number;
    dg: number;
    pts: number;
    form: string[];
  } | null;
  titles: TitleEntry[];
  rivalries: { rivalName: string; derbyName: string; emoji: string }[];
}

export function resolveTeamSpotlightInfo(params: {
  target: TeamSpotlightTarget;
  comps?: Record<string, any> | null;
  clubBank?: ClubBankState | null;
  teamOverrides?: CustomTeamOverridesMap | null;
  career?: any;
  titles?: TitleEntry[];
}): TeamSpotlightInfo {
  const { target, comps, clubBank, teamOverrides, career } = params;
  const targetKey = normalizeTeamCodeKey(target.name);
  const allTitles = params.titles ?? getTitles();

  let matchedTeam: any = null;
  let matchedCompId: string | null = null;
  let matchedDiv: 1 | 2 | 3 = 1;
  let matchedStandings: any[] = [];
  let matchedHistory: any[] = [];

  // 1. Buscar en ligas activas (L1 - L8)
  if (comps) {
    for (const id of LEAGUE_IDS) {
      const comp = comps[id];
      if (!comp) continue;
      for (const div of [1, 2, 3] as const) {
        const list = div === 3 ? comp.teams3 : div === 2 ? comp.teams2 : comp.teams;
        if (!Array.isArray(list)) continue;
        const found = list.find((t: any) => normalizeTeamCodeKey(t?.name || '') === targetKey);
        if (found) {
          matchedTeam = found;
          matchedCompId = id;
          matchedDiv = div;
          matchedStandings = sortStandings(list);
          matchedHistory = (div === 3 ? comp.history3 : div === 2 ? comp.history2 : comp.history) || [];
          break;
        }
      }
      if (matchedTeam) break;
    }

    // 2. Si no está en ligas, buscar en C2 (Mundial), C1/C3/C4, CUSTOM o Copas Nacionales (NC1-NC10)
    if (!matchedTeam) {
      for (const cupId of ['C2', 'C1', 'C3', 'C4', 'CUSTOM', 'NC1', 'NC2', 'NC3', 'NC4', 'NC5', 'NC6', 'NC7', 'NC8', 'NC9', 'NC10']) {
        const comp = comps[cupId];
        if (!comp || !Array.isArray(comp.teams)) continue;
        const found = comp.teams.find((t: any) => normalizeTeamCodeKey(t?.name || '') === targetKey);
        if (found) {
          matchedTeam = found;
          matchedCompId = cupId;
          matchedDiv = 1;
          matchedStandings = sortStandings(comp.teams);
          matchedHistory = comp.history || [];
          break;
        }
      }
    }
  }

  // Verificar participación continental activa (UCL / UEL / UECL) si está en liga
  let europeanCupBadge: string | null = null;
  if (comps) {
    const inCl = Array.isArray(comps['C1']?.teams) &&
      comps['C1'].teams.some((t: any) => normalizeTeamCodeKey(t?.name || '') === targetKey);
    const inUel = Array.isArray(comps['C3']?.teams) &&
      comps['C3'].teams.some((t: any) => normalizeTeamCodeKey(t?.name || '') === targetKey);
    const inUecl = Array.isArray(comps['C4']?.teams) &&
      comps['C4'].teams.some((t: any) => normalizeTeamCodeKey(t?.name || '') === targetKey);
    if (inCl) europeanCupBadge = 'Champions League (Temp. Actual)';
    else if (inUel) europeanCupBadge = 'Europa League (Temp. Actual)';
    else if (inUecl) europeanCupBadge = 'Conference League (Temp. Actual)';
  }

  // 3. Buscar en Banco de Equipos
  const bankMatch = (clubBank?.clubs || []).find(
    (c) => normalizeTeamCodeKey(c.name) === targetKey
  ) || null;

  // 4. Buscar en Selecciones Mundialistas y Presets de clubes
  const wcMatch = ALL_WORLD_CUP_TEAMS.find(
    (t) => normalizeTeamCodeKey(t.name) === targetKey
  ) || null;

  let presetMatch: any = getPresetStatsForTeam(target.name);
  let presetCompMeta: { compId: string; div: 1 | 2 | 3 } | null = null;
  const codeToCompId: Record<string, string> = {
    ES: 'L1', IT: 'L2', EN: 'L3', DE: 'L4', NL: 'L5', FR: 'L6', MI: 'L7', MB: 'L8', MC: 'L9', MD: 'L10'
  };
  for (const [code, list] of Object.entries(PRESETS)) {
    if (code === 'WC' || !Array.isArray(list)) continue;
    const found = list.find((t: any) => normalizeTeamCodeKey(t.name) === targetKey);
    if (found) {
      presetMatch = found;
      presetCompMeta = { compId: codeToCompId[code] || 'L7', div: 1 };
      break;
    }
  }
  if (!presetCompMeta) {
    for (const [code, list] of Object.entries(PRESETS_2)) {
      if (!Array.isArray(list)) continue;
      const found = list.find((t: any) => normalizeTeamCodeKey(t.name) === targetKey);
      if (found) {
        presetMatch = found;
        presetCompMeta = { compId: codeToCompId[code] || 'L7', div: 2 };
        break;
      }
    }
  }
  if (!presetCompMeta) {
    for (const [code, list] of Object.entries(PRESETS_3)) {
      if (!Array.isArray(list)) continue;
      const found = list.find((t: any) => normalizeTeamCodeKey(t.name) === targetKey);
      if (found) {
        presetMatch = found;
        presetCompMeta = { compId: codeToCompId[code] || 'L7', div: 3 };
        break;
      }
    }
  }

  // Aplicar overrides globales si existen
  const overrideCompId = matchedCompId || (wcMatch || target.isFlag ? 'C2' : presetCompMeta?.compId || '');
  const overrideDiv = matchedCompId ? matchedDiv : (presetCompMeta?.div || 1);
  const overrideKey = overrideCompId ? getTeamOverrideKey(overrideCompId, overrideDiv, target.name) : '';
  const override = overrideKey && teamOverrides ? teamOverrides[overrideKey] : undefined;

  const isFlag = Boolean(
    target.isFlag || matchedTeam?.isFlag || wcMatch || matchedCompId === 'C2'
  );

  const att = override?.att ?? matchedTeam?.att ?? bankMatch?.att ?? wcMatch?.att ?? presetMatch?.att ?? 3;
  const opp = override?.opp ?? matchedTeam?.opp ?? bankMatch?.opp ?? wcMatch?.opp ?? presetMatch?.opp ?? 3;
  const def = override?.def ?? matchedTeam?.def ?? bankMatch?.def ?? wcMatch?.def ?? presetMatch?.def ?? 2;
  const color1 = override?.color1 || matchedTeam?.color1 || bankMatch?.color1 || wcMatch?.color1 || presetMatch?.color1 || target.color1 || '#059669';
  const color2 = override?.color2 || matchedTeam?.color2 || bankMatch?.color2 || wcMatch?.color2 || presetMatch?.color2 || target.color2 || '#ffffff';

  const strength = att + opp + def;
  const tier = tierOf({ att, opp, def });
  const tierLabel = isFlag
    ? `Nivel Internacional · Fza ${strength}`
    : `Tier ${tier} · ${getTierDisplayName(tier, matchedDiv)}`;

  const isCareerClub = Boolean(
    career?.active &&
    matchedTeam &&
    (career.teamId === matchedTeam.id || normalizeTeamCodeKey(career.teamName || '') === targetKey)
  );

  let competitionLabel = 'Club / Equipo';
  let leagueClassLabel: string | undefined;

  if (matchedCompId && COMP_DISPLAY_NAMES[matchedCompId]) {
    const meta = COMP_DISPLAY_NAMES[matchedCompId];
    if (LEAGUE_IDS.includes(matchedCompId)) {
      competitionLabel = `${meta.name} · ${matchedDiv}ª División`;
      const cls = classOf(matchedCompId);
      leagueClassLabel = `Liga Clase ${cls} (${CLASS_INFO[cls]?.label || 'Liga'})`;
    } else if (matchedCompId === 'C2') {
      const reg = matchedTeam?.region || wcMatch?.region;
      competitionLabel = reg ? `Selección · ${REGION_LABELS[reg] || reg}` : 'Copa del Mundo FIFA';
    } else if (matchedCompId === 'CUSTOM') {
      const customName = comps?.CUSTOM?.name?.trim();
      competitionLabel = customName || meta.name;
    } else {
      competitionLabel = meta.name;
    }
  } else if (bankMatch) {
    const destMap: Record<string, string> = {
      ES: 'LaLiga (España)',
      IT: 'Serie A (Italia)',
      EN: 'Premier (Inglaterra)',
      NL: 'Eredivisie (Países Bajos)',
      DE: 'Bundesliga (Alemania)',
      FR: 'Ligue 1 (Francia)',
      MI: 'Miscelánea A',
      MB: 'Miscelánea B',
      ANY: 'Misceláneas A/B'
    };
    const dest = destMap[bankMatch.targetLeague] || 'Misceláneas A/B';
    competitionLabel = `Banco de Equipos · ${dest}${bankMatch.country ? ` (${bankMatch.country})` : ''}`;
    leagueClassLabel = bankMatch.enabled ? 'Listo para rotar' : 'Rotación en pausa';
  } else if (wcMatch || isFlag) {
    const reg = wcMatch?.region;
    competitionLabel = reg ? `Selección · ${REGION_LABELS[reg] || reg}` : 'Selección Nacional FIFA';
  } else if (presetCompMeta && COMP_DISPLAY_NAMES[presetCompMeta.compId]) {
    const meta = COMP_DISPLAY_NAMES[presetCompMeta.compId];
    competitionLabel = `${meta.name} · ${presetCompMeta.div}ª División`;
  }

  const resolvedName = matchedTeam?.name || bankMatch?.name || wcMatch?.name || target.name;
  const history = resolveTeamHistory({
    name: resolvedName,
    isFlag,
    region: matchedTeam?.region || wcMatch?.region,
    presetCompMeta,
    bankMatch,
    matchedCompId,
    matchedDiv,
    strength
  });

  let seasonStats: TeamSpotlightInfo['seasonStats'] = null;
  if (matchedTeam && matchedStandings.length > 0) {
    const posIdx = matchedStandings.findIndex((t: any) => t.id === matchedTeam.id || normalizeTeamCodeKey(t.name) === targetKey);
    const gf = Number(matchedTeam.gf || 0);
    const ga = Number(matchedTeam.ga || 0);
    seasonStats = {
      position: posIdx >= 0 ? posIdx + 1 : 0,
      totalTeams: matchedStandings.length,
      p: Number(matchedTeam.p || 0),
      w: Number(matchedTeam.w || 0),
      d: Number(matchedTeam.d || 0),
      l: Number(matchedTeam.l || 0),
      gf,
      ga,
      dg: gf - ga,
      pts: Number(matchedTeam.pts || 0),
      form: computeLast5Form(matchedTeam.id, matchedHistory)
    };
  }

  const titles = (allTitles || [])
    .filter((entry) => normalizeTeamCodeKey(entry?.winner?.name || '') === targetKey)
    .sort((a, b) => (b.season || 0) - (a.season || 0));

  const seenRivals = new Set<string>();
  const rivalries = DERBY_PAIRS
    .filter((d) =>
      normalizeTeamCodeKey(d.teams[0]) === targetKey ||
      normalizeTeamCodeKey(d.teams[1]) === targetKey
    )
    .map((d) => ({
      rivalName: normalizeTeamCodeKey(d.teams[0]) === targetKey ? d.teams[1] : d.teams[0],
      derbyName: d.name,
      emoji: d.emoji
    }))
    .filter((r) => {
      const k = normalizeTeamCodeKey(r.rivalName);
      if (seenRivals.has(k)) return false;
      seenRivals.add(k);
      return true;
    });

  return {
    name: resolvedName,
    code: bankMatch?.code || getTeamCode(matchedTeam || target.name),
    color1,
    color2,
    isFlag,
    logoUrl: matchedTeam?.logoUrl ?? bankMatch?.logoUrl ?? target.logoUrl ?? null,
    crestStyle: matchedTeam?.crestStyle ?? bankMatch?.crestStyle ?? target.crestStyle ?? null,
    att,
    opp,
    def,
    strength,
    tier,
    tierLabel,
    kindLabel: isFlag ? 'Selección Nacional' : bankMatch ? 'Banco de Equipos' : 'Club',
    competitionLabel,
    leagueClassLabel,
    europeanCupBadge,
    isCareerClub,
    inBankEntry: bankMatch,
    history,
    seasonStats,
    titles,
    rivalries
  };
}
