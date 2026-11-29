import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatSignedDiff,
  computeCupPodium,
  computeCupTournamentStandings,
} from './finalizationStandings';

test('formatSignedDiff prefixes positive values with + and leaves zero/negative clean', () => {
  assert.equal(formatSignedDiff(10, 4), '+6');
  assert.equal(formatSignedDiff(3, 3), '0');
  assert.equal(formatSignedDiff(2, 7), '-5');
});

test('computeCupPodium resolves World Cup champion, runner-up, and 3rd place including penalties', () => {
  const teams = [
    { id: 1, name: 'Argentina' },
    { id: 2, name: 'Francia' },
    { id: 3, name: 'Croacia' },
    { id: 4, name: 'Marruecos' },
  ];
  const comp = {
    teams,
    bracket: {
      Semis: [
        { hId: 1, aId: 3, sh: 3, sa: 0 },
        { hId: 2, aId: 4, sh: 2, sa: 0 },
      ],
      TercerPuesto: [{ hId: 3, aId: 4, sh: 2, sa: 1 }],
      Final: [{ hId: 1, aId: 2, sh: 3, sa: 3, penH: 4, penA: 2 }],
    },
  };

  const podium = computeCupPodium(comp, 'C2');
  assert.equal(podium.champion?.name, 'Argentina');
  assert.equal(podium.runnerUp?.name, 'Francia');
  assert.equal(podium.thirdPlace?.name, 'Croacia');
  assert.equal(podium.finalScoreText, '3-3 (4-2 pen)');
  assert.equal(podium.thirdScoreText, '2-1');
});

test('computeCupTournamentStandings ranks knockout-only cup (Europa League) clubs by stage and aggregated history', () => {
  const teams = [
    { id: 1, name: 'Sevilla', p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 },
    { id: 2, name: 'Roma', p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 },
    { id: 3, name: 'Leverkusen', p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 },
    { id: 4, name: 'Juventus', p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 },
  ];
  const comp = {
    teams,
    bracket: {
      Semis: [
        { hId: 1, aId: 4, sh: 1, sa: 1, sh2: 2, sa2: 1 },
        { hId: 2, aId: 3, sh: 1, sa: 0, sh2: 0, sa2: 0 },
      ],
      Final: [{ hId: 1, aId: 2, sh: 1, sa: 1, penH: 4, penA: 1 }],
    },
    history: [
      { day: 'Semis (Ida)', results: [{ hId: 1, aId: 4, sh: 1, sa: 1 }, { hId: 2, aId: 3, sh: 1, sa: 0 }] },
      { day: 'Semis (Vuelta)', results: [{ hId: 4, aId: 1, sh: 1, sa: 2 }, { hId: 3, aId: 2, sh: 0, sa: 0 }] },
      { day: 'Gran Final', results: [{ hId: 1, aId: 2, sh: 1, sa: 1, penH: 4, penA: 1 }] },
    ],
  };

  const rows = computeCupTournamentStandings(comp, 'C3');
  assert.equal(rows.length, 4);
  assert.equal(rows[0].team.name, 'Sevilla');
  assert.equal(rows[0].stageLabel, 'Campeón');
  assert.equal(rows[0].played, 3);
  assert.equal(rows[0].gf, 4);
  assert.equal(rows[0].ga, 3);
  assert.equal(rows[0].gdText, '+1');

  assert.equal(rows[1].team.name, 'Roma');
  assert.equal(rows[1].stageLabel, 'Subcampeón');
  assert.equal(rows[2].stageLabel, 'Semifinales');
});
