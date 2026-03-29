const express = require('express');
const bcrypt  = require('bcryptjs');
const db      = require('../config/db');
const { requireLogin, requireAdmin } = require('../middleware/auth');
const router  = express.Router();

router.use(requireLogin);

router.get('/', requireAdmin, async (req, res) => {
  const [rows] = await db.execute('SELECT user_id, username, full_name, role, created_at FROM users ORDER BY full_name');
  res.json(rows);
});

router.post('/', requireAdmin, async (req, res) => {
  const { username, full_name, password, role } = req.body;
  if (!username || !full_name || !password)
    return res.status(400).json({ error: 'username, full_name, password are required.' });
  const [exists] = await db.execute('SELECT COUNT(*) as c FROM users WHERE username = ?', [username]);
  if (exists[0].c > 0) return res.status(400).json({ error: 'Username already exists.' });
  const hash = await bcrypt.hash(password, 10);
  const [result] = await db.execute(
    'INSERT INTO users (username, password, full_name, role) VALUES (?,?,?,?)',
    [username, hash, full_name, role||'Staff']
  );
  res.json({ ok: true, id: result.insertId });
});

router.delete('/:id', requireAdmin, async (req, res) => {
  if (parseInt(req.params.id) === req.session.userId)
    return res.status(400).json({ error: 'Cannot delete your own account.' });
  await db.execute('DELETE FROM users WHERE user_id = ?', [req.params.id]);
  res.json({ ok: true });
});

router.put('/change-password', async (req, res) => {
  const { current, password } = req.body;
  const [rows] = await db.execute('SELECT password FROM users WHERE user_id = ?', [req.session.userId]);
  if (!rows.length) return res.status(404).json({ error: 'User not found.' });
  const match = await bcrypt.compare(current, rows[0].password);
  if (!match) return res.status(400).json({ error: 'Current password is incorrect.' });
  const hash = await bcrypt.hash(password, 10);
  await db.execute('UPDATE users SET password = ? WHERE user_id = ?', [hash, req.session.userId]);
  res.json({ ok: true });
});

// Dashboard stats
router.get('/stats', requireLogin, async (req, res) => {
  const [current] = await db.execute('SELECT * FROM academic_years WHERE is_current = 1 LIMIT 1');
  const ay_id = current[0]?.ay_id || 0;
  const [[orgs]]     = await db.execute("SELECT COUNT(*) as c FROM organizations WHERE status='Active'");
  const [[officers]] = await db.execute("SELECT COUNT(*) as c FROM officers WHERE ay_id=? AND status='Active'", [ay_id]);
  const [[pending]]  = await db.execute("SELECT COUNT(*) as c FROM budget_requests WHERE status='Pending'");
  const [[acts]]     = await db.execute('SELECT COUNT(*) as c FROM activities WHERE ay_id=?', [ay_id]);
  res.json({ orgs: orgs.c, officers: officers.c, pending: pending.c, activities: acts.c, current_ay: current[0]||null });
});

module.exports = router;
