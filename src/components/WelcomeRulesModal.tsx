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
    title: 'Dice Simulation',
    shortDesc: 'Simulador 100% offline, 3 ranuras y editor.',
    icon: 'about',
    accentClass: 'text-emerald-300 border-emerald-400/35 bg-emerald-500/15',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
    cards: [
      {
        heading: 'Concepto',
        body: 'Simulador táctico de fútbol con dados (1D6), 8 ligas, copas internacionales y Modo Carrera DT.'
      },
      {
        heading: 'Características Clave',
        bullets: [
          '100% Offline: simulación, tablas, historial y palmarés locales sin conexión.',
          '3 Ranuras: guarda hasta 3 partidas independientes en Cargar Partida.',
          'Audio y Editor: música local, SFX y editor de clubes, escudos y atributos.'
        ]
      }
    ]
  },
  {
    id: 'competiciones',
    number: '02',
    title: 'Competiciones y Calendario',
    shortDesc: '8 ligas (1ª/2ª), Champions, UEL, Mundial y 42 semanas.',
    icon: 'competitions',
    accentClass: 'text-amber-300 border-amber-400/35 bg-amber-500/15',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
    cards: [
      {
        heading: '8 Ligas Nacionales (1ª y 2ª Div.)',
        body: 'Cada liga tiene 1ª y 2ª División (18 o 20 clubes) a doble vuelta:',
        bullets: [
          'LaLiga, Premier, Serie A, Bundesliga, Eredivisie, Ligue 1, Miscelánea y Miscelánea B.',
          'Ascenso/Descenso: descienden 3 últimos de 1ª y ascienden 3 primeros de 2ª.',
          'Desempate: PTS → DG → GF.'
        ]
      },
      {
        heading: 'Copas Internacionales',
        bullets: [
          'Champions League (32 clubes): Top 4 de cada 1ª División; 8 grupos y eliminatorias.',
          'Europa League (24 clubes): 16 clubes (5º–8º ES/IT/EN/DE) en Dieciseisavos + 8 terceros de Champions en Octavos.',
          'Copa Mundial (32 selecciones): cada 4 temporadas (grupos A–H y llaves).'
        ]
      },
      {
        heading: 'Calendario (42 Semanas)',
        rows: [
          { label: 'Temporada completa', value: '42 semanas (Agosto – Junio)' },
          { label: 'Mercado Verano', value: 'Semanas 1 y 2', highlight: true },
          { label: 'Mercado Invierno', value: 'Semanas 21 a 24', highlight: true }
        ]
      }
    ]
  },
  {
    id: 'motor-dados',
    number: '03',
    title: 'Motor de Dados (ATT · OPP · DEF)',
    shortDesc: 'Atributos, resolución 1D6 y penales.',
    icon: 'dice',
    accentClass: 'text-cyan-300 border-cyan-400/35 bg-cyan-500/15',
    badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40',
    cards: [
      {
        heading: 'Atributos del Club',
        rows: [
          { label: 'OPP (Ocasiones · 1–5)', value: 'Ocasiones de gol por partido.' },
          { label: 'ATT (Ataque · 1–5)', value: 'Precisión para convertir ocasión en tiro.' },
          { label: 'DEF (Defensa · 1–4)', value: 'Capacidad de portero y zaga para atajar.' }
        ]
      },
      {
        heading: 'Resolución (1D6)',
        bullets: [
          '1. Por cada OPP se lanza 1D6: ≤ ATT es tiro a puerta; > ATT se falla.',
          '2. Ante tiro, el portero lanza 1D6: ≤ DEF ataja; > DEF es ¡GOL!'
        ],
        note: 'Ejemplo: ATT 4 / OPP 3 / DEF 2 = 3 ocasiones; tiras con 1–4 y marcas si el portero saca > su DEF.'
      },
      {
        heading: 'Eliminatorias y Penales',
        body: 'Si la serie termina empatada, se define por tanda de penales (5 tiros + muerte súbita).'
      }
    ]
  },
  {
    id: 'controles',
    number: '04',
    title: 'Pantallas y Controles',
    shortDesc: 'Inicio, Hub Central, Competiciones y En Vivo.',
    icon: 'controls',
    accentClass: 'text-sky-300 border-sky-400/35 bg-sky-500/15',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
    cards: [
      {
        heading: 'Bienvenida',
        bullets: [
          'NUEVA PARTIDA (Enter/Espacio): inicia desde Semana 1 o sobrescribe ranura.',
          'CARGAR PARTIDA: abre tus 3 ranuras guardadas.',
          'Ajustes y Audio: volumen, playlist y editor de equipos.'
        ]
      },
      {
        heading: 'Hub Central',
        bullets: [
          'Carrera DT: gestiona tu club o inicia nueva trayectoria.',
          'Simular Semana X: resuelve todos los torneos de la semana.',
          'Próx. Partido: avanza semanas de descanso hasta tu duelo.',
          'Fin de Temporada (Sem. 42): aplica ascensos, descensos y palmarés.'
        ]
      },
      {
        heading: 'Competición y Partido',
        bullets: [
          'Pestañas: Tabla, Fechas, Resultados, Llaves, Club, Prensa y Ajustes.',
          'En Vivo: lanza dado jugada a jugada, usa Último Aliento si está activo y finaliza.'
        ]
      }
    ]
  },
  {
    id: 'como-jugar',
    number: '05',
    title: 'Cómo Jugar',
    shortDesc: 'Flujo del Simulador Global y Modo Carrera DT.',
    icon: 'howToPlay',
    accentClass: 'text-green-300 border-green-400/35 bg-green-500/15',
    badgeClass: 'bg-green-500/20 text-green-300 border-green-400/40',
    cards: [
      {
        heading: 'Simulador de Ligas y Copas',
        bullets: [
          '1. Pulsa NUEVA PARTIDA y elige Simulación Técnica.',
          '2. Sigue tu club desde la pestaña Club en cualquier torneo.',
          '3. Juega duelos en vivo o avanza con Simular Semana.',
          '4. En Semana 42 inicia la siguiente temporada.'
        ]
      },
      {
        heading: 'Modo Carrera DT',
        bullets: [
          '1. Entra en Carrera DT desde el Hub Central.',
          '2. Elige nombre, exigencia directiva y sortea club inicial de 2ª Div.',
          '3. Gestiona Partido, Plantilla, Torneos, Mercado y Carrera.',
          '4. Gana puntos, PE y Reputación para fichar por grandes clubes o selecciones.'
        ]
      }
    ]
  },
  {
    id: 'sistemas-carrera',
    number: '06',
    title: 'Sistemas Carrera DT',
    shortDesc: 'PE, entrenamientos, moral (1 P/E), directiva y mercado.',
    icon: 'careerSystems',
    accentClass: 'text-indigo-300 border-indigo-400/35 bg-indigo-500/15',
    badgeClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/40',
    cards: [
      {
        heading: 'PE y Táctica',
        bullets: [
          'Partidos: Victoria +3 PE, Empate +1 PE, Derrota 0 PE.',
          'Mejoras (tope 5/5/4): 1→2 (15 PE), 2→3 (35 PE), 3→4 (70 PE), 4→5 (120 PE).',
          'Táctica: redistribuye ATT/OPP/DEF sin cambiar fuerza total.',
          'Al cambiar de club conservas tu Reputación; los PE quedan en el club anterior.'
        ]
      },
      {
        heading: 'Entrenamiento (1D6) y Lesiones',
        rows: [
          { label: 'Dado 1 / 2', value: '+2 PE (Excelente) / +1 PE (Bueno)', highlight: true },
          { label: 'Dado 3, 4 o 5', value: '0 PE · Sin incidencias' },
          { label: 'Dado 6 (Lesión)', value: '-1 temporal (1 partido) o tratable con Fisio (12/20/30 PE) + inmunidad 3 sem.' }
        ]
      },
      {
        heading: 'Moral y Charla (1 P/E)',
        rows: [
          { label: '80–100% · Eufórica', value: 'Activa Último Aliento: 1 reintento de dado por partido.', highlight: true },
          { label: '65–79% · Alta', value: '+2 Confianza de Directiva.' },
          { label: '40–64% · Estable', value: 'Estado neutro (inicia en 60%).' },
          { label: '20–39% · Tensa', value: 'Sin bonos ni penalizaciones.' },
          { label: '0–19% · En Crisis', value: '-1 DEF temporal en clubes fuertes y -3 confianza directiva.' }
        ],
        note: 'Charla (pestaña Carrera): cuesta 1 P/E, +14% moral (espera de 5 partidos).'
      },
      {
        heading: 'Directiva y Mercado',
        bullets: [
          'Exigencia: Comprensiva (0.70×), Exigente (1.00×) o Implacable (1.35×).',
          'Baja confianza activa Ultimátum y luego posible Despido.',
          'Reputación: Desconocido (0–19) a Élite Mundial (70–100).',
          'Contratos de 3 temporadas; postulaciones en Sem. 1–2 y 21–24.'
        ]
      }
    ]
  },
  {
    id: 'consejos',
    number: '07',
    title: 'Consejos Prácticos',
    shortDesc: 'Claves tácticas para Liga, Copas y Carrera.',
    icon: 'tips',
    accentClass: 'text-yellow-300 border-yellow-400/35 bg-yellow-500/15',
    badgeClass: 'bg-yellow-500/20 text-yellow-300 border-yellow-400/40',
    cards: [
      {
        heading: '4 Claves Tácticas',
        bullets: [
          '1. Ajusta al rival: ante defensa baja sube OPP/ATT; ante gigantes refuerza DEF a 4.',
          '2. Guarda PE para Fisio o Charlas (1 P/E) antes de eliminatorias.',
          '3. Mantén moral ≥ 80% para decidir finales con Último Aliento.',
          '4. Gasta tus PE antes de cambiar de club.'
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
                <h2 id='welcome-rules-title' className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>
                  Manual y Reglas
                </h2>
                <p className='text-[9px] font-bold uppercase tracking-wider text-emerald-300/85 leading-tight break-words'>
                  Elige un apartado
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
                      <h3 className='text-xs sm:text-sm font-black uppercase italic text-white group-hover:text-emerald-200 transition-colors leading-tight break-words'>
                        {section.title}
                      </h3>
                    </div>
                    <p className='text-[10px] font-semibold text-slate-300/90 mt-0.5 leading-snug'>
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
                    <h2 id='welcome-rules-detail-title' className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words mt-0.5'>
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
