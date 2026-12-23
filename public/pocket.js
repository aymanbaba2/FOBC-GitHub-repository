/* Phones: long details fold behind a button. Same content everywhere; without this script it is all open. */
(() => {
  const mobile = matchMedia('(max-width: 767px)');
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
  document.querySelectorAll('.officer:not(.is-open)').forEach(officer => disclosure(officer.querySelector('.bio'), 'Read biography', 'Close biography', officer.querySelector('h2')?.textContent));
  document.querySelectorAll('.material-preview').forEach(preview => disclosure(preview, 'Preview slides', 'Close preview', preview.closest('.material-entry')?.querySelector('h3')?.textContent));
  mobile.addEventListener('change', () => disclosures.forEach(sync => sync()));
})();
