# Disposable syringe manufacturing application

India-first operational data model (items with optional HSN, batch/lot quarantine, QA release). Backend: **NestJS** + **TypeORM** + **MySQL**. Frontend: **React** + **Vite** + **TanStack Query**. **Docker Compose** runs MySQL, API, and nginx for the SPA (proxies `/api` to the API).

## Quick start (Docker)

1. Install [Docker Desktop](https://www.docker.com/) and start it.
2. From this directory:

```bash
docker compose up --build
```

3. Open **http://localhost:8080**
4. Sign in with **admin@example.com** / **Admin123!** (override with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in `docker-compose.yml`).

API is also exposed at **http://localhost:3000** (e.g. `GET /api/health`).

## Local development (without full stack in Docker)

1. Start MySQL 8 and create database `syringe_mfg` (or use only the `mysql` service: `docker compose up mysql`).
2. Copy [.env.example](.env.example) to `api/.env` and adjust credentials; set `DB_SYNCHRONIZE=true` for schema sync in development.
3. `cd api && npm run start:dev`
4. `cd web && npm run dev` — Vite proxies `/api` to `http://localhost:3000`.

## MVP modules implemented

- **Auth**: JWT login; roles seeded (ADMIN, QA_MANAGER, WAREHOUSE_CLERK, …).
- **Master data**: Items (RAW/WIP/FG), parties (supplier/customer), locations (MAIN seeded).
- **Inventory**: Receive stock into **QUARANTINE** lots; list lots.
- **Procurement**: Purchase orders; receive against a line (creates quarantine lot).
- **Production**: Production orders (release → start → complete); consumes **AVAILABLE** lots; creates FG lot in **QUARANTINE**.
- **QA**: Batch release request → **QA_MANAGER** approve/reject (lot **AVAILABLE** or **REJECTED**).
- **Audit**: Append-only audit log for key actions.

## API prefix

All JSON routes are under `/api` (e.g. `POST /api/auth/login`).
