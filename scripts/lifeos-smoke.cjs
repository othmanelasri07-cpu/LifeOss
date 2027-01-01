const { spawn } = require('node:child_process');
const fs = require('node:fs');
const { chromium } = require('playwright');

const server = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
  stdio: 'ignore',
  shell: process.platform === 'win32',
});
const testServer = spawn('npm', ['run', 'dev', '--', '--host', '127.0.0.1', '--port', '5174', '--strictPort'], {
  stdio: 'ignore',
  shell: process.platform === 'win32',
});

async function captureComparison(browser, name, designPath, appHash, width = 390, storage = [], openQuickAdd = false, credentials = null) {
  const context = await browser.newContext();
  if (storage.length > 0) {
    await context.addInitScript((items) => {
      if (location.origin === 'http://127.0.0.1:4173') {
        for (const [key, value] of items) localStorage.setItem(key, value);
      }
    }, storage);
  }
  const comparison = await context.newPage();
  const comparisonConsoleErrors = [];
  comparison.on('console', (message) => { if (message.type() === 'error') comparisonConsoleErrors.push(message.text()); });
  // Give the comparison shell the app's origin so Firebase Auth persistence works in its iframe.
  await comparison.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
  const frameHeight = name === 'social' ? 2200 : name === 'auth' || name === 'quick-add' ? 844 : 1600;
  await comparison.setViewportSize({ width: width * 2 + 40, height: Math.min(frameHeight + 56, 2400) });
  await comparison.setContent(`<!doctype html>
    <html><head><style>
      *{box-sizing:border-box}body{margin:0;padding:8px;background:#eef0ee;font:700 12px Arial,sans-serif}
      main{display:grid;grid-template-columns:${width}px ${width}px;gap:12px;width:${width * 2 + 12}px}
      section{min-width:0}h2{height:24px;margin:0 0 4px;color:#334155;font-size:11px;letter-spacing:.08em}
      iframe{display:block;width:${width}px;height:${frameHeight}px;border:1px solid #cbd5e1;border-radius:12px;background:white}
    </style></head><body><main>
      <section><h2>STITCH REFERENCE · ${name.toUpperCase()}</h2><iframe class="design" src="http://127.0.0.1:5174/${designPath}"></iframe></section>
      <section><h2>LIFEOS APP · ${name.toUpperCase()}</h2><iframe class="app" src="http://127.0.0.1:4173/#${appHash}"></iframe></section>
    </main></body></html>`);
  await comparison.frameLocator('iframe.design').locator('body').waitFor({ timeout: 20000 });
  await comparison.frameLocator('iframe.app').locator('#root > *').first().waitFor({ timeout: 20000 });
  const appFrame = comparison.frameLocator('iframe.app');
  if (name === 'auth') {
    await appFrame.getByRole('heading', { name: /welcome back/i }).waitFor({ timeout: 15000 });
  }
  if (credentials) {
    await appFrame.getByRole('heading', { name: /welcome back/i }).waitFor({ timeout: 15000 });
    await appFrame.getByLabel(/email/i).fill(credentials.email);
    await appFrame.getByLabel('Password', { exact: true }).fill(credentials.password);
    await appFrame.locator('form').getByRole('button', { name: /sign in/i }).click();
    await appFrame.getByRole('heading', { name: /good morning!/i }).waitFor({ timeout: 20000 });
    if (width >= 360) {
      try {
        await appFrame.getByRole('button', { name: /synced/i }).waitFor({ timeout: 15000 });
      } catch {
        const authUi = await appFrame.locator('body').innerText().catch(() => '<unavailable>');
        throw new Error('Emulator login did not reach signed-in state. App UI: ' + authUi.slice(0, 1800) + ' | Browser console: ' + comparisonConsoleErrors.join(' || '));
      }
    } else {
      await appFrame.getByText(/alice_test/i).waitFor({ timeout: 15000 });
    }
    await comparison.waitForTimeout(250);
    if (width < 360) {
      await appFrame.locator('body').evaluate((_, hash) => { window.location.hash = hash; }, appHash);
    } else if (appHash === 'profile') {
      await appFrame.getByRole('button', { name: /synced/i }).click();
    } else if (appHash === 'settings') {
      await appFrame.getByRole('button', { name: /synced/i }).click();
      await appFrame.getByRole('heading', { name: /^profile$/i }).waitFor({ timeout: 15000 });
      await appFrame.getByRole('button', { name: /^settings$/i }).click();
    } else if (appHash === 'social') {
      await appFrame.getByRole('button', { name: /^friends$/i }).click();
    } else {
      await appFrame.locator('body').evaluate((hash) => { window.location.hash = hash; }, appHash);
    }
    const expectedHeading = appHash === 'social' ? /^social$/i : appHash === 'profile' ? /^profile$/i : /^settings$/i;
    try {
      await appFrame.getByRole('heading', { name: expectedHeading }).waitFor({ timeout: 15000 });
    } catch {
      const routeUi = await appFrame.locator('body').innerText().catch(() => '<unavailable>');
      const appFrameUrl = comparison.frames().find((frame) => frame.url().includes('127.0.0.1:4173'))?.url() || '<unknown>';
      throw new Error(`Signed-in route ${appHash} did not render. Frame URL: ${appFrameUrl}. App UI: ${routeUi.slice(0, 1800)}. Browser console: ${comparisonConsoleErrors.join(' || ')}`);
    }
    if (appHash === 'social') {
      const socialText = await appFrame.locator('body').innerText();
      if (/could not load social hub|impossible de charger le hub social/i.test(socialText)) {
        throw new Error('Signed-in social hub displayed a load-error toast in the comparison browser.');
      }
      const permissionErrors = comparisonConsoleErrors.filter((message) => /missing or insufficient permissions|permission-denied/i.test(message));
      if (permissionErrors.length) throw new Error('Signed-in social hub console permission errors: ' + permissionErrors.join(' | '));
    }
  }
  if (openQuickAdd) {
    await appFrame.getByRole('button', { name: 'Quick Add' }).click();
    await appFrame.getByRole('dialog').waitFor({ timeout: 10000 });
  }
  const appDimensions = await appFrame.locator('html').evaluate((element) => ({
    viewport: element.ownerDocument.defaultView?.innerWidth ?? 0,
    document: element.scrollWidth,
  }));
  if (appDimensions.document > appDimensions.viewport + 1) {
    throw new Error(`Horizontal overflow in ${name} at ${width}px: ${JSON.stringify(appDimensions)}`);
  }
  await comparison.waitForTimeout(500);
  await comparison.screenshot({ path: `artifacts/compare-${name}-${width}.png`, fullPage: true });
  await context.close();
}

async function waitForServer(url, timeoutMs = 30000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // Preview server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error('Vite preview server did not start in time.');
}

(async () => {
  let browser;
  let page;
  try {
    const url = 'http://127.0.0.1:4173';
    await Promise.all([waitForServer(url), waitForServer('http://127.0.0.1:5174')]);
    browser = await chromium.launch({ headless: true });
    page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    fs.mkdirSync('artifacts', { recursive: true });
    const pageErrors = [];
    const consoleErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForSelector('#root > *', { timeout: 15000 });
    await page.waitForFunction(() => {
      const text = document.querySelector('#root')?.textContent || '';
      return /continue as guest|welcome to lifeos|welcome back/i.test(text);
    }, null, { timeout: 20000 });

    const initialText = await page.locator('#root').innerText();
    if (!initialText.trim()) throw new Error('The React root rendered no visible content.');

    // Verify the signed-out visitor is actually shown the auth screen.
    await page.getByRole('heading', { name: /welcome back/i }).waitFor({ timeout: 10000 });
    for (const width of [320, 360, 390, 414]) {
      await captureComparison(browser, 'auth', 'stitch/sign_in_sign_up_1/code.html', 'today', width);
    }

    // Forgot-password with an empty email must explain the required email format.
    await page.getByRole('button', { name: /forgot password/i }).click();
    await page.getByRole('alert').getByText(/valid email/i).waitFor({ timeout: 5000 });

    // Client-side validation must show useful feedback without sending a request.
    await page.getByRole('button', { name: /sign up/i }).first().click();
    await page.getByLabel(/full name/i).fill('Smoke Test');
    await page.getByLabel(/email/i).fill('not-an-email');
    await page.getByLabel('Password', { exact: true }).fill('123');
    await page.locator('form').getByRole('button', { name: /^sign up$/i }).click();
    await page.getByRole('alert').getByText(/valid email/i).waitFor({ timeout: 5000 });
    await page.getByLabel(/email/i).fill('smoke@example.com');
    await page.locator('form').getByRole('button', { name: /^sign up$/i }).click();
    await page.getByRole('alert').getByText(/at least 6 characters/i).waitFor({ timeout: 5000 });

    const guestButton = page.getByRole('button', { name: /skip for now/i });
    if (await guestButton.count()) {
      await guestButton.first().click();
      await page.getByText(/welcome to lifeos/i).waitFor({ timeout: 10000 });
      // Ensure a delayed Firebase auth callback does not send a guest back to auth.
      await page.waitForTimeout(1500);
      const onboardingText = await page.locator('#root').innerText();
      if (!/welcome to lifeos/i.test(onboardingText)) {
        throw new Error('Guest onboarding was not kept open after the auth callback.');
      }
      await page.getByRole('button', { name: /^skip$/i }).click();
      await page.evaluate(() => { window.location.hash = 'finance'; });
      await page.getByRole('heading', { name: /finance/i }).waitFor({ timeout: 10000 });

      for (const route of [
        { hash: 'plans', heading: /plans/i },
        { hash: 'habits', heading: /habits/i },
        { hash: 'profile', heading: /profile/i },
        { hash: 'settings', heading: /settings/i },
      ]) {
        await page.evaluate((hash) => { window.location.hash = hash; }, route.hash);
        await page.getByRole('heading', { name: route.heading }).waitFor({ timeout: 10000 });
      }

      await page.evaluate(() => { window.location.hash = 'profile'; });
      await page.getByRole('heading', { name: /profile/i }).waitFor({ timeout: 10000 });
      await page.getByRole('button', { name: 'Français' }).click();
      await page.waitForFunction(() => document.documentElement.dir === 'ltr');
      for (const route of [
        { hash: 'profile', heading: 'Profil' },
        { hash: 'finance', heading: 'Finances' },
        { hash: 'plans', heading: 'Plans' },
        { hash: 'habits', heading: 'Habitudes' },
        { hash: 'settings', heading: 'Paramètres' },
      ]) {
        await page.evaluate((hash) => { window.location.hash = hash; }, route.hash);
        await page.getByRole('heading', { name: route.heading }).waitFor({ timeout: 5000 });
      }
      await page.evaluate(() => { window.location.hash = 'profile'; });
      await page.getByRole('heading', { name: 'Profil' }).waitFor({ timeout: 5000 });
      await page.getByRole('button', { name: 'العربية' }).click();
      await page.waitForFunction(() => document.documentElement.dir === 'rtl');
      for (const route of [
        { hash: 'profile', heading: 'الملف الشخصي' },
        { hash: 'finance', heading: 'المالية' },
        { hash: 'plans', heading: 'الخطط' },
        { hash: 'habits', heading: 'العادات' },
        { hash: 'settings', heading: 'الإعدادات' },
      ]) {
        await page.evaluate((hash) => { window.location.hash = hash; }, route.hash);
        await page.getByRole('heading', { name: route.heading }).waitFor({ timeout: 5000 });
      }
      await page.evaluate(() => { window.location.hash = 'profile'; });
      await page.getByRole('heading', { name: 'الملف الشخصي' }).waitFor({ timeout: 5000 });

      // Verify the complete top bar at every requested width in French and Arabic.
      const topBarLocales = [
        {
          button: 'Français',
          direction: 'ltr',
          routes: [
            { hash: 'today', heading: /bonjour|bonsoir|bonne matinée|salut/i },
            { hash: 'finance', heading: /finances/i },
            { hash: 'profile', heading: /profil/i },
            { hash: 'settings', heading: /paramètres/i },
          ],
        },
        {
          button: 'العربية',
          direction: 'rtl',
          routes: [
            { hash: 'today', heading: /[\\u0600-\\u06FF]/ },
            { hash: 'finance', heading: /المالية/ },
            { hash: 'profile', heading: /الملف الشخصي/ },
            { hash: 'settings', heading: /الإعدادات/ },
          ],
        },
      ];
      for (const locale of topBarLocales) {
        await page.evaluate(() => { window.location.hash = 'profile'; });
        await page.getByRole('button', { name: locale.button }).click();
        await page.waitForFunction((direction) => document.documentElement.dir === direction, locale.direction);
        for (const width of [320, 360, 390]) {
          await page.setViewportSize({ width, height: 844 });
          for (const route of locale.routes) {
            await page.evaluate((hash) => { window.location.hash = hash; }, route.hash);
            await page.getByRole('heading', { name: route.heading }).first().waitFor({ timeout: 10000 });
            await page.waitForTimeout(80);
            const layout = await page.evaluate(() => {
              const header = document.querySelector('.lifeos-mobile-topbar');
              const headerRect = header?.getBoundingClientRect();
              const buttons = [...(header?.querySelectorAll('button') ?? [])];
              return {
                viewport: window.innerWidth,
                document: document.documentElement.scrollWidth,
                clippedChips: buttons.map((button) => {
                  const rect = button.getBoundingClientRect();
                  return button.getAttribute('aria-label') || button.textContent?.trim() || 'button';
                }).filter((label, index) => {
                  const rect = buttons[index].getBoundingClientRect();
                  return !headerRect || rect.left < headerRect.left - 1 || rect.right > headerRect.right + 1;
                }),
              };
            });
            if (layout.document !== layout.viewport || layout.clippedChips.length) {
              throw new Error(`Top bar layout failed in ${locale.button} on ${route.hash} at ${width}px: ${JSON.stringify(layout)}`);
            }
          }
        }
      }

      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(() => { window.location.hash = 'profile'; });
      await page.getByRole('button', { name: 'English' }).click();
      await page.waitForFunction(() => document.documentElement.dir === 'ltr');
      await page.getByRole('heading', { name: 'Profile' }).waitFor({ timeout: 5000 });
      await page.getByRole('button', { name: /^dark$/i }).click();
      await page.waitForFunction(() => document.documentElement.classList.contains('dark'));
      const darkTextColor = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--life-on-surface').trim());
      if (darkTextColor !== '#f5f8f9') throw new Error('Dark theme text token did not switch to a readable color.');
      await page.getByRole('button', { name: /^light$/i }).click();
      await page.waitForFunction(() => !document.documentElement.classList.contains('dark'));

      // Mobile-only responsive verification at all required viewport widths.
      const responsiveRoutes = [
        { hash: 'today', heading: /good morning!/i },
        { hash: 'finance', heading: /finance/i },
        { hash: 'plans', heading: /plans/i },
        { hash: 'habits', heading: /habits/i },
        { hash: 'profile', heading: /profile/i },
        { hash: 'settings', heading: /settings/i },
        { hash: 'social', heading: /lifeos community/i },
      ];
      for (const width of [320, 360, 390, 414]) {
        await page.setViewportSize({ width, height: 844 });
        for (const route of responsiveRoutes) {
          await page.evaluate((hash) => { window.location.hash = hash; }, route.hash);
          await page.getByRole('heading', { name: route.heading }).waitFor({ timeout: 10000 });
          await page.waitForTimeout(120);
          const dimensions = await page.evaluate(() => ({
            viewport: window.innerWidth,
            document: document.documentElement.scrollWidth,
          }));
          if (dimensions.document !== dimensions.viewport) {
            throw new Error(`Horizontal overflow on ${route.hash} at ${width}px: ${JSON.stringify(dimensions)}`);
          }
          const topBarBounds = await page.evaluate(() => {
            const header = document.querySelector('.lifeos-mobile-topbar');
            if (!header) return { missing: true, offenders: [] };
            const headerRect = header.getBoundingClientRect();
            const buttons = [...header.querySelectorAll('button')];
            return {
              missing: false,
              offenders: buttons.map((button) => {
                const rect = button.getBoundingClientRect();
                return {
                  label: button.getAttribute('aria-label') || button.textContent?.trim() || 'button',
                  left: Math.round(rect.left * 10) / 10,
                  right: Math.round(rect.right * 10) / 10,
                  headerLeft: Math.round(headerRect.left * 10) / 10,
                  headerRight: Math.round(headerRect.right * 10) / 10,
                };
              }).filter((button) => button.left < headerRect.left - 1 || button.right > headerRect.right + 1),
            };
          });
          if (['today', 'finance', 'plans', 'habits', 'social'].includes(route.hash) && topBarBounds.missing) {
            throw new Error(`Top bar is missing on ${route.hash} at ${width}px`);
          }
          if (topBarBounds.offenders.length) {
            throw new Error(`Top bar chip is clipped on ${route.hash} at ${width}px: ${JSON.stringify(topBarBounds)}`);
          }
          const mobileControls = await page.evaluate(() => {
            const nav = document.querySelector('.lifeos-mobile-bottom-nav');
            const labels = [...(nav?.querySelectorAll(':scope > div:first-child > button span') ?? [])].filter((span) =>
              span.textContent?.trim() && getComputedStyle(span).display !== 'none'
            );
            const wrappedLabels = labels.filter((span) => {
              const button = span.closest('button');
              const labelRect = span.getBoundingClientRect();
              const buttonRect = button?.getBoundingClientRect();
              return getComputedStyle(span).whiteSpace !== 'nowrap'
                || !buttonRect
                || labelRect.left < buttonRect.left - 1
                || labelRect.right > buttonRect.right + 1
                || labelRect.height > 12;
            });
            const compactSync = [...document.querySelectorAll('header button span')].some((span) =>
              span.textContent?.trim() === 'Sync' && getComputedStyle(span).display !== 'none'
            );
            const screen = document.querySelector(
              '.lifeos-today-screen, .lifeos-finance-screen, .lifeos-plans-screen, .lifeos-habits-screen, .lifeos-social-screen'
            );
            return {
              wrappedLabels: wrappedLabels.map((span) => span.textContent?.trim()),
              compactSync,
              bottomPadding: screen ? Number.parseFloat(getComputedStyle(screen).paddingBottom) : 0,
            };
          });
          if (mobileControls.wrappedLabels.length) {
            throw new Error(`Navigation label wraps or escapes its button at ${width}px: ${mobileControls.wrappedLabels.join(', ')}`);
          }
          if (width === 320 && route.hash === 'today' && !mobileControls.compactSync) {
            throw new Error('Compact Sync label is not visible at 320px.');
          }
          if (['today', 'finance', 'plans', 'habits', 'social'].includes(route.hash)) {
            const clearance = await page.evaluate(async () => {
              const screen = document.querySelector(
                '.lifeos-today-screen, .lifeos-finance-screen, .lifeos-plans-screen, .lifeos-habits-screen, .lifeos-social-screen'
              );
              const nav = document.querySelector('.lifeos-mobile-bottom-nav');
              if (!screen || !nav) return { ok: false, reason: 'missing screen or nav' };
              const previousScroll = window.scrollY;
              window.scrollTo(0, document.documentElement.scrollHeight);
              await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(null))));
              const navRect = nav.getBoundingClientRect();
              const blocks = [...screen.querySelectorAll('section, article, div, li, p, h1, h2, h3, button')].filter((el) => {
                const rect = el.getBoundingClientRect();
                return rect.width > 0 && rect.height > 0;
              });
              const last = blocks.reduce((deepest, el) => {
                const rect = el.getBoundingClientRect();
                return !deepest || rect.bottom > deepest.bottom ? { bottom: rect.bottom, text: (el.textContent || '').trim().slice(0, 40) } : deepest;
              }, null);
              const floatingAction = [...document.querySelectorAll('button, a, [role="button"]')].find((el) => {
                const rect = el.getBoundingClientRect();
                return rect.width >= 44 && rect.height >= 44 && rect.bottom > navRect.top && rect.top < navRect.bottom && rect.left > window.innerWidth / 2;
              });
              const fabRect = floatingAction ? floatingAction.getBoundingClientRect() : null;
              const limit = Math.min(navRect.top, fabRect ? fabRect.top : navRect.top);
              const result = {
                navTop: Math.round(navRect.top),
                fabTop: fabRect ? Math.round(fabRect.top) : null,
                lastContentBottom: last ? Math.round(last.bottom) : null,
                lastContent: last ? last.text : null,
                ok: Boolean(last) && last.bottom <= limit - 1,
              };
              window.scrollTo(0, previousScroll);
              return result;
            });
            if (!clearance.ok) {
              throw new Error(`Content sits under the floating nav on ${route.hash} at ${width}px: ${JSON.stringify(clearance)}`);
            }
          }
          if (width === 390) {
            await page.screenshot({ path: `artifacts/${route.hash}-390.png`, fullPage: true });
          }
        }
      }
      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(() => { window.location.hash = 'today'; });
      await page.getByRole('heading', { name: /good morning!/i }).waitFor({ timeout: 10000 });
      const guestStorage = await page.evaluate(() => {
        const stored = Object.fromEntries(Object.entries(localStorage));
        const stateKey = 'lifeos_app_state_v1';
        const state = JSON.parse(stored[stateKey] || '{}');
        const now = Date.now();
        const today = '2027-01-01';
        state.profile = { ...(state.profile || {}), username: 'guest', birthday: '', onboardingCompleted: true, tutorialCompleted: true };
        state.settings = {
          ...(state.settings || {}), currency: 'MAD', language: 'en', timeFormat: '24h',
          theme: 'light', dailyReminderTime: '09:00', pushNotifications: false,
          streakFreezeAlerts: true, soundHaptics: true,
        };
        state.stats = {
          ...(state.stats || {}), xp: 140, dailyXp: 45, streak: 12, bestStreak: 12,
          streakFreezes: 1, monthlyBudget: 6000, weeklyXp: [20, 30, 45, 60, 50, 70, 80],
          guestBannerDismissed: false,
        };
        state.transactions = [
          { id: 'stitch-income', type: 'income', category: 'income', amount: 6000, title: 'Monthly income', date: today, time: '09:00', createdAt: now - 50000 },
          { id: 'stitch-food', type: 'expense', category: 'food', amount: 1250, title: 'Groceries', date: today, time: '12:00', createdAt: now - 40000 },
          { id: 'stitch-transport', type: 'expense', category: 'transport', amount: 800, title: 'Transport', date: today, time: '13:00', createdAt: now - 30000 },
          { id: 'stitch-bills', type: 'expense', category: 'bills', amount: 1500, title: 'Monthly bills', date: today, time: '14:00', createdAt: now - 20000 },
        ];
        state.tasks = [
          { id: 'stitch-task-wifi', title: 'Pay Wi-Fi Bill', dueDate: today, time: '14:00', priority: 'high', category: 'bill', amount: 250, recurring: 'monthly', completed: false, period: 'bills', createdAt: now - 50000 },
          { id: 'stitch-task-meal', title: 'Prep weekly meal plan', dueDate: today, time: '16:30', priority: 'medium', category: 'plan', completed: true, period: 'afternoon', createdAt: now - 40000 },
          { id: 'stitch-task-call', title: 'Call Mom', dueDate: today, time: '18:00', priority: 'low', category: 'personal', completed: true, period: 'evening', createdAt: now - 30000 },
          { id: 'stitch-task-review', title: 'Review project notes', dueDate: '2027-01-02', time: '10:00', priority: 'medium', category: 'work', completed: true, period: 'morning', createdAt: now - 20000 },
        ];
        state.habits = [
          { id: 'stitch-habit-walk', title: 'Morning Walk', icon: 'walk', color: 'green', streak: 12, completedDates: [today], createdAt: now - 86400000 * 12 },
          { id: 'stitch-habit-read', title: 'Read 10 Pages', icon: 'book', color: 'purple', streak: 7, completedDates: [today], createdAt: now - 86400000 * 7 },
          { id: 'stitch-habit-water', title: 'Drink Water', icon: 'water', color: 'blue', streak: 5, completedDates: [], createdAt: now - 86400000 * 5 },
        ];
        state.goals = [
          { id: 'stitch-goal-laptop', title: 'New Laptop', target: 5000, saved: 3100, icon: 'laptop', color: 'gold', updatedAt: now },
          { id: 'stitch-goal-emergency', title: 'Emergency Fund', target: 10000, saved: 8000, icon: 'shield', color: 'green', updatedAt: now },
          { id: 'stitch-goal-atlas', title: 'Atlas Trip', target: 3000, saved: 1350, icon: 'plane', color: 'blue', updatedAt: now },
        ];
        stored[stateKey] = JSON.stringify(state);
        return Object.entries(stored);
      });
      for (const width of [320, 360, 390, 414]) {
        await captureComparison(browser, 'today', 'stitch/today_dashboard_1/code.html', 'today', width, guestStorage);
        await captureComparison(browser, 'finance', 'stitch/finance_1/code.html', 'finance', width, guestStorage);
        await captureComparison(browser, 'plans', 'stitch/plans_reminders_1/code.html', 'plans', width, guestStorage);
        await captureComparison(browser, 'habits', 'stitch/habits_1/code.html', 'habits', width, guestStorage);
        await captureComparison(browser, 'quick-add', 'stitch/quick_add_modal_1/code.html', 'today', width, guestStorage, true);
      }
      if (process.env.LIFEOS_USE_FIREBASE_EMULATORS === 'true') {
        const emulatorAccount = { email: 'alice@lifeos.test', password: 'test-password-123' };
        for (const width of [320, 360, 390, 414]) {
          await captureComparison(browser, 'profile', 'stitch/profile_settings_1/code.html', 'profile', width, [], false, emulatorAccount);
          await captureComparison(browser, 'settings', 'stitch/settings_1/code.html', 'settings', width, [], false, emulatorAccount);
          await captureComparison(browser, 'social', 'stitch/social_home_1/code.html', 'social', width, [], false, emulatorAccount);
        }
      }
    }

    // Mobile Quick Add remains a bottom sheet, reachable, and does not overflow horizontally.
    await page.setViewportSize({ width: 390, height: 844 });
    const previousBodyOverflow = await page.evaluate(() => document.body.style.overflow);
    await page.getByRole('button', { name: 'Quick Add', exact: true }).click();
    const mobileDialog = page.getByRole('dialog');
    await mobileDialog.waitFor({ timeout: 5000 });
    const mobileHeader = mobileDialog.locator('.lifeos-quick-add-mobile-header');
    await mobileHeader.waitFor({ state: 'visible', timeout: 5000 });
    const bodyLocked = await page.evaluate(() => document.body.style.overflow === 'hidden');
    if (!bodyLocked) throw new Error('Mobile Quick Add did not lock background page scrolling.');
    const horizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    if (horizontalOverflow) throw new Error('Mobile layout has horizontal overflow while Quick Add is open.');
    await mobileHeader.getByRole('button').click();
    await mobileDialog.waitFor({ state: 'detached', timeout: 5000 });
    const bodyRestored = await page.evaluate((previous) => document.body.style.overflow === previous, previousBodyOverflow);
    if (!bodyRestored) throw new Error('Mobile Quick Add did not restore background scrolling after close.');

    // The bottom sheet must remain inside the viewport on a 320px-wide phone.
    await page.setViewportSize({ width: 320, height: 640 });
    await page.getByRole('button', { name: 'Quick Add', exact: true }).click();
    const narrowDialog = page.getByRole('dialog');
    await narrowDialog.waitFor({ timeout: 5000 });
    // Wait for all dialog and descendant animations to finish, then two stable frames.
    await narrowDialog.evaluate(async (element) => {
      const animations = element.getAnimations({ subtree: true });
      await Promise.all(animations.map((animation) => animation.finished.catch(() => undefined)));
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const narrowDialogLayout = await narrowDialog.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return {
        left: rect.left,
        right: rect.right,
        top: rect.top,
        bottom: rect.bottom,
        scrollable: element.scrollHeight > element.clientHeight,
      };
    });
    if (narrowDialogLayout.left < -1 || narrowDialogLayout.right > 321 || narrowDialogLayout.bottom > 641) {
      throw new Error('Quick Add sheet escaped the 320px viewport: ' + JSON.stringify(narrowDialogLayout));
    }
    await narrowDialog.getByRole('button').first().click();
    await narrowDialog.waitFor({ state: 'detached', timeout: 5000 });
    await page.setViewportSize({ width: 390, height: 844 });

    await page.getByRole('button', { name: 'Quick Add', exact: true }).click();
    const mobileSaveDialog = page.getByRole('dialog');
    await mobileSaveDialog.waitFor({ timeout: 5000 });
    const mobileSave = mobileSaveDialog.getByRole('button', { name: /save transaction/i });
    await mobileSaveDialog.getByPlaceholder('120.00').fill('5');
    await mobileSave.click({ timeout: 10000 });
    await mobileSaveDialog.waitFor({ state: 'detached', timeout: 5000 });
    await page.getByText(/transaction added/i).waitFor({ timeout: 5000 });

    // Habit creation toast must follow the active English locale.
    await page.getByRole('button', { name: 'Quick Add', exact: true }).click();
    const habitDialog = page.getByRole('dialog');
    await habitDialog.waitFor({ timeout: 5000 });
    await habitDialog.getByRole('button', { name: /add habit/i }).click();
    await habitDialog.getByPlaceholder(/habit name/i).fill('Smoke habit');
    await habitDialog.getByRole('button', { name: /save habit/i }).click();
    await page.getByText(/habit created \(\+10 XP\)/i).waitFor({ timeout: 5000 });

    // A task exposes its completion state and visibly changes after check-off.
    await page.getByRole('button', { name: 'Quick Add', exact: true }).click();
    const taskDialog = page.getByRole('dialog');
    await taskDialog.waitFor({ timeout: 5000 });
    await taskDialog.getByRole('button', { name: /add reminder \/ task/i }).click();
    await taskDialog.getByPlaceholder(/task title/i).fill('Smoke task');
    await taskDialog.getByRole('button', { name: /save task/i }).click();
    await page.evaluate(() => { window.location.hash = 'plans'; });
    await page.getByRole('heading', { name: /plans/i }).waitFor({ timeout: 10000 });
    const taskCheckbox = page.getByRole('checkbox', { name: 'Smoke task' });
    await taskCheckbox.waitFor({ timeout: 5000 });
    if (await taskCheckbox.getAttribute('aria-checked') !== 'false') {
      throw new Error('New task did not start unchecked.');
    }
    await taskCheckbox.click();
    if (await taskCheckbox.getAttribute('aria-checked') !== 'true') {
      throw new Error('Task completion state did not update after check-off.');
    }

    // Core screens must fit narrow mobile widths without horizontal page overflow.
    await page.setViewportSize({ width: 360, height: 800 });
    for (const route of [
      { hash: 'today', heading: /hello|good morning|good afternoon|good evening/i },
      { hash: 'finance', heading: /finance/i },
      { hash: 'plans', heading: /plans/i },
      { hash: 'habits', heading: /habits/i },
      { hash: 'social', heading: /friends|community/i },
      { hash: 'profile', heading: /profile/i },
      { hash: 'settings', heading: /settings/i },
    ]) {
      await page.evaluate((hash) => { window.location.hash = hash; }, route.hash);
      await page.getByRole('heading', { name: route.heading }).first().waitFor({ timeout: 10000 });
      const mobileLayout = await page.evaluate(() => {
        const nav = document.querySelector('.lifeos-mobile-bottom-nav');
        const rect = nav?.getBoundingClientRect();
        return {
          overflow: document.documentElement.scrollWidth > window.innerWidth,
          navOutsideViewport: !!rect && (rect.left < -1 || rect.right > window.innerWidth + 1),
        };
      });
      if (mobileLayout.overflow) {
        const offenders = await page.evaluate(() => [...document.querySelectorAll('body *')]
          .map((element) => ({ element, rect: element.getBoundingClientRect() }))
          .filter(({ element, rect }) => rect.width > 0 && (rect.left < -1 || rect.right > window.innerWidth + 1))
          .filter(({ element }) => !element.closest('.overflow-x-auto'))
          .slice(0, 8)
          .map(({ element, rect }) => ({
            tag: element.tagName.toLowerCase(),
            className: typeof element.className === 'string' ? element.className.slice(0, 100) : '',
            left: Math.round(rect.left),
            right: Math.round(rect.right),
            width: Math.round(rect.width),
          })));
        throw new Error('Horizontal overflow on mobile screen: ' + route.hash + ' ' + JSON.stringify(offenders));
      }
      if (mobileLayout.navOutsideViewport) throw new Error('Bottom navigation is outside the viewport on: ' + route.hash);
    }

    // Profile and Settings must remain contained on the narrowest supported phone width.
    await page.setViewportSize({ width: 320, height: 700 });
    for (const route of [
      { hash: 'profile', heading: /profile/i },
      { hash: 'settings', heading: /settings/i },
    ]) {
      await page.evaluate((hash) => { window.location.hash = hash; }, route.hash);
      await page.getByRole('heading', { name: route.heading }).first().waitFor({ timeout: 10000 });
      const narrowLayout = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        navOutsideViewport: (() => {
          const nav = document.querySelector('.lifeos-mobile-bottom-nav');
          if (!nav) return false;
          const rect = nav.getBoundingClientRect();
          return rect.left < -1 || rect.right > window.innerWidth + 1;
        })(),
      }));
      if (narrowLayout.overflow) throw new Error('Horizontal overflow at 320px on: ' + route.hash);
      if (narrowLayout.navOutsideViewport) throw new Error('Bottom navigation outside viewport at 320px on: ' + route.hash);
    }

    // Friends screen must also fit the narrowest supported phone width.
    await page.setViewportSize({ width: 320, height: 700 });
    await page.evaluate(() => { window.location.hash = 'social'; });
    await page.getByRole('heading', { name: /your lifeos community|lifeos community|friends/i }).first().waitFor({ timeout: 10000 });
    const socialNarrowLayout = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > window.innerWidth,
      navOutsideViewport: (() => {
        const nav = document.querySelector('.lifeos-mobile-bottom-nav');
        if (!nav) return false;
        const rect = nav.getBoundingClientRect();
        return rect.left < -1 || rect.right > window.innerWidth + 1;
      })(),
    }));
    if (socialNarrowLayout.overflow) throw new Error('Horizontal overflow at 320px on: social');
    if (socialNarrowLayout.navOutsideViewport) throw new Error('Bottom navigation outside viewport at 320px on: social');

    // Language controls are rendered on Profile, not the guest Friends screen.
    await page.evaluate(() => { window.location.hash = 'profile'; });
    await page.getByRole('heading', { name: /profile/i }).waitFor({ timeout: 10000 });

    // RTL navigation must also fit on a narrow mobile viewport.
    await page.setViewportSize({ width: 360, height: 800 });
    await page.getByRole('button', { name: 'العربية' }).click();
    await page.waitForFunction(() => document.documentElement.dir === 'rtl');
    for (const route of [
      { hash: 'today', heading: /[\u0600-\u06FF]/ },
      { hash: 'plans', heading: /الخطط/ },
      { hash: 'settings', heading: /الإعدادات/ },
    ]) {
      await page.evaluate((hash) => { window.location.hash = hash; }, route.hash);
      await page.getByRole('heading', { name: route.heading }).first().waitFor({ timeout: 10000 });
      const rtlLayout = await page.evaluate(() => {
        const nav = document.querySelector('.lifeos-mobile-bottom-nav');
        const rect = nav?.getBoundingClientRect();
        return {
          overflow: document.documentElement.scrollWidth > window.innerWidth,
          navOutsideViewport: !!rect && (rect.left < -1 || rect.right > window.innerWidth + 1),
        };
      });
      if (rtlLayout.overflow) throw new Error('Horizontal overflow in Arabic mobile screen: ' + route.hash);
      if (rtlLayout.navOutsideViewport) throw new Error('Arabic bottom navigation is outside viewport on: ' + route.hash);
    }

    // Dark theme must remain readable and contained across narrow mobile screens.
    await page.evaluate(() => { window.location.hash = 'profile'; });
    await page.getByRole('heading', { name: /الملف الشخصي/ }).waitFor({ timeout: 10000 });
    await page.getByRole('button', { name: 'English' }).click();
    await page.waitForFunction(() => document.documentElement.dir === 'ltr');
    await page.getByRole('heading', { name: /profile/i }).waitFor({ timeout: 10000 });
    await page.getByRole('button', { name: /^dark$/i }).click();
    await page.waitForFunction(() => document.documentElement.classList.contains('dark'));
    const mobileDarkSurface = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--life-surface').trim()
    );
    if (mobileDarkSurface !== '#131f24') throw new Error('Mobile dark surface token is incorrect: ' + mobileDarkSurface);
    for (const route of [
      { hash: 'today', heading: /good morning|good afternoon|good evening|hello/i },
      { hash: 'finance', heading: /finance/i },
      { hash: 'plans', heading: /plans/i },
      { hash: 'habits', heading: /habits/i },
      { hash: 'social', heading: /friends|community/i },
      { hash: 'profile', heading: /profile/i },
      { hash: 'settings', heading: /settings/i },
    ]) {
      await page.evaluate((hash) => { window.location.hash = hash; }, route.hash);
      await page.getByRole('heading', { name: route.heading }).first().waitFor({ timeout: 10000 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      if (overflow) throw new Error('Horizontal overflow in dark mobile screen: ' + route.hash);
    }
    await page.evaluate(() => { window.location.hash = 'profile'; });
    await page.getByRole('heading', { name: /profile/i }).waitFor({ timeout: 10000 });
    await page.getByRole('button', { name: /^light$/i }).click();
    await page.waitForFunction(() => !document.documentElement.classList.contains('dark'));

    // Verify the signed-in Social hub against Auth + Firestore emulators, not production.
    if (process.env.LIFEOS_USE_FIREBASE_EMULATORS === 'true') {
      await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
      await page.reload({ waitUntil: 'networkidle' });
      await page.getByRole('heading', { name: /welcome back/i }).waitFor({ timeout: 15000 });
      await page.getByLabel(/email/i).fill('alice@lifeos.test');
      await page.getByLabel('Password', { exact: true }).fill('test-password-123');
      await page.locator('form').getByRole('button', { name: /sign in/i }).click();
      await page.getByRole('heading', { name: /good morning!/i }).waitFor({ timeout: 20000 });
      await page.getByRole('button', { name: /synced/i }).waitFor({ timeout: 20000 });
      await page.waitForTimeout(250);
      await page.getByRole('button', { name: /^friends$/i }).click();
      await page.getByRole('heading', { name: /^social$/i }).waitFor({ timeout: 15000 });
      await page.getByRole('heading', { name: /online now/i }).waitFor({ timeout: 15000 });
      const socialText = await page.locator('#root').innerText();
      if (/could not load social hub|impossible de charger le hub social/i.test(socialText)) {
        throw new Error('Signed-in social hub displayed a load-error toast.');
      }
      const permissionErrors = consoleErrors.filter((message) => /missing or insufficient permissions|permission-denied/i.test(message));
      if (permissionErrors.length) throw new Error('Signed-in social hub console permission errors: ' + permissionErrors.join(' | '));
      await page.screenshot({ path: 'artifacts/social-signed-in-390.png', fullPage: true });
    }

    // Force a real render-time exception and verify the production ErrorBoundary fallback.
    const boundaryPage = await browser.newPage();
    const boundaryErrors = [];
    boundaryPage.on('pageerror', (error) => boundaryErrors.push(error.message));
    await boundaryPage.goto('http://127.0.0.1:5174/tests/error-boundary-test.html', { waitUntil: 'networkidle' });
    await boundaryPage.getByRole('alert').waitFor({ timeout: 10000 });
    await boundaryPage.getByRole('heading', { name: /lifeos needs to restart/i }).waitFor();
    await boundaryPage.getByRole('button', { name: /reload lifeos/i }).waitFor();
    await boundaryPage.getByRole('button', { name: /show details/i }).click();
    await boundaryPage.getByText(/LifeOS ErrorBoundary forced-render test/i).waitFor();
    if (boundaryErrors.length) throw new Error('ErrorBoundary test runtime errors: ' + boundaryErrors.join(' | '));
    await boundaryPage.close();

    if (pageErrors.length) throw new Error('Browser runtime errors: ' + pageErrors.join(' | '));
    process.stdout.write('LifeOS smoke test passed: auth routing and validation, guest onboarding, all screens, RTL, dark mode, mobile Quick Add, 320/360/390/414px screen fit and side-by-side Stitch comparisons in English, Arabic RTL and dark theme, habit toast, task completion, and ErrorBoundary passed.\n');
  } catch (error) {
    if (page) {
      const rootText = await page.locator('#root').innerText().catch(() => '<unavailable>');
      process.stderr.write('Rendered root text: ' + rootText.slice(0, 1200) + '\\n');
      process.stderr.write('Current URL: ' + page.url() + '\\n');
    }
    process.stderr.write((error && error.stack) || String(error));
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    server.kill();
    testServer.kill();
  }
})();
