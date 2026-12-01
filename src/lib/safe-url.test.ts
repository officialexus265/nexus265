import { test } from "node:test";
import assert from "node:assert/strict";
import { isSafeNavigationUrl } from "./safe-url";

test("allows same-site relative paths", () => {
  assert.equal(isSafeNavigationUrl("/contact"), true);
  assert.equal(isSafeNavigationUrl("/contact#hire"), true);
  assert.equal(isSafeNavigationUrl("/?from=chat"), true);
});

test("allows absolute HTTP and HTTPS URLs", () => {
  assert.equal(isSafeNavigationUrl("https://example.com/path"), true);
  assert.equal(isSafeNavigationUrl("http://example.com"), true);
});

test("rejects executable and protocol-relative URLs", () => {
  assert.equal(isSafeNavigationUrl("javascript:alert(1)"), false);
  assert.equal(isSafeNavigationUrl("data:text/html,<script>alert(1)</script>"), false);
  assert.equal(isSafeNavigationUrl("//evil.example/path"), false);
  assert.equal(isSafeNavigationUrl("/\\\\evil.example"), false);
});

test("rejects credentials, whitespace and control characters", () => {
  assert.equal(isSafeNavigationUrl("https://user:pass@example.com"), false);
  assert.equal(isSafeNavigationUrl(" https://example.com"), false);
  assert.equal(isSafeNavigationUrl("https://example.com\\n"), false);
});
