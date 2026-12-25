import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { config } from "./config.js";
import { validSignature } from "./meta.js";

const TEST_SECRET = "test-meta-app-secret";
const SAMPLE_BODY = JSON.stringify({ object: "whatsapp_business_account", entry: [] });

let originalSecret: string;

beforeEach(() => {
  originalSecret = config.meta.appSecret;
  config.meta.appSecret = TEST_SECRET;
});

afterEach(() => {
  config.meta.appSecret = originalSecret;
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
