// src/lib/worldCup.ts
// Catálogo integral de selecciones nacionales y generador dinámico para la Copa del Mundo (offline-ready)

import { getTeamCode } from './teamCodes';
import { generateLeagueSchedule, sortStandings } from './leagueEngine';
import { WORLD_CUP_MATCH_WEEKS, getSemanaCalendario } from './seasonCalendar';

export interface NationalTeam {
  name: string;
  code?: string;
  att: number;
  opp: number;
  def: number;
  color1: string;
  color2: string;
  isFlag: boolean;
  region: 'EU' | 'SA' | 'NA' | 'AF' | 'AS' | 'OC';
  wcPot?: 1 | 2 | 3 | 4; // Bombo clasificatorio WC: 1: Élite mundial, 2: Potencia continental, 3: Aspirante, 4: Revelación
  tier?: 1 | 2 | 3 | 4;  // Jerarquía unificada con career.ts (tierOf): 4: Élite, 3: Fuerte, 2: Media, 1: Modesta
}

export const computeCareerTierFromStats = (t: { att?: number; opp?: number; def?: number }): 1 | 2 | 3 | 4 => {
  const total = (t?.att || 0) + (t?.opp || 0) + (t?.def || 0);
  if (total >= 14) return 4;
  if (total >= 13) return 3;
  if (total >= 11) return 2;
  return 1;
};

// Catálogo ampliado de más de 60 selecciones internacionales con estadísticas equilibradas y banderas
const RAW_WORLD_CUP_TEAMS: NationalTeam[] = [
  // ==========================================
  // UEFA (EUROPA) - 24 selecciones
  // ==========================================
  { name: 'Francia', att: 5, opp: 5, def: 4, color1: '#002395', color2: '#ffffff', isFlag: true, region: 'EU', wcPot: 1 },
  { name: 'España', att: 5, opp: 5, def: 4, color1: '#aa151b', color2: '#f1bf00', isFlag: true, region: 'EU', wcPot: 1 },
  { name: 'Inglaterra', att: 5, opp: 5, def: 4, color1: '#ffffff', color2: '#ce1124', isFlag: true, region: 'EU', wcPot: 1 },
  { name: 'Alemania', att: 4, opp: 4, def: 4, color1: '#000000', color2: '#ffce00', isFlag: true, region: 'EU', wcPot: 1 },
  { name: 'Portugal', att: 4, opp: 5, def: 4, color1: '#046a38', color2: '#da291c', isFlag: true, region: 'EU', wcPot: 1 },
  { name: 'Países Bajos', att: 4, opp: 4, def: 4, color1: '#f36c21', color2: '#ffffff', isFlag: true, region: 'EU', wcPot: 1 },
  { name: 'Italia', att: 3, opp: 4, def: 3, color1: '#008c45', color2: '#ffffff', isFlag: true, region: 'EU', wcPot: 1 },
  
  // Nivel 2 y 3 (Variabilidad alta en clasificaciones y playoffs europeos)
  { name: 'Croacia', att: 3, opp: 4, def: 4, color1: '#ff0000', color2: '#ffffff', isFlag: true, region: 'EU', wcPot: 2 },
  { name: 'Bélgica', att: 4, opp: 4, def: 4, color1: '#e30613', color2: '#000000', isFlag: true, region: 'EU', wcPot: 2 },
  { name: 'Dinamarca', att: 3, opp: 4, def: 3, color1: '#c60c30', color2: '#ffffff', isFlag: true, region: 'EU', wcPot: 2 },
  { name: 'Suiza', att: 3, opp: 4, def: 4, color1: '#d52b1e', color2: '#ffffff', isFlag: true, region: 'EU', wcPot: 2 },
  { name: 'Austria', att: 3, opp: 4, def: 3, color1: '#ed2939', color2: '#ffffff', isFlag: true, region: 'EU', wcPot: 2 },
  { name: 'Turquía', att: 3, opp: 4, def: 3, color1: '#e30a17', color2: '#ffffff', isFlag: true, region: 'EU', wcPot: 2 },
  
  { name: 'Noruega', att: 4, opp: 4, def: 3, color1: '#ba0c2f', color2: '#00205b', isFlag: true, region: 'EU', wcPot: 3 },
  { name: 'Suecia', att: 3, opp: 3, def: 3, color1: '#006aa7', color2: '#fecc00', isFlag: true, region: 'EU', wcPot: 3 },
  { name: 'Polonia', att: 3, opp: 3, def: 3, color1: '#ffffff', color2: '#dc143c', isFlag: true, region: 'EU', wcPot: 3 },
  { name: 'Serbia', att: 3, opp: 3, def: 3, color1: '#c6363c', color2: '#0c4076', isFlag: true, region: 'EU', wcPot: 3 },
  { name: 'Escocia', att: 2, opp: 3, def: 4, color1: '#003366', color2: '#ffffff', isFlag: true, region: 'EU', wcPot: 3 },
  { name: 'Ucrania', att: 3, opp: 3, def: 3, color1: '#0057b7', color2: '#ffd700', isFlag: true, region: 'EU', wcPot: 3 },
  { name: 'República Checa', att: 2, opp: 3, def: 3, color1: '#d7141a', color2: '#11457e', isFlag: true, region: 'EU', wcPot: 3 },
  { name: 'Hungría', att: 2, opp: 3, def: 3, color1: '#ce2939', color2: '#477050', isFlag: true, region: 'EU', wcPot: 3 },
  { name: 'Grecia', att: 2, opp: 2, def: 4, color1: '#0d5eaf', color2: '#ffffff', isFlag: true, region: 'EU', wcPot: 3 },
  { name: 'Rumania', att: 2, opp: 3, def: 3, color1: '#002b7f', color2: '#fcd116', isFlag: true, region: 'EU', wcPot: 3 },
  { name: 'Gales', att: 2, opp: 3, def: 3, color1: '#d30731', color2: '#00ab39', isFlag: true, region: 'EU', wcPot: 3 },

  // ==========================================
  // CONMEBOL (SUDAMÉRICA) - 10 selecciones
  // ==========================================
  { name: 'Argentina', att: 5, opp: 5, def: 4, color1: '#75aadb', color2: '#ffffff', isFlag: true, region: 'SA', wcPot: 1 },
  { name: 'Brasil', att: 4, opp: 4, def: 4, color1: '#fedf00', color2: '#009b3a', isFlag: true, region: 'SA', wcPot: 1 },
  { name: 'Uruguay', att: 4, opp: 4, def: 4, color1: '#0081c8', color2: '#ffffff', isFlag: true, region: 'SA', wcPot: 1 },
  { name: 'Colombia', att: 4, opp: 5, def: 3, color1: '#fcd116', color2: '#003893', isFlag: true, region: 'SA', wcPot: 2 },
  { name: 'Ecuador', att: 3, opp: 4, def: 4, color1: '#ffdd00', color2: '#0033a0', isFlag: true, region: 'SA', wcPot: 2 },
  { name: 'Chile', att: 2, opp: 2, def: 3, color1: '#0039a6', color2: '#d52b1e', isFlag: true, region: 'SA', wcPot: 3 },
  { name: 'Paraguay', att: 2, opp: 3, def: 4, color1: '#d52b1e', color2: '#003893', isFlag: true, region: 'SA', wcPot: 3 },
  { name: 'Perú', att: 2, opp: 2, def: 3, color1: '#ffffff', color2: '#d91023', isFlag: true, region: 'SA', wcPot: 3 },
  { name: 'Venezuela', att: 2, opp: 3, def: 3, color1: '#800000', color2: '#ffffff', isFlag: true, region: 'SA', wcPot: 3 },
  { name: 'Bolivia', att: 1, opp: 2, def: 3, color1: '#007934', color2: '#d52b1e', isFlag: true, region: 'SA', wcPot: 4 },

  // ==========================================
  // CAF (ÁFRICA) - 12 selecciones
  // ==========================================
  { name: 'Marruecos', att: 4, opp: 5, def: 4, color1: '#c1272d', color2: '#006233', isFlag: true, region: 'AF', wcPot: 1 },
  { name: 'Senegal', att: 4, opp: 4, def: 4, color1: '#00853f', color2: '#fdef42', isFlag: true, region: 'AF', wcPot: 2 },
  { name: 'Nigeria', att: 4, opp: 4, def: 3, color1: '#008751', color2: '#ffffff', isFlag: true, region: 'AF', wcPot: 2 },
  { name: 'Costa de Marfil', att: 4, opp: 3, def: 3, color1: '#f77f00', color2: '#009b3a', isFlag: true, region: 'AF', wcPot: 2 },
  { name: 'Argelia', att: 3, opp: 4, def: 3, color1: '#006633', color2: '#ffffff', isFlag: true, region: 'AF', wcPot: 2 },
  { name: 'Egipto', att: 3, opp: 3, def: 3, color1: '#ce1126', color2: '#000000', isFlag: true, region: 'AF', wcPot: 2 },
  { name: 'Camerún', att: 3, opp: 3, def: 3, color1: '#007a5e', color2: '#ce1126', isFlag: true, region: 'AF', wcPot: 3 },
  { name: 'Ghana', att: 3, opp: 3, def: 2, color1: '#ffffff', color2: '#000000', isFlag: true, region: 'AF', wcPot: 3 },
  { name: 'Túnez', att: 2, opp: 3, def: 3, color1: '#e70013', color2: '#ffffff', isFlag: true, region: 'AF', wcPot: 3 },
  { name: 'Malí', att: 2, opp: 3, def: 3, color1: '#14b53a', color2: '#fcd116', isFlag: true, region: 'AF', wcPot: 3 },
  { name: 'RD Congo', att: 2, opp: 3, def: 3, color1: '#007fff', color2: '#ce1126', isFlag: true, region: 'AF', wcPot: 3 },
  { name: 'Sudáfrica', att: 2, opp: 3, def: 3, color1: '#007a3d', color2: '#ffb612', isFlag: true, region: 'AF', wcPot: 3 },

  // ==========================================
  // AFC & OFC (ASIA Y OCEANÍA) - 10 selecciones
  // ==========================================
  { name: 'Japón', att: 4, opp: 4, def: 4, color1: '#ffffff', color2: '#bc002d', isFlag: true, region: 'AS', wcPot: 2 },
  { name: 'Corea del Sur', att: 3, opp: 4, def: 3, color1: '#ffffff', color2: '#cd2e3a', isFlag: true, region: 'AS', wcPot: 2 },
  { name: 'Australia', att: 2, opp: 3, def: 3, color1: '#00008b', color2: '#ffcd00', isFlag: true, region: 'AS', wcPot: 2 },
  { name: 'Arabia Saudita', att: 2, opp: 3, def: 3, color1: '#006c35', color2: '#ffffff', isFlag: true, region: 'AS', wcPot: 2 },
  { name: 'Irán', att: 2, opp: 3, def: 4, color1: '#239f40', color2: '#da0000', isFlag: true, region: 'AS', wcPot: 2 },
  { name: 'Catar', att: 2, opp: 3, def: 3, color1: '#8a1538', color2: '#ffffff', isFlag: true, region: 'AS', wcPot: 3 },
  { name: 'Uzbekistán', att: 2, opp: 3, def: 3, color1: '#0099b5', color2: '#1eb53a', isFlag: true, region: 'AS', wcPot: 3 },
  { name: 'Irak', att: 2, opp: 2, def: 3, color1: '#000000', color2: '#ce1126', isFlag: true, region: 'AS', wcPot: 3 },
  { name: 'Emiratos Árabes', att: 2, opp: 2, def: 3, color1: '#00732f', color2: '#ff0000', isFlag: true, region: 'AS', wcPot: 4 },
  { name: 'Nueva Zelanda', att: 2, opp: 2, def: 3, color1: '#ffffff', color2: '#000000', isFlag: true, region: 'OC', wcPot: 3 },

  // ==========================================
  // CONCACAF (NORTE, CENTROAMÉRICA Y CARIBE) - 7 selecciones
  // ==========================================
  { name: 'USA', att: 3, opp: 4, def: 3, color1: '#b22234', color2: '#3c3b6e', isFlag: true, region: 'NA', wcPot: 2 },
  { name: 'México', att: 3, opp: 4, def: 3, color1: '#006847', color2: '#ce1126', isFlag: true, region: 'NA', wcPot: 2 },
  { name: 'Canadá', att: 3, opp: 3, def: 3, color1: '#ff0000', color2: '#ffffff', isFlag: true, region: 'NA', wcPot: 2 },
  { name: 'Costa Rica', att: 2, opp: 3, def: 3, color1: '#002b7f', color2: '#ce1126', isFlag: true, region: 'NA', wcPot: 3 },
  { name: 'Panamá', att: 2, opp: 3, def: 3, color1: '#da121a', color2: '#072357', isFlag: true, region: 'NA', wcPot: 3 },
  { name: 'Jamaica', att: 2, opp: 3, def: 2, color1: '#fed100', color2: '#009b3a', isFlag: true, region: 'NA', wcPot: 3 },
  { name: 'Honduras', att: 2, opp: 2, def: 3, color1: '#0073cf', color2: '#ffffff', isFlag: true, region: 'NA', wcPot: 4 }
];

export const ALL_WORLD_CUP_TEAMS: NationalTeam[] = RAW_WORLD_CUP_TEAMS.map(t => ({
  ...t,
  code: t.code || getTeamCode(t.name),
  wcPot: t.wcPot || 3,
  tier: computeCareerTierFromStats(t)
}));

export const resolveWcPot = (team: any): 1 | 2 | 3 | 4 => {
  if (team?.wcPot && team.wcPot >= 1 && team.wcPot <= 4) return team.wcPot;
  const nameLower = (team?.name || '').trim().toLowerCase();
  if (nameLower) {
    const catalog = ALL_WORLD_CUP_TEAMS.find((c) => c.name.toLowerCase() === nameLower);
    if (catalog?.wcPot) return catalog.wcPot;
  }
  const total = (team?.att || 0) + (team?.opp || 0) + (team?.def || 0);
  if (total >= 13) return 1;
  if (total >= 10) return 2;
  if (total >= 8) return 3;
  return 4;
};

// Helper para barajar un array
const shuffleArray = <T>(array: T[]): T[] => {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

/**
 * Genera un grupo de 32 selecciones dinámico y realista para la Copa del Mundo.
 * Distribución de cupos por confederación:
 * - UEFA (Europa): 13 cupos (6 gigantes fijos + 7 rotativos de alta competitividad)
 * - CONMEBOL (Sudamérica): 5 cupos (3 gigantes fijos + 2 rotativos)
 * - CAF (África): 5 cupos (alta rotación y competencia entre potencias africanas)
 * - AFC / OFC (Asia y Oceanía): 5 cupos (Japón/Corea/Australia + rotativos)
 * - CONCACAF (Norte y Centroamérica): 4 cupos (USA/México/Canadá + 1 rotativo)
 *
 * Si se pasan selecciones personalizadas (`customTeams`), se preservan obligatoriamente.
 */
export const buildDynamicWCPool = (options?: {
  randomize?: boolean;
  customTeams?: any[];
}): NationalTeam[] => {
  const { randomize = true, customTeams = [] } = options || {};
  const selected: NationalTeam[] = [];
  const selectedNames = new Set<string>();

  // 1. Agregar selecciones personalizadas ya configuradas por el usuario
  if (Array.isArray(customTeams) && customTeams.length > 0) {
    customTeams.forEach((t) => {
      if (t && t.name && !selectedNames.has(t.name.toLowerCase())) {
        selected.push({
          name: t.name,
          code: getTeamCode(t),
          att: t.att || 3,
          opp: t.opp || 3,
          def: t.def || 3,
          color1: t.color1 || '#0033a0',
          color2: t.color2 || '#ffffff',
          isFlag: t.isFlag ?? true,
          region: (t.region as any) || 'EU',
          wcPot: resolveWcPot(t),
          tier: computeCareerTierFromStats(t)
        });
        selectedNames.add(t.name.toLowerCase());
      }
    });
  }

  if (selected.length >= 32) {
    return selected.slice(0, 32);
  }

  // 2. Agrupar selecciones disponibles por región
  const availableByRegion: Record<string, NationalTeam[]> = {
    EU: ALL_WORLD_CUP_TEAMS.filter((t) => t.region === 'EU' && !selectedNames.has(t.name.toLowerCase())),
    SA: ALL_WORLD_CUP_TEAMS.filter((t) => t.region === 'SA' && !selectedNames.has(t.name.toLowerCase())),
    AF: ALL_WORLD_CUP_TEAMS.filter((t) => t.region === 'AF' && !selectedNames.has(t.name.toLowerCase())),
    AS_OC: ALL_WORLD_CUP_TEAMS.filter((t) => (t.region === 'AS' || t.region === 'OC') && !selectedNames.has(t.name.toLowerCase())),
    NA: ALL_WORLD_CUP_TEAMS.filter((t) => t.region === 'NA' && !selectedNames.has(t.name.toLowerCase()))
  };

  // Cuotas ideales por confederación para un torneo de 32 naciones
  const targetQuotas = {
    EU: 13,
    SA: 5,
    AF: 5,
    AS_OC: 5,
    NA: 4
  };

  // 3. Algoritmo de clasificación clasificatoria continental con tiers y rotación
  const pickFromRegion = (pool: NationalTeam[], targetCount: number): NationalTeam[] => {
    const currentInRegion = selected.filter((t) => {
      if (pool === availableByRegion.AS_OC) return t.region === 'AS' || t.region === 'OC';
      return t.region === pool[0]?.region;
    }).length;

    const needed = Math.max(0, targetCount - currentInRegion);
    if (needed <= 0 || !pool.length) return [];

    // Separar por Bombos clasificatorios (wcPot 1..4): Bombo 1 (fijos/alta prob), Bombo 2 (muy probables), Bombo 3-4 (rotativos/sorpresa)
    const t1 = pool.filter((t) => resolveWcPot(t) === 1);
    const t2 = pool.filter((t) => resolveWcPot(t) === 2);
    const t3 = pool.filter((t) => resolveWcPot(t) >= 3);

    const result: NationalTeam[] = [];

    // 85-100% de los Tier 1 clasifican casi siempre (determinístico si randomize === false)
    const orderedT1 = randomize ? shuffleArray(t1) : [...t1];
    const t1Count = Math.min(needed, orderedT1.length);
    for (let i = 0; i < t1Count; i++) {
      result.push(orderedT1[i]);
    }

    // El resto se reparte con peso entre Tier 2 y Tier 3 (para crear variabilidad realista si randomize === true)
    const remainingNeeded = needed - result.length;
    if (remainingNeeded > 0) {
      // Combinar Tier 2 (peso doble cuando es aleatorio) y Tier 3
      const contenders = randomize
        ? shuffleArray([
            ...t2,
            ...t2, // doble probabilidad
            ...t3
          ])
        : [...t2, ...t3];

      const seen = new Set(result.map((r) => r.name.toLowerCase()));
      for (const candidate of contenders) {
        if (!seen.has(candidate.name.toLowerCase())) {
          seen.add(candidate.name.toLowerCase());
          result.push(candidate);
          if (result.length >= needed) break;
        }
      }
    }

    return result;
  };

  // Seleccionar por cada región
  const pickedEU = pickFromRegion(availableByRegion.EU, targetQuotas.EU);
  pickedEU.forEach((t) => { selected.push(t); selectedNames.add(t.name.toLowerCase()); });

  const pickedSA = pickFromRegion(availableByRegion.SA, targetQuotas.SA);
  pickedSA.forEach((t) => { selected.push(t); selectedNames.add(t.name.toLowerCase()); });

  const pickedAF = pickFromRegion(availableByRegion.AF, targetQuotas.AF);
  pickedAF.forEach((t) => { selected.push(t); selectedNames.add(t.name.toLowerCase()); });

  const pickedAS = pickFromRegion(availableByRegion.AS_OC, targetQuotas.AS_OC);
  pickedAS.forEach((t) => { selected.push(t); selectedNames.add(t.name.toLowerCase()); });

  const pickedNA = pickFromRegion(availableByRegion.NA, targetQuotas.NA);
  pickedNA.forEach((t) => { selected.push(t); selectedNames.add(t.name.toLowerCase()); });

  // 4. Si aún faltan para llegar a 32 (por restricciones de pool), rellenar con las mejores selecciones restantes
  if (selected.length < 32) {
    const candidates = ALL_WORLD_CUP_TEAMS.filter((t) => !selectedNames.has(t.name.toLowerCase()));
    const remainingGlobal = randomize ? shuffleArray(candidates) : candidates;
    for (const team of remainingGlobal) {
      selected.push(team);
      selectedNames.add(team.name.toLowerCase());
      if (selected.length === 32) break;
    }
  }

  return selected.slice(0, 32);
};

// =========================================================================
// HELPERS PUROS PARA CARRERA MUNDIALISTA (PREVIA, CRUCES Y LLAVES)
// =========================================================================

export const getWcGroupTeams = (wcComp: any, group: any): any[] => {
  if (!wcComp?.teams?.length || !group?.teamIds?.length) return [];
  const idSet = new Set(group.teamIds);
  return wcComp.teams.filter((t: any) => t && idSet.has(t.id));
};

export const findWcTeamInComp = (wcComp: any, teamOrIdOrName: any): any | null => {
  if (!wcComp?.teams?.length || teamOrIdOrName === null || teamOrIdOrName === undefined) return null;
  if (typeof teamOrIdOrName === 'object') {
    const byId = teamOrIdOrName.id != null ? wcComp.teams.find((t: any) => t.id === teamOrIdOrName.id) : null;
    if (byId) return byId;
    if (teamOrIdOrName.name) {
      return wcComp.teams.find((t: any) => t.name === teamOrIdOrName.name) || null;
    }
    return null;
  }
  if (typeof teamOrIdOrName === 'number') {
    return wcComp.teams.find((t: any) => t.id === teamOrIdOrName) || null;
  }
  return wcComp.teams.find((t: any) => t.name === teamOrIdOrName) || null;
};

export interface WorldCupTeamMatchResolution {
  team: any | null;
  phase: string;
  matchday: number;
  isAlive: boolean;
  awaitingFinal: boolean;
  awaitingThirdPlace: boolean;
  rivalTeam: any | null;
  rivalName: string | null;
  isHome: boolean | undefined;
  groupName: string | null;
  groupRoundNumber: number | null;
  tie: any | null;
}

export const resolveWorldCupMatchForTeam = (
  wcComp: any,
  teamOrIdOrName: any
): WorldCupTeamMatchResolution => {
  const wcTeam = findWcTeamInComp(wcComp, teamOrIdOrName);
  const phase = wcComp?.phase || 'groups';
  const matchday = wcComp?.matchday || 0;

  if (!wcComp || !wcTeam || phase === 'Terminado' || wcComp.showWinner) {
    return {
      team: wcTeam,
      phase,
      matchday,
      isAlive: false,
      awaitingFinal: false,
      awaitingThirdPlace: false,
      rivalTeam: null,
      rivalName: null,
      isHome: undefined,
      groupName: null,
      groupRoundNumber: null,
      tie: null
    };
  }

  if (phase === 'groups') {
    const grp = (wcComp.groups || []).find((g: any) => Array.isArray(g.teamIds) && g.teamIds.includes(wcTeam.id));
    if (!grp) {
      return {
        team: wcTeam,
        phase,
        matchday,
        isAlive: true,
        awaitingFinal: false,
        awaitingThirdPlace: false,
        rivalTeam: null,
        rivalName: null,
        isHome: undefined,
        groupName: null,
        groupRoundNumber: null,
        tie: null
      };
    }
    const grpTeams = getWcGroupTeams(wcComp, grp);
    const sched = generateLeagueSchedule(grpTeams, false);
    const roundIdx = Math.max(0, matchday % 3);
    const roundMatches = sched[roundIdx] || [];
    const match = roundMatches.find(
      (m: any) => m && (m.homeId === wcTeam.id || m.awayId === wcTeam.id || m.hId === wcTeam.id || m.aId === wcTeam.id)
    );
    if (!match) {
      return {
        team: wcTeam,
        phase,
        matchday,
        isAlive: true,
        awaitingFinal: false,
        awaitingThirdPlace: false,
        rivalTeam: null,
        rivalName: null,
        isHome: undefined,
        groupName: grp.name || null,
        groupRoundNumber: roundIdx + 1,
        tie: null
      };
    }
    const homeId = match.homeId ?? match.hId;
    const awayId = match.awayId ?? match.aId;
    const isHome = homeId === wcTeam.id;
    const rivalId = isHome ? awayId : homeId;
    const rival = wcComp.teams.find((t: any) => t.id === rivalId) || null;
    return {
      team: wcTeam,
      phase,
      matchday,
      isAlive: true,
      awaitingFinal: false,
      awaitingThirdPlace: false,
      rivalTeam: rival,
      rivalName: rival?.name || null,
      isHome,
      groupName: grp.name || null,
      groupRoundNumber: roundIdx + 1,
      tie: match
    };
  }

  const getMatches = (key: string) => {
    const raw = wcComp.bracket?.[key];
    return Array.isArray(raw) ? raw.filter(Boolean) : raw ? [raw] : [];
  };

  const currentMatches = getMatches(phase);
  const currentMatch = currentMatches.find((m: any) => m.hId === wcTeam.id || m.aId === wcTeam.id);

  if (currentMatch) {
    const isHome = currentMatch.hId === wcTeam.id;
    const rivalId = isHome ? currentMatch.aId : currentMatch.hId;
    const rival = wcComp.teams.find((t: any) => t.id === rivalId) || null;
    return {
      team: wcTeam,
      phase,
      matchday,
      isAlive: true,
      awaitingFinal: false,
      awaitingThirdPlace: phase === 'TercerPuesto',
      rivalTeam: rival,
      rivalName: rival?.name || null,
      isHome,
      groupName: null,
      groupRoundNumber: null,
      tie: currentMatch
    };
  }

  // Si estamos en fase TercerPuesto pero la selección ganó su Semifinal, espera en bracket.Final
  if (phase === 'TercerPuesto') {
    const finalMatches = getMatches('Final');
    const finalMatch = finalMatches.find((m: any) => m.hId === wcTeam.id || m.aId === wcTeam.id);
    if (finalMatch) {
      const isHome = finalMatch.hId === wcTeam.id;
      const rivalId = isHome ? finalMatch.aId : finalMatch.hId;
      const rival = wcComp.teams.find((t: any) => t.id === rivalId) || null;
      return {
        team: wcTeam,
        phase: 'Final',
        matchday,
        isAlive: true,
        awaitingFinal: true,
        awaitingThirdPlace: false,
        rivalTeam: rival,
        rivalName: rival?.name || null,
        isHome,
        groupName: null,
        groupRoundNumber: null,
        tie: finalMatch
      };
    }
  }

  return {
    team: wcTeam,
    phase,
    matchday,
    isAlive: false,
    awaitingFinal: false,
    awaitingThirdPlace: false,
    rivalTeam: null,
    rivalName: null,
    isHome: undefined,
    groupName: null,
    groupRoundNumber: null,
    tie: null
  };
};

export interface WcBracketTieView {
  id: string;
  round: 'Octavos' | 'Cuartos' | 'Semis' | 'TercerPuesto' | 'Final';
  homeTeam: any | null;
  awayTeam: any | null;
  homeSeedLabel: string;
  awaySeedLabel: string;
  sh: number | null;
  sa: number | null;
  penH: number | null;
  penA: number | null;
  winnerId: number | null;
  involvesUser: boolean;
  isProjected: boolean;
}

export interface WcBracketViewData {
  isProjected: boolean;
  phase: string;
  userTeamId: number | null;
  userGroupName: string | null;
  userGroupRank: number | null;
  userQualifying: boolean;
  userQualifyingNote: string;
  userProjectedOctavosTie: WcBracketTieView | null;
  userProjectedOctavosRival: any | null;
  octavos: WcBracketTieView[];
  cuartos: WcBracketTieView[];
  semis: WcBracketTieView[];
  tercerPuesto: WcBracketTieView | null;
  final: WcBracketTieView | null;
  champion: any | null;
}

const resolveSingleMatchWinnerId = (m: any): number | null => {
  if (!m || m.sh === null || m.sh === undefined || m.sa === null || m.sa === undefined) return null;
  if (m.sh > m.sa) return m.hId ?? null;
  if (m.sa > m.sh) return m.aId ?? null;
  if (m.penH !== null && m.penH !== undefined && m.penA !== null && m.penA !== undefined && m.penH !== m.penA) {
    return m.penH > m.penA ? (m.hId ?? null) : (m.aId ?? null);
  }
  return null;
};

/**
 * Construye la vista completa de Llaves del Mundial (proyectadas desde Fase de Grupos
 * siguiendo el cruce oficial de generateKnockoutBrackets, o reales desde wcComp.bracket).
 */
export const computeWcBracketViewData = (
  wcComp: any,
  teamOrIdOrName?: any
): WcBracketViewData => {
  const userTeam = findWcTeamInComp(wcComp, teamOrIdOrName);
  const userTeamId = userTeam?.id ?? null;
  const groups = Array.isArray(wcComp?.groups) ? wcComp.groups : [];
  const teams = Array.isArray(wcComp?.teams) ? wcComp.teams : [];
  const phase = wcComp?.phase || 'groups';
  const hasRealBracket = Boolean(wcComp?.bracket && phase !== 'groups');
  const isProjected = !hasRealBracket;

  const findTeam = (id: any) => (id != null ? teams.find((t: any) => t.id === id) || null : null);

  // Clasificación actual de cada grupo (orden oficial: Pts -> DG -> GF -> Nombre)
  const groupSortedList = groups.map((g: any, gIdx: number) => {
    const letter = (g?.name || `Grupo ${String.fromCharCode(65 + gIdx)}`).replace(/^Grupo\s+/i, '').trim() || String.fromCharCode(65 + gIdx);
    const gTeams = sortStandings(getWcGroupTeams(wcComp, g));
    return {
      group: g,
      letter,
      sorted: gTeams
    };
  });

  let userGroupName: string | null = null;
  let userGroupRank: number | null = null;
  let userGroupIndex = -1;
  if (userTeamId != null) {
    groupSortedList.forEach((entry, idx) => {
      const rankIdx = entry.sorted.findIndex((t: any) => t.id === userTeamId);
      if (rankIdx >= 0) {
        userGroupIndex = idx;
        userGroupName = entry.group?.name || `Grupo ${entry.letter}`;
        userGroupRank = rankIdx + 1;
      }
    });
  }

  const octavos: WcBracketTieView[] = [];
  const cuartos: WcBracketTieView[] = [];
  const semis: WcBracketTieView[] = [];
  let tercerPuesto: WcBracketTieView | null = null;
  let final: WcBracketTieView | null = null;

  if (isProjected) {
    // Cruces exactos de generateKnockoutBrackets: (0 vs 1), (2 vs 3), (4 vs 5), (6 vs 7)
    for (let i = 0; i < Math.min(8, groupSortedList.length); i += 2) {
      const gA = groupSortedList[i];
      const gB = groupSortedList[i + 1];
      if (!gA || !gB) continue;

      const t1A = gA.sorted[0] || null;
      const t2B = gB.sorted[1] || null;
      octavos.push({
        id: `O${i + 1}`,
        round: 'Octavos',
        homeTeam: t1A,
        awayTeam: t2B,
        homeSeedLabel: `1º ${gA.letter}`,
        awaySeedLabel: `2º ${gB.letter}`,
        sh: null,
        sa: null,
        penH: null,
        penA: null,
        winnerId: null,
        involvesUser: Boolean(userTeamId && (t1A?.id === userTeamId || t2B?.id === userTeamId)),
        isProjected: true
      });

      const t1B = gB.sorted[0] || null;
      const t2A = gA.sorted[1] || null;
      octavos.push({
        id: `O${i + 2}`,
        round: 'Octavos',
        homeTeam: t1B,
        awayTeam: t2A,
        homeSeedLabel: `1º ${gB.letter}`,
        awaySeedLabel: `2º ${gA.letter}`,
        sh: null,
        sa: null,
        penH: null,
        penA: null,
        winnerId: null,
        involvesUser: Boolean(userTeamId && (t1B?.id === userTeamId || t2A?.id === userTeamId)),
        isProjected: true
      });
    }

    for (let i = 0; i < 4; i++) {
      cuartos.push({
        id: `Q${i + 1}`,
        round: 'Cuartos',
        homeTeam: null,
        awayTeam: null,
        homeSeedLabel: `Gan. O${i * 2 + 1}`,
        awaySeedLabel: `Gan. O${i * 2 + 2}`,
        sh: null,
        sa: null,
        penH: null,
        penA: null,
        winnerId: null,
        involvesUser: false,
        isProjected: true
      });
    }

    for (let i = 0; i < 2; i++) {
      semis.push({
        id: `S${i + 1}`,
        round: 'Semis',
        homeTeam: null,
        awayTeam: null,
        homeSeedLabel: `Gan. Q${i * 2 + 1}`,
        awaySeedLabel: `Gan. Q${i * 2 + 2}`,
        sh: null,
        sa: null,
        penH: null,
        penA: null,
        winnerId: null,
        involvesUser: false,
        isProjected: true
      });
    }

    tercerPuesto = {
      id: 'TP1',
      round: 'TercerPuesto',
      homeTeam: null,
      awayTeam: null,
      homeSeedLabel: 'Perd. S1',
      awaySeedLabel: 'Perd. S2',
      sh: null,
      sa: null,
      penH: null,
      penA: null,
      winnerId: null,
      involvesUser: false,
      isProjected: true
    };

    final = {
      id: 'F1',
      round: 'Final',
      homeTeam: null,
      awayTeam: null,
      homeSeedLabel: 'Gan. S1',
      awaySeedLabel: 'Gan. S2',
      sh: null,
      sa: null,
      penH: null,
      penA: null,
      winnerId: null,
      involvesUser: false,
      isProjected: true
    };
  } else {
    const b = wcComp.bracket || {};
    const toList = (val: any) => (Array.isArray(val) ? val.filter(Boolean) : val ? [val] : []);

    const rawOct = toList(b.Octavos);
    rawOct.forEach((m: any, idx: number) => {
      const pairIdx = Math.floor(idx / 2) * 2;
      const gA = groupSortedList[pairIdx];
      const gB = groupSortedList[pairIdx + 1];
      const isEven = idx % 2 === 0;
      const hTeam = findTeam(m.hId);
      const aTeam = findTeam(m.aId);
      octavos.push({
        id: m.id || `O${idx + 1}`,
        round: 'Octavos',
        homeTeam: hTeam,
        awayTeam: aTeam,
        homeSeedLabel: gA && gB ? (isEven ? `1º ${gA.letter}` : `1º ${gB.letter}`) : 'Octavos',
        awaySeedLabel: gA && gB ? (isEven ? `2º ${gB.letter}` : `2º ${gA.letter}`) : 'Octavos',
        sh: m.sh ?? null,
        sa: m.sa ?? null,
        penH: m.penH ?? null,
        penA: m.penA ?? null,
        winnerId: resolveSingleMatchWinnerId(m),
        involvesUser: Boolean(userTeamId && (m.hId === userTeamId || m.aId === userTeamId)),
        isProjected: false
      });
    });

    const rawCuartos = toList(b.Cuartos);
    for (let i = 0; i < 4; i++) {
      const m = rawCuartos[i];
      const hTeam = findTeam(m?.hId);
      const aTeam = findTeam(m?.aId);
      cuartos.push({
        id: m?.id || `Q${i + 1}`,
        round: 'Cuartos',
        homeTeam: hTeam,
        awayTeam: aTeam,
        homeSeedLabel: `Gan. O${i * 2 + 1}`,
        awaySeedLabel: `Gan. O${i * 2 + 2}`,
        sh: m?.sh ?? null,
        sa: m?.sa ?? null,
        penH: m?.penH ?? null,
        penA: m?.penA ?? null,
        winnerId: resolveSingleMatchWinnerId(m),
        involvesUser: Boolean(userTeamId && m && (m.hId === userTeamId || m.aId === userTeamId)),
        isProjected: !m || (m.hId == null && m.aId == null)
      });
    }

    const rawSemis = toList(b.Semis);
    for (let i = 0; i < 2; i++) {
      const m = rawSemis[i];
      const hTeam = findTeam(m?.hId);
      const aTeam = findTeam(m?.aId);
      semis.push({
        id: m?.id || `S${i + 1}`,
        round: 'Semis',
        homeTeam: hTeam,
        awayTeam: aTeam,
        homeSeedLabel: `Gan. Q${i * 2 + 1}`,
        awaySeedLabel: `Gan. Q${i * 2 + 2}`,
        sh: m?.sh ?? null,
        sa: m?.sa ?? null,
        penH: m?.penH ?? null,
        penA: m?.penA ?? null,
        winnerId: resolveSingleMatchWinnerId(m),
        involvesUser: Boolean(userTeamId && m && (m.hId === userTeamId || m.aId === userTeamId)),
        isProjected: !m || (m.hId == null && m.aId == null)
      });
    }

    const tpRaw = toList(b.TercerPuesto)[0] || null;
    tercerPuesto = {
      id: tpRaw?.id || 'TP1',
      round: 'TercerPuesto',
      homeTeam: findTeam(tpRaw?.hId),
      awayTeam: findTeam(tpRaw?.aId),
      homeSeedLabel: 'Perd. S1',
      awaySeedLabel: 'Perd. S2',
      sh: tpRaw?.sh ?? null,
      sa: tpRaw?.sa ?? null,
      penH: tpRaw?.penH ?? null,
      penA: tpRaw?.penA ?? null,
      winnerId: resolveSingleMatchWinnerId(tpRaw),
      involvesUser: Boolean(userTeamId && tpRaw && (tpRaw.hId === userTeamId || tpRaw.aId === userTeamId)),
      isProjected: !tpRaw || (tpRaw.hId == null && tpRaw.aId == null)
    };

    const fRaw = toList(b.Final)[0] || null;
    final = {
      id: fRaw?.id || 'F1',
      round: 'Final',
      homeTeam: findTeam(fRaw?.hId),
      awayTeam: findTeam(fRaw?.aId),
      homeSeedLabel: 'Gan. S1',
      awaySeedLabel: 'Gan. S2',
      sh: fRaw?.sh ?? null,
      sa: fRaw?.sa ?? null,
      penH: fRaw?.penH ?? null,
      penA: fRaw?.penA ?? null,
      winnerId: resolveSingleMatchWinnerId(fRaw),
      involvesUser: Boolean(userTeamId && fRaw && (fRaw.hId === userTeamId || fRaw.aId === userTeamId)),
      isProjected: !fRaw || (fRaw.hId == null && fRaw.aId == null)
    };
  }

  let userProjectedOctavosTie: WcBracketTieView | null = null;
  let userProjectedOctavosRival: any | null = null;
  const directTie = userTeamId != null
    ? octavos.find((o) => o.homeTeam?.id === userTeamId || o.awayTeam?.id === userTeamId) || null
    : null;
  if (directTie && userTeamId != null) {
    userProjectedOctavosTie = directTie;
    userProjectedOctavosRival = directTie.homeTeam?.id === userTeamId ? directTie.awayTeam : directTie.homeTeam;
  }

  const userQualifying = isProjected
    ? Boolean(userGroupRank && userGroupRank <= 2)
    : Boolean(directTie);
  let userQualifyingNote = 'Copa del Mundo en curso';
  if (isProjected && userGroupName && userGroupRank) {
    userQualifyingNote = userQualifying
      ? `${userGroupRank}º ${userGroupName} · En zona de Octavos`
      : `${userGroupRank}º ${userGroupName} · Necesitas Top 2 para avanzar`;
  } else if (!isProjected) {
    if (userTeamId != null && !directTie) {
      userQualifyingNote = userGroupRank && userGroupName
        ? `${userGroupRank}º ${userGroupName} · Eliminado en Grupos`
        : 'Eliminado en Fase de Grupos';
    } else if (final?.winnerId) {
      userQualifyingNote = final.winnerId === userTeamId ? '¡Campeón del Mundo!' : 'Copa del Mundo concluida';
    } else {
      userQualifyingNote = `Eliminatoria · ${phase}`;
    }
  }

  const champion = final?.winnerId ? findTeam(final.winnerId) : null;

  return {
    isProjected,
    phase,
    userTeamId,
    userGroupName,
    userGroupRank,
    userQualifying,
    userQualifyingNote,
    userProjectedOctavosTie,
    userProjectedOctavosRival,
    octavos,
    cuartos,
    semis,
    tercerPuesto,
    final,
    champion
  };
};

export interface WcActiveUserTieResolution {
  tie: WcBracketTieView | null;
  round: 'Octavos' | 'Cuartos' | 'Semis' | 'TercerPuesto' | 'Final' | null;
  headerTitle: string;
  compactLabel: string;
  badgeText: string;
  badgeTone: 'emerald' | 'amber' | 'rose' | 'cyan';
  rivalTeam: any | null;
  isProjected: boolean;
  userWonMatch: boolean;
  userLostMatch: boolean;
  isChampion: boolean;
}

/**
 * Resuelve la llave destacada actual (o última jugada) de la selección del usuario
 * priorizando la ronda real más avanzada alcanzada: Final -> 3º Puesto -> Semis -> Cuartos -> Octavos.
 */
export const resolveWcActiveUserTie = (bracketData: WcBracketViewData): WcActiveUserTieResolution => {
  const uid = bracketData?.userTeamId ?? null;

  if (!bracketData || bracketData.isProjected) {
    const projTie = bracketData?.userProjectedOctavosTie || null;
    const projRival = bracketData?.userProjectedOctavosRival || null;
    return {
      tie: projTie,
      round: projTie ? 'Octavos' : null,
      headerTitle: 'Tu Posible Cruce en Octavos (Proyección)',
      compactLabel: 'Octavos (proy.):',
      badgeText: bracketData?.userQualifyingNote || 'Fase de Grupos',
      badgeTone: bracketData?.userQualifying ? 'emerald' : 'amber',
      rivalTeam: projRival,
      isProjected: true,
      userWonMatch: false,
      userLostMatch: false,
      isChampion: false
    };
  }

  const involves = (t: WcBracketTieView | null | undefined) =>
    Boolean(t && uid != null && (t.homeTeam?.id === uid || t.awayTeam?.id === uid));

  const finalTie = involves(bracketData.final) ? bracketData.final : null;
  const tpTie = involves(bracketData.tercerPuesto) ? bracketData.tercerPuesto : null;
  const semisTie = bracketData.semis.find((t) => involves(t)) || null;
  const cuartosTie = bracketData.cuartos.find((t) => involves(t)) || null;
  const octavosTie = bracketData.octavos.find((t) => involves(t)) || null;

  const activeTie = finalTie || tpTie || semisTie || cuartosTie || octavosTie || null;
  if (!activeTie || uid == null) {
    return {
      tie: null,
      round: null,
      headerTitle: 'Eliminado en Fase de Grupos',
      compactLabel: 'Grupos:',
      badgeText: bracketData.userQualifyingNote || 'Eliminado en Fase de Grupos',
      badgeTone: 'rose',
      rivalTeam: null,
      isProjected: false,
      userWonMatch: false,
      userLostMatch: false,
      isChampion: false
    };
  }

  const hasPlayed =
    activeTie.sh !== null && activeTie.sh !== undefined && activeTie.sa !== null && activeTie.sa !== undefined;
  const userWonMatch = Boolean(hasPlayed && activeTie.winnerId != null && activeTie.winnerId === uid);
  const userLostMatch = Boolean(hasPlayed && activeTie.winnerId != null && activeTie.winnerId !== uid);
  const rivalTeam = activeTie.homeTeam?.id === uid ? activeTie.awayTeam : activeTie.homeTeam;

  switch (activeTie.round) {
    case 'Final':
      return {
        tie: activeTie,
        round: 'Final',
        headerTitle: userWonMatch
          ? '¡Campeón del Mundo! · Gran Final'
          : userLostMatch
            ? 'Subcampeón del Mundo · Gran Final'
            : 'Tu Cruce en la Gran Final',
        compactLabel: 'Gran Final:',
        badgeText: userWonMatch
          ? '¡Campeón del Mundo!'
          : userLostMatch
            ? 'Subcampeón del Mundo'
            : 'Gran Final · Por el Título',
        badgeTone: userWonMatch ? 'emerald' : userLostMatch ? 'amber' : 'cyan',
        rivalTeam,
        isProjected: false,
        userWonMatch,
        userLostMatch,
        isChampion: userWonMatch
      };
    case 'TercerPuesto':
      return {
        tie: activeTie,
        round: 'TercerPuesto',
        headerTitle: userWonMatch
          ? '3º Puesto Mundial · Victoria en el Podio'
          : userLostMatch
            ? 'Partido por el 3º Puesto · 4º Lugar'
            : 'Tu Cruce por el 3º Puesto',
        compactLabel: '3º Puesto:',
        badgeText: userWonMatch
          ? '3º Puesto del Mundo'
          : userLostMatch
            ? '4º Puesto del Mundo'
            : 'Definición del Podio',
        badgeTone: userWonMatch ? 'emerald' : userLostMatch ? 'amber' : 'cyan',
        rivalTeam,
        isProjected: false,
        userWonMatch,
        userLostMatch,
        isChampion: false
      };
    case 'Semis':
      return {
        tie: activeTie,
        round: 'Semis',
        headerTitle: 'Tu Cruce en Semifinales',
        compactLabel: 'Semis:',
        badgeText: userLostMatch
          ? 'Eliminado en Semifinales'
          : userWonMatch
            ? 'Clasificado a la Gran Final'
            : 'Eliminatoria · Semifinales',
        badgeTone: userLostMatch ? 'rose' : 'emerald',
        rivalTeam,
        isProjected: false,
        userWonMatch,
        userLostMatch,
        isChampion: false
      };
    case 'Cuartos':
      return {
        tie: activeTie,
        round: 'Cuartos',
        headerTitle: 'Tu Cruce en Cuartos de Final',
        compactLabel: 'Cuartos:',
        badgeText: userLostMatch
          ? 'Eliminado en Cuartos'
          : userWonMatch
            ? 'Clasificado a Semifinales'
            : 'Eliminatoria · Cuartos de Final',
        badgeTone: userLostMatch ? 'rose' : 'emerald',
        rivalTeam,
        isProjected: false,
        userWonMatch,
        userLostMatch,
        isChampion: false
      };
    case 'Octavos':
    default:
      return {
        tie: activeTie,
        round: 'Octavos',
        headerTitle: 'Tu Cruce en Octavos de Final',
        compactLabel: 'Octavos:',
        badgeText: userLostMatch
          ? 'Eliminado en Octavos'
          : userWonMatch
            ? 'Clasificado a Cuartos'
            : 'Eliminatoria · Octavos de Final',
        badgeTone: userLostMatch ? 'rose' : 'emerald',
        rivalTeam,
        isProjected: false,
        userWonMatch,
        userLostMatch,
        isChampion: false
      };
  }
};

/**
 * Calcula los partidos pendientes restantes en la Copa del Mundo.
 * Si la selección ya quedó eliminada en Grupos, Octavos o Cuartos (o el torneo concluyó), retorna 0.
 */
export const computeWcPendingMatchesCount = ({
  wcMatchesPlayed = 0,
  wcComp,
  wcInfo,
  wcFinished = false
}: {
  wcMatchesPlayed?: number;
  wcComp?: any;
  wcInfo?: any;
  wcFinished?: boolean;
}): number => {
  const isFinished = Boolean(wcFinished || wcComp?.phase === 'Terminado' || wcComp?.showWinner || wcInfo?.champion);
  if (isFinished) return 0;

  const hasExplicitElimination = Boolean(
    wcInfo?.eliminated ||
    (wcComp && wcComp.phase && wcComp.phase !== 'groups' && wcInfo && !wcInfo.alive && !wcInfo.awaitingFinal)
  );
  if (hasExplicitElimination) return 0;

  return Math.max(0, 7 - (wcMatchesPlayed || 0));
};

const WC_DEFAULT_MONTH_BY_WEEK: Record<number, string> = {
  5: 'SEPTIEMBRE',
  13: 'NOVIEMBRE',
  21: 'ENERO',
  29: 'MARZO',
  35: 'ABRIL',
  41: 'JUNIO',
  42: 'JUNIO'
};

/**
 * Construye los meses del calendario oficial FIFA (semanas [5, 13, 21, 29, 35, 41, 42])
 * cruzando `l.isWorldCup` de `career.seasonLog`, rivales de grupo y llaves reales.
 */
export const buildWorldCupCalendarMonths = ({
  wcComp,
  career,
  team,
  wcBracketData
}: {
  wcComp: any;
  career: any;
  team: any;
  wcBracketData?: WcBracketViewData | null;
}): Array<{ monthName: string; items: any[] }> => {
  const wcTeams = Array.isArray(wcComp?.teams) ? wcComp.teams : [];
  const userTeam = findWcTeamInComp(wcComp, team || career?.teamId) || team || null;
  const userTeamId = userTeam?.id ?? null;
  const bracketData = wcBracketData || (wcComp ? computeWcBracketViewData(wcComp, userTeam || career?.teamId) : null);

  // career.seasonLog está ordenado del más reciente al más antiguo
  const wcLogsChronological = [...(career?.seasonLog || []).filter((l: any) => l && l.isWorldCup)].reverse();

  const groupLogs = wcLogsChronological.filter((l: any) => {
    if (!l.phase) {
      const md = String(l.matchday || '').toLowerCase();
      return !md || md.includes('grupo');
    }
    return l.phase === 'groups';
  });

  const findKnockoutLog = (phaseKey: 'Octavos' | 'Cuartos' | 'Semis' | 'TercerPuesto' | 'Final') =>
    wcLogsChronological.find((l: any) => {
      if (l.phase === phaseKey) return true;
      const md = String(l.matchday || '').toLowerCase();
      if (phaseKey === 'Octavos') return md.includes('octavos');
      if (phaseKey === 'Cuartos') return md.includes('cuartos');
      if (phaseKey === 'Semis') return md.includes('semifinal') || md.includes('semis');
      if (phaseKey === 'TercerPuesto') return md.includes('tercer') || md.includes('3º');
      if (phaseKey === 'Final') {
        return md.includes('gran final') || (md.includes('final') && !md.includes('semi') && !md.includes('octavos') && !md.includes('cuartos'));
      }
      return false;
    }) || null;

  let wcEliminatedPhase: string | null = null;
  if (wcComp && wcComp.phase && wcComp.phase !== 'groups' && userTeamId != null && bracketData && !bracketData.isProjected) {
    const octTie = bracketData.octavos.find((t) => t.involvesUser) || null;
    if (!octTie) {
      wcEliminatedPhase = 'Fase de Grupos';
    } else if (octTie.winnerId != null && octTie.winnerId !== userTeamId) {
      wcEliminatedPhase = 'Octavos de Final';
    } else {
      const qTie = bracketData.cuartos.find((t) => t.involvesUser) || null;
      if (qTie && qTie.winnerId != null && qTie.winnerId !== userTeamId) {
        wcEliminatedPhase = 'Cuartos de Final';
      }
    }
  }

  const userGroup = (wcComp?.groups || []).find(
    (g: any) => Array.isArray(g.teamIds) && userTeamId != null && g.teamIds.includes(userTeamId)
  ) || null;
  const groupSchedule = userGroup ? generateLeagueSchedule(getWcGroupTeams(wcComp, userGroup), false) : [];

  const fallbackRival = (name: string) => ({
    name,
    color1: '#0f766e',
    color2: '#14b8a6',
    isFlag: true
  });

  const resolveLoggedRival = (logEntry: any) => {
    const rivalName = typeof logEntry.rival === 'string' ? logEntry.rival : logEntry.rival?.name;
    const rivalId = typeof logEntry.rival === 'object' ? logEntry.rival?.id : undefined;
    return (
      wcTeams.find((t: any) => (rivalId != null && t.id === rivalId) || (rivalName && t.name === rivalName)) ||
      fallbackRival(rivalName || 'Selección Rival')
    );
  };

  const slots: Array<{
    slotIdx: number;
    weekNum: number;
    wcCategory: 'GRUPOS' | 'ELIMINATORIAS';
    wcPhase: 'groups' | 'Octavos' | 'Cuartos' | 'Semis' | 'TercerPuesto' | 'Final';
    shortLabel: string;
    phaseLabel: string;
  }> = [
    { slotIdx: 0, weekNum: WORLD_CUP_MATCH_WEEKS[0] ?? 5, wcCategory: 'GRUPOS', wcPhase: 'groups', shortLabel: 'Grupos J1', phaseLabel: 'Fase de Grupos (J1)' },
    { slotIdx: 1, weekNum: WORLD_CUP_MATCH_WEEKS[1] ?? 13, wcCategory: 'GRUPOS', wcPhase: 'groups', shortLabel: 'Grupos J2', phaseLabel: 'Fase de Grupos (J2)' },
    { slotIdx: 2, weekNum: WORLD_CUP_MATCH_WEEKS[2] ?? 21, wcCategory: 'GRUPOS', wcPhase: 'groups', shortLabel: 'Grupos J3', phaseLabel: 'Fase de Grupos (J3)' },
    { slotIdx: 3, weekNum: WORLD_CUP_MATCH_WEEKS[3] ?? 29, wcCategory: 'ELIMINATORIAS', wcPhase: 'Octavos', shortLabel: 'Octavos', phaseLabel: 'Octavos de Final' },
    { slotIdx: 4, weekNum: WORLD_CUP_MATCH_WEEKS[4] ?? 35, wcCategory: 'ELIMINATORIAS', wcPhase: 'Cuartos', shortLabel: 'Cuartos', phaseLabel: 'Cuartos de Final' },
    { slotIdx: 5, weekNum: WORLD_CUP_MATCH_WEEKS[5] ?? 41, wcCategory: 'ELIMINATORIAS', wcPhase: 'Semis', shortLabel: 'Semis', phaseLabel: 'Semifinales' },
    { slotIdx: 6, weekNum: WORLD_CUP_MATCH_WEEKS[6] ?? 42, wcCategory: 'ELIMINATORIAS', wcPhase: 'Final', shortLabel: 'Final / 3º', phaseLabel: 'Gran Final / 3º Puesto' }
  ];

  const monthsMap = new Map<string, any[]>();

  slots.forEach((slot) => {
    let shortLabel = slot.shortLabel;
    let phaseLabel = slot.phaseLabel;
    let wcPhase = slot.wcPhase;
    let isPlayed = false;
    let isEliminated = false;
    let isProbable = false;
    let isHome = slot.slotIdx % 2 === 0;
    let rival: any = null;
    let result: string | null = null;
    let scoreText: string | null = null;
    let gf: number | undefined;
    let ga: number | undefined;
    let repEarned: number | null = null;
    let peEarned: number | null = null;

    if (slot.wcCategory === 'GRUPOS') {
      const logEntry = groupLogs[slot.slotIdx];
      if (logEntry) {
        isPlayed = true;
        isHome = logEntry.isHome !== undefined ? Boolean(logEntry.isHome) : isHome;
        rival = resolveLoggedRival(logEntry);
        result = logEntry.result || null;
        gf = logEntry.gf;
        ga = logEntry.ga;
        scoreText = `${logEntry.gf} - ${logEntry.ga}`;
        repEarned = logEntry.rep ?? null;
        peEarned = logEntry.pe ?? null;
      } else {
        const roundMatches = groupSchedule[slot.slotIdx] || [];
        const fix = roundMatches.find(
          (m: any) => m && (m.homeId === userTeamId || m.awayId === userTeamId || m.hId === userTeamId || m.aId === userTeamId)
        );
        if (fix && userTeamId != null) {
          const hId = fix.homeId ?? fix.hId;
          const aId = fix.awayId ?? fix.aId;
          isHome = hId === userTeamId;
          const rivalId = isHome ? aId : hId;
          rival = wcTeams.find((t: any) => t.id === rivalId) || fallbackRival(`Rival Grupo J${slot.slotIdx + 1}`);
        } else {
          rival = fallbackRival(`Rival Grupo J${slot.slotIdx + 1}`);
        }
      }
    } else {
      if (wcEliminatedPhase) {
        if (
          wcEliminatedPhase === 'Fase de Grupos' ||
          (wcEliminatedPhase === 'Octavos de Final' && slot.slotIdx >= 4) ||
          (wcEliminatedPhase === 'Cuartos de Final' && slot.slotIdx >= 5)
        ) {
          isEliminated = true;
        }
      }

      let logEntry: any = null;
      let bracketTie: WcBracketTieView | null = null;

      if (slot.slotIdx === 6) {
        const finalLog = findKnockoutLog('Final');
        const tpLog = findKnockoutLog('TercerPuesto');
        const finalTie = bracketData?.final?.involvesUser ? bracketData.final : null;
        const tpTie = bracketData?.tercerPuesto?.involvesUser ? bracketData.tercerPuesto : null;
        if (finalLog || finalTie) {
          wcPhase = 'Final';
          shortLabel = 'Gran Final';
          phaseLabel = 'Gran Final';
          logEntry = finalLog;
          bracketTie = finalTie;
        } else if (tpLog || tpTie) {
          wcPhase = 'TercerPuesto';
          shortLabel = '3º Puesto';
          phaseLabel = 'Partido por el 3º Puesto';
          logEntry = tpLog;
          bracketTie = tpTie;
        }
      } else if (slot.wcPhase === 'Octavos') {
        logEntry = findKnockoutLog('Octavos');
        bracketTie = bracketData?.octavos.find((t) => t.involvesUser) || null;
      } else if (slot.wcPhase === 'Cuartos') {
        logEntry = findKnockoutLog('Cuartos');
        bracketTie = bracketData?.cuartos.find((t) => t.involvesUser) || null;
      } else if (slot.wcPhase === 'Semis') {
        logEntry = findKnockoutLog('Semis');
        bracketTie = bracketData?.semis.find((t) => t.involvesUser) || null;
      }

      if (!isEliminated) {
        if (logEntry) {
          isPlayed = true;
          isHome = logEntry.isHome !== undefined ? Boolean(logEntry.isHome) : isHome;
          rival = resolveLoggedRival(logEntry);
          result = logEntry.result || null;
          gf = logEntry.gf;
          ga = logEntry.ga;
          scoreText = `${logEntry.gf} - ${logEntry.ga}`;
          repEarned = logEntry.rep ?? null;
          peEarned = logEntry.pe ?? null;
        } else if (bracketTie && !bracketTie.isProjected && (bracketTie.homeTeam || bracketTie.awayTeam)) {
          isHome = bracketTie.homeTeam?.id === userTeamId;
          rival = (isHome ? bracketTie.awayTeam : bracketTie.homeTeam) || fallbackRival('Selección Rival');
        } else {
          isProbable = true;
          rival = fallbackRival('Por Determinar (según cuadro)');
        }
      }
    }

    const weekMeta = getSemanaCalendario(slot.weekNum);
    const monthName = (weekMeta?.mes || WC_DEFAULT_MONTH_BY_WEEK[slot.weekNum] || 'MUNDIAL').toUpperCase();
    if (!monthsMap.has(monthName)) {
      monthsMap.set(monthName, []);
    }

    monthsMap.get(monthName)!.push({
      weekNum: slot.weekNum,
      type: 'match',
      isSpecial: false,
      isWorldCup: true,
      isChampions: false,
      isEuropaLeague: false,
      wcCategory: slot.wcCategory,
      wcPhase,
      clPhaseLabel: phaseLabel,
      shortLabel,
      matchday: `WC-${slot.slotIdx + 1}`,
      isHome,
      rival: rival || fallbackRival('Selección Rival'),
      played: isPlayed,
      isEliminated,
      isProbable,
      eliminatedPhase: isEliminated ? wcEliminatedPhase : null,
      result,
      gf,
      ga,
      scoreText,
      repEarned,
      peEarned
    });
  });

  return Array.from(monthsMap.entries()).map(([monthName, items]) => ({
    monthName,
    items
  }));
};

export interface WorldCupPlayoffState {
  season: number;
  userTeam: any;
  rivalTeam: any;
  isSameConfederation: boolean;
  regionLabel: string;
  status: 'pending' | 'won' | 'lost';
  matchResult?: {
    userGoals: number;
    rivalGoals: number;
    penUser: number | null;
    penRival: number | null;
    penHistoryUser?: boolean[];
    penHistoryRival?: boolean[];
    userRolls?: { att: number; opp: number; def: number };
    rivalRolls?: { att: number; opp: number; def: number };
  } | null;
  fallbackOffers?: any[];
}

const WC_REGION_LABELS: Record<string, string> = {
  EU: 'UEFA (Europa)',
  SA: 'CONMEBOL (Sudamérica)',
  AF: 'CAF (África)',
  AS: 'AFC (Asia)',
  OC: 'OFC (Oceanía)',
  NA: 'CONCACAF (Norte y Centroamérica)'
};

export const pickWorldCupPlayoffRival = (wcTeams: any[], userTeam: any): any | null => {
  if (!Array.isArray(wcTeams) || wcTeams.length === 0) return null;
  const userNameLower = (userTeam?.name || '').trim().toLowerCase();
  const candidates = wcTeams.filter(
    (t) => t && (t.name || '').trim().toLowerCase() !== userNameLower
  );
  if (candidates.length === 0) return null;

  const userRegion = userTeam?.region || ALL_WORLD_CUP_TEAMS.find(
    (t) => t.name.toLowerCase() === userNameLower
  )?.region;

  const sameRegion = userRegion
    ? candidates.filter((t) => {
        const r = t.region || ALL_WORLD_CUP_TEAMS.find((x) => x.name.toLowerCase() === (t.name || '').toLowerCase())?.region;
        if (userRegion === 'AS' || userRegion === 'OC') return r === 'AS' || r === 'OC';
        return r === userRegion;
      })
    : [];

  const pool = sameRegion.length > 0 ? sameRegion : candidates;
  const sorted = [...pool].sort((a, b) => {
    const strA = (a.att || 0) + (a.opp || 0) + (a.def || 0);
    const strB = (b.att || 0) + (b.opp || 0) + (b.def || 0);
    if (strA !== strB) return strA - strB;
    return (a.name || '').localeCompare(b.name || '');
  });
  return sorted[0] ? { ...sorted[0] } : null;
};

export const replaceTeamInWorldCupDraw = (
  wcComp: any,
  outgoingTeamId: number,
  incomingTeam: any
): any => {
  if (!wcComp || !Array.isArray(wcComp.teams) || !incomingTeam) return wcComp;
  const idx = wcComp.teams.findIndex((t: any) => t?.id === outgoingTeamId);
  if (idx === -1) return wcComp;

  const prevSlot = wcComp.teams[idx];
  const resolvedCode = incomingTeam.code || getTeamCode(incomingTeam);
  const replacement = {
    ...prevSlot,
    id: outgoingTeamId,
    name: incomingTeam.name,
    code: resolvedCode,
    att: incomingTeam.att ?? prevSlot.att ?? 3,
    opp: incomingTeam.opp ?? prevSlot.opp ?? 3,
    def: incomingTeam.def ?? prevSlot.def ?? 3,
    color1: incomingTeam.color1 || prevSlot.color1 || '#0033a0',
    color2: incomingTeam.color2 || prevSlot.color2 || '#ffffff',
    isFlag: true,
    region: incomingTeam.region || prevSlot.region || 'EU',
    wcPot: incomingTeam.wcPot ?? resolveWcPot(incomingTeam) ?? prevSlot.wcPot,
    tier: computeCareerTierFromStats({
      att: incomingTeam.att ?? prevSlot.att ?? 3,
      opp: incomingTeam.opp ?? prevSlot.opp ?? 3,
      def: incomingTeam.def ?? prevSlot.def ?? 3
    }),
    p: 0,
    w: 0,
    d: 0,
    l: 0,
    gf: 0,
    ga: 0,
    pts: 0
  };

  const nextTeams = wcComp.teams.map((t: any) => (t?.id === outgoingTeamId ? replacement : t));
  return {
    ...wcComp,
    teams: nextTeams,
    careerTeamId: outgoingTeamId,
    userTeamId: outgoingTeamId,
    careerTeamName: replacement.name
  };
};

export const buildWorldCupPlayoffState = ({
  season,
  userTeam,
  wcComp
}: {
  season: number;
  userTeam: any;
  wcComp: any;
}): WorldCupPlayoffState | null => {
  if (!userTeam?.name || !Array.isArray(wcComp?.teams) || wcComp.teams.length === 0) {
    return null;
  }
  const userNameLower = userTeam.name.trim().toLowerCase();
  const alreadyQualified = wcComp.teams.some(
    (t: any) => (t?.name || '').trim().toLowerCase() === userNameLower
  );
  if (alreadyQualified) return null;

  const catalogMatch = ALL_WORLD_CUP_TEAMS.find((t) => t.name.toLowerCase() === userNameLower);
  const enrichedUserTeam = {
    ...catalogMatch,
    ...userTeam,
    isFlag: true,
    region: userTeam.region || catalogMatch?.region || 'EU',
    code: userTeam.code || catalogMatch?.code || getTeamCode(userTeam)
  };

  const rival = pickWorldCupPlayoffRival(wcComp.teams, enrichedUserTeam);
  if (!rival) return null;

  const rivalRegion = rival.region || ALL_WORLD_CUP_TEAMS.find((t) => t.name.toLowerCase() === (rival.name || '').toLowerCase())?.region;
  const isSameConfederation = Boolean(
    enrichedUserTeam.region &&
    rivalRegion &&
    (enrichedUserTeam.region === rivalRegion ||
      ((enrichedUserTeam.region === 'AS' || enrichedUserTeam.region === 'OC') && (rivalRegion === 'AS' || rivalRegion === 'OC')))
  );

  const regionLabel = isSameConfederation
    ? `Repechaje ${WC_REGION_LABELS[enrichedUserTeam.region] || 'Continental'}`
    : 'Repechaje Intercontinental';

  return {
    season,
    userTeam: enrichedUserTeam,
    rivalTeam: rival,
    isSameConfederation,
    regionLabel,
    status: 'pending',
    matchResult: null,
    fallbackOffers: []
  };
};


