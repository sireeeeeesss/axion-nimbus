# Axion Nimbus

Axion Nimbus is a web control plane for browser desktops with a Kasm-ready provider architecture.

## What is included

- Cinematic portal landing page with operation flow.
- Desktop creation wizard (`/configure.html`).
- Operations console (`/console.html`).
- Session lifecycle APIs with operator-scoped persistence.
- Provider abstraction:
  - `simulated` for Replit/local demos.
  - `kasm` placeholder for real KasmVNC integration.
- Docker Compose stack:
  - Node app
  - PostgreSQL
  - LinuxServer webtop (KasmVNC-compatible web stream shell)

## Quick start

1. Copy env file:
   - `cp .env.example .env`
2. Start stack:
   - `docker compose up --build`
3. Open:
   - App: `http://localhost:3000`
   - Stream: `http://localhost:6901`

## Environment

- `SESSION_PROVIDER=simulated` (default) or `kasm`
- `DATABASE_URL` PostgreSQL connection string
- `COOKIE_SIGNING_SECRET` long random string in production

## API routes

- `GET /api/health`
- `GET /api/desktops`
- `POST /api/desktops`
- `POST /api/sessions`
- `GET /api/sessions/:sessionId`
- `DELETE /api/sessions/:sessionId`

## GitHub repo setup

```bash
git init
git add .
git commit -m "Initial Axion Nimbus scaffold with Docker and Kasm-ready provider layer"
git branch -M main
git remote add origin https://github.com/<your-user>/<your-new-repo>.git
git push -u origin main
```
