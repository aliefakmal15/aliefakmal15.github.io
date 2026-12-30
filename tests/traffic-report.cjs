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
      await page.addInitScript(() => {
        const original = CanvasRenderingContext2D.prototype.fillText;
        window.cityLabels = {};
        CanvasRenderingContext2D.prototype.fillText = function (label, x, y, ...rest) {
          if (this.canvas.closest('.traffic-view')) {
            window.cityLabels[label] = { x: x + this.measureText(label).width / 2, y: y - 4 };
          }
          return original.call(this, label, x, y, ...rest);
        };
      });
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
      await page.goto(origin + '/index.html#lifecycle');
      const launch = page.getByRole('link', { name: 'Explore the 3D traffic report' });
      const slugs = ['ingest', 'store', 'transform', 'serve'];
      for (const [i, slug] of slugs.entries()) {
        const node = page.locator('.lifecycle-node').nth(i);
        await node.click();
        assert.equal(new URL(await launch.evaluate(el => el.href)).search, '?stage=' + slug);
        await node.click();
        assert.equal(new URL(await launch.evaluate(el => el.href)).search, '');
      }
      await page.locator('.lifecycle-node').nth(2).click();
      await launch.click();
      await page.waitForURL('**/lifecycle-video.html?stage=transform#traffic-report');
      await settledScene(page.locator('#traffic-report canvas'));
      assert.equal(await page.locator('.traffic-controls button').nth(2).getAttribute('aria-pressed'), 'true');
      await page.goto(origin + '/index.html#profile');
      await page.locator('[data-next]').click();
      await page.getByRole('link', { name: 'Follow a traffic report' }).click();
      await page.waitForURL('**/lifecycle-video.html#traffic-report');
      const section = page.locator('#traffic-report');
      const buttons = section.locator('.traffic-controls button');
      const canvas = section.locator('canvas');
      await canvas.waitFor({ state: 'visible' });
      await settledScene(canvas);
      const selected = await buttons.evaluateAll(async elements => {
        const seen = [];
        const observer = new MutationObserver(() => seen.push(elements.findIndex(el => el.getAttribute('aria-pressed') === 'true')));
        for (const el of elements) observer.observe(el, { attributes: true, attributeFilter: ['aria-pressed'] });
        elements[3].click();
        await new Promise(resolve => setTimeout(resolve, 600));
        observer.disconnect();
        return seen;
      });
      assert.deepEqual(selected, [3], 'direct jumps select only their destination');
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
      const liftRoad = section.locator('[data-lift-road]');
      const tapLabel = async name => {
        await settledScene(canvas);
        const position = await page.evaluate(key => window.cityLabels[key], name);
        assert.ok(position, name + ' should appear in the city');
        if (touch) await canvas.tap({ position });
        else await canvas.click({ position });
      };
      await buttons.first().click();
      await tapLabel('Event queue');
      assert.equal(await buttons.nth(1).getAttribute('aria-pressed'), 'true');
      await tapLabel('Redis · live session');
      assert.equal(await liftRoad.getAttribute('aria-expanded'), 'true');
      await liftRoad.click();
      await tapLabel('Alert archive');
      assert.equal(await buttons.nth(2).getAttribute('aria-pressed'), 'true');
      await tapLabel('Grouped incident');
      assert.equal(await buttons.nth(3).getAttribute('aria-pressed'), 'true');
      await buttons.nth(1).click();
      await settledScene(canvas);
      if (touch) await liftRoad.tap();
      else await liftRoad.press('Enter');
      assert.equal(await liftRoad.getAttribute('aria-expanded'), 'true');
      const cutaway = await settledScene(canvas);
      assert.ok(imageDifference(cutaway, scenes[1]) > 4, 'Lifting the road should reveal a different diagram');
      await liftRoad.press('Enter');
      assert.ok(imageDifference(await settledScene(canvas), scenes[1]) < 2, 'Lowering the road should restore the same stage');
      assert.equal(await buttons.evaluateAll(elements => elements.every(button =>
        button.clientHeight >= 44 && button.scrollWidth <= button.clientWidth)), true);
      const slider = section.getByRole('slider', { name: 'Report journey' });
      await slider.press('Home');
      await slider.press('ArrowRight');
      assert.equal(await slider.inputValue(), '1');
      await slider.press('End');
      await settledScene(canvas);
      assert.equal(await slider.inputValue(), '300');
      assert.match(await slider.getAttribute('aria-valuetext'), /100%, Back on the map/);
      await canvas.scrollIntoViewIfNeeded();
      const original = await settledScene(canvas);
      const bounds = await canvas.boundingBox();
      const start = { x: bounds.x + bounds.width * .25, y: bounds.y + bounds.height * .5 };
      const end = { x: bounds.x + bounds.width * .52, y: start.y };
      if (touch) {
        const session = await page.context().newCDPSession(page);
        await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
        await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [end] });
        await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        assert.ok(imageDifference(original, await settledScene(canvas)) > 2, 'touch drag should turn the city');
        const beforeScroll = await page.evaluate(() => scrollY);
        await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
        for (const distance of [10, 30, 60, 90]) {
          await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: start.x, y: start.y - distance }] });
        }
        await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await page.waitForFunction(before => scrollY > before + 10, beforeScroll);
        await session.detach();
      } else {
        await page.mouse.move(start.x, start.y);
        await page.mouse.down();
        await page.mouse.move(end.x, end.y, { steps: 6 });
        await page.mouse.up();
      }
      assert.ok(imageDifference(original, await settledScene(canvas)) > 2, layout + ' drag should turn the city');
      await section.getByRole('button', { name: 'Reset view' }).press('Enter');
      assert.ok(imageDifference(original, await settledScene(canvas)) < 1, layout + ' reset should restore the camera');
      await section.getByRole('button', { name: 'Turn city left' }).press('Enter');
      assert.ok(imageDifference(original, await settledScene(canvas)) > 2, layout + ' keyboard should turn the city');
      await section.getByRole('button', { name: 'Turn city right' }).press('Enter');
      assert.ok(imageDifference(original, await settledScene(canvas)) < 1);
      assert.equal(await slider.inputValue(), '300');
      await slider.scrollIntoViewIfNeeded();
      const track = await slider.boundingBox();
      const middle = { x: track.x + track.width * .5, y: track.y + track.height / 2 };
      if (touch) await page.touchscreen.tap(middle.x, middle.y);
      else await page.mouse.click(middle.x, middle.y);
      await settledScene(canvas);
      assert.ok(Math.abs(Number(await slider.inputValue()) - 150) <= 3, layout + ' slider should seek between stops');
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
