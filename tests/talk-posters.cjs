const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    for (const [width, height] of [[1280, 800], [375, 812], [812, 375]]) {
      const touch = width !== 1280;
      const page = await browser.newPage({
        viewport: { width, height }, hasTouch: touch,
        reducedMotion: width === 812 ? 'reduce' : 'no-preference',
        colorScheme: touch ? 'dark' : 'light',
      });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.hostname !== 'portfolio.test') return route.abort();
        return route.fulfill({ path: path.join(__dirname, '..', url.pathname) });
      });
      await page.goto('http://portfolio.test/artifacts/industry-talk.html#talk-1');
      for (const fold of await page.locator('.poster-fold').all()) {
        const cover = fold.locator('summary');
        const note = fold.locator('.poster-note');
        assert.equal(await note.isVisible(), false);
        if (touch) await cover.locator('img').tap();
        else await cover.press('Enter');
        await note.waitFor({ state: 'visible' });
        await note.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
        const poster = await cover.boundingBox();
        const sheet = await note.boundingBox();
        if (width < 768) assert.ok(sheet.y >= poster.y + poster.height - 1);
        else assert.ok(sheet.x >= poster.x + poster.width - 1);
        if (width === 812) assert.equal(await note.evaluate(el => el.getAnimations().length), 0);
        const full = note.getByRole('link', { name: 'View full poster' });
        if (touch) await full.tap();
        else await full.press('Enter');
        const dialog = page.getByRole('dialog');
        await dialog.waitFor();
        assert.equal(await dialog.locator('img').getAttribute('src'), await cover.locator('img').getAttribute('src'));
        await page.keyboard.press('Escape');
        assert.equal(await full.evaluate(el => el === document.activeElement), true);
        await cover.press('Space');
        if (width !== 812) {
          assert.ok(await note.evaluate(el => el.getAnimations().some(a => a.transitionProperty === 'transform')));
          await cover.press('Enter');
          await note.waitFor({ state: 'visible' });
          await cover.press('Space');
        }
        await note.waitFor({ state: 'hidden', timeout: 1000 });
        assert.equal(await fold.evaluate(el => el.open), false);
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.deepEqual(errors, []);
      console.log(width + 'x' + height + ' poster controls passed');
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
