import test from 'node:test';
import assert from 'node:assert/strict';
import {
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

test('Club bank seeds all 6 requested European clubs with authentic codes and persistence', () => {
  const storage = createMemoryStorage();
  const initial = loadClubBank(storage);

  assert.equal(initial.autoRotateMisc, true);
  assert.equal(initial.clubs.length, 6);
  assert.deepEqual(
    initial.clubs.map((c) => c.name),
    ['Slovan Bratislava', 'Sabah FK', 'Viking FK', 'LASK', 'Pafos FC', 'Kairat Almaty']
  );
  assert.equal(getTeamCode('Slovan Bratislava'), 'SLO');
  assert.equal(getTeamCode('Sabah FK'), 'SAB');
  assert.equal(getTeamCode('Viking FK'), 'VIK');
  assert.equal(getTeamCode('LASK'), 'LAS');
  assert.equal(getTeamCode('Pafos FC'), 'PAF');
  assert.equal(getTeamCode('Kairat Almaty'), 'KAI');

  assert.ok(storage.getItem(CLUB_BANK_STORAGE_KEY), 'seeded bank should persist to storage');
});

test('Restoring seeded clubs recovers the 6 defaults while keeping custom user clubs', () => {
  const custom = {
    version: 1,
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
  assert.equal(restored.clubs.some((c) => c.name === 'Slovan Bratislava'), true);
});

test('rotateMiscelaneaBottom3WithBank rotates bottom 3 of 2ª Div in L7 & L8 with all 6 initial clubs', () => {
  const comps = getDefaultComps();
  // Assign standings points cleanly so bottom 3 of L7 and L8 Div 2 are deterministic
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
  assert.deepEqual(l7Rot.rotatedIn, ['Slovan Bratislava', 'Sabah FK', 'Viking FK']);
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
  assert.deepEqual(l8Rot.rotatedIn, ['LASK', 'Pafos FC', 'Kairat Almaty']);
  assert.equal(l8Rot.teams2.length, comps.L8.teams2.length);
  l8ExpectedOut.forEach((name) => {
    assert.equal(l8Rot.teams2.some((t: any) => t.name === name), false, `${name} should rotate out of L8 Div 2`);
    assert.equal(bank.clubs.some((c) => c.name === name), true, `${name} should move into bank`);
  });

  // Bank now holds the 6 clubs that dropped out of L7 and L8 Div 2
  assert.equal(bank.clubs.length, 6);
});

test('rotateMiscelaneaBottom3WithBank protects the active Career Mode club if it finishes in the bottom 3', () => {
  const comps = getDefaultComps();
  const c = comps.L7;
  c.teams = c.teams.map((t: any, i: number) => ({ ...t, pts: 60 - i }));
  c.teams2 = c.teams2.map((t: any, i: number) => ({ ...t, pts: 60 - i }));

  const sorted2 = sortStandings(c.teams2);
  const careerLastPlaceClub = sorted2[sorted2.length - 1]; // #18 (dead last)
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

test('All 6 seeded Banco de Equipos clubs have matching PNG crest logos in public/crests/', async () => {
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

  assert.equal(SEEDED_BANK_CLUBS.length, 6);
  for (const club of SEEDED_BANK_CLUBS) {
    const slug = slugify(club.name);
    const pngPath = path.resolve(process.cwd(), 'public', 'crests', `${slug}.png`);
    assert.equal(fs.existsSync(pngPath), true, `Missing PNG crest at ${pngPath}`);
    const stat = fs.statSync(pngPath);
    assert.ok(stat.size > 5000, `PNG crest ${pngPath} should be a valid non-empty image`);
  }
});
