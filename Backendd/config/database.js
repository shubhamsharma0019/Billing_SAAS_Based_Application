const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

// Test connection and initialize database
pool.connect((err, client, release) => {
  if (err) {
    console.error("❌ Error connecting to database:", err.stack);
  } else {
    console.log("✅ Database connected successfully");
    release();
    initializeDatabase();
  }
});

// Initialize database tables
async function initializeDatabase() {
  const fs = require("fs");
  const path = require("path");

  try {
    let schemaSQL = fs.readFileSync(
      path.join(__dirname, "../models/schema.sql"),
      "utf8"
    );

    schemaSQL = schemaSQL.replace(/```sql|```/g, "");

    await pool.query(schemaSQL);
    console.log("✅ Database tables initialized successfully");
  } catch (error) {
    console.error("❌ Error initializing database:", error);
  }
}

module.exports = pool;


