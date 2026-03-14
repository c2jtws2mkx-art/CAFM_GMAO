// src/routes/health.routes.js
const express = require('express');
const db = require('../config/database');
const router = express.Router();

router.get('/', async (req, res) => {
  const start = Date.now();
  try {
    await db.raw('SELECT 1');
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime_seconds: Math.round(process.uptime()),
      response_time_ms: Date.now() - start,
      database: 'connected',
      environment: process.env.NODE_ENV,
      node_version: process.version,
    });
  } catch (err) {
    res.status(503).json({
      status: 'error',
      database: 'disconnected',
      error: err.message,
    });
  }
});

module.exports = router;
