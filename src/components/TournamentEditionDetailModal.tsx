// Reusable tournament edition viewer (Groups, Knockout Bracket & Round-by-Round Results)
import React, { useEffect, useMemo, useState } from 'react';
import { BarChart3, Calendar, Info, Swords, Trophy, X } from 'lucide-react';
import { Shield } from '@/components/ui/GameUI';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { CareerWorldCupBracket } from '@/components/CareerWorldCupBracket';
import { resolveTeamVisuals } from '@/lib/palmaresHelper';
import { sortStandings } from '@/lib/leagueEngine';
import { computeWcBracketViewData } from '@/lib/worldCup';
import { useBackHandler } from '@/lib/backNavigation';

export type EditionDetailTab = 'groups' | 'bracket' | 'results';

const KNOCKOUT_ROUND_ORDER: Array<{ key: string; label: string }> = [
  { key: 'RondaPreliminar', label: 'Ronda Preliminar' },
  { key: 'PrimeraRonda', label: 'Primera Ronda' },
  { key: 'Dieciseisavos', label: 'Dieciseisavos' },
  { key: 'Octavos', label: 'Octavos de Final' },
  { key: 'Cuartos', label: 'Cuartos de Final' },
  { key: 'Semis', label: 'Semifinales' },
  { key: 'TercerPuesto', label: 'Tercer Puesto' },
  { key: 'Final', label: 'Gran Final' }
];

const hasBracketRounds = (bracket: any): boolean => {
  if (!bracket || typeof bracket !== 'object') return false;
  return KNOCKOUT_ROUND_ORDER.some(({ key }) => {
    const val = bracket[key];
    return Array.isArray(val) ? val.length > 0 : Boolean(val);
  });
};

export const hasDetailedEditionData = (entry: any): boolean => {
  if (!entry || typeof entry !== 'object') return false;
  const hasGroups = Array.isArray(entry.groups) && entry.groups.length > 0;
  const hasBracket = hasBracketRounds(entry.bracket);
  const hasHistory = Array.isArray(entry.history) && entry.history.length > 0;
  return hasGroups || hasBracket || hasHistory;
};

/**
 * Busca la instantánea más completa (grupos, llaves, historial) para una edición concreta
 * priorizando el archivo histórico y usando la competición viva si coincide la temporada.
 */
export const findDetailedEditionSnapshot = (
  compId: string | null | undefined,
  div: number = 1,
  season: number,
  archive: any[] = [],
  comps: Record<string, any> = {}
): any | null => {
  if (!compId || !season) return null;
  const targetDiv = Number(div || 1);
  const targetSeason = Number(season);

  const archivedMatches = (Array.isArray(archive) ? archive : []).filter(
    (entry: any) =>
      entry &&
      entry.compId === compId &&
      Number(entry.div || 1) === targetDiv &&
      Number(entry.season) === targetSeason &&
      hasDetailedEditionData(entry)
  );
  if (archivedMatches.length > 0) {
    // Preferir la entrada con más información guardada (grupos + llaves + historial)
    return archivedMatches.sort((a, b) => {
      const score = (e: any) =>
        (Array.isArray(e.groups) && e.groups.length > 0 ? 4 : 0) +
        (hasBracketRounds(e.bracket) ? 4 : 0) +
        (Array.isArray(e.history) ? Math.min(3, e.history.length) : 0);
      return score(b) - score(a);
    })[0];
  }

  const liveComp = comps?.[compId];
  if (
    liveComp &&
    Number(liveComp.season) === targetSeason &&
    !liveComp.inactiveForSeason &&
    hasDetailedEditionData(liveComp)
  ) {
    return {
      ...liveComp,
      compId,
      div: targetDiv,
      season: targetSeason
    };
  }

  return null;
};

const resolveGroupTeams = (entry: any, group: any): any[] => {
  const allTeams: any[] = Array.isArray(entry?.teams) ? entry.teams : [];
  if (Array.isArray(group?.teamIds) && group.teamIds.length > 0) {
    const idSet = new Set(group.teamIds);
    return sortStandings(allTeams.filter((t: any) => t && idSet.has(t.id)));
  }
  if (Array.isArray(group?.teams) && group.teams.length > 0) {
    const mapped = group.teams
      .map((item: any) => (typeof item === 'object' ? item : allTeams.find((t: any) => t?.id === item)))
      .filter(Boolean);
    return sortStandings(mapped);
  }
  return [];
};

const resolveTeamFromEntry = (teams: any[], id: any) => {
  if (id === null || id === undefined) return null;
  return teams.find((t: any) => t && String(t.id) === String(id)) || null;
};

const resolveMatchWinnerId = (m: any): any | null => {
  if (!m) return null;
  const hasLeg1 = m.sh !== null && m.sh !== undefined && m.sa !== null && m.sa !== undefined;
  if (!hasLeg1) return null;
  const hasLeg2 = m.sh2 !== null && m.sh2 !== undefined && m.sa2 !== null && m.sa2 !== undefined;
  const hTotal = hasLeg2 ? Number(m.sh) + Number(m.sa2) : Number(m.sh);
  const aTotal = hasLeg2 ? Number(m.sa) + Number(m.sh2) : Number(m.sa);
  if (hTotal > aTotal) return m.hId ?? null;
  if (aTotal > hTotal) return m.aId ?? null;
  if (m.penH !== null && m.penH !== undefined && m.penA !== null && m.penA !== undefined && m.penH !== m.penA) {
    return Number(m.penH) > Number(m.penA) ? (m.hId ?? null) : (m.aId ?? null);
  }
  return null;
};

const formatGoalDiff = (gf: number, ga: number) => {
  const diff = (Number(gf) || 0) - (Number(ga) || 0);
  return diff > 0 ? `+${diff}` : `${diff}`;
};

export interface TournamentEditionContentProps {
  entry: any;
  initialTab?: EditionDetailTab;
  compact?: boolean;
}

export const TournamentEditionContent: React.FC<TournamentEditionContentProps> = ({
  entry,
  initialTab,
  compact = false
}) => {
  const hasGroups = Array.isArray(entry?.groups) && entry.groups.length > 0;
  const hasBracket = hasBracketRounds(entry?.bracket);
  const hasHistory = Array.isArray(entry?.history) && entry.history.length > 0;
  const isWorldCupFormat =
    entry?.compId === 'C2' ||
    entry?.isWorldCup ||
    (hasGroups && entry.groups.length === 8 && Boolean(entry?.bracket));

  const defaultTab: EditionDetailTab = useMemo(() => {
    if (initialTab) {
      if (initialTab === 'groups' && hasGroups) return 'groups';
      if (initialTab === 'bracket' && hasBracket) return 'bracket';
      if (initialTab === 'results' && hasHistory) return 'results';
    }
    if (hasGroups) return 'groups';
    if (hasBracket) return 'bracket';
    return 'results';
  }, [initialTab, hasGroups, hasBracket, hasHistory]);

  const [activeTab, setActiveTab] = useState<EditionDetailTab>(defaultTab);

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab, entry?.id, entry?.season, entry?.compId]);

  const teams: any[] = Array.isArray(entry?.teams) ? entry.teams : [];

  const wcBracketData = useMemo(() => {
    if (!isWorldCupFormat || !entry) return null;
    const normalizedComp = {
      ...entry,
      phase: hasBracket ? (entry.phase && entry.phase !== 'groups' ? entry.phase : 'finished') : (entry.phase || 'groups')
    };
    return computeWcBracketViewData(normalizedComp, null);
  }, [isWorldCupFormat, entry, hasBracket]);

  const chronologicalHistory = useMemo(() => {
    if (!hasHistory) return [];
    const list = [...entry.history];
    // Las rondas se guardan prepend (más reciente primero); invertir para mostrar J1 -> Final
    return list.reverse();
  }, [entry?.history, hasHistory]);

  const availableTabs: Array<{ id: EditionDetailTab; label: string; icon: React.ReactNode }> = [];
  if (hasGroups) {
    availableTabs.push({
      id: 'groups',
      label: `Grupos (${entry.groups.length})`,
      icon: <BarChart3 size={11} />
    });
  }
  if (hasBracket) {
    availableTabs.push({
      id: 'bracket',
      label: 'Llaves',
      icon: <Swords size={11} />
    });
  }
  if (hasHistory) {
    availableTabs.push({
      id: 'results',
      label: `Resultados (${entry.history.length})`,
      icon: <Calendar size={11} />
    });
  }

  if (availableTabs.length === 0) {
    return (
      <div className='rounded-sm border border-white/10 bg-black/35 p-4 text-center space-y-1.5'>
        <Info size={20} className='mx-auto text-slate-400' />
        <p className='text-[10.5px] font-black uppercase italic text-slate-200'>
          Sin detalle completo de grupos ni llaves
        </p>
        <p className='text-[9px] font-bold text-slate-400 max-w-sm mx-auto leading-snug'>
          Esta edición se registró sin guardar el cuadro completo. Las nuevas ediciones guardarán todos los grupos, llaves y resultados desde la fase de grupos hasta la final.
        </p>
      </div>
    );
  }

  return (
    <div className='space-y-2.5'>
      {/* Selector de pestañas */}
      {availableTabs.length > 1 && (
        <div
          className={`grid gap-1 bg-[#041109]/90 p-1 rounded-sm border border-emerald-400/20 ${
            availableTabs.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
          }`}
        >
          {availableTabs.map((t) => {
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type='button'
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center justify-center gap-1 px-2 py-1.5 rounded-xs text-[8.5px] sm:text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer border ${
                  isActive
                    ? t.id === 'bracket'
                      ? 'bg-[#241c09] text-amber-200 border-amber-400/50 shadow-sm'
                      : t.id === 'groups'
                        ? 'bg-[#08262e] text-cyan-200 border-cyan-400/50 shadow-sm'
                        : 'bg-[#0c321c] text-emerald-200 border-emerald-400/50 shadow-sm'
                    : 'bg-transparent text-slate-400 border-transparent hover:text-white hover:bg-white/5'
                }`}
              >
                {t.icon}
                <span className='truncate'>{t.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* TAB: FASE DE GRUPOS */}
      {activeTab === 'groups' && hasGroups && (
        <div className={`grid grid-cols-1 ${compact ? 'lg:grid-cols-2' : 'sm:grid-cols-2'} gap-2`}>
          {entry.groups.map((g: any, gIdx: number) => {
            const gTeams = resolveGroupTeams(entry, g);
            const groupLabel = g?.name || `Grupo ${String.fromCharCode(65 + gIdx)}`;
            return (
              <div
                key={`${groupLabel}-${gIdx}`}
                className='bg-[#05140b]/90 rounded-sm border border-cyan-400/20 overflow-hidden shadow-md'
              >
                <div className='flex items-center justify-between px-2.5 py-1.5 bg-[#092214] border-b border-cyan-400/20'>
                  <span className='text-[9.5px] font-black uppercase tracking-wider text-cyan-300'>
                    {groupLabel}
                  </span>
                  <span className='text-[7.5px] font-black uppercase text-emerald-300/80'>
                    Top 2 clasifican
                  </span>
                </div>
                <div className='grid grid-cols-[18px_1fr_20px_20px_20px_20px_28px_26px] gap-1 px-2 py-1 bg-black/35 border-b border-white/5 text-[7.5px] font-black uppercase text-slate-400'>
                  <span>#</span>
                  <span>Equipo</span>
                  <span className='text-center'>PJ</span>
                  <span className='text-center'>G</span>
                  <span className='text-center'>E</span>
                  <span className='text-center'>P</span>
                  <span className='text-center'>DG</span>
                  <span className='text-right text-amber-300'>Pts</span>
                </div>
                {gTeams.map((gt: any, idx: number) => {
                  const vis = resolveTeamVisuals(gt.name, gt);
                  const qualified = idx < 2;
                  const pj = gt.p ?? ((gt.w || 0) + (gt.d || 0) + (gt.l || 0));
                  return (
                    <div
                      key={`${groupLabel}-${gt.id ?? gt.name}-${idx}`}
                      className={`grid grid-cols-[18px_1fr_20px_20px_20px_20px_28px_26px] items-center gap-1 px-2 py-1.5 border-b border-white/5 last:border-b-0 ${
                        qualified ? 'bg-emerald-500/[0.08]' : idx % 2 ? 'bg-black/20' : ''
                      }`}
                    >
                      <span
                        className={`text-[9px] font-black tabular-nums ${
                          qualified ? 'text-emerald-400' : 'text-slate-500'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className='flex items-center gap-1.5 min-w-0'>
                        <Shield
                          color1={vis.color1}
                          color2={vis.color2}
                          initial={vis.name}
                          size='xs'
                          isFlag={gt.isFlag ?? vis.isFlag}
                        />
                        <span className='text-[9px] font-black uppercase italic text-slate-100 leading-tight break-words'>
                          {vis.name}
                        </span>
                      </div>
                      <span className='text-[8.5px] font-bold text-slate-300 text-center tabular-nums'>{pj}</span>
                      <span className='text-[8.5px] font-bold text-emerald-300 text-center tabular-nums'>{gt.w || 0}</span>
                      <span className='text-[8.5px] font-bold text-slate-300 text-center tabular-nums'>{gt.d || 0}</span>
                      <span className='text-[8.5px] font-bold text-rose-300 text-center tabular-nums'>{gt.l || 0}</span>
                      <span className='text-[8.5px] font-bold text-slate-300 text-center tabular-nums'>
                        {formatGoalDiff(gt.gf || 0, gt.ga || 0)}
                      </span>
                      <span className='text-[9.5px] font-black text-amber-300 text-right tabular-nums'>
                        {gt.pts || 0}
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB: LLAVES / ELIMINATORIAS */}
      {activeTab === 'bracket' && hasBracket && (
        isWorldCupFormat && wcBracketData ? (
          <CareerWorldCupBracket
            bracketData={wcBracketData}
            team={null}
            ui={{ Shield }}
            hideHero
          />
        ) : (
          <div className='space-y-2.5'>
            {KNOCKOUT_ROUND_ORDER.map(({ key, label }) => {
              const raw = entry.bracket?.[key];
              const matches: any[] = Array.isArray(raw) ? raw : (raw ? [raw] : []);
              if (matches.length === 0) return null;
              return (
                <div
                  key={key}
                  className='rounded-sm border border-amber-400/20 bg-[#05140b]/85 p-2 space-y-1.5'
                >
                  <div className='flex items-center justify-between border-b border-white/10 pb-1'>
                    <span className='text-[9px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1'>
                      {key === 'Final' ? <Trophy size={11} className='text-amber-400' /> : <Swords size={10} />}
                      {label}
                    </span>
                    <span className='text-[7.5px] font-bold uppercase text-slate-400'>
                      {matches.length} {matches.length === 1 ? 'cruce' : 'cruces'}
                    </span>
                  </div>
                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5'>
                    {matches.map((m: any, mIdx: number) => {
                      const home = resolveTeamFromEntry(teams, m.hId);
                      const away = resolveTeamFromEntry(teams, m.aId);
                      const homeVis = resolveTeamVisuals(home?.name || 'Local', home || undefined);
                      const awayVis = resolveTeamVisuals(away?.name || 'Visitante', away || undefined);
                      const winnerId = resolveMatchWinnerId(m);
                      const homeWon = winnerId !== null && home && String(home.id) === String(winnerId);
                      const awayWon = winnerId !== null && away && String(away.id) === String(winnerId);
                      const hasLeg1 = m.sh !== null && m.sh !== undefined && m.sa !== null && m.sa !== undefined;
                      const hasLeg2 = m.sh2 !== null && m.sh2 !== undefined && m.sa2 !== null && m.sa2 !== undefined;
                      const hasPen = m.penH !== null && m.penH !== undefined && m.penA !== null && m.penA !== undefined;

                      return (
                        <div
                          key={`${key}-${mIdx}`}
                          className={`rounded-sm border p-2 flex items-center justify-between gap-2 ${
                            key === 'Final'
                              ? 'bg-amber-500/[0.08] border-amber-400/40'
                              : 'bg-black/40 border-white/10'
                          }`}
                        >
                          <div className='flex items-center gap-1.5 min-w-0 flex-1'>
                            <Shield
                              color1={homeVis.color1}
                              color2={homeVis.color2}
                              initial={homeVis.name}
                              size='xs'
                              isFlag={home?.isFlag ?? homeVis.isFlag}
                            />
                            <span
                              className={`text-[9px] font-black uppercase italic leading-tight break-words ${
                                homeWon ? 'text-emerald-300' : 'text-slate-200'
                              }`}
                            >
                              {homeVis.name}
                            </span>
                          </div>

                          <div className='flex flex-col items-center shrink-0 px-1.5 py-0.5 rounded-xs bg-slate-950/90 border border-white/10 min-w-[44px]'>
                            {hasLeg1 ? (
                              <>
                                <span className='text-[9.5px] font-black text-white tabular-nums'>
                                  {m.sh} - {m.sa}
                                </span>
                                {hasLeg2 && (
                                  <span className='text-[7px] font-bold text-slate-300 tabular-nums'>
                                    Vta: {m.sh2} - {m.sa2}
                                  </span>
                                )}
                                {hasPen && (
                                  <span className='text-[7px] font-black text-amber-300 tabular-nums'>
                                    ({m.penH}-{m.penA}p)
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className='text-[8px] font-black text-slate-400'>VS</span>
                            )}
                          </div>

                          <div className='flex items-center gap-1.5 min-w-0 flex-1 justify-end'>
                            <span
                              className={`text-[9px] font-black uppercase italic leading-tight break-words text-right ${
                                awayWon ? 'text-emerald-300' : 'text-slate-200'
                              }`}
                            >
                              {awayVis.name}
                            </span>
                            <Shield
                              color1={awayVis.color1}
                              color2={awayVis.color2}
                              initial={awayVis.name}
                              size='xs'
                              isFlag={away?.isFlag ?? awayVis.isFlag}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* TAB: RESULTADOS POR RONDA */}
      {activeTab === 'results' && hasHistory && (
        <div className='space-y-2'>
          {chronologicalHistory.map((h: any, idx: number) => {
            const dayStr = String(h?.day ?? `Ronda ${idx + 1}`);
            const isKnockoutDay = ['Octavos', 'Cuartos', 'Semis', 'Tercer', '3º', 'Final', 'Dieciseisavos'].some((k) =>
              dayStr.toLowerCase().includes(k.toLowerCase())
            );
            const results: any[] = Array.isArray(h?.results) ? h.results : [];
            return (
              <div
                key={`${dayStr}-${idx}`}
                className='rounded-sm border border-white/10 bg-[#05140b]/85 p-2 space-y-1.5'
              >
                <div className='flex items-center justify-between gap-2 pb-1 border-b border-white/10'>
                  <span
                    className={`text-[8.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded-xs border ${
                      isKnockoutDay
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/35'
                        : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                    }`}
                  >
                    {dayStr}
                  </span>
                  <span className='text-[7.5px] font-bold text-slate-400'>
                    {results.length} {results.length === 1 ? 'partido' : 'partidos'}
                  </span>
                </div>

                <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5'>
                  {results.map((r: any, rIdx: number) => {
                    const home = resolveTeamFromEntry(teams, r.hId);
                    const away = resolveTeamFromEntry(teams, r.aId);
                    const homeVis = resolveTeamVisuals(home?.name || r.homeName || 'Local', home || undefined);
                    const awayVis = resolveTeamVisuals(away?.name || r.awayName || 'Visitante', away || undefined);
                    const winnerId = resolveMatchWinnerId(r);
                    const homeWon = winnerId !== null && home && String(home.id) === String(winnerId);
                    const awayWon = winnerId !== null && away && String(away.id) === String(winnerId);
                    const hasPen = r.penH !== null && r.penH !== undefined && r.penA !== null && r.penA !== undefined;

                    return (
                      <div
                        key={`${idx}-${rIdx}`}
                        className='flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-xs bg-black/40 border border-white/10'
                      >
                        <div className='flex items-center gap-1 min-w-0 flex-1'>
                          <Shield
                            color1={homeVis.color1}
                            color2={homeVis.color2}
                            initial={homeVis.name}
                            size='xs'
                            isFlag={home?.isFlag ?? homeVis.isFlag}
                          />
                          <span
                            className={`text-[8.5px] font-bold uppercase leading-tight break-words ${
                              homeWon ? 'text-emerald-300 font-black' : 'text-slate-200'
                            }`}
                          >
                            {homeVis.name}
                          </span>
                        </div>

                        <div className='flex flex-col items-center shrink-0 px-1.5 py-0.5 rounded-xs bg-slate-950/85 border border-white/10 min-w-[38px]'>
                          <span className='text-[9px] font-black text-white tabular-nums'>
                            {r.sh ?? '-'} - {r.sa ?? '-'}
                          </span>
                          {hasPen && (
                            <span className='text-[6.5px] font-black text-amber-300 tabular-nums leading-none mt-0.5'>
                              ({r.penH}-{r.penA}p)
                            </span>
                          )}
                        </div>

                        <div className='flex items-center gap-1 min-w-0 flex-1 justify-end'>
                          <span
                            className={`text-[8.5px] font-bold uppercase leading-tight break-words text-right ${
                              awayWon ? 'text-emerald-300 font-black' : 'text-slate-200'
                            }`}
                          >
                            {awayVis.name}
                          </span>
                          <Shield
                            color1={awayVis.color1}
                            color2={awayVis.color2}
                            initial={awayVis.name}
                            size='xs'
                            isFlag={away?.isFlag ?? awayVis.isFlag}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export interface TournamentEditionDetailModalProps {
  entry: any;
  onClose: () => void;
  initialTab?: EditionDetailTab;
  championOverride?: any;
  finalMatchOverride?: any;
}

export const TournamentEditionDetailModal: React.FC<TournamentEditionDetailModalProps> = ({
  entry,
  onClose,
  initialTab,
  championOverride,
  finalMatchOverride
}) => {
  useBackHandler(true, onClose);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const compId = entry?.compId || 'C2';
  const title = entry?.name || (compId === 'C2' ? 'Copa del Mundo' : 'Competición');
  const rawWinner = championOverride || entry?.winner || null;
  const winnerVis = rawWinner?.name ? resolveTeamVisuals(rawWinner.name, rawWinner) : null;

  return (
    <div
      className='fixed inset-0 z-[130] bg-[#030c06]/65 flex items-center justify-center p-2 sm:p-3 shortland:p-1.5'
      onClick={onClose}
    >
      <div
        role='dialog'
        aria-modal='true'
        aria-label={`${title} — Edición Temporada ${entry?.season || ''}`}
        onClick={(e) => e.stopPropagation()}
        className='w-full max-w-3xl bg-[#06180d]/92 sim-modal-shell sim-view-enter border border-amber-400/40 rounded-md shadow-2xl overflow-hidden flex flex-col max-h-[94dvh]'
      >
        {/* Cabecera */}
        <div className='flex items-center justify-between gap-2.5 px-3.5 py-2.5 border-b border-emerald-400/20 bg-[#0b2817]/80 shrink-0'>
          <div className='flex items-center gap-2.5 min-w-0'>
            <div className='w-8 h-8 rounded-xs bg-white border border-slate-200/90 shadow-sm flex items-center justify-center p-0.5 shrink-0'>
              <CompetitionLogo compId={compId} size={22} showBackground={false} />
            </div>
            <div className='min-w-0'>
              <div className='flex items-center gap-1.5 flex-wrap'>
                <h3 className='text-xs sm:text-sm font-black uppercase italic text-amber-300 leading-tight break-words'>
                  {title}
                </h3>
                {entry?.season && (
                  <span className='text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-xs bg-amber-500/20 text-amber-200 border border-amber-400/35 shrink-0'>
                    Temporada {entry.season}
                  </span>
                )}
              </div>
              <p className='text-[8.5px] font-bold uppercase tracking-wider text-slate-300 leading-tight'>
                Fase de grupos, llaves eliminatorias y resultados
              </p>
            </div>
          </div>

          <button
            type='button'
            onClick={onClose}
            aria-label='Cerrar detalle de edición'
            className='shrink-0 p-1.5 rounded-sm bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white border border-white/10 active:scale-95 transition-all cursor-pointer'
          >
            <X size={14} />
          </button>
        </div>

        {/* Resumen del campeón */}
        {(winnerVis || finalMatchOverride) && (
          <div className='flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-gradient-to-r from-amber-500/12 via-black/40 to-emerald-500/10 border-b border-white/10 shrink-0'>
            {winnerVis && (
              <div className='flex items-center gap-2 min-w-0'>
                <Trophy size={14} className='text-amber-400 fill-amber-400 shrink-0' />
                <Shield
                  color1={winnerVis.color1}
                  color2={winnerVis.color2}
                  initial={winnerVis.name}
                  size='xs'
                  isFlag={rawWinner?.isFlag ?? winnerVis.isFlag}
                />
                <span className='text-[10px] font-black uppercase italic text-amber-200 leading-tight break-words'>
                  Campeón: {winnerVis.name}
                </span>
              </div>
            )}
            {finalMatchOverride && (
              <div className='flex items-center gap-1.5 text-[9px] font-black text-white bg-black/50 px-2 py-1 rounded-xs border border-white/10'>
                <span className='text-amber-400 uppercase text-[7.5px]'>Final</span>
                <span className='text-slate-300'>{finalMatchOverride.homeName}</span>
                <span className='text-amber-300 tabular-nums'>
                  {finalMatchOverride.homeScore}-{finalMatchOverride.awayScore}
                  {finalMatchOverride.penH !== null && finalMatchOverride.penH !== undefined
                    ? ` (${finalMatchOverride.penH}-${finalMatchOverride.penA}p)`
                    : ''}
                </span>
                <span className='text-slate-300'>{finalMatchOverride.awayName}</span>
              </div>
            )}
          </div>
        )}

        {/* Contenido scrollable */}
        <div className='overflow-y-auto p-3 custom-scrollbar flex-1 min-h-0'>
          <TournamentEditionContent entry={entry} initialTab={initialTab} />
        </div>
      </div>
    </div>
  );
};
