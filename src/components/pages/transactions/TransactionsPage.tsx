"use client";

import { useState, useEffect } from "react";
import { Plus, Search, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { DatePicker } from "@/components/ui/date-picker";
import { TextDropdown } from "@/components/ui/text-dropdown";
import FilterChips from "@/components/shared/FilterChips";
import TransactionList from "@/components/shared/TransactionList";
import Modal from "@/components/shared/Modal";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import PremiumUpgradeModal from "@/components/shared/PremiumUpgradeModal";

import { createTransaction, deleteTransaction } from "@/app/actions";
import { Transaction } from "@/types";
import { useTab } from "@/components/providers/TabProvider";

const transactionTypeOptions = [
  { value: "expense", label: "Chi tiêu" },
  { value: "income", label: "Thu nhập" },
];

export default function TransactionsPage() {
  const { transactions, setTransactions, user } = useTab();
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  
  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isPremiumOpen, setIsPremiumOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);

  const now = new Date();
  const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const currentMonthCount = transactions.filter((tx) => tx.date.startsWith(currentMonthStr)).length;

  useEffect(() => {
    const handleOpen = (event: Event) => {
      if (event instanceof CustomEvent && event.detail?.tab === "transactions") {
        if (user.tier === "regular" && currentMonthCount >= 30) {
          setIsPremiumOpen(true);
        } else {
          setIsAddOpen(true);
        }
      }
    };
    window.addEventListener("open-mobile-add", handleOpen);
    return () => window.removeEventListener("open-mobile-add", handleOpen);
  }, [user.tier, currentMonthCount]);
  
  // New transaction form state
  const [newTx, setNewTx] = useState({
    name: "",
    amount: "",
    type: "expense" as "income" | "expense",
    category: "Ăn uống",
    date: new Date().toISOString().split("T")[0],
    note: "",
  });

  const filterOptions = [
    { value: "all", label: "Tất cả giao dịch" },
    { value: "income", label: "Khoản thu nhập" },
    { value: "expense", label: "Khoản chi tiêu" },
  ];

  const categories = ["all", "Ăn uống", "Nhà ở", "Đi lại", "Giải trí", "Mua sắm", "Lương", "Thưởng", "Khác"];

  // Filtered transactions
  const filteredTransactions = transactions.filter((tx) => {
    const matchesSearch = tx.name.toLowerCase().includes(search.toLowerCase()) || 
                          tx.category.toLowerCase().includes(search.toLowerCase());
    
    const matchesType = filterType === "all" || tx.type === filterType;
    const matchesCategory = selectedCategory === "all" || tx.category === selectedCategory;

    return matchesSearch && matchesType && matchesCategory;
  });

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTx.name || !newTx.amount) return;

    if (user.tier === "regular" && currentMonthCount >= 30) {
      setIsAddOpen(false);
      setIsPremiumOpen(true);
      return;
    }

    const txData = {
      name: newTx.name,
      amount: Number(newTx.amount),
      type: newTx.type,
      category: newTx.category,
      date: newTx.date,
      note: newTx.note || undefined,
    };

    setIsAddOpen(false);
    
    // Reset form
    setNewTx({
      name: "",
      amount: "",
      type: "expense",
      category: "Ăn uống",
      date: new Date().toISOString().split("T")[0],
      note: "",
    });

    try {
      const created = await createTransaction(txData);
      setTransactions((prev) => [created, ...prev]);
    } catch (err) {
      console.error("Failed to create transaction:", err);
      alert("Lỗi khi thêm giao dịch vào cơ sở dữ liệu");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    const targetId = target.id;
    
    setTransactions((prev) => prev.filter((tx) => tx.id !== targetId));
    setDeleteTarget(null);

    try {
      await deleteTransaction(targetId);
    } catch (err) {
      console.error("Failed to delete transaction:", err);
      setTransactions((prev) => [target, ...prev].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)));
      alert("Lỗi khi xóa giao dịch trong cơ sở dữ liệu");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in relative pb-10">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-main-text">Danh sách giao dịch</h2>
          <p className="text-xs text-secondary-text">Quản lý và tra cứu các khoản thu chi</p>
        </div>
        <Button 
          onClick={() => {
            if (user.tier === "regular" && currentMonthCount >= 30) {
              setIsPremiumOpen(true);
            } else {
              setIsAddOpen(true);
            }
          }}
          className="hidden md:flex items-center gap-1.5 h-10 px-4 rounded-xl font-bold text-xs"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          Thêm giao dịch
        </Button>
      </div>

      {/* Filters and Search controls */}
      <div className="p-4 md:p-5 rounded-2xl border border-border-custom bg-white shadow-[0_2px_8px_rgba(0,0,0,0.01)] space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          {/* Search bar */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-text pointer-events-none" />
            <Input
              type="text"
              placeholder="Tìm kiếm theo tên giao dịch, danh mục..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-10.5 rounded-xl border border-border-custom bg-background"
            />
          </div>
          
          {/* Category filter dropdown */}
          <div className="flex items-center gap-2 shrink-0">
            <Filter className="w-4 h-4 text-secondary-text hidden md:block" />
            <TextDropdown
              value={selectedCategory}
              onChange={setSelectedCategory}
              options={[
                { value: "all", label: "Tất cả danh mục" },
                ...categories.slice(1).map((cat) => ({ value: cat, label: cat })),
              ]}
              className="h-10.5 bg-background px-3.5"
              wrapperClassName="w-full md:w-44"
            />
          </div>
        </div>

        {/* Filter chips type */}
        <FilterChips
          options={filterOptions}
          selected={filterType}
          onChange={setFilterType}
        />
      </div>

      {/* Transactions list container */}
      <div className="p-1 md:p-0">
        <TransactionList 
          transactions={filteredTransactions} 
          onItemClick={(tx) => setDeleteTarget(tx)}
        />
      </div>
      {/* Form Dialog/BottomSheet */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Thêm giao dịch mới">
        <form onSubmit={handleAddTransaction} className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-secondary-text">Tên giao dịch</label>
            <Input 
              type="text" 
              placeholder="Ví dụ: Ăn trưa, Đi Grab..." 
              value={newTx.name}
              onChange={(e) => setNewTx({ ...newTx, name: e.target.value })}
              required 
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Số tiền (đ)</label>
              <MoneyInput 
                placeholder="Nhập số tiền..." 
                value={newTx.amount}
                onChange={(e) => setNewTx({ ...newTx, amount: e.target.value })}
                required 
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Loại giao dịch</label>
              <TextDropdown
                value={newTx.type}
                onChange={(type) => setNewTx({ ...newTx, type: type as "income" | "expense" })}
                options={transactionTypeOptions}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Danh mục</label>
              <TextDropdown
                value={newTx.category}
                onChange={(category) => setNewTx({ ...newTx, category })}
                options={categories.slice(1)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Ngày thực hiện</label>
              <DatePicker
                value={newTx.date}
                onChange={(date) => setNewTx({ ...newTx, date })}
                required 
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-secondary-text">Ghi chú (tuỳ chọn)</label>
            <Input 
              type="text" 
              placeholder="Ghi chú thêm..." 
              value={newTx.note}
              onChange={(e) => setNewTx({ ...newTx, note: e.target.value })}
            />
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

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Xóa giao dịch này?"
        description={`Bạn có chắc muốn xóa giao dịch "${deleteTarget?.name}" trị giá ${deleteTarget ? (deleteTarget.type === "income" ? "+" : "-") : ""}${deleteTarget ? Math.abs(deleteTarget.amount).toLocaleString("vi-VN") : 0} đ không? Thao tác này không thể hoàn tác.`}
        confirmText="Xóa bỏ"
        cancelText="Giữ lại"
        variant="danger"
      />

      <PremiumUpgradeModal
        isOpen={isPremiumOpen}
        onClose={() => setIsPremiumOpen(false)}
      />
    </div>
  );
}
