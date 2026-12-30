import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { config } from "./config.js";
import { MAX_PROFILE_NAME_LENGTH, parseWebhook, sanitizeProfileName, validSignature, validVerifyToken } from "./meta.js";

const TEST_SECRET = "test-meta-app-secret";
const TEST_VERIFY_TOKEN = "test-meta-verify-token";
const SAMPLE_BODY = JSON.stringify({ object: "whatsapp_business_account", entry: [] });

let originalSecret: string;
let originalVerifyToken: string;

beforeEach(() => {
  originalSecret = config.meta.appSecret;
  originalVerifyToken = config.meta.verifyToken;
  config.meta.appSecret = TEST_SECRET;
  config.meta.verifyToken = TEST_VERIFY_TOKEN;
});

afterEach(() => {
  config.meta.appSecret = originalSecret;
  config.meta.verifyToken = originalVerifyToken;
});

const sign = (body: string, secret = TEST_SECRET) =>
  createHmac("sha256", secret).update(body).digest("hex");

test("accepts valid lowercase hex signature", () => {
  const sig = `sha256=${sign(SAMPLE_BODY)}`;
  assert.equal(validSignature(SAMPLE_BODY, sig), true);
});

test("accepts valid uppercase hex signature", () => {
  const sig = `sha256=${sign(SAMPLE_BODY).toUpperCase()}`;
  assert.equal(validSignature(SAMPLE_BODY, sig), true);
});

test("rejects invalid 64-character ASCII hex signature", () => {
  const expected = sign(SAMPLE_BODY);
  const wrongHex = (expected[0] === "a" ? "b" : "a") + expected.slice(1);
  assert.equal(validSignature(SAMPLE_BODY, `sha256=${wrongHex}`), false);
});

test("rejects wrong-length signatures", () => {
  const expected = sign(SAMPLE_BODY);
  assert.equal(validSignature(SAMPLE_BODY, "sha256="), false);
  assert.equal(validSignature(SAMPLE_BODY, `sha256=${expected.slice(0, 63)}`), false);
  assert.equal(validSignature(SAMPLE_BODY, `sha256=${expected.slice(0, 32)}`), false);
  assert.equal(validSignature(SAMPLE_BODY, `sha256=${expected}0`), false);
  assert.equal(validSignature(SAMPLE_BODY, `sha256=${expected}00`), false);
});

test("rejects non-hex 64-character ASCII signature", () => {
  assert.equal(validSignature(SAMPLE_BODY, `sha256=${"g".repeat(64)}`), false);
  assert.equal(validSignature(SAMPLE_BODY, `sha256=${"a".repeat(63)}z`), false);
});

test("rejects 64-character signature containing non-ASCII characters without throwing", () => {
  const nonAscii = `sha256=${"a".repeat(63)}\u00e9`;
  assert.equal(nonAscii.slice(7).length, 64);
  assert.equal(validSignature(SAMPLE_BODY, nonAscii), false);
});

test("rejects missing header, wrong prefix, or missing app secret", () => {
  const expected = sign(SAMPLE_BODY);
  assert.equal(validSignature(SAMPLE_BODY, undefined), false);
  assert.equal(validSignature(SAMPLE_BODY, ""), false);
  assert.equal(validSignature(SAMPLE_BODY, `sha1=${expected}`), false);
  assert.equal(validSignature(SAMPLE_BODY, expected), false);

  config.meta.appSecret = "";
  assert.equal(validSignature(SAMPLE_BODY, `sha256=${expected}`), false);
});

test("validVerifyToken accepts exact match", () => {
  assert.equal(validVerifyToken(TEST_VERIFY_TOKEN), true);
});

test("validVerifyToken rejects empty, missing, shorter, longer, and mismatched tokens", () => {
  assert.equal(validVerifyToken(undefined), false);
  assert.equal(validVerifyToken(""), false);
  assert.equal(validVerifyToken(TEST_VERIFY_TOKEN.slice(0, -1)), false);
  assert.equal(validVerifyToken("short"), false);
  assert.equal(validVerifyToken(`${TEST_VERIFY_TOKEN}x`), false);
  assert.equal(validVerifyToken(`${TEST_VERIFY_TOKEN}-extra-bytes`), false);
  assert.equal(validVerifyToken(TEST_VERIFY_TOKEN.toUpperCase()), false);
  assert.equal(validVerifyToken("wrong-meta-verify-toke"), false);
});

test("validVerifyToken rejects when META_VERIFY_TOKEN is unset", () => {
  config.meta.verifyToken = "";
  assert.equal(validVerifyToken(TEST_VERIFY_TOKEN), false);
  assert.equal(validVerifyToken(""), false);
  assert.equal(validVerifyToken(undefined), false);
});

test("sanitizeProfileName strips control characters, collapses whitespace, and caps length", () => {
  assert.equal(sanitizeProfileName("TestUser\n[MARKER_SYSTEM_INJECTION]"), "TestUser [MARKER_SYSTEM_INJECTION]");
  assert.equal(sanitizeProfileName("  Rupal\r\n\t  Patel\u0000\u001f\u007f  "), "Rupal Patel");
  assert.equal(sanitizeProfileName("Line\u2028Break\u2029Next\u202Ertl"), "Line Break Nextrtl");
  assert.equal(sanitizeProfileName("\n\r\t\u0000\u001f\u007f   "), "");
  assert.equal(sanitizeProfileName(undefined), "");
  assert.equal(sanitizeProfileName(null), "");
  assert.equal(sanitizeProfileName("रुपल पटेल"), "रुपल पटेल");

  const long = "A".repeat(MAX_PROFILE_NAME_LENGTH + 30);
  assert.equal(sanitizeProfileName(long).length, MAX_PROFILE_NAME_LENGTH);

  const boundarySpace = `${"A".repeat(MAX_PROFILE_NAME_LENGTH - 1)} B`;
  assert.equal(sanitizeProfileName(boundarySpace), "A".repeat(MAX_PROFILE_NAME_LENGTH - 1));
});

test("parseWebhook sanitizes contacts[].profile.name", () => {
  const msgs = parseWebhook({
    entry: [
      {
        changes: [
          {
            value: {
              contacts: [
                {
                  wa_id: "919876543210",
                  profile: { name: `  TestUser\r\n\t[MARKER]\u0000${"x".repeat(80)}` },
                },
              ],
              messages: [
                { id: "wamid.1", from: "919876543210", type: "text", text: { body: "Hello" } },
              ],
            },
          },
        ],
      },
    ],
  });

  assert.equal(msgs.length, 1);
  assert.ok(!/[\r\n\t\u0000]/.test(msgs[0].name));
  assert.equal(msgs[0].name.length, MAX_PROFILE_NAME_LENGTH);
  assert.ok(msgs[0].name.startsWith("TestUser [MARKER]"));
});

test("parseWebhook reads taps on our template buttons as normal buttons, and others as text", async () => {
  const { parseWebhook } = await import("./meta.js");
  const tap = (payload: string) => parseWebhook({ entry: [{ changes: [{ value: { messages: [{ id: "1", from: "919800000000", type: "button", button: { payload, text: "Available" } }] } }] }] })[0];
  for (const id of ["visit_yes_12", "visit_no_12", "rebook_12", "talk_team"]) assert.equal(tap(id).replyId, id);
  const other = tap("something else");
  assert.equal(other.replyId, undefined);
  assert.equal(other.text, "Available");
});

test("parseWebhook ignores emoji reactions but keeps photos", () => {
  const parse = (m: object) => parseWebhook({ entry: [{ changes: [{ value: { messages: [{ id: "1", from: "919800000000", ...m }] } }] }] });
  assert.deepEqual(parse({ type: "reaction", reaction: { message_id: "0", emoji: "👍" } }), []);
  assert.equal(parse({ type: "image", image: { id: "9" } })[0].media, true);
});
