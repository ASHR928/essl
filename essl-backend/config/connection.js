const sql = require("mssql");

const config = {
    user: 'test2', 
    password: 'Prosperity@123', 
    server: 'localhost', // Changed from 'localhost\SQLEXPRESS' to fix connection issues
    database: 'etimetracklite1',
    options: {
        encrypt: false,
        trustServerCertificate: true,
        enableArithAbort: true
    },
    connectionTimeout: 30000 // Extended timeout for more reliable connections
};

// Create a new connection pool
const pool = new sql.ConnectionPool(config);

// Initialize the connection
const poolConnect = pool.connect()
  .then(() => {
    console.log("✅ Connected to MSSQL");
    return pool;
  })
  .catch(err => {
    console.error("❌ Database connection failed:", err);
    throw err;
  });

// Handle pool errors
pool.on('error', err => {
  console.error('SQL connection pool error:', err);
});

// Export the sql module, pool, and poolConnect promise
module.exports = {
  sql,
  pool,
  poolConnect
};