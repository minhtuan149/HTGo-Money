import { Pool, type PoolClient } from "pg";
import { hashPassword } from "@/lib/password";

const rawConnectionString = process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/htgo_money";
const connectionString = rawConnectionString.replace(/([?&]sslmode=)(require|prefer|verify-ca)(?=&|$)/, "$1verify-full");

const hasSsl = connectionString.includes("sslmode=") || connectionString.includes("ssl=true") || connectionString.includes("neon.tech");

export const pool = new Pool({
  connectionString,
  ssl: hasSsl || process.env.NODE_ENV === "production",
});

let isInitialized = false;
let initializationPromise: Promise<void> | null = null;

export async function ensureDbInitialized() {
  if (isInitialized) return;

  if (initializationPromise) {
    await initializationPromise;
    return;
  }

  initializationPromise = initializeDb();
  await initializationPromise;
}

async function initializeDb() {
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

    await client.query(`
      CREATE TABLE IF NOT EXISTS partners (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        type VARCHAR(50) NOT NULL DEFAULT 'Ngân hàng',
        phone VARCHAR(50),
        email VARCHAR(255),
        address TEXT,
        note TEXT,
        user_id VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query("ALTER TABLE debts ADD COLUMN IF NOT EXISTS debt_group VARCHAR(20) NOT NULL DEFAULT 'partner';");
    await client.query("ALTER TABLE debts ADD COLUMN IF NOT EXISTS contract_type VARCHAR(20);");
    await client.query("ALTER TABLE debts ALTER COLUMN due_date DROP NOT NULL;");
    await client.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;");
    await client.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS tier VARCHAR(20) NOT NULL DEFAULT 'regular';");
    await client.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'user';");
    await client.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;");

    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_tier_check') THEN
          ALTER TABLE users ADD CONSTRAINT users_tier_check CHECK (tier IN ('regular', 'pro')) NOT VALID;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_role_check') THEN
          ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('user', 'admin')) NOT VALID;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'transactions_amount_check') THEN
          ALTER TABLE transactions ADD CONSTRAINT transactions_amount_check CHECK (amount > 0) NOT VALID;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'transactions_type_check') THEN
          ALTER TABLE transactions ADD CONSTRAINT transactions_type_check CHECK (type IN ('income', 'expense')) NOT VALID;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'transactions_date_check') THEN
          ALTER TABLE transactions ADD CONSTRAINT transactions_date_check CHECK (date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$') NOT VALID;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'budgets_limit_amount_check') THEN
          ALTER TABLE budgets ADD CONSTRAINT budgets_limit_amount_check CHECK (limit_amount > 0) NOT VALID;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'budgets_month_check') THEN
          ALTER TABLE budgets ADD CONSTRAINT budgets_month_check CHECK (month ~ '^[0-9]{4}-[0-9]{2}$') NOT VALID;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'debts_amounts_check') THEN
          ALTER TABLE debts ADD CONSTRAINT debts_amounts_check CHECK (total_amount > 0 AND paid_amount >= 0 AND paid_amount <= total_amount) NOT VALID;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'debts_type_check') THEN
          ALTER TABLE debts ADD CONSTRAINT debts_type_check CHECK (type IN ('receivable', 'payable')) NOT VALID;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'debts_group_check') THEN
          ALTER TABLE debts ADD CONSTRAINT debts_group_check CHECK (debt_group IN ('partner', 'contract')) NOT VALID;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'debts_contract_type_check') THEN
          ALTER TABLE debts ADD CONSTRAINT debts_contract_type_check CHECK (contract_type IS NULL OR contract_type IN ('unsecured', 'credit')) NOT VALID;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'debts_due_date_check') THEN
          ALTER TABLE debts ADD CONSTRAINT debts_due_date_check CHECK (due_date IS NULL OR due_date = '' OR due_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$') NOT VALID;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'debts_status_check') THEN
          ALTER TABLE debts ADD CONSTRAINT debts_status_check CHECK (status IN ('normal', 'near-due', 'overdue', 'completed')) NOT VALID;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'partners_type_check') THEN
          ALTER TABLE partners ADD CONSTRAINT partners_type_check CHECK (type IN ('Ngân hàng', 'Cá nhân', 'Doanh nghiệp', 'Khác')) NOT VALID;
        END IF;
      END $$;
    `);

    // Ensure all existing user_id columns are NOT NULL
    await client.query("UPDATE transactions SET user_id = 'user-1' WHERE user_id IS NULL;");
    await client.query("UPDATE budgets SET user_id = 'user-1' WHERE user_id IS NULL;");
    await client.query("UPDATE debts SET user_id = 'user-1' WHERE user_id IS NULL;");

    await client.query("ALTER TABLE transactions ALTER COLUMN user_id SET NOT NULL;");
    await client.query("ALTER TABLE budgets ALTER COLUMN user_id SET NOT NULL;");
    await client.query("ALTER TABLE debts ALTER COLUMN user_id SET NOT NULL;");

    // 2. Seed a local owner only when explicitly enabled, or by default in development.
    const userCheck = await client.query("SELECT COUNT(*) FROM users");
    const count = parseInt(userCheck.rows[0].count, 10);
    const shouldSeedDefaultUser =
      process.env.SEED_DEFAULT_USER === "true" ||
      (process.env.NODE_ENV !== "production" && process.env.SEED_DEFAULT_USER !== "false");

    if (count === 0 && shouldSeedDefaultUser) {
      const defaultPassword = process.env.DEFAULT_USER_PASSWORD || "htgo123456";
      if (process.env.NODE_ENV === "production" && !process.env.DEFAULT_USER_PASSWORD) {
        throw new Error("DEFAULT_USER_PASSWORD is required when SEED_DEFAULT_USER=true in production");
      }

      await client.query(
        "INSERT INTO users (id, name, email, avatar, password_hash, role) VALUES ($1, $2, $3, $4, $5, $6)",
        [
          "user-1",
          process.env.DEFAULT_USER_NAME || "HTGo User",
          process.env.DEFAULT_USER_EMAIL || "user@htgo.money",
          process.env.DEFAULT_USER_AVATAR || "/icons/icon-192x192.png",
          hashPassword(defaultPassword),
          "admin",
        ]
      );
    }

    isInitialized = true;
  } catch (error) {
    initializationPromise = null;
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

export async function withTransaction<T>(callback: (client: PoolClient) => Promise<T>): Promise<T> {
  await ensureDbInitialized();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
