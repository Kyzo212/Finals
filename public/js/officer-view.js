const id = new URLSearchParams(location.search).get('id');
if (!id) location.href = '/pages/officers.html';

const LOG_TYPES = ['Note','Commendation','Warning','Suspension'];

async function loadView() {
  const [of, logs, budgets] = await Promise.all([
    api(`/api/officers/${id}`),
    api(`/api/officers/${id}/logs`),
    api(`/api/officers/${id}/budgets`),
  ]);

  document.title = `${of.full_name} — SCOMS`;
  renderLayout(of.full_name);
  const content = document.getElementById('content');

  content.innerHTML = `
    <div class="page-header">
      <div class="d-flex gap-2" style="align-items:center">
        <a href="/pages/officers.html" class="btn btn-sm btn-outline">&#8592; Back</a>
        <h5>Officer Profile</h5>
      </div>
      <button class="btn btn-sm btn-outline" id="editBtn">&#9998; Edit Officer</button>
    </div>

    <div class="row" style="align-items:flex-start">
      <!-- Profile Card -->
      <div style="flex:0 0 280px">
        <div class="card">
          <div class="card-body" style="text-align:center;padding-top:28px">
            <div class="profile-avatar">&#128100;</div>
            <div class="fw-bold" style="font-size:1rem;margin-bottom:4px">${of.full_name}</div>
            <div class="text-muted" style="font-size:.85rem;margin-bottom:8px">${of.position}</div>
            ${badge(of.status)}
            <hr>
            <table style="width:100%;font-size:.82rem;text-align:left">
              <tr><td class="text-muted" style="padding:4px 0;width:45%">Student ID</td><td><code>${of.student_id}</code></td></tr>
              <tr><td class="text-muted" style="padding:4px 0">Organization</td><td>${of.org_acronym||of.org_name}</td></tr>
              <tr><td class="text-muted" style="padding:4px 0">Academic Year</td><td>${of.ay_label} — ${of.semester}</td></tr>
              <tr><td class="text-muted" style="padding:4px 0">Course</td><td>${of.course||'—'}</td></tr>
              <tr><td class="text-muted" style="padding:4px 0">Year Level</td><td>${of.year_level?'Year '+of.year_level:'—'}</td></tr>
              <tr><td class="text-muted" style="padding:4px 0">Email</td><td style="word-break:break-all">${of.contact_email||'—'}</td></tr>
              <tr><td class="text-muted" style="padding:4px 0">Contact</td><td>${of.contact_number||'—'}</td></tr>
            </table>
            ${of.remarks ? `<div class="alert alert-info mt-2" style="font-size:.8rem;text-align:left"><strong>Remarks:</strong> ${of.remarks}</div>` : ''}
          </div>
        </div>
      </div>

      <div class="col">
        <!-- Accountability Logs -->
        <div class="card" style="margin-bottom:16px">
          <div class="card-header">
            <span>&#9989; Accountability History</span>
            <button class="btn btn-sm btn-outline-primary" id="addLogBtn">+ Add Log</button>
          </div>
          <div class="table-wrap" id="logsTable">
            <table>
              <thead><tr><th>Type</th><th>Description</th><th>Logged By</th><th>Date</th><th></th></tr></thead>
              <tbody id="logsBody">
                ${renderLogs(logs)}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Budget Requests -->
        <div class="card">
          <div class="card-header"><span>&#128176; Budget Requests Filed</span></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Activity</th><th>Date</th><th>Amount Requested</th><th>Status</th></tr></thead>
              <tbody>
                ${budgets.length ? budgets.map(b => `
                <tr>
                  <td class="fw-semi">${b.activity_title}</td>
                  <td class="text-muted">${fmtDate(b.activity_date)}</td>
                  <td>&#8369;${Number(b.amount_requested).toLocaleString('en',{minimumFractionDigits:2})}</td>
                  <td>${badge(b.status)}</td>
                </tr>`).join('') : `<tr><td colspan="4" style="text-align:center;padding:20px;color:#8a99b8">No budget requests filed.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>`;

  document.getElementById('addLogBtn').onclick = () => {
    showModal('Add Accountability Log', `
      <div class="form-group">
        <label>Log Type</label>
        <div style="display:flex;gap:14px;flex-wrap:wrap">
          ${LOG_TYPES.map(t => `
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
        data.officer_id = id;
        await api('/api/accountability', { method: 'POST', body: data });
        toast('Log added!');
        const newLogs = await api(`/api/officers/${id}/logs`);
        document.getElementById('logsBody').innerHTML = renderLogs(newLogs);
        bindDeleteLogs();
    });
  };

  document.getElementById('editBtn').onclick = async () => {
    const [orgs, years] = await Promise.all([api('/api/organizations'), api('/api/academic-years')]);
    const formHTML = `
      <div class="form-row cols-2">
        <div class="form-group"><label>Organization <span class="req">*</span></label>
          <select name="org_id" required>${orgs.map(o => `<option value="${o.org_id}" ${of.org_id==o.org_id?'selected':''}>${o.org_name}</option>`).join('')}</select>
        </div>
        <div class="form-group"><label>Academic Year <span class="req">*</span></label>
          <select name="ay_id" required>${years.map(y => `<option value="${y.ay_id}" ${of.ay_id==y.ay_id?'selected':''}>${y.ay_label} — ${y.semester}</option>`).join('')}</select>
        </div>
      </div>
      <div class="form-row cols-2">
        <div class="form-group"><label>Full Name <span class="req">*</span></label><input type="text" name="full_name" value="${of.full_name}" required></div>
        <div class="form-group"><label>Student ID <span class="req">*</span></label><input type="text" name="student_id" value="${of.student_id}" required></div>
      </div>
      <div class="form-row cols-2">
        <div class="form-group"><label>Position <span class="req">*</span></label><input type="text" name="position" value="${of.position}" required></div>
        <div class="form-group"><label>Status</label>
          <select name="status">${['Active','Resigned','Removed','Completed'].map(s=>`<option value="${s}" ${of.status===s?'selected':''}>${s}</option>`).join('')}</select>
        </div>
      </div>
      <div class="form-group"><label>Email</label><input type="email" name="contact_email" value="${of.contact_email||''}"></div>
      <div class="form-group"><label>Remarks</label><textarea name="remarks">${of.remarks||''}</textarea></div>`;
    showModal('Edit Officer', formHTML, async (data) => {
      await api(`/api/officers/${id}`, { method: 'PUT', body: data });
      toast('Officer updated!');
      loadView();
    });
  };

  bindDeleteLogs();
}

function renderLogs(logs) {
  if (!logs.length) return `<tr><td colspan="5" style="text-align:center;padding:20px;color:#8a99b8">No accountability logs yet.</td></tr>`;
  return logs.map(l => `
    <tr>
      <td>${badge(l.log_type)}</td>
      <td>${l.description}</td>
      <td class="text-muted">${l.logged_by||'—'}</td>
      <td class="text-muted">${fmtDate(l.logged_at)}</td>
      <td><button class="btn btn-xs btn-outline-danger delLogBtn" data-id="${l.log_id}">&#128465;</button></td>
    </tr>`).join('');
}

function bindDeleteLogs() {
  document.querySelectorAll('.delLogBtn').forEach(btn => {
    btn.onclick = () => {
      confirmDelete('Delete this accountability log?', async () => {
        await api(`/api/accountability/${btn.dataset.id}`, { method: 'DELETE' });
        toast('Log deleted.', 'warning');
        const newLogs = await api(`/api/officers/${id}/logs`);
        document.getElementById('logsBody').innerHTML = renderLogs(newLogs);
        bindDeleteLogs();
      });
    };
  });
}

(async () => {
  await requireAuth();
  await loadView();
})();
