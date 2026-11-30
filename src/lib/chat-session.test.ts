import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createVisitorSessionToken, readVisitorSessionToken } from "./chat-session";

const originalSecret = process.env.NEXTAUTH_SECRET;

afterEach(() => {
  if (originalSecret === undefined) delete process.env.NEXTAUTH_SECRET;
  else process.env.NEXTAUTH_SECRET = originalSecret;
});

describe("visitor chat session credentials", () => {
  it("round-trips a session ID using an integrity-protected token", () => {
    process.env.NEXTAUTH_SECRET = "test-secret-with-sufficient-randomness";
    const token = createVisitorSessionToken("clx1234567890session");
    assert.equal(readVisitorSessionToken(token), "clx1234567890session");
  });

  it("rejects a modified session ID", () => {
    process.env.NEXTAUTH_SECRET = "test-secret-with-sufficient-randomness";
    const token = createVisitorSessionToken("session-one");
    const modified = token.replace("session-one", "session-two");
    assert.equal(readVisitorSessionToken(modified), null);
  });

  it("rejects malformed, unsigned, and wrong-version tokens", () => {
    process.env.NEXTAUTH_SECRET = "test-secret-with-sufficient-randomness";
    assert.equal(readVisitorSessionToken(undefined), null);
    assert.equal(readVisitorSessionToken("session-one"), null);
    assert.equal(readVisitorSessionToken("v2.session-one.signature"), null);
  });

  it("fails closed when the signing secret is unavailable", () => {
    delete process.env.NEXTAUTH_SECRET;
    assert.throws(() => createVisitorSessionToken("session-one"));
    assert.equal(readVisitorSessionToken("v1.session-one.signature"), null);
  });
});
