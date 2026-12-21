// Sets up the judges' test account: three lists with emoji, colours, due dates,
// starred tasks, notes, subtasks and a mix of open and done items.
// Usage: npm run seed -- https://your-app.vercel.app
// Runs through the app's own API, so it needs no database access. Safe to run twice.
const base = (process.argv[2] || process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const email = process.env.DEMO_EMAIL || "judge@tickoff.test";
const password = process.env.DEMO_PASSWORD || "Team53-warmup";

let cookie = "";
async function call(path, method = "GET", body) {
  const response = await fetch(base + path, {
    method,
    headers: {
      Origin: base,
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const setCookie = response.headers.get("set-cookie");
  if (setCookie) cookie = setCookie.split(";")[0];
  return { status: response.status, data: await response.json().catch(() => ({})) };
}

function day(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

// Each task: [text, done, extras]
const lists = [
  {
    name: "Team 53 launch week",
    icon: "🚀",
    color: "green",
    items: [
      ["Write the README", true],
      ["Deploy to a public HTTPS URL", true],
      ["Create the judges' test account", true],
      ["Record a 3-minute demo video", false, { important: true, due_date: day(0), subtasks: [["Write the script", true], ["Record the screen", false], ["Add captions", false]] }],
      ["Submit on Build before the deadline", false, { important: true, due_date: day(1), due_time: "12:00", note: "Live link, repo link and the demo video." }],
    ],
  },
  {
    name: "Groceries",
    icon: "🛒",
    color: "orange",
    items: [
      ["Rice", false],
      ["Tomatoes and peppers", false],
      ["Plantain", true],
      ["Eggs", false, { due_date: day(2), due_time: "18:00" }],
    ],
  },
  {
    name: "School",
    icon: "🎓",
    color: "blue",
    items: [
      ["Read chapter 4", false, { due_date: day(-1) }],
      ["Email the course rep about the exam venue", false, { note: "Ask whether it moved to the main hall." }],
      ["Hand in the lab report", true],
      ["Revise for the anatomy test", false, { important: true, due_date: day(5) }],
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
for (const { name, icon, color, items } of lists) {
  const found = existing.find((l) => l.name === name);
  if (found) {
    await call(`/api/lists/${found.id}`, "PATCH", { icon, color });
    console.log(`"${name}" already exists, gave it its emoji and colour`);
    continue;
  }
  const { list } = (await call("/api/lists", "POST", { name, icon, color })).data;
  for (const [text, done, extras = {}] of items) {
    const { subtasks = [], ...fields } = extras;
    const { item } = (await call(`/api/lists/${list.id}/items`, "POST", { text, ...fields })).data;
    for (const [subText, subDone] of subtasks) {
      const { subtask } = (await call(`/api/items/${item.id}/subtasks`, "POST", { text: subText })).data;
      if (subDone && subtask) await call(`/api/subtasks/${subtask.id}`, "PATCH", { done: true });
    }
    if (done) await call(`/api/items/${item.id}`, "PATCH", { done: true });
  }
  console.log(`Created "${name}" with ${items.length} items`);
}

console.log(`\nTest account ready on ${base}\n  Email:    ${email}\n  Password: ${password}`);
