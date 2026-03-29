const express = require('express');
const db      = require('../config/db');
const { requireLogin } = require('../middleware/auth');
const router  = express.Router();

router.use(requireLogin);

router.get('/', async (req, res) => {
  const { org_id, ay_id, status } = req.query;
  const where = []; const params = [];
  if (org_id)  { where.push('a.org_id = ?');  params.push(org_id); }
  if (ay_id)   { where.push('a.ay_id = ?');   params.push(ay_id); }
  if (status)  { where.push('a.status = ?');  params.push(status); }
  const sql = `SELECT a.*, org.org_name, org.org_acronym
               FROM activities a JOIN organizations org ON a.org_id = org.org_id
               ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
               ORDER BY a.activity_date DESC`;
  const [rows] = await db.execute(sql, params);
  res.json(rows);
});

router.get('/:id', async (req, res) => {
  const [rows] = await db.execute(
    `SELECT a.*, org.org_name, org.org_acronym, ay.ay_label, ay.semester
     FROM activities a
     JOIN organizations org ON a.org_id = org.org_id
     JOIN academic_years ay  ON a.ay_id  = ay.ay_id
     WHERE a.activity_id = ?`, [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ error: 'Not found.' });
  res.json(rows[0]);
});

router.get('/:id/budgets', async (req, res) => {
  const [rows] = await db.execute(
    `SELECT br.*, of2.full_name as officer_name, of2.position
     FROM budget_requests br JOIN officers of2 ON br.requested_by = of2.officer_id
     WHERE br.activity_id = ? ORDER BY br.submitted_at DESC`, [req.params.id]
  );
  res.json(rows);
});

router.post('/', async (req, res) => {
  const { org_id, ay_id, activity_title, description, activity_date, venue, activity_type, status } = req.body;
  if (!org_id || !ay_id || !activity_title || !activity_date)
    return res.status(400).json({ error: 'org_id, ay_id, activity_title, activity_date are required.' });
  const [result] = await db.execute(
    `INSERT INTO activities (org_id,ay_id,activity_title,description,activity_date,venue,activity_type,status)
     VALUES (?,?,?,?,?,?,?,?)`,
    [org_id, ay_id, activity_title, description||null, activity_date, venue||null,
     activity_type||'Others', status||'Planned']
  );
  res.json({ ok: true, id: result.insertId });
});

router.put('/:id', async (req, res) => {
  const { org_id, ay_id, activity_title, description, activity_date, venue, activity_type, status } = req.body;
  await db.execute(
    `UPDATE activities SET org_id=?,ay_id=?,activity_title=?,description=?,activity_date=?,
     venue=?,activity_type=?,status=? WHERE activity_id=?`,
    [org_id, ay_id, activity_title, description||null, activity_date, venue||null,
     activity_type||'Others', status||'Planned', req.params.id]
  );
  res.json({ ok: true });
});

router.delete('/:id', async (req, res) => {
  await db.execute('DELETE FROM activities WHERE activity_id = ?', [req.params.id]);
  res.json({ ok: true });
});

module.exports = router;
