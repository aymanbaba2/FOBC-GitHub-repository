// Draws whatever the program says is true, and sends back what you do. A post is redrawn only when
// something about it changed, and never while you are typing in it.
const $ = (selector, root = document) => root.querySelector(selector);
const el = (tag, props = {}, ...children) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v != null && v !== false) k.startsWith('on') ? node.addEventListener(k.slice(2), v) : k === 'class' ? node.className = v : k in node && k !== 'list' && k !== 'for' ? node[k] = v : node.setAttribute(k, v);
  node.append(...children.flat().filter(c => c != null && c !== false)); return node;
};
// Runs `build` only when `key` differs from last time, so nothing blinks or loses the keyboard.
const seen = new Map(), changed = (name, key, build) => { const k = JSON.stringify(key); if (seen.get(name) !== k) { seen.set(name, k); build(); } };
const NAMES = { feed: 'Instagram', story: 'Story', x: 'X' }, FIELD = { caption: 'caption', x: 'x', alt: 'alt', graphic: 'line' };
let data = null, timer = 0, note = 0;

const status = (text, bad = false) => { const s = $('#status'); s.textContent = text; s.classList.toggle('is-bad', bad); clearTimeout(note); if (text && !bad && !data?.busy) note = setTimeout(() => { s.textContent = ''; }, 4000); };
async function send(action, body = {}) {
  const res = await fetch(`/api/${action}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null), reply = await res?.json().catch(() => null);
  if (!res?.ok) { status(reply?.error ?? 'The program isn’t running. Start it again, then reload this page.', true); throw new Error(reply?.error ?? 'No answer'); }
  return reply;
}
const act = (action, body, said) => async event => {
  const b = event?.currentTarget, id = b?.closest?.('.post')?.id; if (b) b.disabled = true;
  try { await send(action, typeof body === 'function' ? body() : body); if (said) status(said); await load(); } catch { /* the status line says what went wrong */ } finally { if (b) b.disabled = false; }
  if (id && (document.activeElement === document.body || !document.activeElement?.isConnected)) $('h2', document.getElementById(id) ?? undefined)?.focus(); // keep the keyboard's place
};
const copy = (text, what) => async () => { try { await navigator.clipboard.writeText(typeof text === 'function' ? text() : text); status(`${what} copied.`); } catch { status('Your browser blocked copying. Select the text and copy it yourself.', true); } };
const button = (label, onclick, cls = '') => el('button', { type: 'button', class: cls, onclick }, label);

function images(post) {
  return el('ul', { class: 'sheet', tabIndex: post.images.length ? 0 : -1, 'aria-label': `${post.seriesName}: the graphics`, hidden: !post.images.length }, post.images.map(i => {
    const many = post.images.filter(x => x.format === i.format).length, name = `${NAMES[i.format]}${many > 1 ? ` ${i.page} of ${many}` : ''}`, src = `/image/${post.date}/${post.id}/${i.file}?${post.drawnAt ?? 0}`;
    const copyImage = async () => { try { const blob = await (await fetch(src)).blob(); await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); status(`${name} graphic copied. Paste it into the post.`); } catch { status('This browser can’t copy pictures. Use the folder instead.', true); } };
    return el('li', {}, i.file && el('a', { href: src, target: '_blank', rel: 'noopener', 'aria-label': `Open the ${name} graphic full size` }, el('img', { src, width: i.w, height: i.h, alt: `${name} graphic`, loading: 'lazy' })),
      el('p', {}, el('span', {}, name), i.file && button('Copy picture', copyImage, 'quiet small')), i.problems.map(p => el('p', { class: 'bad' }, p)));
  }));
}

const problems = (post, where) => (post.checks ?? []).filter(c => c.where === where);
const problemList = list => el('ul', { class: 'problems' }, list.map(c => el('li', { class: c.level }, c.message)));
function field(post, where, label, tools = []) {
  const key = FIELD[where], id = `${post.id}-${key}`, limit = where === 'x' ? 280 : where === 'alt' ? 1000 : where === 'caption' ? 2200 : 150, wrap = el('div', { class: 'field' });
  const area = el('textarea', { id, value: post.words[key] ?? '', rows: where === 'caption' ? 9 : 4, spellcheck: true, readOnly: post.mark?.status === 'posted' });
  const count = el('span', { class: 'count' }), list = el('div', { 'aria-live': 'polite' }, problemList(problems(post, where)));
  const measure = n => { count.textContent = `${n} of ${limit}`; count.classList.toggle('over', n > limit); };
  measure(where === 'x' ? post.xCount : area.value.length);
  let wait = 0, latest = 0; area.addEventListener('input', () => {
    if (where !== 'x') measure(area.value.length); clearTimeout(wait);
    wait = setTimeout(async () => {
      const turn = ++latest; status(where === 'graphic' ? 'Drawing the graphic again…' : 'Saving…');
      try {
        const { post: saved } = await send('save', { id: post.id, field: key, value: area.value }); if (turn !== latest) return;
        if (where === 'x') measure(saved.xCount); list.replaceChildren(problemList(problems(saved, where)));
        const node = area.closest('.post'); if (node) { if (where === 'graphic') $('.sheet', node).replaceWith(images(saved)); $('.stop', node).replaceWith(stop(saved)); head(node, saved); cards.set(post.id, { node, key: keyOf(saved) }); }
        status('Saved.');
      } catch { /* said above */ }
    }, where === 'graphic' ? 1500 : 600);
  });
  wrap.append(el('div', { class: 'field-head' }, el('label', { htmlFor: id }, label), count, el('div', { class: 'tools' }, tools.map(t => t(area)))), area, list); return wrap;
}

const waits = post => [...post.holds.filter(h => h.level !== 'look').map(h => [h.why, h.clears]), ...post.images.flatMap(i => i.problems.map(p => [`${NAMES[i.format]} graphic: ${p}`, 'Shorten the line on the graphic, or write it again.']))];
const label = post => post.mark ? (post.mark.status === 'posted' ? ['posted', `Posted${post.mark.reader ? `, checked by ${post.mark.reader}` : ''}`] : ['skipped', 'Not used']) : post.status === 'ready' ? ['ready', 'Ready to check'] : [post.status, 'Wait'];
function head(node, post) { const [cls, text] = label(post), s = $('.state', node); s.className = `state ${cls}`; s.textContent = text; }
function stop(post) {
  const why = post.mark ? [] : waits(post);
  return el('div', { class: 'stop', hidden: !why.length }, el('h3', {}, 'Don’t post this yet'), el('ul', {}, why.map(([reason, clears]) => el('li', {}, reason, el('span', {}, clears)))), post.holds.some(h => h.level !== 'look') && button('Check again', act('recheck', { id: post.id })));
}

function card(post) {
  const [cls, text] = label(post), words = post.words, about = ['one-position', 'who-runs-this'].includes(post.series) ? post.ref : ['the-book', 'week-in-the-book', 'join'].includes(post.series) ? null : post.data?.title, title = `${post.seriesName}${about ? `: ${about}` : ''}`;
  const node = el('article', { class: 'post', id: post.id, 'aria-labelledby': `${post.id}-title` },
    el('header', { class: 'post-head' }, el('h2', { id: `${post.id}-title`, tabIndex: -1 }, title), el('p', { class: `state ${cls}` }, text), el('p', { class: 'why-today' }, post.reason)),
    stop(post), post.holds.filter(h => h.level === 'look').map(h => el('p', { class: 'says' }, `${h.why} ${h.clears}`)), images(post));
  if (!words) return node;
  const feed = post.formats.includes('feed'), get = f => document.getElementById(`${post.id}-${f}`).value, copyTool = what => area => button('Copy', copy(() => area.value, what), 'small');
  node.append(field(post, 'caption', feed ? 'Instagram caption' : 'For the members’ chat (a Story shows no caption)', [copyTool('Caption')]));
  if (post.formats.includes('x')) node.append(field(post, 'x', 'X post', [area => button('Open X with this text', () => open(`https://x.com/intent/post?text=${encodeURIComponent(area.value)}`, '_blank', 'noopener'), 'small'), copyTool('X post')]));
  node.append(field(post, 'alt', 'Alt text, for both', [copyTool('Alt text')]));
  if (words.line != null) node.append(field(post, 'graphic', 'Line on the graphic'));

  const say = [...(words.replaced ?? []).map(r => `Claude’s ${{ caption: 'caption', x: 'X post', alt: 'alt text', graphic: 'graphic line' }[r.where]} broke a rule, so plain wording is in its place: ${r.why.join(' ')}`), ...(words.by === 'plain' && words.trouble ? [`This is plain wording. ${words.trouble}`] : [])];
  node.append(el('div', { class: 'says' }, el('h3', {}, words.by === 'claude' ? 'From the CMO' : 'About the wording'), words.why && el('p', {}, words.why), say.map(s => el('p', {}, s)), words.doubts?.length ? [el('h3', { class: 'field' }, 'Check before posting'), el('ul', {}, words.doubts.map(d => el('li', {}, d)))] : null));
  if (post.mark) { node.append(el('div', { class: 'finish' }, el('p', {}, post.mark.status === 'posted' ? `Posted on ${post.mark.channels.map(c => NAMES[c]).join(' and ')}.` : 'You chose not to use this one.'), el('div', { class: 'buttons' }, button('Show the folder', act('reveal', { id: post.id })), button('Undo', act('unmark', { id: post.id }))))); return node; }

  const ask = el('input', { placeholder: 'Shorter, and lead with the speaker', maxLength: 600, autocomplete: 'off' });
  node.append(el('form', { class: 'again', onsubmit: e => { e.preventDefault(); act('rewrite', { id: post.id, note: ask.value })(); } }, el('label', {}, el('span', { class: 'hint' }, 'Want it written again? Say what to change.'), ask), el('button', { type: 'submit' }, 'Write it again')));
  const money = /bcfintech\.org\/portfolio/.test(words.x ?? ''), reader = el('input', { value: data.settings.reader, autocomplete: 'off', maxLength: 80 }), boxes = post.formats.map(f => el('label', { class: 'check' }, el('input', { type: 'checkbox', checked: true, value: f }), NAMES[f]));
  const forReader = () => `FOBC post to check: ${title}\n\n${feed ? `Instagram caption:\n${get('caption')}\n\n` : ''}${post.formats.includes('x') ? `X:\n${get('x')}\n\n` : ''}Alt text:\n${get('alt')}\n\nPlease check the facts, dates, links and tone, and reply OK or with changes.`;
  node.append(el('div', { class: 'finish' },
    el('label', {}, el('span', { class: 'hint' }, money ? 'Second reader (someone else on the Executive Board)' : 'Second reader (another officer)'), reader), el('div', { class: 'channels' }, boxes),
    el('div', { class: 'buttons' }, button('Mark as posted', act('mark', () => ({ id: post.id, status: 'posted', reader: reader.value, channels: boxes.map(b => $('input', b)).filter(i => i.checked).map(i => i.value) }), 'Marked as posted.'), 'main'), button('Copy for the second reader', copy(forReader, 'Message')), button('Show the folder', act('reveal', { id: post.id })), button('Don’t use it', act('mark', { id: post.id, status: 'skipped' })))));
  return node;
}

function desk() {
  const { pack, busy, trouble, today, morning } = data, posts = pack?.posts ?? [], left = posts.filter(p => !p.mark), next = data.coming[0];
  $('#date').textContent = today.long; document.title = `${left.length ? `(${left.length}) ` : ''}Morning posts · FOBC`;
  const lead = $('#lead'), nextUp = next ? ` Next: ${next.name}${next.about ? ` (${next.about})` : ''}, ${next.date}.` : '';
  const line = busy && !posts.length ? 'Preparing today’s posts. It takes about a minute.' : posts.length ? (!left.length ? 'All done for today.' : left.every(p => p.status !== 'ready') ? `${left.length === 1 ? 'One post is' : `${left.length} posts are`} prepared, but ${left.length === 1 ? 'it has' : 'they have'} to wait.` : `${left.length === 1 ? 'One post' : `${left.length} posts`} for today${left.some(p => p.status !== 'ready') ? `, and ${left.filter(p => p.status !== 'ready').length === 1 ? 'one of them has' : 'some of them have'} to wait` : ''}. Have someone else read ${left.length === 1 ? 'it' : 'them'}, then publish around noon.`) : pack ? `${pack.quiet}${nextUp}` : `Today’s posts are prepared at ${new Date(`2000-01-01T${morning}`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}.${nextUp}`;
  changed('lead', [line, !pack && !busy], () => lead.replaceChildren(line, ...(!pack && !busy ? [button('Prepare them now', act('prepare', {}), 'main')] : [])));
  changed('notes', [trouble, pack?.problems, pack?.notes, !!pack && !busy], () => $('#notes').replaceChildren(...[...(trouble ? [`${trouble.what[0].toUpperCase()}${trouble.what.slice(1)}: ${trouble.message}`] : []), ...(pack?.problems ?? []), ...(pack?.notes ?? []).map(n => n.text)].map(t => el('p', {}, t)), ...(pack && !busy && (pack.problems.length || trouble) ? [button('Try the whole morning again', act('prepare', {}), 'small'), el('p', { class: 'hint' }, 'Posts you changed, asked for or decided on stay as they are.')] : [])));
  draw(posts);
}

// Posts already on the page stay where they are unless something about them changed.
const cards = new Map(), keyOf = p => JSON.stringify([p.mark, p.status, p.words, p.holds, p.checks, p.images, p.drawnAt, p.reason]);
let later = false;
function draw(posts) {
  const root = $('#posts'), typing = document.activeElement?.tagName === 'TEXTAREA' ? document.activeElement.closest('.post') : null, working = data.busy;
  for (const [id, c] of cards) if (!posts.some(p => p.id === id)) { c.node.remove(); cards.delete(id); }
  posts.forEach((p, i) => {
    const key = keyOf(p), had = cards.get(p.id), about = working && (working.id === p.id || (working.day && p.id.startsWith(working.day)));
    if (had && had.key !== key && had.node === typing && !had.node.hasAttribute('aria-busy')) { later = true; return; }
    const node = had?.key === key ? had.node : card(p); if (had && had.node !== node) had.node.replaceWith(node);
    if (root.children[i] !== node) root.insertBefore(node, root.children[i] ?? null);
    about ? node.setAttribute('aria-busy', 'true') : node.removeAttribute('aria-busy'); for (const a of node.querySelectorAll('textarea')) a.readOnly = !!about || p.mark?.status === 'posted';
    cards.set(p.id, { node, key });
  });
}
$('#posts').addEventListener('focusout', () => { if (later) { later = false; setTimeout(() => data && draw(data.pack?.posts ?? [])); } });

const list = (id, items, draw) => changed(id, items, () => { const s = $(id); s.hidden = !items.length; $('[data-list]', s).replaceChildren(...items.map(draw)); });
const options = (select, items, keep = select.value) => { select.replaceChildren(...items.map(o => el('option', { value: o.id ?? o }, o.name ?? o))); if ([...select.options].some(o => o.value === keep)) select.value = keep; };
function side() {
  const { waiting, needs, coming, history, options: o, settings } = data, form = $('#make-form');
  list('#waiting', waiting, w => el('li', {}, `${w.name}${w.ref && /^[A-Z]+$/.test(w.ref) ? ` (${w.ref})` : ''}, ${w.when}`, el('div', { class: 'row' }, button('It was posted', act('mark', { id: w.id, status: 'posted', channels: w.formats }), 'quiet small'), button('Not used', act('mark', { id: w.id, status: 'skipped' }), 'quiet small'))));
  list('#needs', needs, n => el('li', {}, n.text));
  list('#coming', coming, c => el('li', {}, el('span', {}, c.date), el('span', {}, c.name, c.about && el('small', {}, c.about))));
  list('#history', history, h => el('li', {}, `${h.when}: ${h.name}${h.ref && h.series === 'one-position' ? ` (${h.ref})` : ''}, ${h.status === 'posted' ? h.channels.map(c => NAMES[c]).join(' and ') : 'not used'}`));
  if (document.activeElement?.closest('aside :is(form, fieldset)')) return;
  const order = ['one-position', 'the-book', 'week-in-the-book', 'how-it-works', 'who-runs-this', 'join', 'from-the-club', 'upcoming-event', 'tonight', 'what-we-covered', 'schedule-change'], place = s => (order.indexOf(s.id) + 1) || 99;
  options(form.series, [...o.series].sort((a, b) => place(a) - place(b))); options(form.ticker, o.tickers.filter(t => !settings.openVotes.includes(t))); options(form.explainer, o.explainers); options(form.officer, o.officers); options(form.event, o.events); kind();
  $('#logo-hint').textContent = 'Changing it draws today’s posts again.';
  $('#logo').replaceChildren(...[['fobc', 'The FOBC logo'], ['bc', 'The old BC artwork']].map(([value, name]) => el('label', { class: 'check' }, el('input', { type: 'radio', name: 'logo', value, checked: settings.logo === value, onchange: async () => { await act('settings', { logo: value }, 'Saved.')(); for (const r of $('#logo').querySelectorAll('input')) r.checked = r.value === data.settings.logo; } }), name)));
  $('#votes').replaceChildren(...o.tickers.map(t => tick(t, settings.openVotes, 'openVotes'))); $('#agreed').replaceChildren(...o.officers.map(n => tick(n, settings.agreed, 'agreed')));
  $('#deadline').value = settings.deadlines[0]?.date ?? ''; $('#hold').value = settings.hold;
}
const tick = (name, on, key) => el('label', { class: 'check' }, el('input', { type: 'checkbox', checked: on.includes(name), onchange: e => { const now = new Set(data.settings[key]); e.target.checked ? now.add(name) : now.delete(name); act('settings', { [key]: [...now] }, 'Saved.')(); } }), name);
const HINT = { 'upcoming-event': 'From the Events page.', tonight: 'From the Events page.', 'schedule-change': 'Change the Events page first. The new date and room are read from there.', 'what-we-covered': 'From the last meeting with materials on the Events page.' };
function kind() { const form = $('#make-form'), v = form.series.value; for (const l of form.querySelectorAll('[data-for]')) l.hidden = !l.dataset.for.split(' ').includes(v) || (l.dataset.for.includes('tonight') && !form.event.options.length); $('#make-hint').textContent = HINT[v] ?? ''; }
$('#make-form').series.addEventListener('change', kind);
$('#make-form').addEventListener('submit', e => { e.preventDefault(); const f = e.target, v = f.series.value, ref = { 'one-position': f.ticker.value, 'how-it-works': f.explainer.value, 'who-runs-this': f.officer.value }[v]; act('make', { series: v, ref, event: ['upcoming-event', 'tonight'].includes(v) ? f.event.value || undefined : undefined, title: v === 'from-the-club' ? f.title.value : undefined, line: v === 'from-the-club' ? f.line.value : undefined })(); });
$('#deadline').addEventListener('change', e => act('settings', { deadlines: e.target.value ? [{ name: 'The Investment Committee application', date: e.target.value }] : [] }, 'Saved.')());
$('#hold').addEventListener('change', e => act('settings', { hold: e.target.value }, 'Saved.')());

async function load() {
  clearTimeout(timer);
  try { const res = await fetch('/api/state'); if (!res.ok) throw new Error(); data = await res.json(); desk(); side(); if (data.busy) status(`${data.busy.step}…`); else if ($('#status').textContent.endsWith('…')) status(''); document.body.toggleAttribute('data-busy', !!data.busy); }
  catch (e) { status(e instanceof TypeError || !e.message ? 'The program isn’t running. Start it again, then reload this page.' : e.message, true); }
  timer = setTimeout(load, data?.busy ? 1500 : 60000);
}
addEventListener('focus', () => load()); load();
