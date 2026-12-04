// Simulation Feedback Banner
import React from 'react';
import {
  X,
  Sparkles,
  CheckCircle,
  Star,
  Eye,
  ShieldCheck
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  FmBoltIcon,
  FmDismissalWarningIcon,
  FmDrawEqualsIcon,
  FmFlameIcon,
  FmLeagueTrophyIcon,
  FmLossCrossIcon,
  FmTrophyLaurelIcon,
  FmVictoryHandshakeIcon
} from './ui/FmIcons';

export interface SimulationFeedback {
  isChampions?: boolean;
  isEuropaLeague?: boolean;
  isUel?: boolean;
  isSimultaneous?: boolean;
  phaseLabel?: string;
  headline?: string;
  summary?: string;
  matchday?: number;
  homeName?: string;
  awayName?: string;
  scoreH?: number;
  scoreA?: number;
  myGf?: number;
  myGa?: number;
  result?: 'W' | 'D' | 'L' | string;
  posBefore?: number;
  posAfter?: number;
  posDelta?: number;
  expectedPos?: number;
  targetPos?: number;
  tier?: number;
  div?: number;
  repDelta?: number;
  repGained?: number;
  peDelta?: number;
  peGained?: number;
  matchPeGained?: number;
  trainingPeGained?: number;
  trainingResult?: any;
  rivalName?: string;
  isHome?: boolean;
  cleanSheet?: boolean;
  isGesta?: boolean;
  bonusPE?: number;
  bonusRep?: number;
  injuryOccurred?: boolean;
  immunityWeeks?: number;
  moraleDelta?: number;
  moraleAfter?: number;
  moraleReason?: string;
  moraleRerollUsed?: boolean;
  moraleRerollSavedGoal?: boolean;
  fatigueDelta?: number;
  fatigueAfter?: number;
  fatigueReason?: string;
  rotationUsed?: boolean;
  leagueMatch?: {
    rivalName?: string;
    homeName?: string;
    awayName?: string;
    scoreH?: number;
    scoreA?: number;
    isHome?: boolean;
    myGf?: number;
    myGa?: number;
    result?: string;
    posBefore?: number;
    posAfter?: number;
    peGained?: number;
    repGained?: number;
  };
  clMatch?: {
    rivalName?: string;
    homeName?: string;
    awayName?: string;
    scoreH?: number;
    scoreA?: number;
    isHome?: boolean;
    myGf?: number;
    myGa?: number;
    result?: string;
    phase?: string;
    peGained?: number;
    repGained?: number;
  };
  uelMatch?: {
    rivalName?: string;
    homeName?: string;
    awayName?: string;
    scoreH?: number;
    scoreA?: number;
    isHome?: boolean;
    myGf?: number;
    myGa?: number;
    result?: string;
    phase?: string;
    peGained?: number;
    repGained?: number;
  };
}

interface SimulationFeedbackBannerProps {
  feedback: SimulationFeedback;
  onDismiss?: () => void;
}

export const SimulationFeedbackBanner: React.FC<SimulationFeedbackBannerProps> = ({
  feedback,
  onDismiss
}) => {
  if (!feedback) return null;

  const result = feedback.result;
  const posAfter = feedback.posAfter;

  const isContinentalOnly = !feedback.isSimultaneous && Boolean(feedback.isChampions || feedback.isEuropaLeague || feedback.isUel);

  const targetPos = feedback.targetPos ?? 10;
  const expectedPos = feedback.expectedPos ?? 10;

  // Preparar lista unificada de partidos disputados / simulados (para liga, Champions o Europa League)
  const matchesToDisplay: any[] = [];

  if (feedback.leagueMatch) {
    const isHome = feedback.leagueMatch.isHome ?? feedback.isHome ?? true;
    const rival = feedback.leagueMatch.rivalName || feedback.rivalName || 'Rival';
    const hName = feedback.leagueMatch.homeName || (isHome ? 'Tu Equipo' : rival);
    const aName = feedback.leagueMatch.awayName || (isHome ? rival : 'Tu Equipo');
    const sH = feedback.leagueMatch.scoreH !== undefined ? feedback.leagueMatch.scoreH : (isHome ? (feedback.leagueMatch.myGf ?? 0) : (feedback.leagueMatch.myGa ?? 0));
    const sA = feedback.leagueMatch.scoreA !== undefined ? feedback.leagueMatch.scoreA : (isHome ? (feedback.leagueMatch.myGa ?? 0) : (feedback.leagueMatch.myGf ?? 0));
    matchesToDisplay.push({
      id: 'league',
      compType: 'league' as const,
      compTitle: 'Liga Regular',
      phaseOrDay: feedback.matchday ? `Jornada ${feedback.matchday}` : undefined,
      homeName: hName,
      awayName: aName,
      scoreH: sH,
      scoreA: sA,
      isHome,
      result: feedback.leagueMatch.result || feedback.result || (sH === sA ? 'D' : (isHome ? (sH > sA ? 'W' : 'L') : (sA > sH ? 'W' : 'L'))),
      posBefore: feedback.leagueMatch.posBefore ?? feedback.posBefore,
      posAfter: feedback.leagueMatch.posAfter ?? feedback.posAfter,
      peGained: feedback.leagueMatch.peGained ?? feedback.peDelta ?? feedback.peGained,
      repGained: feedback.leagueMatch.repGained ?? feedback.repDelta ?? feedback.repGained,
      theme: 'emerald' as const
    });
  }

  if (feedback.clMatch) {
    const isHome = feedback.clMatch.isHome ?? feedback.isHome ?? true;
    const rival = feedback.clMatch.rivalName || feedback.rivalName || 'Rival Europeo';
    const hName = feedback.clMatch.homeName || (isHome ? 'Tu Equipo' : rival);
    const aName = feedback.clMatch.awayName || (isHome ? rival : 'Tu Equipo');
    const sH = feedback.clMatch.scoreH !== undefined ? feedback.clMatch.scoreH : (isHome ? (feedback.clMatch.myGf ?? 0) : (feedback.clMatch.myGa ?? 0));
    const sA = feedback.clMatch.scoreA !== undefined ? feedback.clMatch.scoreA : (isHome ? (feedback.clMatch.myGa ?? 0) : (feedback.clMatch.myGf ?? 0));
    matchesToDisplay.push({
      id: 'cl',
      compType: 'cl' as const,
      compTitle: '⭐ Champions League',
      phaseOrDay: feedback.clMatch.phase || feedback.phaseLabel || 'Eliminatoria',
      homeName: hName,
      awayName: aName,
      scoreH: sH,
      scoreA: sA,
      isHome,
      result: feedback.clMatch.result || feedback.result || (sH === sA ? 'D' : (isHome ? (sH > sA ? 'W' : 'L') : (sA > sH ? 'W' : 'L'))),
      posBefore: undefined,
      posAfter: undefined,
      peGained: feedback.clMatch.peGained,
      repGained: feedback.clMatch.repGained,
      theme: 'blue' as const
    });
  }

  if (feedback.uelMatch) {
    const isHome = feedback.uelMatch.isHome ?? feedback.isHome ?? true;
    const rival = feedback.uelMatch.rivalName || feedback.rivalName || 'Rival Europeo';
    const hName = feedback.uelMatch.homeName || (isHome ? 'Tu Equipo' : rival);
    const aName = feedback.uelMatch.awayName || (isHome ? rival : 'Tu Equipo');
    const sH = feedback.uelMatch.scoreH !== undefined ? feedback.uelMatch.scoreH : (isHome ? (feedback.uelMatch.myGf ?? 0) : (feedback.uelMatch.myGa ?? 0));
    const sA = feedback.uelMatch.scoreA !== undefined ? feedback.uelMatch.scoreA : (isHome ? (feedback.uelMatch.myGa ?? 0) : (feedback.uelMatch.myGf ?? 0));
    matchesToDisplay.push({
      id: 'uel',
      compType: 'uel' as const,
      compTitle: '🟠 Europa League',
      phaseOrDay: feedback.uelMatch.phase || feedback.phaseLabel || 'Eliminatoria',
      homeName: hName,
      awayName: aName,
      scoreH: sH,
      scoreA: sA,
      isHome,
      result: feedback.uelMatch.result || feedback.result || (sH === sA ? 'D' : (isHome ? (sH > sA ? 'W' : 'L') : (sA > sH ? 'W' : 'L'))),
      posBefore: undefined,
      posAfter: undefined,
      peGained: feedback.uelMatch.peGained,
      repGained: feedback.uelMatch.repGained,
      theme: 'amber' as const
    });
  }

  // Fallback si no vinieron objetos anidados de competición pero sí datos directos de un partido individual
  if (matchesToDisplay.length === 0 && (feedback.rivalName || feedback.homeName || feedback.myGf !== undefined)) {
    const isCl = Boolean(feedback.isChampions);
    const isUel = Boolean(feedback.isEuropaLeague || feedback.isUel);
    const isHome = feedback.isHome ?? true;
    const rival = feedback.rivalName || 'Rival';
    const hName = feedback.homeName || (isHome ? 'Tu Equipo' : rival);
    const aName = feedback.awayName || (isHome ? rival : 'Tu Equipo');
    const sH = feedback.scoreH !== undefined ? feedback.scoreH : (isHome ? (feedback.myGf ?? 0) : (feedback.myGa ?? 0));
    const sA = feedback.scoreA !== undefined ? feedback.scoreA : (isHome ? (feedback.myGa ?? 0) : (feedback.myGf ?? 0));
    matchesToDisplay.push({
      id: isCl ? 'cl' : isUel ? 'uel' : 'league',
      compType: isCl ? ('cl' as const) : isUel ? ('uel' as const) : ('league' as const),
      compTitle: isCl ? 'Champions League' : isUel ? 'Europa League' : 'Liga Regular',
      phaseOrDay: isCl || isUel ? (feedback.phaseLabel || 'Eliminatoria') : (feedback.matchday ? `Jornada ${feedback.matchday}` : undefined),
      homeName: hName,
      awayName: aName,
      scoreH: sH,
      scoreA: sA,
      isHome,
      result: feedback.result || (sH === sA ? 'D' : (isHome ? (sH > sA ? 'W' : 'L') : (sA > sH ? 'W' : 'L'))),
      posBefore: feedback.posBefore,
      posAfter: feedback.posAfter,
      peGained: feedback.peGained ?? feedback.peDelta,
      repGained: feedback.repGained ?? feedback.repDelta,
      theme: isCl ? ('blue' as const) : isUel ? ('amber' as const) : ('emerald' as const)
    });
  }

  // Evaluación creativa de seguridad en el puesto y confianza de la directiva
  let boardStatus: {
    label: string;
    riskTag: string;
    colorText: string;
    colorBg: string;
    icon: React.ComponentType<{ className?: string; size?: number }>;
  } = {
    label: 'Objetivo en Curso',
    riskTag: 'Puesto Seguro',
    colorText: 'text-emerald-300',
    colorBg: 'bg-emerald-500/20 border-emerald-500/40',
    icon: CheckCircle
  };

  if (isContinentalOnly) {
    if (result === 'W') {
      boardStatus = {
        label: 'Prestigio Europeo',
        riskTag: 'Directiva Encantada',
        colorText: 'text-blue-300',
        colorBg: 'bg-blue-500/20 border-blue-500/40',
        icon: Star
      };
    } else if (result === 'D') {
      boardStatus = {
        label: 'Opciones Vivas',
        riskTag: 'En Competencia',
        colorText: 'text-amber-300',
        colorBg: 'bg-amber-500/20 border-amber-500/40',
        icon: ShieldCheck
      };
    } else {
      boardStatus = {
        label: 'Revés Continental',
        riskTag: 'Exigencia Máxima',
        colorText: 'text-rose-300',
        colorBg: 'bg-rose-500/20 border-rose-500/40',
        icon: FmDismissalWarningIcon
      };
    }
  } else if (posAfter !== undefined && typeof posAfter === 'number') {
    const diffToTarget = posAfter - targetPos; // <= 0 significa dentro del objetivo
    const diffToExpected = expectedPos - posAfter; // >= 0 significa mejor de lo previsto por plantilla

    if (posAfter <= targetPos) {
      if (posAfter === 1) {
        boardStatus = {
          label: 'Líder de Liga',
          riskTag: 'Directiva Encantada',
          colorText: 'text-emerald-300',
          colorBg: 'bg-emerald-500/25 border-emerald-500/50',
          icon: Sparkles
        };
      } else if (targetPos === 1) {
        boardStatus = {
          label: `A ${diffToTarget} de la cima`,
          riskTag: 'Puesto Seguro',
          colorText: 'text-emerald-300',
          colorBg: 'bg-emerald-500/20 border-emerald-500/40',
          icon: CheckCircle
        };
      } else if (diffToExpected >= 4) {
        boardStatus = {
          label: 'Superando Expectativas',
          riskTag: 'Directiva Encantada',
          colorText: 'text-emerald-300',
          colorBg: 'bg-emerald-500/25 border-emerald-500/50',
          icon: Sparkles
        };
      } else {
        boardStatus = {
          label: `En Objetivo (Top ${targetPos})`,
          riskTag: 'Puesto Seguro',
          colorText: 'text-emerald-300',
          colorBg: 'bg-emerald-500/20 border-emerald-500/40',
          icon: CheckCircle
        };
      }
    } else {
      if (diffToTarget <= 2 && diffToExpected >= -2) {
        boardStatus = {
          label: `A ${diffToTarget} de meta`,
          riskTag: 'Bajo Observación',
          colorText: 'text-amber-300',
          colorBg: 'bg-amber-500/20 border-amber-500/40',
          icon: Eye
        };
      } else if (diffToTarget <= 5 || diffToExpected >= -4) {
        boardStatus = {
          label: 'Fuera de Objetivos',
          riskTag: 'Puesto en Riesgo',
          colorText: 'text-orange-400',
          colorBg: 'bg-orange-500/20 border-orange-500/40',
          icon: FmDismissalWarningIcon
        };
      } else {
        boardStatus = {
          label: 'Zona Crítica',
          riskTag: 'Ultimátum',
          colorText: 'text-rose-400',
          colorBg: 'bg-rose-600/30 border-rose-500/60',
          icon: FmFlameIcon
        };
      }
    }
  }

  const StatusIcon = boardStatus.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.12 }}
      className="relative overflow-hidden rounded-md p-2.5 shortland:p-2 border border-emerald-400/25 bg-[#06180d]/56 shadow-xl space-y-2 shortland:space-y-1.5"
    >
      {/* 1. Barra Superior Compacta */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
          <span className="text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-xs bg-slate-800/90 text-slate-200 border border-white/10 shrink-0 inline-flex items-center gap-1">
            {feedback.isSimultaneous ? (
              <>
                <FmBoltIcon size={10} className="text-amber-300" />
                <span>Sem. {feedback.matchday ?? ''} · Simultáneos</span>
              </>
            ) : feedback.isChampions
              ? 'Champions League'
              : (feedback.isEuropaLeague || feedback.isUel)
              ? 'Europa League'
              : `Jornada ${feedback.matchday ?? ''}`}
          </span>

          {/* Badge de Seguridad en el Puesto y Directiva */}
          <span className={`inline-flex items-center gap-1 text-[8.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded-xs border shadow-sm ${boardStatus.colorBg} ${boardStatus.colorText}`}>
            <StatusIcon className="w-2.5 h-2.5 shrink-0" />
            <span>{boardStatus.riskTag}</span>
          </span>
        </div>

        {onDismiss && (
          <button
            onClick={onDismiss}
            className="p-1 rounded-sm text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
            title="Cerrar"
            aria-label="Cerrar"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Tarjetas de partidos disputados / simulados */}
      {matchesToDisplay.length > 0 && (
        <div className={`grid gap-1.5 text-xs ${matchesToDisplay.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
          {matchesToDisplay.map((m) => {
            const isWin = m.result === 'W';
            const isDraw = m.result === 'D';
            const themeBorder = m.theme === 'blue'
              ? 'border-blue-500/35 bg-blue-950/20'
              : m.theme === 'amber'
              ? 'border-amber-500/35 bg-amber-950/20'
              : 'border-emerald-500/35 bg-emerald-950/20';

            const badgeBg = m.theme === 'blue' ? 'text-blue-400' : m.theme === 'amber' ? 'text-amber-400' : 'text-emerald-400';

            return (
              <div key={m.id} className={`${themeBorder} border rounded-sm p-2 shortland:p-1.5 space-y-1`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 flex-wrap min-w-0">
                    <span className={`text-[8px] font-black uppercase tracking-widest inline-flex items-center gap-1 ${badgeBg}`}>
                      {m.compType === 'league' ? (
                        <FmLeagueTrophyIcon size={11} className="text-amber-300" />
                      ) : m.compType === 'cl' ? (
                        <FmTrophyLaurelIcon size={11} className="text-blue-300" />
                      ) : (
                        <FmTrophyLaurelIcon size={11} className="text-amber-400" />
                      )}
                      <span>{m.compTitle}</span>
                    </span>
                    {m.phaseOrDay && (
                      <span className="text-[7.5px] font-bold text-slate-400 leading-tight break-words">
                        · {m.phaseOrDay}
                      </span>
                    )}
                  </div>
                  <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-xs uppercase shrink-0 inline-flex items-center gap-1 ${
                    isWin ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-500/40' :
                    isDraw ? 'bg-amber-500/30 text-amber-300 border border-amber-500/40' :
                    'bg-rose-500/30 text-rose-300 border border-rose-500/40'
                  }`}>
                    {isWin ? (
                      <FmVictoryHandshakeIcon size={11} className="text-emerald-300" />
                    ) : isDraw ? (
                      <FmDrawEqualsIcon size={10} className="text-amber-300" />
                    ) : (
                      <FmLossCrossIcon size={10} className="text-rose-300" />
                    )}
                    <span>{isWin ? 'Victoria' : isDraw ? 'Empate' : 'Derrota'}</span>
                  </span>
                </div>

                {/* Marcador fiel: Local vs Visitante */}
                <div className="bg-black/45 rounded-sm px-2 py-1.5 border border-white/10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 min-w-0 flex-1 flex-wrap">
                    <span className={`text-[10.5px] font-black leading-tight break-words ${m.isHome ? 'text-amber-300' : 'text-white'}`}>
                      {m.homeName}
                    </span>
                    {m.isHome && (
                      <span className="text-[7px] font-bold text-amber-400/90 uppercase px-1 rounded-xs bg-amber-400/15 shrink-0">
                        Casa
                      </span>
                    )}
                  </div>

                  <div className="shrink-0 px-2 py-0.5 bg-black/65 rounded-xs border border-white/10 font-mono text-xs font-black italic tabular-nums tracking-wider text-white">
                    <span className={m.scoreH > m.scoreA ? 'text-emerald-400' : m.scoreH < m.scoreA ? 'text-rose-400' : 'text-amber-400'}>
                      {m.scoreH}
                    </span>
                    <span className="text-slate-500 mx-1">-</span>
                    <span className={m.scoreA > m.scoreH ? 'text-emerald-400' : m.scoreA < m.scoreH ? 'text-rose-400' : 'text-amber-400'}>
                      {m.scoreA}
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-1 min-w-0 flex-1 flex-wrap text-right">
                    {!m.isHome && (
                      <span className="text-[7px] font-bold text-amber-400/90 uppercase px-1 rounded-xs bg-amber-400/15 shrink-0">
                        Fuera
                      </span>
                    )}
                    <span className={`text-[10.5px] font-black leading-tight break-words ${!m.isHome ? 'text-amber-300' : 'text-white'}`}>
                      {m.awayName}
                    </span>
                  </div>
                </div>

                {/* Metadatos adicionales de liga o torneo */}
                <div className="flex items-center justify-between gap-2 text-[8.5px] text-slate-300 font-bold">
                  {m.posAfter !== undefined ? (
                    <p className="leading-tight break-words">
                      Puesto: <span className="text-white font-black">{m.posAfter}º</span>
                      {m.posBefore !== undefined && m.posBefore !== m.posAfter && (
                        <span className={m.posBefore > m.posAfter ? ' text-emerald-400 font-black' : ' text-rose-400 font-black'}>
                          {' '}({m.posBefore > m.posAfter ? '▲ de' : '▼ de'} {m.posBefore}º)
                        </span>
                      )}
                      {m.posBefore !== undefined && m.posBefore === m.posAfter && (
                        <span className="text-sky-300"> (=)</span>
                      )}
                    </p>
                  ) : (
                    <p className="text-slate-400 leading-tight break-words">
                      {m.compType === 'cl' ? 'Champions al día' : 'Europa League al día'}
                    </p>
                  )}

                  {(m.peGained !== undefined || m.repGained !== undefined) && (
                    <span className="text-[8px] font-black text-amber-300/90 shrink-0 ml-2">
                      {m.peGained !== undefined ? `+${m.peGained} PE` : ''}
                      {m.repGained !== undefined ? ` · ${m.repGained > 0 ? `+${m.repGained}` : m.repGained} Rep` : ''}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. Diagnóstico Breve del Mánager, Moral y Fatiga */}
      {(feedback.summary || feedback.moraleRerollUsed || feedback.moraleDelta !== undefined || feedback.fatigueDelta !== undefined || feedback.rotationUsed) && (
        <div className="bg-black/35 rounded-sm p-2 border border-white/10 space-y-1.5">
          {feedback.summary && (
            <p className="text-[10px] font-medium text-slate-200 leading-snug whitespace-pre-line">
              💬 {feedback.summary}
            </p>
          )}
          {(feedback.moraleRerollUsed || feedback.moraleDelta !== undefined || feedback.fatigueDelta !== undefined || feedback.rotationUsed) && (
            <div className="flex flex-wrap items-center gap-1.5 text-[8.5px] font-black uppercase">
              {feedback.moraleRerollSavedGoal ? (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs bg-amber-500/25 text-amber-200 border border-amber-400/50">
                  <FmFlameIcon size={11} className="text-amber-300 shrink-0" />
                  Último Aliento: ¡Gol de rescate!
                </span>
              ) : feedback.moraleRerollUsed ? (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs bg-amber-500/15 text-amber-300 border border-amber-400/35">
                  <FmFlameIcon size={11} className="text-amber-400 shrink-0" />
                  Último Aliento (sin gol)
                </span>
              ) : null}
              {feedback.moraleDelta !== undefined && feedback.moraleAfter !== undefined && (
                <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs border ${
                  feedback.moraleDelta > 0
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35'
                    : feedback.moraleDelta < 0
                    ? 'bg-rose-500/20 text-rose-300 border-rose-400/35'
                    : 'bg-slate-800/90 text-slate-300 border-white/15'
                }`}>
                  Moral {feedback.moraleAfter}% ({feedback.moraleDelta > 0 ? `+${feedback.moraleDelta}` : feedback.moraleDelta})
                </span>
              )}
              {feedback.fatigueAfter !== undefined && feedback.fatigueDelta !== undefined && (
                <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs border ${
                  feedback.fatigueAfter >= 85
                    ? 'bg-rose-500/20 text-rose-300 border-rose-400/40'
                    : feedback.fatigueAfter >= 66
                    ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                    : feedback.fatigueDelta <= 0
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35'
                    : 'bg-sky-500/15 text-sky-200 border-sky-400/35'
                }`}>
                  Fatiga {feedback.fatigueAfter}% ({feedback.fatigueDelta > 0 ? `+${feedback.fatigueDelta}` : feedback.fatigueDelta})
                </span>
              )}
              {feedback.rotationUsed && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs border bg-sky-500/20 text-sky-200 border-sky-400/40">
                  Rotación táctica
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
};
