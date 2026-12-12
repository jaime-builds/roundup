# Roundup

> **Retired 2026-12-11.** No longer deployed anywhere. The code is kept for reference and the repository is archived (read-only).

A self-hosted shared list PWA. Projects, sub-lists, real-time sync, installable on iPhone and Android.

## Stack

- **Backend:** Fastify + Node.js
- **Frontend:** React + Vite
- **Database:** SQLite (better-sqlite3)
- **Auth:** JWT via HTTP-only cookies
- **Real-time:** Server-Sent Events (SSE)
- **PWA:** vite-plugin-pwa

## Structure

```
roundup/
  backend/    Fastify API server
  frontend/   React + Vite PWA
```

## Development

```bash
# Backend
cd backend
npm install
npm run dev

# Frontend
cd frontend
npm install
npm run dev
```

## Deployment

Ran on NinjaUnraid via Docker Compose (tools stack, port 3600) from 2026-06-18 to 2026-12-11. The public `roundup.jaime.build` route was removed 2026-12-04, and the app was torn down 2026-12-11.
