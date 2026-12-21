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

const list = async (b, name) => (await b.request("/api/lists", { method: "POST", body: { name } })).data.list;
const add = async (b, listId, body) => (await b.request(`/api/lists/${listId}/items`, { method: "POST", body })).data.item;

test("All tasks, Important and Planned views", async () => {
  const { b } = await signedIn("views");
  const home = await list(b, "Home");
  const work = await list(b, "Work");
  await add(b, home.id, { text: "Fix the tap", important: true });
  await add(b, work.id, { text: "Send the deck", due_date: "2026-12-23" });
  await add(b, work.id, { text: "Book the room", due_date: "2026-12-22", important: true });
  const gone = await add(b, home.id, { text: "Deleted one", important: true });
  await b.request(`/api/items/${gone.id}`, { method: "DELETE" });

  const all = (await b.request("/api/views/all")).data.items;
  assert.deepEqual(all.map((i) => `${i.list_name}: ${i.text}`), ["Home: Fix the tap", "Work: Send the deck", "Work: Book the room"]);

  const important = (await b.request("/api/views/important")).data.items.map((i) => i.text);
  assert.deepEqual(important, ["Fix the tap", "Book the room"]);

  const planned = (await b.request("/api/views/planned")).data.items.map((i) => `${i.due_date} ${i.text}`);
  assert.deepEqual(planned, ["2026-12-22 Book the room", "2026-12-23 Send the deck"]);

  assert.equal((await b.request("/api/views/someday")).status, 404);
});

test("search finds tasks by text or note across lists, and only the user's own", async () => {
  const { b } = await signedIn("search");
  const { b: other } = await signedIn("search-other");
  const a = await list(b, "Errands");
  const c = await list(b, "Shopping");
  await add(b, a.id, { text: "Collect parcel" });
  await add(b, c.id, { text: "Milk", note: "From the parcel shop corner" });
  await add(b, c.id, { text: "Bread" });
  const theirs = await list(other, "Theirs");
  await add(other, theirs.id, { text: "Parcel for them" });

  const found = (await b.request("/api/search?q=PARCEL")).data.items.map((i) => `${i.list_name}: ${i.text}`);
  assert.deepEqual(found.sort(), ["Errands: Collect parcel", "Shopping: Milk"]);
  assert.equal((await b.request("/api/search?q=%25")).status, 400);
  assert.deepEqual((await b.request("/api/search?q=%25%25")).data.items, []);
  assert.equal((await b.request("/api/search?q=a")).status, 400);
});

test("sharing: the owner invites, the member works in the list, removal cuts access at once", async () => {
  const { b: owner, email: ownerEmail } = await signedIn("owner");
  const { b: member, email: memberEmail } = await signedIn("member");
  const { b: stranger, email: strangerEmail } = await signedIn("stranger");

  const shared = await list(owner, "Family shop");
  const milk = await add(owner, shared.id, { text: "Milk" });

  assert.equal((await owner.request(`/api/lists/${shared.id}/members`, { method: "POST", body: { email: "nobody@example.test" } })).status, 404);
  assert.equal((await owner.request(`/api/lists/${shared.id}/members`, { method: "POST", body: { email: ownerEmail } })).status, 400);
  const invited = await owner.request(`/api/lists/${shared.id}/members`, { method: "POST", body: { email: memberEmail.toUpperCase() } });
  assert.equal(invited.status, 201);
  assert.equal((await owner.request(`/api/lists/${shared.id}/members`, { method: "POST", body: { email: memberEmail } })).status, 409);

  const seen = (await member.request("/api/lists")).data.lists;
  assert.equal(seen.length, 1);
  assert.equal(seen[0].is_owner, false);
  assert.equal(seen[0].shared, true);
  assert.equal(seen[0].owner_email, ownerEmail);
  assert.equal((await owner.request("/api/lists")).data.lists[0].shared, true);

  assert.equal((await member.request(`/api/items/${milk.id}`, { method: "PATCH", body: { done: true } })).status, 200);
  const eggs = await add(member, shared.id, { text: "Eggs" });
  assert.ok(eggs.id);
  assert.equal((await member.request(`/api/items/${milk.id}/subtasks`, { method: "POST", body: { text: "Oat" } })).status, 201);
  assert.equal((await member.request("/api/views/all")).data.items.length, 2);

  assert.equal((await member.request(`/api/lists/${shared.id}`, { method: "DELETE" })).status, 403);
  assert.equal((await member.request(`/api/lists/${shared.id}/members`, { method: "POST", body: { email: strangerEmail } })).status, 403);
  const members = (await member.request(`/api/lists/${shared.id}/members`)).data.members;
  assert.deepEqual(members.map((m) => m.role), ["owner", "member"]);

  for (const [method, path, body] of [
    ["GET", `/api/lists/${shared.id}`],
    ["GET", `/api/lists/${shared.id}/items`],
    ["GET", `/api/lists/${shared.id}/members`],
    ["PATCH", `/api/items/${milk.id}`, { done: false }],
  ]) {
    assert.equal((await stranger.request(path, { method, body })).status, 404, `${method} ${path}`);
  }

  const memberId = invited.data.member.user_id;
  assert.equal((await owner.request(`/api/lists/${shared.id}/members/${memberId}`, { method: "DELETE" })).status, 200);
  assert.deepEqual((await member.request("/api/lists")).data.lists, []);
  assert.equal((await member.request(`/api/lists/${shared.id}/items`)).status, 404);
  assert.equal((await member.request(`/api/items/${eggs.id}`, { method: "PATCH", body: { done: true } })).status, 404);
  assert.equal((await member.request(`/api/items/${milk.id}/subtasks`)).status, 404);
  assert.deepEqual((await member.request("/api/search?q=milk")).data.items, []);
});

test("a member can leave a shared list", async () => {
  const { b: owner } = await signedIn("leave-owner");
  const { b: member, email } = await signedIn("leave-member");
  const shared = await list(owner, "Book club");
  const { member: m } = (await owner.request(`/api/lists/${shared.id}/members`, { method: "POST", body: { email } })).data;
  assert.equal((await member.request(`/api/lists/${shared.id}/members/${m.user_id}`, { method: "DELETE" })).status, 200);
  assert.deepEqual((await member.request("/api/lists")).data.lists, []);
});

test("clear completed returns the ids so they can be restored", async () => {
  const { b } = await signedIn("clear");
  const l = await list(b, "Chores");
  const a = await add(b, l.id, { text: "Dishes" });
  await b.request(`/api/items/${a.id}`, { method: "PATCH", body: { done: true } });
  const cleared = (await b.request(`/api/lists/${l.id}/items?done=true`, { method: "DELETE" })).data;
  assert.equal(cleared.removed, 1);
  assert.deepEqual(cleared.ids, [a.id]);
  assert.equal((await b.request(`/api/items/${a.id}/restore`, { method: "POST" })).status, 200);
});
