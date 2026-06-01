# Arthy — Learning & Portfolio Tracker

A personal learning dashboard and portfolio builder for **Arthy** — tracking courses, projects, weekly plans, reflections, and university preparation over an 8-year journey.

## Features

- **Dashboard** — Level, XP, portfolio readiness score, badges
- **Learning Roadmap** — Step-by-step goals across Math, English, Coding, AI, Science, Life Skills
- **Courses** — Full CRUD: add, edit, delete, track progress, mark complete
- **Portfolio Builder** — Add projects with evidence, skills, outcomes, reflections
- **Weekly Planner** — Task management with XP rewards
- **Reflection Journal** — Prompted reflections that build portfolio evidence
- **University Prep** — Target universities, gap analysis, requirements
- **XP & Badges** — Gamification system with levels and earned badges
- **Export** — Download all data as JSON for backup

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML + Tailwind CSS + Vanilla JavaScript |
| Hosting | Cloudflare Pages |
| API | Cloudflare Workers |
| Database | Cloudflare D1 (SQLite) |
| Source | GitHub |

## Quick Start (Demo Mode)

No setup needed — just open `index.html` in a browser. All data is saved to localStorage.

```
# Serve locally
npx serve .
# Then open http://localhost:3000
```

---

## Full Deployment Guide

### Prerequisites

```bash
npm install -g wrangler
wrangler login
```

### Step 1 — Clone & Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit — Arthy Learning"
# Create repo on GitHub, then:
git remote add origin https://github.com/YOUR_USERNAME/arthy-learning.git
git push -u origin main
```

### Step 2 — Create Cloudflare D1 Database

```bash
wrangler d1 create arthy-db
```

Copy the `database_id` from the output and paste it into `wrangler.toml`:

```toml
[[d1_databases]]
binding = "DB"
database_name = "arthy-db"
database_id = "PASTE_YOUR_ID_HERE"
```

### Step 3 — Run Database Migrations

```bash
# Remote (production)
npm run db:init
npm run db:seed

# Local development only
npm run db:init:local
npm run db:seed:local
```

### Step 4 — Set Admin Secret (write protection)

```bash
wrangler secret put ADMIN_SECRET
# Enter a strong password when prompted
```

Then in `index.html`, add your secret to localStorage (one time, in browser console):
```js
localStorage.setItem('arthy_admin_secret', 'YOUR_SECRET_HERE')
```

### Step 5 — Deploy the Worker API

```bash
npm run deploy:worker
```

Note the Worker URL (e.g., `https://arthy-learning-api.YOUR_NAME.workers.dev`).

### Step 6 — Set API Base URL in Frontend

Edit `index.html` — find this line and update it:

```html
<script>window.API_BASE = 'https://arthy-learning-api.YOUR_NAME.workers.dev';</script>
```

### Step 7 — Deploy Frontend to Cloudflare Pages

**Option A — Via GitHub (recommended):**
1. Go to [Cloudflare Pages](https://pages.cloudflare.com/)
2. Connect your GitHub repo
3. Build settings: no build command, output directory = `.`
4. Deploy

**Option B — Direct deploy:**
```bash
npm run deploy:pages
```

### Step 8 — Test Everything

```
✅ Open the Pages URL
✅ Add a course → check it appears
✅ Mark course complete → check XP increases
✅ Add a portfolio item → check badge unlocks
✅ Write a reflection → check journal saves
✅ Export data → check JSON downloads
```

---

## Project Structure

```
arthy-learning/
├── index.html          # Main SPA — all sections, navigation, modals
├── app.js              # All frontend JS — state, rendering, CRUD, XP
├── worker/
│   └── index.js        # Cloudflare Worker REST API
├── schema.sql          # D1 database schema (run once)
├── seed.sql            # Sample data — courses, roadmap, universities
├── wrangler.toml       # Cloudflare configuration
├── package.json        # npm scripts
├── scripts/
│   └── check-links.js  # Link validator for course URLs
└── README.md
```

---

## How Data is Saved

### Demo Mode (no API configured)
- All data is stored in **localStorage** in the browser
- No backend needed — works offline
- Data is per-browser — not shared between devices

### Production Mode (Worker + D1 deployed)
- Frontend sends API requests to the Cloudflare Worker
- Worker validates requests (ADMIN_SECRET header)
- Worker queries Cloudflare D1 (SQLite database)
- Data persists permanently in the database

### Switching Modes
Set `window.API_BASE` in `index.html`:
```html
<!-- Demo mode (localStorage): -->
<script>window.API_BASE = '';</script>

<!-- Production mode: -->
<script>window.API_BASE = 'https://arthy-learning-api.yourname.workers.dev';</script>
```

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| GET/PUT | `/api/profile` | Student profile |
| GET/POST | `/api/courses` | List / create courses |
| PUT/DELETE | `/api/courses/:id` | Update / delete course |
| GET/POST | `/api/portfolio` | List / create portfolio items |
| PUT/DELETE | `/api/portfolio/:id` | Update / delete item |
| GET/POST | `/api/tasks` | List / create tasks |
| PUT/DELETE | `/api/tasks/:id` | Update / delete task |
| GET/POST | `/api/journal` | List / create reflections |
| DELETE | `/api/journal/:id` | Delete entry |
| GET | `/api/roadmap` | List roadmap goals |
| PUT | `/api/roadmap/:id` | Update goal status |
| GET/POST | `/api/universities` | List / add targets |
| PUT/DELETE | `/api/universities/:id` | Update / delete target |
| GET | `/api/stats` | Dashboard stats |
| GET | `/api/export` | Full data export as JSON |

---

## Checking Course Links

Run the link validator to find broken or redirected URLs:

```bash
node scripts/check-links.js
```

Output shows:
- ✅ OK — link is live and working
- ↪️ REDIRECT — link redirects (still works, but update URL if needed)
- ❌ BROKEN — link returns 4xx/5xx (replace it)
- ⏱️ TIMEOUT — server took too long (check manually)

---

## XP System

| Action | XP Earned |
|---|---|
| Complete a course | 50–300 XP (set per course) |
| Add portfolio item | 100 XP (default) |
| Add reflection | 30–50 XP |
| Complete a task | 20 XP (default) |
| Portfolio item with evidence | +20 XP bonus |

### Levels

| Level | Name | XP Required |
|---|---|---|
| 1 | Explorer | 0 |
| 2 | Builder | 200 |
| 3 | Problem Solver | 500 |
| 4 | Creator | 1,000 |
| 5 | Future Scholar | 2,000 |

---

## Security Notes

- `ADMIN_SECRET` is set via Cloudflare Secrets (never in code)
- Frontend sends the secret as `Authorization: Bearer <secret>` header
- For Phase 2, consider adding Cloudflare Access for full protection
- Never commit `.env` or secrets to GitHub
- The `wrangler.toml` does NOT contain the secret

---

## Updating Course Links

1. Find broken links: `node scripts/check-links.js`
2. Update the URL in `seed.sql` (for new installs) or directly in the app UI
3. For database fixes: `wrangler d1 execute arthy-db --command="UPDATE courses SET url='...' WHERE id='...'" --remote`

---

## Phase 2 Roadmap

- [ ] Cloudflare Access authentication (proper login)
- [ ] File uploads via Cloudflare R2 (certificates, images)
- [ ] Monthly review report generator
- [ ] Mobile PWA (offline support)
- [ ] Parent dashboard view (read-only)
- [ ] Import JSON backup

---

Built for Arthy — a student building their future, one step at a time. 🚀
