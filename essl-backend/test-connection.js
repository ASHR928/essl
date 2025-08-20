const sql = require("mssql");

const config = {
    user: 'test2', 
    password: 'Prosperity@123', 
    server: 'localhost\\SQLEXPRESS', 
    database: 'etimetracklite1',
    options: {
        encrypt: false,
        trustServerCertificate: true,
        enableArithAbort: true
    }
};

async function testConnection() {
    try {
        console.log("Attempting to connect to SQL Server...");
        const pool = new sql.ConnectionPool(config);
        await pool.connect();
        console.log("Connection successful!");
        
        // Test a simple query
        const result = await pool.request().query('SELECT 1 as test');
        console.log("Query result:", result.recordset);
        
        await pool.close();
        console.log("Connection closed.");
    } catch (err) {
        console.error("Connection test failed:", err);
    }
}

testConnection();
