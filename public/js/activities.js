let activities = [], orgs = [], years = [], currentAY = null;

function actForm(data = {}) {
  return `
    <div class="form-row cols-2">
      <div class="form-group">
        <label>Organization <span class="req">*</span></label>
        <select name="org_id" required>
          <option value="">Select...</option>
          ${orgs.map(o => `<option value="${o.org_id}" ${data.org_id==o.org_id?'selected':''}>${o.org_name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Academic Year <span class="req">*</span></label>
        <select name="ay_id" required>
          <option value="">Select...</option>
          ${years.map(y => `<option value="${y.ay_id}" ${(data.ay_id||currentAY?.ay_id)==y.ay_id?'selected':''}>${y.ay_label} — ${y.semester}${y.is_current?' (Current)':''}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="form-group">
      <label>Activity Title <span class="req">*</span></label>
      <input type="text" name="activity_title" value="${data.activity_title||''}" required>
    </div>
    <div class="form-group">
      <label>Description</label>
      <textarea name="description">${data.description||''}</textarea>
    </div>
    <div class="form-row cols-2">
      <div class="form-group">
        <label>Activity Date <span class="req">*</span></label>
        <input type="date" name="activity_date" value="${data.activity_date?.split('T')[0]||''}" required>
      </div>
      <div class="form-group">
        <label>Venue</label>
        <input type="text" name="venue" value="${data.venue||''}">
      </div>
    </div>
    <div class="form-row cols-2">
      <div class="form-group">
        <label>Activity Type</label>
        <select name="activity_type">
          ${['Academic','Cultural','Sports','Community Service','Others'].map(t =>
            `<option value="${t}" ${(data.activity_type||'Others')===t?'selected':''}>${t}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Status</label>
        <select name="status">
          ${['Planned','Ongoing','Completed','Cancelled'].map(s =>
            `<option value="${s}" ${(data.status||'Planned')===s?'selected':''}>${s}</option>`).join('')}
        </select>
      </div>
    </div>`;
}

function renderTable(list) {
  const content = document.getElementById('content');
  content.innerHTML = `
    <div class="page-header">
      <h5>Activities</h5>
      <button class="btn btn-primary" id="addBtn">+ Add Activity</button>
    </div>

    <div class="filter-bar">
      <label>Organization:</label>
      <select id="filterOrg">
        <option value="">All</option>
        ${orgs.map(o => `<option value="${o.org_id}">${o.org_acronym||o.org_name}</option>`).join('')}
      </select>
      <label>Academic Year:</label>
      <select id="filterAY">
        <option value="">All</option>
        ${years.map(y => `<option value="${y.ay_id}" ${y.is_current?'selected':''}>${y.ay_label} — ${y.semester}${y.is_current?' (Current)':''}</option>`).join('')}
      </select>
      <label>Status:</label>
      <select id="filterStatus">
        <option value="">All</option>
        ${['Planned','Ongoing','Completed','Cancelled'].map(s => `<option value="${s}">${s}</option>`).join('')}
      </select>
      <button class="btn btn-sm btn-outline" id="clearFilters">Clear</button>
    </div>

    <div class="card">
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>#</th><th>Activity Title</th><th>Organization</th><th>Date</th><th>Venue</th><th>Type</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            ${list.length ? list.map((a, i) => `
            <tr>
              <td class="text-muted">${i+1}</td>
              <td class="fw-semi">${a.activity_title}</td>
              <td><span class="badge badge-light">${a.org_acronym||a.org_name}</span></td>
              <td class="text-muted">${fmtDate(a.activity_date)}</td>
              <td class="text-muted">${a.venue||'—'}</td>
              <td class="text-muted">${a.activity_type}</td>
              <td>${badge(a.status)}</td>
              <td>
                <a href="/pages/activity-view.html?id=${a.activity_id}" class="btn btn-xs btn-outline-primary">&#128065; View</a>
                <button class="btn btn-xs btn-outline editBtn" data-id="${a.activity_id}">&#9998;</button>
                <button class="btn btn-xs btn-outline-danger deleteBtn" data-id="${a.activity_id}" data-name="${a.activity_title}">&#128465;</button>
              </td>
            </tr>`).join('') : `<tr><td colspan="8" style="text-align:center;padding:24px;color:#8a99b8">No activities found.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>`;

  const applyFilters = () => load(
    document.getElementById('filterOrg').value,
    document.getElementById('filterAY').value,
    document.getElementById('filterStatus').value
  );
  document.getElementById('filterOrg').onchange    = applyFilters;
  document.getElementById('filterAY').onchange     = applyFilters;
  document.getElementById('filterStatus').onchange = applyFilters;
  document.getElementById('clearFilters').onclick  = () => load();

  document.getElementById('addBtn').onclick = () => {
    showModal('Add Activity', actForm(), async (data) => {
      await api('/api/activities', { method: 'POST', body: data });
      toast('Activity added!');
      load();
    });
  };

  content.querySelectorAll('.editBtn').forEach(btn => {
    btn.onclick = async () => {
      const act = await api(`/api/activities/${btn.dataset.id}`);
      showModal('Edit Activity', actForm(act), async (data) => {
        await api(`/api/activities/${btn.dataset.id}`, { method: 'PUT', body: data });
        toast('Activity updated!');
        load();
      });
    };
  });

  content.querySelectorAll('.deleteBtn').forEach(btn => {
    btn.onclick = () => {
      confirmDelete(`Delete activity <strong>${btn.dataset.name}</strong>?`, async () => {
        await api(`/api/activities/${btn.dataset.id}`, { method: 'DELETE' });
        toast('Activity deleted.', 'warning');
        load();
      });
    };
  });
}

async function load(orgId='', ayId='', status='') {
  const qs = new URLSearchParams();
  if (orgId)  qs.set('org_id', orgId);
  if (ayId)   qs.set('ay_id',  ayId);
  else if (currentAY) qs.set('ay_id', currentAY.ay_id);
  if (status) qs.set('status', status);
  activities = await api('/api/activities?' + qs);
  renderTable(activities);
  if (orgId)  document.getElementById('filterOrg').value    = orgId;
  if (ayId || currentAY) document.getElementById('filterAY').value = ayId || currentAY?.ay_id;
  if (status) document.getElementById('filterStatus').value = status;
}

(async () => {
  await requireAuth();
  renderLayout('Activities');
  [orgs, years, currentAY] = await Promise.all([
    api('/api/organizations'),
    api('/api/academic-years'),
    api('/api/academic-years/current'),
  ]);
  load();
})();
