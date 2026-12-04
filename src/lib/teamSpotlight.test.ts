import test from 'node:test';
import assert from 'node:assert/strict';
import {
  openTeamSpotlight,
  closeTeamSpotlight,
  subscribeTeamSpotlight,
  resolveTeamSpotlightInfo,
} from './teamSpotlight';
import type { ClubBankEntry } from './clubBank';
import { PRESETS, PRESETS_2, PRESETS_3 } from './presets';
import { ALL_WORLD_CUP_TEAMS } from './worldCup';

test('pub/sub openTeamSpotlight and closeTeamSpotlight notify subscribers', () => {
  const seen: Array<string | null> = [];
  const unsub = subscribeTeamSpotlight((t) => {
    seen.push(t ? t.name : null);
  });

  openTeamSpotlight({ name: 'Real Madrid', color1: '#ffffff', color2: '#eab308' });
  openTeamSpotlight({ name: '   ' }); // blank clears
  openTeamSpotlight({ name: 'FC Barcelona', color1: '#004d98', color2: '#a50044' });
  closeTeamSpotlight();
  unsub();

  assert.deepEqual(seen, [null, 'Real Madrid', null, 'FC Barcelona', null]);
});

test('resolveTeamSpotlightInfo resolves live league club with standings, form, class, titles, derby, and history', () => {
  const realMadrid = PRESETS.ES.find((t) => t.name === 'Real Madrid')!;
  const fcBarcelona = PRESETS.ES.find((t) => t.name === 'FC Barcelona')!;
  const comps = {
    L1: {
      name: 'LaLiga',
      teams: [
        { ...realMadrid, id: 1, p: 5, w: 4, d: 1, l: 0, gf: 14, ga: 3, pts: 13 },
        { ...fcBarcelona, id: 2, p: 5, w: 3, d: 1, l: 1, gf: 10, ga: 6, pts: 10 },
      ],
      teams2: [],
      history: [
        { results: [{ hId: 1, aId: 2, sh: 2, sa: 1 }] },
        { results: [{ hId: 1, aId: 2, sh: 1, sa: 1 }] },
      ],
    },
    C1: {
      name: 'Champions League',
      teams: [{ ...realMadrid, id: 1 }],
    },
  };

  const info = resolveTeamSpotlightInfo({
    target: { name: 'Real Madrid' },
    comps,
    career: { active: true, teamId: 1, teamName: 'Real Madrid' },
    titles: [
      {
        id: 't1',
        compId: 'L1',
        compName: 'LaLiga',
        div: 1,
        season: 3,
        winner: { name: 'Real Madrid' },
      },
    ],
  });

  assert.equal(info.name, 'Real Madrid');
  assert.equal(info.code, 'RMA');
  assert.equal(info.isFlag, false);
  assert.equal(info.isCareerClub, true);
  assert.equal(info.competitionLabel, 'LaLiga · 1ª División');
  assert.match(info.leagueClassLabel || '', /Liga Clase/);
  assert.equal(info.europeanCupBadge, 'Champions League (Temp. Actual)');
  assert.ok(info.seasonStats);
  assert.equal(info.seasonStats?.position, 1);
  assert.equal(info.seasonStats?.totalTeams, 2);
  assert.equal(info.seasonStats?.pts, 13);
  assert.equal(info.seasonStats?.dg, 11);
  assert.deepEqual(info.seasonStats?.form, ['D', 'W']);
  assert.equal(info.titles.length, 1);
  assert.ok(info.rivalries.some((r) => r.rivalName === 'FC Barcelona'));

  // Historical details
  assert.equal(info.history.founded, 1902);
  assert.equal(info.history.country, 'España');
  assert.equal(info.history.city, 'Madrid');
  assert.equal(info.history.stadium, 'Santiago Bernabéu');
  assert.equal(info.history.originLeague, 'LaLiga (España)');
  assert.ok(info.history.legend.length > 20);
  assert.equal(info.history.isVerifiedEntry, true);
});

test('resolveTeamSpotlightInfo resolves Club Bank clubs with origin, attributes, and history', () => {
  const sampleBankClub: ClubBankEntry = {
    id: 'bank_dinamo_tbilisi',
    name: 'Dinamo Tbilisi',
    code: 'DTB',
    att: 2,
    opp: 2,
    def: 2,
    color1: '#00529f',
    color2: '#ffffff',
    targetLeague: 'ANY',
    country: 'GEO',
    enabled: true,
    logoUrl: 'data:image/png;base64,TESTLOGO'
  };
  const info = resolveTeamSpotlightInfo({
    target: { name: 'Dinamo Tbilisi' },
    clubBank: { version: 4, autoRotateMisc: true, clubs: [sampleBankClub] },
    titles: [],
  });

  assert.equal(info.name, 'Dinamo Tbilisi');
  assert.equal(info.code, 'DTB');
  assert.equal(info.kindLabel, 'Banco de Equipos');
  assert.match(info.competitionLabel, /Banco de Equipos/);
  assert.match(info.competitionLabel, /GEO/);
  assert.ok(info.inBankEntry);
  assert.equal(info.logoUrl, 'data:image/png;base64,TESTLOGO');
  assert.equal(info.strength, info.att + info.opp + info.def);
  assert.equal(info.history.founded, 1925);
  assert.equal(info.history.country, 'Georgia');
  assert.match(info.history.originLeague, /Georgia/);
  assert.match(info.history.legend, /Recopa de Europa/);
});

test('resolveTeamSpotlightInfo resolves national team with flag, FIFA region, and history', () => {
  const info = resolveTeamSpotlightInfo({
    target: { name: 'Argentina', isFlag: true },
    titles: [],
  });

  assert.equal(info.name, 'Argentina');
  assert.equal(info.isFlag, true);
  assert.equal(info.kindLabel, 'Selección Nacional');
  assert.match(info.competitionLabel, /CONMEBOL/);
  assert.ok(info.rivalries.some((r) => r.rivalName === 'Brazil'));
  assert.equal(info.rivalries.filter((r) => r.rivalName === 'Brazil').length, 1);
  assert.equal(info.history.founded, 1893);
  assert.equal(info.history.nickname, 'La Albiceleste');
  assert.match(info.history.originLeague, /CONMEBOL/);
  assert.match(info.history.legend, /Tricampeona/);
});

test('resolveTeamSpotlightInfo retains real origin league in CUSTOM tournament and provides fallback for custom clubs', () => {
  const austriaViena = PRESETS_2.MI.find((t) => t.name === 'Austria Viena')!;
  const comps = {
    CUSTOM: {
      name: 'Copa Verano',
      teams: [
        { ...austriaViena, id: 10, p: 2, w: 2, d: 0, l: 0, gf: 5, ga: 1, pts: 6 },
        { id: 11, name: 'Atlético Estrella Sur', att: 3, opp: 3, def: 2, color1: '#112233', color2: '#ffffff', p: 2, w: 0, d: 0, l: 2, gf: 1, ga: 5, pts: 0 },
      ],
      history: [],
    },
  };

  const knownInCustom = resolveTeamSpotlightInfo({
    target: { name: 'Austria Viena' },
    comps,
  });
  assert.equal(knownInCustom.competitionLabel, 'Copa Verano');
  assert.equal(knownInCustom.seasonStats?.position, 1);
  assert.equal(knownInCustom.history.originLeague, 'Bundesliga (Austria)');
  assert.equal(knownInCustom.history.founded, 1911);
  assert.equal(knownInCustom.history.city, 'Viena');

  const customClub = resolveTeamSpotlightInfo({
    target: { name: 'Atlético Estrella Sur' },
    comps,
  });
  assert.equal(customClub.competitionLabel, 'Copa Verano');
  assert.equal(customClub.history.originLeague, 'Club Personalizado');
  assert.equal(customClub.history.isVerifiedEntry, false);
  assert.ok(customClub.history.legend.length > 20);
});

test('all preset clubs (1ª, 2ª, 3ª) and all World Cup national teams have complete historical metadata', () => {
  for (const [divName, group] of [
    ['PRESETS', PRESETS],
    ['PRESETS_2', PRESETS_2],
    ['PRESETS_3', PRESETS_3],
  ] as const) {
    for (const [leagueKey, list] of Object.entries(group)) {
      if (leagueKey === 'WC' || !Array.isArray(list)) continue;
      for (const team of list) {
        const info = resolveTeamSpotlightInfo({ target: { name: team.name }, comps: null, titles: [] });
        assert.equal(
          info.history.isVerifiedEntry,
          true,
          `Expected verified history for ${divName}.${leagueKey}: ${team.name}`
        );
        assert.ok(info.history.founded, `Missing founded year for ${team.name}`);
        assert.ok(info.history.originLeague, `Missing originLeague for ${team.name}`);
        assert.ok(info.history.country, `Missing country for ${team.name}`);
        assert.ok(info.history.legend.length >= 25, `Legend too short for ${team.name}`);
      }
    }
  }

  for (const nat of ALL_WORLD_CUP_TEAMS) {
    const info = resolveTeamSpotlightInfo({
      target: { name: nat.name, isFlag: true },
      comps: null,
      titles: [],
    });
    assert.equal(info.history.isVerifiedEntry, true, `Expected verified history for WC team: ${nat.name}`);
    assert.ok(info.history.founded, `Missing founded year for ${nat.name}`);
    assert.ok(info.history.originLeague, `Missing originLeague for ${nat.name}`);
    assert.ok(info.history.legend.length >= 25, `Legend too short for ${nat.name}`);
  }
});
