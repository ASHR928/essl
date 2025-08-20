const sql = require("mssql");

// Array of different connection configurations to try
const connectionConfigs = [
    // 1. Original configuration
    {
        user: 'test2',
        password: 'Prosperity@123',
        server: 'localhost\\SQLEXPRESS',
        database: 'etimetracklite1',
        options: {
            encrypt: false,
            trustServerCertificate: true,
            enableArithAbort: true
        },
        connectionTimeout: 30000 // Extended timeout (30 seconds)
    },
    // 2. Using IP address instead of localhost
    {
        user: 'test2',
        password: 'Prosperity@123',
        server: '127.0.0.1\\SQLEXPRESS',
        database: 'etimetracklite1',
        options: {
            encrypt: false,
            trustServerCertificate: true,
            enableArithAbort: true
        },
        connectionTimeout: 30000
    },
    // 3. Using server name without instance
    {
        user: 'test2',
        password: 'Prosperity@123',
        server: 'localhost',
        database: 'etimetracklite1',
        options: {
            encrypt: false,
            trustServerCertificate: true,
            enableArithAbort: true
        },
        connectionTimeout: 30000
    },
    // 4. Using named pipe
    {
        user: 'test2',
        password: 'Prosperity@123',
        server: 'localhost\\SQLEXPRESS',
        database: 'etimetracklite1',
        options: {
            encrypt: false,
            trustServerCertificate: true,
            enableArithAbort: true
        },
        connectionTimeout: 30000,
        driver: 'msnodesqlv8',
        connectionString: 'Driver={SQL Server Native Client 11.0};Server=localhost\\SQLEXPRESS;Database=etimetracklite1;Trusted_Connection=yes;'
    },
    // 5. Using Windows Authentication
    {
        server: 'localhost\\SQLEXPRESS',
        database: 'etimetracklite1',
        options: {
            encrypt: false,
            trustServerCertificate: true,
            enableArithAbort: true,
            trustedConnection: true
        },
        connectionTimeout: 30000
    }
];

async function testConnections() {
    console.log("Testing multiple connection configurations...");
    
    for (let i = 0; i < connectionConfigs.length; i++) {
        const config = connectionConfigs[i];
        console.log(`\nTrying configuration #${i+1}:`);
        console.log(`Server: ${config.server}`);
        console.log(`Database: ${config.database}`);
        console.log(`Authentication: ${config.user ? 'SQL Authentication' : 'Windows Authentication'}`);
        
        try {
            const pool = new sql.ConnectionPool(config);
            await pool.connect();
            console.log("✅ CONNECTION SUCCESSFUL!");
            
            // Test a simple query
            const result = await pool.request().query('SELECT 1 as test');
            console.log("Query result:", result.recordset);
            
            await pool.close();
            console.log("Connection closed.");
            
            // If we get here, we found a working configuration
            console.log("\n✅✅✅ WORKING CONFIGURATION FOUND! ✅✅✅");
            console.log("Please update your connection.js file with this configuration.");
            
            // No need to test other configurations
            return;
        } catch (err) {
            console.error(`❌ Configuration #${i+1} failed:`, err.message);
        }
    }
    
    console.log("\n❌ All connection attempts failed.");
}

testConnections();
