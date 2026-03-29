const id = new URLSearchParams(location.search).get('id');
if (!id) location.href = '/pages/activities.html';

let allOfficers = [];

async function loadView() {
  const [act, budgets] = await Promise.all([
    api(`/api/activities/${id}`),
    api(`/api/activities/${id}/budgets`),
  ]);

  document.title = `${act.activity_title} — SCOMS`;
  renderLayout(act.activity_title);
  const content = document.getElementById('content');

  const totalReq = budgets.reduce((s, b) => s + Number(b.amount_requested), 0);
  const totalApp = budgets.reduce((s, b) => s + Number(b.amount_approved),  0);

  content.innerHTML = `
    <div class="page-header">
      <div class="d-flex gap-2" style="align-items:center">
        <a href="/pages/activities.html" class="btn btn-sm btn-outline">&#8592; Back</a>
        <h5>${act.activity_title}</h5>
      </div>
      <button class="btn btn-sm btn-outline" id="editBtn">&#9998; Edit</button>
    </div>

    <div class="row" style="align-items:flex-start">
      <div style="flex:0 0 300px">
        <div class="card">
          <div class="card-header"><span>&#128198; Activity Info</span></div>
          <div class="card-body">
            <div style="margin-bottom:8px">${badge(act.status)}</div>
            ${act.description ? `<p style="color:#5a6880;font-size:.85rem;margin-bottom:12px">${act.description}</p>` : ''}
            <table style="width:100%;font-size:.82rem">
              <tr><td class="text-muted" style="padding:4px 0;width:45%">Organization</td><td>${act.org_acronym||act.org_name}</td></tr>
              <tr><td class="text-muted" style="padding:4px 0">Academic Year</td><td>${act.ay_label} — ${act.semester}</td></tr>
              <tr><td class="text-muted" style="padding:4px 0">Date</td><td>${fmtDate(act.activity_date)}</td></tr>
              <tr><td class="text-muted" style="padding:4px 0">Venue</td><td>${act.venue||'—'}</td></tr>
              <tr><td class="text-muted" style="padding:4px 0">Type</td><td>${act.activity_type}</td></tr>
            </table>
            <hr>
            <div style="background:#f8fafc;border-radius:8px;padding:12px;font-size:.85rem">
              <div style="display:flex;justify-content:space-between;margin-bottom:6px">
                <span class="text-muted">Total Requested</span>
                <span class="fw-semi">&#8369;${totalReq.toLocaleString('en',{minimumFractionDigits:2})}</span>
              </div>
              <div style="display:flex;justify-content:space-between">
                <span class="text-muted">Total Approved</span>
                <span class="fw-semi text-success">&#8369;${totalApp.toLocaleString('en',{minimumFractionDigits:2})}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="col">
        <div class="card">
          <div class="card-header">
            <span>&#128176; Budget Requests</span>
            <button class="btn btn-sm btn-outline-primary" id="addBudgetBtn">+ Add Request</button>
          </div>
          <div class="table-wrap" id="budgetTable">
            <table>
              <thead><tr><th>Requested By</th><th>Amount Req.</th><th>Amount Approved</th><th>Status</th><th>Submitted</th><th>Actions</th></tr></thead>
              <tbody id="budgetBody">
                ${renderBudgets(budgets)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>`;

  document.getElementById('addBudgetBtn').onclick = async () => {
    if (!allOfficers.length) allOfficers = await api('/api/officers?org_id=' + act.org_id);
    showModal('Add Budget Request', `
      <div class="form-group">
        <label>Requested By <span class="req">*</span></label>
        <select name="requested_by" required>
          <option value="">Select officer...</option>
          ${allOfficers.map(o => `<option value="${o.officer_id}">${o.full_name} — ${o.position}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Amount Requested (&#8369;) <span class="req">*</span></label>
        <input type="number" name="amount_requested" min="1" step="0.01" required>
      </div>
      <div class="form-group">
        <label>Purpose / Justification</label>
        <textarea name="purpose" placeholder="Describe what the budget will be used for..."></textarea>
      </div>`, async (data) => {
        data.activity_id = id;
        await api('/api/budget', { method: 'POST', body: data });
        toast('Budget request submitted!');
        const newBudgets = await api(`/api/activities/${id}/budgets`);
        document.getElementById('budgetBody').innerHTML = renderBudgets(newBudgets);
        bindBudgetActions();
    });
  };

  document.getElementById('editBtn').onclick = async () => {
    const [orgs, years] = await Promise.all([api('/api/organizations'), api('/api/academic-years')]);
    showModal('Edit Activity', `
      <div class="form-row cols-2">
        <div class="form-group"><label>Organization <span class="req">*</span></label>
          <select name="org_id" required>${orgs.map(o=>`<option value="${o.org_id}" ${act.org_id==o.org_id?'selected':''}>${o.org_name}</option>`).join('')}</select>
        </div>
        <div class="form-group"><label>Academic Year <span class="req">*</span></label>
          <select name="ay_id" required>${years.map(y=>`<option value="${y.ay_id}" ${act.ay_id==y.ay_id?'selected':''}>${y.ay_label} — ${y.semester}</option>`).join('')}</select>
        </div>
      </div>
      <div class="form-group"><label>Activity Title <span class="req">*</span></label><input type="text" name="activity_title" value="${act.activity_title}" required></div>
      <div class="form-group"><label>Description</label><textarea name="description">${act.description||''}</textarea></div>
      <div class="form-row cols-2">
        <div class="form-group"><label>Date <span class="req">*</span></label><input type="date" name="activity_date" value="${act.activity_date?.split('T')[0]||''}" required></div>
        <div class="form-group"><label>Venue</label><input type="text" name="venue" value="${act.venue||''}"></div>
      </div>
      <div class="form-row cols-2">
        <div class="form-group"><label>Type</label><select name="activity_type">${['Academic','Cultural','Sports','Community Service','Others'].map(t=>`<option value="${t}" ${act.activity_type===t?'selected':''}>${t}</option>`).join('')}</select></div>
        <div class="form-group"><label>Status</label><select name="status">${['Planned','Ongoing','Completed','Cancelled'].map(s=>`<option value="${s}" ${act.status===s?'selected':''}>${s}</option>`).join('')}</select></div>
      </div>`, async (data) => {
        await api(`/api/activities/${id}`, { method: 'PUT', body: data });
        toast('Activity updated!');
        loadView();
    });
  };

  bindBudgetActions();
}

function renderBudgets(budgets) {
  if (!budgets.length) return `<tr><td colspan="6" style="text-align:center;padding:20px;color:#8a99b8">No budget requests yet.</td></tr>`;
  return budgets.map(b => `
    <tr>
      <td><div class="fw-semi">${b.officer_name}</div><div class="text-muted" style="font-size:.75rem">${b.position}</div></td>
      <td>&#8369;${Number(b.amount_requested).toLocaleString('en',{minimumFractionDigits:2})}</td>
      <td class="text-success">&#8369;${Number(b.amount_approved).toLocaleString('en',{minimumFractionDigits:2})}</td>
      <td>${badge(b.status)}</td>
      <td class="text-muted">${fmtDate(b.submitted_at)}</td>
      <td>
        <button class="btn btn-xs btn-outline-primary reviewBtn" data-id="${b.budget_id}">&#10003; Review</button>
        <button class="btn btn-xs btn-outline-danger delBudgetBtn" data-id="${b.budget_id}">&#128465;</button>
      </td>
    </tr>`).join('');
}

function bindBudgetActions() {
  document.querySelectorAll('.reviewBtn').forEach(btn => {
    btn.onclick = async () => {
      const b = await api(`/api/budget/${btn.dataset.id}`);
      showModal('Review Budget Request', `
        <div style="background:#f8fafc;border-radius:8px;padding:12px;font-size:.85rem;margin-bottom:14px">
          <strong>${b.activity_title}</strong> &mdash; ${b.officer_name} (${b.position})<br>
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
          const newBudgets = await api(`/api/activities/${id}/budgets`);
          document.getElementById('budgetBody').innerHTML = renderBudgets(newBudgets);
          bindBudgetActions();
      });
    };
  });

  document.querySelectorAll('.delBudgetBtn').forEach(btn => {
    btn.onclick = () => {
      confirmDelete('Delete this budget request?', async () => {
        await api(`/api/budget/${btn.dataset.id}`, { method: 'DELETE' });
        toast('Budget request deleted.', 'warning');
        const newBudgets = await api(`/api/activities/${id}/budgets`);
        document.getElementById('budgetBody').innerHTML = renderBudgets(newBudgets);
        bindBudgetActions();
      });
    };
  });
}

(async () => {
  await requireAuth();
  await loadView();
})();
