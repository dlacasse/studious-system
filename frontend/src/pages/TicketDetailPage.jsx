import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { api } from '../api/client.js';

const STATUSES = ['open', 'in_progress', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];
const TYPES = ['task', 'bug', 'question'];

function toDateInput(iso) {
  if (!iso) return '';
  return new Date(iso).toISOString().slice(0, 10);
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function TicketDetailPage() {
  const { ticketId } = useParams();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState(null);
  const [project, setProject] = useState(null);
  const [comments, setComments] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [editForm, setEditForm] = useState(null);
  const [commentBody, setCommentBody] = useState('');
  const [commentAuthor, setCommentAuthor] = useState('');
  const [uploading, setUploading] = useState(false);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const t = await api.getTicket(ticketId);
      const [p, c, a] = await Promise.all([
        api.getProject(t.project_id),
        api.listComments(ticketId),
        api.listAttachments(ticketId),
      ]);
      setTicket(t);
      setProject(p);
      setComments(c);
      setAttachments(a);
      setEditForm({
        title: t.title,
        description: t.description || '',
        type: t.type,
        status: t.status,
        priority: t.priority,
        assignee: t.assignee || '',
        due_date: toDateInput(t.due_date),
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticketId]);

  async function onSave() {
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...editForm,
        title: editForm.title.trim(),
        description: editForm.description.trim() || null,
        assignee: editForm.assignee.trim() || null,
        due_date: editForm.due_date ? new Date(editForm.due_date).toISOString() : null,
      };
      const updated = await api.updateTicket(ticketId, payload);
      setTicket(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    if (!confirm('Delete this ticket?')) return;
    try {
      await api.deleteTicket(ticketId);
      navigate(`/projects/${ticket.project_id}`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function onAddComment(e) {
    e.preventDefault();
    if (!commentBody.trim()) return;
    try {
      const c = await api.createComment(ticketId, {
        body: commentBody.trim(),
        author: commentAuthor.trim() || null,
      });
      setComments((prev) => [...prev, c]);
      setCommentBody('');
    } catch (err) {
      setError(err.message);
    }
  }

  async function onDeleteComment(c) {
    if (!confirm('Delete this comment?')) return;
    try {
      await api.deleteComment(c.id);
      setComments((prev) => prev.filter((x) => x.id !== c.id));
    } catch (err) {
      setError(err.message);
    }
  }

  async function onUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const a = await api.uploadAttachment(ticketId, file);
      setAttachments((prev) => [...prev, a]);
      e.target.value = '';
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function onDeleteAttachment(a) {
    if (!confirm(`Delete ${a.filename}?`)) return;
    try {
      await api.deleteAttachment(a.id);
      setAttachments((prev) => prev.filter((x) => x.id !== a.id));
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <div className="muted">Loading…</div>;
  if (!ticket || !editForm) return <div className="error">{error || 'Ticket not found'}</div>;

  return (
    <div>
      <div className="crumb">
        <Link to="/projects">Projects</Link> /{' '}
        {project ? (
          <Link to={`/projects/${project.id}`}>{project.key}</Link>
        ) : (
          ticket.project_id
        )}{' '}
        / #{ticket.id}
      </div>

      {error && <div className="error">{error}</div>}

      <div className="detail-grid">
        <div>
          <div className="card">
            <div className="field">
              <label>Title</label>
              <input
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Description</label>
              <textarea
                rows={6}
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              />
            </div>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button className="btn danger" onClick={onDelete}>
                Delete ticket
              </button>
              <button className="btn" onClick={onSave} disabled={saving}>
                {saving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </div>

          <div className="card">
            <h3>Comments</h3>
            {comments.length === 0 && <div className="muted">No comments yet.</div>}
            {comments.map((c) => (
              <div key={c.id} className="comment">
                <div className="meta">
                  <span>
                    <strong>{c.author || 'anonymous'}</strong>{' '}
                    · {new Date(c.created_at).toLocaleString()}
                  </span>
                  <button className="btn danger" onClick={() => onDeleteComment(c)}>
                    Delete
                  </button>
                </div>
                <div className="body">{c.body}</div>
              </div>
            ))}
            <form onSubmit={onAddComment} style={{ marginTop: 16 }}>
              <div className="field">
                <label>Author (optional)</label>
                <input
                  value={commentAuthor}
                  onChange={(e) => setCommentAuthor(e.target.value)}
                  placeholder="your name"
                />
              </div>
              <div className="field">
                <label>Comment</label>
                <textarea
                  rows={3}
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Write a comment…"
                />
              </div>
              <div style={{ textAlign: 'right' }}>
                <button type="submit" className="btn" disabled={!commentBody.trim()}>
                  Add comment
                </button>
              </div>
            </form>
          </div>
        </div>

        <div>
          <div className="card">
            <h3>Details</h3>
            <div className="meta-list">
              <div className="item">
                <label>Status</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>
              <div className="item">
                <label>Type</label>
                <select
                  value={editForm.type}
                  onChange={(e) => setEditForm({ ...editForm, type: e.target.value })}
                >
                  {TYPES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="item">
                <label>Priority</label>
                <select
                  value={editForm.priority}
                  onChange={(e) => setEditForm({ ...editForm, priority: e.target.value })}
                >
                  {PRIORITIES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="item">
                <label>Assignee</label>
                <input
                  value={editForm.assignee}
                  onChange={(e) => setEditForm({ ...editForm, assignee: e.target.value })}
                  placeholder="unassigned"
                />
              </div>
              <div className="item">
                <label>Due date</label>
                <input
                  type="date"
                  value={editForm.due_date}
                  onChange={(e) => setEditForm({ ...editForm, due_date: e.target.value })}
                />
              </div>
              <div className="item muted" style={{ fontSize: 12 }}>
                Created {new Date(ticket.created_at).toLocaleString()}
                <br />
                Updated {new Date(ticket.updated_at).toLocaleString()}
              </div>
            </div>
          </div>

          <div className="card">
            <h3>Attachments</h3>
            {attachments.length === 0 && <div className="muted">No attachments.</div>}
            {attachments.map((a) => (
              <div key={a.id} className="attachment">
                <div>
                  <div className="name">
                    <a href={api.downloadAttachmentUrl(a.id)} target="_blank" rel="noreferrer">
                      {a.filename}
                    </a>
                  </div>
                  <div className="size">{formatBytes(a.size)}</div>
                </div>
                <button className="btn danger" onClick={() => onDeleteAttachment(a)}>
                  Delete
                </button>
              </div>
            ))}
            <div style={{ marginTop: 12 }}>
              <input type="file" onChange={onUpload} disabled={uploading} />
              {uploading && <div className="muted">Uploading…</div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
