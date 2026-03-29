const express = require('express');
const db      = require('../config/db');
const { requireLogin } = require('../middleware/auth');
const router  = express.Router();

router.use(requireLogin);

router.get('/', async (req, res) => {
  const [rows] = await db.execute('SELECT * FROM academic_years ORDER BY ay_label DESC, semester');
  res.json(rows);
});

router.get('/current', async (req, res) => {
  const [rows] = await db.execute('SELECT * FROM academic_years WHERE is_current = 1 LIMIT 1');
  res.json(rows[0] || null);
});

router.get('/:id', async (req, res) => {
  const [rows] = await db.execute('SELECT * FROM academic_years WHERE ay_id = ?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Not found.' });
  res.json(rows[0]);
});

router.post('/', async (req, res) => {
  const { ay_label, semester, is_current, start_date, end_date } = req.body;
  if (!ay_label || !semester) return res.status(400).json({ error: 'ay_label and semester are required.' });
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    if (is_current) await conn.execute('UPDATE academic_years SET is_current = 0');
    const [result] = await conn.execute(
      'INSERT INTO academic_years (ay_label, semester, is_current, start_date, end_date) VALUES (?,?,?,?,?)',
      [ay_label, semester, is_current ? 1 : 0, start_date || null, end_date || null]
    );
    await conn.commit();
    res.json({ ok: true, id: result.insertId });
  } catch (e) {
    await conn.rollback(); throw e;
  } finally { conn.release(); }
});

router.put('/:id', async (req, res) => {
  const { ay_label, semester, is_current, start_date, end_date } = req.body;
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    if (is_current) await conn.execute('UPDATE academic_years SET is_current = 0');
    await conn.execute(
      'UPDATE academic_years SET ay_label=?, semester=?, is_current=?, start_date=?, end_date=? WHERE ay_id=?',
      [ay_label, semester, is_current ? 1 : 0, start_date || null, end_date || null, req.params.id]
    );
    await conn.commit();
    res.json({ ok: true });
  } catch (e) {
    await conn.rollback(); throw e;
  } finally { conn.release(); }
});

router.delete('/:id', async (req, res) => {
  const [rows] = await db.execute('SELECT is_current FROM academic_years WHERE ay_id = ?', [req.params.id]);
  if (rows[0]?.is_current) return res.status(400).json({ error: 'Cannot delete current academic year.' });
  await db.execute('DELETE FROM academic_years WHERE ay_id = ?', [req.params.id]);
  res.json({ ok: true });
});

module.exports = router;
