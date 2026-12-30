import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function clickBackdrop(page: Page) {
  const overlay = page.locator('[data-vaul-overlay]');
  await expect(overlay).toHaveCSS('opacity', '1');
  await overlay.click({ position: { x: 8, y: 8 } });
}

test.beforeEach(async ({ page }) => {
  await page.goto('/controlled');
});

test.describe('Controlled drawer', () => {
  test('should not close when clicked on overlay and only the open prop is passsed', async ({ page }) => {
    await expect(page.getByTestId('content')).not.toBeVisible();
    await page.getByTestId('trigger').click();
    await expect(page.getByTestId('content')).toBeVisible();
    await clickBackdrop(page);
    await expect(page.getByTestId('content')).toHaveAttribute('data-state', 'open');
    await expect(page.getByTestId('content')).toBeVisible();
  });

  test('should close when clicked on overlay and open and onOpenChange props are passed', async ({ page }) => {
    await expect(page.getByTestId('fully-controlled-content')).not.toBeVisible();
    await page.getByTestId('fully-controlled-trigger').click();
    await expect(page.getByTestId('fully-controlled-content')).toBeVisible();
    await clickBackdrop(page);
    await expect(page.getByTestId('fully-controlled-content')).not.toBeVisible();
  });
});
