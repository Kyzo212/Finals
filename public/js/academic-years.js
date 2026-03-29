let years = [];

function ayForm(data = {}) {
  return `
    <div class="form-row cols-2">
      <div class="form-group">
        <label>Year Label <span class="req">*</span></label>
        <input type="text" name="ay_label" placeholder="e.g. 2025-2026" value="${data.ay_label||''}" required>
      </div>
      <div class="form-group">
        <label>Semester <span class="req">*</span></label>
        <select name="semester" required>
          ${['1st','2nd','Summer'].map(s =>
            `<option value="${s}" ${data.semester===s?'selected':''}>${s} Semester</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="form-row cols-2">
      <div class="form-group">
        <label>Start Date</label>
        <input type="date" name="start_date" value="${data.start_date?.split('T')[0]||''}">
      </div>
      <div class="form-group">
        <label>End Date</label>
        <input type="date" name="end_date" value="${data.end_date?.split('T')[0]||''}">
      </div>
    </div>
    <div class="form-check">
      <input type="checkbox" name="is_current" id="isCurrent" ${data.is_current?'checked':''}>
      <label for="isCurrent" style="margin:0;font-weight:500">Set as Current Academic Year</label>
    </div>`;
}

function renderTable(list) {
  const content = document.getElementById('content');
  content.innerHTML = `
    <div class="page-header">
      <h5>Academic Years</h5>
      <button class="btn btn-primary" id="addBtn">+ Add Academic Year</button>
    </div>
    <div class="card">
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>#</th><th>Year</th><th>Semester</th><th>Start Date</th><th>End Date</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            ${list.map((y, i) => `
            <tr style="${y.is_current?'background:#eff6ff':''}">
              <td class="text-muted">${i+1}</td>
              <td class="fw-semi">${y.ay_label}</td>
              <td>${y.semester} Semester</td>
              <td class="text-muted">${fmtDate(y.start_date)}</td>
              <td class="text-muted">${fmtDate(y.end_date)}</td>
              <td>${y.is_current ? '<span class="badge badge-primary">&#11088; Current</span>' : '<span class="text-muted">—</span>'}</td>
              <td>
                <button class="btn btn-xs btn-outline editBtn" data-id="${y.ay_id}">&#9998; Edit</button>
                ${!y.is_current ? `<button class="btn btn-xs btn-outline-danger deleteBtn" data-id="${y.ay_id}" data-name="${y.ay_label} ${y.semester}">&#128465;</button>` : ''}
              </td>
            </tr>`).join('') || '<tr><td colspan="7" style="text-align:center;padding:24px;color:#8a99b8">No academic years found.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>`;

  document.getElementById('addBtn').onclick = () => {
    showModal('Add Academic Year', ayForm(), async (data) => {
      await api('/api/academic-years', { method: 'POST', body: data });
      toast('Academic year added!');
      load();
    });
  };

  content.querySelectorAll('.editBtn').forEach(btn => {
    btn.onclick = () => {
      const y = years.find(x => x.ay_id == btn.dataset.id);
      showModal('Edit Academic Year', ayForm(y), async (data) => {
        await api(`/api/academic-years/${btn.dataset.id}`, { method: 'PUT', body: data });
        toast('Academic year updated!');
        load();
      });
    };
  });

  content.querySelectorAll('.deleteBtn').forEach(btn => {
    btn.onclick = () => {
      confirmDelete(`Delete academic year <strong>${btn.dataset.name}</strong>?`, async () => {
        await api(`/api/academic-years/${btn.dataset.id}`, { method: 'DELETE' });
        toast('Academic year deleted.', 'warning');
        load();
      });
    };
  });
}

async function load() {
  years = await api('/api/academic-years');
  renderTable(years);
}

(async () => {
  await requireAuth();
  renderLayout('Academic Years');
  load();
})();
