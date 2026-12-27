/**
 * Best-effort per-key rate limiting backed by Workers KV.
 *
 * Fixed-window counters under `rl:<bucket>:<key>`. KV has no atomic compare-and-set,
 * so concurrent requests can each read the pre-increment count; the limit is therefore
 * approximate, not strict. This is intentional: rate limiting here exists to blunt
 * enumeration and brute force, not to enforce hard quotas. Failures fail open — if KV
 * is unreadable the app is likely down anyway.
 */

import { RATE_LIMIT_KEY_PREFIX } from "./env.ts";

interface RateLimitEntry {
  count: number;
  /** Epoch seconds at which the current window ends. */
  reset: number;
}

/**
 * Check (and consume) one unit of allowance for `key` in `bucket`.
 * Returns true when the request may proceed, false when the limit is exhausted.
 */
export async function checkRateLimit(
  kv: KVNamespace,
  bucket: string,
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<boolean> {
  const kvKey = `${RATE_LIMIT_KEY_PREFIX}${bucket}:${key}`;
  const now = Math.floor(Date.now() / 1000);

  let entry: RateLimitEntry | null = null;
  try {
    const raw = await kv.get(kvKey);
    if (raw !== null) entry = JSON.parse(raw) as RateLimitEntry;
  } catch {
    entry = null;
  }

  const withinWindow = entry !== null && entry.reset > now;
  const count = withinWindow && entry !== null ? entry.count + 1 : 1;
  if (withinWindow && entry !== null && entry.count >= limit) return false;

  const reset = withinWindow && entry !== null ? entry.reset : now + windowSeconds;
  try {
    await kv.put(kvKey, JSON.stringify({ count, reset } satisfies RateLimitEntry), {
      expirationTtl: Math.max(60, reset - now + 1),
    });
  } catch {
    // Fail open; see module docstring.
  }
  return true;
}
