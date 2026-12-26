import assert from "node:assert/strict";
import test from "node:test";
import { barRects, delta, excludedPhones, filterQuery, formatDelta, formatPoints, formatRate, linePoints, parseFilters, parseSort, pointDelta, rate, sortRows } from "./analytics-math";

const ids = ["night", "minimal"];
// 2026-12-25 00:30 in Tashkent is still the 24th in UTC.
const now = new Date("2026-12-24T19:30:00Z");
const iso = (p: { from: Date; to: Date }) => [p.from.toISOString(), p.to.toISOString()];

test("periods are Tashkent days, half-open, compared with the same span before", () => {
  const today = parseFilters({ range: "today" }, ids, now);
  assert.equal(today.fromDay, "2026-12-25");
  assert.deepEqual(iso(today.current), ["2026-12-24T19:00:00.000Z", "2026-12-24T19:30:00.000Z"]);
  assert.deepEqual(iso(today.previous), ["2026-12-23T19:00:00.000Z", "2026-12-23T19:30:00.000Z"]);

  const week = parseFilters({ range: "7d" }, ids, now);
  assert.deepEqual([week.fromDay, week.toDay, week.days], ["2026-12-19", "2026-12-25", 7]);
  assert.deepEqual(iso(week.previous), ["2026-12-11T19:00:00.000Z", "2026-12-17T19:30:00.000Z"]);
  assert.equal(parseFilters({}, ids, now).days, 30);
  assert.equal(parseFilters({ range: "90d" }, ids, now).days, 90);

  const past = parseFilters({ range: "custom", from: "2026-12-10", to: "2026-12-01" }, ids, now);
  assert.deepEqual([past.fromDay, past.toDay, past.days], ["2026-12-01", "2026-12-10", 10]);
  assert.deepEqual(iso(past.current), ["2026-11-30T19:00:00.000Z", "2026-12-10T19:00:00.000Z"]);
  assert.deepEqual(iso(past.previous), ["2026-11-20T19:00:00.000Z", "2026-11-30T19:00:00.000Z"]);
});

test("custom periods are clamped and bad input falls back to 30 days", () => {
  assert.equal(parseFilters({ range: "custom", from: "2020-01-01", to: "2030-01-01" }, ids, now).days, 366);
  for (const bad of [{ from: "2026-02-30", to: "2026-03-01" }, { from: "x", to: "" }, { from: "2027-01-01", to: "2027-02-01" }]) {
    assert.equal(parseFilters({ range: "custom", ...bad }, ids, now).range, "30d");
  }
});

test("filters accept only known values and round-trip into a query string", () => {
  const filters = parseFilters({ range: "7d", template: "night", locale: "uz", provider: "payme" }, ids, now);
  assert.equal(filterQuery(filters), "range=7d&template=night&locale=uz&provider=payme");
  const bad = parseFilters({ template: "' OR 1=1", locale: "de", provider: "cash", range: "1y" }, ids, now);
  assert.deepEqual([bad.template, bad.locale, bad.provider, bad.range], [null, null, null, "30d"]);
});

test("rates and deltas never divide by zero", () => {
  assert.equal(rate(1, 0), null);
  assert.equal(rate(1, 4), 0.25);
  assert.equal(delta(5, 0), null);
  assert.equal(delta(15, 10), 0.5);
  assert.equal(pointDelta(0.5, null), null);
  assert.equal(pointDelta(0.5, 0.25), 25);
  assert.equal(formatRate(null), "—");
  assert.equal(formatRate(0.125), "12,5%");
  assert.equal(formatDelta(null), "н/д");
  assert.equal(formatDelta(0.5), "+50%");
  assert.equal(formatPoints(-2.5), "-2,5 п.п.");
  assert.equal(formatPoints(0.01), "0 п.п.");
});

test("sorting is limited to the column allowlist", () => {
  assert.deepEqual(parseSort({ sort: "revenueMinor", dir: "asc" }), { sort: "revenueMinor", dir: "asc" });
  assert.deepEqual(parseSort({ sort: "paid; DROP TABLE orders", dir: "up" }), { sort: "paid", dir: "desc" });
  assert.deepEqual(parseSort({ sort: "__proto__" }), { sort: "paid", dir: "desc" });
  const rows = [{ template: "b", paid: 1 }, { template: "a", paid: 1 }, { template: "c", paid: 3 }];
  assert.deepEqual(sortRows(rows, "paid", "desc").map((r) => r.template), ["c", "a", "b"]);
  assert.deepEqual(sortRows(rows, "template", "asc").map((r) => r.template), ["a", "b", "c"]);
});

test("excluded phones are normalised to digits", () => {
  assert.deepEqual(excludedPhones("+998 90 123-45-67, 931112233 ,,abc,123"), ["998901234567", "998931112233"]);
  assert.deepEqual(excludedPhones(undefined), []);
});

test("charts scale with no, one, zero and several points", () => {
  assert.deepEqual(barRects([], 100, 50), []);
  assert.deepEqual(linePoints([], 100, 50), []);
  assert.deepEqual(linePoints([3], 100, 50), [{ x: 50, y: 0 }]);
  assert.deepEqual(linePoints([0, 0], 100, 50), [{ x: 0, y: 50 }, { x: 100, y: 50 }]);
  assert.deepEqual(barRects([0], 100, 50), [{ x: 10, y: 50, width: 80, height: 0 }]);
  assert.deepEqual(barRects([1, 2], 100, 50).map((r) => r.height), [25, 50]);
});
