// src/routes/work-orders.routes.js
const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const auth = require('../middleware/auth.middleware');
const { requireMinRole, requireRoles } = require('../middleware/roles.middleware');
const upload = require('../config/multer');

const router = express.Router();
router.use(auth);

// State machine: valid transitions
const TRANSITIONS = {
  open:        ['assigned', 'cancelled'],
  assigned:    ['in_progress', 'completed', 'open', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed:   ['closed', 'in_progress'],
  closed:      [],
  cancelled:   [],
};

// GET /api/work-orders
router.get('/', async (req, res, next) => {
  try {
    const { property_id, asset_id, status, priority, work_type, assigned_to, search, page = 1, limit = 20 } = req.query;

    let q = db('work_orders as wo')
      .leftJoin('users as assignee', 'wo.assigned_to_user_id', 'assignee.id')
      .leftJoin('users as reporter', 'wo.reported_by_user_id', 'reporter.id')
      .leftJoin('assets as a', 'wo.asset_id', 'a.id')
      .leftJoin('properties as p', 'wo.property_id', 'p.id')
      .select(
        'wo.*',
        db.raw("CONCAT(assignee.first_name, ' ', assignee.last_name) as assignee_name"),
        db.raw("CONCAT(reporter.first_name, ' ', reporter.last_name) as reporter_name"),
        'a.name as asset_name',
        'a.asset_type',
        'p.name as property_name',
        db.raw('(SELECT COUNT(ph.id) FROM work_order_photos ph WHERE ph.work_order_id = wo.id) as photo_count')
      );

    // Role-based filtering
    if (req.user.role === 'technician' || req.user.role === 'cleaner') {
      q.where('wo.assigned_to_user_id', req.user.id);
    }

    if (property_id) q.where('wo.property_id', property_id);
    if (asset_id) q.where('wo.asset_id', asset_id);
    if (status) q.whereIn('wo.status', status.split(','));
    if (priority) q.where('wo.priority', priority);
    if (work_type) q.where('wo.work_type', work_type);
    if (assigned_to) q.where('wo.assigned_to_user_id', assigned_to);
    if (search) {
      q.where((w) => w.where('wo.title', 'like', `%${search}%`).orWhere('wo.description', 'like', `%${search}%`));
    }

    const offset = (parseInt(page) - 1) * parseInt(limit);
    let countQ = db('work_orders');
    if (req.user.role === 'technician' || req.user.role === 'cleaner') countQ.where('assigned_to_user_id', req.user.id);
    if (property_id) countQ.where('property_id', property_id);
    if (asset_id) countQ.where('asset_id', asset_id);
    if (status) countQ.whereIn('status', status.split(','));

    const [countResult, workOrders] = await Promise.all([
      countQ.count('id as count').first(),
      q.orderBy('wo.created_at', 'desc').limit(parseInt(limit)).offset(offset),
    ]);

    res.json({ success: true, data: workOrders, total: parseInt(countResult.count), page: parseInt(page), limit: parseInt(limit) });
  } catch (err) { next(err); }
});

// GET /api/work-orders/:id
router.get('/:id', async (req, res, next) => {
  try {
    const wo = await db('work_orders as wo')
      .leftJoin('users as assignee', 'wo.assigned_to_user_id', 'assignee.id')
      .leftJoin('users as reporter', 'wo.reported_by_user_id', 'reporter.id')
      .leftJoin('assets as a', 'wo.asset_id', 'a.id')
      .leftJoin('properties as p', 'wo.property_id', 'p.id')
      .where('wo.id', req.params.id)
      .select(
        'wo.*',
        db.raw("CONCAT(assignee.first_name, ' ', assignee.last_name) as assignee_name"),
        'assignee.email as assignee_email',
        'assignee.phone_number as assignee_phone',
        db.raw("CONCAT(reporter.first_name, ' ', reporter.last_name) as reporter_name"),
        'a.name as asset_name', 'a.asset_type', 'a.location_description',
        'p.name as property_name', 'p.address as property_address'
      )
      .first();

    if (!wo) return res.status(404).json({ success: false, message: 'Work order not found' });

    const [photos, materials] = await Promise.all([
      db('work_order_photos').where({ work_order_id: req.params.id }).orderBy('created_at', 'desc'),
      db('work_order_materials').where({ work_order_id: req.params.id }),
    ]);

    res.json({ success: true, data: { ...wo, photos, materials, allowed_transitions: TRANSITIONS[wo.status] || [] } });
  } catch (err) { next(err); }
});

// POST /api/work-orders
router.post(
  '/',
  [
    body('property_id').notEmpty(),
    body('title').notEmpty().isLength({ max: 255 }),
    body('priority').isIn(['critical', 'high', 'medium', 'low']),
    body('work_type').isIn(['corrective', 'preventive', 'cleaning', 'inspection']),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });

      const fields = ['property_id', 'asset_id', 'title', 'description', 'work_type', 'priority', 'estimated_duration_minutes'];
      const data = { reported_by_user_id: req.user.id };
      fields.forEach((k) => { if (req.body[k] !== undefined) data[k] = req.body[k]; });

      await db('work_orders').insert(data);
      const wo = await db('work_orders').where({ title: data.title, property_id: data.property_id }).orderBy('created_at', 'desc').first();
      res.status(201).json({ success: true, data: wo });
    } catch (err) { next(err); }
  }
);

// PUT /api/work-orders/:id - update basic fields
router.put('/:id', requireMinRole('technician'), async (req, res, next) => {
  try {
    const allowed = ['title', 'description', 'priority', 'work_type', 'estimated_duration_minutes', 'asset_id'];
    const updates = { updated_at: new Date() };
    allowed.forEach((k) => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });

    await db('work_orders').where({ id: req.params.id }).update(updates);
    const wo = await db('work_orders').where({ id: req.params.id }).first();
    res.json({ success: true, data: wo });
  } catch (err) { next(err); }
});

// PUT /api/work-orders/:id/assign
router.put('/:id/assign', requireMinRole('facility_manager'), async (req, res, next) => {
  try {
    const { assigned_to_user_id } = req.body;
    const wo = await db('work_orders').where({ id: req.params.id }).first();
    if (!wo) return res.status(404).json({ success: false, message: 'Work order not found' });
    if (!TRANSITIONS[wo.status].includes('assigned')) {
      return res.status(400).json({ success: false, message: `Cannot assign from status: ${wo.status}` });
    }
    await db('work_orders').where({ id: req.params.id }).update({
      status: 'assigned',
      assigned_to_user_id,
      updated_at: new Date(),
    });
    const updated = await db('work_orders').where({ id: req.params.id }).first();
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
});

// PUT /api/work-orders/:id/start
router.put('/:id/start', async (req, res, next) => {
  try {
    const wo = await db('work_orders').where({ id: req.params.id }).first();
    if (!wo) return res.status(404).json({ success: false, message: 'Work order not found' });
    if (!TRANSITIONS[wo.status].includes('in_progress')) {
      return res.status(400).json({ success: false, message: `Cannot start from status: ${wo.status}` });
    }
    await db('work_orders').where({ id: req.params.id }).update({
      status: 'in_progress',
      started_at: new Date(),
      updated_at: new Date(),
    });
    const updated = await db('work_orders').where({ id: req.params.id }).first();
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
});

// PUT /api/work-orders/:id/complete
router.put('/:id/complete', async (req, res, next) => {
  try {
    const wo = await db('work_orders').where({ id: req.params.id }).first();
    if (!wo) return res.status(404).json({ success: false, message: 'Work order not found' });
    if (!TRANSITIONS[wo.status].includes('completed')) {
      return res.status(400).json({ success: false, message: `Cannot complete from status: ${wo.status}` });
    }
    const now = new Date();
    let actualDuration = null;
    if (wo.started_at) {
      actualDuration = Math.round((now - new Date(wo.started_at)) / 60000);
    }
    await db('work_orders').where({ id: req.params.id }).update({
      status: 'completed',
      completed_at: now,
      actual_duration_minutes: actualDuration,
      resolution_notes: req.body.resolution_notes || null,
      updated_at: now,
    });

    // Update asset last maintenance date
    if (wo.asset_id) {
      await db('assets').where({ id: wo.asset_id }).update({ last_maintenance_date: now });
    }

    const updated = await db('work_orders').where({ id: req.params.id }).first();
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
});

// PUT /api/work-orders/:id/close
router.put('/:id/close', requireMinRole('facility_manager'), async (req, res, next) => {
  try {
    const wo = await db('work_orders').where({ id: req.params.id }).first();
    if (!wo) return res.status(404).json({ success: false, message: 'Work order not found' });
    if (!TRANSITIONS[wo.status].includes('closed')) {
      return res.status(400).json({ success: false, message: `Cannot close from status: ${wo.status}` });
    }
    await db('work_orders').where({ id: req.params.id }).update({
      status: 'closed',
      closed_at: new Date(),
      rating: req.body.rating || null,
      close_notes: req.body.close_notes || null,
      updated_at: new Date(),
    });
    const updated = await db('work_orders').where({ id: req.params.id }).first();
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
});

// PUT /api/work-orders/:id/cancel
router.put('/:id/cancel', requireMinRole('facility_manager'), async (req, res, next) => {
  try {
    await db('work_orders').where({ id: req.params.id }).update({
      status: 'cancelled',
      close_notes: req.body.reason || null,
      updated_at: new Date(),
    });
    res.json({ success: true, message: 'Work order cancelled' });
  } catch (err) { next(err); }
});

// POST /api/work-orders/:id/photos
router.post('/:id/photos', (req, res, next) => {
  req.uploadFolder = 'work-orders';
  next();
}, upload.array('photos', 10), async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'No files uploaded' });
    }
    const photo_type = req.body.photo_type || 'progress';
    const records = req.files.map((f) => ({
      work_order_id: req.params.id,
      photo_type,
      photo_url: `/uploads/work-orders/${f.filename}`,
      filename: f.originalname,
      uploaded_by_user_id: req.user.id,
    }));
    await db('work_order_photos').insert(records);
    const photos = await db('work_order_photos').where({ work_order_id: req.params.id }).orderBy('created_at', 'desc');
    res.json({ success: true, data: photos });
  } catch (err) { next(err); }
});

// POST /api/work-orders/:id/materials
router.post('/:id/materials', async (req, res, next) => {
  try {
    const { name, quantity, unit, unit_cost } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Material name required' });

    await db('work_order_materials').insert({
      work_order_id: req.params.id,
      name,
      quantity: quantity || 1,
      unit: unit || 'unit',
      unit_cost: unit_cost || null,
    });
    const materials = await db('work_order_materials').where({ work_order_id: req.params.id });
    res.json({ success: true, data: materials });
  } catch (err) { next(err); }
});

module.exports = router;
