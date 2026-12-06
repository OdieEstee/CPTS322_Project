# Roommate Finder

**CptS 322 — Software Design | Washington State University**

A full-stack web app that helps students find compatible roommates. Users sign up, describe
their lifestyle, swipe through other students (Like / Dislike), and chat once they match.

**Built with:** React + TypeScript + Vite (frontend), Node.js + Express (backend),
PostgreSQL 16 in Docker (database).

---

## ⚡ Quick Start — already set up?

If you've run the project before (packages installed, `.env` file created), this is all you need.
Run everything from the `CPTS322_Project` folder, with **Docker Desktop open**:

```bash
git pull                 # get your teammates' latest changes
npm run db:up            # start the database (keeps running in the background)
npm run dev              # start the backend + frontend (leave this running)
```

Then open **http://localhost:5173**.

> If `git pull` brought in new packages, run `npm install && npm install --prefix roommate-finder` first.
> Want people to swipe on? Run `npm run seed` (see [Demo roommates](#demo-roommates)).

**First time here?** Follow [First-Time Setup](#first-time-setup) below instead.

---

## Contents

1. [What the App Does](#what-the-app-does)
2. [First-Time Setup](#first-time-setup)
3. [Using the App](#using-the-app)
4. [Everyday Commands](#everyday-commands)
5. [Tests](#tests)
6. [Project Structure](#project-structure)
7. [Database](#database)
8. [API Reference](#api-reference)
9. [Troubleshooting](#troubleshooting)
10. [Working as a Team (Git)](#working-as-a-team-git)

---

## What the App Does

```text
Log In / Sign Up
      │
      ├── New user ──────► My Details (name, age, hobbies, bedtime, cleanliness, pets)
      │                          │
      ▼                          ▼
Home ◄───────────────────────────┘
  │   One roommate at a time, best match first
  │   Like ► card slides right     Dislike ◄ card slides left
  │
  ├── Both people Liked each other ──► "It's a match!" ──► Messages (chat)
  │
  └── Everyone seen ──► "You've searched through all current users!"
```

Returning users who already saved their details go straight to Home. The top bar switches
between **Home**, **My Details** and **Messages**, and has a **Log out** button.

---

## First-Time Setup

Do these steps once on a new computer. Every command runs in a terminal
(on Mac: the Terminal app, or the terminal inside VS Code).

### Step 1 — Install the tools

| Tool | Why it's needed | Download |
|---|---|---|
| **Node.js 22 (LTS) or newer** | Runs the frontend and backend | [nodejs.org](https://nodejs.org/) |
| **Docker Desktop** | Runs the PostgreSQL database, so you don't install PostgreSQL yourself | [docker.com](https://www.docker.com/products/docker-desktop/) |
| **Git** | Downloads the code and shares changes | [git-scm.com](https://git-scm.com/) |
| VS Code *(optional)* | Recommended editor | [code.visualstudio.com](https://code.visualstudio.com/) |

Check they're installed (each should print a version number):

```bash
node -v              # v22.x or newer
npm -v
docker --version
git --version
```

### Step 2 — Download the project

```bash
git clone https://github.com/OdieEstee/CPTS322_Project.git
cd CPTS322_Project
```

All the commands below are run from this `CPTS322_Project` folder.

### Step 3 — Create your settings file

```bash
cp .env.example .env
```

This copies the template into `.env`, which holds the database name, user and password. The
defaults work for local development, so you don't need to edit it. `.env` is never uploaded to
GitHub.

> If you already have PostgreSQL installed on your computer, port 5432 may be taken. In that
> case open `.env` and change `POSTGRES_PORT=5432` to `POSTGRES_PORT=5433`.

### Step 4 — Install the packages

```bash
npm install
npm install --prefix roommate-finder
```

The first command installs the tool that starts the frontend and backend together; the second
installs the app's own packages (React, Express, etc.). This can take a minute.

### Step 5 — Start the database

Open **Docker Desktop** and wait until it says it's running. Then:

```bash
npm run db:up
```

The first time, Docker downloads PostgreSQL and creates all the tables automatically
(from the files in `db/`). Check it's up:

```bash
docker ps
```

You should see a container named `roommate_db` with status `Up (healthy)`.

### Step 6 — Start the app

```bash
npm run dev
```

This starts both parts in one terminal. Leave it running. You should see:

```text
[EXPRESS] Backend running at http://localhost:3001
[EXPRESS] Connected to PostgreSQL.
[EXPRESS] Messaging tables are ready.
[EXPRESS] Matching tables are ready.
[REACT]   ➜  Local:   http://localhost:5173/
```

### Step 7 — Open the app

Go to **http://localhost:5173**, click **Sign Up**, create an account (password: 8+ characters),
and fill in **My Details**.

### Step 8 — Add demo roommates (recommended)

A new database has no other users, so there's no one to swipe on. In a **second terminal**
(also in `CPTS322_Project`):

```bash
npm run seed
```

#### Demo roommates

`npm run seed` adds 8 demo roommates (Alex, Jordan, Sam, Taylor, Morgan, Casey, Riley, Jamie).
Each can log in with `<name>@demo.roommate` and the password `demo-password`,
for example `alex@demo.roommate`. Running it again is harmless.

To try matching and messaging right away, make every demo roommate Like **you** first:

```bash
npm run seed -- --like-me you@example.com
```

Now any demo roommate you Like on Home becomes an instant match.

---

## Using the App

| Page | What you can do |
|---|---|
| **Log In / Sign Up** | Create an account or log in. Passwords are hashed with bcrypt and never stored as plain text. |
| **My Details** | Your name, age (18+), hobbies, bedtime, cleanliness and pet preferences. Saving takes you to Home. |
| **Home** | See one roommate at a time with a **% Match** score. **Like** (or the → key) or **Dislike** (or ←). Your choices are listed under **Your picks**. |
| **Messages** | Chat with anyone you've matched with. New messages appear within about 2 seconds. |

**How matching works**

- Every Like and Dislike is saved, so people you've already seen don't come back after you log out.
- When two people Like each other, it's a **match**: Home shows *"It's a match!"* with a
  **Send a message** button, and the chat appears in **Messages** for both people.
- When you've seen everyone, Home says *"You've searched through all current users!"* with a
  count of your likes, passes and matches. **See the ones you passed on again** brings back the
  people you disliked.
- Only users who have saved their details are shown. The **% Match** score compares cleanliness,
  bedtime, pets and shared hobbies, and appears once you've saved your own details.

**Testing with two real accounts:** open the app in a normal window and a private window, sign
up two accounts, and have each Like the other.

---

## Everyday Commands

Run these from the `CPTS322_Project` folder.

| Command | What it does |
|---|---|
| `npm run db:up` | Start the database |
| `npm run dev` | Start the backend and frontend together |
| `npm run seed` | Add the demo roommates |
| `npm run match -- a@x.com b@x.com` | Make two accounts a match by hand (`--unmatch` to undo) |
| `npm test` | Run the automated tests |
| `npm run db:down` | Stop the database (your data is kept) |
| `npm run db:reset` | ⚠️ **Delete all data** and rebuild the tables |

**Stopping the app:** press **Ctrl + C** in the terminal running `npm run dev`, then
`npm run db:down` if you also want to stop the database.

**Running the parts separately** (useful when debugging), each in its own terminal:

```bash
npm run server --prefix roommate-finder   # backend only  (port 3001)
npm run dev --prefix roommate-finder      # frontend only (port 5173)
```

**Checking code** (from the `roommate-finder` folder): `npm run lint` checks style, and
`npm run build` checks TypeScript and builds the production frontend.

---

## Tests

| Command | What it checks |
|---|---|
| `npm test` | Login tokens, messaging (only matched users can chat) and matching (mutual Likes make a match, already-seen people are skipped, input checks). Doesn't need the database. |
| `npm run test:e2e` | A full conversation through the real server and database. Run `npm run db:up` and `npm run dev` first. It deletes the accounts it creates. |

---

## Project Structure

```text
CPTS322_Project/
├── db/                          Database tables (Docker runs these on first start)
│   ├── init.sql                 users, user_details
│   ├── matching.sql             swipes (Likes and Dislikes)
│   └── messaging.sql            sessions, matches, messages
│
├── roommate-finder/
│   ├── server/                  Express backend (port 3001)
│   │   ├── server.js            Starts the server; sign up, log in, details routes
│   │   ├── db.js                Connects to PostgreSQL using .env
│   │   ├── auth.js              Login tokens and log out
│   │   ├── matching.js          Like / Dislike routes
│   │   ├── compatibility.js     The "% Match" score
│   │   ├── messaging.js         Chat routes
│   │   ├── store.js             Database queries for sessions, swipes, matches, messages
│   │   ├── memory-store.js      In-memory copy of store.js, used by the tests
│   │   ├── seed-demo-users.js   npm run seed
│   │   ├── match-users.js       npm run match
│   │   ├── migrate-users-txt.js One-time import of old users.txt accounts
│   │   └── tests/               Automated tests
│   │
│   ├── src/                     React frontend (port 5173)
│   │   ├── App.tsx              Page flow and the top bar
│   │   ├── Login.tsx            Log in / sign up
│   │   ├── Details.tsx          My Details form
│   │   ├── Home.tsx             Swiping, matches, "Your picks"
│   │   ├── MatchCard.tsx        One roommate's card with Like / Dislike
│   │   ├── Messages.tsx         Chat
│   │   ├── api.ts               Sends requests with the login token
│   │   └── *.css                Styles for each page
│   │
│   └── package.json             App packages and scripts
│
├── .env.example                 Template for .env (database settings)
├── docker-compose.yml           The PostgreSQL container
├── Dockerfile                   Builds the app into one container (optional)
└── package.json                 Shortcuts: db:up, dev, seed, test, ...
```

---

## Database

PostgreSQL 16 runs in a Docker container named `roommate_db`. Data is kept in a Docker volume,
so it survives restarts and `npm run db:down`. Only `npm run db:reset` deletes it.

| Table | What it stores |
|---|---|
| `users` | Accounts: id, email, hashed password |
| `user_details` | Name, age, hobbies, bedtime, cleanliness, pets |
| `swipes` | Every Like and Dislike: who decided, about whom, and which way |
| `matches` | Pairs of users who Liked each other |
| `messages` | Chat messages inside a match |
| `sessions` | Login tokens (stored only as hashes) |

New tables are created automatically when the server starts, so pulling a teammate's changes
never requires a reset. If you change `db/init.sql` itself, run `npm run db:reset` so it runs again.

**Looking inside the database:**

```bash
docker exec -it roommate_db psql -U roommate_user -d roommate_finder
```

| Command | Purpose |
|---|---|
| `\dt` | List all tables |
| `SELECT id, email FROM users;` | See accounts |
| `SELECT * FROM user_details;` | See saved details |
| `SELECT * FROM swipes;` | See Likes (`t`) and Dislikes (`f`) |
| `\q` | Exit |

**Clearing test data** (permanently deletes accounts, details, swipes, matches and messages,
but keeps the tables):

```sql
TRUNCATE TABLE users CASCADE;
```

**Old `users.txt` accounts:** accounts used to be saved in `roommate-finder/server/users.txt`.
To copy them into the database once (passwords keep working): `npm run db:up`, then
`npm run migrate --prefix roommate-finder`.

---

## API Reference

The backend runs at `http://localhost:3001`. Routes marked 🔒 need the login token
(`Authorization: Bearer <token>`), which sign up and log in return.

| Method & route | Purpose |
|---|---|
| `POST /api/signup` | Create an account → `{ user, token }` |
| `POST /api/login` | Log in → `{ user, token }` |
| `POST /api/logout` 🔒 | End the session |
| `GET /api/details/:userId` | Load a user's details |
| `PUT /api/details/:userId` | Save a user's details |
| `GET /api/candidates` 🔒 | People not yet liked or disliked, best match first |
| `POST /api/swipes` 🔒 | Save a decision: `{ "targetId": "<user id>", "liked": true }` → `{ matched, matchId }` |
| `GET /api/swipes` 🔒 | Everyone you've liked or disliked |
| `DELETE /api/swipes/passed` 🔒 | Forget your Dislikes so those people show up again |
| `GET /api/matches` 🔒 | Your matches, each with the latest message |
| `GET /api/matches/:id/messages` 🔒 | Messages in a match (`?after=`, `?before=`, `?limit=`) |
| `POST /api/matches/:id/messages` 🔒 | Send a message: `{ "body": "Hi!" }` |
| `GET /api/health` | Checks the backend and database → `{ "status": "ok", "database": "ok" }` |

Opening `http://localhost:3001/` shows `Cannot GET /`. That's normal: the backend only serves
the API; the website is on port 5173.

---

## Troubleshooting

| Problem | Likely cause | Fix |
|---|---|---|
| **"Failed to fetch"** when logging in | The backend isn't running | Check the `npm run dev` terminal for `[EXPRESS] Backend running`. Open http://localhost:3001/api/health to confirm. |
| `Port 3001 is already in use` | An older copy of the app is still running | Press Ctrl + C in its terminal (or close old terminal tabs), then `npm run dev` again. Last resort on Mac: `kill $(lsof -t -i :3001 -i :5173)` |
| `Port 5173 is in use, trying another one...` | Same as above | Harmless, the app opens on 5174 instead, but stopping the old copy keeps things tidy |
| `Could not connect to PostgreSQL` | Docker Desktop is closed or the database isn't started | Open Docker Desktop, run `npm run db:up`, check `docker ps` |
| `No .env file found` | Step 3 was skipped | `cp .env.example .env` |
| `password authentication failed` | `.env` was changed after the database was created | Put the old values back, or `npm run db:reset` (deletes all data) |
| `Cannot find module ...` / `concurrently: command not found` | Packages aren't installed | `npm install && npm install --prefix roommate-finder` |
| Home says no one is left right away | No other users have saved details | `npm run seed` |
| No **% Match** on cards | You haven't saved your own details | Fill in **My Details** |
| Changes not showing | Wrong branch or unsaved files | `git status`, `git branch --show-current`, save your files |

---

## Working as a Team (Git)

`main` always holds the working, combined app. Build new features on their own branch and merge
them into `main` when they work.

```bash
git switch main
git pull                          # start from the latest main
git switch -c my-feature          # new branch for your work
# ...make changes...
git add -A
git commit -m "Describe the change"
git push -u origin my-feature     # then open a pull request on GitHub
```

After a teammate's changes are merged, `git switch main` and `git pull` to get them.
Never commit `.env`.

---

**Roommate Finder — CptS 322 | Washington State University**
