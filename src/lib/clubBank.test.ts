import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLUB_BANK_VERSION,
  SEEDED_BANK_CLUBS,
  CLUB_BANK_STORAGE_KEY,
  createDefaultClubBank,
  loadClubBank,
  saveClubBank,
  restoreSeededBankClubs,
  collectLeagueTeamNameKeys,
  rotateMiscelaneaBottom3WithBank
} from './clubBank';
import { computeLeagueNewSeason, sortStandings } from './leagueEngine';
import { getDefaultComps } from './knockoutEngine';
import { PRESETS, PRESETS_2 } from './presets';
import { getTeamCode } from './teamCodes';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    }
  };
}

test('Club bank seeds the 6 weakest real-world Miscelánea clubs with updated ratings and persistence', () => {
  const storage = createMemoryStorage();
  const initial = loadClubBank(storage);

  assert.equal(initial.version, CLUB_BANK_VERSION);
  assert.equal(initial.autoRotateMisc, true);
  assert.equal(initial.clubs.length, 6);
  assert.deepEqual(
    initial.clubs.map((c) => c.name),
    ['Boavista FC', 'Sivasspor', 'Antalyaspor', 'Kilmarnock FC', 'Aberdeen FC', 'Dundee United']
  );
  assert.equal(getTeamCode('Boavista FC'), 'BOA');
  assert.equal(getTeamCode('Sivasspor'), 'SIV');
  assert.equal(getTeamCode('Antalyaspor'), 'ANT');
  assert.equal(getTeamCode('Kilmarnock FC'), 'KIL');
  assert.equal(getTeamCode('Aberdeen FC'), 'ABE');
  assert.equal(getTeamCode('Dundee United'), 'DNU');

  initial.clubs.forEach((c) => {
    const strength = c.att + c.opp + c.def;
    assert.ok(strength >= 5 && strength <= 6, `${c.name} should have realistic bottom-6 strength (got ${strength})`);
  });

  assert.ok(storage.getItem(CLUB_BANK_STORAGE_KEY), 'seeded bank should persist to storage');
});

test('Active Miscelánea A & B contain all 6 stronger incoming European clubs without duplicates or bank overlap', () => {
  assert.equal(PRESETS.MI.length, 18);
  assert.equal(PRESETS_2.MI.length, 18);
  assert.equal(PRESETS.MB.length, 18);
  assert.equal(PRESETS_2.MB.length, 18);

  const miscNames = [...PRESETS.MI, ...PRESETS_2.MI, ...PRESETS.MB, ...PRESETS_2.MB].map((t) => t.name);
  assert.equal(new Set(miscNames).size, 72, 'MI & MB must contain 72 distinct clubs');

  ['Slovan Bratislava', 'Sabah FK', 'Viking FK', 'LASK', 'Pafos FC', 'Kairat Almaty'].forEach((name) => {
    assert.equal(miscNames.includes(name), true, `${name} should be active inside Miscelánea A/B`);
  });

  SEEDED_BANK_CLUBS.forEach((bankClub) => {
    assert.equal(miscNames.includes(bankClub.name), false, `${bankClub.name} should start in the Bank, not in MI/MB`);
  });
});

test('loadClubBank migrates v1 seeded bank to v2 weakest clubs while keeping custom user clubs', () => {
  const storage = createMemoryStorage();
  storage.setItem(
    CLUB_BANK_STORAGE_KEY,
    JSON.stringify({
      version: 1,
      autoRotateMisc: true,
      clubs: [
        { id: 'bank_slovan_bratislava', name: 'Slovan Bratislava', code: 'SLO', att: 3, opp: 3, def: 3, color1: '#009fe3', color2: '#ffffff', targetLeague: 'ANY', enabled: true },
        { id: 'bank_custom_dinamo_tbilisi', name: 'Dinamo Tbilisi', code: 'DTB', att: 2, opp: 3, def: 2, color1: '#0033a0', color2: '#ffffff', targetLeague: 'MI', enabled: true }
      ]
    })
  );

  const migrated = loadClubBank(storage);
  assert.equal(migrated.version, CLUB_BANK_VERSION);
  assert.equal(migrated.clubs.some((c) => c.name === 'Boavista FC'), true);
  assert.equal(migrated.clubs.some((c) => c.name === 'Slovan Bratislava'), false);
  assert.equal(migrated.clubs.some((c) => c.name === 'Dinamo Tbilisi'), true);
});

test('Restoring seeded clubs recovers the 6 defaults while keeping custom user clubs', () => {
  const custom = {
    version: CLUB_BANK_VERSION,
    autoRotateMisc: true,
    clubs: [
      {
        id: 'bank_custom_dinamo_tbilisi',
        name: 'Dinamo Tbilisi',
        code: 'DTB',
        att: 2,
        opp: 3,
        def: 2,
        color1: '#0033a0',
        color2: '#ffffff',
        targetLeague: 'MI' as const,
        enabled: true
      }
    ]
  };
  const restored = restoreSeededBankClubs(custom, { keepCustomClubs: true });
  assert.equal(restored.clubs.length, SEEDED_BANK_CLUBS.length + 1);
  assert.equal(restored.clubs.some((c) => c.name === 'Dinamo Tbilisi'), true);
  assert.equal(restored.clubs.some((c) => c.name === 'Boavista FC'), true);
});

test('rotateMiscelaneaBottom3WithBank rotates bottom 3 of 2ª Div in L7 & L8 with all 6 bank clubs', () => {
  const comps = getDefaultComps();
  ['L7', 'L8'].forEach((id) => {
    const c = comps[id];
    c.teams = c.teams.map((t: any, i: number) => ({ ...t, pts: 60 - i }));
    c.teams2 = c.teams2.map((t: any, i: number) => ({ ...t, pts: 60 - i }));
  });

  const occupied = collectLeagueTeamNameKeys(comps);
  let bank = createDefaultClubBank();

  // Season 1 -> Season 2 for L7
  const l7PrevSorted2 = sortStandings(comps.L7.teams2);
  const l7ExpectedOut = l7PrevSorted2.slice(-3).map((t: any) => t.name);
  const l7Ns = computeLeagueNewSeason(comps.L7)!;
  const l7Rot = rotateMiscelaneaBottom3WithBank({
    compId: 'L7',
    prevTeams1: comps.L7.teams,
    prevTeams2Sorted: l7PrevSorted2,
    nextTeams1: l7Ns.teams,
    nextTeams2: l7Ns.teams2,
    bankState: bank,
    occupiedLeagueKeys: occupied
  });
  bank = l7Rot.bankState;

  assert.equal(l7Rot.rotatedIn.length, 3);
  assert.deepEqual(l7Rot.rotatedIn, ['Boavista FC', 'Sivasspor', 'Antalyaspor']);
  assert.equal(l7Rot.teams2.length, comps.L7.teams2.length);
  l7ExpectedOut.forEach((name) => {
    assert.equal(l7Rot.teams2.some((t: any) => t.name === name), false, `${name} should rotate out of L7 Div 2`);
    assert.equal(bank.clubs.some((c) => c.name === name), true, `${name} should move into bank`);
  });

  // Season 1 -> Season 2 for L8
  const l8PrevSorted2 = sortStandings(comps.L8.teams2);
  const l8ExpectedOut = l8PrevSorted2.slice(-3).map((t: any) => t.name);
  const l8Ns = computeLeagueNewSeason(comps.L8)!;
  const l8Rot = rotateMiscelaneaBottom3WithBank({
    compId: 'L8',
    prevTeams1: comps.L8.teams,
    prevTeams2Sorted: l8PrevSorted2,
    nextTeams1: l8Ns.teams,
    nextTeams2: l8Ns.teams2,
    bankState: bank,
    occupiedLeagueKeys: occupied
  });
  bank = l8Rot.bankState;

  assert.equal(l8Rot.rotatedIn.length, 3);
  assert.deepEqual(l8Rot.rotatedIn, ['Kilmarnock FC', 'Aberdeen FC', 'Dundee United']);
  assert.equal(l8Rot.teams2.length, comps.L8.teams2.length);
  l8ExpectedOut.forEach((name) => {
    assert.equal(l8Rot.teams2.some((t: any) => t.name === name), false, `${name} should rotate out of L8 Div 2`);
    assert.equal(bank.clubs.some((c) => c.name === name), true, `${name} should move into bank`);
  });

  assert.equal(bank.clubs.length, 6);
});

test('rotateMiscelaneaBottom3WithBank protects the active Career Mode club if it finishes in the bottom 3', () => {
  const comps = getDefaultComps();
  const c = comps.L7;
  c.teams = c.teams.map((t: any, i: number) => ({ ...t, pts: 60 - i }));
  c.teams2 = c.teams2.map((t: any, i: number) => ({ ...t, pts: 60 - i }));

  const sorted2 = sortStandings(c.teams2);
  const careerLastPlaceClub = sorted2[sorted2.length - 1];
  const ns = computeLeagueNewSeason(c)!;
  const bank = saveClubBank(createDefaultClubBank());

  const rot = rotateMiscelaneaBottom3WithBank({
    compId: 'L7',
    prevTeams1: c.teams,
    prevTeams2Sorted: sorted2,
    nextTeams1: ns.teams,
    nextTeams2: ns.teams2,
    bankState: bank,
    occupiedLeagueKeys: collectLeagueTeamNameKeys(comps),
    protectedCareerTeamId: careerLastPlaceClub.id,
    protectedCareerTeamName: careerLastPlaceClub.name
  });

  assert.equal(
    rot.teams2.some((t: any) => t.name === careerLastPlaceClub.name),
    true,
    'active Career Mode club must stay in L7 Div 2 even if finishing last'
  );
  assert.equal(rot.rotatedOut.includes(careerLastPlaceClub.name), false);
  assert.equal(rot.rotatedIn.length, 3);
  assert.equal(rot.teams2.length, c.teams2.length);
});

test('All seeded Banco clubs and incoming European clubs have matching PNG crest logos in public/crests/', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const slugify = (name: string) =>
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');

  const expectedClubs = [
    ...SEEDED_BANK_CLUBS.map((c) => c.name),
    'Slovan Bratislava',
    'Sabah FK',
    'Viking FK',
    'LASK',
    'Pafos FC',
    'Kairat Almaty'
  ];

  for (const name of expectedClubs) {
    const slug = slugify(name);
    const pngPath = path.resolve(process.cwd(), 'public', 'crests', `${slug}.png`);
    assert.equal(fs.existsSync(pngPath), true, `Missing PNG crest at ${pngPath}`);
    const stat = fs.statSync(pngPath);
    assert.ok(stat.size > 5000, `PNG crest ${pngPath} should be a valid non-empty image`);
  }
});
