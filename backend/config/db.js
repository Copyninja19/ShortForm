const { Pool } = require('pg');

const pool = new Pool({
    // Connection configuration
    connectionString: process.env.DATABASE_URL
});

const connectDB = async () => {
    try {
        // Execute SELECT 1
        await pool.query('select 1')
        console.log('PostgreSQL connected successfully')
        // Log success
    } catch (err) {
        // Handle connection failure
        console.error('Database connection failed:', err.message);
        process.exit(1);
    }
};

module.exports = { pool, connectDB };
