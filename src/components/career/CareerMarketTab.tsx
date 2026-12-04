import React from 'react';
import {
  Target, Sparkles, AlertTriangle, AlertOctagon, Trash2, Check, History,
  FileSignature, Clock, Lock, XCircle
} from 'lucide-react';
import { CONTRACT_SEASONS, getTierDisplayName } from '@/lib/career';
import { TRANSFER_WINDOWS } from '@/lib/seasonCalendar';
import { FmLockOpenIcon, FmLockClosedIcon, FmBriefcaseIcon } from '@/components/ui/FmIcons';
import { RumorsTicker } from '@/components/RumorsTicker';
import { Panel } from './CareerSharedUI';
import type { ContractTakeoverTimingResult } from '@/lib/seasonSync';

export interface CareerMarketTabProps {
  marketWindow: any;
  careerCurrentWeek: number;
  marketSubTab: 'jobs' | 'inbox';
  setMarketSubTab: (sub: 'jobs' | 'inbox') => void;
  marketVacancies: any[];
  career: any;
  dynamicRumors: any[];
  Shield: React.ComponentType<any>;
  isMarketOpen: boolean;
  seasonState: any;
  team: any;
  handleApplyToJob: (vacancy: any) => void;
  onArchiveAndResetCareer?: () => void;
  setPendingSigningOffer: (offer: any) => void;
  onRejectOffer?: (offerId: any) => void;
  rejectionDiagnostic: { title: string; message: string };
  spells: any[];
  getOfferTiming?: (offer: any) => ContractTakeoverTimingResult;
}

export const CareerMarketTab: React.FC<CareerMarketTabProps> = ({
  marketWindow,
  careerCurrentWeek,
  marketSubTab,
  setMarketSubTab,
  marketVacancies,
  career,
  dynamicRumors,
  Shield,
  isMarketOpen,
  seasonState,
  team,
  handleApplyToJob,
  onArchiveAndResetCareer,
  setPendingSigningOffer,
  onRejectOffer,
  rejectionDiagnostic,
  spells,
  getOfferTiming
}) => (
  <div className='space-y-2.5 shortland:space-y-1.5'>
    {/* BANNER DE VENTANAS ANUALES DE TRASPASOS */}
    <Panel className={`p-2.5 shortland:p-2 border ${
      marketWindow.isOpen
        ? 'border-emerald-500/40 bg-gradient-to-r from-emerald-950/40 via-[#06180d] to-sky-950/35'
        : 'border-white/15 bg-[#06180d]'
    } space-y-2`}>
      <div className='flex items-center justify-between gap-2 flex-wrap'>
        <div className='flex items-center gap-2'>
          <span className={`px-1.5 py-0.5 rounded-xs text-[8px] font-black uppercase border inline-flex items-center gap-1 ${
            marketWindow.isOpen
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
              : 'bg-slate-800 text-slate-300 border-white/10'
          }`}>
            {marketWindow.isOpen ? (
              <>
                <FmLockOpenIcon size={11} className='text-emerald-300' />
                <span>{marketWindow.label} Abierto</span>
              </>
            ) : (
              <>
                <FmLockClosedIcon size={11} className='text-slate-300' />
                <span>Mercado Cerrado</span>
              </>
            )}
          </span>
          <span className='text-[8.5px] font-bold text-slate-300'>
            Semana {careerCurrentWeek}/42
          </span>
        </div>
        <span className='text-[8px] font-black uppercase text-amber-300'>
          {marketWindow.isOpen
            ? `Quedan ${marketWindow.weeksRemaining} sem.`
            : `Próximo: ${marketWindow.nextWindowLabel}`}
        </span>
      </div>

      <div className='grid grid-cols-2 gap-1.5 text-[8px] font-bold uppercase'>
        <div className={`px-2 py-1 rounded-sm border flex items-center justify-between gap-1 ${
          marketWindow.windowId === 'SUMMER'
            ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
            : 'bg-black/35 border-white/10 text-slate-400'
        }`}>
          <span className='leading-tight break-words'>1ª Ventana · Verano</span>
          <span className='font-black shrink-0'>Sem. {TRANSFER_WINDOWS.SUMMER.startWeek}-{TRANSFER_WINDOWS.SUMMER.endWeek}</span>
        </div>
        <div className={`px-2 py-1 rounded-sm border flex items-center justify-between gap-1 ${
          marketWindow.windowId === 'WINTER'
            ? 'bg-sky-500/20 border-sky-400/40 text-sky-200'
            : 'bg-black/35 border-white/10 text-slate-400'
        }`}>
          <span className='leading-tight break-words'>2ª Ventana · Invierno</span>
          <span className='font-black shrink-0'>Sem. {TRANSFER_WINDOWS.WINTER.startWeek}-{TRANSFER_WINDOWS.WINTER.endWeek}</span>
        </div>
      </div>
    </Panel>

    {/* Sub-pestañas Mercado: Bolsa de Empleo / Buzón */}
    <div className='grid grid-cols-2 gap-1 p-1 shortland:p-0.5 bg-[#041109]/90 rounded-md border border-emerald-400/20'>
      <button
        onClick={() => setMarketSubTab('jobs')}
        className={`py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer border ${
          marketSubTab === 'jobs'
            ? 'bg-[#0a233d] text-sky-200 border-sky-400/45 shadow-sm'
            : 'text-slate-300 border-transparent hover:bg-white/5'
        }`}
      >
        <FmBriefcaseIcon size={14} className='text-sky-300' /> Bolsa de Empleo ({marketVacancies?.length || 0})
      </button>
      <button
        onClick={() => setMarketSubTab('inbox')}
        className={`py-1.5 shortland:py-1 px-2.5 rounded-sm text-[9px] font-black uppercase italic tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer border ${
          marketSubTab === 'inbox'
            ? 'bg-[#241c09] text-amber-200 border-amber-400/45 shadow-sm'
            : 'text-slate-300 border-transparent hover:bg-white/5'
        }`}
      >
        <Sparkles size={12} /> Buzón ({(career.offers || []).length})
      </button>
    </div>

    {marketSubTab === 'jobs' && (
      <div className='space-y-2.5 shortland:space-y-1.5'>
        <RumorsTicker rumors={dynamicRumors} />

        {career.activeApplication && (
          <Panel className='p-2.5 sm:p-3 shortland:p-2 bg-gradient-to-br from-sky-950/35 to-[#041109] border-sky-500/35 space-y-2'>
            <div className='flex items-center justify-between gap-2'>
              <div className='flex items-center gap-1.5'>
                <span className='inline-block w-2 h-2 rounded-full bg-sky-400' />
                <span className='text-[10.5px] font-black uppercase tracking-wider text-sky-300'>
                  Candidatura en Revisión Activa
                </span>
              </div>
              <span className='text-[8px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-sky-500/20 text-sky-200 border border-sky-500/35'>
                {career.activeApplication.weeksRemaining ?? 3} {career.activeApplication.weeksRemaining === 1 ? 'sem. restante' : 'sem. restantes'}
              </span>
            </div>

            <div className='flex items-center gap-2.5 bg-black/40 rounded-sm p-2 border border-white/10'>
              <Shield
                color1={career.activeApplication.color1}
                color2={career.activeApplication.color2}
                initial={career.activeApplication.teamName}
                size='sm'
                isFlag={career.activeApplication.isFlag}
              />
              <div className='min-w-0 flex-grow'>
                <h4 className='text-xs font-black uppercase italic text-white leading-tight break-words'>
                  {career.activeApplication.teamName}
                </h4>
                <p className='text-[8.5px] font-bold uppercase text-slate-400'>
                  {career.activeApplication.compName} · {career.activeApplication.div || 1}ª División · Tier {career.activeApplication.tier}
                </p>
              </div>
              <div className='text-right shrink-0'>
                <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-sky-900/50 text-sky-200 border border-sky-500/35'>
                  En Evaluación
                </span>
              </div>
            </div>

            <div className='text-[8px] font-bold uppercase text-sky-300/90 tracking-wider flex items-center gap-1.5 bg-black/35 p-2 rounded-sm border border-sky-500/25'>
              <FmLockClosedIcon size={12} className='text-sky-300 shrink-0' /> Proceso a ciegas: el dictamen llegará a tu buzón al concluir el plazo (otras postulaciones bloqueadas).
            </div>
          </Panel>
        )}

        <Panel className='p-2.5 sm:p-3 shortland:p-2 space-y-2.5 shortland:space-y-1.5'>
          <div className='flex items-center justify-between gap-2'>
            <div className='min-w-0'>
              <div className='flex items-center gap-1.5 flex-wrap'>
                <p className='text-[8.5px] font-black uppercase tracking-widest text-sky-400'>Ofertas y Banquillos</p>
                {isMarketOpen ? (
                  <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 flex items-center gap-1'>
                    <FmLockOpenIcon size={10} className='text-emerald-300' />
                    Mercado Abierto (Sem. {careerCurrentWeek})
                  </span>
                ) : (
                  <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-slate-800 text-slate-400 border border-white/10 flex items-center gap-1'>
                    <FmLockClosedIcon size={10} className='text-slate-400' /> Mercado Cerrado (Sem. {careerCurrentWeek})
                  </span>
                )}
              </div>
              <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-0.5'>Bolsa de Empleo ({marketVacancies?.length || 0}/10)</h3>
            </div>
            <div className='w-8 h-8 rounded-sm bg-sky-500/20 text-sky-300 flex items-center justify-center shrink-0 border border-sky-500/35'>
              <FmBriefcaseIcon size={17} className='text-sky-300' />
            </div>
          </div>

          {(() => {
            const pendingContract = career?.pendingNextSeasonContract || null;
            const alreadyTransferredOrSigned =
              career.transferredInSeason === (seasonState?.season || 1) ||
              career.signedForSeason === (seasonState?.season || 1) ||
              Boolean(pendingContract);

            return (
              <>
                {pendingContract ? (
                  <div className='bg-cyan-950/40 border border-cyan-400/40 rounded-sm p-2.5 flex items-center gap-2.5'>
                    <div className='w-7 h-7 rounded-sm bg-cyan-500/20 text-cyan-300 flex items-center justify-center shrink-0'>
                      <FileSignature size={14} />
                    </div>
                    <div>
                      <p className='text-[8.5px] font-black uppercase text-cyan-300'>
                        Precontrato Firmado · Inicio Temp. {pendingContract.startSeason}
                      </p>
                      <p className='text-[8.5px] font-semibold text-slate-200 mt-0.5 leading-snug'>
                        Asumirás el banquillo de <strong className='text-white uppercase'>{pendingContract.teamName}</strong> al iniciar la Temporada {pendingContract.startSeason}.
                      </p>
                    </div>
                  </div>
                ) : alreadyTransferredOrSigned ? (
                  <div className='bg-emerald-950/35 border border-emerald-500/35 rounded-sm p-2.5 flex items-center gap-2.5'>
                    <div className='w-7 h-7 rounded-sm bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0'>
                      <Check size={14} />
                    </div>
                    <div>
                      <p className='text-[8.5px] font-black uppercase text-emerald-300'>Contrato Recién Firmado</p>
                      <p className='text-[8.5px] font-semibold text-slate-200 mt-0.5 leading-snug'>
                        Has firmado contrato con <strong className='text-white uppercase'>{team?.name}</strong>. Ya no tienes postulaciones disponibles esta temporada.
                      </p>
                    </div>
                  </div>
                ) : isMarketOpen ? (
                  <div className='bg-emerald-950/35 border border-emerald-500/35 rounded-sm p-2.5 flex items-center gap-2.5'>
                    <div className='w-7 h-7 rounded-sm bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0'>
                      <FmLockOpenIcon size={15} className='text-emerald-300' />
                    </div>
                    <p className='text-[8.5px] font-semibold text-emerald-100 leading-snug'>
                      <strong className='text-white uppercase'>Ventana Activa:</strong> Puedes enviar candidatura a <strong className='text-white'>1 vacante</strong> (evaluación de <strong className='text-white'>3 semanas</strong>).
                    </p>
                  </div>
                ) : (
                  <div className='bg-[#041109]/85 border border-amber-500/35 rounded-sm p-2.5 flex items-center gap-2.5'>
                    <div className='w-7 h-7 rounded-sm bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0'>
                      <FmLockClosedIcon size={15} className='text-amber-400' />
                    </div>
                    <div>
                      <p className='text-[8.5px] font-black uppercase text-amber-300'>Mercado Laboral Cerrado</p>
                      <p className='text-[8.5px] font-semibold text-slate-300 mt-0.5 leading-snug'>
                        Postulaciones abiertas en <strong>Semanas 1-2 (Verano)</strong> y <strong>21-24 (Invierno)</strong>.
                      </p>
                    </div>
                  </div>
                )}

                {marketVacancies?.length ? (
                  <div className='grid grid-cols-1 land:grid-cols-2 gap-2'>
                    {marketVacancies.map((v: any, vIdx: number) => {
                      const isMyCurrentTeam = v.teamId === career.teamId && v.compId === career.compId && v.div === career.div;
                      const isThisApplied = career.activeApplication && career.activeApplication.teamId === v.teamId;
                      const isLocked = !!career.activeApplication && !isThisApplied;
                      const isMarketClosed = !isMarketOpen;

                      return (
                        <div
                          key={v.id ? `vac-${v.id}-${vIdx}` : `vac-${vIdx}`}
                          className={`bg-[#041109]/85 rounded-sm p-2.5 border transition-all space-y-2 ${
                            isThisApplied ? 'border-sky-500/50 bg-sky-950/20' : isMyCurrentTeam ? 'border-emerald-500/40 bg-emerald-950/20' : 'border-white/10 hover:border-white/20'
                          }`}
                        >
                          <div className='flex items-center justify-between gap-2'>
                            <div className='flex items-center gap-2 min-w-0'>
                              <Shield color1={v.color1} color2={v.color2} initial={v.teamName} size='sm' isFlag={v.isFlag} />
                              <div className='min-w-0'>
                                <h4 className='text-[11px] font-black uppercase italic text-white leading-tight break-words'>{v.teamName}</h4>
                                <p className='text-[8.5px] font-bold uppercase text-slate-400 leading-tight break-words'>
                                  {v.compName} · {v.div || 1}ª Div · Tier {v.tier} ({getTierDisplayName(v.tier, v.div)})
                                </p>
                              </div>
                            </div>
                            <div className='text-right shrink-0'>
                              <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-slate-800 text-sky-300 border border-white/10'>
                                {v.standingStatus}
                              </span>
                              <p className='text-[7.5px] font-bold text-amber-300/90 mt-0.5 uppercase'>
                                {v.profile}
                              </p>
                            </div>
                          </div>

                          <div className='bg-black/45 rounded-sm p-2 border border-white/10 space-y-1'>
                            <p className='text-[8.5px] font-bold italic text-slate-200 leading-snug'>
                              "{v.directiveQuote}"
                            </p>
                            <p className='text-[8px] font-bold text-slate-400'>
                              {v.crisisText}
                            </p>
                            <div className='flex items-center justify-between pt-1 border-t border-white/10 text-[8px] font-bold'>
                              <span className='text-slate-400 uppercase'>Objetivo Principal:</span>
                              <span className='text-amber-300'>{v.requiredObjective}</span>
                            </div>

                            {v.contractObjectives?.length > 0 && (
                              <div className='mt-1.5 space-y-1 bg-black/50 rounded-sm p-1.5 border border-white/10'>
                                <p className='text-[7px] font-black uppercase text-sky-400 tracking-wider flex items-center gap-1'>
                                  <Target size={9} /> Objetivos al Contratar:
                                </p>
                                <div className='grid grid-cols-1 sm:grid-cols-2 gap-1'>
                                  {v.contractObjectives.map((obj: any, oi: number) => (
                                    <div key={oi} className='text-[7.5px] font-bold text-slate-300 flex items-center justify-between gap-1 bg-slate-900/70 px-1.5 py-0.5 rounded-xs'>
                                      <span className='leading-tight break-words text-slate-200'>{obj.label}</span>
                                      <span className='text-amber-400 font-black shrink-0'>{obj.targetValue}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>

                          {isMyCurrentTeam ? (
                            <div className='w-full bg-emerald-950/60 text-emerald-300 py-2 rounded-sm text-[8.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 border border-emerald-500/40'>
                              <Check size={11} /> Tu Club Actual
                            </div>
                          ) : alreadyTransferredOrSigned ? (
                            <button
                              disabled
                              className='w-full bg-slate-900/60 text-slate-500 py-2 rounded-sm text-[8.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 border border-white/10 cursor-not-allowed opacity-50'
                            >
                              <FmLockClosedIcon size={11} /> Contrato Firmado
                            </button>
                          ) : isThisApplied ? (
                            <div className='w-full bg-sky-950/60 text-sky-300 py-2 rounded-sm text-[8.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-2 border border-sky-500/40'>
                              <span className='w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping' />
                              En Revisión ({career.activeApplication.weeksRemaining} sem)
                            </div>
                          ) : isLocked ? (
                            <button
                              disabled
                              className='w-full bg-slate-900/60 text-slate-500 py-2 rounded-sm text-[8.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 border border-white/10 cursor-not-allowed opacity-50'
                            >
                              <FmLockClosedIcon size={11} /> Bloqueada (1 Activa)
                            </button>
                          ) : isMarketClosed ? (
                            <button
                              disabled
                              className='w-full bg-slate-900/60 text-slate-500 py-2 rounded-sm text-[8.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 border border-white/10 cursor-not-allowed opacity-50'
                            >
                              <FmLockClosedIcon size={11} /> Mercado Cerrado
                            </button>
                          ) : (
                            <button
                              data-sfx='signing'
                              onClick={() => handleApplyToJob(v)}
                              className='w-full cn-primary-cta py-2 rounded-sm text-[8.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                            >
                              <FmBriefcaseIcon size={14} className='text-emerald-300' /> Postularse al Club (3 Semanas)
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className='text-center py-5 bg-black/25 rounded-sm border border-white/10'>
                    <FmBriefcaseIcon size={22} className='text-slate-400 mx-auto mb-1.5 opacity-60' />
                    <p className='text-[9.5px] font-bold text-slate-300'>No hay vacantes abiertas afines a tu jerarquía en este momento.</p>
                  </div>
                )}
              </>
            );
          })()}
        </Panel>
      </div>
    )}

    {marketSubTab === 'inbox' && (
      <>
        <Panel className='p-2.5 sm:p-3 shortland:p-2 space-y-2.5 shortland:space-y-1.5'>
          <div className='flex items-center justify-between gap-2 flex-wrap'>
            <div className='min-w-0'>
              <p className='text-[8.5px] font-black uppercase tracking-widest text-amber-400'>
                {career.fired ? 'Buzón del Técnico · Redención' : 'Buzón del Técnico'}
              </p>
              <h3 className='text-xs sm:text-sm font-black uppercase italic text-white mt-0.5'>
                {career.fired ? '🛟 Ofertas de Rescate y Nuevo Proyecto' : 'Propuestas de Contrato'}
              </h3>
            </div>
            <div className='flex items-center gap-1.5'>
              {career.fired && onArchiveAndResetCareer && (
                <button
                  type='button'
                  onClick={onArchiveAndResetCareer}
                  className='px-2 py-1 rounded-sm bg-rose-950/75 hover:bg-rose-900/80 text-rose-200 border border-rose-500/45 text-[8px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center gap-1 cursor-pointer'
                >
                  <Trash2 size={10} />
                  <span>Archivar Carrera</span>
                </button>
              )}
              <div className='hidden sm:flex items-center gap-1 px-2 py-1 rounded-xs bg-amber-500/10 border border-amber-500/25 text-amber-300 text-[8px] font-bold'>
                <Clock size={10} className='text-amber-400' />
                <span>Caduca en 2 sem.</span>
              </div>
              <div className='w-8 h-8 rounded-sm bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/35'>
                <Sparkles size={15} />
              </div>
            </div>
          </div>

          {(() => {
            const pendingContract = career?.pendingNextSeasonContract || null;
            const allOffers = career.offers || [];
            const expiredOffers = allOffers.filter((o: any) => typeof o.weeksRemaining === 'number' && o.weeksRemaining <= 0);

            return allOffers.length > 0 ? (
              <div className='space-y-2 mt-2'>
                {pendingContract && (
                  <div className='bg-cyan-950/40 border border-cyan-400/40 rounded-sm p-2.5 flex items-center gap-2.5'>
                    <FileSignature size={15} className='text-cyan-300 shrink-0' />
                    <div className='text-[8.5px] font-bold text-slate-200 leading-snug'>
                      <span className='font-black uppercase tracking-wider text-cyan-300 block'>
                        Precontrato Confirmado · Temp. {pendingContract.startSeason}
                      </span>
                      Tomarás el mando de <strong className='text-white uppercase'>{pendingContract.teamName}</strong> al arrancar la próxima temporada.
                    </div>
                  </div>
                )}
                {expiredOffers.length > 0 && (
                  <div className='bg-rose-500/15 border border-rose-500/35 rounded-sm p-2.5 flex items-center gap-2 text-rose-200'>
                    <AlertOctagon size={14} className='text-rose-400 shrink-0' />
                    <div className='text-[8.5px] font-bold leading-tight'>
                      <span className='font-black uppercase tracking-wider text-rose-300 block'>Aviso de Caducidad:</span>
                      Tienes {expiredOffers.length} propuesta(s) expiradas (2 semanas).
                    </div>
                  </div>
                )}

                <div className='grid grid-cols-1 land:grid-cols-2 gap-2'>
                  {allOffers.map((o: any, oIdx: number) => {
                    const weeksLeft = o.weeksRemaining !== undefined && o.weeksRemaining !== null ? o.weeksRemaining : 2;
                    const isExpired = weeksLeft <= 0 || o.expired;
                    const timing = getOfferTiming ? getOfferTiming(o) : null;

                    return (
                      <div
                        key={o.id ? `offer-${o.id}-${oIdx}` : `offer-${oIdx}`}
                        className={`rounded-sm p-2.5 border space-y-2 transition-all ${
                          isExpired
                            ? 'bg-gradient-to-br from-rose-950/20 via-black/40 to-[#041109] border-rose-500/30 opacity-90'
                            : 'bg-[#041109]/85 border-white/10'
                        }`}
                      >
                        <div className='flex items-center justify-between gap-2'>
                          <div className='flex items-center gap-2 min-w-0'>
                            <Shield color1={o.color1} color2={o.color2} initial={o.teamName} size='sm' isFlag={o.isFlag} />
                            <div className='min-w-0'>
                              <h4 className='text-[11px] font-black uppercase italic text-white leading-tight break-words'>{o.teamName}</h4>
                              <p className='text-[8.5px] font-bold uppercase text-slate-400 leading-tight break-words'>
                                {o.compName} · {o.compId === 'C2' ? 'Selección' : `${o.div || 1}ª Div`} · Tier {o.tier}
                              </p>
                              {timing && !isExpired && (
                                <span className={`mt-1 inline-block text-[7px] font-black uppercase px-1.5 py-0.5 rounded-xs border ${
                                  timing.mode === 'next_season'
                                    ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35'
                                }`}>
                                  {timing.badgeLabel}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className='text-right space-y-0.5 shrink-0'>
                            <span className={`text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs border ${
                              isExpired
                                ? 'bg-slate-900 text-slate-400 border-white/10'
                                : 'bg-slate-800 text-amber-300 border-white/10'
                            }`}>
                              {o.profile}
                            </span>
                            <div>
                              {isExpired ? (
                                <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-rose-500/20 text-rose-300 border border-rose-500/40 inline-flex items-center gap-1'>
                                  <AlertOctagon size={9} className='text-rose-400' />
                                  Expirada
                                </span>
                              ) : weeksLeft > 1 ? (
                                <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 inline-flex items-center gap-1'>
                                  <Clock size={9} className='text-emerald-400' />
                                  {weeksLeft} sem.
                                </span>
                              ) : (
                                <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-amber-500/20 text-amber-300 border border-amber-500/40 inline-flex items-center gap-1'>
                                  <AlertTriangle size={9} className='text-amber-400' />
                                  ¡Última sem.!
                                </span>
                              )}
                            </div>
                            {o.position && (
                              <p className='text-[7.5px] font-bold text-slate-400'>
                                Puesto: {o.position}º ({o.pts} pts)
                              </p>
                            )}
                          </div>
                        </div>

                        {isExpired && (
                          <div className='bg-rose-500/10 rounded-sm p-2 border border-rose-500/25 text-[8px] font-bold text-rose-300 flex items-start gap-1.5'>
                            <Clock size={11} className='text-rose-400 shrink-0 mt-0.5' />
                            <div>
                              <p className='font-black uppercase tracking-wider text-rose-300'>Propuesta Retirada</p>
                              <p className='text-rose-200/80 mt-0.5'>
                                El plazo reglamentario de 2 semanas concluyó sin firma.
                              </p>
                            </div>
                          </div>
                        )}

                        <div className='bg-black/40 rounded-sm p-2 border border-white/10 space-y-1'>
                          {o.standingStatus && (
                            <div className='flex items-center justify-between text-[8px] font-black uppercase'>
                              <span className='text-slate-400'>Estado:</span>
                              <span className={isExpired ? 'text-slate-400' : 'text-amber-300'}>{o.standingStatus}</span>
                            </div>
                          )}
                          {o.requiredObjective && (
                            <div className='flex items-center justify-between text-[8px] font-bold'>
                              <span className='text-slate-400 uppercase'>Exigencia:</span>
                              <span className='text-slate-200'>{o.requiredObjective}</span>
                            </div>
                          )}

                          {o.contractObjectives?.length > 0 && (
                            <div className='mt-1.5 space-y-1 bg-black/45 rounded-sm p-1.5 border border-white/10'>
                              <p className={`text-[7px] font-black uppercase tracking-wider flex items-center gap-1 ${
                                isExpired ? 'text-slate-400' : 'text-amber-400'
                              }`}>
                                <Target size={9} /> Objetivos del Proyecto:
                              </p>
                              <div className='grid grid-cols-1 sm:grid-cols-2 gap-1'>
                                {o.contractObjectives.map((obj: any, oi: number) => (
                                  <div key={oi} className='text-[7.5px] font-bold text-slate-300 flex items-center justify-between gap-1 bg-slate-900/80 px-1.5 py-0.5 rounded-xs border border-white/5'>
                                    <span className='leading-tight break-words text-slate-200'>{obj.label}</span>
                                    <span className={`font-black shrink-0 ${isExpired ? 'text-slate-400' : 'text-amber-400'}`}>{obj.targetValue}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        <p className='text-[8.5px] font-semibold text-slate-300 leading-snug italic'>
                          "{o.reason}"
                        </p>

                        <div className='flex items-center gap-1.5 pt-0.5'>
                          {isExpired ? (
                            <>
                              <div className='flex-grow bg-slate-800/80 text-slate-500 py-2 rounded-sm text-[8.5px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 border border-white/10 cursor-not-allowed'>
                                <XCircle size={12} /> Oferta Caducada
                              </div>
                              {onRejectOffer && (
                                <button
                                  onClick={() => onRejectOffer(o.id)}
                                  className='px-3 py-2 rounded-sm bg-rose-600/30 hover:bg-rose-600/50 text-rose-200 border border-rose-500/40 text-[8.5px] font-black uppercase tracking-wider active:scale-95 transition-all flex items-center gap-1 shrink-0 cursor-pointer'
                                >
                                  <Trash2 size={11} /> Retirar
                                </button>
                              )}
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => setPendingSigningOffer(o)}
                                className='flex-grow cn-primary-cta py-2 rounded-sm text-[8.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                              >
                                <FileSignature size={12} /> {timing?.mode === 'next_season' ? `Precontrato · T.${timing.startSeason}` : `Firmar (${CONTRACT_SEASONS} Temp.)`}
                              </button>
                              {onRejectOffer && (
                                <button
                                  onClick={() => onRejectOffer(o.id)}
                                  className='px-3 py-2 rounded-sm bg-slate-800 hover:bg-red-950/60 text-slate-300 hover:text-red-300 border border-white/15 text-[8.5px] font-black uppercase active:scale-95 transition-all cursor-pointer'
                                >
                                  Rechazar
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : pendingContract ? (
              <div className='bg-cyan-950/40 border border-cyan-400/40 rounded-sm p-3 mt-2 flex items-center gap-2.5'>
                <FileSignature size={18} className='text-cyan-300 shrink-0' />
                <div className='text-[9px] font-bold text-slate-200 leading-snug'>
                  <span className='font-black uppercase tracking-wider text-cyan-300 block'>
                    Precontrato Confirmado · Temp. {pendingContract.startSeason}
                  </span>
                  Ya tienes acuerdo cerrado con <strong className='text-white uppercase'>{pendingContract.teamName}</strong>. Asumirás el banquillo al iniciar la Temporada {pendingContract.startSeason}.
                </div>
              </div>
            ) : (
              <div className='text-center py-4 bg-black/25 rounded-sm border border-white/10'>
                <Sparkles size={20} className='text-slate-600 mx-auto mb-1' />
                <p className='text-[9.5px] font-bold text-slate-300'>El buzón está vacío en este momento.</p>
                <p className='text-[8px] font-bold text-slate-500 mt-0.5'>Las ofertas recibidas permanecen 2 semanas antes de expirar.</p>
              </div>
            );
          })()}
        </Panel>

        {career.applicationHistory?.length > 0 && (
          <Panel className='p-2.5 sm:p-3 shortland:p-2 space-y-2'>
            <p className='text-[8.5px] font-black uppercase tracking-widest text-slate-300 flex items-center gap-1.5'>
              <FmBriefcaseIcon size={12} className='text-sky-300' /> Resoluciones de Candidatura
            </p>
            <div className='space-y-1.5'>
              {career.applicationHistory.map((res: any, resIdx: number) => (
                <div
                  key={res.id ? `appres-${res.id}-${resIdx}` : `appres-${resIdx}`}
                  className={`rounded-sm p-2.5 border space-y-1 ${
                    res.accepted
                      ? 'bg-emerald-950/30 border-emerald-500/35'
                      : 'bg-red-950/20 border-red-500/25'
                  }`}
                >
                  <div className='flex items-center justify-between gap-2'>
                    <h4 className={`text-[10px] font-black uppercase italic ${res.accepted ? 'text-emerald-300' : 'text-red-300'}`}>
                      {res.teamName} ({res.compName})
                    </h4>
                    <span className={`text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs ${
                      res.accepted ? 'bg-emerald-900/50 text-emerald-200' : 'bg-red-900/50 text-red-200'
                    }`}>
                      {res.accepted ? 'Aceptada' : 'No Seleccionado'}
                    </span>
                  </div>
                  <p className='text-[8.5px] font-semibold text-slate-300 leading-snug'>
                    {res.message}
                  </p>
                </div>
              ))}
            </div>
          </Panel>
        )}

        <div className='grid grid-cols-1 land:grid-cols-2 gap-2'>
          <Panel className='p-2.5 sm:p-3 shortland:p-2 space-y-1.5'>
            <p className='text-[8.5px] font-black uppercase tracking-widest text-amber-400 flex items-center gap-1.5'>
              <AlertTriangle size={12} /> Diagnóstico de Candidaturas
            </p>
            <div className='bg-red-950/25 border border-red-500/25 rounded-sm p-2.5 space-y-1'>
              <div className='flex items-center gap-1.5'>
                <Lock size={12} className='text-red-400 shrink-0' />
                <h4 className='text-[10px] font-black uppercase italic text-red-300'>
                  {rejectionDiagnostic.title}
                </h4>
              </div>
              <p className='text-[9px] font-semibold text-slate-300 leading-snug'>
                {rejectionDiagnostic.message}
              </p>
            </div>
          </Panel>

          <Panel className='p-2.5 sm:p-3 shortland:p-2'>
            <p className='text-[8.5px] font-black uppercase tracking-widest text-slate-300 flex items-center gap-1.5'><History size={12} /> Trayectoria de Clubes</p>
            {spells.length ? (
              <div className='space-y-1.5 mt-2'>
                {spells.map((s: any, i: number) => (
                  <div key={i} className='bg-black/30 rounded-sm px-2.5 py-1.5 border border-white/10'>
                    <p className='text-[10px] font-black uppercase italic text-white'>
                      {s.from === s.to ? `T${s.from}` : `T${s.from}–T${s.to}`} · {s.teamName}
                    </p>
                    <p className='text-[8.5px] font-bold text-slate-300'>
                      {s.compName || '—'} · {s.seasons} temporada{s.seasons === 1 ? '' : 's'} · mejor {s.bestPosition}º
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className='text-[9.5px] font-semibold text-slate-300 mt-1.5'>Tu primera etapa aún está en marcha.</p>
            )}
          </Panel>
        </div>
      </>
    )}
  </div>
);
