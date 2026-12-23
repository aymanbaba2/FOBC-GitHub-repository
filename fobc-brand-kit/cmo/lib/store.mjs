// What the program remembers, as plain JSON files in cmo/state (never in Git): the log of what
// was published, one pack per day, and the choices made on the page. Files are swapped into
// place whole, so a crash or a sleeping Mac can't leave half of one behind.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const HOME = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const home = p => (p.startsWith('~') ? path.join(os.homedir(), p.slice(1)) : path.resolve(HOME, p));
export const readJson = (file, otherwise) => { if (!existsSync(file)) return otherwise; try { return JSON.parse(readFileSync(file, 'utf8')); } catch (e) { throw new Error(`${file} is not valid JSON: ${e.message}`); } };
export const writeWhole = (file, content) => { mkdirSync(path.dirname(file), { recursive: true }); const next = `${file}.new`; writeFileSync(next, content); renameSync(next, file); };
export const writeJson = (file, value) => writeWhole(file, `${JSON.stringify(value, null, 2)}\n`);

export function config() {
  const c = readJson(path.join(HOME, 'config.json'), null), over = process.env;
  if (!c) throw new Error('cmo/config.json is missing.');
  const claude = c.claude?.command ? { ...c.claude, command: find(c.claude.command) } : null;
  return { ...c, claude, repo: home(c.repo), design: home(c.design), strategy: home(c.strategy), guides: home(c.guides), output: home(over.CMO_OUTPUT ?? c.output), state: home(over.CMO_STATE ?? 'state'), port: +(over.CMO_PORT ?? c.port) };
}
// A program started by macOS at login doesn't get your Terminal's PATH, so look where Claude Code installs itself.
export function find(command) {
  if (command.includes('/')) return home(command);
  const dirs = [...(process.env.PATH ?? '').split(':'), path.dirname(process.execPath), path.join(os.homedir(), '.local/bin'), path.join(os.homedir(), '.claude/local'), '/opt/homebrew/bin', '/usr/local/bin'];
  return dirs.filter(Boolean).map(d => path.join(d, command)).find(existsSync) ?? command;
}

export function store(state) {
  const at = (...p) => path.join(state, ...p), log = () => readJson(at('log.json'), []), settings = () => ({ logo: 'fobc', openVotes: [], agreed: [], deadlines: [], hold: '', reader: '', ...readJson(at('settings.json'), {}) });
  return {
    dir: state, at, log, settings,
    record(entry) { writeJson(at('log.json'), [...log(), { at: new Date().toISOString(), ...entry }]); },
    forget(id) { writeJson(at('log.json'), log().filter(l => l.id !== id)); },
    saveSettings(change) { writeJson(at('settings.json'), { ...settings(), ...change }); return settings(); },
    pack: date => readJson(at('packs', `${date}.json`), null),
    savePack(pack) { writeJson(at('packs', `${pack.date}.json`), pack); return pack; },
    dates: () => (existsSync(at('packs')) ? readdirSync(at('packs')).filter(f => /^\d{4}-\d\d-\d\d\.json$/.test(f)).map(f => f.slice(0, 10)).sort() : []),
  };
}
