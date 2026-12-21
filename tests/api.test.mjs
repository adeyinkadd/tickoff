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

test("sign up, log out, log back in", async () => {
  const { b, email } = await signedIn("auth");
  assert.equal((await b.request("/api/lists")).status, 200);

  assert.equal((await b.request("/api/auth/logout", { method: "POST" })).status, 200);
  assert.equal((await b.request("/api/lists")).status, 401);

  const again = await b.request("/api/auth/login", { method: "POST", body: { email: email.toUpperCase(), password: PASSWORD } });
  assert.equal(again.status, 200);
  assert.equal((await b.request("/api/lists")).status, 200);
});

test("clear errors for empty fields, duplicates and wrong passwords", async () => {
  const b = browser();
  const empty = await b.request("/api/auth/signup", { method: "POST", body: { email: "", password: "" } });
  assert.equal(empty.status, 400);
  assert.match(empty.data.error, /email and password/i);

  const short = await b.request("/api/auth/signup", { method: "POST", body: { email: uniqueEmail("short"), password: "123" } });
  assert.equal(short.status, 400);
  assert.match(short.data.error, /at least 8/);

  const { email } = await signedIn("dupe");
  const dupe = await b.request("/api/auth/signup", { method: "POST", body: { email, password: PASSWORD } });
  assert.equal(dupe.status, 409);
  assert.match(dupe.data.error, /already exists/);

  const wrong = await b.request("/api/auth/login", { method: "POST", body: { email, password: "wrong-password" } });
  assert.equal(wrong.status, 401);
  assert.match(wrong.data.error, /wrong email or password/i);

  const unknown = await b.request("/api/auth/login", { method: "POST", body: { email: uniqueEmail("nobody"), password: PASSWORD } });
  assert.equal(unknown.status, 401);
  assert.equal(unknown.data.error, wrong.data.error);

  const noPassword = await b.request("/api/auth/login", { method: "POST", body: { email, password: "" } });
  assert.equal(noPassword.status, 400);
  assert.match(noPassword.data.error, /password/i);
});

test("signed-out visitors are sent to the login page", async () => {
  const b = browser();
  for (const path of ["/lists", "/lists/00000000-0000-4000-8000-000000000000"]) {
    const res = await b.request(path);
    assert.ok([302, 303, 307, 308].includes(res.status), `${path} gave ${res.status}`);
    assert.match(res.headers.get("location"), /\/login/);
  }
  const fake = browser();
  const res = await fake.request("/lists", { headers: { Cookie: "tickoff_session=not-a-real-token" } });
  assert.ok([302, 303, 307, 308].includes(res.status) || /\/login/.test(String(res.data)), "fake cookie must not reach lists");
  assert.equal((await b.request("/api/lists")).status, 401);
});

test("lists and items: create, rename, edit, tick, untick, count, delete", async () => {
  const { b } = await signedIn("crud");

  const created = await b.request("/api/lists", { method: "POST", body: { name: "  Groceries  " } });
  assert.equal(created.status, 201);
  const list = created.data.list;
  assert.equal(list.name, "Groceries");

  assert.equal((await b.request("/api/lists", { method: "POST", body: { name: "" } })).status, 400);

  const renamed = await b.request(`/api/lists/${list.id}`, { method: "PATCH", body: { name: "Weekend shop" } });
  assert.equal(renamed.data.list.name, "Weekend shop");

  const milk = (await b.request(`/api/lists/${list.id}/items`, { method: "POST", body: { text: "Milk" } })).data.item;
  const eggs = (await b.request(`/api/lists/${list.id}/items`, { method: "POST", body: { text: "Eggs" } })).data.item;
  assert.equal(milk.done, false);

  const edited = await b.request(`/api/items/${milk.id}`, { method: "PATCH", body: { text: "Oat milk" } });
  assert.equal(edited.data.item.text, "Oat milk");

  assert.equal((await b.request(`/api/items/${eggs.id}`, { method: "PATCH", body: { done: true } })).data.item.done, true);
  let counted = (await b.request(`/api/lists/${list.id}`)).data.list;
  assert.equal(counted.open_count, 1);
  assert.equal(counted.item_count, 2);

  assert.equal((await b.request(`/api/items/${eggs.id}`, { method: "PATCH", body: { done: false } })).data.item.done, false);
  counted = (await b.request(`/api/lists/${list.id}`)).data.list;
  assert.equal(counted.open_count, 2);

  await b.request(`/api/items/${eggs.id}`, { method: "PATCH", body: { done: true } });
  const cleared = await b.request(`/api/lists/${list.id}/items?done=true`, { method: "DELETE" });
  assert.equal(cleared.data.removed, 1);

  assert.equal((await b.request(`/api/items/${milk.id}`, { method: "DELETE" })).status, 200);
  assert.deepEqual((await b.request(`/api/lists/${list.id}/items`)).data.items, []);

  assert.equal((await b.request(`/api/lists/${list.id}`, { method: "DELETE" })).status, 200);
  assert.equal((await b.request(`/api/lists/${list.id}`)).status, 404);
});

test("lists carry an emoji and one of eight colours", async () => {
  const { b } = await signedIn("style");
  const first = (await b.request("/api/lists", { method: "POST", body: { name: "School" } })).data.list;
  const second = (await b.request("/api/lists", { method: "POST", body: { name: "Groceries" } })).data.list;
  assert.equal(first.color, "green");
  assert.equal(second.color, "blue");
  assert.equal(first.icon, null);

  const styled = await b.request(`/api/lists/${first.id}`, { method: "PATCH", body: { icon: "🎓", color: "purple" } });
  assert.equal(styled.status, 200);
  assert.equal(styled.data.list.icon, "🎓");
  assert.equal(styled.data.list.color, "purple");
  assert.equal(styled.data.list.name, "School");

  const picked = await b.request("/api/lists", { method: "POST", body: { name: "Trip", icon: "✈️", color: "teal" } });
  assert.equal(picked.data.list.icon, "✈️");
  assert.equal(picked.data.list.color, "teal");

  assert.equal((await b.request(`/api/lists/${first.id}`, { method: "PATCH", body: { color: "gold" } })).status, 400);
  assert.equal((await b.request(`/api/lists/${first.id}`, { method: "PATCH", body: { icon: "ab" } })).status, 400);
  assert.equal((await b.request(`/api/lists/${first.id}`, { method: "PATCH", body: { icon: "🎓🛒" } })).status, 400);
  assert.equal((await b.request(`/api/lists/${first.id}`, { method: "PATCH", body: {} })).status, 400);

  const cleared = await b.request(`/api/lists/${first.id}`, { method: "PATCH", body: { icon: null } });
  assert.equal(cleared.data.list.icon, null);
});

test("a second device sees the same lists and items", async () => {
  const { b, email } = await signedIn("device");
  const list = (await b.request("/api/lists", { method: "POST", body: { name: "Shared across devices" } })).data.list;
  await b.request(`/api/lists/${list.id}/items`, { method: "POST", body: { text: "Visible everywhere" } });

  const phone = browser();
  await phone.request("/api/auth/login", { method: "POST", body: { email, password: PASSWORD } });
  const lists = (await phone.request("/api/lists")).data.lists;
  assert.equal(lists.length, 1);
  assert.equal(lists[0].name, "Shared across devices");
  const items = (await phone.request(`/api/lists/${list.id}/items`)).data.items;
  assert.equal(items[0].text, "Visible everywhere");
});

test("one user can never read or change another user's data", async () => {
  const { b: alice } = await signedIn("alice");
  const { b: bob } = await signedIn("bob");

  const list = (await alice.request("/api/lists", { method: "POST", body: { name: "Alice private" } })).data.list;
  const item = (await alice.request(`/api/lists/${list.id}/items`, { method: "POST", body: { text: "secret" } })).data.item;

  assert.deepEqual((await bob.request("/api/lists")).data.lists, []);
  assert.equal((await bob.request(`/api/lists/${list.id}`)).status, 404);
  assert.equal((await bob.request(`/api/lists/${list.id}/items`)).status, 404);
  assert.equal((await bob.request(`/api/lists/${list.id}`, { method: "PATCH", body: { name: "hacked" } })).status, 404);
  assert.equal((await bob.request(`/api/lists/${list.id}/items`, { method: "POST", body: { text: "planted" } })).status, 404);
  assert.equal((await bob.request(`/api/lists/${list.id}/items?done=true`, { method: "DELETE" })).status, 404);
  assert.equal((await bob.request(`/api/items/${item.id}`, { method: "PATCH", body: { done: true, text: "x" } })).status, 404);
  assert.equal((await bob.request(`/api/items/${item.id}`, { method: "DELETE" })).status, 404);
  assert.equal((await bob.request(`/api/lists/${list.id}`, { method: "DELETE" })).status, 404);

  const page = await bob.request(`/lists/${list.id}`);
  assert.equal(page.status, 404);
  assert.doesNotMatch(String(page.data), /Alice private|secret/);

  const intact = (await alice.request(`/api/lists/${list.id}/items`)).data.items;
  assert.equal(intact.length, 1);
  assert.equal(intact[0].text, "secret");
  assert.equal(intact[0].done, false);
  assert.equal((await alice.request(`/api/lists/${list.id}`)).data.list.name, "Alice private");
});

test("passwords are not stored or returned in plain text, and the cookie is HttpOnly", async () => {
  const b = browser();
  const email = uniqueEmail("cookie");
  const res = await b.request("/api/auth/signup", { method: "POST", body: { email, password: PASSWORD } });
  assert.doesNotMatch(JSON.stringify(res.data), new RegExp(PASSWORD));
  const cookie = res.headers.get("set-cookie");
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=lax/i);
});

test("writes from another site are blocked", async () => {
  const { b } = await signedIn("csrf");
  const res = await b.request("/api/lists", { method: "POST", body: { name: "x" }, headers: { Origin: "https://evil.example" } });
  assert.equal(res.status, 403);
});
