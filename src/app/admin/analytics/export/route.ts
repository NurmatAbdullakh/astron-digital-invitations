import { handleExport } from "@/server/admin/analytics-csv";
import { loadAnalytics } from "@/server/admin/analytics-service";
import { csvRows } from "@/server/admin/analytics-views";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET(request: Request) {
  return handleExport(request, async (view, filters, sort, dir) => {
    const rows = await loadAnalytics(filters, (db, scope) => csvRows(db, scope, filters, view, sort, dir));
    if (!rows) throw new Error("unavailable");
    return rows;
  });
}
