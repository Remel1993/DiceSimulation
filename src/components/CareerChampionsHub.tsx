// Career Champions League Hub
import React, { useState, useMemo } from 'react';
import { Trophy, Dices, Shield as ShieldIcon, ChevronRight, Calendar, Award, CheckCircle, CheckCircle2, XCircle, Clock, Sparkles, Layers, ArrowLeft, RotateCcw, ShieldCheck, Dumbbell, Target, Lock, BarChart3, Swords } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clPhaseLabel, getChampionsObjectiveTarget, CL_PHASE_ORDER, tacticalOptions, sameDist, generateLeagueSchedule, getChampionsMatchKey, isInjuryValidForScope, hasTrainedForMatchKey } from '../lib/career';
import { sortStandings } from '../lib/leagueEngine';
import { sanitizeChampionsBracket } from '../lib/championsSanitizer';
import { isSwissCustomComp, getSwissStandingsMeta } from '../lib/swissEngine';
import { isUserSwissPlayoffBye, getSwissDirectTargetPhase } from '../lib/seasonSync';
import { useBackHandler } from '@/lib/backNavigation';
import {
  FmDrawEqualsIcon,
  FmLossCrossIcon,
  FmVictoryHandshakeIcon
} from './ui/FmIcons';

interface CareerChampionsHubProps {
  career: any;
  team: any;
  clComp: any;
  clInfo: any;
  onOpenNewSeason?: () => void;
  onBackToCareer?: () => void;
  onOpenDrill?: () => void;
  onOpenTraining?: () => void;
  onSetTactic?: (tactic: any) => void;
  isChampionsDate?: boolean;
  isDrawWeek?: boolean;
  currentWeek?: number;
  nextClWeek?: number | null;
  ui: any;
}

export const CareerChampionsHub: React.FC<CareerChampionsHubProps> = ({
  career,
  team,
  clComp,
  clInfo,
  onOpenNewSeason,
  onBackToCareer,
  onOpenDrill,
  onOpenTraining,
  onSetTactic,
  isChampionsDate = true,
  isDrawWeek = false,
  currentWeek = 1,
  nextClWeek,
  ui
}) => {
  const { Shield } = ui || {};
  const [subTab, setSubTab] = useState<'match' | 'tactic' | 'groups' | 'bracket' | 'schedule' | 'objective'>('match');
  const [selectedGroupIdx, setSelectedGroupIdx] = useState<number | null>(null);
  const [bracketRoundFilter, setBracketRoundFilter] = useState<'ALL' | string>('ALL');

  useBackHandler(subTab !== 'match', () => setSubTab('match'));
  useBackHandler(selectedGroupIdx !== null, () => setSelectedGroupIdx(null));

  // Identificar el equipo del modo carrera dentro de la Champions (C1)
  // Siempre se vincula al equipo que actualmente entrena el mánager para evitar desincronizaciones al cambiar de club
  const careerClTeam = useMemo(() => {
    if (!clComp?.teams?.length || !team?.name) return null;
    return clComp.teams.find((t: any) => t.name === team.name) || null;
  }, [clComp?.teams, team?.name]);

  const phase = clComp?.phase || 'groups';
  const matchday = clComp?.matchday || 0;

  // Bracket seguro y auto-reparado con formato oficial UEFA (ida y vuelta en Octavos/Cuartos/Semis, partido único en Final)
  const safeBracket = useMemo(() => {
    return sanitizeChampionsBracket(clComp?.bracket, clComp?.teams) || clComp?.bracket;
  }, [clComp?.bracket, clComp?.teams]);

  const isFinalPlayed = Boolean(safeBracket?.Final?.[0]?.sh !== null && safeBracket?.Final?.[0]?.sh !== undefined);
  const isFinished = Boolean(clComp?.showWinner || phase === 'Terminado' || isFinalPlayed);

  // Base táctica y opciones
  const baseTactic = useMemo(() => ({
    att: career.baseDist?.att || team?.att || 3,
    opp: career.baseDist?.opp || team?.opp || 3,
    def: career.baseDist?.def || team?.def || 3
  }), [career.baseDist, team]);

  const clEffectiveMatchKey = getChampionsMatchKey(career.season || career.clSeason || clComp?.season || 1, clComp?.phase || 'groups', clComp?.matchday || 0);
  const effectiveTactic = useMemo(() => {
    const tactic = career.tactic ? { ...career.tactic } : { ...baseTactic };
    if (isInjuryValidForScope(career.activeInjury, { scope: 'C1', matchKey: clEffectiveMatchKey })) {
      const attr = career.activeInjury.attr as 'att' | 'opp' | 'def';
      if (attr) {
        tactic[attr] = Math.max(1, (tactic[attr] || 1) - 1);
      }
    }
    return tactic;
  }, [career.tactic, baseTactic, career.activeInjury, clEffectiveMatchKey]);

  const totalTeamStrength = baseTactic.att + baseTactic.opp + baseTactic.def;
  const currentTier = career?.tier || team?.tier || 1;
  const tacticOptionsList = useMemo(() => tacticalOptions(baseTactic, currentTier), [baseTactic, currentTier]);

  // Buscar el grupo del usuario
  const userGroup = useMemo(() => {
    if (!clComp?.groups || !careerClTeam) return null;
    return clComp.groups.find((g: any) => g.teamIds?.some((id: any) => String(id) === String(careerClTeam.id))) || null;
  }, [clComp, careerClTeam]);

  // Si no se ha seleccionado grupo manualmente, mostrar por defecto el grupo del usuario
  const activeGroupIdx = useMemo(() => {
    if (selectedGroupIdx !== null) return selectedGroupIdx;
    if (!userGroup || !clComp?.groups) return 0;
    const idx = clComp.groups.findIndex((g: any) => g.name === userGroup.name);
    return idx >= 0 ? idx : 0;
  }, [selectedGroupIdx, userGroup, clComp]);

  // Determinar si el club no clasificó a Champions esta temporada
  // Si el club que entrena el usuario no está entre los participantes de C1, no está clasificado
  const isNotQualified = useMemo(() => {
    return !careerClTeam;
  }, [careerClTeam]);

  // Encontrar el último partido jugado por el usuario en Champions League (cronológicamente el más reciente)
  const lastPlayedChampionsMatch = useMemo(() => {
    // Si el club no clasificó o no tiene equipo asignado en Champions, no renderizar tarjeta de partido previo
    if (isNotQualified || !careerClTeam || careerClTeam.id === undefined || careerClTeam.id === null) return null;
    const userClId = careerClTeam.id;

    // 1. Buscar en el historial general de Champions (C1) - index 0 es la jornada más reciente
    let historyMatch: any = null;
    if (Array.isArray(clComp?.history) && clComp.history.length > 0) {
      for (let i = 0; i < clComp.history.length; i++) {
        const h = clComp.history[i];
        const m = (h.results || []).find((r: any) => r && (r.hId === userClId || r.aId === userClId));
        if (m) {
          const ht = (clComp?.teams || []).find((t: any) => t.id === m.hId) || { name: 'Local' };
          const at = (clComp?.teams || []).find((t: any) => t.id === m.aId) || { name: 'Visitante' };
          const isHome = m.hId === userClId;
          const myScore = isHome ? m.sh : m.sa;
          const rivalScore = isHome ? m.sa : m.sh;
          const rivalTeam = (isHome ? at : ht) || { name: 'Rival Europeo' };
          const dayStr = String(h.day ?? '');
          const hasPenalties = m.penH !== null && m.penH !== undefined && m.penA !== null && m.penA !== undefined && m.penH !== m.penA;
          const myPen = isHome ? m.penH : m.penA;
          const rivalPen = isHome ? m.penA : m.penH;
          const res = myScore > rivalScore
            ? 'W'
            : myScore === rivalScore
              ? (hasPenalties && dayStr.toLowerCase().includes('final') ? (myPen > rivalPen ? 'W' : 'L') : 'D')
              : 'L';

          // Detectar si fue partido de eliminatoria de ida y vuelta
          let aggregateInfo: any = null;
          const isKnockout = ['Octavos', 'Cuartos', 'Semis'].some(p => dayStr.includes(p));
          const phaseKey = ['Octavos', 'Cuartos', 'Semis'].find(p => dayStr.includes(p));
          
          if (isKnockout && phaseKey && safeBracket?.[phaseKey]) {
            const bMatches = Array.isArray(safeBracket[phaseKey]) ? safeBracket[phaseKey] : [safeBracket[phaseKey]];
            const bMatch = bMatches.find((bm: any) => bm && (bm.hId === userClId || bm.aId === userClId));
            if (bMatch && bMatch.sh !== null) {
              const hasVuelta = bMatch.sh2 !== null && bMatch.sh2 !== undefined;
              const isVuelta = dayStr.includes('Vuelta') || hasVuelta;

              // En la ida: hId es Local, aId es Visitante
              // En la vuelta: aId es Local (recibe la vuelta), hId es Visitante
              // Totales globales:
              // hId: goles en ida (sh) + goles en vuelta (sh2)
              // aId: goles en ida (sa) + goles en vuelta (sa2)
              const totHId = (bMatch.sh || 0) + (bMatch.sh2 || 0);
              const totAId = (bMatch.sa || 0) + (bMatch.sa2 || 0);

              // Alinear el resultado global de cara al escudo mostrado a la izquierda y derecha en este partido
              const leftTotal = isVuelta ? totAId : totHId;
              const rightTotal = isVuelta ? totHId : totAId;
              const globalLeft = isVuelta ? totAId : totHId;
              const globalRight = isVuelta ? totHId : totAId;

              let qualified = null;
              if (hasVuelta) {
                let winnerId = null;
                if (totHId > totAId) winnerId = bMatch.hId;
                else if (totAId > totHId) winnerId = bMatch.aId;
                else if (bMatch.penH !== null && bMatch.penH !== undefined && bMatch.penA !== null && bMatch.penA !== undefined && bMatch.penH !== bMatch.penA) {
                  winnerId = bMatch.penH > bMatch.penA ? bMatch.hId : bMatch.aId;
                }
                if (winnerId !== null) {
                  qualified = winnerId === userClId;
                }
              }

              let penaltiesText = null;
              if (hasVuelta && bMatch.penH !== null && bMatch.penH !== undefined && bMatch.penA !== null && bMatch.penA !== undefined) {
                const penLeft = isVuelta ? bMatch.penA : bMatch.penH;
                const penRight = isVuelta ? bMatch.penH : bMatch.penA;
                penaltiesText = `(${penLeft}-${penRight} pen.)`;
              }

              aggregateInfo = {
                phaseName: phaseKey,
                isVuelta,
                leg1Score: `${bMatch.sh} - ${bMatch.sa}`,
                leg2Score: hasVuelta ? `${bMatch.sh2} - ${bMatch.sa2}` : null,
                leftTotal,
                rightTotal,
                globalScoreText: hasVuelta ? `${globalLeft} - ${globalRight}` : `${bMatch.sh} - ${bMatch.sa}`,
                penaltiesText,
                qualified
              };
            }
          }

          const clLogEntry = (career.seasonLog || []).find((l: any) => l.isChampions);

          historyMatch = {
            dayLabel: h.day,
            home: ht,
            away: at,
            isHome,
            scoreH: m.sh,
            scoreA: m.sa,
            penH: m.penH,
            penA: m.penA,
            myScore,
            rivalScore,
            rivalTeam,
            result: res,
            aggregateInfo,
            pe: clLogEntry?.pe ?? (res === 'W' ? 3 : res === 'D' ? 2 : 0),
            rep: clLogEntry?.rep ?? (res === 'W' ? 0.8 : res === 'D' ? 0.3 : -0.1)
          };
          break;
        }
      }
    }

    if (historyMatch) return historyMatch;

    const clLogEntry = (career.seasonLog || []).find((l: any) => l.isChampions);
    if (clLogEntry && !isNotQualified) {
      return {
        dayLabel: `Champions · ${clPhaseLabel(clLogEntry.phase || 'groups')}`,
        home: null,
        away: null,
        isHome: true,
        scoreH: clLogEntry.gf,
        scoreA: clLogEntry.ga,
        myScore: clLogEntry.gf,
        rivalScore: clLogEntry.ga,
        rivalTeam: { name: clLogEntry.rival || 'Rival Europeo' },
        result: clLogEntry.result,
        aggregateInfo: null,
        pe: clLogEntry.pe,
        rep: clLogEntry.rep
      };
    }

    return null;
  }, [career.seasonLog, clComp, careerClTeam, isNotQualified, safeBracket]);

  // Calcular el partido actual del usuario en Champions
  const currentMatchData = useMemo(() => {
    if (!clComp || !careerClTeam) return null;

    if (phase === 'swiss') {
      const swissRounds = Array.isArray(clComp.swissSchedule) ? clComp.swissSchedule : [];
      const currentRound = swissRounds[matchday] || [];
      const match = currentRound.find((m: any) => m && (String(m.homeId) === String(careerClTeam.id) || String(m.awayId) === String(careerClTeam.id)));
      if (match) {
        const rawHome = (clComp?.teams || []).find((t: any) => String(t.id) === String(match.homeId));
        const rawAway = (clComp?.teams || []).find((t: any) => String(t.id) === String(match.awayId));
        const isHome = String(match.homeId) === String(careerClTeam.id);
        const rival = isHome ? rawAway : rawHome;
        return {
          match,
          home: rawHome,
          away: rawAway,
          isHome,
          rival,
          phaseLabel: `Fase de Liga · Jornada ${matchday + 1} de ${swissRounds.length || 8}`,
          groupName: 'Clasificación Única',
          isVuelta: false,
          aggregate: null
        };
      }
    } else if (phase === 'groups') {
      if (!userGroup) return null;
      const groupTeams = (clComp.teams || []).filter((t: any) => userGroup.teamIds?.includes(t.id));
      const schedule = generateLeagueSchedule(groupTeams, true);
      const roundIdx = matchday % 6;
      const currentRound = schedule[roundIdx] || [];
      const match = currentRound.find((m: any) => String(m.homeId) === String(careerClTeam.id) || String(m.awayId) === String(careerClTeam.id));
      if (match) {
        const rawHome = (clComp?.teams || []).find((t: any) => String(t.id) === String(match.homeId));
        const rawAway = (clComp?.teams || []).find((t: any) => String(t.id) === String(match.awayId));
        const isHome = String(match.homeId) === String(careerClTeam.id);
        const rival = isHome ? rawAway : rawHome;
        return {
          match,
          home: rawHome,
          away: rawAway,
          isHome,
          rival,
          phaseLabel: `Fase de Grupos · Jornada ${roundIdx + 1} de 6`,
          groupName: userGroup.name,
          isVuelta: false,
          aggregate: null
        };
      }
    } else if (['Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'Final'].includes(phase)) {
      const bracketMatches = Array.isArray(safeBracket?.[phase])
        ? safeBracket[phase]
        : [safeBracket?.[phase]].filter(Boolean);

      const match = bracketMatches.find((m: any) => m && (String(m.hId) === String(careerClTeam.id) || String(m.aId) === String(careerClTeam.id)));
      if (match) {
        const isVuelta = matchday % 2 !== 0 && phase !== 'Final';
        const homeId = isVuelta ? match.aId : match.hId;
        const awayId = isVuelta ? match.hId : match.aId;
        const rawHome = (clComp?.teams || []).find((t: any) => String(t.id) === String(homeId));
        const rawAway = (clComp?.teams || []).find((t: any) => String(t.id) === String(awayId));
        const isHome = String(homeId) === String(careerClTeam.id);
        const rival = isHome ? rawAway : rawHome;

        let aggregate = null;
        if (isVuelta && match.sh !== null && match.sa !== null) {
          // Ida: match.sh (goles anotados por match.hId), match.sa (goles anotados por match.aId)
          // En la vuelta: rawHome es match.aId (Local a la izquierda) y rawAway es match.hId (Visitante a la derecha)
          aggregate = {
            homeLeg1: match.sa, // goles que metió el que ahora es local en la ida
            awayLeg1: match.sh  // goles que metió el que ahora es visitante en la ida
          };
        }

        const legText = phase === 'Final' ? 'Gran Final (Partido Único)' : isVuelta ? 'Vuelta' : 'Ida';
        return {
          match,
          home: rawHome,
          away: rawAway,
          isHome,
          rival,
          phaseLabel: `${clPhaseLabel(phase)} · ${legText}`,
          isVuelta,
          aggregate,
          leg1Score: (aggregate && aggregate.homeLeg1 !== null && aggregate.awayLeg1 !== null)
            ? `${aggregate.homeLeg1} - ${aggregate.awayLeg1}`
            : (match.sh !== null && match.sa !== null ? `${match.sh} - ${match.sa}` : null)
        };
      }
    }
    return null;
  }, [clComp, safeBracket, careerClTeam, phase, matchday, userGroup]);

  // Clave de partido de Champions League para independizar entrenamiento
  const clMatchKey = useMemo(() => {
    const s = career.season || career.clSeason || clComp?.season || 1;
    const p = clComp?.phase || 'groups';
    const md = clComp?.matchday || 0;
    return getChampionsMatchKey(s, p, md);
  }, [career.season, career.clSeason, clComp?.phase, clComp?.matchday, clComp?.season]);

  const activeClInjury = isInjuryValidForScope(career.activeInjury, { scope: 'C1', matchKey: clMatchKey })
    ? career.activeInjury
    : null;

  const hasTrainedThisClMatch = useMemo(() => {
    return hasTrainedForMatchKey(career, clMatchKey);
  }, [career, clMatchKey]);

  // Determinar si el club fue campeón de Champions
  const isChampion = useMemo(() => {
    if (isNotQualified) return false;
    const finalMatch = safeBracket?.Final?.[0] || safeBracket?.Final;
    if (!isFinished || !finalMatch || !careerClTeam) return false;
    const { hId, aId, sh, sa, penH, penA } = finalMatch;
    if (sh === null || sa === null) return false;
    let winnerId = null;
    if (sh > sa) winnerId = hId;
    else if (sa > sh) winnerId = aId;
    else if (penH !== null && penH !== undefined && penA !== null && penA !== undefined && penH !== penA) winnerId = penH > penA ? hId : aId;
    return winnerId === careerClTeam.id;
  }, [isNotQualified, isFinished, safeBracket, careerClTeam]);

  // Determinar si el club fue finalista (subcampeón) de Champions
  const isFinalist = useMemo(() => {
    if (isNotQualified || !careerClTeam) return false;
    const finalMatch = safeBracket?.Final?.[0] || safeBracket?.Final;
    if (!finalMatch) return false;
    return finalMatch.hId === careerClTeam.id || finalMatch.aId === careerClTeam.id;
  }, [isNotQualified, careerClTeam, safeBracket]);

  // Determinar si clasificó directo a Octavos/Cuartos y está exento en Play-offs (Top 8 / Top 4)
  const isSwissPlayoffBye = useMemo(() => {
    if (isNotQualified || isFinished || !careerClTeam || !clComp) return false;
    return isUserSwissPlayoffBye(clComp, careerClTeam.name, careerClTeam.id);
  }, [isNotQualified, isFinished, careerClTeam, clComp]);

  const directTargetPhase = useMemo(
    () => (isSwissPlayoffBye ? getSwissDirectTargetPhase(clComp) : null),
    [isSwissPlayoffBye, clComp]
  );

  // Determinar si sigue vivo en Champions
  const isAlive = useMemo(() => {
    if (isNotQualified) return false;
    if (isFinished) return false;
    if (!careerClTeam) return false;
    if (phase === 'groups' || phase === 'swiss') return true;
    if (isSwissPlayoffBye) return true;
    return !!currentMatchData?.match;
  }, [isNotQualified, isFinished, careerClTeam, phase, isSwissPlayoffBye, currentMatchData]);

  // Objetivo continental
  const clObjective = useMemo(() => {
    const target = getChampionsObjectiveTarget(career.tier || 1);
    const targetRank = CL_PHASE_ORDER.indexOf(target.targetPhase);
    const currentRank = CL_PHASE_ORDER.indexOf(phase);
    let done = false;
    let progress = 20;
    let status: 'completed' | 'on_track' | 'at_risk' | 'failed' = 'on_track';
    let statusLabel = 'En Carrera';

    if (isNotQualified) {
      done = false;
      progress = 0;
      status = 'failed';
      statusLabel = 'No Clasificado';
    } else if (isChampion) {
      done = true;
      progress = 100;
      status = 'completed';
      statusLabel = '¡Campeón de Europa!';
    } else if (!isAlive && !isFinished) {
      if (currentRank >= targetRank) {
        done = true;
        progress = 100;
        status = 'completed';
        statusLabel = 'Objetivo Cumplido';
      } else {
        done = false;
        progress = Math.max(10, Math.round((currentRank / (targetRank || 1)) * 80));
        status = 'failed';
        statusLabel = 'Eliminado';
      }
    } else if (isFinished && !isChampion) {
      if (currentRank >= targetRank) {
        done = true;
        progress = 100;
        status = 'completed';
        statusLabel = 'Objetivo Cumplido';
      } else {
        done = false;
        status = 'failed';
        statusLabel = 'No Alcanzado';
      }
    } else {
      if (currentRank >= targetRank) {
        done = true;
        progress = 100;
        status = 'completed';
        statusLabel = 'Objetivo Alcanzado';
      } else {
        done = false;
        progress = Math.max(20, Math.min(90, Math.round(((currentRank + 1) / (targetRank + 1)) * 90)));
        status = 'on_track';
        statusLabel = `En ${clPhaseLabel(directTargetPhase || phase)}`;
      }
    }

    return { target, done, progress, status, statusLabel };
  }, [isNotQualified, career.tier, phase, directTargetPhase, isChampion, isAlive, isFinished]);

  return (
    <div className='space-y-2.5 text-white'>
      {/* HEADER DE CHAMPIONS LEAGUE */}
      <div className='relative overflow-hidden rounded-md bg-gradient-to-br from-blue-950/90 via-[#06180d]/95 to-indigo-950/90 border border-blue-500/35 p-2.5 sm:p-3 shortland:p-2 shadow-xl'>
        <div className='relative z-10 flex flex-col gap-2.5'>
          <div className='flex items-center justify-between gap-2'>
            <div className='flex items-center gap-2 min-w-0'>
              <div className='w-9 h-9 rounded-sm bg-[#041109]/90 flex items-center justify-center border border-blue-400/35 shrink-0'>
                <Trophy size={18} className='text-amber-300' />
              </div>
              <div className='min-w-0'>
                <div className='flex items-center gap-1.5 flex-wrap'>
                  <span className='text-[8px] font-black uppercase tracking-wider text-blue-300 bg-blue-500/15 px-1.5 py-0.5 rounded-xs border border-blue-500/30'>
                    UEFA Champions League
                  </span>
                  <span className='text-[8.5px] font-bold text-slate-400'>
                    Temp. {career.season || 1}
                  </span>
                </div>
                <h2 className='text-xs sm:text-sm font-black uppercase italic tracking-tight text-white mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-tight break-words'>
                  <span className='leading-tight break-words'>{team?.name || 'Tu Club'}</span>
                  {careerClTeam && (
                    <span className='text-[10px] font-bold text-slate-300 not-italic shrink-0'>
                      ({careerClTeam.att}/{careerClTeam.opp}/{careerClTeam.def})
                    </span>
                  )}
                </h2>
              </div>
            </div>

            {/* Badge de estado en Europa */}
            <div className='shrink-0'>
              {isChampion ? (
                <div className='bg-gradient-to-r from-yellow-500 to-amber-500 text-slate-950 font-black text-[8.5px] uppercase px-2.5 py-1 rounded-xs shadow flex items-center gap-1'>
                  <Trophy size={11} /> Campeón
                </div>
              ) : isNotQualified ? (
                <div className='bg-slate-800/85 text-slate-400 border border-white/10 font-black text-[8.5px] uppercase px-2 py-1 rounded-xs flex items-center gap-1'>
                  <XCircle size={10} className='text-slate-400' /> No Clasif.
                </div>
              ) : isAlive ? (
                <div className='bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-black text-[8.5px] uppercase px-2 py-1 rounded-xs flex items-center gap-1'>
                  <Sparkles size={10} /> {clPhaseLabel(directTargetPhase || phase)}
                </div>
              ) : (
                <div className='bg-red-500/20 text-red-300 border border-red-500/35 font-black text-[8.5px] uppercase px-2 py-1 rounded-xs flex items-center gap-1'>
                  <XCircle size={10} /> Eliminado
                </div>
              )}
            </div>
          </div>

          {/* Estadísticas de Champions del Club */}
          {careerClTeam && (
            <div className='grid grid-cols-5 gap-1.5 bg-[#041109]/85 rounded-sm p-2 border border-white/10'>
              <div className='text-center'>
                <p className='text-[7.5px] font-black uppercase text-slate-400'>PJ</p>
                <p className='text-[11px] font-black text-white tabular-nums'>{careerClTeam.p || 0}</p>
              </div>
              <div className='text-center'>
                <p className='text-[7.5px] font-black uppercase text-slate-400'>V - E - D</p>
                <p className='text-[11px] font-black text-white tabular-nums'>
                  {careerClTeam.w || 0}-{careerClTeam.d || 0}-{careerClTeam.l || 0}
                </p>
              </div>
              <div className='text-center'>
                <p className='text-[7.5px] font-black uppercase text-slate-400'>GF / GC</p>
                <p className='text-[11px] font-black text-white tabular-nums'>
                  {careerClTeam.gf || 0}/{careerClTeam.ga || 0}
                </p>
              </div>
              <div className='text-center'>
                <p className='text-[7.5px] font-black uppercase text-slate-400'>DG</p>
                <p className='text-[11px] font-black text-emerald-400 tabular-nums'>
                  {((careerClTeam.gf || 0) - (careerClTeam.ga || 0)) > 0 ? `+${(careerClTeam.gf || 0) - (careerClTeam.ga || 0)}` : ((careerClTeam.gf || 0) - (careerClTeam.ga || 0))}
                </p>
              </div>
              <div className='text-center'>
                <p className='text-[7.5px] font-black uppercase text-blue-400'>PTS</p>
                <p className='text-[11px] font-black text-blue-300 tabular-nums'>{careerClTeam.pts || 0}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* NAVEGACIÓN DE SUB-PESTAÑAS */}
      <div className='grid grid-cols-3 sm:grid-cols-6 gap-1 bg-[#041109]/56 p-1 rounded-md border border-emerald-400/20 text-[8.5px] font-black uppercase tracking-wider'>
        <button
          onClick={() => setSubTab('match')}
          className={`py-1.5 rounded-sm transition-all flex items-center justify-center gap-1 cursor-pointer ${
            subTab === 'match'
              ? 'bg-[#0a233d] text-blue-100 border border-blue-400/50 shadow-sm'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Dices size={11} />
          <span>Partido</span>
        </button>
        <button
          onClick={() => setSubTab('tactic')}
          className={`py-1.5 rounded-sm transition-all flex items-center justify-center gap-1 cursor-pointer ${
            subTab === 'tactic'
              ? 'bg-[#0a233d] text-blue-100 border border-blue-400/50 shadow-sm'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <ShieldCheck size={11} />
          <span>Táctica</span>
        </button>
        <button
          onClick={() => setSubTab('groups')}
          className={`py-1.5 rounded-sm transition-all flex items-center justify-center gap-1 cursor-pointer ${
            subTab === 'groups'
              ? 'bg-[#0a233d] text-blue-100 border border-blue-400/50 shadow-sm'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Layers size={11} />
          <span>Grupos</span>
        </button>
        <button
          onClick={() => setSubTab('bracket')}
          className={`py-1.5 rounded-sm transition-all flex items-center justify-center gap-1 cursor-pointer ${
            subTab === 'bracket'
              ? 'bg-[#0a233d] text-blue-100 border border-blue-400/50 shadow-sm'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Trophy size={11} />
          <span>Cuadro</span>
        </button>
        <button
          onClick={() => setSubTab('schedule')}
          className={`py-1.5 rounded-sm transition-all flex items-center justify-center gap-1 cursor-pointer ${
            subTab === 'schedule'
              ? 'bg-[#0a233d] text-blue-100 border border-blue-400/50 shadow-sm'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Calendar size={11} />
          <span>Fechas</span>
        </button>
        <button
          onClick={() => setSubTab('objective')}
          className={`py-1.5 rounded-sm transition-all flex items-center justify-center gap-1 cursor-pointer ${
            subTab === 'objective'
              ? 'bg-[#0a233d] text-blue-100 border border-blue-400/50 shadow-sm'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Award size={11} />
          <span>Objetivo</span>
        </button>
      </div>

      {/* CONTENIDO DE SUB-PESTAÑAS */}
      <AnimatePresence mode='wait'>
        {/* SUB-PESTAÑA 1: PARTIDO ACTIVO / PRÓXIMO CRUCE */}
        {subTab === 'match' && (
          <motion.div
            key='match'
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.11 }}
            className='space-y-2.5'
          >
            {/* SECCIÓN 1: ÚLTIMO PARTIDO JUGADO EN CHAMPIONS (CON RESULTADO) */}
            {lastPlayedChampionsMatch && (
              <div className='bg-[#06180d]/54 rounded-md p-2.5 sm:p-3 shortland:p-2 border border-blue-500/35 shadow-lg space-y-2'>
                <div className='flex items-center justify-between gap-2'>
                  <div className='flex items-center gap-1.5'>
                    <span className='text-[8px] font-black uppercase tracking-wider text-blue-300 bg-blue-500/15 px-1.5 py-0.5 rounded-xs border border-blue-500/25'>
                      Último Partido
                    </span>
                    <span className='text-[8px] font-bold text-slate-400'>
                      {lastPlayedChampionsMatch.dayLabel}
                    </span>
                  </div>
                  <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-xs inline-flex items-center gap-1 ${
                    lastPlayedChampionsMatch.result === 'W'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : lastPlayedChampionsMatch.result === 'D'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-red-500/20 text-red-300 border border-red-500/40'
                  }`}>
                    {lastPlayedChampionsMatch.result === 'W' ? (
                      <FmVictoryHandshakeIcon size={10} className='text-emerald-300' />
                    ) : lastPlayedChampionsMatch.result === 'D' ? (
                      <FmDrawEqualsIcon size={9} className='text-amber-300' />
                    ) : (
                      <FmLossCrossIcon size={9} className='text-red-300' />
                    )}
                    <span>{lastPlayedChampionsMatch.result === 'W' ? 'Victoria' : lastPlayedChampionsMatch.result === 'D' ? 'Empate' : 'Derrota'}</span>
                  </span>
                </div>

                <div className='bg-[#041109]/85 rounded-sm p-2 border border-white/10 flex items-center justify-between gap-2'>
                  <div className='flex items-center gap-1.5 min-w-0 flex-1'>
                    <Shield
                      color1={lastPlayedChampionsMatch.isHome ? (team?.color1 || lastPlayedChampionsMatch.home?.color1) : lastPlayedChampionsMatch.home?.color1}
                      color2={lastPlayedChampionsMatch.isHome ? (team?.color2 || lastPlayedChampionsMatch.home?.color2) : lastPlayedChampionsMatch.home?.color2}
                      initial={lastPlayedChampionsMatch.isHome ? (team?.name || lastPlayedChampionsMatch.home?.name) : lastPlayedChampionsMatch.home?.name}
                      size='xs'
                      isFlag={lastPlayedChampionsMatch.isHome ? (team?.isFlag ?? lastPlayedChampionsMatch.home?.isFlag) : lastPlayedChampionsMatch.home?.isFlag}
                    />
                    <span className={`text-[10px] font-black uppercase leading-tight break-words ${lastPlayedChampionsMatch.isHome ? 'text-blue-300' : 'text-white'}`}>
                      {lastPlayedChampionsMatch.isHome ? (team?.name || lastPlayedChampionsMatch.home?.name) : (lastPlayedChampionsMatch.home?.name || lastPlayedChampionsMatch.rivalTeam?.name)}
                    </span>
                  </div>

                  <div className='text-center shrink-0 px-2.5 py-0.5 bg-black/60 rounded-sm border border-white/10'>
                    <span className='text-xs font-black italic text-white tabular-nums tracking-wider'>
                      {lastPlayedChampionsMatch.scoreH} - {lastPlayedChampionsMatch.scoreA}
                    </span>
                    {lastPlayedChampionsMatch.penH !== null && lastPlayedChampionsMatch.penH !== undefined && (
                      <span className='block text-[7.5px] font-bold text-amber-300'>
                        ({lastPlayedChampionsMatch.penH}-{lastPlayedChampionsMatch.penA} pen.)
                      </span>
                    )}
                  </div>

                  <div className='flex items-center justify-end gap-1.5 min-w-0 flex-1 text-right'>
                    <span className={`text-[10px] font-black uppercase leading-tight break-words ${!lastPlayedChampionsMatch.isHome ? 'text-blue-300' : 'text-white'}`}>
                      {!lastPlayedChampionsMatch.isHome ? (team?.name || lastPlayedChampionsMatch.away?.name) : (lastPlayedChampionsMatch.away?.name || lastPlayedChampionsMatch.rivalTeam?.name)}
                    </span>
                    <Shield
                      color1={!lastPlayedChampionsMatch.isHome ? (team?.color1 || lastPlayedChampionsMatch.away?.color1) : lastPlayedChampionsMatch.away?.color1}
                      color2={!lastPlayedChampionsMatch.isHome ? (team?.color2 || lastPlayedChampionsMatch.away?.color2) : lastPlayedChampionsMatch.away?.color2}
                      initial={!lastPlayedChampionsMatch.isHome ? (team?.name || lastPlayedChampionsMatch.away?.name) : lastPlayedChampionsMatch.away?.name}
                      size='xs'
                      isFlag={!lastPlayedChampionsMatch.isHome ? (team?.isFlag ?? lastPlayedChampionsMatch.away?.isFlag) : lastPlayedChampionsMatch.away?.isFlag}
                    />
                  </div>
                </div>

                {/* Resumen Global de Eliminatoria (Ida y Vuelta) */}
                {lastPlayedChampionsMatch.aggregateInfo && (
                  <div className='bg-blue-950/60 rounded-sm p-2 border border-blue-400/30 flex flex-wrap items-center justify-between gap-2 text-[8px] font-bold text-slate-200'>
                    <div className='flex items-center gap-2'>
                      {lastPlayedChampionsMatch.aggregateInfo.globalScoreText ? (
                        <span className='bg-blue-600 px-2 py-0.5 rounded-xs font-black text-white text-[9px] tracking-wide'>
                          GLOBAL: {lastPlayedChampionsMatch.aggregateInfo.globalScoreText} {lastPlayedChampionsMatch.aggregateInfo.penaltiesText || ''}
                        </span>
                      ) : (
                        <span className='bg-blue-600/80 px-2 py-0.5 rounded-xs font-black text-white text-[8.5px]'>
                          GLOBAL: {lastPlayedChampionsMatch.aggregateInfo.myTotal} - {lastPlayedChampionsMatch.aggregateInfo.rivalTotal}
                        </span>
                      )}
                    </div>
                    {lastPlayedChampionsMatch.aggregateInfo.qualified !== null && (
                      <span className={`px-2 py-0.5 rounded-xs font-black uppercase tracking-wider text-[8px] ${
                        lastPlayedChampionsMatch.aggregateInfo.qualified
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-red-500/20 text-red-300 border border-red-500/30'
                      }`}>
                        {lastPlayedChampionsMatch.aggregateInfo.qualified ? 'Clasificado' : 'Eliminado'}
                      </span>
                    )}
                  </div>
                )}

                <div className='flex items-center justify-between text-[8px] font-bold text-slate-400 px-0.5'>
                  <span>Balance Continental: +{lastPlayedChampionsMatch.pe || 0} PE</span>
                  <span className={(lastPlayedChampionsMatch.rep || 0) > 0 ? 'text-emerald-400 font-black' : (lastPlayedChampionsMatch.rep || 0) < 0 ? 'text-rose-400 font-black' : 'text-slate-400 font-bold'}>
                    {(lastPlayedChampionsMatch.rep || 0) > 0 ? `+${lastPlayedChampionsMatch.rep}` : `${lastPlayedChampionsMatch.rep || 0}`} Reputación
                  </span>
                </div>
              </div>
            )}

            {isChampion ? (
              <div className='bg-gradient-to-br from-amber-500/20 via-[#06180d]/54 to-slate-900/58 border border-yellow-500/45 rounded-md p-3 sm:p-4 text-center space-y-2.5 shadow-xl'>
                <Trophy size={32} className='text-yellow-400 mx-auto drop-shadow-[0_0_16px_rgba(250,204,21,0.45)]' />
                <h3 className='text-sm sm:text-base font-black uppercase italic text-white'>¡CAMPEÓN DE CHAMPIONS!</h3>
                <p className='text-[10px] font-bold text-yellow-200/90 max-w-md mx-auto leading-snug'>
                  Gloria continental máxima. Título grabado en el historial europeo.
                </p>
                <div className='flex justify-center gap-2'>
                  <div className='bg-[#041109]/56 px-3 py-1.5 rounded-sm border border-yellow-500/30 text-center'>
                    <p className='text-[8px] font-black uppercase text-yellow-400'>Recompensa Mánager</p>
                    <p className='text-xs font-black text-white'>+10 PE · +8.0 Rep</p>
                  </div>
                </div>
                {onOpenNewSeason ? (
                  <button
                    onClick={onOpenNewSeason}
                    className='w-full cn-primary-cta py-2 rounded-sm text-[10px] font-black uppercase italic tracking-wider shadow-lg active:scale-95 transition-transform flex items-center justify-center gap-1.5 cursor-pointer'
                  >
                    <RotateCcw size={13} className='text-emerald-300' /> Iniciar Nueva Temporada Global
                  </button>
                ) : onBackToCareer ? (
                  <button
                    data-sfx='back'
                    onClick={onBackToCareer}
                    className='w-full bg-slate-800/80 hover:bg-slate-700 text-slate-100 py-2 rounded-sm text-[10px] font-black uppercase italic tracking-wider border border-white/15 active:scale-95 transition-transform cursor-pointer'
                  >
                    Volver a Mi Carrera (Cerrar Temporada)
                  </button>
                ) : null}
              </div>
            ) : currentMatchData ? (
              <div className='bg-[#06180d]/54 rounded-md p-2.5 sm:p-3 shortland:p-2 border border-blue-500/35 space-y-2.5 shadow-xl'>
                <div className='flex items-center justify-between gap-2'>
                  <div className='flex items-center gap-1.5'>
                    <span className='w-1.5 h-1.5 rounded-full bg-blue-400 animate-ping' />
                    <span className='text-[9.5px] font-black uppercase tracking-wider text-blue-300'>
                      Próximo Partido · {currentMatchData.phaseLabel}
                    </span>
                  </div>
                  {currentMatchData.aggregate && (
                    <span className='text-[8.5px] font-black bg-blue-500/20 text-blue-200 px-2 py-0.5 rounded-xs border border-blue-500/30'>
                      Ida: {currentMatchData.leg1Score}
                    </span>
                  )}
                </div>

                {/* Matchup Card */}
                <div className='bg-[#041109]/85 rounded-sm p-2.5 border border-white/10 flex items-center justify-between gap-2'>
                  {/* Local */}
                  <div className='flex-1 flex flex-col items-center text-center min-w-0'>
                    <Shield
                      color1={currentMatchData.isHome ? (team?.color1 || currentMatchData.home?.color1) : currentMatchData.home?.color1}
                      color2={currentMatchData.isHome ? (team?.color2 || currentMatchData.home?.color2) : currentMatchData.home?.color2}
                      initial={currentMatchData.isHome ? (team?.name || currentMatchData.home?.name) : currentMatchData.home?.name}
                      size='sm'
                      isFlag={currentMatchData.isHome ? (team?.isFlag ?? currentMatchData.home?.isFlag) : currentMatchData.home?.isFlag}
                    />
                    <h4 className={`text-[11px] font-black uppercase italic mt-1 leading-tight break-words w-full ${currentMatchData.isHome ? 'text-blue-400' : 'text-white'}`}>
                      {currentMatchData.isHome ? (team?.name || currentMatchData.home?.name) : currentMatchData.home?.name}
                    </h4>
                    <span className='text-[8px] font-bold text-slate-300 bg-black/50 px-1.5 py-0.5 rounded-xs mt-0.5'>
                      {currentMatchData.isHome
                        ? `${effectiveTactic.att}/${effectiveTactic.opp}/${effectiveTactic.def}`
                        : `${currentMatchData.home?.att}/${currentMatchData.home?.opp}/${currentMatchData.home?.def}`}
                    </span>
                  </div>

                  {/* VS */}
                  <div className='px-2 flex flex-col items-center shrink-0'>
                    <span className='text-[11px] font-black italic text-slate-400'>VS</span>
                    <span className='text-[8px] font-bold text-slate-400 uppercase mt-0.5'>
                      {currentMatchData.isHome ? 'En Casa' : 'De Visita'}
                    </span>
                  </div>

                  {/* Visitante */}
                  <div className='flex-1 flex flex-col items-center text-center min-w-0'>
                    <Shield
                      color1={!currentMatchData.isHome ? (team?.color1 || currentMatchData.away?.color1) : currentMatchData.away?.color1}
                      color2={!currentMatchData.isHome ? (team?.color2 || currentMatchData.away?.color2) : currentMatchData.away?.color2}
                      initial={!currentMatchData.isHome ? (team?.name || currentMatchData.away?.name) : currentMatchData.away?.name}
                      size='sm'
                      isFlag={!currentMatchData.isHome ? (team?.isFlag ?? currentMatchData.away?.isFlag) : currentMatchData.away?.isFlag}
                    />
                    <h4 className={`text-[11px] font-black uppercase italic mt-1 leading-tight break-words w-full ${!currentMatchData.isHome ? 'text-blue-400' : 'text-white'}`}>
                      {!currentMatchData.isHome ? (team?.name || currentMatchData.away?.name) : currentMatchData.away?.name}
                    </h4>
                    <span className='text-[8px] font-bold text-slate-300 bg-black/50 px-1.5 py-0.5 rounded-xs mt-0.5'>
                      {!currentMatchData.isHome
                        ? `${effectiveTactic.att}/${effectiveTactic.opp}/${effectiveTactic.def}`
                        : `${currentMatchData.away?.att}/${currentMatchData.away?.opp}/${currentMatchData.away?.def}`}
                    </span>
                  </div>
                </div>

                {/* Dinámicas de Salud / Inmunidad / Lesiones en Champions */}
                <div className='space-y-1.5'>
                  {activeClInjury && (
                    <div className='bg-red-950/55 border border-red-500/40 rounded-sm p-2 flex items-start gap-2'>
                      <span className='text-red-400 font-black text-xs'>⚠️</span>
                      <div className='text-[9px] font-bold text-red-200 leading-snug'>
                        <span className='text-white font-black uppercase block tracking-wider'>
                          Baja temporal por lesión: -1 {activeClInjury.label || activeClInjury.attr?.toUpperCase()}
                        </span>
                        Afecta exclusivamente a este partido europeo. Alta médica automática tras el encuentro.
                      </div>
                    </div>
                  )}

                  {/* Previa de Entrenamiento Champions */}
                  <div className='bg-gradient-to-r from-blue-900/30 via-indigo-900/30 to-purple-900/30 rounded-sm p-2 border border-white/10 flex items-center justify-between gap-2'>
                    <div className='min-w-0'>
                      <div className='flex items-center gap-1.5 flex-wrap'>
                        <p className='text-[9px] font-black uppercase tracking-wider text-blue-300'>
                          Preparación Europea
                        </p>
                        {hasTrainedThisClMatch ? (
                          <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-blue-500/20 text-blue-300 border border-blue-500/30 flex items-center gap-1'>
                            <CheckCircle2 size={9} /> Completada
                          </span>
                        ) : career.medicalImmunityWeeks > 0 ? (
                          <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'>
                            Inmunidad: {career.medicalImmunityWeeks} sem.
                          </span>
                        ) : null}
                      </div>
                      <p className='text-[9px] font-bold text-slate-300 mt-0.5'>
                        {hasTrainedThisClMatch ? 'Intensidad aplicada a este encuentro' : `${career.pe} PE disponibles en tu club`}
                      </p>
                    </div>
                    {(onOpenDrill || onOpenTraining) && (
                      <div className='flex items-center gap-1.5 shrink-0'>
                        {onOpenDrill && (
                          <button
                            onClick={onOpenDrill}
                            disabled={hasTrainedThisClMatch}
                            className={`px-2.5 py-1.5 rounded-sm border text-[8.5px] font-black uppercase italic active:scale-95 transition-all flex items-center gap-1 cursor-pointer ${
                              hasTrainedThisClMatch
                                ? 'bg-slate-800/60 border-white/10 text-slate-500 cursor-not-allowed opacity-60'
                                : 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-500/40 text-amber-300'
                            }`}
                          >
                            <Dices size={11} />
                            {hasTrainedThisClMatch ? 'Hecho' : '1D6'}
                          </button>
                        )}
                        {onOpenTraining && (
                          <button
                            onClick={onOpenTraining}
                            className='px-2.5 py-1.5 rounded-sm bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/45 text-cyan-200 text-[8.5px] font-black uppercase italic active:scale-95 cursor-pointer'
                          >
                            PE
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Panel informativo durante semana de sorteo oficial UEFA (sin manipulación) */}
                {isDrawWeek ? (
                  <div className='space-y-2 pt-0.5'>
                    <div className='p-2.5 bg-[#041109]/85 border border-blue-400/35 rounded-sm space-y-1.5 text-left'>
                      <div className='flex items-center justify-between gap-2 flex-wrap'>
                        <span className='text-[8px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1'>
                          <Calendar size={9} /> Fecha Oficial de Sorteo UEFA · Sem. {currentWeek}
                        </span>
                        <span className='text-[8px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-blue-500/20 text-blue-200 border border-blue-400/30 flex items-center gap-1'>
                          <Lock size={9} /> Sorteo Automático
                        </span>
                      </div>
                      <p className='text-[9.5px] font-medium text-slate-200 leading-snug'>
                        {currentWeek === 2
                          ? 'Sorteo automático de Fase de Grupos (Semana 2).'
                          : 'Sorteo automático de Eliminatorias Directas (Semana 20).'}
                      </p>
                    </div>

                    <div className='grid grid-cols-3 gap-1.5'>
                      <button
                        onClick={() => setSubTab('groups')}
                        className='py-2 font-black uppercase italic text-[9px] tracking-wider rounded-sm bg-blue-600/30 hover:bg-blue-600/50 text-blue-200 border border-blue-400/30 active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
                      >
                        <BarChart3 size={11} className='text-blue-300' />
                        <span>Grupos</span>
                      </button>
                      <button
                        onClick={() => setSubTab('bracket')}
                        className='py-2 font-black uppercase italic text-[9px] tracking-wider rounded-sm bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 border border-purple-400/30 active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
                      >
                        <Swords size={11} className='text-purple-300' />
                        <span>Cuadro</span>
                      </button>
                      <button
                        onClick={() => setSubTab('schedule')}
                        className='py-2 font-black uppercase italic text-[9px] tracking-wider rounded-sm bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
                      >
                        <Calendar size={11} className='text-slate-300' />
                        <span>Calendario</span>
                      </button>
                    </div>
                  </div>
                ) : !isChampionsDate ? (
                  <div className='space-y-2 pt-0.5'>
                    <div className='p-2.5 bg-[#041109]/85 border border-blue-500/30 rounded-sm space-y-1 text-left'>
                      <div className='flex items-center gap-2'>
                        <span className='text-[8px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-blue-500/20 text-blue-300 border border-blue-500/30'>
                          Modo Informativo · {nextClWeek ? `Semana Oficial ${nextClWeek}` : 'Recta Final'}
                        </span>
                      </div>
                      <p className='text-[9.5px] font-medium text-slate-300 leading-snug'>
                        Tu partido de Champions League se disputará {nextClWeek ? <>en la <strong>Semana {nextClWeek}</strong></> : 'en la recta final'} del calendario oficial UEFA (Semana actual: <strong>{currentWeek}</strong>).
                      </p>
                    </div>

                    <div className='grid grid-cols-3 gap-1.5'>
                      <button
                        onClick={() => setSubTab('groups')}
                        className='py-2 font-black uppercase italic text-[9px] tracking-wider rounded-sm bg-blue-600/30 hover:bg-blue-600/50 text-blue-200 border border-blue-400/30 active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
                      >
                        <BarChart3 size={11} className='text-blue-300' />
                        <span>Grupos</span>
                      </button>
                      <button
                        onClick={() => setSubTab('bracket')}
                        className='py-2 font-black uppercase italic text-[9px] tracking-wider rounded-sm bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 border border-purple-400/30 active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
                      >
                        <Swords size={11} className='text-purple-300' />
                        <span>Cuadro</span>
                      </button>
                      <button
                        onClick={() => setSubTab('schedule')}
                        className='py-2 font-black uppercase italic text-[9px] tracking-wider rounded-sm bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
                      >
                        <Calendar size={11} className='text-slate-300' />
                        <span>Calendario</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Hub estrictamente informativo: los partidos solo se juegan desde la interfaz Principal de Carrera */
                  <div className='space-y-2 pt-0.5'>
                    <div className='p-2.5 bg-[#041109]/85 border border-blue-400/30 rounded-sm space-y-1.5 text-left'>
                      <div className='flex items-center justify-between gap-2 flex-wrap'>
                        <span className='text-[8px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-blue-500/20 text-blue-300 border border-blue-500/30 flex items-center gap-1'>
                          <Lock size={9} /> Hub Informativo · Fecha Europea Lista
                        </span>
                        <span className='text-[8px] font-bold text-slate-400 uppercase'>
                          Semana {currentWeek}
                        </span>
                      </div>
                      <p className='text-[9.5px] font-medium text-slate-200 leading-snug'>
                        Vista informativa. Juega o simula este cruce desde <strong>Principal</strong>.
                      </p>
                      {onBackToCareer && (
                        <button
                          data-sfx='back'
                          onClick={onBackToCareer}
                          className='w-full py-2 rounded-sm bg-[#0a1f36]/90 hover:bg-[#102d4d] text-blue-100 border border-blue-400/40 font-black uppercase italic text-[9.5px] tracking-wider active:scale-95 transition-all shadow flex items-center justify-center gap-1.5 cursor-pointer'
                        >
                          <ArrowLeft size={13} className='text-blue-300' />
                          <span>Ir a Principal para Jugar o Simular</span>
                        </button>
                      )}
                    </div>

                    <div className='grid grid-cols-3 gap-1.5'>
                      <button
                        onClick={() => setSubTab('groups')}
                        className='py-2 font-black uppercase italic text-[9px] tracking-wider rounded-sm bg-blue-600/30 hover:bg-blue-600/50 text-blue-200 border border-blue-400/30 active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
                      >
                        <BarChart3 size={11} className='text-blue-300' />
                        <span>Grupos</span>
                      </button>
                      <button
                        onClick={() => setSubTab('bracket')}
                        className='py-2 font-black uppercase italic text-[9px] tracking-wider rounded-sm bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 border border-purple-400/30 active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
                      >
                        <Swords size={11} className='text-purple-300' />
                        <span>Cuadro</span>
                      </button>
                      <button
                        onClick={() => setSubTab('schedule')}
                        className='py-2 font-black uppercase italic text-[9px] tracking-wider rounded-sm bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer'
                      >
                        <Calendar size={11} className='text-slate-300' />
                        <span>Calendario</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : isNotQualified ? (
              <div className='bg-[#06180d]/54 rounded-md p-3.5 sm:p-4 text-center space-y-2.5 border border-white/15 shadow-xl'>
                <div className='w-10 h-10 rounded-sm bg-slate-800/80 border border-white/10 flex items-center justify-center mx-auto'>
                  <XCircle size={22} className='text-slate-400' />
                </div>
                <div>
                  <span className='text-[8px] font-black uppercase tracking-wider text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded-xs border border-white/10'>
                    No Clasificado
                  </span>
                  <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-1.5'>
                    Sin Participación Continental
                  </h3>
                  <p className='text-[10px] font-medium text-slate-300 max-w-md mx-auto mt-1 leading-snug'>
                    Clasifica en Top 4 de 1ª División para acceder a Champions.
                  </p>
                </div>

                <div className='flex flex-col sm:flex-row gap-2 justify-center pt-1'>
                  {onOpenNewSeason && isFinished && (
                    <button
                      onClick={onOpenNewSeason}
                      className='cn-primary-cta px-4 py-2 rounded-sm text-[10px] font-black uppercase italic tracking-wider shadow active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                    >
                      <RotateCcw size={13} className='text-emerald-300' /> Iniciar Nueva Temporada Global
                    </button>
                  )}
                  {onBackToCareer && (
                    <button
                      data-sfx='back'
                      onClick={onBackToCareer}
                      className='bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded-sm text-[10px] font-black uppercase italic tracking-wider border border-white/15 active:scale-95 transition-all cursor-pointer'
                    >
                      Volver a la Liga Nacional
                    </button>
                  )}
                </div>
              </div>
            ) : isFinalist && isFinished ? (
              <div className='bg-gradient-to-br from-slate-800 via-[#06180d] to-indigo-950/80 border border-slate-400/40 rounded-md p-3.5 sm:p-4 text-center space-y-2.5 shadow-xl'>
                <div className='w-10 h-10 rounded-sm bg-slate-700/60 border border-slate-400/30 flex items-center justify-center mx-auto'>
                  <Trophy size={22} className='text-slate-300' />
                </div>
                <div>
                  <span className='text-[8px] font-black uppercase tracking-wider text-slate-300 bg-slate-700/60 px-2 py-0.5 rounded-xs border border-slate-400/30'>
                    Subcampeón de la UEFA Champions League
                  </span>
                  <h3 className='text-sm font-black uppercase italic text-white mt-1.5'>
                    Gran Finalista de Europa
                  </h3>
                  <p className='text-[10px] font-medium text-slate-300 max-w-md mx-auto mt-1 leading-snug'>
                    Tu club llegó hasta la Gran Final de la Champions League completando una temporada continental histórica como subcampeón de Europa.
                  </p>
                </div>

                <div className='flex justify-center gap-2'>
                  <div className='bg-[#041109]/85 px-3 py-1.5 rounded-sm border border-slate-500/30 text-center'>
                    <p className='text-[8px] font-black uppercase text-slate-400'>Recompensa Mánager</p>
                    <p className='text-xs font-black text-white'>+6 PE · +4.5 Reputación</p>
                  </div>
                </div>

                <div className='flex flex-col sm:flex-row gap-2 justify-center pt-1'>
                  {onOpenNewSeason && (
                    <button
                      onClick={onOpenNewSeason}
                      className='cn-primary-cta px-4 py-2 rounded-sm text-[10px] font-black uppercase italic tracking-wider shadow active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                    >
                      <RotateCcw size={13} className='text-emerald-300' /> Iniciar Nueva Temporada Global
                    </button>
                  )}
                  {onBackToCareer && (
                    <button
                      data-sfx='back'
                      onClick={onBackToCareer}
                      className='bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded-sm text-[10px] font-black uppercase italic tracking-wider border border-white/15 active:scale-95 transition-all cursor-pointer'
                    >
                      Volver a la Liga Nacional
                    </button>
                  )}
                </div>
              </div>
            ) : isSwissPlayoffBye ? (
              <div className='bg-gradient-to-br from-blue-950/60 via-[#06180d] to-emerald-950/45 rounded-md p-3.5 sm:p-4 text-center space-y-2.5 border border-emerald-400/40 shadow-xl'>
                <CheckCircle2 size={28} className='text-emerald-400 mx-auto' />
                <div>
                  <span className='text-[8px] font-black uppercase tracking-wider text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-xs border border-emerald-400/35'>
                    Clasificado Directo · Exento en Play-offs
                  </span>
                  <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-1.5'>
                    ¡Directo a {clPhaseLabel(directTargetPhase || 'Octavos')}!
                  </h3>
                  <p className='text-[10px] font-medium text-slate-200 max-w-md mx-auto mt-1 leading-snug'>
                    Terminaste en puestos de clasificación directa tras la Fase de Liga. Avanza las semanas de Play-offs para conocer a tu rival.
                  </p>
                </div>
                <div className='flex flex-col sm:flex-row gap-2 justify-center pt-1'>
                  <button
                    onClick={() => setSubTab('bracket')}
                    className='bg-blue-600/30 hover:bg-blue-600/50 text-blue-100 border border-blue-400/40 px-4 py-2 rounded-sm text-[10px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer'
                  >
                    Ver Cuadro y Play-offs
                  </button>
                  {onBackToCareer && (
                    <button
                      data-sfx='back'
                      onClick={onBackToCareer}
                      className='bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded-sm text-[10px] font-black uppercase italic tracking-wider border border-white/15 active:scale-95 transition-all cursor-pointer'
                    >
                      Volver a la Liga Nacional
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className='bg-[#06180d]/54 rounded-md p-3.5 sm:p-4 text-center space-y-2.5 border border-red-500/35 shadow-xl'>
                <XCircle size={26} className='text-red-400 mx-auto' />
                <div>
                  <span className='text-[8px] font-black uppercase tracking-wider text-red-400 bg-red-500/10 px-2 py-0.5 rounded-xs border border-red-500/30'>
                    {isFinished ? 'Temporada Continental Finalizada' : 'Eliminado de la Competición'}
                  </span>
                  <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-1.5'>
                    {isFinished ? 'Torneo Continental Concluido' : 'Tu Club Ha Sido Eliminado'}
                  </h3>
                  <p className='text-[10px] font-medium text-slate-300 max-w-md mx-auto mt-1 leading-snug'>
                    {isFinished
                      ? 'Champions League finalizada. Revisa el palmarés o inicia nueva temporada.'
                      : 'Eliminado de Champions esta temporada. Compite en tu Liga Nacional.'}
                  </p>
                </div>

                <div className='flex flex-col sm:flex-row gap-2 justify-center pt-1'>
                  {onOpenNewSeason && isFinished && (
                    <button
                      onClick={onOpenNewSeason}
                      className='cn-primary-cta px-4 py-2 rounded-sm text-[10px] font-black uppercase italic tracking-wider shadow active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                    >
                      <RotateCcw size={13} className='text-emerald-300' /> Iniciar Nueva Temporada Global
                    </button>
                  )}
                  {onBackToCareer && (
                    <button
                      data-sfx='back'
                      onClick={onBackToCareer}
                      className='bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded-sm text-[10px] font-black uppercase italic tracking-wider border border-white/15 active:scale-95 transition-all cursor-pointer'
                    >
                      Volver a la Liga Nacional
                    </button>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* SUB-PESTAÑA: TÁCTICA & PIZARRA */}
        {subTab === 'tactic' && (
          <motion.div
            key='tactic'
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.11 }}
            className='space-y-2.5'
          >
            <div className='bg-[#06180d]/54 rounded-md p-2.5 sm:p-3 shortland:p-2 border border-blue-500/35 space-y-2.5 shadow-xl'>
              <div className='flex items-center justify-between gap-2'>
                <div>
                  <p className='text-[8.5px] font-black uppercase tracking-wider text-amber-400'>
                    Pizarra Táctica · {totalTeamStrength} Puntos de Fuerza
                  </p>
                  <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-0.5'>
                    Distribución Táctica para Europa
                  </h3>
                </div>
                <div className='w-8 h-8 rounded-sm bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/35 shrink-0'>
                  <Target size={16} />
                </div>
              </div>

              <div className='bg-[#041109]/85 rounded-sm p-2 border border-white/10'>
                <p className='text-[9.5px] font-bold text-slate-300 leading-snug'>
                  Puntos totales a distribuir: <strong className='text-amber-300'>{baseTactic.att} + {baseTactic.opp} + {baseTactic.def} = {totalTeamStrength} pts</strong>.
                  Ajusta la estrategia para los cruces de Champions respetando los límites de plantilla (5-5-4).
                </p>
              </div>

              {/* Grid de opciones tácticas */}
              <div className='grid grid-cols-3 gap-1.5'>
                {tacticOptionsList.map(o => {
                  const active = sameDist(career.tactic || baseTactic, o);
                  return (
                    <button
                      key={`${o.att}-${o.opp}-${o.def}`}
                      onClick={() => onSetTactic && onSetTactic(o)}
                      className={`py-2 px-2 rounded-sm border text-center transition-all active:scale-95 shadow cursor-pointer ${
                        active
                          ? 'bg-[#241c09] border-amber-400/55 text-amber-200 font-black'
                          : 'bg-[#041109]/80 hover:bg-slate-800 border-white/15 text-white'
                      }`}
                    >
                      <p className='text-xs sm:text-sm font-black italic tabular-nums'>{o.att}-{o.opp}-{o.def}</p>
                      <p className={`text-[7px] font-black uppercase tracking-wider ${active ? 'text-amber-300/80' : 'text-slate-400'}`}>
                        ATT · OPP · DEF
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Botones de Entrenamiento y PE */}
              <div className='pt-2 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-1.5'>
                {onOpenTraining && (
                  <button
                    onClick={onOpenTraining}
                    className='py-2 px-3 rounded-sm bg-[#07242c]/90 hover:bg-[#0b3540] text-cyan-200 text-[9.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 active:scale-95 shadow border border-cyan-400/40 cursor-pointer'
                  >
                    <Dumbbell size={13} className='text-cyan-300' /> Subir Atributos ({career.pe || 0} PE)
                  </button>
                )}
                {onOpenDrill && (
                  <button
                    onClick={onOpenDrill}
                    disabled={hasTrainedThisClMatch}
                    className={`py-2 px-3 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider border flex items-center justify-center gap-1.5 active:scale-95 transition-all ${
                      hasTrainedThisClMatch
                        ? 'bg-slate-800/40 border-white/5 text-slate-500 cursor-not-allowed opacity-60'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-white/15 cursor-pointer'
                    }`}
                  >
                    <Dices size={13} className={hasTrainedThisClMatch ? 'text-slate-500' : 'text-amber-400'} />
                    {hasTrainedThisClMatch ? 'Sesión Completada (1D6 Hecho)' : 'Lanzar Dado de Entreno (1D6)'}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* SUB-PESTAÑA 2: FASE DE GRUPOS */}
        {subTab === 'groups' && (
          <motion.div
            key='groups'
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.11 }}
            className='space-y-2.5'
          >
            {isSwissCustomComp(clComp) && (!Array.isArray(clComp?.groups) || clComp.groups.length === 0) ? (() => {
              const swissRanked = sortStandings(clComp?.teams || []);
              const meta = getSwissStandingsMeta(swissRanked.length);
              return (
                <div className='bg-[#06180d]/54 rounded-md p-2.5 sm:p-3 shortland:p-2 border border-blue-500/25 space-y-1.5 shadow-md'>
                  <div className='flex items-center justify-between px-1 pb-1 border-b border-white/10 gap-2'>
                    <h3 className='text-[10.5px] font-black uppercase italic text-blue-300'>
                      Fase de Liga ({swissRanked.length} Clubes)
                    </h3>
                    <span className='text-[7.5px] font-bold text-slate-400 uppercase'>
                      1º–{meta.directSlots}º Octavos · {meta.playoffStart}º–{meta.playoffEnd}º Play-offs
                    </span>
                  </div>
                  <div className='space-y-1 max-h-[58vh] overflow-y-auto pr-1 custom-scrollbar'>
                    {swissRanked.map((t: any, idx: number) => {
                      const pos = idx + 1;
                      const isMe = Boolean(careerClTeam?.id && String(t.id) === String(careerClTeam.id));
                      const isDirect = pos <= meta.directSlots;
                      const isPlayoff = pos >= meta.playoffStart && pos <= meta.playoffEnd;
                      return (
                        <div
                          key={t.id}
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm transition-all ${
                            isMe
                              ? 'bg-blue-600/25 border border-blue-400/50 shadow-sm'
                              : idx % 2 === 0
                                ? 'bg-[#041109]/85'
                                : 'bg-[#041109]/50'
                          } ${isDirect ? 'border-l-[3px] border-l-emerald-500' : isPlayoff ? 'border-l-[3px] border-l-amber-400' : 'border-l-[3px] border-l-rose-500/60'}`}
                        >
                          <span className={`w-4 text-[8.5px] font-black tabular-nums ${isDirect ? 'text-emerald-400' : isPlayoff ? 'text-amber-300' : 'text-rose-400/85'}`}>
                            {pos}
                          </span>
                          <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' isFlag={t.isFlag} />
                          <div className='flex-grow min-w-0'>
                            <p className={`text-[9.5px] font-black uppercase italic leading-tight break-words ${isMe ? 'text-blue-300' : 'text-white'}`}>
                              {t.name} {isMe && '★'}
                            </p>
                          </div>
                          <span className='text-[8.5px] font-bold text-slate-400 tabular-nums w-4 text-center'>{t.p || 0}</span>
                          <span className='text-[8.5px] font-bold text-slate-400 tabular-nums w-6 text-center'>
                            {(t.gf || 0) - (t.ga || 0) > 0 ? `+${(t.gf || 0) - (t.ga || 0)}` : (t.gf || 0) - (t.ga || 0)}
                          </span>
                          <span className='text-[9.5px] font-black text-white tabular-nums w-5 text-right'>{t.pts || 0}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })() : (
            <>
            {/* Selector de Grupo */}
            <div className='flex gap-1 overflow-x-auto pb-1 custom-scrollbar'>
              {(clComp.groups || []).map((g: any, i: number) => {
                const isMyGroup = Boolean(careerClTeam?.id && g.teamIds?.some((id: any) => String(id) === String(careerClTeam.id)));
                return (
                  <button
                    key={g.name}
                    onClick={() => setSelectedGroupIdx(i)}
                    className={`px-2.5 py-1.5 rounded-sm text-[8.5px] font-black uppercase whitespace-nowrap transition-colors flex items-center gap-1 cursor-pointer ${
                      activeGroupIdx === i
                        ? 'bg-[#0a233d] text-blue-100 shadow-sm border border-blue-400/50'
                        : isMyGroup
                          ? 'bg-blue-950/60 text-blue-300 border border-blue-500/40'
                          : 'bg-[#041109]/56 text-slate-400 hover:text-white border border-white/10'
                    }`}
                  >
                    <span>{g.name}</span>
                    {isMyGroup && <span className='w-1.5 h-1.5 rounded-full bg-yellow-400' />}
                  </button>
                );
              })}
            </div>

            {/* Tabla del Grupo Activo */}
            {clComp.groups?.[activeGroupIdx] && (
              <div className='bg-[#06180d]/54 rounded-md p-2.5 sm:p-3 shortland:p-2 border border-blue-500/25 space-y-1.5 shadow-md'>
                <div className='flex items-center justify-between px-1 pb-1 border-b border-white/10'>
                  <h3 className='text-[10.5px] font-black uppercase italic text-blue-300'>
                    {clComp.groups[activeGroupIdx].name}
                  </h3>
                  <span className='text-[7.5px] font-bold text-slate-400 uppercase'>
                    Top 2 clasifican a Octavos
                  </span>
                </div>

                <div className='space-y-1'>
                  {(() => {
                    const g = clComp.groups[activeGroupIdx];
                    const gTeams = sortStandings(
                      (clComp.teams || []).filter((t: any) => g.teamIds?.some((id: any) => String(id) === String(t.id)))
                    );

                    return gTeams.map((t: any, idx: number) => {
                      const isMe = Boolean(careerClTeam?.id && String(t.id) === String(careerClTeam.id));
                      const isQualifying = idx < 2;

                      return (
                        <div
                          key={t.id}
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm transition-all ${
                            isMe
                              ? 'bg-blue-600/25 border border-blue-400/50 shadow-sm'
                              : idx % 2 === 0
                                ? 'bg-[#041109]/85'
                                : 'bg-[#041109]/50'
                          } ${isQualifying ? 'border-l-[3px] border-l-emerald-500' : 'border-l-[3px] border-l-transparent'}`}
                        >
                          <span className={`w-3.5 text-[8.5px] font-black tabular-nums ${isQualifying ? 'text-emerald-400' : 'text-slate-500'}`}>
                            {idx + 1}
                          </span>
                          <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' isFlag={t.isFlag} />
                          <div className='flex-grow min-w-0'>
                            <p className={`text-[9.5px] font-black uppercase italic leading-tight break-words ${isMe ? 'text-blue-300' : 'text-white'}`}>
                              {t.name} {isMe && '★'}
                            </p>
                          </div>
                          <span className='text-[8.5px] font-bold text-slate-400 tabular-nums w-4 text-center'>{t.p || 0}</span>
                          <span className='text-[8.5px] font-bold text-slate-400 tabular-nums w-4 text-center'>{t.w || 0}</span>
                          <span className='text-[8.5px] font-bold text-slate-400 tabular-nums w-4 text-center'>{t.d || 0}</span>
                          <span className='text-[8.5px] font-bold text-slate-400 tabular-nums w-4 text-center'>{t.l || 0}</span>
                          <span className='text-[8.5px] font-bold text-slate-400 tabular-nums w-6 text-center'>
                            {(t.gf || 0) - (t.ga || 0) > 0 ? `+${(t.gf || 0) - (t.ga || 0)}` : (t.gf || 0) - (t.ga || 0)}
                          </span>
                          <span className='text-[9.5px] font-black text-white tabular-nums w-5 text-right'>{t.pts || 0}</span>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            )}
            </>
            )}
          </motion.div>
        )}

        {/* SUB-PESTAÑA 3: CUADRO ELIMINATORIO / BRACKET */}
        {subTab === 'bracket' && (
          <motion.div
            key='bracket'
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.11 }}
            className='space-y-2.5 pb-4'
          >
            {safeBracket ? (
              <div className='space-y-2.5'>
                {/* SELECTOR DE RONDA EN CHIPS */}
                <div className='flex items-center gap-1 overflow-x-auto pb-1 custom-scrollbar -mx-1 px-1 touch-auto'>
                  {['ALL', 'Octavos', 'Cuartos', 'Semis', 'Final'].map(rk => (
                    <button
                      key={rk}
                      type='button'
                      onClick={() => setBracketRoundFilter(rk)}
                      className={`px-2.5 py-1 rounded-sm text-[8.5px] font-black uppercase tracking-wider transition-colors whitespace-nowrap cursor-pointer ${
                        bracketRoundFilter === rk
                          ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm border border-blue-400/50'
                          : 'bg-[#041109]/56 text-slate-400 hover:text-white border border-white/10'
                      }`}
                    >
                      {rk === 'ALL' ? 'Todas las Rondas' : clPhaseLabel(rk)}
                    </button>
                  ))}
                </div>

                <div className='flex items-center justify-between px-0.5 text-[7.5px] font-black uppercase text-slate-400'>
                  <span className='flex items-center gap-1 text-blue-400'>
                    <Trophy size={10} className='text-amber-400' /> Cuadro de Eliminatorias UEFA Champions League
                  </span>
                  <span className='flex items-center gap-1 text-slate-300 bg-[#041109]/56 px-1.5 py-0.5 rounded-xs border border-white/10'>
                    <span>{bracketRoundFilter === 'ALL' ? 'Todas las Rondas' : 'Filtro Activo'}</span>
                  </span>
                </div>

                <div className='space-y-2.5'>
                {['Octavos', 'Cuartos', 'Semis', 'Final']
                  .filter(p => safeBracket[p] && (bracketRoundFilter === 'ALL' || bracketRoundFilter === p))
                  .map(p => (
                  <div key={p} className='space-y-1.5'>
                    <div className='flex items-center justify-between bg-[#06180d]/54 px-2.5 py-1.5 rounded-sm border border-blue-500/30 shadow-sm'>
                      <div className='flex items-center gap-2 min-w-0 flex-wrap'>
                        <h4 className='text-[10px] font-black uppercase italic text-blue-300'>{clPhaseLabel(p)}</h4>
                        <span className='text-[7.5px] font-bold text-slate-400 leading-tight'>{p === 'Final' ? 'Partido Único' : 'Ida y Vuelta'}</span>
                      </div>
                      {p !== 'Final' ? (
                        <div className='flex items-center gap-1 text-[7px] font-black uppercase tracking-wider text-slate-400 shrink-0'>
                          <span className='w-4.5 text-center text-slate-300'>Ida</span>
                          <span className='w-4.5 text-center text-slate-300'>Vta</span>
                          <span className='w-5.5 text-center text-amber-300'>Glob</span>
                        </div>
                      ) : (
                        <span className='text-[7px] font-black uppercase text-amber-400 bg-amber-500/20 px-1.5 py-0.5 rounded-xs border border-amber-500/30'>Final</span>
                      )}
                    </div>

                    <div className='grid grid-cols-1 land:grid-cols-2 gap-1.5'>
                      {(Array.isArray(safeBracket[p]) ? safeBracket[p] : [safeBracket[p]]).filter(Boolean).map((m: any, mi: number) => {
                        const h = (clComp?.teams || []).find((t: any) => t.id === m.hId);
                        const a = (clComp?.teams || []).find((t: any) => t.id === m.aId);
                        const isMyMatch = Boolean(careerClTeam?.id && (String(m.hId) === String(careerClTeam.id) || String(m.aId) === String(careerClTeam.id)));

                        let winner = null;
                        let isFinished = false;
                        if (p !== 'Final' ? (m.sh2 !== null && m.sh2 !== undefined) : (m.sh !== null && m.sh !== undefined)) {
                          isFinished = true;
                          if (p !== 'Final') {
                            const totH = (m.sh || 0) + (m.sh2 || 0);
                            const totA = (m.sa || 0) + (m.sa2 || 0);
                            if (totH > totA) winner = h;
                            else if (totA > totH) winner = a;
                            else if (m.penH !== null && m.penH !== undefined && m.penA !== null && m.penA !== undefined && m.penH !== m.penA) winner = m.penH > m.penA ? h : a;
                          } else {
                            if (m.sh > m.sa) winner = h;
                            else if (m.sa > m.sh) winner = a;
                            else if (m.penH !== null && m.penH !== undefined && m.penA !== null && m.penA !== undefined && m.penH !== m.penA) winner = m.penH > m.penA ? h : a;
                          }
                        }

                        const isTwoLegged = p !== 'Final';
                        const hasIda = m.sh !== null && m.sh !== undefined && m.sa !== null && m.sa !== undefined;
                        const hasVuelta = isTwoLegged && m.sh2 !== null && m.sh2 !== undefined && m.sa2 !== null && m.sa2 !== undefined;
                        const totH = (m.sh || 0) + (m.sh2 || 0);
                        const totA = (m.sa || 0) + (m.sa2 || 0);

                        const isWinnerH = isFinished && winner?.id === h?.id;
                        const isLoserH = isFinished && winner && winner.id !== h?.id;
                        const isWinnerA = isFinished && winner?.id === a?.id;
                        const isLoserA = isFinished && winner && winner.id !== a?.id;

                        return (
                          <div
                            key={mi}
                            className={`rounded-sm p-2 border transition-colors space-y-1 shadow-sm ${
                              isMyMatch
                                ? 'bg-[#082012]/62 border-blue-400/70 ring-1 ring-blue-500/30'
                                : 'bg-[#06180d]/52 border-white/10'
                            }`}
                          >
                            {/* Cabecera del Cruce */}
                            <div className='flex items-center justify-between text-[7px] font-black uppercase tracking-wider pb-0.5 border-b border-white/10'>
                              <div className='flex items-center gap-1 min-w-0'>
                                <span className='text-slate-400 shrink-0'>Llave {mi + 1}</span>
                                {isMyMatch && (
                                  <span className='px-1 py-0.2 rounded-xs bg-blue-500/30 text-blue-200 border border-blue-400/40 text-[6px] shrink-0'>
                                    Tu Club
                                  </span>
                                )}
                              </div>

                              {isTwoLegged ? (
                                <span className={`px-1.5 py-0.2 rounded-xs text-[6.5px] font-bold shrink-0 ${
                                  hasVuelta
                                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                    : hasIda
                                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                                    : 'bg-[#041109] text-slate-400 border border-white/10'
                                }`}>
                                  {hasVuelta ? `Global: ${totH}-${totA}` : hasIda ? 'Ida disputada' : 'Por disputar'}
                                </span>
                              ) : (
                                <span className={`px-1.5 py-0.2 rounded-xs text-[6.5px] font-bold shrink-0 ${
                                  m.sh !== null ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-[#041109] text-slate-400 border border-white/10'
                                }`}>
                                  {m.sh !== null ? `Resultado: ${m.sh} - ${m.sa}` : 'Por disputar'}
                                </span>
                              )}
                            </div>

                            {/* Fila Equipo 1 (Local en Ida / Equipo A) */}
                            <div className={`flex justify-between items-center py-0.5 transition-opacity ${isLoserH ? 'opacity-50' : 'opacity-100'}`}>
                              <div className='flex items-center gap-1.5 flex-1 min-w-0 pr-1'>
                                <Shield color1={h?.color1} color2={h?.color2} initial={h?.name} size='xs' isFlag={h?.isFlag} />
                                <span className={`text-[8.5px] font-black uppercase italic leading-tight break-words ${
                                  isWinnerH
                                    ? 'text-yellow-300'
                                    : Boolean(h?.id && careerClTeam?.id && String(h.id) === String(careerClTeam.id))
                                    ? 'text-blue-300'
                                    : h
                                    ? 'text-white'
                                    : 'text-slate-500'
                                }`}>
                                  {h?.name || 'Por Definir'}
                                </span>
                                {isWinnerH && <span className='text-[7px] font-black text-amber-400 shrink-0'>🏆</span>}
                                {isLoserH && (
                                  <span className='text-[5.5px] font-bold uppercase px-1 py-0.2 rounded-xs bg-red-950/60 text-red-300 border border-red-500/20 shrink-0 whitespace-nowrap'>
                                    Eliminado
                                  </span>
                                )}
                              </div>

                              {isTwoLegged ? (
                                <div className='flex items-center gap-1 tabular-nums text-[8px] shrink-0 font-bold'>
                                  <span className={`w-4.5 text-center py-0.5 rounded-xs text-[8px] ${
                                    hasIda ? 'bg-[#041109] text-slate-200 border border-white/10 font-extrabold' : 'text-slate-600'
                                  }`} title='Goles en Ida'>
                                    {hasIda ? m.sh : '—'}
                                  </span>
                                  <span className={`w-4.5 text-center py-0.5 rounded-xs text-[8px] ${
                                    hasVuelta ? 'bg-[#041109] text-slate-200 border border-white/10 font-extrabold' : 'text-slate-600'
                                  }`} title='Goles en Vuelta'>
                                    {hasVuelta ? m.sh2 : '—'}
                                  </span>
                                  <span className={`w-5.5 text-center py-0.5 rounded-xs text-[8px] font-black ${
                                    hasVuelta
                                      ? (isWinnerH ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-black' : 'bg-blue-900/60 text-blue-200 border border-blue-500/30')
                                      : 'text-slate-600'
                                  }`} title='Marcador Global Acumulado'>
                                    {hasVuelta ? totH : '—'}
                                  </span>
                                  {hasVuelta && m.penH !== null && m.penH !== undefined && (
                                    <span className='text-[6.5px] font-black text-amber-300 bg-amber-500/20 px-1 py-0.2 rounded-xs border border-amber-500/30 shrink-0'>
                                      {m.penH}p
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <div className='flex items-center gap-1 tabular-nums text-[8px] shrink-0 font-black'>
                                  <span className={`px-2 py-0.5 rounded-xs ${
                                    m.sh !== null
                                      ? (isWinnerH ? 'bg-amber-500 text-slate-950 font-black' : 'bg-[#041109] text-white border border-white/10')
                                      : 'text-slate-600'
                                  }`}>
                                    {m.sh !== null ? m.sh : '—'}
                                  </span>
                                  {m.penH !== null && m.penH !== undefined && (
                                    <span className='text-[6.5px] font-bold text-amber-300 bg-amber-500/20 px-1 py-0.2 rounded-xs border border-amber-500/30'>
                                      {m.penH}p
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Fila Equipo 2 (Visitante en Ida / Equipo B) */}
                            <div className={`flex justify-between items-center py-0.5 border-t border-white/10 transition-opacity ${isLoserA ? 'opacity-50' : 'opacity-100'}`}>
                              <div className='flex items-center gap-1.5 flex-1 min-w-0 pr-1'>
                                <Shield color1={a?.color1} color2={a?.color2} initial={a?.name} size='xs' isFlag={a?.isFlag} />
                                <span className={`text-[8.5px] font-black uppercase italic leading-tight break-words ${
                                  isWinnerA
                                    ? 'text-yellow-300'
                                    : Boolean(a?.id && careerClTeam?.id && String(a.id) === String(careerClTeam.id))
                                    ? 'text-blue-300'
                                    : a
                                    ? 'text-white'
                                    : 'text-slate-500'
                                }`}>
                                  {a?.name || 'Por Definir'}
                                </span>
                                {isWinnerA && <span className='text-[7px] font-black text-amber-400 shrink-0'>🏆</span>}
                                {isLoserA && (
                                  <span className='text-[5.5px] font-bold uppercase px-1 py-0.2 rounded-xs bg-red-950/60 text-red-300 border border-red-500/20 shrink-0 whitespace-nowrap'>
                                    Eliminado
                                  </span>
                                )}
                              </div>

                              {isTwoLegged ? (
                                <div className='flex items-center gap-1 tabular-nums text-[8px] shrink-0 font-bold'>
                                  <span className={`w-4.5 text-center py-0.5 rounded-xs text-[8px] ${
                                    hasIda ? 'bg-[#041109] text-slate-200 border border-white/10 font-extrabold' : 'text-slate-600'
                                  }`} title='Goles en Ida'>
                                    {hasIda ? m.sa : '—'}
                                  </span>
                                  <span className={`w-4.5 text-center py-0.5 rounded-xs text-[8px] ${
                                    hasVuelta ? 'bg-[#041109] text-slate-200 border border-white/10 font-extrabold' : 'text-slate-600'
                                  }`} title='Goles en Vuelta'>
                                    {hasVuelta ? m.sa2 : '—'}
                                  </span>
                                  <span className={`w-5.5 text-center py-0.5 rounded-xs text-[8px] font-black ${
                                    hasVuelta
                                      ? (isWinnerA ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-black' : 'bg-blue-900/60 text-blue-200 border border-blue-500/30')
                                      : 'text-slate-600'
                                  }`} title='Marcador Global Acumulado'>
                                    {hasVuelta ? totA : '—'}
                                  </span>
                                  {hasVuelta && m.penA !== null && m.penA !== undefined && (
                                    <span className='text-[6.5px] font-black text-amber-300 bg-amber-500/20 px-1 py-0.2 rounded-xs border border-amber-500/30 shrink-0'>
                                      {m.penA}p
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <div className='flex items-center gap-1 tabular-nums text-[8px] shrink-0 font-black'>
                                  <span className={`px-2 py-0.5 rounded-xs ${
                                    m.sa !== null
                                      ? (isWinnerA ? 'bg-amber-500 text-slate-950 font-black' : 'bg-[#041109] text-white border border-white/10')
                                      : 'text-slate-600'
                                  }`}>
                                    {m.sa !== null ? m.sa : '—'}
                                  </span>
                                  {m.penA !== null && m.penA !== undefined && (
                                    <span className='text-[6.5px] font-bold text-amber-300 bg-amber-500/20 px-1 py-0.2 rounded-xs border border-amber-500/30'>
                                      {m.penA}p
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Resumen del Ganador / Clasificado */}
                            {winner ? (
                              <div className='mt-0.5 pt-1 border-t border-white/10 flex items-center justify-between text-[7.5px] font-black uppercase'>
                                <span className='text-emerald-400 flex items-center gap-1'>
                                  <CheckCircle size={9} /> {p === 'Final' ? '🏆 Campeón:' : 'Pasa:'}
                                </span>
                                <span className='font-black text-amber-300 text-right leading-tight break-words'>{winner.name}</span>
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
              <div className='bg-[#06180d]/54 rounded-md p-4 text-center space-y-1.5 border border-white/10'>
                <Trophy size={24} className='text-slate-500 mx-auto' />
                <h4 className='text-xs font-black uppercase italic text-slate-300'>Cuadro por definir</h4>
                <p className='text-[9.5px] font-bold text-slate-400'>
                  Se sortea automáticamente al terminar las 6 jornadas de grupos.
                </p>
              </div>
            )}
          </motion.div>
        )}

        {/* SUB-PESTAÑA 4: CALENDARIO & HISTORIAL DE FECHAS */}
        {subTab === 'schedule' && (
          <motion.div
            key='schedule'
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.11 }}
            className='space-y-2.5'
          >
            {clComp.history?.length > 0 ? (
              clComp.history.map((h: any, i: number) => {
                const dayStr = String(h.day ?? '');
                const isKnockoutDay = ['Octavos', 'Cuartos', 'Semis', 'Final'].some(k => dayStr.includes(k));
                return (
                  <div key={i} className='bg-[#06180d]/54 rounded-md p-2.5 sm:p-3 shortland:p-2 border border-white/10 space-y-2 shadow-md'>
                    <div className='flex items-center justify-between pb-1.5 border-b border-white/10'>
                      <div className='flex items-center gap-1.5'>
                        <span className={`text-[8.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded-xs border ${
                          isKnockoutDay
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                            : 'bg-blue-500/20 text-blue-300 border-blue-500/30'
                        }`}>
                          {dayStr}
                        </span>
                      </div>
                      <span className='text-[7.5px] font-bold text-slate-400'>
                        {h.results?.length || 0} {h.results?.length === 1 ? 'partido disputado' : 'partidos disputados'}
                      </span>
                    </div>

                    <div className='grid grid-cols-1 land:grid-cols-2 gap-1.5'>
                      {(Array.isArray(h?.results) ? h.results : []).map((r: any, ri: number) => {
                        const rawHome = (clComp?.teams || []).find((t: any) => t.id === r.hId);
                        const rawAway = (clComp?.teams || []).find((t: any) => t.id === r.aId);
                        const isHomeMe = Boolean(careerClTeam?.id && String(r.hId) === String(careerClTeam.id));
                        const isAwayMe = Boolean(careerClTeam?.id && String(r.aId) === String(careerClTeam.id));
                        const isMe = isHomeMe || isAwayMe;

                        const home = isHomeMe ? { ...rawHome, ...team } : rawHome;
                        const away = isAwayMe ? { ...rawAway, ...team } : rawAway;

                        const homeWon = r.sh > r.sa || (r.penH !== null && r.penH !== undefined && r.penH > r.penA);
                        const awayWon = r.sa > r.sh || (r.penA !== null && r.penA !== undefined && r.penA > r.penH);
                        const isTie = r.sh === r.sa && (r.penH === null || r.penH === undefined);

                        return (
                          <div
                            key={ri}
                            className={`flex items-center justify-between p-2 rounded-sm border transition-all ${
                              isMe
                                ? 'bg-[#082012]/95 border-blue-400/60 shadow-sm ring-1 ring-blue-400/20'
                                : 'bg-[#041109]/85 border-white/10 hover:border-white/20'
                            }`}
                          >
                            {/* Equipo Local */}
                            <div className='flex items-center gap-1.5 flex-1 min-w-0 pr-1.5'>
                              <Shield color1={home?.color1} color2={home?.color2} initial={home?.name} size='xs' isFlag={home?.isFlag} />
                              <span className={`text-[9.5px] font-black uppercase leading-tight break-words ${
                                isHomeMe ? 'text-blue-300' : homeWon ? 'text-white' : isTie ? 'text-slate-300' : 'text-slate-400'
                              }`}>
                                {home?.name || 'Local'}
                              </span>
                            </div>

                            {/* Marcador */}
                            <div className='shrink-0 text-center px-2 py-0.5 bg-black/60 rounded-xs border border-white/10'>
                              <span className='text-[10px] font-black tracking-wider text-white tabular-nums'>
                                {r.sh} - {r.sa}
                              </span>
                              {r.penH !== null && r.penH !== undefined && (
                                <span className='block text-[7px] font-bold text-amber-300'>
                                  ({r.penH}-{r.penA} pen)
                                </span>
                              )}
                            </div>

                            {/* Equipo Visitante */}
                            <div className='flex items-center justify-end gap-1.5 flex-1 min-w-0 pl-1.5 text-right'>
                              <span className={`text-[9.5px] font-black uppercase leading-tight break-words ${
                                isAwayMe ? 'text-blue-300' : awayWon ? 'text-white' : isTie ? 'text-slate-300' : 'text-slate-400'
                              }`}>
                                {away?.name || 'Visitante'}
                              </span>
                              <Shield color1={away?.color1} color2={away?.color2} initial={away?.name} size='xs' isFlag={away?.isFlag} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className='bg-[#06180d]/54 rounded-md p-4 text-center text-slate-400 text-xs font-bold border border-white/10 space-y-1'>
                <p className='text-xs text-slate-200 font-black uppercase'>Sin partidos registrados</p>
                <p className='text-[9.5px]'>Aún no hay jornadas disputadas en Champions League.</p>
              </div>
            )}
          </motion.div>
        )}

        {/* SUB-PESTAÑA 5: OBJETIVO DE CHAMPIONS LEAGUE */}
        {subTab === 'objective' && (
          <motion.div
            key='objective'
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.11 }}
            className='space-y-2.5'
          >
            <div className='bg-[#06180d]/54 rounded-md p-2.5 sm:p-3 shortland:p-2 border border-blue-500/30 space-y-2.5 shadow-lg'>
              <div className='flex items-center justify-between gap-2 pb-1.5 border-b border-white/10'>
                <div className='flex items-center gap-1.5 min-w-0'>
                  <Trophy size={15} className='text-yellow-400 shrink-0' />
                  <h3 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>
                    Exigencia Continental
                  </h3>
                </div>
                <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-xs border shrink-0 ${
                  clObjective.status === 'completed'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : clObjective.status === 'failed'
                      ? 'bg-red-500/20 text-red-300 border-red-500/30'
                      : 'bg-blue-500/20 text-blue-300 border-blue-500/30'
                }`}>
                  {clObjective.statusLabel}
                </span>
              </div>

              <div className='bg-[#041109]/85 rounded-sm p-2.5 border border-white/10 space-y-1.5'>
                <p className='text-xs font-black text-white'>{clObjective.target.label}</p>
                <p className='text-[9.5px] font-bold text-slate-300 leading-snug'>{clObjective.target.detail}</p>
                <div className='flex items-center justify-between pt-1.5 border-t border-white/10 text-[8.5px]'>
                  <span className='text-slate-400 font-bold'>Meta Mínima:</span>
                  <span className='text-white font-black'>{clObjective.target.targetValue}</span>
                </div>
              </div>

              {/* Barra de Progreso */}
              <div className='space-y-1'>
                <div className='flex justify-between text-[8.5px] font-black uppercase'>
                  <span className='text-slate-400'>Progreso Europeo</span>
                  <span className='text-blue-300 tabular-nums'>{clObjective.progress}%</span>
                </div>
                <div className='w-full h-2 bg-[#041109] rounded-xs overflow-hidden p-0.5 border border-white/10'>
                  <div
                    className={`h-full rounded-xs transition-all duration-500 ${
                      clObjective.status === 'completed'
                        ? 'bg-emerald-500'
                        : clObjective.status === 'failed'
                          ? 'bg-red-500'
                          : 'bg-blue-500'
                    }`}
                    style={{ width: `${clObjective.progress}%` }}
                  />
                </div>
              </div>

              {/* Recompensas */}
              {isNotQualified ? (
                <div className='bg-[#041109]/85 rounded-sm p-2.5 text-center border border-white/10'>
                  <p className='text-[7.5px] font-black uppercase text-slate-400'>Beneficios Continental</p>
                  <p className='text-xs font-black text-slate-300 mt-0.5'>Sin beneficios por objetivo</p>
                  <p className='text-[8.5px] font-bold text-slate-500 mt-0.5'>Sin clasificación a Champions no se otorgan PE ni reputación.</p>
                </div>
              ) : (
                <div className='grid grid-cols-2 gap-1.5 pt-0.5'>
                  <div className='bg-[#041109]/85 rounded-sm p-2 text-center border border-white/10'>
                    <p className='text-[7.5px] font-black uppercase text-amber-400'>Puntos de Entrenamiento</p>
                    <p className='text-xs font-black text-white tabular-nums'>+{clObjective.target.pe} PE</p>
                  </div>
                  <div className='bg-[#041109]/85 rounded-sm p-2 text-center border border-white/10'>
                    <p className='text-[7.5px] font-black uppercase text-sky-400'>Reputación Continental</p>
                    <p className='text-xs font-black text-white tabular-nums'>+{clObjective.target.rep} pts</p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
