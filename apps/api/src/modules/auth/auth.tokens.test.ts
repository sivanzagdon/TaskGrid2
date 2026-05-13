import assert from "node:assert/strict";
import test from "node:test";
import { signSessionToken, verifySessionToken } from "./auth.tokens.js";

test("session tokens round-trip the authenticated user id and role", () => {
  const token = signSessionToken({
    sub: "00000000-0000-0000-0000-000000000001",
    role: "Manager"
  });

  assert.deepEqual(verifySessionToken(token), {
    sub: "00000000-0000-0000-0000-000000000001",
    role: "Manager"
  });
});

test("invalid session tokens are rejected", () => {
  assert.throws(() => verifySessionToken("not-a-real-token"));
});
