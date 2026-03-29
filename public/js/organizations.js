let orgs = [];

function orgForm(data = {}) {
  return `
    <div class="form-group">
      <label>Organization Name <span class="req">*</span></label>
      <input type="text" name="org_name" value="${data.org_name||''}" required>
    </div>
    <div class="form-row cols-2">
      <div class="form-group">
        <label>Acronym</label>
        <input type="text" name="org_acronym" value="${data.org_acronym||''}">
      </div>
      <div class="form-group">
        <label>Type</label>
        <select name="org_type">
          ${['Academic','Non-Academic','Civic','Religious'].map(t =>
            `<option value="${t}" ${data.org_type===t?'selected':''}>${t}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="form-group">
      <label>Status</label>
      <select name="status">
        <option value="Active"   ${data.status==='Active'  ?'selected':''}>Active</option>
        <option value="Inactive" ${data.status==='Inactive'?'selected':''}>Inactive</option>
      </select>
    </div>`;
}

function renderTable(list) {
  const content = document.getElementById('content');
  content.innerHTML = `
    <div class="page-header">
      <h5>Organizations</h5>
      <button class="btn btn-primary" id="addBtn">+ Add Organization</button>
    </div>

    <div class="filter-bar">
      <label>Search:</label>
      <input type="text" id="searchInput" placeholder="Name or acronym..." style="max-width:260px" value="">
      <button class="btn btn-sm btn-outline" id="searchBtn">Search</button>
      <button class="btn btn-sm btn-outline" id="clearBtn">Clear</button>
    </div>

    <div class="card">
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>#</th><th>Organization Name</th><th>Acronym</th><th>Type</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            ${list.length ? list.map((o, i) => `
            <tr>
              <td class="text-muted">${i+1}</td>
              <td class="fw-semi">${o.org_name}</td>
              <td><span class="badge badge-light">${o.org_acronym||'—'}</span></td>
              <td>${o.org_type}</td>
              <td>${badge(o.status)}</td>
              <td>
                <a href="/pages/officers.html?org_id=${o.org_id}" class="btn btn-xs btn-outline-primary" title="View Officers">&#128101; Officers</a>
                <button class="btn btn-xs btn-outline editBtn" data-id="${o.org_id}">&#9998; Edit</button>
                <button class="btn btn-xs btn-outline-danger deleteBtn" data-id="${o.org_id}" data-name="${o.org_name}">&#128465; Delete</button>
              </td>
            </tr>`).join('') : `<tr><td colspan="6" style="text-align:center;padding:24px;color:#8a99b8">No organizations found.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>`;

  document.getElementById('addBtn').onclick = () => {
    showModal('Add Organization', orgForm(), async (data) => {
      await api('/api/organizations', { method: 'POST', body: data });
      toast('Organization added!');
      load();
    });
  };

  document.getElementById('searchBtn').onclick = () => load(document.getElementById('searchInput').value);
  document.getElementById('clearBtn').onclick   = () => { document.getElementById('searchInput').value=''; load(); };
  document.getElementById('searchInput').onkeydown = (e) => { if (e.key==='Enter') load(e.target.value); };

  content.querySelectorAll('.editBtn').forEach(btn => {
    btn.onclick = async () => {
      const org = orgs.find(o => o.org_id == btn.dataset.id);
      showModal('Edit Organization', orgForm(org), async (data) => {
        await api(`/api/organizations/${btn.dataset.id}`, { method: 'PUT', body: data });
        toast('Organization updated!');
        load();
      });
    };
  });

  content.querySelectorAll('.deleteBtn').forEach(btn => {
    btn.onclick = () => {
      confirmDelete(`Delete <strong>${btn.dataset.name}</strong>? All linked officers and activities will also be deleted.`, async () => {
        await api(`/api/organizations/${btn.dataset.id}`, { method: 'DELETE' });
        toast('Organization deleted.', 'warning');
        load();
      });
    };
  });
}

async function load(search = '') {
  orgs = await api('/api/organizations' + (search ? `?search=${encodeURIComponent(search)}` : ''));
  renderTable(orgs);
  if (search) document.getElementById('searchInput').value = search;
}

(async () => {
  await requireAuth();
  renderLayout('Organizations');
  load();
})();
