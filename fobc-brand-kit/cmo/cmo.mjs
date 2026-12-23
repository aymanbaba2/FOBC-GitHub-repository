#!/usr/bin/env node
// FOBC's morning posts. Prepares the graphics and the text; you check them and publish by hand.
//
//   node cmo.mjs                    keep running: the page at http://127.0.0.1:4180, and a new pack every morning
//   node cmo.mjs today              prepare today's posts now, then stop (--again makes them afresh, except
//                                   the ones you decided on, asked for, or changed by hand)
//   node cmo.mjs make SERIES [REF]  one post on request, e.g. make one-position GRASS, make how-it-works membership,
//                                   make from-the-club --title "Find us at the fair" --line "Table 40, 11 AM to 3 PM."
//   node cmo.mjs plan [DAYS]        what is coming, 30 days unless you say otherwise
//   node cmo.mjs install            start by itself when you log in to this Mac (uninstall undoes it)
//
//   --date 2027-01-14   pretend it is another day      --plain   don't ask Claude, use the plain wording
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { agent } from './lib/agent.mjs';
import { comingUp, seriesOf } from './lib/calendar.mjs';
import { day, today } from './lib/format.mjs';
import { exportPost, gather, prepare, wanted } from './lib/pack.mjs';
import { HOME, config as settings, store as openStore } from './lib/store.mjs';

const args = process.argv.slice(2), flag = name => { const i = args.indexOf(name); return i >= 0 ? !!args.splice(i, 1) : false; }, value = name => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : null; };
const plainOnly = flag('--plain'), again = flag('--again'), pretend = value('--date'), date = pretend ?? today(), title = value('--title'), line = value('--line');
const config = settings(); if (plainOnly) config.claude = null;
const store = openStore(config.state), [command = 'serve', ...rest] = args;
const print = text => console.log(text), say = text => print(`  ${text}…`);

function show(post) {
  print(`\n${post.seriesName}${post.ref ? ` · ${post.ref}` : ''} (${post.status === 'ready' ? 'ready to check' : 'not ready'}, wording by ${post.words?.by === 'claude' ? 'Claude' : 'the plain template'})\nWhy today: ${post.reason}`);
  for (const h of post.holds) print(`  ${h.level === 'look' ? 'Note' : 'Wait'}: ${h.why} ${h.clears}`);
  for (const c of post.checks ?? []) print(`  ${c.level === 'fix' ? 'Fix' : 'Look'} (${c.where}): ${c.message}`);
  for (const i of post.images) for (const p of i.problems) print(`  Graphic (${i.format}): ${p}`);
  if (post.words) print(`\n--- Instagram caption\n${post.words.caption}\n\n--- X\n${post.words.x}\n\n--- Alt text\n${post.words.alt}${post.words.why ? `\n\n--- Why\n${post.words.why}` : ''}${post.words.doubts?.length ? `\n\n--- Check\n${post.words.doubts.join('\n')}` : ''}${post.words.trouble ? `\n\n--- Claude\n${post.words.trouble}` : ''}`);
}
const LABEL = 'org.bcfintech.cmo', PLIST = path.join(os.homedir(), `Library/LaunchAgents/${LABEL}.plist`), LOG = path.join(os.homedir(), 'Library/Logs/fobc-posts.log'); // not on the Desktop: macOS may refuse to start a program whose log is there

const commands = {
  async serve() { const { serve } = await import('./lib/server.mjs'); await serve(config, store, pretend ? { now: () => new Date(Date.now() + (Date.parse(`${pretend}T12:00:00Z`) - Date.parse(`${today()}T12:00:00Z`))) } : {}); },
  async today() {
    if (store.pack(date) && !again) { print(`Already prepared for ${day(date).long}. Add --again to make it afresh.`); return store.pack(date).posts.forEach(show); }
    const { pack, made } = await prepare(config, store, { date, say }); store.savePack(pack);
    for (const p of made) print(`  Saved in ${exportPost(config, store, p)}`);
    if (pack.quiet) print(`\n${pack.quiet}`); pack.notes.forEach(n => print(`Note: ${n.text}`)); pack.posts.forEach(show);
  },
  async make() {
    const [series, ...ref] = rest; if (!series) throw new Error('Say which series, e.g. “node cmo.mjs make the-book”.');
    const { pack } = await prepare(config, store, { date, say, items: wanted(series, { ref: ref.join(' ') || null, title, line }) }), before = store.pack(date);
    store.savePack(before ? { ...before, posts: [...before.posts.filter(p => !pack.posts.some(n => n.id === p.id)), ...pack.posts] } : { ...pack, asked: true });
    pack.posts.forEach(p => { print(`  Saved in ${exportPost(config, store, p)}`); show(p); });
  },
  async plan() {
    const world = await gather(config, store, { date });
    world.site.problems.forEach(p => print(p));
    for (const p of comingUp(date, +rest[0] || 30, world)) print(`${day(p.date).short.padEnd(12)} ${seriesOf(p.series, world.policy).name}${p.ref ? ` · ${p.event?.title ?? p.ref}` : ''}`);
  },
  install() {
    mkdirSync(path.dirname(PLIST), { recursive: true }); mkdirSync(path.dirname(LOG), { recursive: true });
    writeFileSync(PLIST, agent({ label: LABEL, node: process.execPath, script: fileURLToPath(import.meta.url), home: os.homedir(), log: LOG }));
    const me = `gui/${process.getuid()}`; try { execFileSync('launchctl', ['bootout', `${me}/${LABEL}`], { stdio: 'ignore' }); } catch { /* it wasn't running */ }
    execFileSync('launchctl', ['bootstrap', me, PLIST]); print(`It is running, and starts by itself when you log in.\nOpen http://127.0.0.1:${config.port}\nIf macOS asks whether “node” may use files in your Desktop folder, click Allow. If the page doesn’t open, look in ${LOG}\nTo stop it for good: node ${path.relative(process.cwd(), path.join(HOME, 'cmo.mjs'))} uninstall`);
  },
  uninstall() { try { execFileSync('launchctl', ['bootout', `gui/${process.getuid()}/${LABEL}`], { stdio: 'ignore' }); } catch { /* it wasn't running */ } if (existsSync(PLIST)) rmSync(PLIST); print('Stopped, and it no longer starts by itself. Your posts and the log are still here.'); },
};
if (!commands[command]) { print(`There is no “${command}”. Try: today, make, plan, install, uninstall, or nothing at all to open the page.`); process.exitCode = 1; }
else try { await commands[command](); } catch (e) { console.error(e.message); process.exitCode = 1; }
