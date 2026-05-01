# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Is

A single-user, no-auth ticketing system. Projects contain tickets; tickets have comments and file attachments. FastAPI + SQLite backend, React + Vite frontend.

## Running Locally

Two terminals:

```bash
# Terminal 1 — backend (system python3 is 3.9; use Homebrew python3.13)
cd backend
python3.13 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
# http://localhost:8000  |  Swagger: http://localhost:8000/docs

# Terminal 2 — frontend
cd frontend
npm install
npm run dev
# http://localhost:5173  (Vite proxies /api/* → :8000)
```

There is no test suite and no linter configured.

## Architecture

### Backend (`backend/`)

- `app/database.py` — SQLAlchemy engine + session factory. SQLite file is created at `backend/ticketing.db` on first run.
- `app/models.py` — ORM models: `Project → Ticket → Comment / Attachment`. All child relationships use `cascade="all, delete-orphan"` so deleting a project cascades cleanly.
- `app/schemas.py` — Pydantic v2 models. `TicketType`, `TicketStatus`, `TicketPriority` are `Literal` types enforced at the API boundary. `ProjectRead.ticket_count` is computed in the endpoint (not a DB column).
- `app/main.py` — All routes. Uploaded files are saved to `backend/uploads/` with a UUID filename; the original name is stored in the DB. Max upload size is 25 MB, enforced by streaming in 1 MB chunks.

### Frontend (`frontend/src/`)

- `api/client.js` — Single `api` object wrapping all fetch calls. All JSON requests go through `request()`; multipart uploads bypass it and use raw `fetch`.
- `main.jsx` — React Router v6 setup. Three routes: `/projects`, `/projects/:projectId`, `/tickets/:ticketId`.
- Pages in `pages/` — `ProjectsPage`, `ProjectDetailPage`, `TicketDetailPage`. No shared state management (no Context/Redux); each page fetches its own data.
- `styles.css` — All styles in one file; no CSS framework.
