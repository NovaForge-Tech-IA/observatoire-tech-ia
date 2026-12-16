import test from "node:test";
import assert from "node:assert/strict";
import { readLimitedJson } from "../src/body.js";

test("reads valid JSON within the byte limit", async () => {
  const request = new Request("https://api.example.test/v1/test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: "hello" }),
  });
  assert.deepEqual(await readLimitedJson(request, 100), { data: { message: "hello" } });
});

test("rejects an oversized declared Content-Length before reading", async () => {
  const request = new Request("https://api.example.test/v1/test", {
    method: "POST",
    headers: { "Content-Length": "101" },
    body: "{}",
  });
  assert.deepEqual(await readLimitedJson(request, 100), { error: "payload_too_large" });
});

test("rejects a streamed body that exceeds the byte limit", async () => {
  const request = new Request("https://api.example.test/v1/test", {
    method: "POST",
    body: "x".repeat(101),
  });
  assert.deepEqual(await readLimitedJson(request, 100), { error: "payload_too_large" });
});

test("rejects malformed JSON and invalid UTF-8", async () => {
  const malformedJson = new Request("https://api.example.test/v1/test", {
    method: "POST",
    body: "{",
  });
  assert.deepEqual(await readLimitedJson(malformedJson, 100), { error: "invalid_json" });

  const invalidUtf8 = new Request("https://api.example.test/v1/test", {
    method: "POST",
    body: new Uint8Array([0xc3, 0x28]),
  });
  assert.deepEqual(await readLimitedJson(invalidUtf8, 100), { error: "invalid_json" });
});
