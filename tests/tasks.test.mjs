import assert from "node:assert/strict";
import { test } from "node:test";
import { generateKeyBetween } from "fractional-indexing";
import { browser, uniqueEmail } from "./client.mjs";

const PASSWORD = "correct-horse-1";

async function signedIn(label) {
  const b = browser();
  const res = await b.request("/api/auth/signup", { method: "POST", body: { email: uniqueEmail(label), password: PASSWORD } });
  assert.equal(res.status, 201);
  return b;
}

async function newList(b, name = "Tasks") {
  return (await b.request("/api/lists", { method: "POST", body: { name } })).data.list;
}

async function add(b, listId, body) {
  const res = await b.request(`/api/lists/${listId}/items`, { method: "POST", body });
  assert.equal(res.status, 201);
  return res.data.item;
}

test("tasks keep a star, a plain due date and a note", async () => {
  const b = await signedIn("fields");
  const list = await newList(b);
  const item = await add(b, list.id, { text: "Pay rent", important: true, due_date: "2026-12-31", note: "Before noon" });
  assert.equal(item.important, true);
  assert.equal(item.due_date, "2026-12-31");
  assert.equal(item.note, "Before noon");

  const cleared = await b.request(`/api/items/${item.id}`, { method: "PATCH", body: { due_date: null, important: false } });
  assert.equal(cleared.data.item.due_date, null);
  assert.equal(cleared.data.item.important, false);
  assert.equal(cleared.data.item.note, "Before noon");

  assert.equal((await b.request(`/api/items/${item.id}`, { method: "PATCH", body: { due_date: "2026-02-30" } })).status, 400);
});

test("a due date can carry an optional time, which goes when the date goes", async () => {
  const b = await signedIn("due-time");
  const list = await newList(b);
  const item = await add(b, list.id, { text: "Team call", due_date: "2026-12-30", due_time: "14:30" });
  assert.equal(item.due_time, "14:30");

  const patch = (body) => b.request(`/api/items/${item.id}`, { method: "PATCH", body });
  assert.equal((await patch({ due_time: "09:00" })).data.item.due_time, "09:00");
  assert.equal((await patch({ due_time: "25:00" })).status, 400);
  assert.equal((await patch({ due_time: "9am" })).status, 400);
  assert.equal((await patch({ due_time: null })).data.item.due_time, null);

  await patch({ due_time: "18:00" });
  const cleared = (await patch({ due_date: null })).data.item;
  assert.equal(cleared.due_date, null);
  assert.equal(cleared.due_time, null);

  const loose = (await patch({ due_time: "10:00" })).data.item;
  assert.equal(loose.due_time, null, "a time needs a date");

  const early = await add(b, list.id, { text: "Breakfast", due_date: "2026-12-30", due_time: "08:00" });
  const anyTime = await add(b, list.id, { text: "Some time that day", due_date: "2026-12-30" });
  await patch({ due_date: "2026-12-30", due_time: "12:00" });
  const planned = (await b.request("/api/views/planned")).data.items.map((i) => i.id);
  assert.deepEqual(planned, [early.id, item.id, anyTime.id]);
});

test("ticking records when a task was completed", async () => {
  const b = await signedIn("completed");
  const list = await newList(b);
  const item = await add(b, list.id, { text: "Wash the car" });
  const done = (await b.request(`/api/items/${item.id}`, { method: "PATCH", body: { done: true } })).data.item;
  assert.ok(done.completed_at);
  const undone = (await b.request(`/api/items/${item.id}`, { method: "PATCH", body: { done: false } })).data.item;
  assert.equal(undone.completed_at, null);
});

test("tasks come back in their saved order, and a task can move between two others", async () => {
  const b = await signedIn("order");
  const list = await newList(b);
  const [one, two, three] = [await add(b, list.id, { text: "one" }), await add(b, list.id, { text: "two" }), await add(b, list.id, { text: "three" })];
  const moved = await b.request(`/api/items/${three.id}`, { method: "PATCH", body: { position: generateKeyBetween(one.position, two.position) } });
  assert.equal(moved.status, 200);
  const order = (await b.request(`/api/lists/${list.id}/items`)).data.items.map((i) => i.text);
  assert.deepEqual(order, ["one", "three", "two"]);
});

test("a deleted task can be restored with its subtasks", async () => {
  const b = await signedIn("restore");
  const list = await newList(b);
  const item = await add(b, list.id, { text: "Plan trip" });
  const sub = await b.request(`/api/items/${item.id}/subtasks`, { method: "POST", body: { text: "Book flight" } });
  assert.equal(sub.status, 201);

  assert.equal((await b.request(`/api/items/${item.id}`, { method: "DELETE" })).status, 200);
  assert.equal((await b.request(`/api/lists/${list.id}/items`)).data.items.length, 0);
  assert.equal((await b.request(`/api/lists/${list.id}`)).data.list.item_count, 0);

  const restored = await b.request(`/api/items/${item.id}/restore`, { method: "POST" });
  assert.equal(restored.status, 200);
  assert.equal(restored.data.item.subtask_count, 1);
  assert.equal((await b.request(`/api/items/${item.id}/restore`, { method: "POST" })).status, 404);
});

test("subtasks: add, tick, rename, delete", async () => {
  const b = await signedIn("subtasks");
  const list = await newList(b);
  const item = await add(b, list.id, { text: "Move house" });
  const a = (await b.request(`/api/items/${item.id}/subtasks`, { method: "POST", body: { text: "Pack books" } })).data.subtask;
  const c = (await b.request(`/api/items/${item.id}/subtasks`, { method: "POST", body: { text: "Hire van" } })).data.subtask;
  assert.equal((await b.request(`/api/items/${item.id}/subtasks`, { method: "POST", body: { text: "" } })).status, 400);

  assert.equal((await b.request(`/api/subtasks/${a.id}`, { method: "PATCH", body: { done: true, text: "Pack all books" } })).data.subtask.done, true);
  const listed = (await b.request(`/api/items/${item.id}/subtasks`)).data.subtasks.map((s) => s.text);
  assert.deepEqual(listed, ["Pack all books", "Hire van"]);

  assert.equal((await b.request(`/api/subtasks/${c.id}`, { method: "DELETE" })).status, 200);
  assert.equal((await b.request(`/api/items/${item.id}/subtasks`)).data.subtasks.length, 1);
});

test("another user gets Not found on every task and subtask route", async () => {
  const alice = await signedIn("alice-tasks");
  const bob = await signedIn("bob-tasks");
  const list = await newList(alice, "Alice only");
  const item = await add(alice, list.id, { text: "private" });
  const sub = (await alice.request(`/api/items/${item.id}/subtasks`, { method: "POST", body: { text: "hidden" } })).data.subtask;

  assert.equal((await bob.request(`/api/items/${item.id}/subtasks`)).status, 404);
  assert.equal((await bob.request(`/api/items/${item.id}/subtasks`, { method: "POST", body: { text: "x" } })).status, 404);
  assert.equal((await bob.request(`/api/subtasks/${sub.id}`, { method: "PATCH", body: { done: true } })).status, 404);
  assert.equal((await bob.request(`/api/subtasks/${sub.id}`, { method: "DELETE" })).status, 404);
  assert.equal((await bob.request(`/api/items/${item.id}`, { method: "PATCH", body: { important: true } })).status, 404);

  await alice.request(`/api/items/${item.id}`, { method: "DELETE" });
  assert.equal((await bob.request(`/api/items/${item.id}/restore`, { method: "POST" })).status, 404);
});
