// What happens when WhatsApp's servers can't be reached
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import { ensureSubscribed, sendText } from "./meta.js";
import { config } from "./config.js";

const realFetch = globalThis.fetch;
const realLog = console.error;
afterEach(() => { globalThis.fetch = realFetch; console.error = realLog; });

const netError = (code: string, syscall?: string, address?: string) => Object.assign(new Error(code), { code, syscall, address });
/** What Node's fetch throws when the connection fails */
const fetchFailed = (cause: Error) => new TypeError("fetch failed", { cause });
/** Fails with each error in turn, then answers normally; returns how often it was called */
function fakeFetch(...errors: Error[]) {
  const calls = { n: 0 };
  globalThis.fetch = async () => { calls.n++; const e = errors.shift(); if (e) throw e; return new Response("{}"); };
  return calls;
}
const refused = () => fetchFailed(netError("ECONNREFUSED", "connect", "192.0.2.1"));

test("a message is sent again when the connection could not be made", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const causes = [
    netError("ENOTFOUND", "getaddrinfo"),
    netError("UND_ERR_CONNECT_TIMEOUT"),
    Object.assign(new AggregateError([netError("ETIMEDOUT", "connect", "192.0.2.1"), netError("ENETUNREACH", "connect", "2001:db8::1")]), { code: "ETIMEDOUT" }),
  ];
  for (const cause of causes) {
    const calls = fakeFetch(fetchFailed(cause));
    const sending = sendText("910000000000", "hi");
    for (let i = 0; i < 10; i++) { await Promise.resolve(); await new Promise((r) => setImmediate(r)); t.mock.timers.tick(5_000); }
    await sending;
    assert.equal(calls.n, 2);
  }
});

test("after three failed tries it gives up and says exactly why", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const both = () => fetchFailed(new AggregateError([netError("ETIMEDOUT", "connect", "192.0.2.1"), netError("ENETUNREACH", "connect", "2001:db8::1")]));
  const calls = fakeFetch(both(), both(), both(), both());
  const failed = assert.rejects(sendText("910000000000", "hi"), /ETIMEDOUT 192\.0\.2\.1, ENETUNREACH 2001:db8::1/);
  for (let i = 0; i < 10; i++) { await new Promise((r) => setImmediate(r)); t.mock.timers.tick(5_000); }
  await failed;
  assert.equal(calls.n, 3);
});

test("a message that may already have arrived is never sent twice", async () => {
  for (const cause of [netError("ECONNRESET", "read"), netError("UND_ERR_SOCKET")]) {
    const calls = fakeFetch(fetchFailed(cause));
    await assert.rejects(sendText("910000000000", "hi"), new RegExp(cause.message));
    assert.equal(calls.n, 1);
  }
});

test("the startup check logs the reason too", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { wabaId, accessToken } = config.meta;
  Object.assign(config.meta, { wabaId: "1", accessToken: "test" });
  const logged: string[] = [];
  console.error = (...a: unknown[]) => { logged.push(a.join(" ")); };
  fakeFetch(refused(), refused(), refused());
  const checking = ensureSubscribed();
  for (let i = 0; i < 10; i++) { await new Promise((r) => setImmediate(r)); t.mock.timers.tick(5_000); }
  await checking;
  Object.assign(config.meta, { wabaId, accessToken });
  assert.match(logged.join("\n"), /subscription failed.*ECONNREFUSED 192\.0\.2\.1/);
});

test("a slow route gets seconds, not Node's quarter of a second, to connect", () => {
  assert.ok(net.getDefaultAutoSelectFamilyAttemptTimeout() >= 3_000);
});
