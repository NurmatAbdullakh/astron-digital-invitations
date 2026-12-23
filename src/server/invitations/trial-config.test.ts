import assert from "node:assert/strict";
import test from "node:test";
import { getTrialConfig } from "./trial-config";

test("the trial is off unless TRIAL_DAYS is a sensible number", () => {
  assert.equal(getTrialConfig({}), null);
  for (const value of ["0", "-1", "15", "2.5", "abc", " "]) assert.equal(getTrialConfig({ TRIAL_DAYS: value }), null, value);
  assert.deepEqual(getTrialConfig({ TRIAL_DAYS: "3" }), { days: 3, guestLimit: 20 });
  assert.deepEqual(getTrialConfig({ TRIAL_DAYS: "3", TRIAL_GUEST_LIMIT: "50" }), { days: 3, guestLimit: 50 });
  assert.deepEqual(getTrialConfig({ TRIAL_DAYS: "3", TRIAL_GUEST_LIMIT: "0" }), { days: 3, guestLimit: 20 });
});
