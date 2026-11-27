import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Accessibility (axe-core)', () => {
  test('landing wizard has 0 axe violations (light mode)', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();

    expect(results.violations).toEqual([]);
  });

  test('landing wizard has 0 axe violations (dark mode)', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();

    expect(results.violations).toEqual([]);
  });

  test('plan overview, print view, and 404 have 0 axe violations', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    await page.getByLabel('Event title').fill('A11y Test Celebration');
    await page.getByLabel('Event date').fill('2028-12-01');
    await page.getByLabel('Location / City').fill('Delhi, India');
    await page.getByRole('button', { name: 'Continue →' }).click();

    await page.getByLabel('Expected guests').fill('100');
    await page.getByLabel(/Total budget/).fill('200000');
    await page.getByRole('button', { name: 'Continue →' }).click();

    await page.getByRole('button', { name: '✨ Create My Plan' }).click();
    await expect(page.getByRole('tab', { name: /Budget/ })).toBeVisible();

    const overviewResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(overviewResults.violations).toEqual([]);

    // Print route
    await page.goto('/plan/print');
    await expect(page.getByRole('heading', { name: 'A11y Test Celebration' })).toBeVisible();
    const printResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(printResults.violations).toEqual([]);

    // 404 route
    await page.goto('/nonexistent-route-check');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    const notFoundResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(notFoundResults.violations).toEqual([]);
  });

  test('renders cleanly with forced-colors and reduced-motion emulated', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Tell us about your event' })).toBeVisible();
  });
});
