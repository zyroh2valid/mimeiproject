import { test, expect, boot, key, activeWs } from './helpers.js';

const advance = (page, duration) => page.evaluate(async secs => {
  for (let i = 0; i < Math.round(secs * 20); i++) {
    window.STEP(.05);
    await Promise.resolve();
  }
}, duration);
const photo = (page, name) => process.env.MIMEI_REVIEW &&
  page.screenshot({ path: `../Review/${name}.jpg`, quality: 95 });
const desk = page => page.evaluate(() => window.ossuary.desk());
const query = '?noboot&manual&fx=3&time=23:47';

test.use({ viewport: { width: 1920, height: 1080 } });

test('B3: the lamp opens Iris and the first handoff moves the light upstairs', async ({ page, errors }) => {
  await boot(page, { query });
  await page.waitForFunction(() => window.STEP && window.ossuary.desk().started);
  await advance(page, 2);
  await expect(page.locator('.lamp-readout')).toHaveCSS('opacity', '0');
  await photo(page, 'B3');
  await page.locator('#cr-sign').click();
  await advance(page, .2);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))));
  await advance(page, .3);
  await expect(page.locator('#leap.city-glass canvas')).toBeVisible();
  await photo(page, 'Glass');
  await advance(page, .8);
  await expect(page.locator('#st-scroll')).toBeFocused();
  await expect(page.locator('body[data-iris] #study .rd-outline')).toBeVisible();
  await photo(page, 'Iris');
  await page.evaluate(async () => {
    const { completeGoal } = await import('/src/core/state.js');
    const { GOALS } = await import('/src/data/course.js');
    GOALS['1.0'].forEach((_, i) => completeGoal('1.0', i));
  });
  await key(page, 'Alt+Digit1');
  await expect(page.locator('#desk')).toHaveAttribute('data-return', 'unit');
  await advance(page, 3);
  const home = await desk(page);
  expect(home.page.id).toBe('2.1');
  expect(home.world.lamps.cold.slice(0, 3)).toEqual([1, 0, 0]);
  expect(home.world.lamps.warm.slice(0, 3)).toEqual([0, 1, 0]);
  await photo(page, 'Handoff');
  expect(errors).toEqual([]);
});

test('First Light requires all twelve units and survives reloading the desk', async ({ page, errors }) => {
  await boot(page, { query });
  const last = await page.evaluate(async () => {
    const { writtenLessons, GOALS, GROUPS } = await import('/src/data/course.js');
    const lessons = writtenLessons(), id = lessons.at(-1).id;
    const goals = Object.fromEntries(lessons.map(l => [l.id, GOALS[l.id].map((_, i) => i)]));
    goals[id].pop();
    localStorage.setItem('ossuary-1', JSON.stringify({ mimei: 1, ws: 2, last: id, goals,
      unitsSeen: GROUPS.slice(0, -1).map(g => g.id), done: lessons.slice(0, -1).map(l => l.id) }));
    return id;
  });
  // A hash-only navigation would leave the first document's in-memory save active.
  await boot(page, { query: `${query}&final`, hash: `#/${last}` });
  await expect(page.locator('.rd-head')).toContainText(last);
  await page.waitForFunction(() => window.ossuary.desk().started);
  await expect(page.locator('.first-light')).toHaveCount(0);
  await page.evaluate(async id => {
    const { completeGoal } = await import('/src/core/state.js');
    const { GOALS } = await import('/src/data/course.js');
    completeGoal(id, GOALS[id].length - 1);
    (await import('/src/ui/window.js')).repaint();
  }, last);
  await page.locator('.st-end [data-act="desk"]').click();
  await expect(page.locator('#desk')).toHaveAttribute('data-return', 'course');
  await advance(page, 1.2);
  await expect(page.locator('.first-light')).toHaveCSS('opacity', '0');
  await advance(page, 4.5);
  expect(await activeWs(page)).toBe(1);
  await page.locator('.first-light').evaluate(el => el.decode());
  await expect(page.locator('.first-light')).toHaveCSS('opacity', '1');
  const world = (await desk(page)).world;
  expect(world.lamps.cold).toEqual(Array(12).fill(1));
  expect(world.lamps.warm).toEqual(Array(12).fill(0));
  await photo(page, 'First Light');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.reload();
  await page.waitForFunction(() => window.STEP && window.ossuary?.desk().started);
  await advance(page, 2);
  await expect(page.locator('.first-light')).toHaveCSS('opacity', '1');
  await expect(page.locator('.home-glass')).toHaveCount(0);
  expect((await desk(page)).world.here).toBe(-1);
  expect(errors).toEqual([]);
});
