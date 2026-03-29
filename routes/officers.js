const express = require('express');
const db      = require('../config/db');
const { requireLogin } = require('../middleware/auth');
const router  = express.Router();

router.use(requireLogin);

router.get('/', async (req, res) => {
  const { org_id, ay_id } = req.query;
  const where = []; const params = [];
  if (org_id) { where.push('o.org_id = ?'); params.push(org_id); }
  if (ay_id)  { where.push('o.ay_id = ?');  params.push(ay_id); }
  const sql = `SELECT o.*, org.org_name, org.org_acronym, ay.ay_label, ay.semester
               FROM officers o
               JOIN organizations org ON o.org_id = org.org_id
               JOIN academic_years ay  ON o.ay_id  = ay.ay_id
               ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
               ORDER BY org.org_name, o.position, o.full_name`;
  const [rows] = await db.execute(sql, params);
  res.json(rows);
});

router.get('/:id', async (req, res) => {
  const [rows] = await db.execute(
    `SELECT o.*, org.org_name, org.org_acronym, ay.ay_label, ay.semester
     FROM officers o
     JOIN organizations org ON o.org_id = org.org_id
     JOIN academic_years ay  ON o.ay_id  = ay.ay_id
     WHERE o.officer_id = ?`, [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ error: 'Not found.' });
  res.json(rows[0]);
});

router.get('/:id/logs', async (req, res) => {
  const [rows] = await db.execute(
    'SELECT * FROM accountability_logs WHERE officer_id = ? ORDER BY logged_at DESC',
    [req.params.id]
  );
  res.json(rows);
});

router.get('/:id/budgets', async (req, res) => {
  const [rows] = await db.execute(
    `SELECT br.*, a.activity_title, a.activity_date
     FROM budget_requests br JOIN activities a ON br.activity_id = a.activity_id
     WHERE br.requested_by = ? ORDER BY a.activity_date DESC`,
    [req.params.id]
  );
  res.json(rows);
});

router.post('/', async (req, res) => {
  const { org_id, ay_id, full_name, student_id, position, course, year_level,
          contact_email, contact_number, status, remarks } = req.body;
  if (!org_id || !ay_id || !full_name || !student_id || !position)
    return res.status(400).json({ error: 'org_id, ay_id, full_name, student_id, position are required.' });
  const [result] = await db.execute(
    `INSERT INTO officers (org_id,ay_id,full_name,student_id,position,course,year_level,
      contact_email,contact_number,status,remarks) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    [org_id, ay_id, full_name, student_id, position, course||null, year_level||null,
     contact_email||null, contact_number||null, status||'Active', remarks||null]
  );
  res.json({ ok: true, id: result.insertId });
});

router.put('/:id', async (req, res) => {
  const { org_id, ay_id, full_name, student_id, position, course, year_level,
          contact_email, contact_number, status, remarks } = req.body;
  await db.execute(
    `UPDATE officers SET org_id=?,ay_id=?,full_name=?,student_id=?,position=?,course=?,
      year_level=?,contact_email=?,contact_number=?,status=?,remarks=? WHERE officer_id=?`,
    [org_id, ay_id, full_name, student_id, position, course||null, year_level||null,
     contact_email||null, contact_number||null, status||'Active', remarks||null, req.params.id]
  );
  res.json({ ok: true });
});

router.delete('/:id', async (req, res) => {
  await db.execute('DELETE FROM officers WHERE officer_id = ?', [req.params.id]);
  res.json({ ok: true });
});

module.exports = router;
