import { randomUUID } from "node:crypto";
import { SITE_URL } from "../../content/site";

// Valid enquiries per IP. Forms rejected for a mistake (e.g. a mistyped phone number) don't count.
export const RATE_LIMIT_MAX = 5;
// All requests per IP, valid or not: stops floods without blocking someone correcting the form
export const REQUEST_LIMIT_MAX = 30;
export const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_IN_MEMORY_KEYS = 10_000;

export type RateLimitResult = {
  allowed: boolean;
  retryAfter: number;
};

export type TurnstileResult =
  | { ok: true }
  | { ok: false; status: 400 | 403; error: "bot_verification_required" | "bot_verification_failed" };

// In-memory sliding-window fallback (per-IP request timestamps in ms)
const inMemoryStore = new Map<string, number[]>();
let warnedMissingTurnstile = false;

export function resetInMemoryRateLimitStore() {
  inMemoryStore.clear();
}

// Extract client IP from trusted proxy headers (first hop on Vercel)
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  return "unknown";
}

function checkInMemoryRateLimit(ip: string, maxRequests: number, windowMs: number, now: number): RateLimitResult {
  const cutoff = now - windowMs;
  const existing = inMemoryStore.get(ip);
  const recent = existing ? existing.filter((ts) => ts > cutoff) : [];

  if (recent.length >= maxRequests) {
    inMemoryStore.set(ip, recent);
    const retryAfter = Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000));
    return { allowed: false, retryAfter };
  }

  recent.push(now);
  // Refresh insertion order for simple LRU eviction if store grows large
  inMemoryStore.delete(ip);
  inMemoryStore.set(ip, recent);

  if (inMemoryStore.size > MAX_IN_MEMORY_KEYS) {
    for (const [k, timestamps] of inMemoryStore) {
      const pruned = timestamps.filter((ts) => ts > cutoff);
      if (pruned.length === 0) inMemoryStore.delete(k);
      else inMemoryStore.set(k, pruned);
      if (inMemoryStore.size <= MAX_IN_MEMORY_KEYS) break;
    }
    while (inMemoryStore.size > MAX_IN_MEMORY_KEYS) {
      const oldestKey = inMemoryStore.keys().next().value;
      if (oldestKey === undefined) break;
      inMemoryStore.delete(oldestKey);
    }
  }

  return { allowed: true, retryAfter: 0 };
}

const UPSTASH_SLIDING_WINDOW_LUA = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local member = ARGV[4]
redis.call('ZREMRANGEBYSCORE', key, 0, now - window)
local count = redis.call('ZCARD', key)
if count >= limit then
  local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
  local retryMs = window
  if oldest and oldest[2] then
    retryMs = math.max(1000, (tonumber(oldest[2]) + window) - now)
  end
  return {0, math.ceil(retryMs / 1000)}
end
redis.call('ZADD', key, now, member)
redis.call('PEXPIRE', key, window)
return {1, 0}
`;

async function checkUpstashRateLimit(
  ip: string,
  maxRequests: number,
  windowMs: number,
  now: number,
): Promise<RateLimitResult | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  const key = `contact:rl:${ip}`;
  const member = `${now}-${randomUUID()}`;
  try {
    const res = await fetch(url, {
      method: "POST",
      signal: AbortSignal.timeout(3000),
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(["EVAL", UPSTASH_SLIDING_WINDOW_LUA, "1", key, String(now), String(windowMs), String(maxRequests), member]),
    });
    if (!res.ok) {
      console.error("Contact form: Upstash rate limit returned", res.status);
      return null;
    }
    const data = (await res.json()) as { result?: [number, number] };
    if (!Array.isArray(data.result) || data.result.length < 2) return null;
    const [allowedFlag, retryAfter] = data.result;
    return {
      allowed: Number(allowedFlag) === 1,
      retryAfter: Math.max(0, Number(retryAfter) || 0),
    };
  } catch (e) {
    console.error("Contact form: Upstash rate limit error", e instanceof Error ? e.name : "unknown");
    return null;
  }
}

export async function checkRateLimit(
  ip: string,
  options?: { maxRequests?: number; windowMs?: number; now?: number },
): Promise<RateLimitResult> {
  const maxRequests = options?.maxRequests ?? RATE_LIMIT_MAX;
  const windowMs = options?.windowMs ?? RATE_LIMIT_WINDOW_MS;
  const now = options?.now ?? Date.now();

  const distributed = await checkUpstashRateLimit(ip, maxRequests, windowMs, now);
  if (distributed !== null) return distributed;
  return checkInMemoryRateLimit(ip, maxRequests, windowMs, now);
}

function addOrigin(set: Set<string>, raw: string | undefined) {
  if (!raw) return;
  try {
    set.add(new URL(raw).origin);
  } catch {
    // Ignore malformed origin entries
  }
}

function getAllowedOrigins(req: Request): Set<string> {
  const allowed = new Set<string>();
  addOrigin(allowed, SITE_URL);
  try {
    const u = new URL(SITE_URL);
    if (u.hostname.startsWith("www.")) {
      allowed.add(`${u.protocol}//${u.hostname.slice(4)}`);
    }
  } catch {
    // Ignore
  }

  addOrigin(allowed, process.env.NEXT_PUBLIC_SITE_URL);
  if (process.env.VERCEL_URL) {
    addOrigin(allowed, `https://${process.env.VERCEL_URL}`);
  }
  if (process.env.ALLOWED_ORIGINS) {
    for (const entry of process.env.ALLOWED_ORIGINS.split(",")) {
      addOrigin(allowed, entry.trim());
    }
  }

  const host = req.headers.get("host")?.trim();
  const isLocalHost = host ? /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host) : false;
  if (process.env.NODE_ENV !== "production" || isLocalHost) {
    addOrigin(allowed, req.url);
    if (host) {
      const proto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "http";
      addOrigin(allowed, `${proto}://${host}`);
    }
  }

  return allowed;
}

// Reject cross-site POST requests when Origin does not match the configured site origin
export function isAllowedOrigin(req: Request): boolean {
  const secFetchSite = req.headers.get("sec-fetch-site")?.toLowerCase();
  if (secFetchSite === "cross-site") return false;

  const origin = req.headers.get("origin");
  if (!origin) return true;

  let parsedOrigin: string;
  try {
    parsedOrigin = new URL(origin).origin;
  } catch {
    return false;
  }

  return getAllowedOrigins(req).has(parsedOrigin);
}

// Verify Cloudflare Turnstile token when TURNSTILE_SECRET_KEY is configured
export async function verifyTurnstile(token: string, ip: string): Promise<TurnstileResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    if (process.env.NODE_ENV === "production" && !warnedMissingTurnstile) {
      warnedMissingTurnstile = true;
      console.warn("Contact form: TURNSTILE_SECRET_KEY is not set; bot verification is disabled");
    }
    return { ok: true };
  }

  if (!token) {
    return { ok: false, status: 400, error: "bot_verification_required" };
  }

  const form = new URLSearchParams({ secret, response: token });
  if (ip && ip !== "unknown") form.set("remoteip", ip);

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      signal: AbortSignal.timeout(5000),
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
    if (!res.ok) {
      console.error("Contact form: Turnstile siteverify returned", res.status);
      return { ok: false, status: 403, error: "bot_verification_failed" };
    }
    const data = (await res.json()) as { success?: boolean };
    if (data.success === true) return { ok: true };
    return { ok: false, status: 403, error: "bot_verification_failed" };
  } catch (e) {
    console.error("Contact form: Turnstile verification error", e instanceof Error ? e.name : "unknown");
    return { ok: false, status: 403, error: "bot_verification_failed" };
  }
}
