const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const data = await res.json();
      detail = data.detail || detail;
    } catch (_) {
      // ignore
    }
    throw new Error(detail);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  // projects
  listProjects: () => request('/projects'),
  getProject: (id) => request(`/projects/${id}`),
  createProject: (data) => request('/projects', { method: 'POST', body: JSON.stringify(data) }),
  updateProject: (id, data) =>
    request(`/projects/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteProject: (id) => request(`/projects/${id}`, { method: 'DELETE' }),

  // tickets
  listTickets: (projectId) => request(`/projects/${projectId}/tickets`),
  createTicket: (projectId, data) =>
    request(`/projects/${projectId}/tickets`, { method: 'POST', body: JSON.stringify(data) }),
  getTicket: (id) => request(`/tickets/${id}`),
  updateTicket: (id, data) =>
    request(`/tickets/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteTicket: (id) => request(`/tickets/${id}`, { method: 'DELETE' }),

  // comments
  listComments: (ticketId) => request(`/tickets/${ticketId}/comments`),
  createComment: (ticketId, data) =>
    request(`/tickets/${ticketId}/comments`, { method: 'POST', body: JSON.stringify(data) }),
  deleteComment: (id) => request(`/comments/${id}`, { method: 'DELETE' }),

  // attachments
  listAttachments: (ticketId) => request(`/tickets/${ticketId}/attachments`),
  uploadAttachment: async (ticketId, file) => {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`${BASE}/tickets/${ticketId}/attachments`, {
      method: 'POST',
      body: form,
    });
    if (!res.ok) {
      let detail = res.statusText;
      try {
        const data = await res.json();
        detail = data.detail || detail;
      } catch (_) {
        // ignore
      }
      throw new Error(detail);
    }
    return res.json();
  },
  downloadAttachmentUrl: (id) => `${BASE}/attachments/${id}/download`,
  deleteAttachment: (id) => request(`/attachments/${id}`, { method: 'DELETE' }),
};
