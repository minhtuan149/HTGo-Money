"use client";

import { useEffect, useState } from "react";
import { Calendar, CreditCard, Landmark, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { TextDropdown } from "@/components/ui/text-dropdown";
import { Select } from "@/components/ui/select";
import { COMMON_PARTNERS } from "@/lib/constants";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import Modal from "@/components/shared/Modal";
import ProgressBar from "@/components/shared/ProgressBar";
import StatusBadge from "@/components/shared/StatusBadge";
import { createDebt, deleteDebt, updateDebt } from "@/app/actions";
import { useTab } from "@/components/providers/TabProvider";
import { Debt } from "@/types";
import PremiumUpgradeModal from "@/components/shared/PremiumUpgradeModal";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

type ContractType = "unsecured" | "credit";

const contractTypeOptions = [
  { value: "unsecured", label: "Nợ tín chấp" },
  { value: "credit", label: "Nợ tín dụng" },
];

const debtStatusOptions = [
  { value: "normal", label: "Bình thường" },
  { value: "near-due", label: "Sắp đến hạn" },
  { value: "overdue", label: "Quá hạn" },
  { value: "completed", label: "Đã hoàn thành" },
];

const getContractTypeLabel = (type?: string) =>
  type === "credit" ? "Nợ tín dụng" : "Nợ tín chấp";

export default function DebtContractsPage() {
  const { debts, setDebts, user } = useTab();
  const [activeType, setActiveType] = useState<ContractType>("unsecured");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isPremiumOpen, setIsPremiumOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editDebt, setEditDebt] = useState<Debt | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Debt | null>(null);
  const [newDebt, setNewDebt] = useState({
    name: "",
    entity: "",
    totalAmount: "",
    paidAmount: "0",
    dueDate: new Date().toISOString().split("T")[0],
    contractType: "unsecured" as ContractType,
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

  const closeAddModal = () => {
    setIsAddOpen(false);
    setNewPartnerSelect("");
    setNewDebt({
      name: "",
      entity: "",
      totalAmount: "",
      paidAmount: "0",
      dueDate: new Date().toISOString().split("T")[0],
      contractType: activeType,
    });
  };

  const closeEditModal = () => {
    setIsEditOpen(false);
    setEditDebt(null);
    setEditPartnerSelect("");
  };

  const activeDebtsCount = debts.filter((d) => d.status !== "completed").length;

  useEffect(() => {
    const handleOpen = (event: Event) => {
      if (event instanceof CustomEvent && event.detail?.tab === "debt-contracts") {
        if (user.tier === "regular" && activeDebtsCount >= 3) {
          setIsPremiumOpen(true);
        } else {
          setNewDebt((prev) => ({ ...prev, contractType: activeType }));
          setIsAddOpen(true);
        }
      }
    };

    window.addEventListener("open-mobile-add", handleOpen);
    return () => window.removeEventListener("open-mobile-add", handleOpen);
  }, [activeType, user.tier, activeDebtsCount]);

  const filteredDebts = debts.filter(
    (debt) => debt.debtGroup === "contract" && (debt.contractType || "unsecured") === activeType
  );

  const totalAmount = filteredDebts.reduce((sum, debt) => sum + debt.totalAmount, 0);
  const totalPaid = filteredDebts.reduce((sum, debt) => sum + debt.paidAmount, 0);
  const totalRemaining = totalAmount - totalPaid;

  const openEditDebt = (debt: Debt) => {
    setEditDebt({ ...debt, contractType: (debt.contractType || "unsecured") as ContractType });
    const isCommon = COMMON_PARTNERS.includes(debt.entity);
    setEditPartnerSelect(isCommon ? debt.entity : "other");
    setIsEditOpen(true);
  };

  const handleAddDebt = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!newDebt.name || !newDebt.entity || !newDebt.totalAmount) return;

    if (user.tier === "regular" && activeDebtsCount >= 3) {
      setIsAddOpen(false);
      setIsPremiumOpen(true);
      return;
    }

    setIsAddOpen(false);
    setNewPartnerSelect("");
    setNewDebt({
      name: "",
      entity: "",
      totalAmount: "",
      paidAmount: "0",
      dueDate: new Date().toISOString().split("T")[0],
      contractType: activeType,
    });

    try {
      const created = await createDebt({
        name: newDebt.name,
        entity: newDebt.entity,
        type: "payable",
        debtGroup: "contract",
        contractType: newDebt.contractType,
        totalAmount: Number(newDebt.totalAmount),
        paidAmount: Number(newDebt.paidAmount),
        dueDate: newDebt.dueDate,
      });
      setDebts([created, ...debts]);
      setActiveType(created.contractType || "unsecured");
    } catch (err) {
      console.error("Failed to create debt contract:", err);
      alert("Lỗi khi thêm hợp đồng nợ vào cơ sở dữ liệu");
    }
  };

  const handleUpdateDebt = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editDebt || !editDebt.name || !editDebt.entity || !editDebt.totalAmount) return;

    try {
      const updated = await updateDebt(editDebt.id, {
        name: editDebt.name,
        entity: editDebt.entity,
        type: "payable",
        debtGroup: "contract",
        contractType: (editDebt.contractType || "unsecured") as ContractType,
        totalAmount: Number(editDebt.totalAmount),
        paidAmount: Number(editDebt.paidAmount),
        dueDate: editDebt.dueDate,
        status: editDebt.status,
      });

      setDebts(debts.map((debt) => (debt.id === updated.id ? updated : debt)));
      setActiveType((updated.contractType || "unsecured") as ContractType);
      setIsEditOpen(false);
      setEditDebt(null);
    } catch (err) {
      console.error("Failed to update debt contract:", err);
      alert("Lỗi khi cập nhật hợp đồng nợ trong cơ sở dữ liệu");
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
      console.error("Failed to delete debt contract:", err);
      alert("Lỗi khi xóa hợp đồng nợ trong cơ sở dữ liệu");
    }
  };

  return (
    <div className="space-y-6 md:space-y-8 animate-fade-in relative pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-main-text">Hợp đồng nợ</h2>
          <p className="text-xs text-secondary-text">Quản lý các khoản nợ tín chấp và tín dụng</p>
        </div>
        <Button
          onClick={() => {
            if (user.tier === "regular" && activeDebtsCount >= 3) {
              setIsPremiumOpen(true);
            } else {
              setNewDebt((prev) => ({ ...prev, contractType: activeType }));
              setIsAddOpen(true);
            }
          }}
          className="hidden md:flex items-center gap-1.5 h-10 px-4 rounded-xl font-bold text-xs"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          Thêm hợp đồng
        </Button>
      </div>

      <div className="flex border-b border-border-custom gap-8">
        {contractTypeOptions.map((option) => {
          const Icon = option.value === "credit" ? CreditCard : ShieldCheck;
          return (
            <button
              key={option.value}
              onClick={() => setActiveType(option.value as ContractType)}
              className={cn(
                "pb-3.5 text-sm font-bold border-b-2 px-1 cursor-pointer transition-all duration-200 flex items-center gap-2",
                activeType === option.value
                  ? "border-primary text-primary"
                  : "border-transparent text-secondary-text hover:text-main-text"
              )}
            >
              <Icon className="w-4.5 h-4.5" />
              {option.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
        <div className="p-4 rounded-2xl border border-border-custom bg-white flex flex-col justify-center shadow-[0_2px_4px_rgba(0,0,0,0.01)]">
          <span className="text-[11px] text-secondary-text font-medium mb-1">Tổng hạn mức / khoản vay</span>
          <span className="text-lg font-bold text-main-text">{formatCurrency(totalAmount)}</span>
        </div>
        <div className="p-4 rounded-2xl border border-border-custom bg-white flex flex-col justify-center shadow-[0_2px_4px_rgba(0,0,0,0.01)]">
          <span className="text-[11px] text-secondary-text font-medium mb-1">Đã thanh toán</span>
          <span className="text-lg font-bold text-success-custom">{formatCurrency(totalPaid)}</span>
        </div>
        <div className="p-4 rounded-2xl border border-border-custom bg-white flex flex-col justify-center shadow-[0_2px_4px_rgba(0,0,0,0.01)]">
          <span className="text-[11px] text-secondary-text font-medium mb-1">Dư nợ còn lại</span>
          <span className="text-lg font-bold text-danger-custom">{formatCurrency(totalRemaining)}</span>
        </div>
      </div>

      <div className="hidden md:block overflow-x-auto rounded-2xl border border-border-custom bg-white shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="bg-[#F4FBF6] border-b border-border-custom text-secondary-text font-semibold text-xs uppercase tracking-wider">
              <th className="py-4 px-6">Tên hợp đồng</th>
              <th className="py-4 px-6">Tổ chức cho vay</th>
              <th className="py-4 px-6">Loại hợp đồng</th>
              <th className="py-4 px-6">Dư nợ</th>
              <th className="py-4 px-6">Ngày đến hạn</th>
              <th className="py-4 px-6">Tiến độ</th>
              <th className="py-4 px-6 text-center">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-custom font-medium text-main-text">
            {filteredDebts.map((debt) => {
              const progress = debt.totalAmount > 0 ? (debt.paidAmount / debt.totalAmount) * 100 : 0;
              const remaining = debt.totalAmount - debt.paidAmount;
              return (
                <tr
                  key={debt.id}
                  onClick={() => openEditDebt(debt)}
                  className="hover:bg-[#F4FBF6]/50 transition-colors cursor-pointer"
                  title="Chỉnh sửa hợp đồng nợ"
                >
                  <td className="py-4 px-6">
                    <span className="font-semibold text-main-text block">{debt.name}</span>
                    <span className="text-[10px] text-secondary-text uppercase">Nợ phải trả</span>
                  </td>
                  <td className="py-4 px-6 text-secondary-text">{debt.entity}</td>
                  <td className="py-4 px-6 text-secondary-text">{getContractTypeLabel(debt.contractType)}</td>
                  <td className="py-4 px-6">
                    <span className="block font-semibold">{formatCurrency(debt.totalAmount)}</span>
                    <span className="text-[10px] text-secondary-text/80">Còn: {formatCurrency(remaining)}</span>
                  </td>
                  <td className="py-4 px-6 text-secondary-text">
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      <Calendar className="w-3.5 h-3.5 text-secondary-text/60" />
                      {formatDate(debt.dueDate)}
                    </div>
                  </td>
                  <td className="py-4 px-6 min-w-36">
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] font-semibold text-secondary-text">
                        <span>{progress.toFixed(0)}%</span>
                        <span>Đã trả {formatCurrency(debt.paidAmount)}</span>
                      </div>
                      <ProgressBar value={progress} />
                    </div>
                  </td>
                  <td className="py-4 px-6 text-center">
                    <StatusBadge status={debt.status} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filteredDebts.length === 0 && (
          <div className="text-center py-10 text-xs text-secondary-text">Chưa có hợp đồng nợ nào</div>
        )}
      </div>

      <div className="md:hidden space-y-4">
        {filteredDebts.map((debt) => {
          const progress = debt.totalAmount > 0 ? (debt.paidAmount / debt.totalAmount) * 100 : 0;
          const remaining = debt.totalAmount - debt.paidAmount;

          return (
            <div
              key={debt.id}
              onClick={() => openEditDebt(debt)}
              className="p-5 rounded-2xl border border-border-custom bg-white shadow-[0_2px_6px_rgba(0,0,0,0.01)] space-y-4 hover:border-primary/20 transition-all duration-200 cursor-pointer"
              title="Chỉnh sửa hợp đồng nợ"
            >
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-background text-primary">
                    <Landmark className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-[14px] text-main-text leading-tight">{debt.name}</h4>
                    <span className="text-[11px] text-secondary-text font-medium">{debt.entity}</span>
                  </div>
                </div>
                <StatusBadge status={debt.status} />
              </div>

              <div className="grid grid-cols-2 gap-4 py-2 border-t border-b border-border-custom/60 text-xs">
                <div>
                  <span className="block text-[10px] text-secondary-text mb-0.5">{getContractTypeLabel(debt.contractType)}</span>
                  <span className="font-bold text-main-text">{formatCurrency(debt.totalAmount)}</span>
                </div>
                <div className="text-right">
                  <span className="block text-[10px] text-secondary-text mb-0.5">Ngày đến hạn</span>
                  <span className="font-semibold text-main-text flex items-center justify-end gap-1">
                    <Calendar className="w-3 h-3 text-secondary-text/60" />
                    {formatDate(debt.dueDate)}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[10px] font-semibold text-secondary-text">
                  <span>Tiến độ: {progress.toFixed(0)}%</span>
                  <span>Còn lại {formatCurrency(remaining)}</span>
                </div>
                <ProgressBar value={progress} />
              </div>
            </div>
          );
        })}
        {filteredDebts.length === 0 && (
          <div className="text-center py-10 text-xs text-secondary-text">Chưa có hợp đồng nợ nào</div>
        )}
      </div>

      <Modal isOpen={isAddOpen} onClose={closeAddModal} title="Thêm hợp đồng nợ mới">
        <form onSubmit={handleAddDebt} className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-secondary-text">Tên hợp đồng</label>
            <Input
              type="text"
              placeholder="Ví dụ: Vay tín chấp VPBank, Thẻ tín dụng..."
              value={newDebt.name}
              onChange={(event) => setNewDebt({ ...newDebt, name: event.target.value })}
              required
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-secondary-text">Tổ chức cho vay</label>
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
                placeholder="Ví dụ: VPBank, Vietcombank, FE Credit..."
                value={newDebt.entity}
                onChange={(event) => setNewDebt({ ...newDebt, entity: event.target.value })}
                required
              />
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Tổng nợ / hạn mức (đ)</label>
              <MoneyInput
                placeholder="Nhập số tiền..."
                value={newDebt.totalAmount}
                onChange={(event) => setNewDebt({ ...newDebt, totalAmount: event.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Đã thanh toán (đ)</label>
              <MoneyInput
                placeholder="Ví dụ: 0, 1.000.000..."
                value={newDebt.paidAmount}
                onChange={(event) => setNewDebt({ ...newDebt, paidAmount: event.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Ngày đến hạn</label>
              <DatePicker
                value={newDebt.dueDate}
                onChange={(dueDate) => setNewDebt({ ...newDebt, dueDate })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Loại hợp đồng</label>
              <TextDropdown
                value={newDebt.contractType}
                onChange={(contractType) => setNewDebt({ ...newDebt, contractType: contractType as ContractType })}
                options={contractTypeOptions}
              />
            </div>
          </div>
          <div className="flex gap-3 pt-3">
            <Button type="button" variant="outline" onClick={closeAddModal} className="flex-1 rounded-xl font-semibold h-11 text-xs">
              Hủy
            </Button>
            <Button type="submit" className="flex-1 rounded-xl font-semibold h-11 text-xs">
              Lưu hợp đồng
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isEditOpen && !!editDebt}
        onClose={closeEditModal}
        title="Chỉnh sửa hợp đồng nợ"
      >
        {editDebt && (
          <form onSubmit={handleUpdateDebt} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Tên hợp đồng</label>
              <Input
                type="text"
                value={editDebt.name}
                onChange={(event) => setEditDebt({ ...editDebt, name: event.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Tổ chức cho vay</label>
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
                  placeholder="Nhập tên tổ chức cho vay..."
                  value={editDebt.entity}
                  onChange={(event) => setEditDebt({ ...editDebt, entity: event.target.value })}
                  required
                />
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-secondary-text">Tổng nợ / hạn mức (đ)</label>
                <MoneyInput
                  value={editDebt.totalAmount}
                  onChange={(event) => setEditDebt({ ...editDebt, totalAmount: Number(event.target.value) })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-secondary-text">Đã thanh toán (đ)</label>
                <MoneyInput
                  value={editDebt.paidAmount}
                  onChange={(event) => setEditDebt({ ...editDebt, paidAmount: Number(event.target.value) })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-secondary-text">Ngày đến hạn</label>
                <DatePicker
                  value={editDebt.dueDate}
                  onChange={(dueDate) => setEditDebt({ ...editDebt, dueDate })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-secondary-text">Loại hợp đồng</label>
                <TextDropdown
                  value={editDebt.contractType || "unsecured"}
                  onChange={(contractType) => setEditDebt({ ...editDebt, contractType: contractType as ContractType })}
                  options={contractTypeOptions}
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
                Xóa hợp đồng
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
        title="Xóa hợp đồng nợ?"
        description={`Bạn có chắc muốn xóa hợp đồng nợ "${deleteTarget?.name}" không? Thao tác này sẽ xóa dữ liệu khỏi cơ sở dữ liệu và không thể hoàn tác.`}
        confirmText="Xóa hợp đồng"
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
