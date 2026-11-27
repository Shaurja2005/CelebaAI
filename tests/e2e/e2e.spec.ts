import { test, expect } from '@playwright/test';

test.describe('Jashn E2E Journeys', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('1. Wedding happy path — zero network calls on plan creation, budget edit, timeline, vendors, ideas, ICS', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    let apiCallsDuringCreate = 0;
    page.on('request', (req) => {
      if (req.url().includes('/api/')) apiCallsDuringCreate++;
    });

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Tell us about your event' })).toBeVisible();

    await page.getByLabel('Event title').fill("Priya & Arjun's Wedding");
    await page.getByLabel('Event date').fill('2028-10-15');
    await page.getByLabel('Location / City').fill('Mumbai, India');
    await page.getByRole('button', { name: 'Continue →' }).click();

    await expect(page.getByRole('heading', { name: 'Budget & guests' })).toBeVisible();
    await page.getByLabel('Expected guests').fill('150');
    await page.getByLabel(/Total budget/).fill('1500000');
    await page.getByRole('button', { name: 'Continue →' }).click();

    await expect(page.getByRole('heading', { name: 'Style & requirements' })).toBeVisible();
    await page.getByRole('checkbox', { name: 'Catering' }).click();
    await page.getByRole('checkbox', { name: 'elegant' }).click();
    await page.getByRole('checkbox', { name: 'traditional' }).click();
    await page.getByRole('checkbox', { name: 'vegetarian' }).click();

    apiCallsDuringCreate = 0;
    await page.getByRole('button', { name: '✨ Create My Plan' }).click();

    // Zero API calls for deterministic plan generation
    expect(apiCallsDuringCreate).toBe(0);

    // Tabs and Budget check
    await expect(page.getByRole('tab', { name: /Budget/ })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Venue' }).first()).toBeVisible();

    // Edit actual amount
    await page.getByRole('button', { name: 'Edit actual amount for Venue' }).click();
    await page.getByRole('spinbutton', { name: 'Edit actual amount for Venue' }).fill('100000');
    await page.getByRole('button', { name: 'Save' }).click();

    // Switch to Timeline + toggle + ICS export
    await page.getByRole('tab', { name: /Timeline/ }).click();
    await expect(page.getByRole('heading', { name: 'Timeline' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Day-of Run of Show/i })).toBeVisible();
    const milestoneCheckbox = page.getByRole('checkbox').first();
    await milestoneCheckbox.click();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Export \.ics/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.ics$/);

    // Switch to Vendors
    await page.getByRole('tab', { name: /Vendors/ }).click();
    await expect(page.getByRole('heading', { name: 'Vendor Checklist' })).toBeVisible();

    // Mock AI Ideas & Pin one
    await page.route('**/api/ideas', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          source: 'ai',
          aiUnavailable: false,
          ideas: [
            {
              id: 'e2e-idea-1',
              category: 'theme',
              title: 'Marigold Mandap Canopy',
              description: 'Use fresh seasonal marigolds for an uplifting outdoor canopy.',
              whyItFits: 'Fits traditional outdoor wedding vibe.',
              costTier: 'low',
              effort: 'low',
              budgetCategoryId: 'decor-flowers',
              source: 'ai',
            },
          ],
        }),
      });
    });

    await page.getByRole('tab', { name: /Ideas/ }).click();
    await page.getByRole('button', { name: /Generate Ideas/i }).click();
    await expect(page.getByText('Marigold Mandap Canopy')).toBeVisible();
    await page.getByRole('button', { name: 'Pin "Marigold Mandap Canopy"' }).click();
    await expect(page.getByText(/Pinned Ideas \(1\)/)).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('2. Birthday path — short-notice compression notice and kid-friendly refine', async ({
    page,
  }) => {
    await page.goto('/');
    await page.locator('label', { hasText: 'Birthday' }).click();
    await page.getByLabel('Event title').fill("Sam's 30th Birthday");

    const nearDate = new Date(Date.now() + 10 * 86_400_000).toISOString().slice(0, 10);
    await page.getByLabel('Event date').fill(nearDate);
    await page.getByLabel('Location / City').fill('New York, NY');
    await page.getByRole('button', { name: 'Continue →' }).click();

    await page.getByLabel('Expected guests').fill('25');
    await page.getByLabel(/Total budget/).fill('2000');
    await page.getByRole('button', { name: 'Continue →' }).click();
    await page.getByRole('button', { name: '✨ Create My Plan' }).click();

    await page.getByRole('tab', { name: /Timeline/ }).click();
    await expect(page.getByText(/Schedule compressed/i)).toBeVisible();

    await page.route('**/api/ideas', async (route) => {
      const post = route.request().postDataJSON() as { refine?: string };
      expect(post.refine).toBe('kid-friendly');
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ideas: [], source: 'curated', aiUnavailable: true }),
      });
    });
    await page.getByRole('tab', { name: /Ideas/ }).click();
    await page.getByLabel('Refine ideas preference').selectOption('kid-friendly');
    await page.getByRole('button', { name: /Generate Ideas/i }).click();
    await expect(page.getByText(/AI is currently unavailable/i)).toBeVisible();
  });

  test('3. Community path — local authority notice and assistant suggested task', async ({
    page,
  }) => {
    await page.goto('/');
    await page.locator('label', { hasText: 'Community Event' }).click();
    await page.getByLabel('Event title').fill('Spring Charity Fair');
    await page.getByLabel('Event date').fill('2028-05-20');
    await page.getByLabel('Location / City').fill('London, UK');
    await page.getByRole('button', { name: 'Continue →' }).click();

    await page.getByLabel('Expected guests').fill('500');
    await page.getByLabel(/Total budget/).fill('5000');
    await page.getByRole('button', { name: 'Continue →' }).click();
    await page.getByRole('button', { name: '✨ Create My Plan' }).click();

    await page.getByRole('tab', { name: /Vendors/ }).click();
    await page
      .getByRole('button', { name: /View checklist/i })
      .first()
      .click();
    await expect(page.getByText(/confirm with your local authority/i).first()).toBeVisible();

    await page.route('**/api/assist', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          inScope: true,
          reply: 'Coordinate volunteer shifts early.',
          suggestedTasks: [{ title: 'Assign safety marshals', weeksBeforeEvent: 4 }],
          source: 'ai',
        }),
      });
    });

    await page.getByRole('tab', { name: /Assistant/ }).click();
    await page.getByLabel('Message to assistant').fill('How should we handle crowd safety?');
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.getByText('Coordinate volunteer shifts early.')).toBeVisible();
    await page.getByRole('button', { name: /\+ Add to timeline: Assign safety marshals/i }).click();
    await page.getByRole('tab', { name: /Timeline/ }).click();
    await expect(page.getByText('Assign safety marshals')).toBeVisible();
  });

  test('4. Corrupt localStorage recovery, persistence, clear-data dialog, and print view', async ({
    page,
  }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.setItem('jashn.plan.v1', '{broken-json'));
    await page.reload();
    await expect(page.getByText(/unreadable and has been cleared safely/i)).toBeVisible();

    // Complete wizard
    await page.getByLabel('Event title').fill('Persistence Test Event');
    await page.getByLabel('Event date').fill('2028-11-11');
    await page.getByLabel('Location / City').fill('Bengaluru, India');
    await page.getByRole('button', { name: 'Continue →' }).click();
    await page.getByLabel('Expected guests').fill('80');
    await page.getByLabel(/Total budget/).fill('100000');
    await page.getByRole('button', { name: 'Continue →' }).click();
    await page.getByRole('button', { name: '✨ Create My Plan' }).click();
    await expect(page.getByRole('heading', { name: 'Persistence Test Event' })).toBeVisible();

    // Reload retains plan
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Persistence Test Event' })).toBeVisible();

    // Print view renders plan
    await page.getByRole('link', { name: /Print plan/i }).click();
    await expect(page).toHaveURL(/\/plan\/print/);
    await expect(page.getByRole('heading', { name: 'Persistence Test Event' })).toBeVisible();
    await page.getByRole('link', { name: /Back to Plan/i }).click();

    // Clear data dialog
    await page.getByRole('button', { name: /Clear Data/i }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Clear my data' }).click();
    await expect(page.getByRole('heading', { name: 'Tell us about your event' })).toBeVisible();
  });

  test('5. Keyboard-only flow & skip link + no horizontal overflow on viewport', async ({
    page,
  }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const skipLink = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skipLink).toBeFocused();

    // Check no horizontal scroll overflow
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });
});
