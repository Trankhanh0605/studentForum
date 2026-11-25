const { createPool } = require('mysql2/promise');

const pool = createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_SCHEMA,
    connectionLimit: 10
});

// Supports both `const pool = require('../config/db')` (auth, meta, posts)
// and `const { pool } = require('../config/db')` (queries, stats)
pool.pool = pool;
module.exports = pool;
