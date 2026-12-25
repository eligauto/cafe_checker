import { expect, test, type Page } from '@playwright/test';

// A long word with nowhere to break is the worst case for the width of the screen.
const LONG = 'x'.repeat(200);

/** Every word the interface may show. Anything else, such as Spanish, fails. */
const ENGLISH = new Set(
  `a add all and at b beans boil cafe café cannot cheese chicken closing cook cracked cut day dec
  do done dough eggs enter else is kitchen left make muesli noted of on opening optional pancake
  password quantity quick ready remove something team the to today tomatoes tomorrow tuna what`
    .split(/\s+/),
);

async function check(page: Page, screen: string) {
  await test.step(screen, async () => {
    const layout = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      width: window.innerWidth,
      lang: document.documentElement.lang,
      short: [...document.querySelectorAll('button, input:not([type=checkbox]), li label')]
        .filter((element) => element.getBoundingClientRect().height < 48)
        .map((element) => element.outerHTML),
      text: [
        document.title,
        document.body.innerText,
        ...[...document.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label')),
      ].join(' '),
    }));

    expect(layout.width).toBe(375);
    expect(layout.scroll, 'horizontal scroll').toBeLessThanOrEqual(375);
    expect(layout.short, 'controls too small for a thumb').toEqual([]);
    expect(layout.lang).toBe('en');
    const words = layout.text.replaceAll(LONG, '').match(/\p{L}+/gu) ?? [];
    const unknown = words.filter((word) => !ENGLISH.has(word.toLowerCase()));
    expect(unknown, 'words that are not in the English list').toEqual([]);
  });
}

test('G5: every screen is in English and fits a 375 px phone', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByLabel('Team password')).toBeVisible();
  await check(page, 'login');

  await page.getByLabel('Team password').fill('e2e-password');
  await page.getByRole('button', { name: 'Enter' }).click();
  await expect(page.getByRole('navigation')).toBeVisible();

  for (const item of [
    { type: 'ready', text: LONG, qty: '1'.repeat(20) },
    { type: 'todo', text: LONG, qty: '1'.repeat(20) },
    { type: 'todo', text: 'Boil eggs' },
  ]) {
    expect((await page.request.post('/api/items', { data: item })).status()).toBe(201);
  }

  await page.reload();
  await page.getByRole('button', { name: 'Closing' }).click();
  await expect(page.getByRole('button', { name: 'Remove Boil eggs' })).toBeVisible();
  await check(page, 'closing');

  await page.getByRole('button', { name: 'Opening' }).click();
  await page.getByRole('checkbox', { name: /Boil eggs/ }).check();
  await expect(page.getByText('1 left to do')).toBeVisible();
  await check(page, 'opening');
});
