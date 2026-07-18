"use client";

import { useState } from "react";
import Image from "next/image";
import { User, Bell, Shield, Smartphone, Heart, ExternalLink, LogOut, Info, Crown, Award, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { logoutUser, updateUser } from "@/app/actions";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import InstallOnHomeScreenCard from "./InstallOnHomeScreenCard";
import PremiumUpgradeModal from "@/components/shared/PremiumUpgradeModal";
import { cn } from "@/lib/utils";

import { useTab } from "@/components/providers/TabProvider";

export default function SettingsPage() {
  const { user, setUser } = useTab();
  const [profile, setProfile] = useState({
    name: user.name,
    email: user.email,
    avatar: user.avatar,
  });

  const [notifications] = useState({
    budgetAlert: true,
    dailyReminder: true,
    weeklyReport: false,
    debtReminder: true,
  });
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const [showEmailAdminNote, setShowEmailAdminNote] = useState(false);
  const [isPremiumOpen, setIsPremiumOpen] = useState(false);


  const darkMode = false;

  const handleLogout = async () => {
    localStorage.clear();
    sessionStorage.clear();
    await logoutUser();
    window.location.href = "/dang-nhap";
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await updateUser(profile.name);
      setUser(updated);
      alert("Đã cập nhật thông tin cá nhân thành công!");
    } catch (err) {
      console.error("Failed to update profile:", err);
      alert("Lỗi khi cập nhật thông tin cá nhân");
    }
  };


  return (
    <div className="space-y-6 md:space-y-8 animate-fade-in pb-10">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-main-text">Cài đặt ứng dụng</h2>
        <p className="text-xs text-secondary-text">Cấu hình hồ sơ và tùy chọn hiển thị</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left side: Profile configuration */}
        <div className="lg:col-span-7 space-y-6">
          {/* Account Tier Card */}
          <div className={cn(
            "p-5 md:p-6 rounded-2xl border relative overflow-hidden shadow-[0_2px_8px_rgba(0,0,0,0.01)]",
            user.tier === "pro" 
              ? "border-amber-250 bg-gradient-to-br from-white to-amber-50/10" 
              : "border-border-custom bg-white"
          )}>
            {user.tier === "pro" && (
              <div className="absolute -right-6 -top-6 w-16 h-16 rounded-full bg-amber-500/5 blur-xl pointer-events-none" />
            )}
            <h3 className="font-bold text-sm md:text-base text-main-text mb-4 flex items-center gap-2">
              <Crown className={cn("w-5 h-5", user.tier === "pro" ? "text-amber-500 fill-amber-500" : "text-secondary-text")} />
              Cấp độ tài khoản
            </h3>

            {user.tier === "pro" ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-amber-100 text-amber-600 border border-amber-200">
                    <Crown className="w-5 h-5 fill-amber-500" />
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-amber-700 uppercase tracking-wider">HTGo PRO</span>
                    <span className="text-[10px] text-success-custom font-semibold flex items-center gap-1">Đang hoạt động • Toàn quyền sử dụng</span>
                  </div>
                </div>
                <p className="text-xs text-secondary-text leading-relaxed">
                  Cảm ơn bạn đã nâng cấp lên Hạng PRO! Tài khoản của bạn hiện không còn bất kỳ giới hạn nào về ghi chép chi tiêu, ngân sách hay nợ nần, đồng thời toàn bộ phân tích Quý/Năm đã được mở khóa.
                </p>

              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gray-105 text-secondary-text border border-border-custom">
                    <Award className="w-5 h-5 text-secondary-text" />
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-main-text uppercase tracking-wider">Tài khoản thường</span>
                    <span className="text-[10px] text-secondary-text">Bị giới hạn tính năng ghi chép & báo cáo</span>
                  </div>
                </div>
                <p className="text-xs text-secondary-text leading-relaxed">
                  Tài khoản thường bị giới hạn tối đa 30 giao dịch/tháng, 3 ngân sách/tháng, 3 khoản nợ và không xem được báo cáo dài hạn.
                </p>
                <Button 
                  onClick={() => setIsPremiumOpen(true)}
                  className="w-full h-10 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-bold text-xs border-none shadow-md cursor-pointer transition-all active:scale-98 flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4 fill-amber-300 animate-pulse" />
                  Nâng cấp lên PRO miễn phí
                </Button>
              </div>
            )}
          </div>

          {/* Profile Card */}
          <div className="p-5 md:p-6 rounded-2xl border border-border-custom bg-white shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
            <h3 className="font-bold text-sm md:text-base text-main-text mb-5 flex items-center gap-2">
              <User className="w-5 h-5 text-primary" />
              Thông tin cá nhân
            </h3>
            
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="flex flex-col sm:flex-row items-center gap-5 pb-2">
                <Image
                  src={profile.avatar}
                  alt={profile.name}
                  width={80}
                  height={80}
                  unoptimized
                  className="w-20 h-20 rounded-2xl object-cover border border-border-custom shadow-inner"
                />
                <div className="text-center sm:text-left space-y-1">
                  <Button type="button" variant="outline" className="h-9 text-xs rounded-xl px-4 font-semibold">
                    Thay ảnh đại diện
                  </Button>
                  <p className="text-[10px] text-secondary-text">Định dạng JPG, PNG. Tối đa 2MB.</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-secondary-text">Họ và tên</label>
                <Input
                  type="text"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-secondary-text" htmlFor="profile-email">
                    Địa chỉ email
                  </label>
                  <button
                    type="button"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-full text-secondary-text transition-colors hover:bg-primary-light hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                    aria-label="Xem ghi chú đổi email"
                    title="Xem ghi chú đổi email"
                    onClick={() => setShowEmailAdminNote((current) => !current)}
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </div>
                <Input
                  id="profile-email"
                  type="email"
                  value={profile.email}
                  disabled
                  readOnly
                  className="cursor-not-allowed bg-gray-50 text-secondary-text"
                  required
                />
                {showEmailAdminNote && (
                  <p className="rounded-lg border border-primary/15 bg-primary-light px-3 py-2 text-[10px] font-medium leading-relaxed text-primary">
                    Muốn đổi email, vui lòng liên hệ admin để được hỗ trợ.
                  </p>
                )}
              </div>

              <div className="pt-2">
                <Button type="submit" className="w-full sm:w-auto text-xs h-10 px-6 font-semibold">
                  Lưu thay đổi
                </Button>
              </div>
            </form>
          </div>

          {/* Preferences Settings */}
          <div className="p-5 md:p-6 rounded-2xl border border-border-custom bg-white shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
            <h3 className="font-bold text-sm md:text-base text-main-text mb-5 flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              Tùy chọn hiển thị
            </h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between py-1">
                <div>
                  <span className="block text-xs font-bold text-main-text">Chế độ tối (Dark Mode)</span>
                  <span className="block text-[10px] text-secondary-text">Chuyển sang giao diện nền tối (Chưa khả dụng trong phiên bản này)</span>
                </div>
                <input
                  type="checkbox"
                  checked={darkMode}
                  disabled
                  className="w-9 h-5 bg-gray-200 checked:bg-primary rounded-full appearance-none relative before:content-[''] before:absolute before:h-4 before:w-4 before:bg-white before:rounded-full before:top-0.5 before:left-0.5 checked:before:translate-x-4 before:transition-transform cursor-not-allowed opacity-50"
                />
              </div>
              <div className="flex items-center justify-between py-1 border-t border-border-custom/55 pt-4">
                <div>
                  <span className="block text-xs font-bold text-main-text">Đơn vị tiền tệ chính</span>
                  <span className="block text-[10px] text-secondary-text font-medium">Việt Nam Đồng (VND - đ)</span>
                </div>
                <span className="text-xs font-bold text-primary bg-primary-light px-2.5 py-1 rounded-lg">VND</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right side: Notifications & App details */}
        <div className="lg:col-span-5 space-y-6">
          {/* Notifications Card */}
          <div className="p-5 md:p-6 rounded-2xl border border-border-custom bg-white shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
            <h3 className="font-bold text-sm md:text-base text-main-text mb-5 flex items-center gap-2">
              <Bell className="w-5 h-5 text-primary" />
              Thông báo nhắc nhở
            </h3>

            <div className="space-y-4">
              {/* Alert 1 */}
              <div className="flex items-center justify-between py-1">
                <div>
                  <span className="block text-xs font-bold text-main-text">Cảnh báo vượt ngân sách</span>
                  <span className="block text-[10px] text-secondary-text">Thông báo khi chi tiêu danh mục vượt 85% hạn mức</span>
                </div>
                <input
                  type="checkbox"
                  checked={notifications.budgetAlert}
                  disabled
                  readOnly
                  className="w-9 h-5 bg-gray-200 checked:bg-primary rounded-full appearance-none relative before:content-[''] before:absolute before:h-4 before:w-4 before:bg-white before:rounded-full before:top-0.5 before:left-0.5 checked:before:translate-x-4 before:transition-transform cursor-not-allowed opacity-50"
                />
              </div>

              {/* Alert 2 */}
              <div className="flex items-center justify-between py-1 border-t border-border-custom/50 pt-4">
                <div>
                  <span className="block text-xs font-bold text-main-text">Nhắc nhở ghi chép hàng ngày</span>
                  <span className="block text-[10px] text-secondary-text">Nhắc nhở vào lúc 21:00 hàng tối</span>
                </div>
                <input
                  type="checkbox"
                  checked={notifications.dailyReminder}
                  disabled
                  readOnly
                  className="w-9 h-5 bg-gray-200 checked:bg-primary rounded-full appearance-none relative before:content-[''] before:absolute before:h-4 before:w-4 before:bg-white before:rounded-full before:top-0.5 before:left-0.5 checked:before:translate-x-4 before:transition-transform cursor-not-allowed opacity-50"
                />
              </div>

              {/* Alert 3 */}
              <div className="flex items-center justify-between py-1 border-t border-border-custom/50 pt-4">
                <div>
                  <span className="block text-xs font-bold text-main-text">Nhắc nhở hạn nợ</span>
                  <span className="block text-[10px] text-secondary-text font-medium">Báo trước 3 ngày khi đến hạn phải thu/trả</span>
                </div>
                <input
                  type="checkbox"
                  checked={notifications.debtReminder}
                  disabled
                  readOnly
                  className="w-9 h-5 bg-gray-200 checked:bg-primary rounded-full appearance-none relative before:content-[''] before:absolute before:h-4 before:w-4 before:bg-white before:rounded-full before:top-0.5 before:left-0.5 checked:before:translate-x-4 before:transition-transform cursor-not-allowed opacity-50"
                />
              </div>
            </div>
          </div>

          <InstallOnHomeScreenCard />

          {/* App Info Card */}
          <div className="p-5 md:p-6 rounded-2xl border border-border-custom bg-white shadow-[0_2px_8px_rgba(0,0,0,0.01)] space-y-4">
            <h3 className="font-bold text-sm md:text-base text-main-text flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-primary" />
              Thông tin phiên bản
            </h3>
            
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1">
                <span className="text-secondary-text font-medium">Ứng dụng:</span>
                <span className="font-bold text-main-text">HTGo Money Web App</span>
              </div>
              <div className="flex justify-between py-1 border-t border-border-custom/50 pt-2">
                <span className="text-secondary-text font-medium">Phiên bản:</span>
                <span className="font-bold text-main-text">0.0.2 Beta</span>
              </div>
              <div className="flex justify-between py-1 border-t border-border-custom/50 pt-2">
                <span className="text-secondary-text font-medium">PWA:</span>
                <span className="font-bold text-main-text">Enabled</span>
              </div>
              <div className="flex justify-between py-1 border-t border-border-custom/50 pt-2">
                <span className="text-secondary-text font-medium">Nhà phát triển:</span>
                <span className="font-bold text-primary flex items-center gap-1">
                  HTGo Team <Heart className="w-3 h-3 text-danger-custom fill-danger-custom" />
                </span>
              </div>
            </div>

            <div className="pt-2">
              <Button variant="outline" className="w-full text-xs h-10 font-semibold flex items-center justify-center gap-1.5">
                Xem Điều khoản sử dụng
                <ExternalLink className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          {/* Account Actions Card */}
          <div className="p-5 md:p-6 rounded-2xl border border-border-custom bg-white shadow-[0_2px_8px_rgba(0,0,0,0.01)] space-y-4">
            <h3 className="font-bold text-sm md:text-base text-main-text flex items-center gap-2">
              <LogOut className="w-5 h-5 text-danger-custom" />
              Tài khoản
            </h3>

            <div className="flex flex-col gap-3">
              <p className="text-xs leading-relaxed text-secondary-text">
                Đăng xuất khỏi thiết bị hiện tại và quay về màn hình chính.
              </p>
              <Button
                type="button"
                variant="destructive"
                className="w-full text-xs h-10 font-semibold"
                onClick={() => setIsLogoutOpen(true)}
              >
                <LogOut className="w-4 h-4" />
                Đăng xuất
              </Button>
            </div>
          </div>
        </div>

      </div>

      <ConfirmDialog
        isOpen={isLogoutOpen}
        onClose={() => setIsLogoutOpen(false)}
        onConfirm={handleLogout}
        title="Đăng xuất"
        description="Bạn có chắc chắn muốn đăng xuất khỏi HTGo Money trên thiết bị này?"
        confirmText="Đăng xuất"
        cancelText="Ở lại"
        variant="danger"
      />

      <PremiumUpgradeModal
        isOpen={isPremiumOpen}
        onClose={() => setIsPremiumOpen(false)}
      />
    </div>
  );
}
