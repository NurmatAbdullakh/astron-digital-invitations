// Free trial settings. Off unless TRIAL_DAYS is set: the trial changes how the
// product is paid for, so it is a Product Owner switch, not a default.

type Env = Record<string, string | undefined>;

export type TrialConfig = { days: number; guestLimit: number } | null;

export const DEFAULT_TRIAL_GUEST_LIMIT = 20;

export function getTrialConfig(env: Env = process.env): TrialConfig {
  const days = Number(env.TRIAL_DAYS?.trim() ?? "");
  if (!Number.isInteger(days) || days < 1 || days > 14) return null;
  const limit = Number(env.TRIAL_GUEST_LIMIT?.trim() || DEFAULT_TRIAL_GUEST_LIMIT);
  const guestLimit = Number.isInteger(limit) && limit >= 1 && limit <= 1000 ? limit : DEFAULT_TRIAL_GUEST_LIMIT;
  return { days, guestLimit };
}
