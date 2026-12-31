const { spawn } = require('node:child_process');
const { chromium } = require('playwright');

const server = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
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
    await waitForServer(url);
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
      await page.getByRole('heading', { name: /finances/i }).waitFor({ timeout: 10000 });
    }

    if (pageErrors.length) throw new Error('Browser runtime errors: ' + pageErrors.join(' | '));
    process.stdout.write('LifeOS smoke test passed: React mounted, guest onboarding remained stable, and Finance navigation rendered.\n');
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
  }
})();
