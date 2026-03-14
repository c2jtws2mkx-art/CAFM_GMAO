// src/routes/assets.routes.js
const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const auth = require('../middleware/auth.middleware');
const { requireMinRole, requireRoles } = require('../middleware/roles.middleware');
const upload = require('../config/multer');

const router = express.Router();
router.use(auth);

// Build nested tree from flat list
function buildTree(assets, parentId = null) {
  return assets
    .filter((a) => a.parent_asset_id === parentId)
    .map((a) => ({ ...a, children: buildTree(assets, a.id) }));
}

// GET /api/assets?property_id=&tree=1
router.get('/', async (req, res, next) => {
  try {
    const { property_id, asset_type, status, search, tree, page = 1, limit = 50 } = req.query;
    let q = db('assets').select('assets.*',
      db.raw('(SELECT COUNT(c.id) FROM assets c WHERE c.parent_asset_id = assets.id) as children_count')
    );
    if (property_id) q.where('assets.property_id', property_id);
    if (asset_type) q.where('assets.asset_type', asset_type);
    if (status) q.where('assets.status', status);
    if (search) q.where('assets.name', 'like', `%${search}%`);

    const assets = await q.orderBy('assets.name', 'asc');

    if (tree === '1' || tree === 'true') {
      return res.json({ success: true, data: buildTree(assets) });
    }

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const paginated = assets.slice(offset, offset + parseInt(limit));
    res.json({ success: true, data: paginated, total: assets.length, page: parseInt(page) });
  } catch (err) { next(err); }
});

// GET /api/assets/:id
router.get('/:id', async (req, res, next) => {
  try {
    const asset = await db('assets')
      .leftJoin('properties', 'assets.property_id', 'properties.id')
      .where('assets.id', req.params.id)
      .select('assets.*', 'properties.name as property_name')
      .first();
      
    if (!asset) return res.status(404).json({ success: false, message: 'Asset not found' });

    const [children, workOrders] = await Promise.all([
      db('assets').where({ parent_asset_id: req.params.id }).select('id', 'name', 'asset_type', 'status', 'criticality'),
      db('work_orders').where({ asset_id: req.params.id }).orderBy('created_at', 'desc').limit(10)
        .select('id', 'title', 'work_type', 'priority', 'status', 'created_at', 'completed_at'),
    ]);

    let parent = null;
    if (asset.parent_asset_id) {
      parent = await db('assets').where({ id: asset.parent_asset_id }).select('id', 'name', 'asset_type').first();
    }

    res.json({ success: true, data: { ...asset, children, parent, work_orders: workOrders } });
  } catch (err) { next(err); }
});

// POST /api/assets
router.post(
  '/',
  requireMinRole('technician'),
  [
    body('property_id').notEmpty(),
    body('name').notEmpty(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });

      const fields = [
        'property_id', 'parent_asset_id', 'name', 'description', 'asset_type',
        'brand', 'model', 'serial_number', 'location_description', 'status',
        'criticality', 'installation_date', 'warranty_expiry_date', 'purchase_cost',
      ];
      const data = {};
      fields.forEach((k) => { if (req.body[k] !== undefined) data[k] = req.body[k]; });

      await db('assets').insert(data);
      const asset = await db('assets').where({ name: data.name, property_id: data.property_id }).orderBy('created_at', 'desc').first();
      res.status(201).json({ success: true, data: asset });
    } catch (err) { next(err); }
  }
);

// PUT /api/assets/:id
router.put('/:id', requireMinRole('technician'), async (req, res, next) => {
  try {
    const fields = [
      'name', 'description', 'asset_type', 'brand', 'model', 'serial_number',
      'location_description', 'status', 'criticality', 'installation_date',
      'warranty_expiry_date', 'purchase_cost', 'last_maintenance_date', 'next_maintenance_date',
    ];
    const updates = { updated_at: new Date() };
    fields.forEach((k) => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });

    await db('assets').where({ id: req.params.id }).update(updates);
    const asset = await db('assets').where({ id: req.params.id }).first();
    res.json({ success: true, data: asset });
  } catch (err) { next(err); }
});

// DELETE /api/assets/:id
router.delete('/:id', requireMinRole('facility_manager'), async (req, res, next) => {
  try {
    await db('assets').where({ id: req.params.id }).update({ status: 'inactive', updated_at: new Date() });
    res.json({ success: true, message: 'Asset deactivated' });
  } catch (err) { next(err); }
});

// POST /api/assets/:id/manual - upload manual PDF
router.post('/:id/manual', requireMinRole('technician'), (req, res, next) => {
  req.uploadFolder = 'assets';
  next();
}, upload.single('manual'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
    const manualUrl = `/uploads/assets/${req.file.filename}`;
    await db('assets').where({ id: req.params.id }).update({ manual_url: manualUrl });
    res.json({ success: true, data: { manual_url: manualUrl } });
  } catch (err) { next(err); }
});

module.exports = router;
