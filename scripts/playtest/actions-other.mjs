// The first-timer, the keyboard-only user and the chaotic clicker.
import { finding, firstDifference, comparable, levelOf } from './checks.mjs';

const bug = (check, title, detail) => finding(check, 'bug', title, detail);
const canvas = h => h.page.locator('canvas[role="application"]');

export const CREATE_ACTIONS = [
  {
    id: 'generate-map', weight: 4,
    pick: rng => ({ theme: rng.int(14), density: rng.int(3), algorithm: rng.int(5), seed: `seed-${rng.int(1e6)}`, size: rng.pick(['24x18', '40x30']) }),
    say: p => `Create a map with the generator: theme ${p.theme + 1} in the list, size ${p.size}, seed "${p.seed}"`,
    async run(h, p) {
      await h.page.goto(`${h.origin}?view=library`);
      await h.press('Create map');
      const dialog = h.page.getByRole('dialog');
      await h.press('Generate a map', dialog);
      const choose = async (label, index) => {
        const select = dialog.getByLabel(label);
        const values = await select.locator('option').evaluateAll(nodes => nodes.map(node => node.value));
        await select.selectOption(values[index % values.length]);
      };
      await choose('Environment / theme', p.theme);
      await dialog.getByLabel('Map size').selectOption(p.size);
      await choose('Complexity', p.density);
      await h.click(dialog.getByText('Advanced: seed and algorithm'));
      await dialog.getByLabel('Seed', { exact: true }).fill(p.seed);
      await choose('Algorithm', p.algorithm);
      await finishCreating(h, dialog);
    },
    check: (before, after, p) => {
      const level = levelOf(after);
      const walkable = level?.tiles.flat().filter(tile => !['empty', 'wall', 'background'].includes(tile.type)).length ?? 0;
      if (`${level?.meta.width}x${level?.meta.height}` !== p.size) return [bug('action-result', 'The generated map is not the size that was chosen')];
      return walkable < 10 ? [bug('action-result', 'The generator made a map with almost nowhere to walk', `${walkable} open squares`)] : [];
    },
  },
  {
    id: 'open-sample', weight: 2, pick: rng => ({ index: rng.int(30) }), say: p => `Open sample map ${p.index + 1} (counting round the list)`,
    async run(h, p) {
      await h.page.goto(`${h.origin}?view=library`);
      await h.press('Open a sample');
      const dialog = h.page.getByRole('dialog');
      const select = dialog.getByLabel('Sample map');
      const values = await select.locator('option').evaluateAll(nodes => nodes.map(node => node.value));
      await select.selectOption(values[p.index % values.length]);
      await finishCreating(h, dialog);
    },
  },
  {
    id: 'start-blank', weight: 1, pick: rng => ({ width: 10 + rng.int(30), height: 10 + rng.int(30) }), say: p => `Start a blank ${p.width} by ${p.height} map`,
    async run(h, p) {
      await h.page.goto(`${h.origin}?view=library`);
      await h.press('Create map');
      const dialog = h.page.getByRole('dialog');
      await h.press('Start blank', dialog);
      await dialog.getByLabel('Width (tiles)').fill(String(p.width));
      await dialog.getByLabel('Height (tiles)').fill(String(p.height));
      await finishCreating(h, dialog);
    },
    check: (before, after, p) => levelOf(after)?.meta.width === p.width && levelOf(after)?.meta.height === p.height ? [] : [bug('action-result', 'The blank map is not the size that was typed')],
  },
  {
    id: 'reload-new-map', weight: 2, when: level => !!level, pick: () => ({}), say: () => 'Reload the page',
    async run(h) { await h.page.reload(); await canvas(h).waitFor(); },
    check: (before, after) => {
      const difference = firstDifference(before.project.levels.map(comparable), after.project.levels.map(comparable));
      return difference ? [bug('lost-work', 'Reloading the page changed the saved map', difference)] : [];
    },
  },
];
async function finishCreating(h, dialog) {
  const was = h.params().get('project');
  await h.press('Preview map', dialog);
  const use = h.button('Use this map', dialog);
  await h.page.waitForFunction(() => { const button = [...document.querySelectorAll('button')].find(node => node.textContent === 'Use this map'); return button && !button.disabled; }, null, { timeout: 20000 });
  await h.click(use);
  await h.page.waitForFunction(old => { const id = new URL(location.href).searchParams.get('project'); return id && id !== old; }, was);
}

// Commands that leave the editor or ask the operating system for a file.
const LEAVES = /^(Your maps|Prepare session|Open project|Import|Open JSON|New |Export JSON|Open a sample)/i;
export const KEYBOARD_ACTIONS = [{
  id: 'command', weight: 1, needsPage: true,
  async pick(rng, level, project, h) {
    await h.closePanels();
    await h.page.keyboard.press('Control+k');
    await h.page.getByRole('combobox', { name: 'Search commands' }).waitFor();
    const names = await h.page.locator('.command-palette-item:not([aria-disabled=true]) .command-palette-label').evaluateAll(nodes => nodes.map(node => node.childNodes[node.childNodes.length - 1].textContent.trim() || node.textContent.trim()));
    await h.page.keyboard.press('Escape');
    h.tried ??= new Set();
    const fresh = names.filter(name => !LEAVES.test(name) && !h.tried.has(name));
    if (!fresh.length) return null;
    const label = rng.pick(fresh);
    h.tried.add(label);
    return { label };
  },
  say: p => `With only the keyboard, open Commands, type "${p.label}", press Enter, then press Escape`,
  async run(h, p) {
    h.focusLost = false;
    await h.page.keyboard.press('Control+k');
    await h.page.getByRole('combobox', { name: 'Search commands' }).waitFor();
    await h.page.waitForTimeout(50);
    await h.page.keyboard.type(p.label);
    await h.page.keyboard.press('Enter');
    await h.page.waitForTimeout(250);
    // The full-screen player preview has its own way out and is not a dialog.
    const leave = h.button('Close player preview');
    if (await leave.count()) { await leave.press('Enter'); return; }
    const dialog = h.page.locator('[role=dialog][aria-modal=true]').filter({ visible: true });
    if (!await dialog.count()) return;
    const inside = () => h.page.evaluate(() => !!document.activeElement?.closest('[role=dialog],[role=presentation]'));
    h.focusOutside = !await inside();
    for (let step = 0; step < 12 && !h.focusOutside; step++) { await h.page.keyboard.press('Tab'); h.focusOutside = !await inside(); }
    await h.page.keyboard.press('Escape');
    await h.page.waitForTimeout(250);
    h.stuck = await dialog.count() > 0;
    h.focusLost = !h.stuck && await h.page.evaluate(() => document.activeElement === document.body || !document.activeElement);
  },
  check: (before, after, p, h) => {
    const found = [];
    if (h.focusOutside) found.push(finding('keyboard', 'look', 'Tab leaves an open dialog and lands on the page behind it', p.label));
    if (h.stuck) found.push(finding('keyboard', 'look', `Escape does not close "${p.label}"`, p.label));
    if (h.focusLost) found.push(finding('keyboard', 'look', 'After closing a dialog, the keyboard loses its place', p.label));
    h.focusOutside = h.stuck = h.focusLost = false;
    return found;
  },
}];

const JUNK = ['-1', '0', '1.5', '999999999', ''];
const listControls = page => page.evaluate(() => {
  const seen = {};
  return [...document.querySelectorAll('button, select, input:not([type=file]), textarea, summary, [role=tab], [role=menuitem]')].flatMap((node, index) => {
    const box = node.getBoundingClientRect();
    if (node.disabled || !box.width || !box.height || getComputedStyle(node).visibility === 'hidden') return [];
    const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    if (!hit || !(node.contains(hit) || hit.contains(node))) return [];
    const name = (node.getAttribute('aria-label') || node.labels?.[0]?.textContent || node.textContent || node.title).trim().slice(0, 60);
    const type = node.tagName === 'INPUT' ? `input:${node.type}` : node.tagName.toLowerCase();
    const key = `${type}|${name}`;
    seen[key] = (seen[key] ?? -1) + 1;
    return [{ index, name, type, nth: seen[key], options: node.tagName === 'SELECT' ? [...node.options].map(option => option.value) : undefined }];
  });
});
const selector = 'button, select, input:not([type=file]), textarea, summary, [role=tab], [role=menuitem]';

export const CHAOS_ACTIONS = [
  {
    id: 'poke', weight: 12, needsPage: true,
    async pick(rng, level, project, h) {
      const controls = (await listControls(h.page)).filter(control => !/print|github/i.test(control.name));
      if (!controls.length) return null;
      const control = rng.pick(controls);
      const value = control.options ? rng.pick(control.options) : control.type === 'input:number' ? rng.pick(JUNK) : /input:(text|search)|textarea/.test(control.type) ? rng.pick(['', 'GMONLY_ x', '<b>&"\'', 'é'.repeat(150)]) : undefined;
      return { name: control.name, type: control.type, nth: control.nth, value, twice: rng.chance(0.2) };
    },
    say: p => p.value === undefined ? `${p.twice ? 'Double-click' : 'Click'} "${p.name}"` : `Set "${p.name}" to "${p.value.slice(0, 20)}"${p.type === 'input:number' ? ' and press Enter' : ''}`,
    async run(h, p) {
      const match = (await listControls(h.page)).find(control => control.name === p.name && control.type === p.type && control.nth === p.nth);
      if (!match) return 'skipped';
      const target = h.page.locator(selector).nth(match.index);
      if (p.type === 'select') await target.selectOption(p.value);
      else if (p.value !== undefined) { await target.fill(p.value); if (p.type === 'input:number') await h.page.keyboard.press('Enter'); }
      else await target.click({ clickCount: p.twice ? 2 : 1, timeout: 2000 }).catch(error => { if (!/Timeout|detached/.test(error.message)) throw error; });
    },
  },
  {
    id: 'scribble', weight: 5, needsPage: true, pick: rng => ({ ax: rng.next(), ay: rng.next(), bx: rng.next(), by: rng.next(), escape: rng.chance(0.3) }),
    say: p => `Drag across the map${p.escape ? ' and press Escape halfway' : ''}`,
    async run(h, p) {
      const box = await canvas(h).boundingBox().catch(() => null);
      if (!box) return 'skipped';
      const point = (x, y) => [Math.min(1400, Math.max(5, box.x + x * box.width)), Math.min(880, Math.max(5, box.y + y * box.height))];
      await h.page.mouse.move(...point(p.ax, p.ay)); await h.page.mouse.down();
      await h.page.mouse.move(...point(p.bx, p.by), { steps: 5 });
      if (p.escape) await h.page.keyboard.press('Escape');
      await h.page.mouse.up();
    },
  },
  { id: 'escape', weight: 3, needsPage: true, pick: () => ({}), say: () => 'Press Escape', run: h => h.page.keyboard.press('Escape') },
  {
    id: 'hotkey', weight: 3, needsPage: true, pick: rng => ({ key: rng.pick(['Control+z', 'Control+y', 'Control+c', 'Control+x', 'Control+v', 'Delete', 't', '[', ']', 'g', 'r', 'b', 'e', 'p', 'v', 'Tab', 'ArrowDown', 'Enter', 'Space']) }),
    say: p => `Press ${p.key}`, run: (h, p) => h.page.keyboard.press(p.key),
  },
  { id: 'back', weight: 1, needsPage: true, pick: rng => ({ forward: rng.chance(0.5) }), say: p => `Press the browser's ${p.forward ? 'Forward' : 'Back'} button`,
    async run(h, p) {
      await h.page[p.forward ? 'goForward' : 'goBack']({ timeout: 4000 }).catch(() => {});
      if (h.page.url() === 'about:blank') await h.page.goForward().catch(() => {});
    } },
  { id: 'rude-reload', weight: 1, needsPage: true, pick: () => ({}), say: () => 'Reload the page without waiting', run: h => h.page.reload() },
];
