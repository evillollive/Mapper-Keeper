// Things a GM does while building a map. pick() chooses the details at random,
// run() does it through the real screen, check() says what should have changed.
import { comparable, finding, firstDifference, levelOf, same } from './checks.mjs';

const bug = (check, title, detail) => finding(check, 'bug', title, detail);
const MATERIALS = ['floor', 'wall', 'water', 'pillar', 'stairs-down', 'treasure', 'trap', 'secret-door'];
const spot = (rng, level, size = 1) => ({ x: rng.int(Math.max(1, level.meta.width - size + 1)), y: rng.int(Math.max(1, level.meta.height - size + 1)) });
const inspector = h => h.page.getByRole('region', { name: 'Selection inspector', exact: true });
const canvasOf = h => h.page.locator('canvas[role="application"]');
const other = (list, value) => list.filter(item => item !== value);

async function openBuild(h) {
  await h.closePanels();
  if (!await h.page.locator('.editing-objects').filter({ visible: true }).count()) {
    if (await h.command('panel.build').count()) await h.click(h.command('panel.build'));
    else await h.palette('Open build');
  }
}
export async function placeObject(h, kind, p) {
  await openBuild(h);
  const panel = h.page.locator('.editing-objects').filter({ visible: true }).first();
  const details = panel.locator('details');
  if (await details.getAttribute('open') === null) await h.click(details.locator('summary'));
  await panel.getByLabel('Object type', { exact: true }).selectOption(kind);
  await panel.getByLabel('X', { exact: true }).fill(String(p.x));
  await panel.getByLabel('Y', { exact: true }).fill(String(p.y));
  if (p.w) {
    await panel.getByLabel('Width', { exact: true }).fill(String(p.w));
    await panel.getByLabel('Height', { exact: true }).fill(String(p.h));
  }
  await h.press(kind === 'region' ? 'Select region' : 'Place object', panel);
  if (kind === 'token') await h.press('No icon', h.page.getByRole('dialog'));
}
async function inspect(h, value) {
  await openBuild(h);
  await h.page.getByLabel('Inspect object', { exact: true }).selectOption(value);
  await inspector(h).waitFor();
}
const settings = async h => {
  await h.closePanels();
  await h.palette('Project settings');
  return h.page.getByRole('dialog', { name: 'Project settings' });
};
const levels = async h => {
  await h.closePanels();
  if (await h.command('panel.levels').count()) await h.click(h.command('panel.levels')); else await h.palette('Open levels');
  await h.page.locator('.level-settings').waitFor();
};
const added = (key, name, matches = () => true) => (before, after, p) => {
  const was = levelOf(before)[key] ?? [];
  const now = levelOf(after)[key] ?? [];
  const fresh = now.at(-1);
  return now.length === was.length + 1 && matches(fresh, p) ? [] : [bug('action-result', `Adding a ${name} did not add exactly one ${name}`, `${was.length} before, ${now.length} after; last: ${JSON.stringify(fresh)}`)];
};
const at = (item, p) => item.x === p.x && item.y === p.y;

export const EDIT_ACTIONS = [
  {
    id: 'paint', weight: 5, undoable: true, needsCanvas: true,
    pick: (rng, level) => {
      const from = spot(rng, level);
      const across = rng.chance(0.5);
      const reach = rng.int(4);
      return { material: rng.pick(MATERIALS), from, to: { x: Math.min(level.meta.width - 1, from.x + (across ? reach : 0)), y: Math.min(level.meta.height - 1, from.y + (across ? 0 : reach)) } };
    },
    say: p => `Paint "${p.material}" from square ${p.from.x},${p.from.y} to ${p.to.x},${p.to.y}`,
    async run(h, p, level) {
      await openBuild(h);
      await h.page.getByLabel('Active building tool', { exact: true }).selectOption('paint');
      await h.page.getByLabel('Active material', { exact: true }).selectOption(p.material);
      if (h.touch) await h.closePanels();
      await h.press('Fit map to screen');
      await h.page.waitForTimeout(80);
      const { width, height } = level.meta;
      const from = await h.cell(canvasOf(h), p.from.x, p.from.y, width, height);
      const to = await h.cell(canvasOf(h), p.to.x, p.to.y, width, height);
      if (!from || !to) return 'skipped';
      await h.drag(from, to);
    },
    check: (before, after, p) => {
      for (let y = p.from.y; y <= p.to.y; y++) for (let x = p.from.x; x <= p.to.x; x++) {
        const got = levelOf(after).tiles[y][x].type;
        if (got !== p.material) return [bug('action-result', 'A painted square did not get the chosen material', `cell ${x},${y} is ${got}, expected ${p.material}`)];
      }
      return [];
    },
  },
  {
    id: 'add-note', weight: 3, undoable: true, pick: (rng, level) => spot(rng, level),
    say: p => `Add a note at square ${p.x},${p.y}`, run: (h, p) => placeObject(h, 'note', p), check: added('notes', 'note', at),
  },
  {
    id: 'add-token', weight: 3, undoable: true, pick: (rng, level) => spot(rng, level),
    say: p => `Add a party token at square ${p.x},${p.y}`, run: (h, p) => placeObject(h, 'token', p), check: added('tokens', 'token', at),
  },
  ...[['room', 'room', 'roomShapes'], ['polygon', 'polygon room', 'roomShapes'], ['river', 'river', 'rivers']].map(([kind, name, key]) => ({
    id: `add-${kind}`, weight: 2, undoable: true,
    pick: (rng, level) => { const size = { w: 2 + rng.int(3), h: 2 + rng.int(3) }; return { ...spot(rng, level, 5), ...size }; },
    when: level => level.meta.width >= 8 && level.meta.height >= 8,
    say: p => `Add a ${name} at square ${p.x},${p.y}, ${p.w} by ${p.h}`, run: (h, p) => placeObject(h, kind, p), check: added(key, name),
  })),
  {
    id: 'edit-token', weight: 3, undoable: true, when: level => level.tokens?.length,
    pick: (rng, level) => { const token = rng.pick(level.tokens); return { id: token.id, was: token.label, label: `Hero ${rng.int(900)}`, ...spot(rng, level, token.size ?? 1) }; },
    say: p => `Rename the token "${p.was}" to "${p.label}" and move it to ${p.x},${p.y}`,
    async run(h, p) {
      await inspect(h, `token:${p.id}`);
      await inspector(h).getByLabel('Token label').fill(p.label);
      await inspector(h).getByLabel('X', { exact: true }).fill(String(p.x));
      await inspector(h).getByLabel('Y', { exact: true }).fill(String(p.y));
      await h.press('Apply changes', inspector(h));
    },
    check: (before, after, p) => {
      const token = levelOf(after).tokens.find(item => item.id === p.id);
      return token?.label === p.label && at(token, p) ? [] : [bug('action-result', 'Token changes were not kept', JSON.stringify(token))];
    },
  },
  {
    id: 'edit-note', weight: 3, undoable: true, when: level => level.notes.some(note => note.x < level.meta.width && note.y < level.meta.height),
    pick: (rng, level) => { const note = rng.pick(level.notes.filter(item => item.x < level.meta.width && item.y < level.meta.height)); return { id: note.id, was: note.label, text: `GMONLY_ edit ${rng.int(900)}`, ...spot(rng, level) }; },
    say: p => `Rewrite the note "${p.was}" and move it to ${p.x},${p.y}`,
    async run(h, p) {
      await inspect(h, `note:${p.id}`);
      await inspector(h).getByLabel('Note description').fill(p.text);
      await inspector(h).getByLabel('X', { exact: true }).fill(String(p.x));
      await inspector(h).getByLabel('Y', { exact: true }).fill(String(p.y));
      await h.press('Apply changes', inspector(h));
    },
    check: (before, after, p) => {
      const note = levelOf(after).notes.find(item => item.id === p.id);
      return note?.description === p.text && at(note, p) ? [] : [bug('action-result', 'Note changes were not kept', JSON.stringify(note))];
    },
  },
  {
    id: 'delete-object', weight: 1, undoable: true, when: level => level.notes.length || level.tokens?.length || level.roomShapes?.length,
    pick: (rng, level) => {
      const [kind, key] = rng.pick([['note', 'notes'], ['token', 'tokens'], ['room', 'roomShapes']].filter(([, list]) => level[list]?.length));
      return { kind, key, id: rng.pick(level[key]).id };
    },
    say: p => `Delete ${p.kind} ${p.id}`,
    async run(h, p) { await inspect(h, `${p.kind}:${p.id}`); await h.press(`Delete ${p.kind}`, inspector(h)); },
    check: (before, after, p) => (levelOf(after)[p.key]?.length ?? 0) === levelOf(before)[p.key].length - 1 ? [] : [bug('action-result', `Deleting one ${p.kind} did not remove exactly one`, `${levelOf(before)[p.key].length} before, ${levelOf(after)[p.key]?.length ?? 0} after`)],
  },
  {
    id: 'move-region', weight: 2, undoable: true,
    pick: (rng, level) => ({ ...spot(rng, level, 5), w: 3, h: 3, way: rng.pick(['left', 'right', 'up', 'down']) }), when: level => level.meta.width >= 8 && level.meta.height >= 8,
    say: p => `Select a 3 by 3 area at ${p.x},${p.y} and move it ${p.way}`,
    async run(h, p) {
      await placeObject(h, 'region', p);
      const move = h.button(`Move region ${p.way}`, inspector(h));
      if (await move.isDisabled()) return 'skipped';
      await h.click(move);
    },
  },
  {
    id: 'copy-paste', weight: 2, undoable: true, when: level => level.meta.width >= 8 && level.meta.height >= 8,
    pick: (rng, level) => ({ from: spot(rng, level, 4), to: spot(rng, level, 4) }),
    say: p => `Copy the 4 by 4 area at ${p.from.x},${p.from.y} and paste it at ${p.to.x},${p.to.y}`,
    async run(h, p) {
      await placeObject(h, 'region', { ...p.from, w: 4, h: 4 });
      if (h.touch) {
        // On a phone the selection opens a sheet that covers the menus, so the sheet has to offer these.
        const copy = h.button('Copy region', inspector(h));
        if (!await copy.count()) return [finding('phone-copy', 'bug', 'Copy and Cut cannot be used on a phone', 'Selecting an area opens a full sheet that covers the menus, and the sheet has no Copy button.')];
        await h.click(copy);
        await h.closePanels();
        await placeObject(h, 'region', { ...p.to, w: 4, h: 4 });
        await h.click(h.button('Paste here', inspector(h)));
        await h.closePanels();
        return;
      }
      await h.palette('Copy');
      await placeObject(h, 'region', { ...p.to, w: 4, h: 4 });
      await h.palette('Paste');
    },
    check: (before, after, p) => {
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
        const want = levelOf(before).tiles[p.from.y + y][p.from.x + x].type;
        const got = levelOf(after).tiles[p.to.y + y][p.to.x + x].type;
        if (want !== got) return [bug('action-result', 'Pasted squares do not match what was copied', `offset ${x},${y}: ${got}, expected ${want}`)];
      }
      return [];
    },
  },
  {
    id: 'resize', weight: 1, undoable: true,
    pick: (rng, level) => ({ width: rng.pick(other([8, 16, 24], level.meta.width)), height: level.meta.height }),
    say: p => `Change the map width to ${p.width}`,
    async run(h, p) { const dialog = await settings(h); await dialog.getByLabel('Map width in tiles').selectOption(String(p.width)); await h.closePanels(); },
    check: (before, after, p) => levelOf(after).meta.width === p.width ? [] : [bug('action-result', 'The map did not change size')],
  },
  {
    // Undo then carry on is where stale numbering shows up.
    id: 'clear-undo-continue', weight: 2, when: level => level.notes.length || level.roomShapes?.length || level.rivers?.length,
    pick: (rng, level) => ({ kind: rng.pick([['note', 'notes'], ['room', 'roomShapes'], ['river', 'rivers']].filter(([, key]) => level[key]?.length).map(([kind]) => kind)), x: 1 + rng.int(3), y: 1 + rng.int(3), w: 2, h: 2 }),
    say: p => `Clear the level, press Undo to get it back, then add a ${p.kind} at ${p.x},${p.y}`,
    async run(h, p) {
      await h.closePanels();
      h.acceptDialogs = true;
      await h.palette('Clear current level');
      await h.settle();
      await h.palette('Undo');
      await h.settle();
      await placeObject(h, p.kind, p.kind === 'note' ? { x: p.x, y: p.y } : p);
    },
  },
  {
    id: 'theme', weight: 2, pick: rng => ({ theme: rng.pick(['Alien World', 'Lost Civilization', 'Castle', 'Cyberpunk', 'Desert', 'Dungeon', 'Modern City', 'Old West', 'Pirate', 'Post-Apocalypse', 'Starship', 'Steampunk', 'Wilderness']) }),
    say: p => `Switch the map to the theme starting "${p.theme}"`,
    async run(h, p) {
      await h.closePanels();
      await h.page.keyboard.press('Control+k');
      await h.page.getByRole('combobox', { name: 'Search commands' }).fill('Theme:');
      const option = h.page.locator('.command-palette-item').filter({ hasText: `Theme: ${p.theme}` });
      if (!await option.count()) { await h.page.keyboard.press('Escape'); return 'skipped'; }
      await h.click(option);
    },
    check: (before, after) => {
      const lost = levelOf(before).notes.filter(note => !levelOf(after).notes.some(item => item.id === note.id));
      return lost.length ? [bug('lost-work', 'Changing the map theme deleted notes the GM had written, and Undo cannot bring them back', lost.map(note => `${note.label}: ${note.description}`).join('; '))] : [];
    },
  },
  {
    id: 'fog-then-undo', weight: 2,
    pick: rng => ({ x: 1 + rng.int(6), y: 1 + rng.int(6) }),
    say: p => `Add a token at ${p.x},${p.y}, turn fog on or off in Fog setup, then press Undo once`,
    async run(h, p, level) {
      await placeObject(h, 'token', p);
      await h.closePanels();
      await h.settle();
      await h.palette('Toggle Edit / Fog setup');
      const tools = h.page.getByRole('navigation', { name: 'Fog setup tools' });
      const expand = h.button('Expand toolbar', tools);
      await tools.waitFor();
      if (await expand.count()) await h.click(expand);
      await tools.getByRole('switch', { name: 'Enable fog-of-war' }).setChecked(!level.fogEnabled);
      await h.settle();
      await h.closePanels();
      await h.page.locator('#dm-canvas-area').focus(); // Shortcuts do nothing while a form control has focus.
      await h.palette('Toggle Edit / Fog setup');
      await h.closePanels();
      await h.palette('Undo');
    },
    check: (before, after) => {
      if ((levelOf(after).tokens?.length ?? 0) !== (levelOf(before).tokens?.length ?? 0)) return [bug('action-result', 'Undo after a fog change did not take back the token')];
      return !levelOf(after).fogEnabled === !levelOf(before).fogEnabled
        ? [bug('undo-extra', 'Undo turned fog back on or off along with the last edit', `Fog was set to ${!levelOf(before).fogEnabled}, and Undo put it back.`)] : [];
    },
  },
  {
    id: 'rename-then-undo', weight: 1,
    pick: rng => ({ x: 1 + rng.int(6), y: 1 + rng.int(6), name: `GMONLY_ hall ${rng.int(900)}` }),
    say: p => `Add a token at ${p.x},${p.y}, rename the level to "${p.name}", then press Undo once`,
    async run(h, p) {
      await placeObject(h, 'token', p);
      await h.settle();
      const dialog = await settings(h);
      await dialog.getByLabel('Map name').fill(p.name);
      await h.closePanels();
      await h.settle();
      await h.palette('Undo');
    },
    check: (before, after, p) => levelOf(after).meta.name !== p.name && (levelOf(after).tokens?.length ?? 0) === (levelOf(before).tokens?.length ?? 0)
      ? [finding('undo-extra', 'look', 'One press of Undo reversed two separate changes', `Undo took back the new level name and also removed the token placed before it. Level name is "${levelOf(after).meta.name}".`)] : [],
  },
  ...[
    ['duplicate-level', project => project.levels.length < 4, 'Duplicate', (h, p) => h.press(`Duplicate level ${p.index + 1}`), 1],
    ['add-level', project => project.levels.length < 4, 'Add a level after', h => h.press('Add level'), 1],
    ['delete-level', project => project.levels.length > 2, 'Delete', (h, p) => { h.acceptDialogs = true; return h.press(`Delete level ${p.index + 1}`); }, -1],
    ['move-level', project => project.levels.length > 1, 'Move up', (h, p) => h.click(h.page.locator('.level-settings fieldset').nth(p.index).getByRole('button', { name: 'Move up' })), 0],
    ['open-level', project => project.levels.length > 1, 'Open', (h, p) => h.click(h.page.locator('.level-settings fieldset').nth(p.index).getByRole('button', { name: /^Open / })), 0],
  ].map(([id, when, verb, act, change]) => ({
    id, weight: 1, levels: true, when: (level, project) => when(project),
    pick: (rng, level, project) => ({ index: id === 'move-level' ? 1 + rng.int(project.levels.length - 1) : rng.int(project.levels.length) }),
    say: p => `${verb} level ${p.index + 1}`,
    async run(h, p) { await levels(h); await act(h, p); },
    check: (before, after, p) => {
      if (after.project.levels.length !== before.project.levels.length + change) return [bug('action-result', 'The number of levels is wrong after a level change', `${before.project.levels.length} before, ${after.project.levels.length} after`)];
      const list = before.project.levels.map(comparable);
      const now = after.project.levels.map(comparable);
      if (id === 'duplicate-level') {
        const copy = now.splice(p.index + 1, 1)[0];
        if (!same({ ...copy, meta: 0 }, { ...list[p.index], meta: 0 })) return [bug('action-result', 'A duplicated level is not an exact copy', firstDifference(list[p.index], copy))];
      }
      if (id === 'add-level') now.pop();
      if (id === 'delete-level') list.splice(p.index, 1);
      if (id === 'move-level') list.splice(p.index - 1, 0, list.splice(p.index, 1)[0]);
      if (!same(list, now)) return [bug('lost-work', 'A level change altered the contents of another level', firstDifference(list, now))];
      const gone = link => id === 'delete-level' && [link.fromLevel, link.toLevel].includes(p.index);
      const ends = (project, skip = () => false) => (project.stairLinks ?? []).filter(link => !skip(link)).map(link => [project.levels[link.fromLevel]?.meta.name, project.levels[link.toLevel]?.meta.name]);
      const was = ends(before.project, gone);
      return same(was, ends(after.project)) ? [] : [bug('lost-work', 'Stairs lead to a different level after a level change', `${JSON.stringify(was)} became ${JSON.stringify(ends(after.project))}`)];
    },
  })),
  {
    id: 'peek-as-player', weight: 1, pick: () => ({}), say: () => 'Open the player preview and close it again',
    async run(h) {
      await h.closePanels();
      await h.click(h.command('view.playerPreview'));
      const view = h.page.getByRole('main', { name: 'Player content' });
      await view.waitFor();
      h.previewText = await view.innerText();
      await h.press('Close player preview');
    },
    check: (before, after, p, h) => h.previewText.includes('GMONLY_') ? [bug('secret-leak', 'The player preview shows private GM text', h.previewText.slice(0, 300))] : [],
  },
  {
    id: 'reload', weight: 1, pick: () => ({}), say: () => 'Reload the page',
    async run(h) { await h.page.reload(); await canvasOf(h).waitFor(); },
    check: (before, after) => {
      const difference = firstDifference(before.project.levels.map(comparable), after.project.levels.map(comparable));
      return difference ? [bug('lost-work', 'Reloading the page changed the saved map', difference)] : [];
    },
  },
];

/** Undo must bring back exactly what was there, and Redo must repeat it. */
export async function undoRedo(h, before, after) {
  const press = async id => { await h.closePanels(); const button = h.command(id); if (await button.isDisabled()) return false; await h.click(button); return true; };
  if (!await press('edit.undo')) return [bug('undo', 'Undo is not available right after a change')];
  let result = await h.settle();
  if (result.failed) return [bug('save-health', `Undo left the map unsaved: ${result.failed}`, result.detail)];
  const undone = levelOf(await h.state());
  const found = [];
  let difference = firstDifference(comparable(levelOf(before)), comparable(undone));
  if (difference) found.push(bug('undo', 'Undo did not bring the map back to how it was', difference));
  if (!await press('edit.redo')) return [...found, bug('undo', 'Redo is not available right after Undo')];
  result = await h.settle();
  if (result.failed) return [...found, bug('save-health', `Redo left the map unsaved: ${result.failed}`, result.detail)];
  difference = firstDifference(comparable(levelOf(after)), comparable(levelOf(await h.state())));
  if (difference) found.push(bug('undo', 'Redo did not repeat the change', difference));
  return found;
}

/** End of visit: the backup file must match what is saved, and must open again as the same map. */
export async function backupRoundTrip(h) {
  const { comparableProject } = await import('./checks.mjs');
  const { downloadExportText } = await import('../../src/test/exportJourney.mjs');
  await h.closePanels();
  const saved = (await h.state()).project;
  const text = await downloadExportText(h.page, 'backup');
  const file = JSON.parse(text);
  const found = [];
  let difference = firstDifference(comparableProject(saved), comparableProject(file.project ?? file));
  if (difference) found.push(bug('backup', 'The backup file does not match the saved map', difference));
  await h.importProject(text);
  difference = firstDifference(comparableProject(saved), comparableProject((await h.state()).project));
  if (difference) found.push(bug('backup', 'Opening a backup did not give the same map back', difference));
  return found;
}
