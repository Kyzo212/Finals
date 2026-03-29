# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm start        # Run with node (production)
npm run dev      # Run with nodemon (auto-restart on changes)
```

Database setup — import the schema and seed data once into MySQL:
```bash
mysql -u root -p < database/scoms_db.sql
```

There are no tests and no build step. The frontend is plain HTML/CSS/JS served as static files.

## Architecture

**SCOMS** (Student Council Officer Management System) is a Node.js/Express REST API backend with a plain HTML frontend — no framework, no bundler.

### Request flow

1. All static pages are served from `public/` via `express.static`
2. `public/index.html` is the login page; authenticated pages live in `public/pages/`
3. All data operations go through `/api/*` routes which return JSON
4. The catch-all `app.get('*')` fallback serves `index.html` for any unmatched route (client-side navigation)

### Key files

| File | Purpose |
|---|---|
| `server.js` | Entry point — mounts middleware, routes, static serving |
| `config/db.js` | mysql2 connection pool (host: localhost, db: scoms_db, user: root, password: admin123) |
| `middleware/auth.js` | `requireLogin` (session check) and `requireAdmin` (role=Admin check) |
| `database/scoms_db.sql` | Full schema + seed data including default admin user |

### Authentication

Session-based via `express-session`. Sessions are stored in memory (no persistent store). Session variables set on login: `userId`, `username`, `fullName`, `role` (`Admin` or `Staff`).

Default seed credentials: **username:** `admin` / **password:** `admin123`

### Database schema (core relationships)

- `organizations` → has many `officers` and `activities` (via `org_id`)
- `academic_years` → scopes `officers`, `activities` (via `ay_id`); `is_current` flag marks active semester
- `activities` → has many `budget_requests`
- `officers` → has many `budget_requests` (as requester) and `accountability_logs`
- `users` — system login accounts, separate from `officers`

### Route map

| Prefix | File |
|---|---|
| `/api/auth` | `routes/auth.js` — login, logout, `/me` |
| `/api/organizations` | `routes/organizations.js` |
| `/api/academic-years` | `routes/academic_years.js` |
| `/api/officers` | `routes/officers.js` |
| `/api/activities` | `routes/activities.js` |
| `/api/budget` | `routes/budget.js` |
| `/api/accountability` | `routes/accountability.js` |
| `/api/users` | `routes/users.js` |

All route handlers use `await db.execute(sql, params)` with parameterized queries against the shared pool from `config/db.js`.
