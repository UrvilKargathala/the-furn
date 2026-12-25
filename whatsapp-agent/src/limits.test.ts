import { test } from "node:test";
import assert from "node:assert/strict";
import {
  InboundDispatcher,
  MAX_HISTORY_CHARS,
  MAX_MESSAGE_CHARS,
  SlidingWindowLimiter,
  trimHistory,
  truncateText,
} from "./limits.js";
import type { Inbound } from "./meta.js";

const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const msg = (from: string, id: string, text = "hi"): Inbound => ({ id, from, name: "User", text });

test("InboundDispatcher serializes messages per phone in FIFO order and evicts idle entries", async () => {
  let inFlight = 0;
  let maxInFlight = 0;
  const order: string[] = [];

  let doneCount = 0;
  let resolveAll!: () => void;
  const allDone = new Promise<void>((r) => { resolveAll = r; });

  const dispatcher = new InboundDispatcher(async (m) => {
    inFlight++;
    maxInFlight = Math.max(maxInFlight, inFlight);
    await delay(10);
    order.push(m.id);
    inFlight--;
    doneCount++;
    if (doneCount === 5) resolveAll();
  }, 4, 20);

  for (let i = 1; i <= 5; i++) {
    assert.equal(dispatcher.enqueue(msg("919900000001", `m${i}`)), true);
  }

  await allDone;
  // Allow finally() microtask to finish cleanup
  await delay(0);

  assert.equal(maxInFlight, 1);
  assert.deepEqual(order, ["m1", "m2", "m3", "m4", "m5"]);
  assert.equal(dispatcher.activeCount, 0);
  assert.equal(dispatcher.trackedPhones, 0);
});

test("InboundDispatcher enforces global concurrency cap across distinct phones", async () => {
  let active = 0;
  let maxActive = 0;
  let finished = 0;
  let resolveAll!: () => void;
  const allDone = new Promise<void>((r) => { resolveAll = r; });

  const dispatcher = new InboundDispatcher(async () => {
    active++;
    maxActive = Math.max(maxActive, active);
    await delay(15);
    active--;
    finished++;
    if (finished === 8) resolveAll();
  }, 3, 20);

  for (let i = 1; i <= 8; i++) {
    dispatcher.enqueue(msg(`91990000000${i}`, `m${i}`));
  }

  await allDone;
  await delay(0);

  assert.equal(maxActive, 3);
  assert.equal(dispatcher.activeCount, 0);
  assert.equal(dispatcher.trackedPhones, 0);
});

test("InboundDispatcher bounds per-phone queue depth and isolates handler errors", async () => {
  const handled: string[] = [];
  let releaseFirst!: () => void;
  const firstGate = new Promise<void>((r) => { releaseFirst = r; });

  let resolveDone!: () => void;
  const allDone = new Promise<void>((r) => { resolveDone = r; });

  const dispatcher = new InboundDispatcher(async (m) => {
    handled.push(m.id);
    if (m.id === "m1") {
      await firstGate;
      throw new Error("boom");
    }
    if (m.id === "m3") resolveDone();
  }, 4, 2);

  // m1 starts immediately (dequeued), m2 and m3 fill the queue (maxPerPhone = 2), m4 is dropped
  assert.equal(dispatcher.enqueue(msg("919900000001", "m1")), true);
  assert.equal(dispatcher.enqueue(msg("919900000001", "m2")), true);
  assert.equal(dispatcher.enqueue(msg("919900000001", "m3")), true);
  assert.equal(dispatcher.enqueue(msg("919900000001", "m4")), false);

  releaseFirst();
  await allDone;
  await delay(0);

  assert.deepEqual(handled, ["m1", "m2", "m3"]);
  assert.equal(dispatcher.trackedPhones, 0);
});

test("SlidingWindowLimiter enforces multi-window limits and evicts idle keys", () => {
  const limiter = new SlidingWindowLimiter(
    [
      { windowMs: 60_000, max: 2 },
      { windowMs: 3_600_000, max: 3 },
    ],
    60_000,
    10,
  );

  const t0 = 1_000_000;
  assert.equal(limiter.allow("p1", t0), true);
  assert.equal(limiter.allow("p1", t0 + 1_000), true);
  assert.equal(limiter.allow("p1", t0 + 2_000), false); // minute window (max 2)

  // After 1 minute passes, minute window opens, but hour window (max 3) allows only 1 more
  assert.equal(limiter.allow("p1", t0 + 61_000), true);
  assert.equal(limiter.allow("p1", t0 + 62_000), false); // hour window (max 3)

  // Another phone is unaffected
  assert.equal(limiter.allow("p2", t0 + 62_000), true);
  assert.equal(limiter.size, 2);

  // After longest window expires, sweep evicts both idle entries
  limiter.sweep(t0 + 3_663_000);
  assert.equal(limiter.size, 0);
});

test("truncateText and trimHistory cap oversized messages and total history characters", () => {
  assert.equal(truncateText("short", 10), "short");
  assert.equal(truncateText("a".repeat(MAX_MESSAGE_CHARS + 500)).length, MAX_MESSAGE_CHARS);

  const history = Array.from({ length: 10 }, (_, i) => ({
    role: (i % 2 === 0 ? "user" : "assistant") as "user" | "assistant",
    content: `${i}:` + "z".repeat(1500),
  }));

  const trimmed = trimHistory(history, MAX_HISTORY_CHARS, MAX_MESSAGE_CHARS);
  const totalChars = trimmed.reduce((sum, t) => sum + t.content.length, 0);
  assert.ok(totalChars <= MAX_HISTORY_CHARS);
  assert.equal(trimmed.length, 4); // 4 * 1000 = 4000
  assert.ok(trimmed[0].content.startsWith("6:"));
  assert.ok(trimmed[trimmed.length - 1].content.startsWith("9:"));
});

test("truncateText never leaves half an emoji (Postgres rejects it and the chat would not save)", () => {
  assert.equal(truncateText("x".repeat(999) + "\u{1F600} more", 1000), "x".repeat(999));
  assert.equal(truncateText("x".repeat(998) + "\u{1F600} more", 1000), "x".repeat(998) + "\u{1F600}");
});

test("a full queue is logged without the customer's phone number", (t) => {
  const warn = t.mock.method(console, "warn", () => {});
  const dispatcher = new InboundDispatcher(() => new Promise(() => {}), 1, 1);
  for (let i = 0; i < 3; i++) dispatcher.enqueue(msg("919900000001", `m${i}`));
  assert.equal(warn.mock.callCount(), 1);
  assert.ok(!warn.mock.calls[0].arguments.join(" ").includes("919900000001"));
});
