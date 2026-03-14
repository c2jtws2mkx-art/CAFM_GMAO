// src/config/database.js
const knex = require('knex');
const knexConfig = require('../../knexfile');
const logger = require('./logger');

const environment = process.env.NODE_ENV || 'development';
const config = knexConfig[environment];

const db = knex(config);

// Test connection
db.raw('SELECT 1')
  .then(() => logger.info('✅ MySQL connected successfully'))
  .catch((err) => {
    logger.error('❌ MySQL connection failed:', err.message);
    process.exit(1);
  });

module.exports = db;
