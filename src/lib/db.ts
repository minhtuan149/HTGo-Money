import { Pool } from "pg";
import { hashPassword } from "@/lib/password";

const rawConnectionString = process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/htgo_money";
const connectionString = rawConnectionString.replace(/([?&]sslmode=)(require|prefer|verify-ca)(?=&|$)/, "$1verify-full");

const hasSsl = connectionString.includes("sslmode=") || connectionString.includes("ssl=true") || connectionString.includes("neon.tech");

export const pool = new Pool({
  connectionString,
  ssl: hasSsl || process.env.NODE_ENV === "production",
});

let isInitialized = false;

export async function ensureDbInitialized() {
  if (isInitialized) return;

  const client = await pool.connect();
  try {
    // 1. Create tables if they do not exist
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        avatar TEXT NOT NULL,
        password_hash TEXT,
        tier VARCHAR(20) NOT NULL DEFAULT 'regular',
        role VARCHAR(20) NOT NULL DEFAULT 'user',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS transactions (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        amount DOUBLE PRECISION NOT NULL,
        category VARCHAR(255) NOT NULL,
        date VARCHAR(10) NOT NULL,
        type VARCHAR(10) NOT NULL,
        note TEXT,
        user_id VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS budgets (
        id VARCHAR(255) PRIMARY KEY,
        category VARCHAR(255) NOT NULL,
        limit_amount DOUBLE PRECISION NOT NULL,
        month VARCHAR(7) NOT NULL,
        user_id VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS debts (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        entity VARCHAR(255) NOT NULL,
        type VARCHAR(20) NOT NULL,
        debt_group VARCHAR(20) NOT NULL DEFAULT 'partner',
        contract_type VARCHAR(20),
        total_amount DOUBLE PRECISION NOT NULL,
        paid_amount DOUBLE PRECISION NOT NULL,
        due_date VARCHAR(10) NOT NULL,
        status VARCHAR(20) NOT NULL,
        user_id VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE
      );
    `);

    await client.query("ALTER TABLE debts ADD COLUMN IF NOT EXISTS debt_group VARCHAR(20) NOT NULL DEFAULT 'partner';");
    await client.query("ALTER TABLE debts ADD COLUMN IF NOT EXISTS contract_type VARCHAR(20);");
    await client.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;");
    await client.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS tier VARCHAR(20) NOT NULL DEFAULT 'regular';");
    await client.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'user';");
    await client.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;");

    // Ensure all existing user_id columns are NOT NULL
    await client.query("UPDATE transactions SET user_id = 'user-1' WHERE user_id IS NULL;");
    await client.query("UPDATE budgets SET user_id = 'user-1' WHERE user_id IS NULL;");
    await client.query("UPDATE debts SET user_id = 'user-1' WHERE user_id IS NULL;");

    await client.query("ALTER TABLE transactions ALTER COLUMN user_id SET NOT NULL;");
    await client.query("ALTER TABLE budgets ALTER COLUMN user_id SET NOT NULL;");
    await client.query("ALTER TABLE debts ALTER COLUMN user_id SET NOT NULL;");

    // 2. Ensure the single-user app has an owner record without inserting demo finance data.
    const userCheck = await client.query("SELECT COUNT(*) FROM users");
    const count = parseInt(userCheck.rows[0].count, 10);

    if (count === 0) {
      await client.query(
        "INSERT INTO users (id, name, email, avatar, password_hash, role) VALUES ($1, $2, $3, $4, $5, $6)",
        [
          "user-1",
          process.env.DEFAULT_USER_NAME || "HTGo User",
          process.env.DEFAULT_USER_EMAIL || "user@htgo.money",
          process.env.DEFAULT_USER_AVATAR || "/icons/icon-192x192.png",
          hashPassword(process.env.DEFAULT_USER_PASSWORD || "htgo123456"),
          "admin",
        ]
      );
    }

    await client.query(
      "UPDATE users SET password_hash = $1 WHERE id = $2 AND password_hash IS NULL",
      [hashPassword(process.env.DEFAULT_USER_PASSWORD || "htgo123456"), "user-1"]
    );

    // Make sure user-1 is upgraded to admin if currently user (for testing)
    await client.query(
      "UPDATE users SET role = 'admin' WHERE id = 'user-1' AND role = 'user'"
    );

    isInitialized = true;
  } catch (error) {
    console.error("Database initialization error:", error);
    throw error;
  } finally {
    client.release();
  }
}

export async function query(text: string, params?: unknown[]) {
  await ensureDbInitialized();
  return pool.query(text, params);
}
