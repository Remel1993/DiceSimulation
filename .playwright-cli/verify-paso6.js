async (page) => {
  const URL = 'http://localhost:3000/?autostart=1';
  const APP_ID = 'dice-football-hub-elite-v8';
  const errors = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });

  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);

  const enterBtn = page.getByRole('button', { name: /Entrar al Hub|Continuar|Comenzar/i }).first();
  if (await enterBtn.isVisible().catch(() => false)) {
    await enterBtn.click();
    await page.waitForTimeout(300);
  }

  // Ensure clean standalone C2 state
  await page.evaluate((appId) => {
    window.localStorage.removeItem(`${appId}_career`);
    const comps = JSON.parse(window.localStorage.getItem(`${appId}_comps`) || '{}');
    if (comps.C2) {
      comps.C2.matchday = 0;
      comps.C2.phase = 'groups';
      comps.C2.showWinner = false;
      comps.C2.bracket = null;
      comps.C2.history = [];
    }
    window.localStorage.setItem(`${appId}_comps`, JSON.stringify(comps));
  }, APP_ID);

  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);

  // Open Copa del Mundo (C2) -> Ajustes/Config
  await page.locator('button', { hasText: /Mundial/i }).first().click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: /Ajustes|Configurar/i }).first().click();
  await page.waitForTimeout(400);

  // 1) Substitute a country ("Madagascar" in AF) and verify code, tier, and groups updated on save
  await page.getByPlaceholder(/Escribe un país/i).fill('Madagascar');
  await page.getByRole('button', { name: 'CAF', exact: true }).click();
  await page.getByRole('button', { name: /Sustituir y Anexar Selección/i }).click();
  await page.waitForTimeout(350);

  await page.getByRole('button', { name: 'Guardar Cambios' }).click();
  await page.waitForTimeout(400);

  const afterSubState = await page.evaluate((appId) => {
    const comps = JSON.parse(window.localStorage.getItem(`${appId}_comps`) || '{}');
    const c2 = comps.C2 || {};
    const mad = (c2.teams || []).find((t) => t.name === 'Madagascar');
    const allGroupIds = (c2.groups || []).flatMap((g) => g.teamIds || []);
    return {
      teamCount: (c2.teams || []).length,
      groupCount: (c2.groups || []).length,
      madCode: mad?.code,
      madTier: mad?.tier,
      madInGroup: !!(mad && allGroupIds.includes(mad.id)),
      allGroupSizes: (c2.groups || []).map((g) => g.teamIds.length)
    };
  }, APP_ID);

  // 2) Delete 1 team -> check 31/32 & Save opens Deficit modal -> Close -> Re-add Islandia -> Sorteo por Bombos -> Asignar a Grupos
  await page.getByRole('button', { name: /Ajustes|Configurar/i }).first().click();
  await page.waitForTimeout(400);

  await page.locator('button[title="Eliminar selección"]').first().click();
  await page.waitForTimeout(300);
  const afterRemoveCount = await page.locator('h3', { hasText: /Selecciones Actuales/i }).textContent();

  await page.getByPlaceholder(/Escribe un país/i).fill('Islandia');
  await page.getByRole('button', { name: 'UEFA', exact: true }).click();
  await page.getByRole('button', { name: /Anexar Selección a la Copa/i }).click();
  await page.waitForTimeout(350);

  await page.getByRole('button', { name: /Sorteo por Bombos/i }).click();
  await page.waitForTimeout(350);
  await page.getByRole('button', { name: /Asignar a Grupos/i }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: '.playwright-cli/paso6-2-valid-draw.png', animations: 'disabled', timeout: 60000 });
  await page.getByRole('button', { name: /Confirmar y Guardar/i }).click();
  await page.waitForTimeout(250);
  await page.getByRole('button', { name: 'Guardar Cambios' }).click();
  await page.waitForTimeout(350);

  const afterAddState = await page.evaluate((appId) => {
    const comps = JSON.parse(window.localStorage.getItem(`${appId}_comps`) || '{}');
    const c2 = comps.C2 || {};
    const isl = (c2.teams || []).find((t) => t.name === 'Islandia');
    const allGroupIds = (c2.groups || []).flatMap((g) => g.teamIds || []);
    return {
      teamCount: (c2.teams || []).length,
      islCode: isl?.code,
      islTier: isl?.tier,
      islInGroup: !!(isl && allGroupIds.includes(isl.id))
    };
  }, APP_ID);

  // 3) Inject 10 SA teams into C2 in localStorage and verify Sorteo por Bombos displays amber drawWarning!
  await page.evaluate((appId) => {
    const comps = JSON.parse(window.localStorage.getItem(`${appId}_comps`) || '{}');
    const c2 = comps.C2;
    const saCountries = [
      'Argentina', 'Brasil', 'Uruguay', 'Colombia', 'Ecuador',
      'Chile', 'Paraguay', 'Perú', 'Venezuela', 'Bolivia'
    ];
    c2.teams = c2.teams.map((t, idx) =>
      idx < 10 ? { ...t, name: saCountries[idx], region: 'SA' } : t
    );
    window.localStorage.setItem(`${appId}_comps`, JSON.stringify(comps));
  }, APP_ID);

  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  await page.locator('button', { hasText: /Mundial/i }).first().click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: /Ajustes|Configurar/i }).first().click();
  await page.waitForTimeout(400);

  await page.getByRole('button', { name: /Sorteo por Bombos/i }).click();
  await page.waitForTimeout(350);
  await page.getByRole('button', { name: /Asignar a Grupos/i }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: '.playwright-cli/paso6-3-impossible-warning.png', animations: 'disabled', timeout: 60000 });

  const warningText = await page.locator('text=/No es matemáticamente posible separar confederaciones/i').textContent();

  return {
    afterSubState,
    afterRemoveCount,
    afterAddState,
    warningText,
    errors
  };
}
