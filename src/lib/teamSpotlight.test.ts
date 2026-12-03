import test from 'node:test';
import assert from 'node:assert/strict';
import {
  openTeamSpotlight,
  closeTeamSpotlight,
  subscribeTeamSpotlight,
  resolveTeamSpotlightInfo,
} from './teamSpotlight';
import type { ClubBankEntry } from './clubBank';
import { PRESETS } from './presets';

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

test('resolveTeamSpotlightInfo resolves live league club with standings, form, class, titles, and derby', () => {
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
});

test('resolveTeamSpotlightInfo resolves Club Bank clubs with origin and attributes', () => {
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
});

test('resolveTeamSpotlightInfo resolves national team with flag and FIFA region', () => {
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
});
