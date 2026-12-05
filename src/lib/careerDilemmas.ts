import { clampRep } from './career';
import { FATIGUE_DEFAULT } from './careerFatigue';
import { MORALE_DEFAULT, extractRecentStreakFromSeasonLog } from './careerMorale';
import { evaluateCareerBoardEventStep } from './careerBoardEvents';
import {
  computeStandingsPositionDeltas,
  type StandingsMovementDirection
} from './careerStandingsView';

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

export type DilemmaSituationalBlock = 'crisis' | 'final_stretch' | 'world_cup';

export interface CareerDilemmaTemplate {
  id: string;
  category: DilemmaCategory;
  tag: string;
  title: string;
  prompt: string;
  clubsOnly?: boolean;
  nationalOnly?: boolean;
  crisisOnly?: boolean;
  minFatigue?: number;
  maxMorale?: number;
  minWeek?: number;
  maxWeek?: number;
  minLossStreak?: number;
  minWinStreak?: number;
  requiresUltimatum?: boolean;
  situationalBlock?: DilemmaSituationalBlock;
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
      hint: '-14% fatiga · -6% moral',
      effects: { fatigueDelta: -14, moraleDelta: -6 },
      outcomeText: 'El vestuario agradece el respiro físico, aunque pierdes bastante tensión competitiva.'
    },
    optionB: {
      id: 'B',
      label: 'Exigir sesión completa',
      hint: '+8% moral · +11% fatiga',
      effects: { moraleDelta: 8, fatigueDelta: 11 },
      outcomeText: 'El grupo responde con orgullo y mentalidad ganadora, aunque las piernas suman un desgaste serio.'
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
      hint: '+8% moral · +3 PE · -1 directiva',
      effects: { moraleDelta: 8, peDelta: 3, boardMomentumDelta: -1 },
      outcomeText: 'El gesto ilusiona al vestuario y suma impulso al proyecto, aunque en el palco recelan del riesgo.'
    },
    optionB: {
      id: 'B',
      label: 'Blindar la jerarquía actual',
      hint: '+2 apoyo directiva · -6% moral',
      effects: { boardMomentumDelta: 2, moraleDelta: -6 },
      outcomeText: 'Mantienes el orden institucional sin sobresaltos, pero parte del vestuario queda tocada.'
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
      hint: '+4 PE · +9% fatiga',
      effects: { peDelta: 4, fatigueDelta: 9 },
      outcomeText: 'El equipo afina automatismos y suma aprendizaje fuerte para evolucionar la plantilla.'
    },
    optionB: {
      id: 'B',
      label: 'Despejar la cabeza del grupo',
      hint: '+8% moral · -8% fatiga · -1 PE',
      effects: { moraleDelta: 8, fatigueDelta: -8, peDelta: -1 },
      outcomeText: 'La charla distendida libera presión y deja al grupo más fresco, sacrificando trabajo táctico.'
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
      hint: '+9% moral · +1.0 rep · -2 directiva',
      effects: { moraleDelta: 9, repDelta: 1.0, boardMomentumDelta: -2 },
      outcomeText: 'Defiendes a tus jugadores sin filtro: el vestuario se enciende, pero la directiva se molesta en serio.'
    },
    optionB: {
      id: 'B',
      label: 'Elegancia y foco en el campo',
      hint: '+2 apoyo directiva · +0.6 rep · -4% moral',
      effects: { boardMomentumDelta: 2, repDelta: 0.6, moraleDelta: -4 },
      outcomeText: 'Proyectas temple institucional ante el palco, aunque el grupo esperaba una defensa más firme.'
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
      hint: '+9% moral · -0.8 rep',
      effects: { moraleDelta: 9, repDelta: -0.8 },
      outcomeText: 'Proteges al grupo del ruido mediático y blindas el vestuario, pagando desgaste ante la prensa.'
    },
    optionB: {
      id: 'B',
      label: 'Dar explicaciones públicas',
      hint: '+1.2 rep · +8% fatiga · -4% moral',
      effects: { repDelta: 1.2, fatigueDelta: 8, moraleDelta: -4 },
      outcomeText: 'Ganas respeto mediático con un discurso firme, aunque el vestuario queda expuesto y cansado.'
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
      hint: '+1.2 rep · +6% moral · +8% fatiga',
      effects: { repDelta: 1.2, moraleDelta: 6, fatigueDelta: 8 },
      outcomeText: 'Tu nombre gana peso en la categoría y refuerza la convicción del plantel a costa de ritmo.'
    },
    optionB: {
      id: 'B',
      label: 'Perfil bajo y trabajo silencioso',
      hint: '-10% fatiga · +2 apoyo directiva · -0.6 rep',
      effects: { fatigueDelta: -10, boardMomentumDelta: 2, repDelta: -0.6 },
      outcomeText: 'Aíslas al equipo de distracciones y convences a la junta, aunque cedes foco mediático.'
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
      hint: '+5 PE · +14% fatiga',
      effects: { peDelta: 5, fatigueDelta: 14 },
      outcomeText: 'Sesión durísima sobre césped pesado: el equipo suma progreso clave a costa de mucha carga.'
    },
    optionB: {
      id: 'B',
      label: 'Trabajo ligero bajo techo',
      hint: '-12% fatiga · +1 sem. prevención · -1 PE',
      effects: { fatigueDelta: -12, medicalImmunityWeeks: 1, peDelta: -1 },
      outcomeText: 'Evitas resbalones y sobrecargas musculares dejando al plantel liviano, cediendo margen táctico.'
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
      hint: '-16% fatiga · +2 sem. inmunidad · -2 PE',
      effects: { fatigueDelta: -16, medicalImmunityWeeks: 2, peDelta: -2 },
      outcomeText: 'El plan preventivo limpia la fatiga muscular y blinda al equipo, frenando la evolución semanal.'
    },
    optionB: {
      id: 'B',
      label: 'Mantener ritmo competitivo',
      hint: '+4 PE · +6% moral · +12% fatiga',
      effects: { peDelta: 4, moraleDelta: 6, fatigueDelta: 12 },
      outcomeText: 'No levantas el pie del acelerador: el equipo gana filo competitivo, pero queda al límite físico.'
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
      hint: '+4 PE · +10% fatiga',
      effects: { peDelta: 4, fatigueDelta: 10 },
      outcomeText: 'La pizarra de estrategia suma recursos de peso para destrabar partidos cerrados.'
    },
    optionB: {
      id: 'B',
      label: 'Cerrar con fútbol recreativo',
      hint: '+8% moral · -8% fatiga · -1 PE',
      effects: { moraleDelta: 8, fatigueDelta: -8, peDelta: -1 },
      outcomeText: 'Buen ambiente y piernas frescas en el césped, aunque dejas sin pulir la estrategia.'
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
      hint: '+2 apoyo directiva · +7% moral · +10% fatiga',
      effects: { boardMomentumDelta: 2, moraleDelta: 7, fatigueDelta: 10 },
      outcomeText: 'La hinchada empuja desde la grada y refuerza el proyecto, aunque el acto exige físicamente.'
    },
    optionB: {
      id: 'B',
      label: 'Pedir privacidad total',
      hint: '-11% fatiga · -2 apoyo directiva',
      effects: { fatigueDelta: -11, boardMomentumDelta: -2 },
      outcomeText: 'Proteges el descanso deportivo del equipo, pero en el palco no sienta nada bien el portazo.'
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
      hint: '+5 PE · -2 apoyo directiva',
      effects: { peDelta: 5, boardMomentumDelta: -2 },
      outcomeText: 'Arrancas recursos fuertes para potenciar la plantilla, asumiendo una exigencia máxima desde arriba.'
    },
    optionB: {
      id: 'B',
      label: 'Alinear discurso con la junta',
      hint: '+2 apoyo directiva · +0.8 rep · -5% moral',
      effects: { boardMomentumDelta: 2, repDelta: 0.8, moraleDelta: -5 },
      outcomeText: 'Sales blindado institucionalmente de la reunión, aunque el plantel percibe concesiones arriba.'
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
      hint: '+4 PE · +1.0 rep · +12% fatiga',
      effects: { peDelta: 4, repDelta: 1.0, fatigueDelta: 12 },
      outcomeText: 'El club capitaliza el compromiso comercial y ganas margen deportivo, a costa de fatigar al grupo.'
    },
    optionB: {
      id: 'B',
      label: 'Excusar al plantel y descansar',
      hint: '-12% fatiga · -2 apoyo directiva · -0.6 rep',
      effects: { fatigueDelta: -12, boardMomentumDelta: -2, repDelta: -0.6 },
      outcomeText: 'Proteges las piernas de tus titulares, aunque tanto la directiva como el entorno comercial pasan factura.'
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
      hint: '+10% moral · +9% fatiga',
      effects: { moraleDelta: 10, fatigueDelta: 9 },
      outcomeText: 'El equipo sale mordiendo desde el primer balón con la moral disparada, aunque gasta energía extra.'
    },
    optionB: {
      id: 'B',
      label: 'Calma táctica y cabeza fría',
      hint: '-9% fatiga · +4% moral · -1 PE',
      effects: { fatigueDelta: -9, moraleDelta: 4, peDelta: -1 },
      outcomeText: 'Contienes los nervios previos y ahorras piernas desde el arranque, jugando más conservador.'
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
      hint: '+8% moral · +1.0 rep · -1 directiva',
      effects: { moraleDelta: 8, repDelta: 1.0, boardMomentumDelta: -1 },
      outcomeText: 'Quitas peso al vestuario y proyectas liderazgo, aunque expones tu crédito ante el palco.'
    },
    optionB: {
      id: 'B',
      label: 'Exigir intensidad física total',
      hint: '+4 PE · +11% fatiga',
      effects: { peDelta: 4, fatigueDelta: 11 },
      outcomeText: 'El equipo eleva el listón competitivo y saca rédito deportivo pagando un peaje físico alto.'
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
      hint: '+4 PE · +1 apoyo directiva · +8% fatiga',
      effects: { peDelta: 4, boardMomentumDelta: 1, fatigueDelta: 8 },
      outcomeText: 'Tu lectura de último minuto suma recursos tácticos reales aunque carga mental y físicamente al once.'
    },
    optionB: {
      id: 'B',
      label: 'Confiar en el plan trabajado',
      hint: '+8% moral · -8% fatiga · -1 PE',
      effects: { moraleDelta: 8, fatigueDelta: -8, peDelta: -1 },
      outcomeText: 'Refuerzas la confianza en el grupo y sueltas piernas, renunciando a ajustes de pizarra.'
    }
  },
  {
    id: 'training_cold_gale',
    category: 'training',
    tag: 'Entrenamiento · Clima',
    title: 'Temporal de frío y viento cruzado',
    prompt: 'Rachas heladas y viento intenso complican la semana de {teamName}. Decides si adaptar la práctica al aire libre o resguardar al grupo.',
    optionA: {
      id: 'A',
      label: 'Ensayar balones divididos al viento',
      hint: '+4 PE · +5% moral · +12% fatiga',
      effects: { peDelta: 4, moraleDelta: 5, fatigueDelta: 12 },
      outcomeText: 'El grupo se curte ante el temporal y suma oficio competitivo, pero termina muy exigido.'
    },
    optionB: {
      id: 'B',
      label: 'Activación corta y baño térmico',
      hint: '-12% fatiga · +1 sem. prevención · -1 PE',
      effects: { fatigueDelta: -12, medicalImmunityWeeks: 1, peDelta: -1 },
      outcomeText: 'Proteges la musculatura del frío extremo y llegas entero, a cambio de menos ensayo en cancha.'
    }
  },
  {
    id: 'locker_crisis_tension',
    category: 'locker',
    tag: 'Situación · Crisis',
    title: 'Tensión máxima en el vestuario',
    prompt: 'Los últimos tropiezos pesan en {teamName} y las miradas buscan respuestas inmediatas. No hay salida cómoda: toca elegir qué costo asumir.',
    crisisOnly: true,
    situationalBlock: 'crisis',
    optionA: {
      id: 'A',
      label: 'Asumir la culpa y blindar al plantel',
      hint: '+10% moral · -2 directiva · -1.0 rep',
      effects: { moraleDelta: 10, boardMomentumDelta: -2, repDelta: -1.0 },
      outcomeText: 'Absorbes toda la crítica: el vestuario respira y se une, pero la directiva y tu cartel pagan el golpe.'
    },
    optionB: {
      id: 'B',
      label: 'Apretar al grupo y exigir reacción',
      hint: '+2 directiva · +3 PE · -9% moral · +8% fatiga',
      effects: { boardMomentumDelta: 2, peDelta: 3, moraleDelta: -9, fatigueDelta: 8 },
      outcomeText: 'Marcas autoridad ante la cúpula y ajustas la pizarra, aunque el vestuario queda muy tocado.'
    }
  },
  {
    id: 'tunnel_final_stretch',
    category: 'tunnel',
    tag: 'Situación · Recta final',
    title: 'Cada punto vale una temporada',
    prompt: 'Llegas al tramo decisivo del calendario con {teamName}. El margen de error desaparece y todo el club siente el peso del cierre.',
    clubsOnly: true,
    minWeek: 28,
    situationalBlock: 'final_stretch',
    optionA: {
      id: 'A',
      label: 'Apostar todo al pulso competitivo',
      hint: '+9% moral · +3 PE · +12% fatiga',
      effects: { moraleDelta: 9, peDelta: 3, fatigueDelta: 12 },
      outcomeText: 'Enciendes la ambición del plantel para el sprint final aunque las piernas paguen un peaje pesado.'
    },
    optionB: {
      id: 'B',
      label: 'Dosificar cargas y enfriar la cabeza',
      hint: '-14% fatiga · +2 directiva · -6% moral',
      effects: { fatigueDelta: -14, boardMomentumDelta: 2, moraleDelta: -6 },
      outcomeText: 'Priorizas llegar fresco a las últimas jornadas con aval del club, cediendo chispa anímica.'
    }
  },
  {
    id: 'press_worldcup_camp',
    category: 'press',
    tag: 'Situación · Mundial',
    title: 'Todo un país mira la concentración',
    prompt: 'Los focos internacionales rodean el campamento de {teamName} en pleno torneo. Cada mensaje tuyo marca el pulso de la afición.',
    nationalOnly: true,
    situationalBlock: 'world_cup',
    optionA: {
      id: 'A',
      label: 'Búnker cerrado y foco táctico',
      hint: '+4 PE · -10% fatiga · -0.9 rep',
      effects: { peDelta: 4, fatigueDelta: -10, repDelta: -0.9 },
      outcomeText: 'Aíslas a la selección del ruido mediático para pulir detalles y recuperar energía, pagando desgaste externo.'
    },
    optionB: {
      id: 'B',
      label: 'Comparecer y encender la ilusión',
      hint: '+10% moral · +1.5 rep · +10% fatiga',
      effects: { moraleDelta: 10, repDelta: 1.5, fatigueDelta: 10 },
      outcomeText: 'Tu discurso conecta con el país y dispara la moral y tu prestigio, a costa de desgaste extra.'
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

export type CurrentDecisionStatTone = 'good' | 'neutral' | 'warn' | 'bad';

export interface CurrentDecisionStat {
  key: 'morale' | 'fatigue' | 'pe' | 'rep' | 'board' | 'immunity' | 'contract';
  label: string;
  value: string;
  tone: CurrentDecisionStatTone;
}

export function buildCurrentDecisionStats(params: {
  career: any;
  effectsList: Array<DilemmaEffects | null | undefined>;
  boardConfidenceScore?: number | null;
  extendsContract?: boolean;
  currentSeason?: number;
}): CurrentDecisionStat[] {
  const {
    career,
    effectsList,
    boardConfidenceScore = null,
    extendsContract = false,
    currentSeason
  } = params;

  if (!career || !Array.isArray(effectsList) || effectsList.length === 0) {
    return [];
  }

  const hasMorale = effectsList.some(fx => Boolean(fx?.moraleDelta));
  const hasFatigue = effectsList.some(fx => Boolean(fx?.fatigueDelta));
  const hasPe = effectsList.some(fx => Boolean(fx?.peDelta));
  const hasRep = effectsList.some(fx => Boolean(fx?.repDelta));
  const hasBoard = effectsList.some(fx => Boolean(fx?.boardMomentumDelta));
  const hasImmunity = effectsList.some(fx => Boolean(fx?.medicalImmunityWeeks));

  const stats: CurrentDecisionStat[] = [];

  if (hasMorale) {
    const morale = Math.max(
      0,
      Math.min(100, Math.round(typeof career?.morale === 'number' ? career.morale : MORALE_DEFAULT))
    );
    stats.push({
      key: 'morale',
      label: 'Moral',
      value: `${morale}%`,
      tone: morale >= 75 ? 'good' : morale >= 50 ? 'neutral' : morale >= 30 ? 'warn' : 'bad'
    });
  }

  if (hasFatigue) {
    const fatigue = Math.max(
      0,
      Math.min(100, Math.round(typeof career?.fatigue === 'number' ? career.fatigue : FATIGUE_DEFAULT))
    );
    stats.push({
      key: 'fatigue',
      label: 'Fatiga',
      value: `${fatigue}%`,
      tone: fatigue <= 25 ? 'good' : fatigue <= 50 ? 'neutral' : fatigue <= 75 ? 'warn' : 'bad'
    });
  }

  if (hasPe) {
    const pe = Math.max(0, Math.round(typeof career?.pe === 'number' ? career.pe : 0));
    stats.push({
      key: 'pe',
      label: 'PE',
      value: `${pe} PE`,
      tone: pe > 0 ? 'good' : 'neutral'
    });
  }

  if (hasRep) {
    const repRaw = typeof career?.reputation === 'number' ? career.reputation : 10;
    const repNum = Number(repRaw.toFixed(1));
    stats.push({
      key: 'rep',
      label: 'Rep.',
      value: String(repNum),
      tone: repNum >= 60 ? 'good' : repNum >= 25 ? 'neutral' : 'warn'
    });
  }

  if (hasBoard) {
    const momentum =
      typeof career?.boardMoraleMomentum === 'number' ? Math.round(career.boardMoraleMomentum) : 0;
    const momentumTag = momentum !== 0 ? ` (${momentum > 0 ? `+${momentum}` : momentum})` : '';
    if (typeof boardConfidenceScore === 'number' && Number.isFinite(boardConfidenceScore)) {
      const score = Math.max(0, Math.min(100, Math.round(boardConfidenceScore)));
      stats.push({
        key: 'board',
        label: 'Directiva',
        value: `${score}%${momentumTag}`,
        tone: score >= 70 ? 'good' : score >= 50 ? 'neutral' : score >= 35 ? 'warn' : 'bad'
      });
    } else {
      stats.push({
        key: 'board',
        label: 'Directiva',
        value: momentum > 0 ? `+${momentum}` : String(momentum),
        tone: momentum > 0 ? 'good' : momentum === 0 ? 'neutral' : momentum >= -2 ? 'warn' : 'bad'
      });
    }
  }

  if (hasImmunity) {
    const immunity = Math.max(
      0,
      Math.round(typeof career?.medicalImmunityWeeks === 'number' ? career.medicalImmunityWeeks : 0)
    );
    stats.push({
      key: 'immunity',
      label: 'Inmunidad',
      value: `${immunity} sem.`,
      tone: immunity > 0 ? 'good' : 'neutral'
    });
  }

  if (extendsContract) {
    const seasonNum = typeof currentSeason === 'number' && currentSeason > 0 ? currentSeason : 1;
    const startSeason = typeof career?.contractStart === 'number' ? career.contractStart : seasonNum;
    const totalSeasons = typeof career?.contractSeasons === 'number' ? career.contractSeasons : 3;
    const seasonsLeft = Math.max(0, startSeason + totalSeasons - seasonNum);
    stats.push({
      key: 'contract',
      label: 'Contrato',
      value: `${seasonsLeft} ${seasonsLeft === 1 ? 'temp.' : 'temps.'}`,
      tone: seasonsLeft >= 2 ? 'good' : seasonsLeft === 1 ? 'warn' : 'bad'
    });
  }

  return stats;
}

export interface LastMatchSummary {
  result: 'W' | 'D' | 'L';
  scoreLabel: string;
  rival: string;
  venueLabel?: 'Casa' | 'Fuera';
  competitionLabel?: string;
}

export function extractLastMatchSummary(career: any): LastMatchSummary | null {
  const log = Array.isArray(career?.seasonLog) ? career.seasonLog : [];
  const entry = log.find((item: any) => {
    if (!item || typeof item !== 'object') return false;
    if (item.rival === 'UEFA' && !item.homeName && !item.awayName) return false;
    return item.result === 'W' || item.result === 'D' || item.result === 'L';
  });

  if (!entry) return null;

  const gf = typeof entry.gf === 'number' ? entry.gf : null;
  const ga = typeof entry.ga === 'number' ? entry.ga : null;
  let scoreLabel = gf !== null && ga !== null ? `${gf}-${ga}` : '';

  if (entry.penH != null && entry.penA != null && typeof entry.isHome === 'boolean') {
    const myPen = entry.isHome ? entry.penH : entry.penA;
    const rivalPen = entry.isHome ? entry.penA : entry.penH;
    scoreLabel = scoreLabel ? `${scoreLabel} (${myPen}-${rivalPen} p.)` : `${myPen}-${rivalPen} p.`;
  }

  const rival = typeof entry.rival === 'string' && entry.rival.trim()
    ? entry.rival.trim()
    : 'Rival';

  const venueLabel = typeof entry.isHome === 'boolean'
    ? (entry.isHome ? 'Casa' : 'Fuera')
    : undefined;

  let competitionLabel: string | undefined;
  if (entry.isChampions) competitionLabel = 'UCL';
  else if (entry.isEuropaLeague || entry.isUel) competitionLabel = 'UEL';
  else if (entry.isNationalCup || entry.isNc) competitionLabel = 'Copa';
  else if (entry.isWorldCup) competitionLabel = 'Mundial';
  else if (typeof entry.matchday === 'number') competitionLabel = `J${entry.matchday}`;
  else if (typeof entry.matchday === 'string' && entry.matchday.trim()) {
    competitionLabel = entry.matchday.trim();
  }

  return {
    result: entry.result,
    scoreLabel,
    rival,
    venueLabel,
    competitionLabel
  };
}

export interface DilemmaTablePosition {
  position: number;
  totalTeams: number;
  direction: StandingsMovementDirection;
  delta: number;
}

export function extractDilemmaTablePosition(params: {
  career: any;
  comps: Record<string, any> | null | undefined;
}): DilemmaTablePosition | null {
  const { career, comps } = params;
  if (!career?.active || !career?.compId || career.compId === 'C2' || career.teamId == null) {
    return null;
  }
  const comp = comps?.[career.compId];
  if (!comp) return null;

  const rawTeams =
    career.div === 3
      ? comp?.teams3
      : career.div === 2
        ? comp?.teams2
        : comp?.teams;
  if (!Array.isArray(rawTeams) || rawTeams.length === 0) return null;

  const standings = [...rawTeams].sort(
    (a: any, b: any) =>
      ((b?.pts || 0) - (a?.pts || 0)) ||
      (((b?.gf || 0) - (b?.ga || 0)) - ((a?.gf || 0) - (a?.ga || 0))) ||
      ((b?.gf || 0) - (a?.gf || 0)) ||
      String(a?.name || '').localeCompare(String(b?.name || ''))
  );

  const posIdx = standings.findIndex((t: any) => t?.id === career.teamId);
  if (posIdx < 0) return null;

  const leagueHistory =
    career.div === 3
      ? comp?.history3
      : career.div === 2
        ? comp?.history2
        : comp?.history;

  const deltas = computeStandingsPositionDeltas(
    standings,
    Array.isArray(leagueHistory) ? leagueHistory : []
  );
  const move = deltas[String(career.teamId)];
  const delta = typeof move?.delta === 'number' ? move.delta : 0;
  const direction: StandingsMovementDirection =
    move?.direction ?? (delta > 0 ? 'up' : delta < 0 ? 'down' : 'same');

  return {
    position: posIdx + 1,
    totalTeams: standings.length,
    direction,
    delta
  };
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
  const { streakWinsBefore, streakLossesBefore } = extractRecentStreakFromSeasonLog(career?.seasonLog || []);
  const hasUltimatum = Boolean(career?.activeUltimatum);
  const isCrisis = streakLossesBefore >= 2 || currentMorale <= 42 || hasUltimatum;
  const recentIds = new Set<string>(Array.isArray(career?.recentDilemmaIds) ? career.recentDilemmaIds : []);

  let pool = CAREER_DILEMMA_CATALOG.filter(item => {
    if (item.clubsOnly && isNationalCareer) return false;
    if (item.nationalOnly && !isNationalCareer) return false;
    if (item.crisisOnly && !isCrisis) return false;
    if (typeof item.minFatigue === 'number' && currentFatigue < item.minFatigue) return false;
    if (typeof item.maxMorale === 'number' && currentMorale > item.maxMorale) return false;
    if (typeof item.minWeek === 'number' && currentWeek < item.minWeek) return false;
    if (typeof item.maxWeek === 'number' && currentWeek > item.maxWeek) return false;
    if (typeof item.minLossStreak === 'number' && streakLossesBefore < item.minLossStreak) return false;
    if (typeof item.minWinStreak === 'number' && streakWinsBefore < item.minWinStreak) return false;
    if (item.requiresUltimatum && !hasUltimatum) return false;
    return true;
  });

  const freshPool = pool.filter(item => !recentIds.has(item.id));
  if (freshPool.length > 0) pool = freshPool;

  const freshSituationalPool = freshPool.filter(item => Boolean(item.situationalBlock));
  if (freshSituationalPool.length > 0) {
    pool = freshSituationalPool;
  }

  if (pool.length === 0) {
    pool = CAREER_DILEMMA_CATALOG.filter(
      item => !(item.clubsOnly && isNationalCareer) && !(item.nationalOnly && !isNationalCareer)
    );
  }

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
  const resolvedTeamName = nextCareer.teamName || fallbackTeamName || 'Tu Club';
  const isNationalCareer = nextCareer.compId === 'C2';
  const res = maybeGenerateCareerDilemma({
    career: nextCareer,
    currentWeek,
    teamName: resolvedTeamName,
    isNationalCareer,
    hasBlockingModal: hasBlockingModal || Boolean(nextCareer?.pendingBoardEvent)
  });
  const withDilemma = {
    ...nextCareer,
    activeDilemma: res.dilemma ?? nextCareer.activeDilemma ?? null,
    nextDilemmaWeek: res.nextDilemmaWeek,
    lastDilemmaCheckedWeek: res.lastDilemmaCheckedWeek
  };
  return evaluateCareerBoardEventStep({
    career: withDilemma,
    currentWeek,
    teamName: resolvedTeamName,
    isNationalCareer,
    hasBlockingModal: hasBlockingModal || Boolean(withDilemma.activeDilemma)
  });
}

