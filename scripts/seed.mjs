// Creates the judges' test account with one list holding done and open items.
// Usage: npm run seed -- https://your-app.vercel.app
// Runs through the app's own API, so it needs no database access.
const base = (process.argv[2] || process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const email = process.env.DEMO_EMAIL || "judge@tickoff.test";
const password = process.env.DEMO_PASSWORD || "Team53-warmup";

let cookie = "";
async function call(path, method = "GET", body) {
  const response = await fetch(base + path, {
    method,
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const setCookie = response.headers.get("set-cookie");
  if (setCookie) cookie = setCookie.split(";")[0];
  return { status: response.status, data: await response.json().catch(() => ({})) };
}

const lists = [
  {
    name: "Team 53 launch week",
    items: [
      ["Write the README", true],
      ["Deploy to a public HTTPS URL", true],
      ["Create the judges' test account", true],
      ["Record a 3-minute demo video", false],
      ["Submit on Build before the deadline", false],
    ],
  },
  {
    name: "Groceries",
    items: [
      ["Rice", false],
      ["Tomatoes and peppers", false],
      ["Plantain", true],
    ],
  },
];

let res = await call("/api/auth/signup", "POST", { email, password });
if (res.status === 409) res = await call("/api/auth/login", "POST", { email, password });
if (res.status >= 300) {
  console.error(`Could not sign in as ${email}: ${res.data.error || res.status}`);
  process.exit(1);
}

const existing = (await call("/api/lists")).data.lists ?? [];
for (const { name, items } of lists) {
  if (existing.some((l) => l.name === name)) {
    console.log(`"${name}" already exists, skipped`);
    continue;
  }
  const { list } = (await call("/api/lists", "POST", { name })).data;
  for (const [text, done] of items) {
    const { item } = (await call(`/api/lists/${list.id}/items`, "POST", { text })).data;
    if (done) await call(`/api/items/${item.id}`, "PATCH", { done: true });
  }
  console.log(`Created "${name}" with ${items.length} items`);
}

console.log(`\nTest account ready on ${base}\n  Email:    ${email}\n  Password: ${password}`);
