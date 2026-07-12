"use server";

import { revalidatePath } from "next/cache";
import { query } from "@/lib/db";
import { Transaction, Budget, Debt, FinancialSummary, User } from "@/types";

export interface ReportPeriodData {
  income: number;
  expense: number;
  categoryDistribution: Array<{ name: string; value: number; color: string }>;
  trendData: Array<{ month: string; income: number; expense: number }>;
}

const DEFAULT_USER_ID = "user-1";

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

// --- USER ACTIONS ---

export async function getUser(): Promise<User> {
  const res = await query("SELECT name, email, avatar FROM users WHERE id = $1", [DEFAULT_USER_ID]);
  if (res.rows.length === 0) {
    throw new Error("Default user not found");
  }
  return res.rows[0];
}

export async function updateUser(name: string, email: string): Promise<User> {
  const res = await query(
    "UPDATE users SET name = $1, email = $2 WHERE id = $3 RETURNING name, email, avatar",
    [name, email, DEFAULT_USER_ID]
  );
  revalidatePath("/");
  return res.rows[0];
}

// --- TRANSACTION ACTIONS ---

export async function getTransactions(): Promise<Transaction[]> {
  const res = await query(
    "SELECT id, name, amount, category, date, type, note FROM transactions WHERE user_id = $1 ORDER BY date DESC, id DESC",
    [DEFAULT_USER_ID]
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
  const id = `tx-${Date.now()}`;
  await query(
    `INSERT INTO transactions (id, name, amount, category, date, type, note, user_id) 
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [id, tx.name, tx.amount, tx.category, tx.date, tx.type, tx.note || null, DEFAULT_USER_ID]
  );
  revalidatePath("/");
  return {
    id,
    ...tx,
  };
}

export async function deleteTransaction(id: string): Promise<void> {
  await query("DELETE FROM transactions WHERE id = $1 AND user_id = $2", [id, DEFAULT_USER_ID]);
  revalidatePath("/");
}

// --- BUDGET ACTIONS ---

export async function getBudgets(): Promise<Budget[]> {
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
    [DEFAULT_USER_ID]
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
  // Check if exists
  const check = await query(
    "SELECT id FROM budgets WHERE category = $1 AND month = $2 AND user_id = $3",
    [category, month, DEFAULT_USER_ID]
  );

  let id = `bg-${Date.now()}`;
  if (check.rows.length > 0) {
    id = check.rows[0].id;
    await query(
      "UPDATE budgets SET limit_amount = $1 WHERE id = $2 AND user_id = $3",
      [limit, id, DEFAULT_USER_ID]
    );
  } else {
    await query(
      "INSERT INTO budgets (id, category, limit_amount, month, user_id) VALUES ($1, $2, $3, $4, $5)",
      [id, category, limit, month, DEFAULT_USER_ID]
    );
  }

  // Get dynamic spent
  const spentRes = await query(
    `SELECT COALESCE(SUM(amount), 0) as spent 
     FROM transactions 
     WHERE category = $1 AND type = 'expense' AND date LIKE $2 || '%' AND user_id = $3`,
    [category, month, DEFAULT_USER_ID]
  );
  const spent = Number(spentRes.rows[0].spent);

  revalidatePath("/");
  return {
    id,
    category,
    limit,
    spent,
    month,
  };
}

// --- DEBT ACTIONS ---

export async function getDebts(): Promise<Debt[]> {
  const res = await query(
    `SELECT id, name, entity, type, debt_group as "debtGroup", contract_type as "contractType", total_amount as "totalAmount", paid_amount as "paidAmount", due_date as "dueDate", status 
     FROM debts 
     WHERE user_id = $1 
     ORDER BY due_date ASC`,
    [DEFAULT_USER_ID]
  );
  return res.rows.map((row) => ({
    id: row.id,
    name: row.name,
    entity: row.entity,
    type: row.type as "receivable" | "payable",
    debtGroup: (row.debtGroup || "partner") as "partner" | "contract",
    contractType: row.contractType as "unsecured" | "credit" | undefined,
    totalAmount: Number(row.totalAmount),
    paidAmount: Number(row.paidAmount),
    dueDate: row.dueDate,
    status: row.status as "normal" | "near-due" | "overdue" | "completed",
  }));
}

export async function createDebt(debt: Omit<Debt, "id" | "status">): Promise<Debt> {
  const id = `dt-${Date.now()}`;
  const status = "normal"; // default
  await query(
    `INSERT INTO debts (id, name, entity, type, debt_group, contract_type, total_amount, paid_amount, due_date, status, user_id) 
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [
      id,
      debt.name,
      debt.entity,
      debt.type,
      debt.debtGroup || "partner",
      debt.contractType || null,
      debt.totalAmount,
      debt.paidAmount,
      debt.dueDate,
      status,
      DEFAULT_USER_ID,
    ]
  );
  revalidatePath("/");
  return {
    id,
    status,
    ...debt,
  };
}

export async function updateDebt(id: string, debt: Omit<Debt, "id">): Promise<Debt> {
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
      debt.name,
      debt.entity,
      debt.type,
      debt.debtGroup || "partner",
      debt.contractType || null,
      debt.totalAmount,
      debt.paidAmount,
      debt.dueDate,
      debt.status,
      id,
      DEFAULT_USER_ID,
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
    contractType: row.contractType as "unsecured" | "credit" | undefined,
    totalAmount: Number(row.totalAmount),
    paidAmount: Number(row.paidAmount),
    dueDate: row.dueDate,
    status: row.status as "normal" | "near-due" | "overdue" | "completed",
  };
}

export async function deleteDebt(id: string): Promise<void> {
  await query("DELETE FROM debts WHERE id = $1 AND user_id = $2", [id, DEFAULT_USER_ID]);
  revalidatePath("/");
}

// --- DASHBOARD ACTIONS ---

export async function getDashboardData() {
  const user = await getUser();

  const now = new Date();
  const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonthStr = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, "0")}`;

  // 1. Financial Summary
  // Current month income
  const currIncomeRes = await query(
    "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE user_id = $1 AND type = 'income' AND date LIKE $2 || '%'",
    [DEFAULT_USER_ID, currentMonthStr]
  );
  const currIncome = Number(currIncomeRes.rows[0].total);

  // Current month expense
  const currExpenseRes = await query(
    "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE user_id = $1 AND type = 'expense' AND date LIKE $2 || '%'",
    [DEFAULT_USER_ID, currentMonthStr]
  );
  const currExpense = Number(currExpenseRes.rows[0].total);

  // Previous month income
  const prevIncomeRes = await query(
    "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE user_id = $1 AND type = 'income' AND date LIKE $2 || '%'",
    [DEFAULT_USER_ID, prevMonthStr]
  );
  const prevIncome = Number(prevIncomeRes.rows[0].total);

  // Previous month expense
  const prevExpenseRes = await query(
    "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE user_id = $1 AND type = 'expense' AND date LIKE $2 || '%'",
    [DEFAULT_USER_ID, prevMonthStr]
  );
  const prevExpense = Number(prevExpenseRes.rows[0].total);

  // Debt totals
  const receivableRes = await query(
    "SELECT COALESCE(SUM(total_amount - paid_amount), 0) as total FROM debts WHERE user_id = $1 AND type = 'receivable' AND status != 'completed'",
    [DEFAULT_USER_ID]
  );
  const receivable = Number(receivableRes.rows[0].total);

  const payableRes = await query(
    "SELECT COALESCE(SUM(total_amount - paid_amount), 0) as total FROM debts WHERE user_id = $1 AND type = 'payable' AND status != 'completed'",
    [DEFAULT_USER_ID]
  );
  const payable = Number(payableRes.rows[0].total);

  // Previous month remaining debt totals
  const prevReceivableRes = await query(
    "SELECT COALESCE(SUM(total_amount - paid_amount), 0) as total FROM debts WHERE user_id = $1 AND type = 'receivable' AND due_date LIKE $2 || '%'",
    [DEFAULT_USER_ID, prevMonthStr]
  );
  const prevReceivable = Number(prevReceivableRes.rows[0].total);

  const prevPayableRes = await query(
    "SELECT COALESCE(SUM(total_amount - paid_amount), 0) as total FROM debts WHERE user_id = $1 AND type = 'payable' AND due_date LIKE $2 || '%'",
    [DEFAULT_USER_ID, prevMonthStr]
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
      [DEFAULT_USER_ID, mStr]
    );
    const expRes = await query(
      "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE user_id = $1 AND type = 'expense' AND date LIKE $2 || '%'",
      [DEFAULT_USER_ID, mStr]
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
    [DEFAULT_USER_ID, currentMonthStr]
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
    [DEFAULT_USER_ID]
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
    [DEFAULT_USER_ID, startDate, endDate]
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
    [DEFAULT_USER_ID, startDate, endDate]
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
      [DEFAULT_USER_ID, mStr]
    );
    const expRes = await query(
      "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE user_id = $1 AND type = 'expense' AND date LIKE $2 || '%'",
      [DEFAULT_USER_ID, mStr]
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
