const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

function settledScene(canvas) {
  return canvas.evaluate(async element => {
    const sample = document.createElement('canvas');
    sample.width = 24;
    sample.height = 16;
    const ctx = sample.getContext('2d', { willReadFrequently: true });
    let previous = [];
    for (let attempt = 0; attempt < 16; attempt += 1) {
      await new Promise(resolve => setTimeout(resolve, 120));
      ctx.clearRect(0, 0, sample.width, sample.height);
      ctx.drawImage(element, 0, 0, sample.width, sample.height);
      const current = Array.from(ctx.getImageData(0, 0, sample.width, sample.height).data);
      const error = current.reduce((sum, value, index) => sum + Math.abs(value - previous[index]), 0);
      if (error / current.length < .03) return current;
      previous = current;
    }
    throw new Error('Traffic scene did not settle');
  });
}

function imageDifference(a, b) {
  return a.reduce((sum, value, index) => sum + Math.abs(value - b[index]), 0) / a.length;
}

async function run() {
  const origin = process.argv[2] || 'http://127.0.0.1:8836';
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    for (const layout of ['desktop', 'touch', 'reduced']) {
      const touch = layout === 'touch';
      const page = await browser.newPage({
        viewport: touch ? { width: 320, height: 568 } : { width: 1360, height: 860 },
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
      await canvas.waitFor({ state: 'visible' });
      await settledScene(canvas);
      const scenes = [];
      for (const i of [0, 1, 2, 3, 2, 1, 0, 3]) {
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
        const image = await settledScene(canvas);
        if (scenes[i]) {
          assert.ok(imageDifference(scenes[i], image) < 2, `${layout} stage ${i + 1} should restore the same view`);
        }
        scenes[i] = image;
      }
      for (const [i, image] of scenes.entries()) {
        for (const previous of scenes.slice(0, i)) {
          assert.ok(imageDifference(image, previous) > 4, 'Stages should show distinct views');
        }
      }
      assert.equal(await buttons.evaluateAll(elements => elements.every(button =>
        button.clientHeight >= 44 && button.scrollWidth <= button.clientWidth)), true);
      if (layout === 'desktop') {
        for (const i of [2, 1, 0, 1, 2, 3]) {
          await section.evaluate((element, index) => {
            const panel = element.querySelector('.traffic-panel');
            const start = element.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(panel).top);
            window.scrollTo({ top: start + (element.offsetHeight - panel.offsetHeight) * index / 3, behavior: 'instant' });
          }, i);
          await page.waitForFunction(index =>
            document.querySelectorAll('.traffic-controls button')[index].getAttribute('aria-pressed') === 'true', i);
          assert.equal(await section.locator('article').nth(i).isVisible(), true);
        }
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
