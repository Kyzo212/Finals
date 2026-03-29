(async () => {
  await requireAuth();
  if (_currentUser.role !== 'Admin') { location.href = '/dashboard.html'; return; }
  renderLayout('System Users');

  async function load() {
    const users = await api('/api/users');
    const content = document.getElementById('content');
    content.innerHTML = `
      <div class="page-header">
        <h5>System Users</h5>
        <div class="d-flex gap-2">
          <button class="btn btn-primary" id="addBtn">+ Add User</button>
          <button class="btn btn-outline" id="chgPwBtn">&#128273; Change My Password</button>
        </div>
      </div>
      <div class="card">
        <div class="table-wrap">
          <table>
            <thead><tr><th>#</th><th>Full Name</th><th>Username</th><th>Role</th><th>Created</th><th>Actions</th></tr></thead>
            <tbody>
              ${users.map((u, i) => `
              <tr>
                <td class="text-muted">${i+1}</td>
                <td class="fw-semi">${u.full_name}</td>
                <td><code>${u.username}</code></td>
                <td><span class="badge badge-${u.role==='Admin'?'primary':'secondary'}">${u.role}</span></td>
                <td class="text-muted">${fmtDate(u.created_at)}</td>
                <td>
                  ${u.user_id !== _currentUser.userId
                    ? `<button class="btn btn-xs btn-outline-danger deleteBtn" data-id="${u.user_id}" data-name="${u.full_name}">&#128465; Delete</button>`
                    : `<span class="text-muted" style="font-size:.78rem">(you)</span>`}
                </td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;

    document.getElementById('addBtn').onclick = () => {
      showModal('Add User', `
        <div class="form-group"><label>Full Name <span class="req">*</span></label><input type="text" name="full_name" required></div>
        <div class="form-group"><label>Username <span class="req">*</span></label><input type="text" name="username" required></div>
        <div class="form-group"><label>Password <span class="req">*</span></label><input type="password" name="password" required minlength="6"></div>
        <div class="form-group">
          <label>Role</label>
          <select name="role">
            <option value="Staff">Staff</option>
            <option value="Admin">Admin</option>
          </select>
        </div>`, async (data) => {
          await api('/api/users', { method: 'POST', body: data });
          toast('User created!');
          load();
      });
    };

    document.getElementById('chgPwBtn').onclick = () => {
      showModal('Change My Password', `
        <div class="form-group"><label>Current Password <span class="req">*</span></label><input type="password" name="current" required></div>
        <div class="form-group"><label>New Password <span class="req">*</span></label><input type="password" name="password" required minlength="6"></div>`, async (data) => {
          await api('/api/users/change-password', { method: 'PUT', body: data });
          toast('Password changed!');
      });
    };

    content.querySelectorAll('.deleteBtn').forEach(btn => {
      btn.onclick = () => {
        confirmDelete(`Delete user <strong>${btn.dataset.name}</strong>?`, async () => {
          await api(`/api/users/${btn.dataset.id}`, { method: 'DELETE' });
          toast('User deleted.', 'warning');
          load();
        });
      };
    });
  }

  load();
})();
