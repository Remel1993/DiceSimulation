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
  rotateMiscelaneaBottom3WithBank,
  bankEntryToLeagueTeam,
  teamToBankEntry,
  type ClubBankState
} from './clubBank';
import { computeLeagueNewSeason, sortStandings } from './leagueEngine';
import { getDefaultComps } from './knockoutEngine';
import { PRESETS, PRESETS_2, PRESETS_3 } from './presets';
import { ALL_WORLD_CUP_TEAMS } from './worldCup';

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

const NEW_18_DIV2_CLUBS = [
  'FC Andorra',
  'Cultural Leonesa',
  'AD Ceuta',
  'Avellino',
  'Padova',
  'Pescara',
  'Birmingham City',
  'Wrexham',
  'Portsmouth',
  'Jong AZ',
  'Quick Boys',
  'Jong FC Utrecht',
  'Arminia Bielefeld',
  'Dynamo Dresden',
  'Preußen Münster',
  'Stade Lavallois',
  'AS Nancy',
  'Le Mans FC'
];

const FORMER_24_BANK_CLUBS = [
  'SD Huesca',
  'Eldense',
  'CD Tenerife',
  'Südtirol',
  'Reggiana',
  'Cittadella',
  'Preston NE.',
  'Sheffield Wed',
  'Millwall',
  'Helmond Sport',
  'TOP Oss',
  'Vitesse',
  'E. Braunschweig',
  'SSV Ulm',
  'Jahn Regensburg',
  'Clermont Foot',
  'Grenoble Foot',
  'AC Ajaccio',
  'Boavista FC',
  'Sivasspor',
  'Antalyaspor',
  'Kilmarnock FC',
  'Aberdeen FC',
  'Dundee United'
];

function createCustom4thDivBank(): ClubBankState {
  return {
    version: CLUB_BANK_VERSION,
    autoRotateMisc: true,
    clubs: [
      { id: 'bank_es_1', name: 'AD Mérida', code: 'MER', att: 1, opp: 2, def: 2, color1: '#ffffff', color2: '#000000', targetLeague: 'ES', country: 'ESP', enabled: true },
      { id: 'bank_es_2', name: 'Ourense CF', code: 'OUR', att: 1, opp: 2, def: 2, color1: '#003399', color2: '#ffffff', targetLeague: 'ES', country: 'ESP', enabled: true },
      { id: 'bank_es_3', name: 'CD Arenteiro', code: 'ARE', att: 1, opp: 2, def: 1, color1: '#007a3d', color2: '#ffffff', targetLeague: 'ES', country: 'ESP', enabled: true },
      { id: 'bank_de_1', name: 'VfB Stuttgart II', code: 'STB', att: 1, opp: 2, def: 2, color1: '#ffffff', color2: '#cb3524', targetLeague: 'DE', country: 'GER', enabled: true },
      { id: 'bank_de_2', name: 'B. Dortmund II', code: 'BDB', att: 1, opp: 2, def: 1, color1: '#fde100', color2: '#000000', targetLeague: 'DE', country: 'GER', enabled: true },
      { id: 'bank_de_3', name: 'TSV Havelse', code: 'HAV', att: 1, opp: 1, def: 2, color1: '#cb3524', color2: '#ffffff', targetLeague: 'DE', country: 'GER', enabled: true },
      { id: 'bank_any_1', name: 'Valletta FC', code: 'VAL', att: 1, opp: 2, def: 2, color1: '#cb3524', color2: '#ffffff', targetLeague: 'ANY', country: 'MLT', enabled: true },
      { id: 'bank_any_2', name: 'FC Santa Coloma', code: 'FSC', att: 1, opp: 2, def: 1, color1: '#00529f', color2: '#facc15', targetLeague: 'ANY', country: 'AND', enabled: true },
      { id: 'bank_any_3', name: 'FC Differdange 03', code: 'DIF', att: 1, opp: 1, def: 2, color1: '#cb3524', color2: '#000000', targetLeague: 'ANY', country: 'LUX', enabled: true },
      { id: 'bank_any_4', name: 'FK Željezničar', code: 'ZEL', att: 1, opp: 2, def: 2, color1: '#00529f', color2: '#ffffff', targetLeague: 'ANY', country: 'BIH', enabled: true },
      { id: 'bank_any_5', name: 'B36 Tórshavn', code: 'B36', att: 1, opp: 2, def: 1, color1: '#000000', color2: '#ffffff', targetLeague: 'ANY', country: 'FRO', enabled: true },
      { id: 'bank_any_6', name: 'Derry City FC', code: 'DER', att: 1, opp: 1, def: 2, color1: '#cb3524', color2: '#ffffff', targetLeague: 'ANY', country: 'IRL', enabled: true }
    ]
  };
}

test('Club bank starts empty at 0 clubs (ready for custom 4th-division additions) with persistence', () => {
  const storage = createMemoryStorage();
  const initial = loadClubBank(storage);

  assert.equal(SEEDED_BANK_CLUBS.length, 0);
  assert.equal(initial.version, CLUB_BANK_VERSION);
  assert.equal(initial.autoRotateMisc, true);
  assert.equal(initial.clubs.length, 0);
  assert.ok(storage.getItem(CLUB_BANK_STORAGE_KEY), 'empty bank state should persist to storage');
});

test('All 10 leagues (1ª, 2ª & 3ª Div) are ordered strongest-to-weakest, max Div-3 <= min Div-2, 558 distinct clubs, and zero WC overlap', () => {
  const expectedCounts: Record<string, number> = {
    ES: 20,
    IT: 20,
    EN: 20,
    NL: 18,
    DE: 18,
    FR: 18,
    MI: 18,
    MB: 18,
    MC: 18,
    MD: 18
  };

  const allClubNames: string[] = [];
  for (const [code, expectedLen] of Object.entries(expectedCounts)) {
    const div1 = PRESETS[code];
    const div2 = PRESETS_2[code];
    const div3 = PRESETS_3[code];
    assert.equal(div1.length, expectedLen, `${code} Div 1 must have ${expectedLen} teams`);
    assert.equal(div2.length, expectedLen, `${code} Div 2 must have ${expectedLen} teams`);
    assert.equal(div3.length, expectedLen, `${code} Div 3 must have ${expectedLen} teams`);

    for (const [label, list] of [['1ª Div', div1], ['2ª Div', div2], ['3ª Div', div3]] as const) {
      for (let i = 1; i < list.length; i++) {
        const prev = list[i - 1];
        const curr = list[i];
        const prevStr = prev.att + prev.opp + prev.def;
        const currStr = curr.att + curr.opp + curr.def;
        const ordered =
          prevStr > currStr ||
          (prevStr === currStr &&
            (prev.att > curr.att ||
              (prev.att === curr.att &&
                (prev.opp > curr.opp || (prev.opp === curr.opp && prev.def >= curr.def)))));
        assert.equal(
          ordered,
          true,
          `${code} ${label} ordering invalid: ${prev.name} (${prev.att}/${prev.opp}/${prev.def}) before ${curr.name} (${curr.att}/${curr.opp}/${curr.def})`
        );
      }
    }

    const minDiv2Str = Math.min(...div2.map((t) => t.att + t.opp + t.def));
    const maxDiv3Str = Math.max(...div3.map((t) => t.att + t.opp + t.def));
    assert.ok(maxDiv3Str <= minDiv2Str, `${code} max Div 3 (${maxDiv3Str}) must not exceed min Div 2 (${minDiv2Str})`);

    div1.forEach((t) => allClubNames.push(t.name));
    div2.forEach((t) => allClubNames.push(t.name));
    div3.forEach((t) => allClubNames.push(t.name));
  }

  assert.equal(new Set(allClubNames).size, 558, 'All 10 leagues (1ª + 2ª + 3ª) must contain 558 distinct clubs');

  const div2Names = Object.values(PRESETS_2).flat().map((t) => t.name);
  NEW_18_DIV2_CLUBS.forEach((name) => {
    assert.equal(div2Names.includes(name), true, `${name} should be active in 2ª División`);
  });

  const div3Names = Object.values(PRESETS_3).flat().map((t) => t.name);
  FORMER_24_BANK_CLUBS.forEach((name) => {
    assert.equal(div3Names.includes(name), true, `${name} should be integrated into 3ª División`);
  });

  ['Slovan Bratislava', 'Sabah FK', 'Viking FK', 'LASK', 'Pafos FC', 'Kairat Almaty'].forEach((name) => {
    assert.equal(allClubNames.includes(name), true, `${name} should be active inside Miscelánea A/B`);
  });

  ALL_WORLD_CUP_TEAMS.forEach((wcTeam) => {
    assert.equal(allClubNames.includes(wcTeam.name), false, `${wcTeam.name} (WC) should not collide with club rosters`);
  });
});

test('loadClubBank migrates legacy v1/v2/v3 seeded banks to v4 (empty default) while keeping custom user clubs', () => {
  const storageV1 = createMemoryStorage();
  storageV1.setItem(
    CLUB_BANK_STORAGE_KEY,
    JSON.stringify({
      version: 1,
      autoRotateMisc: true,
      clubs: [
        { id: 'bank_slovan_bratislava', name: 'Slovan Bratislava', code: 'SLO', att: 3, opp: 3, def: 3, color1: '#009fe3', color2: '#ffffff', targetLeague: 'ANY', enabled: true },
        { id: 'bank_custom_valletta', name: 'Valletta FC', code: 'VAL', att: 2, opp: 3, def: 2, color1: '#cb3524', color2: '#ffffff', targetLeague: 'MI', enabled: true }
      ]
    })
  );

  const migratedV1 = loadClubBank(storageV1);
  assert.equal(migratedV1.version, CLUB_BANK_VERSION);
  assert.equal(migratedV1.clubs.some((c) => c.name === 'Slovan Bratislava'), false);
  assert.equal(migratedV1.clubs.some((c) => c.name === 'Valletta FC'), true);

  const storageV3 = createMemoryStorage();
  storageV3.setItem(
    CLUB_BANK_STORAGE_KEY,
    JSON.stringify({
      version: 3,
      autoRotateMisc: true,
      clubs: [
        { id: 'bank_sd_huesca', name: 'SD Huesca', code: 'HUE', att: 1, opp: 2, def: 3, color1: '#004d98', color2: '#a71930', targetLeague: 'ES', enabled: true, isSeeded: true },
        { id: 'bank_boavista_fc', name: 'Boavista FC', code: 'BOA', att: 1, opp: 2, def: 2, color1: '#000000', color2: '#ffffff', targetLeague: 'ANY', enabled: true, isSeeded: true },
        { id: 'bank_custom_valletta', name: 'Valletta FC', code: 'VAL', att: 2, opp: 3, def: 2, color1: '#cb3524', color2: '#ffffff', targetLeague: 'MI', enabled: true }
      ]
    })
  );

  const migratedV3 = loadClubBank(storageV3);
  assert.equal(migratedV3.version, CLUB_BANK_VERSION);
  assert.equal(migratedV3.clubs.length, 1);
  assert.equal(migratedV3.clubs.some((c) => c.name === 'SD Huesca'), false);
  assert.equal(migratedV3.clubs.some((c) => c.name === 'Boavista FC'), false);
  assert.equal(migratedV3.clubs.some((c) => c.name === 'Valletta FC'), true);
});

test('restoreSeededBankClubs resets to empty bank while keeping custom user clubs when requested', () => {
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
  assert.equal(restored.clubs.length, 1);
  assert.equal(restored.clubs.some((c) => c.name === 'Dinamo Tbilisi'), true);

  const cleared = restoreSeededBankClubs(custom, { keepCustomClubs: false });
  assert.equal(cleared.clubs.length, 0);
});

test('rotateMiscelaneaBottom3WithBank leaves rosters unchanged when bank is empty, and rotates bottom 3 of 3ª Div when custom 4th-div clubs are added', () => {
  const comps = getDefaultComps();
  ['L1', 'L4'].forEach((id) => {
    const c = comps[id];
    c.teams = c.teams.map((t: any, i: number) => ({ ...t, pts: 60 - i }));
    c.teams2 = c.teams2.map((t: any, i: number) => ({ ...t, pts: 60 - i }));
    c.teams3 = c.teams3.map((t: any, i: number) => ({ ...t, pts: 60 - i }));
  });

  const occupied = collectLeagueTeamNameKeys(comps);
  const emptyBank = createDefaultClubBank();
  const l1PrevSorted1 = sortStandings(comps.L1.teams);
  const l1PrevSorted2 = sortStandings(comps.L1.teams2);
  const l1PrevSorted3 = sortStandings(comps.L1.teams3);
  const l1Ns = computeLeagueNewSeason(comps.L1)!;

  // Empty bank performs zero bank swaps while preserving 1ª <-> 2ª <-> 3ª promotions/relegations
  const noBankRot = rotateMiscelaneaBottom3WithBank({
    compId: 'L1',
    prevTeams1: comps.L1.teams,
    prevTeams2Sorted: l1PrevSorted2,
    prevTeams3Sorted: l1PrevSorted3,
    nextTeams1: l1Ns.teams,
    nextTeams2: l1Ns.teams2,
    nextTeams3: l1Ns.teams3,
    bankState: emptyBank,
    occupiedLeagueKeys: new Set(occupied)
  });
  assert.deepEqual(noBankRot.rotatedIn, []);
  assert.deepEqual(noBankRot.rotatedOut, []);
  assert.equal(noBankRot.teams3!.length, comps.L1.teams3.length);

  l1PrevSorted2.slice(-3).forEach((t: any) => {
    assert.equal(l1Ns.teams3!.some((x: any) => x.name === t.name), true, `${t.name} should relegate 2ª -> 3ª`);
  });
  l1PrevSorted3.slice(0, 3).forEach((t: any) => {
    assert.equal(l1Ns.teams2.some((x: any) => x.name === t.name), true, `${t.name} should promote 3ª -> 2ª`);
  });
  l1PrevSorted1.slice(-3).forEach((t: any) => {
    assert.equal(l1Ns.teams2.some((x: any) => x.name === t.name), true, `${t.name} should relegate 1ª -> 2ª`);
  });

  // With custom 4th-div clubs added to the bank, ES rotates strictly with ES clubs
  let bank = createCustom4thDivBank();
  const initialCount = bank.clubs.length;
  const l1ExpectedOut = l1PrevSorted3.slice(-3).map((t: any) => t.name);
  const l1Rot = rotateMiscelaneaBottom3WithBank({
    compId: 'L1',
    prevTeams1: comps.L1.teams,
    prevTeams2Sorted: l1PrevSorted2,
    prevTeams3Sorted: l1PrevSorted3,
    nextTeams1: l1Ns.teams,
    nextTeams2: l1Ns.teams2,
    nextTeams3: l1Ns.teams3,
    bankState: bank,
    occupiedLeagueKeys: occupied
  });
  bank = l1Rot.bankState;

  assert.deepEqual(l1Rot.rotatedIn, ['AD Mérida', 'Ourense CF', 'CD Arenteiro']);
  assert.equal(l1Rot.teams2.length, comps.L1.teams2.length);
  assert.equal(l1Rot.teams3!.length, comps.L1.teams3.length);
  l1ExpectedOut.forEach((name) => {
    assert.equal(l1Rot.teams3!.some((t: any) => t.name === name), false);
    const bankEntry = bank.clubs.find((c) => c.name === name);
    assert.ok(bankEntry, `${name} should move into ES bank`);
    assert.equal(bankEntry?.targetLeague, 'ES');
  });

  // Bundesliga (L4) solo intercambia con su reserva DE
  const l4PrevSorted2 = sortStandings(comps.L4.teams2);
  const l4PrevSorted3 = sortStandings(comps.L4.teams3);
  const l4ExpectedOut = l4PrevSorted3.slice(-3).map((t: any) => t.name);
  const l4Ns = computeLeagueNewSeason(comps.L4)!;
  const l4Rot = rotateMiscelaneaBottom3WithBank({
    compId: 'L4',
    prevTeams1: comps.L4.teams,
    prevTeams2Sorted: l4PrevSorted2,
    prevTeams3Sorted: l4PrevSorted3,
    nextTeams1: l4Ns.teams,
    nextTeams2: l4Ns.teams2,
    nextTeams3: l4Ns.teams3,
    bankState: bank,
    occupiedLeagueKeys: occupied
  });
  bank = l4Rot.bankState;

  assert.deepEqual(l4Rot.rotatedIn, ['VfB Stuttgart II', 'B. Dortmund II', 'TSV Havelse']);
  assert.equal(l4Rot.teams2.length, comps.L4.teams2.length);
  assert.equal(l4Rot.teams3!.length, comps.L4.teams3.length);
  l4ExpectedOut.forEach((name) => {
    assert.equal(l4Rot.teams3!.some((t: any) => t.name === name), false);
    const bankEntry = bank.clubs.find((c) => c.name === name);
    assert.ok(bankEntry, `${name} should move into DE bank`);
    assert.equal(bankEntry?.targetLeague, 'DE');
  });

  assert.equal(bank.clubs.length, initialCount);
});

test('rotateMiscelaneaBottom3WithBank rotates bottom 3 of 3ª Div in L7 & L8 only with Miscelánea bank clubs', () => {
  const comps = getDefaultComps();
  ['L7', 'L8'].forEach((id) => {
    const c = comps[id];
    c.teams = c.teams.map((t: any, i: number) => ({ ...t, pts: 60 - i }));
    c.teams2 = c.teams2.map((t: any, i: number) => ({ ...t, pts: 60 - i }));
    c.teams3 = c.teams3.map((t: any, i: number) => ({ ...t, pts: 60 - i }));
  });

  const occupied = collectLeagueTeamNameKeys(comps);
  let bank = createCustom4thDivBank();
  const initialCount = bank.clubs.length;

  // Season 1 -> Season 2 for L7
  const l7PrevSorted2 = sortStandings(comps.L7.teams2);
  const l7PrevSorted3 = sortStandings(comps.L7.teams3);
  const l7ExpectedOut = l7PrevSorted3.slice(-3).map((t: any) => t.name);
  const l7Ns = computeLeagueNewSeason(comps.L7)!;
  const l7Rot = rotateMiscelaneaBottom3WithBank({
    compId: 'L7',
    prevTeams1: comps.L7.teams,
    prevTeams2Sorted: l7PrevSorted2,
    prevTeams3Sorted: l7PrevSorted3,
    nextTeams1: l7Ns.teams,
    nextTeams2: l7Ns.teams2,
    nextTeams3: l7Ns.teams3,
    bankState: bank,
    occupiedLeagueKeys: occupied
  });
  bank = l7Rot.bankState;

  assert.equal(l7Rot.rotatedIn.length, 3);
  assert.deepEqual(l7Rot.rotatedIn, ['Valletta FC', 'FC Santa Coloma', 'FC Differdange 03']);
  assert.equal(l7Rot.teams3!.length, comps.L7.teams3.length);
  l7ExpectedOut.forEach((name) => {
    assert.equal(l7Rot.teams3!.some((t: any) => t.name === name), false, `${name} should rotate out of L7 Div 3`);
    assert.equal(bank.clubs.some((c) => c.name === name), true, `${name} should move into bank`);
  });

  // Season 1 -> Season 2 for L8
  const l8PrevSorted2 = sortStandings(comps.L8.teams2);
  const l8PrevSorted3 = sortStandings(comps.L8.teams3);
  const l8ExpectedOut = l8PrevSorted3.slice(-3).map((t: any) => t.name);
  const l8Ns = computeLeagueNewSeason(comps.L8)!;
  const l8Rot = rotateMiscelaneaBottom3WithBank({
    compId: 'L8',
    prevTeams1: comps.L8.teams,
    prevTeams2Sorted: l8PrevSorted2,
    prevTeams3Sorted: l8PrevSorted3,
    nextTeams1: l8Ns.teams,
    nextTeams2: l8Ns.teams2,
    nextTeams3: l8Ns.teams3,
    bankState: bank,
    occupiedLeagueKeys: occupied
  });
  bank = l8Rot.bankState;

  assert.equal(l8Rot.rotatedIn.length, 3);
  assert.deepEqual(l8Rot.rotatedIn, ['FK Željezničar', 'B36 Tórshavn', 'Derry City FC']);
  assert.equal(l8Rot.teams3!.length, comps.L8.teams3.length);
  l8ExpectedOut.forEach((name) => {
    assert.equal(l8Rot.teams3!.some((t: any) => t.name === name), false, `${name} should rotate out of L8 Div 3`);
    assert.equal(bank.clubs.some((c) => c.name === name), true, `${name} should move into bank`);
  });

  assert.equal(bank.clubs.length, initialCount);
});

test('rotateMiscelaneaBottom3WithBank protects the active Career Mode club if it finishes in the bottom 3 (and supports legacy 2-div fallback)', () => {
  const comps = getDefaultComps();
  for (const id of ['L1', 'L7'] as const) {
    const c = comps[id];
    c.teams = c.teams.map((t: any, i: number) => ({ ...t, pts: 60 - i }));
    c.teams2 = c.teams2.map((t: any, i: number) => ({ ...t, pts: 60 - i }));
    c.teams3 = c.teams3.map((t: any, i: number) => ({ ...t, pts: 60 - i }));

    const sorted2 = sortStandings(c.teams2);
    const sorted3 = sortStandings(c.teams3);
    const careerLastPlaceClub = sorted3[sorted3.length - 1];
    const ns = computeLeagueNewSeason(c)!;
    const bank = saveClubBank(createCustom4thDivBank());

    const rot = rotateMiscelaneaBottom3WithBank({
      compId: id,
      prevTeams1: c.teams,
      prevTeams2Sorted: sorted2,
      prevTeams3Sorted: sorted3,
      nextTeams1: ns.teams,
      nextTeams2: ns.teams2,
      nextTeams3: ns.teams3,
      bankState: bank,
      occupiedLeagueKeys: collectLeagueTeamNameKeys(comps),
      protectedCareerTeamId: careerLastPlaceClub.id,
      protectedCareerTeamName: careerLastPlaceClub.name
    });

    assert.equal(
      rot.teams3!.some((t: any) => t.name === careerLastPlaceClub.name),
      true,
      `active Career Mode club must stay in ${id} Div 3 even if finishing last`
    );
    assert.equal(rot.rotatedOut.includes(careerLastPlaceClub.name), false);
    assert.equal(rot.rotatedIn.length, 3);
    assert.equal(rot.teams3!.length, c.teams3.length);
  }

  // Legacy 2-div fallback (no teams3)
  const legacyComps = getDefaultComps();
  delete legacyComps.L1.teams3;
  legacyComps.L1.teams = legacyComps.L1.teams.map((t: any, i: number) => ({ ...t, pts: 60 - i }));
  legacyComps.L1.teams2 = legacyComps.L1.teams2.map((t: any, i: number) => ({ ...t, pts: 60 - i }));
  const legacySorted2 = sortStandings(legacyComps.L1.teams2);
  const legacyNs = computeLeagueNewSeason(legacyComps.L1)!;
  const legacyRot = rotateMiscelaneaBottom3WithBank({
    compId: 'L1',
    prevTeams1: legacyComps.L1.teams,
    prevTeams2Sorted: legacySorted2,
    nextTeams1: legacyNs.teams,
    nextTeams2: legacyNs.teams2,
    bankState: createCustom4thDivBank(),
    occupiedLeagueKeys: collectLeagueTeamNameKeys(legacyComps)
  });
  assert.equal(legacyRot.teams2.length, legacyComps.L1.teams2.length);
  assert.deepEqual(legacyRot.rotatedIn, ['AD Mérida', 'Ourense CF', 'CD Arenteiro']);
});

test('All 18 Div-2 additions and all 186 Div-3 clubs have valid PNG crest logos in public/crests/', async () => {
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

  const div3Names = Object.values(PRESETS_3).flat().map((t) => t.name);
  assert.equal(div3Names.length, 186, 'PRESETS_3 must contain 186 clubs across all 10 leagues');

  const expectedClubs = [
    ...NEW_18_DIV2_CLUBS,
    ...div3Names,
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
    assert.ok(stat.size > 3000, `PNG crest ${pngPath} should be a valid non-empty image (got ${stat.size}B)`);
  }
});

test('Club Bank preserves uploaded PNG logoUrl and SVG crestStyle through storage and league swaps/rotations', () => {
  const storage = createMemoryStorage();
  const samplePng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

  const saved = saveClubBank(
    {
      version: CLUB_BANK_VERSION,
      autoRotateMisc: true,
      clubs: [
        {
          id: 'bank_custom_png',
          name: 'Atlético Cuarta PNG',
          code: 'ACP',
          att: 2,
          opp: 3,
          def: 2,
          color1: '#059669',
          color2: '#ffffff',
          targetLeague: 'ES',
          enabled: true,
          logoUrl: samplePng
        },
        {
          id: 'bank_custom_svg',
          name: 'Deportivo Vector',
          code: 'DVC',
          att: 2,
          opp: 2,
          def: 2,
          color1: '#1d4ed8',
          color2: '#facc15',
          targetLeague: 'ES',
          enabled: true,
          crestStyle: { shape: 'round', pattern: 'sash', symbol: 'crown' }
        }
      ]
    },
    storage
  );

  assert.equal(saved.clubs[0].logoUrl, samplePng);
  assert.equal(saved.clubs[1].crestStyle?.shape, 'round');
  assert.equal(saved.clubs[1].crestStyle?.symbol, 'crown');

  const reloaded = loadClubBank(storage);
  assert.equal(reloaded.clubs[0].logoUrl, samplePng);
  assert.equal(reloaded.clubs[1].crestStyle?.pattern, 'sash');

  const leagueTeamPng = bankEntryToLeagueTeam(reloaded.clubs[0], 901, 'ES');
  assert.equal(leagueTeamPng.logoUrl, samplePng);
  assert.equal(leagueTeamPng.isCustom, true);

  const returnedPng = teamToBankEntry(leagueTeamPng, 'ES');
  assert.equal(returnedPng?.logoUrl, samplePng);

  const leagueTeamSvg = bankEntryToLeagueTeam(reloaded.clubs[1], 902, 'ES');
  assert.deepEqual(leagueTeamSvg.crestStyle, { shape: 'round', pattern: 'sash', symbol: 'crown' });

  const returnedSvg = teamToBankEntry(leagueTeamSvg, 'ES');
  assert.deepEqual(returnedSvg?.crestStyle, { shape: 'round', pattern: 'sash', symbol: 'crown' });
});

