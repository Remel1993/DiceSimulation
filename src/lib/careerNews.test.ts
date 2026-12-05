import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCareerNews } from './careerNews';

const mkTeam = (id: number, name: string, pts = 0, gf = 0, ga = 0, att = 3, opp = 3, def = 3) => ({
  id,
  name,
  pts,
  gf,
  ga,
  att,
  opp,
  def,
  color1: '#1d4ed8',
  color2: '#facc15',
  w: Math.floor(pts / 3),
  d: pts % 3,
  l: 0,
  p: 5
});

test('preseason career news includes spicy primicia and preview with dialogues', () => {
  const user = mkTeam(1, 'Villarreal', 0, 0, 0, 4, 4, 3);
  const rival = mkTeam(2, 'Valencia', 0, 0, 0, 4, 3, 3);
  const news = buildCareerNews({
    managerName: 'Carlos',
    team: user,
    comp: { id: 'L1', name: 'LaLiga', teams: [user, rival], matchday: 0, history: [] },
    standings: [user, rival],
    position: 1,
    expected: 6,
    rival,
    isHome: true,
    career: { manager: 'Carlos', div: 1, tier: 2, reputation: 25, seasonLog: [], compId: 'L1' },
    seasonState: { season: 1, currentWeek: 1 },
    isPreseasonWeek: true,
    leaguePlayed: 0
  });

  assert.ok(news.length >= 2, 'Expected at least 2 preseason news items');
  assert.ok(news.some(n => n.section === 'PRIMICIA'), 'Expected a PRIMICIA scoop');
  assert.ok(news.some(n => n.section === 'PREVIA'), 'Expected a PREVIA item');
  for (const item of news) {
    assert.ok(item.dialogues.length >= 1, `Expected dialogues on news item ${item.id}`);
    assert.ok(!item.title.includes('undefined') && !item.desc.includes('undefined'), 'No undefined text allowed');
  }
});

test('post-match derby win + league leader fall generates LO QUE PASÓ, PREVIA and PRIMICIA', () => {
  const rm = mkTeam(1, 'Real Madrid', 15, 12, 4, 5, 5, 4);
  const fcb = mkTeam(2, 'FC Barcelona', 14, 14, 6, 5, 5, 4);
  const atm = mkTeam(3, 'Atlético Madrid', 12, 10, 5, 4, 4, 4);
  const getafe = mkTeam(4, 'Getafe', 6, 4, 9, 2, 2, 3);

  const history = [
    {
      day: 6,
      results: [
        { hId: 1, aId: 2, sh: 3, sa: 1 }, // Real Madrid wins Clasico
        { hId: 4, aId: 3, sh: 2, sa: 0 }  // Upset: Getafe beats Atletico
      ]
    }
  ];

  const news = buildCareerNews({
    managerName: 'Míster Elite',
    team: rm,
    comp: {
      id: 'L1',
      name: 'LaLiga',
      teams: [rm, fcb, atm, getafe],
      matchday: 6,
      history
    },
    standings: [rm, fcb, atm, getafe],
    position: 1,
    expected: 2,
    rival: atm,
    isHome: false,
    career: {
      manager: 'Míster Elite',
      div: 1,
      tier: 4,
      reputation: 62,
      compId: 'L1',
      seasonLog: [{ rival: 'FC Barcelona', gf: 3, ga: 1, result: 'W' }]
    },
    seasonState: { season: 2, currentWeek: 8 },
    leaguePlayed: 6,
    activeInjury: { attr: 'att', label: 'ATAQUE' }
  });

  assert.ok(news.some(n => n.section === 'LO QUE PASÓ' && n.type === 'derby'), 'Expected derby recap');
  assert.ok(news.some(n => n.section === 'PREVIA' && n.type === 'derby'), 'Expected upcoming derby preview');
  assert.ok(news.some(n => n.section === 'VESTUARIO' && n.tag.includes('PARTE MÉDICO')), 'Expected injury scoop');
  assert.ok(news.some(n => n.section === 'PRIMICIA'), 'Expected PRIMICIA');
  assert.ok(news.every(n => n.dialogues.length >= 1 && n.dialogues.every(d => d.quote.length > 10)), 'Every card has rich dialogue quotes');
});

test('fired manager generates urgent PRIMICIA with rescue offers count', () => {
  const user = mkTeam(10, 'Elche CF', 4, 3, 14, 2, 2, 2);
  const rival = mkTeam(11, 'Levante UD', 12, 10, 6, 3, 3, 3);
  const news = buildCareerNews({
    managerName: 'Luis',
    team: user,
    comp: { id: 'L1', name: 'LaLiga', teams2: [rival, user], matchday2: 8, history2: [] },
    standings: [rival, user],
    position: 2,
    expected: 2,
    rival,
    career: {
      manager: 'Luis',
      div: 2,
      tier: 1,
      reputation: 12,
      fired: true,
      offers: [{ id: 'o1' }, { id: 'o2' }],
      seasonLog: [{ rival: 'Levante UD', gf: 0, ga: 3, result: 'L' }]
    },
    seasonState: { season: 1, currentWeek: 10 },
    leaguePlayed: 8
  });

  const firedNews = news.find(n => n.id.startsWith('scoop-fired-'));
  assert.ok(firedNews, 'Expected fired scoop');
  assert.ok(firedNews.desc.includes('2 propuestas'), 'Should reflect real offers count');
  assert.ok(firedNews.dialogues.length >= 2, 'Should include agent and manager dialogues');
});

test('allComps generates European league dethroning, champion in trouble, thrashings (golpeadas), and CL global news', () => {
  const user = mkTeam(1, 'Villarreal', 10, 8, 5, 4, 4, 3);
  const val = mkTeam(2, 'Valencia', 9, 7, 6, 4, 3, 3);

  // Premier League: Arsenal dethrones Man City (Man City lost 0-3 and drops from 1st)
  const ars = mkTeam(101, 'Arsenal', 12, 11, 3, 5, 4, 4);
  const mci = mkTeam(102, 'Manchester City', 10, 9, 6, 5, 5, 4);
  const che = mkTeam(103, 'Chelsea', 9, 8, 5, 4, 4, 4);
  const whu = mkTeam(104, 'West Ham', 4, 3, 9, 3, 2, 2);
  const premier = {
    id: 'L2',
    name: 'Premier League',
    type: 'league',
    matchday: 4,
    teams: [ars, mci, che, whu],
    history: [
      {
        day: 4,
        results: [
          { hId: 101, aId: 104, sh: 4, sa: 0 }, // 4-0 thrashing
          { hId: 103, aId: 102, sh: 2, sa: 0 }  // Chelsea beats City, Arsenal takes 1st
        ]
      }
    ],
    championsHistory: [{ season: 1, champion: { name: 'Manchester City', color1: '#60a5fa', color2: '#ffffff' } }]
  };

  // Serie A: Inter leads comfortably while reigning champion Napoli trails by 6 pts (and fallen giant Juventus near bottom)
  const int = mkTeam(201, 'Inter Milan', 15, 13, 2, 5, 5, 4);
  const mil = mkTeam(202, 'AC Milan', 11, 8, 5, 4, 4, 4);
  const nap = mkTeam(203, 'Napoli', 9, 6, 6, 4, 4, 4);
  const juv = mkTeam(204, 'Juventus', 2, 2, 10, 5, 4, 4);
  const lec = mkTeam(205, 'Lecce', 5, 4, 7, 2, 2, 2);
  const serieA = {
    id: 'L3',
    name: 'Serie A',
    type: 'league',
    matchday: 5,
    teams: [int, mil, nap, lec, juv],
    history: [
      {
        day: 5,
        results: [
          { hId: 201, aId: 204, sh: 4, sa: 1 }, // Inter 4-1 thrashing over Juve
          { hId: 202, aId: 203, sh: 1, sa: 0 }
        ]
      }
    ],
    championsHistory: [{ season: 1, champion: { name: 'Napoli', color1: '#0ea5e9', color2: '#ffffff' } }]
  };

  // Global Champions League with a big thrashing
  const psg = mkTeam(301, 'PSG', 6, 7, 1, 5, 5, 4);
  const bay = mkTeam(302, 'Bayern Munich', 0, 1, 5, 5, 5, 4);
  const clComp = {
    id: 'C1',
    phase: 'groups',
    matchday: 2,
    teams: [psg, bay],
    history: [{ day: 'J2 Grupos', results: [{ hId: 301, aId: 302, sh: 5, sa: 1 }] }]
  };

  const news = buildCareerNews({
    managerName: 'Carlos',
    team: user,
    comp: { id: 'L1', name: 'LaLiga', type: 'league', teams: [user, val], matchday: 4, history: [] },
    standings: [user, val],
    position: 1,
    expected: 6,
    rival: val,
    isHome: true,
    career: { manager: 'Carlos', div: 1, tier: 2, reputation: 35, seasonLog: [], compId: 'L1' },
    seasonState: { season: 2, currentWeek: 6 },
    leaguePlayed: 4,
    allComps: {
      L1: { id: 'L1', name: 'LaLiga', type: 'league', teams: [user, val], matchday: 4, history: [] },
      L2: premier,
      L3: serieA
    },
    clComp
  });

  const euroNews = news.filter(n => n.section === 'EUROPA');
  assert.ok(euroNews.length >= 3, `Expected at least 3 cross-European news items, got ${euroNews.length}`);
  assert.ok(euroNews.some(n => n.id.startsWith('euro-dethrone-L2') && n.title.includes('DESTRONA')), 'Expected Premier League dethroning headline');
  assert.ok(euroNews.some(n => n.leagueName === 'Serie A'), 'Expected Serie A coverage');
  assert.ok(euroNews.some(n => n.id.startsWith('euro-cup-global-cl') && n.title.includes('5-1')), 'Expected global Champions League thrashing headline');
  assert.ok(euroNews.every(n => n.dialogues.length >= 1), 'All European stories should have dialogues');
});

test('preseason European leagues surface previews for reigning champions', () => {
  const user = mkTeam(1, 'Elche CF', 0, 0, 0, 2, 2, 2);
  const rival = mkTeam(2, 'Levante UD', 0, 0, 0, 3, 3, 3);
  const bay = mkTeam(401, 'Bayern Munich', 0, 0, 0, 5, 5, 4);

  const news = buildCareerNews({
    managerName: 'Pepe',
    team: user,
    comp: { id: 'L1', name: 'LaLiga', type: 'league', teams2: [user, rival], matchday2: 0, history2: [] },
    standings: [user, rival],
    position: 1,
    expected: 8,
    rival,
    career: { manager: 'Pepe', div: 2, tier: 1, reputation: 15, seasonLog: [], compId: 'L1' },
    seasonState: { season: 2, currentWeek: 1 },
    isPreseasonWeek: true,
    leaguePlayed: 0,
    allComps: {
      L1: { id: 'L1', name: 'LaLiga', type: 'league', teams2: [user, rival], matchday2: 0, history2: [] },
      L4: {
        id: 'L4',
        name: 'Bundesliga',
        type: 'league',
        matchday: 0,
        teams: [bay],
        history: [],
        championsHistory: [{ season: 1, champion: { name: 'Bayern Munich' } }]
      }
    }
  });

  assert.ok(news.some(n => n.section === 'EUROPA' && n.leagueName === 'Bundesliga' && n.title.includes('Bayern Munich')), 'Expected Bundesliga preseason headline');
});

test('real getDefaultComps() without explicit .id fields produces 5 distinct European league stories', async () => {
  const { getDefaultComps } = await import('./knockoutEngine');
  const comps = getDefaultComps();
  const userComp = comps.L7;
  const user = userComp.teams2[0];
  const rival = userComp.teams2[1];

  const news = buildCareerNews({
    managerName: 'RealTester',
    team: user,
    comp: userComp,
    standings: userComp.teams2,
    position: 6,
    expected: 10,
    rival,
    career: { manager: 'RealTester', div: 2, tier: 1, reputation: 10, seasonLog: [], compId: 'L7' },
    seasonState: { season: 1, currentWeek: 1 },
    isPreseasonWeek: true,
    leaguePlayed: 0,
    allComps: comps,
    clComp: comps.C1,
    uelComp: comps.C3
  });

  const euroNews = news.filter(n => n.section === 'EUROPA');
  const uniqueLeagues = new Set(euroNews.map(n => n.leagueName).filter(Boolean));
  assert.equal(uniqueLeagues.size, 5, `Expected 5 distinct European leagues, got: ${[...uniqueLeagues].join(', ')}`);
  assert.ok(!uniqueLeagues.has('Miscelánea'), 'Should exclude the user own league L7');
});

test('climbing to 1st place generates dramatic primer lugar headline for the manager', () => {
  const user = mkTeam(1, 'Betis', 24, 18, 8, 4, 4, 3);
  const oldLeader = mkTeam(2, 'Atlético Madrid', 22, 16, 9, 4, 4, 4);
  const third = mkTeam(3, 'Sevilla', 19, 13, 10, 4, 3, 3);

  const news = buildCareerNews({
    managerName: 'Pellegrini',
    team: user,
    comp: {
      id: 'L1',
      name: 'LaLiga',
      teams: [user, oldLeader, third],
      matchday: 10,
      history: [
        {
          day: 10,
          results: [
            { hId: 1, aId: 3, sh: 3, sa: 0 }, // Betis gains +3 pts (was 21, 2nd) -> now 24 (1st)
            { hId: 2, aId: 3, sh: 0, sa: 1 }  // Atletico loses (was 22, 1st) -> stays 22 (2nd)
          ]
        }
      ]
    },
    standings: [user, oldLeader, third],
    position: 1,
    expected: 5,
    rival: third,
    career: { manager: 'Pellegrini', div: 1, tier: 2, reputation: 45, compId: 'L1', seasonLog: [{ rival: 'Sevilla', gf: 3, ga: 0, result: 'W' }] },
    seasonState: { season: 1, currentWeek: 12 },
    leaguePlayed: 10
  });

  const climbFirst = news.find(n => n.id.startsWith('career-climb-first-'));
  assert.ok(climbFirst, 'Expected career-climb-first news item');
  assert.ok(climbFirst.title.includes('PRIMER LUGAR'), 'Title should mention PRIMER LUGAR');
  assert.ok(climbFirst.title.includes('PELLEGRINI'), 'Title should highlight manager name');
  assert.equal(climbFirst.priority, 1);
});

test('2nd division team near promotion generates próximo para el ascenso drama', () => {
  const t1 = mkTeam(1, 'Levante', 45, 30, 12, 3, 3, 3);
  const t2 = mkTeam(2, 'Granada', 43, 28, 14, 3, 3, 3);
  const t3 = mkTeam(3, 'Elche', 41, 25, 16, 3, 3, 3);
  const user = mkTeam(4, 'Albacete', 40, 24, 15, 3, 3, 2);
  const t5 = mkTeam(5, 'Sporting', 36, 20, 18, 3, 2, 2);
  const t6 = mkTeam(6, 'Oviedo', 33, 18, 20, 2, 2, 2);

  const news = buildCareerNews({
    managerName: 'Rubén',
    team: user,
    comp: { id: 'L1', name: 'LaLiga', teams2: [t1, t2, t3, user, t5, t6], matchday2: 22, history2: [] },
    standings: [t1, t2, t3, user, t5, t6],
    position: 4,
    expected: 8,
    rival: t3,
    career: { manager: 'Rubén', div: 2, tier: 1, reputation: 22, compId: 'L1', seasonLog: [{ rival: 'Oviedo', gf: 2, ga: 1, result: 'W' }] },
    seasonState: { season: 1, currentWeek: 24 },
    leaguePlayed: 22
  });

  const nearPromo = news.find(n => n.id.startsWith('career-promo-near-'));
  assert.ok(nearPromo, 'Expected near promotion news item');
  assert.ok(nearPromo.title.includes('ASCENSO'), 'Title should mention ASCENSO');
  assert.ok(nearPromo.title.includes('1 pt(s)'), 'Title should mention exact 1 pt gap to promotion');
});

test('1st division team near relegation generates próximo al descenso drama', () => {
  const teams = Array.from({ length: 12 }, (_, idx) =>
    mkTeam(idx + 1, `Club ${idx + 1}`, 40 - idx * 2, 20 - idx, 10 + idx, 3, 3, 3)
  );
  // Rank 9 (safe, 24 pts) is 1 spot above rank 10 (relegCutoff for 12 teams = 10, 22 pts)
  const user = teams[8];
  const news = buildCareerNews({
    managerName: 'Javier',
    team: user,
    comp: { id: 'L1', name: 'LaLiga', teams, matchday: 20, history: [] },
    standings: teams,
    position: 9,
    expected: 8,
    rival: teams[9],
    career: { manager: 'Javier', div: 1, tier: 1, reputation: 18, compId: 'L1', seasonLog: [{ rival: 'Club 10', gf: 0, ga: 1, result: 'L' }] },
    seasonState: { season: 1, currentWeek: 22 },
    leaguePlayed: 20
  });

  const nearReleg = news.find(n => n.id.startsWith('career-releg-near-'));
  assert.ok(nearReleg, 'Expected near relegation news item');
  assert.ok(nearReleg.title.includes('PRÓXIMO AL DESCENSO'), 'Title should highlight proximity to relegation');
});

test('Paso 3.2: World Cup C2 career news uses totalRounds=7, real WC rival in PREVIA, and excludes league/relegation/Champions/contract noise', () => {
  const col = mkTeam(1, 'Colombia', 3, 2, 0, 4, 4, 4);
  const jap = mkTeam(2, 'Japón', 3, 3, 1, 4, 4, 3);
  const sen = mkTeam(3, 'Senegal', 0, 1, 3, 3, 3, 3);
  const pol = mkTeam(4, 'Polonia', 0, 0, 2, 3, 3, 3);
  const arg = mkTeam(5, 'Argentina', 3, 4, 0, 5, 5, 4);
  const ale = mkTeam(6, 'Alemania', 0, 0, 4, 5, 4, 4);

  const wcComp = {
    id: 'C2',
    name: 'Copa del Mundo',
    isWorldCup: true,
    phase: 'groups',
    matchday: 1,
    teams: [col, jap, sen, pol, arg, ale],
    groups: [
      { name: 'Grupo A', teamIds: [1, 2, 3, 4] },
      { name: 'Grupo B', teamIds: [5, 6] }
    ],
    history: [
      {
        day: 'J1 Grupos',
        results: [
          { hId: 1, aId: 4, sh: 2, sa: 0 },
          { hId: 5, aId: 6, sh: 4, sa: 0 }
        ]
      }
    ]
  };

  const news = buildCareerNews({
    managerName: 'Néstor',
    team: col,
    comp: wcComp,
    wcComp,
    isWorldCup: true,
    wcInfo: {
      phase: 'groups',
      phaseLabel: 'Fase de Grupos',
      alive: true,
      champion: false,
      eliminated: false,
      rivalTeam: jap,
      isHome: true
    },
    standings: [col, jap, sen, pol],
    position: 1,
    expected: 2,
    rival: jap,
    isHome: true,
    career: {
      manager: 'Néstor',
      compId: 'C2',
      teamId: 1,
      tier: 3,
      reputation: 58,
      contract: { yearsLeft: 1, totalYears: 2, expectedPos: 2 },
      seasonLog: [{ isWorldCup: true, phase: 'groups', rival: 'Polonia', gf: 2, ga: 0, result: 'W' }]
    },
    seasonState: { season: 1, currentWeek: 6 },
    isPreseasonWeek: false,
    leaguePlayed: 1,
    allComps: {
      L1: { id: 'L1', name: 'LaLiga', type: 'league', teams: [mkTeam(99, 'Real Madrid', 12, 10, 2)], matchday: 4, history: [] }
    }
  });

  const combinedText = news.map(n => `${n.title} ${n.desc} ${n.tag}`).join(' | ');
  assert.ok(!combinedText.includes('62'), 'Must not leak totalRounds=62 in WC mode');
  assert.ok(!/DESCENSO|ASCENSO|ÚLTIMO AÑO|LaLiga|CHAMPIONS/i.test(combinedText), 'Must not include club league, relegation, Champions or club contract headlines');
  const previa = news.find(n => n.section === 'PREVIA');
  assert.ok(previa, 'Expected WC PREVIA item');
  assert.ok(previa.title.includes('Japón') || previa.desc.includes('Japón'), 'Expected real WC group rival Japón in PREVIA');
  const worldNews = news.filter(n => n.section === 'EUROPA');
  assert.ok(worldNews.length >= 1, 'Expected Mundial panorama items in EUROPA bucket');
  assert.ok(worldNews.every(n => !n.leagueName || n.leagueName.includes('Copa del Mundo') || n.leagueName.includes('Grupo')), 'Panorama items must belong to Copa del Mundo');
});

test('Paso 3.2b: World Cup eliminated manager omits PREVIA and shows concentration scoop in preseason', () => {
  const col = mkTeam(1, 'Colombia', 3, 2, 4, 4, 4, 4);
  const jap = mkTeam(2, 'Japón', 7, 5, 2, 4, 4, 3);
  const wcComp = {
    id: 'C2',
    name: 'Copa del Mundo',
    isWorldCup: true,
    phase: 'Octavos',
    matchday: 3,
    teams: [col, jap],
    groups: [{ name: 'Grupo A', teamIds: [1, 2] }],
    history: []
  };

  const elimNews = buildCareerNews({
    managerName: 'Néstor',
    team: col,
    comp: wcComp,
    wcComp,
    isWorldCup: true,
    wcInfo: { phase: 'groups', phaseLabel: 'Fase de Grupos', alive: false, champion: false, eliminated: true },
    standings: [jap, col],
    position: 2,
    expected: 2,
    rival: jap,
    career: { manager: 'Néstor', compId: 'C2', teamId: 1, tier: 3, reputation: 50, seasonLog: [] },
    seasonState: { season: 1, currentWeek: 24 },
    leaguePlayed: 3
  });
  assert.equal(elimNews.some(n => n.section === 'PREVIA'), false, 'Eliminated WC team must not receive PREVIA');

  const preNews = buildCareerNews({
    managerName: 'Néstor',
    team: col,
    comp: wcComp,
    wcComp,
    isWorldCup: true,
    wcInfo: { phase: 'groups', phaseLabel: 'Fase de Grupos', alive: true, champion: false, eliminated: false, rivalTeam: jap },
    standings: [col, jap],
    position: 1,
    expected: 2,
    rival: jap,
    career: { manager: 'Néstor', compId: 'C2', teamId: 1, tier: 3, reputation: 50, seasonLog: [] },
    seasonState: { season: 1, currentWeek: 2 },
    isPreseasonWeek: true,
    leaguePlayed: 0
  });
  const preText = preNews.map(n => `${n.title} ${n.desc}`).join(' ');
  assert.ok(preText.includes('Semana 5') || preText.includes('Mundial'), 'Preseason WC scoop should reference Semana 5 / Mundial');
  assert.ok(!preText.includes('ESTRENAMOS LIGA'), 'Preseason WC scoop must not mention ESTRENAMOS LIGA');
});

test('board-driven press news varies by activeUltimatum, boardConfidence, boardMomentum, and ultimatum survival', () => {
  const user = mkTeam(1, 'Valencia', 14, 12, 16, 3, 3, 3);
  const rival = mkTeam(2, 'Villarreal', 22, 18, 10, 4, 4, 3);

  // 1. Active ultimatum generates urgent primicia with exact points needed
  const ultNews = buildCareerNews({
    managerName: 'Rubén',
    team: user,
    comp: { id: 'L1', name: 'LaLiga', teams: [rival, user], matchday: 12, history: [] },
    standings: [rival, user],
    position: 2,
    expected: 1,
    rival,
    career: {
      manager: 'Rubén',
      div: 1,
      tier: 3,
      reputation: 34,
      compId: 'L1',
      boardStrictness: 'implacable',
      activeUltimatum: { matchesTotal: 3, targetPoints: 6, pointsEarned: 1, matchesLeft: 2 },
      seasonLog: [{ rival: 'Villarreal', gf: 1, ga: 1, result: 'D' }]
    },
    boardConfidence: { score: 34, badge: 'En la cuerda floja' },
    seasonState: { season: 1, currentWeek: 14 },
    leaguePlayed: 12
  });
  const ultCard = ultNews.find(n => n.id.startsWith('scoop-active-ultimatum-'));
  assert.ok(ultCard, 'Expected active ultimatum primicia');
  assert.ok(ultCard.title.includes('5 pt') || ultCard.desc.includes('5 punto'), 'Should mention exact remaining points');
  assert.ok(ultCard.desc.includes('34%'), 'Should surface exact boardConfidence score');

  // 2. Negative board momentum generates boardroom tension card
  const frictionNews = buildCareerNews({
    managerName: 'Rubén',
    team: user,
    comp: { id: 'L1', name: 'LaLiga', teams: [rival, user], matchday: 12, history: [] },
    standings: [rival, user],
    position: 2,
    expected: 2,
    rival,
    career: {
      manager: 'Rubén',
      div: 1,
      tier: 3,
      reputation: 36,
      compId: 'L1',
      boardStrictness: 'exigente',
      boardMoraleMomentum: -3,
      seasonLog: [{ rival: 'Villarreal', gf: 2, ga: 1, result: 'W' }]
    },
    boardConfidence: { score: 48, badge: 'En la cuerda floja' },
    seasonState: { season: 1, currentWeek: 14 },
    leaguePlayed: 12
  });
  const frictionCard = frictionNews.find(n => n.id.startsWith('career-contract-'));
  assert.ok(frictionCard, 'Expected boardroom pulse card');
  assert.equal(frictionCard.type, 'crisis', 'Board friction should generate crisis boardroom coverage');
  assert.ok(frictionCard.desc.includes('48%') || frictionCard.title.includes('48%'));

  // 3. High board confidence + last contract year generates renewal backing card
  const backingNews = buildCareerNews({
    managerName: 'Rubén',
    team: user,
    comp: { id: 'L1', name: 'LaLiga', teams: [user, rival], matchday: 15, history: [] },
    standings: [user, rival],
    position: 1,
    expected: 2,
    rival,
    career: {
      manager: 'Rubén',
      div: 1,
      tier: 3,
      reputation: 64,
      compId: 'L1',
      contractStart: 1,
      contractSeasons: 1,
      boardStrictness: 'paciente',
      boardMoraleMomentum: 3,
      seasonLog: [{ rival: 'Villarreal', gf: 3, ga: 0, result: 'W' }]
    },
    boardConfidence: { score: 91, badge: 'Blindado' },
    seasonState: { season: 1, currentWeek: 17 },
    leaguePlayed: 15
  });
  const backingCard = backingNews.find(n => n.id.startsWith('career-contract-'));
  assert.ok(backingCard, 'Expected high-confidence renewal card');
  assert.ok(/RENOVACIÓN|RENOVAR|BLINDAJE/i.test(backingCard.title), `Expected renewal/shielding headline, got: ${backingCard.title}`);

  // 4. Surviving an ultimatum generates relief/truce boardroom card
  const survivedNews = buildCareerNews({
    managerName: 'Rubén',
    team: user,
    comp: { id: 'L1', name: 'LaLiga', teams: [rival, user], matchday: 16, history: [] },
    standings: [rival, user],
    position: 2,
    expected: 2,
    rival,
    career: {
      manager: 'Rubén',
      div: 1,
      tier: 3,
      reputation: 40,
      compId: 'L1',
      ultimatumCooldownUntilMatchday: 18,
      seasonLog: [{ rival: 'Villarreal', gf: 2, ga: 0, result: 'W' }]
    },
    boardConfidence: { score: 66, badge: 'En observación' },
    seasonState: { season: 1, currentWeek: 18 },
    leaguePlayed: 16
  });
  const survivedCard = survivedNews.find(n => n.id.startsWith('career-contract-'));
  assert.ok(survivedCard, 'Expected ultimatum-survived boardroom card');
  assert.ok(/ULTIMÁTUM|CRÉDITO RECUPERADO/i.test(survivedCard.title));
});





