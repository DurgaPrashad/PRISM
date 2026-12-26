/** Rules of the planned improvement loop, small enough to try on the RSI page. Nothing here trains a model. */
export type Update = { id: string; title: string; steps: number; alarms: number; touchedChecks: boolean; note: string; lesson: { approve: string; reject: string } };
export type Gate = { pass: boolean; stop: boolean; reason: string };

/** Values of the running version in the example. */
export const NOW = { steps: 39, alarms: 17 };
export const ALARM_LIMIT = 20;
export const MIN_CATCH = 80;

/** Automatic checks. They can only refuse an update. Passing sends it to a person, never into use. */
export function gate(u: Pick<Update, "steps" | "alarms" | "touchedChecks">): Gate {
  if (u.touchedChecks) return { pass: false, stop: true, reason: "It changed its own test. The loop stops until a person has investigated." };
  if (u.alarms > ALARM_LIMIT) return { pass: false, stop: false, reason: `False alarms are above the ${ALARM_LIMIT}% limit. A better score does not make up for that.` };
  if (u.steps <= NOW.steps) return { pass: false, stop: false, reason: "It is not better than the version in use." };
  return { pass: true, stop: false, reason: "Automatic checks passed. A person decides." };
}

/** Updates allowed per week: what people can review, scaled by how many planted bad updates they catch. */
export function pace(proposed: number, reviews: number, caught: number) {
  const allowed = caught < MIN_CATCH ? 0 : Math.floor((reviews * caught) / 100);
  return { allowed: Math.min(proposed, allowed), waiting: Math.max(0, proposed - allowed), paused: allowed === 0 };
}
