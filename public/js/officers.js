let officers = [], orgs = [], years = [], currentAY = null;

function officerForm(data = {}) {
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
    <div class="form-row cols-2">
      <div class="form-group">
        <label>Full Name <span class="req">*</span></label>
        <input type="text" name="full_name" value="${data.full_name||''}" required>
      </div>
      <div class="form-group">
        <label>Student ID <span class="req">*</span></label>
        <input type="text" name="student_id" value="${data.student_id||''}" required>
      </div>
    </div>
    <div class="form-row cols-2">
      <div class="form-group">
        <label>Position <span class="req">*</span></label>
        <input type="text" name="position" placeholder="e.g. President" value="${data.position||''}" required>
      </div>
      <div class="form-group">
        <label>Status</label>
        <select name="status">
          ${['Active','Resigned','Removed','Completed'].map(s =>
            `<option value="${s}" ${(data.status||'Active')===s?'selected':''}>${s}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="form-row cols-3">
      <div class="form-group">
        <label>Course</label>
        <input type="text" name="course" placeholder="e.g. BSCS" value="${data.course||''}">
      </div>
      <div class="form-group">
        <label>Year Level</label>
        <select name="year_level">
          <option value="">—</option>
          ${[1,2,3,4,5].map(y => `<option value="${y}" ${data.year_level==y?'selected':''}>${y}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Contact Number</label>
        <input type="text" name="contact_number" value="${data.contact_number||''}">
      </div>
    </div>
    <div class="form-group">
      <label>Email</label>
      <input type="email" name="contact_email" value="${data.contact_email||''}">
    </div>
    <div class="form-group">
      <label>Remarks</label>
      <textarea name="remarks">${data.remarks||''}</textarea>
    </div>`;
}

function renderTable(list) {
  const content = document.getElementById('content');
  const params = new URLSearchParams(location.search);
  const filterOrg = params.get('org_id') || '';
  const filterAY  = params.get('ay_id')  || currentAY?.ay_id || '';

  content.innerHTML = `
    <div class="page-header">
      <h5>Officers</h5>
      <button class="btn btn-primary" id="addBtn">+ Add Officer</button>
    </div>

    <div class="filter-bar">
      <label>Organization:</label>
      <select id="filterOrg">
        <option value="">All</option>
        ${orgs.map(o => `<option value="${o.org_id}" ${filterOrg==o.org_id?'selected':''}>${o.org_acronym||o.org_name}</option>`).join('')}
      </select>
      <label>Academic Year:</label>
      <select id="filterAY">
        <option value="">All</option>
        ${years.map(y => `<option value="${y.ay_id}" ${filterAY==y.ay_id?'selected':''}>${y.ay_label} — ${y.semester}${y.is_current?' (Current)':''}</option>`).join('')}
      </select>
      <button class="btn btn-sm btn-outline" id="clearFilters">Clear</button>
    </div>

    <div class="card">
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>#</th><th>Student ID</th><th>Full Name</th><th>Position</th><th>Organization</th><th>Academic Year</th><th>Course/Year</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            ${list.length ? list.map((o, i) => `
            <tr>
              <td class="text-muted">${i+1}</td>
              <td><code>${o.student_id}</code></td>
              <td class="fw-semi">${o.full_name}</td>
              <td>${o.position}</td>
              <td><span class="badge badge-light">${o.org_acronym||o.org_name}</span></td>
              <td class="text-muted">${o.ay_label} — ${o.semester}</td>
              <td class="text-muted">${o.course||'—'} ${o.year_level?'Y'+o.year_level:''}</td>
              <td>${badge(o.status)}</td>
              <td>
                <a href="/pages/officer-view.html?id=${o.officer_id}" class="btn btn-xs btn-outline-primary">&#128065; View</a>
                <button class="btn btn-xs btn-outline editBtn" data-id="${o.officer_id}">&#9998;</button>
                <button class="btn btn-xs btn-outline-danger deleteBtn" data-id="${o.officer_id}" data-name="${o.full_name}">&#128465;</button>
              </td>
            </tr>`).join('') : `<tr><td colspan="9" style="text-align:center;padding:24px;color:#8a99b8">No officers found.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>`;

  const applyFilters = () => {
    const oid = document.getElementById('filterOrg').value;
    const aid = document.getElementById('filterAY').value;
    const url = new URL(location.href);
    oid ? url.searchParams.set('org_id', oid) : url.searchParams.delete('org_id');
    aid ? url.searchParams.set('ay_id',  aid) : url.searchParams.delete('ay_id');
    history.replaceState(null,'',url);
    load(oid, aid);
  };

  document.getElementById('filterOrg').onchange = applyFilters;
  document.getElementById('filterAY').onchange  = applyFilters;
  document.getElementById('clearFilters').onclick = () => {
    history.replaceState(null,'','/pages/officers.html');
    load();
  };

  document.getElementById('addBtn').onclick = () => {
    showModal('Add Officer', officerForm(), async (data) => {
      await api('/api/officers', { method: 'POST', body: data });
      toast('Officer added!');
      load(document.getElementById('filterOrg').value, document.getElementById('filterAY').value);
    });
  };

  content.querySelectorAll('.editBtn').forEach(btn => {
    btn.onclick = async () => {
      const of = await api(`/api/officers/${btn.dataset.id}`);
      showModal('Edit Officer', officerForm(of), async (data) => {
        await api(`/api/officers/${btn.dataset.id}`, { method: 'PUT', body: data });
        toast('Officer updated!');
        load(document.getElementById('filterOrg').value, document.getElementById('filterAY').value);
      });
    };
  });

  content.querySelectorAll('.deleteBtn').forEach(btn => {
    btn.onclick = () => {
      confirmDelete(`Delete officer record for <strong>${btn.dataset.name}</strong>?`, async () => {
        await api(`/api/officers/${btn.dataset.id}`, { method: 'DELETE' });
        toast('Officer deleted.', 'warning');
        load(document.getElementById('filterOrg').value, document.getElementById('filterAY').value);
      });
    };
  });
}

async function load(orgId = '', ayId = '') {
  const params = new URLSearchParams(location.search);
  const oid = orgId || params.get('org_id') || '';
  const aid = ayId  || params.get('ay_id')  || currentAY?.ay_id || '';
  const qs = new URLSearchParams();
  if (oid) qs.set('org_id', oid);
  if (aid) qs.set('ay_id',  aid);
  officers = await api('/api/officers' + (qs.toString() ? '?'+qs : ''));
  renderTable(officers);
}

(async () => {
  await requireAuth();
  renderLayout('Officers');
  [orgs, years, currentAY] = await Promise.all([
    api('/api/organizations'),
    api('/api/academic-years'),
    api('/api/academic-years/current'),
  ]);
  load();
})();
