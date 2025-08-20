var Sequelize = require("sequelize");

var db = new Sequelize(
    'etimetracklite1', // Database name
    'test2', // Username
    'Prosperity@123', // Password
    {
        dialect: "mssql", // Use 'mssql' for SQL Server
        host: 'localhost', // Changed from 'localhost\SQLEXPRESS' to fix connection issues
        dialectOptions: {
            options: {
                encrypt: false, // Disable encryption for local connections
                trustServerCertificate: true, // Trust the server certificate
                requestTimeout: 60000, // 60 second timeout for long queries
                connectTimeout: 60000 // 60 second timeout for connections
            }
        },
        port: 1433, // Default SQL Server port
        logging: false, // Disable logging for production
        pool: {
            max: 10, // Maximum number of connection in pool
            min: 0, // Minimum number of connection in pool
            acquire: 60000, // Maximum time, in milliseconds, that pool will try to get connection before throwing error
            idle: 10000 // Maximum time, in milliseconds, that a connection can be idle before being released
        }
    }
);

module.exports = db;
