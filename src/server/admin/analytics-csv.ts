import { adminName } from "@/app/admin/guard";
import { parseFilters, parseSort, type AnalyticsFilters, type SortDir, type SortKey } from "./analytics-math";
import { templateIds, views, type Cell, type View } from "./analytics-views";

// CSV for the Russian-locale Excel the owner is likely to use: UTF-8 BOM, ";" separator, decimal comma.

function csvCell(value: Cell) {
  if (value === null) return "";
  if (typeof value === "number") return String(value).replace(".", ",");
  // Text that a spreadsheet would run as a formula is prefixed with an apostrophe.
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[";\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export const toCsv = (rows: Cell[][]) => `\uFEFF${rows.map((row) => row.map(csvCell).join(";")).join("\r\n")}\r\n`;

export type ExportLoader = (view: View, filters: AnalyticsFilters, sort: SortKey, dir: SortDir) => Promise<Cell[][]>;

export async function handleExport(request: Request, load: ExportLoader) {
  const noStore = { "Cache-Control": "no-store" };
  if (!adminName(request)) return new Response("Not found", { status: 404, headers: noStore });
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const view = views.find((v) => v === (params.view ?? "overview"));
  if (!view) return new Response("Unknown view", { status: 400, headers: noStore });
  const filters = parseFilters(params, templateIds);
  const { sort, dir } = parseSort(params);
  let rows: Cell[][];
  try {
    rows = await load(view, filters, sort, dir);
  } catch {
    return new Response("Database unavailable", { status: 503, headers: noStore });
  }
  return new Response(toCsv(rows), {
    headers: {
      ...noStore,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="astron-${view}-${filters.fromDay}_${filters.toDay}.csv"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
