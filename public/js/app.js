// =============================================
//  SCOMS — Shared utilities
// =============================================

// --- API wrapper ---
async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    credentials: 'include',
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed.');
  return data;
}

// --- Auth check (redirect to login if not logged in) ---
let _currentUser = null;
async function requireAuth() {
  try {
    _currentUser = await api('/api/auth/me');
    return _currentUser;
  } catch {
    location.href = '/index.html';
  }
}

// --- Render shared layout (sidebar + topbar) ---
function renderLayout(pageTitle) {
  const u = _currentUser || {};
  const p = location.pathname;
  const isActive = (path) => p.includes(path) ? 'active' : '';

  document.body.innerHTML = `
    <nav class="sidebar">
      <div class="sidebar-brand">
        <div class="brand-title">&#127979; SCOMS</div>
        <div class="brand-sub">Student Council Officer Mgmt</div>
      </div>

      <div class="nav-section">Main</div>
      <a href="/dashboard.html" class="${p.includes('dashboard') ? 'active' : ''}">
        <span>&#9783;</span> Dashboard
      </a>

      <div class="nav-section">Records</div>
      <a href="/pages/organizations.html" class="${isActive('organizations')}">
        <span>&#127970;</span> Organizations
      </a>
      <a href="/pages/academic-years.html" class="${isActive('academic-years')}">
        <span>&#128197;</span> Academic Years
      </a>
      <a href="/pages/officers.html" class="${isActive('officers')}">
        <span>&#128101;</span> Officers
      </a>

      <div class="nav-section">Activities</div>
      <a href="/pages/activities.html" class="${isActive('activities')}">
        <span>&#128198;</span> Activities
      </a>
      <a href="/pages/budget.html" class="${isActive('budget')}">
        <span>&#128176;</span> Budget Requests
      </a>

      <div class="nav-section">Oversight</div>
      <a href="/pages/accountability.html" class="${isActive('accountability')}">
        <span>&#9989;</span> Accountability
      </a>

      ${u.role === 'Admin' ? `
      <div class="nav-section">System</div>
      <a href="/pages/users.html" class="${isActive('users')}">
        <span>&#9881;</span> Users
      </a>` : ''}

      <div class="sidebar-footer">
        <a href="#" id="logoutBtn">&#10132; Logout</a>
      </div>
    </nav>

    <div class="topbar">
      <span class="topbar-title">${pageTitle}</span>
      <div class="topbar-user">
        <span>&#128100; ${u.fullName || ''}</span>
        <span class="badge badge-${u.role === 'Admin' ? 'primary' : 'secondary'}">${u.role || ''}</span>
      </div>
    </div>

    <main class="main" id="content"></main>
  `;

  document.getElementById('logoutBtn').addEventListener('click', async (e) => {
    e.preventDefault();
    await api('/api/auth/logout', { method: 'POST' });
    location.href = '/index.html';
  });
}

// --- Toast notification ---
function toast(msg, type = 'success') {
  const t = document.createElement('div');
  t.className = `alert alert-${type}`;
  t.style.cssText = 'position:fixed;top:16px;right:24px;z-index:9999;min-width:280px;box-shadow:0 4px 16px rgba(0,0,0,.15)';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

// --- Confirm delete modal ---
function confirmDelete(message, onConfirm) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal-box">
      <h6>Confirm Delete</h6>
      <p>${message}</p>
      <div class="modal-actions">
        <button class="btn btn-outline" id="cancelBtn">Cancel</button>
        <button class="btn btn-danger" id="confirmBtn">Delete</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  overlay.querySelector('#cancelBtn').onclick  = () => overlay.remove();
  overlay.querySelector('#confirmBtn').onclick = () => { overlay.remove(); onConfirm(); };
}

// --- Modal form helper ---
function showModal(title, bodyHTML, onSubmit) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal-box" style="max-width:600px">
      <h6>${title}</h6>
      <form id="modalForm">${bodyHTML}</form>
      <div class="modal-actions" style="margin-top:16px">
        <button type="button" class="btn btn-outline" id="cancelBtn">Cancel</button>
        <button type="submit" form="modalForm" class="btn btn-primary">Save</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  overlay.querySelector('#cancelBtn').onclick = () => overlay.remove();
  overlay.querySelector('#modalForm').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = Object.fromEntries(fd.entries());
    // Handle checkboxes
    overlay.querySelectorAll('input[type=checkbox]').forEach(cb => {
      data[cb.name] = cb.checked;
    });
    await onSubmit(data);
    overlay.remove();
  };
  return overlay;
}

// --- Format date helper ---
function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

// --- Badge HTML helper ---
const STATUS_COLORS = {
  Active: 'success', Inactive: 'secondary',
  Resigned: 'warning', Removed: 'danger', Completed: 'secondary',
  Planned: 'secondary', Ongoing: 'primary', Cancelled: 'danger',
  Pending: 'warning', Approved: 'success', Rejected: 'danger',
  'Partially Approved': 'info',
  Commendation: 'success', Warning: 'warning', Suspension: 'danger', Note: 'secondary',
};
function badge(text) {
  const color = STATUS_COLORS[text] || 'secondary';
  return `<span class="badge badge-${color}">${text}</span>`;
}
