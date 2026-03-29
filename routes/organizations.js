const express = require('express');
const db      = require('../config/db');
const { requireLogin } = require('../middleware/auth');
const router  = express.Router();

router.use(requireLogin);

// GET /api/organizations
router.get('/', async (req, res) => {
  const search = req.query.search ? `%${req.query.search}%` : null;
  const [rows] = search
    ? await db.execute('SELECT * FROM organizations WHERE org_name LIKE ? OR org_acronym LIKE ? ORDER BY org_name', [search, search])
    : await db.execute('SELECT * FROM organizations ORDER BY org_name');
  res.json(rows);
});

// GET /api/organizations/:id
router.get('/:id', async (req, res) => {
  const [rows] = await db.execute('SELECT * FROM organizations WHERE org_id = ?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Not found.' });
  res.json(rows[0]);
});

// POST /api/organizations
router.post('/', async (req, res) => {
  const { org_name, org_acronym, org_type, status } = req.body;
  if (!org_name) return res.status(400).json({ error: 'org_name is required.' });
  const [result] = await db.execute(
    'INSERT INTO organizations (org_name, org_acronym, org_type, status) VALUES (?,?,?,?)',
    [org_name, org_acronym || null, org_type || 'Academic', status || 'Active']
  );
  res.json({ ok: true, id: result.insertId });
});

// PUT /api/organizations/:id
router.put('/:id', async (req, res) => {
  const { org_name, org_acronym, org_type, status } = req.body;
  if (!org_name) return res.status(400).json({ error: 'org_name is required.' });
  await db.execute(
    'UPDATE organizations SET org_name=?, org_acronym=?, org_type=?, status=? WHERE org_id=?',
    [org_name, org_acronym || null, org_type || 'Academic', status || 'Active', req.params.id]
  );
  res.json({ ok: true });
});

// DELETE /api/organizations/:id
router.delete('/:id', async (req, res) => {
  await db.execute('DELETE FROM organizations WHERE org_id = ?', [req.params.id]);
  res.json({ ok: true });
});

module.exports = router;
