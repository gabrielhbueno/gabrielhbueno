import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('../', import.meta.url));
const tracks = JSON.parse(await readFile(resolve(root, 'content/music.json'), 'utf8'));

test('profile renders images, music links and themes on desktop and mobile', async (t) => {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : {}),
  });
  t.after(() => browser.close());
  await mkdir(resolve(root, 'test-results'), { recursive: true });
  for (const width of [1100, 320]) {
    for (const [theme, label] of [['dark', 'escuro'], ['light', 'claro']]) {
      await t.test(`${width}px ${theme}`, async () => {
        const page = await browser.newPage({ viewport: { width, height: 2400 }, colorScheme: theme });
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(pathToFileURL(resolve(root, 'dist/perfil-villain.html')).href);
        await page.waitForFunction(() => [...document.images].every(image => image.complete && image.naturalWidth > 0));
        const surface = page.locator('.github-mock');
        const readme = page.locator('.markdown-body');
        assert.equal(await surface.getAttribute('data-theme'), theme);
        assert.ok(await readme.getByRole('heading', { name: 'Oi, eu sou o Gabriel.' }).isVisible());
        const music = readme.locator('details');
        const summary = music.locator('summary');
        assert.equal(await music.getAttribute('open'), null);
        assert.equal(await readme.getByRole('link', { name: tracks[0].title, exact: true }).isVisible(), false);
        await summary.click();
        for (const track of tracks) {
          const link = readme.getByRole('link', { name: track.title, exact: true });
          assert.equal(await link.getAttribute('href'), track.url);
          assert.ok(await link.isVisible());
        }
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
        await summary.focus();
        await page.keyboard.press('Enter');
        assert.equal(await music.getAttribute('open'), null);
        const opposite = theme === 'dark' ? 'light' : 'dark';
        await page.locator(`[data-theme-choice="${opposite}"]`).click();
        assert.equal(await surface.getAttribute('data-theme'), opposite);
        await page.locator(`[data-theme-choice="${theme}"]`).click();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
        assert.deepEqual(errors, []);
        await surface.screenshot({ path: resolve(root, `test-results/perfil-villain-${label}-${width}.png`) });
        await page.close();
      });
    }
  }
});
