import "server-only";

import { getDatabasePool } from "@/server/db/pool";
import type { Queryable } from "@/server/invitations/repository";
import { readSnapshot, type Scope } from "./analytics";
import { excludedPhones, type AnalyticsFilters } from "./analytics-math";

/** Runs a page's queries in one read-only snapshot; null when the database is unavailable. */
export async function loadAnalytics<T>(filters: AnalyticsFilters, work: (db: Queryable, scope: Scope) => Promise<T>): Promise<T | null> {
  const scope: Scope = {
    template: filters.template,
    locale: filters.locale,
    provider: filters.provider,
    excludePhones: excludedPhones(process.env.ANALYTICS_EXCLUDE_PHONES),
  };
  try {
    return await readSnapshot(getDatabasePool(), (db) => work(db, scope));
  } catch (error) {
    console.error("Analytics query failed:", (error as { code?: string }).code ?? (error as Error).name);
    return null;
  }
}
