// src/routes/properties.routes.js
const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const auth = require('../middleware/auth.middleware');
const { requireRoles, requireMinRole } = require('../middleware/roles.middleware');
const upload = require('../config/multer');

const router = express.Router();
router.use(auth);

// GET /api/properties
router.get('/', async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    let q = db('properties').select('*');
    if (status) q.where('status', status);
    if (search) q.where('name', 'like', `%${search}%`).orWhere('city', 'like', `%${search}%`);

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const [countResult, properties] = await Promise.all([
      db('properties').count('id as count').modify((q2) => { if (status) q2.where('status', status); }).first(),
      q.orderBy('name', 'asc').limit(parseInt(limit)).offset(offset),
    ]);

    // Add asset/OT counts
    const ids = properties.map((p) => p.id);
    let assetCounts = {};
    let otCounts = {};
    if (ids.length) {
      const ac = await db('assets').whereIn('property_id', ids).groupBy('property_id')
        .select('property_id').count('id as count');
      ac.forEach((r) => { assetCounts[r.property_id] = r.count; });

      const oc = await db('work_orders')
        .whereIn('property_id', ids)
        .whereNotIn('status', ['completed', 'closed', 'cancelled'])
        .groupBy('property_id')
        .select('property_id').count('id as count');
      oc.forEach((r) => { otCounts[r.property_id] = r.count; });
    }

    const result = properties.map((p) => ({
      ...p,
      asset_count: parseInt(assetCounts[p.id] || 0),
      open_work_orders: parseInt(otCounts[p.id] || 0),
    }));

    res.json({ success: true, data: result, total: parseInt(countResult.count), page: parseInt(page) });
  } catch (err) { next(err); }
});

// GET /api/properties/:id
router.get('/:id', async (req, res, next) => {
  try {
    const property = await db('properties').where({ id: req.params.id }).first();
    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });

    const [assets, openOTs, recentOTs] = await Promise.all([
      db('assets').where({ property_id: req.params.id, parent_asset_id: null }).select('id', 'name', 'asset_type', 'status', 'criticality'),
      db('work_orders').where({ property_id: req.params.id }).whereNotIn('status', ['completed', 'closed', 'cancelled']).count('id as count').first(),
      db('work_orders').where({ property_id: req.params.id }).orderBy('created_at', 'desc').limit(5)
        .select('id', 'title', 'priority', 'status', 'work_type', 'created_at'),
    ]);

    res.json({ success: true, data: { ...property, assets, open_work_orders: openOTs.count, recent_work_orders: recentOTs } });
  } catch (err) { next(err); }
});

// POST /api/properties
router.post(
  '/',
  requireMinRole('facility_manager'),
  [
    body('name').notEmpty().withMessage('Name required'),
    body('city').optional(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });

      const { name, address, city, country, latitude, longitude, description, bedrooms, bathrooms, surface_m2 } = req.body;
      await db('properties').insert({ name, address, city, country, latitude, longitude, description, bedrooms, bathrooms, surface_m2 });

      const property = await db('properties').where({ name }).orderBy('created_at', 'desc').first();
      res.status(201).json({ success: true, data: property });
    } catch (err) { next(err); }
  }
);

// PUT /api/properties/:id
router.put('/:id', requireMinRole('facility_manager'), async (req, res, next) => {
  try {
    const allowed = ['name', 'address', 'city', 'country', 'status', 'description', 'bedrooms', 'bathrooms', 'surface_m2', 'latitude', 'longitude'];
    const updates = {};
    allowed.forEach((k) => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });
    updates.updated_at = new Date();

    await db('properties').where({ id: req.params.id }).update(updates);
    const property = await db('properties').where({ id: req.params.id }).first();
    res.json({ success: true, data: property });
  } catch (err) { next(err); }
});

// DELETE /api/properties/:id
router.delete('/:id', requireRoles('admin'), async (req, res, next) => {
  try {
    await db('properties').where({ id: req.params.id }).update({ status: 'inactive', updated_at: new Date() });
    res.json({ success: true, message: 'Property deactivated' });
  } catch (err) { next(err); }
});

// POST /api/properties/:id/image
router.post('/:id/image', requireMinRole('facility_manager'), (req, res, next) => {
  req.uploadFolder = 'assets';
  next();
}, upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
    const imageUrl = `/uploads/assets/${req.file.filename}`;
    await db('properties').where({ id: req.params.id }).update({ image_url: imageUrl });
    res.json({ success: true, data: { image_url: imageUrl } });
  } catch (err) { next(err); }
});

module.exports = router;
