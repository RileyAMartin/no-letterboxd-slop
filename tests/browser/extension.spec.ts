import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { test as base, expect, chromium, type Page } from '@playwright/test';

const dist = resolve('dist');
const id = createHash('sha256')
  .update(dist)
  .digest('hex')
  .slice(0, 32)
  .replace(/./g, (hex) => String.fromCharCode(97 + parseInt(hex, 16)));
const baseUrl = 'https://letterboxd.com';
const example = '/film/example/';
const longReview =
  'I came to see the film for its beautiful music. I stayed to watch the light change as the clouds crossed the empty blue sky.';

function review(body: string, attrs = '') {
  return `<div class="listitem" ${attrs}>
    <article class="production-viewing">
      <div class="js-review">
        <div class="js-review-body">${body}</div>
        <div class="review-actions">Translate</div>
      </div>
    </article>
  </div>`;
}

const fixture = `<!doctype html><meta charset="utf-8">
  <section class="js-popular-reviews">
    <div class="viewing-list">
      ${review('<p>So good!</p>')}
      ${review('<p>' + longReview + '</p>')}
      ${review('<div class="collapsed-text"><p>Partial…<a class="reveal">more</a></p></div>')}
      ${review('<p>Preloaded</p>', 'style="display:none"')}
      ${review('<p>Spoiler</p>', 'hidden')}
    </div>
  </section>
  <div class="review body-text">Synopsis</div>`;

const test = base.extend<{ film: Page; popup: Page }>({
  film: async ({}, use) => {
    const context = await chromium.launchPersistentContext('', {
      executablePath: process.env.BROWSER_PATH || chromium.executablePath(),
      headless: true,
      args: ['--disable-extensions-except=' + dist, '--load-extension=' + dist],
    });
    try {
      const film = await context.newPage();
      await film.route(baseUrl + '/**', (route) =>
        route.fulfill({ contentType: 'text/html', body: fixture }),
      );
      await film.goto(baseUrl + example);
      await expect(film.locator('.nls-placeholder')).toHaveCount(1);
      await use(film);
    } finally {
      await context.close();
    }
  },
  popup: async ({ film }, use) => {
    const popup = await film.context().newPage();
    await film.bringToFront();
    await popup.goto('chrome-extension://' + id + '/index.html');
    await expect(popup.getByRole('status')).toHaveText('1 review hidden on this page');
    await use(popup);
  },
});

test('explains empty review lists on hover and keyboard focus', async ({ popup }) => {
  await popup.setViewportSize({ width: 334, height: 510 });
  const hide = popup.getByRole('button', { name: 'Hide completely' });
  const tip = popup.getByRole('tooltip');
  await expect(tip).toBeHidden();
  await hide.hover();
  await expect(tip).toBeVisible();
  await expect(tip).toBeInViewport({ ratio: 1 });
  await expect(hide).toHaveAccessibleDescription(/hide every review.*Show all/);
  await expect(hide).toHaveAttribute('aria-pressed', 'false');
  const collapse = popup.getByRole('button', { name: 'Collapse' });
  await collapse.hover();
  await expect(tip).toBeHidden();
  await collapse.focus();
  await popup.keyboard.press('Tab');
  await expect(tip).toBeVisible();
  await popup.keyboard.press('Escape');
  await expect(tip).toBeHidden();
  await expect(hide).toBeFocused();
});

test('reveals one review, hides completely and restores the page', async ({ film, popup }) => {
  const placeholder = film.locator('.nls-placeholder');
  await expect(placeholder).toHaveText('Review hiddenShow');
  await expect(film.getByText('Partial…')).toBeVisible();
  await expect(film.getByText('Synopsis')).toBeVisible();
  await film.getByRole('button', { name: 'Show' }).click();
  await expect(film.getByText('So good!')).toBeVisible();
  await expect(popup.getByRole('status')).toContainText('0 reviews');
  await film.getByRole('button', { name: 'Hide' }).click();
  await popup.getByText('Hide completely').click();
  await expect(placeholder).toHaveCount(0);
  await expect(film.getByText('So good!')).toBeHidden();
  await popup.getByRole('button', { name: 'Show all' }).click();
  await expect(film.getByText('So good!')).toBeVisible();
  await popup.getByText('Restore filters').click();
  await expect(film.getByText('So good!')).toBeHidden();
  await popup.getByRole('switch').uncheck();
  await expect(film.getByText('So good!')).toBeVisible();
  await popup.reload();
  await expect(popup.getByRole('switch')).not.toBeChecked();
  await expect(popup.getByText('Hide completely')).toHaveAttribute('aria-pressed', 'true');
});

test('updates on settings changes and new or expanded reviews', async ({ film, popup }) => {
  const notices = film.locator('.nls-placeholder');
  const words = popup.getByRole('spinbutton', { name: 'Minimum words' });
  await words.fill('26');
  await expect(notices).toHaveCount(2);
  await words.fill('0');
  await expect(popup.getByRole('alert')).toContainText('whole number');
  await words.blur();
  await expect(words).toHaveValue('26');
  await words.fill('25');
  await expect(notices).toHaveCount(1);
  await film
    .locator('.viewing-list')
    .evaluate((list, html) => list.insertAdjacentHTML('beforeend', html), review('New'));
  await expect(notices).toHaveCount(2);
  await film.locator('.collapsed-text').evaluate((node) => node.replaceWith('Full.'));
  await expect(notices).toHaveCount(3);
  await popup.getByRole('checkbox', { name: 'Minimum words' }).uncheck();
  await popup.getByRole('checkbox', { name: 'Minimum sentences' }).uncheck();
  await expect(notices).toHaveCount(0);
  await popup.getByRole('button', { name: 'Reset defaults' }).click();
  await popup.getByRole('dialog').getByRole('button', { name: 'Reset defaults' }).click();
  await expect(notices).toHaveCount(3);
});

test('rejects duplicate and invalid rules and applies edits live', async ({ film, popup }) => {
  await popup.getByRole('button', { name: 'Text filters' }).click();
  const text = popup.locator('#text');
  const add = popup.getByText('Add filter');
  const notices = film.locator('.nls-placeholder');
  await text.fill('beautiful music');
  await add.click();
  await expect(notices).toHaveCount(2);
  await text.fill(' BEAUTIFUL MUSIC ');
  await expect(popup.getByRole('alert')).toContainText('already exists');
  await expect(add).toBeDisabled();
  await popup.getByRole('checkbox', { name: 'Case sensitive' }).check();
  await add.click();
  await popup.getByText('BEAUTIFUL MUSIC', { exact: true }).click();
  await popup.getByRole('checkbox', { name: 'Case sensitive' }).uncheck();
  await expect(popup.getByText('Save changes')).toBeDisabled();
  await popup.getByRole('button', { name: 'Cancel' }).click();
  await popup.getByRole('button', { name: 'Remove beautiful music', exact: true }).click();
  await expect(notices).toHaveCount(1);
  await popup.locator('#type').selectOption('regex');
  await text.fill('[');
  await expect(add).toBeDisabled();
  await text.fill('^I came');
  await add.click();
  await expect(notices).toHaveCount(2);
  await popup.getByRole('checkbox', { name: 'Enable ^I came' }).uncheck();
  await expect(notices).toHaveCount(1);
});

test('filters listings but never individual reviews or member pages', async ({ film }) => {
  for (const path of [
    example + 'reviews/',
    example + 'reviews/by/activity/',
    example + 'reviews/page/2/',
  ]) {
    await film.goto(baseUrl + path);
    await expect(film.locator('.nls-placeholder')).toHaveCount(1);
  }
  for (const path of [
    '/sam/film/example/',
    '/sam/film/example/2/',
    '/sam/reviews/',
    example + 'lists/',
  ]) {
    await film.goto(baseUrl + path);
    await expect(film.getByText('So good!')).toBeVisible();
    await expect(film.locator('.nls-placeholder')).toHaveCount(0);
  }
});

test('respects spoiler warnings and the site’s preloaded reviews', async ({ film, popup }) => {
  const list = film.locator('.viewing-list');
  const spoiler = review('Spoiler text').replace(
    '<div class="js-review-body">',
    '<p class="js-spoiler-container">Show spoiler</p><div class="js-review-body" hidden>',
  );
  await list.evaluate((node, html) => node.insertAdjacentHTML('beforeend', html), spoiler);
  const preloaded = film.getByText('Preloaded');
  await preloaded.evaluate((node) =>
    node.closest<HTMLElement>('.listitem')!.style.removeProperty('display'),
  );
  await expect(popup.getByRole('status')).toContainText('2 reviews');
  await expect(film.getByText('Show spoiler')).toBeVisible();
  await popup.getByRole('button', { name: 'Show all' }).click();
  await expect(preloaded).toBeVisible();
  await expect(film.getByText('Spoiler text')).toBeHidden();
  await expect(film.getByText('Spoiler', { exact: true })).toBeHidden();
  await popup.getByText('Restore filters').click();
  await expect(popup.getByRole('status')).toContainText('2 reviews');
  await film.getByText('Spoiler text').evaluate((body) => body.removeAttribute('hidden'));
  await expect(popup.getByRole('status')).toContainText('3 reviews');
});

test('filters visible spoiler text even when the warning remains', async ({ film, popup }) => {
  const singleSentence = longReview.replace('music.', 'music');
  const html = review(`<p>${singleSentence}</p>`).replace(
    '<div class="js-review-body">',
    `<p class="js-spoiler-container">This review may contain spoilers.
      <a data-js-trigger="spoiler.reveal" hidden>Show spoiler</a>
    </p>
    <div class="js-review-body" data-js-reveal-on-trigger="spoiler.reveal">`,
  );
  await film
    .locator('.viewing-list')
    .evaluate((list, markup) => list.insertAdjacentHTML('beforeend', markup), html);
  const row = film.locator('.listitem').last();
  await expect(row.getByText('Review hidden')).toBeVisible();
  await row.getByRole('button', { name: 'Show' }).click();
  await expect(row.getByText(singleSentence)).toBeVisible();
  await expect(row.locator('.js-spoiler-container')).toBeVisible();
  await row.getByRole('button', { name: 'Hide' }).click();
  await popup.getByRole('checkbox', { name: 'Minimum sentences' }).uncheck();
  await expect(row.getByText(singleSentence)).toBeVisible();
});

test('centres Hide beside the revealed article as it reflows', async ({ film }) => {
  const row = film.locator('.listitem').first();
  await film.addStyleTag({
    content: `
    .listitem { padding: 20px 0 6px; }
    .production-viewing { display: grid; width: 100%; }
    .js-review-body { min-height: 90px; }
    @media (max-width: 500px) { .js-review-body { min-height: 175px; } }
  `,
  });
  await row.getByRole('button', { name: 'Show' }).click();
  for (const width of [960, 360]) {
    await film.setViewportSize({ width, height: 800 });
    const article = await row.locator('article').boundingBox();
    const button = await row.getByRole('button', { name: 'Hide' }).boundingBox();
    const body = await row.locator('.js-review-body').boundingBox();
    expect(
      Math.abs(article!.y + article!.height / 2 - button!.y - button!.height / 2),
    ).toBeLessThan(1);
    expect(button!.x).toBeGreaterThanOrEqual(body!.x + body!.width);
    expect(button!.x + button!.width).toBeLessThanOrEqual(article!.x + article!.width);
  }
  await row.getByRole('button', { name: 'Hide' }).click();
  await expect(row.getByRole('button', { name: 'Show' })).toBeVisible();
});

test('keeps the page responsive and plain filters active on regex timeout', async ({
  film,
  popup,
}) => {
  await film
    .locator('.viewing-list')
    .evaluate(
      (node, html) => node.insertAdjacentHTML('beforeend', html),
      review('a'.repeat(50) + '!'),
    );
  await popup.getByRole('checkbox', { name: 'Minimum words' }).uncheck();
  await popup.getByRole('checkbox', { name: 'Minimum sentences' }).uncheck();
  await popup.locator('#open-filters').click();
  await popup.locator('#text').fill('so good');
  await popup.locator('#save').click();
  await popup.locator('#type').selectOption('regex');
  await popup.locator('#text').fill('^(a+)+$');
  await popup.locator('#save').click();
  await popup.locator('#back').click();
  await expect(popup.getByRole('alert')).toContainText('Regex filters paused');
  await film.getByRole('button', { name: 'Show' }).click();
  await expect(film.getByText('So good!')).toBeVisible();
  await popup.locator('#open-filters').click();
  await popup.getByRole('button', { name: 'Remove ^(a+)+$' }).click();
  await popup.locator('#back').click();
  await expect(popup.getByRole('alert')).toHaveCount(0);
});

test('updates text rules in place and persists them across navigations', async ({
  film,
  popup,
}) => {
  await popup.locator('#open-filters').click();
  await popup.locator('#text').fill('snow');
  await popup.locator('#save').click();
  await popup.getByText('snow').click();
  await popup.locator('#text').fill('blue sky.');
  await popup.locator('#type').selectOption('ends');
  await popup.getByRole('button', { name: 'Save changes' }).click();
  await expect(film.locator('.nls-placeholder')).toHaveCount(2);
  await film.goto(baseUrl + example + 'reviews/');
  await expect(film.locator('.nls-placeholder')).toHaveCount(2);
  await popup.reload();
  await popup.locator('#open-filters').click();
  await expect(popup.locator('li')).toHaveCount(1);
  await expect(popup.getByText('blue sky.')).toBeVisible();
});
