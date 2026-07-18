"use client";

import { useState, useEffect } from "react";
import { Plus, User, ArrowUpRight, ArrowDownRight, Calendar, Landmark, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { TextDropdown } from "@/components/ui/text-dropdown";
import { Select } from "@/components/ui/select";
import { COMMON_PARTNERS } from "@/lib/constants";
import ProgressBar from "@/components/shared/ProgressBar";
import StatusBadge from "@/components/shared/StatusBadge";
import Modal from "@/components/shared/Modal";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import PremiumUpgradeModal from "@/components/shared/PremiumUpgradeModal";
import { createDebt, updateDebt, deleteDebt } from "@/app/actions";
import { Debt } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { useTab } from "@/components/providers/TabProvider";

const debtTypeOptions = [
  { value: "receivable", label: "Nợ phải thu" },
  { value: "payable", label: "Nợ phải trả" },
];

const debtTypeDetailOptions = [
  { value: "receivable", label: "Nợ phải thu (Người khác nợ mình)" },
  { value: "payable", label: "Nợ phải trả (Mình nợ người khác)" },
];

const debtStatusOptions = [
  { value: "normal", label: "Bình thường" },
  { value: "near-due", label: "Sắp đến hạn" },
  { value: "overdue", label: "Quá hạn" },
  { value: "completed", label: "Đã hoàn thành" },
];

export default function DebtsPage() {
  const { debts, setDebts, user } = useTab();
  const [activeTab, setActiveTab] = useState<"receivable" | "payable">("receivable");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isPremiumOpen, setIsPremiumOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editDebt, setEditDebt] = useState<Debt | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Debt | null>(null);

  const activeDebtsCount = debts.filter((d) => d.status !== "completed").length;

  useEffect(() => {
    const handleOpen = (event: Event) => {
      if (event instanceof CustomEvent && event.detail?.tab === "debts") {
        if (user.tier === "regular" && activeDebtsCount >= 3) {
          setIsPremiumOpen(true);
        } else {
          setIsAddOpen(true);
        }
      }
    };
    window.addEventListener("open-mobile-add", handleOpen);
    return () => window.removeEventListener("open-mobile-add", handleOpen);
  }, [user.tier, activeDebtsCount]);
  
  // Form state
  const [newDebt, setNewDebt] = useState({
    name: "",
    entity: "",
    totalAmount: "",
    paidAmount: "0",
    dueDate: new Date().toISOString().split("T")[0],
    type: "receivable" as "receivable" | "payable",
  });
  const [newPartnerSelect, setNewPartnerSelect] = useState("");
  const [editPartnerSelect, setEditPartnerSelect] = useState("");

  const handlePartnerSelectChange = (val: string) => {
    setNewPartnerSelect(val);
    if (val === "other") {
      setNewDebt(prev => ({ ...prev, entity: "" }));
    } else {
      setNewDebt(prev => ({ ...prev, entity: val }));
    }
  };

  const handleEditPartnerSelectChange = (val: string) => {
    setEditPartnerSelect(val);
    if (val === "other") {
      setEditDebt(prev => prev ? { ...prev, entity: "" } : null);
    } else {
      setEditDebt(prev => prev ? { ...prev, entity: val } : null);
    }
  };

  const openEditDebt = (debt: Debt) => {
    setEditDebt({ ...debt });
    const isCommon = COMMON_PARTNERS.includes(debt.entity);
    setEditPartnerSelect(isCommon ? debt.entity : "other");
    setIsEditOpen(true);
  };

  const closeAddModal = () => {
    setIsAddOpen(false);
    setNewPartnerSelect("");
    setNewDebt({
      name: "",
      entity: "",
      totalAmount: "",
      paidAmount: "0",
      dueDate: new Date().toISOString().split("T")[0],
      type: activeTab,
    });
  };

  const closeEditModal = () => {
    setIsEditOpen(false);
    setEditDebt(null);
    setEditPartnerSelect("");
  };

  const handleAddDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDebt.name || !newDebt.entity || !newDebt.totalAmount) return;

    if (user.tier === "regular" && activeDebtsCount >= 3) {
      setIsAddOpen(false);
      setIsPremiumOpen(true);
      return;
    }

    const debtData = {
      name: newDebt.name,
      entity: newDebt.entity,
      type: newDebt.type,
      debtGroup: "partner" as const,
      totalAmount: Number(newDebt.totalAmount),
      paidAmount: Number(newDebt.paidAmount),
      dueDate: newDebt.dueDate,
    };

    setIsAddOpen(false);
    setNewPartnerSelect("");
    
    setNewDebt({
      name: "",
      entity: "",
      totalAmount: "",
      paidAmount: "0",
      dueDate: new Date().toISOString().split("T")[0],
      type: activeTab,
    });

    try {
      const created = await createDebt(debtData);
      setDebts([created, ...debts]);
    } catch (err) {
      console.error("Failed to create debt:", err);
      alert("Lỗi khi thêm khoản nợ vào cơ sở dữ liệu");
    }
  };

  const handleUpdateDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDebt || !editDebt.name || !editDebt.entity || !editDebt.totalAmount) return;

    try {
      const updated = await updateDebt(editDebt.id, {
        name: editDebt.name,
        entity: editDebt.entity,
        type: editDebt.type,
        debtGroup: editDebt.debtGroup || "partner",
        contractType: editDebt.contractType,
        totalAmount: Number(editDebt.totalAmount),
        paidAmount: Number(editDebt.paidAmount),
        dueDate: editDebt.dueDate,
        status: editDebt.status,
      });

      setDebts(debts.map((debt) => (debt.id === updated.id ? updated : debt)));
      setActiveTab(updated.type);
      setIsEditOpen(false);
      setEditDebt(null);
    } catch (err) {
      console.error("Failed to update debt:", err);
      alert("Lỗi khi cập nhật hồ sơ nợ trong cơ sở dữ liệu");
    }
  };

  const handleDeleteDebt = async () => {
    if (!deleteTarget) return;

    try {
      await deleteDebt(deleteTarget.id);
      setDebts(debts.filter((debt) => debt.id !== deleteTarget.id));
      setIsEditOpen(false);
      setEditDebt(null);
      setDeleteTarget(null);
    } catch (err) {
      console.error("Failed to delete debt:", err);
      alert("Lỗi khi xóa hồ sơ nợ trong cơ sở dữ liệu");
    }
  };

  const filteredDebts = debts.filter((d) => (d.debtGroup || "partner") === "partner" && d.type === activeTab);

  // Totals for metrics
  const totalAmount = filteredDebts.reduce((sum, d) => sum + d.totalAmount, 0);
  const totalPaid = filteredDebts.reduce((sum, d) => sum + d.paidAmount, 0);
  const totalRemaining = totalAmount - totalPaid;

  return (
    <div className="space-y-6 md:space-y-8 animate-fade-in relative pb-10">
      
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-main-text">Hồ sơ đối tác</h2>
          <p className="text-xs text-secondary-text">Theo dõi nợ phải thu và nợ phải trả theo từng đối tác</p>
        </div>
        <Button
          onClick={() => {
            if (user.tier === "regular" && activeDebtsCount >= 3) {
              setIsPremiumOpen(true);
            } else {
              setNewDebt((prev) => ({ ...prev, type: activeTab }));
              setIsAddOpen(true);
            }
          }}
          className="hidden md:flex items-center gap-1.5 h-10 px-4 rounded-xl font-bold text-xs"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          Thêm hồ sơ đối tác
        </Button>
      </div>

      {/* Main Tabs switcher */}
      <div className="flex border-b border-border-custom gap-8">
        <button
          onClick={() => setActiveTab("receivable")}
          className={cn(
            "pb-3.5 text-sm font-bold border-b-2 px-1 cursor-pointer transition-all duration-200 flex items-center gap-2",
            activeTab === "receivable"
              ? "border-primary text-primary"
              : "border-transparent text-secondary-text hover:text-main-text"
          )}
        >
          <ArrowUpRight className="w-4.5 h-4.5" />
          Nợ phải thu
        </button>
        <button
          onClick={() => setActiveTab("payable")}
          className={cn(
            "pb-3.5 text-sm font-bold border-b-2 px-1 cursor-pointer transition-all duration-200 flex items-center gap-2",
            activeTab === "payable"
              ? "border-primary text-primary"
              : "border-transparent text-secondary-text hover:text-main-text"
          )}
        >
          <ArrowDownRight className="w-4.5 h-4.5" />
          Nợ phải trả
        </button>
      </div>

      {/* Quick Summary row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
        <div className="p-4 rounded-2xl border border-border-custom bg-white flex flex-col justify-center shadow-[0_2px_4px_rgba(0,0,0,0.01)]">
          <span className="text-[11px] text-secondary-text font-medium mb-1">Tổng khoản nợ</span>
          <span className="text-lg font-bold text-main-text">{formatCurrency(totalAmount)}</span>
        </div>
        <div className="p-4 rounded-2xl border border-border-custom bg-white flex flex-col justify-center shadow-[0_2px_4px_rgba(0,0,0,0.01)]">
          <span className="text-[11px] text-secondary-text font-medium mb-1">Đã thanh toán</span>
          <span className="text-lg font-bold text-success-custom">{formatCurrency(totalPaid)}</span>
        </div>
        <div className="p-4 rounded-2xl border border-border-custom bg-white flex flex-col justify-center shadow-[0_2px_4px_rgba(0,0,0,0.01)]">
          <span className="text-[11px] text-secondary-text font-medium mb-1">Số dư còn lại</span>
          <span className="text-lg font-bold text-danger-custom">{formatCurrency(totalRemaining)}</span>
        </div>
      </div>

      {/* Responsive layout: Table on Desktop, Cards on Mobile */}
      
      {/* 1. Desktop & Tablet view (table) */}
      <div className="hidden md:block overflow-x-auto rounded-2xl border border-border-custom bg-white shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="bg-[#F4FBF6] border-b border-border-custom text-secondary-text font-semibold text-xs uppercase tracking-wider">
              <th className="py-4 px-6">Tên khoản nợ</th>
              <th className="py-4 px-6">Đối tác liên quan</th>
              <th className="py-4 px-6">Số tiền nợ</th>
              <th className="py-4 px-6">Hạn thanh toán</th>
              <th className="py-4 px-6">Tiến độ thanh toán</th>
              <th className="py-4 px-6 text-center">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-custom font-medium text-main-text">
            {filteredDebts.map((d) => {
              const progress = d.totalAmount > 0 ? (d.paidAmount / d.totalAmount) * 100 : 0;
              const remaining = d.totalAmount - d.paidAmount;
              return (
                <tr
                  key={d.id}
                  onClick={() => openEditDebt(d)}
                  className="hover:bg-[#F4FBF6]/50 transition-colors cursor-pointer"
                  title="Chỉnh sửa hồ sơ nợ"
                >
                  <td className="py-4 px-6">
                    <span className="font-semibold text-main-text block">{d.name}</span>
                    <span className="text-[10px] text-secondary-text uppercase">{d.type === "payable" ? "Nợ phải trả" : "Nợ phải thu"}</span>
                  </td>
                  <td className="py-4 px-6 text-secondary-text">
                    <div className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-secondary-text/80" />
                      {d.entity}
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className="block font-semibold">{formatCurrency(d.totalAmount)}</span>
                    <span className="text-[10px] text-secondary-text/80">Còn: {formatCurrency(remaining)}</span>
                  </td>
                  <td className="py-4 px-6 text-secondary-text">
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      <Calendar className="w-3.5 h-3.5 text-secondary-text/60" />
                      {formatDate(d.dueDate)}
                    </div>
                  </td>
                  <td className="py-4 px-6 min-w-36">
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] font-semibold text-secondary-text">
                        <span>{progress.toFixed(0)}%</span>
                        <span>Đã trả {formatCurrency(d.paidAmount)}</span>
                      </div>
                      <ProgressBar value={progress} />
                    </div>
                  </td>
                  <td className="py-4 px-6 text-center">
                    <StatusBadge status={d.status} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filteredDebts.length === 0 && (
          <div className="text-center py-10 text-xs text-secondary-text">Chưa có khoản nợ nào</div>
        )}
      </div>

      {/* 2. Mobile view (cards list) */}
      <div className="md:hidden space-y-4">
        {filteredDebts.map((d) => {
          const progress = d.totalAmount > 0 ? (d.paidAmount / d.totalAmount) * 100 : 0;
          const remaining = d.totalAmount - d.paidAmount;
          
          return (
            <div 
              key={d.id}
              onClick={() => openEditDebt(d)}
              className="p-5 rounded-2xl border border-border-custom bg-white shadow-[0_2px_6px_rgba(0,0,0,0.01)] space-y-4 hover:border-primary/20 transition-all duration-200 cursor-pointer"
              title="Chỉnh sửa hồ sơ nợ"
            >
              {/* Header */}
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-background text-primary">
                    <Landmark className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-[14px] text-main-text leading-tight">{d.name}</h4>
                    <span className="text-[11px] text-secondary-text font-medium">{d.entity}</span>
                  </div>
                </div>
                <StatusBadge status={d.status} />
              </div>

              {/* Amount stats */}
              <div className="grid grid-cols-2 gap-4 py-2 border-t border-b border-border-custom/60 text-xs">
                <div>
                  <span className="block text-[10px] text-secondary-text mb-0.5">Tổng số tiền</span>
                  <span className="font-bold text-main-text">{formatCurrency(d.totalAmount)}</span>
                </div>
                <div className="text-right">
                  <span className="block text-[10px] text-secondary-text mb-0.5">Hạn thanh toán</span>
                  <span className="font-semibold text-main-text flex items-center justify-end gap-1">
                    <Calendar className="w-3 h-3 text-secondary-text/60" />
                    {formatDate(d.dueDate)}
                  </span>
                </div>
              </div>

              {/* Progress */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[10px] font-semibold text-secondary-text">
                  <span>Tiến độ thanh toán: {progress.toFixed(0)}%</span>
                  <span>Còn lại {formatCurrency(remaining)}</span>
                </div>
                <ProgressBar value={progress} />
              </div>
            </div>
          );
        })}
        {filteredDebts.length === 0 && (
          <div className="text-center py-10 text-xs text-secondary-text">Chưa có khoản nợ nào</div>
        )}
      </div>
      {/* Add Debt Modal */}
      <Modal isOpen={isAddOpen} onClose={closeAddModal} title="Thêm hồ sơ đối tác mới">
        <form onSubmit={handleAddDebt} className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-secondary-text">Tên khoản nợ</label>
            <Input 
              type="text" 
              placeholder="Ví dụ: Thẻ tín dụng, Vay ngân hàng, Vay Nam..." 
              value={newDebt.name}
              onChange={(e) => setNewDebt({ ...newDebt, name: e.target.value })}
              required 
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-secondary-text">Đối tác / Tổ chức liên quan</label>
            <Select
              value={newPartnerSelect}
              onChange={(e) => handlePartnerSelectChange(e.target.value)}
              required
            >
              <option value="" disabled hidden>Chọn đối tác...</option>
              {COMMON_PARTNERS.map((partner) => (
                <option key={partner} value={partner}>
                  {partner}
                </option>
              ))}
              <option value="other">Khác (Tự nhập)</option>
            </Select>
            {newPartnerSelect === "other" && (
              <Input 
                type="text" 
                placeholder="Ví dụ: Vietcombank, Nam Nguyễn..." 
                value={newDebt.entity}
                onChange={(e) => setNewDebt({ ...newDebt, entity: e.target.value })}
                required 
              />
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Tổng tiền nợ (đ)</label>
              <MoneyInput 
                placeholder="Nhập số tiền..." 
                value={newDebt.totalAmount}
                onChange={(e) => setNewDebt({ ...newDebt, totalAmount: e.target.value })}
                required 
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Đã thanh toán (đ)</label>
              <MoneyInput 
                placeholder="Ví dụ: 0, 1.000.000..." 
                value={newDebt.paidAmount}
                onChange={(e) => setNewDebt({ ...newDebt, paidAmount: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Hạn thanh toán</label>
              <DatePicker
                value={newDebt.dueDate}
                onChange={(dueDate) => setNewDebt({ ...newDebt, dueDate })}
                required 
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Loại khoản nợ</label>
              <TextDropdown
                value={newDebt.type}
                onChange={(type) => setNewDebt({ ...newDebt, type: type as "receivable" | "payable" })}
                options={debtTypeDetailOptions}
              />
            </div>
          </div>
          <div className="flex gap-3 pt-3">
            <Button type="button" variant="outline" onClick={closeAddModal} className="flex-1 rounded-xl font-semibold h-11 text-xs">
              Hủy
            </Button>
            <Button type="submit" className="flex-1 rounded-xl font-semibold h-11 text-xs">
              Lưu khoản nợ
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Debt Modal */}
      <Modal
        isOpen={isEditOpen && !!editDebt}
        onClose={closeEditModal}
        title="Chỉnh sửa hồ sơ nợ"
      >
        {editDebt && (
          <form onSubmit={handleUpdateDebt} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Tên khoản nợ</label>
              <Input
                type="text"
                value={editDebt.name}
                onChange={(e) => setEditDebt({ ...editDebt, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Đối tác / Tổ chức liên quan</label>
              <Select
                value={editPartnerSelect}
                onChange={(e) => handleEditPartnerSelectChange(e.target.value)}
                required
              >
                <option value="" disabled hidden>Chọn đối tác...</option>
                {COMMON_PARTNERS.map((partner) => (
                  <option key={partner} value={partner}>
                    {partner}
                  </option>
                ))}
                <option value="other">Khác (Tự nhập)</option>
              </Select>
              {editPartnerSelect === "other" && (
                <Input
                  type="text"
                  placeholder="Nhập tên đối tác..."
                  value={editDebt.entity}
                  onChange={(e) => setEditDebt({ ...editDebt, entity: e.target.value })}
                  required
                />
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-secondary-text">Tổng tiền nợ (đ)</label>
                <MoneyInput
                  value={editDebt.totalAmount}
                  onChange={(e) => setEditDebt({ ...editDebt, totalAmount: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-secondary-text">Đã thanh toán (đ)</label>
                <MoneyInput
                  value={editDebt.paidAmount}
                  onChange={(e) => setEditDebt({ ...editDebt, paidAmount: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-secondary-text">Hạn thanh toán</label>
                <DatePicker
                  value={editDebt.dueDate}
                  onChange={(dueDate) => setEditDebt({ ...editDebt, dueDate })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-secondary-text">Loại khoản nợ</label>
                <TextDropdown
                  value={editDebt.type}
                  onChange={(type) => setEditDebt({ ...editDebt, type: type as "receivable" | "payable" })}
                  options={debtTypeOptions}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Trạng thái</label>
              <TextDropdown
                value={editDebt.status}
                onChange={(status) => setEditDebt({ ...editDebt, status: status as Debt["status"] })}
                options={debtStatusOptions}
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-3 pt-3">
              <Button
                type="button"
                variant="destructive"
                onClick={() => setDeleteTarget(editDebt)}
                className="sm:mr-auto rounded-xl font-semibold h-11 text-xs flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                Xóa hồ sơ
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={closeEditModal}
                className="flex-1 rounded-xl font-semibold h-11 text-xs"
              >
                Hủy
              </Button>
              <Button type="submit" className="flex-1 rounded-xl font-semibold h-11 text-xs">
                Lưu thay đổi
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteDebt}
        title="Xóa hồ sơ nợ?"
        description={`Bạn có chắc muốn xóa hồ sơ nợ "${deleteTarget?.name}" không? Thao tác này sẽ xóa dữ liệu khỏi cơ sở dữ liệu và không thể hoàn tác.`}
        confirmText="Xóa hồ sơ"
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
