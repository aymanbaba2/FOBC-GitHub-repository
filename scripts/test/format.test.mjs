// The browser (public/book.js) and the build (scripts/lib/format.mjs) print figures the same way.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import * as build from "../lib/format.mjs";

const source = readFileSync(new URL("../../public/book.js", import.meta.url), "utf8").match(/const nf = [\s\S]*?\n  \};\n/)[0];
const browser = vm.runInNewContext(`(() => { ${source} return fmt; })()`, { Intl });

test("figures read the way the brand asks", () => {
  assert.equal(build.pct(0.05), "+5.0%");
  assert.equal(build.pct(-0.1957), "−19.6%");
  assert.equal(build.pct(-0.0001), "0.0%");
  assert.equal(build.eth(55.531616), "55.53");
  assert.equal(build.eth(8), "8.00");
  assert.equal(build.price(0.36), "$0.3600");
  assert.equal(build.price(1510.85), "$1,510.85");
  assert.equal(build.units(28940.01), "28,940.01");
  assert.equal(build.units(6.8842120000000016), "6.8842");
});
test("the browser and the build agree", () => {
  for (const n of [0, 0.00041, 0.2028, 0.99999, 1, 15.378, 83561.73, 0.05, -0.6458, -0.0004, 3.409, 587.5794999, 57196.549]) {
    for (const f of ["usd", "pct", "price", "units", "eth"]) assert.equal(browser[f](n), build[f](n), `${f}(${n})`);
  }
});
