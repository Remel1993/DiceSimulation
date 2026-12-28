import React, { useMemo, useState } from 'react';
import {
  Award,
  Briefcase,
  Dices,
  Flame,
  RotateCcw,
  Shield as ShieldIcon,
  Shuffle,
  Sparkles,
  Target,
  TrendingDown,
  Trophy,
  Zap
} from 'lucide-react';
import { Shield } from '@/components/ui/GameUI';
import { Panel, Stat } from '@/components/career/CareerSharedUI';
import { roll1D6 } from '@/lib/career';
import {
  CONFEDERATION_CONFIGS,
  CONFEDERATION_MAP,
  simulateRoWLeagueRound,
  type ConfederationId,
  type RestOfWorldState,
  type RoWTeam
} from '@/lib/restOfWorld';
import {
  applyRoWCareerUpgrade,
  awardRoWCareerTrophyIfEligible,
  computeRoWObjective,
  createRoWCareer,
  drawRandomRoWClub,
  generateEuropeanBridgeOffers,
  generateRoWJobOffers,
  getNextRoWLeagueFixture,
  getRoWCareerEffectiveStats,
  getRoWCareerPosition,
  getRoWUpgradeCost,
  recordRoWCareerMatch,
  type EuropeanBridgeOffer,
  type RoWCareerState,
  type RoWJobOffer
} from '@/lib/rowCareer';

interface RoWCareerPanelProps {
  rowState: RestOfWorldState;
  career: RoWCareerState | null;
  europeanComps?: any;
  onUpdateRowState: (next: RestOfWorldState) => void;
  onUpdateCareer: (next: RoWCareerState | null) => void;
  onJumpToLeague: (confedId: ConfederationId, leagueCode: string) => void;
  onJumpToClubWorldCup: () => void;
  onAcceptEuropeanOffer?: (offer: EuropeanBridgeOffer, rowCareer: RoWCareerState) => void;
}

interface DiceMatchDetail {
  homeName: string;
  awayName: string;
  sh: number;
  sa: number;
  rolls: Array<{ side: 'H' | 'A'; idx: number; attDie: number; defDie: number | null; scored: boolean }>;
  isUserHome: boolean;
  round: number;
  compLabel: string;
}

function playDetailed1D6(
  homeName: string,
  awayName: string,
  h: { att: number; opp: number; def: number },
  a: { att: number; opp: number; def: number },
  isUserHome: boolean,
  round: number,
  compLabel: string
): DiceMatchDetail {
  const rolls: DiceMatchDetail['rolls'] = [];
  let sh = 0;
  let sa = 0;

  for (let i = 0; i < h.opp; i++) {
    const attDie = roll1D6();
    if (attDie > h.att) {
      rolls.push({ side: 'H', idx: i + 1, attDie, defDie: null, scored: false });
    } else {
      const defDie = roll1D6();
      const scored = defDie > a.def;
      if (scored) sh++;
      rolls.push({ side: 'H', idx: i + 1, attDie, defDie, scored });
    }
  }

  for (let i = 0; i < a.opp; i++) {
    const attDie = roll1D6();
    if (attDie > a.att) {
      rolls.push({ side: 'A', idx: i + 1, attDie, defDie: null, scored: false });
    } else {
      const defDie = roll1D6();
      const scored = defDie > h.def;
      if (scored) sa++;
      rolls.push({ side: 'A', idx: i + 1, attDie, defDie, scored });
    }
  }

  return { homeName, awayName, sh, sa, rolls, isUserHome, round, compLabel };
}

export const RoWCareerPanel: React.FC<RoWCareerPanelProps> = ({
  rowState,
  career,
  europeanComps,
  onUpdateRowState,
  onUpdateCareer,
  onJumpToLeague,
  onJumpToClubWorldCup,
  onAcceptEuropeanOffer
}) => {
  // Creation state when no career is active
  const [managerName, setManagerName] = useState('Míster');
  const [pickConfed, setPickConfed] = useState<ConfederationId>('CONCACAF');
  const [pickLeague, setPickLeague] = useState<string>('NI');
  const [pickTeamId, setPickTeamId] = useState<number | null>(null);

  // Active career UI state
  const [subTab, setSubTab] = useState<'hub' | 'training' | 'offers' | 'history'>('hub');
  const [lastDiceMatch, setLastDiceMatch] = useState<DiceMatchDetail | null>(null);
  const [offers, setOffers] = useState<RoWJobOffer[]>([]);
  const [euRefreshSeed, setEuRefreshSeed] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);

  const euroBridge = useMemo(
    () => (career ? generateEuropeanBridgeOffers(career, europeanComps) : null),
    [career, europeanComps, euRefreshSeed]
  );

  const selectedConfedCfg = CONFEDERATION_MAP[pickConfed];
  const validLeagueCode = rowState.confederations[pickConfed]?.leagues[pickLeague]
    ? pickLeague
    : rowState.confederations[pickConfed]?.leagueOrder[0] || '';
  const creationLeague = rowState.confederations[pickConfed]?.leagues[validLeagueCode] || null;
  const creationTeams = creationLeague?.teams || [];
  const chosenTeam: RoWTeam | undefined =
    creationTeams.find((t) => t.id === pickTeamId) || creationTeams[0];

  const myLeague = career ? rowState.confederations[career.confedId]?.leagues[career.leagueCode] : null;
  const myTeam = myLeague?.teams.find((t) => t.id === career?.teamId) || null;
  const myPosition = useMemo(
    () => (career ? getRoWCareerPosition(rowState, career) : null),
    [rowState, career]
  );
  const nextFixture = useMemo(
    () => (career ? getNextRoWLeagueFixture(rowState, career) : null),
    [rowState, career]
  );

  // ===== CLUB SELECTION / NEW CAREER =====
  if (!career || !myTeam || !myLeague) {
    return (
      <div className='space-y-3'>
        <Panel className='p-3.5 sm:p-4 space-y-3 border border-emerald-400/25'>
          <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-2'>
            <div>
              <h3 className='text-sm sm:text-base font-black uppercase italic text-amber-300 flex items-center gap-2'>
                <Briefcase size={16} />
                Modo Carrera · Resto del Mundo
              </h3>
              <p className='text-[10.5px] font-semibold text-emerald-200/90'>
                Dirige cualquiera de los 310 clubes en 32 ligas (CONMEBOL, CONCACAF, AFC, CAF y OFC). Tu partida europea se mantiene separada e intacta.
              </p>
            </div>
            <div className='flex items-center gap-1.5 shrink-0'>
              <button
                type='button'
                onClick={() => {
                  const pick = drawRandomRoWClub(rowState, { onlyMinor: true });
                  if (!pick) return;
                  setPickConfed(pick.confedId);
                  setPickLeague(pick.leagueCode);
                  setPickTeamId(pick.team.id);
                }}
                className='h-8 px-2.5 rounded-md bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-emerald-200 text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer'
              >
                <Shuffle size={12} /> Azar Liga Menor
              </button>
              <button
                type='button'
                onClick={() => {
                  const pick = drawRandomRoWClub(rowState);
                  if (!pick) return;
                  setPickConfed(pick.confedId);
                  setPickLeague(pick.leagueCode);
                  setPickTeamId(pick.team.id);
                }}
                className='h-8 px-2.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-amber-200 text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer'
              >
                <Dices size={12} /> Azar Global
              </button>
            </div>
          </div>

          <div className='grid grid-cols-1 md:grid-cols-3 gap-3'>
            <label className='block space-y-1'>
              <span className='text-[9.5px] font-black uppercase text-slate-300'>Nombre del Míster</span>
              <input
                type='text'
                value={managerName}
                maxLength={24}
                onChange={(e) => setManagerName(e.target.value)}
                placeholder='Tu nombre'
                className='w-full h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs font-bold text-white outline-none focus:border-emerald-400'
              />
            </label>

            <label className='block space-y-1'>
              <span className='text-[9.5px] font-black uppercase text-slate-300'>Confederación</span>
              <select
                value={pickConfed}
                onChange={(e) => {
                  const id = e.target.value as ConfederationId;
                  setPickConfed(id);
                  const firstLg = rowState.confederations[id]?.leagueOrder[0] || '';
                  setPickLeague(firstLg);
                  setPickTeamId(null);
                }}
                className='w-full h-9 px-2.5 rounded-lg bg-black/60 border border-white/15 text-xs font-bold text-white outline-none focus:border-emerald-400'
              >
                {CONFEDERATION_CONFIGS.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>

            <label className='block space-y-1'>
              <span className='text-[9.5px] font-black uppercase text-slate-300'>Liga ({selectedConfedCfg.leagues.length})</span>
              <select
                value={validLeagueCode}
                onChange={(e) => {
                  setPickLeague(e.target.value);
                  setPickTeamId(null);
                }}
                className='w-full h-9 px-2.5 rounded-lg bg-black/60 border border-white/15 text-xs font-bold text-white outline-none focus:border-emerald-400'
              >
                {rowState.confederations[pickConfed].leagueOrder.map((code) => {
                  const lg = rowState.confederations[pickConfed].leagues[code];
                  return (
                    <option key={code} value={code}>
                      {lg.country} — {lg.name} ({lg.teams.length})
                    </option>
                  );
                })}
              </select>
            </label>
          </div>

          {/* Club Grid */}
          <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 max-h-[260px] overflow-y-auto custom-scrollbar pr-0.5'>
            {creationTeams.map((t) => {
              const selected = chosenTeam?.id === t.id;
              return (
                <button
                  key={t.id}
                  type='button'
                  onClick={() => setPickTeamId(t.id)}
                  className={`p-2 rounded-lg border text-left transition-all cursor-pointer flex items-center gap-2 min-w-0 ${
                    selected
                      ? 'bg-emerald-600/35 border-amber-300 shadow-md'
                      : 'bg-black/40 border-white/10 hover:bg-white/10'
                  }`}
                >
                  <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' />
                  <div className='min-w-0'>
                    <div className='text-[10px] font-black text-white truncate'>{t.name}</div>
                    <div className='text-[9px] font-bold text-emerald-300 tabular-nums'>
                      {t.att}/{t.opp}/{t.def} (OVR {t.att + t.opp + t.def})
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {chosenTeam && (
            <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-white/10'>
              <div className='flex items-center gap-2.5'>
                <Shield color1={chosenTeam.color1} color2={chosenTeam.color2} initial={chosenTeam.name} size='sm' />
                <div>
                  <div className='text-xs font-black uppercase italic text-white'>{chosenTeam.name}</div>
                  <div className='text-[10px] text-emerald-300 font-bold'>
                    {creationLeague?.name} · Base {chosenTeam.att}/{chosenTeam.opp}/{chosenTeam.def}
                  </div>
                </div>
              </div>
              <button
                type='button'
                data-sfx='action'
                onClick={() => {
                  const created = createRoWCareer({
                    managerName,
                    rowState,
                    confedId: pickConfed,
                    leagueCode: validLeagueCode,
                    teamId: chosenTeam.id
                  });
                  if (created) onUpdateCareer(created);
                }}
                className='cn-primary-cta h-10 px-5 rounded-lg text-xs font-black uppercase italic tracking-wider flex items-center justify-center gap-2 cursor-pointer'
              >
                <Briefcase size={14} />
                Firmar Contrato e Iniciar Carrera
              </button>
            </div>
          )}
        </Panel>
      </div>
    );
  }

  // ===== ACTIVE CAREER DASHBOARD =====
  const domStats = getRoWCareerEffectiveStats(career, myTeam, 'domestic');
  const cupStats = getRoWCareerEffectiveStats(career, myTeam, 'confederation');
  const cwcStats = getRoWCareerEffectiveStats(career, myTeam, 'clubWorldCup');

  const handlePlayLeagueMatch = () => {
    if (!nextFixture) return;
    const hBase = nextFixture.isHome ? myTeam : nextFixture.opponent;
    const aBase = nextFixture.isHome ? nextFixture.opponent : myTeam;
    const hEff = nextFixture.isHome ? domStats : { att: hBase.att, opp: hBase.opp, def: hBase.def };
    const aEff = !nextFixture.isHome ? domStats : { att: aBase.att, opp: aBase.opp, def: aBase.def };

    const detail = playDetailed1D6(
      hBase.name,
      aBase.name,
      hEff,
      aEff,
      nextFixture.isHome,
      nextFixture.round,
      myLeague.name
    );
    setLastDiceMatch(detail);

    const nextRow = simulateRoWLeagueRound(rowState, career.confedId, career.leagueCode, {
      homeId: hBase.id,
      awayId: aBase.id,
      sh: detail.sh,
      sa: detail.sa
    });
    onUpdateRowState(nextRow);

    let nextCareer = recordRoWCareerMatch(career, {
      compLabel: myLeague.name,
      scope: 'league',
      roundLabel: `J.${nextFixture.round}`,
      isHome: nextFixture.isHome,
      opponentName: nextFixture.opponent.name,
      gf: nextFixture.isHome ? detail.sh : detail.sa,
      ga: nextFixture.isHome ? detail.sa : detail.sh
    });

    // Check league champion trophy!
    const updatedLeague = nextRow.confederations[career.confedId].leagues[career.leagueCode];
    if (updatedLeague.champion === career.teamName) {
      nextCareer = awardRoWCareerTrophyIfEligible(nextCareer, myLeague.name, 'league');
    }
    onUpdateCareer(nextCareer);
  };

  return (
    <div className='space-y-3'>
      {/* Manager Header — exact Career Mode Panel + Stat strip */}
      <Panel className='p-3 sm:p-3.5 border border-emerald-400/25 space-y-3'>
        <div className='flex flex-col md:flex-row md:items-center justify-between gap-2.5'>
          <div className='flex items-center gap-3 min-w-0'>
            <Shield color1={career.color1} color2={career.color2} initial={career.teamName} size='md' />
            <div className='min-w-0'>
              <div className='flex flex-wrap items-center gap-2'>
                <h3 className='text-sm sm:text-base font-black uppercase italic text-white truncate'>
                  {career.teamName}
                </h3>
                <span className='px-2 py-0.5 rounded bg-[#064e3b]/80 border border-[#22c55e]/45 text-[9.5px] font-black text-emerald-200 tabular-nums'>
                  {myPosition ? `${myPosition}º en ${myLeague.shortName}` : myLeague.shortName}
                </span>
              </div>
              <p className='text-[10px] font-semibold text-slate-300 mt-0.5'>
                DT <span className='text-amber-300 font-black'>{career.managerName}</span>
                <span aria-hidden='true' className='mx-1.5 text-slate-500'>·</span>
                <span>{CONFEDERATION_MAP[career.confedId].name}</span>
                <span aria-hidden='true' className='mx-1.5 text-slate-500'>·</span>
                <span className='tabular-nums'>Temp. {myLeague.teams.length > 0 ? rowState.confederations[career.confedId].season : career.season}</span>
              </p>
            </div>
          </div>

          <div className='flex items-center gap-1.5 shrink-0'>
            <button
              type='button'
              onClick={() => onJumpToLeague(career.confedId, career.leagueCode)}
              className='h-8 px-2.5 rounded-lg bg-[#064e3b]/75 hover:bg-[#065f46] border border-[#22c55e]/45 text-[10px] font-black uppercase text-emerald-100 whitespace-nowrap cursor-pointer transition-colors'
            >
              Ver Mi Liga
            </button>
            <button
              type='button'
              onClick={onJumpToClubWorldCup}
              className='h-8 px-2.5 rounded-lg bg-[#0c2d3b]/80 hover:bg-[#114257] border border-cyan-400/45 text-[10px] font-black uppercase text-cyan-100 whitespace-nowrap cursor-pointer transition-colors'
            >
              Mundial Clubes
            </button>
            {confirmReset ? (
              <div className='flex items-center gap-1'>
                <button
                  type='button'
                  onClick={() => setConfirmReset(false)}
                  className='h-8 px-2 rounded-lg bg-white/10 text-white text-[10px] font-black uppercase cursor-pointer'
                >
                  No
                </button>
                <button
                  type='button'
                  onClick={() => {
                    onUpdateCareer(null);
                    setConfirmReset(false);
                  }}
                  className='h-8 px-2 rounded-lg bg-rose-600 text-white text-[10px] font-black uppercase cursor-pointer'
                >
                  Borrar
                </button>
              </div>
            ) : (
              <button
                type='button'
                onClick={() => setConfirmReset(true)}
                className='h-8 w-8 rounded-lg bg-[#0b1511]/80 hover:bg-rose-500/30 border border-white/10 text-slate-300 flex items-center justify-center cursor-pointer transition-colors'
                title='Reiniciar carrera Resto del Mundo'
              >
                <RotateCcw size={13} />
              </button>
            )}
          </div>
        </div>

        {/* Career Mode Stat KPI Strip */}
        <div className='grid grid-cols-2 sm:grid-cols-4 gap-2'>
          <Stat label='Puntos PE' value={career.pe} hint='Entrenamiento' accent='blue' />
          <Stat label='Moral' value={`${career.morale}%`} hint='Vestuario' accent='emerald' />
          <Stat label='Reputación' value={career.reputation} hint={career.reputation >= 45 ? 'Ojeadores EU' : 'Meta EU: 45'} accent='amber' />
          <Stat label='Balance' value={`${career.careerStats.w}V-${career.careerStats.d}E-${career.careerStats.l}D`} hint={`${career.trophies.length} trofeo${career.trophies.length === 1 ? '' : 's'}`} accent='sky' />
        </div>

        {/* Career Mode Navigation Bar */}
        <div className='flex items-center gap-1 p-1 bg-[#041109]/85 rounded-lg border border-emerald-400/20 overflow-x-auto no-scrollbar'>
          {(
            [
              { id: 'hub', label: 'Inicio', icon: Target },
              { id: 'training', label: 'Entrenamiento', icon: Zap },
              { id: 'offers', label: 'Ofertas', icon: Briefcase },
              { id: 'history', label: `Palmarés (${career.trophies.length})`, icon: Trophy }
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type='button'
                onClick={() => {
                  setSubTab(t.id);
                  if (t.id === 'offers') setOffers(generateRoWJobOffers(career, rowState));
                }}
                className={`flex-1 min-h-[36px] px-3 py-1.5 rounded-md text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer border transition-all ${
                  active
                    ? 'bg-[#064e3b]/85 text-white border-[#22c55e]/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                    : 'text-[#c6d0ca] hover:text-white hover:bg-white/[0.06] border-transparent'
                }`}
              >
                <Icon size={13} className={active ? 'text-[#22c55e]' : 'opacity-80'} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </Panel>

      {/* HUB — Matchday Broadcast Hero Card + Nerf + Recent Form */}
      {subTab === 'hub' && (
        <div className='grid grid-cols-1 lg:grid-cols-12 gap-3'>
          <div className='lg:col-span-7 space-y-3'>
            <div className='cn-match-hero rounded-xl p-3.5 sm:p-4 space-y-3'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <span className='text-[10px] font-black uppercase tracking-wider text-emerald-300'>
                  Objetivo · {career.objective.label}
                </span>
                <span className='text-[10px] font-bold text-amber-200 tabular-nums'>
                  {myLeague.name}
                </span>
              </div>

              {nextFixture ? (
                <div className='space-y-3'>
                  <div className='text-center text-[10px] font-black uppercase tracking-widest text-amber-300'>
                    Jornada {nextFixture.round} de {myLeague.schedule.length}
                  </div>
                  <div className='bg-[#0b1511]/70 rounded-xl border border-white/[0.08] p-3.5 flex items-center justify-between gap-3'>
                    <div className='flex flex-col items-center gap-1.5 flex-1 min-w-0'>
                      <Shield
                        color1={nextFixture.isHome ? myTeam.color1 : nextFixture.opponent.color1}
                        color2={nextFixture.isHome ? myTeam.color2 : nextFixture.opponent.color2}
                        initial={nextFixture.isHome ? myTeam.name : nextFixture.opponent.name}
                        size='lg'
                      />
                      <span className='text-xs font-black uppercase italic text-white text-center truncate w-full'>
                        {nextFixture.isHome ? myTeam.name : nextFixture.opponent.name}
                      </span>
                      <span className='text-[10px] font-black text-emerald-300 tabular-nums'>
                        {nextFixture.isHome ? `${domStats.att} · ${domStats.opp} · ${domStats.def}` : `${nextFixture.opponent.att} · ${nextFixture.opponent.opp} · ${nextFixture.opponent.def}`}
                      </span>
                    </div>

                    <div className='flex flex-col items-center gap-1 shrink-0 px-1'>
                      <span className='text-sm font-black italic text-amber-300'>VS</span>
                      <span className='text-[8.5px] font-bold uppercase text-slate-400'>
                        {nextFixture.isHome ? 'Local' : 'Visita'}
                      </span>
                    </div>

                    <div className='flex flex-col items-center gap-1.5 flex-1 min-w-0'>
                      <Shield
                        color1={!nextFixture.isHome ? myTeam.color1 : nextFixture.opponent.color1}
                        color2={!nextFixture.isHome ? myTeam.color2 : nextFixture.opponent.color2}
                        initial={!nextFixture.isHome ? myTeam.name : nextFixture.opponent.name}
                        size='lg'
                      />
                      <span className='text-xs font-black uppercase italic text-white text-center truncate w-full'>
                        {!nextFixture.isHome ? myTeam.name : nextFixture.opponent.name}
                      </span>
                      <span className='text-[10px] font-black text-emerald-300 tabular-nums'>
                        {!nextFixture.isHome ? `${domStats.att} · ${domStats.opp} · ${domStats.def}` : `${nextFixture.opponent.att} · ${nextFixture.opponent.opp} · ${nextFixture.opponent.def}`}
                      </span>
                    </div>
                  </div>

                  <button
                    type='button'
                    data-sfx='action'
                    onClick={handlePlayLeagueMatch}
                    className='w-full cn-primary-cta h-11 rounded-lg text-xs font-black uppercase italic tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-lg'
                  >
                    <Dices size={16} />
                    Jugar Partido con Dados 1D6
                  </button>
                </div>
              ) : (
                <div className='rounded-lg bg-amber-500/15 border border-amber-400/40 p-4 text-center space-y-1'>
                  <Trophy size={22} className='mx-auto text-amber-300' />
                  <p className='text-xs font-black uppercase italic text-white'>
                    Liga Finalizada · Campeón: {myLeague.champion}
                  </p>
                  <p className='text-[10px] text-emerald-200'>
                    Avanza a la siguiente temporada global o explora ofertas en la pestaña «Ofertas».
                  </p>
                </div>
              )}

              {/* Live 1D6 Roll Breakdown */}
              {lastDiceMatch && (
                <div className='rounded-lg bg-[#041109] border border-emerald-400/35 p-3 space-y-2'>
                  <div className='flex items-center justify-between'>
                    <span className='text-[9.5px] font-black uppercase text-emerald-300'>
                      Resultado Dados 1D6 · J.{lastDiceMatch.round}
                    </span>
                    <span className='text-sm font-black italic text-white tabular-nums'>
                      {lastDiceMatch.homeName} {lastDiceMatch.sh} – {lastDiceMatch.sa} {lastDiceMatch.awayName}
                    </span>
                  </div>
                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[9.5px]'>
                    {(['H', 'A'] as const).map((side) => (
                      <div key={side} className='space-y-1 bg-black/40 rounded p-2 border border-white/5'>
                        <div className='font-black uppercase text-slate-300 truncate'>
                          {side === 'H' ? lastDiceMatch.homeName : lastDiceMatch.awayName}
                        </div>
                        {lastDiceMatch.rolls
                          .filter((r) => r.side === side)
                          .map((r) => (
                            <div key={r.idx} className='flex items-center justify-between tabular-nums'>
                              <span className='text-slate-400'>Oc.{r.idx}: AT {r.attDie}{r.defDie != null ? ` / DF ${r.defDie}` : ' (fallo)'}</span>
                              <span className={r.scored ? 'text-amber-300 font-black' : 'text-slate-500'}>
                                {r.scored ? '¡GOL!' : 'No'}
                              </span>
                            </div>
                          ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Progressive Nerf Card */}
          <div className='lg:col-span-5 space-y-3'>
            <div className='cn-stadium-panel rounded-lg p-3.5 border border-white/15 space-y-2.5'>
              <h4 className='text-[10.5px] font-black uppercase tracking-wider text-white flex items-center gap-1.5'>
                <ShieldIcon size={13} className='text-emerald-400' />
                Tus Atributos (Con Nerf Fuera de Liga)
              </h4>
              <div className='grid grid-cols-3 gap-2 text-center'>
                {[domStats, cupStats, cwcStats].map((st) => (
                  <div
                    key={st.context}
                    className={`rounded-lg p-2 border ${
                      st.isNerfed ? 'bg-rose-500/10 border-rose-400/35' : 'bg-emerald-500/10 border-emerald-400/35'
                    }`}
                  >
                    <div className='text-[8.5px] font-black uppercase text-slate-300'>
                      {st.context === 'domestic' ? 'Local' : st.context === 'confederation' ? 'Copa' : 'MdC'}
                    </div>
                    <div className='text-sm font-black tabular-nums text-white mt-0.5'>
                      {st.att}/{st.opp}/{st.def}
                    </div>
                    <div className={`text-[9px] font-black mt-0.5 flex items-center justify-center gap-0.5 ${st.isNerfed ? 'text-rose-300' : 'text-emerald-300'}`}>
                      {st.isNerfed && <TrendingDown size={9} />}
                      {st.isNerfed ? `${st.nerfDelta}` : `OVR ${st.total}`}
                    </div>
                  </div>
                ))}
              </div>
              <p className='text-[9.5px] text-slate-300 leading-snug'>
                Las mejoras con PE suben tu fuerza en tu liga local, pero al salir a la Copa Confederacional o al Mundial de Clubes se aplica el techo de tu confederación.
              </p>
            </div>

            <div className='cn-stadium-panel rounded-lg p-3.5 border border-white/15 space-y-1.5'>
              <h4 className='text-[10.5px] font-black uppercase tracking-wider text-slate-300 flex items-center gap-1.5'>
                <Flame size={12} className='text-amber-400' /> Últimos Resultados
              </h4>
              {career.matchLog.length === 0 ? (
                <p className='text-[10px] text-slate-400'>Juega tu primer partido para llenar el historial.</p>
              ) : (
                <div className='space-y-1 max-h-40 overflow-y-auto custom-scrollbar'>
                  {career.matchLog.slice(0, 6).map((m) => (
                    <div key={m.id} className='flex items-center justify-between gap-2 px-2 py-1 rounded bg-black/40 border border-white/5 text-[10px]'>
                      <span className='text-slate-400 font-bold tabular-nums shrink-0'>{m.roundLabel}</span>
                      <span className='truncate font-bold text-white flex-1'>{m.isHome ? 'vs' : '@'} {m.opponentName}</span>
                      <span className='font-black tabular-nums text-white'>{m.gf}-{m.ga}</span>
                      <span className={`px-1 rounded text-[8.5px] font-black ${m.outcome === 'W' ? 'bg-emerald-500 text-[#041109]' : m.outcome === 'D' ? 'bg-amber-400 text-[#041109]' : 'bg-rose-500 text-white'}`}>
                        +{m.peEarned} PE
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TRAINING (PE) */}
      {subTab === 'training' && (
        <div className='cn-stadium-panel rounded-lg p-4 border border-sky-400/35 space-y-3'>
          <div className='flex items-center justify-between'>
            <h4 className='text-xs font-black uppercase italic text-sky-300 flex items-center gap-1.5'>
              <Sparkles size={14} /> Centro de Entrenamiento
            </h4>
            <span className='px-2.5 py-1 rounded bg-sky-500/20 border border-sky-400/45 text-xs font-black text-sky-200 tabular-nums'>
              {career.pe} PE disponibles
            </span>
          </div>
          <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
            {(
              [
                { key: 'att', label: 'Ataque (ATT)', max: 5, val: domStats.att },
                { key: 'opp', label: 'Ocasiones (OPP)', max: 5, val: domStats.opp },
                { key: 'def', label: 'Defensa (DEF)', max: 4, val: domStats.def }
              ] as const
            ).map((item) => {
              const cost = getRoWUpgradeCost(item.val);
              const maxed = item.val >= item.max;
              const canBuy = !maxed && career.pe >= cost;
              return (
                <div key={item.key} className='rounded-lg bg-black/45 border border-white/10 p-3 space-y-2 text-center'>
                  <div className='text-[10px] font-black uppercase text-slate-300'>{item.label}</div>
                  <div className='text-2xl font-black italic text-white tabular-nums'>
                    {item.val} <span className='text-xs text-slate-400'>/ {item.max}</span>
                  </div>
                  <button
                    type='button'
                    disabled={!canBuy}
                    onClick={() => {
                      const updated = applyRoWCareerUpgrade(career, myTeam, item.key);
                      if (updated) onUpdateCareer(updated);
                    }}
                    className={`w-full h-8 rounded-md text-[10px] font-black uppercase cursor-pointer ${
                      canBuy
                        ? 'cn-primary-cta'
                        : 'bg-white/5 border border-white/10 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {maxed ? 'Al Máximo' : `Mejorar (${cost} PE)`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* JOB OFFERS (Rest of World + European Call-ups) */}
      {subTab === 'offers' && (
        <div className='space-y-4'>
          {/* Llamadas de Europa */}
          <div className='cn-stadium-panel rounded-lg p-3.5 border border-sky-400/40 space-y-2.5'>
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <div>
                <h4 className='text-xs font-black uppercase italic text-sky-300'>
                  Llamadas de Europa · Salto a Carrera DT
                </h4>
                <p className='text-[9.5px] font-bold text-slate-300'>
                  {euroBridge?.progressLabel}
                </p>
              </div>
              {euroBridge?.unlocked && (
                <button
                  type='button'
                  onClick={() => setEuRefreshSeed((n) => n + 1)}
                  className='px-2.5 py-1 rounded bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/45 text-[9.5px] font-black uppercase text-sky-200 cursor-pointer'
                >
                  Nuevas llamadas
                </button>
              )}
            </div>

            {!euroBridge?.unlocked ? (
              <div className='space-y-1.5'>
                <div className='h-2 rounded-full bg-black/50 overflow-hidden border border-white/10'>
                  <div
                    className='h-full bg-gradient-to-r from-emerald-500 to-sky-400 transition-all'
                    style={{ width: `${euroBridge?.repPct ?? 0}%` }}
                  />
                </div>
                <p className='text-[9.5px] text-slate-300'>
                  Destaca en tu liga o copa confederacional (45+ de reputación, 4 victorias o ganar 1 título) para recibir ofertas de clubes de 2ª/3ª división o ligas equivalentes de Europa.
                </p>
              </div>
            ) : euroBridge.offers.length === 0 ? (
              <p className='text-[10px] text-slate-300'>
                No hay clubes europeos disponibles en este momento. Pulsa «Nuevas llamadas».
              </p>
            ) : (
              <div className='grid grid-cols-1 sm:grid-cols-3 gap-2'>
                {euroBridge.offers.map((eo) => (
                  <div
                    key={`${eo.compId}_${eo.div}_${eo.teamId}`}
                    className='rounded-lg bg-[#041421] border border-sky-400/35 p-2.5 space-y-2'
                  >
                    <div className='flex items-center gap-2 min-w-0'>
                      <Shield color1={eo.color1} color2={eo.color2} initial={eo.teamName} size='xs' />
                      <div className='min-w-0'>
                        <div className='text-[11px] font-black text-white truncate'>{eo.teamName}</div>
                        <div className='text-[9px] font-bold text-sky-300 truncate'>
                          {eo.leagueName} · {eo.tierLabel}
                        </div>
                      </div>
                    </div>
                    <div className='flex items-center justify-between text-[9px] font-bold text-slate-300 tabular-nums'>
                      <span>Stats: {eo.att}/{eo.opp}/{eo.def}</span>
                      <span className='text-amber-300'>{eo.div}ª Div</span>
                    </div>
                    <p className='text-[9px] text-emerald-200/85 leading-snug'>{eo.reason}</p>
                    {onAcceptEuropeanOffer && (
                      <button
                        type='button'
                        data-sfx='action'
                        onClick={() => onAcceptEuropeanOffer(eo, career)}
                        className='w-full h-7 rounded-md bg-sky-500/25 hover:bg-sky-500/40 border border-sky-400/60 text-sky-100 text-[9.5px] font-black uppercase cursor-pointer'
                      >
                        Fichar y Saltar a Europa
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className='space-y-2.5'>
            <div className='flex items-center justify-between'>
              <h4 className='text-xs font-black uppercase italic text-amber-300'>
                Mercado Resto del Mundo (según tu reputación: {career.reputation})
              </h4>
              <button
                type='button'
                onClick={() => setOffers(generateRoWJobOffers(career, rowState))}
                className='px-2.5 py-1 rounded bg-white/10 hover:bg-white/15 border border-white/15 text-[10px] font-black uppercase cursor-pointer'
              >
                Refrescar
              </button>
            </div>
            <div className='grid grid-cols-1 sm:grid-cols-2 gap-2.5'>
              {offers.map((of) => (
                <div key={`${of.confedId}_${of.team.id}`} className='rounded-lg bg-black/45 border border-white/15 p-3 flex items-center justify-between gap-3'>
                  <div className='flex items-center gap-2.5 min-w-0'>
                    <Shield color1={of.team.color1} color2={of.team.color2} initial={of.team.name} size='sm' />
                    <div className='min-w-0'>
                      <div className='text-xs font-black text-white truncate'>{of.team.name}</div>
                      <div className='text-[9.5px] font-bold text-emerald-300 truncate'>
                        {of.leagueName} ({of.confedName}) · {of.team.att}/{of.team.opp}/{of.team.def}
                      </div>
                    </div>
                  </div>
                  <button
                    type='button'
                    onClick={() => {
                      const targetTeams = rowState.confederations[of.confedId]?.leagues[of.leagueCode]?.teams || [];
                      const switched: RoWCareerState = {
                        ...career,
                        confedId: of.confedId,
                        leagueCode: of.leagueCode,
                        teamId: of.team.id,
                        teamName: of.team.name,
                        color1: of.team.color1,
                        color2: of.team.color2,
                        upgrades: { att: 0, opp: 0, def: 0 },
                        morale: 75,
                        objective: computeRoWObjective(targetTeams, of.team.id)
                      };
                      onUpdateCareer(switched);
                      setSubTab('hub');
                    }}
                    className='px-3 py-1.5 rounded-md bg-amber-500/25 hover:bg-amber-500/40 border border-amber-400/60 text-amber-200 text-[10px] font-black uppercase cursor-pointer shrink-0'
                  >
                    Fichar
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TROPHIES & MATCH HISTORY */}
      {subTab === 'history' && (
        <div className='space-y-3'>
          <div className='cn-stadium-panel rounded-lg p-3 border border-amber-400/30 space-y-2'>
            <h4 className='text-xs font-black uppercase italic text-amber-300 flex items-center gap-1.5'>
              <Award size={14} /> Vitrina de Trofeos ({career.trophies.length})
            </h4>
            {career.trophies.length === 0 ? (
              <p className='text-[10.5px] text-slate-400'>Aún no has levantado un trofeo en tu carrera Resto del Mundo.</p>
            ) : (
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-2'>
                {career.trophies.map((tr, i) => (
                  <div key={i} className='rounded bg-amber-500/15 border border-amber-400/40 p-2.5 flex items-center gap-2'>
                    <Trophy size={15} className='text-amber-300 shrink-0' />
                    <div>
                      <div className='text-[11px] font-black text-white'>{tr.title}</div>
                      <div className='text-[9.5px] text-amber-200 font-bold'>Temp. {tr.season} · {tr.clubName}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
