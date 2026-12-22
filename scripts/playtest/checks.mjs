// What "wrong" means. "bug" checks compare the app with a rule that has no
// reasonable exception. "look" checks point at something a person should judge.
import { isDeepStrictEqual } from 'node:util';
import { CANARY } from './fixture.mjs';

export const finding = (check, tier, title, detail = '') => ({ check, tier, title, detail: String(detail).slice(0, 1500) });
const bug = (check, title, detail) => finding(check, 'bug', title, detail);

const COLLECTIONS = { notes: 'notes', tokens: 'tokens', stamps: 'stamps', markers: 'area markers', annotations: 'drawings', lightSources: 'lights',
  wallSegments: 'wall lines', pathSegments: 'paths', rivers: 'rivers', roomShapes: 'rooms' };
const SECRETS = new Set(['secret-door', 'trap', 'trapped-door-h', 'trapped-door-v']);

export const levelOf = state => state.project?.levels[state.project.activeLevelIndex ?? 0];

/** Two saved maps count as the same when a person could not tell them apart. */
export function comparable(level) {
  // A missing list and an empty list mean the same thing to the app.
  const copy = structuredClone(level);
  for (const [key, value] of Object.entries(copy)) if (Array.isArray(value) && value.length === 0) delete copy[key];
  return copy;
}
export const comparableProject = project => ({
  name: project.name, stairLinks: project.stairLinks ?? [], levels: project.levels.map(comparable),
});
export function firstDifference(a, b, path = '') {
  if (isDeepStrictEqual(a, b)) return '';
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return `${path || 'value'}: ${JSON.stringify(a)?.slice(0, 160)} became ${JSON.stringify(b)?.slice(0, 160)}`;
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const inner = firstDifference(a[key], b[key], path ? `${path}.${key}` : key);
    if (inner) return inner;
  }
  return path;
}
export const same = (a, b) => isDeepStrictEqual(a, b);

/** Rules every saved map must follow, whatever was clicked. */
export function savedMapRules(project) {
  const found = [];
  if (!project) return found;
  if (!project.levels[project.activeLevelIndex]) found.push(bug('map-rules', 'The saved map points at a floor that does not exist'));
  project.levels.forEach((level, index) => {
    const { width, height } = level.meta;
    for (const [key, name] of [['tiles', 'map'], ['fog', 'fog'], ['explored', 'explored area']]) {
      const grid = level[key];
      if (grid && (grid.length !== height || grid.some(row => row.length !== width))) found.push(bug('map-rules', `The ${name} grid no longer matches the map size`, `level ${index}, ${key}`));
    }
    for (const [key, name] of Object.entries(COLLECTIONS)) {
      const ids = (level[key] ?? []).map(item => item.id);
      const repeated = ids.filter((id, at) => ids.indexOf(id) !== at);
      if (repeated.length) found.push(bug('duplicate-ids', `Two ${name} share one ID, so changing or deleting one also hits the other`, `level ${index}: ${ids.join(', ')}`));
    }
    const tokenIds = new Set((level.tokens ?? []).map(token => token.id));
    const order = level.initiative ?? [];
    if (new Set(order).size !== order.length) found.push(bug('map-rules', 'A token appears twice in the turn order', order.join(', ')));
    if (order.some(id => !tokenIds.has(id))) found.push(bug('map-rules', 'The turn order includes a token that no longer exists', order.join(', ')));
    for (const token of level.tokens ?? []) {
      const size = token.size ?? 1;
      if (token.x < 0 || token.y < 0 || token.x + size > width || token.y + size > height) found.push(bug('map-rules', 'A token is saved outside the map', JSON.stringify(token)));
    }
    const stranded = level.notes.filter(note => note.x < 0 || note.y < 0 || note.x >= width || note.y >= height);
    if (stranded.length) found.push(finding('stranded-notes', 'look', 'A note is saved outside the map, where nobody can see it', `level ${index}: ${stranded.map(note => `${note.label} at ${note.x},${note.y} on a ${width}x${height} map`).join('; ')}`));
    const noteIds = new Set(level.notes.map(note => note.id));
    const orphan = level.tiles.flat().find(tile => tile.noteId !== undefined && !noteIds.has(tile.noteId));
    if (orphan) found.push(finding('orphan-note-link', 'look', 'A map cell still points at a deleted note', `level ${index}, note ${orphan.noteId}`));
  });
  for (const link of project.stairLinks ?? []) {
    if (!project.levels[link.fromLevel] || !project.levels[link.toLevel]) found.push(bug('map-rules', 'A stair link leads to a floor that does not exist', JSON.stringify(link)));
  }
  return found;
}

/** Everything sent to the player window, checked against what players may know. */
export function playerPacketRules(packets, level) {
  const found = [];
  for (const packet of packets) {
    if (packet.type !== 'snapshot') continue;
    const text = JSON.stringify(packet);
    const at = text.indexOf(CANARY);
    if (at >= 0) found.push(bug('secret-leak', 'Private GM text was sent to the player screen', text.slice(Math.max(0, at - 80), at + 80)));
  }
  const last = packets.findLast(packet => packet.type === 'snapshot');
  // Only manual fog is checked cell by cell. Moving sight would need a second copy of the app's own sight rules.
  if (!last || !level || level.dynamicFogEnabled) return found;
  const map = last.projection.map;
  level.tiles.forEach((row, y) => row.forEach((tile, x) => {
    const sent = map.tiles[y]?.[x]?.type;
    if (level.fogEnabled && level.fog?.[y]?.[x] !== false && sent !== 'empty') found.push(bug('secret-leak', 'Map hidden by fog was sent to the player screen', `cell ${x},${y}: ${sent}`));
    if (SECRETS.has(tile.type) && !tile.discovered && SECRETS.has(sent)) found.push(bug('secret-leak', 'A secret door or trap was sent to the player screen', `cell ${x},${y}: ${sent}`));
  }));
  const hidden = new Set((level.tokens ?? []).filter(token => token.hidden).map(token => token.id));
  if ((map.tokens ?? []).some(token => hidden.has(token.id))) found.push(bug('secret-leak', 'A hidden token was sent to the player screen'));
  return found.slice(0, 5);
}

export async function screenRules(h) {
  const found = [];
  const crashes = h.crashes.splice(0);
  for (const crash of crashes) found.push(bug('crash', 'The app hit an internal error', `${crash.message}\n${crash.stack}`));
  for (const text of h.consoleErrors.splice(0)) found.push(finding('console-error', 'look', 'The app logged an error behind the scenes', text));
  for (const dialog of h.dialogs.splice(0)) if (dialog.type === 'alert') found.push(finding('alert', 'look', 'The app interrupted with a warning box', dialog.text));
  const blank = await h.page.evaluate(() => !document.getElementById('root')?.childElementCount && !document.querySelector('[role=dialog]')).catch(() => false);
  if (blank) {
    await h.page.waitForTimeout(700);
    if (await h.page.evaluate(() => !document.getElementById('root')?.childElementCount).catch(() => false)) found.push(bug('crash', 'The whole screen went blank'));
  }
  return found;
}

export async function phoneRules(h) {
  // The app hides page overflow, so the page never reports being too wide. Look for cut-off controls and text instead.
  const cut = await h.page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const sideways = node => node.tagName !== 'MAIN' && /auto|scroll/.test(getComputedStyle(node).overflowX) && node.getBoundingClientRect().right <= width + 1;
    const reachable = node => { for (let up = node.parentElement; up; up = up.parentElement) if (sideways(up)) return true; return false; };
    return [...document.querySelectorAll('button, select, input, textarea, h1, h2, h3, p, label')].filter(node => {
      const box = node.getBoundingClientRect();
      // Anything parked fully off screen is a closed drawer.
      return box.width > 1 && box.height > 1 && box.left < width && box.right > width + 1 && node.checkVisibility({ visibilityProperty: true }) && !node.closest('[aria-hidden=true], .sr-only, .skip-link') && !reachable(node);
    }).slice(0, 3).map(node => `${node.tagName.toLowerCase()} "${(node.getAttribute('aria-label') || node.textContent || '').trim().slice(0, 50)}" ends at ${Math.round(node.getBoundingClientRect().right)} of ${width}px`);
  });
  return cut.length ? [finding('overflow', 'look', 'Part of the screen is cut off at the side of a phone', cut.join('; '))] : [];
}
