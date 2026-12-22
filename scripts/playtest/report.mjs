import { readFile, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { ROOT } from './server.mjs';

const escape = text => String(text).replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);
const crashLine = item => item.check === 'crash' || item.check === 'console-error' || item.check === 'alert' ? item.detail.split('\n')[0].replace(/\d+/g, '#').slice(0, 160) : '';
/** Two findings with the same signature are one problem seen twice. */
export const signature = item => [item.check, item.title.replace(/\d+/g, '#'), crashLine(item)].filter(Boolean).join(' | ');

export async function loadKnown() { return JSON.parse(await readFile(new URL('./known-findings.json', import.meta.url), 'utf8')); }

export async function writeReport({ out, visits, minutes }) {
  const known = await loadKnown();
  const groups = new Map();
  for (const item of visits.flatMap(visit => visit.findings)) {
    const key = signature(item);
    const group = groups.get(key) ?? { key, seen: [], best: item };
    group.seen.push(`${item.persona} ${item.seed}`);
    if (item.trace.length < group.best.trace.length) group.best = item;
    groups.set(key, group);
  }
  const list = [...groups.values()].map(group => ({ ...group, known: known.find(entry => entry.signature === group.key) }));
  const order = item => (item.known ? 2 : 0) + (item.best.tier === 'bug' ? 0 : 1);
  list.sort((a, b) => order(a) - order(b) || b.seen.length - a.seen.length);
  let index = 0;
  for (const item of list) {
    item.file = `trace-${++index}.json`;
    const { persona, seed, trace } = item.best;
    await writeFile(join(out, item.file), JSON.stringify({ persona, seed, finding: item.key, trace }, null, 1));
    item.command = `npm run playtest:run -- --headed --replay "${relative(ROOT, join(out, item.file))}"`;
  }
  const fresh = list.filter(item => !item.known);
  const newBugs = fresh.filter(item => item.best.tier === 'bug').length;
  const count = (size, one, many) => `${size} ${size === 1 ? one : many}`;
  const steps = visits.reduce((sum, visit) => sum + visit.steps, 0);
  const verdict = `${count(newBugs, 'new bug', 'new bugs')}, ${count(fresh.length - newBugs, 'thing', 'things')} worth a look, ${count(list.length - fresh.length, 'known issue', 'known issues')} seen again.`;
  const effort = `${count(visits.length, 'visit', 'visits')}, ${steps} steps, ${minutes.toFixed(1)} minutes.`;
  const section = (title, items) => items.length ? `<h2>${title}</h2>${items.map(card).join('')}` : '';
  const card = ({ best, seen, command, known: entry }) => `<article class="${best.tier}"><h3>${escape(best.title)}</h3>
<p>${escape(best.personaTitle)}. Seen ${count(seen.length, 'time', 'times')} (${escape([...new Set(seen)].join(', '))}).${entry ? ` ${escape(entry.note)}` : ''}</p>
<details open><summary>Steps, starting from ${best.persona === 'first-timer' ? 'an empty library' : 'the test map'}</summary><ol>${best.trace.map(step => `<li>${escape(step.say)}</li>`).join('')}</ol></details>
${best.shot ? `<a href="${best.shot}"><img src="${best.shot}" alt="Screen when it happened"></a>` : ''}${best.playerShot ? `<a href="${best.playerShot}"><img src="${best.playerShot}" alt="Player screen when it happened"></a>` : ''}
<details><summary>For the person fixing it</summary><pre>${escape(best.detail)}</pre><p>Watch it happen:</p><pre>${escape(command)}</pre></details></article>`;
  const parts = [['Bugs', fresh.filter(item => item.best.tier === 'bug')], ['Worth a look', fresh.filter(item => item.best.tier !== 'bug')], ['Already known', list.filter(item => item.known)]];
  await writeFile(join(out, 'report.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Playtest report</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:52rem;margin:2rem auto;padding:0 1rem;color:#1d1a26;background:#faf9fc}article{background:#fff;border:1px solid #d9d5e3;border-left:6px solid #c77700;border-radius:8px;padding:1rem 1.25rem;margin:1rem 0}article.bug{border-left-color:#b3261e}h3{margin:0}img{max-width:48%;border:1px solid #d9d5e3;margin:.5rem .5rem 0 0}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f1eff6;padding:.75rem;border-radius:6px}summary{cursor:pointer;font-weight:600}</style>
<h1>Playtest report</h1><p><strong>${verdict}</strong></p><p>${effort}</p>${list.length ? parts.map(([title, items]) => section(title, items)).join('') : '<p>Nothing went wrong in these visits. That is good news, not proof that there are no bugs.</p>'}</html>`);
  await writeFile(join(out, 'findings.json'), JSON.stringify(list.map(({ key, seen, best, file }) => ({ signature: key, tier: best.tier, title: best.title, detail: best.detail, seen, file, steps: best.trace.map(step => step.say) })), null, 1));
  return { verdict, newBugs, list };
}
