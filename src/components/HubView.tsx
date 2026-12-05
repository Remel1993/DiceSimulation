// Hub / Home View for tournament selection and season management
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Trophy, Settings, Calendar, History, Swords, Globe, Play, RotateCcw,
  Sparkles, FastForward, Check, Flame, ChevronLeft, Info, X, Dices, 
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield } from '@/components/ui/GameUI';
import { FmManagerIcon } from '@/components/ui/FmIcons';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { PWAInstallButton } from '@/components/PWAControls';
import { MusicTriggerButton } from '@/components/MusicPlayer';
import { 
  isChampionsMatchWeek, isEuropaLeagueMatchWeek, 
  getSemanaCalendario, getTotalCalendarWeeks,
  getCalendarForSeason, isChampionsWeek, getNextChampionsWeek, 
  isEuropaLeagueWeek, getNextEuropaLeagueWeek,
  isWorldCupMatchWeek, getNextWorldCupWeek,
  isWorldCupSeason, getNextWorldCupSeason,
  getWeekForLeagueMatchday, getExpectedCupMatchdayForWeek,
  getTransferMarketWindow, findNextPlayableWeek
} from '@/lib/seasonCalendar';
import {
  getHubCupBadgeMeta,
  isCupDateActiveForWeek,
  isCupTournamentFinished,
  isDetachedFromCurrentClub,
  isGlobalSeasonComplete,
  isWorldCupActive
} from '@/lib/seasonSync';
import { getNationalCupsOverview } from '@/lib/nationalCupsOverview';
import { divTotalRounds, leagueTotalRounds, leagueSeasonOver, leagueProgressLabel, sortStandings } from '@/lib/leagueEngine';
import {
  extractWeeklyKeyEvents,
  matchesWeeklyKeyEventFilter,
  type WeeklyKeyEventFilter
} from '@/lib/weeklyKeyEvents';

export const HubView = ({ 
  setView, 
  setActiveCompId, 
  setCompView, 
  comps, 
  seasonState, 
  pendingLeagueIds, 
  allLeaguesFinished, 
  championsFinished, 
  onSimulateWeek,
  onSimulateUntilNextMatch,
  onNewSeason, 
  career, 
  onOpenCareer,
  onOpenCareerMarket,
  onOpenSeasonCalendar,
  onOpenNationalCups,
  milestoneToast,
  onDismissMilestoneToast,
  careerDivisionFinished = false,
  careerPlaysCl = false,
  careerPlaysUel = false,
  careerPlaysNc = false,
  careerPlaysWc = false,
  careerNcId = null,
  weeklyQueue = null,
  onOpenWelcome
}: any) => {
  const globalMatchday = seasonState?.globalMatchday || 1;
  const rawCurrentWeek = seasonState?.currentWeek || 1;
  const [panoramaTab, setPanoramaTab] = useState<'leaders' | 'events'>('leaders');
  const [eventsFilter, setEventsFilter] = useState<WeeklyKeyEventFilter>('ALL');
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
  const seasonNumber = seasonState?.season || 1;
  const isWcSeason = isWorldCupSeason(seasonNumber);
  const nextWcEditionSeason = getNextWorldCupSeason(seasonNumber);
  const currentWeek = useMemo(() => {
    return Math.min(42, Math.max(1, rawCurrentWeek));
  }, [rawCurrentWeek]);

  const weekData = useMemo(
    () => getSemanaCalendario(currentWeek, seasonNumber) || getCalendarForSeason(seasonNumber)[0],
    [currentWeek, seasonNumber]
  );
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
  const isWorldCupDate = isWcSeason
    ? isCupDateActiveForWeek({ compId: 'C2', currentWeek, comp: comps?.['C2'], allComps: comps, seasonNumber })
    : false;
  const nextWcWeek = isWcSeason ? getNextWorldCupWeek(currentWeek) : null;
  const wcBadge = getHubCupBadgeMeta({
    compId: 'C2',
    comp: comps?.['C2'],
    isDateActive: isWorldCupDate,
    nextWeek: nextWcWeek,
    seasonNumber
  });
  const ncOverview = useMemo(
    () =>
      getNationalCupsOverview({
        comps,
        currentWeek,
        careerActive: Boolean(career?.active && !isDetachedFromCurrentClub(career)),
        careerNcId
      }),
    [comps, currentWeek, career?.active, career?.fired, career?.pendingNextSeasonContract?.wasFiredBeforeSigning, careerNcId]
  );
  const marketWindow = useMemo(() => getTransferMarketWindow(currentWeek), [currentWeek]);
  const hasWorldCupActive = isWcSeason && isWorldCupActive(comps?.['C2']);
  const nextPlayableWeek = useMemo(() => findNextPlayableWeek(currentWeek, {
    careerActive: Boolean(career?.active),
    careerDivisionFinished: Boolean(careerDivisionFinished),
    careerPlaysCl: Boolean(careerPlaysCl),
    careerPlaysUel: Boolean(careerPlaysUel),
    careerPlaysNc: Boolean(careerPlaysNc),
    careerNcId,
    careerPlaysWc: Boolean(careerPlaysWc),
    hasWorldCupActive,
    seasonNumber
  }), [currentWeek, career?.active, careerDivisionFinished, careerPlaysCl, careerPlaysUel, careerPlaysNc, careerNcId, careerPlaysWc, hasWorldCupActive, seasonNumber]);
  const isCareerSeasonDoneForClub = Boolean(career?.active && careerDivisionFinished && !careerPlaysCl && !careerPlaysUel && !careerPlaysNc && !careerPlaysWc);
  const isGlobalSeasonOver = isGlobalSeasonComplete({
    currentWeek: rawCurrentWeek,
    comps,
    allLeaguesFinished
  });
  const pending = pendingLeagueIds || [];
  const leagues = [
    { id: 'L1', code: 'ESP', name: 'LaLiga', flag: '🇪🇸', country: 'España' },
    { id: 'L2', code: 'ITA', name: 'Serie A', flag: '🇮🇹', country: 'Italia' },
    { id: 'L3', code: 'ING', name: 'Premier League', flag: '🇬🇧', country: 'Inglaterra' },
    { id: 'L4', code: 'ALE', name: 'Bundesliga', flag: '🇩🇪', country: 'Alemania' },
    { id: 'L5', code: 'NED', name: 'Eredivisie', flag: '🇳🇱', country: 'Países Bajos' },
    { id: 'L6', code: 'FRA', name: 'Ligue 1', flag: '🇫🇷', country: 'Francia' },
    { id: 'L7', code: 'L7', name: 'Miscelánea', flag: '🇵🇹', country: 'Portugal / Otros' },
    { id: 'L8', code: 'L8', name: 'Miscelánea B', flag: '🌍', country: 'Resto de Europa' }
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
    return getCalendarForSeason(seasonNumber)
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
  }, [currentWeek, seasonNumber]);

  const topLeagueSnapshots = useMemo(() => {
    return [
      { id: 'L1', tag: 'ESP', leagueName: 'LaLiga' },
      { id: 'L3', tag: 'ING', leagueName: 'Premier' },
      { id: 'L2', tag: 'ITA', leagueName: 'Serie A' },
      { id: 'L4', tag: 'ALE', leagueName: 'Bundesliga' },
      { id: 'L5', tag: 'NED', leagueName: 'Eredivisie' },
      { id: 'L6', tag: 'FRA', leagueName: 'Ligue 1' },
      { id: 'L7', tag: 'EUR', leagueName: 'Miscelánea' },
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

  const weeklyKeyEvents = useMemo(
    () => extractWeeklyKeyEvents(comps, { maxPerLeague: 2, limit: 24 }),
    [comps]
  );

  const filteredWeeklyKeyEvents = useMemo(
    () => weeklyKeyEvents.filter(ev => matchesWeeklyKeyEventFilter(ev.category, eventsFilter)),
    [weeklyKeyEvents, eventsFilter]
  );

  const getFixtureBadge = (fix: any) => {
    if (!fix.esPartido) {
      return (
        <span className='text-[9px] sm:text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-500/30 text-amber-200 border border-amber-500/35 whitespace-nowrap'>
          Hito
        </span>
      );
    }
    if (fix.competicion === 'LIGA') {
      if (allLeaguesFinished || (fix.leagueMatchday && globalMatchday > fix.leagueMatchday)) {
        return (
          <span className='text-[9px] sm:text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-700/75 text-slate-200 border border-white/15 whitespace-nowrap flex items-center gap-1'>
            <Check size={9} className='text-emerald-400' /> Jugado
          </span>
        );
      }
      if (fix.leagueMatchday === globalMatchday) {
        if (pendingLeagueIds && pendingLeagueIds.length > 0 && pendingLeagueIds.length < leagues.length) {
          return (
          <span className='text-[9px] sm:text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-500/30 text-amber-200 border border-amber-400/45 whitespace-nowrap tabular-nums'>
            En Juego ({leagues.length - pendingLeagueIds.length}/{leagues.length})
          </span>
          );
        }
        return (
          <span className='text-[9px] sm:text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-500/30 text-emerald-200 border border-emerald-500/35 whitespace-nowrap'>
            Esta Semana
          </span>
        );
      }
      return (
        <span className='text-[9px] sm:text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-blue-500/25 text-blue-200 border border-blue-400/25 whitespace-nowrap'>
          Próximo
        </span>
      );
    }
    if (fix.competicion === 'CHAMPIONS') {
      const c1 = comps?.['C1'];
      if (isCupTournamentFinished(c1)) {
        return (
          <span className='text-[9px] sm:text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-700/75 text-slate-200 border border-white/15 whitespace-nowrap flex items-center gap-1'>
            <Check size={9} className='text-blue-400' /> Jugado
          </span>
        );
      }
      const expMd = getExpectedCupMatchdayForWeek('C1', currentWeek);
      const c1Md = c1?.matchday || 0;
      if (expMd !== null && c1Md >= expMd) {
        return (
          <span className='text-[9px] sm:text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-700/75 text-slate-200 border border-white/15 whitespace-nowrap flex items-center gap-1'>
            <Check size={9} className='text-blue-400' /> Jugado
          </span>
        );
      }
      return (
        <span className='text-[9px] sm:text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-blue-500/30 text-blue-200 border border-blue-400/35 whitespace-nowrap'>
          Esta Semana
        </span>
      );
    }
    if (fix.competicion === 'EUROPA_LEAGUE') {
      const c3 = comps?.['C3'];
      if (isCupTournamentFinished(c3)) {
        return (
          <span className='text-[9px] sm:text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-700/75 text-slate-200 border border-white/15 whitespace-nowrap flex items-center gap-1'>
            <Check size={9} className='text-amber-400' /> Jugado
          </span>
        );
      }
      const expMd = getExpectedCupMatchdayForWeek('C3', currentWeek);
      const c3Md = c3?.matchday || 0;
      if (expMd !== null && c3Md >= expMd) {
        return (
          <span className='text-[9px] sm:text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-700/75 text-slate-200 border border-white/15 whitespace-nowrap flex items-center gap-1'>
            <Check size={9} className='text-amber-400' /> Jugado
          </span>
        );
      }
      return (
        <span className='text-[9px] sm:text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-500/30 text-amber-200 border border-amber-400/35 whitespace-nowrap'>
          Esta Semana
        </span>
      );
    }
    if (fix.competicion === 'COPA_NACIONAL') {
      const expMd = getExpectedCupMatchdayForWeek('NC1', currentWeek);
      if (ncOverview.finishedCount === ncOverview.items.length) {
        return (
          <span className='text-[9px] sm:text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-700/75 text-slate-200 border border-white/15 whitespace-nowrap flex items-center gap-1'>
            <Check size={9} className='text-teal-400' /> Jugado
          </span>
        );
      }
      if (expMd !== null) {
        const doneCount = ncOverview.items.filter(
          (item) => item.isFinished || (item.comp?.matchday || 0) >= expMd
        ).length;
        if (doneCount === ncOverview.items.length) {
          return (
            <span className='text-[9px] sm:text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-700/75 text-slate-200 border border-white/15 whitespace-nowrap flex items-center gap-1'>
              <Check size={9} className='text-teal-400' /> Jugado
            </span>
          );
        }
        if (doneCount > 0) {
          return (
            <span className='text-[9px] sm:text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-teal-500/25 text-teal-100 border border-teal-400/45 whitespace-nowrap tabular-nums'>
              En Juego ({doneCount}/{ncOverview.items.length})
            </span>
          );
        }
      }
      return (
        <span className='text-[9px] sm:text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-200 border border-rose-400/35 whitespace-nowrap'>
          Esta Semana
        </span>
      );
    }
    if (fix.competicion === 'MUNDIAL' || fix.competicion === 'SELECCIONES') {
      const c2 = comps?.['C2'];
      if (isCupTournamentFinished(c2)) {
        return (
          <span className='text-[9px] sm:text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-700/75 text-slate-200 border border-white/15 whitespace-nowrap flex items-center gap-1'>
            <Check size={9} className='text-sky-400' /> Jugado
          </span>
        );
      }
      const expMd = getExpectedCupMatchdayForWeek('C2', currentWeek);
      const c2Md = c2?.matchday || 0;
      if (expMd !== null && c2Md >= expMd) {
        return (
          <span className='text-[9px] sm:text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-700/75 text-slate-200 border border-white/15 whitespace-nowrap flex items-center gap-1'>
            <Check size={9} className='text-sky-400' /> Jugado
          </span>
        );
      }
      return (
        <span className='text-[9px] sm:text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-sky-500/30 text-sky-200 border border-sky-400/35 whitespace-nowrap'>
          Esta Semana
        </span>
      );
    }
    return (
      <span className='text-[9px] sm:text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-500/30 text-emerald-200 border border-emerald-500/35 whitespace-nowrap'>
        Partido
      </span>
    );
  };

  const renderWeeklyActionsAndNotice = (variant: 'aside' | 'portrait') => {
    const isAside = variant === 'aside';
    const hasMultiStepWeek = Boolean(weeklyQueue && weeklyQueue.totalPendingCount > 1 && weeklyQueue.nextShortLabel);
    const simButtonLabel = hasMultiStepWeek
      ? (isAside
          ? `Sim. ${weeklyQueue.nextShortLabel} · S.${currentWeek}`
          : `Simular ${weeklyQueue.nextLabel} · S.${currentWeek} (1/${weeklyQueue.totalPendingCount})`)
      : (weeklyQueue?.totalPendingCount === 1 && weeklyQueue.nextShortLabel
          ? (isAside ? `Sim. ${weeklyQueue.nextShortLabel} · S.${currentWeek}` : `Simular ${weeklyQueue.nextLabel} · S.${currentWeek}`)
          : (isAside ? `Simular S.${currentWeek}` : `Simular Semana ${currentWeek}`));
    return (
      <>
        {!isGlobalSeasonOver ? (
          <div className={isAside ? 'space-y-1 shrink-0' : 'land:hidden shrink-0 space-y-1'}>
            <button
              data-sfx='action'
              onClick={onSimulateWeek}
              title={hasMultiStepWeek ? `Siguiente en S.${currentWeek}: ${weeklyQueue.pendingLabels.join(' → ')}` : undefined}
              className={
                isAside
                  ? 'cn-primary-cta w-full py-2.5 shortland:py-1.5 px-2.5 shortland:px-2 rounded-lg text-[11px] shortland:text-[10px] font-black uppercase italic tracking-wider transition-all flex items-center gap-1.5 cursor-pointer'
                  : 'cn-primary-cta w-full py-2.5 px-4 rounded-lg text-xs font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer'
              }
            >
              <Dices size={isAside ? 14 : 16} className='stroke-[2.5] shrink-0' />
              <span className={isAside ? 'leading-tight text-left break-words' : 'leading-tight text-center break-words'}>
                {simButtonLabel}
              </span>
            </button>
            {hasMultiStepWeek && (
              <p className='text-[9.5px] font-bold uppercase tracking-wider text-emerald-200/90 px-0.5 text-center land:text-left leading-tight tabular-nums'>
                Paso a paso ({weeklyQueue.totalPendingCount} pend.): {weeklyQueue.pendingLabels.join(' · ')}
              </p>
            )}
            {onSimulateUntilNextMatch && (
              <button
                data-sfx='action'
                onClick={onSimulateUntilNextMatch}
                className={
                  isCareerSeasonDoneForClub
                    ? isAside
                      ? 'w-full py-1.5 shortland:py-1 px-2 shortland:px-1.5 bg-orange-950/75 hover:bg-orange-900/80 text-orange-100 rounded-md text-[10px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-all flex items-center gap-1.5 border border-orange-400/40 cursor-pointer'
                      : 'w-full py-1.5 px-2.5 bg-orange-950/75 hover:bg-orange-900/80 text-orange-100 hover:text-white rounded-md text-[10.5px] font-bold uppercase tracking-wider active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 border border-orange-400/35 cursor-pointer'
                    : isAside
                      ? 'w-full py-1.5 shortland:py-1 px-2 shortland:px-1.5 bg-cyan-950/75 hover:bg-cyan-900/80 text-cyan-100 rounded-md text-[10px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-all flex items-center gap-1.5 border border-cyan-400/35 cursor-pointer'
                      : 'w-full py-1.5 px-2.5 bg-cyan-950/75 hover:bg-cyan-900/80 text-cyan-100 hover:text-white rounded-md text-[10.5px] font-bold uppercase tracking-wider active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 border border-cyan-400/35 cursor-pointer'
                }
              >
                <FastForward size={12} className={`${isCareerSeasonDoneForClub ? 'text-orange-300' : 'text-cyan-300'} shrink-0`} />
                <span className={isAside ? 'leading-tight text-left break-words' : 'leading-tight text-center break-words'}>
                  {isCareerSeasonDoneForClub
                    ? isAside ? 'Fin Temp.' : 'Completar Temporada'
                    : nextPlayableWeek && nextPlayableWeek > currentWeek
                      ? isAside ? `Ir a S.${nextPlayableWeek}` : `Ir a Sem. ${nextPlayableWeek}`
                      : isAside ? 'Próx. Partido' : 'Próximo Partido'}
                </span>
              </button>
            )}
          </div>
        ) : (
          <button
            onClick={() => onNewSeason()}
            className={
              isAside
                ? 'shrink-0 w-full py-2 shortland:py-1 px-2 shortland:px-1.5 cn-primary-cta rounded-md text-[10.5px] shortland:text-[10px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-colors flex items-center gap-1.5 cursor-pointer'
                : 'land:hidden shrink-0 w-full py-2 px-3 cn-primary-cta rounded-md text-[11px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-colors flex items-center justify-center gap-1.5 cursor-pointer'
            }
          >
            <RotateCcw size={isAside ? 13 : 14} className={isAside ? 'shrink-0' : 'text-emerald-300 stroke-[2.5] shrink-0'} />
            <span className={isAside ? 'leading-tight text-left break-words' : 'leading-tight text-center break-words'}>
              {isAside
                ? `Nueva Temp. ${seasonState?.season ? seasonState.season + 1 : 2}`
                : `Iniciar Temporada ${seasonState?.season ? seasonState.season + 1 : 2}`}
            </span>
          </button>
        )}

        <AnimatePresence>
          {milestoneToast && (
            <motion.div
              key={`${variant}-${milestoneToast.week}-${milestoneToast.title}`}
              data-testid={isAside ? 'milestone-toast-aside' : 'milestone-toast-portrait'}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.12 }}
              className={
                isAside
                  ? `shrink-0 rounded-md p-1.5 shortland:p-1 border space-y-1 ${
                      milestoneToast.isMarket
                        ? 'bg-gradient-to-br from-cyan-950/90 via-slate-900/95 to-emerald-950/90 border-cyan-400/45'
                        : 'bg-gradient-to-br from-amber-950/90 via-slate-900/95 to-amber-950/90 border-amber-500/40'
                    }`
                  : `land:hidden shrink-0 rounded-md px-2.5 py-1.5 border flex items-center justify-between gap-2 ${
                      milestoneToast.isMarket
                        ? 'bg-gradient-to-r from-cyan-950/90 via-slate-900/95 to-emerald-950/90 border-cyan-400/45'
                        : 'bg-gradient-to-r from-amber-950/90 via-slate-900/95 to-amber-950/90 border-amber-500/40'
                    }`
              }
            >
              {isAside ? (
                <>
                  <div className='flex items-center justify-between gap-1'>
                    <span
                      className={`text-[9px] font-black uppercase px-1 py-0.5 rounded-sm leading-tight border ${
                        milestoneToast.isMarket
                          ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                          : 'bg-amber-500/20 text-amber-200 border-amber-500/35'
                      }`}
                    >
                      {milestoneToast.isMarket ? `Mercado · S.${milestoneToast.week}` : `Hito · S.${milestoneToast.week}`}
                    </span>
                    {onDismissMilestoneToast && (
                      <button
                        type='button'
                        aria-label='Cerrar aviso semanal'
                        onClick={onDismissMilestoneToast}
                        className='p-0.5 rounded-sm bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors shrink-0 cursor-pointer'
                      >
                        <X size={11} />
                      </button>
                    )}
                  </div>
                  <p className='text-[10px] shortland:text-[9.5px] font-black uppercase italic text-white leading-tight break-words'>
                    {milestoneToast.title}
                  </p>
                  {milestoneToast.isMarket && career?.active && (onOpenCareerMarket || onOpenCareer) && (
                    <button
                      type='button'
                      onClick={onOpenCareerMarket || onOpenCareer}
                      className='w-full py-1 rounded-sm bg-[#07242c]/95 hover:bg-[#0b3540] text-cyan-200 border border-cyan-400/45 text-[10px] font-black uppercase italic tracking-wider transition-colors cursor-pointer'
                    >
                      Mercado
                    </button>
                  )}
                </>
              ) : (
                <>
                  <div className='flex items-center gap-2 min-w-0'>
                    <span
                      className={`text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded-sm shrink-0 border ${
                        milestoneToast.isMarket
                          ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                          : 'bg-amber-500/20 text-amber-200 border-amber-500/35'
                      }`}
                    >
                      {milestoneToast.isMarket ? `Mercado · S.${milestoneToast.week}` : `Hito S.${milestoneToast.week}`}
                    </span>
                    <p className='text-[10.5px] font-black uppercase italic text-white leading-tight break-words'>
                      {milestoneToast.title}
                    </p>
                  </div>
                  <div className='flex items-center gap-1.5 shrink-0'>
                    {milestoneToast.isMarket && career?.active && (onOpenCareerMarket || onOpenCareer) && (
                      <button
                        type='button'
                        onClick={onOpenCareerMarket || onOpenCareer}
                        className='px-2 py-0.5 rounded-sm bg-[#07242c]/95 hover:bg-[#0b3540] text-cyan-200 border border-cyan-400/45 text-[10px] font-black uppercase italic tracking-wider transition-colors cursor-pointer'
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
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </>
    );
  };

  return (
    <div className='h-full min-h-0 flex flex-col px-2 sm:px-3 py-1.5 shortland:py-1 gap-1.5 shortland:gap-1 overflow-hidden'>
      {/* BARRA SUPERIOR COMPACTA CON IDENTIDAD DICE SIMULATION */}
      <header className='shrink-0 fm-panel rounded-xl px-2.5 sm:px-3 py-1.5 shortland:px-2 shortland:py-1 flex items-center justify-between gap-2'>
        <div className='flex items-center gap-2 min-w-0'>
          {onOpenWelcome && (
            <button
              type='button'
              data-sfx='back'
              onClick={onOpenWelcome}
              title='Atrás (Volver a la pantalla principal)'
              aria-label='Atrás'
              className='p-1.5 shortland:p-1 rounded-lg bg-white/6 hover:bg-white/12 text-slate-200 hover:text-white flex items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0'
            >
              <ChevronLeft size={16} strokeWidth={2.5} />
            </button>
          )}
          <img
            src='/icon.svg'
            alt='Logo Dice Simulation'
            className='w-7 h-7 sm:w-8 sm:h-8 shortland:w-6 shortland:h-6 rounded-lg shadow-md border border-white/15 shrink-0 select-none'
          />
          <div className='min-w-0 flex items-baseline gap-2 flex-wrap'>
            <h1 className='text-sm sm:text-base font-black uppercase italic tracking-tight leading-none whitespace-nowrap'>
              <span className='text-white'>DICE </span>
              <span className='text-emerald-400'>SIMULATION</span>
            </h1>
            <p className='text-[10.5px] font-bold text-slate-300 leading-none tabular-nums whitespace-nowrap'>
              <span className='text-amber-300'>T.{seasonState?.season || 1}</span>
              <span className='mx-1 text-slate-500'>·</span>
              <span>Sem. {Math.min(42, currentWeek)}/42</span>
              {marketWindow.isOpen && (
                <>
                  <span className='mx-1 text-slate-500'>·</span>
                  <span className='text-cyan-300'>Mercado</span>
                </>
              )}
            </p>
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
            className='p-1.5 rounded-lg bg-white/6 hover:bg-white/12 text-slate-200 hover:text-white flex items-center justify-center active:scale-95 transition-all cursor-pointer'
          >
            <Calendar size={14} />
          </button>
          <button
            type='button'
            onClick={() => setView('archive')}
            title='Historial y Palmarés'
            aria-label='Historial'
            className='p-1.5 rounded-lg bg-white/6 hover:bg-white/12 text-amber-300 hover:text-amber-200 flex items-center justify-center active:scale-95 transition-all cursor-pointer'
          >
            <History size={14} />
          </button>
          <button
            type='button'
            onClick={() => setView('rules')}
            title='Reglas del Juego'
            aria-label='Reglas'
            className='p-1.5 rounded-lg bg-white/6 hover:bg-white/12 text-slate-200 hover:text-white flex items-center justify-center active:scale-95 transition-all cursor-pointer'
          >
            <Info size={14} />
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
            className='w-full px-2.5 py-2.5 shortland:px-2 shortland:py-1.5 cn-match-hero rounded-lg flex items-center justify-between hover:border-amber-400/50 active:scale-[0.98] transition-all text-left cursor-pointer shrink-0 group'
          >
            <div className='flex items-center gap-2 min-w-0'>
              <div className='w-7 h-7 rounded-md bg-amber-500/18 flex items-center justify-center shrink-0'>
                <FmManagerIcon size={16} className='text-amber-300' />
              </div>
              <div className='min-w-0'>
                <h3 className='text-xs shortland:text-[10.5px] font-black uppercase italic text-white leading-none'>Carrera DT</h3>
                <p className='shortland:hidden text-[9.5px] text-emerald-200/90 font-semibold leading-tight break-words mt-0.5'>
                  {career?.active ? `${career.manager} · ${career.reputation}p` : '3ª División'}
                </p>
              </div>
            </div>
            <ArrowRight size={13} className='text-emerald-300 shrink-0 ml-1 group-hover:translate-x-0.5 transition-transform' />
          </button>

          {renderWeeklyActionsAndNotice('aside')}

          <div className='border-t border-emerald-400/15 pt-1.5 shortland:pt-1 mt-auto grid grid-cols-3 gap-1 shrink-0'>
            <button
              type='button'
              onClick={onOpenSeasonCalendar}
              title='Calendario Oficial (42 Semanas)'
              aria-label='Calendario'
              className='py-1.5 shortland:py-1 px-0.5 rounded-md bg-blue-950/65 hover:bg-blue-900/75 border border-blue-400/35 hover:border-blue-300/60 text-blue-200 hover:text-white flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-all cursor-pointer'
            >
              <Calendar size={14} />
              <span className='text-[9px] font-black uppercase tracking-tight leading-none'>Calend.</span>
            </button>
            <button
              type='button'
              onClick={() => setView('archive')}
              title='Historial y Palmarés'
              aria-label='Historial'
              className='py-1.5 shortland:py-1 px-0.5 rounded-md bg-amber-950/60 hover:bg-amber-900/70 border border-amber-400/35 hover:border-amber-300/60 text-amber-200 hover:text-white flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-all cursor-pointer'
            >
              <History size={14} />
              <span className='text-[9px] font-black uppercase tracking-tight leading-none'>Archivo</span>
            </button>
            <button
              type='button'
              onClick={() => setView('rules')}
              title='Reglas del Juego'
              aria-label='Reglas'
              className='py-1.5 shortland:py-1 px-0.5 rounded-md bg-indigo-950/60 hover:bg-indigo-900/70 border border-indigo-400/35 hover:border-indigo-300/60 text-indigo-200 hover:text-white flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-all cursor-pointer'
            >
              <Info size={14} />
              <span className='text-[9px] font-black uppercase tracking-tight leading-none'>Reglas</span>
            </button>
          </div>
        </aside>

        {/* ÁREA CENTRAL / DERECHA */}
        <div className='flex-1 min-h-0 flex flex-col overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar pb-3 land:pb-0 land:overflow-hidden land:grid land:grid-cols-12 land:grid-rows-[minmax(0,1fr)] gap-1.5'>
          {/* EN VERTICAL: MODO CARRERA + CENTRO DE JORNADA; EN HORIZONTAL: CENTRO DE JORNADA (5/12) */}
          <div className='shrink-0 land:shrink land:col-span-5 land:h-full flex flex-col gap-1.5 land:min-h-0 land:overflow-hidden'>
            <button
              onClick={onOpenCareer}
              className='land:hidden shrink-0 w-full px-3 py-2.5 cn-match-hero rounded-xl flex items-center justify-between hover:border-amber-400/50 active:scale-[0.99] transition-all group text-left cursor-pointer'
            >
              <div className='flex items-center gap-2.5 min-w-0'>
                <div className='w-8 h-8 rounded-lg bg-amber-500/18 flex items-center justify-center shrink-0'>
                  <FmManagerIcon size={18} className='text-amber-300' />
                </div>
                <div className='min-w-0'>
                  <h3 className='text-sm font-black uppercase italic text-white tracking-wide leading-none'>Carrera DT</h3>
                  <p className='text-[10.5px] text-emerald-200/90 font-semibold leading-tight mt-0.5 break-words'>
                    {career?.active
                      ? `${career.manager} · ${career.reputation} pts`
                      : '3ª División · Empezar carrera'}
                  </p>
                </div>
              </div>
              <ArrowRight size={15} className='text-emerald-300 shrink-0 ml-2 group-hover:translate-x-0.5 transition-transform' />
            </button>

            <section className='flex-1 min-h-0 fm-panel rounded-xl p-2.5 flex flex-col gap-2 overflow-hidden'>
              <div className='shrink-0 flex items-center justify-between gap-2 min-w-0'>
                <div className='min-w-0 flex-1'>
                  <p className='text-[10px] font-bold uppercase tracking-wider text-emerald-300'>
                    Semana {Math.min(42, currentWeek)} · {weekData?.mes || 'Agosto'}
                  </p>
                  <h2 className='text-sm sm:text-base font-black uppercase italic text-white tracking-tight leading-tight break-words mt-0.5'>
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

              {/* BOTONES DE ACCIÓN Y AVISO SEMANAL PARA VERTICAL (reutiliza mismo flujo que el rail lateral) */}
              {renderWeeklyActionsAndNotice('portrait')}

              {/* AGENDA ACTUAL + PRÓXIMAS FECHAS (SIN ESPACIO MUERTO) */}
              <div className='flex-1 min-h-0 fm-subpanel rounded-md p-1.5 flex flex-col gap-1.5 overflow-hidden'>
                <div className='shrink-0 flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider text-slate-300 px-0.5'>
                  <span className='leading-tight'>Agenda · S.{Math.min(42, currentWeek)}</span>
                  <span className='text-[10px] font-bold text-emerald-300 tabular-nums shrink-0'>
                    {42 - Math.min(42, currentWeek)} sem. rest.
                  </span>
                </div>
                <div className='max-h-[156px] land:max-h-none flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar pr-0.5 space-y-1'>
                  {weekData?.fixtures?.map((fix, idx) => (
                    <div
                      key={fix.id || idx}
                      className={`px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 min-w-0 ${
                        fix.competicion === 'CHAMPIONS'
                          ? 'bg-blue-500/12 text-blue-100'
                          : fix.competicion === 'EUROPA_LEAGUE'
                          ? 'bg-amber-500/12 text-amber-100'
                          : fix.competicion === 'COPA_NACIONAL'
                          ? 'bg-rose-500/12 text-rose-100'
                          : (fix.competicion === 'MUNDIAL' || (fix.competicion as string) === 'SELECCIONES')
                          ? 'bg-cyan-500/12 text-cyan-100'
                          : 'bg-white/5 text-emerald-100'
                      }`}
                    >
                      <div className='flex items-baseline gap-1.5 min-w-0 flex-1'>
                        <span className={`font-black uppercase tracking-wider text-[9.5px] shrink-0 ${
                          fix.competicion === 'CHAMPIONS' ? 'text-blue-300'
                          : fix.competicion === 'EUROPA_LEAGUE' ? 'text-amber-300'
                          : fix.competicion === 'COPA_NACIONAL' ? 'text-rose-300'
                          : (fix.competicion === 'MUNDIAL' || (fix.competicion as string) === 'SELECCIONES') ? 'text-cyan-300'
                          : 'text-emerald-300'
                        }`}>
                          {fix.competicion === 'CHAMPIONS'
                            ? 'UCL'
                            : fix.competicion === 'EUROPA_LEAGUE'
                            ? 'UEL'
                            : fix.competicion === 'COPA_NACIONAL'
                            ? 'Copa'
                            : (fix.competicion === 'MUNDIAL' || (fix.competicion as string) === 'SELECCIONES')
                            ? 'FIFA'
                            : 'Liga'}
                        </span>
                        <span className='text-slate-500 text-[9.5px]' aria-hidden='true'>·</span>
                        <span className='font-bold text-[11px] text-white leading-tight break-words'>
                          {fix.ronda || fix.title}
                        </span>
                      </div>
                      <div className='flex items-center gap-1 shrink-0'>
                        {getFixtureBadge(fix)}
                      </div>
                    </div>
                  ))}

                  {upcomingSchedule.length > 0 && (
                    <div className='pt-1.5 mt-1 border-t border-white/10 space-y-1'>
                      <p className='text-[9.5px] font-black uppercase tracking-widest text-slate-300 px-0.5'>
                        Próximas Fechas
                      </p>
                      {upcomingSchedule.map((item) => (
                        <div
                          key={item.semana}
                          className='px-2 py-1 rounded-sm bg-[#04140a]/60 border border-emerald-400/18 flex items-center justify-between gap-1.5 text-[10px]'
                        >
                          <div className='flex items-center gap-1.5 min-w-0'>
                            <span className='font-black text-amber-300 tabular-nums shrink-0'>S.{item.semana}</span>
                            <span className='font-bold text-slate-200 uppercase leading-tight break-words'>{item.label}</span>
                          </div>
                          <span className='text-[9px] font-bold uppercase text-slate-300 shrink-0'>{item.mes}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* BARRA INTERACTIVA DE PROGRESO DE LAS 8 LIGAS CON ETIQUETAS */}
              <div className='shrink-0 grid grid-cols-8 gap-1 pt-0.5'>
                {leagues.map(({ id, code, name }) => {
                  const isPending = pending.includes(id);
                  const comp = comps[id];
                  const finished = comp ? leagueSeasonOver(comp) : false;
                  return (
                    <button
                      key={id}
                      type='button'
                      onClick={() => { setActiveCompId(id); setCompView('main'); setView('competition'); }}
                      title={`${name}: ${finished ? 'Finalizada' : isPending ? 'Pendiente' : 'Al día'}`}
                      className={`py-0.5 rounded-sm border text-[8.5px] font-black uppercase tracking-tight text-center transition-all cursor-pointer active:scale-95 ${
                        finished
                          ? 'bg-blue-500/25 border-blue-400/55 text-blue-200'
                          : isPending
                          ? 'bg-amber-500/25 border-amber-400/55 text-amber-200'
                          : 'bg-emerald-500/25 border-emerald-400/55 text-emerald-200'
                      }`}
                    >
                      {code}
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* COLUMNA DERECHA: COPAS INTERNACIONALES + PANORAMA EUROPEO + RIEL DE 8 LIGAS */}
          <div className='shrink-0 land:shrink land:col-span-7 land:h-full flex flex-col gap-1.5 land:min-h-0 land:overflow-hidden'>
            {/* 4 COPAS INTERNACIONALES: EN MÓVIL HORIZONTAL (SHORTLAND) SE MUESTRA SOLO LOGO GRANDE + ETIQUETA CORTA PARA CERO TEXTO CORTADO */}
            <div className='shrink-0 grid grid-cols-2 sm:grid-cols-4 gap-1.5'>
              <button
                onClick={() => {
                  setActiveCompId('C1'); setCompView('main'); setView('competition');
                }}
                aria-label={`Champions League · ${clBadge.label}`}
                className='p-2 shortland:p-1.5 rounded-xl border transition-all flex items-center shortland:justify-center gap-2 shortland:gap-0 text-left group bg-gradient-to-br from-blue-950/85 to-[#061426]/95 border-blue-400/30 hover:border-blue-300/70 active:scale-[0.97] cursor-pointer min-w-0'
                title={`Champions League · ${clBadge.label}`}
              >
                <div className='w-8 h-8 shortland:w-9 shortland:h-9 rounded-lg bg-white flex items-center justify-center shadow-md p-1 shrink-0 group-hover:scale-105 transition-transform'>
                  <CompetitionLogo compId="C1" size={24} showBackground={false} />
                </div>
                <div className='min-w-0 flex-1 shortland:hidden land:hidden xl:block'>
                  <h4 className='text-[11.5px] font-black uppercase italic text-white leading-tight break-words'>
                    Champions
                  </h4>
                  <p className={`text-[9.5px] font-bold leading-tight break-words mt-0.5 ${
                    clBadge.isFinished
                      ? 'text-slate-400'
                      : career?.active && careerPlaysCl
                        ? 'text-blue-200'
                        : isChampionsDate
                          ? 'text-blue-300'
                          : 'text-blue-200/80'
                  }`}>
                    {clBadge.label}
                  </p>
                </div>
                <span className='hidden land:inline-block shortland:hidden xl:hidden text-[11px] font-black uppercase italic text-blue-100 tracking-wide'>
                  UCL
                </span>
              </button>

              <button
                onClick={() => {
                  setActiveCompId('C3'); setCompView('main'); setView('competition');
                }}
                aria-label={`Europa League · ${uelBadge.label}`}
                className='p-2 shortland:p-1.5 rounded-xl border transition-all flex items-center shortland:justify-center gap-2 shortland:gap-0 text-left group bg-gradient-to-br from-amber-950/80 to-[#1a1005]/95 border-amber-400/30 hover:border-amber-300/70 active:scale-[0.97] cursor-pointer min-w-0'
                title={`Europa League · ${uelBadge.label}`}
              >
                <div className='w-8 h-8 shortland:w-9 shortland:h-9 rounded-lg bg-white flex items-center justify-center shadow-md p-1 shrink-0 group-hover:scale-105 transition-transform'>
                  <CompetitionLogo compId="C3" size={24} showBackground={false} />
                </div>
                <div className='min-w-0 flex-1 shortland:hidden land:hidden xl:block'>
                  <h4 className='text-[11.5px] font-black uppercase italic text-white leading-tight break-words'>
                    Europa
                  </h4>
                  <p className={`text-[9.5px] font-bold leading-tight break-words mt-0.5 ${
                    uelBadge.isFinished
                      ? 'text-slate-400'
                      : career?.active && careerPlaysUel
                        ? 'text-amber-200'
                        : isEuropaDate
                          ? 'text-amber-300'
                          : 'text-amber-200/80'
                  }`}>
                    {uelBadge.label}
                  </p>
                </div>
                <span className='hidden land:inline-block shortland:hidden xl:hidden text-[11px] font-black uppercase italic text-amber-100 tracking-wide'>
                  UEL
                </span>
              </button>

              <button
                onClick={() => { setActiveCompId('C2'); setCompView('main'); setView('competition'); }}
                aria-label={`Copa Mundial · ${wcBadge.label}`}
                className='p-2 shortland:p-1.5 rounded-xl border transition-all flex items-center shortland:justify-center gap-2 shortland:gap-0 text-left group bg-gradient-to-br from-cyan-950/80 to-[#051821]/95 border-cyan-400/30 hover:border-cyan-300/70 active:scale-[0.97] cursor-pointer min-w-0'
                title={isWcSeason ? `Copa Mundial · ${wcBadge.label}` : `Copa Mundial cada 4 temp. (Próxima: Temporada ${nextWcEditionSeason})`}
              >
                <div className='w-8 h-8 shortland:w-9 shortland:h-9 rounded-lg bg-white flex items-center justify-center shadow-md p-1 shrink-0 group-hover:scale-105 transition-transform'>
                  <CompetitionLogo compId="C2" size={24} showBackground={false} />
                </div>
                <div className='min-w-0 flex-1 shortland:hidden land:hidden xl:block'>
                  <h4 className='text-[11.5px] font-black uppercase italic text-white leading-tight break-words'>
                    Mundial
                  </h4>
                  <p className={`text-[9.5px] font-bold leading-tight break-words mt-0.5 ${
                    wcBadge.isFinished
                      ? 'text-slate-400'
                      : !isWcSeason
                        ? 'text-cyan-200/75'
                        : 'text-cyan-300'
                  }`}>
                    {wcBadge.label}
                  </p>
                </div>
                <span className='hidden land:inline-block shortland:hidden xl:hidden text-[11px] font-black uppercase italic text-cyan-100 tracking-wide'>
                  FIFA
                </span>
              </button>

              <button
                type='button'
                data-testid='hub-copas-button'
                onClick={() => onOpenNationalCups?.()}
                aria-label={`Copas Nacionales · ${ncOverview.badgeLabel}`}
                className='p-2 shortland:p-1.5 rounded-xl border transition-all flex items-center shortland:justify-center gap-2 shortland:gap-0 text-left group bg-gradient-to-br from-teal-950/85 to-[#041a18]/95 border-teal-400/30 hover:border-teal-300/70 active:scale-[0.97] cursor-pointer min-w-0'
                title={`8 Copas Nacionales · ${ncOverview.badgeLabel}`}
              >
                <div className='w-8 h-8 shortland:w-9 shortland:h-9 rounded-lg bg-teal-500/22 flex items-center justify-center shadow-md shrink-0 text-teal-200 group-hover:scale-105 transition-transform'>
                  <Trophy size={19} />
                </div>
                <div className='min-w-0 flex-1 shortland:hidden land:hidden xl:block'>
                  <h4 className='text-[11.5px] font-black uppercase italic text-white leading-tight break-words'>
                    Copas
                  </h4>
                  <p className={`text-[9.5px] font-bold leading-tight break-words mt-0.5 tabular-nums ${
                    ncOverview.finishedCount === ncOverview.items.length
                      ? 'text-slate-400'
                      : career?.active && careerPlaysNc
                        ? 'text-teal-200'
                        : ncOverview.pendingThisWeekCount > 0
                          ? 'text-rose-300'
                          : 'text-teal-200/80'
                  }`}>
                    {ncOverview.badgeLabel}
                  </p>
                </div>
                <span className='hidden land:inline-block shortland:hidden xl:hidden text-[11px] font-black uppercase italic text-teal-100 tracking-wide'>
                  Copas
                </span>
              </button>
            </div>

            {/* PANORAMA EN VIVO: LÍDERES / CLAVES DE LA SEMANA EN LAS 8 LIGAS */}
            {topLeagueSnapshots.length > 0 && (
              <section className='shrink-0 land:flex-1 land:min-h-0 fm-panel rounded-lg p-1.5 land:p-2.5 flex flex-col gap-1 land:gap-2 land:overflow-hidden'>
                <div className='shrink-0 flex items-center justify-between gap-2 px-0.5'>
                  <div className='flex items-center gap-1 min-w-0'>
                    <button
                      type='button'
                      onClick={() => setPanoramaTab('leaders')}
                      className={`px-2 py-0.5 rounded-sm text-[10px] font-black uppercase tracking-wider border transition-colors cursor-pointer whitespace-nowrap ${
                        panoramaTab === 'leaders'
                          ? 'bg-[#0c321c] text-emerald-200 border-emerald-400/50'
                          : 'bg-black/35 text-slate-300 border-white/10 hover:text-white'
                      }`}
                    >
                      {topLeagueSnapshots.some(s => s.played) ? 'Líderes' : 'Favoritos'}
                    </button>
                    <button
                      type='button'
                      onClick={() => setPanoramaTab('events')}
                      className={`px-2 py-0.5 rounded-sm text-[10px] font-black uppercase tracking-wider border transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                        panoramaTab === 'events'
                          ? 'bg-[#241c09] text-amber-200 border-amber-400/55'
                          : 'bg-black/35 text-slate-300 border-white/10 hover:text-amber-200'
                      }`}
                    >
                      <span>Claves</span>
                      {weeklyKeyEvents.length > 0 && (
                        <span className={`px-1 py-0.2 rounded-xs text-[9px] tabular-nums leading-none ${
                          panoramaTab === 'events'
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}>
                          {weeklyKeyEvents.length}
                        </span>
                      )}
                    </button>
                  </div>
                  <div className='flex items-center gap-1.5 shrink-0' data-testid='hub-leagues-matchday'>
                    <span className={`text-[10px] sm:text-[10.5px] font-black uppercase italic tracking-wider tabular-nums ${
                      initializedLeagues.length === 0
                        ? 'text-slate-300'
                        : allLeaguesFinished
                          ? 'text-amber-300'
                          : pending.length > 0 && pending.length < leagues.length
                            ? 'text-orange-300'
                            : 'text-emerald-300'
                    }`}>
                      {leaguesMatchdayLabel}
                    </span>
                    {!allLeaguesFinished && pending.length > 0 && pending.length < leagues.length && (
                      <span className='text-[9.5px] font-bold text-amber-300 tabular-nums'>
                        ({leagues.length - pending.length}/{leagues.length})
                      </span>
                    )}
                  </div>
                </div>

                {panoramaTab === 'leaders' ? (
                  <div className='land:flex-1 land:min-h-0 land:overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar grid grid-cols-2 land:auto-rows-fr shortland:auto-rows-min gap-1.5 land:gap-2 pb-0.5'>
                    {topLeagueSnapshots.map(({ id, tag, leagueName, leader, played }) => (
                      <button
                        key={id}
                        type='button'
                        onClick={() => { setActiveCompId(id); setCompView('main'); setView('competition'); }}
                        className='px-2 py-1.5 shortland:py-1 land:px-3 land:py-2 rounded-md bg-[#0b1511]/85 hover:bg-[#1d2924] border border-white/10 hover:border-[#22c55e]/50 flex flex-col justify-center gap-1 shortland:gap-0.5 land:gap-1.5 text-left transition-colors duration-150 cursor-pointer min-w-0'
                      >
                        <div className='flex items-center justify-between gap-1.5 w-full min-w-0'>
                          <span className='text-[9px] land:text-[9.5px] font-bold uppercase tracking-wider text-cyan-300 leading-none min-w-0 break-words'>
                            <span className='land:hidden shortland:inline'>{tag}</span>
                            <span className='hidden land:inline shortland:hidden'>{tag} · {leagueName}</span>
                          </span>
                          <span className='text-[9.5px] land:text-[10.5px] font-bold text-amber-300 tabular-nums shrink-0 leading-none'>
                            {played ? `${leader.pts} pts` : `${leader.att}/${leader.opp}/${leader.def}`}
                          </span>
                        </div>
                        <div className='flex items-center gap-1.5 w-full min-w-0'>
                          <Shield color1={leader.color1} color2={leader.color2} initial={leader.name} size='xs' isFlag={leader.isFlag} />
                          <span className='text-[10.5px] land:text-[11px] font-bold uppercase text-white leading-tight break-words min-w-0 flex-1'>
                            {leader.name}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className='land:flex-1 min-h-0 flex flex-col gap-1 overflow-hidden'>
                    <div className='shrink-0 flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5'>
                      {([
                        { id: 'ALL', label: 'Todo' },
                        { id: 'leader', label: 'Líderes' },
                        { id: 'upset', label: 'Sorpresas' },
                        { id: 'clinch', label: 'Clasif.' }
                      ] as const).map((chip) => (
                        <button
                          key={chip.id}
                          type='button'
                          onClick={() => setEventsFilter(chip.id)}
                          className={`px-2 py-0.5 rounded-xs text-[9.5px] font-black uppercase tracking-wider border transition-colors cursor-pointer shrink-0 ${
                            eventsFilter === chip.id
                              ? 'bg-[#08262e] text-cyan-200 border-cyan-400/50'
                              : 'bg-black/40 text-slate-300 border-white/10 hover:text-white'
                          }`}
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>

                    <div className='land:flex-1 min-h-0 max-h-[155px] land:max-h-none overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar space-y-1 pr-0.5'>
                      {weeklyKeyEvents.length === 0 ? (
                        <div className='px-2.5 py-4 rounded-md bg-[#04160c]/60 border border-white/10 text-center'>
                          <p className='text-[10.5px] font-bold uppercase text-slate-300 leading-snug'>
                            Simula la primera jornada para ver sorpresas, cambios de líder y clasificados matemáticos.
                          </p>
                        </div>
                      ) : filteredWeeklyKeyEvents.length === 0 ? (
                        <div className='px-2.5 py-4 rounded-md bg-[#04160c]/60 border border-white/10 text-center'>
                          <p className='text-[10.5px] font-bold uppercase text-slate-300 leading-snug'>
                            Sin eventos en esta categoría en la última jornada.
                          </p>
                        </div>
                      ) : (
                        filteredWeeklyKeyEvents.map((ev) => {
                          const isOwnCareerLeague = Boolean(career?.active && career?.compId === ev.compId);
                          const badgeStyle =
                            ev.badge === 'Campeón' || ev.badge === 'Campeón Mat.'
                              ? 'bg-amber-500/25 text-amber-200 border-amber-400/45'
                              : ev.badge === 'Champions'
                                ? 'bg-blue-500/25 text-blue-200 border-blue-400/45'
                                : ev.badge === 'Descenso' || ev.badge === 'Líder Cae'
                                  ? 'bg-rose-500/25 text-rose-200 border-rose-400/45'
                                  : ev.badge === 'Nuevo Líder'
                                    ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/45'
                                    : ev.badge === 'Sorpresa'
                                      ? 'bg-purple-500/25 text-purple-200 border-purple-400/45'
                                      : 'bg-emerald-500/25 text-emerald-200 border-emerald-400/45';
                          return (
                            <button
                              key={ev.id}
                              type='button'
                              onClick={() => { setActiveCompId(ev.compId); setCompView('main'); setView('competition'); }}
                              className='w-full px-2 py-1.5 rounded-md bg-[#04160c]/68 hover:bg-[#0d321c]/82 border border-emerald-400/25 hover:border-amber-400/50 text-left transition-colors cursor-pointer flex items-center justify-between gap-2'
                            >
                              <div className='flex items-center gap-1.5 min-w-0 flex-1'>
                                <Shield
                                  color1={ev.team?.color1}
                                  color2={ev.team?.color2}
                                  initial={ev.team?.name}
                                  size='xs'
                                  isFlag={ev.team?.isFlag}
                                />
                                <div className='min-w-0 flex-1'>
                                  <div className='flex items-center gap-1.5 flex-wrap'>
                                    <span className='text-[9px] font-black uppercase text-cyan-300'>
                                      {ev.tag} · {ev.leagueName}
                                    </span>
                                    {isOwnCareerLeague && (
                                      <span className='text-[8.5px] font-black uppercase px-1 rounded-xs bg-emerald-500/20 text-emerald-200 border border-emerald-400/35'>
                                        Tu Liga
                                      </span>
                                    )}
                                  </div>
                                  <p className='text-[10.5px] land:text-[11px] font-black uppercase italic text-white leading-tight break-words'>
                                    {ev.headline}
                                  </p>
                                  <p className='text-[9.5px] font-semibold text-slate-300 leading-tight break-words'>
                                    {ev.detail}
                                  </p>
                                </div>
                              </div>
                              <div className='flex flex-col items-end gap-0.5 shrink-0'>
                                <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-xs border whitespace-nowrap ${badgeStyle}`}>
                                  {ev.badge}
                                </span>
                                <span className='text-[9px] font-bold text-slate-300 tabular-nums'>
                                  J.{ev.matchday}
                                </span>
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
