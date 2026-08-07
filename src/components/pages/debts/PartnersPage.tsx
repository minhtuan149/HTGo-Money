"use client";

import { useState } from "react";
import { Plus, Search, Edit2, Trash2, Building2, User, Landmark, Briefcase, Phone, Mail, MapPin, FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import Modal from "@/components/shared/Modal";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import { useTab } from "@/components/providers/TabProvider";
import { Partner } from "@/types";
import { createPartner, updatePartner, deletePartner } from "@/app/actions";
import { cn, formatCurrency } from "@/lib/utils";

const PARTNER_TYPES = [
  { value: "Ngân hàng", label: "Ngân hàng / Tổ chức tài chính", icon: Landmark, colorClass: "bg-blue-50 text-blue-700 border-blue-200" },
  { value: "Cá nhân", label: "Cá nhân / Bạn bè / Người thân", icon: User, colorClass: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { value: "Doanh nghiệp", label: "Doanh nghiệp / Đối tác kinh doanh", icon: Briefcase, colorClass: "bg-purple-50 text-purple-700 border-purple-200" },
  { value: "Khác", label: "Khác", icon: Building2, colorClass: "bg-gray-100 text-gray-700 border-gray-200" },
] as const;

export default function PartnersPage() {
  const { partners, setPartners, debts } = useTab();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>("all");

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingPartner, setEditingPartner] = useState<Partner | null>(null);
  const [deletingPartner, setDeletingPartner] = useState<Partner | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Form states
  const [formData, setFormData] = useState<{
    name: string;
    type: Partner["type"];
    phone: string;
    email: string;
    address: string;
    note: string;
  }>({
    name: "",
    type: "Ngân hàng",
    phone: "",
    email: "",
    address: "",
    note: "",
  });

  const resetForm = () => {
    setFormData({
      name: "",
      type: "Ngân hàng",
      phone: "",
      email: "",
      address: "",
      note: "",
    });
  };

  const handleOpenAdd = () => {
    resetForm();
    setIsAddOpen(true);
  };

  const handleOpenEdit = (partner: Partner) => {
    setEditingPartner(partner);
    setFormData({
      name: partner.name,
      type: partner.type,
      phone: partner.phone || "",
      email: partner.email || "",
      address: partner.address || "",
      note: partner.note || "",
    });
    setIsEditOpen(true);
  };

  const handleCreatePartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const created = await createPartner({
        name: formData.name,
        type: formData.type,
        phone: formData.phone || undefined,
        email: formData.email || undefined,
        address: formData.address || undefined,
        note: formData.note || undefined,
      });

      setPartners((prev) => [created, ...prev]);
      setIsAddOpen(false);
      resetForm();
    } catch (err) {
      console.error("Failed to create partner:", err);
      alert("Có lỗi xảy ra khi tạo đối tác mới.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdatePartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPartner || !formData.name.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const updated = await updatePartner(editingPartner.id, {
        name: formData.name,
        type: formData.type,
        phone: formData.phone || undefined,
        email: formData.email || undefined,
        address: formData.address || undefined,
        note: formData.note || undefined,
      });

      setPartners((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setIsEditOpen(false);
      setEditingPartner(null);
      resetForm();
    } catch (err) {
      console.error("Failed to update partner:", err);
      alert("Có lỗi xảy ra khi cập nhật thông tin đối tác.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeletePartner = async () => {
    if (!deletingPartner || isDeleting) return;

    setIsDeleting(true);
    try {
      await deletePartner(deletingPartner.id);
      setPartners((prev) => prev.filter((p) => p.id !== deletingPartner.id));
      setDeletingPartner(null);
    } catch (err) {
      console.error("Failed to delete partner:", err);
      alert("Có lỗi xảy ra khi xóa đối tác.");
    } finally {
      setIsDeleting(false);
    }
  };

  // Filtered partners
  const filteredPartners = partners.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.phone && p.phone.includes(searchTerm)) ||
      (p.email && p.email.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesType = selectedTypeFilter === "all" || p.type === selectedTypeFilter;
    return matchesSearch && matchesType;
  });

  // Calculate metrics
  const totalCount = partners.length;
  const bankCount = partners.filter((p) => p.type === "Ngân hàng").length;
  const individualCount = partners.filter((p) => p.type === "Cá nhân").length;
  const companyCount = partners.filter((p) => p.type === "Doanh nghiệp" || p.type === "Khác").length;

  // Helper to count linked debts
  const getLinkedDebtsInfo = (partnerName: string) => {
    const linked = debts.filter((d) => d.entity.toLowerCase() === partnerName.toLowerCase());
    const totalAmount = linked.reduce((sum, d) => sum + (d.totalAmount - d.paidAmount), 0);
    return { count: linked.length, totalAmount };
  };

  return (
    <div className="space-y-6 md:space-y-8 animate-fade-in relative pb-10">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-main-text">Quản lý danh sách đối tác</h2>
          <p className="text-xs text-secondary-text">Chỉnh sửa thông tin đối tác, tổ chức cho vay và quản lý danh sách liên quan</p>
        </div>
        <Button
          onClick={handleOpenAdd}
          className="flex items-center gap-1.5 h-10 px-4 rounded-xl font-bold text-xs shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          Thêm đối tác mới
        </Button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-border-custom bg-white flex flex-col justify-center shadow-[0_2px_4px_rgba(0,0,0,0.01)]">
          <span className="text-[11px] text-secondary-text font-medium mb-1">Tổng số đối tác</span>
          <span className="text-xl font-bold text-main-text">{totalCount}</span>
        </div>
        <div className="p-4 rounded-2xl border border-border-custom bg-white flex flex-col justify-center shadow-[0_2px_4px_rgba(0,0,0,0.01)]">
          <span className="text-[11px] text-secondary-text font-medium mb-1">Ngân hàng / Tổ chức</span>
          <span className="text-xl font-bold text-[#2F80ED]">{bankCount}</span>
        </div>
        <div className="p-4 rounded-2xl border border-border-custom bg-white flex flex-col justify-center shadow-[0_2px_4px_rgba(0,0,0,0.01)]">
          <span className="text-[11px] text-secondary-text font-medium mb-1">Cá nhân / Bạn bè</span>
          <span className="text-xl font-bold text-success-custom">{individualCount}</span>
        </div>
        <div className="p-4 rounded-2xl border border-border-custom bg-white flex flex-col justify-center shadow-[0_2px_4px_rgba(0,0,0,0.01)]">
          <span className="text-[11px] text-secondary-text font-medium mb-1">Doanh nghiệp / Khác</span>
          <span className="text-xl font-bold text-purple-600">{companyCount}</span>
        </div>
      </div>

      {/* Filters & Search Header */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Type Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
          <button
            onClick={() => setSelectedTypeFilter("all")}
            className={cn(
              "px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer",
              selectedTypeFilter === "all"
                ? "bg-primary text-white shadow-sm"
                : "bg-white text-secondary-text border border-border-custom hover:text-main-text"
            )}
          >
            Tất cả ({totalCount})
          </button>
          {PARTNER_TYPES.map((t) => {
            const count = partners.filter((p) => p.type === t.value).length;
            return (
              <button
                key={t.value}
                onClick={() => setSelectedTypeFilter(t.value)}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer",
                  selectedTypeFilter === t.value
                    ? "bg-primary text-white shadow-sm"
                    : "bg-white text-secondary-text border border-border-custom hover:text-main-text"
                )}
              >
                {t.value} ({count})
              </button>
            );
          })}
        </div>

        {/* Search input */}
        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-secondary-text/60" />
          <Input
            type="text"
            placeholder="Tìm theo tên, SĐT..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 h-9 text-xs rounded-xl"
          />
        </div>
      </div>

      {/* Desktop & Tablet Table */}
      <div className="hidden md:block overflow-x-auto rounded-2xl border border-border-custom bg-white shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="bg-[#F4FBF6] border-b border-border-custom text-secondary-text font-semibold text-xs uppercase tracking-wider">
              <th className="py-4 px-6">Tên đối tác</th>
              <th className="py-4 px-6">Phân loại</th>
              <th className="py-4 px-6">Liên hệ</th>
              <th className="py-4 px-6">Ghi chú</th>
              <th className="py-4 px-6">Hồ sơ nợ liên quan</th>
              <th className="py-4 px-6 text-center">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-custom font-medium text-main-text">
            {filteredPartners.map((partner) => {
              const typeConfig = PARTNER_TYPES.find((t) => t.value === partner.type) || PARTNER_TYPES[3];
              const Icon = typeConfig.icon;
              const { count, totalAmount } = getLinkedDebtsInfo(partner.name);

              return (
                <tr key={partner.id} className="hover:bg-[#F4FBF6]/50 transition-colors">
                  <td className="py-4 px-6 font-bold text-main-text">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-background flex items-center justify-center text-primary shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <span>{partner.name}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className={cn("px-2.5 py-1 rounded-lg text-xs font-semibold border inline-flex items-center gap-1", typeConfig.colorClass)}>
                      {partner.type}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-xs text-secondary-text space-y-1">
                    {partner.phone && (
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-secondary-text/60" />
                        <span>{partner.phone}</span>
                      </div>
                    )}
                    {partner.email && (
                      <div className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-secondary-text/60" />
                        <span>{partner.email}</span>
                      </div>
                    )}
                    {partner.address && (
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-secondary-text/60" />
                        <span>{partner.address}</span>
                      </div>
                    )}
                    {!partner.phone && !partner.email && !partner.address && (
                      <span className="text-secondary-text/40 italic">Chưa có thông tin</span>
                    )}
                  </td>
                  <td className="py-4 px-6 text-xs text-secondary-text max-w-xs truncate">
                    {partner.note || <span className="text-secondary-text/40 italic">-</span>}
                  </td>
                  <td className="py-4 px-6 text-xs">
                    {count > 0 ? (
                      <div className="space-y-0.5">
                        <span className="font-semibold text-main-text block">{count} khoản nợ</span>
                        <span className="text-[10px] text-danger-custom">Còn dư: {formatCurrency(totalAmount)}</span>
                      </div>
                    ) : (
                      <span className="text-secondary-text/60 text-[11px]">Không có khoản nợ</span>
                    )}
                  </td>
                  <td className="py-4 px-6 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenEdit(partner)}
                        className="h-8 w-8 p-0 rounded-lg text-secondary-text hover:text-primary hover:bg-primary/10"
                        title="Chỉnh sửa thông tin"
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeletingPartner(partner)}
                        className="h-8 w-8 p-0 rounded-lg text-secondary-text hover:text-danger-custom hover:bg-danger-custom/10"
                        title="Xóa đối tác"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filteredPartners.length === 0 && (
          <div className="text-center py-10 text-xs text-secondary-text">Không tìm thấy đối tác phù hợp</div>
        )}
      </div>

      {/* Mobile Card view */}
      <div className="md:hidden space-y-3">
        {filteredPartners.map((partner) => {
          const typeConfig = PARTNER_TYPES.find((t) => t.value === partner.type) || PARTNER_TYPES[3];
          const Icon = typeConfig.icon;
          const { count, totalAmount } = getLinkedDebtsInfo(partner.name);

          return (
            <div
              key={partner.id}
              className="p-4 rounded-2xl border border-border-custom bg-white shadow-[0_2px_4px_rgba(0,0,0,0.01)] space-y-3"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-background flex items-center justify-center text-primary shrink-0">
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-main-text">{partner.name}</h4>
                    <span className={cn("px-2 py-0.5 rounded text-[10px] font-semibold border inline-block mt-0.5", typeConfig.colorClass)}>
                      {partner.type}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenEdit(partner)}
                    className="h-8 w-8 p-0 rounded-lg text-secondary-text"
                  >
                    <Edit2 className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeletingPartner(partner)}
                    className="h-8 w-8 p-0 rounded-lg text-secondary-text hover:text-danger-custom"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {(partner.phone || partner.email || partner.address) && (
                <div className="pt-2 border-t border-border-custom/60 space-y-1 text-xs text-secondary-text">
                  {partner.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-secondary-text/60" />
                      <span>{partner.phone}</span>
                    </div>
                  )}
                  {partner.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-secondary-text/60" />
                      <span>{partner.email}</span>
                    </div>
                  )}
                  {partner.address && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-secondary-text/60" />
                      <span>{partner.address}</span>
                    </div>
                  )}
                </div>
              )}

              {partner.note && (
                <div className="text-xs text-secondary-text bg-background p-2.5 rounded-xl flex items-start gap-2">
                  <FileText className="w-3.5 h-3.5 text-secondary-text/60 shrink-0 mt-0.5" />
                  <span>{partner.note}</span>
                </div>
              )}

              {count > 0 && (
                <div className="flex items-center justify-between text-xs pt-2 border-t border-border-custom/60">
                  <span className="text-secondary-text font-medium">{count} khoản nợ liên quan</span>
                  <span className="font-bold text-danger-custom">{formatCurrency(totalAmount)}</span>
                </div>
              )}
            </div>
          );
        })}
        {filteredPartners.length === 0 && (
          <div className="text-center py-10 text-xs text-secondary-text">Không tìm thấy đối tác phù hợp</div>
        )}
      </div>

      {/* Add Partner Modal */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Thêm đối tác mới">
        <form onSubmit={handleCreatePartner} className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-secondary-text">Tên đối tác / Tổ chức *</label>
            <Input
              type="text"
              placeholder="Ví dụ: Vietcombank, Anh Nam, Công ty X..."
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-secondary-text">Phân loại đối tác</label>
            <Select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value as Partner["type"] })}
            >
              {PARTNER_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Số điện thoại</label>
              <Input
                type="text"
                placeholder="Ví dụ: 0912345678"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Email</label>
              <Input
                type="email"
                placeholder="Ví dụ: contact@doitac.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-secondary-text">Địa chỉ</label>
            <Input
              type="text"
              placeholder="Ví dụ: 123 Nguyễn Huệ, Q.1, TP.HCM"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-secondary-text">Ghi chú</label>
            <Input
              type="text"
              placeholder="Ghi chú chi tiết về đối tác..."
              value={formData.note}
              onChange={(e) => setFormData({ ...formData, note: e.target.value })}
            />
          </div>

          <div className="flex gap-3 pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsAddOpen(false)}
              disabled={isSubmitting}
              className="flex-1 rounded-xl font-semibold h-11 text-xs"
            >
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting} className="flex-1 rounded-xl font-semibold h-11 text-xs flex items-center justify-center gap-2">
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Đang lưu đối tác...
                </>
              ) : (
                "Lưu đối tác"
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Partner Modal */}
      <Modal isOpen={isEditOpen && !!editingPartner} onClose={() => setIsEditOpen(false)} title="Chỉnh sửa thông tin đối tác">
        {editingPartner && (
          <form onSubmit={handleUpdatePartner} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Tên đối tác / Tổ chức *</label>
              <Input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Phân loại đối tác</label>
              <Select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as Partner["type"] })}
              >
                {PARTNER_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-secondary-text">Số điện thoại</label>
                <Input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-secondary-text">Email</label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Địa chỉ</label>
              <Input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-secondary-text">Ghi chú</label>
              <Input
                type="text"
                value={formData.note}
                onChange={(e) => setFormData({ ...formData, note: e.target.value })}
              />
            </div>

            <div className="flex gap-3 pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditOpen(false)}
                disabled={isSubmitting}
                className="flex-1 rounded-xl font-semibold h-11 text-xs"
              >
                Hủy
              </Button>
              <Button type="submit" disabled={isSubmitting} className="flex-1 rounded-xl font-semibold h-11 text-xs flex items-center justify-center gap-2">
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Đang lưu thay đổi...
                  </>
                ) : (
                  "Lưu thay đổi"
                )}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Delete Partner Confirmation */}
      <ConfirmDialog
        isOpen={!!deletingPartner}
        onClose={() => setDeletingPartner(null)}
        onConfirm={handleDeletePartner}
        isLoading={isDeleting}
        title="Xóa đối tác?"
        description={`Bạn có chắc muốn xóa đối tác "${deletingPartner?.name}" không? ${
          getLinkedDebtsInfo(deletingPartner?.name || "").count > 0
            ? "Lưu ý: Đối tác này hiện có khoản nợ liên quan."
            : "Thao tác này không thể hoàn tác."
        }`}
        confirmText="Xóa đối tác"
        cancelText="Giữ lại"
        variant="danger"
      />
    </div>
  );
}
