const express = require('express');
const db      = require('../config/db');
const { requireLogin } = require('../middleware/auth');
const router  = express.Router();

router.use(requireLogin);

router.get('/', async (req, res) => {
  const { log_type, search } = req.query;
  const where = []; const params = [];
  if (log_type) { where.push('al.log_type = ?'); params.push(log_type); }
  if (search)   {
    where.push('(of2.full_name LIKE ? OR org.org_acronym LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  const sql = `SELECT al.*, of2.full_name, of2.position, of2.student_id,
                      org.org_acronym, org.org_name, ay.ay_label, ay.semester
               FROM accountability_logs al
               JOIN officers of2      ON al.officer_id = of2.officer_id
               JOIN organizations org ON of2.org_id    = org.org_id
               JOIN academic_years ay  ON of2.ay_id    = ay.ay_id
               ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
               ORDER BY al.logged_at DESC`;
  const [rows] = await db.execute(sql, params);
  res.json(rows);
});

router.post('/', async (req, res) => {
  const { officer_id, log_type, description, logged_by } = req.body;
  if (!officer_id || !description)
    return res.status(400).json({ error: 'officer_id and description are required.' });
  const [result] = await db.execute(
    'INSERT INTO accountability_logs (officer_id, log_type, description, logged_by) VALUES (?,?,?,?)',
    [officer_id, log_type||'Note', description, logged_by||null]
  );
  res.json({ ok: true, id: result.insertId });
});

router.delete('/:id', async (req, res) => {
  await db.execute('DELETE FROM accountability_logs WHERE log_id = ?', [req.params.id]);
  res.json({ ok: true });
});

module.exports = router;
