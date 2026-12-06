import assert from 'node:assert/strict';
import { test } from 'playwright/test';
import { findLowContrastText } from './contrastProbe.mjs';

const STORAGE_KEY = 'mapper-keeper:interface-theme';
const theme = page => page.evaluate(() => ({
  attribute: document.documentElement.dataset.theme,
  meta: document.querySelector('meta[name="theme-color"]')?.getAttribute('content'),
  page: getComputedStyle(document.body).backgroundColor,
}));
const backgroundOf = (page, selector) => page.locator(selector).first().evaluate(element => getComputedStyle(element).backgroundColor);

async function openSampleEditor(page) {
  await page.goto('./');
  await page.locator('.welcome').waitFor();
  await page.getByRole('button', { name: 'Explore a sample map', exact: true }).first().click();
  await page.getByRole('button', { name: 'Preview map', exact: true }).click();
  await page.getByRole('button', { name: 'Use this map', exact: true }).click();
  await page.getByRole('status').filter({ hasText: 'Saved on this device' }).waitFor();
}

async function openSettings(page) {
  await page.getByRole('button', { name: 'Project menu', exact: true }).click();
  await page.locator('[data-action="dialog.settings"]').first().click();
  return page.getByRole('combobox', { name: 'Interface colors' });
}

async function expectReadable(page, label) {
  // Let any hover fade finish before measuring.
  await page.waitForTimeout(300);
  const failures = await page.evaluate(findLowContrastText);
  assert.deepEqual(failures, [], `${label}: text below 4.5:1\n${JSON.stringify(failures, null, 2)}`);
}

test('interface colors start dark, switch from settings and stay on this device', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await openSampleEditor(page);
  assert.deepEqual(await theme(page), { attribute: 'mk-dark', meta: '#100d19', page: 'rgb(16, 13, 25)' });

  const select = await openSettings(page);
  assert.equal(await select.inputValue(), 'dark');
  assert.deepEqual(await select.locator('option').allTextContents(), ['Match device', 'Dark', 'Light']);
  await select.selectOption('light');
  // Every color switches at once: text and its background change together.
  assert.deepEqual(await page.evaluate(findLowContrastText), []);
  assert.deepEqual(await theme(page), { attribute: 'mk-light', meta: '#f7f5fb', page: 'rgb(247, 245, 251)' });
  assert.equal(await page.evaluate(key => localStorage.getItem(key), STORAGE_KEY), 'light');
  // The map surround stays dark in both themes.
  assert.equal(await backgroundOf(page, '.canvas-area'), 'rgb(9, 7, 13)');
  await expectReadable(page, 'Settings in light');

  await page.reload();
  await page.getByRole('status').filter({ hasText: 'Saved on this device' }).waitFor();
  assert.equal((await theme(page)).attribute, 'mk-light');

  const again = await openSettings(page);
  await page.emulateMedia({ colorScheme: 'light' });
  await again.selectOption('device');
  assert.equal((await theme(page)).attribute, 'mk-light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'mk-dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'mk-light');
  await again.selectOption('dark');
  assert.equal((await theme(page)).attribute, 'mk-dark');
  assert.deepEqual(errors, []);
});

test('light interface keeps every text readable and the Welcome page dark', async ({ page }) => {
  await page.addInitScript(key => { try { localStorage.setItem(key, 'light'); } catch { /* storage blocked */ } }, STORAGE_KEY);
  await page.goto('./');
  await page.locator('.welcome').waitFor();
  // Set before first paint, so the page never shows dark colors first.
  assert.equal((await theme(page)).attribute, 'mk-light');
  assert.equal(await backgroundOf(page, '.welcome'), 'rgb(16, 13, 25)');
  await expectReadable(page, 'Welcome');

  await page.getByRole('button', { name: 'Explore a sample map', exact: true }).first().click();
  await expectReadable(page, 'Create dialog');
  await page.getByRole('button', { name: 'Preview map', exact: true }).click();
  await page.getByRole('button', { name: 'Use this map', exact: true }).click();
  await page.getByRole('status').filter({ hasText: 'Saved on this device' }).waitFor();
  await expectReadable(page, 'Editor');
  for (const panel of ['Decorate', 'Look', 'Fog & sight', 'Notes', 'Encounter']) {
    await page.getByRole('button', { name: panel, exact: true }).click();
    await expectReadable(page, `Editor panel ${panel}`);
  }
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  await expectReadable(page, 'Export');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Your maps', exact: true }).click();
  await page.getByRole('heading', { name: 'Your maps', exact: true }).waitFor();
  await expectReadable(page, 'Your maps');
  await page.getByRole('button', { name: 'Continue last map', exact: true }).click();
  await page.getByRole('button', { name: 'Prepare session', exact: true }).click();
  await page.getByRole('heading', { name: 'Set the table' }).waitFor();
  await expectReadable(page, 'Prepare session');
});
