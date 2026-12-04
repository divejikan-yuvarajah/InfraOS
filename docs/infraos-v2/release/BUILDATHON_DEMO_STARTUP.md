# INFRAOS V2 — Local Buildathon Demonstration Startup Guide

## 1. Prerequisites & Environment

- **Node.js:** `>= 22.0.0` (verified on `v24.10.0`) and `npm >= 10.0.0`
- **Python:** `3.13+` with `apps/ai-service/.venv`
- **Database:** Local MongoDB (`mongodb://127.0.0.1:27017/infraos_demo` or isolated `MongoMemoryReplSet`) — **never** point `MONGODB_URI` to MongoDB Atlas during demo seeding or resets.

### Required Environment Variables
- **`apps/api/.env` (local demo only):**
  - `NODE_ENV=development`
  - `PORT=4000`
  - `MONGODB_URI=mongodb://127.0.0.1:27017/infraos_demo`
  - `MONGODB_DB_NAME=infraos_demo`
  - `FRONTEND_ORIGIN=http://localhost:3000`
  - `ACCESS_TOKEN_SECRET` & `REFRESH_TOKEN_SECRET` (local random 32+ char strings)
- **`apps/web/.env.local`:**
  - `NEXT_PUBLIC_API_BASE_URL=http://localhost:4000`
  - `NEXT_PUBLIC_AUTH_LOGIN_ENABLED=1`

---

## 2. Startup Order

1. **Install dependencies (first run):**
   ```powershell
   npm ci
   ```
2. **Initialize local demo database (idempotent):**
   ```powershell
   npm run db:seed:core
   npm run db:seed:demo
   npm run db:seed:verify
   ```
3. **Start AI Service (optional, for live Doc Q&A / Copilot):**
   ```powershell
   apps\ai-service\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir apps/ai-service --port 8000
   ```
4. **Start Backend API (`:4000`):**
   ```powershell
   npm run dev:api
   ```
5. **Start Frontend Web (`:3000`):**
   ```powershell
   npm run dev:web
   ```

---

## 3. Health Checks

- **API Liveness:** `GET http://localhost:4000/api/v1/health` -> `200 OK`
- **AI Service Status:** `GET http://localhost:4000/api/v1/ai/status/lite` -> `200 OK`
- **Web Portal:** `GET http://localhost:3000/` -> `200 OK`

---

## 4. Disposable Local Login Fixtures

`db:seed:demo` intentionally sets `NON_LOGIN_PASSWORD_HASH` and `PENDING` status on `demo.fixture.*@infraos-demo.invalid` and `demo.contractor.*@infraos-demo.invalid` so no credentials are committed. For a local demo session, activate only the required synthetic accounts in your local `infraos_demo` database using `npm run db:set-password` (never in production or Atlas).

---

## 5. Recovery & Reset

To reset all synthetic demo records back to a clean baseline on your local `infraos_demo` database:
```powershell
npm run db:seed:reset-demo
npm run db:seed:demo
```
