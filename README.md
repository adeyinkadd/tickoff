# Tickoff

A to-do list web app with user accounts. Sign up, make lists, add items and tick them off. Your lists are stored on the server, so they look the same on every browser and device you log in from.

Built by Team 53 for the ATF AI Challenge (Cohort 2) warm-up exercise.

**Live app:** https://tickoff-lyart.vercel.app

## Test account

| Email | Password |
| --- | --- |
| `judge@tickoff.test` | `Team53-warmup` |

It holds two lists with a mix of done and open items.

## What it does

**Accounts**
- Sign up with an email and password, log in and log out.
- The session lasts 30 days, through page refreshes, until you log out.
- Signed-out visitors who open any list page are sent to the login page.
- Clear messages for empty fields, a password that is too short, an email that already has an account, and a wrong email or password.

**Lists**
- Create, rename and delete lists. Deleting asks you to confirm first.
- Each list shows how many of its items are open.
- You only ever see your own lists.

**Items**
- Add items, edit their text, tick them done and untick them.
- Done items are struck through and move below the open ones.
- Delete single items, or clear every done item at once.
- Filter a list by All, Open or Done.

**Also**
- Works on phones and desktops, and follows the device's light or dark mode.
- Every control works from the keyboard and has a label for screen readers. Press Enter to save an edit and Escape to cancel it.
- Automated tests run on every push (GitHub Actions).

## Stack and hosting

| Part | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, React 19, TypeScript) |
| Database | PostgreSQL ([Neon](https://neon.com) in production, through the Vercel Marketplace) |
| Local database | [PGlite](https://pglite.dev), Postgres compiled to WebAssembly, so no database install is needed to run it locally |
| Auth | Built in: bcrypt password hashes and database-backed sessions in an HttpOnly cookie |
| Hosting | Vercel (HTTPS by default) |

## Run it locally

You need Node.js 20.6 or newer.

```bash
git clone https://github.com/adeyinkadd/tickoff.git
cd tickoff
npm install
npm run dev
```

Open http://localhost:3000 and sign up. With no `DATABASE_URL` set, data is kept in a local Postgres (PGlite) under `.data/`.

To create the test account locally, leave the dev server running and, in a second terminal:

```bash
npm run seed
```

To use your own Postgres instead, copy `.env.example` to `.env.local` and set `DATABASE_URL`. The tables are created on first start.

## Tests

The tests drive the running app over HTTP, the same way a browser does. With the app running:

```bash
npm test
```

They cover sign-up, login and logout, the error messages, redirects for signed-out visitors, every list and item action, the open counts, two devices seeing the same data, and one user trying to read or change another user's lists and items by editing IDs in the API (every attempt returns 404 and changes nothing). Set `BASE_URL` to test a deployed copy.

## Deploy your own copy

1. Import the repository into Vercel as a new project. No settings need changing.
2. In the project, open **Storage**, create a **Neon** Postgres database and connect it to the project. This adds `DATABASE_URL`.
3. Redeploy. Then create the test account on the live site:

```bash
npm run seed -- https://your-project.vercel.app
```

## How the data is kept safe

- Passwords are hashed with bcrypt (10 rounds). Plain passwords are never stored or logged.
- Session tokens are 256-bit random values. Only their SHA-256 hash is stored, and the cookie is HttpOnly, SameSite=Lax and Secure in production.
- Every database query that reads or changes a list or item includes the signed-in user's ID, so a list or item that belongs to someone else behaves exactly like one that doesn't exist.
- Write requests sent from another website's page are refused (Origin check), on top of the SameSite cookie.
- Login takes the same time whether or not the email exists, so it doesn't reveal who has an account.
- No secrets are in the repository. The database URL comes from the environment.

## Project structure

```
app/
  (auth)/          login and sign-up pages
  lists/           lists page and single list page
  api/             JSON API: auth, lists, items
lib/
  db.ts            Postgres connection and schema
  auth.ts          password hashing and sessions
  store.ts         every list and item query, scoped to the user
  validate.ts      input rules and error messages
proxy.ts           sends visitors without a session to /login
scripts/seed.mjs   creates the test account through the API
tests/             end-to-end API tests
```

## Known issues

- There is no limit on login attempts yet, so repeated password guessing isn't slowed down.
- Email addresses aren't verified, and there is no password reset.
- Sessions end after 30 days, even with daily use.
