// Per-phone serialization, global concurrency capping, sliding-window rate limiting, and text/history caps.
import type { Turn } from "./db.js";
import type { Inbound } from "./meta.js";

export const MAX_MESSAGE_CHARS = 1_000;
export const MAX_HISTORY_CHARS = 4_000;
// Roomy enough that a few slow AI answers never hold up customers using the menu; queries queue in the pg pool
export const MAX_CONCURRENT_INBOUND = 20;
export const MAX_PENDING_PER_PHONE = 20;

export function truncateText(text: string, maxChars = MAX_MESSAGE_CHARS): string {
  if (text.length <= maxChars) return text;
  // Drop a half-cut emoji at the end: Postgres rejects it in jsonb and the chat would not save
  return text.slice(0, maxChars).replace(/[\uD800-\uDBFF]$/, "");
}

/**
 * Keeps the most recent history turns whose combined character length fits within maxTotalChars,
 * truncating each individual turn to maxTurnChars.
 */
export function trimHistory(
  history: Turn[],
  maxTotalChars = MAX_HISTORY_CHARS,
  maxTurnChars = MAX_MESSAGE_CHARS,
): Turn[] {
  const kept: Turn[] = [];
  let total = 0;
  for (let i = history.length - 1; i >= 0; i--) {
    const turn = history[i];
    const content = truncateText(turn.content, maxTurnChars);
    if (total + content.length > maxTotalChars) break;
    kept.push({ role: turn.role, content });
    total += content.length;
  }
  kept.reverse();
  return kept;
}

export type WindowRule = { windowMs: number; max: number };

const DEFAULT_SWEEP_INTERVAL_MS = 5 * 60_000;
const DEFAULT_SWEEP_SIZE_THRESHOLD = 1_000;

/**
 * In-memory multi-window sliding rate limiter keyed by phone number.
 * Prunes expired timestamps per lookup and periodically sweeps idle keys to avoid memory leaks.
 */
export class SlidingWindowLimiter {
  private readonly entries = new Map<string, number[]>();
  private readonly maxWindowMs: number;
  private lastSweepAt = 0;

  constructor(
    private readonly rules: readonly WindowRule[],
    private readonly sweepIntervalMs = DEFAULT_SWEEP_INTERVAL_MS,
    private readonly sweepSizeThreshold = DEFAULT_SWEEP_SIZE_THRESHOLD,
  ) {
    this.maxWindowMs = rules.reduce((acc, r) => Math.max(acc, r.windowMs), 0);
  }

  allow(key: string, now = Date.now()): boolean {
    if (
      this.entries.size >= this.sweepSizeThreshold ||
      (this.lastSweepAt > 0 && now - this.lastSweepAt >= this.sweepIntervalMs)
    ) {
      this.sweep(now);
    } else if (this.lastSweepAt === 0) {
      this.lastSweepAt = now;
    }

    const cutoff = now - this.maxWindowMs;
    const prev = this.entries.get(key);
    const recent = prev ? prev.filter((ts) => ts > cutoff) : [];

    for (const rule of this.rules) {
      const ruleCutoff = now - rule.windowMs;
      let count = 0;
      for (let i = recent.length - 1; i >= 0; i--) {
        if (recent[i] > ruleCutoff) count++;
        else break;
      }
      if (count >= rule.max) {
        if (recent.length > 0) this.entries.set(key, recent);
        else this.entries.delete(key);
        return false;
      }
    }

    recent.push(now);
    this.entries.set(key, recent);
    return true;
  }

  sweep(now = Date.now()): void {
    const cutoff = now - this.maxWindowMs;
    for (const [key, timestamps] of this.entries) {
      if (timestamps.length === 0 || timestamps[timestamps.length - 1] <= cutoff) {
        this.entries.delete(key);
      }
    }
    this.lastSweepAt = now;
  }

  reset(): void {
    this.entries.clear();
    this.lastSweepAt = 0;
  }

  get size(): number {
    return this.entries.size;
  }
}

/**
 * Serializes inbound message handling per phone number while capping global concurrency
 * and bounding per-phone queue depth.
 * Idle phone entries are immediately evicted once their queue drains.
 */
export class InboundDispatcher {
  private readonly queues = new Map<string, Inbound[]>();
  private readonly activePhones = new Set<string>();
  private readonly waitingPhones: string[] = [];
  private activeGlobal = 0;

  constructor(
    private readonly handler: (m: Inbound) => Promise<void>,
    private readonly maxGlobal = MAX_CONCURRENT_INBOUND,
    private readonly maxPerPhone = MAX_PENDING_PER_PHONE,
  ) {}

  enqueue(m: Inbound): boolean {
    const phone = m.from;
    let queue = this.queues.get(phone);
    if (!queue) {
      queue = [];
      this.queues.set(phone, queue);
    }
    if (queue.length >= this.maxPerPhone) {
      console.warn("dropping message: per-phone queue full", m.id);
      return false;
    }
    queue.push(m);
    if (!this.activePhones.has(phone)) {
      this.activePhones.add(phone);
      this.waitingPhones.push(phone);
      this.drain();
    }
    return true;
  }

  private drain(): void {
    while (this.activeGlobal < this.maxGlobal && this.waitingPhones.length > 0) {
      const phone = this.waitingPhones.shift()!;
      const queue = this.queues.get(phone);
      const next = queue?.shift();
      if (!next) {
        this.queues.delete(phone);
        this.activePhones.delete(phone);
        continue;
      }

      this.activeGlobal++;
      let task: Promise<void>;
      try {
        task = this.handler(next);
      } catch (e) {
        task = Promise.reject(e);
      }
      task
        .catch((e) => console.error("handle failed", next.id, (e as Error).message))
        .finally(() => {
          this.activeGlobal--;
          const remaining = this.queues.get(phone);
          if (remaining && remaining.length > 0) {
            this.waitingPhones.push(phone);
          } else {
            this.queues.delete(phone);
            this.activePhones.delete(phone);
          }
          this.drain();
        });
    }
  }

  get activeCount(): number {
    return this.activeGlobal;
  }

  get trackedPhones(): number {
    return this.queues.size;
  }
}
