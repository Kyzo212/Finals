const express = require('express');
const db      = require('../config/db');
const { requireLogin } = require('../middleware/auth');
const router  = express.Router();

router.use(requireLogin);

router.get('/', async (req, res) => {
  const { status } = req.query;
  const sql = `SELECT br.*, a.activity_title, a.activity_date,
                      org.org_acronym, org.org_name,
                      of2.full_name as officer_name, of2.position
               FROM budget_requests br
               JOIN activities a      ON br.activity_id  = a.activity_id
               JOIN organizations org ON a.org_id        = org.org_id
               JOIN officers of2      ON br.requested_by = of2.officer_id
               ${status ? 'WHERE br.status = ?' : ''}
               ORDER BY br.submitted_at DESC`;
  const [rows] = await db.execute(sql, status ? [status] : []);
  res.json(rows);
});

router.get('/:id', async (req, res) => {
  const [rows] = await db.execute(
    `SELECT br.*, a.activity_title, a.activity_date, org.org_name, org.org_acronym,
            of2.full_name as officer_name, of2.position, of2.student_id
     FROM budget_requests br
     JOIN activities a      ON br.activity_id  = a.activity_id
     JOIN organizations org ON a.org_id        = org.org_id
     JOIN officers of2      ON br.requested_by = of2.officer_id
     WHERE br.budget_id = ?`, [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ error: 'Not found.' });
  res.json(rows[0]);
});

router.post('/', async (req, res) => {
  const { activity_id, requested_by, amount_requested, purpose } = req.body;
  if (!activity_id || !requested_by || !amount_requested)
    return res.status(400).json({ error: 'activity_id, requested_by, amount_requested are required.' });
  const amount = parseFloat(String(amount_requested).replace(/,/g, ''));
  if (isNaN(amount) || amount <= 0)
    return res.status(400).json({ error: 'amount_requested must be a valid positive number.' });
  const [result] = await db.execute(
    `INSERT INTO budget_requests (activity_id,requested_by,amount_requested,purpose,status)
     VALUES (?,?,?,?,'Pending')`,
    [activity_id, requested_by, amount, purpose||null]
  );
  res.json({ ok: true, id: result.insertId });
});

router.put('/:id/review', async (req, res) => {
  const { status, amount_approved, reviewed_by, remarks } = req.body;
  await db.execute(
    `UPDATE budget_requests SET status=?, amount_approved=?, reviewed_by=?, reviewed_at=NOW(), remarks=?
     WHERE budget_id=?`,
    [status, amount_approved||0, reviewed_by||null, remarks||null, req.params.id]
  );
  res.json({ ok: true });
});

router.delete('/:id', async (req, res) => {
  await db.execute('DELETE FROM budget_requests WHERE budget_id = ?', [req.params.id]);
  res.json({ ok: true });
});

module.exports = router;
