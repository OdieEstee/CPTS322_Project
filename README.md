# CPTS322_Project
The semester project made for CPTS 322 at WSU

# Roommate Finder

**CptS 322 — Software Design | Washington State University**

A full-stack web application designed to help students find compatible roommates based on their lifestyles, interests, and living preferences.

**Technologies:** React, TypeScript, Vite, Node.js, Express, PostgreSQL, and Docker.

---

## Quick Start

For developers who have already installed the dependencies and configured the database:

| Step | Service | Command | Directory |
|:---:|---|---|---|
| 1 | PostgreSQL | `docker compose up -d db` | `CPTS322_Project` |
| 2 | Express Backend | `npm run server` | `roommate-finder` |
| 3 | React Frontend | `npm run dev` | `roommate-finder` |

> **Note:** PostgreSQL runs in the background. Only the Express and React terminals need to remain active.

| Application | URL |
|---|---|
| Roommate Finder | http://localhost:5173/ |
| Backend Health Check | http://localhost:3001/api/health |

---

## 1. Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend user interface |
| TypeScript | Type-safe frontend development |
| Vite | Frontend development and builds |
| Node.js | JavaScript runtime |
| Express | Backend REST API |
| PostgreSQL 16 | Persistent user and roommate information |
| Docker Compose | Database container management |
| bcryptjs | Password hashing |
| Git / GitHub | Version control |

---

## 2. Installation

### Prerequisites

Before running the application, install:

| Software | Purpose | Download |
|---|---|---|
| Node.js | Run the frontend and backend | [Node.js](https://nodejs.org/) |
| Docker Desktop | Run PostgreSQL | [Docker](https://www.docker.com/products/docker-desktop/) |
| Git | Clone and manage the repository | [Git](https://git-scm.com/) |
| Visual Studio Code | Recommended development environment | [VS Code](https://code.visualstudio.com/) |

Node.js 22 is recommended for this project.

Verify the installations:

```bash
node -v
npm -v
docker --version
docker compose version
git --version
```

### Step 1 — Clone the Repository

```bash
git clone https://github.com/OdieEstee/CPTS322_Project.git
cd CPTS322_Project
```

If the latest integrated code is on the `matchcard` branch:

```bash
git switch matchcard
```

### Step 2 — Install Dependencies

From the main project directory:

```bash
npm install --prefix roommate-finder
```

This installs the packages defined in `roommate-finder/package.json`.

### Step 3 — Configure Environment Variables

Create a local environment file:

```bash
cp .env.example .env
```

Open `.env` and configure the PostgreSQL connection.

Example:

```dotenv
POSTGRES_DB=roommate_finder
POSTGRES_USER=roommate_user
POSTGRES_PASSWORD=your_local_password
POSTGRES_PORT=5432
POSTGRES_HOST=localhost
```

The settings must match your local PostgreSQL configuration.

> **Important:** Never commit `.env` or real database passwords to GitHub. Use `.env.example` to document the required variables.

---

## 3. Running the Application

The application requires three services: PostgreSQL, Express, and React.

### Terminal 1 — PostgreSQL Database ###

**Directory:** `CPTS322_Project/`

```bash
docker compose up -d db
```

Verify that the container is running:

```bash
docker ps
```

Expected container:

```text
roommate_db    Up (healthy)
```

PostgreSQL runs in detached mode, so the terminal can be reused after startup.

### Terminal 2 — Express Backend ###

**Directory:** `CPTS322_Project/roommate-finder/`

```bash
npm run server
```

Expected output:

```text
Backend running at http://localhost:3001
Connected to PostgreSQL.
```

Leave this terminal running.

### Terminal 3 — React Frontend ###

**Directory:** `CPTS322_Project/roommate-finder/`

```bash
npm run dev
```

Expected output:

```text
VITE ready
Local: http://localhost:5173/
```

Leave this terminal running.

### Service Verification

| Service | Address / Port | Expected Result |
|---|---|---|
| React Frontend | http://localhost:5173/ | Application loads |
| Express Backend | http://localhost:3001/api/health | JSON health response |
| PostgreSQL | `localhost:5432` | Successful database connection |

A successful backend health check returns:

```json
{
  "status": "ok",
  "service": "Roommate Finder backend",
  "database": "ok"
}
```

> **Note:** Opening `http://localhost:3001/` may display `Cannot GET /`. This is normal because Express serves the API, while React runs on port 5173.

---

## 4. Project Structure

```text
CPTS322_Project/
│
├── db/
│   └── init.sql
│
├── roommate-finder/
│   │
│   ├── server/
│   │   ├── server.js
│   │   └── db.js
│   │
│   ├── src/
│   │   ├── App.tsx
│   │   ├── Login.tsx
│   │   ├── Login.css
│   │   ├── Details.tsx
│   │   ├── Details.css
│   │   ├── Home.tsx
│   │   ├── Home.css
│   │   ├── MatchCard.tsx
│   │   └── MatchCard.css
│   │
│   ├── package.json
│   └── vite.config.ts
│
├── .env.example
├── .dockerignore
├── .gitignore
├── Dockerfile
├── docker-compose.yml
└── README.md
```

### File Responsibilities

| File | Description |
|---|---|
| `App.tsx` | Controls navigation between Login, Details, and Home |
| `Login.tsx` | Handles user authentication |
| `Details.tsx` | Collects and saves roommate preferences |
| `Home.tsx` | Displays the homepage and MatchCard |
| `MatchCard.tsx` | Displays roommate information and Like/Dislike buttons |
| `server.js` | Express API endpoints |
| `db.js` | PostgreSQL connection |
| `db/init.sql` | Database table definitions |
| `docker-compose.yml` | PostgreSQL container configuration |

---

## 5. Database Management

Roommate Finder uses PostgreSQL 16 running in a Docker container named `roommate_db`.

The database stores information in a persistent Docker volume, allowing records to survive ordinary container restarts.

### Database Tables

| Table | Information Stored |
|---|---|
| `users` | User IDs, emails, hashed passwords, creation dates |
| `user_details` | Names, ages, hobbies, bedtime, cleanliness, pet preferences |

### Access PostgreSQL

Run:

```bash
docker exec -it roommate_db psql -U roommate_user -d roommate_finder
```

### Useful PostgreSQL Commands

| Command | Purpose |
|---|---|
| `\dt` | List all tables |
| `SELECT id, email FROM users;` | View registered users |
| `SELECT * FROM user_details;` | View saved roommate preferences |
| `\q` | Exit PostgreSQL |

### Clear Test Data

**Warning:** The following commands permanently remove stored data. Use them only on a disposable local development database.

To delete existing users and their saved roommate details while preserving the table structure:

```sql
TRUNCATE TABLE user_details, users CASCADE;
```

To completely reset the Compose-managed database volume:

```bash
docker compose down -v
docker compose up -d db
```

A complete reset is not required for normal development. Do not delete volumes containing data you want to keep.

---

## 6. Development Commands

### Frequently Used Commands

| Command | Directory | Purpose |
|---|---|---|
| `docker compose up -d db` | Project root | Start PostgreSQL |
| `docker ps` | Any | Show running containers |
| `docker compose down` | Project root | Stop Docker Compose services |
| `npm run server` | `roommate-finder` | Start Express backend |
| `npm run dev` | `roommate-finder` | Start React frontend |
| `npm run build` | `roommate-finder` | Compile TypeScript and build frontend |
| `npm run lint` | `roommate-finder` | Run ESLint |
| `git status` | Repository | View modified files |
| `git branch --show-current` | Repository | Show current Git branch |

### Stopping the Application

To stop Express or Vite:

```text
Control + C
```

To stop PostgreSQL while keeping its persistent volume:

```bash
docker compose down
```

Do not add `-v` unless you intentionally want to remove the database volume.

---

## 7. Troubleshooting

| Problem | Possible Cause | Solution |
|---|---|---|
| `Failed to fetch` | Backend is not running | Start Express and check port 3001 |
| `Cannot GET /` | Opening the Express root URL | Open the React website at port 5173 |
| `Missing script: db:up` | No script defined in root package.json | Use `docker compose up -d db` |
| `Cannot find module './db.js'` | Missing database connection file | Check `roommate-finder/server/db.js` |
| Database connection failed | Docker stopped or incorrect credentials | Check `docker ps` and `.env` |
| TypeScript errors | Code or type mismatch | Fix the reported file and line |
| Changes not showing | Wrong Git branch or unsaved files | Check `git status` and save files |
| Port already in use | Another process is running | Stop the duplicate service |

### Confirm the Backend Is Working

Open:

http://localhost:3001/api/health

The response should contain:

```json
{
  "status": "ok",
  "database": "ok"
}
```

The actual response may include additional fields.

---

**Roommate Finder — CptS 322 | Washington State University**

## 8. Messaging


Matched users can send each other text messages from the **Messages** tab.
The tables (`sessions`, `matches`, `messages`) are in `db/messaging.sql`. The server
creates them automatically when it starts, so existing databases don't need a reset.

The matching feature isn't built yet, so make a test match by hand:

1. With `npm run dev` running, sign up two accounts in the app (for example in a normal
   window and a private window).
2. Match them:
   ```
   npm run match -- first@example.com second@example.com
   ```
3. Open **Messages** in both windows and chat. New messages show up within about 2 seconds.

Add `--unmatch` to the end of step 2 to delete the match and its messages.

**For the matching feature:** when two users match, call
`store.createMatch(userIdA, userIdB)` (in `roommate-finder/server/store.js`). That's all
messaging needs; the conversation appears in both users' Messages tab. To open a chat
from a match card, render `<Messages user={user} initialMatchId={matchId} ... />`.

**Tests:**

| Command | What it checks |
| --- | --- |
| `npm test` | Messaging rules (login required, only the two matched users can read/send, input checks). No database needed. |
| `npm run test:e2e` | A full conversation through the real server and database. Run `npm run db:up` and `npm run dev` first. It deletes the accounts it creates. |

### Moving old accounts out of `users.txt`

Accounts used to be saved in `roommate-finder/server/users.txt`. To copy them into the
database once (passwords keep working):

```
npm run db:up
npm run migrate --prefix roommate-finder
```

After that, `users.txt` isn't used anymore and can be deleted.
