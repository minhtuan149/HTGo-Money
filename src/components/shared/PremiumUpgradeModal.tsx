"use client";

import React, { useState } from "react";
import { Check, Sparkles, Crown } from "lucide-react";
import Modal from "./Modal";
import { Button } from "@/components/ui/button";
import { useTab } from "@/components/providers/TabProvider";
import { updateUserTier } from "@/app/actions";

interface PremiumUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function PremiumUpgradeModal({ isOpen, onClose }: PremiumUpgradeModalProps) {
  const { setUser } = useTab();
  const [loading, setLoading] = useState(false);

  const handleUpgrade = async () => {
    setLoading(true);
    try {
      const updatedUser = await updateUserTier("pro");
      setUser(updatedUser);
      alert("🎉 Chúc mừng! Bạn đã nâng cấp thành công lên Tài khoản PRO.");
      onClose();
    } catch (error) {
      console.error(error);
      alert("Lỗi khi nâng cấp tài khoản.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Nâng cấp tài khoản">
      <div className="space-y-6 py-2 text-center">
        {/* Header Icon */}
        <div className="flex justify-center">
          <div className="relative flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-100 to-yellow-200 border border-amber-300 text-amber-600 shadow-md">
            <Crown className="w-9 h-9 fill-amber-500 stroke-[1.8]" />
            <Sparkles className="absolute -top-1 -right-1 w-5 h-5 text-amber-500 fill-amber-300" />
          </div>
        </div>

        {/* Title */}
        <div className="space-y-1">
          <h4 className="text-base font-bold text-main-text">Trải nghiệm HTGo PRO</h4>
          <p className="text-xs text-secondary-text px-4 leading-relaxed">
            Bứt phá mọi giới hạn quản lý chi tiêu với các tính năng độc quyền và phân tích tài chính chuyên sâu.
          </p>
        </div>

        {/* Comparison Table */}
        <div className="border border-border-custom rounded-2xl overflow-hidden bg-[#F4FBF6]/30 text-left">
          {/* Header Row */}
          <div className="grid grid-cols-12 border-b border-border-custom bg-white/70 px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-secondary-text">
            <div className="col-span-6">Tính năng</div>
            <div className="col-span-3 text-center">Thường</div>
            <div className="col-span-3 text-center text-amber-600 font-extrabold">PRO</div>
          </div>

          {/* Rows */}
          <div className="divide-y divide-border-custom text-xs">
            {/* Row 1 */}
            <div className="grid grid-cols-12 px-4 py-3 items-center">
              <div className="col-span-6 font-semibold text-main-text">Giới hạn giao dịch</div>
              <div className="col-span-3 text-center text-secondary-text">30/tháng</div>
              <div className="col-span-3 text-center font-bold text-success-custom">Vô hạn</div>
            </div>
            {/* Row 2 */}
            <div className="grid grid-cols-12 px-4 py-3 items-center">
              <div className="col-span-6 font-semibold text-main-text">Giới hạn ngân sách</div>
              <div className="col-span-3 text-center text-secondary-text">3 danh mục</div>
              <div className="col-span-3 text-center font-bold text-success-custom">Vô hạn</div>
            </div>
            {/* Row 3 */}
            <div className="grid grid-cols-12 px-4 py-3 items-center">
              <div className="col-span-6 font-semibold text-main-text">Khoản nợ & Hợp đồng</div>
              <div className="col-span-3 text-center text-secondary-text">Tối đa 3 khoản</div>
              <div className="col-span-3 text-center font-bold text-success-custom">Vô hạn</div>
            </div>
            {/* Row 4 */}
            <div className="grid grid-cols-12 px-4 py-3 items-center">
              <div className="col-span-6 font-semibold text-main-text">Báo cáo & Phân tích</div>
              <div className="col-span-3 text-center text-secondary-text">Tuần/Tháng</div>
              <div className="col-span-3 text-center font-bold text-success-custom">Quý/Năm</div>
            </div>
          </div>
        </div>

        {/* Pricing / CTA */}
        <div className="bg-amber-50 border border-amber-100 rounded-xl p-3.5 flex items-center justify-between">
          <div className="text-left">
            <span className="block text-[10px] text-amber-800 font-bold uppercase tracking-wider">Ưu đãi dùng thử</span>
            <span className="text-sm font-extrabold text-amber-700">Miễn phí kích hoạt</span>
          </div>
          <span className="text-[10px] text-amber-700/80 font-medium line-through">49.000 đ/tháng</span>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-2 pt-2">
          <Button
            onClick={handleUpgrade}
            disabled={loading}
            className="w-full h-11 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-bold text-xs shadow-md border-none cursor-pointer active:scale-98 transition-all duration-150"
          >
            {loading ? "Đang kích hoạt..." : "Nâng cấp lên PRO ngay"}
          </Button>
          <Button
            variant="ghost"
            onClick={onClose}
            className="text-xs text-secondary-text hover:text-main-text h-9 rounded-xl font-medium"
          >
            Đóng, trải nghiệm sau
          </Button>
        </div>
      </div>
    </Modal>
  );
}
