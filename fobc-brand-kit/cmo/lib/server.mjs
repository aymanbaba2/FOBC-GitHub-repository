// The page at http://127.0.0.1 and the clock that prepares each morning's posts. It answers only
// this Mac: other computers can't reach it, and other websites open in your browser can't use it.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { spawn } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import { comingUp, ownPost, seriesOf } from './calendar.mjs';
import { broken, checkWords, xLength } from './check.mjs';
import { addDays, day, minutesOf, timeOf, today } from './format.mjs';
import * as facts from './facts.mjs';
import { exportPost, gather, holds, needs, prepare, settingHolds, strategy, wanted, withdraw } from './pack.mjs';
import { studio } from './render.mjs';
import { HOME } from './store.mjs';

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const SAFE = { 'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'", 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cross-Origin-Resource-Policy': 'same-origin', 'Cache-Control': 'no-store' };
const stops = post => post.holds.some(h => h.level !== 'look') || broken(post.checks ?? []).length > 0 || post.images.some(i => i.problems.length);

export function desk(config, store, { sources = facts, talk, art = studio, now = () => new Date(), run = spawn } = {}) {
  let busy = null, trouble = null, failures = 0, world = null, worldAt = 0, pencil = Promise.resolve();
  const plan = strategy(config), date = () => today(now()), nameOf = id => seriesOf(id, plan.policy)?.name ?? id;
  const sorry = (message, status) => Object.assign(new Error(message), { status });
  const logged = id => store.log().findLast(l => l.id === id) ?? null, shelf = id => ({ posted: 'Posted', skipped: 'Not used' })[logged(id)?.status] ?? '';
  const find = id => { const d = String(id).slice(0, 10), pack = /^\d{4}-\d\d-\d\d$/.test(d) ? store.pack(d) : null, post = pack?.posts.find(p => p.id === id); if (!post) throw sorry('That post is no longer here.', 404); return { pack, post }; };
  const keep = (pack, post) => { post.status = stops(post) ? 'held' : 'ready'; store.savePack({ ...pack, posts: pack.posts.map(p => (p.id === post.id ? post : p)) }); exportPost(config, store, post, shelf(post.id)); return post; };
  const learn = w => { world = w; worldAt = Date.now(); }, look = () => ({ logo: store.settings().logo || undefined });

  // One job at a time; the page asks how it is going. What the job isn't about stays editable.
  const job = (what, work, about = {}) => {
    if (busy) throw sorry(`Still working on ${busy.what}. Try again in a moment.`, 409);
    busy = { what, step: 'Starting', since: Date.now(), ...about }; trouble = null;
    return Promise.resolve().then(() => work(step => { busy.step = step; })).catch(e => { trouble = { what, message: e.message, at: Date.now() }; }).finally(() => { busy = null; });
  };
  const free = id => { if (busy && (busy.id === id || (busy.day && String(id).startsWith(busy.day)))) throw sorry(`Wait until ${busy.what} ${busy.day ? 'are' : 'is'} finished, then try again.`, 409); };

  const morning = () => { const d = date(); return job('today’s posts', async say => {
    let out; try { out = await prepare(config, store, { date: d, say, sources, talk, art, insist: failures < 6 }); failures = 0; } catch (e) { failures += 1; throw e; }
    learn(out.world); store.savePack(out.pack); for (const p of out.made) exportPost(config, store, p);
    const n = out.made.length; if (config.notify && n) notify(n === 1 ? `${out.made[0].seriesName} is ${out.made[0].status === 'ready' ? 'ready to check' : 'prepared, but has to wait'}.` : `${n} posts are ready to look at.`);
  }, { day: d }); };

  // One post: a new one you asked for, or another version of `old` in the same place.
  const make = (series, options, { old = null, note = null } = {}) => job(old ? old.seriesName : nameOf(series), async say => {
    const items = w => { const [item] = wanted(series, options)(w); return [old ? { ...item, reason: old.reason, ...(old.item.deadline ? { deadline: old.item.deadline } : {}) } : item]; };
    const out = await prepare(config, store, { date: old?.date ?? date(), say, sources, talk, art, note, items }), [post] = out.made; learn(out.world);
    post.asked = old ? old.asked : true;
    const before = store.pack(post.date), same = p => p.id === post.id || p.id === old?.id;
    if (!before) store.savePack({ ...out.pack, asked: true });
    else {
      const at = before.posts.findIndex(same), rest = before.posts.filter(p => !same(p)); rest.splice(at < 0 ? rest.length : at, 0, post);
      store.savePack({ ...before, posts: rest }); if (old && old.id !== post.id) withdraw(config, old);
    }
    exportPost(config, store, post, shelf(post.id));
  }, { id: old?.id });
  // The other logo: today's posts are drawn again, except those already published or set aside.
  const redraw = () => { const d = date(), todo = (store.pack(d)?.posts ?? []).filter(p => p.words && !logged(p.id)); if (todo.length) void job('today’s graphics', async say => {
    await pencil; const s = await art(config.design, look());
    try { for (const { id, seriesName, data, formats } of todo) { say(`Drawing ${seriesName}`); const images = await s.draw(data, formats, store.at('packs', d, id)), { pack, post } = find(id); post.images = images; post.drawnAt = Date.now(); keep(pack, post); } } finally { await s.close(); }
  }, { day: d }); };
  const notify = text => { try { run('osascript', ['-e', 'on run argv', '-e', 'display notification (item 1 of argv) with title "FOBC posts"', '-e', 'end run', text], { stdio: 'ignore' }).on('error', () => {}); } catch { /* a missing notification is no reason to stop */ } };

  const actions = {
    prepare: () => void morning(),
    make: ({ series, ref, title, line, event }) => { if (!seriesOf(series, plan.policy)) throw new Error('Choose a kind of post.'); void make(series, { ref: ref || null, title: title?.trim(), line: line?.trim(), event }); },
    rewrite: ({ id, note }) => { const { post } = find(id); if (logged(id)) throw new Error('Undo your choice on this post first.'); void make(post.series, { ref: post.ref, event: post.ref, ...(post.item.notice ?? {}) }, { old: post, note: String(note ?? '').trim().slice(0, 600) || null }); },
    // The website or the portfolio may be right again by now.
    recheck: ({ id }) => {
      const { post } = find(id); if (post.status === 'blocked') return actions.rewrite({ id });
      void job(post.seriesName, async say => {
        say('Reading the website'); const w = await gather(config, store, { date: post.date, sources }); learn(w);
        let book = null; if (['portfolio', 'asset', 'movers'].includes(post.data.type)) { say('Reading the live portfolio'); book = await sources.readBook({ origin: config.site, repo: config.repo }); }
        const { pack, post: p } = find(id), e = (w.events ?? []).find(x => x.id === p.item.event?.id); p.holds = holds({ ...p, item: { ...p.item, event: e ?? p.item.event } }, w, { book, page: w.site.page }); keep(pack, p);
      }, { id });
    },
    async save({ id, field, value }) {
      const text = String(value ?? '').replace(/\r/g, '').slice(0, 5000); if (!['caption', 'x', 'alt', 'line'].includes(field) || !find(id).post.words) throw new Error('That can’t be edited.');
      free(id); let images = null;
      if (field === 'line') {
        const drawing = pencil.then(async () => { const { post } = find(id), s = await art(config.design, look()); try { return await s.draw({ ...post.data, line: text || null }, post.formats, store.at('packs', post.date, post.id)); } finally { await s.close(); } });
        pencil = drawing.catch(() => {}); images = await drawing;
      }
      const { pack, post } = find(id); post.words[field] = text; post.words.edited = true;
      if (images) { post.data.line = text || null; post.images = images; post.drawnAt = Date.now(); }
      post.checks = checkWords(post, post.words, plan.policy); return view(keep(pack, post));
    },
    mark({ id, status, channels, reader }) {
      const { post } = find(id); free(id); if (!['posted', 'skipped'].includes(status)) throw new Error('Say whether it was posted.');
      const went = post.formats.filter(f => (channels ?? post.formats).includes(f)); if (status === 'posted' && !went.length) throw new Error('Tick where it was posted.');
      store.forget(id); store.record({ id, date: post.date, series: post.series, ref: post.ref, status, channels: status === 'posted' ? went : [], reader: String(reader ?? '').trim().slice(0, 80) || null, ...(post.item.event && ['upcoming-event', 'tonight', 'schedule-change'].includes(post.series) ? { event: { ...post.item.event, cancelled: post.item.event.cancelled ? true : null } } : {}) });
      if (reader) store.saveSettings({ reader: String(reader).trim().slice(0, 80) }); exportPost(config, store, post, shelf(id));
    },
    unmark({ id }) { const { post } = find(id); free(id); store.forget(id); exportPost(config, store, post); },
    settings(change) {
      const clean = {}, had = store.settings().logo || 'fobc', list = v => [...new Set((Array.isArray(v) ? v : []).map(x => String(x).slice(0, 80)))];
      if ('openVotes' in change) clean.openVotes = list(change.openVotes); if ('agreed' in change) clean.agreed = list(change.agreed); if ('hold' in change) clean.hold = String(change.hold).trim().slice(0, 200);
      if ('deadlines' in change) clean.deadlines = (Array.isArray(change.deadlines) ? change.deadlines : []).filter(d => d.name?.trim() && /^\d{4}-\d\d-\d\d$/.test(d.date)).map(d => ({ name: d.name.trim().slice(0, 80), date: d.date }));
      if ('logo' in change) { if (!['fobc', 'bc'].includes(change.logo)) throw new Error('Choose one of the two logos.'); if (busy) throw sorry(`Wait until ${busy.what} ${busy.day ? 'are' : 'is'} finished, then try again.`, 409); clean.logo = change.logo; }
      const s = store.saveSettings(clean); if (clean.logo && clean.logo !== had) redraw();
      // Agreeing, or a vote that closed, can clear a hold on what is already on the page.
      for (const p of store.pack(date())?.posts ?? []) if (p.words && ['people', 'asset'].includes(p.data.type) && busy?.id !== p.id) { p.holds = [...p.holds.filter(h => !h.setting), ...settingHolds(p, s)]; keep(store.pack(date()), p); }
    },
    reveal({ id }) { const { post } = find(id); run('open', [exportPost(config, store, post, shelf(id))], { stdio: 'ignore' }).on('error', () => {}); },
  };

  const view = post => ({ ...post, counts: undefined, more: undefined, data: { type: post.data?.type, title: post.data?.title ?? post.data?.name ?? null, line: typeof post.data?.line === 'string' ? post.data.line : null }, item: { notice: post.item?.notice ?? null }, mark: logged(post.id), xCount: post.words ? xLength(post.words.x ?? '') : null });
  async function state() {
    const d = date(), pack = store.pack(d), s = store.settings();
    if (!busy && (!world || Date.now() - worldAt > 30 * 60e3 || world.date !== d)) try { learn(await gather(config, store, { date: d, sources })); } catch (e) { trouble ??= { what: 'the website', message: e.message, at: Date.now() }; }
    const w = world && { ...world, log: store.log(), settings: s };
    return {
      today: { ...day(d), time: timeOf(now()) }, morning: config.morning, output: config.output, claude: config.claude?.model ?? null, busy, trouble, settings: s,
      pack: pack && { ...pack, posts: pack.posts.map(view) },
      needs: w ? [...needs(w), ...(pack?.needs ?? []).filter(n => n.id.startsWith('what-'))] : pack?.needs ?? [],
      waiting: store.dates().filter(x => x < d && x >= addDays(d, -7)).flatMap(x => store.pack(x).posts.filter(p => p.words && !logged(p.id)).map(p => ({ id: p.id, name: p.seriesName, ref: p.ref, when: day(p.date).long, formats: p.formats }))),
      coming: w ? comingUp(addDays(d, 1), 35, w).map(c => ({ date: day(c.date).short, name: nameOf(c.series), about: c.byHand ? `made by hand: ${c.ref}` : c.event?.title ?? (c.series === 'how-it-works' ? w.explainers.find(e => e.id === c.ref)?.title : c.series === 'from-the-club' ? w.library.notices[c.ref]?.title : c.ref) ?? null })) : [],
      history: store.log().slice(-12).reverse().map(l => ({ ...l, event: undefined, name: nameOf(l.series), when: day(l.date).short })),
      options: { series: plan.policy.series.map(x => ({ id: x.id, name: x.name })), tickers: ownPost(w?.holdings), officers: (w?.officers ?? []).map(o => o.name), explainers: (w?.explainers ?? []).map(e => ({ id: e.id, name: e.title })), events: (w?.events ?? []).filter(e => e.date >= d).map(e => ({ id: e.id, name: `${e.title}, ${day(e.date).short}` })) },
    };
  }

  // Every half minute: is it past the hour, and is today still missing? A Mac that slept through
  // the morning catches up when it wakes. A failed morning tries again every five minutes.
  const tick = () => { const [h, m] = config.morning.split(':').map(Number); if (!busy && !(trouble?.what === 'today’s posts' && Date.now() - trouble.at < 5 * 60e3) && minutesOf(now()) >= h * 60 + m && (!store.pack(date()) || store.pack(date()).asked)) void morning(); };
  return { state, actions, tick, busy: () => busy, find };
}

export function listener(config, store, office) {
  const mine = [`127.0.0.1:${config.port}`, `localhost:${config.port}`], fonts = path.join(config.repo, 'public/assets/fonts'), brand = path.join(config.repo, 'public/assets/brand');
  const send = (res, code, type, body) => { res.writeHead(code, { ...SAFE, 'Content-Type': type }); res.end(body); };
  const json = (res, code, value) => send(res, code, 'application/json; charset=utf-8', JSON.stringify(value));
  const file = (res, name) => existsSync(name) && statSync(name).isFile() ? (res.writeHead(200, { ...SAFE, 'Content-Type': TYPES[path.extname(name)] ?? 'application/octet-stream' }), createReadStream(name).pipe(res)) : json(res, 404, { error: 'Not found.' });
  return async (req, res) => {
    try {
      // Only this page may talk to it, under its own address.
      if (!mine.includes(req.headers.host)) return json(res, 403, { error: 'Open it at http://127.0.0.1.' });
      const { pathname } = new URL(req.url, `http://${req.headers.host}`);
      if (req.method === 'GET') {
        if (pathname === '/') return file(res, path.join(HOME, 'page/index.html'));
        if (/^\/(page\.css|page\.js)$/.test(pathname)) return file(res, path.join(HOME, 'page', pathname.slice(1)));
        const font = pathname.match(/^\/fonts\/([\w-]+\.woff2)$/); if (font) return file(res, path.join(fonts, font[1]));
        if (pathname === '/logo.svg') return file(res, path.join(brand, 'logo.svg'));
        const image = pathname.match(/^\/image\/(\d{4}-\d\d-\d\d)\/([\w-]+)\/([\w-]+\.png)$/); if (image) return file(res, store.at('packs', image[1], image[2], image[3]));
        if (pathname === '/api/state') return json(res, 200, await office.state());
        return json(res, 404, { error: 'Not found.' });
      }
      const name = req.method === 'POST' && pathname.match(/^\/api\/(\w+)$/)?.[1];
      if (!name || !Object.hasOwn(office.actions, name)) return json(res, 404, { error: 'Not found.' });
      if (!mine.some(m => req.headers.origin === `http://${m}`) || !/^application\/json/.test(req.headers['content-type'] ?? '')) return json(res, 403, { error: 'Only the page itself can do that.' });
      let body = ''; for await (const chunk of req) { body += chunk; if (body.length > 64e3) return json(res, 413, { error: 'That is too long.' }); }
      const answer = await office.actions[name](body ? JSON.parse(body) : {});
      return json(res, 200, { ok: true, post: answer ?? null });
    } catch (e) { return json(res, e.status ?? 400, { error: e.message }); }
  };
}

export async function serve(config, store, options) {
  const office = desk(config, store, options), server = http.createServer(listener(config, store, office));
  await new Promise((done, fail) => { server.once('error', e => fail(e.code === 'EADDRINUSE' ? new Error(`Port ${config.port} is taken. If this program is already running, open http://127.0.0.1:${config.port}. Otherwise change “port” in cmo/config.json.`) : e)); server.listen(config.port, '127.0.0.1', done); });
  console.log(`FOBC posts: http://127.0.0.1:${config.port}\nA new pack every day from ${config.morning}, saved in ${config.output}\nLeave this window open, or run “node cmo.mjs install” to have macOS keep it running.`);
  office.tick(); const clock = setInterval(office.tick, 30e3);
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { clearInterval(clock); server.close(); setTimeout(() => process.exit(0), 200); });
}
