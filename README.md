# Tickoff

A to-do list web app with user accounts. Sign up, make lists, add tasks and tick them off. Your lists live on the server, so they look the same on every browser and device you log in from.

Built by Team 53 for the ATF AI Challenge (Cohort 2) warm-up exercise.

**Live app:** https://tickoff-lyart.vercel.app

**Demo video:** [Watch the 1:49 demo](demo/Tickoff%20demo%20video.mp4)

## Test account

| Email | Password |
| --- | --- |
| `judge@tickoff.test` | `Team53-warmup` |

It holds three lists (Team 53 launch week, Groceries and School) with open and done tasks, due dates, starred tasks, a note and subtasks.

## What it does

**Accounts**
- Sign up with an email and password, log in and log out. A session lasts 30 days, through page refreshes, until you log out.
- Forgot your password? Tickoff emails a reset link that works once, for 30 minutes. Resetting signs out every other device.
- Repeated wrong passwords are slowed down: 5 tries per email, or 20 per network, every 15 minutes.
- Signed-out visitors who open any list page are sent to the login page.
- Clear messages for empty fields, a short password, an email that already has an account, and a wrong email or password.

**Lists**
- Create, rename and delete lists. Deleting asks first and says how many tasks go with it.
- Give each list an emoji and one of eight colours.
- Share a list with another Tickoff user by email. Both of you can add, edit and tick tasks; only the owner can delete the list or remove people.
- Each list shows how many tasks are still open.

**Getting started**
- Opening Tickoff while signed out shows the splash, then three quick welcome screens. Get started and I already have an account sit on every screen, so you can go straight to sign-up or log-in, and Back on either form returns to the welcome screens.
- After sign-up and each log-in, a short setup covers the sound and vibration switches, due date alerts, and adding Tickoff to your home screen. Close it with the X if you do not need it, or open it again any time from the account menu under Setup tour.
- Tickoff can be installed: add it to your phone's home screen, or install it from Chrome or Edge on a laptop, and it opens in its own window.

**Tasks**
- Add, edit, tick and untick tasks. Every tick gets a bounce, a short chime and, on phones, a small vibration. Starring a task plays a little twinkle. Clearing the last task in a list sets off confetti and a little tune. Sound and vibration each have a switch in the account menu.
- Star important tasks, set a due date (Today, Tomorrow, Next Monday or any date), add a note and break a task into subtasks.
- Drag tasks to reorder them. Done tasks move into a Completed section you can fold away or clear.
- Delete a task and Undo it from the message that appears.
- On phones, swipe a task right to tick it or left to delete it.

**Reminders**
- A due date can have a time too: tap Morning, Afternoon or Evening, or pick your own. Without one, the task is due any time that day.
- When you open Tickoff, a banner shows what's overdue, due today and due tomorrow, with a link to Planned. A task with a time counts as overdue once that time passes.
- While Tickoff is open, a task with a time gets a reminder 15 minutes before, with a soft chime.
- Turn on alerts and your device shows these too: the day's summary once a day, and each 15-minute reminder.

**Sync**
- While a list or view is open, Tickoff checks for changes every 10 seconds, and again as soon as you come back to the tab or app. Something ticked on your phone, or by someone you share a list with, shows on your laptop within seconds.

**Views and search**
- All tasks, Important and Planned show tasks from every list in one place.
- Search finds tasks by their text or note and marks the matching words.

**Also**
- Works on phones and laptops. Light, dark or follow the device, from the account menu.
- Keyboard shortcuts on a laptop: press `?` to see them all, `Ctrl` or `Cmd` + `K` to search. Phones don't show the shortcuts entry.
- Every control works from the keyboard and has a label for screen readers. Anyone with reduced motion turned on gets the app without animations.
- Automated tests run on every push (GitHub Actions).

## Stack and hosting

| Part | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, React 19, TypeScript) |
| Database | PostgreSQL ([Neon](https://neon.com) in production, through the Vercel Marketplace) |
| Local database | [PGlite](https://pglite.dev), Postgres compiled to WebAssembly, so no database install is needed to run it locally |
| Auth | Built in: bcrypt password hashes and database-backed sessions in an HttpOnly cookie |
| Email | Gmail through Nodemailer for password reset links, with [Resend](https://resend.com) as an option |
| Motion and sound | Framer Motion and CSS animations, drag and drop with dnd kit, and sounds made in the browser with Web Audio |
| Hosting | Vercel (HTTPS by default) |

## Run it locally

You need Node.js 20.6 or newer.

```bash
git clone https://github.com/adeyinkadd/tickoff.git
cd tickoff
npm install
npm run dev
```

Open http://localhost:3000 and sign up. With no `DATABASE_URL` set, data is kept in a local Postgres (PGlite) under `.data/`. Without email settings, reset links are printed in the terminal instead of emailed.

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

They cover sign-up, login, logout and the login limit, password reset, every list, task and subtask action, sharing and removing members, the All tasks, Important and Planned views, search, two devices seeing the same data, and one user trying to read or change another user's lists and tasks by editing IDs in the API (every attempt returns 404 and changes nothing). Set `BASE_URL` to test a deployed copy.

## Deploy your own copy

1. Import the repository into Vercel as a new project. No settings need changing.
2. In the project, open **Storage**, create a **Neon** Postgres database and connect it to the project. This adds `DATABASE_URL`.
3. To email reset links, add `GMAIL_USER` (a Gmail address) and `GMAIL_APP_PASSWORD` (a Google app password for it). Emails go out from that address with "Tickoff" as the sender name. `RESEND_API_KEY` also works, but Resend's test address only delivers to your own Resend inbox. Set `APP_URL` (for example `https://tickoff-lyart.vercel.app`) when you host it somewhere other than Vercel, so reset links point at your site; on Vercel the project's own domain is used.
4. Redeploy. Then create the test account on the live site:

```bash
npm run seed -- https://your-project.vercel.app
```

## How the data is kept safe

- Passwords are hashed with bcrypt (10 rounds). Plain passwords are never stored or logged.
- Session tokens are 256-bit random values. Only their SHA-256 hash is stored, and the cookie is HttpOnly, SameSite=Lax and Secure in production.
- Every database query that reads or changes a list or task checks that the signed-in user owns it or was given it, so someone else's list behaves exactly like one that doesn't exist.
- Write requests sent from another website's page are refused (Origin check), on top of the SameSite cookie.
- Login takes the same time whether or not the email exists, and the reset form gives the same answer either way, so neither reveals who has an account.
- Reset links are single-use, expire after 30 minutes and are stored only as a hash.
- No secrets are in the repository. Keys and the database URL come from the environment.

## Project structure

```
app/
  (auth)/          login, sign-up and password reset pages
  lists/           lists, a single list, views and search
  api/             JSON API: auth, lists, members, tasks, subtasks, views, search
components/        logo and illustrations
public/            app icons for the home screen
lib/
  db.ts            Postgres connection and migrations
  auth.ts          password hashing and sessions
  store.ts         every list and task query, scoped to the user
  limits.ts        login and reset rate limits
  mail.ts          reset emails through Gmail or Resend
  sound.ts         tick and all done sounds
  haptics.ts       vibration on phones
  validate.ts      input rules and error messages
migrations/        database schema, applied in order on start
proxy.ts           sends visitors without a session to /login
scripts/seed.mjs   creates the test account through the API
tests/             end-to-end API tests
docs/api.md        every API route and its responses
```

## Known issues

- Reset emails come from a Gmail address with "Tickoff" as the sender name, since a free vercel.app address can't be verified for a mail service. Gmail caps how many emails a free account can send each day.
- iPhones give a light tap instead of a vibration (Safari 18 and later), and only show alerts once Tickoff is added to the home screen.

## Team 53

| Name | Role |
| --- | --- |
| David Adeyinka | Team lead |
| George | Backend |
| Abdullah | Frontend |
| Michael | Testing |
| Victoria | Demo video |
