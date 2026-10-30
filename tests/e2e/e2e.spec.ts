import { test, expect } from '@playwright/test';

test.describe('Jashn E2E Journeys', () => {
  test.beforeEach(async ({ page }) => {
    // Clear localStorage before each test
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('1. Wedding happy path — wizard to plan tabs and interactions', async ({ page }) => {
    await page.goto('/');

    // Ensure wizard is displayed
    await expect(page.getByRole('heading', { name: 'Tell us about your event' })).toBeVisible();

    // Step 1: Basics
    await page.getByLabel('Event title').fill("Priya & Arjun's Wedding");
    // Pick future date (2028-10-15)
    await page.getByLabel('Event date').fill('2028-10-15');
    await page.getByLabel('Location / City').fill('Mumbai, India');
    await page.getByRole('button', { name: 'Continue →' }).click();

    // Step 2: Budget & Guests
    await expect(page.getByRole('heading', { name: 'Budget & guests' })).toBeVisible();
    await page.getByLabel('Expected guests').fill('150');
    await page.getByLabel(/Total budget/).fill('1500000');
    await page.getByRole('button', { name: 'Continue →' }).click();

    // Step 3: Style & requirements
    await expect(page.getByRole('heading', { name: 'Style & requirements' })).toBeVisible();
    await page.getByRole('checkbox', { name: 'elegant' }).click();
    await page.getByRole('checkbox', { name: 'traditional' }).click();
    await page.getByRole('checkbox', { name: 'vegetarian' }).click();

    // Submit wizard
    await page.getByRole('button', { name: '✨ Create My Plan' }).click();

    // Verification: Plan tabs are rendered
    await expect(page.getByRole('tab', { name: /Budget/ })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Timeline/ })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Vendors/ })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Ideas/ })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Assistant/ })).toBeVisible();

    // Budget Panel check
    await expect(page.getByText('Venue & Decor')).toBeVisible();

    // Switch to Timeline
    await page.getByRole('tab', { name: /Timeline/ }).click();
    await expect(page.getByRole('heading', { name: 'Event Timeline' })).toBeVisible();
    // Toggle first milestone checkbox
    const milestoneCheckbox = page.getByRole('checkbox').first();
    await expect(milestoneCheckbox).toBeVisible();
    await milestoneCheckbox.click();

    // Switch to Vendors
    await page.getByRole('tab', { name: /Vendors/ }).click();
    await expect(page.getByRole('heading', { name: 'Vendor Checklist' })).toBeVisible();

    // Switch to Ideas
    await page.getByRole('tab', { name: /Ideas/ }).click();
    await expect(page.getByRole('heading', { name: 'Event Ideas' })).toBeVisible();

    // Switch to Assistant
    await page.getByRole('tab', { name: /Assistant/ }).click();
    await expect(page.getByRole('heading', { name: 'Planning Assistant' })).toBeVisible();
  });

  test('2. Birthday path — short-notice compression flag', async ({ page }) => {
    await page.goto('/');

    // Select Birthday
    await page.locator('label', { hasText: 'Birthday' }).click();
    await page.getByLabel('Event title').fill("Sam's 30th Birthday");
    // Near date: within 2 weeks
    const today = new Date();
    const nearDate = new Date(today.getTime() + 10 * 24 * 60 * 60 * 1000);
    const dateStr = nearDate.toISOString().slice(0, 10);

    await page.getByLabel('Event date').fill(dateStr);
    await page.getByLabel('Location / City').fill('New York, NY');
    await page.getByRole('button', { name: 'Continue →' }).click();

    // Step 2
    await page.getByLabel('Expected guests').fill('25');
    await page.getByLabel(/Total budget/).fill('2000');
    await page.getByRole('button', { name: 'Continue →' }).click();

    // Step 3 & Submit
    await page.getByRole('button', { name: '✨ Create My Plan' }).click();

    // Check timeline shows compression notice
    await page.getByRole('tab', { name: /Timeline/ }).click();
    await expect(page.getByText(/compressed/i)).toBeVisible();
  });

  test('3. Community path — safety category and local authority notice', async ({ page }) => {
    await page.goto('/');

    // Select Community
    await page.locator('label', { hasText: 'Community Event' }).click();
    await page.getByLabel('Event title').fill('Spring Charity Fair');
    await page.getByLabel('Event date').fill('2028-05-20');
    await page.getByLabel('Location / City').fill('London, UK');
    await page.getByRole('button', { name: 'Continue →' }).click();

    // Step 2
    await page.getByLabel('Expected guests').fill('500');
    await page.getByLabel(/Total budget/).fill('5000');
    await page.getByRole('button', { name: 'Continue →' }).click();

    // Step 3 & Submit
    await page.getByRole('button', { name: '✨ Create My Plan' }).click();

    // Check Vendors tab has authority confirmation phrase
    await page.getByRole('tab', { name: /Vendors/ }).click();
    await expect(page.getByText(/local authority/i).first()).toBeVisible();
  });

  test('4. Persistence and Clear Data flow', async ({ page }) => {
    await page.goto('/');

    // Complete wizard
    await page.getByLabel('Event title').fill('Persistence Test Event');
    await page.getByLabel('Event date').fill('2028-11-11');
    await page.getByLabel('Location / City').fill('Bengaluru, India');
    await page.getByRole('button', { name: 'Continue →' }).click();

    await page.getByLabel('Expected guests').fill('80');
    await page.getByLabel(/Total budget/).fill('100000');
    await page.getByRole('button', { name: 'Continue →' }).click();

    await page.getByRole('button', { name: '✨ Create My Plan' }).click();
    await expect(page.getByText('Persistence Test Event')).toBeVisible();

    // Reload page — plan must persist from localStorage
    await page.reload();
    await expect(page.getByText('Persistence Test Event')).toBeVisible();

    // Clear plan
    page.on('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: /Start Over/i }).click();

    // App returns to wizard
    await expect(page.getByRole('heading', { name: 'Tell us about your event' })).toBeVisible();
  });
});
