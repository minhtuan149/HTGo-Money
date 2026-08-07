export interface Transaction {
  id: string;
  name: string;
  amount: number;
  category: string;
  date: string;
  type: 'income' | 'expense';
  note?: string;
}

export interface Budget {
  id: string;
  category: string;
  limit: number;
  spent: number;
  month: string; // YYYY-MM
}

export interface Debt {
  id: string;
  name: string;
  entity: string;
  type: 'receivable' | 'payable'; // receivable: nợ phải thu, payable: nợ phải trả
  debtGroup?: 'partner' | 'contract';
  contractType?: 'unsecured' | 'credit';
  totalAmount: number;
  paidAmount: number;
  dueDate: string;
  status: 'normal' | 'near-due' | 'overdue' | 'completed';
}

export interface FinancialSummary {
  income: number;
  expense: number;
  receivable: number;
  payable: number;
  incomeChange: number; // percentage
  expenseChange: number; // percentage
  receivableChange: number; // percentage
  payableChange: number; // percentage
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  bgClass: string;
  textClass: string;
}

export interface User {
  id?: string;
  name: string;
  email: string;
  avatar: string;
  tier: 'regular' | 'pro';
  role: 'user' | 'admin';
  created_at?: string;
}

export interface Partner {
  id: string;
  name: string;
  type: 'Ngân hàng' | 'Cá nhân' | 'Doanh nghiệp' | 'Khác';
  phone?: string;
  email?: string;
  address?: string;
  note?: string;
  createdAt?: string;
}

