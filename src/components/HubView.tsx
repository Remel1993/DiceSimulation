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

  // Sincronización robusta de la semana actual con el calendario oficial
  const currentWeek = useMemo(() => {
    if (allLeaguesFinished && championsFinished && rawCurrentWeek >= 41) {
      return 42;
    }
    return Math.min(42, Math.max(1, rawCurrentWeek));
  }, [allLeaguesFinished, championsFinished, rawCurrentWeek]);

  const weekData = useMemo(() => getSemanaCalendario(currentWeek) || SEASON_CALENDAR_42_WEEKS[0], [currentWeek]);
  const isChampionsDate = isChampionsMatchWeek(currentWeek) || (allLeaguesFinished && currentWeek <= 41 && !comps['C1']?.showWinner && comps['C1']?.phase !== 'Terminado');
  const nextClWeek = getNextChampionsWeek(currentWeek);
  const isEuropaDate = isEuropaLeagueMatchWeek(currentWeek) || (allLeaguesFinished && currentWeek <= 39 && !comps['C3']?.showWinner && comps['C3']?.phase !== 'Terminado');
  const nextUelWeek = getNextEuropaLeagueWeek(currentWeek);
  const isWcDate = isWorldCupMatchWeek(currentWeek) || (allLeaguesFinished && currentWeek >= 41 && !comps['C2']?.showWinner && comps['C2']?.phase !== 'Terminado');
  const nextWcWeek = getNextWorldCupWeek(currentWeek);
  const marketWindow = useMemo(() => getTransferMarketWindow(currentWeek), [currentWeek]);
  const hasWorldCupActive = Boolean(comps?.['C2']?.teams?.length && !comps?.['C2']?.showWinner && comps?.['C2']?.phase !== 'Terminado');
  const nextPlayableWeek = useMemo(() => findNextPlayableWeek(currentWeek, {
    careerActive: Boolean(career?.active),
    careerDivisionFinished: Boolean(careerDivisionFinished),
    careerPlaysCl: Boolean(careerPlaysCl),
    careerPlaysUel: Boolean(careerPlaysUel),
    hasWorldCupActive
  }), [currentWeek, career?.active, careerDivisionFinished, careerPlaysCl, careerPlaysUel, hasWorldCupActive]);
  const isCareerSeasonDoneForClub = Boolean(career?.active && careerDivisionFinished && !careerPlaysCl && !careerPlaysUel);
  const isGlobalSeasonOver = rawCurrentWeek > 42 || (allLeaguesFinished && championsFinished) || (currentWeek >= 42 && allLeaguesFinished);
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
    <div className='h-full min-h-0 flex flex-col px-2 sm:px-3 py-1.5 sm:py-2 gap-1.5 sm:gap-2 overflow-hidden'>
      {/* BARRA SUPERIOR COMPACTA ESTILO FTS / FOOTBALL MANAGER */}
      <header className='shrink-0 fm-panel backdrop-blur-xl rounded-xl sm:rounded-2xl px-2.5 py-1.5 flex items-center justify-between gap-2'>
        <div className='flex items-center gap-2 min-w-0'>
          <div className='w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-[#060B19] shadow-md shrink-0'>
            <Dices size={15} strokeWidth={2.5} />
          </div>
          <div className='min-w-0'>
            <div className='flex items-center gap-1.5 flex-wrap'>
              <h1 className='text-xs sm:text-sm font-black uppercase italic tracking-tight text-white leading-none'>
                DICE FOOTBALL
              </h1>
              <span className='text-[8.5px] sm:text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-400/30 tabular-nums'>
                T.{seasonState?.season || 1}
              </span>
              <span className='text-[9px] font-bold uppercase tracking-wider text-slate-300 tabular-nums'>
                Sem. {Math.min(42, currentWeek)}/42
              </span>
              {marketWindow.isOpen && (
                <span className='hidden sm:inline-block text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400/35'>
                  Mercado {marketWindow.shortLabel}
                </span>
              )}
            </div>
            <p className='hidden sm:flex text-[9px] text-slate-400 font-bold uppercase tracking-wider mt-0.5 items-center gap-1'>
              <Sparkles size={9} className='text-sky-400 shrink-0' />
              <span className='truncate'>{weekData?.mes || 'Agosto'} · UEFA Champions & World Leagues · Offline</span>
            </p>
          </div>
        </div>

        <div className='flex items-center gap-1 sm:gap-1.5 shrink-0'>
          <PWAInstallButton />
          <button
            onClick={onOpenSeasonCalendar}
            title="Abrir Calendario Oficial de 42 Semanas"
            aria-label="Calendario"
            className='px-2 py-1.5 rounded-lg sm:rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-sky-200 hover:text-white text-[9.5px] font-black uppercase italic tracking-wider flex items-center gap-1 active:scale-95 transition-all cursor-pointer'
          >
            <Calendar size={12} />
            <span className='hidden sm:inline'>Calendario</span>
          </button>
          <button
            onClick={() => setView('archive')}
            aria-label="Historial"
            className='px-2 py-1.5 rounded-lg sm:rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 hover:text-white text-[9.5px] font-black uppercase italic tracking-wider flex items-center gap-1 active:scale-95 transition-all cursor-pointer'
          >
            <History size={12} />
            <span className='hidden sm:inline'>Historial</span>
          </button>
          <button
            onClick={() => setView('rules')}
            aria-label="Reglas"
            className='px-2 py-1.5 rounded-lg sm:rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-white/15 text-slate-200 hover:text-white text-[9.5px] font-black uppercase italic tracking-wider flex items-center gap-1 active:scale-95 transition-all cursor-pointer'
          >
            <Info size={12} />
            <span className='hidden sm:inline'>Reglas</span>
          </button>
        </div>
      </header>

      {/* COCKPIT DE JUEGO FIJO 100dvh (SIN SCROLL GLOBAL) */}
      <div className='flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-1.5 sm:gap-2 overflow-hidden'>
        {/* COLUMNA IZQUIERDA (5/12): MODO CARRERA DT + CENTRO DE JORNADA */}
        <div className='md:col-span-5 flex flex-col gap-1.5 sm:gap-2 min-h-0 overflow-hidden'>
          {/* MODO CARRERA DT COMPACTO */}
          <button
            onClick={onOpenCareer}
            className='shrink-0 w-full px-2.5 py-2 bg-gradient-to-r from-[#0E1730]/95 via-[#132248]/90 to-sky-950/70 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-sky-400/35 flex items-center justify-between hover:border-sky-300/70 hover:shadow-[0_0_22px_rgba(56,189,248,0.2)] active:scale-[0.98] transition-all group text-left cursor-pointer'
          >
            <div className='flex items-center gap-2 min-w-0'>
              <div className='w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-300 shrink-0 shadow-inner'>
                <Briefcase size={15} />
              </div>
              <div className='min-w-0'>
                <div className='flex items-center gap-1.5'>
                  <h3 className='text-[11px] font-black uppercase italic text-white tracking-wide truncate'>Modo Carrera DT</h3>
                  <span className='text-[8.5px] font-black uppercase tracking-wider text-sky-300'>· Oficial</span>
                </div>
                <p className='text-[9.5px] text-slate-300 font-bold uppercase tracking-wider truncate'>
                  {career?.active
                    ? `${career.manager} · Rep. ${career.reputation} pts`
                    : 'Crea tu DT y asciende desde 2ª Div'}
                </p>
              </div>
            </div>
            <div className='w-6 h-6 rounded-full bg-sky-400/15 border border-sky-400/30 flex items-center justify-center text-sky-300 group-hover:bg-sky-400 group-hover:text-[#060B19] transition-all shrink-0 ml-1.5'>
              <ArrowRight size={12} />
            </div>
          </button>

          {/* PANEL DE CONTROL DE TEMPORADA / SEMANA ACTUAL */}
          <section className='flex-1 min-h-0 fm-panel backdrop-blur-xl rounded-xl sm:rounded-2xl p-2 sm:p-2.5 flex flex-col gap-1.5 overflow-hidden'>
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
                className='w-7 h-7 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 flex items-center justify-center text-sky-300 hover:text-white shrink-0 active:scale-95 transition-all'
              >
                <Calendar size={13} />
              </button>
            </div>

            {/* BOTÓN PRINCIPAL DE ACCIÓN */}
            {!isGlobalSeasonOver ? (
              <div className='shrink-0 space-y-1'>
                {isCareerSeasonDoneForClub ? (
                  <>
                    <button
                      onClick={() => onNewSeason()}
                      className='w-full py-2 px-3 bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-[#060B19] rounded-xl text-[10.5px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-colors flex items-center justify-center gap-1.5 border border-amber-200/60 shadow-lg cursor-pointer'
                    >
                      <RotateCcw size={13} className='text-[#060B19] stroke-[2.5] shrink-0' />
                      <span className='truncate'>Iniciar Temporada {seasonState?.season ? seasonState.season + 1 : 2}</span>
                    </button>
                    <div className='grid grid-cols-2 gap-1.5'>
                      <button
                        onClick={onSimulateWeek || onSimulateAll}
                        className='py-1.5 px-2 bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 hover:text-white rounded-xl text-[9.5px] font-bold uppercase tracking-wider active:scale-[0.98] transition-all flex items-center justify-center gap-1 border border-sky-400/15 cursor-pointer'
                      >
                        <Dices size={11} className='text-sky-400 shrink-0' />
                        <span className='truncate'>Sim. Sem. {currentWeek}</span>
                      </button>
                      {onSimulateUntilNextMatch && (
                        <button
                          onClick={onSimulateUntilNextMatch}
                          className='py-1.5 px-2 bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 hover:text-white rounded-xl text-[9.5px] font-bold uppercase tracking-wider active:scale-[0.98] transition-all flex items-center justify-center gap-1 border border-sky-400/15 cursor-pointer'
                        >
                          <FastForward size={11} className='text-amber-400 shrink-0' />
                          <span className='truncate'>Cerrar Temp.</span>
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <div className='grid grid-cols-1 gap-1'>
                    <button
                      onClick={onSimulateWeek || onSimulateAll}
                      className='cn-primary-cta w-full py-2 px-3 rounded-xl text-[10.5px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 cursor-pointer'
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
                        className='w-full py-1.5 px-2.5 bg-slate-800/85 hover:bg-slate-700/85 text-slate-200 hover:text-white rounded-xl text-[9.5px] font-bold uppercase tracking-wider active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 border border-sky-400/15 hover:border-sky-400/35 cursor-pointer'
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
                className='shrink-0 w-full py-2 px-3 bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-[#060B19] rounded-xl text-[10.5px] font-black uppercase italic tracking-wider active:scale-[0.98] transition-colors flex items-center justify-center gap-1.5 border border-amber-200/60 shadow-lg cursor-pointer'
              >
                <RotateCcw size={14} className='text-[#060B19] stroke-[2.5] shrink-0' />
                <span className='truncate'>Iniciar Temporada {seasonState?.season ? seasonState.season + 1 : 2}</span>
              </button>
            )}

            {/* EVENTOS DE LA SEMANA (SCROLL INTERNO COMPACTO) */}
            <div className='flex-1 min-h-0 fm-subpanel rounded-xl p-1.5 sm:p-2 flex flex-col gap-1 overflow-hidden'>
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
              <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-0.5 space-y-1'>
                {weekData?.fixtures?.map((fix, idx) => (
                  <div 
                    key={fix.id || idx}
                    className={`px-2 py-1 rounded-lg border flex flex-col gap-0.5 ${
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
                        <span className='font-black uppercase tracking-wider text-[8px] px-1 py-0.2 rounded bg-black/50 border border-white/10 shrink-0'>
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
                    className={`flex-1 h-1.5 rounded-full transition-all ${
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

        {/* COLUMNA DERECHA (7/12): TORNEOS INTERNACIONALES + 8 LIGAS NACIONALES SIEMPRE VISIBLES */}
        <div className='md:col-span-7 flex flex-col gap-1.5 sm:gap-2 min-h-0 overflow-hidden'>
          {/* TORNEOS INTERNACIONALES (3 TARJETAS COMPACTAS HORIZONTALES) */}
          <div className='shrink-0 fm-panel backdrop-blur-xl rounded-xl sm:rounded-2xl p-1.5 grid grid-cols-3 gap-1.5'>
            {/* Champions League */}
            <button
              onClick={() => { 
                setActiveCompId('C1'); setCompView('main'); setView('competition'); 
              }}
              className='p-1.5 sm:p-2 rounded-xl border transition-all flex items-center gap-1.5 sm:gap-2 text-left group bg-gradient-to-r from-blue-950/60 to-slate-900/85 border-blue-500/35 hover:border-blue-400/70 active:scale-[0.98] cursor-pointer min-w-0'
              title={isChampionsDate ? 'Champions League: Jornada disponible' : `Champions League: Próxima jornada en Semana ${nextClWeek}`}
            >
              <div className='w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white border border-slate-200/90 flex items-center justify-center shadow-sm p-0.5 shrink-0'>
                <CompetitionLogo compId="C1" size={20} showBackground={false} />
              </div>
              <div className='min-w-0 flex-1'>
                <h4 className='text-[9.5px] sm:text-[10.5px] font-black uppercase italic text-white truncate'>
                  Champions
                </h4>
                <span className={`text-[8px] sm:text-[8.5px] font-black uppercase px-1 py-0.2 rounded border truncate inline-block max-w-full mt-0.5 ${
                  career?.active && careerPlaysCl
                    ? 'bg-blue-500/30 text-blue-200 border-blue-300/50'
                    : isChampionsDate
                      ? 'bg-blue-500/25 text-blue-300 border-blue-400/30'
                      : 'bg-blue-950/60 text-blue-300/85 border-blue-500/30'
                }`}>
                  {career?.active
                    ? (careerPlaysCl
                        ? `Tu Club · ${isChampionsDate ? (comps['C1']?.phase === 'groups' ? 'Grupos' : (comps['C1']?.phase || 'Fecha')) : `Sem. ${nextClWeek}`}`
                        : `Global · ${isChampionsDate ? (comps['C1']?.phase === 'groups' ? 'Grupos' : (comps['C1']?.phase || 'Fecha')) : `Sem. ${nextClWeek}`}`)
                    : isChampionsDate
                      ? (comps['C1']?.phase === 'groups' ? 'Grupos' : (comps['C1']?.phase || 'Jugar'))
                      : `Sem. ${nextClWeek}`}
                </span>
              </div>
            </button>

            {/* UEFA Europa League */}
            <button
              onClick={() => { 
                setActiveCompId('C3'); setCompView('main'); setView('competition'); 
              }}
              className='p-1.5 sm:p-2 rounded-xl border transition-all flex items-center gap-1.5 sm:gap-2 text-left group bg-gradient-to-r from-amber-950/60 to-slate-900/85 border-amber-500/35 hover:border-amber-400/70 active:scale-[0.98] cursor-pointer min-w-0'
              title={isEuropaDate ? 'Europa League: Ronda disponible' : `Europa League: Próxima eliminatoria en Semana ${nextUelWeek}`}
            >
              <div className='w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white border border-slate-200/90 flex items-center justify-center shadow-sm p-0.5 shrink-0'>
                <CompetitionLogo compId="C3" size={20} showBackground={false} />
              </div>
              <div className='min-w-0 flex-1'>
                <h4 className='text-[9.5px] sm:text-[10.5px] font-black uppercase italic text-white truncate'>
                  Europa League
                </h4>
                <span className={`text-[8px] sm:text-[8.5px] font-black uppercase px-1 py-0.2 rounded border truncate inline-block max-w-full mt-0.5 ${
                  career?.active && careerPlaysUel
                    ? 'bg-amber-500/30 text-amber-200 border-amber-300/50'
                    : isEuropaDate
                      ? 'bg-amber-500/25 text-amber-300 border-amber-400/30'
                      : 'bg-amber-950/60 text-amber-300/85 border-amber-500/30'
                }`}>
                  {career?.active
                    ? (careerPlaysUel
                        ? `Tu Club · ${isEuropaDate ? (comps['C3']?.phase === 'Dieciseisavos' ? '1/16' : (comps['C3']?.phase || 'Fecha')) : `Sem. ${nextUelWeek}`}`
                        : `Global · ${isEuropaDate ? (comps['C3']?.phase === 'Dieciseisavos' ? '1/16' : (comps['C3']?.phase || 'Fecha')) : `Sem. ${nextUelWeek}`}`)
                    : isEuropaDate
                      ? (comps['C3']?.phase === 'Dieciseisavos' ? '1/16 Final' : (comps['C3']?.phase || 'Jugar'))
                      : `Sem. ${nextUelWeek}`}
                </span>
              </div>
            </button>

            {/* Copa del Mundo */}
            <button
              onClick={() => { setActiveCompId('C2'); setCompView('main'); setView('competition'); }}
              className='p-1.5 sm:p-2 bg-gradient-to-r from-sky-950/60 to-slate-900/85 rounded-xl border border-sky-500/35 hover:border-sky-400/70 active:scale-[0.98] transition-all flex items-center gap-1.5 sm:gap-2 text-left group cursor-pointer min-w-0'
            >
              <div className='w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white border border-slate-200/90 flex items-center justify-center shadow-sm p-0.5 shrink-0'>
                <CompetitionLogo compId="C2" size={20} showBackground={false} />
              </div>
              <div className='min-w-0 flex-1'>
                <h4 className='text-[9.5px] sm:text-[10.5px] font-black uppercase italic text-white truncate'>
                  Copa Mundial
                </h4>
                <span className='text-[8px] sm:text-[8.5px] font-black uppercase px-1 py-0.2 rounded bg-sky-500/25 text-sky-300 border border-sky-400/30 truncate inline-block max-w-full mt-0.5'>
                  {comps['C2']?.showWinner || comps['C2']?.phase === 'Terminado'
                    ? 'Finalizado'
                    : (comps['C2']?.phase === 'groups' ? 'Grupos' : (comps['C2']?.phase || '32 Países'))}
                </span>
              </div>
            </button>
          </div>

          {/* LIGAS NACIONALES (SIEMPRE VISIBLES EN CUADRÍCULA COMPACTA 2x4 CON SCROLL INTERNO SEGURO) */}
          <section className='flex-1 min-h-0 fm-panel backdrop-blur-xl rounded-xl sm:rounded-2xl p-2 flex flex-col gap-1.5 overflow-hidden'>
            <div className='shrink-0 flex items-center justify-between px-0.5'>
              <div className='flex items-center gap-1.5'>
                <ShieldIcon size={13} className='text-sky-300' />
                <h3 className='text-[10px] sm:text-[11px] font-black uppercase italic text-white tracking-wide'>
                  Ligas Nacionales (8 Ligas · 1ª y 2ª Div.)
                </h3>
              </div>
            </div>

            <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-0.5 grid grid-cols-2 gap-1 sm:gap-1.5 content-start'>
              {leagues.map(({ id, name }) => {
                const comp = comps[id];
                if (!comp) return null;
                const isConf = comp.teams && comp.teams.length > 0;
                const isPending = pending.includes(id);
                const finished = leagueSeasonOver(comp);

                return (
                  <div
                    key={id}
                    className={`p-1.5 sm:p-2 rounded-xl bg-slate-900/65 border flex items-center justify-between gap-1 sm:gap-1.5 transition-all ${
                      isPending ? 'border-amber-500/45 bg-amber-950/15' : 'border-white/10 hover:border-sky-400/35'
                    }`}
                  >
                    <button
                      onClick={() => { setActiveCompId(id); setCompView('main'); setView('competition'); }}
                      className='flex items-center gap-1 sm:gap-2 min-w-0 flex-1 text-left cursor-pointer'
                    >
                      <div className='shrink-0 flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-white border border-slate-200/90 shadow-sm p-0.5'>
                        <CompetitionLogo compId={id} size={16} showBackground={false} />
                      </div>
                      <div className='min-w-0'>
                        <h4 className='text-[9px] sm:text-[10.5px] font-black uppercase italic text-white truncate leading-tight'>
                          {comp.name || name}
                        </h4>
                        <p className={`text-[8px] sm:text-[9px] font-bold uppercase tracking-wider truncate ${
                          finished ? 'text-blue-400' : isPending ? 'text-amber-400' : 'text-slate-400'
                        }`}>
                          {isConf ? leagueProgressLabel(comp, globalMatchday) : 'No Inicializada'}
                        </p>
                      </div>
                    </button>

                    {isPending ? (
                      <button
                        onClick={() => onSimulateLeague && onSimulateLeague(id)}
                        className='shrink-0 px-1.5 sm:px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg text-[8.5px] sm:text-[9px] font-black uppercase italic tracking-wider active:scale-95 transition-colors flex items-center gap-0.5 sm:gap-1 border border-white/15 cursor-pointer'
                      >
                        <Dices size={10} className='text-sky-300 shrink-0' />
                        <span>Sim</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => { setActiveCompId(id); setCompView('main'); setView('competition'); }}
                        aria-label={`Entrar a ${comp.name || name}`}
                        className='shrink-0 w-5 h-5 sm:w-6 sm:h-6 rounded-lg bg-white/10 hover:bg-sky-500/25 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer'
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

      {/* MILESTONE TOAST FLOTANTE INFERIOR */}
      <AnimatePresence>
        {milestoneToast && (
          <motion.div
            key={`${milestoneToast.week}-${milestoneToast.title}`}
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className='fixed bottom-3 right-3 z-50 w-[calc(100%-1.5rem)] max-w-md pointer-events-none'
          >
            <div
              className={`pointer-events-auto backdrop-blur-md rounded-2xl p-2.5 border shadow-2xl flex items-center justify-between gap-2.5 ${
                milestoneToast.isMarket
                  ? 'bg-gradient-to-r from-cyan-950/95 via-slate-900/95 to-emerald-950/95 border-cyan-400/50'
                  : 'bg-gradient-to-r from-amber-950/95 via-slate-900/95 to-amber-950/95 border-amber-500/40'
              }`}
            >
              <div className='flex items-center gap-2 min-w-0'>
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
                    milestoneToast.isMarket
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                  }`}
                >
                  {milestoneToast.isMarket ? <Briefcase size={15} /> : <Sparkles size={15} />}
                </div>
                <div className='min-w-0'>
                  <span
                    className={`text-[9px] font-black uppercase tracking-wider block ${
                      milestoneToast.isMarket ? 'text-cyan-300' : 'text-amber-400'
                    }`}
                  >
                    {milestoneToast.isMarket ? `Mercado · Semana ${milestoneToast.week}` : `Hito Semana ${milestoneToast.week}`}
                  </span>
                  <p className='text-[11px] font-black uppercase italic text-white truncate'>
                    {milestoneToast.title}
                  </p>
                  {milestoneToast.desc && (
                    <p className='text-[9.5px] font-medium text-slate-300 line-clamp-1'>
                      {milestoneToast.desc}
                    </p>
                  )}
                </div>
              </div>
              <div className='flex items-center gap-1.5 shrink-0'>
                {milestoneToast.isMarket && career?.active && (onOpenCareerMarket || onOpenCareer) && (
                  <button
                    type='button'
                    onClick={onOpenCareerMarket || onOpenCareer}
                    className='px-2.5 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-[9px] font-black uppercase italic tracking-wider transition-colors cursor-pointer'
                  >
                    Mercado
                  </button>
                )}
                {onDismissMilestoneToast && (
                  <button
                    type='button'
                    aria-label='Cerrar aviso semanal'
                    onClick={onDismissMilestoneToast}
                    className='p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors shrink-0 cursor-pointer'
                  >
                    <X size={14} />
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
