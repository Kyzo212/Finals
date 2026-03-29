(async () => {
  await requireAuth();
  renderLayout('Dashboard');
  const content = document.getElementById('content');

  const [stats, recentActs, recentBudgets] = await Promise.all([
    api('/api/users/stats'),
    api('/api/activities?ay_id=' + (await api('/api/academic-years/current').then(ay => ay?.ay_id || 0))),
    api('/api/budget'),
  ]);

  const ay = stats.current_ay;

  content.innerHTML = `
    ${ay ? `
    <div class="alert alert-info" style="margin-bottom:20px">
      &#128197; Current Academic Year:
      <strong>${ay.ay_label} — ${ay.semester} Semester</strong>
      (${fmtDate(ay.start_date)} – ${fmtDate(ay.end_date)})
    </div>` : ''}

    <div class="row" style="margin-bottom:20px">
      <div class="col">
        <div class="stat-card" style="background:linear-gradient(135deg,#2d4a8a,#1a2340)">
          <div class="stat-icon">&#127970;</div>
          <div class="stat-num">${stats.orgs}</div>
          <div class="stat-lbl">Active Organizations</div>
        </div>
      </div>
      <div class="col">
        <div class="stat-card" style="background:linear-gradient(135deg,#15803d,#0d5f30)">
          <div class="stat-icon">&#128101;</div>
          <div class="stat-num">${stats.officers}</div>
          <div class="stat-lbl">Officers This Term</div>
        </div>
      </div>
      <div class="col">
        <div class="stat-card" style="background:linear-gradient(135deg,#d97706,#b45309)">
          <div class="stat-icon">&#128176;</div>
          <div class="stat-num">${stats.pending}</div>
          <div class="stat-lbl">Pending Budget Requests</div>
        </div>
      </div>
      <div class="col">
        <div class="stat-card" style="background:linear-gradient(135deg,#7c3aed,#5b21b6)">
          <div class="stat-icon">&#128198;</div>
          <div class="stat-num">${stats.activities}</div>
          <div class="stat-lbl">Activities This Term</div>
        </div>
      </div>
    </div>

    <div class="row">
      <div class="col">
        <div class="card">
          <div class="card-header">
            <span>&#128198; Recent Activities</span>
            <a href="/pages/activities.html" class="btn btn-sm btn-outline-primary">View All</a>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Activity</th><th>Org</th><th>Date</th><th>Status</th></tr></thead>
              <tbody>
                ${recentActs.slice(0, 5).map(a => `
                <tr>
                  <td class="fw-semi">${a.activity_title}</td>
                  <td><span class="badge badge-light">${a.org_acronym || a.org_name}</span></td>
                  <td class="text-muted">${fmtDate(a.activity_date)}</td>
                  <td>${badge(a.status)}</td>
                </tr>`).join('') || '<tr><td colspan="4" style="text-align:center;padding:20px;color:#8a99b8">No activities yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div class="col">
        <div class="card">
          <div class="card-header">
            <span>&#128176; Recent Budget Requests</span>
            <a href="/pages/budget.html" class="btn btn-sm btn-outline-primary">View All</a>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Activity</th><th>Org</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>
                ${recentBudgets.slice(0, 5).map(b => `
                <tr>
                  <td class="fw-semi">${b.activity_title}</td>
                  <td><span class="badge badge-light">${b.org_acronym}</span></td>
                  <td>&#8369;${Number(b.amount_requested).toLocaleString('en', {minimumFractionDigits:2})}</td>
                  <td>${badge(b.status)}</td>
                </tr>`).join('') || '<tr><td colspan="4" style="text-align:center;padding:20px;color:#8a99b8">No requests yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;
})();
