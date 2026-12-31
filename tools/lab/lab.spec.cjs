const { test, expect } = require('@playwright/test');
const fs = require('node:fs/promises');
async function controls(page) {
  const button = page.locator('.mobile-toggle');
  await expect(button).toBeAttached();
  if (await button.isVisible()) await button.click();
  await expect(page.getByRole('switch', { name: 'Live readout' })).toBeVisible();
}
async function launch(page) {
  await page.getByRole('button', { name: 'Open drawer' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
}
async function close(page) {
  await page.getByLabel('Close drawer').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}
test('mobile controls, threshold, reset, theme and explicit close', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Standard drawer')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  await page.getByLabel('Dark mode').click();
  await expect(page.getByLabel('Light mode')).toBeVisible();
  await controls(page);
  const range = page.getByRole('slider', { name: 'Close threshold' });
  await range.press('ArrowRight');
  await expect(range).toHaveValue('30');
  await page.getByText('Reset').click();
  await expect(range).toHaveValue('25');
  await page.getByRole('switch', { name: 'Dismissible' }).click();
  await launch(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeVisible();
  await close(page);
});
test('bottom sheet width, low opacity edge and reset', async ({ page }) => {
  await page.goto('/');
  await controls(page);
  const width = page.getByRole('combobox', { name: 'Desktop width' });
  const viewport = await page.evaluate(() => document.documentElement.clientWidth);
  const desktop = viewport > 730;
  const sheet = page.locator('.sheet');
  const opacity = page.getByRole('slider', { name: 'Overlay opacity' });
  if (desktop) await width.selectOption('480px');
  else await expect(page.locator('.desktop-width')).toBeHidden();
  await opacity.press('Home');
  for (const value of [0, 5, 10, 15]) {
    if (value) await opacity.press('ArrowRight');
    await expect(opacity).toHaveValue(String(value));
    await launch(page);
    await expect(sheet).toHaveCSS('border-top-left-radius', '6px');
    if (value <= 10) await expect(sheet).not.toHaveCSS('box-shadow', 'none');
    else await expect(sheet).toHaveCSS('box-shadow', 'none');
    const box = await sheet.boundingBox();
    expect(box.width).toBe(desktop ? 480 : viewport);
    expect(box.x).toBeCloseTo((viewport - box.width) / 2, 0);
    await close(page);
  }
  if (desktop) {
    await width.selectOption('100%');
    await launch(page);
    expect((await sheet.boundingBox()).width).toBe(viewport);
    await close(page);
    await page.getByText('Reset').click();
    await expect(width).toHaveValue('640px');
  }
});
test('duration and custom curve control entry, exit, overlay and reset', async ({ page }) => {
  await page.goto('/');
  await controls(page);
  const duration = page.getByRole('slider', { name: 'Duration' });
  const curve = page.getByRole('combobox', { name: 'Curve' });
  await expect(duration).toHaveValue('500');
  await duration.press('End');
  await curve.selectOption('Sheet-like');
  const x1 = page.getByRole('spinbutton', { name: 'x1' });
  await x1.fill('0.35');
  await x1.press('Enter');
  await expect(curve).toHaveValue('Custom');
  await x1.fill('2');
  await x1.press('Enter');
  await expect(x1).toHaveValue('0.35');
  await launch(page);
  const sheet = page.locator('.sheet');
  for (const el of [sheet, page.locator('.shade')]) {
    await expect(el).toHaveCSS('animation-duration', '1s');
    await expect(el).toHaveCSS('animation-timing-function', 'cubic-bezier(0.35, 0.9, 0.24, 1)');
  }
  await page.getByLabel('Close drawer').click();
  await expect(sheet).toHaveAttribute('data-state', 'closed');
  await expect(sheet).toHaveCSS('animation-duration', '1s');
  await expect(sheet).toHaveCount(0);
  await page.getByText('Reset').click();
  await expect(duration).toHaveValue('500');
  await expect(curve).toHaveValue('Vaul classic');
});

test('snap transition follows the selected motion', async ({ page }) => {
  await page.goto('/#snap');
  await controls(page);
  await page.getByRole('slider', { name: 'Duration' }).press('ArrowLeft');
  await page.getByRole('combobox', { name: 'Curve' }).selectOption('Soft settle');
  await launch(page);
  await page.getByRole('button', { name: '93%' }).click();
  await expect(page.locator('.sheet')).toHaveCSS('transition-duration', '0.495s');
  await expect(page.locator('.sheet')).toHaveCSS('transition-timing-function', 'cubic-bezier(0.22, 0.68, 0.28, 1.08)');
});

test('snap state and dimming', async ({ page }) => {
  await page.goto('/#snap');
  await controls(page);
  await page.getByRole('combobox', { name: 'Dim from' }).selectOption('0');
  await launch(page);
  await expect(page.locator('.shade')).toHaveCSS('opacity', '1');
  await page.getByRole('button', { name: '93%' }).click();
  await expect(page.getByRole('button', { name: '93%' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('dd').nth(3)).toHaveText('93%');
  await close(page);
});
test('scrolling, navigation and new event log', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Scrolling' }).click();
  await launch(page);
  await page.locator('li').last().scrollIntoViewIfNeeded();
  await expect.poll(() => page.locator('.sheet-body').evaluate((e) => e.scrollTop)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByText('Event log').click();
  await expect(page.locator('.events')).toContainText('open → true');
});
test('field focus and JSON export, without typed text', async ({ page }) => {
  await page.goto('/#keyboard');
  await controls(page);
  await page.getByRole('switch', { name: 'Live readout' }).click();
  await launch(page);
  await page.locator('input[data-lab-input]').fill('never-export-this');
  await expect(page.locator('.readout')).toContainText('Focus: true');
  await close(page);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export report' }).click();
  const text = await fs.readFile(await (await download).path(), 'utf8');
  expect(text).not.toContain('never-export-this');
  const data = JSON.parse(text);
  expect(data.events.some((e) => e.focus)).toBe(true);
  expect(data.state.open).toBe(false);
  expect(data.settings.readout).toBe(true);
});
