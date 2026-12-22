// One visit: a persona, a seed, and a list of steps. The steps are written down
// as plain data, so a visit can be repeated exactly.
import { join } from 'node:path';
import { makeRng } from './rng.mjs';
import { makeProject } from './fixture.mjs';
import { openVisit } from './harness.mjs';
import { finding, levelOf, phoneRules, savedMapRules, screenRules } from './checks.mjs';
import { backupRoundTrip, undoRedo } from './actions-edit.mjs';
import { beforeRunStep, runRules, startSession } from './actions-run.mjs';
import { firstDifference, comparable } from './checks.mjs';

// eslint-disable-next-line no-control-regex -- Playwright colors its messages for terminals.
const plain = error => String(error?.message ?? error).replace(/\x1b\[\d+m/g, '').split('\n').slice(0, 14).join('\n');

export async function runVisit({ browser, origin, persona, seed, steps = persona.steps, replay, outDir, until = () => false, onStep = () => {} }) {
  const started = Date.now();
  const rng = makeRng(seed);
  const h = await openVisit(browser, origin, persona);
  h.trail = []; h.checkpoints = 0;
  const trace = [];
  const findings = [];
  const known = new Set();
  const report = async (found, step) => {
    for (const item of found) {
      // A bad map stays bad: report the moment it went wrong, not every step after.
      const key = `${item.check}|${item.title}`;
      if (known.has(key)) continue;
      known.add(key);
      const name = outDir ? `${persona.id}-${seed}-${findings.length + 1}` : '';
      const shot = name ? `${name}.png` : '';
      if (shot) await h.page.screenshot({ path: join(outDir, shot) }).catch(() => {});
      let playerShot = '';
      if (shot && h.player && !h.player.isClosed()) { playerShot = `${name}-player.png`; await h.player.screenshot({ path: join(outDir, playerShot) }).catch(() => { playerShot = ''; }); }
      findings.push({ ...item, persona: persona.id, personaTitle: persona.title, seed, step, shot, playerShot, trace: structuredClone(trace) });
    }
  };
  try {
    if (persona.imports) await h.importProject(makeProject(rng));
    else { await h.page.goto(origin); await h.page.getByRole('heading').first().waitFor(); }
    if (persona.session) await startSession(h);
    h.crashes.length = h.consoleErrors.length = h.dialogs.length = 0;
    let before = await h.state();
    const total = replay?.length ?? steps;
    let misses = 0;
    for (let number = 1; number <= total && misses < 15; number++) {
      const level = persona.session ? await beforeRunStep(h, before) : levelOf(before);
      let action, params, checkUndo;
      if (replay) {
        ({ params, checkUndo } = replay[number - 1]);
        action = persona.actions.find(item => item.id === replay[number - 1].id);
      } else {
        action = rng.weighted(persona.actions.filter(item => item.needsPage || !item.when || item.when(level, before.project, h)));
        params = await action.pick(rng, level, before.project, h);
        if (params === null) break;
        checkUndo = !!action.undoable && rng.chance(0.5);
      }
      trace.push({ id: action.id, params, checkUndo, say: action.say(params) });
      onStep(number, action.say(params));
      let outcome;
      try { outcome = await action.run(h, params, level); }
      catch (error) {
        await report([...await screenRules(h), finding('stuck', 'look', `A simulated user could not finish a step: ${action.id}`, plain(error))], number);
        misses++;
        await h.closePanels().catch(() => {});
        await h.settle();
        before = await h.state();
        continue;
      }
      if (outcome === 'skipped') { trace.pop(); if (!replay) number--; misses++; continue; }
      misses = 0;
      if (Array.isArray(outcome)) { await report(outcome, number); await h.settle(); before = await h.state(); continue; }
      const saved = await h.settle();
      const found = await screenRules(h);
      if (saved.failed) found.push(finding('save-health', 'bug', `The app could not save: ${saved.failed}`, saved.detail));
      let after = await h.state();
      if (!saved.failed) {
        if (persona.context?.isMobile) found.push(...await phoneRules(h));
        found.push(...savedMapRules(after.project));
        if (action.check) found.push(...await action.check(before, after, params, h));
        if (persona.session) {
          const map = before.record.progress.project.levels[h.level];
          if (typeof action.changesMap === 'function' ? action.changesMap(map) : action.changesMap) h.trail.push({ level: h.level, map });
          found.push(...await runRules(h, after));
        } else if (!action.levels && !action.needsPage && before.project && before.id === after.id) {
          const active = before.project.activeLevelIndex;
          const others = project => project.levels.filter((_, index) => index !== active).map(comparable);
          const difference = firstDifference(others(before.project), others(after.project));
          if (difference) found.push(finding('lost-work', 'bug', 'Editing one level changed another level', difference));
        }
      }
      await report(found, number);
      if (saved.failed || findings.some(until)) break;
      if (checkUndo && before.record?.storageRevision !== after.record?.storageRevision && !found.some(item => item.tier === 'bug')) {
        await report(await undoRedo(h, before, after), number);
        after = await h.state();
      }
      before = after;
    }
    if (persona.backup && !findings.some(item => item.check === 'save-health' || until(item))) await report(await backupRoundTrip(h), trace.length);
  } catch (error) {
    await report([...await screenRules(h).catch(() => []), finding('stuck', 'look', 'A visit stopped early', plain(error))], trace.length);
  } finally { await h.close().catch(() => {}); }
  return { persona: persona.id, seed, steps: trace.length, seconds: Math.round((Date.now() - started) / 1000), findings };
}
