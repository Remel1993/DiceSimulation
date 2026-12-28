import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hydrateKeysWithMigration,
  isIndexedDbAvailable,
  persistJsonHybrid,
  type IdBAdapter,
  type StorageLike
} from './idbStorage';

function createMemoryLs(initial: Record<string, string> = {}, failSet = false): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    store,
    getItem: (k) => (store.has(k) ? store.get(k)! : null),
    setItem: (k, v) => {
      if (failSet) throw new Error('QuotaExceededError');
      store.set(k, String(v));
    },
    removeItem: (k) => {
      store.delete(k);
    }
  };
}

function createMemoryIdb(initial: Record<string, string> = {}): IdBAdapter & { store: Map<string, string> } {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    store,
    async getMany(keys) {
      const out: Record<string, string | null> = {};
      for (const k of keys) out[k] = store.has(k) ? store.get(k)! : null;
      return out;
    },
    async setMany(entries) {
      for (const [k, v] of Object.entries(entries)) store.set(k, v);
      return true;
    }
  };
}

test('isIndexedDbAvailable returns false safely in Node environment', () => {
  assert.equal(isIndexedDbAvailable(), false);
});

test('hydrateKeysWithMigration prefers IndexedDB values and migrates missing localStorage keys', async () => {
  const ls = createMemoryLs({
    comps: '{"ls":true}',
    career: '{"manager":"Ana"}'
  });
  const idb = createMemoryIdb({
    comps: '{"idb":true,"fullHistory":true}'
  });

  const res = await hydrateKeysWithMigration(['comps', 'career', 'archive'], ls, idb);
  assert.deepEqual(res.fromIdbKeys, ['comps']);
  assert.deepEqual(res.migratedKeys, ['career']);
  assert.equal(res.values.comps, '{"idb":true,"fullHistory":true}');
  assert.equal(res.values.career, '{"manager":"Ana"}');
  assert.equal(res.values.archive, null);
  // Migrated key is now persisted in IDB without deleting localStorage backup
  assert.equal(idb.store.get('career'), '{"manager":"Ana"}');
  assert.equal(ls.store.get('career'), '{"manager":"Ana"}');
});

test('persistJsonHybrid writes full payload to IndexedDB even when localStorage throws QuotaExceededError', async () => {
  const fullWrites: Array<{ key: string; serialized: string }> = [];
  const ls = createMemoryLs({}, true);

  persistJsonHybrid(
    'dice_comps',
    { L1: { history: [1, 2, 3, 4] } },
    {
      localStorageValue: { L1: { history: [1] } },
      localStorageRef: ls,
      writeFn: async (k, s) => {
        fullWrites.push({ key: k, serialized: s });
        return true;
      }
    }
  );

  await Promise.resolve();
  assert.equal(fullWrites.length, 1);
  assert.equal(fullWrites[0].key, 'dice_comps');
  assert.equal(fullWrites[0].serialized, JSON.stringify({ L1: { history: [1, 2, 3, 4] } }));
});
