import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTIVE_SLOT_KEY,
  CUSTOM_TEAM_OVERRIDES_KEY,
  SAVE_SLOTS_KEY,
  applyTeamOverridesToComps,
  buildSlotSummaries,
  createEmptyRegistry,
  deleteSlotInRegistry,
  findFirstFreeSlotId,
  getTeamOverrideKey,
  hasAnyOccupiedSlot,
  loadActiveSlotId,
  loadCustomTeamOverrides,
  loadSaveSlotsRegistry,
  persistSaveSlotsRegistry,
  reconcileTeamOverridesInComps,
  saveActiveSlotId,
  saveCustomTeamOverrides,
  saveSlotInRegistry,
  type SaveSlotSnapshot
} from './saveSlots';
import { APP_ID, DEFAULT_SEASON_STATE } from './leagueEngine';

function createMemoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem(key: string) {
      return data.has(key) ? data.get(key)! : null;
    },
    setItem(key: string, value: string) {
      data.set(key, String(value));
    },
    removeItem(key: string) {
      data.delete(key);
    }
  };
}

const makeSnapshot = (slotId: 1 | 2 | 3, overrides: Partial<SaveSlotSnapshot> = {}): SaveSlotSnapshot => ({
  slotId,
  name: `Partida ${slotId}`,
  updatedAt: 1700000000000 + slotId,
  comps: {
    L1: {
      id: 'L1',
      name: 'LaLiga',
      type: 'league',
      teams: [{ id: 1, name: 'Real Madrid', att: 5, opp: 5, def: 4, color1: '#ffffff', color2: '#facc15' }],
      teams2: [],
      matchday: 0,
      history: []
    }
  },
  seasonState: { ...DEFAULT_SEASON_STATE },
  archive: [],
  career: { active: false },
  pastCareers: [],
  palmares: [],
  ...overrides
});

test('empty registry reports all 3 slots free and empty summaries', () => {
  const reg = createEmptyRegistry();
  assert.equal(findFirstFreeSlotId(reg), 1);
  assert.equal(hasAnyOccupiedSlot(reg), false);
  const summaries = buildSlotSummaries(reg);
  assert.equal(summaries.length, 3);
  assert.deepEqual(
    summaries.map((s) => ({ id: s.slotId, empty: s.isEmpty })),
    [
      { id: 1, empty: true },
      { id: 2, empty: true },
      { id: 3, empty: true }
    ]
  );
});

test('saveSlotInRegistry and deleteSlotInRegistry manage up to 3 independent slots', () => {
  let reg = createEmptyRegistry();
  reg = saveSlotInRegistry(reg, makeSnapshot(1, { seasonState: { season: 2, currentWeek: 10, globalMatchday: 8, phase: 'leagues' } }));
  assert.equal(findFirstFreeSlotId(reg), 2);
  assert.equal(hasAnyOccupiedSlot(reg), true);

  reg = saveSlotInRegistry(reg, makeSnapshot(2, { career: { active: true, manager: 'Carlos', compId: 'L1', teamId: 1, div: 1, morale: 86 } }));
  assert.equal(findFirstFreeSlotId(reg), 3);

  reg = saveSlotInRegistry(reg, makeSnapshot(3));
  assert.equal(findFirstFreeSlotId(reg), null);

  const summaries = buildSlotSummaries(reg);
  assert.equal(summaries[0].isEmpty, false);
  assert.equal(summaries[0].season, 2);
  assert.equal(summaries[0].currentWeek, 10);
  assert.equal(summaries[0].careerMorale, null);
  assert.equal(summaries[1].careerActive, true);
  assert.equal(summaries[1].careerManager, 'Carlos');
  assert.equal(summaries[1].careerTeamName, 'Real Madrid');
  assert.equal(summaries[1].careerIsFlag, false);
  assert.equal(summaries[1].careerMorale, 86);

  reg = saveSlotInRegistry(
    reg,
    makeSnapshot(3, {
      comps: {
        C2: {
          id: 'C2',
          name: 'Copa del Mundo',
          type: 'cup',
          isWorldCup: true,
          teams: [{ id: 101, name: 'Argentina', att: 5, opp: 5, def: 4, color1: '#75aadb', color2: '#ffffff', isFlag: true }],
          teams2: []
        }
      },
      career: { active: true, manager: 'Lionel', compId: 'C2', teamId: 101, div: 1, morale: 92 }
    })
  );
  const wcSummaries = buildSlotSummaries(reg);
  assert.equal(wcSummaries[2].careerActive, true);
  assert.equal(wcSummaries[2].careerTeamName, 'Argentina');
  assert.equal(wcSummaries[2].careerIsFlag, true);

  reg = deleteSlotInRegistry(reg, 2);
  assert.equal(findFirstFreeSlotId(reg), 2);
  assert.equal(buildSlotSummaries(reg)[1].isEmpty, true);
  assert.equal(buildSlotSummaries(reg)[1].careerIsFlag, false);
  assert.equal(buildSlotSummaries(reg)[1].careerMorale, null);
});

test('persistSaveSlotsRegistry and loadSaveSlotsRegistry roundtrip cleanly', () => {
  const storage = createMemoryStorage();
  let reg = createEmptyRegistry();
  reg = saveSlotInRegistry(reg, makeSnapshot(2, { seasonState: { season: 4, currentWeek: 22, globalMatchday: 19, phase: 'leagues' } }));
  persistSaveSlotsRegistry(reg, storage);
  saveActiveSlotId(2, storage);

  const loaded = loadSaveSlotsRegistry(storage);
  assert.equal(loadActiveSlotId(storage), 2);
  assert.equal(loaded.slots[1], undefined);
  assert.equal(loaded.slots[2]?.seasonState.season, 4);
  assert.equal(loaded.slots[2]?.seasonState.currentWeek, 22);
  assert.ok(storage.getItem(SAVE_SLOTS_KEY));
  assert.equal(storage.getItem(ACTIVE_SLOT_KEY), '2');
});

test('legacy progress auto-migrates into slot 1 when registry does not yet exist', () => {
  const storage = createMemoryStorage();
  storage.setItem(
    `${APP_ID}_comps`,
    JSON.stringify({
      L1: { id: 'L1', name: 'LaLiga', type: 'league', matchday: 5, teams: [], teams2: [], history: [] }
    })
  );
  storage.setItem(
    `${APP_ID}_season`,
    JSON.stringify({ season: 2, currentWeek: 6, globalMatchday: 6, phase: 'leagues' })
  );

  const loaded = loadSaveSlotsRegistry(storage);
  assert.equal(loaded.slots[1]?.seasonState.season, 2);
  assert.equal(loaded.slots[1]?.seasonState.currentWeek, 6);
  assert.equal(findFirstFreeSlotId(loaded), 2);
});

test('fresh install with no progress starts with all 3 slots empty', () => {
  const storage = createMemoryStorage();
  storage.setItem(
    `${APP_ID}_comps`,
    JSON.stringify({
      L1: { id: 'L1', name: 'LaLiga', type: 'league', matchday: 0, teams: [], teams2: [], history: [] }
    })
  );
  storage.setItem(`${APP_ID}_season`, JSON.stringify({ ...DEFAULT_SEASON_STATE }));

  const loaded = loadSaveSlotsRegistry(storage);
  assert.equal(hasAnyOccupiedSlot(loaded), false);
  assert.equal(findFirstFreeSlotId(loaded), 1);
});

test('custom team overrides persist, apply, and revert cleanly to base stats (including 3rd division)', () => {
  const storage = createMemoryStorage();
  const key = getTeamOverrideKey('L1', 1, 'Real Madrid');
  const key3 = getTeamOverrideKey('L1', 3, 'Real Murcia');
  const prevOverrides = {
    [key]: { att: 9, opp: 2, def: 1, color1: '#112233', color2: '#aabbcc' },
    [key3]: { att: 4, opp: 3, def: 3, color1: '#990000', color2: '#ffffff' }
  };
  saveCustomTeamOverrides(prevOverrides, storage);

  const loadedOverrides = loadCustomTeamOverrides(storage);
  assert.ok(storage.getItem(CUSTOM_TEAM_OVERRIDES_KEY));
  const defaultComps = {
    L1: {
      id: 'L1',
      teams: [{ id: 1, name: 'Real Madrid', att: 5, opp: 5, def: 4, color1: '#ffffff', color2: '#facc15' }],
      teams2: [],
      teams3: [{ id: 201, name: 'Real Murcia', att: 3, opp: 2, def: 2, color1: '#cb3524', color2: '#ffffff' }]
    }
  };
  const updated = applyTeamOverridesToComps(defaultComps, loadedOverrides);
  assert.equal(updated.L1.teams[0].att, 5); // clamped to max 5
  assert.equal(updated.L1.teams[0].opp, 2);
  assert.equal(updated.L1.teams[0].def, 1);
  assert.equal(updated.L1.teams[0].color1, '#112233');
  assert.equal(updated.L1.teams3[0].att, 4);
  assert.equal(updated.L1.teams3[0].color1, '#990000');

  const reverted = reconcileTeamOverridesInComps(updated, prevOverrides, {}, defaultComps);
  assert.equal(reverted.L1.teams[0].att, 5);
  assert.equal(reverted.L1.teams[0].opp, 5);
  assert.equal(reverted.L1.teams[0].def, 4);
  assert.equal(reverted.L1.teams[0].color1, '#ffffff');
  assert.equal(reverted.L1.teams3[0].att, 3);
  assert.equal(reverted.L1.teams3[0].color1, '#cb3524');
});
