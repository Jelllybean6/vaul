const { test, expect } = require('@playwright/test');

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
    const handle = await page.locator('[data-vaul-handle]').boundingBox();
    await page.mouse.move(handle.x + 16, handle.y + 2);
    await page.mouse.down();
    expect(Math.abs((await y()) - before), 'press').toBeLessThan(2);
    await page.mouse.move(handle.x + 16, handle.y + 18, { steps: 8 });
    expect(Math.abs((await y()) - before), 'move').toBeLessThan(2);
    await page.mouse.up();
    expect(Math.abs((await y()) - before), 'release').toBeLessThan(2);
    await page.getByLabel('Close drawer').tap();
    await expect(page.locator('.sheet')).toHaveCount(0);
    await expect.poll(y).toBeCloseTo(before, 0);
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
for (const [reposition, fixed] of [
  [false, false],
  [true, false],
  [true, true],
]) {
  test('multi-stage keyboard dismissal: reposition ' + reposition + ' fixed ' + fixed, async ({ page }) => {
    await ios(page, 'safari');
    await page.goto('/#keyboard');
    if (!reposition || fixed) {
      await page.locator('.mobile-toggle').tap();
      await page.getByRole('switch', { name: fixed ? 'Fixed top edge' : 'Reposition inputs' }).tap();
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
    const inset = fixed ? 125 : 294;
    await resize(full - inset);
    expect(await bottom()).toBe(reposition ? full - inset : full);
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
