const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  const home = 'http://portfolio.test/index.html';
  try {
    for (const mode of ['desktop', 'swipe', 'tap', 'reduced', 'deep link']) {
      const touch = mode === 'swipe' || mode === 'tap';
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
      const canvas = intro.locator('canvas');
      const snapshot = () => canvas.evaluate(el => el.toDataURL());
      assert.equal(await page.getByRole('button', { name: 'Replay intro' }).count(), 0);
      assert.equal(await intro.isVisible(), touch || mode === 'desktop', mode);
      assert.equal(await intro.locator('button, .intro-bar, #intro-hint').count(), 0);
      assert.equal((await intro.innerText()).trim(), 'Alief Akmal');
      if (mode === 'swipe') {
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
      }
      if (mode === 'tap') {
        await canvas.tap();
        await intro.waitFor({ state: 'hidden', timeout: 1200 });
      }
      if (mode === 'desktop') {
        await page.waitForTimeout(1250);
        const first = await snapshot();
        await page.keyboard.press('ArrowRight');
        await page.waitForTimeout(400);
        assert.ok(first !== await snapshot(), 'arrow key rotates the monogram');
        await page.waitForFunction(() => {
          const [exit] = document.querySelector('#portfolio-intro').getAnimations();
          if (!exit) return false;
          exit.pause();
          return true;
        });
        assert.equal(await page.locator('.deck-stack').evaluate(el => el.getAnimations({ subtree: true }).length), 2);
        await page.keyboard.press('Escape');
        await intro.waitFor({ state: 'hidden', timeout: 800 });
        await page.reload();
        assert.equal(await intro.isVisible(), false);
        await page.locator('[data-next]').click();
        const active = page.locator('.deck-card:not([inert])');
        assert.equal(await active.getAttribute('data-title'), 'Waze');
        const initial = await active.evaluate(el => {
          const [motion] = el.getAnimations();
          motion.pause();
          motion.currentTime = 100;
          return new DOMMatrix(getComputedStyle(el).transform).m41;
        });
        const box = await page.locator('.deck-stack').boundingBox();
        const x = box.x + box.width / 2, y = box.y + box.height / 2;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x - 70, y);
        const held = await active.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m41);
        assert.ok(Math.abs(held - initial + 62) < 2, 'card follows second grab');
        await page.mouse.move(x + 220, y);
        const depth = title => page.locator(`.deck-card[data-title="${title}"]`).evaluate(el => Number(getComputedStyle(el).zIndex));
        assert.ok(await depth('Profile') > await depth('Skilytics'), 'reverse drag reveals Profile above Skilytics');
        await page.mouse.up();
        assert.equal(await active.getAttribute('data-title'), 'Profile');
        await page.locator('[data-next]').press('ArrowRight');
        assert.equal(await active.getAttribute('data-title'), 'Waze');
        assert.equal(await active.evaluate(el => el.getAnimations().length), 0);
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
