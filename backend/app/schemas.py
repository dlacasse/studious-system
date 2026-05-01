from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

TicketType = Literal["task", "bug", "question"]
TicketStatus = Literal["open", "in_progress", "done"]
TicketPriority = Literal["low", "medium", "high"]


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    key: str = Field(min_length=1, max_length=20)
    description: str | None = None


class ProjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None


class ProjectRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    key: str
    description: str | None
    created_at: datetime
    ticket_count: int = 0


class TicketCreate(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    description: str | None = None
    type: TicketType = "task"
    status: TicketStatus = "open"
    priority: TicketPriority = "medium"
    assignee: str | None = None
    due_date: datetime | None = None


class TicketUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=300)
    description: str | None = None
    type: TicketType | None = None
    status: TicketStatus | None = None
    priority: TicketPriority | None = None
    assignee: str | None = None
    due_date: datetime | None = None


class TicketRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    title: str
    description: str | None
    type: str
    status: str
    priority: str
    assignee: str | None
    due_date: datetime | None
    created_at: datetime
    updated_at: datetime


class CommentCreate(BaseModel):
    body: str = Field(min_length=1)
    author: str | None = None


class CommentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    ticket_id: int
    author: str | None
    body: str
    created_at: datetime


class AttachmentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    ticket_id: int
    filename: str
    content_type: str | None
    size: int
    created_at: datetime
