const HOLDINGS = [
  { ticker: "ETH", name: "Ethereum", qty: 12.81, id: "ethereum" },
  { ticker: "GRASS", name: "Grass", qty: 5280.361096, id: "grass" },
  { ticker: "SOL", name: "Solana", qty: 72.16951, id: "solana" },
  { ticker: "TAO", name: "Bittensor", qty: 35.885688, id: "bittensor" },
  { ticker: "ENA", name: "Ethena", qty: 32584.626, id: "ethena" },
  { ticker: "HYPE", name: "Hyperliquid", qty: 691.27, id: "hyperliquid" },
  { ticker: "SN62", name: "Ridges AI", qty: 366.540658, id: "ridges-ai" },
];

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
}

async function loadBook() {
  const ids = HOLDINGS.map((h) => h.id).join(",");
  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("price fetch failed");
    const prices = await response.json();
    render(prices);
  } catch (err) {
    render({});
    if (body) {
      const note = document.createElement("tr");
      note.innerHTML =
        '<td colspan="4">Live prices could not be loaded. Units are shown; refresh to try CoinGecko again.</td>';
      body.append(note);
    }
  }
}

if (body) loadBook();
