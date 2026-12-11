# Roommate Finder

**CptS 322 — Software Design | Washington State University**

A full-stack web app that helps students find compatible roommates. Users sign up, describe
their lifestyle, swipe through other students (Like / Pass), and chat once they match.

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
9. [Hosting a Live Demo](#hosting-a-live-demo)
10. [Troubleshooting](#troubleshooting)
11. [Working as a Team (Git)](#working-as-a-team-git)

---

## What the App Does

```text
Log In / Sign Up
      │
      ├── New user ──────► My Details (name, age, hobbies, bedtime, cleanliness, pets, has a pet)
      │                          │
      ▼                          ▼
Home ◄───────────────────────────┘
  │   One roommate at a time, best match first
  │   Like ► card slides right     Pass ◄ card slides left
  │
  ├── Both people Liked each other ──► "It's a match!" ──► Messages (chat)
  │
  └── Everyone seen ──► "You've searched through all current users!"
```

Returning users who already saved their details go straight to Home. The top bar switches
between **Home**, **My Details** and **Messages**, and has a **Log out** button.

---

## First-Time Setup

Every command runs in a terminal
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
| **My Details** | Your name, age (18+), hobbies, bedtime, cleanliness, whether you're okay living with a roommate's pet, and an **I have a pet** checkbox. Saving takes you to Home. |
| **Home** | See one roommate at a time with a **% Match** score. **Like** (or the → key) or **Pass** (or ←). Your choices are listed under **Your picks**. |
| **Messages** | Chat with anyone you've matched with. New messages appear within about 2 seconds. |

**How matching works**

- Every Like and Pass is saved, so people you've already seen don't come back after you log out.
- When two people Like each other, it's a **match**: Home shows *"It's a match!"* with a
  **Send a message** button, and the chat appears in **Messages** for both people. The person
  who liked first gets the same banner within a few seconds (Home re-checks automatically).
- When you've seen everyone, Home says *"You're all caught up"* with a count of your likes,
  passes and matches. New people appear on their own as they join, and **See the ones you passed
  on again** brings back the people you passed on.
- Only users who have saved their details are shown. The **% Match** score compares cleanliness,
  bedtime, pets and shared hobbies, and appears once you've saved your own details. For pets,
  what counts is whether either person *has* a pet and how the other feels about it: two people
  with no pets always agree. Cards of people with a pet show a **🐾 Has a pet** badge.

**Testing with two real accounts:** open the app in two browser tabs. Each tab keeps its own
login (refreshing a tab keeps you logged in), so sign up a different account in each, fill in
My Details in both, and have each Like the other. `npm test` runs this same flow automatically
(`server/tests/two-accounts.test.js`).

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
│   ├── matching.sql             swipes (Likes and Passes)
│   └── messaging.sql            sessions, matches, messages
│
├── roommate-finder/
│   ├── server/                  Express backend (port 3001)
│   │   ├── server.js            Starts the server and plugs in the routes below
│   │   ├── db.js                Connects to PostgreSQL using .env
│   │   ├── auth.js              Sign up, log in, log out, login tokens
│   │   ├── details.js           My Details routes
│   │   ├── matching.js          Like / Pass routes
│   │   ├── compatibility.js     The "% Match" score
│   │   ├── messaging.js         Chat routes
│   │   ├── store.js             Every database query
│   │   ├── memory-store.js      In-memory copy of store.js, used by the tests
│   │   ├── validate.js          Input checks shared by the routes
│   │   ├── rate-limit.js        Locks an email after 10 wrong passwords (15 min)
│   │   ├── seed-demo-users.js   npm run seed
│   │   ├── match-users.js       npm run match
│   │   └── tests/               Automated tests
│   │
│   ├── src/                     React frontend (port 5173)
│   │   ├── App.tsx              Page flow and the top bar
│   │   ├── Login.tsx            Log in / sign up
│   │   ├── Details.tsx          My Details form
│   │   ├── Home.tsx             Swiping, matches, "Your picks"
│   │   ├── MatchCard.tsx        One roommate's card with Like / Pass
│   │   ├── Messages.tsx         Chat
│   │   ├── api.ts               Every request to the backend, plus shared types
│   │   ├── labels.ts            Readable text for saved values ("very-clean" -> "Very clean")
│   │   ├── index.css            Shared colors, buttons, forms and cards
│   │   └── *.css                Styles for each page
│   │
│   └── package.json             App packages and scripts
│
├── .env.example                 Template for .env (database settings)
├── docker-compose.yml           The PostgreSQL container
├── Dockerfile                   Builds the website + API into one container (for hosting)
├── Caddyfile                    HTTPS in front of the app when hosting
└── package.json                 Shortcuts: db:up, dev, seed, test, ...
```

---

## Database

PostgreSQL 16 runs in a Docker container named `roommate_db`. Data is kept in a Docker volume,
so it survives restarts and `npm run db:down`. Only `npm run db:reset` deletes it.

| Table | What it stores |
|---|---|
| `users` | Accounts: id, email, hashed password |
| `user_details` | Name, age, hobbies, bedtime, cleanliness, pets (okay with a roommate's pet), has_pet |
| `swipes` | Every Like and Pass: who decided, about whom, and which way |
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
| `SELECT * FROM swipes;` | See Likes (`t`) and Passes (`f`) |
| `\q` | Exit |

**Clearing test data** (permanently deletes accounts, details, swipes, matches and messages,
but keeps the tables):

```sql
TRUNCATE TABLE users CASCADE;
```

---

## API Reference

The backend runs at `http://localhost:3001`. Routes marked 🔒 need the login token
(`Authorization: Bearer <token>`), which sign up and log in return.

| Method & route | Purpose |
|---|---|
| `POST /api/signup` | Create an account → `{ user, token }` |
| `POST /api/login` | Log in → `{ user, token }` |
| `POST /api/logout` 🔒 | End the session |
| `GET /api/details` 🔒 | Load your details |
| `PUT /api/details` 🔒 | Save your details |
| `GET /api/candidates` 🔒 | People not yet liked or passed on, best match first |
| `POST /api/swipes` 🔒 | Save a decision: `{ "targetId": "<user id>", "liked": true }` → `{ matched, matchId }` |
| `GET /api/swipes` 🔒 | Everyone you've liked or passed on |
| `DELETE /api/swipes/passed` 🔒 | Forget your passes so those people show up again |
| `GET /api/matches` 🔒 | Your matches, each with the latest message |
| `GET /api/matches/:id/messages` 🔒 | Messages in a match (`?after=`, `?before=`, `?limit=`) |
| `POST /api/matches/:id/messages` 🔒 | Send a message: `{ "body": "Hi!" }` |
| `GET /api/health` | Checks the backend and database → `{ "status": "ok", "database": "ok" }` |

During development, open the website on port 5173, not 3001. Vite forwards every `/api/...`
request to the backend (see `vite.config.ts`), so the frontend uses the same `/api/...` paths
locally and when hosted. (`http://localhost:3001/` shows `Cannot GET /` until you run
`npm run build`; after that, the backend serves the built website too, which is how hosting works.)

---

## Hosting a Live Demo

This puts the app on a cloud server so an audience can sign up and swipe on each other from
their own phones and laptops. It runs three containers on one machine: PostgreSQL, the app
(website + API), and [Caddy](https://caddyserver.com), which adds HTTPS automatically.

> This setup is meant for a class demo, not real users: there's one server, no backups, no
> email verification, and no way to block or report someone.

**1. Create a server.** Any Linux machine with a public IP works. On AWS: launch an **EC2**
instance (Ubuntu, **t3.small**; the 1 GB t3.micro can run out of memory while building).
In its **security group**, allow inbound **SSH (22)**, **HTTP (80)** and **HTTPS (443)**,
and nothing else.

**2. Install Docker and get the code** (SSH into the server first):

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER && newgrp docker
git clone https://github.com/OdieEstee/CPTS322_Project.git
cd CPTS322_Project
cp .env.example .env
```

**3. Edit `.env`** (`nano .env`):
- Set `POSTGRES_PASSWORD` to something long and random.
- Set `SITE_ADDRESS` to the address people will type. No domain? Use the server's public IP
  with dashes plus `.sslip.io`: for IP `3.91.12.34`, use `3-91-12-34.sslip.io`.

**4. Start everything:**

```bash
docker compose --profile app up -d --build
```

The first build takes a few minutes. Then open `https://<your SITE_ADDRESS>`. The first visit
can take about 10 seconds while Caddy gets the certificate.

**5. Optional: add demo roommates** so early visitors have someone to swipe on:

```bash
docker compose exec app node server/seed-demo-users.js
```

| Task | Command (in `CPTS322_Project` on the server) |
|---|---|
| See logs | `docker compose --profile app logs -f app` |
| Deploy new code | `git pull && docker compose --profile app up -d --build` |
| Wipe all accounts after the demo | `docker compose exec db psql -U roommate_user -d roommate_finder -c "TRUNCATE users CASCADE;"` |
| Stop everything | `docker compose --profile app down` |

When the demo is over, **terminate the EC2 instance** so it stops costing money.

**Tips for the demo:** put the address in a QR code on a slide. Everyone needs to fill in My
Details before they show up on other people's cards. Each browser tab keeps its own login, so you
can run two accounts side by side on the projector to show a match happening.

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
