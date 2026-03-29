let requests = [], activities = [], officers = [];
let filterStatus = '';

function renderTable(list) {
  const totalReq = list.reduce((s, b) => s + Number(b.amount_requested), 0);
  const totalApp = list.reduce((s, b) => s + Number(b.amount_approved),  0);
  const content = document.getElementById('content');

  content.innerHTML = `
    <div class="page-header">
      <h5>Budget Requests</h5>
      <button class="btn btn-primary" id="addBtn">+ New Request</button>
    </div>

    <div class="row" style="margin-bottom:16px;gap:12px">
      <div class="col">
        <div class="filter-bar" style="margin-bottom:0">
          <label>Filter by status:</label>
          ${['','Pending','Approved','Partially Approved','Rejected'].map(s => `
          <button class="btn btn-sm ${filterStatus===s?'btn-primary':'btn-outline'} statusFilter" data-s="${s}">
            ${s||'All'}
          </button>`).join('')}
        </div>
      </div>
      <div style="flex:0 0 200px">
        <div class="card h-100">
          <div class="card-body" style="padding:12px 16px;font-size:.85rem">
            <div style="display:flex;justify-content:space-between;margin-bottom:4px">
              <span class="text-muted">Total Requested:</span>
              <span class="fw-semi">&#8369;${totalReq.toLocaleString('en',{minimumFractionDigits:2})}</span>
            </div>
            <div style="display:flex;justify-content:space-between">
              <span class="text-muted">Total Approved:</span>
              <span class="fw-semi text-success">&#8369;${totalApp.toLocaleString('en',{minimumFractionDigits:2})}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>#</th><th>Activity</th><th>Org</th><th>Requested By</th><th>Requested</th><th>Approved</th><th>Status</th><th>Date</th><th>Actions</th></tr>
          </thead>
          <tbody>
            ${list.length ? list.map((b, i) => `
            <tr>
              <td class="text-muted">${i+1}</td>
              <td class="fw-semi">${b.activity_title}</td>
              <td><span class="badge badge-light">${b.org_acronym||b.org_name}</span></td>
              <td>
                <div>${b.officer_name}</div>
                <div class="text-muted" style="font-size:.75rem">${b.position}</div>
              </td>
              <td>&#8369;${Number(b.amount_requested).toLocaleString('en',{minimumFractionDigits:2})}</td>
              <td class="text-success">&#8369;${Number(b.amount_approved).toLocaleString('en',{minimumFractionDigits:2})}</td>
              <td>${badge(b.status)}</td>
              <td class="text-muted">${fmtDate(b.submitted_at)}</td>
              <td>
                <button class="btn btn-xs btn-outline-primary reviewBtn" data-id="${b.budget_id}">&#10003; Review</button>
                <button class="btn btn-xs btn-outline-danger deleteBtn" data-id="${b.budget_id}">&#128465;</button>
              </td>
            </tr>`).join('') : `<tr><td colspan="9" style="text-align:center;padding:24px;color:#8a99b8">No budget requests found.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>`;

  content.querySelectorAll('.statusFilter').forEach(btn => {
    btn.onclick = () => { filterStatus = btn.dataset.s; load(filterStatus); };
  });

  document.getElementById('addBtn').onclick = () => {
    showModal('New Budget Request', `
      <div class="form-group">
        <label>Activity <span class="req">*</span></label>
        <select name="activity_id" required>
          <option value="">Select activity...</option>
          ${activities.map(a => `<option value="${a.activity_id}">[${a.org_acronym}] ${a.activity_title} (${fmtDate(a.activity_date)})</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Requested By <span class="req">*</span></label>
        <select name="requested_by" required>
          <option value="">Select officer...</option>
          ${officers.map(o => `<option value="${o.officer_id}">${o.full_name} — ${o.position} [${o.org_acronym}]</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Amount Requested (&#8369;) <span class="req">*</span></label>
        <input type="number" name="amount_requested" min="1" step="0.01" required>
      </div>
      <div class="form-group">
        <label>Purpose</label>
        <textarea name="purpose"></textarea>
      </div>`, async (data) => {
        await api('/api/budget', { method: 'POST', body: data });
        toast('Budget request submitted!');
        load(filterStatus);
    });
  };

  content.querySelectorAll('.reviewBtn').forEach(btn => {
    btn.onclick = async () => {
      const b = await api(`/api/budget/${btn.dataset.id}`);
      showModal('Review Budget Request', `
        <div style="background:#f8fafc;border-radius:8px;padding:12px;font-size:.85rem;margin-bottom:14px">
          <strong>${b.activity_title}</strong> &mdash; ${b.officer_name}<br>
          <span class="text-muted">Requested: &#8369;${Number(b.amount_requested).toLocaleString('en',{minimumFractionDigits:2})}</span>
          ${b.purpose ? `<br><span class="text-muted">Purpose: ${b.purpose}</span>` : ''}
        </div>
        <div class="form-group">
          <label>Decision</label>
          <select name="status">
            ${['Pending','Approved','Partially Approved','Rejected'].map(s=>`<option value="${s}" ${b.status===s?'selected':''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Amount Approved (&#8369;)</label>
          <input type="number" name="amount_approved" min="0" step="0.01" value="${b.amount_approved||0}">
        </div>
        <div class="form-group">
          <label>Reviewed By</label>
          <input type="text" name="reviewed_by" value="${b.reviewed_by||_currentUser?.fullName||''}">
        </div>
        <div class="form-group">
          <label>Remarks</label>
          <textarea name="remarks">${b.remarks||''}</textarea>
        </div>`, async (data) => {
          await api(`/api/budget/${btn.dataset.id}/review`, { method: 'PUT', body: data });
          toast('Budget request reviewed!');
          load(filterStatus);
      });
    };
  });

  content.querySelectorAll('.deleteBtn').forEach(btn => {
    btn.onclick = () => {
      confirmDelete('Delete this budget request?', async () => {
        await api(`/api/budget/${btn.dataset.id}`, { method: 'DELETE' });
        toast('Budget request deleted.', 'warning');
        load(filterStatus);
      });
    };
  });
}

async function load(status = '') {
  filterStatus = status;
  requests = await api('/api/budget' + (status ? `?status=${encodeURIComponent(status)}` : ''));
  renderTable(requests);
}

(async () => {
  await requireAuth();
  renderLayout('Budget Requests');
  [activities, officers] = await Promise.all([
    api('/api/activities'),
    api('/api/officers'),
  ]);
  load();
})();
