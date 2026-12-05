import { peCostFor } from './career';
import { getExtremeFatigueInjuryChance, type FatigueMatchModifiers, type FatigueStatus } from './careerFatigue';
import { type MoraleMatchModifiers, type MoraleStatus } from './careerMorale';

export interface XrayAttrDist {
  att: number;
  opp: number;
  def: number;
}

export interface XrayRecentMatch {
  matchday: number;
  rival: string;
  result: 'W' | 'D' | 'L';
  gf: number;
  ga: number;
  isHome: boolean;
}

export interface XraySplitRecord {
  played: number;
  wins: number;
  draws: number;
  losses: number;
  gf: number;
  ga: number;
  pts: number;
  ppm: number;
}

export interface XrayUpgradeNode {
  key: 'att' | 'opp' | 'def';
  label: string;
  current: number;
  cap: number;
  cost: number;
  maxed: boolean;
  canAfford: boolean;
  missingPe: number;
}

export interface CareerClubXrayReport {
  ownStrength: number;
  effectiveStrength: number;
  maxStrength: number;
  completionPct: number;
  leagueAvgStrength: number;
  leagueTopStrength: number;
  strengthRank: number | null;
  leagueSize: number;
  squadStandingLabel: string;
  squadStandingTone: 'emerald' | 'sky' | 'amber' | 'rose';
  recentMatches: XrayRecentMatch[];
  streakLabel: string;
  homeSplit: XraySplitRecord;
  awaySplit: XraySplitRecord;
  avgGf: number;
  avgGa: number;
  activeModifiers: Array<{ label: string; tone: 'emerald' | 'sky' | 'amber' | 'rose' }>;
  upgrades: XrayUpgradeNode[];
  cheapestUpgrade: XrayUpgradeNode | null;
  diagnosticTone: 'optimal' | 'warning' | 'critical';
  diagnosticHeadline: string;
  diagnosticDetail: string;
}

function buildEmptySplit(): XraySplitRecord {
  return { played: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, pts: 0, ppm: 0 };
}

function finalizeSplit(entries: any[]): XraySplitRecord {
  if (!entries.length) return buildEmptySplit();
  let wins = 0;
  let draws = 0;
  let losses = 0;
  let gf = 0;
  let ga = 0;
  for (const e of entries) {
    if (e?.result === 'W') wins++;
    else if (e?.result === 'D') draws++;
    else if (e?.result === 'L') losses++;
    gf += Number(e?.gf || 0);
    ga += Number(e?.ga || 0);
  }
  const played = wins + draws + losses;
  const pts = wins * 3 + draws;
  return {
    played,
    wins,
    draws,
    losses,
    gf,
    ga,
    pts,
    ppm: played > 0 ? Math.round((pts / played) * 100) / 100 : 0
  };
}

export function buildCareerClubXray(params: {
  teamId?: string | number | null;
  base: XrayAttrDist;
  effective: XrayAttrDist;
  pe: number;
  standings?: any[];
  seasonLog?: any[];
  moraleStatus: MoraleStatus;
  moraleMods: MoraleMatchModifiers;
  fatigueStatus: FatigueStatus;
  fatigueMods: FatigueMatchModifiers;
  boardConfidenceScore: number;
  activeInjury?: { label?: string; penalty?: number; fromExtremeFatigue?: boolean } | null;
  medicalImmunityWeeks?: number;
}): CareerClubXrayReport {
  const baseAtt = Math.max(1, params.base?.att || 1);
  const baseOpp = Math.max(1, params.base?.opp || 1);
  const baseDef = Math.max(1, params.base?.def || 1);
  const ownStrength = baseAtt + baseOpp + baseDef;
  const effectiveStrength =
    Math.max(1, params.effective?.att || 1) +
    Math.max(1, params.effective?.opp || 1) +
    Math.max(1, params.effective?.def || 1);

  const maxStrength = 14; // 5 + 5 + 4
  const completionPct = Math.min(100, Math.round((ownStrength / maxStrength) * 100));

  const validStandings = Array.isArray(params.standings) ? params.standings.filter(Boolean) : [];
  const strengths = validStandings
    .map((t: any) => ({
      id: t?.id,
      strength: (Number(t?.att || 1) + Number(t?.opp || 1) + Number(t?.def || 1))
    }))
    .sort((a, b) => b.strength - a.strength);

  const leagueSize = strengths.length;
  const leagueAvgStrength = leagueSize > 0
    ? Math.round((strengths.reduce((acc, s) => acc + s.strength, 0) / leagueSize) * 10) / 10
    : ownStrength;
  const leagueTopStrength = leagueSize > 0 ? strengths[0].strength : ownStrength;
  const rankIdx = params.teamId != null ? strengths.findIndex(s => s.id === params.teamId) : -1;
  const strengthRank = rankIdx >= 0 ? rankIdx + 1 : null;

  const strengthDiff = ownStrength - leagueAvgStrength;
  let squadStandingLabel = 'En la media de la categoría';
  let squadStandingTone: 'emerald' | 'sky' | 'amber' | 'rose' = 'sky';
  if (ownStrength >= 14) {
    squadStandingLabel = 'Potencia al tope (5/5/4)';
    squadStandingTone = 'emerald';
  } else if (strengthDiff >= 1.5) {
    squadStandingLabel = 'Plantilla superior a la división';
    squadStandingTone = 'emerald';
  } else if (strengthDiff >= -0.4) {
    squadStandingLabel = 'Plantilla competitiva en la media';
    squadStandingTone = 'sky';
  } else if (strengthDiff >= -1.8) {
    squadStandingLabel = 'Plantilla modesta (por debajo de la media)';
    squadStandingTone = 'amber';
  } else {
    squadStandingLabel = 'Inferior a la media · Toca remar';
    squadStandingTone = 'rose';
  }

  const rawLog = Array.isArray(params.seasonLog) ? params.seasonLog : [];
  const recentMatches: XrayRecentMatch[] = rawLog
    .slice(0, 6)
    .reverse()
    .map((entry: any) => ({
      matchday: Number(entry?.matchday || 0),
      rival: String(entry?.rival || entry?.rivalName || 'Rival'),
      result: entry?.result === 'W' || entry?.result === 'D' ? entry.result : 'L',
      gf: Number(entry?.gf || 0),
      ga: Number(entry?.ga || 0),
      isHome: entry?.isHome !== false
    }));

  let streakLabel = 'Sin partidos aún';
  if (rawLog.length > 0) {
    const head = rawLog[0]?.result;
    let count = 0;
    while (count < rawLog.length && rawLog[count]?.result === head) count++;
    if (head === 'W') streakLabel = `${count} victoria${count > 1 ? 's' : ''} seguida${count > 1 ? 's' : ''}`;
    else if (head === 'D') streakLabel = `${count} empate${count > 1 ? 's' : ''} seguido${count > 1 ? 's' : ''}`;
    else streakLabel = `${count} derrota${count > 1 ? 's' : ''} seguida${count > 1 ? 's' : ''}`;
  }

  const homeSplit = finalizeSplit(rawLog.filter((e: any) => e?.isHome !== false));
  const awaySplit = finalizeSplit(rawLog.filter((e: any) => e?.isHome === false));
  const totalPlayed = homeSplit.played + awaySplit.played;
  const avgGf = totalPlayed > 0 ? Math.round(((homeSplit.gf + awaySplit.gf) / totalPlayed) * 100) / 100 : 0;
  const avgGa = totalPlayed > 0 ? Math.round(((homeSplit.ga + awaySplit.ga) / totalPlayed) * 100) / 100 : 0;

  const activeModifiers: Array<{ label: string; tone: 'emerald' | 'sky' | 'amber' | 'rose' }> = [];
  if (params.activeInjury?.label) {
    activeModifiers.push({
      label: `${params.activeInjury.fromExtremeFatigue ? 'Lesión fatiga' : 'Baja médica'}: -${params.activeInjury.penalty || 1} ${params.activeInjury.label}`,
      tone: 'rose'
    });
  }
  if (params.moraleMods.crisisDefPenalty > 0) {
    activeModifiers.push({ label: 'Crisis de moral: -1 DEF', tone: 'rose' });
  }
  if (params.moraleMods.crisisDirectMatchOppPenalty > 0) {
    activeModifiers.push({ label: 'Presión de crisis: -1 OPP en clásicos', tone: 'amber' });
  }
  if (params.fatigueMods.fatiguePenaltyAmount > 0 && params.fatigueMods.fatiguePenaltyAttr) {
    activeModifiers.push({
      label: `Fatiga crítica (${params.fatigueStatus.score}%): -${params.fatigueMods.fatiguePenaltyAmount} ${params.fatigueMods.fatiguePenaltyAttr.toUpperCase()}`,
      tone: 'rose'
    });
  }
  if (params.fatigueMods.rotationApplied && params.fatigueMods.rotationPenaltyAttr) {
    activeModifiers.push({
      label: `Rotación fija: -${params.fatigueMods.rotationPenaltyAmount} ${params.fatigueMods.rotationPenaltyAttr.toUpperCase()} (-22% fatiga)`,
      tone: 'sky'
    });
  }
  if (params.moraleMods.rerollAvailable) {
    activeModifiers.push({ label: 'Último Aliento listo (1 reintento)', tone: 'emerald' });
  } else if (params.moraleMods.blockedByFatigue) {
    activeModifiers.push({ label: 'Último Aliento bloqueado (fatiga >=66%)', tone: 'amber' });
  }
  if ((params.medicalImmunityWeeks || 0) > 0) {
    activeModifiers.push({
      label: `Inmunidad médica (${params.medicalImmunityWeeks} sem.)`,
      tone: 'emerald'
    });
  }
  if (activeModifiers.length === 0) {
    activeModifiers.push({ label: 'Once limpio sin penalizaciones ni cargas', tone: 'emerald' });
  }

  const currentPe = Math.max(0, Math.floor(params.pe || 0));
  const upgrades: XrayUpgradeNode[] = ([
    { key: 'att', label: 'Ataque (ATT)', current: baseAtt, cap: 5 },
    { key: 'opp', label: 'Ocasiones (OPP)', current: baseOpp, cap: 5 },
    { key: 'def', label: 'Defensa (DEF)', current: baseDef, cap: 4 }
  ] as const).map(item => {
    const maxed = item.current >= item.cap;
    const cost = maxed ? 0 : peCostFor(item.current);
    return {
      key: item.key,
      label: item.label,
      current: item.current,
      cap: item.cap,
      cost,
      maxed,
      canAfford: !maxed && currentPe >= cost,
      missingPe: maxed ? 0 : Math.max(0, cost - currentPe)
    };
  });

  const pendingUpgrades = upgrades.filter(u => !u.maxed).sort((a, b) => a.cost - b.cost);
  const cheapestUpgrade = pendingUpgrades[0] || null;

  const injuryRisk = getExtremeFatigueInjuryChance(params.fatigueStatus.score);
  let diagnosticTone: 'optimal' | 'warning' | 'critical' = 'optimal';
  let diagnosticHeadline = 'Club equilibrado y listo para competir';
  let diagnosticDetail = 'Sin alertas médicas ni desgaste grave. Mantén el ritmo de resultados y aprovecha tus PE.';

  if (params.boardConfidenceScore < 50 || params.moraleStatus.isCrisis) {
    diagnosticTone = 'critical';
    diagnosticHeadline = params.boardConfidenceScore < 50
      ? 'Directiva impaciente · Riesgo deportivo'
      : 'Vestuario en crisis · Urge reaccionar';
    diagnosticDetail = params.fatigueStatus.score >= 85
      ? 'Sumas tensión interna y desgaste físico crítico: da descanso o rota y usa una charla protectora/motivacional.'
      : 'Prioriza puntuar en el próximo partido y utiliza una charla de vestuario para estabilizar el grupo.';
  } else if (injuryRisk > 0 && !params.fatigueMods.rotationActive) {
    diagnosticTone = 'critical';
    diagnosticHeadline = `Alerta roja física (${params.fatigueStatus.score}% fatiga)`;
    diagnosticDetail = `Jugar sin rotar ni descansar conlleva ${Math.round(injuryRisk * 100)}% de riesgo de lesión muscular, -1 DEF y -3% moral.`;
  } else if (params.fatigueStatus.score >= 66) {
    diagnosticTone = 'warning';
    diagnosticHeadline = 'Plantel cargado · Conviene gestionar minutos';
    diagnosticDetail = params.fatigueMods.rotationActive
      ? 'La rotación fija ya está amortiguando el desgaste; un descanso semanal dejaría al equipo fresco.'
      : 'La fatiga supera el 65% y bloquea Último Aliento. Activa Rotación o usa Descanso antes de jornadas seguidas.';
  } else if (cheapestUpgrade?.canAfford) {
    diagnosticTone = 'optimal';
    diagnosticHeadline = `Mejora lista: ${cheapestUpgrade.label}`;
    diagnosticDetail = `Tienes ${currentPe} PE disponibles y puedes subir ${cheapestUpgrade.label} de ${cheapestUpgrade.current} a ${cheapestUpgrade.current + 1} por ${cheapestUpgrade.cost} PE.`;
  }

  return {
    ownStrength,
    effectiveStrength,
    maxStrength,
    completionPct,
    leagueAvgStrength,
    leagueTopStrength,
    strengthRank,
    leagueSize,
    squadStandingLabel,
    squadStandingTone,
    recentMatches,
    streakLabel,
    homeSplit,
    awaySplit,
    avgGf,
    avgGa,
    activeModifiers,
    upgrades,
    cheapestUpgrade,
    diagnosticTone,
    diagnosticHeadline,
    diagnosticDetail
  };
}
