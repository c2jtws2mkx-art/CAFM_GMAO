// knexfile.js
require('dotenv').config({ path: '.env.local' });

module.exports = {
  development: {
    client: 'mysql2',
    connection: {
      host:     process.env.DB_HOST     || 'localhost',
      port:     parseInt(process.env.DB_PORT) || 3306,
      database: process.env.DB_NAME     || 'cafm_development',
      user:     process.env.DB_USER     || 'root',
      password: process.env.DB_PASSWORD || '',
      charset:  'utf8mb4',
    },
    pool: {
      min: parseInt(process.env.DB_POOL_MIN) || 2,
      max: parseInt(process.env.DB_POOL_MAX) || 10,
    },
    migrations: {
      directory: './migrations',
      tableName:  'knex_migrations',
    },
    seeds: {
      directory: './seeds',
    },
  },

  production: {
    client: 'mysql2',
    connection: {
      host:     process.env.DB_HOST,
      port:     parseInt(process.env.DB_PORT) || 3306,
      database: process.env.DB_NAME,
      user:     process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      ssl:      { rejectUnauthorized: false },
      charset:  'utf8mb4',
    },
    pool: { min: 2, max: 20 },
    migrations: {
      directory: './migrations',
      tableName:  'knex_migrations',
    },
    seeds: {
      directory: './seeds',
    },
  },
};
