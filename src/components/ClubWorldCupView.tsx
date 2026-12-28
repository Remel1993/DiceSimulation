import React, { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  Globe,
  TrendingDown,
  Trophy
} from 'lucide-react';
import { Shield } from '@/components/ui/GameUI';
import {
  CWC_CYCLE_SEASONS,
  CWC_QUOTAS,
  getCWCCycleStatus,
  getCWCGroupStandings,
  type CWCConfederation,
  type CWCTeam,
  type CWCTie,
  type ClubWorldCupState
} from '@/lib/clubWorldCup';

interface ClubWorldCupViewProps {
  state: ClubWorldCupState;
  currentSeason?: number;
  highlightClubName?: string | null;
}

const CONFED_BADGE: Record<CWCConfederation, string> = {
  UEFA: 'bg-sky-500/18 border-sky-400/40 text-sky-200',
  CONMEBOL: 'bg-amber-500/18 border-amber-400/40 text-amber-200',
  CONCACAF: 'bg-emerald-500/18 border-emerald-400/40 text-emerald-200',
  AFC: 'bg-slate-500/25 border-slate-400/35 text-slate-200',
  CAF: 'bg-amber-700/25 border-amber-500/40 text-amber-100',
  OFC: 'bg-emerald-800/30 border-emerald-500/35 text-emerald-200'
};

const PHASE_TEXT: Record<ClubWorldCupState['phase'], string> = {
  groups: 'Fase de Grupos',
  Octavos: 'Octavos de Final',
  Cuartos: 'Cuartos de Final',
  Semis: 'Semifinales',
  Final: 'Gran Final',
  Terminado: 'Finalizado'
};

const CWCTieCard: React.FC<{
  tie: CWCTie;
  teamMap: Map<string, CWCTeam>;
  highlightClubName?: string | null;
}> = ({ tie, teamMap, highlightClubName }) => {
  const h = tie.hId ? teamMap.get(tie.hId) : undefined;
  const a = tie.aId ? teamMap.get(tie.aId) : undefined;
  const played = tie.sh != null && tie.sa != null;
  const hWon = tie.winnerId != null && h?.id === tie.winnerId;
  const aWon = tie.winnerId != null && a?.id === tie.winnerId;

  return (
    <div className='cn-stadium-panel rounded-lg border border-emerald-400/20 p-2.5 space-y-1.5'>
      <div className='flex items-center justify-between text-[9px] font-black uppercase tracking-wider text-slate-400'>
        <span className='truncate'>{tie.label}</span>
        {played && tie.penH != null && tie.penA != null && (
          <span className='text-amber-300 shrink-0'>Pen. {tie.penH}–{tie.penA}</span>
        )}
      </div>

      {[
        { team: h, score: tie.sh, won: hWon },
        { team: a, score: tie.sa, won: aWon }
      ].map((side, idx) => (
        <div
          key={idx}
          className={`flex items-center justify-between gap-2 ${
            side.team && highlightClubName && side.team.name === highlightClubName
              ? 'text-amber-300'
              : side.won
                ? 'text-emerald-300'
                : 'text-white'
          }`}
        >
          <div className='flex items-center gap-1.5 min-w-0'>
            {side.team ? (
              <Shield color1={side.team.color1} color2={side.team.color2} initial={side.team.name} size='xs' />
            ) : (
              <span className='w-5 h-5 rounded-full bg-white/10 shrink-0' />
            )}
            <span className={`text-[10.5px] truncate ${side.won ? 'font-black' : 'font-bold'}`}>
              {side.team?.name || 'Por definir'}
            </span>
            {side.team && (
              <span className={`px-1 rounded border text-[7.5px] font-black uppercase shrink-0 ${CONFED_BADGE[side.team.confed]}`}>
                {side.team.confed === 'CONMEBOL' ? 'CS' : side.team.confed === 'CONCACAF' ? 'CN' : side.team.confed}
              </span>
            )}
          </div>
          <span className={`min-w-[18px] text-center font-black tabular-nums text-[11px] ${side.won ? 'text-emerald-300' : 'text-slate-200'}`}>
            {played ? side.score : '–'}
          </span>
        </div>
      ))}
    </div>
  );
};

export const ClubWorldCupView: React.FC<ClubWorldCupViewProps> = ({
  state,
  currentSeason,
  highlightClubName = null
}) => {
  const [subView, setSubView] = useState<'groups' | 'bracket' | 'teams' | 'palmares'>('groups');
  const teamMap = useMemo(() => new Map(state.teams.map((t) => [t.id, t])), [state.teams]);
  const champion = state.championId ? teamMap.get(state.championId) : null;
  const runnerUp = state.runnerUpId ? teamMap.get(state.runnerUpId) : null;
  const cycle = getCWCCycleStatus(state, currentSeason ?? state.editionSeason ?? state.season);

  return (
    <div className='space-y-3'>
      {/* Header Banner — Exact Career Mode Broadcast Hero */}
      <div className='cn-match-hero rounded-xl p-3.5 sm:p-4 shadow-xl space-y-2.5'>
        <div className='flex flex-col md:flex-row md:items-center justify-between gap-3'>
          <div className='space-y-1 min-w-0'>
            <div className='flex flex-wrap items-center gap-2'>
              <span className='inline-flex items-center gap-1.5 text-sm sm:text-base font-black uppercase italic text-amber-300'>
                <Trophy size={16} />
                Mundial de Clubes · Edición Temp. {cycle.editionSeason}
              </span>
              <span className='px-2 py-0.5 rounded bg-[#082012]/80 border border-emerald-400/35 text-[9.5px] font-black uppercase text-emerald-200'>
                {PHASE_TEXT[state.phase]}
                {state.phase === 'groups' ? ` · J.${state.groupMatchday}/3` : ''}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[9px] font-black uppercase tabular-nums ${
                  cycle.isOffCycle
                    ? 'bg-amber-500/20 border-amber-400/45 text-amber-200'
                    : 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                }`}
              >
                <Calendar size={10} />
                {cycle.isOffCycle
                  ? `Próx.: Temp. ${cycle.nextEditionSeason} (en ${cycle.seasonsRemaining}T)`
                  : `Cada ${CWC_CYCLE_SEASONS} temp. · Próx. Temp. ${cycle.nextEditionSeason}`}
              </span>
            </div>
            <p className='text-[10px] font-bold text-slate-200'>
              Formato oficial (32 clubes · Grupos A–H): UEFA {CWC_QUOTAS.UEFA} · CONMEBOL {CWC_QUOTAS.CONMEBOL} · CONCACAF 4 + 1 Anfitrión · AFC {CWC_QUOTAS.AFC} · CAF {CWC_QUOTAS.CAF} · OFC {CWC_QUOTAS.OFC}
            </p>
            <p className='text-[9.5px] font-bold text-rose-200 flex items-center gap-1'>
              <TrendingDown size={11} />
              Eliminatoria a partido único con penales (sin 3er puesto) · UEFA con stats reales y resto con nerf progresivo.
            </p>
            {champion && (
              <p className='text-xs font-black text-amber-300 flex items-center gap-1.5 pt-0.5'>
                <Globe size={13} />
                Campeón Mundial (Temp. {cycle.editionSeason}): {champion.name} ({champion.confed})
                {runnerUp ? ` · Subcampeón: ${runnerUp.name}` : ''}
              </p>
            )}
          </div>

          <div className='flex flex-wrap items-center gap-1.5 shrink-0'>
            <span
              title={`Sincronizado con el calendario oficial de Carrera (cada ${CWC_CYCLE_SEASONS} temporadas).`}
              className='h-8 px-2.5 rounded-md bg-black/45 border border-emerald-400/25 text-emerald-200 text-[9.5px] font-bold flex items-center gap-1.5'
            >
              <Calendar size={12} className='text-emerald-300 shrink-0' />
              {state.phase === 'Terminado'
                ? `Finalizado · Próx. Temp. ${cycle.nextEditionSeason}`
                : 'Sincronizado con calendario oficial'}
            </span>
          </div>
        </div>

        <div className='flex items-center gap-1.5 overflow-x-auto custom-scrollbar'>
          {(
            [
              { id: 'groups', label: 'Grupos (A–H)' },
              { id: 'bracket', label: 'Eliminatorias (1/8 → Final)' },
              { id: 'teams', label: `Tabla de Nerf (${state.teams.length})` },
              { id: 'palmares', label: `Palmarés (${state.palmares.length})` }
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type='button'
              onClick={() => setSubView(t.id)}
              className={`px-3 py-1 rounded-md text-[10px] font-black uppercase tracking-wider whitespace-nowrap cursor-pointer border ${
                subView === t.id
                  ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                  : 'bg-black/30 border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Off-cycle countdown notice */}
      {cycle.isOffCycle && (
        <div className='rounded-lg bg-amber-500/10 border border-amber-400/35 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px]'>
          <span className='font-bold text-amber-200'>
            Edición de la Temp. {cycle.editionSeason} finalizada. El Mundial de Clubes se disputa cada {CWC_CYCLE_SEASONS} temporadas.
          </span>
          <span className='font-black uppercase text-white tabular-nums'>
            Próximo torneo: Temp. {cycle.nextEditionSeason} (faltan {cycle.seasonsRemaining} {cycle.seasonsRemaining === 1 ? 'temporada' : 'temporadas'})
          </span>
        </div>
      )}

      {/* GROUPS A–H — CareerStandingsTable Quality */}
      {subView === 'groups' && (
        <div className='grid grid-cols-1 lg:grid-cols-2 gap-3'>
          {state.groups.map((grp) => {
            const ranked = getCWCGroupStandings(state, grp.id);
            return (
              <div key={grp.id} className='cn-stadium-panel rounded-xl border border-emerald-400/22 p-2.5 space-y-2 shadow-lg'>
                <div className='flex items-center justify-between px-0.5'>
                  <span className='text-xs font-black uppercase italic text-amber-300 tracking-wide'>
                    Grupo {grp.id}
                  </span>
                  <span className='text-[9.5px] font-bold text-emerald-300'>
                    Top 2 a Octavos
                  </span>
                </div>
                <div className='bg-[#0b1511]/90 rounded-lg border border-emerald-400/20 overflow-hidden'>
                  <table className='w-full text-left border-collapse text-[10px]'>
                    <thead className='bg-[#0a2215]'>
                      <tr className='border-b border-emerald-400/25 text-[9px] font-bold uppercase tracking-wider text-[#d9e4dd]'>
                        <th className='py-1.5 px-1.5 w-[32px] text-center'>#</th>
                        <th className='py-1.5 px-1.5'>Club</th>
                        <th className='py-1.5 px-1 text-center'>Stats</th>
                        <th className='py-1.5 px-1 text-center w-[28px]'>PJ</th>
                        <th className='py-1.5 px-1 text-center w-[32px]'>DG</th>
                        <th className='py-1.5 px-2 text-center w-[36px] text-amber-300'>PTS</th>
                      </tr>
                    </thead>
                    <tbody className='divide-y divide-white/[0.06]'>
                      {ranked.map((t, idx) => {
                        const rank = idx + 1;
                        const adv = rank <= 2;
                        const dg = t.gf - t.ga;
                        const isHi = highlightClubName && t.name === highlightClubName;
                        const rowBg = isHi
                          ? 'bg-[#064e3b]/85'
                          : adv
                            ? 'bg-[#0c2118]/90 hover:bg-[#17211d]'
                            : idx % 2 === 1
                              ? 'bg-[#121c18] hover:bg-[#17211d]'
                              : 'bg-[#0b1511] hover:bg-[#17211d]';
                        return (
                          <tr key={t.id} className={`${rowBg} transition-colors`}>
                            <td className='py-1.5 px-1.5 text-center'>
                              <div className='flex items-center justify-center gap-1'>
                                <span className={`w-[2.5px] h-3.5 rounded-full shrink-0 ${adv ? 'bg-emerald-400' : 'bg-transparent'}`} />
                                <span className={`font-black tabular-nums text-[10px] w-[10px] text-right ${adv ? 'text-emerald-300' : 'text-slate-400'}`}>{rank}</span>
                              </div>
                            </td>
                            <td className='py-1.5 px-1.5'>
                              <div className='flex items-center gap-1.5 min-w-0'>
                                <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' />
                                <span className={`font-bold uppercase truncate ${isHi ? 'text-amber-300' : 'text-white'}`}>{t.name}</span>
                                <span className={`px-1 rounded border text-[7.5px] font-black uppercase shrink-0 ${CONFED_BADGE[t.confed]}`}>
                                  {t.confed === 'CONMEBOL' ? 'CS' : t.confed === 'CONCACAF' ? 'CN' : t.confed}
                                </span>
                              </div>
                            </td>
                            <td className='py-1.5 px-1 text-center tabular-nums font-bold'>
                              <span className={t.nerfDelta < 0 ? 'text-rose-300' : 'text-sky-200'}>
                                {t.att}/{t.opp}/{t.def}
                              </span>
                            </td>
                            <td className='py-1.5 px-1 text-center font-bold tabular-nums text-slate-200'>{t.p}</td>
                            <td className={`py-1.5 px-1 text-center font-bold tabular-nums ${dg > 0 ? 'text-emerald-300' : dg < 0 ? 'text-rose-300' : 'text-slate-400'}`}>
                              {dg > 0 ? `+${dg}` : dg}
                            </td>
                            <td className='py-1.5 px-2 text-center font-black tabular-nums text-emerald-400 text-[10.5px]'>{t.pts}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className='grid grid-cols-1 sm:grid-cols-2 gap-1'>
                  {grp.matches.map((m) => {
                    const h = teamMap.get(m.homeId);
                    const a = teamMap.get(m.awayId);
                    return (
                      <div key={m.id} className='flex items-center justify-between gap-1.5 text-[9.5px] px-2 py-1 rounded-md bg-[#0b1511]/80 border border-white/[0.06]'>
                        <span className='truncate font-bold text-slate-200 flex-1'>{h?.name}</span>
                        <span className='px-1.5 py-0.5 rounded bg-[#0a2215] border border-emerald-400/20 font-black tabular-nums text-emerald-300 shrink-0'>
                          {m.sh != null ? `${m.sh}-${m.sa}` : `J${m.round}`}
                        </span>
                        <span className='truncate font-bold text-slate-200 flex-1 text-right'>{a?.name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* BRACKET (Octavos -> Cuartos -> Semis -> Gran Final) */}
      {subView === 'bracket' && (
        <div className='space-y-3'>
          {!state.bracket ? (
            <div className='rounded-lg border border-white/10 bg-black/35 p-6 text-center text-xs font-bold text-slate-300'>
              Completa las 3 jornadas de la Fase de Grupos (A–H) para definir los cruces de Octavos de Final.
            </div>
          ) : (
            <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3'>
              <div className='space-y-2'>
                <h4 className='text-[10px] font-black uppercase tracking-wider text-emerald-300'>
                  Octavos de Final (8)
                </h4>
                {state.bracket.Octavos.map((t) => (
                  <CWCTieCard key={t.id} tie={t} teamMap={teamMap} highlightClubName={highlightClubName} />
                ))}
              </div>
              <div className='space-y-2'>
                <h4 className='text-[10px] font-black uppercase tracking-wider text-emerald-300'>
                  Cuartos de Final (4)
                </h4>
                {state.bracket.Cuartos.map((t) => (
                  <CWCTieCard key={t.id} tie={t} teamMap={teamMap} highlightClubName={highlightClubName} />
                ))}
              </div>
              <div className='space-y-2'>
                <h4 className='text-[10px] font-black uppercase tracking-wider text-sky-300'>
                  Semifinales (2)
                </h4>
                {state.bracket.Semis.map((t) => (
                  <CWCTieCard key={t.id} tie={t} teamMap={teamMap} highlightClubName={highlightClubName} />
                ))}
              </div>
              <div className='space-y-2'>
                <h4 className='text-[10px] font-black uppercase tracking-wider text-amber-300'>
                  Gran Final
                </h4>
                {state.bracket.Final.map((t) => (
                  <CWCTieCard key={t.id} tie={t} teamMap={teamMap} highlightClubName={highlightClubName} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TRANSPARENT NERF TABLE (32 clubs) — CareerStandingsTable Quality */}
      {subView === 'teams' && (
        <div className='cn-stadium-panel rounded-xl border border-emerald-400/22 p-2.5 sm:p-3'>
          <div className='overflow-auto max-h-[60dvh] rounded-lg border border-emerald-400/22 bg-[#0b1511]/90 custom-scrollbar'>
            <table className='w-full text-left border-collapse min-w-[700px]'>
              <thead className='sticky top-0 z-30 bg-[#0a2215]'>
                <tr className='border-b border-emerald-400/25 text-[9.5px] font-bold uppercase tracking-wider text-[#d9e4dd]'>
                  <th className='py-2 px-2.5'>Club</th>
                  <th className='py-2 px-2 text-center'>Grupo</th>
                  <th className='py-2 px-2 text-center'>Confed.</th>
                  <th className='py-2 px-2'>Vía de Clasificación</th>
                  <th className='py-2 px-2 text-center'>Base Local</th>
                  <th className='py-2 px-2 text-center'>Mundial (Activo)</th>
                  <th className='py-2 px-2 text-center'>Ajuste Nerf</th>
                </tr>
              </thead>
              <tbody className='divide-y divide-white/[0.06] text-[10.5px]'>
                {[...state.teams]
                  .sort((a, b) => (b.att + b.opp + b.def) - (a.att + a.opp + a.def))
                  .map((t, idx) => (
                    <tr key={t.id} className={`${idx % 2 === 1 ? 'bg-[#121c18]' : 'bg-[#0b1511]'} hover:bg-[#17211d] transition-colors`}>
                      <td className='py-1.5 px-2.5'>
                        <div className='flex items-center gap-2'>
                          <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' />
                          <span className='font-bold uppercase text-white'>{t.name}</span>
                          {t.isHost && (
                            <span className='px-1 py-0.2 rounded bg-amber-500/20 border border-amber-400/40 text-[7.5px] font-black uppercase text-amber-200'>
                              Anfitrión
                            </span>
                          )}
                        </div>
                      </td>
                      <td className='py-1.5 px-2 text-center font-black text-amber-300'>
                        {t.groupId}
                      </td>
                      <td className='py-1.5 px-2 text-center'>
                        <span className={`px-1.5 py-0.5 rounded border text-[8.5px] font-black uppercase ${CONFED_BADGE[t.confed]}`}>
                          {t.confed}
                        </span>
                      </td>
                      <td className='py-1.5 px-2 text-[10px] text-slate-300 font-semibold'>{t.qualificationTag}</td>
                      <td className='py-1.5 px-2 text-center tabular-nums text-slate-300 font-bold'>
                        {t.baseAtt}/{t.baseOpp}/{t.baseDef} ({t.baseAtt + t.baseOpp + t.baseDef})
                      </td>
                      <td className='py-1.5 px-2 text-center tabular-nums font-black text-white'>
                        {t.att}/{t.opp}/{t.def} ({t.att + t.opp + t.def})
                      </td>
                      <td className='py-1.5 px-2 text-center font-black tabular-nums'>
                        {t.nerfDelta < 0 ? (
                          <span className='inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-rose-200 text-[9.5px]'>
                            <TrendingDown size={10} /> {t.nerfDelta}
                          </span>
                        ) : (
                          <span className='px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-400/35 text-sky-200 text-[9.5px]'>
                            Sin nerf
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PALMARÉS */}
      {subView === 'palmares' && (
        <div className='space-y-2'>
          {state.palmares.length === 0 ? (
            <div className='rounded-lg border border-white/10 bg-black/35 p-8 text-center space-y-1.5'>
              <Award size={24} className='mx-auto text-amber-400/70' />
              <p className='text-xs font-bold text-slate-300'>
                Aún no hay campeones registrados del Mundial de Clubes.
              </p>
            </div>
          ) : (
            state.palmares.map((entry) => (
              <div key={entry.season} className='rounded-lg border border-white/15 bg-black/35 p-3 flex flex-wrap items-center justify-between gap-2'>
                <div className='flex items-center gap-2'>
                  <span className='px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/45 text-[10px] font-black text-amber-200'>
                    T.{entry.season}
                  </span>
                  <Trophy size={14} className='text-amber-300' />
                  <span className='text-xs font-black text-white'>{entry.champion}</span>
                  <span className={`px-1.5 py-0.5 rounded border text-[8.5px] font-black uppercase ${CONFED_BADGE[entry.championConfed]}`}>
                    {entry.championConfed}
                  </span>
                </div>
                <div className='text-[10px] font-bold text-slate-300'>
                  Subcampeón: {entry.runnerUp} ({entry.runnerUpConfed})
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
