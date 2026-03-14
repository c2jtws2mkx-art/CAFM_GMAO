// src/routes/users.routes.js
const express = require('express');
const bcrypt = require('bcrypt');
const { body, query, validationResult } = require('express-validator');
const db = require('../config/database');
const auth = require('../middleware/auth.middleware');
const { requireRoles, requireMinRole } = require('../middleware/roles.middleware');
const upload = require('../config/multer');

const router = express.Router();
router.use(auth);

// GET /api/users
router.get('/', requireMinRole('facility_manager'), async (req, res, next) => {
  try {
    const { role, is_active, search, page = 1, limit = 20 } = req.query;
    let q = db('users').select(
      'id', 'email', 'first_name', 'last_name', 'role',
      'is_active', 'phone_number', 'avatar_url', 'created_at'
    );
    if (role) q.where('role', role);
    if (is_active !== undefined) q.where('is_active', is_active === 'true');
    if (search) {
      q.where((w) =>
        w.where('first_name', 'like', `%${search}%`)
          .orWhere('last_name', 'like', `%${search}%`)
          .orWhere('email', 'like', `%${search}%`)
      );
    }
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const [total, users] = await Promise.all([
      db('users').count('id as count').modify((q2) => {
        if (role) q2.where('role', role);
        if (is_active !== undefined) q2.where('is_active', is_active === 'true');
      }).first(),
      q.orderBy('created_at', 'desc').limit(parseInt(limit)).offset(offset),
    ]);
    res.json({ success: true, data: users, total: total.count, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) { next(err); }
});

// GET /api/users/:id
router.get('/:id', async (req, res, next) => {
  try {
    // Users can see their own profile; managers+ can see all
    if (req.user.id !== req.params.id && !['admin', 'facility_manager'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }
    const user = await db('users')
      .where({ id: req.params.id })
      .select('id', 'email', 'first_name', 'last_name', 'role', 'is_active', 'phone_number', 'avatar_url', 'created_at')
      .first();
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: user });
  } catch (err) { next(err); }
});

// POST /api/users
router.post(
  '/',
  requireRoles('admin', 'facility_manager'),
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 6 }),
    body('first_name').notEmpty(),
    body('last_name').notEmpty(),
    body('role').isIn(['admin', 'facility_manager', 'technician', 'cleaner', 'guest']),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });

      const { email, password, first_name, last_name, role, phone_number } = req.body;
      const exists = await db('users').where({ email }).first();
      if (exists) return res.status(409).json({ success: false, message: 'Email already in use' });

      const password_hash = await bcrypt.hash(password, parseInt(process.env.PASSWORD_SALT_ROUNDS) || 10);
      const [id] = await db('users').insert({ email, password_hash, first_name, last_name, role, phone_number });

      const user = await db('users')
        .where({ email })
        .select('id', 'email', 'first_name', 'last_name', 'role', 'is_active', 'created_at')
        .first();
      res.status(201).json({ success: true, data: user });
    } catch (err) { next(err); }
  }
);

// PUT /api/users/:id
router.put('/:id', async (req, res, next) => {
  try {
    if (req.user.id !== req.params.id && !['admin', 'facility_manager'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }
    const allowed = ['first_name', 'last_name', 'phone_number', 'avatar_url'];
    if (['admin', 'facility_manager'].includes(req.user.role)) {
      allowed.push('role', 'is_active');
    }
    const updates = {};
    allowed.forEach((k) => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });

    await db('users').where({ id: req.params.id }).update({ ...updates, updated_at: new Date() });

    const user = await db('users')
      .where({ id: req.params.id })
      .select('id', 'email', 'first_name', 'last_name', 'role', 'is_active', 'phone_number', 'avatar_url')
      .first();
    res.json({ success: true, data: user });
  } catch (err) { next(err); }
});

// DELETE /api/users/:id (soft delete)
router.delete('/:id', requireRoles('admin'), async (req, res, next) => {
  try {
    if (req.user.id === req.params.id) {
      return res.status(400).json({ success: false, message: 'Cannot delete yourself' });
    }
    await db('users').where({ id: req.params.id }).update({ is_active: false, updated_at: new Date() });
    res.json({ success: true, message: 'User deactivated' });
  } catch (err) { next(err); }
});

// POST /api/users/:id/avatar
router.post('/:id/avatar', (req, res, next) => {
  req.uploadFolder = 'users';
  next();
}, upload.single('avatar'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
    const avatarUrl = `/uploads/users/${req.file.filename}`;
    await db('users').where({ id: req.params.id }).update({ avatar_url: avatarUrl });
    res.json({ success: true, data: { avatar_url: avatarUrl } });
  } catch (err) { next(err); }
});

module.exports = router;
