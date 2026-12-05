import { clampRep } from './career';
import { FATIGUE_DEFAULT } from './careerFatigue';
import { MORALE_DEFAULT } from './careerMorale';

export type DilemmaCategory = 'locker' | 'press' | 'training' | 'board' | 'tunnel';

export interface DilemmaEffects {
  moraleDelta?: number;
  fatigueDelta?: number;
  peDelta?: number;
  repDelta?: number;
  boardMomentumDelta?: number;
  medicalImmunityWeeks?: number;
}

export interface DilemmaOption {
  id: 'A' | 'B';
  label: string;
  hint: string;
  effects: DilemmaEffects;
  outcomeText: string;
}

export interface CareerDilemmaTemplate {
  id: string;
  category: DilemmaCategory;
  tag: string;
  title: string;
  prompt: string;
  clubsOnly?: boolean;
  minFatigue?: number;
  maxMorale?: number;
  optionA: DilemmaOption;
  optionB: DilemmaOption;
}

export interface ActiveCareerDilemma {
  id: string;
  category: DilemmaCategory;
  tag: string;
  title: string;
  prompt: string;
  week: number;
  teamName: string;
  optionA: DilemmaOption;
  optionB: DilemmaOption;
  resolvedChoice?: 'A' | 'B' | null;
  resolvedText?: string | null;
  resolvedDeltas?: string[];
}

export const DILEMMA_COOLDOWN_WEEKS = 4;
export const DILEMMA_FIRST_ELIGIBLE_WEEK = 5;

export const CAREER_DILEMMA_CATALOG: CareerDilemmaTemplate[] = [
  {
    id: 'locker_captain_rest',
    category: 'locker',
    tag: 'Vestuario',
    title: 'El capitán pide bajar la carga',
    prompt: 'Los referentes de {teamName} notan las piernas cargadas tras el último partido y te piden aflojar el ritmo entre semana.',
    minFatigue: 40,
    optionA: {
      id: 'A',
      label: 'Conceder día regenerativo',
      hint: '-10% fatiga · -2% moral',
      effects: { fatigueDelta: -10, moraleDelta: -2 },
      outcomeText: 'El vestuario agradece el respiro físico, aunque pierdes algo de tensión competitiva.'
    },
    optionB: {
      id: 'B',
      label: 'Exigir sesión completa',
      hint: '+4% moral · +6% fatiga',
      effects: { moraleDelta: 4, fatigueDelta: 6 },
      outcomeText: 'El grupo responde con orgullo y mentalidad ganadora, aunque las piernas suman desgaste.'
    }
  },
  {
    id: 'locker_youth_minutes',
    category: 'locker',
    tag: 'Vestuario',
    title: 'Un joven pide paso en el grupo',
    prompt: 'Uno de los talentos emergentes de {teamName} viene destacando y espera una señal tuya ante todo el plantel.',
    optionA: {
      id: 'A',
      label: 'Respaldarlo frente al grupo',
      hint: '+5% moral · +1 PE',
      effects: { moraleDelta: 5, peDelta: 1 },
      outcomeText: 'El gesto ilusiona al vestuario y aporta energía fresca al proyecto deportivo.'
    },
    optionB: {
      id: 'B',
      label: 'Blindar la jerarquía actual',
      hint: '+1 apoyo directiva · -2% moral',
      effects: { boardMomentumDelta: 1, moraleDelta: -2 },
      outcomeText: 'Mantienes el orden interno sin sobresaltos, aunque parte del banco queda frío.'
    }
  },
  {
    id: 'locker_tactical_video',
    category: 'locker',
    tag: 'Vestuario',
    title: 'Doble sesión de pizarra y video',
    prompt: 'Tu cuerpo técnico propone encerrar al plantel de {teamName} para estudiar cada detalle del próximo rival.',
    optionA: {
      id: 'A',
      label: 'Encerrona táctica',
      hint: '+2 PE · +4% fatiga',
      effects: { peDelta: 2, fatigueDelta: 4 },
      outcomeText: 'El equipo afina automatismos y suma aprendizaje valioso para evolucionar la plantilla.'
    },
    optionB: {
      id: 'B',
      label: 'Despejar la cabeza del grupo',
      hint: '+4% moral · -4% fatiga',
      effects: { moraleDelta: 4, fatigueDelta: -4 },
      outcomeText: 'La charla distendida libera presión y deja al grupo más fresco de mente y piernas.'
    }
  },
  {
    id: 'press_rival_provocation',
    category: 'press',
    tag: 'Sala de prensa',
    title: 'Dardo del rival ante los micrófonos',
    prompt: 'La prensa te traslada unas declaraciones picantes cuestionando el estilo de juego de {teamName}.',
    optionA: {
      id: 'A',
      label: 'Responder con carácter',
      hint: '+5% moral · +0.3 rep · -1 directiva',
      effects: { moraleDelta: 5, repDelta: 0.3, boardMomentumDelta: -1 },
      outcomeText: 'Defiendes a tus jugadores sin filtro: el vestuario se enciende, aunque el palco frunce el ceño.'
    },
    optionB: {
      id: 'B',
      label: 'Elegancia y foco en el campo',
      hint: '+1 apoyo directiva · +2% moral',
      effects: { boardMomentumDelta: 1, moraleDelta: 2 },
      outcomeText: 'Proyectas temple institucional y evitas incendios innecesarios antes del partido.'
    }
  },
  {
    id: 'press_lineup_leak',
    category: 'press',
    tag: 'Sala de prensa',
    title: 'Rumores sobre dudas en el vestuario',
    prompt: 'Un medio local publica que existen dudas internas sobre el planteamiento de {teamName} en las últimas jornadas.',
    optionA: {
      id: 'A',
      label: 'Cerrar filas puertas adentro',
      hint: '+6% moral · -0.2 rep',
      effects: { moraleDelta: 6, repDelta: -0.2 },
      outcomeText: 'Proteges al grupo del ruido mediático y refuerzas la unión del vestuario.'
    },
    optionB: {
      id: 'B',
      label: 'Dar explicaciones públicas',
      hint: '+0.4 rep · +3% fatiga',
      effects: { repDelta: 0.4, fatigueDelta: 3 },
      outcomeText: 'Ganas respeto ante los medios con un discurso firme, aunque la semana se vuelve pesada.'
    }
  },
  {
    id: 'press_radio_spotlight',
    category: 'press',
    tag: 'Sala de prensa',
    title: 'Foco mediático sobre tu proyecto',
    prompt: 'Una tertulia deportiva pide analizar el momento actual de {teamName} y tu gestión desde el banquillo.',
    optionA: {
      id: 'A',
      label: 'Sacar pecho por el proyecto',
      hint: '+0.4 rep · +3% moral · +3% fatiga',
      effects: { repDelta: 0.4, moraleDelta: 3, fatigueDelta: 3 },
      outcomeText: 'Tu nombre gana eco en la categoría y refuerza la convicción del plantel.'
    },
    optionB: {
      id: 'B',
      label: 'Perfil bajo y trabajo silencioso',
      hint: '-5% fatiga · +1 apoyo directiva',
      effects: { fatigueDelta: -5, boardMomentumDelta: 1 },
      outcomeText: 'Aíslas al equipo de distracciones y la directiva valora tu serenidad.'
    }
  },
  {
    id: 'training_rain_finishing',
    category: 'training',
    tag: 'Entrenamiento',
    title: 'Diluvio en el campo de prácticas',
    prompt: 'Cae un aguacero intenso sobre la ciudad deportiva de {teamName}. Puedes mantener el ensayo fuerte o pasar a cubierto.',
    optionA: {
      id: 'A',
      label: 'Pulir definición bajo lluvia',
      hint: '+3 PE · +8% fatiga',
      effects: { peDelta: 3, fatigueDelta: 8 },
      outcomeText: 'Sesión durísima sobre césped pesado: el equipo afina pegada a costa de piernas.'
    },
    optionB: {
      id: 'B',
      label: 'Trabajo ligero bajo techo',
      hint: '-8% fatiga · +1 sem. prevención',
      effects: { fatigueDelta: -8, medicalImmunityWeeks: 1 },
      outcomeText: 'Evitas resbalones y sobrecargas musculares dejando al plantel más liviano.'
    }
  },
  {
    id: 'training_physio_alert',
    category: 'training',
    tag: 'Entrenamiento',
    title: 'Aviso del cuerpo médico',
    prompt: 'Los fisioterapeutas de {teamName} detectan fatiga acumulada en varios titulares antes del próximo compromiso.',
    minFatigue: 45,
    optionA: {
      id: 'A',
      label: 'Aplicar descarga médica',
      hint: '-12% fatiga · +2 sem. inmunidad · -1 PE',
      effects: { fatigueDelta: -12, medicalImmunityWeeks: 2, peDelta: -1 },
      outcomeText: 'El plan preventivo limpia la fatiga muscular y blinda físicamente al equipo.'
    },
    optionB: {
      id: 'B',
      label: 'Mantener ritmo competitivo',
      hint: '+2 PE · +3% moral · +7% fatiga',
      effects: { peDelta: 2, moraleDelta: 3, fatigueDelta: 7 },
      outcomeText: 'No levantas el pie del acelerador: el equipo gana ritmo táctico, pero sigue al límite.'
    }
  },
  {
    id: 'training_set_pieces',
    category: 'training',
    tag: 'Entrenamiento',
    title: 'Ensayo de balón parado',
    prompt: 'Tu auxiliar propone dedicar una hora extra a córners y faltas laterales antes de cerrar la semana de {teamName}.',
    optionA: {
      id: 'A',
      label: 'Repetir jugadas ensayadas',
      hint: '+2 PE · +5% fatiga',
      effects: { peDelta: 2, fatigueDelta: 5 },
      outcomeText: 'La pizarra de estrategia suma recursos concretos para destrabar partidos cerrados.'
    },
    optionB: {
      id: 'B',
      label: 'Cerrar con fútbol recreativo',
      hint: '+5% moral · -3% fatiga',
      effects: { moraleDelta: 5, fatigueDelta: -3 },
      outcomeText: 'Risas y buen ambiente en el césped: el vestuario llega suelto y unido.'
    }
  },
  {
    id: 'board_open_training',
    category: 'board',
    tag: 'Directiva',
    title: 'Jornada de puertas abiertas',
    prompt: 'La cúpula de {teamName} sugiere abrir la práctica al público para contagiar entusiasmo antes del fin de semana.',
    optionA: {
      id: 'A',
      label: 'Abrir las gradas a la afición',
      hint: '+1 apoyo directiva · +4% moral · +5% fatiga',
      effects: { boardMomentumDelta: 1, moraleDelta: 4, fatigueDelta: 5 },
      outcomeText: 'La hinchada empuja desde la grada y conecta de lleno con la directiva y el plantel.'
    },
    optionB: {
      id: 'B',
      label: 'Pedir privacidad total',
      hint: '-6% fatiga · -1 apoyo directiva',
      effects: { fatigueDelta: -6, boardMomentumDelta: -1 },
      outcomeText: 'Priorizas la calma deportiva del equipo aunque en el palco esperaban un guiño social.'
    }
  },
  {
    id: 'board_project_review',
    category: 'board',
    tag: 'Directiva',
    title: 'Reunión ejecutiva en el palco',
    prompt: 'Los dirigentes de {teamName} te citan para revisar prioridades entre el rendimiento inmediato y la evolución del club.',
    optionA: {
      id: 'A',
      label: 'Pedir recursos para mejorar',
      hint: '+3 PE · -1 apoyo directiva',
      effects: { peDelta: 3, boardMomentumDelta: -1 },
      outcomeText: 'Arrancas margen extra para trabajar la plantilla, aunque asumes mayor exigencia desde arriba.'
    },
    optionB: {
      id: 'B',
      label: 'Alinear discurso con la junta',
      hint: '+2 apoyo directiva · +0.2 rep',
      effects: { boardMomentumDelta: 2, repDelta: 0.2 },
      outcomeText: 'Sales fortalecido de la reunión con pleno respaldo institucional para las próximas fechas.'
    }
  },
  {
    id: 'board_sponsor_event',
    category: 'board',
    tag: 'Directiva',
    title: 'Compromiso con patrocinadores',
    prompt: 'Un socio comercial clave de {teamName} pide la presencia del plantel en un acto promocional entre jornadas.',
    clubsOnly: true,
    optionA: {
      id: 'A',
      label: 'Cumplir con el acto del club',
      hint: '+2 PE · +0.3 rep · +6% fatiga',
      effects: { peDelta: 2, repDelta: 0.3, fatigueDelta: 6 },
      outcomeText: 'El club agradece el compromiso comercial y libera fondos útiles para tu gestión.'
    },
    optionB: {
      id: 'B',
      label: 'Excusar al plantel y descansar',
      hint: '-7% fatiga · -1 apoyo directiva',
      effects: { fatigueDelta: -7, boardMomentumDelta: -1 },
      outcomeText: 'Proteges las piernas de tus titulares, aunque el área comercial toma nota.'
    }
  },
  {
    id: 'tunnel_battle_speech',
    category: 'tunnel',
    tag: 'Túnel de vestuarios',
    title: 'Última charla antes de saltar',
    prompt: 'El estadio ruge al fondo del túnel y los jugadores de {teamName} esperan tu tono final para encarar esta semana.',
    optionA: {
      id: 'A',
      label: 'Arenga eléctrica al límite',
      hint: '+6% moral · +4% fatiga',
      effects: { moraleDelta: 6, fatigueDelta: 4 },
      outcomeText: 'El equipo sale mordiendo desde el primer balón con la adrenalina por las nubes.'
    },
    optionB: {
      id: 'B',
      label: 'Calma táctica y cabeza fría',
      hint: '+2% moral · -4% fatiga',
      effects: { moraleDelta: 2, fatigueDelta: -4 },
      outcomeText: 'Contienes los nervios previos y ayudas a dosificar esfuerzos desde el arranque.'
    }
  },
  {
    id: 'tunnel_hostile_crowd',
    category: 'tunnel',
    tag: 'Túnel de vestuarios',
    title: 'Ambiente de máxima presión',
    prompt: 'La semana viene cargada de expectativas y la grada exige ver personalidad en cada pelota dividida de {teamName}.',
    optionA: {
      id: 'A',
      label: 'Asumir tú toda la presión',
      hint: '+4% moral · +0.3 rep',
      effects: { moraleDelta: 4, repDelta: 0.3 },
      outcomeText: 'Quitas peso de los hombros del grupo y proyectas liderazgo de banquillo.'
    },
    optionB: {
      id: 'B',
      label: 'Exigir intensidad física total',
      hint: '+2 PE · +5% fatiga',
      effects: { peDelta: 2, fatigueDelta: 5 },
      outcomeText: 'El equipo eleva el listón competitivo y saca rédito deportivo del pulso semanal.'
    }
  },
  {
    id: 'tunnel_late_tweak',
    category: 'tunnel',
    tag: 'Túnel de vestuarios',
    title: 'Detalle táctico de última hora',
    prompt: 'Detectas un ajuste posible en el emparejamiento rival justo cuando {teamName} prepara la salida al césped.',
    optionA: {
      id: 'A',
      label: 'Corregir marcas al detalle',
      hint: '+2 PE · +1 apoyo directiva · +3% fatiga',
      effects: { peDelta: 2, boardMomentumDelta: 1, fatigueDelta: 3 },
      outcomeText: 'Tu lectura de último minuto suma recursos tácticos y convence a la cúpula.'
    },
    optionB: {
      id: 'B',
      label: 'Confiar en el plan trabajado',
      hint: '+4% moral · -3% fatiga',
      effects: { moraleDelta: 4, fatigueDelta: -3 },
      outcomeText: 'Refuerzas la confianza en lo entrenado sin sobrecargar la cabeza del plantel.'
    }
  }
];

function formatPrompt(text: string, teamName: string): string {
  return text.replace(/\{teamName\}/g, teamName || 'tu equipo');
}

export function formatDilemmaDeltaBadges(effects: DilemmaEffects): string[] {
  const badges: string[] = [];
  if (effects.moraleDelta) {
    badges.push(`${effects.moraleDelta > 0 ? '+' : ''}${effects.moraleDelta}% Moral`);
  }
  if (effects.fatigueDelta) {
    badges.push(`${effects.fatigueDelta > 0 ? '+' : ''}${effects.fatigueDelta}% Fatiga`);
  }
  if (effects.peDelta) {
    badges.push(`${effects.peDelta > 0 ? '+' : ''}${effects.peDelta} PE`);
  }
  if (effects.repDelta) {
    badges.push(`${effects.repDelta > 0 ? '+' : ''}${effects.repDelta} Rep`);
  }
  if (effects.boardMomentumDelta) {
    badges.push(`${effects.boardMomentumDelta > 0 ? '+' : ''}${effects.boardMomentumDelta} Directiva`);
  }
  if (effects.medicalImmunityWeeks && effects.medicalImmunityWeeks > 0) {
    badges.push(`+${effects.medicalImmunityWeeks} sem. inmunidad`);
  }
  return badges;
}

export function maybeGenerateCareerDilemma(params: {
  career: any;
  currentWeek: number;
  teamName: string;
  isNationalCareer?: boolean;
  hasBlockingModal?: boolean;
  rng?: () => number;
}): {
  dilemma: ActiveCareerDilemma | null;
  nextDilemmaWeek: number;
  lastDilemmaCheckedWeek: number;
} {
  const {
    career,
    currentWeek,
    teamName,
    isNationalCareer = false,
    hasBlockingModal = false,
    rng = Math.random
  } = params;

  const prevNextWeek = typeof career?.nextDilemmaWeek === 'number' ? career.nextDilemmaWeek : DILEMMA_FIRST_ELIGIBLE_WEEK;
  const prevCheckedWeek = typeof career?.lastDilemmaCheckedWeek === 'number' ? career.lastDilemmaCheckedWeek : 0;

  if (
    !career?.active ||
    career?.fired ||
    career?.activeDilemma ||
    career?.pendingDismissalModal ||
    career?.pendingUltimatumModal ||
    career?.pendingWcPlayoff ||
    hasBlockingModal
  ) {
    return {
      dilemma: career?.activeDilemma || null,
      nextDilemmaWeek: prevNextWeek,
      lastDilemmaCheckedWeek: prevCheckedWeek
    };
  }

  // Esperar al menos 2 partidos jugados en temporada y no evaluar dos veces en la misma semana
  const seasonMatches = Array.isArray(career?.seasonLog) ? career.seasonLog.length : 0;
  if (seasonMatches < 2 || currentWeek <= prevCheckedWeek || currentWeek < prevNextWeek || currentWeek >= 41) {
    return {
      dilemma: null,
      nextDilemmaWeek: prevNextWeek,
      lastDilemmaCheckedWeek: Math.max(prevCheckedWeek, currentWeek)
    };
  }

  const overdueWeeks = currentWeek - prevNextWeek;
  const triggerChance = overdueWeeks >= 2 ? 1 : overdueWeeks === 1 ? 0.8 : 0.55;
  if (rng() > triggerChance) {
    return {
      dilemma: null,
      nextDilemmaWeek: prevNextWeek,
      lastDilemmaCheckedWeek: currentWeek
    };
  }

  const currentFatigue = typeof career?.fatigue === 'number' ? career.fatigue : FATIGUE_DEFAULT;
  const currentMorale = typeof career?.morale === 'number' ? career.morale : MORALE_DEFAULT;
  const recentIds = new Set<string>(Array.isArray(career?.recentDilemmaIds) ? career.recentDilemmaIds : []);

  let pool = CAREER_DILEMMA_CATALOG.filter(item => {
    if (item.clubsOnly && isNationalCareer) return false;
    if (typeof item.minFatigue === 'number' && currentFatigue < item.minFatigue) return false;
    if (typeof item.maxMorale === 'number' && currentMorale > item.maxMorale) return false;
    return true;
  });

  const freshPool = pool.filter(item => !recentIds.has(item.id));
  if (freshPool.length > 0) pool = freshPool;
  if (pool.length === 0) pool = CAREER_DILEMMA_CATALOG.filter(item => !(item.clubsOnly && isNationalCareer));

  const pickedIdx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  const picked = pool[pickedIdx] || CAREER_DILEMMA_CATALOG[0];

  return {
    dilemma: {
      id: picked.id,
      category: picked.category,
      tag: picked.tag,
      title: picked.title,
      prompt: formatPrompt(picked.prompt, teamName),
      week: currentWeek,
      teamName: teamName || 'Tu Club',
      optionA: picked.optionA,
      optionB: picked.optionB,
      resolvedChoice: null,
      resolvedText: null,
      resolvedDeltas: []
    },
    nextDilemmaWeek: currentWeek + DILEMMA_COOLDOWN_WEEKS,
    lastDilemmaCheckedWeek: currentWeek
  };
}

export function applyCareerDilemmaChoice(
  career: any,
  choice: 'A' | 'B'
): any {
  const active: ActiveCareerDilemma | null = career?.activeDilemma || null;
  if (!active || active.resolvedChoice) return career;

  const pickedOption = choice === 'A' ? active.optionA : active.optionB;
  const fx = pickedOption.effects || {};

  const prevMorale = typeof career?.morale === 'number' ? career.morale : MORALE_DEFAULT;
  const nextMorale = Math.max(0, Math.min(100, prevMorale + (fx.moraleDelta || 0)));

  const prevFatigue = typeof career?.fatigue === 'number' ? career.fatigue : FATIGUE_DEFAULT;
  const nextFatigue = Math.max(0, Math.min(100, prevFatigue + (fx.fatigueDelta || 0)));

  const prevPe = typeof career?.pe === 'number' ? career.pe : 0;
  const nextPe = Math.max(0, prevPe + (fx.peDelta || 0));
  const nextSeasonPeEarned = (career?.seasonPeEarned || 0) + Math.max(0, fx.peDelta || 0);

  const prevRep = typeof career?.reputation === 'number' ? career.reputation : 10;
  const nextRep = fx.repDelta ? clampRep(prevRep + fx.repDelta) : prevRep;

  const prevMomentum = typeof career?.boardMoraleMomentum === 'number' ? career.boardMoraleMomentum : 0;
  const nextMomentum = Math.max(-4, Math.min(4, prevMomentum + (fx.boardMomentumDelta || 0)));

  const prevImmunity = typeof career?.medicalImmunityWeeks === 'number' ? career.medicalImmunityWeeks : 0;
  const nextImmunity = fx.medicalImmunityWeeks
    ? Math.max(prevImmunity, prevImmunity + fx.medicalImmunityWeeks)
    : prevImmunity;

  const resolvedDeltas = formatDilemmaDeltaBadges(fx);
  const prevRecent: string[] = Array.isArray(career?.recentDilemmaIds) ? career.recentDilemmaIds : [];
  const nextRecent = [active.id, ...prevRecent.filter(id => id !== active.id)].slice(0, 8);

  return {
    ...career,
    morale: nextMorale,
    fatigue: nextFatigue,
    pe: nextPe,
    seasonPeEarned: nextSeasonPeEarned,
    reputation: nextRep,
    boardMoraleMomentum: nextMomentum,
    medicalImmunityWeeks: nextImmunity,
    recentDilemmaIds: nextRecent,
    lastMoraleEvent: fx.moraleDelta
      ? {
          delta: nextMorale - prevMorale,
          reason: `Dilema DT (${pickedOption.label})`,
          source: 'dilemma'
        }
      : career.lastMoraleEvent,
    lastFatigueEvent: fx.fatigueDelta
      ? {
          delta: nextFatigue - prevFatigue,
          reason: `Dilema DT (${pickedOption.label})`,
          scoreAfter: nextFatigue
        }
      : career.lastFatigueEvent,
    activeDilemma: {
      ...active,
      resolvedChoice: choice,
      resolvedText: pickedOption.outcomeText,
      resolvedDeltas
    }
  };
}

export function attachWeeklyDilemmaIfEligible(
  nextCareer: any,
  currentWeek: number,
  fallbackTeamName: string,
  hasBlockingModal: boolean = false
): any {
  if (!nextCareer?.active || nextCareer?.fired) return nextCareer;
  const res = maybeGenerateCareerDilemma({
    career: nextCareer,
    currentWeek,
    teamName: nextCareer.teamName || fallbackTeamName || 'Tu Club',
    isNationalCareer: nextCareer.compId === 'C2',
    hasBlockingModal
  });
  return {
    ...nextCareer,
    activeDilemma: res.dilemma ?? nextCareer.activeDilemma ?? null,
    nextDilemmaWeek: res.nextDilemmaWeek,
    lastDilemmaCheckedWeek: res.lastDilemmaCheckedWeek
  };
}

