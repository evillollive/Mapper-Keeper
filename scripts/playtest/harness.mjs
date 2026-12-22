// Opens a private browser for one simulated person and gives the actions a
// small vocabulary: click a button, touch a map cell, wait for the save, read
// what was really stored.
import { existsSync } from 'node:fs';
import * as playwright from 'playwright';

const TIMEOUT = 6000;
const CLOUD_CHROMIUM = '/opt/pw-browsers/chromium';

export async function launch({ engine = 'chromium', headed = false } = {}) {
  try { return await playwright[engine].launch({ headless: !headed }); }
  catch (error) {
    if (engine !== 'chromium' || !existsSync(CLOUD_CHROMIUM)) throw error;
    return playwright.chromium.launch({ headless: !headed, executablePath: CLOUD_CHROMIUM });
  }
}

/** Runs before the app in every window: records what is sent to players and who opens storage. */
function installSpies() {
  window.__packets = [];
  window.__storageOpens = 0;
  const open = indexedDB.open.bind(indexedDB);
  window.__open = open;
  indexedDB.open = (...args) => { window.__storageOpens++; return open(...args); };
  const Native = BroadcastChannel;
  window.BroadcastChannel = class extends Native {
    postMessage(data) {
      if (data?.type === 'snapshot' || data?.type === 'blank') window.__packets.push(structuredClone(data));
      return super.postMessage(data);
    }
  };
}

function readStore() {
  return new Promise((resolve, reject) => {
    const request = window.__open('dungeon-mapper', 1);
    request.onerror = () => reject(request.error);
    request.onupgradeneeded = () => { request.transaction.abort(); };
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('maps')) { db.close(); resolve({}); return; }
      const tx = db.transaction('maps', 'readonly');
      const keys = tx.objectStore('maps').getAllKeys();
      const values = tx.objectStore('maps').getAll();
      tx.oncomplete = () => {
        db.close();
        // JSON drops keys whose value is undefined. The app adds and removes those freely.
        resolve(JSON.parse(JSON.stringify(Object.fromEntries(keys.result.map((key, index) => [key, values.result[index]])))));
      };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

export async function openVisit(browser, origin, persona) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block', acceptDownloads: true,
    ...persona.context,
  });
  await context.addInitScript(installSpies);
  const page = await context.newPage();
  const touch = !!persona.context?.hasTouch;
  const h = { page, context, origin, touch, player: null, crashes: [], consoleErrors: [], dialogs: [], acceptDialogs: true };
  const watch = target => {
    target.setDefaultTimeout(TIMEOUT);
    target.on('pageerror', error => h.crashes.push({ message: error.message, stack: error.stack ?? '' }));
    target.on('console', message => { if (message.type() === 'error') h.consoleErrors.push(message.text()); });
    target.on('dialog', async dialog => {
      h.dialogs.push({ type: dialog.type(), text: dialog.message() });
      try {
        // Staying on the page when it warns about unsaved work is not something these people do.
        if (h.acceptDialogs || dialog.type() === 'beforeunload') await dialog.accept(); else await dialog.dismiss();
      } catch { /* The page closed first. */ }
    });
  };
  watch(page);
  context.on('page', watch);

  h.button = (name, scope = page) => scope.getByRole('button', { name, exact: true });
  h.click = async locator => { const target = locator.first(); if (touch) await target.tap(); else await target.click(); };
  h.press = (name, scope) => h.click(h.button(name, scope));
  h.command = id => page.locator(`[data-action="${id}"]`).filter({ visible: true }).first();
  /** Runs any app command by name, the way a keyboard user does. */
  h.palette = async label => {
    await page.keyboard.press('Control+k');
    await page.getByRole('combobox', { name: 'Search commands' }).fill(label);
    await page.getByRole('dialog', { name: 'Command palette' }).locator('.command-palette-item')
      .filter({ has: page.locator('.command-palette-label', { hasText: new RegExp(`^\\s*${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) }) }).first().click();
  };
  h.closePanels = async () => {
    for (let tries = 0; tries < 6; tries++) {
      const dialog = page.getByRole('dialog').filter({ visible: true });
      const panel = h.button('Close panel').or(touch ? h.button('Collapse toolbar') : page.locator('none')).filter({ visible: true });
      const way = dialog.getByRole('button', { name: /^(close|cancel)/i }).filter({ visible: true });
      if (await dialog.count() && tries > 1 && await way.count()) await h.click(way);
      else if (await dialog.count()) await page.keyboard.press('Escape');
      else if (await panel.count()) await h.click(panel);
      else return;
      await page.waitForTimeout(80);
    }
  };
  h.params = () => new URL(page.url()).searchParams;
  h.store = () => page.evaluate(readStore);

  /** The saved record for whatever is open: an edited map or a running session. */
  h.state = async () => {
    const all = await h.store();
    const session = h.params().get('session');
    const id = h.params().get('project');
    const record = session ? all[`session:${session}`] : id ? all[`project:${id}`] : undefined;
    return { all, id, session, record, project: session ? record?.progress?.project : record?.project };
  };
  /** Waits until the app says it has saved and storage has stopped changing. */
  h.settle = async () => {
    await page.waitForTimeout(90);
    const deadline = Date.now() + 9000;
    let quiet = 0;
    let revision;
    while (Date.now() < deadline) {
      let seen;
      try {
        seen = await page.evaluate(() => {
          const text = [...document.querySelectorAll('[role=status]')].map(node => node.textContent).join('|');
          const failed = text.match(/Save failed|Save conflict|Session save failed|Could not restore your project/)?.[0];
          return { failed, busy: /Not saved yet|Saving|Opening project safely|Restoring device|Loading/.test(text),
            detail: failed ? [...document.querySelectorAll('[role=alert]')].map(node => node.textContent).join(' ').slice(0, 400) : '' };
        });
        if (seen.failed) return { failed: seen.failed, detail: seen.detail };
        const now = (await h.state()).record?.storageRevision;
        quiet = !seen.busy && now === revision ? quiet + 1 : 0;
        revision = now;
      } catch { quiet = 0; /* The page is moving to another screen. */ }
      if (quiet >= 2) return {};
      await page.waitForTimeout(100);
    }
    return { failed: 'Never finished saving', detail: 'The app still said it was busy after 9 seconds.' };
  };

  /** Screen position of a map cell, or null when something covers it or it is off screen. */
  h.cell = async (canvas, x, y, width, height) => {
    const box = await canvas.boundingBox();
    if (!box) return null;
    const at = { x: box.x + (x + 0.5) * box.width / width, y: box.y + (y + 0.5) * box.height / height };
    const clear = await canvas.evaluate((node, point) => {
      const hit = document.elementFromPoint(point.x, point.y);
      return hit === node || !!hit?.closest('.session-map-surface')?.contains(node);
    }, at);
    return clear ? at : null;
  };
  h.drag = async (from, to) => {
    if (touch && from.x === to.x && from.y === to.y) { await page.touchscreen.tap(from.x, from.y); return; }
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 6 });
    await page.mouse.up();
  };
  h.importProject = async (project, name = 'playtest.json') => {
    await page.goto(`${origin}?view=library`);
    await page.getByLabel('Import project', { exact: true }).setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(typeof project === 'string' ? project : JSON.stringify(project)) });
    await h.press('Import as new project');
    await page.waitForURL(/project=/);
    const result = await h.settle();
    if (result.failed) throw new Error(`Import did not save: ${result.failed} ${result.detail}`);
  };
  h.packets = async () => page.evaluate(() => window.__packets);
  h.close = () => context.close();
  return h;
}
