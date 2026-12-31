const { test, expect } = require('@playwright/test');
const { buildSync } = require('esbuild');
const path = require('node:path');
const fs = require('node:fs/promises');

test('ten first taps and repeat focus after blur retain native touch and never move the field offscreen', async ({
  page,
}) => {
  test.setTimeout(70000);
  await ios(page, 'safari');
  await page.goto('/#keyboard');
  await page.evaluate(() => {
    window.historyProbe = { touch: [], focus: [] };
    document.addEventListener('touchend', (e) => {
      if (e.target.matches('[data-lab-input]')) historyProbe.touch.push(e.defaultPrevented);
    });
    document.addEventListener('focusin', (e) => {
      if (e.target.matches('[data-lab-input]'))
        historyProbe.focus.push([e.target.style.transform, e.target.getBoundingClientRect().top]);
    });
  });
  for (let i = 0; i < 10; i++) {
    await ready(page);
    const input = page.locator('[data-lab-input]');
    await input.tap();
    await expect(input).toBeFocused();
    await page.keyboard.type('private');
    await input.blur();
    await input.tap();
    await expect(input).toBeFocused();
    await page.keyboard.type('!');
    expect((await input.inputValue()).replace('!', '')).toBe('private');
    expect(await input.inputValue()).toHaveLength(8);
    if (i === 0) {
      await page.evaluate(() => window.dispatchEvent(new Event('pageshow')));
      await page.locator('.inside').getByText('Event log').tap();
      await expect(page.locator('.inside .events')).toContainText('Input received');
      await page.getByLabel('Hide diagnostics').tap();
      await expect(page.locator('.inside .events')).toHaveCount(0);
      await page.getByLabel('Show diagnostics').tap();
    }
    await page.getByLabel('Close drawer').tap();
    await expect(page.locator('.sheet')).toHaveCount(0);
  }
  const probe = await page.evaluate(() => historyProbe);
  expect(probe.touch).toHaveLength(20);
  expect(probe.touch.every((prevented) => !prevented)).toBe(true);
  expect(probe.focus).toHaveLength(20);
  expect(probe.focus.every(([transform, top]) => !transform && top >= 0)).toBe(true);
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export report' }).tap();
  const json = await fs.readFile(await (await downloaded).path(), 'utf8');
  expect(json).not.toContain('private');
  expect(JSON.parse(json).previous).toHaveLength(9);
});

test('document overlay covers a scrolled page without moving or replacing the header', async ({ page }) => {
  await ios(page, 'safari');
  await page.setViewportSize({ width: 402, height: 754 });
  await page.goto('/');
  await page.locator('.mobile-toggle').tap();
  const brand = page.locator('.brand');
  for (const y of [0, 129]) {
    await page.evaluate((offset) => scrollTo(0, offset), y);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(y);
    const start = await brand.boundingBox();
    await ready(page);
    await expect(brand).toBeVisible();
    expect(await brand.boundingBox()).toEqual(start);
    expect(await page.evaluate(() => document.body.style.position)).not.toEqual('fixed');
    const shade = page.locator('.shade');
    await expect(shade).toHaveCSS('position', 'absolute');
    await expect(shade).toHaveCSS('opacity', '1');
    const bounds = await shade.boundingBox();
    expect(bounds.y).toBeLessThanOrEqual(0);
    expect(bounds.y + bounds.height).toBeGreaterThanOrEqual(754);
    expect(await page.evaluate(() => document.elementFromPoint(12, 4).classList.contains('shade'))).toBe(true);
    await page.touchscreen.tap(12, 4);
    await expect(shade).toHaveCount(0);
    expect(await brand.boundingBox()).toEqual(start);
    expect(await page.evaluate(() => scrollY)).toBe(y);
  }
});

for (const submit of ['tap', 'enter']) {
  test('confirm with keyboard visible via ' + submit + ' without scrolling the action into view', async ({ page }) => {
    await ios(page, 'safari');
    await page.setViewportSize({ width: 402, height: 754 });
    await page.goto('/#keyboard');
    await page.getByRole('button', { name: 'Original', exact: true }).tap();
    await ready(page);
    const input = page.locator('[data-lab-input]');
    const button = page.getByRole('button', { name: 'Done', exact: true });
    await expect(button).toBeInViewport();
    await input.tap();
    await page.keyboard.type('example');
    await expect(input).toBeFocused();
    // Real viewport sizes are supplied as signals, not by resizing the layout viewport.
    for (const height of [600, 384, 275, 185, 384]) {
      await page.evaluate((h) => {
        Object.defineProperty(visualViewport, 'height', { value: h, configurable: true });
        visualViewport.dispatchEvent(new Event('resize'));
      }, height);
      const r = await button.boundingBox();
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.y + r.height).toBeLessThanOrEqual(height);
      expect(r.y).toBeCloseTo((await input.boundingBox()).y, 0);
      expect(
        await button.evaluate((el) => {
          const box = el.getBoundingClientRect();
          return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) === el;
        }),
      ).toBe(true);
    }
    await expect(input).toBeFocused();
    if (submit === 'tap') {
      const r = await button.boundingBox();
      await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
    } else await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.getByText('Event log').click();
    await expect(page.locator('.events')).toContainText('Note confirmed');
    await expect(page.locator('.events')).not.toContainText('example');
  });
}

// Playwright emulates the UA, but on Linux WebKit still exposes a Linux platform.
async function ios(page, variant) {
  await page.addInitScript((variant) => {
    Object.defineProperty(navigator, 'platform', { value: 'iPhone' });
    if (variant === 'standalone') {
      const original = window.matchMedia.bind(window);
      window.matchMedia = (q) => (q === '(display-mode: standalone)' ? { matches: true } : original(q));
    }
    if (variant === 'embedded') {
      Object.defineProperty(navigator, 'userAgent', { value: navigator.userAgent.replace(/ Safari\/.*/, '') });
    }
  }, variant);
}

async function ready(page) {
  await page.locator('.primary').tap();
  await page.locator('.sheet').evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
}

// A full-height sheet that combines a low snap, a field and caller-owned styles.
// Use a separate fixture so the production Lab has no test-only DOM or controls.
for (const [direction, fixed] of [
  ['bottom', true],
  ['bottom', false],
  ['left', true],
  ['right', true],
]) {
  test('focused field stays visible on first ' + direction + ' stop; fixed=' + fixed, async ({ page }) => {
    await ios(page, 'safari');
    const jsx = `
   import React from 'react';
   import {createRoot} from 'react-dom/client';
   import {Drawer as D} from '../../src/index';
   function Demo(){
    const [enabled,set]=React.useState(true);
    window.disableReposition=()=>set(false);
    return <D.Root direction="${direction}" snapPoints={[${direction === 'bottom' ? 0.25 : 0.5},1]} fixed={${fixed}} repositionInputs={enabled}>
     <D.Trigger>Open</D.Trigger><D.Portal><D.Overlay/>
      <D.Content style={{position:'fixed',height:'100%',width:'100%',left:0,bottom:'0px',textAlign:'${direction === 'left' ? 'right' : 'left'}'}}>
       <D.Title>Test</D.Title><D.Description>Input</D.Description><input style={{width:100,fontSize:16}}/>
      </D.Content>
     </D.Portal></D.Root>
   }
   createRoot(document.querySelector('main')).render(<Demo/>)
  `;
    const files = buildSync({
      stdin: { contents: jsx, loader: 'jsx', resolveDir: __dirname },
      bundle: true,
      write: false,
      minify: true,
      outfile: path.join(__dirname, 'fixture.js'),
    }).outputFiles;
    await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><main></main>');
    await page.addStyleTag({ content: files.find((f) => f.path.endsWith('.css')).text });
    await page.addScriptTag({ content: files.find((f) => f.path.endsWith('.js')).text });
    const signal = async (gap, top = 0, event = 'resize') =>
      page.evaluate(
        ({ gap, top, event }) => {
          Object.defineProperty(visualViewport, 'height', { value: innerHeight - gap, configurable: true });
          Object.defineProperty(visualViewport, 'offsetTop', { value: top, configurable: true });
          visualViewport.dispatchEvent(new Event(event));
        },
        { gap, top, event },
      );
    await signal(24);
    await page.getByText('Open').click();
    const panel = page.getByRole('dialog');
    const input = page.getByRole('textbox');
    await input.tap();
    await expect(input).toBeFocused();
    const full = await page.evaluate(() => innerHeight);
    for (const top of [0, 45]) {
      await signal(294, top, top ? 'scroll' : 'resize');
      await expect
        .poll(() => panel.evaluate((e) => Math.round(e.getBoundingClientRect().bottom)))
        .toBe(full - 294 + top);
      const field = await input.boundingBox(),
        box = await panel.boundingBox();
      expect(field.y).toBeGreaterThanOrEqual(Math.max(box.y, top) - 1);
      expect(field.y + field.height).toBeLessThanOrEqual(full - 294 + top + 1);
      expect(box.height).toBeGreaterThan(120);
    }
    const styles = () => panel.evaluate((el) => [el.style.height, el.style.bottom]);
    await signal(24);
    expect(await styles()).toEqual(['100%', '0px']);
    await signal(294);
    await page.evaluate(() => window.disableReposition());
    await expect.poll(styles).toEqual(['100%', '0px']);
  });
}

for (const variant of ['standalone', 'embedded', 'safari']) {
  test('stationary background throughout a scrolled ' + variant + ' interaction', async ({ page }) => {
    await ios(page, variant);
    await page.goto('/');
    await page.locator('.mobile-toggle').tap();
    const threshold = page.getByRole('slider', { name: 'Close threshold' });
    await threshold.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const box = await threshold.boundingBox();
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await expect(threshold).toHaveValue('50');
    await page.evaluate(() => window.scrollTo(0, 250));
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(250);
    const y = () => page.locator('.mobile-toggle').evaluate((el) => el.getBoundingClientRect().top);
    const before = await y();
    await ready(page);
    expect(Math.abs((await y()) - before), 'opening').toBeLessThan(2);
    if (variant !== 'safari') {
      await page.evaluate(() => window.scrollTo(0, 120));
      await expect.poll(() => page.evaluate(() => scrollY)).toBe(250);
    }
    await page.locator('[data-vaul-handle]').tap();
    await page.waitForTimeout(220);
    expect(Math.abs((await y()) - before), 'tap').toBeLessThan(2);
    const handle = await page.locator('[data-vaul-handle]').boundingBox();
    await page.mouse.move(handle.x + 16, handle.y + 2);
    await page.mouse.down();
    expect(Math.abs((await y()) - before), 'press').toBeLessThan(2);
    // 16 px in <40 ms would intentionally close via the 0.4 px/ms flick rule.
    // Keep this a slow pull even on fast CI hosts. gestures.spec.cjs tests flicks.
    await page.waitForTimeout(180);
    await page.mouse.move(handle.x + 16, handle.y + 18, { steps: 8 });
    expect(Math.abs((await y()) - before), 'move').toBeLessThan(2);
    await page.mouse.up();
    await expect(page.locator('.sheet')).toHaveAttribute('data-state', 'open');
    expect(Math.abs((await y()) - before), 'release').toBeLessThan(2);
    await page.getByLabel('Close drawer').tap();
    await expect(page.locator('.sheet')).toHaveCount(0);
    await expect.poll(y).toBeCloseTo(before, 0);
    await page.evaluate(() => window.scrollTo(0, 30));
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(30);
  });
}

test('handle tap respects non-dismissible mode', async ({ page }) => {
  await ios(page, 'safari');
  await page.goto('/');
  await page.locator('.mobile-toggle').tap();
  await page.getByRole('switch', { name: 'Dismissible' }).tap();
  await ready(page);
  await page.locator('[data-vaul-handle]').tap();
  // Vaul delays tap handling for 120ms to distinguish double taps.
  await page.waitForTimeout(280);
  await expect(page.locator('.sheet')).toHaveAttribute('data-state', 'open', { timeout: 900 });
  await page.getByLabel('Close drawer').tap();
  await expect(page.locator('.sheet')).toHaveCount(0);
});

// These tests simulate the viewport signal only, not the OS keyboard.
test('Body Lock holds the ruler at a nonzero origin without Restore, then releases it', async ({ page }) => {
  await ios(page, 'safari');
  await page.goto('/#position');
  const button = (name) => page.getByRole('button', { name, exact: true });
  await expect(button('Body Lock')).toHaveAttribute('aria-pressed', 'true');
  await button('Middle').tap();
  const height = await page.evaluate(() => innerHeight);
  const start = Math.round(height * 2.5);
  const ruler = () => page.locator('.ruler').evaluate((el) => Math.round(-el.getBoundingClientRect().top));
  await expect.poll(ruler).toBe(start);
  await ready(page);
  await expect(page.locator('body')).toHaveCSS('position', 'fixed');
  await expect(page.locator('.inside dd').nth(3)).toHaveText('true');
  expect(await ruler()).toBe(start);
  const field = page.locator('[data-lab-input]');
  for (let i = 1; i <= 3; i++) {
    await field.tap();
    await viewportSample(page, height, 384, 261);
    await expect(page.locator('.inside dd').nth(4)).toHaveText(String(i));
    await field.blur();
    await viewportSample(page, height, height);
    await expect(page.locator('.inside dd').nth(5)).toHaveText('0');
    expect(await ruler()).toBe(start);
  }
  await page.getByLabel('Close drawer').tap();
  await expect(page.locator('.sheet')).toHaveCount(0);
  await expect(page.locator('body')).toHaveCSS('position', 'relative');
  await expect.poll(ruler).toBe(start);
  const downloading = page.waitForEvent('download');
  await button('Export report').tap();
  const data = JSON.parse(await fs.readFile(await (await downloading).path(), 'utf8'));
  expect(data.schema).toBe(4);
  expect(data.events.some((e) => e.name === 'Native position restored')).toBe(false);
  expect(data.measurement.cycles).toHaveLength(3);
  for (const cycle of data.measurement.cycles)
    expect(cycle).toMatchObject({ startY: start, bodyFixed: true, residual: 0 });
});

test('switching Restore to Body Lock on a mounted drawer unlocks after close', async ({ page }) => {
  await ios(page, 'safari');
  await page.goto('/#keyboard');
  for (const mode of ['Restore', 'Body Lock', 'Native']) {
    await page.getByRole('button', { name: mode, exact: true }).tap();
    await ready(page);
    await expect(page.locator('body')).toHaveCSS('position', mode === 'Body Lock' ? 'fixed' : 'relative');
    await page.getByLabel('Close drawer').tap();
    await expect(page.locator('.sheet')).toHaveCount(0);
    await expect(page.locator('body')).toHaveCSS('position', 'relative', { timeout: 1000 });
  }
});

for (const [height, drift] of [
  [714, 261],
  [754, 301],
]) {
  test('Restore keeps native layout and recovers repeated pans at height ' + height, async ({ page }) => {
    await ios(page, 'safari');
    await page.setViewportSize({ width: 402, height });
    await page.goto('/#position');
    const button = (name) => page.getByRole('button', { name, exact: true });
    await button('Restore').tap();
    await expect(button('Restore')).toHaveAttribute('aria-pressed', 'true');
    await button('Middle').tap();
    const origin = height * 2.5;
    const y = () => page.evaluate(() => scrollY);
    await expect.poll(y).toBe(origin);
    await ready(page);
    const field = page.locator('[data-lab-input]');
    const sheet = page.locator('.sheet');
    await expect(sheet).toHaveCSS('border-top-left-radius', '6px');
    await expect(sheet).not.toHaveCSS('box-shadow', 'none');
    for (let i = 1; i <= 3; i++) {
      await field.tap();
      await viewportSample(page, height, 384);
      await page.evaluate((to) => scrollTo(0, to), origin + drift);
      expect(await viewportSample(page, height, 384, drift)).toBe('');
      await expect(page.locator('main dd').nth(4)).toHaveText(String(i));
      expect(await y()).toBe(origin + drift);
      if (i === 3) {
        await button('Done').tap();
        await expect(sheet).toHaveCount(0);
      } else await field.blur();
      await viewportSample(page, height, height - 40, 20);
      expect(await y()).toBe(origin + drift);
      await viewportSample(page, height, height);
      await expect.poll(y).toBe(origin);
      await expect(page.locator('main dd').nth(5)).toHaveText('0');
    }
    const downloading = page.waitForEvent('download');
    await button('Export report').tap();
    const report = JSON.parse(await fs.readFile(await (await downloading).path(), 'utf8'));
    expect(report.settings.strategy).toBe('Restore');
    expect(report.measurement.cycles).toHaveLength(3);
    for (const cycle of report.measurement.cycles)
      expect(cycle).toMatchObject({
        beforeRestoreY: origin + drift,
        afterRestoreY: origin,
        residual: 0,
        totalDelta: 0,
      });
  });
}

test('Restore cancels stale work on zoom, navigation or a new interaction after close', async ({ page }) => {
  await ios(page, 'safari');
  for (const reason of ['zoom', 'navigation', 'interaction']) {
    await page.goto('/?case=' + reason + '#position');
    await page.getByRole('button', { name: 'Restore', exact: true }).tap();
    const height = await page.evaluate(() => innerHeight);
    await ready(page);
    const field = page.locator('[data-lab-input]');
    await field.tap();
    await viewportSample(page, height, 384);
    await page.evaluate(() => scrollTo(0, 200));
    if (reason === 'zoom') await viewportSample(page, height, 350, 0, 2);
    if (reason === 'navigation') await page.evaluate(() => history.pushState(null, '', '?next#position'));
    await field.blur();
    if (reason === 'interaction') {
      await page.getByLabel('Close drawer').tap();
      await expect(page.locator('.sheet')).toHaveCount(0);
      await page.getByRole('button', { name: 'Middle', exact: true }).tap();
    }
    const before = await page.evaluate(() => scrollY);
    expect(before).toBeGreaterThan(0);
    await viewportSample(page, height, height);
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    expect(await page.evaluate(() => scrollY)).toBe(before);
  }
});

test('Native position records per-cycle and total drift, including recovery after close', async ({ page }) => {
  await ios(page, 'safari');
  await page.goto('/#position');
  const button = (name) => page.getByRole('button', { name, exact: true });
  await button('Native').tap();
  const values = page.locator('main dd');
  const full = await page.evaluate(() => innerHeight);
  await expect(values.nth(3)).toHaveText(String(full * 5));
  await button('Short').tap();
  await expect(values.nth(3)).toHaveText(String(Math.round(full * 0.32)));
  await button('Long').tap();
  await button('Near end').tap();
  await expect(values.nth(1)).toHaveText(String(full * 5 - 60));
  await button('Middle').tap();
  const start = Math.round(full * 2.5);
  await expect(values.nth(1)).toHaveText(String(start));
  await ready(page);
  const field = page.locator('[data-lab-input]');
  for (const [i, drift] of [225, 225, 450].entries()) {
    await field.tap();
    await field.fill('do-not-record');
    await viewportSample(page, full, full - 330);
    await expect(values.nth(4)).toHaveText(String(i + 1));
    await page.evaluate((y) => window.scrollTo(0, y), start + drift);
    if (i === 2) {
      await button('Done').tap();
      await expect(page.locator('.sheet')).toHaveCount(0);
    } else await field.blur();
    await viewportSample(page, full, full);
    await expect(values.nth(5)).toHaveText(i === 1 ? '0' : '225');
  }
  await expect(values.nth(2)).toHaveText('450');
  await button('Top').tap();
  await expect(values.nth(1)).toHaveText('0');
  const downloading = page.waitForEvent('download');
  await button('Export report').tap();
  const json = await fs.readFile(await (await downloading).path(), 'utf8');
  expect(json).not.toContain('do-not-record');
  const report = JSON.parse(json);
  expect(report.measurement.cycles.map((c) => c.totalDelta)).toEqual([225, 225, 450]);
  expect(report.settings).toMatchObject({ strategy: 'Native', duration: 500, reposition: false, lengthMode: 'Long' });
});

test('position keeps more than ten opens and ignores hardware focus without shrink', async ({ page }) => {
  test.setTimeout(45000);
  await page.goto('/#position');
  for (let i = 0; i < 12; i++) {
    await ready(page);
    await page.locator('[data-lab-input]').tap();
    await page.getByLabel('Close drawer').tap();
    await expect(page.locator('.sheet')).toHaveCount(0);
  }
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export report' }).tap();
  const report = JSON.parse(await fs.readFile(await (await downloading).path(), 'utf8'));
  expect(report.previous).toHaveLength(11);
  expect(report.previous.at(-1).number).toBe(1);
  expect(report.measurement.cycles).toEqual([]);
});

async function viewportSample(page, layout, height, offsetTop = 0, scale = 1) {
  return page.evaluate(
    ({ layout, height, offsetTop, scale }) => {
      Object.defineProperty(window, 'innerHeight', { value: layout, configurable: true });
      for (const [key, value] of Object.entries({ height, offsetTop, scale })) {
        Object.defineProperty(visualViewport, key, { value, configurable: true });
      }
      visualViewport.dispatchEvent(new Event('resize'));
      return document.querySelector('.sheet')?.style.bottom;
    },
    { layout, height, offsetTop, scale },
  );
}

test('compare the same viewport sequence and retain runs without typed text', async ({ page }) => {
  await ios(page, 'safari');
  await page.goto('/#keyboard');
  const variants = ['Original', 'A', 'B', 'A+B', 'Native'];
  for (const variant of variants) {
    await page.getByRole('button', { name: variant, exact: true }).tap();
    await ready(page);
    const field = page.locator('[data-lab-input]');
    await field.tap();
    await field.fill('never-export-this');
    const guarded = variant === 'A' || variant === 'A+B';
    const native = variant === 'Native';
    const stable = native ? '' : '330px';
    expect(await viewportSample(page, 714, 384)).toBe(stable);
    expect(await viewportSample(page, 577, 384, 261)).toBe(guarded || native ? stable : '0px');
    expect(await viewportSample(page, 714, 384)).toBe(stable);
    expect(await viewportSample(page, 714, 384, 40)).toBe(native ? '' : '290px');
    expect(await viewportSample(page, 714, 260, 20, 2)).toBe(native ? '' : '290px');
    expect(await viewportSample(page, 400, 200)).toBe(native ? '' : '200px');
    await field.blur();
    expect(await viewportSample(page, 714, 714)).toBe('');
    await page.getByLabel('Close drawer').tap();
    await expect(page.locator('.sheet')).toHaveCount(0);
  }
  const downloading = page.waitForEvent('download');
  await page.getByTitle('Export report').tap();
  const json = await fs.readFile(await (await downloading).path(), 'utf8');
  expect(json).not.toContain('never-export-this');
  const report = JSON.parse(json);
  expect([...report.previous.reverse(), report].map((r) => r.settings.strategy)).toEqual(variants);
});

test('B defers an iOS pan until both blur and viewport recovery', async ({ page }) => {
  await ios(page, 'standalone');
  await page.goto('/#keyboard');
  await page.getByRole('button', { name: 'B', exact: true }).tap();
  await page.locator('.mobile-toggle').tap();
  await page.evaluate(() => window.scrollTo(0, 180));
  await ready(page);
  const origin = await page.evaluate(() => scrollY);
  expect(origin).toBeGreaterThan(0);
  const field = page.locator('[data-lab-input]');
  await field.tap();
  await viewportSample(page, 714, 384);
  await page.evaluate(() => {
    window.scrollTo(0, 55);
    window.dispatchEvent(new Event('scroll'));
  });
  await field.blur();
  await viewportSample(page, 714, 590);
  expect(await page.evaluate(() => scrollY)).toBe(55);
  await viewportSample(page, 714, 714);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(origin);
});

for (const [reposition, fixed] of [
  [false, false],
  [true, false],
  [true, true],
]) {
  test('multi-stage keyboard dismissal: reposition ' + reposition + ' fixed ' + fixed, async ({ page }) => {
    await ios(page, 'safari');
    await page.goto('/#keyboard');
    await page.getByRole('button', { name: reposition ? 'Original' : 'Native', exact: true }).tap();
    if (fixed) {
      await page.locator('.mobile-toggle').tap();
      await page.getByRole('switch', { name: 'Fixed top edge' }).tap();
    }
    await ready(page);
    const input = page.locator('[data-lab-input]');
    const sheet = page.locator('.sheet');
    const bottom = () => sheet.evaluate((e) => Math.round(e.getBoundingClientRect().bottom));
    const full = await bottom();
    await input.tap();
    await expect(input).toBeFocused();
    await page.keyboard.type('test');
    await expect(input).toHaveValue('test');
    async function resize(height) {
      await page.evaluate((h) => {
        Object.defineProperty(visualViewport, 'height', { value: h, configurable: true });
        visualViewport.dispatchEvent(new Event('resize'));
      }, height);
    }
    const inset = 294;
    await resize(full - inset);
    expect(await bottom()).toBe(reposition ? full - inset : full);
    if (reposition) {
      const field = await input.boundingBox();
      expect(field.y).toBeGreaterThanOrEqual(0);
      expect(field.y + field.height).toBeLessThanOrEqual(full - inset + 1);
    }
    const reduced = await sheet.boundingBox();
    await resize(full - inset);
    expect(await sheet.boundingBox()).toEqual(reduced);
    await page.locator('[data-vaul-handle]').tap();
    await expect(input).not.toBeFocused();
    await resize(full - (fixed ? 85 : 184));
    await resize(full - 24);
    await resize(full);
    expect(await bottom()).toBe(full);
    expect(await sheet.evaluate((el) => [el.style.height, el.style.bottom])).toEqual(['', '']);
    await expect(input).toHaveValue('test');
  });
}
