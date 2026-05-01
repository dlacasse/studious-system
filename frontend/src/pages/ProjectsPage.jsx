import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { api } from '../api/client.js';

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', key: '', description: '' });
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const data = await api.listProjects();
      setProjects(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.createProject({
        name: form.name.trim(),
        key: form.key.trim().toUpperCase(),
        description: form.description.trim() || null,
      });
      setForm({ name: '', key: '', description: '' });
      setModalOpen(false);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function onDelete(project) {
    if (!confirm(`Delete project "${project.name}" and all its tickets?`)) return;
    try {
      await api.deleteProject(project.id);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="section-header">
        <h1>Projects</h1>
        <button className="btn" onClick={() => setModalOpen(true)}>
          New project
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      {loading ? (
        <div className="muted">Loading…</div>
      ) : projects.length === 0 ? (
        <div className="empty">No projects yet. Create your first one to get started.</div>
      ) : (
        <div className="grid">
          {projects.map((p) => (
            <div key={p.id} className="project-card">
              <div>
                <div className="key">{p.key}</div>
                <Link to={`/projects/${p.id}`}>
                  <strong>{p.name}</strong>
                </Link>
              </div>
              {p.description && <div className="muted">{p.description}</div>}
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="count">{p.ticket_count} tickets</span>
                <button className="btn danger" onClick={() => onDelete(p)}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>New project</h2>
            <form onSubmit={onSubmit}>
              <div className="field">
                <label>Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Marketing Site"
                />
              </div>
              <div className="field">
                <label>Key</label>
                <input
                  required
                  value={form.key}
                  onChange={(e) => setForm({ ...form, key: e.target.value })}
                  placeholder="MKT"
                  maxLength={20}
                />
              </div>
              <div className="field">
                <label>Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn" disabled={submitting}>
                  {submitting ? 'Creating…' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
