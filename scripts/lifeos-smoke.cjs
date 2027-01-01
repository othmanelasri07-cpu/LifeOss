const { spawn } = require('node:child_process');
const { chromium } = require('playwright');

const server = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
  stdio: 'ignore',
  shell: process.platform === 'win32',
});
const testServer = spawn('npm', ['run', 'dev', '--', '--host', '127.0.0.1', '--port', '5174', '--strictPort'], {
  stdio: 'ignore',
  shell: process.platform === 'win32',
});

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
    page = await browser.newPage();
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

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

    const guestButton = page.getByRole('button', { name: /continue as guest/i });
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

      // Desktop dark mode must not leave a white sidebar.
      const desktopSidebar = page.locator('.lifeos-desktop-sidebar');
      await desktopSidebar.waitFor({ state: 'visible', timeout: 5000 });
      await page.evaluate(() => document.documentElement.classList.add('dark'));
      const sidebarDarkBackground = await desktopSidebar.evaluate((element) => getComputedStyle(element).backgroundColor);
      if (sidebarDarkBackground !== 'rgb(27, 42, 50)') {
        throw new Error('Desktop sidebar did not adopt the dark app-shell surface: ' + sidebarDarkBackground);
      }
      const tactileCard = page.locator('.tactile-card').first();
      if (await tactileCard.count()) {
        const cardDarkBackground = await tactileCard.evaluate((element) => getComputedStyle(element).backgroundColor);
        if (cardDarkBackground !== 'rgb(19, 31, 36)') {
          throw new Error('Legacy tactile card did not adopt the Stitch dark surface: ' + cardDarkBackground);
        }
      }
      await page.evaluate(() => document.documentElement.classList.remove('dark'));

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
      await page.getByRole('button', { name: 'English' }).click();
      await page.waitForFunction(() => document.documentElement.dir === 'ltr');
      await page.getByRole('heading', { name: 'Profile' }).waitFor({ timeout: 5000 });
      await page.getByRole('button', { name: /^dark$/i }).click();
      await page.waitForFunction(() => document.documentElement.classList.contains('dark'));
      const darkTextColor = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--life-on-surface').trim());
      if (darkTextColor !== '#f5f8f9') throw new Error('Dark theme text token did not switch to a readable color.');
      await page.getByRole('button', { name: /^light$/i }).click();
      await page.waitForFunction(() => !document.documentElement.classList.contains('dark'));
    }

    // Desktop Quick Add must stay centered and its save action must be reachable.
    const quickAddButton = page.getByRole('button', { name: /quick add/i }).first();
    if (await quickAddButton.count()) {
      await quickAddButton.click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor({ timeout: 5000 });
      const saveTransaction = dialog.getByRole('button', { name: /save transaction/i });
      await dialog.getByPlaceholder('120.00').fill('10');
      await saveTransaction.click({ timeout: 10000 });
      await dialog.waitFor({ state: 'detached', timeout: 5000 });
      await page.getByText(/transaction added/i).waitFor({ timeout: 5000 });
    } else {
      throw new Error('Desktop Quick Add button was not found.');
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
    await habitDialog.getByRole('button', { name: /^habit$/i }).click();
    await habitDialog.getByPlaceholder(/habit name/i).fill('Smoke habit');
    await habitDialog.getByRole('button', { name: /save habit/i }).click();
    await page.getByText(/habit created \(\+10 XP\)/i).waitFor({ timeout: 5000 });

    // A task exposes its completion state and visibly changes after check-off.
    await page.getByRole('button', { name: 'Quick Add', exact: true }).click();
    const taskDialog = page.getByRole('dialog');
    await taskDialog.waitFor({ timeout: 5000 });
    await taskDialog.getByRole('button', { name: /^task$/i }).click();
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
    process.stdout.write('LifeOS smoke test passed: auth routing and validation, guest onboarding, all screens, RTL, dark mode, desktop and mobile Quick Add, mobile 360px screen fit in English, Arabic RTL and dark theme, habit toast, task completion, and ErrorBoundary passed.\n');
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
