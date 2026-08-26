"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { query, withTransaction } from "@/lib/db";
import {
  assertAuthConfigured,
  authenticateUser,
  clearSession,
  createSession,
  getSessionUserId,
  isAuthConfigurationError,
} from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { Transaction, Budget, Debt, FinancialSummary, User, Partner } from "@/types";

export interface ReportPeriodData {
  income: number;
  expense: number;
  categoryDistribution: Array<{ name: string; value: number; color: string }>;
  trendData: Array<{ month: string; income: number; expense: number }>;
}

const CATEGORY_COLORS: Record<string, string> = {
  "Ăn uống": "#4CAF7D",
  "Nhà ở": "#5599E8",
  "Đi lại": "#F4A340",
  "Giải trí": "#8B5CF6",
  "Mua sắm": "#EC4899",
  "Khác": "#6B7C70",
  "Lương": "#10B981",
  "Thưởng": "#FBBF24",
};

const MAX_NAME_LENGTH = 255;
const MAX_NOTE_LENGTH = 2000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_PATTERN = /^\d{4}-\d{2}$/;
const CATEGORY_VALUES = ["Ăn uống", "Nhà ở", "Đi lại", "Giải trí", "Mua sắm", "Lương", "Thưởng", "Khác"] as const;
const BUDGET_CATEGORY_VALUES = ["Ăn uống", "Nhà ở", "Đi lại", "Giải trí", "Mua sắm", "Khác"] as const;
const TRANSACTION_TYPES = ["income", "expense"] as const;
const DEBT_TYPES = ["receivable", "payable"] as const;
const DEBT_GROUPS = ["partner", "contract"] as const;
const CONTRACT_TYPES = ["unsecured", "credit"] as const;
const DEBT_STATUSES = ["normal", "near-due", "overdue", "completed"] as const;
const TIERS = ["regular", "pro"] as const;
const ROLES = ["user", "admin"] as const;
const PARTNER_TYPES = ["Ngân hàng", "Cá nhân", "Doanh nghiệp", "Khác"] as const;

const nonEmptyString = z.string().trim().min(1).max(MAX_NAME_LENGTH);
const optionalText = z
  .string()
  .trim()
  .max(MAX_NOTE_LENGTH)
  .optional()
  .transform((value) => value || undefined);
const positiveAmount = z.number().finite().positive();
const nonNegativeAmount = z.number().finite().nonnegative();
const dateValue = z
  .string()
  .regex(DATE_PATTERN)
  .refine((value) => {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  }, "Invalid date");
const optionalDateValue = z
  .string()
  .trim()
  .refine((value) => value === "" || DATE_PATTERN.test(value), "Invalid date")
  .refine((value) => {
    if (!value) return true;
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  }, "Invalid date")
  .transform((value) => value || "");
const monthValue = z
  .string()
  .regex(MONTH_PATTERN)
  .refine((value) => {
    const [, month] = value.split("-").map(Number);
    return month >= 1 && month <= 12;
  }, "Invalid month");
const idValue = z.string().trim().min(1).max(MAX_NAME_LENGTH);

const transactionSchema = z.object({
  name: nonEmptyString,
  amount: positiveAmount,
  category: z.enum(CATEGORY_VALUES),
  date: dateValue,
  type: z.enum(TRANSACTION_TYPES),
  note: optionalText,
});

const budgetSchema = z.object({
  category: z.enum(BUDGET_CATEGORY_VALUES),
  limit: positiveAmount,
  month: monthValue,
});

const debtBaseSchema = z.object({
  name: nonEmptyString,
  entity: nonEmptyString,
  type: z.enum(DEBT_TYPES),
  debtGroup: z.enum(DEBT_GROUPS).optional().default("partner"),
  contractType: z
    .enum(CONTRACT_TYPES)
    .nullish()
    .transform((value) => value ?? undefined),
  totalAmount: positiveAmount,
  paidAmount: nonNegativeAmount,
  dueDate: optionalDateValue,
});

const debtCreateSchema = debtBaseSchema.refine((debt) => debt.paidAmount <= debt.totalAmount, {
  message: "Paid amount cannot exceed total amount",
  path: ["paidAmount"],
});

const debtUpdateSchema = debtBaseSchema.extend({
  status: z.enum(DEBT_STATUSES),
}).refine((debt) => debt.paidAmount <= debt.totalAmount, {
  message: "Paid amount cannot exceed total amount",
  path: ["paidAmount"],
});

const partnerSchema = z.object({
  name: nonEmptyString,
  type: z.enum(PARTNER_TYPES).default("Ngân hàng"),
  phone: optionalText,
  email: z
    .string()
    .trim()
    .max(MAX_NAME_LENGTH)
    .optional()
    .transform((value) => value || undefined)
    .pipe(z.email().optional()),
  address: optionalText,
  note: optionalText,
});

function parseActionInput<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);

  if (!result.success) {
    throw new Error("Dữ liệu không hợp lệ");
  }

  return result.data;
}

// --- USER ACTIONS ---

export type LoginActionState = {
  ok: boolean;
  message?: string;
  user?: User;
};

const AUTH_CONFIGURATION_MESSAGE =
  "Máy chủ chưa cấu hình AUTH_SECRET. Vui lòng thêm biến môi trường AUTH_SECRET và triển khai lại ứng dụng.";

function getAuthConfigurationErrorState(): LoginActionState | null {
  try {
    assertAuthConfigured();
    return null;
  } catch (error) {
    if (!isAuthConfigurationError(error)) {
      throw error;
    }

    console.error("Authentication configuration error:", error);
    return { ok: false, message: AUTH_CONFIGURATION_MESSAGE };
  }
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function requireUserId() {
  const userId = await getSessionUserId();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  return userId;
}

export async function loginUser(email: string, password: string, rememberMe: boolean): Promise<LoginActionState> {
  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedEmail || !password) {
    return { ok: false, message: "Vui lòng nhập đầy đủ email và mật khẩu" };
  }

  const configurationError = getAuthConfigurationErrorState();
  if (configurationError) return configurationError;

  const user = await authenticateUser(normalizedEmail, password);
  if (!user) {
    return { ok: false, message: "Email hoặc mật khẩu không đúng" };
  }

  await createSession(user.id, rememberMe);
  return { ok: true, user };
}

export async function registerUser(name: string, email: string, password: string): Promise<LoginActionState> {
  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedName || !normalizedEmail || !password) {
    return { ok: false, message: "Vui lòng nhập đầy đủ họ tên, email và mật khẩu" };
  }

  if (normalizedName.length < 2) {
    return { ok: false, message: "Họ tên phải từ 2 ký tự" };
  }

  if (!isValidEmail(normalizedEmail)) {
    return { ok: false, message: "Email không hợp lệ" };
  }

  if (password.length < 6) {
    return { ok: false, message: "Mật khẩu phải từ 6 ký tự" };
  }

  const configurationError = getAuthConfigurationErrorState();
  if (configurationError) return configurationError;

  const existing = await query("SELECT id FROM users WHERE lower(email) = lower($1)", [normalizedEmail]);
  if (existing.rows.length > 0) {
    return { ok: false, message: "Email này đã được đăng ký" };
  }

  const id = `user-${randomUUID()}`;
  const avatar = "/icons/icon-192x192.png";

  const res = await query(
    "INSERT INTO users (id, name, email, avatar, password_hash, tier, role) VALUES ($1, $2, $3, $4, $5, 'regular', 'user') RETURNING id, name, email, avatar, tier, role",
    [id, normalizedName, normalizedEmail, avatar, hashPassword(password)]
  );

  await createSession(id, true);
  return { ok: true, user: res.rows[0] };
}

export async function logoutUser(): Promise<void> {
  await clearSession();
}

export async function requestPasswordReset(email: string): Promise<LoginActionState> {
  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedEmail) {
    return { ok: false, message: "Vui lòng nhập email để khôi phục mật khẩu" };
  }

  return {
    ok: true,
    message: "Nếu email tồn tại trong hệ thống, hướng dẫn khôi phục sẽ được gửi sau khi tính năng email được cấu hình.",
  };
}

export async function getUser(): Promise<User> {
  const userId = await requireUserId();
  const res = await query("SELECT id, name, email, avatar, tier, role FROM users WHERE id = $1", [userId]);
  if (res.rows.length === 0) {
    throw new Error("User not found");
  }
  return res.rows[0];
}

export async function updateUser(name: string): Promise<User> {
  const userId = await requireUserId();
  const normalizedName = parseActionInput(nonEmptyString, name);
  const res = await query(
    "UPDATE users SET name = $1 WHERE id = $2 RETURNING id, name, email, avatar, tier, role",
    [normalizedName, userId]
  );
  revalidatePath("/");
  return res.rows[0];
}

export async function updateUserTier(tier: "regular" | "pro"): Promise<User> {
  const userId = await requireUserId();
  const nextTier = parseActionInput(z.enum(TIERS), tier);

  if (nextTier === "regular") {
    const currentUserRes = await query("SELECT tier FROM users WHERE id = $1", [userId]);
    if (currentUserRes.rows.length > 0 && currentUserRes.rows[0].tier === "pro") {
      throw new Error("Không thể hạ cấp từ tài khoản PRO xuống tài khoản thường.");
    }
  }

  const res = await query(
    "UPDATE users SET tier = $1 WHERE id = $2 RETURNING id, name, email, avatar, tier, role",
    [nextTier, userId]
  );
  revalidatePath("/");
  return res.rows[0];
}

// --- TRANSACTION ACTIONS ---

export async function getTransactions(): Promise<Transaction[]> {
  const userId = await requireUserId();
  const res = await query(
    "SELECT id, name, amount, category, date, type, note FROM transactions WHERE user_id = $1 ORDER BY date DESC, id DESC",
    [userId]
  );
  return res.rows.map((row) => ({
    id: row.id,
    name: row.name,
    amount: Number(row.amount),
    category: row.category,
    date: row.date,
    type: row.type as "income" | "expense",
    note: row.note || undefined,
  }));
}

export async function createTransaction(tx: Omit<Transaction, "id">): Promise<Transaction> {
  const userId = await requireUserId();
  const input = parseActionInput(transactionSchema, tx);
  const created = await withTransaction(async (client) => {
    const currentMonthStr = input.date.substring(0, 7);
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`transactions:${userId}:${currentMonthStr}`]);

    const userRes = await client.query("SELECT tier FROM users WHERE id = $1", [userId]);
    if (userRes.rows[0]?.tier === "regular") {
      const countRes = await client.query(
        "SELECT COUNT(*) FROM transactions WHERE user_id = $1 AND date LIKE $2 || '%'",
        [userId, currentMonthStr]
      );
      const count = parseInt(countRes.rows[0].count, 10);
      if (count >= 30) {
        throw new Error("limit_exceeded_transactions");
      }
    }

    const id = `tx-${randomUUID()}`;
    await client.query(
      `INSERT INTO transactions (id, name, amount, category, date, type, note, user_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [id, input.name, input.amount, input.category, input.date, input.type, input.note || null, userId]
    );

    return {
      id,
      ...input,
    };
  });

  revalidatePath("/");
  return created;
}

export async function deleteTransaction(id: string): Promise<void> {
  const userId = await requireUserId();
  const transactionId = parseActionInput(idValue, id);
  await query("DELETE FROM transactions WHERE id = $1 AND user_id = $2", [transactionId, userId]);
  revalidatePath("/");
}

// --- BUDGET ACTIONS ---

export async function getBudgets(): Promise<Budget[]> {
  const userId = await requireUserId();
  const res = await query(
    `SELECT b.id, b.category, b.limit_amount as "limit", b.month,
       COALESCE((
         SELECT SUM(t.amount)
         FROM transactions t
         WHERE t.category = b.category
           AND t.type = 'expense'
           AND t.date LIKE b.month || '%'
           AND t.user_id = b.user_id
       ), 0) as spent
     FROM budgets b
     WHERE b.user_id = $1`,
    [userId]
  );
  return res.rows.map((row) => ({
    id: row.id,
    category: row.category,
    limit: Number(row.limit),
    spent: Number(row.spent),
    month: row.month,
  }));
}

export async function createOrUpdateBudget(category: string, limit: number, month: string): Promise<Budget> {
  const userId = await requireUserId();
  const input = parseActionInput(budgetSchema, { category, limit, month });
  const budget = await withTransaction(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`budgets:${userId}:${input.month}`]);

    const check = await client.query(
      "SELECT id FROM budgets WHERE category = $1 AND month = $2 AND user_id = $3",
      [input.category, input.month, userId]
    );

    const userRes = await client.query("SELECT tier FROM users WHERE id = $1", [userId]);
    if (userRes.rows[0]?.tier === "regular" && check.rows.length === 0) {
      const countRes = await client.query(
        "SELECT COUNT(*) FROM budgets WHERE user_id = $1 AND month = $2",
        [userId, input.month]
      );
      const count = parseInt(countRes.rows[0].count, 10);
      if (count >= 3) {
        throw new Error("limit_exceeded_budgets");
      }
    }

    let id = `bg-${randomUUID()}`;
    if (check.rows.length > 0) {
      id = check.rows[0].id;
      await client.query(
        "UPDATE budgets SET limit_amount = $1 WHERE id = $2 AND user_id = $3",
        [input.limit, id, userId]
      );
    } else {
      await client.query(
        "INSERT INTO budgets (id, category, limit_amount, month, user_id) VALUES ($1, $2, $3, $4, $5)",
        [id, input.category, input.limit, input.month, userId]
      );
    }

    const spentRes = await client.query(
      `SELECT COALESCE(SUM(amount), 0) as spent 
       FROM transactions 
       WHERE category = $1 AND type = 'expense' AND date LIKE $2 || '%' AND user_id = $3`,
      [input.category, input.month, userId]
    );
    const spent = Number(spentRes.rows[0].spent);

    return {
      id,
      category: input.category,
      limit: input.limit,
      spent,
      month: input.month,
    };
  });

  revalidatePath("/");
  return budget;
}

// --- DEBT ACTIONS ---

export async function getDebts(): Promise<Debt[]> {
  const userId = await requireUserId();
  const res = await query(
    `SELECT id, name, entity, type, debt_group as "debtGroup", contract_type as "contractType", total_amount as "totalAmount", paid_amount as "paidAmount", due_date as "dueDate", status 
     FROM debts 
     WHERE user_id = $1 
     ORDER BY due_date ASC`,
    [userId]
  );
  return res.rows.map((row) => ({
    id: row.id,
    name: row.name,
    entity: row.entity,
    type: row.type as "receivable" | "payable",
    debtGroup: (row.debtGroup || "partner") as "partner" | "contract",
    contractType: (row.contractType ?? undefined) as "unsecured" | "credit" | undefined,
    totalAmount: Number(row.totalAmount),
    paidAmount: Number(row.paidAmount),
    dueDate: row.dueDate || "",
    status: row.status as "normal" | "near-due" | "overdue" | "completed",
  }));
}

export async function createDebt(debt: Omit<Debt, "id" | "status">): Promise<Debt> {
  const userId = await requireUserId();
  const input = parseActionInput(debtCreateSchema, debt);
  const created = await withTransaction(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`debts:${userId}`]);

    const userRes = await client.query("SELECT tier FROM users WHERE id = $1", [userId]);
    if (userRes.rows[0]?.tier === "regular") {
      const countRes = await client.query(
        "SELECT COUNT(*) FROM debts WHERE user_id = $1 AND status != 'completed'",
        [userId]
      );
      const count = parseInt(countRes.rows[0].count, 10);
      if (count >= 3) {
        throw new Error("limit_exceeded_debts");
      }
    }

    const id = `dt-${randomUUID()}`;
    const status: Debt["status"] = "normal";
    await client.query(
      `INSERT INTO debts (id, name, entity, type, debt_group, contract_type, total_amount, paid_amount, due_date, status, user_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        id,
        input.name,
        input.entity,
        input.type,
        input.debtGroup,
        input.contractType || null,
        input.totalAmount,
        input.paidAmount,
        input.dueDate || null,
        status,
        userId,
      ]
    );

    return {
      id,
      status,
      ...input,
    };
  });

  revalidatePath("/");
  return created;
}

export async function updateDebt(id: string, debt: Omit<Debt, "id">): Promise<Debt> {
  const userId = await requireUserId();
  const debtId = parseActionInput(idValue, id);
  const input = parseActionInput(debtUpdateSchema, debt);
  const res = await query(
    `UPDATE debts
     SET name = $1,
         entity = $2,
         type = $3,
         debt_group = $4,
         contract_type = $5,
         total_amount = $6,
         paid_amount = $7,
         due_date = $8,
         status = $9
     WHERE id = $10 AND user_id = $11
     RETURNING id, name, entity, type, debt_group as "debtGroup", contract_type as "contractType", total_amount as "totalAmount", paid_amount as "paidAmount", due_date as "dueDate", status`,
    [
      input.name,
      input.entity,
      input.type,
      input.debtGroup,
      input.contractType || null,
      input.totalAmount,
      input.paidAmount,
      input.dueDate || null,
      input.status,
      debtId,
      userId,
    ]
  );

  if (res.rows.length === 0) {
    throw new Error("Debt not found");
  }

  revalidatePath("/");
  const row = res.rows[0];
  return {
    id: row.id,
    name: row.name,
    entity: row.entity,
    type: row.type as "receivable" | "payable",
    debtGroup: (row.debtGroup || "partner") as "partner" | "contract",
    contractType: (row.contractType ?? undefined) as "unsecured" | "credit" | undefined,
    totalAmount: Number(row.totalAmount),
    paidAmount: Number(row.paidAmount),
    dueDate: row.dueDate || "",
    status: row.status as "normal" | "near-due" | "overdue" | "completed",
  };
}

export async function deleteDebt(id: string): Promise<void> {
  const userId = await requireUserId();
  const debtId = parseActionInput(idValue, id);
  await query("DELETE FROM debts WHERE id = $1 AND user_id = $2", [debtId, userId]);
  revalidatePath("/");
}

// --- DASHBOARD ACTIONS ---

export async function getDashboardData() {
  const userId = await requireUserId();
  const user = await getUser();

  const now = new Date();
  const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonthStr = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, "0")}`;

  // 1. Financial Summary
  // Current month income
  const currIncomeRes = await query(
    "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE user_id = $1 AND type = 'income' AND date LIKE $2 || '%'",
    [userId, currentMonthStr]
  );
  const currIncome = Number(currIncomeRes.rows[0].total);

  // Current month expense
  const currExpenseRes = await query(
    "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE user_id = $1 AND type = 'expense' AND date LIKE $2 || '%'",
    [userId, currentMonthStr]
  );
  const currExpense = Number(currExpenseRes.rows[0].total);

  // Previous month income
  const prevIncomeRes = await query(
    "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE user_id = $1 AND type = 'income' AND date LIKE $2 || '%'",
    [userId, prevMonthStr]
  );
  const prevIncome = Number(prevIncomeRes.rows[0].total);

  // Previous month expense
  const prevExpenseRes = await query(
    "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE user_id = $1 AND type = 'expense' AND date LIKE $2 || '%'",
    [userId, prevMonthStr]
  );
  const prevExpense = Number(prevExpenseRes.rows[0].total);

  // Debt totals
  const receivableRes = await query(
    "SELECT COALESCE(SUM(total_amount - paid_amount), 0) as total FROM debts WHERE user_id = $1 AND type = 'receivable' AND status != 'completed'",
    [userId]
  );
  const receivable = Number(receivableRes.rows[0].total);

  const payableRes = await query(
    "SELECT COALESCE(SUM(total_amount - paid_amount), 0) as total FROM debts WHERE user_id = $1 AND type = 'payable' AND status != 'completed'",
    [userId]
  );
  const payable = Number(payableRes.rows[0].total);

  // Previous month remaining debt totals
  const prevReceivableRes = await query(
    "SELECT COALESCE(SUM(total_amount - paid_amount), 0) as total FROM debts WHERE user_id = $1 AND type = 'receivable' AND due_date LIKE $2 || '%'",
    [userId, prevMonthStr]
  );
  const prevReceivable = Number(prevReceivableRes.rows[0].total);

  const prevPayableRes = await query(
    "SELECT COALESCE(SUM(total_amount - paid_amount), 0) as total FROM debts WHERE user_id = $1 AND type = 'payable' AND due_date LIKE $2 || '%'",
    [userId, prevMonthStr]
  );
  const prevPayable = Number(prevPayableRes.rows[0].total);

  // Calculate percentage changes
  const incomeChange = prevIncome > 0 ? ((currIncome - prevIncome) / prevIncome) * 100 : 0;
  const expenseChange = prevExpense > 0 ? ((currExpense - prevExpense) / prevExpense) * 100 : 0;
  const receivableChange = prevReceivable > 0 ? ((receivable - prevReceivable) / prevReceivable) * 100 : 0;
  const payableChange = prevPayable > 0 ? ((payable - prevPayable) / prevPayable) * 100 : 0;

  const summary: FinancialSummary = {
    income: currIncome,
    expense: currExpense,
    receivable,
    payable,
    incomeChange,
    expenseChange,
    receivableChange,
    payableChange,
  };

  // 2. Trend: 6 months
  const trendData = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const mStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = `Th${d.getMonth() + 1}`;

    const incRes = await query(
      "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE user_id = $1 AND type = 'income' AND date LIKE $2 || '%'",
      [userId, mStr]
    );
    const expRes = await query(
      "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE user_id = $1 AND type = 'expense' AND date LIKE $2 || '%'",
      [userId, mStr]
    );

    trendData.push({
      month: label,
      income: Number(incRes.rows[0].total),
      expense: Number(expRes.rows[0].total),
    });
  }

  // 3. Category Distribution (Expenses)
  const categoryRes = await query(
    `SELECT category, COALESCE(SUM(amount), 0) as total 
     FROM transactions 
     WHERE user_id = $1 AND type = 'expense' AND date LIKE $2 || '%' 
     GROUP BY category 
     ORDER BY total DESC`,
    [userId, currentMonthStr]
  );
  
  const totalCategoryExpense = categoryRes.rows.reduce((sum, r) => sum + Number(r.total), 0);
  const categoryDistribution = categoryRes.rows.map((row) => {
    const val = Number(row.total);
    const percent = totalCategoryExpense > 0 ? Math.round((val / totalCategoryExpense) * 100) : 0;
    return {
      name: row.category,
      value: percent,
      color: CATEGORY_COLORS[row.category] || "#6B7C70",
    };
  });

  // 4. Recent Transactions (last 5)
  const recentTxsRes = await query(
    "SELECT id, name, amount, category, date, type, note FROM transactions WHERE user_id = $1 ORDER BY date DESC, id DESC LIMIT 5",
    [userId]
  );
  const recentTransactions = recentTxsRes.rows.map((row) => ({
    id: row.id,
    name: row.name,
    amount: Number(row.amount),
    category: row.category,
    date: row.date,
    type: row.type as "income" | "expense",
    note: row.note || undefined,
  }));

  // 5. Budgets for this month
  const budgets = await getBudgets();
  const currentMonthBudgets = budgets.filter((b) => b.month === currentMonthStr);

  return {
    user,
    summary,
    trendData,
    categoryDistribution,
    recentTransactions,
    currentMonthBudgets,
  };
}

// --- REPORTS ACTIONS ---

export async function getReportsData(period: string): Promise<ReportPeriodData> {
  const userId = await requireUserId();
  const now = new Date();
  let startDate = "";
  let endDate = "";

  const format = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  if (period === "week") {
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1); // Monday
    const monday = new Date(now.setDate(diff));
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    startDate = format(monday);
    endDate = format(sunday);
  } else if (period === "month") {
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    startDate = format(firstDay);
    endDate = format(lastDay);
  } else if (period === "quarter") {
    const quarter = Math.floor(now.getMonth() / 3);
    const firstDay = new Date(now.getFullYear(), quarter * 3, 1);
    const lastDay = new Date(now.getFullYear(), (quarter + 1) * 3, 0);
    startDate = format(firstDay);
    endDate = format(lastDay);
  } else if (period === "year") {
    const firstDay = new Date(now.getFullYear(), 0, 1);
    const lastDay = new Date(now.getFullYear(), 12, 0);
    startDate = format(firstDay);
    endDate = format(lastDay);
  }

  // Get totals for the period
  const totalsRes = await query(
    `SELECT 
       COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income,
       COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expense
     FROM transactions 
     WHERE user_id = $1 AND date >= $2 AND date <= $3`,
    [userId, startDate, endDate]
  );
  
  const income = Number(totalsRes.rows[0].income);
  const expense = Number(totalsRes.rows[0].expense);

  // Get Category distribution for the period
  const categoryRes = await query(
    `SELECT category, COALESCE(SUM(amount), 0) as total 
     FROM transactions 
     WHERE user_id = $1 AND type = 'expense' AND date >= $2 AND date <= $3 
     GROUP BY category 
     ORDER BY total DESC`,
    [userId, startDate, endDate]
  );

  const totalExpense = categoryRes.rows.reduce((sum, r) => sum + Number(r.total), 0);
  const categoryDistribution = categoryRes.rows.map((row) => {
    const val = Number(row.total);
    const percent = totalExpense > 0 ? Math.round((val / totalExpense) * 100) : 0;
    return {
      name: row.category,
      value: percent,
      color: CATEGORY_COLORS[row.category] || "#6B7C70",
    };
  });

  // Get 6 months trend data (reusable)
  const trendData = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const mStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = `Th${d.getMonth() + 1}`;

    const incRes = await query(
      "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE user_id = $1 AND type = 'income' AND date LIKE $2 || '%'",
      [userId, mStr]
    );
    const expRes = await query(
      "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE user_id = $1 AND type = 'expense' AND date LIKE $2 || '%'",
      [userId, mStr]
    );

    trendData.push({
      month: label,
      income: Number(incRes.rows[0].total),
      expense: Number(expRes.rows[0].total),
    });
  }

  return {
    income,
    expense,
    categoryDistribution,
    trendData,
  };
}

// --- ADMIN ACTIONS ---

async function requireAdmin() {
  const userId = await requireUserId();
  const res = await query("SELECT role FROM users WHERE id = $1", [userId]);
  if (res.rows.length === 0 || res.rows[0].role !== "admin") {
    throw new Error("Unauthorized: Admin role required");
  }
  return userId;
}

export interface AdminStats {
  totalUsers: number;
  proUsers: number;
  regularUsers: number;
  adminUsers: number;
  totalTransactions: number;
  totalIncome: number;
  totalExpense: number;
  averageTransactionsPerUser: number;
  registrationTrend: Array<{ month: string; count: number }>;
  proRevenueTrend: Array<{ month: string; revenue: number; usersCount: number }>;
  tierDistribution: Array<{ name: string; value: number; color: string }>;
}

export interface AdminUserListItem {
  id: string;
  name: string;
  email: string;
  avatar: string;
  tier: "regular" | "pro";
  role: "user" | "admin";
  created_at: string;
  transactionCount: number;
  totalIncome: number;
  totalExpense: number;
  budgetCount: number;
  debtCount: number;
}

export async function getAdminStats(): Promise<AdminStats> {
  await requireAdmin();

  // 1. Core user stats
  const totalUsersRes = await query("SELECT COUNT(*) FROM users");
  const proUsersRes = await query("SELECT COUNT(*) FROM users WHERE tier = 'pro'");
  const regularUsersRes = await query("SELECT COUNT(*) FROM users WHERE tier = 'regular'");
  const adminUsersRes = await query("SELECT COUNT(*) FROM users WHERE role = 'admin'");

  const totalUsers = parseInt(totalUsersRes.rows[0].count, 10);
  const proUsers = parseInt(proUsersRes.rows[0].count, 10);
  const regularUsers = parseInt(regularUsersRes.rows[0].count, 10);
  const adminUsers = parseInt(adminUsersRes.rows[0].count, 10);

  // 2. Core transaction stats
  const totalTxsRes = await query("SELECT COUNT(*) FROM transactions");
  const totalIncomeRes = await query("SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'income'");
  const totalExpenseRes = await query("SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'expense'");

  const totalTransactions = parseInt(totalTxsRes.rows[0].count, 10);
  const totalIncome = Number(totalIncomeRes.rows[0].total);
  const totalExpense = Number(totalExpenseRes.rows[0].total);
  const averageTransactionsPerUser = totalUsers > 0 ? Number((totalTransactions / totalUsers).toFixed(1)) : 0;

  // 3. User Registration Trend (last 6 months)
  const now = new Date();
  const registrationTrend = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const mStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = `Th${d.getMonth() + 1}`;

    const regCountRes = await query(
      "SELECT COUNT(*) FROM users WHERE TO_CHAR(created_at, 'YYYY-MM') = $1",
      [mStr]
    );
    registrationTrend.push({
      month: label,
      count: parseInt(regCountRes.rows[0].count, 10),
    });
  }

  // 4. PRO Revenue Trend (last 6 months)
  const proRevenueTrend = [];
  const PRO_PRICE_VND = 49000;

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const mStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = `Th${d.getMonth() + 1}`;

    const proCountRes = await query(
      "SELECT COUNT(*) FROM users WHERE tier = 'pro' AND TO_CHAR(created_at, 'YYYY-MM') <= $1",
      [mStr]
    );
    const usersCount = parseInt(proCountRes.rows[0].count, 10);
    const revenue = usersCount * PRO_PRICE_VND;

    proRevenueTrend.push({
      month: label,
      revenue,
      usersCount,
    });
  }

  const tierDistribution = [
    { name: "Tài khoản thường", value: regularUsers, color: "#6B7C70" },
    { name: "Tài khoản PRO", value: proUsers, color: "#D97706" },
  ];

  return {
    totalUsers,
    proUsers,
    regularUsers,
    adminUsers,
    totalTransactions,
    totalIncome,
    totalExpense,
    averageTransactionsPerUser,
    registrationTrend,
    proRevenueTrend,
    tierDistribution,
  };
}

export async function getAdminUsers(): Promise<AdminUserListItem[]> {
  await requireAdmin();

  const res = await query(`
    SELECT 
      u.id, 
      u.name, 
      u.email, 
      u.avatar, 
      u.tier, 
      u.role, 
      u.created_at,
      (SELECT COUNT(*) FROM transactions t WHERE t.user_id = u.id) as transaction_count,
      (SELECT COALESCE(SUM(amount), 0) FROM transactions t WHERE t.user_id = u.id AND t.type = 'income') as total_income,
      (SELECT COALESCE(SUM(amount), 0) FROM transactions t WHERE t.user_id = u.id AND t.type = 'expense') as total_expense,
      (SELECT COUNT(*) FROM budgets b WHERE b.user_id = u.id) as budget_count,
      (SELECT COUNT(*) FROM debts d WHERE d.user_id = u.id) as debt_count
    FROM users u
    ORDER BY u.created_at DESC, u.id DESC
  `);

  return res.rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    avatar: row.avatar,
    tier: row.tier as "regular" | "pro",
    role: row.role as "user" | "admin",
    created_at: row.created_at ? new Date(row.created_at).toISOString().split("T")[0] : "-",
    transactionCount: parseInt(row.transaction_count, 10),
    totalIncome: Number(row.total_income),
    totalExpense: Number(row.total_expense),
    budgetCount: parseInt(row.budget_count, 10),
    debtCount: parseInt(row.debt_count, 10),
  }));
}

export async function adminUpdateUserTier(targetUserId: string, tier: "regular" | "pro"): Promise<void> {
  await requireAdmin();
  const userId = parseActionInput(idValue, targetUserId);
  const nextTier = parseActionInput(z.enum(TIERS), tier);
  const res = await query("UPDATE users SET tier = $1 WHERE id = $2 RETURNING id", [nextTier, userId]);
  if (res.rows.length === 0) {
    throw new Error("User not found");
  }
  revalidatePath("/");
}

export async function adminUpdateUserRole(targetUserId: string, role: "user" | "admin"): Promise<void> {
  const currentUserId = await requireUserId();
  const userId = parseActionInput(idValue, targetUserId);
  const nextRole = parseActionInput(z.enum(ROLES), role);
  if (currentUserId === userId) {
    throw new Error("Bạn không thể tự thay đổi vai trò của chính mình.");
  }
  await requireAdmin();
  const res = await query("UPDATE users SET role = $1 WHERE id = $2 RETURNING id", [nextRole, userId]);
  if (res.rows.length === 0) {
    throw new Error("User not found");
  }
  revalidatePath("/");
}

export async function adminDeleteUser(targetUserId: string): Promise<void> {
  const currentUserId = await requireUserId();
  const userId = parseActionInput(idValue, targetUserId);
  if (currentUserId === userId) {
    throw new Error("Bạn không thể tự xóa tài khoản của chính mình.");
  }
  await requireAdmin();
  const res = await query("DELETE FROM users WHERE id = $1 RETURNING id", [userId]);
  if (res.rows.length === 0) {
    throw new Error("User not found");
  }
  revalidatePath("/");
}

// --- PARTNER ACTIONS ---

export async function getPartners(): Promise<Partner[]> {
  const userId = await requireUserId();
  const res = await query(
    "SELECT id, name, type, phone, email, address, note, created_at FROM partners WHERE user_id = $1 ORDER BY name ASC",
    [userId]
  );

  return res.rows.map((row) => ({
    id: row.id,
    name: row.name,
    type: row.type as Partner["type"],
    phone: row.phone || undefined,
    email: row.email || undefined,
    address: row.address || undefined,
    note: row.note || undefined,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
  }));
}

export async function createPartner(data: Omit<Partner, "id">): Promise<Partner> {
  const userId = await requireUserId();
  const input = parseActionInput(partnerSchema, data);
  const row = await withTransaction(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`partners:${userId}`]);
    const duplicate = await client.query(
      "SELECT id FROM partners WHERE user_id = $1 AND lower(name) = lower($2)",
      [userId, input.name]
    );
    if (duplicate.rows.length > 0) {
      throw new Error("Đối tác đã tồn tại");
    }

    const id = `partner-${randomUUID()}`;
    const res = await client.query(
      `INSERT INTO partners (id, name, type, phone, email, address, note, user_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
       RETURNING id, name, type, phone, email, address, note, created_at`,
      [
        id,
        input.name,
        input.type,
        input.phone || null,
        input.email || null,
        input.address || null,
        input.note || null,
        userId,
      ]
    );
    return res.rows[0];
  });

  revalidatePath("/");
  return {
    id: row.id,
    name: row.name,
    type: row.type as Partner["type"],
    phone: row.phone || undefined,
    email: row.email || undefined,
    address: row.address || undefined,
    note: row.note || undefined,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
  };
}

export async function updatePartner(id: string, data: Omit<Partner, "id">): Promise<Partner> {
  const userId = await requireUserId();
  const partnerId = parseActionInput(idValue, id);
  const input = parseActionInput(partnerSchema, data);
  const row = await withTransaction(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`partners:${userId}`]);
    const duplicate = await client.query(
      "SELECT id FROM partners WHERE user_id = $1 AND lower(name) = lower($2) AND id <> $3",
      [userId, input.name, partnerId]
    );
    if (duplicate.rows.length > 0) {
      throw new Error("Đối tác đã tồn tại");
    }

    const res = await client.query(
      `UPDATE partners 
       SET name = $1, type = $2, phone = $3, email = $4, address = $5, note = $6 
       WHERE id = $7 AND user_id = $8 
       RETURNING id, name, type, phone, email, address, note, created_at`,
      [
        input.name,
        input.type,
        input.phone || null,
        input.email || null,
        input.address || null,
        input.note || null,
        partnerId,
        userId,
      ]
    );
    if (res.rows.length === 0) {
      throw new Error("Không tìm thấy đối tác");
    }
    return res.rows[0];
  });

  revalidatePath("/");
  return {
    id: row.id,
    name: row.name,
    type: row.type as Partner["type"],
    phone: row.phone || undefined,
    email: row.email || undefined,
    address: row.address || undefined,
    note: row.note || undefined,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
  };
}

export async function deletePartner(id: string): Promise<void> {
  const userId = await requireUserId();
  const partnerId = parseActionInput(idValue, id);
  await query("DELETE FROM partners WHERE id = $1 AND user_id = $2", [partnerId, userId]);
  revalidatePath("/");
}
