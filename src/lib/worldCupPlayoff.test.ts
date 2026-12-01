import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWorldCupNonQualifiedOffers, DEFAULT_CAREER } from './career';
import { getDefaultComps } from './knockoutEngine';
import {
  pickWorldCupPlayoffRival,
  replaceTeamInWorldCupDraw,
  buildWorldCupPlayoffState,
  computeWcBracketViewData
} from './worldCup';

const buildSampleWcDraw = () => ({
  id: 'C2',
  name: 'Copa del Mundo',
  type: 'cup',
  isWorldCup: true,
  teams: [
    { id: 1, name: 'España', att: 5, opp: 5, def: 5, color1: '#aa151b', color2: '#f1bf00', isFlag: true, region: 'EU', tier: 1, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 },
    { id: 2, name: 'Suiza', att: 3, opp: 3, def: 3, color1: '#ff0000', color2: '#ffffff', isFlag: true, region: 'EU', tier: 3, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 },
    { id: 3, name: 'Brasil', att: 5, opp: 5, def: 4, color1: '#009c3b', color2: '#ffdf00', isFlag: true, region: 'SA', tier: 1, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 },
    { id: 4, name: 'Perú', att: 2, opp: 2, def: 3, color1: '#d91023', color2: '#ffffff', isFlag: true, region: 'SA', tier: 4, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 },
    { id: 5, name: 'Nueva Zelanda', att: 1, opp: 2, def: 2, color1: '#000000', color2: '#ffffff', isFlag: true, region: 'OC', tier: 4, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }
  ],
  groups: [
    { id: 'G1', name: 'Grupo A', teamIds: [1, 2, 3, 4] },
    { id: 'G2', name: 'Grupo B', teamIds: [5] }
  ]
});

test('pickWorldCupPlayoffRival chooses weakest team in the same confederation', () => {
  const wc = buildSampleWcDraw();
  const userTeam = { id: 99, name: 'Chile', att: 3, opp: 3, def: 3, region: 'SA' };
  const rival = pickWorldCupPlayoffRival(wc.teams, userTeam);
  assert.ok(rival);
  assert.equal(rival.name, 'Perú');
});

test('pickWorldCupPlayoffRival groups AFC and OFC together and falls back intercontinentally when needed', () => {
  const wc = buildSampleWcDraw();
  const asiaTeam = { id: 88, name: 'Japón', att: 4, opp: 3, def: 3, region: 'AS' };
  const rivalAsia = pickWorldCupPlayoffRival(wc.teams, asiaTeam);
  assert.ok(rivalAsia);
  assert.equal(rivalAsia.name, 'Nueva Zelanda');

  const cafTeam = { id: 77, name: 'Marruecos', att: 4, opp: 4, def: 4, region: 'AF' };
  const rivalCaf = pickWorldCupPlayoffRival(wc.teams, cafTeam);
  assert.ok(rivalCaf);
  assert.equal(rivalCaf.name, 'Nueva Zelanda');
});

test('replaceTeamInWorldCupDraw preserves slot id and groups while replacing team identity and stats', () => {
  const wc = buildSampleWcDraw();
  const incoming = {
    name: 'Chile',
    att: 4,
    opp: 4,
    def: 3,
    color1: '#d52b1e',
    color2: '#0039a6',
    region: 'SA',
    tier: 2
  };
  const updated = replaceTeamInWorldCupDraw(wc, 4, incoming);
  const slot = updated.teams.find((t: any) => t.id === 4);
  assert.ok(slot);
  assert.equal(slot.name, 'Chile');
  assert.equal(slot.att, 4);
  assert.equal(slot.opp, 4);
  assert.equal(slot.def, 3);
  assert.equal(slot.isFlag, true);
  assert.equal(slot.p, 0);
  assert.equal(slot.pts, 0);
  assert.equal(updated.careerTeamId, 4);
  assert.equal(updated.userTeamId, 4);
  assert.equal(updated.careerTeamName, 'Chile');
});

test('buildWorldCupPlayoffState returns null when team qualified directly and pending state when omitted', () => {
  const wc = buildSampleWcDraw();
  const qualifiedState = buildWorldCupPlayoffState({
    season: 2,
    userTeam: { name: 'España', att: 5, opp: 5, def: 5, region: 'EU' },
    wcComp: wc
  });
  assert.equal(qualifiedState, null);

  const missedState = buildWorldCupPlayoffState({
    season: 2,
    userTeam: { name: 'Italia', att: 4, opp: 4, def: 4, region: 'EU' },
    wcComp: wc
  });
  assert.ok(missedState);
  assert.equal(missedState.season, 2);
  assert.equal(missedState.status, 'pending');
  assert.equal(missedState.isSameConfederation, true);
  assert.equal(missedState.rivalTeam.name, 'Suiza');
});

test('buildWorldCupNonQualifiedOffers returns qualified national teams and club offers', () => {
  const comps: Record<string, any> = {
    ...getDefaultComps(),
    C2: buildSampleWcDraw()
  };

  const { nationalOffers, clubOffers, allOffers } = buildWorldCupNonQualifiedOffers({
    comps,
    career: {
      ...DEFAULT_CAREER,
      active: true,
      compId: 'C2',
      teamName: 'Chile',
      tier: 2,
      reputation: 48
    },
    reputation: 48,
    season: 2
  });

  assert.ok(nationalOffers.length > 0);
  assert.ok(nationalOffers.every((o) => o.compId === 'C2' && o.isFlag === true && o.isWorldCupFallback === true));
  assert.ok(nationalOffers.every((o) => o.teamName !== 'Chile'));
  assert.ok(clubOffers.length > 0);
  assert.ok(clubOffers.every((o) => o.compId !== 'C2' && o.isWorldCupFallback === true));
  assert.equal(allOffers.length, nationalOffers.length + clubOffers.length);
});

test('computeWcBracketViewData clears Octavos tie and rival when user team is eliminated in group stage', () => {
  const wcComp = {
    id: 'C2',
    name: 'Copa del Mundo',
    type: 'cup',
    isWorldCup: true,
    phase: 'TercerPuesto',
    teams: [
      { id: 1, name: 'Países Bajos', att: 4, opp: 4, def: 4, p: 3, w: 3, d: 0, l: 0, gf: 7, ga: 1, pts: 9 },
      { id: 2, name: 'Senegal', att: 3, opp: 3, def: 3, p: 3, w: 2, d: 0, l: 1, gf: 4, ga: 3, pts: 6 },
      { id: 3, name: 'Japón', att: 3, opp: 3, def: 2, p: 3, w: 1, d: 0, l: 2, gf: 2, ga: 5, pts: 3 },
      { id: 4, name: 'Qatar', att: 2, opp: 2, def: 2, p: 3, w: 0, d: 0, l: 3, gf: 1, ga: 5, pts: 0 },
      { id: 5, name: 'Francia', att: 5, opp: 5, def: 4, p: 3, w: 3, d: 0, l: 0, gf: 8, ga: 2, pts: 9 },
      { id: 6, name: 'Corea del Sur', att: 3, opp: 4, def: 3, p: 3, w: 2, d: 0, l: 1, gf: 5, ga: 3, pts: 6 },
      { id: 7, name: 'Ghana', att: 3, opp: 3, def: 2, p: 3, w: 1, d: 0, l: 2, gf: 3, ga: 5, pts: 3 },
      { id: 8, name: 'Bolivia', att: 1, opp: 2, def: 3, p: 3, w: 0, d: 0, l: 3, gf: 1, ga: 7, pts: 0 }
    ],
    groups: [
      { id: 'GC', name: 'Grupo C', teamIds: [1, 2, 3, 4] },
      { id: 'GD', name: 'Grupo D', teamIds: [5, 6, 7, 8] }
    ],
    bracket: {
      Octavos: [
        { id: 'O3', hId: 1, aId: 6, sh: 3, sa: 0, penH: null, penA: null }
      ],
      Cuartos: [],
      Semis: [],
      TercerPuesto: [],
      Final: []
    }
  };

  const eliminatedData = computeWcBracketViewData(wcComp, 8);
  assert.equal(eliminatedData.isProjected, false);
  assert.equal(eliminatedData.userGroupRank, 4);
  assert.equal(eliminatedData.userQualifying, false);
  assert.equal(eliminatedData.userProjectedOctavosTie, null);
  assert.equal(eliminatedData.userProjectedOctavosRival, null);
  assert.match(eliminatedData.userQualifyingNote, /Eliminado/i);

  const qualifiedData = computeWcBracketViewData(wcComp, 6);
  assert.equal(qualifiedData.userQualifying, true);
  assert.equal(qualifiedData.userProjectedOctavosTie?.id, 'O3');
  assert.equal(qualifiedData.userProjectedOctavosRival?.id, 1);
});
