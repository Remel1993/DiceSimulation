import React, { useEffect, useRef, useState } from 'react';
import { Trophy, BarChart3, ArrowLeftRight } from 'lucide-react';
import { CompetitionLogo } from './CompetitionLogo';
import { getLast5 } from './ui/GameUI';
import { getLocalFlagUrlForCode } from '../lib/countries';
import {
  computeClubTableStats,
  computeStandingsPositionDeltas,
  getLeagueZoneMeta,
  getLeagueZoneLegend,
  type LeagueZoneMeta,
  type LeagueLegendItem,
  type StandingsMovementDirection,
} from '../lib/careerStandingsView';

export const StandingsMovementArrow: React.FC<{
  direction?: StandingsMovementDirection;
  delta?: number;
}> = ({ direction = 'same', delta = 0 }) => {
  if (direction === 'up') {
    const steps = Math.abs(delta || 1);
    return (
      <svg
        viewBox='0 0 6 5'
        aria-label={`Sube ${steps}`}
        data-movement='up'
        className='w-[6px] h-[5px] text-emerald-400 shrink-0'
      >
        <title>{`Sube ${steps} ${steps === 1 ? 'puesto' : 'puestos'}`}</title>
        <polygon points='3,0 6,5 0,5' fill='currentColor' />
      </svg>
    );
  }
  if (direction === 'down') {
    const steps = Math.abs(delta || 1);
    return (
      <svg
        viewBox='0 0 6 5'
        aria-label={`Baja ${steps}`}
        data-movement='down'
        className='w-[6px] h-[5px] text-rose-400 shrink-0'
      >
        <title>{`Baja ${steps} ${steps === 1 ? 'puesto' : 'puestos'}`}</title>
        <polygon points='0,0 6,0 3,5' fill='currentColor' />
      </svg>
    );
  }
  return (
    <span
      aria-label='Se mantiene'
      title='Se mantiene'
      data-movement='same'
      className='w-[5px] h-[1.5px] rounded-full bg-slate-500 shrink-0 inline-block'
    />
  );
};

interface CareerStandingsTableProps {
  comp: any;
  compId: string;
  standings: any[];
  teamId: any;
  isDiv2: boolean;
  div?: 1 | 2 | 3;
  currentMatchday: number;
  totalRoundsCount: number;
  ui: {
    Shield: React.ComponentType<any>;
    FormBadges: React.ComponentType<{ form: string[] }>;
  };
  rowConfig?: {
    cupQuota: number;
    cupLabel: string;
    flagCode?: string;
    country?: string;
  };
  onSelectTeam?: (team: any) => void;
}

export const CareerStandingsTable: React.FC<CareerStandingsTableProps> = ({
  comp,
  compId,
  standings,
  teamId,
  isDiv2,
  div,
  currentMatchday,
  totalRoundsCount,
  ui,
  rowConfig,
  onSelectTeam,
}) => {
  const { Shield, FormBadges } = ui;
  const [standingsView, setStandingsView] = useState<'current' | 'previous'>('current');
  const [rowFlagFailed, setRowFlagFailed] = useState(false);
  const resolvedDiv: 1 | 2 | 3 = div ?? (isDiv2 ? 2 : 1);

  const resolveZone = (rank: number, total: number): LeagueZoneMeta => {
    if (rowConfig) {
      if (rank >= 1 && rank <= rowConfig.cupQuota) {
        return {
          zone: 'ucl',
          label: rank === 1 ? `Líder · ${rowConfig.cupLabel}` : rowConfig.cupLabel,
          shortLabel: rank === 1 ? 'Líder' : 'Copa Confed.',
          rankClass: 'text-amber-300',
          markerClass: 'bg-amber-400',
          badgeClass: 'text-amber-300',
          rowBgClass: 'bg-[#1a1a0e]/85',
          stickyBgClass: 'bg-[#1a1a0e]',
        };
      }
      return {
        zone: 'mid',
        label: 'Zona Media',
        shortLabel: 'Liga',
        rankClass: 'text-slate-400',
        markerClass: 'bg-transparent',
        badgeClass: 'text-slate-300',
        rowBgClass: '',
        stickyBgClass: '',
      };
    }
    return getLeagueZoneMeta(rank, total, resolvedDiv, compId);
  };

  const prevStandings = (
    resolvedDiv === 3
      ? comp?.previousStandings3
      : resolvedDiv === 2
        ? comp?.previousStandings2
        : comp?.previousStandings
  ) || [];
  const hasPrevious = Array.isArray(prevStandings) && prevStandings.length > 0;
  const effectiveView = standingsView === 'previous' && hasPrevious ? 'previous' : 'current';
  const tableScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (tableScrollRef.current) {
      tableScrollRef.current.scrollTop = 0;
      tableScrollRef.current.scrollLeft = 0;
    }
  }, [compId, resolvedDiv, effectiveView, teamId]);

  const rows: any[] = effectiveView === 'previous'
    ? prevStandings
    : (Array.isArray(standings) ? standings : []);

  const leagueHistory = resolvedDiv === 3
    ? (comp?.history3 || [])
    : resolvedDiv === 2
      ? (comp?.history2 || [])
      : (comp?.history || []);
  const myIndex = effectiveView === 'current' ? rows.findIndex(t => t?.id === teamId) : -1;
  const myRow = myIndex >= 0 ? rows[myIndex] : null;
  const myRank = myIndex >= 0 ? myIndex + 1 : 0;
  const myStats = myRow ? computeClubTableStats(myRow) : null;
  const myZone = myRank > 0 ? resolveZone(myRank, rows.length) : null;
  const myForm = myRow ? getLast5(myRow.id, leagueHistory) : [];
  const legendItems: LeagueLegendItem[] = rowConfig
    ? [
        {
          zone: 'ucl',
          range: rowConfig.cupQuota === 1 ? '1º' : `1º–${rowConfig.cupQuota}º`,
          label: `Clasifican a ${rowConfig.cupLabel}`,
          dotClass: 'bg-amber-400',
        },
      ]
    : getLeagueZoneLegend(rows.length || 20, resolvedDiv, compId);
  const positionDeltas = effectiveView === 'current'
    ? computeStandingsPositionDeltas(rows, leagueHistory)
    : {};

  return (
    <div className='cn-stadium-panel rounded-md border border-white/10 p-2.5 sm:p-3 shortland:p-2 space-y-2 sm:space-y-2.5 shortland:space-y-1.5 shadow-xl'>
      {/* Encabezado limpio de competición y selector Actual / Anterior */}
      <div className='flex flex-wrap items-center justify-between gap-2 pb-2 shortland:pb-1.5 border-b border-white/10'>
        <div className='flex items-center gap-2 min-w-0'>
          {rowConfig?.flagCode && !rowFlagFailed && getLocalFlagUrlForCode(rowConfig.flagCode) ? (
            <img
              src={getLocalFlagUrlForCode(rowConfig.flagCode)!}
              alt={rowConfig.country || comp?.name || 'Liga'}
              onError={() => setRowFlagFailed(true)}
              className='w-6 h-4 rounded-[2px] object-cover border border-white/20 shrink-0'
            />
          ) : (
            <CompetitionLogo compId={compId} size={24} />
          )}
          <div className='min-w-0'>
            <h3 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>
              {comp?.name || 'Liga Nacional'}
            </h3>
            <p className='text-[10px] sm:text-[10.5px] font-semibold text-slate-300 flex items-center gap-1.5 flex-wrap'>
              <span>{rowConfig?.country || `${resolvedDiv}ª División`}</span>
              <span aria-hidden='true' className='text-slate-500'>·</span>
              <span className='tabular-nums'>
                {effectiveView === 'previous'
                  ? 'Temp. anterior'
                  : `Jornada ${Math.min(currentMatchday, totalRoundsCount || currentMatchday)}/${totalRoundsCount || 38}`}
              </span>
              <span aria-hidden='true' className='text-slate-500'>·</span>
              <span className='tabular-nums'>{rows.length} clubes</span>
            </p>
          </div>
        </div>

        {hasPrevious && (
          <div className='flex items-center gap-1 p-0.5 bg-[#041109]/90 rounded-sm border border-emerald-400/20 shrink-0'>
            <button
              type='button'
              onClick={() => setStandingsView('current')}
              className={`px-2 py-1 rounded-xs text-[9.5px] font-black uppercase italic tracking-wider whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                effectiveView === 'current'
                  ? 'bg-cyan-400 text-[#041109]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Actual
            </button>
            <button
              type='button'
              onClick={() => setStandingsView('previous')}
              className={`px-2 py-1 rounded-xs text-[9.5px] font-black uppercase italic tracking-wider whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                effectiveView === 'previous'
                  ? 'bg-amber-400 text-[#041109]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Anterior
            </button>
          </div>
        )}
      </div>

      {/* Resumen compacto de rendimiento de tu club */}
      {myRow && myStats && myZone && (
        <div className='grid grid-cols-2 sm:grid-cols-3 shortland:grid-cols-3 gap-1.5 sm:gap-2'>
          <div className='bg-[#041109]/80 rounded-sm px-2.5 py-1.5 shortland:px-2 shortland:py-1 border border-emerald-400/15 flex items-center justify-between gap-1.5'>
            <div className='min-w-0'>
              <p className='text-[9.5px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wide leading-tight'>Tu posición</p>
              <p className={`text-[10.5px] sm:text-[11px] font-black uppercase leading-tight break-words ${myZone.badgeClass}`}>
                {myZone.shortLabel}
              </p>
            </div>
            <div className='text-right shrink-0'>
              <span className={`text-sm sm:text-base font-black italic tabular-nums leading-none ${myZone.rankClass}`}>
                {myRank}º
              </span>
              <span className='block text-[9.5px] font-bold text-slate-300 tabular-nums'>
                {myStats.pts} pts
              </span>
            </div>
          </div>

          <div className='bg-[#041109]/80 rounded-sm px-2.5 py-1.5 shortland:px-2 shortland:py-1 border border-emerald-400/15 flex items-center justify-between gap-1.5'>
            <div className='min-w-0'>
              <p className='text-[9.5px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wide leading-tight'>Balance</p>
              <p className='text-[10.5px] sm:text-xs font-black text-white tabular-nums whitespace-nowrap'>
                <span className='text-emerald-300'>{myStats.won}V</span>
                <span className='text-slate-500 mx-0.5'>·</span>
                <span className='text-slate-300'>{myStats.drawn}E</span>
                <span className='text-slate-500 mx-0.5'>·</span>
                <span className='text-rose-300'>{myStats.lost}D</span>
              </p>
            </div>
            <div className='text-right shrink-0 tabular-nums'>
              <p className='text-[10.5px] sm:text-[11px] font-black text-slate-200'>
                {myStats.gf}:{myStats.ga}
              </p>
              <p className={`text-[9.5px] sm:text-[10px] font-black ${
                myStats.gd > 0 ? 'text-emerald-400' : myStats.gd < 0 ? 'text-rose-400' : 'text-slate-400'
              }`}>
                DG {myStats.gdText}
              </p>
            </div>
          </div>

          <div className='col-span-2 sm:col-span-1 shortland:col-span-1 bg-[#041109]/80 rounded-sm px-2.5 py-1.5 shortland:px-2 shortland:py-1 border border-emerald-400/15 flex items-center justify-between gap-2'>
            <div className='min-w-0'>
              <p className='text-[9.5px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-0.5'>Últimos 5</p>
              <div className='flex justify-start'>
                <FormBadges form={myForm} />
              </div>
            </div>
            <div className='text-right shrink-0 tabular-nums'>
              <p className='text-[11px] sm:text-xs font-black text-sky-300'>{myStats.ppg}</p>
              <p className='text-[9px] sm:text-[9.5px] font-bold text-slate-400'>pts/part.</p>
            </div>
          </div>
        </div>
      )}

      {/* Aviso discreto para móviles estrechos (<640px) */}
      <div className='flex items-center justify-between gap-2 text-[9.5px] font-semibold text-slate-300 sm:hidden'>
        <span className='flex items-center gap-1'>
          <BarChart3 size={11} className='text-sky-400 shrink-0' />
          <span>Tabla completa</span>
        </span>
        <span className='flex items-center gap-1 text-sky-300'>
          <ArrowLeftRight size={11} className='shrink-0' />
          <span>Desliza → Racha (Últ. 5)</span>
        </span>
      </div>

      {/* Tabla completa: # / Club fijos a la izquierda, cabecera fija arriba y scroll encadenado */}
      <div ref={tableScrollRef} className='bg-[#0b1511]/88 rounded-lg border border-emerald-400/22 max-h-[58dvh] sm:max-h-[64dvh] shortland:max-h-[60dvh] overflow-auto overscroll-x-contain [touch-action:pan-x_pan-y] custom-scrollbar relative pb-1'>
        <table className='w-full text-left border-collapse min-w-[401px] sm:min-w-[580px]'>
          <thead className='sticky top-0 z-30 bg-[#0a2215]'>
            <tr className='bg-[#0a2215] border-b border-emerald-400/25 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[#d9e4dd]'>
              <th className='sticky top-0 left-0 z-50 bg-[#0a2215] px-0.5 sm:px-1 py-2 shortland:py-1.5 text-center w-[28px] min-w-[28px] sm:w-[40px] sm:min-w-[40px]'>#</th>
              <th className='sticky top-0 left-[28px] sm:left-[40px] z-50 bg-[#0a2215] px-1.5 sm:px-2 py-2 shortland:py-1.5 w-[100px] min-w-[100px] max-w-[100px] sm:w-auto sm:min-w-[205px] sm:max-w-none border-r border-white/10'>Club</th>
              <th className='sticky top-0 z-30 bg-[#0a2215] px-0.5 sm:px-1.5 py-2 shortland:py-1.5 text-center w-[22px] sm:w-[32px]'>PJ</th>
              <th className='sticky top-0 z-30 bg-[#0a2215] px-0.5 sm:px-1.5 py-2 shortland:py-1.5 text-center w-[21px] sm:w-[30px] text-[#22c55e]'>G</th>
              <th className='sticky top-0 z-30 bg-[#0a2215] px-0.5 sm:px-1.5 py-2 shortland:py-1.5 text-center w-[21px] sm:w-[30px]'>E</th>
              <th className='sticky top-0 z-30 bg-[#0a2215] px-0.5 sm:px-1.5 py-2 shortland:py-1.5 text-center w-[21px] sm:w-[30px] text-rose-300'>P</th>
              <th className='sticky top-0 z-30 bg-[#0a2215] px-0.5 sm:px-1.5 py-2 shortland:py-1.5 text-center w-[28px] sm:w-[38px] text-amber-300'>PTS</th>
              <th className='sticky top-0 z-30 bg-[#0a2215] px-0.5 sm:px-1.5 py-2 shortland:py-1.5 text-center w-[26px] sm:w-[36px]'>DG</th>
              <th className='sticky top-0 z-30 bg-[#0a2215] px-0.5 sm:px-1.5 py-2 shortland:py-1.5 text-center w-[23px] sm:w-[34px]'>GF</th>
              <th className='sticky top-0 z-30 bg-[#0a2215] px-0.5 sm:px-1.5 py-2 shortland:py-1.5 text-center w-[23px] sm:w-[34px]'>GC</th>
              <th className='sticky top-0 z-30 bg-[#0a2215] px-1.5 sm:px-2 py-2 shortland:py-1.5 text-center min-w-[88px] sm:min-w-[100px]'>Últ. 5</th>
            </tr>
          </thead>
          <tbody className='divide-y divide-white/[0.06]'>
            {rows.map((t, i) => {
              const rank = i + 1;
              const isUser = effectiveView === 'current' && t?.id === teamId;
              const zoneMeta = resolveZone(rank, rows.length);
              const stats = computeClubTableStats(t);
              const form = effectiveView === 'previous' ? [] : getLast5(t?.id, leagueHistory);
              const move = t?.id != null ? positionDeltas[String(t.id)] : undefined;

              const stickyBg = isUser
                ? 'bg-[#064e3b]'
                : zoneMeta.stickyBgClass
                  ? zoneMeta.stickyBgClass
                  : i % 2 === 1
                    ? 'bg-[#121c18]'
                    : 'bg-[#0b1511]';
              const rowBg = isUser
                ? 'bg-[#064e3b]/80'
                : zoneMeta.rowBgClass
                  ? `${zoneMeta.rowBgClass} hover:bg-[#17211d]`
                  : i % 2 === 1
                    ? 'bg-[#121c18] hover:bg-[#17211d]'
                    : 'bg-[#0b1511] hover:bg-[#17211d]';

              return (
                <tr key={t?.id || `${t?.name}-${i}`} className={`${rowBg} transition-colors`}>
                  <td className={`sticky left-0 z-20 ${stickyBg} px-0.5 sm:px-1 py-1.5 sm:py-2 text-center w-[28px] min-w-[28px] sm:w-[40px] sm:min-w-[40px]`}>
                    <div className='flex items-center justify-center gap-[1.5px] sm:gap-[3px]'>
                      <span className={`w-[2px] sm:w-[2.5px] h-3.5 rounded-full shrink-0 ${zoneMeta.markerClass}`} />
                      <span className={`text-[9.5px] sm:text-[10px] font-black tabular-nums w-[12px] sm:w-[13px] text-right ${zoneMeta.rankClass}`}>
                        {rank}
                      </span>
                      {effectiveView === 'current' && (
                        <StandingsMovementArrow direction={move?.direction} delta={move?.delta} />
                      )}
                    </div>
                  </td>

                  <td className={`sticky left-[28px] sm:left-[40px] z-20 ${stickyBg} px-1 sm:px-2 py-1.5 sm:py-2 w-[100px] min-w-[100px] max-w-[100px] sm:w-auto sm:min-w-[205px] sm:max-w-none border-r border-white/10`}>
                    <div
                      onClick={onSelectTeam ? () => onSelectTeam(t) : undefined}
                      className={`flex items-center gap-1 sm:gap-1.5 min-w-0 ${onSelectTeam ? 'cursor-pointer hover:text-emerald-300 transition-colors' : ''}`}
                    >
                      <Shield color1={t?.color1} color2={t?.color2} initial={t?.name} size='xs' isFlag={t?.isFlag} />
                      <span className={`text-[9.5px] sm:text-[11px] font-bold uppercase break-words leading-[1.1] ${
                        isUser ? 'text-amber-300' : 'text-white'
                      }`}>
                        {t?.name}
                      </span>
                      {rank === 1 && (
                        <Trophy size={9} className='text-amber-400 shrink-0 hidden sm:inline' aria-label='Líder' />
                      )}
                      {isUser && (
                        <span className='text-[8px] sm:text-[8.5px] font-black uppercase text-[#22c55e] shrink-0'>TÚ</span>
                      )}
                    </div>
                  </td>

                  <td className='px-0.5 sm:px-1.5 py-1.5 sm:py-2 text-center text-[9.5px] sm:text-[10.5px] font-bold text-slate-200 tabular-nums'>
                    {stats.played}
                  </td>
                  <td className='px-0.5 sm:px-1.5 py-1.5 sm:py-2 text-center text-[9.5px] sm:text-[10.5px] font-bold text-emerald-300 tabular-nums'>
                    {stats.won}
                  </td>
                  <td className='px-0.5 sm:px-1.5 py-1.5 sm:py-2 text-center text-[9.5px] sm:text-[10.5px] font-bold text-slate-300 tabular-nums'>
                    {stats.drawn}
                  </td>
                  <td className='px-0.5 sm:px-1.5 py-1.5 sm:py-2 text-center text-[9.5px] sm:text-[10.5px] font-bold text-rose-300 tabular-nums'>
                    {stats.lost}
                  </td>
                  <td className='px-0.5 sm:px-1.5 py-1.5 sm:py-2 text-center text-[10px] sm:text-[11px] font-black text-emerald-400 tabular-nums'>
                    {stats.pts}
                  </td>
                  <td className={`px-0.5 sm:px-1.5 py-1.5 sm:py-2 text-center text-[9.5px] sm:text-[10.5px] font-bold tabular-nums ${
                    stats.gd > 0 ? 'text-emerald-300' : stats.gd < 0 ? 'text-rose-300' : 'text-slate-400'
                  }`}>
                    {stats.gdText}
                  </td>
                  <td className='px-0.5 sm:px-1.5 py-1.5 sm:py-2 text-center text-[9.5px] sm:text-[10.5px] font-semibold text-slate-300 tabular-nums'>
                    {stats.gf}
                  </td>
                  <td className='px-0.5 sm:px-1.5 py-1.5 sm:py-2 text-center text-[9.5px] sm:text-[10.5px] font-semibold text-slate-400 tabular-nums'>
                    {stats.ga}
                  </td>
                  <td className='px-1.5 sm:px-2 py-1.5 sm:py-2'>
                    <FormBadges form={form} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Leyenda de zonas de clasificación */}
      <div className='flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-0.5 text-[9.5px] sm:text-[10px] font-semibold text-slate-300'>
        <div className='flex flex-wrap items-center gap-x-3.5 gap-y-1'>
          {legendItems.map(item => (
            <div key={item.zone} className='flex items-center gap-1.5'>
              <span className={`w-2 h-2 rounded-xs shrink-0 ${item.dotClass}`} />
              <span className='font-bold text-white tabular-nums'>{item.range}</span>
              <span className='text-slate-400'>{item.label}</span>
            </div>
          ))}
        </div>
        <span className='text-slate-400 text-[9px] sm:text-[9.5px]'>
          V: Victoria · E: Empate · D: Derrota
        </span>
      </div>
    </div>
  );
};

export default CareerStandingsTable;
