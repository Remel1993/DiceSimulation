// Career Europa League Hub
import React, { useState, useMemo } from 'react';
import { Trophy, Dices, Zap, Shield as ShieldIcon, ChevronRight, Calendar, Award, CheckCircle, CheckCircle2, XCircle, Clock, Sparkles, Layers, ArrowLeft, RotateCcw, ShieldCheck, Dumbbell, Target, Globe, Flame, Lock, Swords } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { tacticalOptions, sameDist, getEuropaLeagueMatchKey, getEuropaLeagueObjectiveTarget, getConferenceLeagueMatchKey, getConferenceLeagueObjectiveTarget, UEL_PHASE_ORDER, UECL_PHASE_ORDER, isInjuryValidForScope, hasTrainedForMatchKey } from '../lib/career';
import { sanitizeChampionsBracket, sanitizeEuropaLeagueTeams } from '../lib/championsSanitizer';
import { isSwissCustomComp } from '../lib/swissEngine';
import { isUserSwissPlayoffBye, getSwissDirectTargetPhase } from '../lib/seasonSync';
import { sortStandings } from '../lib/leagueEngine';
import { useBackHandler } from '@/lib/backNavigation';
import {
  FmDrawEqualsIcon,
  FmLossCrossIcon,
  FmVictoryHandshakeIcon
} from './ui/FmIcons';

export const uelPhaseLabel = (phase?: string, isSwiss = false, swissRounds = 8) => {
  if (!phase) return isSwiss ? 'Fase de Liga' : 'Dieciseisavos';
  if (phase === 'swiss') return `Fase de Liga (J1–J${swissRounds})`;
  if (phase === 'Dieciseisavos') return isSwiss ? 'Play-offs (1/16)' : 'Dieciseisavos de Final (1/16)';
  if (phase === 'Octavos') return 'Octavos de Final (1/8)';
  if (phase === 'Cuartos') return 'Cuartos de Final (1/4)';
  if (phase === 'Semis') return 'Semifinales';
  if (phase === 'Final') return 'Gran Final';
  if (phase === 'Terminado') return 'Torneo Finalizado';
  return phase;
};

export const getUELObjectiveTarget = (tier: number) =>
  getEuropaLeagueObjectiveTarget(tier, false);

export interface CareerUELHubProps {
  compId?: 'C3' | 'C4';
  career: any;
  team: any;
  uelComp: any;
  uelInfo: any;
  clComp?: any;
  onOpenNewSeason?: () => void;
  onBackToCareer?: () => void;
  onOpenDrill?: () => void;
  onOpenTraining?: () => void;
  onSetTactic?: (tactic: any) => void;
  isEuropaDate?: boolean;
  currentWeek?: number;
  nextUelWeek?: number | null;
  ui: any;
}

export const CareerUELHub: React.FC<CareerUELHubProps> = ({
  compId = 'C3',
  career,
  team,
  uelComp,
  uelInfo,
  clComp,
  onOpenNewSeason,
  onBackToCareer,
  onOpenDrill,
  onOpenTraining,
  onSetTactic,
  isEuropaDate = true,
  currentWeek = 1,
  nextUelWeek,
  ui
}) => {
  const { Shield } = ui || {};
  const isConference = compId === 'C4';
  const compTitle = isConference ? 'UEFA Conference League' : 'UEFA Europa League';
  const compShort = isConference ? 'UECL' : 'UEL';
  const compShortTitle = isConference ? 'Conference League' : 'Europa League';
  const swissRoundsCount = isConference ? 6 : 8;
  const scopeCode: 'C3' | 'C4' = isConference ? 'C4' : 'C3';
  const phaseLabelFn = (p?: string) => uelPhaseLabel(p, isUelSwiss, swissRoundsCount);

  const [subTab, setSubTab] = useState<'match' | 'tactic' | 'bracket' | 'schedule' | 'teams' | 'objective'>('match');
  const [bracketRoundFilter, setBracketRoundFilter] = useState<'ALL' | string>('ALL');

  useBackHandler(subTab !== 'match', () => setSubTab('match'));

  // Sanitizar equipos (solo UEL necesita filtrar posibles duplicados con Champions; UECL ya viene disjunta)
  const safeUelComp = useMemo(() => {
    if (isConference) return uelComp;
    return sanitizeEuropaLeagueTeams(uelComp, clComp);
  }, [uelComp, clComp, isConference]);

  // Identificar el equipo del modo carrera dentro de C3 / C4
  const careerUelTeam = useMemo(() => {
    if (!safeUelComp?.teams?.length || !team?.name) return null;
    return safeUelComp.teams.find((t: any) => t.name === team.name) || null;
  }, [safeUelComp?.teams, team?.name]);

  const isUelSwiss = isSwissCustomComp(safeUelComp);
  const phase = safeUelComp?.phase || (isUelSwiss ? 'swiss' : 'Dieciseisavos');
  const matchday = safeUelComp?.matchday || 0;
  const swissStandings = useMemo(() => {
    if (!isUelSwiss || !Array.isArray(safeUelComp?.teams)) return [];
    return sortStandings(safeUelComp.teams);
  }, [isUelSwiss, safeUelComp?.teams]);
  const userSwissRank = useMemo(() => {
    if (!careerUelTeam?.id || !swissStandings.length) return 0;
    const idx = swissStandings.findIndex((t: any) => String(t.id) === String(careerUelTeam.id));
    return idx >= 0 ? idx + 1 : 0;
  }, [careerUelTeam?.id, swissStandings]);

  // Verificación cronológica y de fase de grupos de Champions League (solo legado)
  const isClGroupsFinished = Boolean(!clComp || clComp.phase !== 'groups' || (clComp.matchday || 0) >= 6);

  // Semana oficial del calendario para la ronda actual
  const expectedWeekForPhase = useMemo(() => {
    if (phase === 'swiss') {
      const swissWeeks = isConference ? [7, 9, 11, 14, 16, 18] : [7, 9, 11, 14, 16, 18, 20, 22];
      return swissWeeks[Math.min(matchday, swissWeeks.length - 1)] || 7;
    }
    if (phase === 'Dieciseisavos') {
      if (isUelSwiss) return (matchday % 2 === 0) ? 23 : 24;
      return (matchday % 2 === 0) ? 22 : 23;
    }
    if (phase === 'Octavos') return (matchday % 2 === 0) ? 25 : 27;
    if (phase === 'Cuartos') return (matchday % 2 === 0) ? 30 : 32;
    if (phase === 'Semis') return (matchday % 2 === 0) ? 34 : 36;
    if (phase === 'Final') return isConference ? 38 : 39;
    return isUelSwiss ? 7 : 22;
  }, [phase, matchday, isUelSwiss, isConference]);

  const isUclWaitingForRepescados = !isConference && !isUelSwiss && phase !== 'Dieciseisavos' && !isClGroupsFinished;
  const isChronologicallyReady = currentWeek >= expectedWeekForPhase;
  const canPlayUELMatch = Boolean(isEuropaDate && isChronologicallyReady && !isUclWaitingForRepescados);

  const safeBracket = useMemo(() => {
    return sanitizeChampionsBracket(safeUelComp?.bracket, safeUelComp?.teams) || { Dieciseisavos: [], Octavos: [], Cuartos: [], Semis: [], Final: [] };
  }, [safeUelComp?.bracket, safeUelComp?.teams]);

  const isFinalPlayed = Boolean(safeBracket?.Final?.[0]?.sh !== null && safeBracket?.Final?.[0]?.sh !== undefined);
  const isFinished = Boolean(safeUelComp?.showWinner || phase === 'Terminado' || isFinalPlayed);

  // Base táctica y opciones
  const baseTactic = useMemo(() => ({
    att: career?.baseDist?.att || team?.att || 3,
    opp: career?.baseDist?.opp || team?.opp || 3,
    def: career?.baseDist?.def || team?.def || 3
  }), [career?.baseDist, team]);

  const uelEffectiveMatchKey = isConference
    ? getConferenceLeagueMatchKey(career?.ueclSeason || uelComp?.season || career?.season || 1, uelComp?.phase || (isUelSwiss ? 'swiss' : 'Dieciseisavos'), uelComp?.matchday || 0)
    : getEuropaLeagueMatchKey(career?.uelSeason || uelComp?.season || career?.season || 1, uelComp?.phase || (isUelSwiss ? 'swiss' : 'Dieciseisavos'), uelComp?.matchday || 0);
  const effectiveTactic = useMemo(() => {
    const tactic = career?.tactic ? { ...career.tactic } : { ...baseTactic };
    if (isInjuryValidForScope(career?.activeInjury, { scope: scopeCode, matchKey: uelEffectiveMatchKey })) {
      const attr = career.activeInjury.attr as 'att' | 'opp' | 'def';
      if (attr) {
        tactic[attr] = Math.max(1, (tactic[attr] || 1) - 1);
      }
    }
    return tactic;
  }, [career?.tactic, baseTactic, career?.activeInjury, uelEffectiveMatchKey, scopeCode]);

  const totalTeamStrength = baseTactic.att + baseTactic.opp + baseTactic.def;
  const currentTier = career?.tier || team?.tier || 1;
  const tacticOptionsList = useMemo(() => tacticalOptions(baseTactic, currentTier), [baseTactic, currentTier]);

  const uelMatchKey = useMemo(() => {
    const s = (isConference ? career?.ueclSeason : career?.uelSeason) || uelComp?.season || career?.season || 1;
    const p = uelComp?.phase || (isUelSwiss ? 'swiss' : 'Dieciseisavos');
    const md = uelComp?.matchday || 0;
    return isConference ? getConferenceLeagueMatchKey(s, p, md) : getEuropaLeagueMatchKey(s, p, md);
  }, [isConference, isUelSwiss, career?.season, career?.uelSeason, career?.ueclSeason, uelComp?.phase, uelComp?.matchday, uelComp?.season]);

  const activeUelInjury = isInjuryValidForScope(career?.activeInjury, { scope: scopeCode, matchKey: uelMatchKey })
    ? career.activeInjury
    : null;

  const hasTrainedThisUelMatch = useMemo(() => {
    return hasTrainedForMatchKey(career, uelMatchKey);
  }, [career, uelMatchKey]);

  // Determinar si el club no clasificó a UEFA Europa League esta temporada
  // Si el club que entrena el usuario no está entre los participantes de C3, no está clasificado
  const isNotQualified = useMemo(() => {
    return !careerUelTeam;
  }, [careerUelTeam]);

  // Buscar último partido jugado en UEL
  const lastPlayedUELMatch = useMemo(() => {
    if (isNotQualified || !careerUelTeam || careerUelTeam.id === undefined || careerUelTeam.id === null) return null;
    const userUelId = careerUelTeam.id;

    if (Array.isArray(uelComp?.history) && uelComp.history.length > 0) {
      for (let i = 0; i < uelComp.history.length; i++) {
        const h = uelComp.history[i];
        const m = (h.results || []).find((r: any) => r && (r.hId === userUelId || r.aId === userUelId));
        if (m) {
          const ht = (safeUelComp?.teams || []).find((t: any) => t.id === m.hId) || { name: 'Local' };
          const at = (safeUelComp?.teams || []).find((t: any) => t.id === m.aId) || { name: 'Visitante' };
          const isHome = m.hId === userUelId;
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

          let aggregateInfo: any = null;
          const isKnockout = ['Dieciseisavos', 'Octavos', 'Cuartos', 'Semis'].some(p => dayStr.includes(p));
          const phaseKey = ['Dieciseisavos', 'Octavos', 'Cuartos', 'Semis'].find(p => dayStr.includes(p));

          if (isKnockout && phaseKey && safeBracket?.[phaseKey]) {
            const bMatches = Array.isArray(safeBracket[phaseKey]) ? safeBracket[phaseKey] : [safeBracket[phaseKey]];
            const bMatch = bMatches.find((bm: any) => bm && (bm.hId === userUelId || bm.aId === userUelId));
            if (bMatch && bMatch.sh !== null) {
              const hasVuelta = bMatch.sh2 !== null && bMatch.sh2 !== undefined;
              const isVuelta = dayStr.includes('Vuelta') || hasVuelta;
              const totHId = (bMatch.sh || 0) + (bMatch.sh2 || 0);
              const totAId = (bMatch.sa || 0) + (bMatch.sa2 || 0);
              const globalLeft = isVuelta ? totAId : totHId;
              const globalRight = isVuelta ? totHId : totAId;

              let qualified = null;
              if (hasVuelta) {
                let winnerId = null;
                if (totHId > totAId) winnerId = bMatch.hId;
                else if (totAId > totHId) winnerId = bMatch.aId;
                else if (bMatch.penH !== null && bMatch.penH !== undefined) {
                  winnerId = (bMatch.penH || 0) > (bMatch.penA || 0) ? bMatch.hId : bMatch.aId;
                }
                if (winnerId !== null) {
                  qualified = winnerId === userUelId;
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
                globalScoreText: hasVuelta ? `${globalLeft} - ${globalRight}` : `${bMatch.sh} - ${bMatch.sa}`,
                penaltiesText,
                qualified
              };
            }
          }

          const uelLogEntry = (career?.seasonLog || []).find((l: any) =>
            isConference ? (l.isConferenceLeague || l.isUecl) : (l.isUEL || l.isEuropaLeague)
          );

          return {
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
            pe: uelLogEntry?.pe ?? (res === 'W' ? 3 : res === 'D' ? 2 : 0),
            rep: uelLogEntry?.rep ?? (res === 'W' ? 0.7 : res === 'D' ? 0.2 : -0.1)
          };
        }
      }
    }
    return null;
  }, [isNotQualified, careerUelTeam, uelComp, safeBracket, career?.seasonLog]);

  // Próximo partido (Fase de Liga Suiza o Eliminatoria directa)
  const nextMatchInfo = useMemo(() => {
    if (isFinished || isNotQualified || !careerUelTeam) return null;

    if (phase === 'swiss') {
      const round = Array.isArray(safeUelComp?.swissSchedule?.[matchday]) ? safeUelComp.swissSchedule[matchday] : [];
      const match = round.find((m: any) => m && (String(m.homeId) === String(careerUelTeam.id) || String(m.awayId) === String(careerUelTeam.id)));
      if (!match) return null;
      const isHome = String(match.homeId) === String(careerUelTeam.id);
      const fallbackRival = (safeUelComp.teams || []).find((t: any) => t && String(t.id) !== String(careerUelTeam.id)) || {
        id: 17,
        name: 'Rival Europeo',
        att: 3,
        opp: 3,
        def: 3,
        color1: isConference ? '#065f46' : '#1e3a8a',
        color2: isConference ? '#34d399' : '#f59e0b'
      };
      const homeTeam = (safeUelComp?.teams || []).find((t: any) => t && String(t.id) === String(match.homeId)) || (isHome ? careerUelTeam : fallbackRival);
      const awayTeam = (safeUelComp?.teams || []).find((t: any) => t && String(t.id) === String(match.awayId)) || (!isHome ? careerUelTeam : fallbackRival);
      const rival = isHome ? awayTeam : homeTeam;
      return {
        type: 'swiss',
        phase: 'swiss',
        isVuelta: false,
        homeTeam,
        awayTeam,
        isHome,
        rival,
        matchId: match.id || `swiss-${matchday}-${match.homeId}-${match.awayId}`,
        aggregate: null,
        title: `Fase de Liga ${compShort} · Jornada ${matchday + 1}/${swissRoundsCount}`
      };
    }

    if (['Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'Final'].includes(phase)) {
      const bracketMatches = Array.isArray(safeBracket?.[phase])
        ? safeBracket[phase]
        : [safeBracket?.[phase]].filter(Boolean);

      const match = bracketMatches.find((m: any) => m && (String(m.hId) === String(careerUelTeam.id) || String(m.aId) === String(careerUelTeam.id)));
      if (!match) return null;

      const isVuelta = matchday % 2 !== 0 && phase !== 'Final';
      const homeId = isVuelta ? match.aId : match.hId;
      const awayId = isVuelta ? match.hId : match.aId;
      const isHome = String(homeId) === String(careerUelTeam.id);

      const fallbackRival = (safeUelComp.teams || []).find((t: any) => t && String(t.id) !== String(careerUelTeam.id)) || {
        id: 17,
        name: 'Rival Europeo',
        att: 3,
        opp: 3,
        def: 3,
        color1: isConference ? '#065f46' : '#1e3a8a',
        color2: isConference ? '#34d399' : '#f59e0b'
      };

      const homeTeam = (safeUelComp?.teams || []).find((t: any) => t && String(t.id) === String(homeId)) || (isHome ? careerUelTeam : fallbackRival);
      const awayTeam = (safeUelComp?.teams || []).find((t: any) => t && String(t.id) === String(awayId)) || (!isHome ? careerUelTeam : fallbackRival);
      const rival = isHome ? awayTeam : homeTeam;

      let aggregate = null;
      if (isVuelta && match.sh !== null && match.sa !== null) {
        aggregate = {
          idaHomeName: (safeUelComp?.teams || []).find((t: any) => t.id === match.hId)?.name,
          idaAwayName: (safeUelComp?.teams || []).find((t: any) => t.id === match.aId)?.name,
          sh: match.sh,
          sa: match.sa,
          myIdaScore: isHome ? match.sa : match.sh,
          rivalIdaScore: isHome ? match.sh : match.sa
        };
      }

      return {
        type: 'knockout',
        phase,
        isVuelta,
        homeTeam,
        awayTeam,
        isHome,
        rival,
        matchId: match.id,
        aggregate,
        title: phase === 'Final'
          ? `Gran Final ${compTitle}`
          : `${phaseLabelFn(phase)} · ${isVuelta ? 'Partido de Vuelta' : 'Partido de Ida'}`
      };
    }

    return null;
  }, [isFinished, isNotQualified, careerUelTeam, phase, safeBracket, matchday, safeUelComp, isConference, compShort, compTitle, swissRoundsCount]);

  // Comprobar si el usuario fue eliminado o se consagró campeón
  const winnerTeam = useMemo(() => {
    if (!isFinished) return null;
    const final = safeBracket?.Final?.[0] || safeBracket?.Final;
    if (!final || final.sh === null || final.sh === undefined || final.sa === null || final.sa === undefined) return null;
    let winId: number | string | null = null;
    if (final.sh > final.sa) winId = final.hId;
    else if (final.sa > final.sh) winId = final.aId;
    else if (final.penH !== null && final.penH !== undefined && final.penA !== null && final.penA !== undefined && final.penH !== final.penA) {
      winId = final.penH > final.penA ? final.hId : final.aId;
    }
    return winId ? (safeUelComp?.teams?.find((t: any) => t.id === winId) || null) : null;
  }, [isFinished, safeBracket, safeUelComp]);

  const isSwissPlayoffBye = useMemo(() => {
    if (isNotQualified || isFinished || !careerUelTeam || !safeUelComp) return false;
    return isUserSwissPlayoffBye(safeUelComp, careerUelTeam.name, careerUelTeam.id);
  }, [isNotQualified, isFinished, careerUelTeam, safeUelComp]);
  const directTargetPhase = useMemo(
    () => (isSwissPlayoffBye ? getSwissDirectTargetPhase(safeUelComp) : null),
    [isSwissPlayoffBye, safeUelComp]
  );

  const isUserChampion = winnerTeam && careerUelTeam && winnerTeam.id === careerUelTeam.id;
  const isUserEliminated = !isNotQualified && careerUelTeam && phase !== 'swiss' && !nextMatchInfo && !isUserChampion && !isSwissPlayoffBye && (phase !== 'Dieciseisavos' || matchday > 0);

  // Objetivo continental (UEL / UECL)
  const uelObjective = useMemo(() => {
    const isDropped = Boolean(career?.droppedToUel);
    const target = isConference
      ? getConferenceLeagueObjectiveTarget(currentTier)
      : getEuropaLeagueObjectiveTarget(currentTier, isDropped);
    const phaseOrder = isConference ? UECL_PHASE_ORDER : UEL_PHASE_ORDER;
    const targetRank = phaseOrder.indexOf(target.targetPhase);
    const currentRank = phaseOrder.indexOf(phase || (isUelSwiss ? 'swiss' : 'Dieciseisavos'));

    let done = false;
    let progress = 25;
    let status: 'completed' | 'on_track' | 'at_risk' | 'failed' = 'on_track';
    let statusLabel = `En Carrera (${compShort})`;

    if (isNotQualified) {
      done = false;
      progress = 0;
      status = 'failed';
      statusLabel = 'No Clasificado';
    } else if (isUserChampion) {
      done = true;
      progress = 100;
      status = 'completed';
      statusLabel = `¡Campeón de ${compShortTitle}!`;
    } else if (isUserEliminated) {
      if (currentRank >= targetRank) {
        done = true;
        progress = 100;
        status = 'completed';
        statusLabel = 'Objetivo Cumplido';
      } else {
        done = false;
        progress = Math.max(15, Math.round((Math.max(1, currentRank) / (targetRank || 1)) * 80));
        status = 'failed';
        statusLabel = `Eliminado en ${compShort}`;
      }
    } else if (isFinished && !isUserChampion) {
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
        progress = Math.max(25, Math.min(90, Math.round(((currentRank + 1) / (targetRank + 1)) * 90)));
        status = 'on_track';
        statusLabel = `En ${phaseLabelFn(directTargetPhase || phase)}`;
      }
    }

    return { target, done, progress, status, statusLabel };
  }, [isConference, isUelSwiss, compShort, compShortTitle, currentTier, career?.droppedToUel, phase, directTargetPhase, isNotQualified, isUserChampion, isUserEliminated, isFinished]);

  return (
    <div className='flex-grow px-2 sm:px-3 pb-4 flex flex-col space-y-2.5'>
      {/* Top Banner UEFA Europa / Conference League */}
      <div className={`bg-[#06180d]/54 rounded-md p-2.5 sm:p-3 shortland:p-2 border shadow-lg relative overflow-hidden ${isConference ? 'border-emerald-500/35' : 'border-amber-500/35'}`}>
        <div className='flex items-center justify-between gap-2 relative z-10'>
          <div className='flex items-center gap-2 min-w-0'>
            {onBackToCareer && (
              <button
                data-sfx='back'
                onClick={onBackToCareer}
                className={`p-1.5 bg-[#041109]/85 hover:bg-slate-800 rounded-sm border border-white/10 active:scale-95 transition-all cursor-pointer ${isConference ? 'text-emerald-300' : 'text-amber-300'}`}
                title='Volver a la vista general de Carrera'
              >
                <ArrowLeft size={14} />
              </button>
            )}
            <div className={`w-8 h-8 rounded-sm bg-gradient-to-br flex items-center justify-center shadow border shrink-0 ${isConference ? 'from-emerald-500 to-teal-600 border-emerald-300/40' : 'from-amber-500 to-orange-600 border-amber-300/40'}`}>
              {isConference ? <Globe size={17} className='text-slate-950 drop-shadow' /> : <Flame size={17} className='text-slate-950 drop-shadow' />}
            </div>
            <div className='min-w-0'>
              <div className='flex items-center gap-1.5'>
                <span className={`text-[7.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-xs border ${isConference ? 'text-emerald-300 bg-emerald-500/20 border-emerald-500/30' : 'text-amber-300 bg-amber-500/20 border-amber-500/30'}`}>
                  {compTitle}
                </span>
                <span className='text-[8px] font-black uppercase text-slate-300'>
                  {isFinished ? '🏆 Finalizado' : phaseLabelFn(phase)}
                  {isUelSwiss && phase === 'swiss' && userSwissRank > 0 ? ` · ${userSwissRank}º` : ''}
                </span>
              </div>
              <h2 className='text-xs sm:text-sm font-black italic uppercase text-white leading-tight break-words mt-0.5'>
                {team?.name || careerUelTeam?.name || 'Modo Carrera'}
              </h2>
            </div>
          </div>

          <div className='flex items-center gap-1.5 shrink-0'>
            <button
              onClick={() => setSubTab('bracket')}
              className={`px-2.5 py-1 rounded-sm border flex items-center gap-1 text-[8px] font-black uppercase tracking-wider transition-all active:scale-95 shadow-sm cursor-pointer ${
                subTab === 'bracket'
                  ? (isConference ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 border-emerald-300 font-black' : 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 border-amber-300 font-black')
                  : (isConference ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/40' : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border-amber-500/40')
              }`}
              title={isUelSwiss && phase === 'swiss' ? 'Ver tabla de la Fase de Liga' : 'Ver cómo van las llaves del torneo'}
            >
              <Layers size={12} />
              <span>{isUelSwiss && phase === 'swiss' ? 'Tabla' : 'Ver Llaves'}</span>
            </button>

            <div className='hidden sm:block text-[8.5px] font-bold text-slate-300 bg-[#041109]/85 px-2 py-1 rounded-sm border border-white/10'>
              Fuerza: <span className={`font-black ${isConference ? 'text-emerald-400' : 'text-amber-400'}`}>{effectiveTactic.att}/{effectiveTactic.opp}/{effectiveTactic.def}</span>
            </div>
          </div>
        </div>

        {/* Sub-tab Navigation */}
        <div className='grid grid-cols-6 gap-1 mt-2 bg-[#041109]/85 p-1 rounded-sm border border-white/10'>
          {[
            { id: 'match', label: 'Partido', icon: Dices },
            { id: 'bracket', label: isUelSwiss && phase === 'swiss' ? 'Tabla' : 'Llaves', icon: Layers },
            { id: 'schedule', label: 'Partidos', icon: Calendar },
            { id: 'teams', label: 'Clubes', icon: Globe },
            { id: 'objective', label: 'Objetivo', icon: Target },
            { id: 'tactic', label: 'Táctica', icon: ShieldCheck }
          ].map(tabItem => {
            const Icon = tabItem.icon;
            const active = subTab === tabItem.id;
            return (
              <button
                key={tabItem.id}
                onClick={() => setSubTab(tabItem.id as any)}
                className={`py-1 px-1 rounded-xs flex flex-col items-center justify-center transition-all cursor-pointer ${
                  active
                    ? (isConference ? 'bg-[#082c1a] text-emerald-200 border border-emerald-400/50 font-black shadow-sm' : 'bg-[#241c09] text-amber-200 border border-amber-400/50 font-black shadow-sm')
                    : 'text-slate-400 hover:text-white font-bold border border-transparent'
                }`}
              >
                <Icon size={12} className={active ? (isConference ? 'text-emerald-300' : 'text-amber-300') : 'text-slate-400'} />
                <span className='text-[7px] uppercase tracking-tight leading-tight mt-0.5'>{tabItem.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <AnimatePresence mode='wait'>
        {/* SUBTAB: MATCH (Next Match / Play & Simulation / Last Played Match) */}
        {subTab === 'match' && (
          <motion.div
            key='match'
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.11 }}
            className='space-y-2.5'
          >
            {/* Si no está clasificado */}
            {isNotQualified && (
              <div className='bg-[#06180d]/54 rounded-md p-3.5 border border-white/10 text-center space-y-2 shadow-lg'>
                <div className={`w-9 h-9 rounded-sm flex items-center justify-center mx-auto border ${isConference ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25' : 'bg-amber-500/15 text-amber-400 border-amber-500/25'}`}>
                  <Globe size={18} />
                </div>
                <h3 className='text-xs sm:text-sm font-black uppercase italic text-white'>No clasificado a {compShortTitle}</h3>
                <p className='text-[9.5px] text-slate-300 leading-snug max-w-md mx-auto'>
                  Sin plaza europea en liga. Puedes seguir el cuadro semanal desde aquí.
                </p>
                {onBackToCareer && (
                  <button
                    data-sfx='back'
                    onClick={onBackToCareer}
                    className='w-full py-2 bg-[#041109]/65 hover:bg-slate-800/80 text-slate-200 rounded-sm text-[9px] font-black uppercase italic tracking-wider transition-colors border border-white/10 cursor-pointer'
                  >
                    Volver a la Liga Nacional
                  </button>
                )}
              </div>
            )}

            {/* Si el torneo ya concluyó y el usuario fue Campeón */}
            {isUserChampion && (
              <div className={`bg-gradient-to-br via-[#082012]/54 to-[#06180d]/58 rounded-md p-3.5 border text-center space-y-2 shadow-lg ${isConference ? 'from-emerald-600/22 border-emerald-400/50' : 'from-amber-600/22 border-amber-400/50'}`}>
                <Trophy size={32} className={`mx-auto ${isConference ? 'text-emerald-400 drop-shadow-[0_0_14px_rgba(52,211,153,0.5)]' : 'text-amber-400 drop-shadow-[0_0_14px_rgba(251,191,36,0.5)]'}`} />
                <h3 className='text-sm sm:text-base font-black uppercase italic text-white'>¡Campeón de la {compTitle}!</h3>
                <p className={`text-[9.5px] leading-snug ${isConference ? 'text-emerald-200' : 'text-amber-200'}`}>
                  Has conquistado el título europeo. Prestigio continental máximo y gran recompensa de PE para el desarrollo del equipo.
                </p>
                {onOpenNewSeason ? (
                  <button
                    onClick={onOpenNewSeason}
                    className='w-full py-2 cn-primary-cta font-black uppercase italic text-[10px] tracking-widest rounded-sm shadow active:scale-95 transition-transform cursor-pointer'
                  >
                    🎉 Iniciar Nueva Temporada
                  </button>
                ) : onBackToCareer ? (
                  <button
                    data-sfx='back'
                    onClick={onBackToCareer}
                    className={`w-full py-2 bg-[#041109]/65 hover:bg-slate-800/80 font-black uppercase italic text-[9.5px] tracking-widest rounded-sm border active:scale-95 transition-transform cursor-pointer ${isConference ? 'text-emerald-200 border-emerald-400/35' : 'text-amber-200 border-amber-400/35'}`}
                  >
                    Volver a Mi Carrera (Continuar Temporada)
                  </button>
                ) : null}
              </div>
            )}

            {/* Si clasificó directo (Top 4 / Top 8) y espera al ganador de Play-offs */}
            {isSwissPlayoffBye && (
              <div className={`bg-gradient-to-br via-[#06180d] to-[#041109] rounded-md p-3.5 border text-center space-y-2 shadow-lg ${isConference ? 'from-emerald-950/60 border-emerald-400/40' : 'from-amber-950/60 border-amber-400/40'}`}>
                <CheckCircle2 size={28} className={`mx-auto ${isConference ? 'text-emerald-400' : 'text-amber-400'}`} />
                <div>
                  <span className={`text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-xs border ${isConference ? 'text-emerald-300 bg-emerald-500/15 border-emerald-400/35' : 'text-amber-300 bg-amber-500/15 border-amber-400/35'}`}>
                    Clasificado Directo · Exento en Play-offs
                  </span>
                  <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-1.5'>
                    ¡Directo a {phaseLabelFn(directTargetPhase || 'Cuartos')}!
                  </h3>
                  <p className='text-[9.5px] text-slate-200 leading-snug mt-1'>
                    Terminaste en puestos de acceso directo tras la Fase de Liga. Avanza los Play-offs para conocer a tu rival.
                  </p>
                </div>
                <div className='flex flex-col sm:flex-row gap-2 justify-center pt-1'>
                  <button
                    onClick={() => setSubTab('bracket')}
                    className={`px-3 py-2 rounded-sm text-[9px] font-black uppercase italic tracking-wider border active:scale-95 transition-transform cursor-pointer ${isConference ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-100 border-emerald-400/40' : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 border-amber-400/40'}`}
                  >
                    Ver Llaves y Play-offs
                  </button>
                  {onBackToCareer && (
                    <button
                      data-sfx='back'
                      onClick={onBackToCareer}
                      className='px-3 py-2 bg-[#041109]/65 hover:bg-slate-800/80 text-slate-200 rounded-sm text-[9px] font-black uppercase italic tracking-wider transition-colors border border-white/10 cursor-pointer'
                    >
                      Volver a la Liga Nacional
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Si el usuario fue eliminado */}
            {isUserEliminated && (
              <div className='bg-[#06180d]/54 rounded-md p-3.5 border border-red-500/30 text-center space-y-2 shadow-lg'>
                <XCircle size={26} className='text-red-400 mx-auto' />
                <h3 className='text-xs font-black uppercase italic text-white'>Eliminado de la {compShortTitle}</h3>
                <p className='text-[9px] text-slate-300 leading-snug'>
                  Eliminado de {compShortTitle}. Sigue las llaves según el calendario oficial.
                </p>
                {onBackToCareer && (
                  <button
                    data-sfx='back'
                    onClick={onBackToCareer}
                    className='w-full py-2 bg-[#041109]/65 hover:bg-slate-800/80 text-slate-200 rounded-sm text-[9px] font-black uppercase italic tracking-wider transition-colors border border-white/10 cursor-pointer'
                  >
                    Volver a la Liga Nacional
                  </button>
                )}
              </div>
            )}

            {/* Tarjeta de Próximo Partido si está vivo en la eliminatoria */}
            {nextMatchInfo && (
              <div className='bg-[#06180d]/54 rounded-md p-2.5 sm:p-3 shortland:p-2 border border-amber-500/25 shadow-lg space-y-2.5'>
                <div className='flex items-center justify-between border-b border-white/10 pb-1.5'>
                  <div className='flex items-center gap-1.5'>
                    <Sparkles size={12} className='text-amber-400' />
                    <span className='text-[8px] font-black uppercase tracking-wider text-amber-300'>
                      {nextMatchInfo.title}
                    </span>
                  </div>
                  {nextMatchInfo.aggregate && (
                    <span className='text-[8px] font-black uppercase bg-[#041109] text-amber-300 px-1.5 py-0.5 rounded-xs border border-amber-500/30'>
                      Ida: {nextMatchInfo.aggregate.sh} - {nextMatchInfo.aggregate.sa}
                    </span>
                  )}
                </div>

                {/* Enfrentamiento de Escudos */}
                <div className='flex items-center justify-between gap-2 px-2 bg-[#041109]/70 py-2 rounded-sm border border-white/10'>
                  <div className='flex-1 flex flex-col items-center text-center min-w-0'>
                    <Shield
                      color1={nextMatchInfo.homeTeam?.color1}
                      color2={nextMatchInfo.homeTeam?.color2}
                      initial={nextMatchInfo.homeTeam?.name}
                      size='sm'
                      isFlag={nextMatchInfo.homeTeam?.isFlag}
                    />
                    <p className='text-[10px] font-black uppercase italic text-white mt-1 leading-tight break-words w-full'>
                      {nextMatchInfo.homeTeam?.name}
                    </p>
                    <span className='text-[8px] font-bold text-amber-400 bg-black/40 px-1.5 py-0.2 rounded-xs mt-0.5'>
                      {nextMatchInfo.homeTeam?.att}/{nextMatchInfo.homeTeam?.opp}/{nextMatchInfo.homeTeam?.def}
                    </span>
                  </div>

                  <div className='flex flex-col items-center shrink-0 px-1.5'>
                    <span className='text-[11px] font-black italic uppercase text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded-xs border border-amber-500/30'>
                      VS
                    </span>
                    <span className='text-[7px] font-bold text-slate-400 mt-1 uppercase'>
                      {nextMatchInfo.isHome ? 'En tu estadio' : 'A domicilio'}
                    </span>
                  </div>

                  <div className='flex-1 flex flex-col items-center text-center min-w-0'>
                    <Shield
                      color1={nextMatchInfo.awayTeam?.color1}
                      color2={nextMatchInfo.awayTeam?.color2}
                      initial={nextMatchInfo.awayTeam?.name}
                      size='sm'
                      isFlag={nextMatchInfo.awayTeam?.isFlag}
                    />
                    <p className='text-[10px] font-black uppercase italic text-white mt-1 leading-tight break-words w-full'>
                      {nextMatchInfo.awayTeam?.name}
                    </p>
                    <span className='text-[8px] font-bold text-amber-400 bg-black/40 px-1.5 py-0.2 rounded-xs mt-0.5'>
                      {nextMatchInfo.awayTeam?.att}/{nextMatchInfo.awayTeam?.opp}/{nextMatchInfo.awayTeam?.def}
                    </span>
                  </div>
                </div>

                {/* Panel Informativo cuando no es fecha habilitada de Europa League */}
                {!canPlayUELMatch ? (
                  <div className='space-y-2 pt-0.5'>
                    {isUclWaitingForRepescados ? (
                      <div className='p-2.5 bg-[#041109]/85 border border-amber-500/30 rounded-sm space-y-1 text-left'>
                        <div className='flex items-center gap-1.5'>
                          <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-amber-500/20 text-amber-300 border border-amber-500/30'>
                            Esperando Cierre de Grupos UCL (Semana 18)
                          </span>
                        </div>
                        <p className='text-[9.5px] font-medium text-slate-300 leading-snug'>
                          Los 8 repescados de Champions (3.ºs de grupo) se definen en la Semana 18. Octavos en <strong>Semana 25</strong> (Ida) y <strong>Semana 27</strong> (Vuelta).
                        </p>
                      </div>
                    ) : !isChronologicallyReady ? (
                      <div className='p-2.5 bg-[#041109]/85 border border-amber-500/30 rounded-sm space-y-1 text-left'>
                        <div className='flex items-center gap-1.5 flex-wrap'>
                          <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-amber-500/20 text-amber-300 border border-amber-500/30'>
                            Modo Informativo · Semana Oficial {expectedWeekForPhase}
                          </span>
                          {phase === 'Octavos' && (
                            <span className='text-[7px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-blue-500/20 text-blue-300 border border-blue-500/30'>
                              A la par con UCL
                            </span>
                          )}
                        </div>
                        <p className='text-[9.5px] font-medium text-slate-300 leading-snug'>
                          {uelPhaseLabel(phase)} se juega en la <strong>Semana {expectedWeekForPhase}</strong> (actual: <strong>{currentWeek}</strong>).
                        </p>
                      </div>
                    ) : (
                      <div className='p-2.5 bg-[#041109]/85 border border-amber-500/30 rounded-sm space-y-1 text-left'>
                        <div className='flex items-center gap-1.5'>
                          <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-slate-800 text-slate-300 border border-white/10'>
                            Fecha Europea Completada
                          </span>
                        </div>
                        <p className='text-[9.5px] font-medium text-slate-300 leading-snug'>
                          Ya jugaste esta fecha europea. Avanza en el calendario para la siguiente ronda.
                        </p>
                      </div>
                    )}

                    <div className='grid grid-cols-2 gap-1.5'>
                      <button
                        onClick={() => setSubTab('bracket')}
                        className='py-2 font-black uppercase italic text-[9.5px] tracking-wider rounded-sm bg-amber-600/30 hover:bg-amber-600/50 text-amber-200 border border-amber-400/35 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                      >
                        <Swords size={12} className='text-amber-300' />
                        <span>Ver Cuadro</span>
                      </button>
                      <button
                        onClick={() => setSubTab('schedule')}
                        className='py-2 font-black uppercase italic text-[9.5px] tracking-wider rounded-sm bg-[#041109]/85 hover:bg-slate-800 text-slate-200 border border-white/10 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                      >
                        <Calendar size={12} className='text-slate-300' />
                        <span>Ver Calendario</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Hub estrictamente informativo: los partidos solo se juegan desde la interfaz Principal de Carrera */}
                    <div className='space-y-2 pt-0.5'>
                      <div className='p-2.5 bg-[#041109]/85 border border-amber-400/30 rounded-sm space-y-1.5 text-left shadow-sm'>
                        <div className='flex items-center justify-between gap-2 flex-wrap'>
                          <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1'>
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
                            className='w-full py-2 mt-0.5 rounded-sm bg-[#221808]/95 hover:bg-[#33240c] text-amber-200 border border-amber-400/45 font-black uppercase italic text-[9.5px] tracking-widest active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                          >
                            <ArrowLeft size={13} />
                            <span>Ir a Principal para Jugar o Simular</span>
                          </button>
                        )}
                      </div>

                      <div className='grid grid-cols-2 gap-1.5'>
                        <button
                          onClick={() => setSubTab('bracket')}
                          className='py-2 font-black uppercase italic text-[9.5px] tracking-wider rounded-sm bg-amber-600/30 hover:bg-amber-600/50 text-amber-200 border border-amber-400/35 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                        >
                          <Swords size={12} className='text-amber-300' />
                          <span>Ver Cuadro</span>
                        </button>
                        <button
                          onClick={() => setSubTab('schedule')}
                          className='py-2 font-black uppercase italic text-[9.5px] tracking-wider rounded-sm bg-[#041109]/85 hover:bg-slate-800 text-slate-200 border border-white/10 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                        >
                          <Calendar size={12} className='text-slate-300' />
                          <span>Ver Calendario</span>
                        </button>
                      </div>
                    </div>

                    {/* Acciones de Preparación Pre-Partido */}
                    <div className='grid grid-cols-2 gap-1.5 pt-1.5 border-t border-white/10'>
                      {onOpenDrill && (
                        <button
                          onClick={onOpenDrill}
                          disabled={hasTrainedThisUelMatch}
                          className={`py-1.5 rounded-sm text-[8px] font-black uppercase italic tracking-wider border flex items-center justify-center gap-1 active:scale-95 transition-all ${
                            hasTrainedThisUelMatch
                              ? 'bg-[#041109]/40 border-white/5 text-slate-500 cursor-not-allowed opacity-60'
                              : 'bg-[#041109]/85 hover:bg-slate-800 text-slate-200 border-white/10 cursor-pointer'
                          }`}
                        >
                          <Dumbbell size={11} className={hasTrainedThisUelMatch ? 'text-slate-500' : 'text-amber-400'} />
                          <span>{hasTrainedThisUelMatch ? 'Sesión Hecha (1D6)' : 'Entreno 1D6'}</span>
                        </button>
                      )}

                      {onOpenTraining && (
                        <button
                          onClick={onOpenTraining}
                          className='py-1.5 bg-[#041109]/85 hover:bg-slate-800 text-slate-200 rounded-sm text-[8px] font-black uppercase italic tracking-wider border border-white/10 flex items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer'
                        >
                          <Zap size={11} className='text-orange-400' /> PE ({career?.pe || 0})
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Tarjeta de Resumen del Último Partido Jugado */}
            {lastPlayedUELMatch && (
              <div className='bg-[#06180d]/95 rounded-md p-2.5 sm:p-3 shortland:p-2 border border-amber-500/30 shadow-md space-y-2'>
                <div className='flex items-center justify-between'>
                  <div className='flex items-center gap-1.5'>
                    <span className='text-[7.5px] font-black uppercase tracking-widest text-amber-400 bg-amber-500/15 px-1.5 py-0.5 rounded-xs border border-amber-500/25'>
                      Último Partido Disputado
                    </span>
                    <span className='text-[8px] font-bold text-slate-400'>
                      {lastPlayedUELMatch.dayLabel}
                    </span>
                  </div>
                  <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-xs inline-flex items-center gap-1 ${
                    lastPlayedUELMatch.result === 'W'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : lastPlayedUELMatch.result === 'D'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-red-500/20 text-red-300 border border-red-500/40'
                  }`}>
                    {lastPlayedUELMatch.result === 'W' ? (
                      <FmVictoryHandshakeIcon size={10} className='text-emerald-300' />
                    ) : lastPlayedUELMatch.result === 'D' ? (
                      <FmDrawEqualsIcon size={9} className='text-amber-300' />
                    ) : (
                      <FmLossCrossIcon size={9} className='text-red-300' />
                    )}
                    <span>{lastPlayedUELMatch.result === 'W' ? 'Victoria' : lastPlayedUELMatch.result === 'D' ? 'Empate' : 'Derrota'}</span>
                  </span>
                </div>

                <div className='bg-[#041109]/85 rounded-sm p-2 border border-white/10 flex items-center justify-between gap-2'>
                  <div className='flex items-center gap-1.5 min-w-0 flex-1'>
                    <Shield
                      color1={lastPlayedUELMatch.home?.color1}
                      color2={lastPlayedUELMatch.home?.color2}
                      initial={lastPlayedUELMatch.home?.name}
                      size='xs'
                      isFlag={lastPlayedUELMatch.home?.isFlag}
                    />
                    <span className='text-[9.5px] font-black uppercase leading-tight break-words text-white'>
                      {lastPlayedUELMatch.home?.name}
                    </span>
                  </div>

                  <div className='text-center shrink-0 px-2.5 py-0.5 bg-black/60 rounded-xs border border-white/10'>
                    <span className='text-xs sm:text-sm font-black italic text-amber-300 tabular-nums tracking-wider'>
                      {lastPlayedUELMatch.scoreH} - {lastPlayedUELMatch.scoreA}
                    </span>
                    {lastPlayedUELMatch.penH !== null && lastPlayedUELMatch.penH !== undefined && (
                      <span className='block text-[7px] font-bold text-amber-400'>
                        ({lastPlayedUELMatch.penH}-{lastPlayedUELMatch.penA} pen.)
                      </span>
                    )}
                  </div>

                  <div className='flex items-center justify-end gap-1.5 min-w-0 flex-1 text-right'>
                    <span className='text-[9.5px] font-black uppercase leading-tight break-words text-white'>
                      {lastPlayedUELMatch.away?.name}
                    </span>
                    <Shield
                      color1={lastPlayedUELMatch.away?.color1}
                      color2={lastPlayedUELMatch.away?.color2}
                      initial={lastPlayedUELMatch.away?.name}
                      size='xs'
                      isFlag={lastPlayedUELMatch.away?.isFlag}
                    />
                  </div>
                </div>

                {/* Resumen Global de Eliminatoria */}
                {lastPlayedUELMatch.aggregateInfo && (
                  <div className='bg-amber-950/50 rounded-sm p-2 border border-amber-500/30 flex flex-wrap items-center justify-between gap-1.5 text-[8px] font-bold text-slate-200'>
                    <div className='flex items-center gap-1.5'>
                      {lastPlayedUELMatch.aggregateInfo.globalScoreText ? (
                        <span className='bg-amber-500 px-2 py-0.5 rounded-xs font-black text-slate-950 text-[8.5px] shadow-sm tracking-wide'>
                          RESULTADO GLOBAL: {lastPlayedUELMatch.aggregateInfo.globalScoreText} {lastPlayedUELMatch.aggregateInfo.penaltiesText || ''}
                        </span>
                      ) : (
                        <span className='bg-amber-500/90 px-2 py-0.5 rounded-xs font-black text-slate-950 text-[8.5px]'>
                          GLOBAL: {lastPlayedUELMatch.aggregateInfo.myTotal} - {lastPlayedUELMatch.aggregateInfo.rivalTotal}
                        </span>
                      )}
                    </div>
                    {lastPlayedUELMatch.aggregateInfo.qualified !== null && (
                      <span className={`px-2 py-0.5 rounded-xs font-black uppercase tracking-wider text-[7.5px] ${
                        lastPlayedUELMatch.aggregateInfo.qualified
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-red-500/20 text-red-300 border border-red-500/30'
                      }`}>
                        {lastPlayedUELMatch.aggregateInfo.qualified ? '✅ ¡Clasificado a siguiente ronda!' : '❌ Eliminado en esta ronda'}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}

        {/* SUBTAB: BRACKET / SWISS STANDINGS */}
        {subTab === 'bracket' && (
          <motion.div
            key='bracket'
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className='space-y-2.5 pb-4'
          >
            {isUelSwiss && swissStandings.length > 0 && (
              <div className={`bg-[#06180d]/54 rounded-md p-2.5 sm:p-3 border space-y-2 shadow-md ${isConference ? 'border-emerald-500/30' : 'border-amber-500/30'}`}>
                <div className='flex items-center justify-between gap-2 border-b border-white/10 pb-1.5 flex-wrap'>
                  <span className={`text-[9px] font-black uppercase tracking-wider ${isConference ? 'text-emerald-300' : 'text-amber-300'}`}>
                    Tabla Fase de Liga {compShort} ({phase === 'swiss' ? `J${matchday}/${swissRoundsCount}` : 'Finalizada'})
                  </span>
                  <div className='flex items-center gap-2 text-[7px] font-black uppercase'>
                    <span className='text-emerald-300'>1–8 Octavos</span>
                    <span className='text-amber-300'>9–24 Play-offs</span>
                    <span className='text-rose-400'>25–36 Elim.</span>
                  </div>
                </div>
                <div className='max-h-[46vh] overflow-y-auto custom-scrollbar divide-y divide-white/5'>
                  <div className='grid grid-cols-[22px_1fr_24px_24px_28px_28px] gap-1 px-1.5 py-1 text-[7px] font-black uppercase text-slate-400'>
                    <span>#</span>
                    <span>Club</span>
                    <span className='text-center'>PJ</span>
                    <span className='text-center'>DG</span>
                    <span className='text-center'>GF</span>
                    <span className='text-right'>PTS</span>
                  </div>
                  {swissStandings.map((row: any, rIdx: number) => {
                    const rank = rIdx + 1;
                    const isMine = Boolean(careerUelTeam?.id && String(row.id) === String(careerUelTeam.id));
                    const barClass = rank <= 8 ? 'bg-emerald-400' : rank <= 24 ? 'bg-amber-400' : 'bg-rose-500';
                    const rankColor = rank <= 8 ? 'text-emerald-300' : rank <= 24 ? 'text-amber-300' : 'text-rose-400';
                    const gd = (row.gf || 0) - (row.ga || 0);
                    return (
                      <div
                        key={row.id ?? row.name}
                        className={`relative grid grid-cols-[22px_1fr_24px_24px_28px_28px] gap-1 items-center px-1.5 py-1 text-[8.5px] ${
                          isMine
                            ? (isConference ? 'bg-emerald-500/20 border-y border-emerald-400/40' : 'bg-amber-500/20 border-y border-amber-400/40')
                            : ''
                        }`}
                      >
                        <span className={`absolute left-0 top-0 bottom-0 w-[2.5px] ${barClass}`} />
                        <span className={`font-black tabular-nums pl-0.5 ${rankColor}`}>{rank}</span>
                        <div className='flex items-center gap-1.5 min-w-0'>
                          <Shield color1={row.color1} color2={row.color2} initial={row.name} size='xs' isFlag={row.isFlag} />
                          <span className={`truncate font-bold uppercase ${isMine ? 'text-white font-black' : 'text-slate-200'}`}>
                            {row.name}
                          </span>
                        </div>
                        <span className='text-center text-slate-300 tabular-nums'>{row.p || 0}</span>
                        <span className='text-center text-slate-300 tabular-nums'>{gd > 0 ? `+${gd}` : gd}</span>
                        <span className='text-center text-slate-400 tabular-nums'>{row.gf || 0}</span>
                        <span className='text-right font-black text-white tabular-nums'>{row.pts || 0}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SELECTOR DE RONDA EN CHIPS HORIZONTALES */}
            <div className='flex gap-1 overflow-x-auto pb-1 custom-scrollbar -mx-1 px-1'>
              {['ALL', 'Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'Final'].map(rk => (
                <button
                  key={rk}
                  type='button'
                  onClick={() => setBracketRoundFilter(rk)}
                  className={`px-2.5 py-1 rounded-sm text-[8.5px] font-black uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                    bracketRoundFilter === rk
                      ? 'bg-[#241c09] text-amber-200 shadow-sm font-black border border-amber-400/50'
                      : 'bg-[#041109]/85 text-slate-400 hover:text-white border border-white/10'
                  }`}
                >
                  {rk === 'ALL' ? 'Todas las Rondas' : uelPhaseLabel(rk)}
                </button>
              ))}
            </div>

            {['Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'Final']
              .filter(rk => bracketRoundFilter === 'ALL' || bracketRoundFilter === rk)
              .map(roundKey => {
              const matches = Array.isArray(safeBracket?.[roundKey]) ? safeBracket[roundKey] : [safeBracket?.[roundKey]].filter(Boolean);
              if (!matches || matches.length === 0) return null;

              const isTwoLegged = roundKey !== 'Final';

              return (
                <div key={roundKey} className='bg-[#06180d]/54 rounded-md p-2.5 sm:p-3 shortland:p-2 border border-white/10 space-y-2 shadow-md'>
                  <div className='flex items-center justify-between bg-[#041109]/58 px-2.5 py-1.5 rounded-sm border border-amber-500/30 shadow-sm'>
                    <div className='flex items-center gap-2 min-w-0 flex-wrap'>
                      <h4 className='text-[10px] font-black uppercase italic text-amber-300'>{phaseLabelFn(roundKey)}</h4>
                      <span className='text-[7.5px] font-bold text-slate-400 leading-tight'>{roundKey === 'Final' ? 'Partido Único' : 'Ida y Vuelta'}</span>
                    </div>
                    {isTwoLegged ? (
                      <div className='flex items-center gap-1 text-[7px] font-black uppercase tracking-wider text-slate-400 shrink-0'>
                        <span className='w-4.5 text-center text-slate-300'>Ida</span>
                        <span className='w-4.5 text-center text-slate-300'>Vta</span>
                        <span className='w-5.5 text-center text-amber-300'>Glob</span>
                      </div>
                    ) : (
                      <span className='text-[7px] font-black uppercase text-amber-400 bg-amber-500/20 px-1.5 py-0.5 rounded-xs border border-amber-500/30'>Partido Único</span>
                    )}
                  </div>

                  <div className='grid grid-cols-1 land:grid-cols-2 gap-1.5'>
                    {matches.map((m: any, idx: number) => {
                      if (!m) return null;
                      const h = safeUelComp?.teams?.find((t: any) => t.id === m.hId) || (m.hId ? { name: `Equipo ${m.hId}` } : null);
                      const a = safeUelComp?.teams?.find((t: any) => t.id === m.aId) || (m.aId ? { name: `Equipo ${m.aId}` } : null);
                      const isUserMatch = Boolean(careerUelTeam?.id && (String(m.hId) === String(careerUelTeam.id) || String(m.aId) === String(careerUelTeam.id)));

                      const hasIda = m.sh !== null && m.sh !== undefined && m.sa !== null && m.sa !== undefined;
                      const hasVuelta = isTwoLegged && m.sh2 !== null && m.sh2 !== undefined && m.sa2 !== null && m.sa2 !== undefined;
                      const totH = (m.sh || 0) + (m.sh2 || 0);
                      const totA = (m.sa || 0) + (m.sa2 || 0);

                      let winnerId: string | number | null = null;
                      let isFinishedMatch = false;

                      if (!isTwoLegged && hasIda) {
                        isFinishedMatch = true;
                        if (m.sh > m.sa) winnerId = m.hId;
                        else if (m.sa > m.sh) winnerId = m.aId;
                        else if (m.penH !== null && m.penH !== undefined && m.penA !== null && m.penA !== undefined && m.penH !== m.penA) winnerId = m.penH > m.penA ? m.hId : m.aId;
                      } else if (hasVuelta) {
                        isFinishedMatch = true;
                        if (totH > totA) winnerId = m.hId;
                        else if (totA > totH) winnerId = m.aId;
                        else if (m.penH !== null && m.penH !== undefined && m.penA !== null && m.penA !== undefined && m.penH !== m.penA) winnerId = m.penH > m.penA ? m.hId : m.aId;
                      }

                      const isWinnerH = isFinishedMatch && winnerId === m.hId;
                      const isLoserH = isFinishedMatch && winnerId !== null && winnerId !== m.hId;
                      const isWinnerA = isFinishedMatch && winnerId === m.aId;
                      const isLoserA = isFinishedMatch && winnerId !== null && winnerId !== m.aId;

                      const isUserEliminatedInMatch = isUserMatch && isFinishedMatch && ((String(m.hId) === String(careerUelTeam?.id) && isLoserH) || (String(m.aId) === String(careerUelTeam?.id) && isLoserA));

                      return (
                        <div
                          key={m.id || idx}
                          className={`rounded-sm p-2 border transition-all space-y-1 ${
                            isUserMatch
                              ? isUserEliminatedInMatch
                                ? 'bg-red-950/35 border-red-500/40 ring-1 ring-red-500/20'
                                : 'bg-[#082012]/95 border-amber-400/60 shadow-sm ring-1 ring-amber-500/30'
                              : 'bg-[#041109]/85 border-white/10'
                          }`}
                        >
                          {/* Cabecera del Cruce */}
                          <div className='flex items-center justify-between text-[7px] font-black uppercase tracking-wider pb-0.5 border-b border-white/10'>
                            <div className='flex items-center gap-1 min-w-0'>
                              <span className='text-slate-400 shrink-0'>Llave {idx + 1}</span>
                              {isUserMatch && (
                                <span className={`px-1 py-0.2 rounded-xs text-[6px] font-black border shrink-0 ${
                                  isUserEliminatedInMatch
                                    ? 'bg-red-500/20 text-red-300 border-red-500/40'
                                    : 'bg-amber-500/30 text-amber-200 border-amber-400/40'
                                }`}>
                                  {isUserEliminatedInMatch ? 'Tu Club (Eliminado)' : 'Tu Club'}
                                </span>
                              )}
                            </div>

                            {isTwoLegged ? (
                              <span className={`px-1.5 py-0.2 rounded-xs text-[6.5px] font-bold shrink-0 ${
                                hasVuelta
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                  : hasIda
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                  : 'bg-black/50 text-slate-400 border border-white/10'
                              }`}>
                                {hasVuelta ? `Global: ${totH}-${totA}` : hasIda ? 'Ida jugada' : 'Por disputar'}
                              </span>
                            ) : (
                              <span className={`px-1.5 py-0.2 rounded-xs text-[6.5px] font-bold shrink-0 ${
                                hasIda ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-black/50 text-slate-400 border border-white/10'
                              }`}>
                                {hasIda ? `Final: ${m.sh}-${m.sa}` : 'Por disputar'}
                              </span>
                            )}
                          </div>

                          {/* Fila Equipo Local */}
                          <div className={`flex justify-between items-center py-0.5 transition-opacity ${isLoserH ? 'opacity-50' : 'opacity-100'}`}>
                            <div className='flex items-center gap-1.5 flex-1 min-w-0 pr-1'>
                              <Shield color1={h?.color1} color2={h?.color2} initial={h?.name} size='xs' isFlag={h?.isFlag} />
                              <span className={`text-[8.5px] font-black uppercase italic leading-tight break-words ${
                                isWinnerH
                                  ? 'text-amber-300'
                                  : Boolean(h?.id && careerUelTeam?.id && String(h.id) === String(careerUelTeam.id))
                                  ? 'text-amber-200'
                                  : h?.name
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
                                  hasIda ? 'bg-black/50 text-slate-200 border border-white/10 font-extrabold' : 'text-slate-600'
                                }`} title='Goles Ida'>
                                  {hasIda ? m.sh : '—'}
                                </span>
                                <span className={`w-4.5 text-center py-0.5 rounded-xs text-[8px] ${
                                  hasVuelta ? 'bg-black/50 text-slate-200 border border-white/10 font-extrabold' : 'text-slate-600'
                                }`} title='Goles Vuelta'>
                                  {hasVuelta ? m.sh2 : '—'}
                                </span>
                                <span className={`w-5.5 text-center py-0.5 rounded-xs text-[8px] font-black ${
                                  hasVuelta
                                    ? (isWinnerH ? 'bg-gradient-to-r from-amber-500 to-orange-400 text-slate-950 font-black' : 'bg-amber-950/60 text-amber-200 border border-amber-500/30')
                                    : 'text-slate-600'
                                }`} title='Global'>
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
                                  hasIda ? (isWinnerH ? 'bg-amber-500 text-slate-950 font-black' : 'bg-black/60 text-white border border-white/10') : 'text-slate-600'
                                }`}>
                                  {hasIda ? m.sh : '—'}
                                </span>
                                {m.penH !== null && m.penH !== undefined && (
                                  <span className='text-[6.5px] font-bold text-amber-300 bg-amber-500/20 px-1 py-0.2 rounded-xs border border-amber-500/30'>
                                    {m.penH}p
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Fila Equipo Visitante */}
                          <div className={`flex justify-between items-center py-0.5 border-t border-white/10 transition-opacity ${isLoserA ? 'opacity-50' : 'opacity-100'}`}>
                            <div className='flex items-center gap-1.5 flex-1 min-w-0 pr-1'>
                              <Shield color1={a?.color1} color2={a?.color2} initial={a?.name} size='xs' isFlag={a?.isFlag} />
                              <span className={`text-[8.5px] font-black uppercase italic leading-tight break-words ${
                                isWinnerA
                                  ? 'text-amber-300'
                                  : Boolean(a?.id && careerUelTeam?.id && String(a.id) === String(careerUelTeam.id))
                                  ? 'text-amber-200'
                                  : a?.name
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
                                  hasIda ? 'bg-black/50 text-slate-200 border border-white/10 font-extrabold' : 'text-slate-600'
                                }`} title='Goles Ida'>
                                  {hasIda ? m.sa : '—'}
                                </span>
                                <span className={`w-4.5 text-center py-0.5 rounded-xs text-[8px] ${
                                  hasVuelta ? 'bg-black/50 text-slate-200 border border-white/10 font-extrabold' : 'text-slate-600'
                                }`} title='Goles Vuelta'>
                                  {hasVuelta ? m.sa2 : '—'}
                                </span>
                                <span className={`w-5.5 text-center py-0.5 rounded-xs text-[8px] font-black ${
                                  hasVuelta
                                    ? (isWinnerA ? 'bg-gradient-to-r from-amber-500 to-orange-400 text-slate-950 font-black' : 'bg-amber-950/60 text-amber-200 border border-amber-500/30')
                                    : 'text-slate-600'
                                }`} title='Global'>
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
                                  hasIda ? (isWinnerA ? 'bg-amber-500 text-slate-950 font-black' : 'bg-black/60 text-white border border-white/10') : 'text-slate-600'
                                }`}>
                                  {hasIda ? m.sa : '—'}
                                </span>
                                {m.penA !== null && m.penA !== undefined && (
                                  <span className='text-[6.5px] font-bold text-amber-300 bg-amber-500/20 px-1 py-0.2 rounded-xs border border-amber-500/30'>
                                    {m.penA}p
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </motion.div>
        )}

        {/* SUBTAB: SCHEDULE (All tournament match results chronologically) */}
        {subTab === 'schedule' && (
          <motion.div
            key='schedule'
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.11 }}
            className='space-y-2.5'
          >
            {Array.isArray(uelComp?.history) && uelComp.history.length > 0 ? (
              uelComp.history.map((hist: any, hIdx: number) => (
                <div key={hIdx} className='bg-[#06180d]/54 rounded-md p-2.5 sm:p-3 shortland:p-2 border border-white/10 space-y-1.5 shadow-md'>
                  <span className='text-[8.5px] font-black uppercase tracking-wider text-amber-400 block border-b border-white/10 pb-1'>
                    {hist.day}
                  </span>
                  <div className='grid grid-cols-1 land:grid-cols-2 gap-1.5'>
                    {(Array.isArray(hist?.results) ? hist.results : []).map((r: any, rIdx: number) => {
                      const h = (safeUelComp?.teams || []).find((t: any) => t.id === r.hId) || { name: 'Local' };
                      const a = (safeUelComp?.teams || []).find((t: any) => t.id === r.aId) || { name: 'Visitante' };
                      const isUser = Boolean(careerUelTeam?.id && (String(r.hId) === String(careerUelTeam.id) || String(r.aId) === String(careerUelTeam.id)));
                      return (
                        <div
                          key={rIdx}
                          className={`flex items-center justify-between p-1.5 px-2 rounded-sm text-[8.5px] font-bold border ${
                            isUser ? 'bg-[#082012]/65 border-amber-500/50' : 'bg-[#041109]/48 border-white/10'
                          }`}
                        >
                          <span className='text-white leading-tight break-words flex-1 min-w-0 pr-1'>{h.name}</span>
                          <span className='font-black text-amber-400 px-2 py-0.5 bg-black/50 rounded-xs border border-white/10 tabular-nums shrink-0'>
                            {r.sh} - {r.sa} {r.penH !== null && r.penH !== undefined ? `(${r.penH}-${r.penA}p)` : ''}
                          </span>
                          <span className='text-white leading-tight break-words flex-1 min-w-0 pl-1 text-right'>{a.name}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            ) : (
              <div className='bg-[#06180d]/54 rounded-md p-4 text-center border border-white/10 text-slate-400 text-xs font-bold'>
                Aún no se han disputado partidos en esta edición.
              </div>
            )}
          </motion.div>
        )}

        {/* SUBTAB: TEAMS (24 Teams in UEFA Europa League) */}
        {subTab === 'teams' && (
          <motion.div
            key='teams'
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.11 }}
            className='space-y-2.5'
          >
            <div className='bg-[#06180d]/54 rounded-md p-2.5 sm:p-3 shortland:p-2 border border-white/10 space-y-2 shadow-md'>
              <div className='flex items-center justify-between border-b border-white/10 pb-1'>
                <span className={`text-[8.5px] font-black uppercase tracking-wider ${isConference ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {(safeUelComp?.teams || []).length || 24} Clubes Participantes
                </span>
                <span className='text-[7px] font-bold text-slate-400 uppercase'>
                  {isUelSwiss
                    ? `Fase de Liga (${swissRoundsCount} J.) · Play-offs ${((safeUelComp?.teams || []).length || 24) <= 24 ? '5º–12º' : '9º–24º'}`
                    : '16 Ligas + 8 Repescas Champions'}
                </span>
              </div>

              <div className='grid grid-cols-1 sm:grid-cols-2 land:grid-cols-3 gap-1.5 max-h-[58vh] overflow-y-auto pr-1 custom-scrollbar'>
                {(safeUelComp?.teams || []).map((t: any) => {
                  const isUser = Boolean(careerUelTeam?.id && String(t.id) === String(careerUelTeam.id));
                  return (
                    <div
                      key={t.id}
                      className={`p-2 rounded-sm border flex items-center gap-1.5 transition-all ${
                        isUser
                          ? 'bg-[#082012]/95 border-amber-500/60 shadow-sm'
                          : 'bg-[#041109]/85 border-white/10'
                      }`}
                    >
                      <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' isFlag={t.isFlag} />
                      <div className='min-w-0 flex-1'>
                        <p className={`text-[9px] font-black uppercase leading-tight break-words ${isUser ? 'text-amber-300' : 'text-white'}`}>
                          {t.name}
                        </p>
                        <span className='text-[7px] text-slate-400 block leading-tight break-words'>
                          {t.clOrigin || t.league || 'Europa'}
                        </span>
                      </div>
                      <span className='text-[8px] font-bold text-amber-400 shrink-0 bg-black/50 px-1.5 py-0.5 rounded-xs border border-white/10 tabular-nums'>
                        {t.att}/{t.opp}/{t.def}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}

        {/* SUBTAB: OBJECTIVE (Board Objective for UEL) */}
        {subTab === 'objective' && (
          <motion.div
            key='objective'
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.11 }}
            className='space-y-2.5'
          >
            <div className='bg-[#06180d]/54 rounded-md p-2.5 sm:p-3 shortland:p-2 border border-amber-500/30 space-y-2.5 shadow-lg'>
              <div className='flex items-center justify-between gap-2 pb-1.5 border-b border-white/10'>
                <div className='min-w-0'>
                  <p className={`text-[8px] font-black uppercase tracking-widest ${isConference ? 'text-emerald-400' : 'text-amber-400'}`}>
                    Directiva Continental
                  </p>
                  <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-0.5 leading-tight break-words'>
                    Exigencia {compShortTitle}
                  </h3>
                </div>
                <span className={`px-2 py-0.5 rounded-xs text-[8px] font-black uppercase tracking-wider border shrink-0 ${
                  uelObjective.status === 'completed'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : uelObjective.status === 'failed'
                    ? 'bg-red-500/20 text-red-300 border-red-500/40'
                    : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                }`}>
                  {uelObjective.statusLabel}
                </span>
              </div>

              {/* Tarjeta de Meta Principal */}
              <div className='bg-[#041109]/85 rounded-sm p-2.5 border border-white/10 space-y-2'>
                <div className='flex items-start gap-2.5'>
                  <div className='w-8 h-8 rounded-sm bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30 shrink-0'>
                    <Trophy size={16} />
                  </div>
                  <div className='min-w-0 flex-1'>
                    <h4 className='text-xs font-black uppercase italic text-white leading-tight break-words'>
                      {uelObjective.target.label}
                    </h4>
                    <p className='text-[9.5px] text-slate-300 mt-0.5 leading-snug'>
                      {uelObjective.target.detail}
                    </p>
                    <p className='text-[8px] font-bold text-amber-400 mt-1 uppercase'>
                      Meta Mínima Exigida: {uelObjective.target.targetValue}
                    </p>
                  </div>
                </div>

                {/* Barra de Progreso */}
                <div className='space-y-1 pt-0.5'>
                  <div className='flex justify-between text-[8px] font-black uppercase tracking-wider text-slate-400'>
                    <span>Progreso en {compShortTitle}</span>
                    <span className='text-white font-bold tabular-nums'>{uelObjective.progress}%</span>
                  </div>
                  <div className='w-full bg-black/50 h-2 rounded-xs overflow-hidden border border-white/10'>
                    <div
                      className={`h-full rounded-xs transition-all duration-500 ${
                        uelObjective.status === 'completed'
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                          : uelObjective.status === 'failed'
                          ? 'bg-gradient-to-r from-red-600 to-rose-500'
                          : (isConference ? 'bg-gradient-to-r from-emerald-500 to-teal-400' : 'bg-gradient-to-r from-amber-500 to-orange-500')
                      }`}
                      style={{ width: `${uelObjective.progress}%` }}
                    />
                  </div>
                </div>

                {/* Comparativa de Fases */}
                <div className='bg-black/40 p-2 rounded-sm border border-white/10 grid grid-cols-2 gap-2 text-center'>
                  <div>
                    <span className='text-[7px] font-bold uppercase text-slate-400 block'>Ronda Objetivo:</span>
                    <span className={`text-[9px] font-black uppercase ${isConference ? 'text-emerald-300' : 'text-amber-300'}`}>
                      {phaseLabelFn(uelObjective.target.targetPhase)}
                    </span>
                  </div>
                  <div>
                    <span className='text-[7px] font-bold uppercase text-slate-400 block'>Ronda Actual:</span>
                    <span className='text-[9px] font-black text-white uppercase'>
                      {isFinished ? 'Finalizado' : phaseLabelFn(phase)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Beneficios por Cumplimiento */}
              <div className='grid grid-cols-2 gap-1.5'>
                <div className='bg-[#041109]/85 rounded-sm p-2 border border-white/10 space-y-0.5'>
                  <p className='text-[7.5px] font-black uppercase text-slate-400'>Puntos de Entrenamiento</p>
                  <p className='text-xs font-black text-emerald-400 tabular-nums'>+{uelObjective.target.pe} PE</p>
                  <p className='text-[7px] text-slate-400'>Recompensa otorgada al final de curso</p>
                </div>
                <div className='bg-[#041109]/85 rounded-sm p-2 border border-white/10 space-y-0.5'>
                  <p className='text-[7.5px] font-black uppercase text-slate-400'>Prestigio Continental</p>
                  <p className={`text-xs font-black tabular-nums ${isConference ? 'text-emerald-300' : 'text-amber-300'}`}>+{uelObjective.target.rep} Reputación</p>
                  <p className='text-[7px] text-slate-400'>Impacta en la valoración de banquillos</p>
                </div>
              </div>

              {/* Botón directo para Ver Cuadro de Llaves */}
              <button
                onClick={() => setSubTab('bracket')}
                className={`w-full py-2 border rounded-sm text-[9px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer shadow-sm ${
                  isConference
                    ? 'bg-gradient-to-r from-emerald-600/30 to-teal-600/30 hover:from-emerald-600/50 hover:to-teal-600/50 text-emerald-200 border-emerald-500/35'
                    : 'bg-gradient-to-r from-amber-600/30 to-orange-600/30 hover:from-amber-600/50 hover:to-orange-600/50 text-amber-200 border-amber-500/35'
                }`}
              >
                <Layers size={13} className={isConference ? 'text-emerald-400' : 'text-amber-400'} />
                <span>{isUelSwiss && phase === 'swiss' ? `Ver Tabla Fase de Liga ${compShort}` : `Explorar Cuadro de Llaves ${compShort}`}</span>
              </button>
            </div>
          </motion.div>
        )}

        {/* SUBTAB: TACTIC (Quick formation adjustment for European night) */}
        {subTab === 'tactic' && (
          <motion.div
            key='tactic'
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.11 }}
            className='space-y-2.5'
          >
            <div className='bg-[#06180d]/54 rounded-md p-2.5 sm:p-3 shortland:p-2 border border-amber-500/30 space-y-2.5 shadow-lg'>
              <div className='flex items-center justify-between border-b border-white/10 pb-2'>
                <div className='min-w-0'>
                  <span className='text-[8px] font-black uppercase tracking-wider text-amber-400'>
                    Pizarra Táctica · {totalTeamStrength} Puntos de Fuerza
                  </span>
                  <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-0.5 leading-tight break-words'>
                    Esquema Europeo
                  </h3>
                </div>
                <div className='w-8 h-8 rounded-sm bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30 shrink-0'>
                  <Target size={16} />
                </div>
              </div>

              <div className='bg-[#041109]/85 rounded-sm p-2.5 border border-white/10'>
                <p className='text-[9.5px] font-bold text-slate-300 leading-snug'>
                  Puntos disponibles: <strong className='text-amber-300'>{baseTactic.att} + {baseTactic.opp} + {baseTactic.def} = {totalTeamStrength} pts</strong> (tope 5-5-4).
                </p>
              </div>

              {/* Grid de opciones tácticas */}
              <div className='grid grid-cols-3 sm:grid-cols-4 land:grid-cols-5 gap-1.5'>
                {tacticOptionsList.map((o: any) => {
                  const isSelected = sameDist(effectiveTactic, o) || sameDist(career?.tactic, o);
                  return (
                    <button
                      key={`${o.att}-${o.opp}-${o.def}`}
                      onClick={() => onSetTactic && onSetTactic(o)}
                      className={`py-2 px-2 rounded-sm border text-center transition-all active:scale-95 shadow-sm cursor-pointer ${
                        isSelected
                          ? 'bg-[#241c09] border-amber-400/55 text-amber-200 font-black'
                          : 'bg-[#041109]/85 hover:bg-slate-800 border-white/10 text-white'
                      }`}
                    >
                      <p className='text-xs sm:text-sm font-black italic tabular-nums'>{o.att}-{o.opp}-{o.def}</p>
                      <p className={`text-[6.5px] font-black uppercase tracking-wider ${isSelected ? 'text-amber-300/80 font-black' : 'text-slate-400'}`}>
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
                    <Dumbbell size={13} className='text-cyan-300' /> Subir Atributos ({career?.pe || 0} PE)
                  </button>
                )}
                {onOpenDrill && (
                  <button
                    onClick={onOpenDrill}
                    disabled={hasTrainedThisUelMatch}
                    className={`py-2 px-3 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider border flex items-center justify-center gap-1.5 active:scale-95 transition-all ${
                      hasTrainedThisUelMatch
                        ? 'bg-slate-800/40 border-white/5 text-slate-500 cursor-not-allowed opacity-60'
                        : 'bg-[#041109]/85 hover:bg-slate-800 text-slate-200 border-white/15 cursor-pointer'
                    }`}
                  >
                    <Dices size={13} className={hasTrainedThisUelMatch ? 'text-slate-500' : 'text-amber-400'} />
                    <span>{hasTrainedThisUelMatch ? 'Sesión Hecha (1D6)' : 'Lanzar Dado de Entreno (1D6)'}</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
