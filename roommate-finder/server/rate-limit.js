/*
 * rate-limit.js — slows down password guessing
 *
 * Counts failed logins per email address. After MAX_FAILURES wrong
 * passwords in WINDOW_MS, that email is locked for the rest of the window.
 * Counting by email (not by IP address) matters for live demos: a whole
 * room on the same Wi-Fi shares one IP, and shouldn't lock each other out.
 *
 * Kept in memory, so it resets when the server restarts. That's fine for
 * one server; several servers behind a load balancer would need a shared
 * store (e.g. Redis).
 */

export const MAX_FAILURES = 10;
export const WINDOW_MS = 15 * 60 * 1000;

export function createLoginLimiter({ maxFailures = MAX_FAILURES, windowMs = WINDOW_MS } = {}) {
  const failures = new Map(); // email -> { count, resetAt }

  function entry(email) {
    const current = failures.get(email);
    if (current && current.resetAt > Date.now()) return current;
    failures.delete(email);
    return null;
  }

  return {
    // Minutes until this email can try again, or 0 if it's not locked.
    lockedMinutes(email) {
      const current = entry(email);
      if (!current || current.count < maxFailures) return 0;
      return Math.ceil((current.resetAt - Date.now()) / 60000);
    },

    recordFailure(email) {
      const current = entry(email) ?? { count: 0, resetAt: Date.now() + windowMs };
      current.count++;
      failures.set(email, current);

      // Drop expired entries now and then so the map can't grow forever.
      if (failures.size > 10000) {
        for (const key of failures.keys()) entry(key);
      }
    },

    recordSuccess(email) {
      failures.delete(email);
    }
  };
}
