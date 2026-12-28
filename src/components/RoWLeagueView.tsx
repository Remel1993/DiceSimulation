import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Briefcase,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Flame,
  History,
  Home,
  Shield as ShieldIcon,
  TrendingDown,
  Trophy,
  X
} from 'lucide-react';
import { Shield, FormBadges } from '@/components/ui/GameUI';
import { CareerStandingsTable } from '@/components/CareerStandingsTable';
import { sortStandings } from '@/lib/leagueEngine';
import { getLocalFlagUrlForCode } from '@/lib/countries';
import {
  computeRoWLeagueAnalytics,
  getEuropeComparisonMeta,
  getLeagueNextScheduledWeek,
  resolveContextualStats,
  type ConfederationConfig,
  type RoWLeagueState,
  type RoWTeam
} from '@/lib/restOfWorld';

export interface RoWLeagueViewProps {
  league: RoWLeagueState;
  confedCfg: ConfederationConfig;
  userTeamId?: number | null;
  onStartCareerWithClub: (team: RoWTeam) => void;
  onOpenCareerMatch?: () => void;
}

type LeagueSubTab = 'overview' | 'table' | 'calendar' | 'results' | 'stats';

const FormDots: React.FC<{ form: Array<'W' | 'D' | 'L'> }> = ({ form }) => {
  if (form.length === 0) return <span className='text-[9px] text-slate-500'>—</span>;
  return (
    <div className='flex items-center justify-center gap-0.5'>
      {form.map((res, idx) => (
        <span
          key={idx}
          title={res === 'W' ? 'Victoria' : res === 'D' ? 'Empate' : 'Derrota'}
          className={`w-3.5 h-3.5 rounded-[3px] flex items-center justify-center text-[8px] font-black leading-none ${
            res === 'W'
              ? 'bg-emerald-500/90 text-[#041109]'
              : res === 'D'
                ? 'bg-amber-400/85 text-[#041109]'
                : 'bg-rose-500/85 text-white'
          }`}
        >
          {res === 'W' ? 'V' : res === 'D' ? 'E' : 'D'}
        </span>
      ))}
    </div>
  );
};

const FlagBadge: React.FC<{ code: string; label: string }> = ({ code, label }) => {
  const [failed, setFailed] = useState(false);
  const src = getLocalFlagUrlForCode(code);
  if (!src || failed) {
    return (
      <span className='inline-flex items-center justify-center w-6 h-4 rounded-[2px] bg-white/10 text-[8.5px] font-black text-emerald-200 uppercase shrink-0'>
        {code}
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={label}
      className='w-6 h-4 rounded-[2px] object-cover border border-white/20 shrink-0'
      onError={() => setFailed(true)}
    />
  );
};

export const RoWLeagueView: React.FC<RoWLeagueViewProps> = ({
  league,
  confedCfg,
  userTeamId = null,
  onStartCareerWithClub,
  onOpenCareerMatch
}) => {
  const [subTab, setSubTab] = useState<LeagueSubTab>('overview');
  const [tableMode, setTableMode] = useState<'official' | 'nerf'>('official');
  const [calendarRound, setCalendarRound] = useState<number>(() =>
    Math.min(Math.max(1, league.matchday + 1), Math.max(1, league.schedule.length))
  );
  const [resultsOffset, setResultsOffset] = useState(0);
  const [inspectedTeam, setInspectedTeam] = useState<RoWTeam | null>(null);

  const standings = useMemo(() => sortStandings(league.teams), [league.teams]);
  const analytics = useMemo(() => computeRoWLeagueAnalytics(league), [league]);
  const teamMap = useMemo(() => new Map(league.teams.map((t) => [t.id, t])), [league.teams]);
  const careerTableUi = useMemo(() => ({ Shield, FormBadges }), []);
  const adaptedCompForTable = useMemo(() => ({
    name: `${league.name} (${league.country})`,
    type: 'league',
    history: (league.history || []).map((rd) => ({
      round: rd.round,
      results: (rd.results || []).map((r) => ({
        hId: r.homeId,
        aId: r.awayId,
        homeId: r.homeId,
        awayId: r.awayId,
        sh: r.sh,
        sa: r.sa
      }))
    })),
    teams: league.teams
  }), [league]);

  const totalRounds = league.schedule.length;
  const isFinished = league.matchday >= totalRounds && totalRounds > 0;
  const nextWeek = getLeagueNextScheduledWeek(league);
  const avgOvr =
    league.teams.length > 0
      ? league.teams.reduce((s, t) => s + t.att + t.opp + t.def, 0) / league.teams.length
      : 0;
  const avgEuMeta = getEuropeComparisonMeta(0, 0, Math.round(avgOvr));
  const progressPct = totalRounds > 0 ? Math.min(100, Math.round((league.matchday / totalRounds) * 100)) : 0;

  const nextFixtures = !isFinished ? league.schedule[league.matchday] || [] : [];
  const safeResultsOffset = Math.max(0, Math.min(Math.max(0, league.history.length - 1), resultsOffset));
  const selectedHistoryRound = league.history[safeResultsOffset] || null;

  const clampedCalendarRound = Math.max(1, Math.min(Math.max(1, totalRounds), calendarRound));
  const calendarFixtures = league.schedule[clampedCalendarRound - 1] || [];
  const calendarHistory = league.history.find((h) => h.round === clampedCalendarRound) || null;

  const inspectedAnalytics = inspectedTeam ? analytics.byTeamId[inspectedTeam.id] : null;
  const inspectedPos = inspectedTeam ? standings.findIndex((t) => t.id === inspectedTeam.id) + 1 : 0;

  return (
    <div className='space-y-3'>
      {/* European-style League Header Card */}
      <div className='cn-match-hero rounded-xl p-3 sm:p-3.5 shadow-xl space-y-2.5'>
        <div className='flex flex-col md:flex-row md:items-center justify-between gap-2.5'>
          <div className='flex items-center gap-2.5 min-w-0'>
            <FlagBadge code={league.flagCode} label={league.country} />
            <div className='min-w-0'>
              <div className='flex flex-wrap items-center gap-2'>
                <h3 className='text-sm sm:text-base font-black uppercase italic tracking-wide text-white truncate'>
                  {league.name}
                </h3>
                <span className={`px-1.5 py-0.5 rounded border text-[9px] font-black uppercase whitespace-nowrap ${avgEuMeta.colorCls}`}>
                  Media {avgOvr.toFixed(1)} · {avgEuMeta.shortLabel} EU
                </span>
                {league.champion && (
                  <span className='inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/25 border border-amber-400/50 text-[9.5px] font-black uppercase text-amber-200'>
                    <Trophy size={11} /> Campeón: {league.champion}
                  </span>
                )}
              </div>
              <p className='text-[10px] font-bold text-emerald-300/90 tabular-nums mt-0.5'>
                {league.country} · Jornada {league.matchday}/{totalRounds} · {league.teams.length} clubes · Cupo {confedCfg.cupShortName}:{' '}
                {league.cupQuota} {league.cupQuota === 1 ? 'plaza' : 'plazas'}
                {nextWeek != null ? ` · Próx. Sem. ${nextWeek}` : ' · Temporada finalizada'}
              </p>
            </div>
          </div>

          {/* Read-only chronology info matching official calendar */}
          <div className='flex flex-wrap items-center gap-1.5 shrink-0'>
            <span className='h-8 px-2.5 rounded-md bg-black/45 border border-emerald-400/25 text-[9.5px] font-bold text-emerald-200 flex items-center gap-1.5'>
              <Calendar size={12} className='text-emerald-300 shrink-0' />
              {isFinished
                ? 'Temporada finalizada'
                : nextWeek != null
                  ? `Próx. fecha: Sem. ${nextWeek}`
                  : 'Sincronizado con calendario oficial'}
            </span>
            {userTeamId != null && onOpenCareerMatch && league.teams.some((t) => t.id === userTeamId) && !isFinished && (
              <button
                type='button'
                onClick={onOpenCareerMatch}
                className='h-8 px-2.5 rounded-md bg-amber-500/25 hover:bg-amber-500/35 border border-amber-400/60 text-amber-200 text-[10px] font-black uppercase italic tracking-wider flex items-center gap-1 cursor-pointer'
              >
                <Briefcase size={12} />
                <span>Ir a Mi Partido</span>
              </button>
            )}
          </div>
        </div>

        {/* Season Progress Bar */}
        <div className='flex items-center gap-2'>
          <div className='flex-1 h-1.5 rounded-full bg-black/50 overflow-hidden border border-white/10'>
            <div
              className='h-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-300'
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className='text-[9.5px] font-black text-emerald-300 tabular-nums shrink-0'>
            {progressPct}%
          </span>
        </div>

        {/* Sub-Navigation matching European League View */}
        <div className='flex items-center gap-1 overflow-x-auto custom-scrollbar pt-0.5'>
          {(
            [
              { id: 'overview', label: 'Resumen', icon: Home },
              { id: 'table', label: 'Tabla Completa', icon: BarChart3 },
              { id: 'calendar', label: 'Calendario', icon: Calendar },
              { id: 'results', label: 'Resultados', icon: History },
              { id: 'stats', label: 'Estadísticas', icon: Flame }
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                type='button'
                onClick={() => setSubTab(item.id)}
                className={`px-2.5 py-1.5 rounded-md text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 whitespace-nowrap cursor-pointer border transition-colors ${
                  active
                    ? 'bg-emerald-600/35 border-emerald-400 text-white'
                    : 'bg-black/30 border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Icon size={12} />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* OVERVIEW — European Split-Panel Layout (Matches CompetitionScreen.tsx!) */}
      {subTab === 'overview' && (
        <div className='grid grid-cols-1 lg:grid-cols-12 gap-3'>
          {/* LEFT: Next Round + Latest Round Results */}
          <div className='lg:col-span-6 space-y-3'>
            <section className='cn-stadium-panel rounded-lg p-2.5 border border-emerald-400/25 space-y-2'>
              <div className='flex items-center justify-between gap-2 pb-1.5 border-b border-white/10'>
                <h4 className='text-[10.5px] font-black uppercase italic tracking-wider text-amber-300 flex items-center gap-1.5'>
                  <Calendar size={12} />
                  {isFinished ? 'Temporada Completada' : `Próxima Jornada · J.${league.matchday + 1}`}
                </h4>
                <button
                  type='button'
                  onClick={() => setSubTab('calendar')}
                  className='rounded-sm border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 text-[8.5px] font-black uppercase text-sky-200 cursor-pointer'
                >
                  Calendario
                </button>
              </div>

              {isFinished ? (
                <div className='rounded-md bg-amber-500/10 border border-amber-400/35 p-3 text-center space-y-1'>
                  <Trophy size={20} className='mx-auto text-amber-300' />
                  <p className='text-xs font-black uppercase italic text-white'>
                    ¡Campeón: {league.champion}!
                  </p>
                  <p className='text-[9.5px] text-emerald-200/85'>
                    {league.cupQuota} {league.cupQuota === 1 ? 'equipo clasifica' : 'equipos clasifican'} a la próxima {confedCfg.cupName}.
                  </p>
                </div>
              ) : (
                <div className='space-y-1 max-h-[240px] overflow-y-auto custom-scrollbar pr-0.5'>
                  {nextFixtures.map((fx, i) => {
                    const h = teamMap.get(fx.homeId);
                    const a = teamMap.get(fx.awayId);
                    const isUserMatch = userTeamId != null && (fx.homeId === userTeamId || fx.awayId === userTeamId);
                    return (
                      <div
                        key={i}
                        className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-md border text-[10px] ${
                          isUserMatch
                            ? 'bg-[#064e3b]/70 border-emerald-400/50'
                            : 'bg-[#041109]/80 border-white/10'
                        }`}
                      >
                        <button
                          type='button'
                          onClick={() => h && setInspectedTeam(h)}
                          className='flex items-center gap-1.5 flex-1 min-w-0 text-left cursor-pointer hover:text-emerald-300'
                        >
                          {h && <Shield color1={h.color1} color2={h.color2} initial={h.name} size='xs' />}
                          <span className={`font-bold uppercase italic truncate ${fx.homeId === userTeamId ? 'text-amber-300' : 'text-white'}`}>
                            {h?.name}
                          </span>
                        </button>
                        <span className='px-1.5 py-0.5 rounded bg-black/60 border border-white/10 text-[9px] font-black text-slate-300 shrink-0 tabular-nums'>
                          {h?.att}/{h?.opp}/{h?.def} · {a?.att}/{a?.opp}/{a?.def}
                        </span>
                        <button
                          type='button'
                          onClick={() => a && setInspectedTeam(a)}
                          className='flex items-center justify-end gap-1.5 flex-1 min-w-0 text-right cursor-pointer hover:text-emerald-300'
                        >
                          <span className={`font-bold uppercase italic truncate ${fx.awayId === userTeamId ? 'text-amber-300' : 'text-white'}`}>
                            {a?.name}
                          </span>
                          {a && <Shield color1={a.color1} color2={a.color2} initial={a.name} size='xs' />}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Latest Results Card with Round Navigator */}
            <section className='cn-stadium-panel rounded-lg p-2.5 border border-emerald-400/25 space-y-2'>
              <div className='flex items-center justify-between gap-2 pb-1.5 border-b border-white/10'>
                <h4 className='text-[10.5px] font-black uppercase tracking-wider text-white'>
                  {selectedHistoryRound ? `Resultados · Jornada ${selectedHistoryRound.round}` : 'Último Resultado'}
                </h4>
                <div className='flex items-center gap-1'>
                  {league.history.length > 1 && (
                    <div className='flex items-center gap-0.5 bg-black/40 rounded-sm border border-white/10 px-0.5 py-0.5'>
                      <button
                        type='button'
                        disabled={safeResultsOffset <= 0}
                        onClick={() => setResultsOffset((v) => Math.max(0, v - 1))}
                        className='p-0.5 text-slate-200 disabled:opacity-30 cursor-pointer'
                      >
                        <ChevronLeft size={11} />
                      </button>
                      <span className='text-[8.5px] font-black text-slate-300 tabular-nums px-1'>
                        {safeResultsOffset + 1}/{league.history.length}
                      </span>
                      <button
                        type='button'
                        disabled={safeResultsOffset >= league.history.length - 1}
                        onClick={() => setResultsOffset((v) => Math.min(league.history.length - 1, v + 1))}
                        className='p-0.5 text-slate-200 disabled:opacity-30 cursor-pointer'
                      >
                        <ChevronRight size={11} />
                      </button>
                    </div>
                  )}
                  <button
                    type='button'
                    onClick={() => setSubTab('results')}
                    className='rounded-sm border border-yellow-400/35 bg-yellow-500/15 px-2 py-0.5 text-[8.5px] font-black uppercase text-yellow-200 cursor-pointer'
                  >
                    Todos
                  </button>
                </div>
              </div>

              {!selectedHistoryRound ? (
                <p className='text-[10px] italic text-slate-400 text-center py-3'>
                  Sin partidos jugados aún. Avanza en el calendario oficial de Carrera.
                </p>
              ) : (
                <div className='space-y-1 max-h-[210px] overflow-y-auto custom-scrollbar pr-0.5'>
                  {selectedHistoryRound.results.map((r, i) => {
                    const h = teamMap.get(r.homeId);
                    const a = teamMap.get(r.awayId);
                    const isUserMatch = userTeamId != null && (r.homeId === userTeamId || r.awayId === userTeamId);
                    return (
                      <div
                        key={i}
                        className={`flex items-center justify-between gap-2 px-2 py-1 rounded-sm border text-[10px] ${
                          isUserMatch
                            ? 'bg-emerald-500/15 border-emerald-400/45'
                            : 'bg-[#041109]/80 border-white/10'
                        }`}
                      >
                        <div className='flex items-center gap-1.5 flex-1 min-w-0'>
                          {h && <Shield color1={h.color1} color2={h.color2} initial={h.name} size='xs' />}
                          <span className={`font-bold uppercase italic truncate ${r.homeId === userTeamId ? 'text-amber-300' : 'text-slate-100'}`}>
                            {r.homeName}
                          </span>
                        </div>
                        <span className='px-2 py-0.5 rounded bg-black/70 border border-white/15 font-black italic text-white tabular-nums shrink-0'>
                          {r.sh} - {r.sa}
                        </span>
                        <div className='flex items-center justify-end gap-1.5 flex-1 min-w-0 text-right'>
                          <span className={`font-bold uppercase italic truncate ${r.awayId === userTeamId ? 'text-amber-300' : 'text-slate-100'}`}>
                            {r.awayName}
                          </span>
                          {a && <Shield color1={a.color1} color2={a.color2} initial={a.name} size='xs' />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* RIGHT: Live Compact Standings Sidebar (Exact European Layout!) */}
          <section className='lg:col-span-6 cn-stadium-panel rounded-lg p-2.5 border border-emerald-400/25 flex flex-col'>
            <div className='flex items-center justify-between gap-2 mb-1.5 pb-1 border-b border-white/10'>
              <h4 className='text-[10.5px] font-black uppercase text-slate-100 flex items-center gap-1.5'>
                <BarChart3 size={13} className='text-emerald-400' />
                Clasificación en Vivo
              </h4>
              <button
                type='button'
                onClick={() => setSubTab('table')}
                className='rounded-sm border border-sky-400/30 bg-sky-500/15 px-2 py-0.5 text-[8.5px] font-black uppercase text-sky-300 cursor-pointer'
              >
                Tabla Completa
              </button>
            </div>

            <div className='bg-[#0b1511]/88 rounded-lg border border-emerald-400/22 overflow-hidden flex-1 flex flex-col'>
              <div className='grid grid-cols-[30px_1fr_56px_26px_32px_36px] gap-1 px-2 py-2 bg-[#0a2215] border-b border-emerald-400/25 text-[9px] font-bold uppercase tracking-wider text-[#d9e4dd]'>
                <span className='text-center'>#</span>
                <span>Club</span>
                <span className='text-center'>Forma</span>
                <span className='text-center'>PJ</span>
                <span className='text-center'>DG</span>
                <span className='text-right text-amber-300'>PTS</span>
              </div>

              <div className='divide-y divide-white/[0.06] flex-1 max-h-[420px] overflow-y-auto custom-scrollbar'>
                {standings.map((t, i) => {
                  const rank = i + 1;
                  const qualifies = rank <= league.cupQuota;
                  const isUser = userTeamId != null && t.id === userTeamId;
                  const cAnalytics = analytics.byTeamId[t.id];
                  const dg = t.gf - t.ga;
                  const rowBg = isUser
                    ? 'bg-[#064e3b]/85'
                    : qualifies
                      ? 'bg-[#1a1a0e]/85 hover:bg-[#17211d]'
                      : i % 2 === 1
                        ? 'bg-[#121c18] hover:bg-[#17211d]'
                        : 'bg-[#0b1511] hover:bg-[#17211d]';
                  return (
                    <button
                      key={t.id}
                      type='button'
                      onClick={() => setInspectedTeam(t)}
                      className={`w-full grid grid-cols-[30px_1fr_56px_26px_32px_36px] items-center gap-1 px-2 py-1.5 text-left cursor-pointer transition-colors ${rowBg}`}
                    >
                      <div className='flex items-center justify-center gap-1'>
                        <span className={`w-[2.5px] h-3.5 rounded-full shrink-0 ${qualifies ? 'bg-amber-400' : 'bg-transparent'}`} />
                        <span className={`text-[10px] font-black tabular-nums w-[14px] text-right ${qualifies ? 'text-amber-300' : 'text-slate-400'}`}>
                          {rank}
                        </span>
                      </div>
                      <div className='flex items-center gap-1.5 min-w-0'>
                        <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' />
                        <span className={`text-[10px] font-bold uppercase truncate ${isUser ? 'text-amber-300' : 'text-white'}`}>
                          {t.name}
                        </span>
                        {rank === 1 && <Trophy size={9} className='text-amber-400 shrink-0 hidden sm:inline' />}
                        {isUser && <span className='text-[8px] font-black uppercase text-[#22c55e] shrink-0'>TÚ</span>}
                      </div>
                      <FormDots form={(cAnalytics?.form || []).slice(-3)} />
                      <span className='text-[9.5px] font-bold text-slate-200 text-center tabular-nums'>{t.p}</span>
                      <span className={`text-[9.5px] font-bold text-center tabular-nums ${dg > 0 ? 'text-emerald-300' : dg < 0 ? 'text-rose-300' : 'text-slate-400'}`}>
                        {dg > 0 ? `+${dg}` : dg}
                      </span>
                      <span className='text-[10.5px] font-black text-emerald-400 text-right tabular-nums'>{t.pts}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className='flex items-center justify-between gap-2 pt-2 mt-1.5 text-[9.5px] font-semibold text-slate-300'>
              <span className='flex items-center gap-1.5'>
                <span className='w-2 h-2 rounded-xs bg-amber-400 shrink-0' />
                <span className='font-bold text-white tabular-nums'>1º–{league.cupQuota}º</span>
                <span className='text-slate-400'>Clasifican a {confedCfg.cupName}</span>
              </span>
            </div>
          </section>
        </div>
      )}

      {/* FULL TABLE — Reuses EXACT CareerStandingsTable + toggle for Nerf MdC / Dirigir */}
      {subTab === 'table' && (() => {
        const focusIdx = userTeamId != null ? standings.findIndex((t) => t.id === userTeamId) : -1;
        const focusTeam = focusIdx >= 0 ? standings[focusIdx] : standings[0];
        const focusRank = focusIdx >= 0 ? focusIdx + 1 : standings.length > 0 ? 1 : 0;
        const focusLabel = focusIdx >= 0 ? 'Tu posición' : 'Líder actual';
        const focusAnalytics = focusTeam ? analytics.byTeamId[focusTeam.id] : null;
        const focusDg = focusTeam ? focusTeam.gf - focusTeam.ga : 0;
        const focusPpg = focusTeam && focusTeam.p > 0 ? (focusTeam.pts / focusTeam.p).toFixed(2) : '0.00';
        return (
          <div className='space-y-2.5'>
            <div className='flex items-center justify-between gap-2 px-1'>
              <div className='inline-flex items-center gap-1 p-0.5 rounded-md bg-[#041109]/90 border border-emerald-400/20'>
                <button
                  type='button'
                  onClick={() => setTableMode('official')}
                  className={`px-2.5 py-1 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider cursor-pointer transition-colors ${
                    tableMode === 'official'
                      ? 'bg-[#064e3b] text-emerald-200 border border-emerald-400/45'
                      : 'text-slate-300 border border-transparent hover:text-white'
                  }`}
                >
                  Tabla Oficial
                </button>
                <button
                  type='button'
                  onClick={() => setTableMode('nerf')}
                  className={`px-2.5 py-1 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider cursor-pointer transition-colors ${
                    tableMode === 'nerf'
                      ? 'bg-[#241c09] text-amber-200 border border-amber-400/45'
                      : 'text-slate-300 border border-transparent hover:text-white'
                  }`}
                >
                  Atributos / Nerf MdC
                </button>
              </div>
              <span className='hidden sm:inline text-[9.5px] font-semibold text-slate-400'>
                Pulsa un club para ver su detalle
              </span>
            </div>

            {tableMode === 'official' ? (
              <CareerStandingsTable
                comp={adaptedCompForTable}
                compId={`ROW_${confedCfg.id}_${league.code}`}
                standings={standings}
                teamId={userTeamId}
                isDiv2={false}
                div={1}
                currentMatchday={league.matchday}
                totalRoundsCount={totalRounds}
                ui={careerTableUi}
                rowConfig={{
                  cupQuota: league.cupQuota,
                  cupLabel: confedCfg.cupName,
                  flagCode: league.flagCode,
                  country: league.country
                }}
                onSelectTeam={(t) => {
                  const found = teamMap.get(t.id);
                  if (found) setInspectedTeam(found);
                }}
              />
            ) : (
            <div className='cn-stadium-panel rounded-xl border border-emerald-400/22 p-2.5 sm:p-3 space-y-2.5 shadow-xl'>
            {/* Resumen compacto de 3 tarjetas estilo CareerStandingsTable */}
            {focusTeam && (
              <div className='grid grid-cols-2 sm:grid-cols-3 gap-2'>
                <div className='bg-[#0b1511]/85 rounded-lg px-2.5 py-2 border border-white/[0.06] flex items-center justify-between gap-2'>
                  <div className='min-w-0'>
                    <p className='text-[9.5px] font-bold text-slate-400 uppercase tracking-wide leading-tight'>{focusLabel}</p>
                    <p className='text-[11px] font-black uppercase text-white truncate'>{focusTeam.name}</p>
                  </div>
                  <div className='text-right shrink-0'>
                    <span className={`text-base font-black italic tabular-nums leading-none ${focusRank <= league.cupQuota ? 'text-amber-300' : 'text-emerald-300'}`}>
                      {focusRank}º
                    </span>
                    <span className='block text-[9.5px] font-bold text-slate-300 tabular-nums'>{focusTeam.pts} pts</span>
                  </div>
                </div>

                <div className='bg-[#0b1511]/85 rounded-lg px-2.5 py-2 border border-white/[0.06] flex items-center justify-between gap-2'>
                  <div className='min-w-0'>
                    <p className='text-[9.5px] font-bold text-slate-400 uppercase tracking-wide leading-tight'>Balance</p>
                    <p className='text-xs font-black text-white tabular-nums whitespace-nowrap'>
                      <span className='text-emerald-300'>{focusTeam.w}V</span>
                      <span className='text-slate-500 mx-0.5'>·</span>
                      <span className='text-slate-300'>{focusTeam.d}E</span>
                      <span className='text-slate-500 mx-0.5'>·</span>
                      <span className='text-rose-300'>{focusTeam.l}D</span>
                    </p>
                  </div>
                  <div className='text-right shrink-0 tabular-nums'>
                    <p className='text-[11px] font-black text-slate-200'>{focusTeam.gf}:{focusTeam.ga}</p>
                    <p className={`text-[9.5px] font-black ${focusDg > 0 ? 'text-emerald-400' : focusDg < 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                      DG {focusDg > 0 ? `+${focusDg}` : focusDg}
                    </p>
                  </div>
                </div>

                <div className='col-span-2 sm:col-span-1 bg-[#0b1511]/85 rounded-lg px-2.5 py-2 border border-white/[0.06] flex items-center justify-between gap-2'>
                  <div className='min-w-0'>
                    <p className='text-[9.5px] font-bold text-slate-400 uppercase tracking-wide mb-0.5'>Últimos 5</p>
                    <FormDots form={focusAnalytics?.form || []} />
                  </div>
                  <div className='text-right shrink-0 tabular-nums'>
                    <p className='text-xs font-black text-sky-300'>{focusPpg}</p>
                    <p className='text-[9px] font-bold text-slate-400'>pts/part.</p>
                  </div>
                </div>
              </div>
            )}

            <div className='bg-[#0b1511]/88 rounded-lg border border-emerald-400/22 max-h-[60dvh] overflow-auto overscroll-x-contain custom-scrollbar relative pb-1'>
              <table className='w-full text-left border-collapse min-w-[820px]'>
                <thead className='sticky top-0 z-30 bg-[#0a2215]'>
                  <tr className='bg-[#0a2215] border-b border-emerald-400/25 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[#d9e4dd]'>
                    <th className='sticky top-0 left-0 z-50 bg-[#0a2215] px-1.5 py-2 w-[38px] min-w-[38px] text-center'>#</th>
                    <th className='sticky top-0 left-[38px] z-50 bg-[#0a2215] px-2 py-2 min-w-[190px] border-r border-white/10'>Club</th>
                    <th className='sticky top-0 z-30 bg-[#0a2215] px-1.5 py-2 text-center' title='Atributos en su liga interna'>Local</th>
                    <th className='sticky top-0 z-30 bg-[#0a2215] px-1.5 py-2 text-center' title='Atributos con nerf en Mundial de Clubes'>MdC</th>
                    <th className='sticky top-0 z-30 bg-[#0a2215] px-1.5 py-2 text-center'>Nivel EU</th>
                    <th className='sticky top-0 z-30 bg-[#0a2215] px-1.5 py-2 text-center'>PJ</th>
                    <th className='sticky top-0 z-30 bg-[#0a2215] px-1.5 py-2 text-center text-[#22c55e]'>G</th>
                    <th className='sticky top-0 z-30 bg-[#0a2215] px-1.5 py-2 text-center'>E</th>
                    <th className='sticky top-0 z-30 bg-[#0a2215] px-1.5 py-2 text-center text-rose-300'>P</th>
                    <th className='sticky top-0 z-30 bg-[#0a2215] px-2 py-2 text-center text-amber-300'>PTS</th>
                    <th className='sticky top-0 z-30 bg-[#0a2215] px-1.5 py-2 text-center'>DG</th>
                    <th className='sticky top-0 z-30 bg-[#0a2215] px-1.5 py-2 text-center'>GF</th>
                    <th className='sticky top-0 z-30 bg-[#0a2215] px-1.5 py-2 text-center'>GC</th>
                    <th className='sticky top-0 z-30 bg-[#0a2215] px-2 py-2 text-center min-w-[92px]'>Últ. 5</th>
                    <th className='sticky top-0 z-30 bg-[#0a2215] px-2 py-2 text-center'>Carrera</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-white/[0.06] text-[10.5px]'>
                  {standings.map((team, idx) => {
                    const rank = idx + 1;
                    const qualifies = rank <= league.cupQuota;
                    const isUser = userTeamId != null && team.id === userTeamId;
                    const euMeta = getEuropeComparisonMeta(team.att, team.opp, team.def);
                    const cwcStats = resolveContextualStats(team, 'clubWorldCup');
                    const cAnalytics = analytics.byTeamId[team.id];
                    const dg = team.gf - team.ga;
                    const stickyBg = isUser
                      ? 'bg-[#064e3b]'
                      : qualifies
                        ? 'bg-[#1a1a0e]'
                        : idx % 2 === 1
                          ? 'bg-[#121c18]'
                          : 'bg-[#0b1511]';
                    const rowBg = isUser
                      ? 'bg-[#064e3b]/80'
                      : qualifies
                        ? 'bg-[#1a1a0e]/85 hover:bg-[#17211d]'
                        : idx % 2 === 1
                          ? 'bg-[#121c18] hover:bg-[#17211d]'
                          : 'bg-[#0b1511] hover:bg-[#17211d]';
                    return (
                      <tr key={team.id} className={`${rowBg} transition-colors`}>
                        <td className={`sticky left-0 z-20 ${stickyBg} py-1.5 px-1.5 text-center w-[38px] min-w-[38px]`}>
                          <div className='flex items-center justify-center gap-1'>
                            <span className={`w-[2.5px] h-3.5 rounded-full shrink-0 ${qualifies ? 'bg-amber-400' : 'bg-transparent'}`} />
                            <span className={`text-[10px] font-black tabular-nums w-[14px] text-right ${qualifies ? 'text-amber-300' : 'text-slate-400'}`}>
                              {rank}
                            </span>
                          </div>
                        </td>
                        <td className={`sticky left-[38px] z-20 ${stickyBg} py-1.5 px-2 border-r border-white/10`}>
                          <button
                            type='button'
                            onClick={() => setInspectedTeam(team)}
                            className='flex items-center gap-1.5 min-w-0 cursor-pointer hover:text-emerald-300'
                          >
                            <Shield color1={team.color1} color2={team.color2} initial={team.name} size='xs' />
                            <span className={`text-[10.5px] font-bold uppercase truncate ${isUser ? 'text-amber-300' : 'text-white'}`}>
                              {team.name}
                            </span>
                            {rank === 1 && <Trophy size={10} className='text-amber-400 shrink-0' />}
                            {isUser && <span className='text-[8.5px] font-black uppercase text-[#22c55e] shrink-0'>TÚ</span>}
                          </button>
                        </td>
                        <td className='py-1.5 px-1.5 text-center tabular-nums font-bold text-slate-100'>
                          {team.att}/{team.opp}/{team.def}
                        </td>
                        <td className='py-1.5 px-1.5 text-center tabular-nums'>
                          <span
                            className={`inline-flex items-center gap-0.5 text-[9.5px] font-black ${
                              cwcStats.isNerfed ? 'text-rose-300' : 'text-slate-300'
                            }`}
                          >
                            {cwcStats.isNerfed && <TrendingDown size={9} />}
                            {cwcStats.att}/{cwcStats.opp}/{cwcStats.def}
                          </span>
                        </td>
                        <td className='py-1.5 px-1.5 text-center'>
                          <span className={`inline-block px-1.5 py-0.5 rounded border text-[8.5px] font-black uppercase whitespace-nowrap ${euMeta.colorCls}`}>
                            {euMeta.shortLabel} · {euMeta.total}
                          </span>
                        </td>
                        <td className='py-1.5 px-1.5 text-center font-bold tabular-nums text-slate-200'>{team.p}</td>
                        <td className='py-1.5 px-1.5 text-center font-bold tabular-nums text-emerald-300'>{team.w}</td>
                        <td className='py-1.5 px-1.5 text-center font-bold tabular-nums text-slate-300'>{team.d}</td>
                        <td className='py-1.5 px-1.5 text-center font-bold tabular-nums text-rose-300'>{team.l}</td>
                        <td className='py-1.5 px-2 text-center font-black tabular-nums text-emerald-400 text-[11px]'>{team.pts}</td>
                        <td className={`py-1.5 px-1.5 text-center font-bold tabular-nums ${dg > 0 ? 'text-emerald-300' : dg < 0 ? 'text-rose-300' : 'text-slate-400'}`}>
                          {dg > 0 ? `+${dg}` : dg}
                        </td>
                        <td className='py-1.5 px-1.5 text-center font-semibold tabular-nums text-slate-300'>{team.gf}</td>
                        <td className='py-1.5 px-1.5 text-center font-semibold tabular-nums text-slate-400'>{team.ga}</td>
                        <td className='py-1.5 px-2 text-center'>
                          <FormDots form={cAnalytics?.form || []} />
                        </td>
                        <td className='py-1.5 px-2 text-center'>
                          <button
                            type='button'
                            onClick={() => onStartCareerWithClub(team)}
                            className='px-2.5 py-1 rounded bg-[#064e3b]/80 hover:bg-[#065f46] border border-[#22c55e]/50 text-emerald-100 text-[9px] font-black uppercase cursor-pointer transition-colors'
                          >
                            Dirigir
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className='flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[9.5px] sm:text-[10px] font-semibold text-slate-300'>
              <div className='flex flex-wrap items-center gap-x-3.5 gap-y-1'>
                <span className='flex items-center gap-1.5'>
                  <span className='w-2 h-2 rounded-xs bg-amber-400' />
                  <span className='font-bold text-white tabular-nums'>1º–{league.cupQuota}º</span>
                  <span className='text-slate-400'>Clasifican a {confedCfg.cupName}</span>
                </span>
                <span className='flex items-center gap-1.5 text-rose-200'>
                  <TrendingDown size={11} />
                  <span>«MdC» muestra atributos reales con nerf en el Mundial de Clubes</span>
                </span>
              </div>
              <span className='text-slate-400 text-[9px]'>V: Victoria · E: Empate · D: Derrota</span>
            </div>
            </div>
            )}
          </div>
        );
      })()}

      {/* CALENDAR — Browse ALL past & future rounds */}
      {subTab === 'calendar' && (
        <div className='cn-stadium-panel rounded-lg p-3 border border-emerald-400/25 space-y-2.5'>
          <div className='flex items-center justify-between gap-2'>
            <button
              type='button'
              disabled={clampedCalendarRound <= 1}
              onClick={() => setCalendarRound((r) => Math.max(1, r - 1))}
              className='h-8 px-2.5 rounded-md bg-white/10 hover:bg-white/15 disabled:opacity-30 text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer'
            >
              <ChevronLeft size={13} /> Anterior
            </button>
            <div className='text-center'>
              <div className='text-xs font-black uppercase italic text-white'>
                Jornada {clampedCalendarRound} de {totalRounds}
              </div>
              <div className='text-[9px] font-bold text-emerald-300 uppercase'>
                {calendarHistory ? 'Disputada' : clampedCalendarRound === league.matchday + 1 ? 'Próxima fecha' : 'Programada'}
              </div>
            </div>
            <button
              type='button'
              disabled={clampedCalendarRound >= totalRounds}
              onClick={() => setCalendarRound((r) => Math.min(totalRounds, r + 1))}
              className='h-8 px-2.5 rounded-md bg-white/10 hover:bg-white/15 disabled:opacity-30 text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer'
            >
              Siguiente <ChevronRight size={13} />
            </button>
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5'>
            {calendarFixtures.map((fx, i) => {
              const h = teamMap.get(fx.homeId);
              const a = teamMap.get(fx.awayId);
              const played = calendarHistory?.results.find((r) => r.homeId === fx.homeId && r.awayId === fx.awayId);
              const isUserMatch = userTeamId != null && (fx.homeId === userTeamId || fx.awayId === userTeamId);
              return (
                <div
                  key={i}
                  className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-md border text-[10.5px] ${
                    isUserMatch
                      ? 'bg-[#064e3b]/70 border-emerald-400/50'
                      : 'bg-[#041109]/85 border-white/10'
                  }`}
                >
                  <div className='flex items-center gap-1.5 flex-1 min-w-0'>
                    {h && <Shield color1={h.color1} color2={h.color2} initial={h.name} size='xs' />}
                    <span className='font-bold uppercase italic text-white truncate'>{h?.name}</span>
                  </div>
                  <span className='px-2 py-0.5 rounded bg-black/65 border border-white/15 font-black tabular-nums text-emerald-200 shrink-0'>
                    {played ? `${played.sh} – ${played.sa}` : 'vs'}
                  </span>
                  <div className='flex items-center justify-end gap-1.5 flex-1 min-w-0 text-right'>
                    <span className='font-bold uppercase italic text-white truncate'>{a?.name}</span>
                    {a && <Shield color1={a.color1} color2={a.color2} initial={a.name} size='xs' />}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* RESULTS — Full Round History */}
      {subTab === 'results' && (
        <div className='space-y-2.5'>
          {league.history.length === 0 ? (
            <div className='rounded-lg border border-white/10 bg-black/30 p-6 text-center text-xs font-bold text-slate-300'>
              Todavía no se han jugado partidos en {league.name}.
            </div>
          ) : (
            league.history.map((rd) => (
              <div key={rd.round} className='rounded-lg border border-white/10 bg-black/30 overflow-hidden'>
                <div className='px-3 py-1.5 bg-white/5 border-b border-white/10 text-[10px] font-black uppercase tracking-wider text-emerald-300'>
                  Jornada {rd.round}
                </div>
                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-white/5'>
                  {rd.results.map((r, i) => {
                    const h = teamMap.get(r.homeId);
                    const a = teamMap.get(r.awayId);
                    return (
                      <div key={i} className='bg-[#071a0f] px-2.5 py-2 flex items-center justify-between gap-2 text-[10px]'>
                        <div className='flex items-center gap-1.5 min-w-0 flex-1'>
                          {h && <Shield color1={h.color1} color2={h.color2} initial={h.name} size='xs' />}
                          <span className='truncate font-bold uppercase italic text-white'>{r.homeName}</span>
                        </div>
                        <span className='px-1.5 py-0.5 rounded bg-black/60 font-black tabular-nums text-emerald-200 shrink-0'>
                          {r.sh}–{r.sa}
                        </span>
                        <div className='flex items-center justify-end gap-1.5 min-w-0 flex-1'>
                          <span className='truncate font-bold uppercase italic text-white text-right'>{r.awayName}</span>
                          {a && <Shield color1={a.color1} color2={a.color2} initial={a.name} size='xs' />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* STATS — European-style League Leaders & Analytics */}
      {subTab === 'stats' && (
        <div className='space-y-3'>
          <div className='grid grid-cols-2 md:grid-cols-4 gap-2.5'>
            <div className='cn-stadium-panel rounded-lg p-3 border border-emerald-400/25'>
              <div className='text-[9px] font-black uppercase text-slate-400'>Partidos / Goles</div>
              <div className='text-lg font-black italic text-white tabular-nums mt-0.5'>
                {analytics.totalMatches} · {analytics.totalGoals}
              </div>
              <div className='text-[9.5px] font-bold text-emerald-300 tabular-nums'>
                {analytics.avgGoalsPerMatch.toFixed(2)} goles/partido
              </div>
            </div>

            <div className='cn-stadium-panel rounded-lg p-3 border border-amber-400/25'>
              <div className='text-[9px] font-black uppercase text-slate-400'>Mejor Ataque</div>
              <div className='text-sm font-black italic text-amber-300 truncate mt-0.5'>
                {analytics.bestAttack?.name || '—'}
              </div>
              <div className='text-[9.5px] font-bold text-slate-200 tabular-nums'>
                {analytics.bestAttack ? `${analytics.bestAttack.gf} GF` : 'Sin datos'}
              </div>
            </div>

            <div className='cn-stadium-panel rounded-lg p-3 border border-sky-400/25'>
              <div className='text-[9px] font-black uppercase text-slate-400'>Mejor Defensa</div>
              <div className='text-sm font-black italic text-sky-300 truncate mt-0.5'>
                {analytics.bestDefense?.name || '—'}
              </div>
              <div className='text-[9.5px] font-bold text-slate-200 tabular-nums'>
                {analytics.bestDefense ? `${analytics.bestDefense.ga} GC` : 'Sin datos'}
              </div>
            </div>

            <div className='cn-stadium-panel rounded-lg p-3 border border-emerald-400/25'>
              <div className='text-[9px] font-black uppercase text-slate-400'>Racha Invicta</div>
              <div className='text-sm font-black italic text-emerald-300 truncate mt-0.5'>
                {analytics.longestUnbeaten?.team.name || '—'}
              </div>
              <div className='text-[9.5px] font-bold text-slate-200 tabular-nums'>
                {analytics.longestUnbeaten ? `${analytics.longestUnbeaten.count} partidos` : 'Sin datos'}
              </div>
            </div>
          </div>

          <div className='grid grid-cols-1 md:grid-cols-2 gap-2.5'>
            <div className='cn-stadium-panel rounded-lg p-3 border border-white/10 space-y-1.5'>
              <h4 className='text-[10px] font-black uppercase text-emerald-300'>Mejor Local</h4>
              {analytics.bestHome ? (
                <div className='flex items-center justify-between gap-2'>
                  <div className='flex items-center gap-2 min-w-0'>
                    <Shield color1={analytics.bestHome.team.color1} color2={analytics.bestHome.team.color2} initial={analytics.bestHome.team.name} size='xs' />
                    <span className='font-bold text-white truncate'>{analytics.bestHome.team.name}</span>
                  </div>
                  <span className='text-[10.5px] font-black text-emerald-300 tabular-nums shrink-0'>
                    {analytics.bestHome.pts} pts ({analytics.bestHome.w}-{analytics.bestHome.d}-{analytics.bestHome.l})
                  </span>
                </div>
              ) : (
                <p className='text-[10px] text-slate-400'>Sin partidos aún.</p>
              )}
            </div>

            <div className='cn-stadium-panel rounded-lg p-3 border border-white/10 space-y-1.5'>
              <h4 className='text-[10px] font-black uppercase text-sky-300'>Mejor Visitante</h4>
              {analytics.bestAway ? (
                <div className='flex items-center justify-between gap-2'>
                  <div className='flex items-center gap-2 min-w-0'>
                    <Shield color1={analytics.bestAway.team.color1} color2={analytics.bestAway.team.color2} initial={analytics.bestAway.team.name} size='xs' />
                    <span className='font-bold text-white truncate'>{analytics.bestAway.team.name}</span>
                  </div>
                  <span className='text-[10.5px] font-black text-sky-300 tabular-nums shrink-0'>
                    {analytics.bestAway.pts} pts ({analytics.bestAway.w}-{analytics.bestAway.d}-{analytics.bestAway.l})
                  </span>
                </div>
              ) : (
                <p className='text-[10px] text-slate-400'>Sin partidos aún.</p>
              )}
            </div>
          </div>

          <div className='cn-stadium-panel rounded-xl border border-emerald-400/22 p-2.5 sm:p-3'>
            <div className='overflow-auto rounded-lg border border-emerald-400/22 bg-[#0b1511]/88 custom-scrollbar'>
              <table className='w-full text-left border-collapse min-w-[600px]'>
                <thead className='bg-[#0a2215]'>
                  <tr className='border-b border-emerald-400/25 text-[9.5px] font-bold uppercase tracking-wider text-[#d9e4dd]'>
                    <th className='py-2 px-2.5'>Club</th>
                    <th className='py-2 px-2 text-center'>Local (V-E-D)</th>
                    <th className='py-2 px-2 text-center'>Visita (V-E-D)</th>
                    <th className='py-2 px-2 text-center'>Portería 0</th>
                    <th className='py-2 px-2 text-center'>Mayor Goleada</th>
                    <th className='py-2 px-2 text-center'>Racha</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-white/[0.06] text-[10.5px]'>
                  {standings.map((t, idx) => {
                    const s = analytics.byTeamId[t.id];
                    return (
                      <tr key={t.id} className={`${idx % 2 === 1 ? 'bg-[#121c18]' : 'bg-[#0b1511]'} hover:bg-[#17211d] transition-colors`}>
                        <td className='py-1.5 px-2.5'>
                          <div className='flex items-center gap-2 min-w-0'>
                            <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' />
                            <span className='font-bold uppercase text-white truncate'>{t.name}</span>
                          </div>
                        </td>
                        <td className='py-1.5 px-2 text-center tabular-nums font-semibold text-slate-200'>{s.homeW}-{s.homeD}-{s.homeL}</td>
                        <td className='py-1.5 px-2 text-center tabular-nums font-semibold text-slate-200'>{s.awayW}-{s.awayD}-{s.awayL}</td>
                        <td className='py-1.5 px-2 text-center tabular-nums text-sky-300 font-black'>{s.cleanSheets}</td>
                        <td className='py-1.5 px-2 text-center text-emerald-300 font-bold'>
                          {s.biggestWin ? `${s.biggestWin.score} vs ${s.biggestWin.opponent}` : '—'}
                        </td>
                        <td className='py-1.5 px-2 text-center font-black tabular-nums'>
                          {s.streakType ? (
                            <span className={s.streakType === 'W' ? 'text-emerald-400' : s.streakType === 'D' ? 'text-amber-300' : 'text-rose-400'}>
                              {s.streakCount}{s.streakType === 'W' ? 'V' : s.streakType === 'D' ? 'E' : 'D'}
                            </span>
                          ) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CLUB INSPECTOR MODAL — Domestic vs Confederation vs Mundial de Clubes Nerf Breakdown */}
      {inspectedTeam && (() => {
        const domestic = resolveContextualStats(inspectedTeam, 'domestic');
        const cupStats = resolveContextualStats(inspectedTeam, 'confederation');
        const cwcStats = resolveContextualStats(inspectedTeam, 'clubWorldCup');
        const euMeta = getEuropeComparisonMeta(inspectedTeam.att, inspectedTeam.opp, inspectedTeam.def);
        return (
          <div className='fixed inset-0 z-[180] flex items-center justify-center p-3 bg-black/75' onClick={() => setInspectedTeam(null)}>
            <div
              onClick={(e) => e.stopPropagation()}
              className='w-full max-w-md rounded-xl bg-[#06180d] border border-emerald-400/40 shadow-2xl overflow-hidden text-white'
            >
              <div className='px-4 py-3 bg-gradient-to-r from-[#0c301c] to-[#06180d] border-b border-white/10 flex items-center justify-between gap-3'>
                <div className='flex items-center gap-2.5 min-w-0'>
                  <Shield color1={inspectedTeam.color1} color2={inspectedTeam.color2} initial={inspectedTeam.name} size='sm' />
                  <div className='min-w-0'>
                    <h4 className='text-sm font-black uppercase italic truncate'>{inspectedTeam.name}</h4>
                    <p className='text-[10px] font-bold text-emerald-300'>
                      {inspectedPos}º en {league.name} · {euMeta.tierLabel}
                    </p>
                  </div>
                </div>
                <button
                  type='button'
                  onClick={() => setInspectedTeam(null)}
                  className='p-1 rounded bg-white/10 hover:bg-white/20 cursor-pointer'
                >
                  <X size={14} />
                </button>
              </div>

              <div className='p-4 space-y-3'>
                <div className='space-y-1.5'>
                  <div className='text-[10px] font-black uppercase tracking-wider text-slate-300 flex items-center gap-1.5'>
                    <ShieldIcon size={12} className='text-emerald-400' />
                    Atributos por Contexto (Nerf Progresivo)
                  </div>
                  <div className='grid grid-cols-3 gap-2 text-center'>
                    {[domestic, cupStats, cwcStats].map((st) => (
                      <div
                        key={st.context}
                        className={`rounded-lg p-2 border ${
                          st.isNerfed
                            ? 'bg-rose-500/10 border-rose-400/35'
                            : 'bg-emerald-500/10 border-emerald-400/30'
                        }`}
                      >
                        <div className='text-[8.5px] font-black uppercase text-slate-300 leading-tight'>
                          {st.context === 'domestic' ? 'Liga Interna' : st.context === 'confederation' ? 'Copa Confed.' : 'Mundial Clubes'}
                        </div>
                        <div className='text-sm font-black tabular-nums text-white mt-1'>
                          {st.att}/{st.opp}/{st.def}
                        </div>
                        <div className={`text-[9px] font-black mt-0.5 ${st.isNerfed ? 'text-rose-300' : 'text-emerald-300'}`}>
                          OVR {st.total}{st.isNerfed ? ` (${st.nerfDelta})` : ' Base'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {inspectedAnalytics && inspectedAnalytics.recentMatches.length > 0 && (
                  <div className='space-y-1.5'>
                    <div className='text-[10px] font-black uppercase tracking-wider text-slate-300'>
                      Últimos Partidos
                    </div>
                    <div className='space-y-1 max-h-36 overflow-y-auto custom-scrollbar'>
                      {inspectedAnalytics.recentMatches.map((m, idx) => (
                        <div key={idx} className='flex items-center justify-between gap-2 px-2 py-1 rounded bg-black/40 border border-white/5 text-[10px]'>
                          <span className='text-slate-400 font-bold tabular-nums w-7'>J.{m.round}</span>
                          <span className='flex-1 truncate font-bold text-white'>
                            {m.isHome ? 'vs' : '@'} {m.opponent}
                          </span>
                          <span className='font-black tabular-nums text-slate-100'>{m.gf}-{m.ga}</span>
                          <span
                            className={`w-4 h-4 rounded-xs flex items-center justify-center text-[8.5px] font-black ${
                              m.outcome === 'W' ? 'bg-emerald-500 text-[#041109]' : m.outcome === 'D' ? 'bg-amber-400 text-[#041109]' : 'bg-rose-500 text-white'
                            }`}
                          >
                            {m.outcome === 'W' ? 'V' : m.outcome === 'D' ? 'E' : 'D'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className='flex items-center gap-2 pt-1'>
                  <button
                    type='button'
                    onClick={() => {
                      const chosen = inspectedTeam;
                      setInspectedTeam(null);
                      onStartCareerWithClub(chosen);
                    }}
                    className='flex-1 cn-primary-cta h-9 rounded-lg text-[11px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 cursor-pointer'
                  >
                    <Briefcase size={13} />
                    Iniciar Modo Carrera aquí
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
