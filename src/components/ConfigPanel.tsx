// Tournament, League and Cup Configuration Panel (offline-ready)
import React, { useState } from 'react';
import { 
  ChevronLeft, Save, RotateCcw, Plus, Trash2, Shuffle, Wand2, Globe, Flag, 
  Shield as ShieldIcon, Info, AlertTriangle, Check, Users, BarChart3,
  Sparkles, Trophy, Layers, Dices, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, AttrStepper, MenuButton } from '@/components/ui/GameUI';
import { GameSelectButton, GameColorSwatch } from '@/components/ui/GamePickers';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { ALL_WORLD_CUP_TEAMS, buildDynamicWCPool, computeCareerTierFromStats, resolveWcPot } from '@/lib/worldCup';
import { getCountryCode, getCountryFlagUrl, inferCountryRegion } from '@/lib/countries';
import { getTeamCode } from '@/lib/teamCodes';
import { getPresetStatsForTeam, getAuthenticTeamStats } from '@/lib/teamStats';
import { WC_POPULAR_SUGGESTIONS } from '@/lib/newsGenerator';
import { 
  buildUELKnockout, buildCLPool, drawKnockoutGroups, 
  syncKnockoutGroupsAfterTeamEdit, getDefaultComps, getShuffleData 
} from '@/lib/knockoutEngine';
import { generateLeagueSchedule } from '@/lib/leagueEngine';
import { useBackHandler } from '@/lib/backNavigation';
import {
  bankEntryToLeagueTeam,
  collectLeagueTeamNameKeys,
  getCompLeagueCode,
  isBankClubEligibleForLeague,
  teamToBankEntry,
  type ClubBankState
} from '@/lib/clubBank';
import { normalizeTeamCodeKey } from '@/lib/teamCodes';
import { normalizeSearchText } from '@/lib/textSearch';
import {
  dismissMobileKeyboard,
  isKeyboardCancelEvent,
  isKeyboardCommitEvent
} from '@/lib/mobileKeyboard';

export const ConfigPanel = ({ initialComp, compId, allComps, onSave, onCancel, onTotalReset, embedded = false, careerActive = false, clubBank, onSaveClubBank }: any) => {
  const [draft, setDraft] = useState(() =>
    initialComp
      ? JSON.parse(JSON.stringify(initialComp))
      : { name: '', type: 'league', teams: [], teams2: [], teams3: [], history: [] }
  );
  const [editDiv, setEditDiv] = useState<1 | 2 | 3>(1);
  const [drawModal, setDrawModal] = useState(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [validationWarningModal, setValidationWarningModal] = useState<{
    type: 'excess' | 'deficit';
    count: number;
    diff: number;
  } | null>(null);

  useBackHandler(!!drawModal, () => setDrawModal(null));
  useBackHandler(showResetConfirm, () => setShowResetConfirm(false));
  useBackHandler(!!validationWarningModal, () => setValidationWarningModal(null));

  // Estados para competiciones de copa (Champions, Europa League y Copa del Mundo)
  const isCustomTournament = compId === 'CUSTOM' || draft.id === 'CUSTOM' || Boolean(draft.isCustomTournament);
  const isWC = !isCustomTournament && (compId === 'C2' || draft.id === 'C2' || !!draft.isWorldCup || (draft.name || '').includes('Mundial') || (draft.name || '').includes('Copa del Mundo'));
  const isCL = !isCustomTournament && (compId === 'C1' || draft.id === 'C1' || (draft.name || '').includes('Champions')) && compId !== 'C3' && draft.id !== 'C3' && compId !== 'C4' && draft.id !== 'C4' && !(draft.name || '').includes('Europa') && !(draft.name || '').includes('Conference');
  const isUEL = !isCustomTournament && (compId === 'C3' || draft.id === 'C3' || (draft.name || '').includes('Europa')) && compId !== 'C4' && draft.id !== 'C4' && !(draft.name || '').includes('Conference');
  const isUECL = !isCustomTournament && (compId === 'C4' || draft.id === 'C4' || (draft.name || '').includes('Conference'));
  const cupEditLocked = Boolean(careerActive && (isCL || isUEL || isUECL || isWC));
  const [newCountryName, setNewCountryName] = useState('');
  const [newCountryAtt, setNewCountryAtt] = useState(3);
  const [newCountryOpp, setNewCountryOpp] = useState(3);
  const [newCountryDef, setNewCountryDef] = useState(3);
  const [newCountryColor1, setNewCountryColor1] = useState('#0033a0');
  const [newCountryColor2, setNewCountryColor2] = useState('#ffffff');
  const [newCountryRegion, setNewCountryRegion] = useState('EU');
  const [replaceTargetTeamId, setReplaceTargetTeamId] = useState<number | ''>('');
  const [annexToast, setAnnexToast] = useState<string | null>(null);
  const [pendingBank, setPendingBank] = useState<ClubBankState | null>(() =>
    clubBank ? JSON.parse(JSON.stringify(clubBank)) : null
  );
  const [selectedBankClubId, setSelectedBankClubId] = useState<string>('');
  const [swapOutTeamId, setSwapOutTeamId] = useState<number | ''>('');

  const leagueCode = getCompLeagueCode(compId || draft?.id || '');
  const hasStarted = initialComp?.type === 'league'
    ? ((initialComp?.matchday || 0) > 0 || (initialComp?.matchday2 || 0) > 0 || (initialComp?.matchday3 || 0) > 0 || (initialComp?.history?.length || 0) > 0)
    : ((initialComp?.matchday || 0) > 0 || (initialComp?.history?.length || 0) > 0);
  const structuralDrawLocked = hasStarted || cupEditLocked;

  const handleSaveAttempt = () => {
    if (isWC || isCL) {
      const count = (draft.teams || []).length;
      if (count > 32) {
        setValidationWarningModal({
          type: 'excess',
          count,
          diff: count - 32
        });
        return;
      }
      if (count < 32) {
        setValidationWarningModal({
          type: 'deficit',
          count,
          diff: 32 - count
        });
        return;
      }
    } else if (isUEL) {
      const count = (draft.teams || []).length;
      if (count > 24) {
        setValidationWarningModal({
          type: 'excess',
          count,
          diff: count - 24
        });
        return;
      }
      if (count < 24) {
        setValidationWarningModal({
          type: 'deficit',
          count,
          diff: 24 - count
        });
        return;
      }
    }
    if (pendingBank && onSaveClubBank) {
      onSaveClubBank(pendingBank);
    }
    onSave(draft);
  };

  const currentTeams = editDiv === 3 ? (draft.teams3 || []) : editDiv === 2 ? (draft.teams2 || []) : (draft.teams || []);
  const updateTeamAttr = (id, field, val) => {
    if (editDiv === 3) {
      setDraft(prev => ({ ...prev, teams3: (prev.teams3 || []).map(t => t.id === id ? { ...t, [field]: val } : t) }));
    } else if (editDiv === 2) {
      setDraft(prev => ({ ...prev, teams2: (prev.teams2 || []).map(t => t.id === id ? { ...t, [field]: val } : t) }));
    } else {
      setDraft(prev => ({ ...prev, teams: (prev.teams || []).map(t => t.id === id ? { ...t, [field]: val } : t) }));
    }
  };

  const handleCountryNameInput = (nameVal) => {
    setNewCountryName(nameVal);
    const normInput = normalizeSearchText(nameVal);
    if (normInput) {
      const matchTeam = ALL_WORLD_CUP_TEAMS.find(t => normalizeSearchText(t.name) === normInput);
      if (matchTeam) {
        setNewCountryAtt(matchTeam.att);
        setNewCountryOpp(matchTeam.opp);
        setNewCountryDef(matchTeam.def);
        setNewCountryColor1(matchTeam.color1);
        setNewCountryColor2(matchTeam.color2);
        setNewCountryRegion(matchTeam.region);
      } else {
        const inferred = inferCountryRegion(nameVal);
        if (inferred) setNewCountryRegion(inferred);
      }
    }
  };

  const handleSelectQuickCountry = (sug) => {
    const normSug = normalizeSearchText(sug.name);
    const catalogEntry = ALL_WORLD_CUP_TEAMS.find(t => normalizeSearchText(t.name) === normSug);
    setNewCountryName(sug.name);
    if (catalogEntry) {
      setNewCountryAtt(catalogEntry.att);
      setNewCountryOpp(catalogEntry.opp);
      setNewCountryDef(catalogEntry.def);
      setNewCountryColor1(catalogEntry.color1);
      setNewCountryColor2(catalogEntry.color2);
      setNewCountryRegion(catalogEntry.region);
    } else {
      setNewCountryRegion(sug.region);
    }
    setAnnexToast(`Seleccionado: ${sug.name}. Pulsa "Anexar Selección" para añadirlo.`);
    setTimeout(() => setAnnexToast(null), 3000);
  };

  const handleAnnexCountry = (e?: any) => {
    e?.preventDefault();
    if (structuralDrawLocked) return;
    const cleanName = (newCountryName || '').trim();
    if (!cleanName) return;

    const existingList = draft.teams || [];
    const normClean = normalizeSearchText(cleanName);
    const alreadyExists = existingList.some(t => normalizeSearchText(t.name) === normClean);
    if (alreadyExists) {
      setAnnexToast(`⚠️ '${cleanName}' ya está en la lista de selecciones.`);
      setTimeout(() => setAnnexToast(null), 3000);
      return;
    }

    const teamStats = {
      name: cleanName,
      att: newCountryAtt,
      opp: newCountryOpp,
      def: newCountryDef
    };
    const teamCode = getTeamCode(cleanName);
    const teamTier = computeCareerTierFromStats(teamStats);
    const teamWcPot = resolveWcPot(teamStats);

    if (existingList.length >= 32) {
      const preferredId = Number(replaceTargetTeamId);
      let targetTeam = existingList.find((t: any) => t.id === preferredId);
      if (!targetTeam) {
        const sortedWeakest = [...existingList].sort((a: any, b: any) => {
          const aScore = (a.att || 1) + (a.opp || 1) + (a.def || 1) + (a.id === draft.userTeamId ? 100 : 0);
          const bScore = (b.att || 1) + (b.opp || 1) + (b.def || 1) + (b.id === draft.userTeamId ? 100 : 0);
          return aScore - bScore;
        });
        targetTeam = sortedWeakest[0];
      }

      const replacementTeam = {
        id: targetTeam.id,
        name: cleanName,
        code: teamCode,
        att: newCountryAtt,
        opp: newCountryOpp,
        def: newCountryDef,
        color1: newCountryColor1,
        color2: newCountryColor2,
        isFlag: true,
        region: newCountryRegion,
        wcPot: teamWcPot,
        tier: teamTier,
        p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0
      };

      const nextTeams = existingList.map((t: any) => (t.id === targetTeam.id ? replacementTeam : t));
      const synced = syncKnockoutGroupsAfterTeamEdit({
        prevDraft: draft,
        nextTeams,
        isWC,
        forceRedraw: nextTeams.length === 32
      });

      setDraft((prev: any) => ({
        ...prev,
        teams: synced.teams,
        groups: synced.groups,
        userTeamId: synced.userTeamId,
        careerTeamId: synced.careerTeamId,
        careerTeamName: synced.careerTeamName
      }));
      setNewCountryName('');
      setReplaceTargetTeamId('');
      if (synced.drawWarning) {
        setAnnexToast(`⚠️ ${cleanName} entró por ${targetTeam.name}. ${synced.drawWarning}`);
        setTimeout(() => setAnnexToast(null), 6000);
      } else {
        setAnnexToast(`¡${cleanName} entró por ${targetTeam.name} (32/32)! Grupos A-H actualizados.`);
        setTimeout(() => setAnnexToast(null), 4200);
      }
      return;
    }

    const nextId = existingList.reduce((max, t) => Math.max(max, t.id || 0), 0) + 1;
    const newTeam = {
      id: nextId,
      name: cleanName,
      code: teamCode,
      att: newCountryAtt,
      opp: newCountryOpp,
      def: newCountryDef,
      color1: newCountryColor1,
      color2: newCountryColor2,
      isFlag: true,
      region: newCountryRegion,
      wcPot: teamWcPot,
      tier: teamTier,
      p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0
    };

    const nextTeams = [...existingList, newTeam];
    const newCount = nextTeams.length;
    const synced = syncKnockoutGroupsAfterTeamEdit({
      prevDraft: draft,
      nextTeams,
      isWC,
      forceRedraw: newCount === 32
    });

    setDraft(prev => ({
      ...prev,
      teams: synced.teams,
      groups: synced.groups,
      userTeamId: synced.userTeamId,
      careerTeamId: synced.careerTeamId,
      careerTeamName: synced.careerTeamName
    }));

    setNewCountryName('');
    if (newCount === 32 && synced.drawWarning) {
      setAnnexToast(`⚠️ ${cleanName} anexado (32/32). ${synced.drawWarning}`);
      setTimeout(() => setAnnexToast(null), 6000);
    } else if (newCount === 32) {
      setAnnexToast(`¡${cleanName} anexado! ¡Tienes las 32 selecciones completas y sorteadas!`);
      setTimeout(() => setAnnexToast(null), 4000);
    } else {
      setAnnexToast(`¡Selección de ${cleanName} anexada! (${newCount}/32 selecciones)`);
      setTimeout(() => setAnnexToast(null), 4000);
    }
  };

  const handleRemoveTeam = (teamId) => {
    if (structuralDrawLocked) return;
    const nextTeams = (draft.teams || []).filter((t: any) => t.id !== teamId);
    const synced = syncKnockoutGroupsAfterTeamEdit({
      prevDraft: draft,
      nextTeams,
      isWC
    });
    setDraft(prev => ({
      ...prev,
      teams: synced.teams,
      groups: synced.groups,
      userTeamId: synced.userTeamId,
      careerTeamId: synced.careerTeamId,
      careerTeamName: synced.careerTeamName
    }));
    if (nextTeams.length === 32 && synced.drawWarning) {
      setAnnexToast(`⚠️ ${synced.drawWarning}`);
      setTimeout(() => setAnnexToast(null), 6000);
    }
  };

  const handleGenerateAndDrawWC = () => {
    if (structuralDrawLocked) return;
    const fresh = buildDynamicWCPool({ randomize: true, customTeams: [] });
    const pool = fresh.slice(0, 32).map((t, i) => ({ ...t, id: i + 1, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }));
    pool.sort((a, b) => (b.att + b.opp + b.def) - (a.att + a.opp + a.def));
    const pots = [
      pool.slice(0, 8), pool.slice(8, 16),
      pool.slice(16, 24), pool.slice(24, 32)
    ];
    const drawData = drawKnockoutGroups(pool, true, true);
    setDraft(prev => {
      const prevUserName = prev?.userTeamId != null
        ? (prev?.teams || []).find((t: any) => t?.id === prev.userTeamId)?.name
        : null;
      const remappedUser = prevUserName && Array.isArray(drawData.teams)
        ? drawData.teams.find((t: any) => String(t?.name || '').toLowerCase() === String(prevUserName).toLowerCase())
        : null;
      const careerName = prev?.careerTeamName || (prev?.careerTeamId != null ? (prev?.teams || []).find((t: any) => t?.id === prev.careerTeamId)?.name : null);
      const remappedCareer = careerName && Array.isArray(drawData.teams)
        ? drawData.teams.find((t: any) => String(t?.name || '').toLowerCase() === String(careerName).toLowerCase())
        : null;
      return {
        ...prev,
        teams: drawData.teams,
        groups: drawData.groups,
        userTeamId: remappedUser ? remappedUser.id : (drawData.teams?.[0]?.id || 1),
        careerTeamId: remappedCareer ? remappedCareer.id : prev?.careerTeamId,
        careerTeamName: remappedCareer ? remappedCareer.name : prev?.careerTeamName,
        phase: 'groups',
        matchday: 0,
        history: [],
        bracket: null,
        showWinner: false
      };
    });
    setDrawModal({ step: 'groups', pots, groups: drawData.groups, drawData });
    if (drawData.drawWarning) {
      setAnnexToast(`⚠️ ${drawData.drawWarning}`);
      setTimeout(() => setAnnexToast(null), 6000);
    } else {
      setAnnexToast('¡32 selecciones oficiales generadas y sorteadas en 8 grupos A-H!');
      setTimeout(() => setAnnexToast(null), 3500);
    }
  };

  const handleDrawUI = () => {
    if (structuralDrawLocked) return;
    const isWCTournament = isWC;
    let pool = [];

    if (isWCTournament) {
      const customTeams = draft.teams && draft.teams.length > 0 ? [...draft.teams] : [];
      pool = buildDynamicWCPool({ randomize: false, customTeams });
    } else {
      const customTeams = draft.teams && draft.teams.length > 0 ? [...draft.teams] : [];
      const compsState = allComps || getDefaultComps();
      pool = customTeams.length >= 32 ? customTeams : buildCLPool(compsState);
    }

    const initializedPool = pool.slice(0, 32).map((t, i) => ({ ...t, id: i + 1, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }));

    initializedPool.sort((a, b) => (b.att + b.opp + b.def) - (a.att + a.opp + a.def));
    const pots = [
      initializedPool.slice(0, 8), initializedPool.slice(8, 16),
      initializedPool.slice(16, 24), initializedPool.slice(24, 32)
    ];
    const drawData = drawKnockoutGroups(initializedPool, isWCTournament, true);
    setDrawModal({ step: 'pots', pots, groups: drawData.groups, drawData });
  };

  const detectedCode = isWC ? getCountryCode(newCountryName) : null;
  const regionLabels = {
    EU: 'UEFA (Europa)',
    SA: 'CONMEBOL (Sudamérica)',
    NA: 'CONCACAF (Norte/Centro)',
    AF: 'CAF (África)',
    AS: 'AFC (Asia/M.Oriente)',
    OC: 'OFC (Oceanía)'
  };

  return (
    <div className={embedded ? 'flex flex-col gap-3 relative' : 'flex-grow px-3 sm:px-5 pb-24 relative'}>
      {drawModal && (
          <div className='fixed inset-0 z-[100] bg-[#030c06]/60 flex items-center justify-center p-2.5 sm:p-4'>
              <div className='max-w-4xl w-full max-h-[95dvh] bg-[#06180d]/82 sim-modal-shell sim-view-enter border border-emerald-400/30 rounded-md flex flex-col overflow-hidden p-3 sm:p-4'>
                <h2 className='text-base sm:text-xl font-black uppercase italic text-yellow-400 text-center mb-2 shrink-0'>
                    {drawModal.step === 'pots' ? 'Bombos Generados' : 'Sorteo de Grupos (A - H)'}
                </h2>
                {drawModal.step === 'pots' ? (
                    <div className='flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden'>
                         <p className='text-[10px] text-center text-slate-300 font-bold uppercase shrink-0'>Equipos ordenados por ranking de fuerza en 4 bombos.</p>
                         <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar space-y-2 pr-1'>
                           {drawModal.pots.map((pot, i) => (
                               <div key={i} className='bg-slate-900/60 p-2.5 rounded-sm border border-white/10'>
                                   <h3 className='text-xs font-black uppercase text-blue-400 mb-1.5 flex items-center gap-1.5'><ShieldIcon size={13}/> Bombo {i+1}</h3>
                                   <div className='grid grid-cols-2 sm:grid-cols-4 gap-1.5'>
                                       {pot.map(t => (
                                           <div key={t.id} className='flex items-center gap-1.5 text-[10px] bg-black/35 p-1.5 rounded-xs border border-white/5'>
                                              <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' isFlag={t.isFlag} />
                                              <span className='font-bold uppercase leading-tight break-words'>{t.name}</span>
                                           </div>
                                       ))}
                                   </div>
                               </div>
                           ))}
                         </div>
                         <div className='shrink-0 pt-2 border-t border-white/10'>
                           <button type='button' onClick={() => setDrawModal({...drawModal, step: 'groups'})} className='w-full cn-primary-cta py-2.5 px-4 rounded-sm font-black uppercase italic text-xs sm:text-sm active:scale-95 shadow-lg transition-all cursor-pointer'>Asignar a Grupos (A-H)</button>
                         </div>
                    </div>
                ) : (
                    <div className='flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden'>
                         {drawModal.drawData?.drawWarning ? (
                           <div className='bg-amber-500/15 border border-amber-400/50 rounded-sm p-2 text-[10px] text-amber-200 font-bold flex items-start gap-2 shrink-0'>
                             <AlertTriangle size={14} className='text-amber-400 shrink-0 mt-0.5' />
                             <span>{drawModal.drawData.drawWarning}</span>
                           </div>
                         ) : (
                           <p className='text-[10px] text-center text-slate-300 font-bold uppercase shrink-0'>
                             {isWC ? '8 Grupos formados respetando reglas continentales oficiales.' : '8 Grupos formados sin coincidencia de equipos del mismo país.'}
                           </p>
                         )}
                         <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pr-1'>
                             {drawModal.groups.map((g, i) => (
                                 <div key={i} className='bg-slate-900/60 p-2.5 rounded-sm border border-white/10'>
                                     <h3 className='text-[10.5px] font-black uppercase text-emerald-400 mb-1.5 flex justify-between'>
                                        <span>{g.name}</span>
                                     </h3>
                                     <div className='space-y-1'>
                                         {g.teamIds.map(id => {
                                             const t = drawModal.drawData.teams.find(x => x.id === id);
                                             return (
                                                 <div key={id} className='flex items-center justify-between text-[10px] bg-black/35 p-1.5 rounded-xs border border-white/5'>
                                                     <div className='flex items-center gap-1.5 min-w-0'>
                                                         <Shield color1={t?.color1} color2={t?.color2} initial={t?.name} size='xs' isFlag={t?.isFlag} />
                                                         <span className='font-bold uppercase leading-tight break-words'>{t?.name}</span>
                                                     </div>
                                                 </div>
                                             );
                                         })}
                                     </div>
                                 </div>
                             ))}
                         </div>
                         <div className='shrink-0 pt-2 border-t border-white/10 flex gap-2'>
                            <button type='button' onClick={() => setDrawModal(null)} className='flex-1 bg-slate-900 border border-white/10 py-2.5 rounded-sm font-black uppercase italic text-slate-300 text-xs active:scale-95 transition-all cursor-pointer'>Cerrar</button>
                            <button
                              type='button'
                              onClick={() => {
                                const { drawWarning: _w, regionalSeparationRespected: _r, confederationImpossible: _i, confederationConflicts: _c, ...cleanDraw } = drawModal.drawData || {};
                                setDraft(prev => {
                                  const careerName = prev?.careerTeamName || (prev?.careerTeamId != null ? (prev?.teams || []).find((t: any) => t?.id === prev.careerTeamId)?.name : null);
                                  const remappedCareer = careerName && Array.isArray(cleanDraw.teams)
                                    ? cleanDraw.teams.find((t: any) => String(t?.name || '').toLowerCase() === String(careerName).toLowerCase())
                                    : null;
                                  return {
                                    ...prev,
                                    ...cleanDraw,
                                    careerTeamId: remappedCareer ? remappedCareer.id : prev?.careerTeamId,
                                    careerTeamName: remappedCareer ? remappedCareer.name : prev?.careerTeamName
                                  };
                                });
                                setDrawModal(null);
                              }}
                              className='flex-[2] cn-primary-cta py-2.5 px-3 rounded-sm font-black uppercase italic text-xs sm:text-sm active:scale-95 shadow-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer'
                            >
                              <Check size={15} className='text-emerald-300' /> Confirmar y Guardar
                            </button>
                         </div>
                    </div>
                )}
              </div>
          </div>
      )}

      {/* HEADER DE AJUSTES CON ACCESO DIRECTO A GUARDAR */}
      {!embedded && (
        <div className='flex items-center justify-between gap-2 mb-3 bg-[#06180d]/54 p-2.5 shortland:p-2 rounded-md border border-emerald-400/25'>
          <div className='flex items-center gap-2 min-w-0'>
            <button data-sfx='back' onClick={onCancel} className='p-1.5 bg-[#041109]/90 hover:bg-slate-800 rounded-sm active:scale-95 transition-all border border-emerald-400/25 shrink-0 text-slate-300 hover:text-white cursor-pointer'><ChevronLeft size={16} /></button>
            <div className='min-w-0'>
              <div className='flex flex-wrap items-center gap-1.5'>
                <h2 className='text-xs sm:text-sm font-black italic uppercase drop-shadow-md text-white leading-tight break-words'>
                  {isWC ? 'Copa del Mundo' : isCL ? 'Champions League' : 'Ajustes'}
                </h2>
                {(isWC || isCL) && <span className='text-[8px] bg-amber-500/20 text-amber-300 font-black px-1.5 py-0.5 rounded-xs border border-amber-500/35 uppercase shrink-0'>Config</span>}
              </div>
              <p className='text-[8px] font-bold text-slate-400 uppercase tracking-wider leading-tight break-words'>
                {isWC ? 'Selecciones y sorteo' : isCL ? 'Clubes y sorteo' : 'Equipos y atributos'}
              </p>
            </div>
          </div>
          <button
            onClick={handleSaveAttempt}
            className='cn-primary-cta px-3 py-1.5 rounded-sm font-black text-[9.5px] uppercase italic tracking-wider flex items-center gap-1.5 shadow-lg active:scale-95 transition-all shrink-0 cursor-pointer'
          >
            <Save size={13} className='text-emerald-300' /> Guardar
          </button>
        </div>
      )}

      {annexToast && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className={`mb-3 p-2.5 rounded-md text-[10px] font-black uppercase text-center shadow-lg flex items-center justify-center gap-2 border ${
            annexToast.startsWith('⚠️')
              ? 'bg-amber-500/20 border-amber-500/45 text-amber-200'
              : 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
          }`}
        >
          {annexToast.startsWith('⚠️')
            ? <AlertTriangle size={13} className='text-amber-400 shrink-0' />
            : <Sparkles size={13} className='text-emerald-400 shrink-0' />}
          <span>{annexToast}</span>
        </motion.div>
      )}

      {/* SECCIÓN ESPECIAL: GESTIÓN DE CHAMPIONS LEAGUE (SOLO SORTEO POR BOMBOS) */}
      {isCL && (
        <div className='space-y-2.5 mb-3.5'>
          <div className='bg-[#06180d]/54 rounded-md p-2.5 sm:p-3 shortland:p-2 border border-blue-500/35 shadow-xl space-y-2.5'>
            <div className='flex items-center justify-between gap-2'>
              <div className='flex items-center gap-2 min-w-0'>
                <div className='w-8 h-8 rounded-sm bg-blue-500/20 flex items-center justify-center border border-blue-500/40 text-blue-300 shrink-0'>
                  <Trophy size={16} className='text-amber-300' />
                </div>
                <div className='min-w-0'>
                  <h3 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>UEFA Champions League</h3>
                  <p className='text-[8.5px] text-blue-200 font-bold uppercase tracking-wider leading-tight break-words'>32 Clubes · 8 Grupos (A-H)</p>
                </div>
              </div>
              <div className='px-2 py-0.5 rounded-xs text-[9.5px] font-black uppercase border bg-blue-950/60 text-blue-300 border-blue-500/40 shrink-0 tabular-nums'>
                {(draft.teams || []).length} / 32
              </div>
            </div>

            {/* ÚNICA OPCIÓN DE SORTEO SOLICITADA */}
            <button
              onClick={() => handleDrawUI()}
              disabled={structuralDrawLocked}
              className={`w-full py-2 shortland:py-1.5 px-3 rounded-sm text-[10px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-lg active:scale-95 ${
                structuralDrawLocked
                  ? 'opacity-40 cursor-not-allowed bg-blue-950/20 border border-blue-500/10 text-blue-400/50'
                  : 'bg-[#0a1f36]/90 hover:bg-[#102d4d] text-blue-100 border border-blue-400/45 cursor-pointer'
              }`}
            >
              <ShieldIcon size={14} className='text-yellow-300' /> Sorteo por Bombos
            </button>

            {structuralDrawLocked && (
              <p className='text-[8px] text-center text-amber-300 font-bold uppercase italic'>
                {cupEditLocked
                  ? 'Modo Carrera activo: la estructura de Champions está bloqueada durante la carrera.'
                  : 'Torneo en curso: concluye o reinicia para sortear.'}
              </p>
            )}
          </div>
        </div>
      )}

      {/* SECCIÓN ESPECIAL: GESTIÓN DE UEFA EUROPA LEAGUE (ELIMINATORIA PURA DESDE DIECISEISAVOS) */}
      {isUEL && (
        <div className='space-y-2.5 mb-3.5'>
          <div className='bg-[#06180d]/54 rounded-md p-2.5 sm:p-3 shortland:p-2 border border-amber-500/35 shadow-xl space-y-2'>
            <div className='flex items-center justify-between gap-2'>
              <div className='flex items-center gap-2 min-w-0'>
                <div className='w-8 h-8 rounded-sm bg-amber-500/20 flex items-center justify-center border border-amber-500/40 text-amber-300 shrink-0'>
                  <CompetitionLogo compId='C3' size={18} showBackground={false} />
                </div>
                <div className='min-w-0'>
                  <h3 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>UEFA Europa League</h3>
                  <p className='text-[8.5px] text-amber-200 font-bold uppercase tracking-wider leading-tight break-words'>24 Clubes · Ida y Vuelta</p>
                </div>
              </div>
              <div className='px-2 py-0.5 rounded-xs text-[9.5px] font-black uppercase border bg-amber-950/60 text-amber-300 border-amber-500/40 shrink-0 tabular-nums'>
                {(draft.teams || []).length} / 24
              </div>
            </div>

            <div className='bg-[#041109]/85 p-2 rounded-sm border border-white/10 space-y-1 text-[9px] font-bold text-slate-300'>
              <p className='text-amber-300 font-black uppercase flex items-center gap-1'><Layers size={11} /> Estructura de la Competición:</p>
              <p>• <strong className='text-white'>16 Clubes de Liga (5º y 6º de las 8 Ligas):</strong> Dieciseisavos (Ida y Vuelta).</p>
              <p>• <strong className='text-white'>8 Repescados de Champions League (3º de Grupo):</strong> Entran en Octavos.</p>
            </div>

            <button
              onClick={() => {
                if (structuralDrawLocked) return;
                const shuffled = getShuffleData('C3', allComps || getDefaultComps());
                setDraft(prev => ({
                  ...prev,
                  ...shuffled
                }));
                setAnnexToast('¡Cruces de Dieciseisavos reordenados con éxito!');
                setTimeout(() => setAnnexToast(null), 3000);
              }}
              disabled={structuralDrawLocked}
              className={`w-full py-2 shortland:py-1.5 px-3 rounded-sm text-[10px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-lg active:scale-95 ${
                structuralDrawLocked
                  ? 'opacity-40 cursor-not-allowed bg-amber-950/20 border border-amber-500/10 text-amber-400/50'
                  : 'bg-[#221808]/90 hover:bg-[#33240c] text-amber-200 border border-amber-400/45 cursor-pointer'
              }`}
            >
              <Dices size={14} className='text-amber-300' /> Reordenar Cruces de Dieciseisavos
            </button>

            {structuralDrawLocked && (
              <p className='text-[8px] text-center text-amber-300 font-bold uppercase italic'>
                {cupEditLocked
                  ? 'Modo Carrera activo: los cruces de Europa League están bloqueados.'
                  : 'Torneo en curso: concluye o reinicia para reordenar.'}
              </p>
            )}
          </div>
        </div>
      )}

      {/* SECCIÓN ESPECIAL Y PRINCIPAL: GESTIÓN DE COPA DEL MUNDO (SOLO SORTEO POR BOMBOS) */}
      {isWC && (
        <div className='grid grid-cols-1 land:grid-cols-12 gap-2.5 mb-3.5 items-start'>
          {/* PANEL 1: ESTADO DEL MUNDIAL Y SORTEO POR BOMBOS */}
          <div className='land:col-span-5 bg-[#06180d]/54 rounded-md p-2.5 sm:p-3 shortland:p-2 border border-indigo-500/35 shadow-xl space-y-2.5'>
            <div className='flex items-center justify-between gap-2'>
              <div className='flex items-center gap-2 min-w-0'>
                <div className='w-8 h-8 rounded-sm bg-indigo-500/20 flex items-center justify-center border border-indigo-500/40 text-indigo-300 shrink-0'>
                  <Globe size={16} className='text-indigo-300' />
                </div>
                <div className='min-w-0'>
                  <h3 className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>Copa del Mundo</h3>
                  <p className='text-[8.5px] text-indigo-200 font-bold uppercase tracking-wider leading-tight break-words'>32 Selecciones · 8 Grupos</p>
                </div>
              </div>
              <div className={`px-2 py-0.5 rounded-xs text-[9.5px] font-black uppercase border shrink-0 tabular-nums ${
                (draft.teams || []).length === 32
                  ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                  : 'bg-amber-950/60 text-amber-300 border-amber-500/40'
              }`}>
                {(draft.teams || []).length} / 32
              </div>
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5'>
              <button
                onClick={() => handleDrawUI()}
                disabled={structuralDrawLocked}
                className={`w-full py-2 shortland:py-1.5 px-3 rounded-sm text-[10px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-lg active:scale-95 ${
                  structuralDrawLocked
                    ? 'opacity-40 cursor-not-allowed bg-indigo-950/20 border border-indigo-500/10 text-indigo-400/50'
                    : 'bg-[#0a1f36]/90 hover:bg-[#102d4d] text-blue-100 border border-blue-400/45 cursor-pointer'
                }`}
              >
                <ShieldIcon size={14} className='text-yellow-300' /> Sorteo por Bombos
              </button>
              <button
                type='button'
                onClick={() => handleGenerateAndDrawWC()}
                disabled={structuralDrawLocked}
                className={`w-full py-2 shortland:py-1.5 px-3 rounded-sm text-[10px] font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-lg active:scale-95 ${
                  structuralDrawLocked
                    ? 'opacity-40 cursor-not-allowed bg-emerald-950/20 border border-emerald-500/10 text-emerald-400/50'
                    : 'cn-primary-cta cursor-pointer'
                }`}
              >
                <Shuffle size={13} className='text-emerald-300' /> Generar Nuevo Sorteo
              </button>
            </div>

            {structuralDrawLocked && (
              <p className='text-[8px] text-center text-amber-300 font-bold uppercase italic'>
                {cupEditLocked
                  ? 'Modo Carrera activo: las selecciones y grupos del Mundial están bloqueados.'
                  : 'Torneo en curso: concluye o reinicia para sortear.'}
              </p>
            )}
          </div>

          {/* PANEL 2: ANEXAR / PERSONALIZAR PAÍSES DE FORMA INTUITIVA */}
          <div className={`land:col-span-7 bg-[#06180d]/54 rounded-md p-2.5 sm:p-3 shortland:p-2 border border-emerald-400/25 shadow-xl space-y-2 ${cupEditLocked ? 'opacity-55 pointer-events-none select-none' : ''}`}>
            <div className='flex items-center gap-2'>
              <div className='w-7 h-7 rounded-sm bg-blue-500/20 flex items-center justify-center border border-blue-500/35 text-blue-300 shrink-0'>
                <Plus size={14} />
              </div>
              <div className='min-w-0'>
                <h4 className='text-xs font-black uppercase italic text-white'>Anexar Selección</h4>
                <p className='text-[8px] text-slate-400 font-bold uppercase tracking-wider leading-tight break-words'>
                  {cupEditLocked ? 'Bloqueado durante el Modo Carrera' : 'Sugerencia o país manual'}
                </p>
              </div>
            </div>

            {/* SUGERENCIAS RÁPIDAS EN CHIPS SCROLLEABLES */}
            <div>
              <label className='text-[8px] font-black uppercase text-slate-400 block mb-1'>
                Sugerencias Rápidas (1 toque):
              </label>
              <div className='flex gap-1 overflow-x-auto pb-1 custom-scrollbar no-scrollbar -mx-0.5 px-0.5'>
                {WC_POPULAR_SUGGESTIONS.map(sug => (
                  <button
                    key={sug.name}
                    type='button'
                    disabled={structuralDrawLocked}
                    onClick={() => handleSelectQuickCountry(sug)}
                    className='shrink-0 bg-slate-800/85 hover:bg-slate-700/85 active:scale-95 transition-all text-slate-200 border border-white/10 rounded-xs px-2 py-1 text-[8.5px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
                  >
                    <span>{sug.flag}</span>
                    <span>{sug.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* FORMULARIO DE PAÍS CON PREVIEW */}
            <div className='space-y-2 bg-[#041109]/85 p-2.5 shortland:p-2 rounded-sm border border-white/10'>
              <div className='flex items-center gap-2.5'>
                <Shield color1={newCountryColor1} color2={newCountryColor2} initial={newCountryName || 'País'} size='sm' isFlag={true} />
                <div className='flex-grow space-y-1'>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (newCountryName.trim()) handleAnnexCountry();
                      dismissMobileKeyboard();
                    }}
                  >
                    <input
                      type='text'
                      enterKeyHint='done'
                      autoComplete='off'
                      value={newCountryName}
                      onChange={(e) => handleCountryNameInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (isKeyboardCommitEvent(e)) {
                          e.preventDefault();
                          if (newCountryName.trim()) handleAnnexCountry();
                          dismissMobileKeyboard(e.currentTarget);
                        } else if (isKeyboardCancelEvent(e)) {
                          e.preventDefault();
                          dismissMobileKeyboard(e.currentTarget);
                        }
                      }}
                      placeholder='Escribe un país (Ej: Japón, Colombia...)'
                      className='bg-black/60 w-full rounded-sm px-2.5 py-1.5 text-[11px] font-black italic uppercase border border-white/15 focus:border-indigo-400 focus:bg-slate-900 outline-none text-white transition-all placeholder:text-slate-500'
                    />
                  </form>
                  <div className='flex items-center gap-1.5 flex-wrap'>
                    {detectedCode ? (
                      <span className='text-[8px] font-black uppercase text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded-xs border border-emerald-500/30 flex items-center gap-1'>
                        <Check size={9} /> Bandera oficial: {detectedCode.toUpperCase()}
                      </span>
                    ) : newCountryName.trim() ? (
                      <span className='text-[8px] font-black uppercase text-amber-400 bg-amber-950/60 px-1.5 py-0.5 rounded-xs border border-amber-500/30 flex items-center gap-1'>
                        <Flag size={9} /> Escudo bicolor configurable
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* SELECTOR DE CONFEDERACIÓN */}
              <div>
                <label className='text-[8px] font-black uppercase text-slate-400 block mb-1'>Confederación:</label>
                <div className='grid grid-cols-3 sm:grid-cols-6 gap-1'>
                  {Object.entries(regionLabels).map(([code, label]) => (
                    <button
                      key={code}
                      type='button'
                      onClick={() => setNewCountryRegion(code)}
                      className={`py-1 px-1 rounded-xs text-[8px] font-black uppercase italic transition-all border text-center leading-tight break-words cursor-pointer ${
                        newCountryRegion === code
                          ? 'bg-indigo-600 text-white border-indigo-400 shadow-sm'
                          : 'bg-slate-900/60 text-slate-400 border-white/10 hover:text-white'
                      }`}
                      title={label}
                    >
                      {code === 'EU' ? 'UEFA' : code === 'SA' ? 'CONMEBOL' : code === 'NA' ? 'CONCACAF' : code === 'AF' ? 'CAF' : code === 'AS' ? 'AFC' : 'OFC'}
                    </button>
                  ))}
                </div>
              </div>

              {/* STEPPERS DE ATRIBUTOS */}
              <div className='grid grid-cols-3 gap-1.5 pt-0.5'>
                <AttrStepper label="Atk (1-5)" val={newCountryAtt} min={1} max={5} onUpdate={(v) => setNewCountryAtt(v)} />
                <AttrStepper label="Opp (1-5)" val={newCountryOpp} min={1} max={5} onUpdate={(v) => setNewCountryOpp(v)} />
                <AttrStepper label="Def (1-4)" val={newCountryDef} min={1} max={4} onUpdate={(v) => setNewCountryDef(v)} />
              </div>

              {/* COLORES */}
              <div className='flex items-center justify-between pt-1 border-t border-white/10'>
                <span className='text-[8px] font-black uppercase text-slate-400'>Colores de Escudo/Camiseta:</span>
                <div className='flex gap-1.5 bg-black/40 p-1 rounded-xs border border-white/10'>
                  <GameColorSwatch
                    value={newCountryColor1}
                    onChange={(hex) => setNewCountryColor1(hex)}
                    ariaLabel='Color Principal'
                    title='Color Principal'
                    size='md'
                    previewName={newCountryName || 'Selección'}
                    previewIsFlag={true}
                    partnerColor={newCountryColor2}
                    roleInPair='primary'
                  />
                  <GameColorSwatch
                    value={newCountryColor2}
                    onChange={(hex) => setNewCountryColor2(hex)}
                    ariaLabel='Color Secundario'
                    title='Color Secundario'
                    size='md'
                    previewName={newCountryName || 'Selección'}
                    previewIsFlag={true}
                    partnerColor={newCountryColor1}
                    roleInPair='secondary'
                  />
                </div>
              </div>

              {(draft.teams || []).length >= 32 && !structuralDrawLocked && (
                <div className='pt-1 border-t border-white/10 space-y-1'>
                  <label className='text-[8px] font-black uppercase text-amber-300 block'>
                    Ya hay 32 selecciones · Sustituir a:
                  </label>
                  <GameSelectButton
                    value={replaceTargetTeamId === '' ? '' : String(replaceTargetTeamId)}
                    onChange={(val) => setReplaceTargetTeamId(val ? Number(val) : '')}
                    modalTitle='Sustituir Selección'
                    modalSubtitle='Elige qué país sale para dar cupo a tu nueva selección'
                    ariaLabel='Selección a sustituir'
                    accent='indigo'
                    options={[
                      {
                        value: '',
                        label: 'Auto (selección de menor fuerza)',
                        badge: 'AUTO',
                        subtitle: 'El sistema reemplaza al equipo más débil del bombo'
                      },
                      ...(draft.teams || []).map((t: any, i: number) => ({
                        value: String(t.id),
                        label: t.name,
                        badge: `#${i + 1}`,
                        subtitle: t.region ? regionLabels[t.region] || t.region : 'Selección FIFA',
                        stats: { att: t.att, opp: t.opp, def: t.def },
                        shield: { name: t.name, color1: t.color1, color2: t.color2, isFlag: t.isFlag }
                      }))
                    ]}
                  />
                </div>
              )}

              <button
                onClick={handleAnnexCountry}
                disabled={!newCountryName.trim() || structuralDrawLocked}
                className={`w-full py-2 rounded-sm font-black uppercase italic tracking-wider text-[10px] flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-95 ${
                  newCountryName.trim() && !structuralDrawLocked
                    ? 'bg-[#0a1f36]/90 hover:bg-[#102d4d] text-blue-100 border border-blue-400/45 cursor-pointer'
                    : 'bg-slate-800/50 text-slate-500 border border-white/5 cursor-not-allowed'
                }`}
              >
                <Plus size={13} /> {(draft.teams || []).length >= 32 ? 'Sustituir y Anexar Selección' : 'Anexar Selección a la Copa'}
              </button>
            </div>
          </div>
        </div>
      )}

      {draft.type === 'league' && (
        <div className='flex mb-2.5 bg-[#041109]/90 p-0.5 rounded-md border border-emerald-400/25'>
          <button onClick={() => setEditDiv(1)} className={`flex-1 py-1.5 text-[9.5px] font-black uppercase italic rounded-sm transition-all cursor-pointer border ${editDiv === 1 ? 'bg-[#0c321c] text-white border-emerald-400/50 shadow-sm' : 'text-slate-300 hover:text-white border-transparent'}`}>1ª División</button>
          <button onClick={() => setEditDiv(2)} className={`flex-1 py-1.5 text-[9.5px] font-black uppercase italic rounded-sm transition-all cursor-pointer border ${editDiv === 2 ? 'bg-[#08262e] text-cyan-200 border-cyan-400/50 shadow-sm' : 'text-slate-300 hover:text-white border-transparent'}`}>2ª División</button>
          {Array.isArray(draft.teams3) && draft.teams3.length > 0 && (
            <button onClick={() => setEditDiv(3)} className={`flex-1 py-1.5 text-[9.5px] font-black uppercase italic rounded-sm transition-all cursor-pointer border ${editDiv === 3 ? 'bg-[#211a08] text-amber-200 border-amber-400/50 shadow-sm' : 'text-slate-300 hover:text-white border-transparent'}`}>3ª División</button>
          )}
        </div>
      )}

      {leagueCode && !structuralDrawLocked && pendingBank && (() => {
        const occupiedKeys = collectLeagueTeamNameKeys({
          ...(allComps || {}),
          [compId || draft?.id]: draft
        });
        const eligibleBank = (pendingBank.clubs || []).filter((c) => {
          const k = normalizeTeamCodeKey(c.name);
          return isBankClubEligibleForLeague(c, leagueCode) && k && !occupiedKeys.has(k);
        });
        const listTeams = Array.isArray(currentTeams) ? currentTeams : [];
        const resolvedBankId = eligibleBank.some((c) => c.id === selectedBankClubId)
          ? selectedBankClubId
          : (eligibleBank[0]?.id || '');
        const resolvedOutId = listTeams.some((t: any) => t.id === swapOutTeamId)
          ? swapOutTeamId
          : (listTeams[listTeams.length - 1]?.id || '');

        const handleSwapWithBank = () => {
          const incomingEntry = eligibleBank.find((c) => c.id === resolvedBankId);
          const outgoingTeam = listTeams.find((t: any) => t.id === resolvedOutId);
          if (!incomingEntry || !outgoingTeam) return;

          const maxId = [...(draft.teams || []), ...(draft.teams2 || []), ...(draft.teams3 || [])].reduce(
            (m: number, t: any) => Math.max(m, Number(t?.id) || 0),
            0
          );
          const newTeam = bankEntryToLeagueTeam(incomingEntry, maxId + 1, leagueCode);
          const replaceDivKey = editDiv === 3 ? 'teams3' : editDiv === 2 ? 'teams2' : 'teams';
          const nextDivTeams = listTeams.map((t: any) => (t.id === outgoingTeam.id ? newTeam : t));

          setDraft((prev: any) => ({
            ...prev,
            [replaceDivKey]: nextDivTeams
          }));

          const returnTarget = leagueCode === 'MI' || leagueCode === 'MB' || leagueCode === 'MC' || leagueCode === 'MD' ? 'ANY' : leagueCode;
          const returnedEntry = teamToBankEntry(outgoingTeam, returnTarget);
          const nextBankClubs = (pendingBank.clubs || []).filter((c) => c.id !== incomingEntry.id);
          if (returnedEntry && !nextBankClubs.some((c) => normalizeTeamCodeKey(c.name) === normalizeTeamCodeKey(returnedEntry.name))) {
            nextBankClubs.push(returnedEntry);
          }
          setPendingBank({ ...pendingBank, clubs: nextBankClubs });
          setAnnexToast(`¡${incomingEntry.name} entró desde el Banco por ${outgoingTeam.name}!`);
          setTimeout(() => setAnnexToast(null), 3200);
        };

        return (
          <div className='mb-3 bg-[#06180d]/65 border border-emerald-400/30 rounded-md p-2.5 space-y-2'>
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <div>
                <h4 className='text-[10.5px] font-black uppercase italic text-emerald-300'>
                  Banco de Equipos · Surtir {`${editDiv}ª Div`}
                </h4>
                <p className='text-[8.5px] font-bold text-slate-300'>
                  {eligibleBank.length} disponibles en reserva · Rotación auto últimos 3 de 3ª: {pendingBank.autoRotateMisc ? 'Activa' : 'Pausada'}
                </p>
              </div>
              <button
                type='button'
                onClick={() => setPendingBank((b) => (b ? { ...b, autoRotateMisc: !b.autoRotateMisc } : b))}
                className={`px-2 py-1 rounded-xs text-[8.5px] font-black uppercase border cursor-pointer ${
                  pendingBank.autoRotateMisc
                    ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-300'
                    : 'bg-slate-800 border-white/15 text-slate-400'
                }`}
              >
                Auto-Rotación: {pendingBank.autoRotateMisc ? 'ON' : 'OFF'}
              </button>
            </div>

            {eligibleBank.length > 0 && listTeams.length > 0 ? (
              <div className='grid grid-cols-1 sm:grid-cols-3 gap-1.5 items-stretch'>
                <GameSelectButton
                  value={resolvedBankId}
                  onChange={(val) => setSelectedBankClubId(val)}
                  modalTitle='Club del Banco (Entra)'
                  modalSubtitle={`Reserva disponible para ${editDiv}ª División`}
                  ariaLabel='Club del banco a ingresar'
                  accent='emerald'
                  options={eligibleBank.map((c) => ({
                    value: c.id,
                    label: c.name,
                    badge: `ENTRA · ${c.code}`,
                    subtitle: c.country ? `Origen: ${c.country}` : 'Reserva del Banco',
                    stats: { att: c.att, opp: c.opp, def: c.def },
                    shield: {
                      name: c.name,
                      color1: c.color1,
                      color2: c.color2,
                      logoUrl: c.logoUrl || null,
                      crestStyle: c.logoUrl ? null : (c.crestStyle || null)
                    }
                  }))}
                />
                <GameSelectButton
                  value={String(resolvedOutId)}
                  onChange={(val) => setSwapOutTeamId(Number(val))}
                  modalTitle='Club de la Liga (Sale al Banco)'
                  modalSubtitle={`Elige qué equipo deja ${editDiv}ª División`}
                  ariaLabel='Club de la liga a enviar al banco'
                  accent='amber'
                  options={listTeams.map((t: any, i: number) => ({
                    value: String(t.id),
                    label: t.name,
                    badge: `SALE #${i + 1}`,
                    subtitle: `${editDiv}ª División · ${t.code || getTeamCode(t.name)}`,
                    stats: { att: t.att, opp: t.opp, def: t.def },
                    shield: {
                      name: t.name,
                      color1: t.color1,
                      color2: t.color2,
                      isFlag: t.isFlag,
                      logoUrl: t.logoUrl || null,
                      crestStyle: t.logoUrl ? null : (t.crestStyle || null)
                    }
                  }))}
                />
                <button
                  type='button'
                  data-sfx='action'
                  onClick={handleSwapWithBank}
                  className='cn-primary-cta py-1.5 px-3 rounded-sm text-[9.5px] font-black uppercase italic tracking-wider cursor-pointer active:scale-95 transition-all'
                >
                  Intercambiar con Banco
                </button>
              </div>
            ) : (
              <p className='text-[9px] font-bold text-slate-400'>
                No hay más clubes disponibles en el banco (puedes añadir nuevos en Configuración → Banco).
              </p>
            )}
          </div>
        );
      })()}

      {/* LISTA DE EQUIPOS / SELECCIONES CONFIGURADAS */}
      <div className='flex items-center justify-between mb-2 px-0.5'>
        <h3 className='text-[11px] font-black uppercase italic text-slate-200'>
          {isWC ? `Selecciones Actuales (${(currentTeams || []).length})` : `Equipos Configurados (${(currentTeams || []).length})`}
        </h3>
        {isWC && <span className='text-[8px] text-slate-400 font-bold uppercase'>Cupo Oficial: 32</span>}
      </div>

      <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2'>
        {(!Array.isArray(currentTeams) || currentTeams.length === 0) && (
          <div className='sm:col-span-2 lg:col-span-3 text-center py-5 bg-[#06180d]/50 rounded-md border border-dashed border-emerald-400/25 space-y-2'>
            <Globe size={22} className='mx-auto text-slate-500 opacity-70' />
            <p className='text-[10px] font-bold text-slate-300 uppercase italic'>No hay selecciones en la lista.</p>
            {isWC && !structuralDrawLocked && (
              <button
                onClick={handleGenerateAndDrawWC}
                className='px-3.5 py-1.5 cn-primary-cta rounded-sm text-[9px] font-black uppercase italic tracking-wider active:scale-95 cursor-pointer'
              >
                Generar 32 Selecciones Oficiales
              </button>
            )}
          </div>
        )}
        {Array.isArray(currentTeams) && currentTeams.map((t, idx) => (
          <div key={t.id} className='bg-[#06180d]/52 p-2.5 shortland:p-2 rounded-md border border-emerald-400/20 shadow-md space-y-2 relative group'>
            <div className='flex items-center gap-2'>
              <div className='flex items-center justify-center shrink-0'>
                <Shield
                  color1={t?.color1}
                  color2={t?.color2}
                  initial={t?.name}
                  size='sm'
                  isFlag={t?.isFlag}
                  logoUrl={t?.logoUrl || null}
                  crestStyle={t?.logoUrl ? null : (t?.crestStyle || null)}
                />
              </div>
              <div className='flex-grow min-w-0'>
                <div className='flex items-center gap-1.5'>
                  <span className='text-[9px] font-black text-slate-400 shrink-0'>#{idx + 1}</span>
                  <input
                    type='text'
                    enterKeyHint='done'
                    autoComplete='off'
                    className='bg-black/45 w-full rounded-sm px-2 py-1 text-[11px] font-black italic uppercase border border-white/15 focus:border-blue-500 focus:bg-slate-800/80 outline-none text-white transition-colors'
                    value={t?.name}
                    onChange={(e) => updateTeamAttr(t.id, 'name', e.target.value)}
                    onKeyDown={(e) => {
                      if (isKeyboardCommitEvent(e) || isKeyboardCancelEvent(e)) {
                        e.preventDefault();
                        dismissMobileKeyboard(e.currentTarget);
                      }
                    }}
                  />
                  {isWC && !structuralDrawLocked && (
                    <button
                      onClick={() => handleRemoveTeam(t.id)}
                      title='Eliminar selección'
                      className='p-1.5 bg-red-950/45 border border-red-500/35 text-red-400 hover:bg-red-900/60 rounded-sm transition-all active:scale-95 shrink-0 cursor-pointer'
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>

                {isWC && t.region && (
                  <div className='mt-1 flex items-center gap-1'>
                    <span className='text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded-xs bg-indigo-950/70 text-indigo-300 border border-indigo-500/30'>
                      {regionLabels[t.region] || t.region}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className='grid grid-cols-3 gap-1.5'>
              <AttrStepper label="Atk (1-5)" val={t.att} min={1} max={5} onUpdate={(v) => updateTeamAttr(t.id, 'att', v)} />
              <AttrStepper label="Opp (1-5)" val={t.opp} min={1} max={5} onUpdate={(v) => updateTeamAttr(t.id, 'opp', v)} />
              <AttrStepper label="Def (1-4)" val={t.def} min={1} max={4} onUpdate={(v) => updateTeamAttr(t.id, 'def', v)} />
            </div>

            <div className='flex items-center justify-between pt-1 border-t border-white/10'>
              <span className='text-[8px] font-bold text-slate-400 uppercase'>Colores</span>
              <div className='flex gap-1.5 bg-black/40 p-0.5 rounded-xs border border-white/10'>
                <GameColorSwatch
                  value={t.color1}
                  onChange={(hex) => updateTeamAttr(t.id, 'color1', hex)}
                  ariaLabel={`Color principal de ${t.name}`}
                  size='sm'
                  previewName={t.name}
                  previewIsFlag={t.isFlag}
                  partnerColor={t.color2}
                  roleInPair='primary'
                />
                <GameColorSwatch
                  value={t.color2}
                  onChange={(hex) => updateTeamAttr(t.id, 'color2', hex)}
                  ariaLabel={`Color secundario de ${t.name}`}
                  size='sm'
                  previewName={t.name}
                  previewIsFlag={t.isFlag}
                  partnerColor={t.color1}
                  roleInPair='secondary'
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ZONA DE PELIGRO UBICADA AL FINAL */}
      <div className='mt-4 bg-[#06180d]/54 rounded-md p-2.5 sm:p-3 border border-red-500/30 shadow-lg flex flex-col land:flex-row land:items-center land:justify-between gap-2.5'>
        <div>
          <h3 className='text-xs font-black text-red-400 uppercase italic flex items-center gap-1.5'><AlertTriangle size={13}/> Zona de Peligro</h3>
          <p className='text-[9px] text-slate-400 font-bold mt-0.5'>
            {careerActive
              ? 'Bloqueado durante el Modo Carrera activo para proteger el calendario de 42 semanas y estadísticas.'
              : 'Restaura los valores iniciales y equipos originales de la competición.'}
          </p>
        </div>
        <button
          type='button'
          disabled={Boolean(careerActive)}
          onClick={() => { if (!careerActive) setShowResetConfirm(true); }}
          title={careerActive ? 'No puedes reiniciar una competición individual con una Carrera DT activa' : undefined}
          className={`w-full land:w-auto px-4 py-2 font-black uppercase tracking-wider text-[10px] rounded-sm border flex items-center justify-center gap-1.5 italic shrink-0 transition-transform ${
            careerActive
              ? 'bg-slate-800/70 text-slate-400 border-white/10 cursor-not-allowed opacity-60'
              : 'bg-gradient-to-r from-red-700/70 via-red-600/60 to-red-700/70 text-red-100 border-red-500/45 active:scale-95 cursor-pointer'
          }`}
        >
           <RotateCcw size={13} className={careerActive ? 'text-slate-400' : 'text-red-200'}/> {careerActive ? 'Bloqueado en Carrera' : 'Reiniciar Competición'}
        </button>
      </div>

      <AnimatePresence>
        {showResetConfirm && !careerActive && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }} className='fixed inset-0 z-[80] flex items-center justify-center p-2.5 sm:p-4 bg-[#030c06]/55'>
            <motion.div initial={{ scale: 0.96, y: 8 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, y: 8 }} transition={{ duration: 0.12 }} className='bg-[#06180d]/82 sim-modal-shell w-full max-w-sm rounded-md border border-red-500/40 shadow-2xl overflow-hidden'>
              <div className='bg-red-950/60 px-4 py-2.5 border-b border-red-500/25 flex items-center gap-2.5'>
                <div className='w-8 h-8 bg-red-500/20 rounded-sm flex items-center justify-center border border-red-500/35 shrink-0'>
                  <AlertTriangle size={17} className='text-red-400' />
                </div>
                <h3 className='text-sm sm:text-base font-black uppercase italic text-red-300 tracking-tight'>Reiniciar Competición</h3>
              </div>
              <div className='px-4 py-3 text-center'>
                <p className='text-xs sm:text-sm font-bold text-slate-200 leading-snug'>
                  Esto borrará <span className='text-red-400'>todo el progreso</span> de esta competición y restaurará los equipos originales.
                </p>
                <p className='text-[9.5px] font-bold text-slate-400 mt-1.5 uppercase tracking-wider'>Esta acción no se puede deshacer</p>
              </div>
              <div className='grid grid-cols-2 gap-2 px-4 pb-3.5'>
                <button type='button' onClick={() => setShowResetConfirm(false)} className='bg-slate-800/90 hover:bg-slate-700 border border-white/10 text-slate-200 py-2.5 rounded-sm text-[10.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer'>
                  Cancelar
                </button>
                <button type='button' onClick={() => { if (!careerActive) { onTotalReset(compId); setShowResetConfirm(false); } }} className='bg-gradient-to-r from-red-700 to-red-600 border border-red-400/45 text-white py-2.5 rounded-sm text-[10.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all shadow-lg flex items-center justify-center gap-1.5 cursor-pointer'>
                  <RotateCcw size={13} className='text-red-200'/> Reiniciar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL DE ADVERTENCIA DE VALIDACIÓN DE CUPO (MUNDIAL 32 SELECCIONES) */}
      <AnimatePresence>
        {validationWarningModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }} className='fixed inset-0 z-[110] bg-[#030c06]/55 flex items-center justify-center p-2.5 sm:p-4'>
            <motion.div initial={{ scale: 0.96, y: 8 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, y: 8 }} transition={{ duration: 0.12 }} className='bg-[#06180d]/82 sim-modal-shell border border-amber-500/50 rounded-md p-3.5 sm:p-4 max-w-md w-full shadow-2xl space-y-2.5 max-h-[94dvh] flex flex-col overflow-hidden'>
              <div className='flex items-start gap-2.5 border-b border-white/10 pb-2.5 shrink-0'>
                <div className='w-8 h-8 rounded-sm bg-amber-500/20 flex items-center justify-center border border-amber-500/40 text-amber-400 shrink-0'>
                  <AlertTriangle size={17} />
                </div>
                <div className='min-w-0 flex-1'>
                  <h3 className='text-xs sm:text-sm font-black uppercase italic text-amber-300'>
                    {validationWarningModal.type === 'excess' ? 'Cupo de 32 Selecciones Excedido' : 'Cupo Incompleto'}
                  </h3>
                  <p className='text-[10px] text-slate-300 font-bold leading-snug mt-0.5'>
                    {validationWarningModal.type === 'excess'
                      ? `Tienes ${validationWarningModal.count} selecciones (${validationWarningModal.diff} de más). Elimina ${validationWarningModal.diff} para dejar el cupo en 32.`
                      : `Tienes ${validationWarningModal.count} selecciones (faltan ${validationWarningModal.diff}). Se necesitan 32 selecciones.`}
                  </p>
                </div>
                <button type='button' onClick={() => setValidationWarningModal(null)} className='p-1 text-slate-400 hover:text-white rounded-sm border border-white/10 cursor-pointer'>
                  <X size={15} />
                </button>
              </div>

              {validationWarningModal.type === 'excess' ? (
                <div className='flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar'>
                  <p className='text-[8.5px] font-black uppercase text-slate-400 tracking-wider'>
                    Selecciona cuál(es) eliminar:
                  </p>
                  {(draft.teams || []).map((t: any) => (
                    <div key={t.id} className='flex items-center justify-between p-1.5 rounded-sm bg-black/40 border border-white/10'>
                      <div className='flex items-center gap-2 min-w-0'>
                        <Shield color1={t.color1} color2={t.color2} initial={t.name} size='xs' isFlag={t.isFlag} />
                        <span className='text-xs font-bold text-white uppercase italic leading-tight break-words'>{t.name}</span>
                      </div>
                      <button
                        type='button'
                        onClick={() => {
                          const newTeams = (draft.teams || []).filter((x: any) => x.id !== t.id);
                          const synced = syncKnockoutGroupsAfterTeamEdit({
                            prevDraft: draft,
                            nextTeams: newTeams,
                            isWC
                          });
                          setDraft((prev: any) => ({
                            ...prev,
                            teams: synced.teams,
                            groups: synced.groups,
                            userTeamId: synced.userTeamId,
                            careerTeamId: synced.careerTeamId,
                            careerTeamName: synced.careerTeamName
                          }));
                          if (newTeams.length === 32) {
                            setValidationWarningModal(null);
                            if (synced.drawWarning) {
                              setAnnexToast(`⚠️ Cupo exacto de 32 alcanzado. ${synced.drawWarning}`);
                              setTimeout(() => setAnnexToast(null), 6000);
                            } else {
                              setAnnexToast('¡Cupo exacto de 32 selecciones alcanzado y grupos actualizados! Ya puedes guardar.');
                              setTimeout(() => setAnnexToast(null), 3000);
                            }
                          } else if (newTeams.length > 32) {
                            setValidationWarningModal({
                              type: 'excess',
                              count: newTeams.length,
                              diff: newTeams.length - 32
                            });
                          } else {
                            setValidationWarningModal(null);
                          }
                        }}
                        className='px-2 py-1 bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/35 rounded-xs text-[9px] font-black uppercase flex items-center gap-1 active:scale-95 transition-all cursor-pointer'
                      >
                        <Trash2 size={11} /> Eliminar
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className='space-y-2 py-1 shrink-0'>
                  <p className='text-[11px] text-slate-300 font-bold leading-snug'>
                    Puedes autocompletar las 32 selecciones oficiales con 1 toque o volver y anexar países.
                  </p>
                  <button
                    type='button'
                    onClick={() => {
                      setValidationWarningModal(null);
                      handleGenerateAndDrawWC();
                    }}
                    className='w-full py-2.5 cn-primary-cta rounded-sm text-xs font-black uppercase italic tracking-wider flex items-center justify-center gap-1.5 active:scale-95 shadow-lg cursor-pointer'
                  >
                    <Sparkles size={14} className='text-emerald-300' /> Generar 32 Selecciones Oficiales
                  </button>
                </div>
              )}

              <div className='flex gap-2 pt-2 border-t border-white/10 shrink-0'>
                <button
                  type='button'
                  onClick={() => setValidationWarningModal(null)}
                  className='flex-1 py-2 bg-slate-800 text-slate-200 hover:text-white rounded-sm text-xs font-black uppercase active:scale-95 transition-all border border-white/10 cursor-pointer'
                >
                  Cerrar y Revisar
                </button>
                {(draft.teams || []).length === 32 && (
                  <button
                    type='button'
                    onClick={() => {
                      setValidationWarningModal(null);
                      onSave(draft);
                    }}
                    className='flex-1 py-2 cn-primary-cta rounded-sm text-xs font-black uppercase italic active:scale-95 transition-all shadow-lg cursor-pointer'
                  >
                    Guardar Cambios
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* BOTÓN GUARDAR STICKY */}
      <div className={embedded ? 'sticky bottom-0 pt-2 pb-0.5 bg-gradient-to-t from-[#06180d] via-[#06180d]/95 to-transparent z-30' : 'fixed bottom-3 left-0 right-0 max-w-sm mx-auto px-4 z-50 pointer-events-none'}>
        <button
          onClick={handleSaveAttempt}
          className={`${embedded ? 'w-full max-w-sm mx-auto' : 'w-full pointer-events-auto'} cn-primary-cta py-2 px-4 rounded-sm font-black uppercase italic tracking-wider text-[10.5px] shadow-[0_8px_25px_rgba(0,0,0,0.6)] flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer`}
        >
          <Save size={14} /> Guardar Cambios
        </button>
      </div>
    </div>
  );
};

