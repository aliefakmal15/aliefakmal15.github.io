const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  const home = 'http://portfolio.test/index.html';
  try {
    for (const mode of ['desktop', 'touch', 'reduced', 'deep link']) {
      const touch = mode === 'touch';
      const page = await browser.newPage({
        viewport: touch ? { width: 320, height: 568 } : { width: 1280, height: 800 },
        hasTouch: touch, isMobile: touch,
        reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference',
      });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.hostname !== 'portfolio.test') return route.abort();
        return route.fulfill({ path: path.join(__dirname, '..', url.pathname) });
      });
      await page.goto(home + (mode === 'deep link' ? '#journey' : ''));
      const intro = page.locator('#portfolio-intro');
      const replay = page.getByRole('button', { name: 'Replay intro' });
      const canvas = intro.locator('canvas');
      const snapshot = () => canvas.evaluate(el => el.toDataURL());
      assert.equal(await intro.isVisible(), ['desktop', 'touch'].includes(mode), mode);
      assert.equal(await intro.locator('button, .intro-bar, #intro-hint').count(), 0);
      assert.equal((await intro.innerText()).trim(), 'Alief Akmal');
      if (touch) {
        await page.waitForTimeout(1150);
        const first = await snapshot();
        const session = await page.context().newCDPSession(page);
        await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 145, y: 245 }] });
        await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 234, y: 195 }] });
        await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await page.waitForTimeout(1500);
        assert.ok(await intro.isVisible(), 'swiping extends the intro');
        assert.ok(first !== await snapshot(), 'drag rotates the monogram');
        assert.ok(await intro.evaluate(el => el.scrollWidth <= el.clientWidth), 'intro fits on mobile');
        await intro.waitFor({ state: 'hidden', timeout: 3500 });
        await replay.tap();
        await canvas.tap();
        await intro.waitFor({ state: 'hidden', timeout: 1200 });
      }
      if (mode === 'desktop') {
        await intro.waitFor({ state: 'hidden', timeout: 4200 });
        await page.reload();
        assert.equal(await intro.isVisible(), false);
        await replay.click();
        await page.waitForTimeout(1250);
        const first = await snapshot();
        await page.keyboard.press('ArrowRight');
        await page.waitForTimeout(400);
        assert.ok(first !== await snapshot(), 'arrow key rotates the monogram');
        await page.keyboard.press('Escape');
        await intro.waitFor({ state: 'hidden', timeout: 800 });
        assert.ok(await replay.evaluate(el => el === document.activeElement));
        await page.locator('[data-next]').click();
        assert.ok(await page.locator('[data-title="Waze"]:not([inert])').isVisible());
      }
      if (mode === 'reduced') {
        await replay.click();
        await page.waitForTimeout(100);
        const first = await snapshot();
        await page.waitForTimeout(300);
        assert.ok(first === await snapshot(), 'reduced motion replay starts still');
        await page.keyboard.press('Enter');
        assert.equal(await intro.isVisible(), false);
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
    console.log('Portfolio intro checks passed');
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
