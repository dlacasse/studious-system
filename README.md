# studious-system

A simple, no-nonsense ticketing system. FastAPI + SQLite on the back, React + Vite on the front.

## What it does

- Create **projects** (with a short key like `MKT`)
- Create **tickets** in a project — type (task/bug/question), status, priority, assignee, due date
- Filter and search tickets in a sortable table
- Discuss tickets via **comments**
- Upload **attachments** (PDFs, CSVs, images, etc., up to 25 MB)

No auth — single-user mode. Drop it on `localhost` and go.

## Layout

```
backend/   FastAPI app, SQLite database, file uploads
frontend/  React app (Vite)
```

## Running locally

You need **Python 3.10+** and **Node 18+**. On macOS the system Python is 3.9 — use `python3.13` from Homebrew (`brew install python@3.13`).

### 1. Backend

```bash
cd backend
python3.13 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Backend runs at `http://localhost:8000`. Swagger docs at `http://localhost:8000/docs`. The SQLite database is created automatically at `backend/ticketing.db`. Uploaded files live in `backend/uploads/`.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api/*` to the backend on port 8000.

## Production-ish build

```bash
cd frontend && npm run build
# serves the static bundle from frontend/dist
```

You can serve `frontend/dist` from any static host and point it at the FastAPI backend (configure CORS / a reverse proxy as needed).

## API quick reference

| Method | Path                                | Purpose             |
| ------ | ----------------------------------- | ------------------- |
| GET    | `/api/projects`                     | list projects       |
| POST   | `/api/projects`                     | create project      |
| GET    | `/api/projects/{id}`                | project detail      |
| PATCH  | `/api/projects/{id}`                | update project      |
| DELETE | `/api/projects/{id}`                | delete project      |
| GET    | `/api/projects/{id}/tickets`        | list tickets        |
| POST   | `/api/projects/{id}/tickets`        | create ticket       |
| GET    | `/api/tickets/{id}`                 | ticket detail       |
| PATCH  | `/api/tickets/{id}`                 | update ticket       |
| DELETE | `/api/tickets/{id}`                 | delete ticket       |
| GET    | `/api/tickets/{id}/comments`        | list comments       |
| POST   | `/api/tickets/{id}/comments`        | add comment         |
| GET    | `/api/tickets/{id}/attachments`     | list attachments    |
| POST   | `/api/tickets/{id}/attachments`     | upload (multipart)  |
| GET    | `/api/attachments/{id}/download`    | download a file     |
| DELETE | `/api/attachments/{id}`             | delete attachment   |
