import uuid
from pathlib import Path

from fastapi import Depends, FastAPI, File, HTTPException, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from . import models, schemas
from .database import Base, engine, get_db

UPLOADS_DIR = Path(__file__).resolve().parent.parent / "uploads"
UPLOADS_DIR.mkdir(exist_ok=True)

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Studious Ticketing", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


# ---------- Projects ----------


@app.get("/api/projects", response_model=list[schemas.ProjectRead])
def list_projects(db: Session = Depends(get_db)) -> list[schemas.ProjectRead]:
    rows = db.execute(
        select(models.Project, func.count(models.Ticket.id))
        .outerjoin(models.Ticket, models.Ticket.project_id == models.Project.id)
        .group_by(models.Project.id)
        .order_by(models.Project.created_at.desc())
    ).all()
    result: list[schemas.ProjectRead] = []
    for project, count in rows:
        item = schemas.ProjectRead.model_validate(project)
        item.ticket_count = int(count or 0)
        result.append(item)
    return result


@app.post("/api/projects", response_model=schemas.ProjectRead, status_code=status.HTTP_201_CREATED)
def create_project(payload: schemas.ProjectCreate, db: Session = Depends(get_db)) -> schemas.ProjectRead:
    project = models.Project(
        name=payload.name.strip(),
        key=payload.key.strip().upper(),
        description=payload.description,
    )
    db.add(project)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Project key already exists")
    db.refresh(project)
    return schemas.ProjectRead.model_validate(project)


@app.get("/api/projects/{project_id}", response_model=schemas.ProjectRead)
def get_project(project_id: int, db: Session = Depends(get_db)) -> schemas.ProjectRead:
    project = db.get(models.Project, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    item = schemas.ProjectRead.model_validate(project)
    item.ticket_count = db.scalar(
        select(func.count(models.Ticket.id)).where(models.Ticket.project_id == project_id)
    ) or 0
    return item


@app.patch("/api/projects/{project_id}", response_model=schemas.ProjectRead)
def update_project(
    project_id: int, payload: schemas.ProjectUpdate, db: Session = Depends(get_db)
) -> schemas.ProjectRead:
    project = db.get(models.Project, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(project, key, value)
    db.commit()
    db.refresh(project)
    return schemas.ProjectRead.model_validate(project)


@app.delete("/api/projects/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(project_id: int, db: Session = Depends(get_db)) -> None:
    project = db.get(models.Project, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    db.delete(project)
    db.commit()


# ---------- Tickets ----------


@app.get("/api/projects/{project_id}/tickets", response_model=list[schemas.TicketRead])
def list_tickets(project_id: int, db: Session = Depends(get_db)) -> list[schemas.TicketRead]:
    project = db.get(models.Project, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    tickets = db.execute(
        select(models.Ticket)
        .where(models.Ticket.project_id == project_id)
        .order_by(models.Ticket.created_at.desc())
    ).scalars().all()
    return [schemas.TicketRead.model_validate(t) for t in tickets]


@app.post(
    "/api/projects/{project_id}/tickets",
    response_model=schemas.TicketRead,
    status_code=status.HTTP_201_CREATED,
)
def create_ticket(
    project_id: int, payload: schemas.TicketCreate, db: Session = Depends(get_db)
) -> schemas.TicketRead:
    project = db.get(models.Project, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    ticket = models.Ticket(project_id=project_id, **payload.model_dump())
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    return schemas.TicketRead.model_validate(ticket)


@app.get("/api/tickets/{ticket_id}", response_model=schemas.TicketRead)
def get_ticket(ticket_id: int, db: Session = Depends(get_db)) -> schemas.TicketRead:
    ticket = db.get(models.Ticket, ticket_id)
    if ticket is None:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return schemas.TicketRead.model_validate(ticket)


@app.patch("/api/tickets/{ticket_id}", response_model=schemas.TicketRead)
def update_ticket(
    ticket_id: int, payload: schemas.TicketUpdate, db: Session = Depends(get_db)
) -> schemas.TicketRead:
    ticket = db.get(models.Ticket, ticket_id)
    if ticket is None:
        raise HTTPException(status_code=404, detail="Ticket not found")
    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(ticket, key, value)
    db.commit()
    db.refresh(ticket)
    return schemas.TicketRead.model_validate(ticket)


@app.delete("/api/tickets/{ticket_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_ticket(ticket_id: int, db: Session = Depends(get_db)) -> None:
    ticket = db.get(models.Ticket, ticket_id)
    if ticket is None:
        raise HTTPException(status_code=404, detail="Ticket not found")
    db.delete(ticket)
    db.commit()


# ---------- Comments ----------


@app.get("/api/tickets/{ticket_id}/comments", response_model=list[schemas.CommentRead])
def list_comments(ticket_id: int, db: Session = Depends(get_db)) -> list[schemas.CommentRead]:
    ticket = db.get(models.Ticket, ticket_id)
    if ticket is None:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return [schemas.CommentRead.model_validate(c) for c in ticket.comments]


@app.post(
    "/api/tickets/{ticket_id}/comments",
    response_model=schemas.CommentRead,
    status_code=status.HTTP_201_CREATED,
)
def create_comment(
    ticket_id: int, payload: schemas.CommentCreate, db: Session = Depends(get_db)
) -> schemas.CommentRead:
    ticket = db.get(models.Ticket, ticket_id)
    if ticket is None:
        raise HTTPException(status_code=404, detail="Ticket not found")
    comment = models.Comment(ticket_id=ticket_id, body=payload.body, author=payload.author)
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return schemas.CommentRead.model_validate(comment)


@app.delete("/api/comments/{comment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_comment(comment_id: int, db: Session = Depends(get_db)) -> None:
    comment = db.get(models.Comment, comment_id)
    if comment is None:
        raise HTTPException(status_code=404, detail="Comment not found")
    db.delete(comment)
    db.commit()


# ---------- Attachments ----------

MAX_UPLOAD_BYTES = 25 * 1024 * 1024  # 25 MB


@app.get("/api/tickets/{ticket_id}/attachments", response_model=list[schemas.AttachmentRead])
def list_attachments(ticket_id: int, db: Session = Depends(get_db)) -> list[schemas.AttachmentRead]:
    ticket = db.get(models.Ticket, ticket_id)
    if ticket is None:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return [schemas.AttachmentRead.model_validate(a) for a in ticket.attachments]


@app.post(
    "/api/tickets/{ticket_id}/attachments",
    response_model=schemas.AttachmentRead,
    status_code=status.HTTP_201_CREATED,
)
def upload_attachment(
    ticket_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
) -> schemas.AttachmentRead:
    ticket = db.get(models.Ticket, ticket_id)
    if ticket is None:
        raise HTTPException(status_code=404, detail="Ticket not found")

    suffix = Path(file.filename or "").suffix
    stored_name = f"{uuid.uuid4().hex}{suffix}"
    target = UPLOADS_DIR / stored_name

    size = 0
    with target.open("wb") as out:
        while True:
            chunk = file.file.read(1024 * 1024)
            if not chunk:
                break
            size += len(chunk)
            if size > MAX_UPLOAD_BYTES:
                out.close()
                target.unlink(missing_ok=True)
                raise HTTPException(status_code=413, detail="File too large (max 25MB)")
            out.write(chunk)

    attachment = models.Attachment(
        ticket_id=ticket_id,
        filename=file.filename or stored_name,
        stored_name=stored_name,
        content_type=file.content_type,
        size=size,
    )
    db.add(attachment)
    db.commit()
    db.refresh(attachment)
    return schemas.AttachmentRead.model_validate(attachment)


@app.get("/api/attachments/{attachment_id}/download")
def download_attachment(attachment_id: int, db: Session = Depends(get_db)) -> FileResponse:
    attachment = db.get(models.Attachment, attachment_id)
    if attachment is None:
        raise HTTPException(status_code=404, detail="Attachment not found")
    path = UPLOADS_DIR / attachment.stored_name
    if not path.exists():
        raise HTTPException(status_code=404, detail="File missing on disk")
    return FileResponse(
        path,
        media_type=attachment.content_type or "application/octet-stream",
        filename=attachment.filename,
    )


@app.delete("/api/attachments/{attachment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_attachment(attachment_id: int, db: Session = Depends(get_db)) -> None:
    attachment = db.get(models.Attachment, attachment_id)
    if attachment is None:
        raise HTTPException(status_code=404, detail="Attachment not found")
    path = UPLOADS_DIR / attachment.stored_name
    path.unlink(missing_ok=True)
    db.delete(attachment)
    db.commit()
