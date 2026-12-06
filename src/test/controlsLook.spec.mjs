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

test('instant settings are switches that say On or Off', async ({ page }) => {
  await openSampleEditor(page);
  await page.getByRole('button', { name: 'Look', exact: true }).click();
  const paper = page.getByRole('switch', { name: 'Enable paper texture', exact: true });
  const word = paper.locator('xpath=following-sibling::span[1]');
  assert.equal(await paper.isChecked(), false);
  assert.equal(await word.textContent(), 'Off');
  const box = await paper.boundingBox();
  assert.ok(box.width >= 44 && box.height >= 24, `switch drawn at ${box.width}x${box.height}`);
  await paper.click();
  assert.equal(await paper.isChecked(), true);
  assert.equal(await word.textContent(), 'On');
  await paper.click();
  assert.equal(await word.textContent(), 'Off');
});

test('the current tab is a filled chip with an accent ring, 44px tall', async ({ page }) => {
  await openSampleEditor(page);
  await page.getByRole('button', { name: 'Decorate', exact: true }).click();
  const tabs = page.getByRole('tablist', { name: 'Stamp categories' }).getByRole('tab');
  const current = tabs.first();
  await current.waitFor();
  const look = await current.evaluate(element => {
    const style = getComputedStyle(element);
    return { shadow: style.boxShadow, height: element.getBoundingClientRect().height, selected: element.getAttribute('aria-selected') };
  });
  assert.equal(look.selected, 'true');
  assert.match(look.shadow, /inset/);
  assert.ok(look.height >= 44, `tab is ${look.height}px tall`);
  const other = await tabs.nth(1).evaluate(element => getComputedStyle(element).boxShadow);
  assert.equal(other, 'none');
});
