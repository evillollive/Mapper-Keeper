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
  const tabs = page.getByRole('tablist', { name: 'Things to place' }).getByRole('tab');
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

test('Decorate never leaves a building tool on, and Build gives it back', async ({ page }) => {
  await openSampleEditor(page);
  const rail = name => page.locator('.nav-rail').getByRole('button', { name, exact: true }).click();
  const status = page.locator('.editor-statusbar > span').first();
  const undo = page.locator('.editor-statusbar').getByRole('button', { name: 'Undo', exact: true });
  await rail('Build');
  await page.locator('[data-tool="erase"]').click();
  await rail('Decorate');
  assert.match(await status.textContent(), /select/);
  const map = await page.getByRole('application').boundingBox();
  await page.mouse.click(map.x + map.width / 2, map.y + map.height / 2);
  assert.equal(await undo.isDisabled(), true, 'a stray click in Decorate changed the map');
  await page.keyboard.press('Escape');
  await rail('Fog & sight');
  await rail('Decorate');
  await rail('Build');
  assert.match(await status.textContent(), /erase/);
  await page.locator('[data-tool="select"]').click();
  await rail('Decorate');
  await rail('Build');
  assert.match(await status.textContent(), /select/, 'Select chosen on purpose must stay');
});

test('Notes, Encounter and Map info leave no empty tool panel beside the map', async ({ page }) => {
  await openSampleEditor(page);
  for (const name of ['Notes', 'Encounter', 'Map info']) {
    await page.locator('.nav-rail').getByRole('button', { name, exact: true }).click();
    assert.equal(await page.locator('.nav-rail-panel').count(), 0, name);
    const fit = await page.locator('.toolbar-toggle').evaluate(button => {
      const range = document.createRange();
      range.selectNodeContents(button);
      const [outer, inner, rail] = [button, range, document.querySelector('.nav-rail')].map(item => item.getBoundingClientRect());
      return { left: inner.left - outer.left, right: outer.right - inner.right, strip: outer.right - rail.right };
    });
    assert(fit.left >= 6 && fit.right >= 6 && Math.abs(fit.strip) <= 2, `${name} ${JSON.stringify(fit)}`);
  }
  await page.locator('.nav-rail').getByRole('button', { name: 'Build', exact: true }).click();
  assert.equal(await page.locator('.nav-rail-panel').count(), 1);
});

test('Build and Decorate open at the top, with full-height dropdowns and no split words', async ({ page }) => {
  await openSampleEditor(page);
  const rail = name => page.locator('.nav-rail').getByRole('button', { name, exact: true }).click();
  const measure = () => page.locator('.nav-rail-panel').evaluate(panel => ({
    scroll: panel.scrollTop,
    sideways: panel.scrollWidth - panel.clientWidth,
    dropdowns: [...panel.querySelectorAll('select')].map(select => select.getBoundingClientRect().height),
    split: [...panel.querySelectorAll('.stamp-grid-item-label, .tile-btn-label')].filter(label => {
      const words = label.textContent.trim().split(/\s+/).length;
      const range = document.createRange();
      range.selectNodeContents(label);
      const lines = new Set([...range.getClientRects()].map(rect => Math.round(rect.top))).size;
      return lines > words || range.getBoundingClientRect().right > label.closest('button').getBoundingClientRect().right;
    }).map(label => label.textContent),
  }));
  const check = async name => {
    const result = await measure();
    assert.equal(result.scroll, 0, name);
    assert(result.sideways <= 0, `${name} must not scroll sideways`);
    assert(result.dropdowns.length > 0 && result.dropdowns.every(height => height >= 43.5), `${name} ${result.dropdowns}`);
    assert.deepEqual(result.split, [], name);
  };
  await rail('Build');
  await check('Build');
  await page.locator('.nav-rail-panel').evaluate(panel => { panel.scrollTop = 400; });
  await rail('Decorate');
  await check('Decorate');
});
