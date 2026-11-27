const { createPool } = require('mysql2/promise');

const pool = createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_SCHEMA,
    charset: 'utf8mb4',
    connectionLimit: 10
});

module.exports = { pool };
