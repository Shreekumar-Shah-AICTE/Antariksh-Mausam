import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const DEPLOYED = process.env['BASE_URL'] !== undefined;

/** Console errors and CSP violations seen while the page runs. Without a server, the API 404s are expected. */
async function watch(page: Page): Promise<string[]> {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    if (!DEPLOYED && /Failed to load resource|404/u.test(message.text())) return;
    problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      console.error(`CSP: ${event.violatedDirective} ${event.blockedURI}`);
    });
  });
  return problems;
}

test('loads with no console errors or CSP violations', async ({ page }) => {
  const problems = await watch(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/today/iu);
  await page.waitForLoadState('networkidle');
  expect(problems).toEqual([]);
});

test('meets WCAG 2.2 AA in all three languages (axe, including contrast)', async ({ page }) => {
  await page.goto('/');
  for (const language of ['English', 'हिन्दी', 'ગુજરાતી']) {
    await page.getByRole('button', { name: language }).first().click();
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(result.violations.map((v) => `${language} ${v.id}`)).toEqual([]);
  }
});

test('keyboard: the first Tab reaches the skip link, which moves focus to the content', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
});

test('the assistant opens and the storm replay scrubs', async ({ page, isMobile }) => {
  await page.goto('/');
  if (isMobile) await page.getByRole('button', { name: 'Ask Antariksh' }).click();
  await expect(page.getByRole('textbox').first()).toBeVisible();
  const slider = page.getByRole('slider').first();
  await slider.scrollIntoViewIfNeeded();
  const before = await slider.getAttribute('aria-valuetext');
  await slider.press('End');
  expect(await slider.getAttribute('aria-valuetext')).not.toBe(before);
});

test('sends the security headers', async ({ request }) => {
  test.skip(!DEPLOYED, 'Headers come from vercel.json, so only a deployment has them.');
  const response = await request.get('/');
  const headers = response.headers();
  expect(headers['content-security-policy']).toContain("default-src 'self'");
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['strict-transport-security']).toContain('max-age=');
});
