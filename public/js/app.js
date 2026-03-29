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

// --- Auth check ---
let _currentUser = null;
async function requireAuth() {
  // Auto-logout on page refresh
  const navEntry = performance.getEntriesByType('navigation')[0];
  if (navEntry && navEntry.type === 'reload') {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    location.href = '/index.html';
    return;
  }
  try {
    _currentUser = await api('/api/auth/me');
    return _currentUser;
  } catch {
    location.href = '/index.html';
  }
}

// --- Page transition helper ---
function navigateTo(href) {
  const overlay = document.getElementById('transitionOverlay');
  if (overlay) {
    overlay.classList.add('active');
    setTimeout(() => { location.href = href; }, 500);
  } else {
    location.href = href;
  }
}

// --- Render shared layout (topbar + hamburger drawer) ---
function renderLayout(pageTitle) {
  const u = _currentUser || {};
  const p = location.pathname;
  const isActive = (path) => p.includes(path) ? 'active' : '';

  document.body.innerHTML = `
    <!-- Page transition curtain -->
    <div class="transition-overlay" id="transitionOverlay"></div>

    <!-- Drawer overlay -->
    <div class="drawer-overlay" id="drawerOverlay"></div>

    <!-- Slide-in Drawer -->
    <nav class="drawer" id="drawer">
      <div class="drawer-header">
        <div>
          <div class="brand-title">&#127979; SCOMS</div>
          <div class="brand-sub">Student Council Officer Management</div>
        </div>
        <button class="drawer-close" id="drawerClose">&#10005;</button>
      </div>

      <div class="nav-section">Main</div>
      <a href="/dashboard.html" class="${p.includes('dashboard') ? 'active' : ''}">
        <span class="nav-icon">&#9783;</span> Dashboard
      </a>

      <div class="nav-section">Records</div>
      <a href="/pages/organizations.html" class="${isActive('organizations')}">
        <span class="nav-icon">&#127970;</span> Organizations
      </a>
      <a href="/pages/academic-years.html" class="${isActive('academic-years')}">
        <span class="nav-icon">&#128197;</span> Academic Years
      </a>
      <a href="/pages/officers.html" class="${isActive('officers')}">
        <span class="nav-icon">&#128101;</span> Officers
      </a>

      <div class="nav-section">Activities</div>
      <a href="/pages/activities.html" class="${isActive('activities')}">
        <span class="nav-icon">&#128198;</span> Activities
      </a>
      <a href="/pages/budget.html" class="${isActive('budget')}">
        <span class="nav-icon">&#128176;</span> Budget Requests
      </a>

      <div class="nav-section">Oversight</div>
      <a href="/pages/accountability.html" class="${isActive('accountability')}">
        <span class="nav-icon">&#9989;</span> Accountability
      </a>

      ${u.role === 'Admin' ? `
      <div class="nav-section">System</div>
      <a href="/pages/users.html" class="${isActive('users')}">
        <span class="nav-icon">&#9881;</span> Users
      </a>` : ''}

      <div class="drawer-footer">
        <a href="#" id="logoutBtn">
          <span class="nav-icon">&#10132;</span> Logout
        </a>
      </div>
    </nav>

    <!-- Top Bar -->
    <header class="topbar">
      <div class="topbar-left">
        <button class="hamburger" id="hamburgerBtn" aria-label="Open menu">
          <span></span>
          <span></span>
          <span></span>
        </button>
        <a class="topbar-brand" href="/dashboard.html" style="text-decoration:none" id="homeLink">
          <span class="brand-title">&#127979; SCOMS</span>
          <span class="brand-sub">${pageTitle}</span>
        </a>
      </div>
      <div class="topbar-right">
        <span>&#128100; ${u.fullName || ''}</span>
        <span class="badge badge-${u.role === 'Admin' ? 'primary' : 'secondary'}">${u.role || ''}</span>
      </div>
    </header>

    <!-- Main content -->
    <main class="main" id="content"></main>
  `;

  // Hamburger toggle
  const hamburgerBtn  = document.getElementById('hamburgerBtn');
  const drawer        = document.getElementById('drawer');
  const drawerOverlay = document.getElementById('drawerOverlay');
  const drawerClose   = document.getElementById('drawerClose');

  function openDrawer() {
    drawer.classList.add('open');
    drawerOverlay.classList.add('visible');
    hamburgerBtn.classList.add('open');
  }
  function closeDrawer() {
    drawer.classList.remove('open');
    drawerOverlay.classList.remove('visible');
    hamburgerBtn.classList.remove('open');
  }

  hamburgerBtn.addEventListener('click', () => {
    drawer.classList.contains('open') ? closeDrawer() : openDrawer();
  });
  drawerOverlay.addEventListener('click', closeDrawer);
  drawerClose.addEventListener('click', closeDrawer);

  // Transition on nav link click
  drawer.querySelectorAll('a:not(#logoutBtn)').forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      e.preventDefault();
      closeDrawer();
      setTimeout(() => navigateTo(href), 100);
    });
  });

  // Home link with transition
  document.getElementById('homeLink').addEventListener('click', (e) => {
    if (location.pathname.includes('dashboard')) return;
    e.preventDefault();
    navigateTo('/dashboard.html');
  });

  // Logout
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
