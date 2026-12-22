// Proves the tester works: plants known bugs one at a time and requires each to
// be caught, then checks the real app for false alarms.
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { DEFECTS } from './defects.mjs';
import { launch } from './harness.mjs';
import { PERSONAS } from './personas.mjs';
import { loadKnown, signature } from './report.mjs';
import { ROOT, buildMutant, serve } from './server.mjs';
import { runVisit } from './visit.mjs';

const { values: args } = parseArgs({ options: { only: { type: 'string' }, port: { type: 'string', default: '5340' }, workers: { type: 'string', default: '3' } } });
const only = args.only?.split(',');
const defects = DEFECTS.filter(defect => !only || only.includes(defect.id));
const work = await mkdtemp(join(tmpdir(), 'playtest-'));
const browser = await launch();
const known = new Set((await loadKnown()).map(entry => entry.signature));
const missed = [];
const alarms = [];
const matches = (defect, item) => [defect.expect].flat().includes(item.check) && !known.has(signature(item));
const each = async (list, run) => {
  const queue = [...list.entries()];
  await Promise.all(Array.from({ length: Number(args.workers) }, async () => { for (let next = queue.shift(); next; next = queue.shift()) await run(...next); }));
};
try {
  await each(defects, async (index, defect) => {
    const dist = join(work, defect.id);
    await buildMutant(defect, dist);
    const server = await serve(dist, Number(args.port) + 1 + index);
    let caught;
    let seed = 0;
    try {
      // Random visits do not always walk past a bug, so each one gets up to six.
      while (!caught && ++seed <= 6) {
        const visit = await runVisit({ browser, origin: server.origin, persona: PERSONAS.find(persona => persona.id === defect.persona), seed, until: item => matches(defect, item) });
        caught = visit.findings.find(item => matches(defect, item));
      }
    } finally { await server.close(); await rm(dist, { recursive: true, force: true }); }
    if (!caught) missed.push(defect.id);
    console.log(caught ? `Caught: ${defect.what} (visit ${seed}, step ${caught.step}: ${caught.title})` : `MISSED: ${defect.what}`);
  });
  if (!only) {
    const server = await serve(join(ROOT, 'dist'), Number(args.port));
    try {
      await each(PERSONAS, async (_, persona) => {
        const visit = await runVisit({ browser, origin: server.origin, persona, seed: 1 });
        for (const item of visit.findings) if (!known.has(signature(item))) alarms.push(`${persona.title}: ${item.title}\n  ${item.detail.split('\n')[0]}`);
      });
    } finally { await server.close(); }
  }
} finally { await browser.close(); await rm(work, { recursive: true, force: true }); }
console.log(`\nPlanted bugs caught: ${defects.length - missed.length} of ${defects.length}.`);
if (!only) console.log(alarms.length ? `Unexpected findings on the real app:\n${alarms.join('\n')}` : 'Real app: no unexpected findings.');
process.exitCode = missed.length || alarms.length ? 1 : 0;
