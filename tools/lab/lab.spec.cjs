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
test('snap state and dimming', async ({ page }) => {
  await page.goto('/#snap');
  await controls(page);
  await page.locator('select').selectOption('0');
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
