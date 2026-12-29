const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

async function run() {
  const origin = process.argv[2] || 'http://127.0.0.1:8836';
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    for (const layout of ['desktop', 'touch', 'reduced']) {
      const touch = layout === 'touch';
      const page = await browser.newPage({
        viewport: touch ? { width: 360, height: 780 } : { width: 1360, height: 860 },
        hasTouch: touch,
        isMobile: touch,
        reducedMotion: layout === 'reduced' ? 'reduce' : 'no-preference',
      });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (process.argv[2] && ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname)) {
          return route.continue();
        }
        if (url.origin !== origin) return route.abort();
        if (process.argv[2]) return route.continue();
        return route.fulfill({ path: path.join(__dirname, '..', url.pathname) });
      });
      await page.goto(origin + '/index.html');
      await page.locator('[data-next]').click();
      await page.getByRole('link', { name: 'Follow a traffic report' }).click();
      await page.waitForURL('**/lifecycle-video.html#traffic-report');
      const section = page.locator('#traffic-report');
      const buttons = section.getByRole('button');
      const canvas = section.locator('canvas');
      const scenes = new Set();
      for (const i of [0, 1, 2, 3]) {
        if (touch) {
          await buttons.nth(i).tap();
        } else {
          await buttons.nth(i).focus();
          await buttons.nth(i).press('Enter');
        }
        await page.waitForFunction(index =>
          document.querySelectorAll('.traffic-controls button')[index].getAttribute('aria-pressed') === 'true', i);
        assert.equal(await section.locator('article:visible').count(), 1);
        assert.equal(await section.locator('article').nth(i).isVisible(), true);
        scenes.add(await canvas.evaluate(el => el.toDataURL()));
      }
      assert.equal(scenes.size, 4);
      if (layout === 'desktop') {
        await page.mouse.wheel(0, -550);
        await page.waitForFunction(() =>
          document.querySelector('.traffic-controls button:last-child').getAttribute('aria-pressed') === 'false');
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await section.getByRole('link', { name: 'View project evidence' }).click();
      await page.waitForURL('**/lifecycle-video.html#making');
      assert.deepEqual(errors, []);
      await page.close();
      console.log(layout + ' passed');
    }
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
