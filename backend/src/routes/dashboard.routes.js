// src/routes/dashboard.routes.js
const express = require('express');
const db = require('../config/database');
const auth = require('../middleware/auth.middleware');

const router = express.Router();
router.use(auth);

// GET /api/dashboard/kpis
router.get('/kpis', async (req, res, next) => {
  try {
    const { property_id } = req.query;

    const baseWO = () => {
      const q = db('work_orders');
      if (property_id) q.where('property_id', property_id);
      return q;
    };

    const [
      pendingOTs,
      inProgressOTs,
      completedToday,
      totalOpen,
      avgMTTR,
      criticalOpen,
      completedThisMonth,
      totalAssets,
      inactiveAssets,
    ] = await Promise.all([
      baseWO().whereIn('status', ['open', 'assigned']).count('id as count').first(),
      baseWO().where('status', 'in_progress').count('id as count').first(),
      baseWO()
        .where('status', 'completed')
        .whereRaw('DATE(completed_at) = CURDATE()')
        .count('id as count').first(),
      baseWO().whereNotIn('status', ['closed', 'cancelled', 'completed']).count('id as count').first(),
      baseWO()
        .where('status', 'completed')
        .whereNotNull('actual_duration_minutes')
        .avg('actual_duration_minutes as avg').first(),
      baseWO().where({ status: 'open', priority: 'critical' }).count('id as count').first(),
      baseWO()
        .where('status', 'completed')
        .whereRaw('MONTH(completed_at) = MONTH(CURDATE()) AND YEAR(completed_at) = YEAR(CURDATE())')
        .count('id as count').first(),
      db('assets').modify((q) => { if (property_id) q.where('property_id', property_id); }).count('id as count').first(),
      db('assets')
        .where('status', 'inactive')
        .modify((q) => { if (property_id) q.where('property_id', property_id); })
        .count('id as count').first(),
    ]);

    // Availability = (total assets - inactive) / total assets * 100
    const total = parseInt(totalAssets.count) || 0;
    const inactive = parseInt(inactiveAssets.count) || 0;
    const availability = total > 0 ? (((total - inactive) / total) * 100).toFixed(1) : 100;

    // Avg rating this month
    const ratingResult = await baseWO()
      .whereNotNull('rating')
      .whereRaw('MONTH(closed_at) = MONTH(CURDATE()) AND YEAR(closed_at) = YEAR(CURDATE())')
      .avg('rating as avg').first();

    res.json({
      success: true,
      data: {
        pending_work_orders: parseInt(pendingOTs.count),
        in_progress_work_orders: parseInt(inProgressOTs.count),
        completed_today: parseInt(completedToday.count),
        total_open: parseInt(totalOpen.count),
        critical_open: parseInt(criticalOpen.count),
        completed_this_month: parseInt(completedThisMonth.count),
        mttr_minutes: Math.round(parseFloat(avgMTTR.avg) || 0),
        availability_percent: parseFloat(availability),
        avg_rating: parseFloat(ratingResult.avg || 0).toFixed(1),
        total_assets: total,
      },
    });
  } catch (err) { next(err); }
});

// GET /api/dashboard/recent-work-orders
router.get('/recent-work-orders', async (req, res, next) => {
  try {
    const { property_id, limit = 10 } = req.query;
    let q = db('work_orders as wo')
      .leftJoin('users as u', 'wo.assigned_to_user_id', 'u.id')
      .leftJoin('properties as p', 'wo.property_id', 'p.id')
      .leftJoin('assets as a', 'wo.asset_id', 'a.id')
      .select(
        'wo.id', 'wo.title', 'wo.priority', 'wo.status', 'wo.work_type', 'wo.created_at',
        db.raw("CONCAT(u.first_name, ' ', u.last_name) as assignee_name"),
        'p.name as property_name',
        'a.name as asset_name'
      );

    if (req.user.role === 'technician' || req.user.role === 'cleaner') {
      q.where('wo.assigned_to_user_id', req.user.id);
    }
    if (property_id) q.where('wo.property_id', property_id);

    const workOrders = await q.orderBy('wo.created_at', 'desc').limit(parseInt(limit));
    res.json({ success: true, data: workOrders });
  } catch (err) { next(err); }
});

// GET /api/dashboard/work-orders-by-status
router.get('/work-orders-by-status', async (req, res, next) => {
  try {
    const { property_id } = req.query;
    const q = db('work_orders').groupBy('status').select('status').count('id as count');
    if (property_id) q.where('property_id', property_id);
    const result = await q;
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
});

// GET /api/dashboard/work-orders-by-priority
router.get('/work-orders-by-priority', async (req, res, next) => {
  try {
    const { property_id } = req.query;
    const q = db('work_orders')
      .whereNotIn('status', ['closed', 'cancelled'])
      .groupBy('priority').select('priority').count('id as count');
    if (property_id) q.where('property_id', property_id);
    const result = await q;
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
});

// GET /api/dashboard/work-orders-trend (last 7 days)
router.get('/work-orders-trend', async (req, res, next) => {
  try {
    const { property_id } = req.query;
    const q = db('work_orders')
      .whereRaw('created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)')
      .groupByRaw('DATE(created_at)')
      .select(db.raw('DATE(created_at) as date'))
      .count('id as count')
      .orderByRaw('DATE(created_at) ASC');
    if (property_id) q.where('property_id', property_id);
    const result = await q;
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
});

// GET /api/dashboard/low-stock
router.get('/low-stock', async (req, res, next) => {
  try {
    const { property_id } = req.query;
    const q = db('inventory_items as i')
      .join('properties as p', 'i.property_id', 'p.id')
      .whereRaw('i.current_quantity <= i.minimum_quantity')
      .select('i.*', 'p.name as property_name')
      .orderBy('i.current_quantity', 'asc')
      .limit(10);
    if (property_id) q.where('i.property_id', property_id);
    const items = await q;
    res.json({ success: true, data: items });
  } catch (err) { next(err); }
});

module.exports = router;
