import test from "node:test";
import assert from "node:assert/strict";
import { resolveApiBaseUrl } from "./api.js";

test("uses localhost when no API URL is configured", () => {
  assert.equal(resolveApiBaseUrl(undefined), "http://localhost:8001");
  assert.equal(resolveApiBaseUrl("  "), "http://localhost:8001");
});

test("requires an API URL in production", () => {
  assert.throws(
    () => resolveApiBaseUrl(undefined, true),
    /VITE_API_URL must be configured for production/
  );
});

test("uses the configured API URL without trailing slashes", () => {
  assert.equal(
    resolveApiBaseUrl(" https://healthcare-api.onrender.com/// ", true),
    "https://healthcare-api.onrender.com"
  );
});
