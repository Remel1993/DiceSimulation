import React, { useMemo, useState } from 'react';
import { Swords, Trophy, ArrowRight } from 'lucide-react';
import { WcBracketTieView, WcBracketViewData, resolveWcActiveUserTie } from '../lib/worldCup';
import { getTeamCode } from '../lib/teamCodes';

interface CareerWorldCupBracketProps {
  bracketData: WcBracketViewData;
  team: any;
  ui: { Shield: any };
  hideHero?: boolean;
  onOpenFullBracket?: () => void;
}

const strengthOf = (t: any) => (t?.att || 0) + (t?.opp || 0) + (t?.def || 0);

const TieRow: React.FC<{
  tie: WcBracketTieView;
  userTeamId: number | null;
  Shield: any;
  compact?: boolean;
}> = ({ tie, userTeamId, Shield, compact = false }) => {
  const hasScore = tie.sh !== null && tie.sh !== undefined && tie.sa !== null && tie.sa !== undefined;
  const hasPen = tie.penH !== null && tie.penH !== undefined && tie.penA !== null && tie.penA !== undefined;
  const hWin = tie.winnerId != null && tie.homeTeam?.id === tie.winnerId;
  const aWin = tie.winnerId != null && tie.awayTeam?.id === tie.winnerId;
  const hIsUser = userTeamId != null && tie.homeTeam?.id === userTeamId;
  const aIsUser = userTeamId != null && tie.awayTeam?.id === userTeamId;

  return (
    <div
      className={`rounded-md border p-2 transition-all ${
        tie.involvesUser
          ? 'bg-gradient-to-br from-cyan-950/60 via-[#072116] to-amber-950/30 border-cyan-400/55 shadow-[0_0_12px_rgba(34,211,238,0.14)]'
          : 'bg-[#041109]/85 border-white/10'
      }`}
    >
      <div className='flex items-center justify-between gap-1.5 mb-1.5'>
        <div className='flex items-center gap-1 min-w-0'>
          <span
            className={`px-1.5 py-0.5 rounded-xs text-[7.5px] font-black uppercase tracking-wider ${
              tie.involvesUser
                ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/45'
                : 'bg-white/5 text-slate-400 border border-white/10'
            }`}
          >
            {tie.id}
          </span>
          <span className='text-[7.5px] font-bold uppercase text-slate-400 truncate'>
            {tie.homeSeedLabel} vs {tie.awaySeedLabel}
          </span>
        </div>
        <span
          className={`text-[7px] font-black uppercase px-1.5 py-0.5 rounded-xs shrink-0 ${
            tie.involvesUser
              ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
              : tie.isProjected
                ? 'bg-slate-800/80 text-slate-300 border border-white/10'
                : hasScore
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                  : 'bg-sky-500/15 text-sky-300 border border-sky-400/30'
          }`}
        >
          {tie.involvesUser ? 'Tu Llave' : tie.isProjected ? 'Proyección' : hasScore ? 'Jugado' : 'Definido'}
        </span>
      </div>

      <div className='flex items-center justify-between gap-1.5'>
        <div className='flex items-center gap-1.5 min-w-0 flex-1'>
          {tie.homeTeam ? (
            <Shield
              color1={tie.homeTeam.color1}
              color2={tie.homeTeam.color2}
              initial={tie.homeTeam.name}
              size='xs'
              isFlag={tie.homeTeam.isFlag ?? true}
            />
          ) : (
            <span className='w-5 h-4 rounded-xs bg-slate-800/90 border border-white/10 flex items-center justify-center text-[7px] font-black text-slate-400 shrink-0'>
              ?
            </span>
          )}
          <div className='min-w-0'>
            <p
              className={`text-[9.5px] font-black uppercase italic truncate leading-tight ${
                hIsUser
                  ? 'text-amber-300'
                  : hWin
                    ? 'text-emerald-300'
                    : tie.homeTeam
                      ? 'text-white'
                      : 'text-slate-400'
              }`}
              title={tie.homeTeam?.name || tie.homeSeedLabel}
            >
              {tie.homeTeam ? (compact ? getTeamCode(tie.homeTeam) : tie.homeTeam.name) : tie.homeSeedLabel}
            </p>
            {tie.homeTeam && (
              <p className='text-[7px] font-bold uppercase text-slate-400 leading-none tabular-nums'>
                {getTeamCode(tie.homeTeam)} · F.{strengthOf(tie.homeTeam)}
              </p>
            )}
          </div>
        </div>

        <div className='shrink-0 px-1.5 py-0.5 rounded-xs bg-black/55 border border-white/10 text-center min-w-[34px]'>
          {hasScore ? (
            <div className='flex flex-col items-center leading-none'>
              <span className='text-[9.5px] font-black text-white tabular-nums'>
                {tie.sh} - {tie.sa}
              </span>
              {hasPen && (
                <span className='text-[6.5px] font-black text-amber-300 tabular-nums mt-0.5'>
                  ({tie.penH}-{tie.penA} p)
                </span>
              )}
            </div>
          ) : (
            <span className='text-[8px] font-black italic text-cyan-300'>VS</span>
          )}
        </div>

        <div className='flex items-center justify-end gap-1.5 min-w-0 flex-1 text-right'>
          <div className='min-w-0'>
            <p
              className={`text-[9.5px] font-black uppercase italic truncate leading-tight ${
                aIsUser
                  ? 'text-amber-300'
                  : aWin
                    ? 'text-emerald-300'
                    : tie.awayTeam
                      ? 'text-white'
                      : 'text-slate-400'
              }`}
              title={tie.awayTeam?.name || tie.awaySeedLabel}
            >
              {tie.awayTeam ? (compact ? getTeamCode(tie.awayTeam) : tie.awayTeam.name) : tie.awaySeedLabel}
            </p>
            {tie.awayTeam && (
              <p className='text-[7px] font-bold uppercase text-slate-400 leading-none tabular-nums'>
                {getTeamCode(tie.awayTeam)} · F.{strengthOf(tie.awayTeam)}
              </p>
            )}
          </div>
          {tie.awayTeam ? (
            <Shield
              color1={tie.awayTeam.color1}
              color2={tie.awayTeam.color2}
              initial={tie.awayTeam.name}
              size='xs'
              isFlag={tie.awayTeam.isFlag ?? true}
            />
          ) : (
            <span className='w-5 h-4 rounded-xs bg-slate-800/90 border border-white/10 flex items-center justify-center text-[7px] font-black text-slate-400 shrink-0'>
              ?
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export const ProjectedOctavosCard: React.FC<{
  bracketData: WcBracketViewData;
  team: any;
  ui: { Shield: any };
  onOpenFullBracket?: () => void;
}> = ({ bracketData, team, ui, onOpenFullBracket }) => {
  const { Shield } = ui;
  const activeResolution = resolveWcActiveUserTie(bracketData);
  const tie = activeResolution.tie;
  const userTeamId = bracketData.userTeamId;
  const isUserHome = Boolean(tie && userTeamId != null && tie.homeTeam?.id === userTeamId);
  const isUserAway = Boolean(tie && userTeamId != null && tie.awayTeam?.id === userTeamId);

  if (!tie || (!isUserHome && !isUserAway)) {
    if (userTeamId == null && !team) return null;
    const isEliminated = !bracketData.isProjected;
    return (
      <div
        className={`rounded-md border p-2.5 space-y-1.5 shadow-sm ${
          isEliminated
            ? 'border-rose-400/35 bg-gradient-to-br from-rose-950/45 via-[#061c12] to-slate-950/50'
            : 'border-amber-400/35 bg-gradient-to-br from-amber-950/45 via-[#061c12] to-slate-950/50'
        }`}
      >
        <div className='flex items-center justify-between gap-2 flex-wrap'>
          <div className='flex items-center gap-1.5 min-w-0'>
            {team && (
              <Shield
                color1={team.color1}
                color2={team.color2}
                initial={team.name}
                size='xs'
                isFlag={team.isFlag ?? true}
              />
            )}
            <span
              className={`text-[8.5px] font-black uppercase tracking-widest truncate ${
                isEliminated ? 'text-rose-300' : 'text-amber-300'
              }`}
            >
              {isEliminated
                ? `${team?.name || 'Tu Selección'} · Eliminado en Fase de Grupos`
                : `${team?.name || 'Tu Selección'} · Fuera de Zona de Octavos`}
            </span>
          </div>
          <div className='flex items-center gap-1.5 shrink-0'>
            <span
              className={`px-1.5 py-0.5 rounded-xs text-[7.5px] font-black uppercase border ${
                isEliminated
                  ? 'bg-rose-500/20 text-rose-200 border-rose-400/40'
                  : 'bg-amber-500/20 text-amber-200 border-amber-400/40'
              }`}
            >
              {bracketData.userQualifyingNote}
            </span>
            {onOpenFullBracket && (
              <button
                type='button'
                onClick={onOpenFullBracket}
                className='px-2 py-0.5 rounded-xs bg-white/10 hover:bg-white/20 border border-white/20 text-slate-100 text-[8px] font-black uppercase tracking-wider flex items-center gap-1 transition-all active:scale-95 cursor-pointer'
              >
                Ver Llaves <ArrowRight size={9} />
              </button>
            )}
          </div>
        </div>
        <p className='text-[8.5px] font-bold text-slate-300 leading-snug'>
          {isEliminated
            ? 'Tu selección no superó la fase de grupos y no participa en las llaves eliminatorias. Puedes consultar abajo el cuadro oficial del torneo.'
            : `Actualmente marchas ${bracketData.userGroupRank || '—'}º en tu grupo. Necesitas terminar entre los 2 primeros para clasificar a Octavos de Final.`}
        </p>
      </div>
    );
  }

  const myDisplayTeam = isUserHome ? tie.homeTeam : tie.awayTeam;
  const rivalTeam = isUserHome ? tie.awayTeam : tie.homeTeam;
  const mySeedLabel = isUserHome ? tie.homeSeedLabel : tie.awaySeedLabel;
  const rivalSeedLabel = isUserHome ? tie.awaySeedLabel : tie.homeSeedLabel;
  const hasPlayed = tie.sh !== null && tie.sh !== undefined && tie.sa !== null && tie.sa !== undefined;
  const hasPen = tie.penH !== null && tie.penH !== undefined && tie.penA !== null && tie.penA !== undefined;

  const badgeClass =
    activeResolution.badgeTone === 'emerald'
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
      : activeResolution.badgeTone === 'rose'
        ? 'bg-rose-500/20 text-rose-200 border-rose-400/40'
        : activeResolution.badgeTone === 'amber'
          ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
          : 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40';

  const cardBorderClass =
    activeResolution.isChampion
      ? 'border-amber-400/55 bg-gradient-to-br from-amber-950/55 via-[#061c12] to-emerald-950/45'
      : activeResolution.userLostMatch && (activeResolution.round === 'Octavos' || activeResolution.round === 'Cuartos')
        ? 'border-rose-400/40 bg-gradient-to-br from-rose-950/40 via-[#061c12] to-slate-950/50'
        : 'border-cyan-400/40 bg-gradient-to-br from-cyan-950/55 via-[#061c12] to-emerald-950/45';

  return (
    <div className={`rounded-md border p-2.5 space-y-2 shadow-sm ${cardBorderClass}`}>
      <div className='flex items-center justify-between gap-2 flex-wrap'>
        <div className='flex items-center gap-1.5 min-w-0'>
          {activeResolution.isChampion ? (
            <Trophy size={12} className='text-amber-300 shrink-0' />
          ) : (
            <Swords size={12} className='text-cyan-300 shrink-0' />
          )}
          <span className={`text-[8.5px] font-black uppercase tracking-widest truncate ${activeResolution.isChampion ? 'text-amber-300' : 'text-cyan-300'}`}>
            {activeResolution.headerTitle}
          </span>
        </div>
        <div className='flex items-center gap-1.5 shrink-0'>
          <span className={`px-1.5 py-0.5 rounded-xs text-[7.5px] font-black uppercase border ${badgeClass}`}>
            {activeResolution.badgeText}
          </span>
          {onOpenFullBracket && (
            <button
              type='button'
              onClick={onOpenFullBracket}
              className='px-2 py-0.5 rounded-xs bg-cyan-400/20 hover:bg-cyan-400/30 border border-cyan-300/45 text-cyan-100 text-[8px] font-black uppercase tracking-wider flex items-center gap-1 transition-all active:scale-95 cursor-pointer'
            >
              Ver Llaves <ArrowRight size={9} />
            </button>
          )}
        </div>
      </div>

      <div className='bg-black/45 rounded-md px-2.5 py-2 border border-white/10 flex items-center justify-between gap-2'>
        <div className='flex items-center gap-2 min-w-0 flex-1'>
          <Shield
            color1={myDisplayTeam?.color1}
            color2={myDisplayTeam?.color2}
            initial={myDisplayTeam?.name}
            size='sm'
            isFlag={myDisplayTeam?.isFlag ?? true}
          />
          <div className='min-w-0'>
            <p className='text-[7.5px] font-black uppercase text-amber-300 leading-none'>
              {mySeedLabel}
            </p>
            <p className='text-[10.5px] sm:text-xs font-black uppercase italic text-white truncate mt-0.5'>
              {myDisplayTeam?.name || 'Tu Selección'} ({getTeamCode(myDisplayTeam)})
            </p>
            {myDisplayTeam && (
              <p className='text-[7.5px] font-bold uppercase text-cyan-300 tabular-nums leading-tight'>
                {myDisplayTeam.att}/{myDisplayTeam.opp}/{myDisplayTeam.def} (F.{strengthOf(myDisplayTeam)})
              </p>
            )}
          </div>
        </div>

        <div className='shrink-0 flex flex-col items-center px-1.5'>
          <span className='text-[10px] font-black italic text-cyan-200 px-1.5 py-0.5 rounded-xs bg-cyan-950/80 border border-cyan-400/35 tabular-nums'>
            {hasPlayed ? `${isUserHome ? tie.sh : tie.sa}-${isUserHome ? tie.sa : tie.sh}` : 'VS'}
          </span>
          {hasPlayed && hasPen && (
            <span className='text-[6.5px] font-black text-amber-300 tabular-nums mt-0.5'>
              ({isUserHome ? tie.penH : tie.penA}-{isUserHome ? tie.penA : tie.penH} p)
            </span>
          )}
          <span className='text-[7px] font-black uppercase text-slate-400 mt-0.5'>{tie.id}</span>
        </div>

        <div className='flex items-center justify-end gap-2 min-w-0 flex-1 text-right'>
          <div className='min-w-0'>
            <p className='text-[7.5px] font-black uppercase text-cyan-300 leading-none'>
              {rivalSeedLabel}
            </p>
            <p className='text-[10.5px] sm:text-xs font-black uppercase italic text-cyan-100 truncate mt-0.5'>
              {rivalTeam ? `${rivalTeam.name} (${getTeamCode(rivalTeam)})` : 'Por definir'}
            </p>
            {rivalTeam && (
              <p className='text-[7.5px] font-bold uppercase text-slate-300 tabular-nums leading-tight'>
                {rivalTeam.att}/{rivalTeam.opp}/{rivalTeam.def} (F.{strengthOf(rivalTeam)})
              </p>
            )}
          </div>
          {rivalTeam ? (
            <Shield
              color1={rivalTeam.color1}
              color2={rivalTeam.color2}
              initial={rivalTeam.name}
              size='sm'
              isFlag={rivalTeam.isFlag ?? true}
            />
          ) : (
            <span className='w-8 h-6 rounded-sm bg-slate-800 border border-white/10 flex items-center justify-center text-[9px] font-black text-slate-400 shrink-0'>
              ?
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export const CareerWorldCupBracket: React.FC<CareerWorldCupBracketProps> = ({
  bracketData,
  team,
  ui,
  hideHero = false,
  onOpenFullBracket
}) => {
  const { Shield } = ui;
  const [roundFilter, setRoundFilter] = useState<'ALL' | 'Octavos' | 'Cuartos' | 'Semis' | 'Final'>('ALL');

  const roundTabs = useMemo(
    () => [
      { id: 'ALL' as const, label: 'Todas las Llaves' },
      { id: 'Octavos' as const, label: `Octavos (${bracketData.octavos.length})` },
      { id: 'Cuartos' as const, label: `Cuartos (${bracketData.cuartos.length})` },
      { id: 'Semis' as const, label: `Semis (${bracketData.semis.length})` },
      { id: 'Final' as const, label: 'Final y 3º' }
    ],
    [bracketData.octavos.length, bracketData.cuartos.length, bracketData.semis.length]
  );

  return (
    <div className='space-y-3'>
      {!hideHero && (
        <ProjectedOctavosCard
          bracketData={bracketData}
          team={team}
          ui={ui}
          onOpenFullBracket={onOpenFullBracket}
        />
      )}

      {bracketData.champion && (
        <div className='rounded-md border border-amber-400/50 bg-gradient-to-r from-amber-950/60 via-[#092214] to-amber-950/60 p-2.5 flex items-center justify-between gap-2'>
          <div className='flex items-center gap-2 min-w-0'>
            <Trophy size={16} className='text-amber-300 shrink-0' />
            <Shield
              color1={bracketData.champion.color1}
              color2={bracketData.champion.color2}
              initial={bracketData.champion.name}
              size='xs'
              isFlag={bracketData.champion.isFlag ?? true}
            />
            <div className='min-w-0'>
              <p className='text-[7.5px] font-black uppercase tracking-widest text-amber-300'>Campeón del Mundo</p>
              <p className='text-xs font-black uppercase italic text-white truncate'>{bracketData.champion.name}</p>
            </div>
          </div>
          <span className='px-2 py-0.5 rounded-xs bg-amber-400 text-slate-950 text-[8px] font-black uppercase shrink-0'>
            {getTeamCode(bracketData.champion)}
          </span>
        </div>
      )}

      <div className='flex items-center justify-between gap-2 flex-wrap'>
        <div>
          <p className='text-[8px] font-black uppercase tracking-widest text-cyan-400'>
            {bracketData.isProjected ? 'Cuadro Proyectado (según tabla actual)' : 'Cuadro Oficial de Eliminatorias'}
          </p>
          <h4 className='text-xs font-black uppercase italic text-white'>
            Llaves del Mundial · Octavos a Gran Final
          </h4>
        </div>
        <div className='flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5'>
          {roundTabs.map((rt) => (
            <button
              key={rt.id}
              type='button'
              onClick={() => setRoundFilter(rt.id)}
              className={`px-2 py-1 rounded-sm text-[8px] font-black uppercase tracking-wider shrink-0 border transition-all cursor-pointer ${
                roundFilter === rt.id
                  ? 'bg-cyan-400 text-[#041109] border-cyan-300 shadow'
                  : 'bg-[#041109]/80 text-slate-300 border-white/10 hover:border-cyan-400/35'
              }`}
            >
              {rt.label}
            </button>
          ))}
        </div>
      </div>

      {(roundFilter === 'ALL' || roundFilter === 'Octavos') && bracketData.octavos.length > 0 && (
        <div className='space-y-1.5'>
          <div className='flex items-center justify-between px-0.5'>
            <span className='text-[8.5px] font-black uppercase tracking-wider text-cyan-300'>
              Octavos de Final (1/8)
            </span>
            <span className='text-[7.5px] font-bold uppercase text-slate-400'>
              {bracketData.isProjected ? 'Cruces proyectados 1º vs 2º' : 'Partido único'}
            </span>
          </div>
          <div className='grid grid-cols-1 md:grid-cols-2 gap-1.5'>
            {bracketData.octavos.map((tie) => (
              <TieRow key={tie.id} tie={tie} userTeamId={bracketData.userTeamId} Shield={Shield} />
            ))}
          </div>
        </div>
      )}

      {(roundFilter === 'ALL' || roundFilter === 'Cuartos') && bracketData.cuartos.length > 0 && (
        <div className='space-y-1.5'>
          <div className='flex items-center justify-between px-0.5'>
            <span className='text-[8.5px] font-black uppercase tracking-wider text-emerald-300'>
              Cuartos de Final (1/4)
            </span>
            <span className='text-[7.5px] font-bold uppercase text-slate-400'>Camino a Semifinales</span>
          </div>
          <div className='grid grid-cols-1 md:grid-cols-2 gap-1.5'>
            {bracketData.cuartos.map((tie) => (
              <TieRow key={tie.id} tie={tie} userTeamId={bracketData.userTeamId} Shield={Shield} />
            ))}
          </div>
        </div>
      )}

      {(roundFilter === 'ALL' || roundFilter === 'Semis') && bracketData.semis.length > 0 && (
        <div className='space-y-1.5'>
          <div className='flex items-center justify-between px-0.5'>
            <span className='text-[8.5px] font-black uppercase tracking-wider text-amber-300'>
              Semifinales
            </span>
            <span className='text-[7.5px] font-bold uppercase text-slate-400'>Ganadores van a la Final</span>
          </div>
          <div className='grid grid-cols-1 md:grid-cols-2 gap-1.5'>
            {bracketData.semis.map((tie) => (
              <TieRow key={tie.id} tie={tie} userTeamId={bracketData.userTeamId} Shield={Shield} />
            ))}
          </div>
        </div>
      )}

      {(roundFilter === 'ALL' || roundFilter === 'Final') && (bracketData.tercerPuesto || bracketData.final) && (
        <div className='space-y-1.5'>
          <div className='flex items-center justify-between px-0.5'>
            <span className='text-[8.5px] font-black uppercase tracking-wider text-yellow-300'>
              Podio · 3º Puesto y Gran Final
            </span>
            <span className='text-[7.5px] font-bold uppercase text-slate-400'>Definición del Título</span>
          </div>
          <div className='grid grid-cols-1 md:grid-cols-2 gap-1.5'>
            {bracketData.tercerPuesto && (
              <TieRow tie={bracketData.tercerPuesto} userTeamId={bracketData.userTeamId} Shield={Shield} />
            )}
            {bracketData.final && (
              <TieRow tie={bracketData.final} userTeamId={bracketData.userTeamId} Shield={Shield} />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
