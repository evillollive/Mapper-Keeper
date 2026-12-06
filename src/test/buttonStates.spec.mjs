import assert from 'node:assert/strict';
import { test } from 'playwright/test';

async function openSampleEditor(page) {
  await page.goto('./');
  await page.locator('.welcome').waitFor();
  await page.getByRole('button', { name: 'Explore a sample map', exact: true }).first().click();
  await page.getByRole('button', { name: 'Preview map', exact: true }).click();
  await page.getByRole('button', { name: 'Use this map', exact: true }).click();
  await page.getByRole('status').filter({ hasText: 'Saved on this device' }).waitFor();
}

test('the Export button shows Downloaded after an export, then goes back', async ({ page }) => {
  await openSampleEditor(page);
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Export', exact: true });
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    dialog.getByRole('button', { name: 'Export PNG', exact: true }).click(),
  ]);
  assert.match(download.suggestedFilename(), /\.png$/);
  const done = dialog.getByRole('button', { name: 'Downloaded', exact: true });
  await done.waitFor();
  // The button keeps its width while the word changes, so the buttons beside it don't move.
  const width = await done.evaluate(element => element.getBoundingClientRect().width);
  await dialog.getByRole('button', { name: 'Export PNG', exact: true }).waitFor({ timeout: 5000 });
  assert.equal(await dialog.getByRole('button', { name: 'Export PNG', exact: true })
    .evaluate(element => element.getBoundingClientRect().width), width);
});

test('Save name and tags shows Saved, then closes the form', async ({ page }) => {
  await openSampleEditor(page);
  await page.getByRole('button', { name: 'Your maps', exact: true }).click();
  await page.getByRole('heading', { name: 'Your maps', exact: true }).waitFor();
  const card = page.getByRole('article').first();
  await card.locator('summary').click();
  await card.getByRole('button', { name: 'Rename and tags', exact: true }).click();
  await page.getByLabel('Project title', { exact: true }).fill('Button state crypt');
  await page.getByRole('button', { name: 'Save name and tags', exact: true }).click();
  await page.getByRole('button', { name: 'Saved', exact: true }).waitFor();
  await page.getByLabel('Project title', { exact: true }).waitFor({ state: 'detached' });
  await page.getByRole('article', { name: 'Button state crypt' }).waitFor();
});

test('main buttons lift and dip with no release bounce', async ({ page }) => {
  await page.goto('./');
  await page.locator('.welcome').waitFor();
  const timing = await page.locator('.welcome-actions button').first()
    .evaluate(element => getComputedStyle(element).transitionTimingFunction);
  assert(!timing.includes('linear('), `expected no spring curve, got ${timing}`);
  assert.match(timing, /ease-out/);
});
