async (page) => {
  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => {
    pageErrors.push(String(err));
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('http://localhost:3000/?autostart=1', { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);

  // Dismiss welcome/continue splash if present
  const enterHubBtn = page.getByRole('button', { name: /Entrar al Hub|Continuar|Comenzar/i }).first();
  if (await enterHubBtn.isVisible().catch(() => false)) {
    await enterHubBtn.click();
    await page.waitForTimeout(300);
  }

  // =========================================================
  // JOURNEY 1 (PASO 5.1): Standalone C2 "Todo" at Week 5 stops cleanly at Week 6
  // =========================================================
  await page.evaluate(() => {
    window.localStorage.removeItem('dice-football-hub-elite-v8_career');
    const comps = JSON.parse(window.localStorage.getItem('dice-football-hub-elite-v8_comps') || '{}');
    if (comps.C2) {
      comps.C2.matchday = 0;
      comps.C2.phase = 'groups';
      comps.C2.showWinner = false;
      comps.C2.bracket = null;
      comps.C2.history = [];
    }
    window.localStorage.setItem('dice-football-hub-elite-v8_comps', JSON.stringify(comps));
    window.localStorage.setItem(
      'dice-football-hub-elite-v8_season',
      JSON.stringify({ season: 1, currentWeek: 5, globalMatchday: 3, phase: 'leagues' })
    );
  });

  await page.goto('http://localhost:3000/?autostart=1', { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);

  await page.locator('button', { hasText: /Mundial/i }).first().click();
  await page.waitForTimeout(300);

  const todoBtn = page.getByRole('button', { name: /^Todo$/i }).first();
  const todoVisibleAtW5 = await todoBtn.isVisible();
  if (!todoVisibleAtW5) {
    throw new Error('Expected Todo button visible in C2 at Week 5');
  }
  await todoBtn.click();

  // Wait enough time for 420ms interval + any potential runaway extra ticks if buggy
  await page.waitForTimeout(1800);

  const j1State = await page.evaluate(() => {
    const comps = JSON.parse(window.localStorage.getItem('dice-football-hub-elite-v8_comps') || '{}');
    const season = JSON.parse(window.localStorage.getItem('dice-football-hub-elite-v8_season') || '{}');
    return {
      c2Matchday: comps.C2?.matchday,
      c2Phase: comps.C2?.phase,
      c2ShowWinner: comps.C2?.showWinner,
      currentWeek: season?.currentWeek,
      bodyText: document.body.innerText
    };
  });

  const pararVisibleAfterStop = await page.getByRole('button', { name: /Parar/i }).isVisible().catch(() => false);
  const offWeekTextVisible = j1State.bodyText.includes('Semana sin partidos de Copa del Mundo') || j1State.bodyText.includes('Sem. 13');

  if (j1State.c2Matchday !== 1 || j1State.currentWeek !== 6 || j1State.c2Phase !== 'groups' || pararVisibleAfterStop) {
    throw new Error(`PASO 5.1 failed: ${JSON.stringify({ ...j1State, pararVisibleAfterStop, offWeekTextVisible, bodyText: undefined })}`);
  }

  await page.screenshot({
    path: '.playwright-cli/paso5-1-c2-week6.png',
    animations: 'disabled'
  });

  // =========================================================
  // JOURNEY 2 (PASO 5.2): Protect active C2 careerTeam ("Bolivia", 4/4/4) across handleTotalReset('C2') & reroll
  // =========================================================
  await page.evaluate(() => {
    const comps = JSON.parse(window.localStorage.getItem('dice-football-hub-elite-v8_comps') || '{}');
    const c2Teams = (comps.C2?.teams || []).map((t) => ({ ...t }));
    let bolivia = c2Teams.find((t) => t.name === 'Bolivia');
    if (!bolivia && c2Teams.length >= 32) {
      bolivia = {
        ...c2Teams[31],
        name: 'Bolivia',
        code: 'BOL',
        color1: '#007934',
        color2: '#d52b1e',
        isFlag: true,
        region: 'SA',
        wcPot: 4
      };
      c2Teams[31] = bolivia;
    }
    bolivia.att = 4;
    bolivia.opp = 4;
    bolivia.def = 4;
    bolivia.p = 3;
    bolivia.w = 1;
    bolivia.d = 1;
    bolivia.l = 1;
    bolivia.gf = 4;
    bolivia.ga = 4;
    bolivia.pts = 4;

    comps.C2 = {
      ...comps.C2,
      teams: c2Teams,
      phase: 'Terminado',
      matchday: 8,
      showWinner: false,
      careerTeamId: bolivia.id,
      careerTeamName: 'Bolivia',
      userTeamId: bolivia.id,
      bracket: {
        ...(comps.C2?.bracket || {}),
        Final: [{ id: 'F1', hId: c2Teams[0].id, aId: c2Teams[1].id, sh: 2, sa: 1, penH: null, penA: null }]
      }
    };
    window.localStorage.setItem('dice-football-hub-elite-v8_comps', JSON.stringify(comps));
    window.localStorage.setItem(
      'dice-football-hub-elite-v8_season',
      JSON.stringify({ season: 1, currentWeek: 5, globalMatchday: 3, phase: 'leagues' })
    );
    window.localStorage.setItem(
      'dice-football-hub-elite-v8_career',
      JSON.stringify({
        active: true,
        managerName: 'Mister Test',
        compId: 'C2',
        div: 1,
        teamId: bolivia.id,
        teamName: 'Bolivia',
        tier: 3,
        reputation: 45,
        seasonStartReputation: 40,
        pe: 12,
        baseDist: { att: 4, opp: 4, def: 4 },
        tactic: { att: 4, opp: 4, def: 4 },
        season: 1,
        joinedSeason: 1,
        joinedMatchday: 0,
        boardStrictness: 'normal',
        seasonLog: []
      })
    );
  });

  await page.goto('http://localhost:3000/?autostart=1', { waitUntil: 'networkidle' });
  await page.waitForTimeout(350);

  await page.locator('button', { hasText: /Mundial/i }).first().click();
  await page.waitForTimeout(300);

  const newWcBtn = page.getByRole('button', { name: /Iniciar Nueva Copa del Mundo/i }).first();
  if (!(await newWcBtn.isVisible().catch(() => false))) {
    throw new Error('Expected Iniciar Nueva Copa del Mundo button visible');
  }
  await newWcBtn.click();
  await page.waitForTimeout(450);

  const afterReset = await page.evaluate(() => {
    const comps = JSON.parse(window.localStorage.getItem('dice-football-hub-elite-v8_comps') || '{}');
    const career = JSON.parse(window.localStorage.getItem('dice-football-hub-elite-v8_career') || '{}');
    const c2 = comps.C2 || {};
    const bol = (c2.teams || []).find((t) => t.name === 'Bolivia');
    return {
      teamsCount: (c2.teams || []).length,
      groupsCount: (c2.groups || []).length,
      matchday: c2.matchday,
      phase: c2.phase,
      bolivia: bol ? { id: bol.id, name: bol.name, att: bol.att, opp: bol.opp, def: bol.def, p: bol.p, pts: bol.pts } : null,
      c2CareerTeamId: c2.careerTeamId,
      c2CareerTeamName: c2.careerTeamName,
      c2UserTeamId: c2.userTeamId,
      careerTeamId: career.teamId,
      careerTeamName: career.teamName
    };
  });

  if (
    !afterReset.bolivia ||
    afterReset.bolivia.att !== 4 ||
    afterReset.bolivia.opp !== 4 ||
    afterReset.bolivia.def !== 4 ||
    afterReset.c2CareerTeamId !== afterReset.bolivia.id ||
    afterReset.c2UserTeamId !== afterReset.bolivia.id ||
    afterReset.careerTeamId !== afterReset.bolivia.id ||
    afterReset.c2CareerTeamName !== 'Bolivia'
  ) {
    throw new Error(`PASO 5.2 reset protection failed: ${JSON.stringify(afterReset)}`);
  }

  // Test wc-reroll-draw-btn protection as well
  const rerollBtn = page.getByTestId('wc-reroll-draw-btn');
  await rerollBtn.click();
  await page.waitForTimeout(450);

  const afterReroll = await page.evaluate(() => {
    const comps = JSON.parse(window.localStorage.getItem('dice-football-hub-elite-v8_comps') || '{}');
    const career = JSON.parse(window.localStorage.getItem('dice-football-hub-elite-v8_career') || '{}');
    const c2 = comps.C2 || {};
    const bol = (c2.teams || []).find((t) => t.name === 'Bolivia');
    return {
      bolivia: bol ? { id: bol.id, name: bol.name, att: bol.att, opp: bol.opp, def: bol.def } : null,
      c2CareerTeamId: c2.careerTeamId,
      c2CareerTeamName: c2.careerTeamName,
      c2UserTeamId: c2.userTeamId,
      careerTeamId: career.teamId,
      careerTeamName: career.teamName
    };
  });

  if (
    !afterReroll.bolivia ||
    afterReroll.bolivia.att !== 4 ||
    afterReroll.c2CareerTeamId !== afterReroll.bolivia.id ||
    afterReroll.c2UserTeamId !== afterReroll.bolivia.id ||
    afterReroll.careerTeamId !== afterReroll.bolivia.id
  ) {
    throw new Error(`PASO 5.2 reroll protection failed: ${JSON.stringify(afterReroll)}`);
  }

  await page.screenshot({
    path: '.playwright-cli/paso5-2-c2-protected.png',
    animations: 'disabled'
  });

  return {
    paso51: {
      todoVisibleAtW5,
      c2Matchday: j1State.c2Matchday,
      c2Phase: j1State.c2Phase,
      currentWeek: j1State.currentWeek,
      pararVisibleAfterStop,
      offWeekTextVisible
    },
    paso52: {
      afterReset,
      afterReroll
    },
    consoleErrors,
    pageErrors
  };
}
