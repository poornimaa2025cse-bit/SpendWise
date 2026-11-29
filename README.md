# SpendWise – Personal Expense Tracker and Financial Management System

Record income and expenses, set monthly budgets, track savings goals and download financial reports.

**Stack:** React + Vite, Tailwind CSS, Recharts, Axios, Lucide icons · Node.js + Express REST API · MongoDB + Mongoose · JWT authentication with bcrypt password hashing (`bcryptjs`, a pure-JavaScript bcrypt that needs no compiler).

## 1. Prerequisites

- Node.js **20 or newer** (`node -v`)
- MongoDB: a local server, Docker, or a free MongoDB Atlas cluster (not needed for demo mode)

## 2. Quick start in demo mode (no database)

Run these in the `spendwise` folder:

```bash
npm run install:all
npm run demo
```

Open <http://localhost:5173> and log in with `demo@spendwise.local` / `Demo@1234`.

> **Demo mode does not save anything.** Data (including sample records) is held in memory and is lost when the server restarts. A yellow banner is shown on every screen.

## 3. Full setup with MongoDB

### Step 1 – Get a database (choose one)

| Option | What to do | `MONGODB_URI` |
|---|---|---|
| Local | Install MongoDB Community Server and start it | `mongodb://127.0.0.1:27017/spendwise` |
| Docker | `docker compose up -d` in this folder | `mongodb://127.0.0.1:27017/spendwise` |
| Atlas | Create a free cluster and a database user, allow your IP under *Network Access*, then copy the *Drivers* connection string and add `/spendwise` before the `?` | `mongodb+srv://USER:PASSWORD@CLUSTER/spendwise?retryWrites=true&w=majority` |

If an Atlas password contains characters such as `@ : / #`, URL-encode them.

### Step 2 – Install and configure

```bash
npm run install:all
npm run setup          # creates backend/.env with a random JWT secret
```

Edit `backend/.env` if your `MONGODB_URI` differs from the default.

### Step 3 – Run

```bash
npm run dev
```

- Frontend: <http://localhost:5173>
- API health check: <http://localhost:5000/api/health> (`"demoMode": false` means data is being saved)

Register a new account; there is no demo user in database mode.

Prefer two terminals? Run `npm run dev` inside `backend/` and again inside `frontend/`.

## 4. Production build

```bash
npm run build          # creates frontend/dist
npm start              # Express serves the API and the built app on port 5000
```

Set `NODE_ENV=production`, a strong `JWT_SECRET`, serve over HTTPS, and set `CLIENT_ORIGIN` if the frontend is on another domain.

## 5. Environment variables

| File | Variable | Purpose |
|---|---|---|
| backend/.env | `PORT` | API port (default 5000) |
| backend/.env | `MONGODB_URI` | MongoDB connection string |
| backend/.env | `JWT_SECRET` | At least 32 random characters |
| backend/.env | `JWT_EXPIRES_IN` | Token lifetime (default `7d`) |
| backend/.env | `CLIENT_ORIGIN` | Allowed frontend origins, comma separated |
| backend/.env | `DEMO_MODE` | `true` runs without a database |
| frontend/.env | `API_PROXY_TARGET` | Dev proxy target (default `http://localhost:5000`) |
| frontend/.env | `VITE_API_URL` | API URL when hosted separately |

## 6. Tests

```bash
npm test               # business rules, validation and API flow (in-memory storage)
npm run test:mongo     # the same API flow against a real MongoDB
```

`test:mongo` uses the database `spendwise_test` on localhost and **empties it**. For another server set `MONGODB_TEST_URI` (the database name must contain `test`).

## 7. Architecture

```
User → React frontend → Express REST API → Authentication and validation
     → Business logic → MongoDB → API response → React dashboard
```

```
spendwise/
├── backend/
│   ├── src/
│   │   ├── server.js, app.js, constants.js
│   │   ├── config/         environment and database connection
│   │   ├── models/         User, Transaction, Budget, SavingsGoal
│   │   ├── repositories/   MongoDB storage and demo-mode memory storage
│   │   ├── middleware/     JWT auth, security headers, rate limit, errors
│   │   ├── validators/     input validation
│   │   ├── services/       calculations, CSV, PDF, demo data
│   │   ├── controllers/    request handlers
│   │   └── routes/         REST routes
│   ├── scripts/            .env generator
│   └── tests/
├── frontend/
│   └── src/
│       ├── api/            Axios client and services
│       ├── components/     layout, ui, charts, transactions, budgets
│       ├── context/        authentication and notifications
│       ├── hooks/          data loading and forms
│       ├── pages/          one file per screen
│       └── utils/
├── scripts/dev.mjs         starts both servers
└── docker-compose.yml      optional MongoDB
```

## 8. REST API

All routes start with `/api`. Everything except health, register and login needs `Authorization: Bearer <token>`.

| Method | Route | Description |
|---|---|---|
| GET | `/health` | Server status and demo flag |
| POST | `/auth/register` | `{ name, email, password }` |
| POST | `/auth/login` | `{ email, password }` |
| GET | `/auth/me` | Current profile |
| PUT | `/auth/profile` | `{ name, email, currency }` |
| PUT | `/auth/password` | `{ currentPassword, newPassword }` |
| GET | `/transactions` | Query: `type, category, from, to, search, page, limit` |
| POST | `/transactions` | `{ type, amount, category, description, date }` |
| GET / PUT / DELETE | `/transactions/:id` | Read, update, delete |
| GET | `/budgets` | Query: `month, today`; includes spending and alerts |
| POST | `/budgets` | `{ month, category, limit }` |
| GET / PUT / DELETE | `/budgets/:id` | Read, update, delete |
| GET / POST | `/goals` | List, create `{ name, targetAmount, targetDate }` |
| GET / PUT / DELETE | `/goals/:id` | Read, update, delete |
| POST | `/goals/:id/contributions` | `{ amount, date, note }` |
| DELETE | `/goals/:id/contributions/:contributionId` | Remove a contribution |
| GET | `/dashboard` | Query: `month, today` |
| GET | `/reports` | Query: `from, to` |
| GET | `/reports/comparison` | Query: `month` |
| GET | `/reports/export` | Query: `from, to, format=csv\|pdf` |

Dates are `YYYY-MM-DD`, months are `YYYY-MM`. Errors look like `{ "message": "...", "errors": { "field": "..." } }`.

## 9. Database models

| Model | Fields |
|---|---|
| User | name, email (unique), passwordHash, currency, tokenVersion |
| Transaction | **userId**, type, amount, category, description, date |
| Budget | **userId**, month, category (`Overall` or an expense category), limit; unique per user + month + category |
| SavingsGoal | **userId**, name, targetAmount, targetDate, contributions[amount, date, note] |

## 10. Calculation rules

- **Available balance** = all recorded income − all recorded expenses. Goal contributions are money set aside, not expenses.
- **Monthly savings** = that month's income − that month's expenses.
- **Budget status:** warning from 80% up to 100% used; exceeded above 100%.
- **Monthly total budget:** the `Overall` budget if present, otherwise the sum of category budgets compared with spending in those categories.
- **Daily limit** = budget left at the start of today ÷ days left in the month including today (never below zero).
- **Month change** = (current − previous) ÷ previous × 100. With no previous spending it shows "no baseline". The current month is compared as spent so far against the full previous month.

## 11. Security

Passwords are hashed with bcrypt (12 rounds). Every financial query is filtered by the authenticated `userId`; another user's record returns 404. Inputs are validated and unknown fields dropped, CSV cells are protected against formula injection, login attempts are rate limited, and a password change signs out older tokens.

Known limits: the token is kept in `localStorage`; the rate limiter is per server process; there is no password-reset email; PDF reports support Latin characters only and show amounts with the currency code.

## 12. Troubleshooting

| Problem | Fix |
|---|---|
| `Could not connect to MongoDB` | Start MongoDB, check the URI, and for Atlas check Network Access |
| Port 5000 in use (common on macOS: AirPlay Receiver) | Set `PORT=5001` in `backend/.env` and `API_PROXY_TARGET=http://localhost:5001` in `frontend/.env` |
| `Cannot reach the server` in the browser | Make sure the backend terminal is running without errors |
| `SpendWise cannot start` | Run `npm run setup`, or use `npm run demo` |
