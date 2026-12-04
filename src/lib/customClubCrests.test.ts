import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CUSTOM_CLUB_BUDGET,
  buildCustomClubTeam,
  clearActiveCustomCrests,
  computeLogoTargetDimensions,
  getActiveCustomCrest,
  pickReplacementTargetForCustomClub,
  sanitizeCustomClubStats,
  syncActiveCustomCrestsFromComps
} from './customClubCrests';

test('sanitizeCustomClubStats enforces 2nd division caps and budget', () => {
  const capped = sanitizeCustomClubStats({ att: 5, opp: 5, def: 4 });
  assert.ok(capped.att <= 3 && capped.opp <= 3 && capped.def <= 3);
  assert.equal(capped.att + capped.opp + capped.def, CUSTOM_CLUB_BUDGET);

  const valid = sanitizeCustomClubStats({ att: 3, opp: 2, def: 2 });
  assert.deepEqual(valid, { att: 3, opp: 2, def: 2 });
});

test('pickReplacementTargetForCustomClub selects weakest club in teams2 and buildCustomClubTeam preserves slot id', () => {
  const teams2 = [
    { id: 101, name: 'Fuerte FC', att: 4, opp: 4, def: 3, pts: 0 },
    { id: 102, name: 'Medio FC', att: 3, opp: 3, def: 2, pts: 0 },
    { id: 103, name: 'Humilde FC', att: 2, opp: 2, def: 2, pts: 0 }
  ];
  const target = pickReplacementTargetForCustomClub(teams2);
  assert.equal(target?.id, 103);

  const founded = buildCustomClubTeam(target, {
    name: 'Real Nómada',
    code: 'RNM',
    compId: 'L1',
    att: 3,
    opp: 2,
    def: 2,
    color1: '#059669',
    color2: '#ffffff',
    logoUrl: 'data:image/webp;base64,AAA',
    crestStyle: { shape: 'classic', pattern: 'sash', symbol: 'crown' }
  });

  assert.equal(founded.id, 103);
  assert.equal(founded.name, 'Real Nómada');
  assert.equal(founded.code, 'RNM');
  assert.equal(founded.isCustom, true);
  assert.equal(founded.logoUrl, 'data:image/webp;base64,AAA');
  assert.equal(founded.crestStyle?.symbol, 'crown');
});

test('syncActiveCustomCrestsFromComps registers and isolates custom club crests by name', () => {
  clearActiveCustomCrests();
  const comps = {
    L1: {
      id: 'L1',
      teams: [],
      teams2: [
        {
          id: 50,
          name: 'Club Estrella',
          crestStyle: { shape: 'round', pattern: 'hoops', symbol: 'star' },
          logoUrl: null
        }
      ],
      teams3: [
        {
          id: 51,
          name: 'Club Tercera',
          crestStyle: { shape: 'modern', pattern: 'sash', symbol: 'crown' },
          logoUrl: null
        }
      ]
    }
  };
  syncActiveCustomCrestsFromComps(comps, [], {
    clubs: [
      {
        name: 'Banco PNG FC',
        logoUrl: 'data:image/png;base64,BBB',
        crestStyle: null
      },
      {
        name: 'Banco SVG FC',
        logoUrl: null,
        crestStyle: { shape: 'classic', pattern: 'cross', symbol: 'bolt' }
      }
    ]
  });
  const found = getActiveCustomCrest('club estrella');
  assert.equal(found?.crestStyle?.shape, 'round');
  assert.equal(found?.crestStyle?.pattern, 'hoops');
  const found3 = getActiveCustomCrest('club tercera');
  assert.equal(found3?.crestStyle?.shape, 'modern');
  assert.equal(found3?.crestStyle?.symbol, 'crown');
  assert.equal(getActiveCustomCrest('Banco PNG FC')?.logoUrl, 'data:image/png;base64,BBB');
  assert.equal(getActiveCustomCrest('Banco SVG FC')?.crestStyle?.symbol, 'bolt');

  syncActiveCustomCrestsFromComps({});
  assert.equal(getActiveCustomCrest('Club Estrella'), null);
  assert.equal(getActiveCustomCrest('Club Tercera'), null);
  assert.equal(getActiveCustomCrest('Banco PNG FC'), null);
});

test('computeLogoTargetDimensions preserves high resolution up to 256px and avoids upscaling smaller rasters', () => {
  // Large rectangular logo scales longest side down to 256 preserving aspect ratio
  assert.deepEqual(computeLogoTargetDimensions(1024, 512, 256, false), { drawW: 256, drawH: 128 });
  // Square 512x512 scales cleanly to 256x256
  assert.deepEqual(computeLogoTargetDimensions(512, 512, 256, false), { drawW: 256, drawH: 256 });
  // Small crisp 128x128 raster is kept at native 128x128 without blurring upscale
  assert.deepEqual(computeLogoTargetDimensions(128, 128, 256, false), { drawW: 128, drawH: 128 });
  // Vector SVG scales up crisply to 256px even if intrinsic viewBox is small
  assert.deepEqual(computeLogoTargetDimensions(32, 32, 256, true), { drawW: 256, drawH: 256 });
});
