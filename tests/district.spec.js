/* The district: workspaces 2 and 3 (moodboard/v11-district). A rail of glass tiles down the right
   edge: the hologram with real checkpoint counts, the man pages on workspace 3, and the one red
   sign. The reading pane makes room for it; the scripts drawer takes its place; a narrow screen
   has no rail at all. */
import { test, expect, boot, key, activeWs, study, scriptsOut, scriptsAway, expectTiled } from './helpers.js';

const district = page => page.evaluate(() => window.ossuary.district());

test.describe('the district', () => {
  test('workspace 2: the hologram counts real checkpoints and the pane makes room for the rail', async ({ page, errors }) => {
    await boot(page, { hash: '#/2.1' });
    const rail = page.locator('#district');
    await expect(rail).toBeVisible();
    await expect(rail.locator('.dz-pages')).toBeHidden();          // the man pages belong to workspace 3

    const d = await district(page);
    expect(d.shown).toBe(true);
    expect(d.cps).toBe(await page.evaluate(() => window.ossuary.cps()));
    expect(d.unit).toMatch(/^0 \/ \d+$/);
    await expect(rail.locator('.dz-holo')).toHaveAccessibleName(/^MIMEI\. 0 of 210 checkpoints reached in the course, 0 of \d+ in unit II · Variables\.$/);

    /* the pane and the rail do not overlap, and neither leaves the screen */
    const geo = (await study(page)).geo;
    expect(geo.rail).toBe(d.room);
    const box = await rail.boundingBox();
    expect(geo.px + geo.pw).toBeLessThanOrEqual(box.x - geo.g);
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width - geo.g + 1);

    /* the district's colour: aqua for the step you are on, here and nowhere on the desk */
    expect(await page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--lamp').trim())).toBe('#9ff3ef');
    await key(page, 'Alt+Digit1');
    expect(await page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--lamp').trim())).toBe('#ffb46b');
    await expect(rail).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('the sign opens the next lesson, and the scripts drawer takes the rail\'s place', async ({ page, errors }) => {
    await boot(page, { hash: '#/2.1' });
    const sign = page.locator('#district .dz-sign');
    await expect(sign).toHaveAccessibleName(/^next · 2\.2 Kinds of values 12 min/);

    await scriptsOut(page);
    await expect(page.locator('#district')).toBeHidden();
    await scriptsAway(page);
    await expect(page.locator('#district')).toBeVisible();

    await sign.click();
    await expect(page.locator('#study .rd-n')).toHaveText('2.2');
    await expect(sign).toHaveAccessibleName(/^next · 2\.3 /);
    expect(errors).toEqual([]);
  });

  test('workspace 3: the manual and the terminal tile beside the rail, the pages open man pages, the sign goes back to the lesson', async ({ page, errors }) => {
    await boot(page);
    await key(page, 'Alt+Digit3');
    const rail = page.locator('#district');
    await expect(rail).toBeVisible();
    await expectTiled(page, ['man', 'tty']);

    /* the windows stop short of the rail */
    const box = await rail.boundingBox();
    for (const id of ['man', 'tty']) {
      const w = await page.locator(`#win-${id}`).boundingBox();
      expect(w.x + w.width, `${id} right edge`).toBeLessThanOrEqual(box.x - 13);
    }

    const pages = rail.locator('.dz-pages button');
    expect(await pages.count()).toBe((await district(page)).pages);
    await pages.nth(2).click();
    await expect(pages.nth(2)).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('#win-man .man-doc h1')).toHaveText('Loops cheatsheet');
    /* the manual's own keys keep the list in step */
    await page.locator('#win-man').click();
    await expect(page.locator('#win-man .man-doc h1')).toHaveText('Loops cheatsheet');

    await expect(rail.locator('.dz-sign')).toHaveAccessibleName(/^begin · 1\.0 Set up Roblox Studio/);
    await rail.locator('.dz-sign').click();
    expect(await activeWs(page)).toBe(2);
    await expect(page.locator('#study .rd-n')).toHaveText('1.0');
    expect(errors).toEqual([]);
  });

  test('a reached checkpoint shows on the hologram, and Ice is the same district by day', async ({ page, errors }) => {
    await page.addInitScript(() => {
      if (!localStorage.getItem('ossuary-1')) localStorage.setItem('ossuary-1', JSON.stringify({ done: ['1.0'], goals: { '1.0': [0, 1, 2], '2.1': [0] } }));
    });
    await boot(page, { query: '?noboot&scene=ice', hash: '#/2.1' });
    const d = await district(page);
    expect(d.cps).toBe(4);
    expect(d.unit).toMatch(/^1 \/ \d+$/);
    expect(await page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--lamp').trim())).toBe('#0b6f74');
    expect(errors).toEqual([]);
  });

  test('a screen under 1240px has no rail and the pane is centred as before', async ({ page, errors }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await boot(page, { hash: '#/2.1' });
    await expect(page.locator('#district')).toBeHidden();
    const geo = (await study(page)).geo;
    expect(geo.rail).toBe(0);
    expect(geo.px).toBe(Math.round((1200 - geo.pw) / 2));
    expect(errors).toEqual([]);
  });
});
