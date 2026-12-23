// Things a GM does while running a game with a second window open for players.
import { finding, firstDifference, playerPacketRules, same } from './checks.mjs';
import { CANARY } from './fixture.mjs';

const bug = (check, title, detail) => finding(check, 'bug', title, detail);
const progress = state => state.record.progress;
const shown = h => h.page.getByLabel('Inspect DM level');
const levelIndex = async h => Number(await shown(h).inputValue());

export async function startSession(h) {
  await h.closePanels();
  await h.click(h.command('session.prepare'));
  await h.page.getByRole('heading', { name: 'Set the table' }).waitFor();
  h.source = JSON.stringify((await h.store())[`project:${h.params().get('prepare')}`]);
  h.sourceId = h.params().get('prepare');
  await h.page.getByRole('checkbox').check();
  await h.press('Start session');
  await h.page.waitForURL(/session=/);
  await h.settle();
}
async function openPlayer(h) {
  const popup = h.page.waitForEvent('popup');
  await h.press('Open player display');
  h.player = await popup;
  // Browsers slow down a window that is behind another one.
  await h.page.bringToFront();
  await h.page.getByRole('status').filter({ hasText: 'Connected and blank' }).waitFor();
}
async function applyAt(h, tool, p, width, height) {
  await h.press(tool);
  if (p.drag) {
    const canvas = h.page.getByRole('img', { name: /^Private DM map/ });
    await canvas.scrollIntoViewIfNeeded();
    const from = await h.cell(canvas, p.x, p.y, width, height);
    const to = await h.cell(canvas, p.x2, p.y2, width, height);
    if (from && to) { await h.drag(from, to); return; }
    return 'skipped';
  }
  await h.page.getByLabel('Cell X', { exact: true }).fill(String(p.x));
  await h.page.getByLabel('Cell Y', { exact: true }).fill(String(p.y));
  await h.press('Apply to cell');
}
const area = (rng, level) => {
  const x = rng.int(level.meta.width), y = rng.int(level.meta.height);
  return { x, y, x2: Math.min(level.meta.width - 1, x + rng.int(4)), y2: Math.min(level.meta.height - 1, y + rng.int(4)) };
};
const cells = p => { const list = []; for (let y = p.y; y <= (p.drag ? p.y2 : p.y); y++) for (let x = p.x; x <= (p.drag ? p.x2 : p.x); x++) list.push([x, y]); return list; };
const where = p => p.drag ? `squares ${p.x},${p.y} to ${p.x2},${p.y2}` : `square ${p.x},${p.y}`;

const fogTool = (id, tool, hidden) => ({
  // With fog off there is nothing to reveal, so the app leaves the map and its Undo alone.
  id, weight: 4, changesMap: level => hidden || level.fogEnabled,
  pick: (rng, level) => ({ ...area(rng, level), drag: rng.chance(0.4) }), say: p => `${tool} ${where(p)}`,
  run: (h, p, level) => applyAt(h, tool, p, level.meta.width, level.meta.height),
  check: (before, after, p, h) => {
    const was = progress(before).project.levels[h.level];
    const now = progress(after).project.levels[h.level];
    const touched = new Set(cells(p).map(String));
    for (let y = 0; y < now.meta.height; y++) for (let x = 0; x < now.meta.width; x++) {
      const visibleBefore = !was.fogEnabled || was.fog[y][x] === false;
      const visibleNow = !now.fogEnabled || now.fog[y][x] === false;
      const want = touched.has(String([x, y])) ? !hidden : visibleBefore;
      if (visibleNow !== want) return [bug('fog-result', was.fogEnabled ? `${tool} changed fog on squares the GM did not pick` : 'With fog off, Reveal or Hide on one square hides the whole rest of the map from players', `${where(p)}: square ${x},${y} is ${visibleNow ? 'visible' : 'hidden'}, expected ${want ? 'visible' : 'hidden'}. Fog was ${was.fogEnabled ? 'on' : 'off'} before.`)];
    }
    return [];
  },
});
const untouched = name => (before, after) => same(progress(before), progress(after)) ? [] : [bug('private-tool', `${name} changed the saved session`, firstDifference(progress(before), progress(after)))];

export const RUN_ACTIONS = [
  fogTool('reveal', 'Reveal', false),
  fogTool('hide', 'Hide', true),
  {
    id: 'move-token', weight: 3, changesMap: true, when: level => level.tokens?.length,
    pick: (rng, level) => { const token = rng.pick(level.tokens); return { id: token.id, label: token.label, x: rng.int(level.meta.width), y: rng.int(level.meta.height) }; },
    say: p => `Move the token "${p.label}" to square ${p.x},${p.y}`,
    async run(h, p) { await h.press('Move token'); await h.page.getByLabel('Session token').selectOption(String(p.id)); await applyAt(h, 'Move token', p); },
    check: (before, after, p, h) => {
      const list = progress(after).project.levels[h.level].tokens;
      const moved = list.find(token => token.id === p.id);
      const others = progress(before).project.levels[h.level].tokens.filter(token => token.id !== p.id);
      return moved?.x === p.x && moved?.y === p.y && same(others, list.filter(token => token.id !== p.id)) ? [] : [bug('action-result', 'Moving a token did not move exactly that token', JSON.stringify(list))];
    },
  },
  {
    id: 'place-marker', weight: 2, changesMap: true, pick: (rng, level) => ({ x: rng.int(level.meta.width), y: rng.int(level.meta.height) }), say: p => `Place an area marker at square ${p.x},${p.y}`,
    run: (h, p) => applyAt(h, 'Place marker', p),
    check: (before, after, p, h) => progress(after).project.levels[h.level].markers.length === (progress(before).project.levels[h.level].markers?.length ?? 0) + 1 ? [] : [bug('action-result', 'The area marker was not added')],
  },
  ...['Measure', 'Line of sight', 'Ping'].map(tool => ({
    id: tool.toLowerCase().replaceAll(' ', '-'), weight: 1, pick: (rng, level) => ({ x: rng.int(level.meta.width), y: rng.int(level.meta.height) }), say: p => `Use ${tool} at square ${p.x},${p.y}`,
    run: (h, p) => applyAt(h, tool, p), check: untouched(tool),
  })),
  {
    // A session keeps separate Undo steps for each level.
    id: 'session-undo', weight: 2, when: (level, project, h) => h.trail.some(entry => entry.level === h.level), pick: () => ({}), say: () => 'Press "Undo session map action"',
    run: h => h.press('Undo session map action'),
    check: (before, after, p, h) => {
      const [last] = h.trail.splice(h.trail.findLastIndex(entry => entry.level === h.level), 1);
      const difference = firstDifference(last.map, progress(after).project.levels[last.level]);
      return difference ? [bug('undo', 'Undo in a running session did not take back the last action', difference)] : [];
    },
  },
  {
    id: 'turns', weight: 2, when: (level, project, h) => h.turnOrder > 0, pick: rng => ({ steps: 1 + rng.int(5) }), say: p => `Press Next turn ${p.steps} times, then Previous turn ${p.steps} times`,
    async run(h, p) {
      h.turnMiddle = null;
      for (const name of ['Next turn', 'Previous turn']) {
        for (let step = 0; step < p.steps; step++) { await h.press(name); const result = await h.settle(); if (result.failed) return; }
        h.turnMiddle ??= progress(await h.state());
      }
    },
    check: (before, after, p, h) => {
      const a = progress(before), b = progress(after);
      const count = h.turnOrder, middle = h.turnMiddle;
      const want = (a.round - 1) * count + a.turn + p.steps;
      if (middle && (middle.round - 1) * count + middle.turn !== want) return [bug('turns', 'Next turn did not advance one turn at a time', `round ${middle.round}, turn ${middle.turn + 1} after ${p.steps} presses from round ${a.round}, turn ${a.turn + 1}`)];
      return a.round === b.round && a.turn === b.turn ? [] : [bug('turns', 'Going forward and back through turns did not return to the same turn', `round ${a.round}, turn ${a.turn + 1} became round ${b.round}, turn ${b.turn + 1}`)];
    },
  },
  {
    id: 'show-level', weight: 3, pick: () => ({}), say: () => 'Press "Show this level" so players can see it',
    async run(h) {
      if (!h.player || h.player.isClosed()) await openPlayer(h);
      await h.press('Show this level');
      await h.page.getByRole('status').filter({ hasText: 'Live. Display acknowledged' }).waitFor();
    },
    check: async (before, after, p, h) => {
      const name = progress(after).project.levels[h.level].meta.publicName || 'Player map';
      const heading = await h.player.locator('h1').first().innerText();
      return heading === name ? [] : [bug('player-screen', 'The player screen shows the wrong level', `shows "${heading}", expected "${name}"`)];
    },
  },
  {
    id: 'blank', weight: 1, when: (level, project, h) => h.player && !h.player.isClosed(), pick: () => ({}), say: () => 'Press "Pause / blank now"',
    async run(h) { await h.press('Pause / blank now'); await h.page.waitForTimeout(1000); },
    check: async (before, after, p, h) => await h.player.locator('canvas').count() ? [bug('player-screen', 'The player screen still shows the map after "Pause / blank now"')] : [],
  },
  {
    id: 'reload-player', weight: 1, when: (level, project, h) => h.player && !h.player.isClosed(), pick: () => ({}), say: () => 'Reload the player window',
    async run(h) { await h.player.reload(); await h.page.bringToFront(); await h.page.getByRole('status').filter({ hasText: 'Connected and blank' }).waitFor(); },
    check: async (before, after, p, h) => await h.player.locator('canvas').count() ? [bug('player-screen', 'A reloaded player window showed the map before the GM shared it')] : [],
  },
  {
    id: 'inspect-level', weight: 3, when: (level, project) => project.levels.length > 1, pick: (rng, level, project) => ({ index: rng.int(project.levels.length) }), say: p => `Look at level ${p.index + 1} privately`,
    async run(h, p) { await shown(h).selectOption(String(p.index)); }, check: untouched('Looking at another level'),
  },
  {
    id: 'toggle-sight', weight: 1, changesMap: true, when: level => level.fogEnabled, pick: () => ({}), say: () => 'Switch "Dynamic fog" on or off',
    run: h => h.click(h.page.getByRole('switch')),
    check: (before, after, p, h) => !!progress(before).project.levels[h.level].dynamicFogEnabled !== !!progress(after).project.levels[h.level].dynamicFogEnabled ? [] : [bug('action-result', 'The Dynamic fog switch did nothing')],
  },
  {
    id: 'checkpoint', weight: 1, when: (level, project, h) => h.checkpoints < 5, pick: rng => ({ name: `Before door ${rng.int(900)}`, x: 2 + rng.int(6), y: 2 + rng.int(6) }),
    say: p => `Save a checkpoint "${p.name}", hide square ${p.x},${p.y}, move on a turn, then restore the checkpoint`,
    async run(h, p) {
      h.acceptDialogs = true;
      h.checkpoints++;
      await h.page.getByLabel('Checkpoint name').fill(p.name);
      await h.press('Save checkpoint');
      await h.settle();
      await applyAt(h, 'Hide', p);
      await h.settle();
      if (h.turnOrder) { await h.press('Next turn'); await h.settle(); }
      await h.press('Restore checkpoint', h.page.locator('.session-saved-row').filter({ hasText: p.name }));
      h.trail = [];
    },
    check: (before, after) => same(progress(before), progress(after)) ? [] : [bug('lost-work', 'Restoring a checkpoint did not bring the session back to that moment', firstDifference(progress(before), progress(after)))],
  },
  {
    id: 'reload-session', weight: 1, pick: () => ({}), say: () => 'Reload the GM window in the middle of the session',
    async run(h) { 
      // A reloaded GM window never adopts the old player window, so this GM closes it and opens a new one later.
      await h.page.reload(); await shown(h).waitFor(); h.trail = [];
      await h.player?.close(); h.player = null;
    },
    check: (before, after) => same(progress(before), progress(after)) ? [] : [bug('lost-work', 'Reloading lost session progress', firstDifference(progress(before), progress(after)))],
  },
  {
    id: 'end-resume', weight: 1, pick: () => ({}), say: () => 'End the session keeping progress, then resume it',
    async run(h) {
      await h.click(h.page.getByRole('button', { name: /^End session/ }));
      await h.press('Save session progress');
      await h.settle();
      await h.press('Resume session');
      await shown(h).waitFor();
      h.trail = [];
    },
    check: (before, after) => same(progress(before), progress(after)) ? [] : [bug('lost-work', 'Ending and resuming lost session progress', firstDifference(progress(before), progress(after)))],
  },
];

export async function beforeRunStep(h, state) {
  h.level = await levelIndex(h).catch(() => h.level ?? 0);
  const { project, encounterLevel } = progress(state);
  h.turnOrder = project.levels[encounterLevel].initiative?.length ?? 0;
  h.packetMark = (await h.packets()).length;
  return project.levels[h.level];
}

/** After every step of a session, whatever it was. */
export async function runRules(h, state) {
  const found = [];
  if (JSON.stringify(state.all[`project:${h.sourceId}`]) !== h.source) found.push(bug('prepared-map', 'Running a session changed the prepared map', firstDifference(JSON.parse(h.source), state.all[`project:${h.sourceId}`])));
  const packets = await h.packets();
  const published = progress(state).publishedLevel;
  // After a reload the list starts again, so the mark can be past its end.
  found.push(...playerPacketRules(packets.slice(h.packetMark <= packets.length ? h.packetMark : 0), published === null ? null : progress(state).project.levels[published]));
  if (h.player && !h.player.isClosed()) {
    const text = await h.player.locator('body').innerText().catch(() => '');
    if (text.includes(CANARY)) found.push(bug('secret-leak', 'The player screen shows private GM text', text.slice(0, 300)));
    if (await h.player.evaluate(() => window.__storageOpens).catch(() => 0)) found.push(bug('secret-leak', 'The player window opened the GM\'s saved maps'));
  }
  return found;
}
