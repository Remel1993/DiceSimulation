import { clampRep } from './career';

export type ManagerTraitId =
  | 'motivator'
  | 'fitness_guru'
  | 'tactician'
  | 'cup_hunter'
  | 'board_whisperer'
  | 'iron_manager';

export interface ManagerTraitDefinition {
  id: ManagerTraitId;
  name: string;
  tagline: string;
  effectSummary: string;
  unlockLabel: string;
  accent: 'emerald' | 'sky' | 'amber' | 'violet' | 'rose' | 'cyan';
  isUnlocked: (career: any) => boolean;
}

function countCareerTrophies(career: any): number {
  const trophies = career?.trophies;
  if (Array.isArray(trophies)) return trophies.length;
  if (trophies && typeof trophies === 'object') {
    return (
      Math.max(0, Number(trophies.leagues) || 0) +
      Math.max(0, Number(trophies.champions) || 0) +
      Math.max(0, Number(trophies.uel) || 0) +
      Math.max(0, Number(trophies.nationalCups) || 0) +
      Math.max(0, Number(trophies.worldCup) || 0)
    );
  }
  return Math.max(0, Number(career?.titlesCount || career?.stats?.titles || 0));
}

function getCareerTotals(career: any) {
  const rep = typeof career?.reputation === 'number' ? career.reputation : 0;
  const stats = career?.stats || {};
  const wins = Math.max(Number(stats.wins || 0), Number(stats.w || 0));
  const seasonLogWins = Array.isArray(career?.seasonLog)
    ? career.seasonLog.filter((item: any) => item?.result === 'W' && item?.rival !== 'UEFA').length
    : 0;
  const totalWins = Math.max(wins, seasonLogWins);
  const titles = countCareerTrophies(career);
  const seasonsManaged = Math.max(
    Array.isArray(career?.seasonHistory) ? career.seasonHistory.length : 0,
    Array.isArray(career?.history) ? career.history.length : 0,
    Math.max(0, (Number(career?.season) || 1) - 1)
  );
  const promisesCompleted = Number(career?.promisesCompleted || 0);
  return { rep, totalWins, titles, seasonsManaged, promisesCompleted };
}

export const MANAGER_TRAITS_CATALOG: ManagerTraitDefinition[] = [
  {
    id: 'motivator',
    name: 'Motivador nato',
    tagline: 'Enciende el vestuario en los momentos clave.',
    effectSummary: '+3% moral extra tras cada victoria oficial.',
    unlockLabel: 'Disponible desde el inicio',
    accent: 'emerald',
    isUnlocked: () => true
  },
  {
    id: 'fitness_guru',
    name: 'Preparador físico',
    tagline: 'Optimiza la recuperación entre jornadas.',
    effectSummary: '-2% fatiga extra tras cada partido oficial.',
    unlockLabel: 'Disponible desde el inicio',
    accent: 'cyan',
    isUnlocked: () => true
  },
  {
    id: 'tactician',
    name: 'Pizarra táctica',
    tagline: 'Extrae aprendizaje real de cada triunfo.',
    effectSummary: '+1 PE adicional en cada victoria oficial.',
    unlockLabel: 'Rep. ≥ 20 o 10 victorias',
    accent: 'sky',
    isUnlocked: (career) => {
      const { rep, totalWins } = getCareerTotals(career);
      return rep >= 20 || totalWins >= 10;
    }
  },
  {
    id: 'cup_hunter',
    name: 'Cazacopas',
    tagline: 'Sus equipos crecen en torneos y eliminatorias.',
    effectSummary: '+0.4 Rep y +4% moral extra al ganar en Copa, UCL, UEL o Mundial.',
    unlockLabel: 'Rep. ≥ 30 o 1 título',
    accent: 'amber',
    isUnlocked: (career) => {
      const { rep, titles } = getCareerTotals(career);
      return rep >= 30 || titles >= 1;
    }
  },
  {
    id: 'board_whisperer',
    name: 'Diplomático del palco',
    tagline: 'Sabe gestionar expectativas con la directiva.',
    effectSummary: '+1 apoyo directiva extra al cumplir promesas y reduce la penalización al fallarlas.',
    unlockLabel: 'Rep. ≥ 35 o 2 promesas cumplidas',
    accent: 'violet',
    isUnlocked: (career) => {
      const { rep, promisesCompleted } = getCareerTotals(career);
      return rep >= 35 || promisesCompleted >= 2;
    }
  },
  {
    id: 'iron_manager',
    name: 'Mánager de hierro',
    tagline: 'Construye proyectos resistentes y consistentes.',
    effectSummary: '+1 sem. extra de inmunidad médica en dilemas/promesas y +2 PE al cumplir promesas.',
    unlockLabel: 'Rep. ≥ 45 o 2 temporadas completadas',
    accent: 'rose',
    isUnlocked: (career) => {
      const { rep, seasonsManaged } = getCareerTotals(career);
      return rep >= 45 || seasonsManaged >= 2;
    }
  }
];

export function getMaxEquippedTraits(career: any): number {
  const { rep, titles, seasonsManaged } = getCareerTotals(career);
  return rep >= 25 || seasonsManaged >= 1 || titles >= 1 ? 2 : 1;
}

export function getUnlockedTraitIds(career: any): ManagerTraitId[] {
  return MANAGER_TRAITS_CATALOG.filter((t) => t.isUnlocked(career)).map((t) => t.id);
}

export function getEquippedTraitIds(career: any): ManagerTraitId[] {
  if (!Array.isArray(career?.equippedTraits)) return [];
  const valid = new Set(MANAGER_TRAITS_CATALOG.map((t) => t.id));
  const maxSlots = getMaxEquippedTraits(career);
  const out: ManagerTraitId[] = [];
  for (const id of career.equippedTraits) {
    if (valid.has(id) && !out.includes(id)) {
      out.push(id);
      if (out.length >= maxSlots) break;
    }
  }
  return out;
}

export function hasEquippedTrait(career: any, traitId: ManagerTraitId): boolean {
  return getEquippedTraitIds(career).includes(traitId);
}

export function toggleManagerTrait(career: any, traitId: ManagerTraitId): any {
  if (!career) return career;
  const def = MANAGER_TRAITS_CATALOG.find((t) => t.id === traitId);
  if (!def || !def.isUnlocked(career)) return career;

  const current = getEquippedTraitIds(career);
  if (current.includes(traitId)) {
    return {
      ...career,
      equippedTraits: current.filter((id) => id !== traitId)
    };
  }

  const maxSlots = getMaxEquippedTraits(career);
  const next = current.length >= maxSlots
    ? [...current.slice(current.length - maxSlots + 1), traitId]
    : [...current, traitId];

  return {
    ...career,
    equippedTraits: next
  };
}

export function countOfficialSeasonMatches(seasonLog: any): number {
  if (!Array.isArray(seasonLog)) return 0;
  let count = 0;
  for (const item of seasonLog) {
    if (!item || typeof item !== 'object') continue;
    if (item.rival === 'UEFA' && !item.homeName && !item.awayName) continue;
    if (item.result === 'W' || item.result === 'D' || item.result === 'L') {
      count += 1;
    }
  }
  return count;
}

export function getOfficialSeasonMatches(seasonLog: any): any[] {
  if (!Array.isArray(seasonLog)) return [];
  return seasonLog.filter((item: any) => {
    if (!item || typeof item !== 'object') return false;
    if (item.rival === 'UEFA' && !item.homeName && !item.awayName) return false;
    return item.result === 'W' || item.result === 'D' || item.result === 'L';
  });
}

/**
 * Aplica de forma idempotente los bonos pasivos de los rasgos equipados
 * sobre los partidos oficiales recién añadidos al seasonLog.
 */
export function applyPostMatchTraitBonuses(career: any, seasonNumber?: number): any {
  if (!career?.active || career?.fired) return career;
  const equipped = getEquippedTraitIds(career);
  const official = getOfficialSeasonMatches(career.seasonLog);
  const currentCount = official.length;
  const currentSeason =
    typeof seasonNumber === 'number' && seasonNumber >= 1
      ? seasonNumber
      : (Number(career.season) || 1);

  const prevSeason = typeof career.lastTraitProcessedSeason === 'number'
    ? career.lastTraitProcessedSeason
    : currentSeason;
  const rawPrevCount = prevSeason === currentSeason && typeof career.lastTraitProcessedLogCount === 'number'
    ? career.lastTraitProcessedLogCount
    : 0;
  // Si el seasonLog se reinició (p.ej. nueva temporada o cambio de club), no omitir los partidos nuevos
  const prevCount = currentCount < rawPrevCount ? 0 : rawPrevCount;

  if (equipped.length === 0 || currentCount <= prevCount) {
    return {
      ...career,
      lastTraitProcessedSeason: currentSeason,
      lastTraitProcessedLogCount: currentCount
    };
  }

  // En seasonLog el partido más reciente se inserta al inicio (index 0)
  const newMatchesCount = Math.min(currentCount, currentCount - prevCount);
  const newMatches = official.slice(0, newMatchesCount);

  let moraleBonus = 0;
  let fatigueRelief = 0;
  let peBonus = 0;
  let repBonus = 0;
  const triggeredNames = new Set<string>();

  for (const m of newMatches) {
    const isWin = m.result === 'W';
    const isCupOrIntl = Boolean(
      m.isChampions || m.isEuropaLeague || m.isUel || m.isNationalCup || m.isNc || m.isWorldCup
    );

    if (equipped.includes('fitness_guru')) {
      fatigueRelief += 2;
      triggeredNames.add('Preparador físico');
    }
    if (isWin && equipped.includes('motivator')) {
      moraleBonus += 3;
      triggeredNames.add('Motivador nato');
    }
    if (isWin && equipped.includes('tactician')) {
      peBonus += 1;
      triggeredNames.add('Pizarra táctica');
    }
    if (isWin && isCupOrIntl && equipped.includes('cup_hunter')) {
      repBonus += 0.4;
      moraleBonus += 4;
      triggeredNames.add('Cazacopas');
    }
  }

  const nextMorale = moraleBonus > 0
    ? Math.max(0, Math.min(100, Math.round((typeof career.morale === 'number' ? career.morale : 60) + moraleBonus)))
    : career.morale;
  const nextFatigue = fatigueRelief > 0
    ? Math.max(0, Math.min(100, Math.round((typeof career.fatigue === 'number' ? career.fatigue : 0) - fatigueRelief)))
    : career.fatigue;
  const nextPe = peBonus > 0
    ? Math.max(0, (typeof career.pe === 'number' ? career.pe : 0) + peBonus)
    : career.pe;
  const nextSeasonPe = peBonus > 0
    ? (career.seasonPeEarned || 0) + peBonus
    : career.seasonPeEarned;
  const nextRep = repBonus > 0
    ? clampRep((typeof career.reputation === 'number' ? career.reputation : 10) + repBonus)
    : career.reputation;

  const bonusParts: string[] = [];
  if (moraleBonus > 0) bonusParts.push(`+${moraleBonus}% Moral`);
  if (fatigueRelief > 0) bonusParts.push(`-${fatigueRelief}% Fatiga`);
  if (peBonus > 0) bonusParts.push(`+${peBonus} PE`);
  if (repBonus > 0) bonusParts.push(`+${Number(repBonus.toFixed(1))} Rep`);

  return {
    ...career,
    morale: nextMorale,
    fatigue: nextFatigue,
    pe: nextPe,
    seasonPeEarned: nextSeasonPe,
    reputation: nextRep,
    lastTraitProcessedSeason: currentSeason,
    lastTraitProcessedLogCount: currentCount,
    lastTraitBonusNote: bonusParts.length > 0
      ? `${Array.from(triggeredNames).join(' · ')}: ${bonusParts.join(' · ')}`
      : career.lastTraitBonusNote
  };
}
