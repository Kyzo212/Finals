(async () => {
  await requireAuth();
  renderLayout('Dashboard');
  const content = document.getElementById('content');

  const [stats, recentActs, recentBudgets] = await Promise.all([
    api('/api/users/stats'),
    api('/api/activities?ay_id=' + (await api('/api/academic-years/current').then(ay => ay?.ay_id || 0))),
    api('/api/budget'),
  ]);

  const ay  = stats.current_ay;
  const u   = _currentUser || {};

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  content.innerHTML = `
    <!-- Hero Banner -->
    <div class="hero-banner">
      <div class="hero-greeting">${greeting},</div>
      <h2>${u.fullName || 'Welcome'} &#128075;</h2>
      <div class="hero-sub">
        ${ay
          ? `&#128197; Current Academic Year: <strong>${ay.ay_label} — ${ay.semester} Semester</strong>
             &nbsp;&bull;&nbsp; ${fmtDate(ay.start_date)} – ${fmtDate(ay.end_date)}`
          : 'No active academic year set.'}
      </div>
    </div>

    <!-- Stat Cards -->
    <div class="row" style="margin-bottom:24px">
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


    <!-- Recent Tables -->
    <div class="row">
      <div class="col">
        <div class="card">
          <div class="card-header">
            <span>&#128198; Recent Activities</span>
            <a href="/pages/activities.html" class="btn btn-sm btn-outline-primary">View All</a>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>Activity</th><th>Org</th><th>Date</th><th>Status</th></tr>
              </thead>
              <tbody>
                ${recentActs.slice(0, 5).map(a => `
                <tr>
                  <td class="fw-semi">${a.activity_title}</td>
                  <td><span class="badge badge-light">${a.org_acronym || a.org_name}</span></td>
                  <td class="text-muted">${fmtDate(a.activity_date)}</td>
                  <td>${badge(a.status)}</td>
                </tr>`).join('') || '<tr><td colspan="4" style="text-align:center;padding:24px;color:#8a99b8">No activities yet.</td></tr>'}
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
              <thead>
                <tr><th>Activity</th><th>Org</th><th>Amount</th><th>Status</th></tr>
              </thead>
              <tbody>
                ${recentBudgets.slice(0, 5).map(b => `
                <tr>
                  <td class="fw-semi">${b.activity_title}</td>
                  <td><span class="badge badge-light">${b.org_acronym}</span></td>
                  <td>&#8369;${Number(b.amount_requested).toLocaleString('en', {minimumFractionDigits:2})}</td>
                  <td>${badge(b.status)}</td>
                </tr>`).join('') || '<tr><td colspan="4" style="text-align:center;padding:24px;color:#8a99b8">No requests yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  <!-- Quick Actions -->
    <div style="margin-top:24px">
      <h6 style="font-size:.85rem;font-weight:700;color:#6b7a99;text-transform:uppercase;letter-spacing:.08em;margin:0 0 14px">Quick Actions</h6>
      <div class="row">
        <div class="col">
          <a href="/pages/organizations.html" class="quick-action-card">
            <div class="qa-icon" style="background:linear-gradient(135deg,#2d4a8a,#1a2340)">&#127970;</div>
            <div class="qa-label">Organizations</div>
            <div class="qa-sub">Manage orgs & clubs</div>
          </a>
        </div>
        <div class="col">
          <a href="/pages/officers.html" class="quick-action-card">
            <div class="qa-icon" style="background:linear-gradient(135deg,#15803d,#0d5f30)">&#128101;</div>
            <div class="qa-label">Officers</div>
            <div class="qa-sub">View & manage officers</div>
          </a>
        </div>
        <div class="col">
          <a href="/pages/activities.html" class="quick-action-card">
            <div class="qa-icon" style="background:linear-gradient(135deg,#7c3aed,#5b21b6)">&#128198;</div>
            <div class="qa-label">Activities</div>
            <div class="qa-sub">Track events & programs</div>
          </a>
        </div>
        <div class="col">
          <a href="/pages/budget.html" class="quick-action-card">
            <div class="qa-icon" style="background:linear-gradient(135deg,#d97706,#b45309)">&#128176;</div>
            <div class="qa-label">Budget</div>
            <div class="qa-sub">Review funding requests</div>
          </a>
        </div>
        <div class="col">
          <a href="/pages/accountability.html" class="quick-action-card">
            <div class="qa-icon" style="background:linear-gradient(135deg,#0891b2,#0e7490)">&#9989;</div>
            <div class="qa-label">Accountability</div>
            <div class="qa-sub">Logs & commendations</div>
          </a>
        </div>
        <div class="col">
          <a href="/pages/academic-years.html" class="quick-action-card">
            <div class="qa-icon" style="background:linear-gradient(135deg,#be123c,#9f1239)">&#128197;</div>
            <div class="qa-label">Academic Years</div>
            <div class="qa-sub">Manage semesters</div>
          </a>
        </div>
      </div>
    </div>
  `;

  // Transition on quick action clicks
  content.querySelectorAll('.quick-action-card').forEach(a => {
    a.addEventListener('click', e => {
      e.preventDefault();
      navigateTo(a.href);
    });
  });
})();
