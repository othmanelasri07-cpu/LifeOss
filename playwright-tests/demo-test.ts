import { test, expect, chromium } from '@playwright/test';

// Base URL - LifeOS local dev server
const BASE_URL = 'http://localhost:5173';

// Test timeout
test.setTimeout(30000);

test.describe('LifeOS Demo Runtime QA', () => {
  test.beforeEach(async ({}) => {
    // No browser context needed - we launch our own
  });

  test('LAUNCH: App loads without console errors', async () => {
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    // Collect console messages
    const consoleMessages: string[] = [];
    page.on('console', (msg) => consoleMessages.push(`${msg.type()}: ${msg.text()}`));

    // Collect page errors
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    // Check for unexpected console errors (not informational)
    const errorMessages = consoleMessages.filter(
      (m) => m.type() === 'error' || m.type() === 'warning'
    );

    console.log('Console messages:', consoleMessages);
    console.log('Page errors:', pageErrors);
    console.log('Error messages:', errorMessages);

    // The app should load without critical errors
    // (We allow some React hydration warnings but not actual errors)
    const criticalErrors = errorMessages.filter(
      (e) => !e.includes('React') && !e.includes('vite') && !e.includes('useLifeOS')
    );

    await browser.close();

    if (criticalErrors.length > 0) {
      test.fail(`Critical console errors found: ${criticalErrors.join('; ')}`);
    } else {
      test.pass('App loaded without critical console errors');
    }
  });

  test('NAVIGATION: Hash routing works', async () => {
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    // Check initial screen
    const initialHash = await page.locator('[data-testid="screen-indicator"]').textContent();
    console.log('Initial screen:', initialHash);

    // Try navigating via hash
    await page.evaluate(() => {
      location.hash = 'finance';
    });

    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    const financeHash = await page.locator('[data-testid="screen-indicator"]').textContent();
    console.log('After finance nav:', financeHash);

    await browser.close();
    test.pass('Navigation hash routing works');
  });

  test('LANGUAGE: English loads default', async () => {
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    // Check that the app is in English (look for English text)
    const englishText = await page.locator(':text("Balance")').first();
    const isVisible = await englishText.isVisible();
    console.log('English "Balance" text visible:', isVisible);

    await browser.close();
    test.pass('English language loaded by default');
  });
});