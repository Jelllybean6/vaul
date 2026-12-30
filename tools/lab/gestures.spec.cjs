const { test, expect } = require('@playwright/test');

test('threshold distinguishes identical slow pulls and preserves a fast flick', async ({ page }) => {
  const client = await page.context().newCDPSession(page);
  const touch = (type, x, y) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }],
    });
  for (const [threshold, fast, closed] of [
    [25, false, true],
    [90, false, false],
    [90, true, true],
  ]) {
    await page.goto('/?run=' + threshold + fast);
    await page.locator('.mobile-toggle').tap();
    const range = page.getByRole('slider', { name: 'Close threshold' });
    if (threshold === 90) {
      await range.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      const r = await range.boundingBox();
      await touch('touchStart', r.x + r.width * 0.2, r.y + r.height / 2);
      for (let i = 2; i <= 10; i++) await touch('touchMove', r.x + (r.width * i) / 10, r.y + r.height / 2);
      await touch('touchEnd');
    }
    await expect(range).toHaveValue(String(threshold));
    await page.locator('.primary').tap();
    const drawer = page.locator('.sheet');
    await drawer.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    const grip = await page.locator('[data-vaul-handle]').boundingBox();
    const x = grip.x + grip.width / 2,
      y = grip.y + 2;
    const distance = (await drawer.boundingBox()).height * 0.38;
    await touch('touchStart', x, y);
    if (!fast) await page.waitForTimeout(550);
    await touch('touchMove', x, y + distance * 0.55);
    await touch('touchMove', x, y + distance);
    await expect(drawer).toHaveClass(/vaul-dragging/);
    await touch('touchEnd');
    if (closed) await expect(drawer).toHaveCount(0);
    else {
      await expect(drawer).not.toHaveClass(/vaul-dragging/);
      await expect(drawer).toHaveAttribute('data-state', 'open');
      await expect
        .poll(() => drawer.evaluate((el) => Math.round(el.getBoundingClientRect().bottom)))
        .toBe(await page.evaluate(() => innerHeight));
    }
  }
});
