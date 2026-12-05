import React, { useMemo } from 'react';
import { Activity, AlertTriangle, CheckCircle, Home, Plane, TrendingUp, Zap } from 'lucide-react';
import { buildCareerClubXray, type XrayAttrDist } from '@/lib/careerXray';
import { Panel } from './CareerSharedUI';

export interface CareerClubXrayProps {
  career: any;
  team: any;
  base: XrayAttrDist;
  effectiveTactic: XrayAttrDist;
  standings: any[];
  divisionLabel: string;
  isNationalCareer: boolean;
  boardConfidence: { score: number; badge: string };
  moraleStatus: any;
  moraleArrow: { src: string; label: string };
  moraleMods: any;
  fatigueStatus: any;
  fatigueArrow: { src: string; label: string };
  fatigueMods: any;
  activeInjury?: { label?: string; penalty?: number; fromExtremeFatigue?: boolean } | null;
  onOpenSquadTab: () => void;
  onOpenTrainingModal: () => void;
}

export const CareerClubXray: React.FC<CareerClubXrayProps> = ({
  career,
  team,
  base,
  effectiveTactic,
  standings,
  divisionLabel,
  isNationalCareer,
  boardConfidence,
  moraleStatus,
  moraleArrow,
  moraleMods,
  fatigueStatus,
  fatigueArrow,
  fatigueMods,
  activeInjury,
  onOpenSquadTab,
  onOpenTrainingModal
}) => {
  const xray = useMemo(
    () =>
      buildCareerClubXray({
        teamId: team?.id ?? career?.teamId,
        base,
        effective: effectiveTactic,
        pe: career?.pe || 0,
        standings,
        seasonLog: career?.seasonLog || [],
        moraleStatus,
        moraleMods,
        fatigueStatus,
        fatigueMods,
        boardConfidenceScore: boardConfidence.score,
        activeInjury,
        medicalImmunityWeeks: career?.medicalImmunityWeeks || 0
      }),
    [
      team?.id,
      career?.teamId,
      base,
      effectiveTactic,
      career?.pe,
      standings,
      career?.seasonLog,
      moraleStatus,
      moraleMods,
      fatigueStatus,
      fatigueMods,
      boardConfidence.score,
      activeInjury,
      career?.medicalImmunityWeeks
    ]
  );

  const diagPalette =
    xray.diagnosticTone === 'critical'
      ? 'from-[#1a080d] via-[#12060a] to-rose-950/35 border-rose-500/45'
      : xray.diagnosticTone === 'warning'
      ? 'from-[#191205] via-[#0e0b04] to-amber-950/35 border-amber-400/45'
      : 'from-[#06180d] via-[#041109] to-emerald-950/35 border-emerald-400/35';

  return (
    <div data-testid='career-club-xray' className='space-y-2.5 shortland:space-y-1.5'>
      {/* 1. DIAGNÓSTICO EJECUTIVO Y 3 PILARES */}
      <Panel className={`p-2.5 sm:p-3 shortland:p-2 space-y-2 bg-gradient-to-br ${diagPalette}`}>
        <div className='flex items-start justify-between gap-2'>
          <div className='min-w-0'>
            <p className='text-[9.5px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1.5'>
              <Activity size={13} className='shrink-0' />
              <span>{isNationalCareer ? 'Gestión de Selección' : 'Gestión del Club'} · {team?.name}</span>
            </p>
            <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-0.5 leading-tight'>
              {xray.diagnosticHeadline}
            </h3>
            <p className='text-[10px] font-semibold text-slate-200 mt-0.5 leading-snug'>
              {xray.diagnosticDetail}
            </p>
          </div>
          <div
            className={`w-8 h-8 rounded-sm flex items-center justify-center shrink-0 border ${
              xray.diagnosticTone === 'critical'
                ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                : xray.diagnosticTone === 'warning'
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
            }`}
          >
            {xray.diagnosticTone === 'optimal' ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
          </div>
        </div>

        <div className='grid grid-cols-3 gap-1.5'>
          <div className='bg-[#041109]/85 rounded-sm p-2 border border-white/10'>
            <p className='text-[8.5px] font-black uppercase tracking-wider text-slate-400'>Moral</p>
            <div className='flex items-center gap-1.5 mt-0.5'>
              <img
                src={moraleArrow.src}
                alt={moraleArrow.label}
                className='w-4 h-4 rounded-full object-contain shrink-0 select-none'
              />
              <span className='text-xs sm:text-sm font-black italic text-white tabular-nums'>{moraleStatus.score}%</span>
            </div>
            <p className='text-[9px] font-bold text-slate-300 truncate mt-0.5'>{moraleStatus.shortLabel}</p>
          </div>

          <div className='bg-[#041109]/85 rounded-sm p-2 border border-white/10'>
            <p className='text-[8.5px] font-black uppercase tracking-wider text-slate-400'>Fatiga</p>
            <div className='flex items-center gap-1.5 mt-0.5'>
              <img
                src={fatigueArrow.src}
                alt={fatigueArrow.label}
                className='w-4 h-4 rounded-full object-contain shrink-0 select-none'
              />
              <span className='text-xs sm:text-sm font-black italic text-white tabular-nums'>{fatigueStatus.score}%</span>
            </div>
            <p className='text-[9px] font-bold text-slate-300 truncate mt-0.5'>{fatigueStatus.shortLabel}</p>
          </div>

          <div className='bg-[#041109]/85 rounded-sm p-2 border border-white/10'>
            <p className='text-[8.5px] font-black uppercase tracking-wider text-slate-400'>Directiva</p>
            <p
              className={`text-xs sm:text-sm font-black italic tabular-nums mt-0.5 ${
                boardConfidence.score >= 70
                  ? 'text-emerald-300'
                  : boardConfidence.score >= 50
                  ? 'text-amber-300'
                  : 'text-rose-400'
              }`}
            >
              {boardConfidence.score}%
            </p>
            <p className='text-[9px] font-bold text-slate-300 truncate mt-0.5'>{boardConfidence.badge}</p>
          </div>
        </div>
      </Panel>

      {/* 2. FUERZA VS LIGA Y BALANCE EN CANCHA */}
      <div className='grid grid-cols-1 land:grid-cols-12 gap-2'>
        <Panel className='land:col-span-6 p-2.5 shortland:p-2 space-y-2'>
          <div className='flex items-center justify-between gap-2'>
            <div>
              <p className='text-[9px] font-black uppercase tracking-widest text-sky-300'>
                {isNationalCareer ? 'Nivel vs Grupo Mundial' : `Nivel vs ${divisionLabel}`}
              </p>
              <h4 className='text-xs font-black uppercase italic text-white mt-0.5'>
                {xray.squadStandingLabel}
              </h4>
            </div>
            {xray.strengthRank !== null && (
              <span className='px-2 py-0.5 rounded-sm bg-sky-500/20 text-sky-200 border border-sky-400/40 text-[9.5px] font-black tabular-nums shrink-0'>
                #{xray.strengthRank}/{xray.leagueSize} Fuerza
              </span>
            )}
          </div>

          <div className='grid grid-cols-3 gap-1.5 text-center'>
            <div className='bg-[#041109]/85 rounded-sm p-1.5 border border-white/10'>
              <p className='text-[8.5px] font-black uppercase text-slate-400'>Tu Plantel</p>
              <p className='text-sm font-black italic text-white tabular-nums'>{xray.ownStrength} pts</p>
            </div>
            <div className='bg-[#041109]/85 rounded-sm p-1.5 border border-white/10'>
              <p className='text-[8.5px] font-black uppercase text-slate-400'>Media Liga</p>
              <p className='text-sm font-black italic text-amber-300 tabular-nums'>{xray.leagueAvgStrength} pts</p>
            </div>
            <div className='bg-[#041109]/85 rounded-sm p-1.5 border border-white/10'>
              <p className='text-[8.5px] font-black uppercase text-slate-400'>Tope Rival</p>
              <p className='text-sm font-black italic text-emerald-300 tabular-nums'>{xray.leagueTopStrength} pts</p>
            </div>
          </div>
        </Panel>

        <Panel className='land:col-span-6 p-2.5 shortland:p-2 space-y-2'>
          <div className='flex items-center justify-between gap-2'>
            <div>
              <p className='text-[9px] font-black uppercase tracking-widest text-emerald-300'>
                Base vs Efectivo Hoy
              </p>
              <h4 className='text-xs font-black uppercase italic text-white mt-0.5 tabular-nums'>
                {base.att}/{base.opp}/{base.def} →{' '}
                <span className={xray.effectiveStrength < xray.ownStrength ? 'text-rose-300' : 'text-emerald-300'}>
                  {effectiveTactic.att}/{effectiveTactic.opp}/{effectiveTactic.def}
                </span>
              </h4>
            </div>
            <button
              type='button'
              onClick={onOpenSquadTab}
              className='px-2 py-1 rounded-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/15 text-[8.5px] font-black uppercase cursor-pointer shrink-0'
            >
              Plantilla
            </button>
          </div>

          <div className='flex flex-wrap gap-1'>
            {xray.activeModifiers.map((mod, idx) => (
              <span
                key={idx}
                className={`text-[9px] font-bold px-1.5 py-0.5 rounded-xs border ${
                  mod.tone === 'rose'
                    ? 'bg-rose-500/15 text-rose-200 border-rose-400/40'
                    : mod.tone === 'amber'
                    ? 'bg-amber-500/15 text-amber-200 border-amber-400/40'
                    : mod.tone === 'sky'
                    ? 'bg-sky-500/15 text-sky-200 border-sky-400/40'
                    : 'bg-emerald-500/15 text-emerald-200 border-emerald-400/35'
                }`}
              >
                {mod.label}
              </span>
            ))}
          </div>
        </Panel>
      </div>

      {/* 3. FORMA RECIENTE Y BALANCE LOCAL VS VISITANTE */}
      <Panel className='p-2.5 shortland:p-2 space-y-2'>
        <div className='flex items-center justify-between gap-2 flex-wrap'>
          <div>
            <p className='text-[9px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1'>
              <TrendingUp size={12} /> Forma Reciente y Rendimiento
            </p>
            <p className='text-[10px] font-bold text-slate-200 mt-0.5'>
              Racha: <strong className='text-white'>{xray.streakLabel}</strong> · Media:{' '}
              <strong className='text-emerald-300'>{xray.avgGf} GF</strong> /{' '}
              <strong className='text-rose-300'>{xray.avgGa} GC</strong> por partido
            </p>
          </div>
          <div className='flex items-center gap-1'>
            {xray.recentMatches.length === 0 ? (
              <span className='text-[9px] font-bold text-slate-400'>Aún sin duelos jugados</span>
            ) : (
              xray.recentMatches.map((m, idx) => (
                <span
                  key={idx}
                  title={`J.${m.matchday} vs ${m.rival} (${m.gf}-${m.ga})`}
                  className={`w-6 h-6 rounded-xs flex items-center justify-center text-[9.5px] font-black border ${
                    m.result === 'W'
                      ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50'
                      : m.result === 'D'
                      ? 'bg-amber-500/25 text-amber-200 border-amber-400/50'
                      : 'bg-rose-500/25 text-rose-200 border-rose-400/50'
                  }`}
                >
                  {m.result === 'W' ? 'V' : m.result === 'D' ? 'E' : 'D'}
                </span>
              ))
            )}
          </div>
        </div>

        <div className='grid grid-cols-2 gap-1.5'>
          <div className='bg-[#041109]/85 rounded-sm p-2 border border-white/10'>
            <p className='text-[9px] font-black uppercase text-emerald-300 flex items-center gap-1'>
              <Home size={11} /> En Casa ({xray.homeSplit.played}P)
            </p>
            <p className='text-xs font-black italic text-white tabular-nums mt-0.5'>
              {xray.homeSplit.wins}V-{xray.homeSplit.draws}E-{xray.homeSplit.losses}D
            </p>
            <p className='text-[9px] font-bold text-slate-300 tabular-nums'>
              {xray.homeSplit.gf}:{xray.homeSplit.ga} Goles · {xray.homeSplit.ppm} pts/p
            </p>
          </div>

          <div className='bg-[#041109]/85 rounded-sm p-2 border border-white/10'>
            <p className='text-[9px] font-black uppercase text-sky-300 flex items-center gap-1'>
              <Plane size={11} /> Visitante ({xray.awaySplit.played}P)
            </p>
            <p className='text-xs font-black italic text-white tabular-nums mt-0.5'>
              {xray.awaySplit.wins}V-{xray.awaySplit.draws}E-{xray.awaySplit.losses}D
            </p>
            <p className='text-[9px] font-bold text-slate-300 tabular-nums'>
              {xray.awaySplit.gf}:{xray.awaySplit.ga} Goles · {xray.awaySplit.ppm} pts/p
            </p>
          </div>
        </div>
      </Panel>

      {/* 4. RUTA AL TOPE 5/5/4 Y ECONOMÍA DE PE */}
      <Panel className='p-2.5 shortland:p-2 space-y-2'>
        <div className='flex items-center justify-between gap-2'>
          <div>
            <p className='text-[9px] font-black uppercase tracking-widest text-cyan-300 flex items-center gap-1'>
              <Zap size={12} /> Ruta al Tope 5/5/4 · {career?.pe || 0} PE
            </p>
            <p className='text-[10px] font-bold text-slate-200 mt-0.5'>
              Desarrollo del proyecto: <strong className='text-white'>{xray.ownStrength}/{xray.maxStrength} pts</strong> ({xray.completionPct}%)
            </p>
          </div>
          <button
            type='button'
            onClick={onOpenTrainingModal}
            className='px-2 py-1 rounded-xs bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/40 text-[9px] font-black uppercase cursor-pointer shrink-0'
          >
            Subir con PE
          </button>
        </div>

        <div className='h-1.5 w-full bg-slate-800 rounded-xs overflow-hidden'>
          <div
            className='h-full bg-gradient-to-r from-cyan-500 to-emerald-400 rounded-xs transition-all duration-500'
            style={{ width: `${xray.completionPct}%` }}
          />
        </div>

        <div className='grid grid-cols-3 gap-1.5'>
          {xray.upgrades.map(u => (
            <div key={u.key} className='bg-[#041109]/85 rounded-sm p-2 border border-white/10'>
              <p className='text-[8.5px] font-black uppercase text-slate-300 truncate'>{u.label}</p>
              <p className='text-xs font-black italic text-white tabular-nums mt-0.5'>
                {u.current}/{u.cap}
              </p>
              <p
                className={`text-[8.5px] font-black mt-0.5 ${
                  u.maxed ? 'text-amber-300' : u.canAfford ? 'text-emerald-300' : 'text-slate-400'
                }`}
              >
                {u.maxed ? 'Al tope' : u.canAfford ? `Listo · ${u.cost} PE` : `Faltan ${u.missingPe} PE`}
              </p>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
};
