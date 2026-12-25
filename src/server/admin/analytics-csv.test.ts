import assert from "node:assert/strict";
import test from "node:test";
import { handleExport, toCsv, type ExportLoader } from "./analytics-csv";

process.env.ADMIN_USERNAME = "admin";
process.env.ADMIN_PASSWORD = "correct-horse-battery";
const authorization = `Basic ${Buffer.from("admin:correct-horse-battery").toString("base64")}`;
const request = (query: string, auth?: string) => new Request(`http://localhost/admin/analytics/export?${query}`, { headers: auth ? { authorization: auth } : {} });
const load: ExportLoader = async (view) => [["Вид", "n"], [view, 1]];

test("CSV has a BOM, decimal commas, quoting and formula escaping", () => {
  const csv = toCsv([["=1+1", "+x", "-x", "@x", "\tx", 'a;"b"', -2.5, null]]);
  assert.equal(csv, `\uFEFF'=1+1;'+x;'-x;'@x;'\tx;"a;""b""";-2,5;\r\n`);
});

test("export re-checks the login before touching the database", async () => {
  let called = false;
  const spy: ExportLoader = async () => { called = true; return []; };
  assert.equal((await handleExport(request("view=templates"), spy)).status, 404);
  assert.equal((await handleExport(request("view=templates", `Basic ${Buffer.from("admin:wrong").toString("base64")}`), spy)).status, 404);
  assert.equal(called, false);
});

test("export is an uncached attachment; unknown views and database errors fail cleanly", async () => {
  const ok = await handleExport(request("view=templates&range=7d", authorization), load);
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get("cache-control"), "no-store");
  assert.match(ok.headers.get("content-disposition") ?? "", /^attachment; filename="astron-templates-[\d-]+_[\d-]+\.csv"$/);
  assert.deepEqual([...new Uint8Array(await ok.clone().arrayBuffer()).slice(0, 3)], [0xef, 0xbb, 0xbf]);
  assert.equal((await handleExport(request("view=orders", authorization), load)).status, 400);
  const down = await handleExport(request("view=funnel", authorization), async () => { throw new Error("down"); });
  assert.equal(down.status, 503);
});
