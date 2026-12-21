import assert from "node:assert/strict";
import { test } from "node:test";
import { browser, uniqueEmail } from "./client.mjs";

const PASSWORD = "correct-horse-1";

async function signedIn(label) {
  const b = browser();
  const email = uniqueEmail(label);
  const res = await b.request("/api/auth/signup", { method: "POST", body: { email, password: PASSWORD } });
  assert.equal(res.status, 201);
  return { b, email };
}

test("five wrong passwords lock the email for a while, even with the right one", async () => {
  const { email } = await signedIn("limit");
  const b = browser();
  for (let i = 0; i < 5; i++) {
    const res = await b.request("/api/auth/login", { method: "POST", body: { email, password: "wrong-password" }, headers: { "X-Forwarded-For": "203.0.113.7" } });
    assert.equal(res.status, 401);
  }
  const blocked = await b.request("/api/auth/login", { method: "POST", body: { email, password: PASSWORD }, headers: { "X-Forwarded-For": "203.0.113.7" } });
  assert.equal(blocked.status, 429);
  assert.ok(blocked.data.retryAfter > 0);
  assert.match(blocked.data.error, /wait/i);
});

test("password reset: link works once, ends every session, and the new password logs in", async () => {
  const { b: laptop, email } = await signedIn("reset");
  const asked = await browser().request("/api/auth/forgot", { method: "POST", body: { email } });
  assert.equal(asked.status, 200);
  const link = asked.data.resetLink;
  assert.ok(link, "set EXPOSE_RESET_LINKS=1 for this test");
  const token = new URL(link).searchParams.get("token");

  const unknown = await browser().request("/api/auth/forgot", { method: "POST", body: { email: uniqueEmail("nobody") } });
  assert.equal(unknown.status, 200);
  assert.equal(unknown.data.message, asked.data.message);
  assert.equal(unknown.data.resetLink, undefined);

  assert.equal((await browser().request("/api/auth/reset", { method: "POST", body: { token, password: "short" } })).status, 400);
  const reset = await browser().request("/api/auth/reset", { method: "POST", body: { token, password: "brand-new-pass" } });
  assert.equal(reset.status, 200);
  assert.equal((await browser().request("/api/auth/reset", { method: "POST", body: { token, password: "another-pass-1" } })).status, 400);

  assert.equal((await laptop.request("/api/lists")).status, 401);
  const old = await browser().request("/api/auth/login", { method: "POST", body: { email, password: PASSWORD } });
  assert.equal(old.status, 401);
  const fresh = await browser().request("/api/auth/login", { method: "POST", body: { email, password: "brand-new-pass" } });
  assert.equal(fresh.status, 200);
});

test("a newer reset link replaces the older one", async () => {
  const { email } = await signedIn("reset-twice");
  const first = (await browser().request("/api/auth/forgot", { method: "POST", body: { email } })).data.resetLink;
  const second = (await browser().request("/api/auth/forgot", { method: "POST", body: { email } })).data.resetLink;
  const tokenOf = (link) => new URL(link).searchParams.get("token");
  assert.equal((await browser().request("/api/auth/reset", { method: "POST", body: { token: tokenOf(first), password: "brand-new-pass" } })).status, 400);
  assert.equal((await browser().request("/api/auth/reset", { method: "POST", body: { token: tokenOf(second), password: "brand-new-pass" } })).status, 200);
});
