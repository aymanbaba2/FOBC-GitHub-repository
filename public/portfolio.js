// The semantic fallback rows are the single holdings source for both layouts.
const HOLDINGS = Array.from(document.querySelectorAll('#book-body [data-holding-id]'), row => ({
  ticker: row.querySelector('.ticker').textContent,
  name: row.querySelector('.asset-name').textContent,
  qty: Number(row.dataset.quantity),
  id: row.dataset.holdingId,
}));

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

const units = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 4,
});

const body = document.querySelector("#book-body");
const totalEl = document.querySelector("#book-total");
const mobileBook = document.querySelector('#mobile-book-list');
const mobileStatus = document.querySelector('#mobile-book-status');
const mobileViewport = matchMedia('(max-width: 767px)');
let requested = false;

function renderMobile(ranked, total, priced) {
  if (!mobileBook) return;
  mobileBook.innerHTML = ranked.map(({ asset, price, value }) => `<li>
    <div class="mobile-asset-heading"><span><strong>${asset.ticker}</strong><span>${asset.name}</span></span><strong>${value == null ? '—' : money.format(value)}</strong></div>
    <dl><div><dt>Units</dt><dd>${units.format(asset.qty)}</dd></div><div><dt>Price</dt><dd>${price == null ? '—' : money.format(price)}</dd></div></dl>
  </li>`).join('');
  document.querySelector('#mobile-book-total').textContent = priced ? money.format(total) : '—';
  document.querySelector('#book-content').classList.add('has-mobile-rows');
}

function rowHtml(asset, price) {
  const value = price == null ? null : asset.qty * price;
  const priceCell = price == null ? "—" : money.format(price);
  const valueCell = value == null ? "—" : money.format(value);
  return `<tr>
    <th scope="row"><span class="ticker">${asset.ticker}</span> <span class="asset-name">${asset.name}</span></th>
    <td class="num">${units.format(asset.qty)}</td>
    <td class="num">${priceCell}</td>
    <td class="num">${valueCell}</td>
  </tr>`;
}

function render(prices) {
  if (!body) return;
  const ranked = HOLDINGS.map((asset) => {
    const price = prices[asset.id]?.usd;
    const value = typeof price === "number" ? asset.qty * price : null;
    return { asset, price: typeof price === "number" ? price : null, value };
  }).sort((a, b) => (b.value ?? -1) - (a.value ?? -1));

  let total = 0;
  let priced = 0;
  body.innerHTML = ranked
    .map((row) => {
      if (row.value != null) {
        total += row.value;
        priced += 1;
      }
      return rowHtml(row.asset, row.price);
    })
    .join("");
  if (totalEl) {
    totalEl.textContent = priced ? money.format(total) : "—";
  }
  renderMobile(ranked, total, priced);
}

async function loadBook() {
  if (requested) return;
  requested = true;
  if (mobileStatus) mobileStatus.textContent = 'Loading live prices…';
  const ids = HOLDINGS.map((h) => h.id).join(",");
  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error("price fetch failed");
    const prices = await response.json();
    render(prices);
    if (mobileStatus) mobileStatus.textContent = 'Indicative USD prices. Unavailable prices are shown as dashes.';
  } catch (err) {
    render({});
    if (mobileStatus) mobileStatus.textContent = 'Live prices could not be loaded. Units are shown; refresh to try again.';
    if (body) {
      const note = document.createElement("tr");
      note.innerHTML =
        '<td colspan="4">Live prices could not be loaded. Units are shown; refresh to try CoinGecko again.</td>';
      body.append(note);
    }
  }
}

if (body) {
  renderMobile(HOLDINGS.map(asset => ({ asset, price: null, value: null })), 0, 0);
  body.innerHTML = '<tr><td colspan="4">Loading live prices…</td></tr>';
  let observer;
  function scheduleBook() {
    observer?.disconnect();
    if (requested) return;
    if (mobileViewport.matches) {
      if (!document.querySelector('#book-content')?.hidden) loadBook();
    } else if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) { observer.disconnect();loadBook(); }
      }, { rootMargin: '300px' });
      observer.observe(document.querySelector('#holdings') || body);
    } else loadBook();
  }
  document.querySelector('#book-content')?.addEventListener('fobc:disclosure', scheduleBook);
  mobileViewport.addEventListener('change', scheduleBook);
  scheduleBook();
}
