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
  isCupDateActiveForWeek,
  isCupTournamentFinished,
  isGlobalSeasonComplete,
  isWorldCupActive
} from '@/lib/seasonSync';
import { divTotalRounds, leagueTotalRounds, leagueSeasonOver, leagueProgressLabel } from '@/lib/leagueEngine';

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
  careerPlaysUel = false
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

  const playableFixtures = weekData?.fixtures?.filter(f => f.esPartido) || [];
  const milestones = weekData?.fixtures?.filter(f => !f.esPartido) || [];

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
      if (c1?.showWinner || c1?.phase === 'Terminado') {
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
      if (c3?.showWinner || c3?.phase === 'Terminado') {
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
      if (c2?.showWinner || c2?.phase === 'Terminado') {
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
      {/* BARRA SUPERIOR COMPACTA ESTILO FIRST TOUCH SOCCER */}
      <header className='shrink-0 fm-panel backdrop-blur-xl rounded-lg px-2.5 py-1.5 shortland:px-2 shortland:py-1 flex items-center justify-between gap-2 border-l-2 border-l-sky-400'>
        <div className='flex items-center gap-2 min-w-0'>
          <div className='w-7 h-7 shortland:w-6 shortland:h-6 rounded-md bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-[#060B19] shadow-md shrink-0'>
            <Dices size={15} strokeWidth={2.5} />
          </div>
          <div className='min-w-0'>
            <div className='flex items-center gap-1.5 flex-wrap'>
              <h1 className='text-xs sm:text-sm font-black uppercase italic tracking-tight text-white leading-none'>
                DICE FOOTBALL
              </h1>
              <span className='text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-sm bg-sky-500/20 text-sky-300 border border-sky-400/35 tabular-nums'>
                T.{seasonState?.season || 1}
              </span>
              <span className='text-[9px] font-bold uppercase tracking-wider text-slate-300 tabular-nums'>
                Sem. {Math.min(42, currentWeek)}/42
              </span>
              {marketWindow.isOpen && (
                <span className='hidden sm:inline-block text-[8px] font-black uppercase px-1.5 py-0.5 rounded-sm bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'>
                  Mercado {marketWindow.shortLabel}
                </span>
              )}
            </div>
            <p className='hidden sm:flex shortland:hidden text-[9px] text-slate-400 font-bold uppercase tracking-wider mt-0.5 items-center gap-1'>
              <Sparkles size={9} className='text-sky-400 shrink-0' />
              <span className='truncate'>{weekData?.mes || 'Agosto'} · UEFA Champions & World Leagues · Offline</span>
            </p>
          </div>
        </div>

        {/* Botones en header para vertical; en horizontal pasan al rail lateral izquierdo */}
        <div className='flex items-center gap-1 shrink-0 land:hidden'>
          <PWAInstallButton />
          <button
            onClick={onOpenSeasonCalendar}
            title="Abrir Calendario Oficial de 42 Semanas"
            aria-label="Calendario"
            className='px-2 py-1.5 rounded-md bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-sky-200 hover:text-white text-[9.5px] font-black uppercase italic tracking-wider flex items-center gap-1 active:scale-95 transition-all cursor-pointer'
          >
            <Calendar size={12} />
          </button>
          <button
            onClick={() => setView('archive')}
            aria-label="Historial"
            className='px-2 py-1.5 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 hover:text-white text-[9.5px] font-black uppercase italic tracking-wider flex items-center gap-1 active:scale-95 transition-all cursor-pointer'
          >
            <History size={12} />
          </button>
          <button
            onClick={() => setView('rules')}
            aria-label="Reglas"
            className='px-2 py-1.5 rounded-md bg-slate-800/85 hover:bg-slate-700 border border-white/15 text-slate-200 hover:text-white text-[9.5px] font-black uppercase italic tracking-wider flex items-center gap-1 active:scale-95 transition-all cursor-pointer'
          >
            <Info size={12} />
          </button>
        </div>

        <div className='hidden land:flex items-center gap-2 shrink-0'>
          <span className='text-[9px] font-black uppercase tracking-widest text-sky-300/90'>
            {weekData?.mes || 'Agosto'} · Offline
          </span>
          <PWAInstallButton />
        </div>
      </header>

      {/* COCKPIT FTS: RAIL LATERAL IZQUIERDO (HORIZONTAL) + CONTENIDO PRINCIPAL */}
      <div className='flex-1 min-h-0 flex flex-col land:flex-row gap-1.5 overflow-hidden'>
        {/* RAIL LATERAL DE BOTONES PRINCIPALES EN HORIZONTAL */}
        <aside className='hidden land:flex land:w-[162px] shortland:w-[132px] lg:w-[196px] shrink-0 fm-panel rounded-lg p-1.5 shortland:p-1 flex-col gap-1.5 shortland:gap-1 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar'>
          <button
            onClick={onOpenCareer}
            className='w-full px-2 py-2 shortland:px-1.5 shortland:py-1 bg-gradient-to-r from-[#0E1730] via-[#152852] to-sky-950/75 rounded-md border border-sky-400/45 border-l-2 border-l-sky-300 flex items-center justify-between hover:border-sky-300 active:scale-[0.98] transition-all text-left cursor-pointer shrink-0'
          >
            <div className='flex items-center gap-1.5 min-w-0'>
              <Briefcase size={14} className='text-sky-300 shrink-0' />
              <div className='min-w-0'>
                <h3 className='text-[10px] shortland:text-[9px] font-black uppercase italic text-white leading-tight truncate'>Modo Carrera DT</h3>
                <p className='shortland:hidden text-[8px] text-sky-200/85 font-bold uppercase truncate'>
                  {career?.active ? `${career.manager} · ${career.reputation} pts` : 'Asciende desde 2ª'}
                </p>
              </div>
            </div>
            <ArrowRight size={11} className='text-sky-300 shrink-0 ml-1' />
          </button>

          {!isGlobalSeasonOver ? (
            <div className='space-y-1 shrink-0'>
              {isCareerSeasonDoneForClub ? (
                <>
                  <button
                    onClick={onSimulateWeek || onSimulateAll}
                    className='cn-primary-cta w-full py-2 shortland:py-1 px-2 shortland:px-1.5 rounded-md text-[9.5px] shortland:text-[9px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-all flex items-center gap-1.5 cursor-pointer'
                  >
                    <Dices size={13} className='text-[#060B19] stroke-[2.5] shrink-0' />
                    <span className='truncate'>Simular Sem. {currentWeek}</span>
                  </button>
                  {onSimulateUntilNextMatch && (
                    <button
                      onClick={onSimulateUntilNextMatch}
                      className='w-full py-1.5 shortland:py-1 px-2 shortland:px-1.5 bg-slate-800/90 hover:bg-slate-700 text-slate-100 rounded-md text-[9px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-all flex items-center gap-1.5 border border-amber-400/25 cursor-pointer'
                    >
                      <FastForward size={12} className='text-amber-400 shrink-0' />
                      <span className='truncate'>Completar Temp.</span>
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button
                    onClick={onSimulateWeek || onSimulateAll}
                    className='cn-primary-cta w-full py-2 shortland:py-1 px-2 shortland:px-1.5 rounded-md text-[9.5px] shortland:text-[9px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-all flex items-center gap-1.5 cursor-pointer'
                  >
                    <Dices size={13} className='text-[#060B19] stroke-[2.5] shrink-0' />
                    <span className='truncate'>Simular Sem. {currentWeek}</span>
                  </button>
                  {onSimulateUntilNextMatch && (
                    <button
                      onClick={onSimulateUntilNextMatch}
                      className='w-full py-1.5 shortland:py-1 px-2 shortland:px-1.5 bg-slate-800/90 hover:bg-slate-700 text-slate-100 rounded-md text-[9px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-all flex items-center gap-1.5 border border-sky-400/20 cursor-pointer'
                    >
                      <FastForward size={12} className='text-sky-400 shrink-0' />
                      <span className='truncate'>
                        {nextPlayableWeek && nextPlayableWeek > currentWeek ? `Saltar a Sem. ${nextPlayableWeek}` : 'Próx. Partido'}
                      </span>
                    </button>
                  )}
                </>
              )}
            </div>
          ) : (
            <button
              onClick={() => onNewSeason()}
              className='shrink-0 w-full py-2 shortland:py-1 px-2 shortland:px-1.5 bg-gradient-to-r from-amber-400 to-yellow-500 text-[#060B19] rounded-md text-[9.5px] shortland:text-[9px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-colors flex items-center gap-1.5 border border-amber-200/60 cursor-pointer'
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

          <div className='border-t border-white/10 pt-1.5 shortland:pt-1 mt-auto space-y-1 shrink-0'>
            <button
              onClick={onOpenSeasonCalendar}
              className='w-full px-2 py-1.5 shortland:px-1.5 shortland:py-1 rounded-md bg-slate-800/75 hover:bg-slate-700/90 border border-white/15 hover:border-sky-400/40 text-slate-100 text-[9.5px] shortland:text-[9px] font-black uppercase italic tracking-wider flex items-center gap-2 shortland:gap-1.5 active:scale-95 transition-all cursor-pointer'
            >
              <Calendar size={13} className='text-sky-400 shrink-0' />
              <span className='truncate'>Calendario</span>
            </button>
            <button
              onClick={() => setView('archive')}
              className='w-full px-2 py-1.5 shortland:px-1.5 shortland:py-1 rounded-md bg-slate-800/75 hover:bg-slate-700/90 border border-white/15 hover:border-amber-400/40 text-slate-100 text-[9.5px] shortland:text-[9px] font-black uppercase italic tracking-wider flex items-center gap-2 shortland:gap-1.5 active:scale-95 transition-all cursor-pointer'
            >
              <History size={13} className='text-amber-400 shrink-0' />
              <span className='truncate'>Historial</span>
            </button>
            <button
              onClick={() => setView('rules')}
              className='w-full px-2 py-1.5 shortland:px-1.5 shortland:py-1 rounded-md bg-slate-800/75 hover:bg-slate-700/90 border border-white/15 hover:border-slate-300/40 text-slate-100 text-[9.5px] shortland:text-[9px] font-black uppercase italic tracking-wider flex items-center gap-2 shortland:gap-1.5 active:scale-95 transition-all cursor-pointer'
            >
              <Info size={13} className='text-slate-300 shrink-0' />
              <span className='truncate'>Reglas</span>
            </button>
          </div>
        </aside>

        {/* ÁREA CENTRAL / DERECHA */}
        <div className='flex-1 min-h-0 grid grid-cols-1 land:grid-cols-12 land:grid-rows-[minmax(0,1fr)] gap-1.5 overflow-hidden shortland:flex shortland:flex-col shortland:overflow-y-auto shortland:overflow-x-hidden shortland:overscroll-y-contain shortland:touch-pan-y shortland:pr-0.5 shortland:pb-1.5 custom-scrollbar'>
          {/* EN VERTICAL: MODO CARRERA + CENTRO DE JORNADA; EN HORIZONTAL: CENTRO DE JORNADA (5/12) */}
          <div className='land:col-span-5 land:h-full flex flex-col gap-1.5 min-h-0 overflow-hidden shortland:h-auto shortland:flex-none shortland:overflow-visible'>
            <button
              onClick={onOpenCareer}
              className='land:hidden shrink-0 w-full px-2.5 py-2 bg-gradient-to-r from-[#0E1730]/95 via-[#132248]/90 to-sky-950/70 backdrop-blur-xl rounded-lg border border-sky-400/35 border-l-2 border-l-sky-300 flex items-center justify-between hover:border-sky-300/70 active:scale-[0.98] transition-all group text-left cursor-pointer'
            >
              <div className='flex items-center gap-2 min-w-0'>
                <div className='w-7 h-7 rounded-md bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-300 shrink-0'>
                  <Briefcase size={14} />
                </div>
                <div className='min-w-0'>
                  <div className='flex items-center gap-1.5'>
                    <h3 className='text-[11px] font-black uppercase italic text-white tracking-wide truncate'>Modo Carrera DT</h3>
                    <span className='text-[8.5px] font-black uppercase tracking-wider text-sky-300'>· Oficial</span>
                  </div>
                  <p className='text-[9px] text-slate-300 font-bold uppercase tracking-wider truncate'>
                    {career?.active
                      ? `${career.manager} · Rep. ${career.reputation} pts`
                      : 'Crea tu DT y asciende desde 2ª Div'}
                  </p>
                </div>
              </div>
              <div className='w-6 h-6 rounded-md bg-sky-400/15 border border-sky-400/30 flex items-center justify-center text-sky-300 shrink-0 ml-1.5'>
                <ArrowRight size={12} />
              </div>
            </button>

            <section className='flex-1 min-h-0 fm-panel backdrop-blur-xl rounded-lg p-2 flex flex-col gap-1.5 overflow-hidden shortland:flex-none shortland:overflow-visible'>
              <div className='shrink-0 flex items-center justify-between gap-2 min-w-0'>
                <div className='min-w-0 flex-1'>
                  <p className='text-[8.5px] font-black uppercase tracking-widest text-sky-300'>
                    Centro de Jornada · Semana {Math.min(42, currentWeek)}
                  </p>
                  <h2 className='text-xs sm:text-sm font-black uppercase italic text-white tracking-tight truncate'>
                    {isGlobalSeasonOver
                      ? 'Temporada Completada · 42/42'
                      : isCareerSeasonDoneForClub
                        ? 'Temporada del Club Finalizada'
                        : playableFixtures.length === 0
                          ? `${weekData?.fixtures?.[0]?.ronda || 'Sin partidos oficiales'}`
                          : `${playableFixtures.map(f => f.ronda).join(' + ')}`}
                  </h2>
                </div>
                <button
                  onClick={onOpenSeasonCalendar}
                  title="Abrir Calendario Oficial de 42 Semanas"
                  aria-label="Abrir Calendario Oficial de 42 Semanas"
                  className='land:hidden w-7 h-7 rounded-md bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 flex items-center justify-center text-sky-300 hover:text-white shrink-0 active:scale-95 transition-all'
                >
                  <Calendar size={13} />
                </button>
              </div>

              {/* BOTONES DE ACCIÓN PARA VERTICAL (en horizontal viven en el rail izquierdo) */}
              {!isGlobalSeasonOver ? (
                <div className='land:hidden shrink-0 space-y-1'>
                  {isCareerSeasonDoneForClub ? (
                    <div className='grid grid-cols-1 gap-1'>
                      <button
                        onClick={onSimulateWeek || onSimulateAll}
                        className='cn-primary-cta w-full py-2 px-3 rounded-md text-[10px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                      >
                        <Dices size={14} className='text-[#060B19] stroke-[2.5] shrink-0' />
                        <span className='truncate'>
                          Simular Semana {currentWeek} {playableFixtures.length > 0
                            ? `(${playableFixtures.map(f => f.competicion === 'LIGA' ? 'Liga' : f.competicion === 'CHAMPIONS' ? 'Champions' : f.competicion === 'EUROPA_LEAGUE' ? 'Europa' : f.ronda).join(' + ')})`
                            : milestones.length > 0 ? `(${milestones[0].ronda})` : '(Continuar)'}
                        </span>
                      </button>
                      {onSimulateUntilNextMatch && (
                        <button
                          onClick={onSimulateUntilNextMatch}
                          className='w-full py-1.5 px-2.5 bg-slate-800/85 hover:bg-slate-700/85 text-slate-200 hover:text-white rounded-md text-[9.5px] font-bold uppercase tracking-wider active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 border border-amber-400/25 cursor-pointer'
                        >
                          <FastForward size={12} className='text-amber-400 shrink-0' />
                          <span className='truncate'>Completar Temporada Global</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className='grid grid-cols-1 gap-1'>
                      <button
                        onClick={onSimulateWeek || onSimulateAll}
                        className='cn-primary-cta w-full py-2 px-3 rounded-md text-[10px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                      >
                        <Dices size={14} className='text-[#060B19] stroke-[2.5] shrink-0' />
                        <span className='truncate'>
                          Simular Semana {currentWeek} {playableFixtures.length > 0 
                            ? `(${playableFixtures.map(f => f.competicion === 'LIGA' ? 'Liga' : f.competicion === 'CHAMPIONS' ? 'Champions' : f.competicion === 'EUROPA_LEAGUE' ? 'Europa' : f.ronda).join(' + ')})` 
                            : milestones.length > 0 ? `(${milestones[0].ronda})` : '(Continuar)'}
                        </span>
                      </button>

                      {onSimulateUntilNextMatch && (
                        <button
                          onClick={onSimulateUntilNextMatch}
                          className='w-full py-1.5 px-2.5 bg-slate-800/85 hover:bg-slate-700/85 text-slate-200 hover:text-white rounded-md text-[9.5px] font-bold uppercase tracking-wider active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 border border-sky-400/15 cursor-pointer'
                        >
                          <FastForward size={12} className='text-sky-400 shrink-0' />
                          <span className='truncate'>
                            {nextPlayableWeek && nextPlayableWeek > currentWeek
                              ? `Saltar al próximo partido (Sem. ${nextPlayableWeek})`
                              : 'Simular hasta mi próximo partido'}
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => onNewSeason()}
                  className='land:hidden shrink-0 w-full py-2 px-3 bg-gradient-to-r from-amber-400 to-yellow-500 text-[#060B19] rounded-md text-[10px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-colors flex items-center justify-center gap-1.5 border border-amber-200/60 shadow-lg cursor-pointer'
                >
                  <RotateCcw size={14} className='text-[#060B19] stroke-[2.5] shrink-0' />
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

              {/* EVENTOS DE LA SEMANA (SCROLL INTERNO COMPACTO) */}
              <div className='flex-1 min-h-0 fm-subpanel rounded-md p-1.5 flex flex-col gap-1 overflow-hidden shortland:flex-none shortland:overflow-visible'>
                <div className='shrink-0 flex items-center justify-between gap-2 text-[8.5px] font-black uppercase tracking-wider text-slate-400 px-0.5'>
                  <span className='truncate'>Eventos Semana {Math.min(42, currentWeek)}</span>
                  <button 
                    onClick={onOpenSeasonCalendar} 
                    className='text-sky-300 hover:text-sky-200 hover:underline flex items-center gap-0.5 shrink-0 text-[8.5px]'
                  >
                    <span>Calendario</span>
                    <ArrowRight size={9} />
                  </button>
                </div>
                <div className='flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar pr-0.5 space-y-1 shortland:flex-none shortland:max-h-[120px]'>
                  {weekData?.fixtures?.map((fix, idx) => (
                    <div 
                      key={fix.id || idx}
                      className={`px-2 py-1 rounded-sm border flex flex-col gap-0.5 ${
                        fix.competicion === 'CHAMPIONS'
                          ? 'bg-blue-950/45 border-blue-500/30 text-blue-100'
                          : fix.competicion === 'EUROPA_LEAGUE'
                          ? 'bg-amber-950/45 border-amber-500/30 text-amber-100'
                          : (fix.competicion === 'MUNDIAL' || (fix.competicion as string) === 'SELECCIONES')
                          ? 'bg-cyan-950/45 border-cyan-500/30 text-cyan-100'
                          : 'bg-emerald-950/45 border-emerald-500/30 text-emerald-100'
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
                            {fix.title || fix.ronda}
                          </span>
                        </div>
                        <div className='flex items-center gap-1 shrink-0'>
                          {getFixtureBadge(fix)}
                        </div>
                      </div>
                    </div>
                  ))}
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

          {/* COLUMNA DERECHA: COPAS INTERNACIONALES + 8 LIGAS NACIONALES */}
          <div className='land:col-span-7 land:h-full flex flex-col gap-1.5 min-h-0 overflow-hidden shortland:h-auto shortland:flex-none shortland:overflow-visible'>
            <div className='shrink-0 fm-panel backdrop-blur-xl rounded-lg p-1.5 grid grid-cols-3 gap-1.5'>
              <button
                onClick={() => { 
                  setActiveCompId('C1'); setCompView('main'); setView('competition'); 
                }}
                className='p-1.5 rounded-md border transition-all flex items-center gap-1.5 text-left group bg-gradient-to-r from-blue-950/65 to-slate-900/90 border-blue-500/35 hover:border-blue-400/75 active:scale-[0.98] cursor-pointer min-w-0'
                title={isChampionsDate ? 'Champions League: Jornada disponible' : `Champions League: Próxima jornada en Semana ${nextClWeek}`}
              >
                <div className='w-6 h-6 sm:w-7 sm:h-7 rounded-sm bg-white border border-slate-200/90 flex items-center justify-center shadow-sm p-0.5 shrink-0'>
                  <CompetitionLogo compId="C1" size={18} showBackground={false} />
                </div>
                <div className='min-w-0 flex-1'>
                  <h4 className='text-[9.5px] sm:text-[10px] font-black uppercase italic text-white truncate'>
                    Champions
                  </h4>
                  <span className={`text-[8px] font-black uppercase px-1 py-0.2 rounded-sm border truncate inline-block max-w-full mt-0.5 ${
                    career?.active && careerPlaysCl
                      ? 'bg-blue-500/30 text-blue-200 border-blue-300/50'
                      : isChampionsDate
                        ? 'bg-blue-500/25 text-blue-300 border-blue-400/30'
                        : 'bg-blue-950/60 text-blue-300/85 border-blue-500/30'
                  }`}>
                    {clFinished
                      ? 'Finalizada'
                      : career?.active
                        ? (careerPlaysCl
                            ? `Tu Club · ${isChampionsDate ? (comps['C1']?.phase === 'groups' ? 'Grupos' : (comps['C1']?.phase || 'Fecha')) : `Sem. ${nextClWeek}`}`
                            : `Global · ${isChampionsDate ? (comps['C1']?.phase === 'groups' ? 'Grupos' : (comps['C1']?.phase || 'Fecha')) : `Sem. ${nextClWeek}`}`)
                        : isChampionsDate
                          ? (comps['C1']?.phase === 'groups' ? 'Grupos' : (comps['C1']?.phase || 'Jugar'))
                          : `Sem. ${nextClWeek}`}
                  </span>
                </div>
              </button>

              <button
                onClick={() => { 
                  setActiveCompId('C3'); setCompView('main'); setView('competition'); 
                }}
                className='p-1.5 rounded-md border transition-all flex items-center gap-1.5 text-left group bg-gradient-to-r from-amber-950/65 to-slate-900/90 border-amber-500/35 hover:border-amber-400/75 active:scale-[0.98] cursor-pointer min-w-0'
                title={uelFinished ? 'Europa League finalizada' : isEuropaDate ? 'Europa League: Ronda disponible' : `Europa League: Próxima eliminatoria en Semana ${nextUelWeek}`}
              >
                <div className='w-6 h-6 sm:w-7 sm:h-7 rounded-sm bg-white border border-slate-200/90 flex items-center justify-center shadow-sm p-0.5 shrink-0'>
                  <CompetitionLogo compId="C3" size={18} showBackground={false} />
                </div>
                <div className='min-w-0 flex-1'>
                  <h4 className='text-[9.5px] sm:text-[10px] font-black uppercase italic text-white truncate'>
                    Europa League
                  </h4>
                  <span className={`text-[8px] font-black uppercase px-1 py-0.2 rounded-sm border truncate inline-block max-w-full mt-0.5 ${
                    career?.active && careerPlaysUel
                      ? 'bg-amber-500/30 text-amber-200 border-amber-300/50'
                      : isEuropaDate
                        ? 'bg-amber-500/25 text-amber-300 border-amber-400/30'
                        : 'bg-amber-950/60 text-amber-300/85 border-amber-500/30'
                  }`}>
                    {uelFinished
                      ? 'Finalizada'
                      : career?.active
                        ? (careerPlaysUel
                            ? `Tu Club · ${isEuropaDate ? (comps['C3']?.phase === 'Dieciseisavos' ? '1/16' : (comps['C3']?.phase || 'Fecha')) : `Sem. ${nextUelWeek}`}`
                            : `Global · ${isEuropaDate ? (comps['C3']?.phase === 'Dieciseisavos' ? '1/16' : (comps['C3']?.phase || 'Fecha')) : `Sem. ${nextUelWeek}`}`)
                        : isEuropaDate
                          ? (comps['C3']?.phase === 'Dieciseisavos' ? '1/16 Final' : (comps['C3']?.phase || 'Jugar'))
                          : `Sem. ${nextUelWeek}`}
                  </span>
                </div>
              </button>

              <button
                onClick={() => { setActiveCompId('C2'); setCompView('main'); setView('competition'); }}
                className='p-1.5 bg-gradient-to-r from-sky-950/65 to-slate-900/90 rounded-md border border-sky-500/35 hover:border-sky-400/75 active:scale-[0.98] transition-all flex items-center gap-1.5 text-left group cursor-pointer min-w-0'
              >
                <div className='w-6 h-6 sm:w-7 sm:h-7 rounded-sm bg-white border border-slate-200/90 flex items-center justify-center shadow-sm p-0.5 shrink-0'>
                  <CompetitionLogo compId="C2" size={18} showBackground={false} />
                </div>
                <div className='min-w-0 flex-1'>
                  <h4 className='text-[9.5px] sm:text-[10px] font-black uppercase italic text-white truncate'>
                    Copa Mundial
                  </h4>
                  <span className='text-[8px] font-black uppercase px-1 py-0.2 rounded-sm bg-sky-500/25 text-sky-300 border border-sky-400/30 truncate inline-block max-w-full mt-0.5'>
                    {comps['C2']?.showWinner || comps['C2']?.phase === 'Terminado'
                      ? 'Finalizado'
                      : (comps['C2']?.phase === 'groups' ? 'Grupos' : (comps['C2']?.phase || '32 Países'))}
                  </span>
                </div>
              </button>
            </div>

            <section className='flex-1 min-h-0 fm-panel backdrop-blur-xl rounded-lg p-2 flex flex-col gap-1.5 overflow-hidden shortland:flex-none shortland:overflow-visible'>
              <div className='shrink-0 flex items-center justify-between px-0.5'>
                <div className='flex items-center gap-1.5'>
                  <ShieldIcon size={12} className='text-sky-300' />
                  <h3 className='text-[10px] font-black uppercase italic text-white tracking-wide'>
                    Ligas Nacionales (8 Ligas · 1ª y 2ª Div.)
                  </h3>
                </div>
              </div>

              <div className='flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar pr-0.5 grid grid-cols-2 gap-1 sm:gap-1.5 content-start shortland:flex-none shortland:overflow-visible'>
                {leagues.map(({ id, name }) => {
                  const comp = comps[id];
                  if (!comp) return null;
                  const isConf = comp.teams && comp.teams.length > 0;
                  const isPending = pending.includes(id);
                  const finished = leagueSeasonOver(comp);

                  return (
                    <div
                      key={id}
                      className={`p-1.5 rounded-md bg-slate-900/75 border flex items-center justify-between gap-1 transition-all ${
                        isPending ? 'border-amber-500/45 bg-amber-950/15' : 'border-white/15 hover:border-sky-400/40'
                      }`}
                    >
                      <button
                        onClick={() => { setActiveCompId(id); setCompView('main'); setView('competition'); }}
                        className='flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer'
                      >
                        <div className='shrink-0 flex items-center justify-center w-6 h-6 rounded-sm bg-white border border-slate-200/90 shadow-sm p-0.5'>
                          <CompetitionLogo compId={id} size={16} showBackground={false} />
                        </div>
                        <div className='min-w-0'>
                          <h4 className='text-[9px] sm:text-[10px] font-black uppercase italic text-white truncate leading-tight'>
                            {comp.name || name}
                          </h4>
                          <p className={`text-[8px] font-bold uppercase tracking-wider truncate ${
                            finished ? 'text-blue-400' : isPending ? 'text-amber-400' : 'text-slate-400'
                          }`}>
                            {isConf ? leagueProgressLabel(comp, globalMatchday) : 'No Inicializada'}
                          </p>
                        </div>
                      </button>

                      {isPending ? (
                        <button
                          onClick={() => onSimulateLeague && onSimulateLeague(id)}
                          className='shrink-0 px-1.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-sm text-[8.5px] font-black uppercase italic tracking-wider active:scale-95 transition-colors flex items-center gap-0.5 border border-white/15 cursor-pointer'
                        >
                          <Dices size={10} className='text-sky-300 shrink-0' />
                          <span>Sim</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => { setActiveCompId(id); setCompView('main'); setView('competition'); }}
                          aria-label={`Entrar a ${comp.name || name}`}
                          className='shrink-0 w-5 h-5 rounded-sm bg-white/10 hover:bg-sky-500/25 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer'
                        >
                          <ArrowRight size={11} />
                        </button>
                      )}
                    </div>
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
