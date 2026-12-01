import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createVisitorSessionToken, readVisitorSessionToken } from "./chat-session";

const originalSecret = process.env.NEXTAUTH_SECRET;
const TEST_SECRET = "test-secret-with-sufficient-randomness";
const FIXED_NOW = 1_700_000_000_000;

afterEach(() => {
  if (originalSecret === undefined) delete process.env.NEXTAUTH_SECRET;
  else process.env.NEXTAUTH_SECRET = originalSecret;
});

describe("visitor chat session credentials", () => {
  it("round-trips a session ID using a time-limited integrity-protected token", () => {
    process.env.NEXTAUTH_SECRET = TEST_SECRET;
    const token = createVisitorSessionToken("clx1234567890session", FIXED_NOW);
    assert.equal(readVisitorSessionToken(token, FIXED_NOW), "clx1234567890session");
  });

  it("rejects a modified session ID", () => {
    process.env.NEXTAUTH_SECRET = TEST_SECRET;
    const token = createVisitorSessionToken("session-one", FIXED_NOW);
    const modified = token.replace("session-one", "session-two");
    assert.equal(readVisitorSessionToken(modified, FIXED_NOW), null);
  });

  it("rejects expired and future-dated tokens", () => {
    process.env.NEXTAUTH_SECRET = TEST_SECRET;
    const token = createVisitorSessionToken("session-one", FIXED_NOW);
    assert.equal(readVisitorSessionToken(token, FIXED_NOW + 31 * 24 * 60 * 60 * 1000), null);
    assert.equal(readVisitorSessionToken(token, FIXED_NOW - 5 * 60 * 1000), null);
  });

  it("rejects malformed, unsigned, and wrong-version tokens", () => {
    process.env.NEXTAUTH_SECRET = TEST_SECRET;
    assert.equal(readVisitorSessionToken(undefined), null);
    assert.equal(readVisitorSessionToken("session-one"), null);
    assert.equal(readVisitorSessionToken("v2.1700000000.session-one.signature"), null);
  });

  it("fails closed when the signing secret is unavailable", () => {
    delete process.env.NEXTAUTH_SECRET;
    assert.throws(() => createVisitorSessionToken("session-one"));
    assert.equal(readVisitorSessionToken("v1.1700000000.session-one.signature"), null);
  });
});
