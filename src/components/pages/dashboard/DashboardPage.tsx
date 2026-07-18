"use client";

import { useState, useEffect } from "react";
import {
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight,
  Lightbulb,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { TextDropdown } from "@/components/ui/text-dropdown";
import FinancialSummaryCard from "@/components/shared/FinancialSummaryCard";
import TransactionItem from "@/components/shared/TransactionItem";
import ProgressBar from "@/components/shared/ProgressBar";
import SpendingLineChart from "@/components/charts/SpendingLineChart";
import CategoryDonutChart from "@/components/charts/CategoryDonutChart";

import Modal from "@/components/shared/Modal";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { formatCurrency } from "@/lib/utils";
import { createTransaction } from "@/app/actions";
import { Transaction, Budget, FinancialSummary, User } from "@/types";
import { useTab } from "@/components/providers/TabProvider";

const trendPeriodOptions = [
  "6 tháng gần đây",
  "3 tháng gần đây",
  "1 năm gần đây",
];

const transactionTypeOptions = [
  { value: "expense", label: "Chi tiêu" },
  { value: "income", label: "Thu nhập" },
];

const transactionCategoryOptions = [
  "Ăn uống",
  "Nhà ở",
  "Đi lại",
  "Giải trí",
  "Mua sắm",
  "Lương",
  "Thưởng",
  "Khác",
];

interface DashboardPageProps {
  initialData: {
    user: User;
    summary: FinancialSummary;
    trendData: Array<{ month: string; income: number; expense: number }>;
    categoryDistribution: Array<{ name: string; value: number; color: string }>;
    recentTransactions: Transaction[];
    currentMonthBudgets: Budget[];
  };
}

export default function DashboardPage({ initialData }: DashboardPageProps) {
  const { transactions, setTransactions, setActiveTab } = useTab();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [currentTipIndex, setCurrentTipIndex] = useState(0);
  const [selectedTrendPeriod, setSelectedTrendPeriod] = useState(trendPeriodOptions[0]);
  const [quickAddDate, setQuickAddDate] = useState(new Date().toISOString().split("T")[0]);

  useEffect(() => {
    const handleOpen = (event: Event) => {
      if (event instanceof CustomEvent && event.detail?.tab === "dashboard") {
        setIsAddOpen(true);
      }
    };
    window.addEventListener("open-mobile-add", handleOpen);
    return () => window.removeEventListener("open-mobile-add", handleOpen);
  }, []);

  // Get budget summary
  const totalBudget = initialData.currentMonthBudgets.reduce((sum, b) => sum + b.limit, 0);
  const totalSpent = initialData.currentMonthBudgets.reduce((sum, b) => sum + b.spent, 0);
  const budgetPercentage = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;
  const budgetRemaining = totalBudget - totalSpent;

  const topBudget = [...initialData.currentMonthBudgets]
    .filter((b) => b.limit > 0)
    .sort((a, b) => (b.spent / b.limit) - (a.spent / a.limit))[0];

  const financialTips = [
    totalBudget > 0
      ? `Bạn còn ${formatCurrency(budgetRemaining)} trong ngân sách tháng này.`
      : "Hãy thiết lập ngân sách tháng để theo dõi hạn mức chi tiêu từ dữ liệu thực.",
    topBudget
      ? `Danh mục ${topBudget.category} đã dùng ${((topBudget.spent / topBudget.limit) * 100).toFixed(1)}% hạn mức.`
      : null,
    initialData.summary.expense > 0
      ? `Chi tiêu tháng này đang là ${formatCurrency(initialData.summary.expense)}.`
      : "Chưa có giao dịch chi tiêu trong tháng này.",
    initialData.summary.payable > 0
      ? `Còn ${formatCurrency(initialData.summary.payable)} nợ phải trả chưa hoàn tất.`
      : "Không có khoản nợ phải trả đang mở.",
  ].filter((tip): tip is string => Boolean(tip));

  const nextTip = () => {
    setCurrentTipIndex((prev) => (prev + 1) % financialTips.length);
  };

  const now = new Date();
  const currentMonthTitle = `Ngân sách tháng ${now.getMonth() + 1}/${now.getFullYear()}`;

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const amount = Number(formData.get("amount"));
    const type = formData.get("type") as "income" | "expense";
    const category = formData.get("category") as string;
    const date = formData.get("date") as string;
    const note = formData.get("note") as string;

    if (!name || !amount) return;

    setIsAddOpen(false);
    setQuickAddDate(new Date().toISOString().split("T")[0]);

    try {
      const created = await createTransaction({
        name,
        amount,
        type,
        category,
        date,
        note: note || undefined
      });
      // Update global state directly
      setTransactions([created, ...transactions]);
    } catch (err) {
      console.error("Failed to add transaction:", err);
      alert("Lỗi khi thêm giao dịch");
    }
  };

  return (
    <div className="space-y-6 md:space-y-8 animate-fade-in relative pb-10">

      {/* 1. Top Cards Grid (4 columns on Desktop, 2x2 on Mobile) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
        <FinancialSummaryCard
          title="Thu nhập"
          amount={initialData.summary.income}
          icon={TrendingUp}
          changePercent={initialData.summary.incomeChange}
          type="income"
        />
        <FinancialSummaryCard
          title="Chi tiêu"
          amount={initialData.summary.expense}
          icon={TrendingDown}
          changePercent={initialData.summary.expenseChange}
          type="expense"
        />
        <FinancialSummaryCard
          title="Nợ phải thu"
          amount={initialData.summary.receivable}
          icon={ArrowUpRight}
          changePercent={initialData.summary.receivableChange}
          type="receivable"
        />
        <FinancialSummaryCard
          title="Nợ phải trả"
          amount={initialData.summary.payable}
          icon={ArrowDownRight}
          changePercent={initialData.summary.payableChange}
          type="payable"
        />
      </section>

      {/* 2. Charts Section (Grid: 2/3 + 1/3 on large screens) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Trend Area Chart */}
        <div className="lg:col-span-8 p-5 md:p-6 rounded-2xl border border-border-custom bg-white shadow-[0_2px_8px_rgba(0,0,0,0.01)] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-sm md:text-base text-main-text">Xu hướng thu chi</h3>
              <p className="text-[11px] text-secondary-text">Thống kê 6 tháng gần nhất</p>
            </div>
            <TextDropdown
              options={trendPeriodOptions}
              value={selectedTrendPeriod}
              onChange={setSelectedTrendPeriod}
              wrapperClassName="shrink-0"
              className="h-8 min-w-[112px] justify-center gap-1.5 rounded-lg bg-[#F4FBF6] px-2.5 text-[11px] font-semibold text-secondary-text hover:bg-primary-light/45 sm:min-w-[132px] sm:text-xs"
              menuClassName="w-40"
              optionClassName="text-[11px] sm:text-xs"
            />
          </div>
          <SpendingLineChart data={initialData.trendData} />
        </div>

        {/* Donut Chart */}
        <div className="lg:col-span-4 p-5 md:p-6 rounded-2xl border border-border-custom bg-white shadow-[0_2px_8px_rgba(0,0,0,0.01)] flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-sm md:text-base text-main-text">Chi tiêu theo danh mục</h3>
            <p className="text-[11px] text-secondary-text">Tỷ lệ phân bổ chi phí tháng này</p>
          </div>
          <div className="flex-1 flex items-center justify-center min-h-[220px]">
            <CategoryDonutChart data={initialData.categoryDistribution} totalExpense={initialData.summary.expense} />
          </div>
        </div>
      </section>

      {/* 3. Details grid: Recent Transactions (8 cols) & Monthly Budget (4 cols) on XL, stacked on smaller */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Recent Transactions list */}
        <div className="xl:col-span-7 p-5 md:p-6 rounded-2xl border border-border-custom bg-white shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-bold text-sm md:text-base text-main-text">Giao dịch gần đây</h3>
              <p className="text-[11px] text-secondary-text">Các hoạt động chi tiêu mới nhất</p>
            </div>
            <Link href="/giao-dich" onClick={(e) => { e.preventDefault(); setActiveTab("transactions"); }}>
              <Button variant="ghost" size="sm" className="text-xs text-primary font-bold hover:bg-primary-light flex items-center gap-1">
                Xem tất cả
                <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>

          <div className="space-y-1">
            {initialData.recentTransactions.map((tx) => (
              <TransactionItem key={tx.id} transaction={tx} />
            ))}
          </div>
        </div>

        {/* Monthly Budget Summary */}
        <div className="xl:col-span-5 space-y-6">
          <div className="p-5 md:p-6 rounded-2xl border border-border-custom bg-white shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-bold text-sm md:text-base text-main-text">{currentMonthTitle}</h3>
                <p className="text-[11px] text-secondary-text">Tổng hạn mức chi tiêu</p>
              </div>
              <Link href="/ngan-sach" onClick={(e) => { e.preventDefault(); setActiveTab("budget"); }}>
                <Button variant="ghost" size="sm" className="text-xs text-primary font-bold hover:bg-primary-light">
                  Chi tiết
                </Button>
              </Link>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-end">
                <div>
                  <span className="block text-[11px] text-secondary-text font-medium mb-0.5">Đã chi tiêu</span>
                  <span className="text-lg font-bold text-main-text">{formatCurrency(totalSpent)}</span>
                </div>
                <div className="text-right">
                  <span className="block text-[11px] text-secondary-text font-medium mb-0.5">Ngân sách còn lại</span>
                  <span className="text-sm font-semibold text-primary">{formatCurrency(budgetRemaining)}</span>
                </div>
              </div>

              <ProgressBar value={budgetPercentage} className="h-2" />

              <div className="flex items-center justify-between text-[11px] text-secondary-text font-medium pt-1">
                <span>Tiến độ ngân sách: {budgetPercentage.toFixed(1)}%</span>
                <span>Hạn mức: {formatCurrency(totalBudget)}</span>
              </div>
            </div>
          </div>

          {/* savings tip box */}
          <div
            onClick={nextTip}
            className="p-5 rounded-2xl bg-gradient-to-br from-[#E8F5E9] to-[#BFE3C7] border border-[#CDEAD5] cursor-pointer hover:shadow-md transition-all duration-200 select-none group relative overflow-hidden"
          >
            <div className="absolute -right-6 -bottom-6 w-20 h-20 rounded-full bg-[#FFFFFF]/10 blur-lg pointer-events-none" />
            <div className="flex gap-4">
              <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-white text-primary shrink-0 transition-transform group-hover:scale-105">
                <Lightbulb className="w-5.5 h-5.5 stroke-[2]" />
              </div>
              <div>
                <h4 className="font-bold text-xs text-[#26332B] uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  Mẹo nhỏ hữu ích
                  <span className="text-[10px] lowercase text-[#26332B]/60 font-medium">(chạm để đổi)</span>
                </h4>
                <p className="text-[12px] leading-relaxed text-[#26332B]/90 font-medium">
                  {financialTips[currentTipIndex]}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Add New Transaction Modal */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Thêm giao dịch mới">
        <form onSubmit={handleFormSubmit} className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-secondary-text">Tên giao dịch</label>
            <Input type="text" name="name" placeholder="Ví dụ: Ăn tối, Lương tháng 5..." required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Số tiền (đ)</label>
              <MoneyInput name="amount" placeholder="Nhập số tiền..." required />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Loại giao dịch</label>
              <TextDropdown
                name="type"
                options={transactionTypeOptions}
                defaultValue="expense"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Danh mục</label>
              <TextDropdown
                name="category"
                options={transactionCategoryOptions}
                defaultValue={transactionCategoryOptions[0]}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Ngày thực hiện</label>
              <DatePicker name="date" value={quickAddDate} onChange={setQuickAddDate} required />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-secondary-text">Ghi chú (tuỳ chọn)</label>
            <Input type="text" name="note" placeholder="Mô tả thêm..." />
          </div>
          <div className="flex gap-3 pt-3">
            <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)} className="flex-1 rounded-xl font-semibold h-11 text-xs">
              Hủy
            </Button>
            <Button type="submit" className="flex-1 rounded-xl font-semibold h-11 text-xs">
              Lưu giao dịch
            </Button>
          </div>
        </form>
      </Modal>

    </div>
  );
}
