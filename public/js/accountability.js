let logs = [], officers = [];

function renderTable(list) {
  const content = document.getElementById('content');
  content.innerHTML = `
    <div class="page-header">
      <h5>Accountability Logs</h5>
      <button class="btn btn-primary" id="addBtn">+ Add Log</button>
    </div>

    <div class="filter-bar">
      <label>Search:</label>
      <input type="text" id="searchInput" placeholder="Officer name or org..." style="max-width:220px">
      <label>Type:</label>
      <select id="filterType">
        <option value="">All Types</option>
        ${['Commendation','Warning','Suspension','Note'].map(t => `<option value="${t}">${t}</option>`).join('')}
      </select>
      <button class="btn btn-sm btn-outline" id="applyFilter">Search</button>
      <button class="btn btn-sm btn-outline" id="clearFilter">Clear</button>
    </div>

    <div class="card">
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>#</th><th>Officer</th><th>Organization</th><th>Academic Year</th><th>Type</th><th>Description</th><th>Logged By</th><th>Date</th><th>Actions</th></tr>
          </thead>
          <tbody>
            ${list.length ? list.map((l, i) => `
            <tr>
              <td class="text-muted">${i+1}</td>
              <td>
                <a href="/pages/officer-view.html?id=${l.officer_id}" style="font-weight:600;text-decoration:none;color:#2563eb">${l.full_name}</a>
                <div class="text-muted" style="font-size:.75rem">${l.position}</div>
              </td>
              <td><span class="badge badge-light">${l.org_acronym||l.org_name}</span></td>
              <td class="text-muted">${l.ay_label} — ${l.semester}</td>
              <td>${badge(l.log_type)}</td>
              <td style="max-width:260px;font-size:.85rem">${l.description}</td>
              <td class="text-muted">${l.logged_by||'—'}</td>
              <td class="text-muted">${fmtDate(l.logged_at)}</td>
              <td>
                <button class="btn btn-xs btn-outline-danger deleteBtn" data-id="${l.log_id}">&#128465;</button>
              </td>
            </tr>`).join('') : `<tr><td colspan="9" style="text-align:center;padding:24px;color:#8a99b8">No accountability logs found.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>`;

  const applyFilters = () => load(
    document.getElementById('searchInput').value,
    document.getElementById('filterType').value
  );
  document.getElementById('applyFilter').onclick = applyFilters;
  document.getElementById('searchInput').onkeydown = (e) => { if (e.key==='Enter') applyFilters(); };
  document.getElementById('filterType').onchange = applyFilters;
  document.getElementById('clearFilter').onclick = () => {
    document.getElementById('searchInput').value = '';
    document.getElementById('filterType').value  = '';
    load();
  };

  document.getElementById('addBtn').onclick = () => {
    showModal('Add Accountability Log', `
      <div class="form-group">
        <label>Officer <span class="req">*</span></label>
        <select name="officer_id" required>
          <option value="">Select officer...</option>
          ${officers.map(o => `<option value="${o.officer_id}">${o.full_name} — ${o.position} [${o.org_acronym||o.org_name}]</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Log Type</label>
        <div style="display:flex;gap:14px;flex-wrap:wrap">
          ${['Note','Commendation','Warning','Suspension'].map(t => `
          <label class="form-check" style="margin:0">
            <input type="radio" name="log_type" value="${t}" ${t==='Note'?'checked':''}> ${t}
          </label>`).join('')}
        </div>
      </div>
      <div class="form-group">
        <label>Description <span class="req">*</span></label>
        <textarea name="description" required placeholder="Describe the accountability record..."></textarea>
      </div>
      <div class="form-group">
        <label>Logged By</label>
        <input type="text" name="logged_by" value="${_currentUser?.fullName||''}">
      </div>`, async (data) => {
        await api('/api/accountability', { method: 'POST', body: data });
        toast('Log entry added!');
        load();
    });
  };

  content.querySelectorAll('.deleteBtn').forEach(btn => {
    btn.onclick = () => {
      confirmDelete('Delete this accountability log entry?', async () => {
        await api(`/api/accountability/${btn.dataset.id}`, { method: 'DELETE' });
        toast('Log deleted.', 'warning');
        load();
      });
    };
  });
}

async function load(search = '', logType = '') {
  const qs = new URLSearchParams();
  if (search)  qs.set('search', search);
  if (logType) qs.set('log_type', logType);
  logs = await api('/api/accountability' + (qs.toString() ? '?'+qs : ''));
  renderTable(logs);
  if (search)  document.getElementById('searchInput').value = search;
  if (logType) document.getElementById('filterType').value  = logType;
}

(async () => {
  await requireAuth();
  renderLayout('Accountability Logs');
  officers = await api('/api/officers');
  load();
})();
