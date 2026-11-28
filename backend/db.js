const mysql = require("mysql2");
require("dotenv").config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "decision_tracker",
  port: 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 10000,
  acquireTimeout: 10000,
  timeout: 60000,
  charset: "utf8mb4",
  timezone: "Z",
});

// Bağlantı sağlığını kontrol et
pool.getConnection((err, connection) => {
  if (err) {
    console.error("[DB] Connection failed:", err.message);
    return;
  }
  console.log(`[${new Date().toISOString()}] Database connected successfully`);
  connection.release();
});

// Beklenmedik hataları yakala
pool.on("error", (err) => {
  console.error("[DB] Pool error:", err.message);
});

module.exports = pool.promise();
