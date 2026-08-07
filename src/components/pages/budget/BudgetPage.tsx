"use client";

import { useState, useEffect } from "react";
import { Plus, AlertTriangle, CheckCircle, Flame, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MoneyInput } from "@/components/ui/money-input";
import { TextDropdown } from "@/components/ui/text-dropdown";
import ProgressBar from "@/components/shared/ProgressBar";
import Modal from "@/components/shared/Modal";
import { createOrUpdateBudget } from "@/app/actions";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { useTab } from "@/components/providers/TabProvider";
import PremiumUpgradeModal from "@/components/shared/PremiumUpgradeModal";

const budgetCategoryOptions = [
  "Ăn uống",
  "Nhà ở",
  "Đi lại",
  "Giải trí",
  "Mua sắm",
  "Khác",
];

export default function BudgetPage() {
  const { budgets, setBudgets, user } = useTab();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isPremiumOpen, setIsPremiumOpen] = useState(false);

  const now = new Date();
  const formatMonthStr = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const months = [
    formatMonthStr(now),
    formatMonthStr(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
    formatMonthStr(new Date(now.getFullYear(), now.getMonth() - 2, 1))
  ];

  const [selectedMonth, setSelectedMonth] = useState(months[0]);

  useEffect(() => {
    const handleOpen = (event: Event) => {
      if (event instanceof CustomEvent && event.detail?.tab === "budget") {
        setIsAddOpen(true);
      }
    };
    window.addEventListener("open-mobile-add", handleOpen);
    return () => window.removeEventListener("open-mobile-add", handleOpen);
  }, []);
  
  // Form state
  const [newBudget, setNewBudget] = useState({
    category: "Ăn uống",
    limit: "",
  });

  // Filter budgets by selected month
  const activeBudgets = budgets.filter((b) => b.month === selectedMonth);

  const handleAddBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBudget.limit) return;

    const limitVal = Number(newBudget.limit);
    const catVal = newBudget.category;
    const monthVal = selectedMonth;

    const existingIndex = budgets.findIndex(
      (b) => b.category === catVal && b.month === monthVal
    );

    if (user.tier === "regular" && existingIndex === -1 && activeBudgets.length >= 3) {
      setIsAddOpen(false);
      setIsPremiumOpen(true);
      return;
    }

    setIsAddOpen(false);
    setNewBudget({ category: "Ăn uống", limit: "" });

    try {
      const updatedBudget = await createOrUpdateBudget(catVal, limitVal, monthVal);
      
      const existingIndex = budgets.findIndex(
        (b) => b.category === catVal && b.month === monthVal
      );

      if (existingIndex > -1) {
        setBudgets((prev) => prev.map((budget) => (
          budget.category === catVal && budget.month === monthVal ? updatedBudget : budget
        )));
      } else {
        setBudgets((prev) => [...prev, updatedBudget]);
      }
    } catch (err) {
      console.error("Failed to set budget:", err);
      alert("Lỗi khi cấu hình hạn mức ngân sách");
    }
  };

  // Compute metrics
  const totalLimit = activeBudgets.reduce((sum, b) => sum + b.limit, 0);
  const totalSpent = activeBudgets.reduce((sum, b) => sum + b.spent, 0);
  const remainingTotal = totalLimit - totalSpent;
  const overallPercentage = totalLimit > 0 ? (totalSpent / totalLimit) * 100 : 0;

  return (
    <div className="space-y-6 md:space-y-8 animate-fade-in relative pb-10">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-main-text">Hạn mức ngân sách</h2>
          <p className="text-xs text-secondary-text">Kiểm soát chi tiêu trong tầm tay</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Month selector dropdown */}
          <TextDropdown
            value={selectedMonth}
            onChange={setSelectedMonth}
            options={months.map((m) => {
              const [year, month] = m.split("-").map(Number);
              return {
                value: m,
                label: `Tháng ${month}, ${year}`,
              };
            })}
            icon={<Calendar className="w-4 h-4 text-primary shrink-0" />}
            wrapperClassName="shrink-0"
            className="h-10 rounded-xl bg-white px-3 text-xs font-bold text-[#26332B] shadow-[0_2px_4px_rgba(0,0,0,0.01)]"
            menuClassName="w-40"
          />

          <Button
            onClick={() => setIsAddOpen(true)}
            className="hidden md:flex items-center gap-1.5 h-10 px-4 rounded-xl font-bold text-xs"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            Cấu hình ngân sách
          </Button>
        </div>
      </div>

      {/* Monthly summary progress box */}
      <div className="p-5 md:p-6 rounded-2xl border border-border-custom bg-white shadow-[0_2px_8px_rgba(0,0,0,0.01)] space-y-6">
        <div>
          <h3 className="font-bold text-sm md:text-base text-main-text">Tình hình chung</h3>
          <p className="text-[11px] text-secondary-text">Tổng quan tất cả danh mục của tháng</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-4 rounded-xl bg-background border border-border-custom flex flex-col justify-center">
            <span className="text-[11px] text-secondary-text font-medium mb-1">Tổng hạn mức</span>
            <span className="text-xl font-bold text-main-text">{formatCurrency(totalLimit)}</span>
          </div>

          <div className="p-4 rounded-xl bg-[#FFF4E6] border border-[#FDE6D2] flex flex-col justify-center">
            <span className="text-[11px] text-secondary-text font-medium mb-1">Tổng đã chi</span>
            <span className="text-xl font-bold text-[#D97706]">{formatCurrency(totalSpent)}</span>
          </div>

          <div className={cn(
            "p-4 rounded-xl border flex flex-col justify-center",
            remainingTotal >= 0 
              ? "bg-[#E8F8F0] border-[#A3E4D7] text-[#1E824C]" 
              : "bg-red-50 border-red-200 text-danger-custom"
          )}>
            <span className="text-[11px] text-secondary-text font-medium mb-1">Hạn mức còn lại</span>
            <span className="text-xl font-bold">{formatCurrency(remainingTotal)}</span>
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-border-custom">
          <div className="flex justify-between text-xs font-semibold text-secondary-text">
            <span>Tiến độ tổng: {overallPercentage.toFixed(1)}%</span>
            <span>
              {overallPercentage > 100 
                ? "Đã vượt hạn mức cho phép!" 
                : overallPercentage > 85 
                ? "Cảnh báo: Sắp đạt hạn mức!" 
                : "Chi tiêu ở mức an toàn"}
            </span>
          </div>
          <ProgressBar value={overallPercentage} className="h-3" />
        </div>
      </div>

      {/* Budget list */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {activeBudgets.map((b) => {
          const percentage = b.limit > 0 ? (b.spent / b.limit) * 100 : 0;
          const diff = b.limit - b.spent;
          
          let statusLabel = "Bình thường";
          let statusIcon = CheckCircle;
          let statusColorClass = "text-success-custom bg-[#E8F8F0] border-[#A3E4D7]";
          
          if (percentage > 100) {
            statusLabel = "Đã vượt!";
            statusIcon = Flame;
            statusColorClass = "text-danger-custom bg-red-50 border-red-200";
          } else if (percentage >= 85) {
            statusLabel = "Cận hạn mức";
            statusIcon = AlertTriangle;
            statusColorClass = "text-[#D97706] bg-[#FFF4E6] border-[#FDE6D2]";
          }

          const StatusIcon = statusIcon;

          return (
            <div 
              key={b.id}
              className="p-5 rounded-2xl border border-border-custom bg-white shadow-[0_2px_8px_rgba(0,0,0,0.01)] space-y-4 hover:border-primary/20 transition-all duration-200"
            >
              {/* Card Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-[15px] text-main-text leading-tight">{b.category}</h4>
                  <span className="text-[10px] text-secondary-text uppercase tracking-wider">{selectedMonth}</span>
                </div>
                <span className={cn("flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold border", statusColorClass)}>
                  <StatusIcon className="w-3 h-3" />
                  {statusLabel}
                </span>
              </div>

              {/* Progress details */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-end text-xs font-semibold text-main-text">
                  <span className="text-[11px] text-secondary-text font-normal">Đã chi:</span>
                  <span>{formatCurrency(b.spent)}</span>
                </div>
                
                <ProgressBar value={percentage} />

                <div className="flex justify-between text-[11px] text-secondary-text font-medium">
                  <span>Hạn mức: {formatCurrency(b.limit)}</span>
                  <span className={cn("font-bold", diff >= 0 ? "text-primary" : "text-danger-custom")}>
                    {diff >= 0 ? "Còn lại " : "Vượt "}{formatCurrency(Math.abs(diff))}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {/* Config Budget Modal */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Cấu hình hạn mức ngân sách">
        <form onSubmit={handleAddBudget} className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-secondary-text">Danh mục chi tiêu</label>
            <TextDropdown
              value={newBudget.category}
              onChange={(category) => setNewBudget({ ...newBudget, category })}
              options={budgetCategoryOptions}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-secondary-text">Hạn mức chi tiêu tháng này (đ)</label>
            <MoneyInput 
              placeholder="Ví dụ: 5.000.000..." 
              value={newBudget.limit}
              onChange={(e) => setNewBudget({ ...newBudget, limit: e.target.value })}
              required 
            />
          </div>
          <p className="text-[10px] text-secondary-text/80 leading-normal">
            * Nếu danh mục đã có hạn mức trong tháng này, số tiền mới sẽ tự động cập nhật đè lên hạn mức cũ.
          </p>
          <div className="flex gap-3 pt-3">
            <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)} className="flex-1 rounded-xl font-semibold h-11 text-xs">
              Hủy
            </Button>
            <Button type="submit" className="flex-1 rounded-xl font-semibold h-11 text-xs">
              Áp dụng
            </Button>
          </div>
        </form>
      </Modal>

      <PremiumUpgradeModal
        isOpen={isPremiumOpen}
        onClose={() => setIsPremiumOpen(false)}
      />
    </div>
  );
}
