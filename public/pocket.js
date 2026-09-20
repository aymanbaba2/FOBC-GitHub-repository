/* Mobile pocket guide: shared content, reversible enhancements, no route forks. */
(() => {
  const mobile = matchMedia('(max-width: 767px)');
  const bar = document.querySelector('.mobile-nav');
  function updateNavigation() {
    let page = document.body.dataset.page;
    if (page === 'events' && location.hash === '#materials') page = 'materials';
    if (page === 'thank-you') page = 'join';
    bar?.querySelectorAll('a').forEach(link => {
      if (link.dataset.destination === page) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }
  ['hashchange', 'popstate', 'fobc:viewchange'].forEach(type => addEventListener(type, updateNavigation));
  updateNavigation();
  const eventDate = document.querySelector('.next-event-date time');
  if (eventDate && /^\d{4}-\d{2}-\d{2}$/.test(eventDate.dateTime)) {
    const date = new Date(eventDate.dateTime + 'T12:00:00');
    const stamp = document.createElement('span');
    stamp.className = 'mobile-only pocket-date';stamp.setAttribute('aria-hidden', 'true');
    const month = document.createElement('span');
    month.textContent = date.toLocaleDateString('en-US', { month: 'short' });
    const day = document.createElement('strong');day.textContent = String(date.getDate());
    stamp.append(month, day);document.querySelector('.next-event-inner')?.prepend(stamp);
  }
  function editing() {
    const active = document.activeElement;
    document.body.classList.toggle('pocket-editing', mobile.matches && !!active?.matches('input, select, textarea, [contenteditable="true"]'));
  }
  document.addEventListener('focusin', editing);
  document.addEventListener('focusout', () => requestAnimationFrame(editing));
  mobile.addEventListener('change', editing);

  // Buttons are an enhancement: unenhanced content stays expanded and usable.
  const disclosures = [];
  function disclosure(content, label, openLabel, name) {
    if (!content) return;
    const button = document.createElement('button');
    button.type = 'button';button.className = 'mobile-disclosure';button.hidden = true;
    if (!content.id) content.id = 'pocket-disclosure-' + disclosures.length;
    button.setAttribute('aria-controls', content.id);
    const text = document.createElement('span');button.append(text);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');svg.setAttribute('aria-hidden', 'true');svg.setAttribute('focusable', 'false');
    const path = document.createElementNS(svg.namespaceURI, 'path');path.setAttribute('d', 'm6 9 6 6 6-6');svg.append(path);button.append(svg);
    content.before(button);
    let expanded = false;
    const sync = () => {
      button.hidden = !mobile.matches;content.hidden = mobile.matches && !expanded;
      button.setAttribute('aria-expanded', String(!content.hidden));text.textContent = expanded ? openLabel : label;
      if (name) button.setAttribute('aria-label', (expanded ? openLabel : label) + ': ' + name);
    };
    button.addEventListener('click', () => {
      expanded = !expanded;sync();
      content.dispatchEvent(new CustomEvent('fobc:disclosure', { bubbles: true, detail: { expanded } }));
    });
    disclosures.push(sync);sync();
  }
  disclosure(document.querySelector('#book-content'), 'View holdings', 'Close holdings');
  document.querySelectorAll('.officer').forEach(officer => disclosure(officer.querySelector('.bio'), 'Read biography', 'Close biography', officer.querySelector('h2')?.textContent));
  document.querySelectorAll('.material-preview').forEach(preview => disclosure(preview, 'Preview slides', 'Close preview', preview.closest('.material-entry')?.querySelector('h3')?.textContent));
  mobile.addEventListener('change', () => disclosures.forEach(sync => sync()));
})();
