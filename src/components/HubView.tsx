// Hub / Home View for tournament selection and season management
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Trophy, Settings, Calendar, History, Swords, Globe, Play, RotateCcw,
  Sparkles, FastForward, Check, Flame, ChevronLeft, Info, X, Dices, 
  ArrowRight, Briefcase, Shield as ShieldIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield } from '@/components/ui/GameUI';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { PWAInstallButton } from '@/components/PWAControls';
import { MusicTriggerButton } from '@/components/MusicPlayer';
import { 
  isChampionsMatchWeek, isEuropaLeagueMatchWeek, 
  getSemanaCalendario, getTotalCalendarWeeks,
  SEASON_CALENDAR_42_WEEKS, isChampionsWeek, getNextChampionsWeek, 
  isEuropaLeagueWeek, getNextEuropaLeagueWeek,
  isWorldCupMatchWeek, getNextWorldCupWeek,
  getWeekForLeagueMatchday, getExpectedCupMatchdayForWeek,
  getTransferMarketWindow, findNextPlayableWeek
} from '@/lib/seasonCalendar';
import {
  getHubCupBadgeMeta,
  isCupDateActiveForWeek,
  isCupTournamentFinished,
  isGlobalSeasonComplete,
  isWorldCupActive
} from '@/lib/seasonSync';
import { divTotalRounds, leagueTotalRounds, leagueSeasonOver, leagueProgressLabel, sortStandings } from '@/lib/leagueEngine';

export const HubView = ({ 
  setView, 
  setActiveCompId, 
  setCompView, 
  comps, 
  seasonState, 
  pendingLeagueIds, 
  allLeaguesFinished, 
  championsFinished, 
  onSimulateLeague, 
  onSimulateAll, 
  onSimulateWeek,
  onSimulateUntilNextMatch,
  onNewSeason, 
  onSimulateChampions, 
  career, 
  onOpenCareer,
  onOpenCareerMarket,
  onOpenSeasonCalendar,
  milestoneToast,
  onDismissMilestoneToast,
  careerDivisionFinished = false,
  careerPlaysCl = false,
  careerPlaysUel = false,
  onOpenWelcome
}: any) => {
  const globalMatchday = seasonState?.globalMatchday || 1;
  const rawCurrentWeek = seasonState?.currentWeek || 1;
  const dismissToastRef = useRef(onDismissMilestoneToast);
  dismissToastRef.current = onDismissMilestoneToast;

  useEffect(() => {
    if (!milestoneToast) return;
    const timer = window.setTimeout(() => {
      dismissToastRef.current?.();
    }, 4600);
    return () => window.clearTimeout(timer);
  }, [milestoneToast?.week, milestoneToast?.title, milestoneToast?.desc]);

  // Sincronización fiel de la semana actual con el calendario oficial
  const currentWeek = useMemo(() => {
    return Math.min(42, Math.max(1, rawCurrentWeek));
  }, [rawCurrentWeek]);

  const weekData = useMemo(() => getSemanaCalendario(currentWeek) || SEASON_CALENDAR_42_WEEKS[0], [currentWeek]);
  const clFinished = championsFinished || isCupTournamentFinished(comps?.['C1']);
  const uelFinished = isCupTournamentFinished(comps?.['C3']);
  const isChampionsDate = isCupDateActiveForWeek({ compId: 'C1', currentWeek, comp: comps?.['C1'], allComps: comps });
  const nextClWeek = getNextChampionsWeek(currentWeek);
  const isEuropaDate = isCupDateActiveForWeek({ compId: 'C3', currentWeek, comp: comps?.['C3'], allComps: comps });
  const nextUelWeek = getNextEuropaLeagueWeek(currentWeek);
  const clBadge = getHubCupBadgeMeta({
    compId: 'C1',
    comp: comps?.['C1'],
    isDateActive: isChampionsDate,
    nextWeek: nextClWeek,
    finishedOverride: clFinished
  });
  const uelBadge = getHubCupBadgeMeta({
    compId: 'C3',
    comp: comps?.['C3'],
    isDateActive: isEuropaDate,
    nextWeek: nextUelWeek,
    finishedOverride: uelFinished
  });
  const wcBadge = getHubCupBadgeMeta({
    compId: 'C2',
    comp: comps?.['C2']
  });
  const marketWindow = useMemo(() => getTransferMarketWindow(currentWeek), [currentWeek]);
  const hasWorldCupActive = isWorldCupActive(comps?.['C2']);
  const nextPlayableWeek = useMemo(() => findNextPlayableWeek(currentWeek, {
    careerActive: Boolean(career?.active),
    careerDivisionFinished: Boolean(careerDivisionFinished),
    careerPlaysCl: Boolean(careerPlaysCl),
    careerPlaysUel: Boolean(careerPlaysUel),
    hasWorldCupActive
  }), [currentWeek, career?.active, careerDivisionFinished, careerPlaysCl, careerPlaysUel, hasWorldCupActive]);
  const isCareerSeasonDoneForClub = Boolean(career?.active && careerDivisionFinished && !careerPlaysCl && !careerPlaysUel);
  const isGlobalSeasonOver = isGlobalSeasonComplete({
    currentWeek: rawCurrentWeek,
    comps,
    allLeaguesFinished
  });
  const pending = pendingLeagueIds || [];
  const leagues = [
    { id: 'L1', name: 'LaLiga', flag: '🇪🇸', country: 'España' },
    { id: 'L2', name: 'Serie A', flag: '🇮🇹', country: 'Italia' },
    { id: 'L3', name: 'Premier League', flag: '🇬🇧', country: 'Inglaterra' },
    { id: 'L4', name: 'Bundesliga', flag: '🇩🇪', country: 'Alemania' },
    { id: 'L5', name: 'Eredivisie', flag: '🇳🇱', country: 'Países Bajos' },
    { id: 'L6', name: 'Ligue 1', flag: '🇫🇷', country: 'Francia' },
    { id: 'L7', name: 'Miscelánea', flag: '🇵🇹', country: 'Portugal / Otros' },
    { id: 'L8', name: 'Miscelánea B', flag: '🌍', country: 'Resto de Europa' }
  ];

  const initializedLeagues = leagues.filter(({ id }) => (comps[id]?.teams?.length || 0) > 0);
  const maxLeagueRounds = Math.max(...initializedLeagues.map(({ id }) => leagueTotalRounds(comps[id]) || 0), 38);
  const leaguesMatchdayLabel = initializedLeagues.length === 0
    ? 'Sin inicializar'
    : allLeaguesFinished
      ? 'Temporada finalizada'
      : `Jornada ${Math.min(globalMatchday, maxLeagueRounds)}/${maxLeagueRounds}`;

  const playableFixtures = weekData?.fixtures?.filter(f => f.esPartido) || [];
  const milestones = weekData?.fixtures?.filter(f => !f.esPartido) || [];

  const upcomingSchedule = useMemo(() => {
    return SEASON_CALENDAR_42_WEEKS
      .filter(w => w.weekIndex > currentWeek)
      .slice(0, 12)
      .map(w => {
        const primary = w.fixtures?.find(f => f.esPartido) || w.fixtures?.[0];
        return {
          semana: w.weekIndex,
          mes: w.mes,
          label: primary?.ronda || primary?.title || 'Jornada oficial',
          comp: primary?.competicion || 'LIGA'
        };
      });
  }, [currentWeek]);

  const topLeagueSnapshots = useMemo(() => {
    return [
      { id: 'L1', tag: 'ESP', leagueName: 'LaLiga' },
      { id: 'L3', tag: 'ING', leagueName: 'Premier' },
      { id: 'L2', tag: 'ITA', leagueName: 'Serie A' },
      { id: 'L4', tag: 'ALE', leagueName: 'Bundesliga' },
      { id: 'L5', tag: 'NED', leagueName: 'Eredivisie' },
      { id: 'L6', tag: 'FRA', leagueName: 'Ligue 1' },
      { id: 'L7', tag: 'POR', leagueName: 'Miscelánea' },
      { id: 'L8', tag: 'EUR', leagueName: 'Miscelánea B' }
    ].map(({ id, tag, leagueName }) => {
      const comp = comps?.[id];
      const played = (comp?.matchday || 0) > 0;
      const teams = comp?.teams || [];
      const sorted = teams.length
        ? played
          ? sortStandings(teams)
          : [...teams].sort((a, b) => ((b.att + b.opp + b.def) - (a.att + a.opp + a.def)) || (a.name || '').localeCompare(b.name || ''))
        : [];
      const leader = sorted[0];
      return { id, tag, leagueName, leader, played };
    }).filter(x => x.leader);
  }, [comps]);

  const getFixtureBadge = (fix: any) => {
    if (!fix.esPartido) {
      return (
        <span className='text-[6.5px] sm:text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-500/30 text-amber-300 border border-amber-500/30 whitespace-nowrap'>
          Hito
        </span>
      );
    }
    if (fix.competicion === 'LIGA') {
      if (allLeaguesFinished || (fix.leagueMatchday && globalMatchday > fix.leagueMatchday)) {
        return (
          <span className='text-[6.5px] sm:text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-700/60 text-slate-300 border border-white/10 whitespace-nowrap flex items-center gap-1'>
            <Check size={8} className='text-emerald-400' /> Jugado
          </span>
        );
      }
      if (fix.leagueMatchday === globalMatchday) {
        if (pendingLeagueIds && pendingLeagueIds.length > 0 && pendingLeagueIds.length < leagues.length) {
          return (
            <span className='text-[6.5px] sm:text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-500/30 text-amber-300 border border-amber-500/40 whitespace-nowrap animate-pulse'>
              En Juego ({leagues.length - pendingLeagueIds.length}/{leagues.length})
            </span>
          );
        }
        return (
          <span className='text-[6.5px] sm:text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 whitespace-nowrap'>
            Esta Semana
          </span>
        );
      }
      return (
        <span className='text-[6.5px] sm:text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-400/20 whitespace-nowrap'>
          Próximo
        </span>
      );
    }
    if (fix.competicion === 'CHAMPIONS') {
      const c1 = comps?.['C1'];
      if (isCupTournamentFinished(c1)) {
        return (
          <span className='text-[6.5px] sm:text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-700/60 text-slate-300 border border-white/10 whitespace-nowrap flex items-center gap-1'>
            <Check size={8} className='text-blue-400' /> Jugado
          </span>
        );
      }
      const expMd = getExpectedCupMatchdayForWeek('C1', currentWeek);
      const c1Md = c1?.matchday || 0;
      if (expMd !== null && c1Md >= expMd) {
        return (
          <span className='text-[6.5px] sm:text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-700/60 text-slate-300 border border-white/10 whitespace-nowrap flex items-center gap-1'>
            <Check size={8} className='text-blue-400' /> Jugado
          </span>
        );
      }
      return (
        <span className='text-[6.5px] sm:text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded bg-blue-500/30 text-blue-300 border border-blue-400/30 whitespace-nowrap'>
          Esta Semana
        </span>
      );
    }
    if (fix.competicion === 'EUROPA_LEAGUE') {
      const c3 = comps?.['C3'];
      if (isCupTournamentFinished(c3)) {
        return (
          <span className='text-[6.5px] sm:text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-700/60 text-slate-300 border border-white/10 whitespace-nowrap flex items-center gap-1'>
            <Check size={8} className='text-amber-400' /> Jugado
          </span>
        );
      }
      const expMd = getExpectedCupMatchdayForWeek('C3', currentWeek);
      const c3Md = c3?.matchday || 0;
      if (expMd !== null && c3Md >= expMd) {
        return (
          <span className='text-[6.5px] sm:text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-700/60 text-slate-300 border border-white/10 whitespace-nowrap flex items-center gap-1'>
            <Check size={8} className='text-amber-400' /> Jugado
          </span>
        );
      }
      return (
        <span className='text-[6.5px] sm:text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-500/30 text-amber-300 border border-amber-400/30 whitespace-nowrap'>
          Esta Semana
        </span>
      );
    }
    if (fix.competicion === 'MUNDIAL' || fix.competicion === 'SELECCIONES') {
      const c2 = comps?.['C2'];
      if (isCupTournamentFinished(c2)) {
        return (
          <span className='text-[6.5px] sm:text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-700/60 text-slate-300 border border-white/10 whitespace-nowrap flex items-center gap-1'>
            <Check size={8} className='text-sky-400' /> Jugado
          </span>
        );
      }
      const expMd = getExpectedCupMatchdayForWeek('C2', currentWeek);
      const c2Md = c2?.matchday || 0;
      if (expMd !== null && c2Md >= expMd) {
        return (
          <span className='text-[6.5px] sm:text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-700/60 text-slate-300 border border-white/10 whitespace-nowrap flex items-center gap-1'>
            <Check size={8} className='text-sky-400' /> Jugado
          </span>
        );
      }
      return (
        <span className='text-[6.5px] sm:text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded bg-sky-500/30 text-sky-300 border border-sky-400/30 whitespace-nowrap'>
          Esta Semana
        </span>
      );
    }
    return (
      <span className='text-[6.5px] sm:text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 whitespace-nowrap'>
        Partido
      </span>
    );
  };

  return (
    <div className='h-full min-h-0 flex flex-col px-2 sm:px-3 py-1.5 shortland:py-1 gap-1.5 shortland:gap-1 overflow-hidden'>
      {/* BARRA SUPERIOR COMPACTA CON IDENTIDAD DICE SIMULATION */}
      <header className='shrink-0 fm-panel backdrop-blur-xl rounded-lg px-2 sm:px-2.5 py-1.5 shortland:px-2 shortland:py-1 flex items-center justify-between gap-1.5 sm:gap-2 border-l-2 border-l-emerald-400'>
        <div className='flex items-center gap-1.5 sm:gap-2 min-w-0'>
          {onOpenWelcome && (
            <button
              type='button'
              data-sfx='back'
              onClick={onOpenWelcome}
              title='Atrás (Volver a la pantalla principal)'
              aria-label='Atrás'
              className='p-1.5 shortland:p-1 rounded-md bg-emerald-950/80 hover:bg-emerald-900/90 border border-emerald-400/45 hover:border-emerald-300/75 text-emerald-200 hover:text-white flex items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0'
            >
              <ChevronLeft size={16} strokeWidth={2.5} />
            </button>
          )}
          <img
            src='/icon.svg'
            alt='Logo Dice Simulation'
            className='w-7 h-7 sm:w-8 sm:h-8 shortland:w-6 shortland:h-6 rounded-md shadow-md border border-emerald-400/45 shrink-0 select-none'
          />
          <div className='min-w-0'>
            <div className='flex items-center gap-1.5 flex-wrap'>
              <h1 className='text-[11px] sm:text-sm font-black uppercase italic tracking-tight leading-none whitespace-nowrap'>
                <span className='text-white'>DICE </span>
                <span className='text-emerald-400'>SIMULATION</span>
              </h1>
              <span className='text-[8px] sm:text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-sm bg-amber-500/20 text-amber-300 border border-amber-400/40 tabular-nums'>
                T.{seasonState?.season || 1}
              </span>
              <span className='text-[8.5px] sm:text-[9px] font-bold uppercase tracking-wider text-emerald-200/85 tabular-nums'>
                S.{Math.min(42, currentWeek)}/42
              </span>
              {marketWindow.isOpen && (
                <span className='hidden sm:inline-block text-[8px] font-black uppercase px-1.5 py-0.5 rounded-sm bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'>
                  Mercado
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Botones iconográficos en vertical; en horizontal pasan al rail lateral izquierdo */}
        <div className='flex items-center gap-1 shrink-0 land:hidden'>
          <MusicTriggerButton compact />
          <PWAInstallButton />
          <button
            type='button'
            onClick={onOpenSeasonCalendar}
            title='Calendario Oficial (42 Semanas)'
            aria-label='Calendario'
            className='p-1.5 rounded-md bg-blue-500/20 hover:bg-blue-500/30 border border-blue-400/40 text-blue-200 hover:text-white flex items-center justify-center active:scale-95 transition-all cursor-pointer'
          >
            <Calendar size={13} />
          </button>
          <button
            type='button'
            onClick={() => setView('archive')}
            title='Historial y Palmarés'
            aria-label='Historial'
            className='p-1.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 hover:text-white flex items-center justify-center active:scale-95 transition-all cursor-pointer'
          >
            <History size={13} />
          </button>
          <button
            type='button'
            onClick={() => setView('rules')}
            title='Reglas del Juego'
            aria-label='Reglas'
            className='p-1.5 rounded-md bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 text-indigo-200 hover:text-white flex items-center justify-center active:scale-95 transition-all cursor-pointer'
          >
            <Info size={13} />
          </button>
        </div>

        <div className='hidden land:flex items-center gap-1.5 shrink-0'>
          <MusicTriggerButton compact />
          <PWAInstallButton />
        </div>
      </header>

      {/* COCKPIT FTS: RAIL LATERAL IZQUIERDO (HORIZONTAL) + CONTENIDO PRINCIPAL */}
      <div className='flex-1 min-h-0 flex flex-col land:flex-row gap-1.5 overflow-hidden'>
        {/* RAIL LATERAL DE BOTONES PRINCIPALES EN HORIZONTAL */}
        <aside className='hidden land:flex land:w-[158px] shortland:w-[138px] lg:w-[186px] shrink-0 fm-panel rounded-lg p-1.5 shortland:p-1 flex-col gap-1.5 shortland:gap-1 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar'>
          <button
            onClick={onOpenCareer}
            className='w-full px-2 py-2 shortland:px-1.5 shortland:py-1 bg-gradient-to-r from-[#092418] via-[#0c2d2a] to-cyan-950/80 rounded-md border border-cyan-400/45 border-l-2 border-l-cyan-300 flex items-center justify-between hover:border-cyan-300 active:scale-[0.98] transition-all text-left cursor-pointer shrink-0'
          >
            <div className='flex items-center gap-1.5 min-w-0'>
              <Briefcase size={14} className='text-cyan-300 shrink-0' />
              <div className='min-w-0'>
                <h3 className='text-[10px] shortland:text-[8.5px] font-black uppercase italic text-white leading-tight truncate'>Carrera DT</h3>
                <p className='shortland:hidden text-[8px] text-cyan-200/90 font-bold uppercase truncate'>
                  {career?.active ? `${career.manager} · ${career.reputation}p` : '2ª División'}
                </p>
              </div>
            </div>
            <ArrowRight size={11} className='text-cyan-300 shrink-0 ml-1' />
          </button>

          {!isGlobalSeasonOver ? (
            <div className='space-y-1 shrink-0'>
              {isCareerSeasonDoneForClub ? (
                <>
                  <button
                    data-sfx='action'
                    onClick={onSimulateWeek || onSimulateAll}
                    className='cn-primary-cta w-full py-2 shortland:py-1 px-2 shortland:px-1.5 rounded-md text-[9.5px] shortland:text-[9px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-all flex items-center gap-1.5 cursor-pointer'
                  >
                    <Dices size={13} className='text-[#09110a] stroke-[2.5] shrink-0' />
                    <span className='truncate'>Simular S.{currentWeek}</span>
                  </button>
                  {onSimulateUntilNextMatch && (
                    <button
                      data-sfx='action'
                      onClick={onSimulateUntilNextMatch}
                      className='w-full py-1.5 shortland:py-1 px-2 shortland:px-1.5 bg-orange-950/65 hover:bg-orange-900/75 text-orange-100 rounded-md text-[9px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-all flex items-center gap-1.5 border border-orange-400/40 cursor-pointer'
                    >
                      <FastForward size={12} className='text-orange-300 shrink-0' />
                      <span className='truncate'>Fin Temp.</span>
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button
                    data-sfx='action'
                    onClick={onSimulateWeek || onSimulateAll}
                    className='cn-primary-cta w-full py-2 shortland:py-1 px-2 shortland:px-1.5 rounded-md text-[9.5px] shortland:text-[9px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-all flex items-center gap-1.5 cursor-pointer'
                  >
                    <Dices size={13} className='text-[#09110a] stroke-[2.5] shrink-0' />
                    <span className='truncate'>Simular S.{currentWeek}</span>
                  </button>
                  {onSimulateUntilNextMatch && (
                    <button
                      data-sfx='action'
                      onClick={onSimulateUntilNextMatch}
                      className='w-full py-1.5 shortland:py-1 px-2 shortland:px-1.5 bg-cyan-950/65 hover:bg-cyan-900/75 text-cyan-100 rounded-md text-[9px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-all flex items-center gap-1.5 border border-cyan-400/35 cursor-pointer'
                    >
                      <FastForward size={12} className='text-cyan-300 shrink-0' />
                      <span className='truncate'>
                        {nextPlayableWeek && nextPlayableWeek > currentWeek ? `Ir a S.${nextPlayableWeek}` : 'Próx. Partido'}
                      </span>
                    </button>
                  )}
                </>
              )}
            </div>
          ) : (
            <button
              onClick={() => onNewSeason()}
              className='shrink-0 w-full py-2 shortland:py-1 px-2 shortland:px-1.5 bg-gradient-to-r from-amber-400 to-orange-500 text-[#09110a] rounded-md text-[9.5px] shortland:text-[9px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-colors flex items-center gap-1.5 border border-amber-200/70 cursor-pointer'
            >
              <RotateCcw size={13} className='shrink-0' />
              <span className='truncate'>Nueva Temp. {seasonState?.season ? seasonState.season + 1 : 2}</span>
            </button>
          )}

          {/* GLOBO INFORMATIVO SEMANAL DEBAJO DE SIMULAR SEMANAS (NO DESPLAZA BOTONES) */}
          <AnimatePresence>
            {milestoneToast && (
              <motion.div
                key={`aside-${milestoneToast.week}-${milestoneToast.title}`}
                data-testid='milestone-toast-aside'
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.18 }}
                className={`shrink-0 rounded-md p-1.5 shortland:p-1 border space-y-1 ${
                  milestoneToast.isMarket
                    ? 'bg-gradient-to-br from-cyan-950/90 via-slate-900/95 to-emerald-950/90 border-cyan-400/45'
                    : 'bg-gradient-to-br from-amber-950/90 via-slate-900/95 to-amber-950/90 border-amber-500/40'
                }`}
              >
                <div className='flex items-center justify-between gap-1'>
                  <span
                    className={`text-[7.5px] font-black uppercase px-1 py-0.5 rounded-sm truncate border ${
                      milestoneToast.isMarket
                        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40'
                        : 'bg-amber-500/20 text-amber-300 border-amber-500/35'
                    }`}
                  >
                    {milestoneToast.isMarket ? `Mercado · S.${milestoneToast.week}` : `Hito · S.${milestoneToast.week}`}
                  </span>
                  {onDismissMilestoneToast && (
                    <button
                      type='button'
                      aria-label='Cerrar aviso semanal'
                      onClick={onDismissMilestoneToast}
                      className='p-0.5 rounded-sm bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white transition-colors shrink-0 cursor-pointer'
                    >
                      <X size={11} />
                    </button>
                  )}
                </div>
                <p className='text-[9px] shortland:text-[8.5px] font-black uppercase italic text-white leading-tight line-clamp-2'>
                  {milestoneToast.title}
                </p>
                {milestoneToast.isMarket && career?.active && (onOpenCareerMarket || onOpenCareer) && (
                  <button
                    type='button'
                    onClick={onOpenCareerMarket || onOpenCareer}
                    className='w-full py-1 rounded-sm bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-[8.5px] font-black uppercase italic tracking-wider transition-colors cursor-pointer'
                  >
                    Mercado
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <div className='border-t border-emerald-400/15 pt-1.5 shortland:pt-1 mt-auto grid grid-cols-3 gap-1 shrink-0'>
            <button
              type='button'
              onClick={onOpenSeasonCalendar}
              title='Calendario Oficial (42 Semanas)'
              aria-label='Calendario'
              className='py-2 shortland:py-1.5 rounded-md bg-blue-950/55 hover:bg-blue-900/70 border border-blue-400/30 hover:border-blue-300/55 text-blue-200 hover:text-white flex items-center justify-center active:scale-95 transition-all cursor-pointer'
            >
              <Calendar size={15} />
            </button>
            <button
              type='button'
              onClick={() => setView('archive')}
              title='Historial y Palmarés'
              aria-label='Historial'
              className='py-2 shortland:py-1.5 rounded-md bg-amber-950/50 hover:bg-amber-900/65 border border-amber-400/30 hover:border-amber-300/55 text-amber-200 hover:text-white flex items-center justify-center active:scale-95 transition-all cursor-pointer'
            >
              <History size={15} />
            </button>
            <button
              type='button'
              onClick={() => setView('rules')}
              title='Reglas del Juego'
              aria-label='Reglas'
              className='py-2 shortland:py-1.5 rounded-md bg-indigo-950/50 hover:bg-indigo-900/65 border border-indigo-400/30 hover:border-indigo-300/55 text-indigo-200 hover:text-white flex items-center justify-center active:scale-95 transition-all cursor-pointer'
            >
              <Info size={15} />
            </button>
          </div>
        </aside>

        {/* ÁREA CENTRAL / DERECHA */}
        <div className='flex-1 min-h-0 grid grid-cols-1 land:grid-cols-12 land:grid-rows-[minmax(0,1fr)] gap-1.5 overflow-hidden'>
          {/* EN VERTICAL: MODO CARRERA + CENTRO DE JORNADA; EN HORIZONTAL: CENTRO DE JORNADA (5/12) */}
          <div className='land:col-span-5 land:h-full flex flex-col gap-1.5 min-h-0 overflow-hidden'>
            <button
              onClick={onOpenCareer}
              className='land:hidden shrink-0 w-full px-2.5 py-2 bg-gradient-to-r from-[#092418]/95 via-[#0c2d2a]/90 to-cyan-950/75 backdrop-blur-xl rounded-lg border border-cyan-400/40 border-l-2 border-l-cyan-300 flex items-center justify-between hover:border-cyan-300/75 active:scale-[0.98] transition-all group text-left cursor-pointer'
            >
              <div className='flex items-center gap-2 min-w-0'>
                <div className='w-7 h-7 rounded-md bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shrink-0'>
                  <Briefcase size={14} />
                </div>
                <div className='min-w-0'>
                  <h3 className='text-[11px] font-black uppercase italic text-white tracking-wide truncate'>Carrera DT</h3>
                  <p className='text-[9px] text-cyan-100/85 font-bold uppercase tracking-wider truncate'>
                    {career?.active
                      ? `${career.manager} · ${career.reputation} pts`
                      : '2ª Div · Nuevo DT'}
                  </p>
                </div>
              </div>
              <div className='w-6 h-6 rounded-md bg-cyan-400/15 border border-cyan-400/35 flex items-center justify-center text-cyan-300 shrink-0 ml-1.5'>
                <ArrowRight size={12} />
              </div>
            </button>

            <section className='flex-1 min-h-0 fm-panel backdrop-blur-xl rounded-lg p-2 flex flex-col gap-1.5 overflow-hidden'>
              <div className='shrink-0 flex items-center justify-between gap-2 min-w-0'>
                <div className='min-w-0 flex-1'>
                  <p className='text-[8.5px] font-black uppercase tracking-widest text-emerald-300'>
                    Semana {Math.min(42, currentWeek)} · {weekData?.mes || 'Agosto'}
                  </p>
                  <h2 className='text-xs sm:text-sm font-black uppercase italic text-white tracking-tight truncate'>
                    {isGlobalSeasonOver
                      ? 'Temporada 42/42'
                      : isCareerSeasonDoneForClub
                        ? 'Fin de Club'
                        : playableFixtures.length === 0
                          ? `${weekData?.fixtures?.[0]?.ronda || 'Descanso'}`
                          : `${playableFixtures.map(f => f.ronda).join(' · ')}`}
                  </h2>
                </div>
              </div>

              {/* BOTONES DE ACCIÓN PARA VERTICAL (en horizontal viven en el rail izquierdo) */}
              {!isGlobalSeasonOver ? (
                <div className='land:hidden shrink-0 space-y-1'>
                  {isCareerSeasonDoneForClub ? (
                    <div className='grid grid-cols-1 gap-1'>
                      <button
                        data-sfx='action'
                        onClick={onSimulateWeek || onSimulateAll}
                        className='cn-primary-cta w-full py-2 px-3 rounded-md text-[10px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                      >
                        <Dices size={14} className='text-[#09110a] stroke-[2.5] shrink-0' />
                        <span className='truncate'>Simular Semana {currentWeek}</span>
                      </button>
                      {onSimulateUntilNextMatch && (
                        <button
                          data-sfx='action'
                          onClick={onSimulateUntilNextMatch}
                          className='w-full py-1.5 px-2.5 bg-orange-950/65 hover:bg-orange-900/75 text-orange-100 hover:text-white rounded-md text-[9.5px] font-bold uppercase tracking-wider active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 border border-orange-400/35 cursor-pointer'
                        >
                          <FastForward size={12} className='text-orange-300 shrink-0' />
                          <span className='truncate'>Completar Temporada</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className='grid grid-cols-1 gap-1'>
                      <button
                        data-sfx='action'
                        onClick={onSimulateWeek || onSimulateAll}
                        className='cn-primary-cta w-full py-2 px-3 rounded-md text-[10px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                      >
                        <Dices size={14} className='text-[#09110a] stroke-[2.5] shrink-0' />
                        <span className='truncate'>Simular Semana {currentWeek}</span>
                      </button>

                      {onSimulateUntilNextMatch && (
                        <button
                          data-sfx='action'
                          onClick={onSimulateUntilNextMatch}
                          className='w-full py-1.5 px-2.5 bg-cyan-950/65 hover:bg-cyan-900/75 text-cyan-100 hover:text-white rounded-md text-[9.5px] font-bold uppercase tracking-wider active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 border border-cyan-400/35 cursor-pointer'
                        >
                          <FastForward size={12} className='text-cyan-300 shrink-0' />
                          <span className='truncate'>
                            {nextPlayableWeek && nextPlayableWeek > currentWeek
                              ? `Ir a Sem. ${nextPlayableWeek}`
                              : 'Próximo Partido'}
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => onNewSeason()}
                  className='land:hidden shrink-0 w-full py-2 px-3 bg-gradient-to-r from-amber-400 to-orange-500 text-[#09110a] rounded-md text-[10px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-colors flex items-center justify-center gap-1.5 border border-amber-200/70 shadow-lg cursor-pointer'
                >
                  <RotateCcw size={14} className='text-[#09110a] stroke-[2.5] shrink-0' />
                  <span className='truncate'>Iniciar Temporada {seasonState?.season ? seasonState.season + 1 : 2}</span>
                </button>
              )}

              {/* GLOBO INFORMATIVO SEMANAL EN VERTICAL: DEBAJO DEL CUADRO DE SIMULAR SEMANAS */}
              <AnimatePresence>
                {milestoneToast && (
                  <motion.div
                    key={`portrait-${milestoneToast.week}-${milestoneToast.title}`}
                    data-testid='milestone-toast-portrait'
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.18 }}
                    className={`land:hidden shrink-0 rounded-md px-2.5 py-1.5 border flex items-center justify-between gap-2 ${
                      milestoneToast.isMarket
                        ? 'bg-gradient-to-r from-cyan-950/90 via-slate-900/95 to-emerald-950/90 border-cyan-400/45'
                        : 'bg-gradient-to-r from-amber-950/90 via-slate-900/95 to-amber-950/90 border-amber-500/40'
                    }`}
                  >
                    <div className='flex items-center gap-2 min-w-0'>
                      <span
                        className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded-sm shrink-0 border ${
                          milestoneToast.isMarket
                            ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40'
                            : 'bg-amber-500/20 text-amber-300 border-amber-500/35'
                        }`}
                      >
                        {milestoneToast.isMarket ? `Mercado · S.${milestoneToast.week}` : `Hito S.${milestoneToast.week}`}
                      </span>
                      <p className='text-[10px] font-black uppercase italic text-white truncate'>
                        {milestoneToast.title}
                      </p>
                    </div>
                    <div className='flex items-center gap-1.5 shrink-0'>
                      {milestoneToast.isMarket && career?.active && (onOpenCareerMarket || onOpenCareer) && (
                        <button
                          type='button'
                          onClick={onOpenCareerMarket || onOpenCareer}
                          className='px-2 py-0.5 rounded-sm bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-[8.5px] font-black uppercase italic tracking-wider transition-colors cursor-pointer'
                        >
                          Mercado
                        </button>
                      )}
                      {onDismissMilestoneToast && (
                        <button
                          type='button'
                          aria-label='Cerrar aviso semanal'
                          onClick={onDismissMilestoneToast}
                          className='p-1 rounded-sm bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white transition-colors shrink-0 cursor-pointer'
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* AGENDA ACTUAL + PRÓXIMAS FECHAS (SIN ESPACIO MUERTO) */}
              <div className='flex-1 min-h-0 fm-subpanel rounded-md p-1.5 flex flex-col gap-1.5 overflow-hidden'>
                <div className='shrink-0 flex items-center justify-between gap-2 text-[8.5px] font-black uppercase tracking-wider text-slate-400 px-0.5'>
                  <span className='truncate'>Agenda · S.{Math.min(42, currentWeek)}</span>
                  <span className='text-[8px] font-bold text-emerald-300/85 tabular-nums shrink-0'>
                    {42 - Math.min(42, currentWeek)} sem. rest.
                  </span>
                </div>
                <div className='flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar pr-0.5 space-y-1'>
                  {weekData?.fixtures?.map((fix, idx) => (
                    <div 
                      key={fix.id || idx}
                      className={`px-2 py-1 rounded-sm border flex flex-col gap-0.5 ${
                        fix.competicion === 'CHAMPIONS'
                          ? 'bg-blue-950/50 border-blue-400/35 text-blue-100'
                          : fix.competicion === 'EUROPA_LEAGUE'
                          ? 'bg-amber-950/50 border-amber-400/35 text-amber-100'
                          : (fix.competicion === 'MUNDIAL' || (fix.competicion as string) === 'SELECCIONES')
                          ? 'bg-cyan-950/50 border-cyan-400/35 text-cyan-100'
                          : 'bg-emerald-950/55 border-emerald-400/30 text-emerald-100'
                      }`}
                    >
                      <div className='flex items-center justify-between gap-1.5 min-w-0'>
                        <div className='flex items-center gap-1.5 min-w-0 flex-1'>
                          <span className='font-black uppercase tracking-wider text-[8px] px-1 py-0.2 rounded-sm bg-black/50 border border-white/10 shrink-0'>
                            {fix.competicion === 'CHAMPIONS'
                              ? 'UCL'
                              : fix.competicion === 'EUROPA_LEAGUE'
                              ? 'UEL'
                              : (fix.competicion === 'MUNDIAL' || (fix.competicion as string) === 'SELECCIONES')
                              ? 'FIFA'
                              : 'Liga'}
                          </span>
                          <span className='font-black uppercase tracking-tight text-[9.5px] text-white truncate'>
                            {fix.ronda || fix.title}
                          </span>
                        </div>
                        <div className='flex items-center gap-1 shrink-0'>
                          {getFixtureBadge(fix)}
                        </div>
                      </div>
                    </div>
                  ))}

                  {upcomingSchedule.length > 0 && (
                    <div className='pt-1.5 mt-1 border-t border-white/10 space-y-1'>
                      <p className='text-[8px] font-black uppercase tracking-widest text-slate-400 px-0.5'>
                        Próximas Fechas
                      </p>
                      {upcomingSchedule.map((item) => (
                        <div
                          key={item.semana}
                          className='px-2 py-1 rounded-sm bg-black/35 border border-emerald-400/10 flex items-center justify-between gap-1.5 text-[8.5px]'
                        >
                          <div className='flex items-center gap-1.5 min-w-0'>
                            <span className='font-black text-amber-300 tabular-nums shrink-0'>S.{item.semana}</span>
                            <span className='font-bold text-slate-200 truncate uppercase'>{item.label}</span>
                          </div>
                          <span className='text-[7.5px] font-bold uppercase text-slate-400 shrink-0'>{item.mes}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* BARRA DE PROGRESO DE LAS 8 LIGAS */}
              <div className='shrink-0 flex items-center gap-1 pt-0.5'>
                {leagues.map(({ id, name }) => {
                  const isPending = pending.includes(id);
                  const comp = comps[id];
                  const finished = comp ? leagueSeasonOver(comp) : false;
                  return (
                    <div
                      key={id}
                      title={`${name}: ${finished ? 'Finalizada' : isPending ? 'Pendiente' : 'Al día'}`}
                      className={`flex-1 h-1.5 rounded-sm transition-all ${
                        finished
                          ? 'bg-blue-400'
                          : isPending
                          ? 'bg-amber-500/85'
                          : 'bg-emerald-400'
                      }`}
                    />
                  );
                })}
              </div>
            </section>
          </div>

          {/* COLUMNA DERECHA: COPAS INTERNACIONALES + PANORAMA EUROPEO + RIEL DE 8 LIGAS */}
          <div className='land:col-span-7 land:h-full flex flex-col gap-1.5 min-h-0 overflow-hidden'>
            <div className='shrink-0 fm-panel backdrop-blur-xl rounded-lg p-1.5 grid grid-cols-3 gap-1.5'>
              <button
                onClick={() => { 
                  setActiveCompId('C1'); setCompView('main'); setView('competition'); 
                }}
                className='p-1.5 rounded-md border transition-all flex items-center gap-1.5 text-left group bg-gradient-to-r from-blue-950/75 to-[#06180d]/90 border-blue-400/40 hover:border-blue-300/75 active:scale-[0.98] cursor-pointer min-w-0'
                title='Champions League'
              >
                <div className='w-6 h-6 sm:w-7 sm:h-7 rounded-sm bg-white border border-slate-200/90 flex items-center justify-center shadow-sm p-0.5 shrink-0'>
                  <CompetitionLogo compId="C1" size={18} showBackground={false} />
                </div>
                <div className='min-w-0 flex-1'>
                  <h4 className='text-[9.5px] sm:text-[10px] font-black uppercase italic text-white truncate'>
                    Champions
                  </h4>
                  <span className={`text-[8px] font-black uppercase px-1 py-0.2 rounded-sm border truncate inline-block max-w-full mt-0.5 ${
                    clBadge.isFinished
                      ? 'bg-slate-700/60 text-slate-200 border-white/15'
                      : career?.active && careerPlaysCl
                        ? 'bg-blue-500/30 text-blue-200 border-blue-300/50'
                        : isChampionsDate
                          ? 'bg-blue-500/25 text-blue-300 border-blue-400/30'
                          : 'bg-blue-950/60 text-blue-300/85 border-blue-500/30'
                  }`}>
                    {clBadge.label}
                  </span>
                </div>
              </button>

              <button
                onClick={() => { 
                  setActiveCompId('C3'); setCompView('main'); setView('competition'); 
                }}
                className='p-1.5 rounded-md border transition-all flex items-center gap-1.5 text-left group bg-gradient-to-r from-orange-950/70 to-[#06180d]/90 border-amber-400/40 hover:border-amber-300/75 active:scale-[0.98] cursor-pointer min-w-0'
                title='Europa League'
              >
                <div className='w-6 h-6 sm:w-7 sm:h-7 rounded-sm bg-white border border-slate-200/90 flex items-center justify-center shadow-sm p-0.5 shrink-0'>
                  <CompetitionLogo compId="C3" size={18} showBackground={false} />
                </div>
                <div className='min-w-0 flex-1'>
                  <h4 className='text-[9.5px] sm:text-[10px] font-black uppercase italic text-white truncate'>
                    Europa
                  </h4>
                  <span className={`text-[8px] font-black uppercase px-1 py-0.2 rounded-sm border truncate inline-block max-w-full mt-0.5 ${
                    uelBadge.isFinished
                      ? 'bg-slate-700/60 text-slate-200 border-white/15'
                      : career?.active && careerPlaysUel
                        ? 'bg-amber-500/30 text-amber-200 border-amber-300/50'
                        : isEuropaDate
                          ? 'bg-amber-500/25 text-amber-300 border-amber-400/30'
                          : 'bg-amber-950/60 text-amber-300/85 border-amber-500/30'
                  }`}>
                    {uelBadge.label}
                  </span>
                </div>
              </button>

              <button
                onClick={() => { setActiveCompId('C2'); setCompView('main'); setView('competition'); }}
                className='p-1.5 bg-gradient-to-r from-cyan-950/70 to-[#06180d]/90 rounded-md border border-cyan-400/40 hover:border-cyan-300/75 active:scale-[0.98] transition-all flex items-center gap-1.5 text-left group cursor-pointer min-w-0'
                title='Copa Mundial'
              >
                <div className='w-6 h-6 sm:w-7 sm:h-7 rounded-sm bg-white border border-slate-200/90 flex items-center justify-center shadow-sm p-0.5 shrink-0'>
                  <CompetitionLogo compId="C2" size={18} showBackground={false} />
                </div>
                <div className='min-w-0 flex-1'>
                  <h4 className='text-[9.5px] sm:text-[10px] font-black uppercase italic text-white truncate'>
                    Mundial
                  </h4>
                  <span className={`text-[8px] font-black uppercase px-1 py-0.2 rounded-sm border truncate inline-block max-w-full mt-0.5 ${
                    wcBadge.isFinished
                      ? 'bg-slate-700/60 text-slate-200 border-white/15'
                      : 'bg-cyan-500/25 text-cyan-300 border-cyan-400/30'
                  }`}>
                    {wcBadge.label}
                  </span>
                </div>
              </button>
            </div>

            {/* PANORAMA EN VIVO: LÍDERES / CABEZA DE LAS 8 LIGAS */}
            {topLeagueSnapshots.length > 0 && (
              <section className='shrink-0 land:flex-1 land:min-h-0 fm-panel backdrop-blur-xl rounded-lg p-1.5 land:p-2.5 flex flex-col gap-1 land:gap-2 overflow-hidden'>
                <div className='shrink-0 flex items-center justify-between gap-2 px-0.5'>
                  <span className='text-[9px] font-black uppercase tracking-widest text-emerald-300'>
                    {topLeagueSnapshots.some(s => s.played) ? 'Líderes en Vivo' : 'Cabeza de Ligas'}
                  </span>
                  <span className='text-[8.5px] font-bold uppercase text-slate-400 tabular-nums'>
                    8 Ligas
                  </span>
                </div>
                <div className='land:flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar grid grid-cols-2 land:grid-rows-4 gap-1 land:gap-2'>
                  {topLeagueSnapshots.map(({ id, tag, leagueName, leader, played }) => (
                    <button
                      key={id}
                      type='button'
                      onClick={() => { setActiveCompId(id); setCompView('main'); setView('competition'); }}
                      className='px-1.5 py-1 land:px-3 land:py-2 rounded-md bg-[#04130a]/70 hover:bg-[#0d2b19]/85 border border-emerald-400/15 hover:border-amber-400/45 flex flex-col justify-center gap-0.5 land:gap-1.5 text-left transition-all cursor-pointer min-w-0'
                    >
                      <div className='hidden land:flex items-center justify-between gap-1.5 w-full'>
                        <span className='text-[8px] font-black uppercase tracking-wider text-cyan-300/90 truncate'>
                          {tag} · {leagueName}
                        </span>
                        <span className='text-[7.5px] font-bold uppercase text-emerald-300/80 shrink-0'>
                          {played ? 'Líder' : 'Favorito'}
                        </span>
                      </div>
                      <div className='flex items-center justify-between gap-1.5 w-full min-w-0'>
                        <div className='flex items-center gap-1.5 min-w-0 flex-1'>
                          <span className='land:hidden text-[7px] font-black uppercase text-cyan-300/90 w-5 shrink-0'>{tag}</span>
                          <Shield color1={leader.color1} color2={leader.color2} initial={leader.name} size='xs' isFlag={leader.isFlag} />
                          <span className='text-[9px] land:text-[10.5px] font-black uppercase italic text-white truncate'>{leader.name}</span>
                        </div>
                        <span className='text-[8.5px] land:text-[10px] font-black text-amber-300 tabular-nums shrink-0'>
                          {played ? `${leader.pts}p` : `${leader.att}/${leader.opp}/${leader.def}`}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* RIEL DE LIGAS NACIONALES (2x4 EN MÓVIL VERTICAL PARA MAYOR COMODIDAD TÁCTIL, 1x8 COMPACTO EN HORIZONTAL) */}
            <section className='shrink-0 flex flex-col gap-1'>
              <div className='shrink-0 flex items-center justify-between gap-2 px-1'>
                <div className='flex items-center gap-1.5 min-w-0'>
                  <ShieldIcon size={12} className='text-emerald-300 shrink-0' />
                  <h3 className='text-[10px] font-black uppercase italic text-white tracking-wide truncate'>
                    Ligas
                  </h3>
                </div>
                <div className='flex items-center gap-1.5 shrink-0' data-testid='hub-leagues-matchday'>
                  <span className={`text-[9.5px] sm:text-[10px] font-black uppercase italic tracking-wider tabular-nums ${
                    initializedLeagues.length === 0
                      ? 'text-slate-400'
                      : allLeaguesFinished
                        ? 'text-amber-300'
                        : pending.length > 0 && pending.length < leagues.length
                          ? 'text-orange-300'
                          : 'text-emerald-300'
                  }`}>
                    {leaguesMatchdayLabel}
                  </span>
                  {!allLeaguesFinished && pending.length > 0 && pending.length < leagues.length && (
                    <span className='text-[8.5px] font-bold text-amber-300/90 tabular-nums'>
                      ({leagues.length - pending.length}/{leagues.length})
                    </span>
                  )}
                </div>
              </div>

              <div
                data-testid='hub-leagues-logo-grid'
                className='bg-gradient-to-b from-white via-slate-50 to-slate-200/95 rounded-xl px-2 py-1 shortland:py-1 shadow-[0_8px_22px_rgba(0,0,0,0.45)] border border-white/60 grid grid-cols-4 sm:grid-cols-8 items-center gap-1'
              >
                {leagues.map(({ id, name }) => {
                  const comp = comps[id];
                  if (!comp) return null;
                  const isConf = comp.teams && comp.teams.length > 0;
                  const isPending = pending.includes(id);
                  const finished = leagueSeasonOver(comp);
                  const compTitle = `${comp.name || name} · ${isConf ? leagueProgressLabel(comp, globalMatchday) : 'No Inicializada'}`;

                  return (
                    <button
                      key={id}
                      type='button'
                      onClick={() => { setActiveCompId(id); setCompView('main'); setView('competition'); }}
                      title={compTitle}
                      aria-label={compTitle}
                      className='group relative min-h-[38px] sm:min-h-[48px] shortland:min-h-[38px] flex flex-col items-center justify-center gap-0.5 rounded-lg hover:bg-sky-500/10 active:scale-90 transition-all cursor-pointer'
                    >
                      <CompetitionLogo compId={id} size={28} showBackground={false} className='sm:scale-110 shortland:scale-100 group-hover:scale-120 transition-transform' />
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          finished
                            ? 'bg-sky-500'
                            : isPending
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
