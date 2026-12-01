import React, { useEffect, useState } from 'react';
import {
  X,
  BookOpen,
  Calendar,
  Dices,
  Sliders,
  Play,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  Shield as ShieldIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useBackHandler } from '@/lib/backNavigation';

export type RulesIconKey =
  | 'about'
  | 'competitions'
  | 'dice'
  | 'controls'
  | 'howToPlay'
  | 'careerSystems'
  | 'tips';

export interface RulesDetailCard {
  heading: string;
  body?: string;
  bullets?: string[];
  rows?: Array<{ label: string; value: string; highlight?: boolean }>;
  note?: string;
}

export interface RulesSection {
  id: string;
  number: string;
  title: string;
  shortDesc: string;
  icon: RulesIconKey;
  accentClass: string;
  badgeClass: string;
  cards: RulesDetailCard[];
}

export const WELCOME_RULES_SECTIONS: RulesSection[] = [
  {
    id: 'que-es',
    number: '01',
    title: '¿Qué es Dice Simulation?',
    shortDesc: 'Simulador futbolístico 100% offline, ranuras y personalización.',
    icon: 'about',
    accentClass: 'text-emerald-300 border-emerald-400/35 bg-emerald-500/15',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
    cards: [
      {
        heading: 'Concepto del Juego',
        body: 'Dice Simulation (SimulaciónHub - Dice Football) es un simulador estratégico de fútbol basado en dados (1D6), gestión de ligas y copas internacionales, y un completo Modo Carrera de Director Técnico (DT).'
      },
      {
        heading: 'Características Clave',
        bullets: [
          '100% Offline y Local: todas las simulaciones, tablas, calendarios, historial y palmarés se ejecutan y guardan automáticamente en tu dispositivo sin requerir Internet.',
          '3 Ranuras de Guardado: mantén hasta 3 partidas independientes (Ranura 1, 2 y 3) desde el menú Cargar Partida.',
          'Audio y Personalización: incluye reproductor de música de estadio, efectos de sonido (SFX) y un Editor de Equipos en Configuración para ajustar nombres, escudos, colores y atributos.'
        ]
      }
    ]
  },
  {
    id: 'competiciones',
    number: '02',
    title: 'Competiciones y Calendario',
    shortDesc: '8 ligas (1ª y 2ª Div.), Champions, Europa League, Mundial y 42 semanas.',
    icon: 'competitions',
    accentClass: 'text-amber-300 border-amber-400/35 bg-amber-500/15',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
    cards: [
      {
        heading: '8 Ligas Nacionales (1ª y 2ª División)',
        body: 'Cada país cuenta con 1ª y 2ª División (18 o 20 clubes según campeonato) a doble vuelta:',
        bullets: [
          'LaLiga (España), Premier League (Inglaterra), Serie A (Italia), Bundesliga (Alemania), Eredivisie (Países Bajos), Ligue 1 (Francia), Miscelánea (Portugal y otros) y Miscelánea B (Resto de Europa).',
          'Ascensos y descensos: los 3 últimos de 1ª División descienden y los 3 primeros de 2ª División ascienden.',
          'Desempate oficial: Puntos (PTS) → Diferencia de Goles (DG) → Goles a Favor (GF).'
        ]
      },
      {
        heading: 'Copas Internacionales',
        bullets: [
          'UEFA Champions League (32 clubes): clasifica el Top 4 de cada 1ª División. 8 grupos (A–H) y eliminatorias hasta la Final.',
          'UEFA Europa League (24 clubes): eliminatoria pura desde Dieciseisavos (Ida y Vuelta) con 16 clubes (5º al 8º de LaLiga, Serie A, Premier y Bundesliga) más 8 repescados de Champions (3º de grupo) que entran en Octavos.',
          'Copa del Mundo FIFA (32 selecciones): 8 grupos (A–H) con reglas continentales y fase eliminatoria. En Carrera DT también puedes dirigir selecciones.'
        ]
      },
      {
        heading: 'Calendario de 42 Semanas y Mercado',
        rows: [
          { label: 'Duración total', value: '42 semanas oficiales (Agosto a Mayo/Junio)' },
          { label: 'Mercado de Verano', value: 'Semanas 1 y 2 (Pretemporada)', highlight: true },
          { label: 'Mercado de Invierno', value: 'Semanas 21 a 24 (Mitad de curso)', highlight: true }
        ]
      }
    ]
  },
  {
    id: 'motor-dados',
    number: '03',
    title: 'Motor de Dados (ATT · OPP · DEF)',
    shortDesc: 'Cómo funcionan los atributos, los tiros con 1D6 y los penales.',
    icon: 'dice',
    accentClass: 'text-cyan-300 border-cyan-400/35 bg-cyan-500/15',
    badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40',
    cards: [
      {
        heading: 'Atributos de cada Equipo',
        rows: [
          { label: 'OPP (Ocasiones · 1–5)', value: 'Número de oportunidades de gol generadas por partido.' },
          { label: 'ATT (Ataque · 1–5)', value: 'Precisión para convertir una ocasión en tiro a puerta.' },
          { label: 'DEF (Defensa · 1–4)', value: 'Capacidad del portero y zaga para atajar disparos.' }
        ]
      },
      {
        heading: 'Resolución Jugada a Jugada (1D6)',
        bullets: [
          '1. Por cada OPP del equipo atacante se lanza 1D6 de Ataque: si sale ≤ ATT, el jugador dispara a puerta; si sale > ATT, la ocasión se falla.',
          '2. Si hubo disparo, el portero rival lanza 1D6 de Defensa: si sale ≤ DEF, realiza un paradón; si sale > DEF, es ¡GOL!'
        ],
        note: 'Ejemplo: con ATT 4 / OPP 3 / DEF 2 tienes 3 ocasiones; disparas sacando 1–4 y anotas si el portero rival saca mayor a su DEF.'
      },
      {
        heading: 'Eliminatorias y Tanda de Penales',
        body: 'En eliminatorias de Copa (Champions, Europa League o Mundial), si el marcador global termina empatado tras el duelo decisivo, se disputa una tanda de penales (5 lanzamientos por equipo y muerte súbita hasta desempatar).'
      }
    ]
  },
  {
    id: 'controles',
    number: '04',
    title: 'Pantallas y Controles',
    shortDesc: 'Guía rápida de Bienvenida, Hub Central, Competiciones y Partido en Vivo.',
    icon: 'controls',
    accentClass: 'text-sky-300 border-sky-400/35 bg-sky-500/15',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
    cards: [
      {
        heading: 'Pantalla de Bienvenida',
        bullets: [
          'NUEVA PARTIDA (atajo Enter o Espacio): inicia una temporada desde la Semana 1 en una ranura libre o sobrescribe una existente.',
          'CARGAR PARTIDA: abre tus 3 ranuras guardadas con temporada, semana y club de Carrera DT.',
          'Configuración (arriba a la derecha): volumen de música/SFX y Editor de Atributos de Equipos.',
          'Reproductor flotante (abajo a la derecha): Play/Pausa, cambiar pista o abrir la lista de canciones.'
        ]
      },
      {
        heading: 'Hub Central',
        bullets: [
          'Carrera DT: accede a tu oficina de técnico o inicia una carrera nueva.',
          'Simular Semana X: resuelve todos los partidos de la semana en curso en todas las ligas y copas.',
          'Ir a Sem. X / Próx. Partido: avanza semanas de descanso automáticamente hasta tu próximo encuentro.',
          'Iniciar Temporada: al llegar a la semana 42, procesa ascensos, descensos y nuevas clasificaciones.',
          'Accesos rápidos: Calendario (42 semanas), Historial/Palmarés, Reglas y tarjetas de Copas y 8 Ligas.'
        ]
      },
      {
        heading: 'Vista de Competición y Partido en Vivo',
        bullets: [
          'En Competición: navega entre Tabla (1ª/2ª Div.), Fechas, Result., Llaves (Copas), Club (seguir equipo), Prensa y Ajustes (Sorteo por Bombos).',
          'En Partido en Vivo: pulsa "Lanzar Dado" turno a turno, revisa el "Minuto a Minuto", decide si usar "Último Aliento" (si tienes moral eufórica) y pulsa "Finalizar" al terminar.',
          'Navegación Atrás: el botón superior Atrás y el gesto/botón físico de Android retroceden ordenadamente por modales y pantallas.'
        ]
      }
    ]
  },
  {
    id: 'como-jugar',
    number: '05',
    title: 'Cómo se Juega Paso a Paso',
    shortDesc: 'Flujo completo para jugar en Simulador Global o Modo Carrera DT.',
    icon: 'howToPlay',
    accentClass: 'text-green-300 border-green-400/35 bg-green-500/15',
    badgeClass: 'bg-green-500/20 text-green-300 border-green-400/40',
    cards: [
      {
        heading: 'Opción A · Simulador de Ligas y Copas',
        bullets: [
          '1. Pulsa NUEVA PARTIDA en la pantalla de bienvenida.',
          '2. En el Hub Central, entra en cualquier Liga o Copa para ver su tabla o marcar tu equipo en Club.',
          '3. Para dirigir un duelo manualmente, pulsa Jugar en la jornada y lanza el dado ocasión por ocasión.',
          '4. Usa Simular Semana X (o Ir a Sem. X) en el Hub para avanzar todo el calendario.',
          '5. Al cerrar la Semana 42, pulsa Iniciar Temporada para aplicar ascensos, descensos y guardar campeones en el Palmarés.'
        ]
      },
      {
        heading: 'Opción B · Modo Carrera DT',
        bullets: [
          '1. Entra en Carrera DT desde el Hub Central.',
          '2. Escribe tu Nombre de Técnico, elige la Exigencia de Directiva y sortea tu club inicial en 2ª División (Tier 1).',
          '3. Gestiona tus 5 pestañas: Partido (jugar/simular y entrenar), Plantilla (táctica y mejoras con PE), Torneos (tablas y copas), Mercado (ofertas y postulaciones) y Carrera (Directiva, Moral y Perfil de Leyenda).',
          '4. Suma puntos, PE y Reputación semana a semana para ascender o recibir ofertas de grandes clubes y selecciones.'
        ]
      }
    ]
  },
  {
    id: 'sistemas-carrera',
    number: '06',
    title: 'Sistemas del Modo Carrera DT',
    shortDesc: 'PE, entrenamientos, moral (charlas de 1 P/E), directiva y mercado.',
    icon: 'careerSystems',
    accentClass: 'text-indigo-300 border-indigo-400/35 bg-indigo-500/15',
    badgeClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/40',
    cards: [
      {
        heading: 'Puntos de Entrenamiento (PE / P/E) y Táctica',
        bullets: [
          'Ganancia por partido: Victoria +3 PE, Empate +1 PE, Derrota 0 PE (además de entrenamientos y objetivos).',
          'Mejoras permanentes hasta el tope 5/5/4: 1→2 (15 PE), 2→3 (35 PE), 3→4 (70 PE) y 4→5 (120 PE en ATT/OPP).',
          'En Táctica puedes mover puntos entre ATT, OPP y DEF sin cambiar tu fuerza total.',
          'Al cambiar de club, tu Reputación viaja contigo pero los PE acumulados se quedan en el club anterior.'
        ]
      },
      {
        heading: 'Entrenamiento Semanal (1D6) y Lesiones',
        rows: [
          { label: 'Dado 1 / Dado 2', value: '+2 PE (Sobresaliente) / +1 PE (Buen entreno)', highlight: true },
          { label: 'Dado 3, 4 o 5', value: '0 PE · Sesión rutinaria sin incidencias' },
          { label: 'Dado 6 (Lesión)', value: '-1 temporal en 1 atributo por 1 partido, o cancelable con Fisioterapia (12 / 20 / 30 PE) + Escudo de Inmunidad de 3 semanas.' }
        ]
      },
      {
        heading: 'Moral del Vestuario y Charla (1 P/E)',
        rows: [
          { label: '80% – 100% · Eufórica', value: 'Activa Último Aliento: 1 reintento de dado fallado por partido.', highlight: true },
          { label: '65% – 79% · Alta', value: '+2 puntos extra en Confianza de la Directiva.' },
          { label: '40% – 64% · Estable', value: 'Estado neutro de partida (inicia en 60%).' },
          { label: '20% – 39% · Tensa', value: 'Alerta interna sin bonos ni penalizaciones de campo.' },
          { label: '0% – 19% · En Crisis', value: 'Castigo B: -1 DEF temporal en clubes grandes/fuertes (piso mínimo en 1) y -3 confianza directiva.' }
        ],
        note: 'Charla de Vestuario (pestaña Carrera): cuesta 1 P/E, sube +14% la moral y tiene un enfriamiento de 5 partidos.'
      },
      {
        heading: 'Directiva, Exigencia y Mercado',
        bullets: [
          'Exigencia de Directiva: Comprensiva (0.70× penalización), Exigente (1.00×) o Implacable (1.35×).',
          'Si la confianza cae a zona crítica, puedes recibir un Ultimátum; fallarlo o encadenar malas rachas provoca el Despido.',
          'Bandas de Reputación: Desconocido (0–19) → Prometedor (20–39) → Consolidado (40–59) → Reconocido (60–69) → Élite Mundial (70–100).',
          'Contratos de 3 temporadas; durante Sem. 1–2 y Sem. 21–24 puedes enviar 1 postulación activa en Mercado.'
        ]
      }
    ]
  },
  {
    id: 'consejos',
    number: '07',
    title: 'Consejos Prácticos',
    shortDesc: 'Recomendaciones tácticas para sacar ventaja en Liga, Copas y Carrera.',
    icon: 'tips',
    accentClass: 'text-yellow-300 border-yellow-400/35 bg-yellow-500/15',
    badgeClass: 'bg-yellow-500/20 text-yellow-300 border-yellow-400/40',
    cards: [
      {
        heading: '4 Claves para Dominar Dice Simulation',
        bullets: [
          '1. Adapta tu táctica al rival: frente a defensas bajas sube OPP o ATT; de visita ante un gigante refuerza DEF hasta 4.',
          '2. Reserva PE antes de cruces clave: ten margen para pagar Fisioterapia de Élite si entrenas antes de una eliminatoria europea o para usar una Charla de 1 P/E en momentos tensos.',
          '3. Exprime la moral Eufórica (≥ 80%): el reintento de Último Aliento suele decidir partidos cerrados y finales.',
          '4. Invierte tus PE antes de cambiar de club: recuerda que los PE no se transfieren cuando firmas por un nuevo equipo.'
        ]
      }
    ]
  }
];

function renderSectionIcon(icon: RulesIconKey, size = 16, className = '') {
  switch (icon) {
    case 'about':
      return <BookOpen size={size} className={className} />;
    case 'competitions':
      return <Calendar size={size} className={className} />;
    case 'dice':
      return <Dices size={size} className={className} />;
    case 'controls':
      return <Sliders size={size} className={className} />;
    case 'howToPlay':
      return <Play size={size} className={className} />;
    case 'careerSystems':
      return (
        <img
          src='/assets/aistudio/fb517f8913bd99cd48ef00facb4a67c0_fc37e0e9.svg'
          alt=''
          aria-hidden='true'
          style={{ width: size + 2, height: size + 2 }}
          className={`object-contain shrink-0 select-none ${className}`}
        />
      );
    case 'tips':
      return <Sparkles size={size} className={className} />;
    default:
      return <ShieldIcon size={size} className={className} />;
  }
}

interface WelcomeRulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WelcomeRulesModal: React.FC<WelcomeRulesModalProps> = ({ isOpen, onClose }) => {
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);

  const selectedSection =
    WELCOME_RULES_SECTIONS.find((s) => s.id === selectedSectionId) || null;

  useEffect(() => {
    if (!isOpen) {
      setSelectedSectionId(null);
    }
  }, [isOpen]);

  useBackHandler(isOpen, onClose);
  useBackHandler(isOpen && Boolean(selectedSection), () => setSelectedSectionId(null));

  if (!isOpen) return null;

  return (
    <>
      {/* Ventana 1: Directorio de Apartados de Reglas y Manual */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16 }}
        data-testid='welcome-rules-modal'
        className='fixed inset-0 z-[140] flex items-center justify-center p-2.5 sm:p-4 bg-black/80 backdrop-blur-md'
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, y: 12, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.95, y: 12, opacity: 0 }}
          transition={{ duration: 0.16 }}
          role='dialog'
          aria-modal='true'
          aria-labelledby='welcome-rules-title'
          onClick={(e) => e.stopPropagation()}
          className='w-full max-w-xl max-h-[90dvh] bg-[#06180d] border border-emerald-400/35 rounded-xl shadow-[0_24px_60px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden'
        >
          {/* Header */}
          <div className='shrink-0 px-3.5 sm:px-4 py-2.5 bg-gradient-to-r from-[#092418] to-[#06180d] border-b border-emerald-400/20 flex items-center justify-between gap-2'>
            <div className='flex items-center gap-2.5 min-w-0'>
              <div className='w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0'>
                <BookOpen size={16} />
              </div>
              <div className='min-w-0'>
                <h2 id='welcome-rules-title' className='text-xs sm:text-sm font-black uppercase italic text-white truncate'>
                  Manual y Reglas del Juego
                </h2>
                <p className='text-[9px] font-bold uppercase tracking-wider text-emerald-300/85 truncate'>
                  Selecciona un apartado para ver la explicación completa
                </p>
              </div>
            </div>
            <button
              type='button'
              data-sfx='back'
              onClick={onClose}
              aria-label='Cerrar manual y reglas'
              className='p-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0'
            >
              <X size={16} />
            </button>
          </div>

          {/* Lista de Botones de Apartados */}
          <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar p-3 sm:p-4 space-y-2'>
            {WELCOME_RULES_SECTIONS.map((section) => (
              <button
                key={section.id}
                type='button'
                data-sfx='action'
                data-testid={`rules-section-btn-${section.id}`}
                onClick={() => setSelectedSectionId(section.id)}
                className='w-full p-2.5 sm:p-3 rounded-lg bg-black/40 hover:bg-emerald-950/55 border border-emerald-400/20 hover:border-emerald-300/60 text-left flex items-center justify-between gap-2.5 transition-all active:scale-[0.99] group cursor-pointer'
              >
                <div className='flex items-center gap-2.5 min-w-0'>
                  <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${section.accentClass}`}>
                    {renderSectionIcon(section.icon, 16)}
                  </div>
                  <div className='min-w-0'>
                    <div className='flex items-center gap-1.5'>
                      <span className={`text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded-xs border tabular-nums shrink-0 ${section.badgeClass}`}>
                        {section.number}
                      </span>
                      <h3 className='text-xs sm:text-sm font-black uppercase italic text-white group-hover:text-emerald-200 transition-colors truncate'>
                        {section.title}
                      </h3>
                    </div>
                    <p className='text-[10px] font-semibold text-slate-300/90 mt-0.5 line-clamp-2'>
                      {section.shortDesc}
                    </p>
                  </div>
                </div>
                <ChevronRight size={16} className='text-emerald-300/70 group-hover:text-white group-hover:translate-x-0.5 transition-all shrink-0' />
              </button>
            ))}
          </div>

          <div className='shrink-0 px-4 py-2.5 bg-[#041109] border-t border-white/10 text-center'>
            <p className='text-[10px] font-semibold text-slate-400'>
              Guía oficial de <strong className='text-emerald-300'>Dice Simulation</strong> · Disponible 100% offline
            </p>
          </div>
        </motion.div>
      </motion.div>

      {/* Ventana 2: Detalle del Apartado Seleccionado */}
      <AnimatePresence>
        {selectedSection && (
          <motion.div
            key={selectedSection.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            data-testid='welcome-rules-detail-modal'
            className='fixed inset-0 z-[150] flex items-center justify-center p-2.5 sm:p-4 bg-black/85 backdrop-blur-md'
            onClick={() => setSelectedSectionId(null)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 12, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 12, opacity: 0 }}
              transition={{ duration: 0.14 }}
              role='dialog'
              aria-modal='true'
              aria-labelledby='welcome-rules-detail-title'
              onClick={(e) => e.stopPropagation()}
              className='w-full max-w-xl max-h-[90dvh] bg-[#06180d] border border-emerald-400/45 rounded-xl shadow-[0_24px_60px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden'
            >
              {/* Header Detalle */}
              <div className='shrink-0 px-3.5 sm:px-4 py-2.5 bg-gradient-to-r from-[#092418] to-[#06180d] border-b border-emerald-400/20 flex items-center justify-between gap-2'>
                <div className='flex items-center gap-2 min-w-0'>
                  <button
                    type='button'
                    data-sfx='back'
                    onClick={() => setSelectedSectionId(null)}
                    aria-label='Volver a los apartados'
                    className='p-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-200 hover:text-white transition-colors cursor-pointer shrink-0'
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${selectedSection.accentClass}`}>
                    {renderSectionIcon(selectedSection.icon, 16)}
                  </div>
                  <div className='min-w-0'>
                    <div className='flex items-center gap-1.5'>
                      <span className={`text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded-xs border tabular-nums shrink-0 ${selectedSection.badgeClass}`}>
                        Apartado {selectedSection.number}
                      </span>
                    </div>
                    <h2 id='welcome-rules-detail-title' className='text-xs sm:text-sm font-black uppercase italic text-white truncate mt-0.5'>
                      {selectedSection.title}
                    </h2>
                  </div>
                </div>
                <button
                  type='button'
                  data-sfx='back'
                  onClick={onClose}
                  aria-label='Cerrar ventana de reglas'
                  className='p-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0'
                >
                  <X size={16} />
                </button>
              </div>

              {/* Contenido Explicativo */}
              <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar p-3.5 sm:p-4 space-y-2.5'>
                {selectedSection.cards.map((card, idx) => (
                  <div
                    key={idx}
                    className='rounded-lg bg-black/40 border border-emerald-400/20 p-3 space-y-2'
                  >
                    <h3 className='text-xs font-black uppercase italic text-emerald-300 tracking-wide'>
                      {card.heading}
                    </h3>

                    {card.body && (
                      <p className='text-[11px] sm:text-xs font-medium text-slate-200 leading-relaxed'>
                        {card.body}
                      </p>
                    )}

                    {card.bullets && card.bullets.length > 0 && (
                      <ul className='space-y-1.5'>
                        {card.bullets.map((item, bIdx) => (
                          <li key={bIdx} className='flex items-start gap-2 text-[11px] sm:text-xs font-medium text-slate-200 leading-snug'>
                            <span className='w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0' />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {card.rows && card.rows.length > 0 && (
                      <div className='space-y-1.5 pt-0.5'>
                        {card.rows.map((row, rIdx) => (
                          <div
                            key={rIdx}
                            className={`rounded-md px-2.5 py-2 border flex flex-col gap-0.5 ${
                              row.highlight
                                ? 'bg-amber-500/10 border-amber-400/35'
                                : 'bg-[#041109]/85 border-white/10'
                            }`}
                          >
                            <span className={`text-[10px] font-black uppercase tracking-wider ${
                              row.highlight ? 'text-amber-300' : 'text-sky-300'
                            }`}>
                              {row.label}
                            </span>
                            <span className='text-[11px] font-semibold text-slate-200 leading-snug'>
                              {row.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {card.note && (
                      <div className='rounded-md bg-emerald-950/55 border border-emerald-400/30 px-2.5 py-2 text-[10.5px] font-semibold text-emerald-100 leading-snug'>
                        {card.note}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Footer */}
              <div className='shrink-0 px-3.5 sm:px-4 py-2.5 bg-[#041109] border-t border-white/10 flex items-center gap-2'>
                <button
                  type='button'
                  data-sfx='back'
                  onClick={() => setSelectedSectionId(null)}
                  className='flex-1 py-2 px-3 rounded-md bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-100 text-[10.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer'
                >
                  <ChevronLeft size={14} />
                  <span>Volver a Apartados</span>
                </button>
                <button
                  type='button'
                  data-sfx='back'
                  onClick={onClose}
                  className='py-2 px-4 rounded-md bg-emerald-600/85 hover:bg-emerald-500 text-white text-[10.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer'
                >
                  Cerrar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
