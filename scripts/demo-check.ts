// Browser walkthrough of the demo script. Requires `npm run dev` to be running.
// Usage: npm run demo:check   (REDUCED_MOTION=1 emulates prefers-reduced-motion; SCREENSHOT_DIR overrides the output folder)
import { chromium, type Page, type Locator } from 'playwright';
import { execSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';

const BASE = process.env.BASE_URL ?? 'http://localhost:5173';
const SHOTS = process.env.SCREENSHOT_DIR ?? 'docs/screenshots';
const REDUCED = process.env.REDUCED_MOTION === '1';
const TIMEOUT = 8000;
const TOTAL_STEPS = 9;

const consoleErrors: string[] = [];
const results: Array<{ step: string; ok: boolean; detail?: string }> = [];
let shotIndex = 0;

function seed(): void {
  execSync('npm run seed', { stdio: 'pipe' });
}

async function visible(locator: Locator, what: string): Promise<void> {
  try {
    await locator.first().waitFor({ state: 'visible', timeout: TIMEOUT });
  } catch {
    throw new Error(`Expected to see: ${what}`);
  }
}

async function shot(page: Page, name: string): Promise<void> {
  shotIndex += 1;
  const file = `${SHOTS}/${String(shotIndex).padStart(2, '0')}-${name}.png`;
  await page.waitForTimeout(800); // let ring/bar transitions settle
  await page.screenshot({ path: file });
}

async function step(name: string, fn: () => Promise<void>): Promise<void> {
  try {
    await fn();
    results.push({ step: name, ok: true });
    console.log(`  ✓ ${name}`);
  } catch (err) {
    const detail = err instanceof Error ? err.message.split('\n')[0] : String(err);
    results.push({ step: name, ok: false, detail });
    console.log(`  ✗ ${name}: ${detail}`);
    throw err;
  }
}

const miniBar = (page: Page) => page.locator('a[href="/goals"][aria-label*="goal"]');
const routeThumbs = (scope: Page | Locator) => scope.locator('svg[aria-label^="Route map for"]');

// At least one route thumbnail with a real polyline, start and finish dots.
async function assertRoutes(scope: Page | Locator, where: string): Promise<void> {
  await visible(routeThumbs(scope), `route thumbnail on ${where}`);
  const thumb = routeThumbs(scope).first();
  const points = (await thumb.locator('polyline[data-route]').getAttribute('points')) ?? '';
  if (points.split(' ').length < 2) throw new Error(`route polyline on ${where} has no points`);
  if ((await thumb.locator('circle').count()) !== 2) throw new Error(`route on ${where} is missing start/finish dots`);
}

// A generated 800x600 JPEG so the check doesn't depend on a file in the repo.
async function makeTestPhoto(page: Page): Promise<Buffer> {
  await page.setViewportSize({ width: 800, height: 600 });
  await page.setContent(`<body style="margin:0;height:600px;background:linear-gradient(160deg,#87b5e5 0%,#f4c27a 55%,#5d8a4e 56%,#2f5d2a 100%)">
    <div style="position:absolute;left:0;right:0;top:330px;height:40px;background:#c9b48f;transform:skewY(-4deg)"></div></body>`);
  return page.screenshot({ type: 'jpeg', quality: 80 });
}

const card = (page: Page, ...texts: string[]) => {
  let loc = page.locator('article');
  for (const t of texts) loc = loc.filter({ hasText: t });
  return loc;
};

async function countFromLine(page: Page): Promise<number> {
  const line = page.getByText(/^Showing /);
  await visible(line, 'feed count line');
  const text = (await line.first().textContent()) ?? '';
  const nums = text.match(/\d+/g)?.map(Number) ?? [];
  return nums[nums.length - 1] ?? NaN;
}

async function main(): Promise<void> {
  mkdirSync(SHOTS, { recursive: true });
  rmSync(`${SHOTS}/failure.png`, { force: true });
  console.log('Re-seeding demo data…');
  seed();

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: REDUCED ? 'reduce' : 'no-preference' });
  if (REDUCED) console.log('Emulating prefers-reduced-motion: reduce');
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(`[console] ${msg.text()}`);
  });
  page.on('pageerror', (err) => consoleErrors.push(`[pageerror] ${err.message}`));
  const photoPage = await browser.newPage();
  const testPhoto = await makeTestPhoto(photoPage);
  await photoPage.close();

  try {
    await step('1. Log in with the demo account', async () => {
      await page.goto(`${BASE}/feed`);
      await page.waitForURL('**/login');
      await visible(page.getByText('Every kilometre counts toward your goal.').first(), 'tagline');
      if (!REDUCED) await page.waitForTimeout(3200); // let the hero route finish drawing
      await shot(page, 'login');
      await page.getByRole('button', { name: 'Use demo account' }).click();
      await page.locator('form button[type="submit"]').click();
      await page.waitForURL(`${BASE}/feed`);
      await page.goto(`${BASE}/`);
    });

    await step('2. Dashboard shows 12.0 / 20 km (60%)', async () => {
      await visible(miniBar(page).filter({ hasText: '12.0 / 20 km' }), 'mini bar 12.0 / 20 km');
      await visible(page.locator('main').getByText('60%', { exact: true }), 'ring 60%');
      await visible(page.getByText(/On track|Behind pace/), 'on-track pill');
      await visible(page.getByText(/km a day for the next|km today hits your goal/), 'goal tip');
      await visible(page.getByRole('heading', { name: 'Recent activities' }), 'recent activities');
      await visible(page.locator('article'), 'an activity card');
      await assertRoutes(page, 'dashboard');
      await shot(page, 'dashboard');
    });

    await step('3. Log 8 km / 44 min run: pace 5:30, preview 20.0 / 20 km (100%)', async () => {
      await page.getByRole('link', { name: 'Log activity', exact: true }).click();
      await page.waitForURL('**/log');
      await page.getByRole('button', { name: 'Run', exact: true }).click();
      await page.getByLabel('Distance (km)').fill('8');
      await page.getByLabel('Minutes').fill('44');
      await visible(page.getByText(/^5:30\s*\/km$/), 'pace 5:30 /km');
      await visible(page.getByText('20.0 / 20 km (100%)'), 'preview 20.0 / 20 km (100%)');
      await visible(page.getByText('This will bring you to'), 'preview sentence');
      await page.getByLabel('Add a photo').setInputFiles({ name: 'morning-run.jpg', mimeType: 'image/jpeg', buffer: testPhoto });
      await visible(page.getByAltText('Selected photo preview'), 'photo preview');
      await shot(page, 'log-activity');
      await page.getByRole('button', { name: 'Save activity' }).click();
      await page.waitForURL(`${BASE}/`);
    });

    await step('4. Dashboard: goal completed toasts, 20.0 / 20 km, green chip', async () => {
      await visible(page.getByText('Weekly goal completed!'), 'toast "Weekly goal completed!"');
      await visible(page.getByText('🏅 New personal best: longest run'), 'personal best toast');
      await visible(miniBar(page).filter({ hasText: '20.0 / 20 km' }), 'mini bar 20.0 / 20 km');
      await visible(page.locator('a[href="/goals"][aria-label*="goal completed"]'), 'navbar goal chip in completed state');
      await visible(miniBar(page).locator('[data-goal-tick]'), 'green tick on the goal chip');
      if (!((await miniBar(page).getAttribute('class')) ?? '').includes('text-success')) throw new Error('navbar goal chip is not green');
      const newRun = card(page, 'Priya Sharma', '8.0').first();
      const photo = newRun.locator('figure img');
      await visible(photo, 'uploaded photo on the new run');
      const loaded = await photo.evaluate((img) => (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth > 0);
      if (!loaded) throw new Error('uploaded photo did not load');
      await visible(newRun.locator('figcaption').getByText('8.0 km · 5:30 /km · 44m'), 'stats watermark "8.0 km · 5:30 /km · 44m"');
      await assertRoutes(newRun, 'the new run card');
      await shot(page, 'goal-completed');
    });

    await step('5a. Feed: Everyone + Run + Highlights shows Longest run badge and half marathon', async () => {
      await page.getByRole('link', { name: 'Feed', exact: true }).click();
      await page.waitForURL('**/feed');
      await page.getByRole('button', { name: 'Everyone' }).click();
      await page.getByRole('button', { name: 'Run', exact: true }).click();
      await page.getByRole('button', { name: /Highlights only/ }).click();
      await page.waitForURL(/scope=all.*type=run.*highlights=1/);
      await visible(card(page, 'Priya Sharma', '8.0', 'Longest run'), "Priya's 8 km run with Longest run badge");
      await visible(card(page, 'Half Marathon — Lodhi Garden', 'Longest run'), "Rahul's half marathon");
      await assertRoutes(page, 'feed');
      await assertRoutes(card(page, 'Half Marathon — Lodhi Garden'), "Rahul's card");
      await visible(card(page, 'Priya Sharma', '8.0').locator('figure img'), 'photo on the new run in the feed');
      await shot(page, 'feed-highlights');
    });

    await step('5b. Clear filters then Hide short drops the count', async () => {
      await page.getByRole('button', { name: 'Clear all' }).click();
      await page.waitForURL((url) => !url.search.includes('type='));
      await page.waitForTimeout(400);
      const before = await countFromLine(page);
      await page.getByRole('button', { name: /Hide short/ }).click();
      await page.waitForURL(/short=hide/);
      await page.waitForTimeout(400);
      const after = await countFromLine(page);
      if (!(after < before)) throw new Error(`count did not drop (${before} → ${after})`);
      console.log(`      count ${before} → ${after}`);
      await shot(page, 'feed-hide-short');
    });

    await step("5c. Kudos on Rahul's half marathon persists with filters after refresh", async () => {
      const rahul = card(page, 'Half Marathon — Lodhi Garden');
      await rahul.first().evaluate((el) => el.scrollIntoView({ block: 'center' }));
      const kudosSaved = page.waitForResponse((r) => r.url().includes('/kudos') && r.request().method() === 'POST' && r.ok());
      await rahul.first().getByRole('button', { name: 'Give kudos' }).click();
      await visible(rahul.getByRole('button', { name: 'Remove kudos' }), 'kudos liked');
      await kudosSaved;
      await page.reload();
      await visible(page.getByRole('button', { name: /Hide short/, pressed: true }), 'Hide short still active');
      await visible(page.getByRole('button', { name: 'Everyone', pressed: true }), 'Everyone still active');
      const after = card(page, 'Half Marathon — Lodhi Garden');
      await visible(after.getByRole('button', { name: 'Remove kudos' }), 'kudos persisted');
      await after.first().evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await shot(page, 'feed-kudos');
    });

    await step('6. Goals: Run completed, current bar orange, edit to 25 km, pause Ride', async () => {
      await page.getByRole('link', { name: 'Goals', exact: true }).click();
      await page.waitForURL('**/goals');
      const runCard = page.locator('div.rounded-card').filter({ has: page.getByRole('heading', { name: 'Run', exact: true }) });
      await visible(runCard.getByText('Completed ✓'), 'Run goal completed');
      const bars = page.locator('svg[role="img"] rect[rx="4"]');
      const lastBar = (await bars.last().getAttribute('class')) ?? '';
      if (!lastBar.includes('fill-brand')) throw new Error('current-week bar is not orange');
      await page.evaluate(() => window.scrollTo(0, 0));
      await shot(page, 'goals');

      await runCard.getByRole('button', { name: 'Edit' }).click();
      await page.getByLabel('Custom target in km').fill('25');
      await page.getByRole('button', { name: 'Save changes' }).click();
      await visible(miniBar(page).filter({ hasText: '20.0 / 25 km' }), 'mini bar 20.0 / 25 km');

      const rideCard = page.locator('div.rounded-card').filter({ has: page.getByRole('heading', { name: 'Ride', exact: true }) });
      await rideCard.getByRole('button', { name: 'Pause' }).click();
      await page.evaluate(() => window.scrollTo(0, 0));
      await visible(rideCard.getByText('Paused'), 'Ride goal paused');
      await shot(page, 'goals-edited');
    });

    await step('7. Delete the 8 km run: progress back to 12.0, badge returns to 7.5 km run', async () => {
      await page.goto(`${BASE}/feed?scope=following&type=run`);
      const mine = card(page, 'Priya Sharma', '8.0');
      await visible(mine, 'the 8 km run');
      await mine.first().getByRole('button', { name: 'Activity options' }).click();
      await mine.first().getByRole('menuitem', { name: 'Delete' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
      await visible(page.getByText('Activity deleted'), 'delete toast');
      await visible(miniBar(page).filter({ hasText: '12.0 / 25 km' }), 'mini bar 12.0 / 25 km');

      await page.goto(`${BASE}/feed?scope=all&type=run&highlights=1`);
      const restored = card(page, 'Priya Sharma', '7.5', 'Longest run');
      await visible(restored, '7.5 km run has Longest run badge again');
      await restored.first().evaluate((el) => el.scrollIntoView({ block: 'center' }));
      if ((await card(page, 'Priya Sharma', '8.0').count()) > 0) throw new Error('8 km run still listed');
      await shot(page, 'after-delete');
    });
  } catch {
    await page.screenshot({ path: `${SHOTS}/failure.png` });
  } finally {
    await browser.close();
    console.log('Re-seeding demo data…');
    seed();
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${TOTAL_STEPS} steps passed.`);
  if (consoleErrors.length) {
    console.log(`\nBrowser console errors (${consoleErrors.length}):`);
    consoleErrors.forEach((e) => console.log(`  ${e}`));
  } else {
    console.log('No browser console errors.');
  }
  process.exit(failed.length || consoleErrors.length || results.length < TOTAL_STEPS ? 1 : 0);
}

void main();
