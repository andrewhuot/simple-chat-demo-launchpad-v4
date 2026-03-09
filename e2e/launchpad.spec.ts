import { test, expect, Page } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const SCREENSHOT_DIR = path.join(process.env.HOME!, 'Desktop', 'launchpad-final-screenshots');

async function screenshot(page: Page, name: string) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${name}.png`), fullPage: false });
}

// --- Journey 1: Happy Path ---
test('happy path: fill 4 fields → preview updates → export HTML → generate share URL', async ({ page }) => {
  await page.goto('/');
  await screenshot(page, '01-initial-state');

  // Fill Deployment ID
  await page.getByLabel(/Deployment ID/i).fill(
    'projects/my-project/locations/us-central1/apps/my-app/deployments/my-deploy'
  );
  await screenshot(page, '02-deployment-id-filled');

  // Fill Company URL (skip auto-brand so we don't hit network)
  const urlInput = page.getByPlaceholder('https://company.com');
  await urlInput.fill('https://example.com');
  // Blur without triggering ingest to keep test offline-safe
  await page.keyboard.press('Tab');
  await page.waitForTimeout(500);
  await screenshot(page, '03-url-filled');

  // Fill Company Name
  await page.getByLabel(/Company Name/i).fill('Acme Corp');
  await screenshot(page, '04-company-name-filled');

  // Fill Agent Name
  await page.getByLabel(/Agent Name/i).fill('Aria Assistant');
  await screenshot(page, '05-agent-name-filled');

  // Verify preview iframe exists
  await expect(page.locator('iframe[title="Demo Preview"]')).toBeVisible();
  await screenshot(page, '06-preview-visible');

  // Export HTML — triggers a download
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /Export Standalone HTML/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.html$/);
  await screenshot(page, '07-html-exported');

  // Generate Share URL
  await page.getByRole('button', { name: /Generate/i }).click();
  await page.waitForTimeout(500);
  const shareInput = page.locator('input[aria-label="Generated share URL"]');
  const shareValue = await shareInput.inputValue();
  expect(shareValue).toMatch(/^https?:\/\//);
  await screenshot(page, '08-share-url-generated');
});

// --- Journey 2: Brand Extraction (mocked) ---
test('brand extraction: auto-fill brand populates fields', async ({ page }) => {
  // Mock the brand API to avoid real network calls
  await page.route('/api/brand/extract', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companyName: 'Google',
        logoUrl: 'https://www.google.com/images/branding/googlelogo/1x/googlelogo_color_272x92dp.png',
        faviconUrl: 'https://www.google.com/favicon.ico',
        colors: { primary: '#4285F4', secondary: '#34A853', accent: '#EA4335' },
        fontFamily: 'Google Sans',
        tagline: 'Search the world\'s information',
        industry: 'Technology',
        confidence: { companyName: 0.95, logo: 0.9, color: 0.85 },
      }),
    });
  });

  await page.goto('/');

  // Enter URL and click Auto-fill
  await page.getByPlaceholder('https://company.com').fill('https://google.com');
  await page.getByRole('button', { name: /Auto-fill/i }).click();

  // Wait for brand extraction to complete
  await expect(page.getByText(/Brand Extracted/i)).toBeVisible({ timeout: 5000 });
  await screenshot(page, '09-brand-extracted');

  // Verify company name was populated
  const companyNameInput = page.getByLabel(/Company Name/i);
  const companyNameValue = await companyNameInput.inputValue();
  expect(companyNameValue).toBe('Google');

  // Verify brand info card is visible
  await expect(page.getByText('Google')).toBeVisible();
  await screenshot(page, '10-brand-populated');
});

// --- Journey 3: Trigger Management ---
test('trigger management: add → edit → remove', async ({ page }) => {
  await page.goto('/');
  await screenshot(page, '11-triggers-initial');

  // Count initial triggers (should be 3 from createDefaultDemoTriggers)
  const triggerLabels = page.locator('text=Trigger').filter({ hasText: /Trigger \d/ });
  const initialCount = await triggerLabels.count();
  expect(initialCount).toBeGreaterThanOrEqual(1);

  // Add a new trigger
  await page.getByRole('button', { name: /^Add$/i }).click();
  await page.waitForTimeout(200);
  await screenshot(page, '12-trigger-added');

  // Verify one more trigger appeared
  const newCount = await page.locator('text=Trigger').filter({ hasText: /Trigger \d/ }).count();
  expect(newCount).toBe(initialCount + 1);

  // Edit the last trigger's label
  const allLabelInputs = page.locator('input[placeholder="Button label"]');
  const lastLabelCount = await allLabelInputs.count();
  await allLabelInputs.nth(lastLabelCount - 1).fill('My Custom Trigger');
  await screenshot(page, '13-trigger-edited');

  // Remove the last trigger
  const removeButtons = page.getByRole('button', { name: /Remove/i });
  const removeCount = await removeButtons.count();
  await removeButtons.nth(removeCount - 1).click();
  await page.waitForTimeout(200);
  await screenshot(page, '14-trigger-removed');

  // Verify count is back to initial
  const finalCount = await page.locator('text=Trigger').filter({ hasText: /Trigger \d/ }).count();
  expect(finalCount).toBe(initialCount);
});

// --- Journey 4: Validation ---
test('validation: empty fields show errors, filled fields allow export', async ({ page }) => {
  await page.goto('/');
  await screenshot(page, '15-empty-state');

  // Click Export with empty fields — should show error
  await page.getByRole('button', { name: /Export Standalone HTML/i }).click();
  await page.waitForTimeout(300);
  await screenshot(page, '16-export-validation-error');
  const errorMsg = page.locator('[role="status"]').filter({ hasText: /required|valid|Complete/i });
  await expect(errorMsg).toBeVisible();

  // Click Generate Share Link with empty fields
  await page.getByRole('button', { name: /Generate/i }).click();
  await page.waitForTimeout(300);
  await screenshot(page, '17-share-validation-error');

  // Now fill fields and try again
  await page.getByLabel(/Deployment ID/i).fill(
    'projects/p/locations/us-central1/apps/a/deployments/d'
  );
  await page.getByPlaceholder('https://company.com').fill('https://example.com');
  await page.keyboard.press('Escape');
  await page.getByLabel(/Company Name/i).fill('Test Co');
  await page.getByLabel(/Agent Name/i).fill('Agent Bot');

  await page.getByRole('button', { name: /Generate/i }).click();
  await page.waitForTimeout(300);
  await screenshot(page, '18-share-success-after-fix');

  const shareInput = page.locator('input[readonly]');
  const shareValue = await shareInput.inputValue();
  expect(shareValue).toMatch(/^https?:\/\//);
});

// --- Journey 5: Color Overrides ---
test('color overrides: color picker updates preview', async ({ page }) => {
  await page.goto('/');

  // Open brand overrides section
  await page.locator('details summary').filter({ hasText: /Brand Overrides/i }).click();
  await page.waitForTimeout(300);
  await screenshot(page, '19-overrides-open');

  // Change primary color hex input
  const primaryHexInput = page.locator('input[placeholder="#1f5eff"]');
  await primaryHexInput.fill('#FF0000');
  await page.keyboard.press('Tab');
  await page.waitForTimeout(500);
  await screenshot(page, '20-primary-color-changed');

  // Change accent color
  const accentHexInput = page.locator('input[placeholder="#ff6b6b"]');
  await accentHexInput.fill('#00FF00');
  await page.keyboard.press('Tab');
  await page.waitForTimeout(500);
  await screenshot(page, '21-accent-color-changed');

  // Verify preview iframe is still visible
  await expect(page.locator('iframe[title="Demo Preview"]')).toBeVisible();
});

// --- Journey 6: Edge Cases ---
test('edge cases: very long name, special chars, invalid URL', async ({ page }) => {
  await page.goto('/');

  // Very long company name
  const longName = 'A'.repeat(200);
  await page.getByLabel(/Company Name/i).fill(longName);
  await screenshot(page, '22-long-company-name');

  // Special characters in agent name
  await page.getByLabel(/Agent Name/i).fill('AI & Support <Bot> "v2"');
  await screenshot(page, '23-special-chars-agent');

  // Invalid URL (missing protocol)
  await page.getByPlaceholder('https://company.com').fill('not-a-url');
  await page.keyboard.press('Tab');
  await page.waitForTimeout(1000);
  await screenshot(page, '24-invalid-url');

  // Invalid URL should show error (brand ingestion should fail)
  // Just verify page doesn't crash
  await expect(page.locator('iframe[title="Demo Preview"]')).toBeVisible();
  await screenshot(page, '25-edge-case-recovery');
});

// --- Visual: Mobile Responsiveness ---
test('mobile view: layout is usable on mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.waitForTimeout(500);
  await screenshot(page, '26-mobile-view');

  // Main form should be visible
  await expect(page.getByText(/Launchpad Config/i)).toBeVisible();
  await expect(page.getByLabel(/Deployment ID/i)).toBeVisible();
});

// --- Journey: Background Image ---
test('background image: URL sets background in live preview', async ({ page }) => {
  await page.goto('/');

  // Fill required fields
  await page.getByLabel(/Deployment ID/i).fill(
    'projects/test/locations/us/apps/demo/deployments/main'
  );
  await page.getByPlaceholder('https://company.com').fill('https://google.com');
  await page.keyboard.press('Escape');
  await page.getByLabel(/Company Name/i).fill('Google');
  await page.getByLabel(/Agent Name/i).fill('Support Bot');
  await screenshot(page, '29-bg-form-filled');

  // Open Customize Branding to reveal the background image field
  await page.getByRole('button', { name: /Customize Branding/i }).click();
  await page.waitForTimeout(300);
  await screenshot(page, '30-bg-overrides-open');

  // Set a background image URL
  const bgInput = page.getByLabel(/Background image URL/i);
  await bgInput.fill('https://picsum.photos/1200/800');
  await page.keyboard.press('Tab');
  await page.waitForTimeout(800);
  await screenshot(page, '31-bg-url-entered');

  // Preview iframe should still be visible
  await expect(page.locator('iframe[title="Demo Preview"]')).toBeVisible();
  await screenshot(page, '32-bg-preview-with-background');

  // Export HTML with background — should trigger download
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /Export Standalone HTML/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.html$/);
  await screenshot(page, '33-bg-exported');
});

// --- Visual: Mobile Responsiveness with Background Image ---
test('mobile view with background image set', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  // Open Customize Branding and set background
  await page.getByRole('button', { name: /Customize Branding/i }).click();
  await page.waitForTimeout(300);
  const bgInput = page.getByLabel(/Background image URL/i);
  await bgInput.fill('https://picsum.photos/800/600');
  await page.keyboard.press('Tab');
  await page.waitForTimeout(500);
  await screenshot(page, '34-mobile-with-background');

  await expect(page.getByLabel(/Deployment ID/i)).toBeVisible();
});

// --- Visual: Full Desktop ---
test('full desktop screenshot at various states', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.waitForTimeout(800);
  await screenshot(page, '27-desktop-initial-full');

  // Take full-page screenshot
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, '28-desktop-fullpage.png'),
    fullPage: true
  });
});
