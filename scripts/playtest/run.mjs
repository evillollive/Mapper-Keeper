// Simulated people use the built app and report what breaks. See README.md.
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { launch } from './harness.mjs';
import { PERSONAS } from './personas.mjs';
import { writeReport } from './report.mjs';
import { ROOT, serve } from './server.mjs';
import { runVisit } from './visit.mjs';

const { values: args } = parseArgs({ options: {
  personas: { type: 'string' }, seed: { type: 'string', default: '1' }, seeds: { type: 'string', default: '3' }, steps: { type: 'string' },
  replay: { type: 'string' }, verbose: { type: 'boolean', default: false }, headed: { type: 'boolean', default: false }, engine: { type: 'string', default: 'chromium' },
  workers: { type: 'string', default: '3' }, port: { type: 'string', default: '5317' }, out: { type: 'string' },
} });
const number = (value, name) => { const result = Number(value); if (!Number.isInteger(result) || result < 1) throw new Error(`--${name} must be a whole number above 0.`); return result; };

const dist = join(ROOT, 'dist');
if (!existsSync(join(dist, 'index.html'))) throw new Error('Build the app first: npm run build');
const wanted = args.personas?.split(',');
const unknown = wanted?.filter(id => !PERSONAS.some(persona => persona.id === id)) ?? [];
if (unknown.length) throw new Error(`Unknown persona: ${unknown.join(', ')}. Choose from ${PERSONAS.map(persona => persona.id).join(', ')}.`);

const out = resolve(args.out ?? join(ROOT, 'playtest-report', new Date().toISOString().slice(0, 19).replaceAll(':', '-')));
await mkdir(out, { recursive: true });
const server = await serve(dist, number(args.port, 'port'));
const browser = await launch(args);
const started = Date.now();
const visits = [];
// Written after every visit, so stopping early still leaves a report.
const report = () => writeReport({ out, visits: [...visits].sort((a, b) => a.seed - b.seed), minutes: (Date.now() - started) / 60000 });
let writing = Promise.resolve();
try {
  const jobs = [];
  if (args.replay) {
    const saved = JSON.parse(await readFile(resolve(args.replay), 'utf8'));
    jobs.push({ persona: PERSONAS.find(persona => persona.id === saved.persona), seed: saved.seed, replay: saved.trace });
  } else {
    const first = number(args.seed, 'seed');
    for (let seed = first; seed < first + number(args.seeds, 'seeds'); seed++) {
      for (const persona of PERSONAS) if (!wanted || wanted.includes(persona.id)) jobs.push({ persona, seed, steps: args.steps ? number(args.steps, 'steps') : undefined });
    }
  }
  // Each visit has its own private storage, so several can run side by side.
  const work = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const visit = await runVisit({ browser, origin: server.origin, outDir: out, ...job, onStep: args.verbose ? (step, say) => console.log(`${((Date.now() - started) / 1000).toFixed(1)}s ${job.persona.id} ${job.seed} #${step} ${say}`) : undefined });
      visits.push(visit);
      writing = writing.then(report);
      await writing;
      const bugs = visit.findings.filter(item => item.tier === 'bug').length;
      console.log(`${job.persona.title}, visit ${job.seed}: ${visit.steps} steps, ${visit.seconds} seconds, ${bugs} bugs, ${visit.findings.length - bugs} to look at`);
    }
  };
  await Promise.all(Array.from({ length: number(args.workers, 'workers') }, work));
} finally { await browser.close(); await server.close(); }
const summary = await report();
console.log(`\n${summary.verdict}\nReport: ${join(out, 'report.html')}`);
process.exitCode = summary.newBugs ? 1 : 0;
