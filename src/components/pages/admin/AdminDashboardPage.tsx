"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { 
  Shield, 
  Users, 
  Wallet, 
  ArrowLeft, 
  Search, 
  Trash2, 
  UserCheck, 
  Crown, 
  Award,
  TrendingUp,
  Calendar,
  X
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TextDropdown } from "@/components/ui/text-dropdown";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import { formatCurrency } from "@/lib/utils";
import { 
  AdminStats, 
  AdminUserListItem,
  adminUpdateUserTier,
  adminUpdateUserRole,
  adminDeleteUser
} from "@/app/actions";
import { User } from "@/types";
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  AreaChart,
  Area,
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip
} from "recharts";

interface AdminDashboardPageProps {
  initialStats: AdminStats;
  initialUsers: AdminUserListItem[];
  user: User;
}

const TIER_OPTIONS = [
  { value: "all", label: "Tất cả hạng" },
  { value: "regular", label: "Tài khoản thường" },
  { value: "pro", label: "Tài khoản PRO" },
];

const ROLE_OPTIONS = [
  { value: "all", label: "Tất cả vai trò" },
  { value: "user", label: "Người dùng" },
  { value: "admin", label: "Quản trị viên" },
];

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function isTierFilter(value: string): value is "all" | "regular" | "pro" {
  return value === "all" || value === "regular" || value === "pro";
}

function isRoleFilter(value: string): value is "all" | "user" | "admin" {
  return value === "all" || value === "user" || value === "admin";
}

export default function AdminDashboardPage({ 
  initialStats, 
  initialUsers,
  user 
}: AdminDashboardPageProps) {
  const [stats, setStats] = useState<AdminStats>(initialStats);
  const [users, setUsers] = useState<AdminUserListItem[]>(initialUsers);
  const [activeTab, setActiveTab] = useState<"stats" | "accounts">("stats");
  
  // Search & filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [tierFilter, setTierFilter] = useState<"all" | "regular" | "pro">("all");
  const [roleFilter, setRoleFilter] = useState<"all" | "user" | "admin">("all");

  // Loading/Transition states
  const [isPending, startTransition] = useTransition();

  // Action states for Modals
  const [confirmDelete, setConfirmDelete] = useState<{ isOpen: boolean; userId: string; userName: string }>({
    isOpen: false,
    userId: "",
    userName: ""
  });
  
  const [confirmRole, setConfirmRole] = useState<{ isOpen: boolean; userId: string; userName: string; newRole: "user" | "admin" }>({
    isOpen: false,
    userId: "",
    userName: "",
    newRole: "user"
  });

  // Filtering users logic
  const filteredUsers = users.filter((u) => {
    const matchesSearch = 
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      u.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTier = tierFilter === "all" || u.tier === tierFilter;
    const matchesRole = roleFilter === "all" || u.role === roleFilter;
    return matchesSearch && matchesTier && matchesRole;
  });

  // Action handlers
  const handleUpdateTier = async (userId: string, currentTier: "regular" | "pro") => {
    const newTier = currentTier === "pro" ? "regular" : "pro";
    startTransition(async () => {
      try {
        await adminUpdateUserTier(userId, newTier);
        // Update local state
        setUsers(prev => 
          prev.map(u => u.id === userId ? { ...u, tier: newTier } : u)
        );
        // Update local stats
        setStats(prev => {
          const proDiff = newTier === "pro" ? 1 : -1;
          const regDiff = newTier === "regular" ? 1 : -1;
          return {
            ...prev,
            proUsers: prev.proUsers + proDiff,
            regularUsers: prev.regularUsers + regDiff,
            tierDistribution: prev.tierDistribution.map(item => {
              if (item.name === "Tài khoản PRO") return { ...item, value: item.value + proDiff };
              if (item.name === "Tài khoản thường") return { ...item, value: item.value + regDiff };
              return item;
            })
          };
        });
      } catch (err: unknown) {
        alert(getErrorMessage(err, "Lỗi khi cập nhật hạng tài khoản"));
      }
    });
  };

  const handleUpdateRole = async () => {
    const { userId, newRole } = confirmRole;
    startTransition(async () => {
      try {
        await adminUpdateUserRole(userId, newRole);
        setUsers(prev => 
          prev.map(u => u.id === userId ? { ...u, role: newRole } : u)
        );
        setStats(prev => ({
          ...prev,
          adminUsers: prev.adminUsers + (newRole === "admin" ? 1 : -1)
        }));
      } catch (err: unknown) {
        alert(getErrorMessage(err, "Lỗi khi cập nhật vai trò"));
      }
    });
  };

  const handleDeleteUser = async () => {
    const { userId } = confirmDelete;
    startTransition(async () => {
      try {
        await adminDeleteUser(userId);
        // Find deleted user to subtract stats
        const deletedUser = users.find(u => u.id === userId);
        setUsers(prev => prev.filter(u => u.id !== userId));
        
        if (deletedUser) {
          setStats(prev => {
            const isPro = deletedUser.tier === "pro";
            const isAdmin = deletedUser.role === "admin";
            return {
              ...prev,
              totalUsers: Math.max(0, prev.totalUsers - 1),
              proUsers: Math.max(0, prev.proUsers - (isPro ? 1 : 0)),
              regularUsers: Math.max(0, prev.regularUsers - (!isPro ? 1 : 0)),
              adminUsers: Math.max(0, prev.adminUsers - (isAdmin ? 1 : 0)),
              totalTransactions: Math.max(0, prev.totalTransactions - deletedUser.transactionCount),
              totalIncome: Math.max(0, prev.totalIncome - deletedUser.totalIncome),
              totalExpense: Math.max(0, prev.totalExpense - deletedUser.totalExpense),
              tierDistribution: prev.tierDistribution.map(item => {
                if (isPro && item.name === "Tài khoản PRO") return { ...item, value: Math.max(0, item.value - 1) };
                if (!isPro && item.name === "Tài khoản thường") return { ...item, value: Math.max(0, item.value - 1) };
                return item;
              })
            };
          });
        }
      } catch (err: unknown) {
        alert(getErrorMessage(err, "Lỗi khi xóa người dùng"));
      }
    });
  };

  return (
    <div className="relative flex flex-col min-h-screen bg-[#F7F9F8] font-sans antialiased text-[#26332B]">
      
      {/* Background patterns */}
      <div className="absolute top-0 left-0 w-full h-[320px] bg-gradient-to-b from-[#E8F5E9] via-[#E8F5E9]/50 to-transparent pointer-events-none -z-10" />

      {/* Admin Navbar */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-[#E2ECE5] shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div className="max-w-[1400px] mx-auto px-4 md:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button 
              variant="outline" 
              size="icon" 
              className="rounded-xl border-[#E2ECE5] bg-white h-10 w-10 text-secondary-text hover:text-main-text shadow-sm"
              onClick={() => window.location.href = "/"}
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-base md:text-lg font-extrabold text-[#26332B] flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                HTGo Admin Panel
              </h1>
              <p className="text-[11px] text-secondary-text">Thống kê hệ thống & Quản lý tài khoản</p>
            </div>
          </div>

          {/* Admin Avatar Profile */}
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <span className="block text-xs font-bold text-[#26332B]">{user.name}</span>
              <span className="inline-flex items-center gap-1 text-[9px] font-bold text-primary bg-[#E8F5E9] px-2 py-0.5 rounded-full uppercase tracking-wider">
                Admin
              </span>
            </div>
            {user.avatar ? (
              <Image
                src={user.avatar}
                alt={user.name}
                width={40}
                height={40}
                unoptimized
                className="w-10 h-10 rounded-full border border-primary/20 object-cover shadow-sm bg-white"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-primary-light text-primary flex items-center justify-center font-bold text-sm shadow-sm border border-primary/20">
                {user.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 md:px-8 py-8 space-y-8">
        
        {/* Navigation Tabs */}
        <div className="flex border-b border-[#E2ECE5] gap-6">
          <button
            onClick={() => setActiveTab("stats")}
            className={`pb-4 text-sm font-semibold transition-all relative outline-none border-none cursor-pointer ${
              activeTab === "stats" 
                ? "text-primary" 
                : "text-secondary-text hover:text-main-text"
            }`}
          >
            <span className="flex items-center gap-2">
              <TrendingUp className="w-4.5 h-4.5" />
              Thống kê hệ thống
            </span>
            {activeTab === "stats" && (
              <div className="absolute bottom-0 left-0 right-0 h-0.75 bg-primary rounded-full animate-fade-in" />
            )}
          </button>
          
          <button
            onClick={() => setActiveTab("accounts")}
            className={`pb-4 text-sm font-semibold transition-all relative outline-none border-none cursor-pointer ${
              activeTab === "accounts" 
                ? "text-primary" 
                : "text-secondary-text hover:text-main-text"
            }`}
          >
            <span className="flex items-center gap-2">
              <Users className="w-4.5 h-4.5" />
              Quản lý tài khoản
            </span>
            {activeTab === "accounts" && (
              <div className="absolute bottom-0 left-0 right-0 h-0.75 bg-primary rounded-full animate-fade-in" />
            )}
          </button>
        </div>

        {/* Tab 1: Statistics */}
        {activeTab === "stats" && (
          <div className="space-y-8 animate-fade-in">
            
            {/* KPI Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              
              {/* Total Users */}
              <div className="bg-white p-6 rounded-2xl border border-[#E2ECE5] shadow-[0_2px_8px_rgba(0,0,0,0.01)] relative overflow-hidden group">
                <div className="absolute -right-4 -bottom-4 w-20 h-20 bg-primary/5 rounded-full blur-xl group-hover:bg-primary/10 transition-colors duration-300" />
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-semibold text-secondary-text">Tổng người dùng</span>
                  <div className="w-8 h-8 rounded-lg bg-primary-light flex items-center justify-center text-primary">
                    <Users className="w-4.5 h-4.5" />
                  </div>
                </div>
                <div className="space-y-1">
                  <h3 className="text-2xl font-bold tracking-tight">{stats.totalUsers}</h3>
                  <div className="flex items-center gap-3 text-[10px] text-secondary-text">
                    <span className="flex items-center gap-1 font-semibold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">
                      PRO: {stats.proUsers}
                    </span>
                    <span className="flex items-center gap-1 font-semibold text-gray-600 bg-gray-50 px-1.5 py-0.5 rounded">
                      Thường: {stats.regularUsers}
                    </span>
                  </div>
                </div>
              </div>

              {/* Total Transactions */}
              <div className="bg-white p-6 rounded-2xl border border-[#E2ECE5] shadow-[0_2px_8px_rgba(0,0,0,0.01)] relative overflow-hidden group">
                <div className="absolute -right-4 -bottom-4 w-20 h-20 bg-blue-500/5 rounded-full blur-xl group-hover:bg-blue-500/10 transition-colors duration-300" />
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-semibold text-secondary-text">Ghi chép giao dịch</span>
                  <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-500">
                    <Wallet className="w-4.5 h-4.5" />
                  </div>
                </div>
                <div className="space-y-1">
                  <h3 className="text-2xl font-bold tracking-tight">{stats.totalTransactions}</h3>
                  <p className="text-[10px] text-secondary-text font-medium">
                    Trung bình: <span className="font-bold text-[#26332B]">{stats.averageTransactionsPerUser}</span> giao dịch/user
                  </p>
                </div>
              </div>

              {/* Total Income Vol */}
              <div className="bg-white p-6 rounded-2xl border border-[#E2ECE5] shadow-[0_2px_8px_rgba(0,0,0,0.01)] relative overflow-hidden group">
                <div className="absolute -right-4 -bottom-4 w-20 h-20 bg-success-custom/5 rounded-full blur-xl group-hover:bg-success-custom/10 transition-colors duration-300" />
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-semibold text-secondary-text">Tổng thu nhập hệ thống</span>
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-success-custom">
                    <Award className="w-4.5 h-4.5" />
                  </div>
                </div>
                <div className="space-y-1">
                  <h3 className="text-xl font-bold text-success-custom truncate">
                    {formatCurrency(stats.totalIncome)}
                  </h3>
                  <p className="text-[10px] text-secondary-text font-medium">Toàn bộ dòng tiền dương ghi nhận</p>
                </div>
              </div>

              {/* Total Expense Vol */}
              <div className="bg-white p-6 rounded-2xl border border-[#E2ECE5] shadow-[0_2px_8px_rgba(0,0,0,0.01)] relative overflow-hidden group">
                <div className="absolute -right-4 -bottom-4 w-20 h-20 bg-danger-custom/5 rounded-full blur-xl group-hover:bg-danger-custom/10 transition-colors duration-300" />
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-semibold text-secondary-text">Tổng chi tiêu hệ thống</span>
                  <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center text-danger-custom">
                    <Trash2 className="w-4.5 h-4.5" />
                  </div>
                </div>
                <div className="space-y-1">
                  <h3 className="text-xl font-bold text-danger-custom truncate">
                    {formatCurrency(stats.totalExpense)}
                  </h3>
                  <p className="text-[10px] text-secondary-text font-medium">Toàn bộ dòng tiền âm chi ra</p>
                </div>
              </div>

            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* PRO Revenue Over Time */}
              <div className="bg-white p-5 md:p-6 rounded-2xl border border-[#E2ECE5] shadow-[0_2px_8px_rgba(0,0,0,0.01)] lg:col-span-2 space-y-4">
                <div>
                  <h4 className="font-bold text-sm text-[#26332B] flex items-center gap-2">
                    <Crown className="w-4.5 h-4.5 text-primary" />
                    Doanh thu PRO toàn hệ thống
                  </h4>
                  <p className="text-[10px] text-secondary-text">Doanh thu định kỳ hàng tháng từ gói PRO (49.000 đ/tháng)</p>
                </div>
                <div className="h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats.proRevenueTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4CAF7D" stopOpacity={0.2}/>
                          <stop offset="95%" stopColor="#4CAF7D" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#F1F3F2" />
                      <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#6B7C70" }} />
                      <YAxis tick={{ fontSize: 10, fill: "#6B7C70" }} tickFormatter={(v) => v >= 1000 ? `${(v/1000).toLocaleString()}k` : v} />
                      <Tooltip 
                        formatter={(value, name) => {
                          if (name === "revenue") return [formatCurrency(Number(value)), "Doanh thu"];
                          if (name === "usersCount") return [`${value} người dùng`, "Số tài khoản PRO"];
                          return [value, name];
                        }}
                        contentStyle={{ borderRadius: "12px", border: "1px solid #E2ECE5", fontSize: "11px" }} 
                      />
                      <Area type="monotone" dataKey="revenue" name="revenue" stroke="#4CAF7D" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRevenue)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* User Tier distribution */}
              <div className="bg-white p-5 md:p-6 rounded-2xl border border-[#E2ECE5] shadow-[0_2px_8px_rgba(0,0,0,0.01)] space-y-4 flex flex-col">
                <div>
                  <h4 className="font-bold text-sm text-[#26332B] flex items-center gap-2">
                    <Crown className="w-4.5 h-4.5 text-amber-500 fill-amber-500" />
                    Phân bổ hạng tài khoản
                  </h4>
                  <p className="text-[10px] text-secondary-text">Tỷ lệ người dùng PRO so với thường</p>
                </div>
                <div className="flex-1 flex flex-col items-center justify-center">
                  <div className="h-[180px] w-full relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats.tierDistribution}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {stats.tierDistribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #E2ECE5", fontSize: "11px" }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-xl font-bold">{stats.totalUsers}</span>
                      <span className="text-[9px] uppercase tracking-wider text-secondary-text font-bold">Người dùng</span>
                    </div>
                  </div>
                  
                  {/* Legend Indicators */}
                  <div className="w-full grid grid-cols-2 gap-2 text-xs pt-4 border-t border-[#F1F3F2]">
                    {stats.tierDistribution.map((item, idx) => (
                      <div key={idx} className="flex flex-col items-center justify-center p-2 rounded-xl bg-gray-50/50">
                        <span className="text-[10px] text-secondary-text flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: item.color }} />
                          {item.name}
                        </span>
                        <span className="font-bold text-[#26332B] mt-0.5">
                          {item.value} ({stats.totalUsers > 0 ? Math.round((item.value / stats.totalUsers) * 100) : 0}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

            </div>

            {/* Monthly Registration trends */}
            <div className="bg-white p-5 md:p-6 rounded-2xl border border-[#E2ECE5] shadow-[0_2px_8px_rgba(0,0,0,0.01)] space-y-4">
              <div>
                <h4 className="font-bold text-sm text-[#26332B] flex items-center gap-2">
                  <Calendar className="w-4.5 h-4.5 text-primary" />
                  Tăng trưởng tài khoản đăng ký mới
                </h4>
                <p className="text-[10px] text-secondary-text">Thống kê tài khoản đăng ký mới trong vòng 6 tháng qua</p>
              </div>
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={stats.registrationTrend} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F3F2" />
                    <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#6B7C70" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#6B7C70" }} />
                    <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #E2ECE5", fontSize: "11px" }} />
                    <Line type="monotone" dataKey="count" name="Số đăng ký mới" stroke="#4CAF7D" strokeWidth={2.5} activeDot={{ r: 6 }} dot={{ strokeWidth: 2, r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>
        )}

        {/* Tab 2: Account Management */}
        {activeTab === "accounts" && (
          <div className="space-y-6 animate-fade-in">
            
            {/* Filter Panel */}
            <div className="bg-white p-5 md:p-6 rounded-2xl border border-[#E2ECE5] shadow-[0_2px_8px_rgba(0,0,0,0.01)] space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                
                {/* Search Input */}
                <div className="relative">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-text/60" />
                  <Input
                    type="text"
                    placeholder="Tìm theo tên, email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 rounded-xl"
                  />
                  {searchTerm && (
                    <button 
                      onClick={() => setSearchTerm("")} 
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-secondary-text hover:text-main-text bg-transparent border-none outline-none cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Tier Filter */}
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-xs font-semibold text-secondary-text shrink-0">Hạng:</span>
                  <TextDropdown
                    options={TIER_OPTIONS}
                    value={tierFilter}
                    onChange={(val) => {
                      if (isTierFilter(val)) setTierFilter(val);
                    }}
                    wrapperClassName="flex-1"
                    className="text-xs font-semibold"
                  />
                </div>

                {/* Role Filter */}
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-xs font-semibold text-secondary-text shrink-0">Vai trò:</span>
                  <TextDropdown
                    options={ROLE_OPTIONS}
                    value={roleFilter}
                    onChange={(val) => {
                      if (isRoleFilter(val)) setRoleFilter(val);
                    }}
                    wrapperClassName="flex-1"
                    className="text-xs font-semibold"
                  />
                </div>

              </div>

              {/* Statistics for results */}
              <div className="flex justify-between items-center text-xs text-secondary-text pt-2 border-t border-[#F1F3F2]">
                <span>
                  Tìm thấy <span className="font-bold text-[#26332B]">{filteredUsers.length}</span> người dùng
                </span>
                {isPending && (
                  <span className="text-[10px] text-primary font-semibold animate-pulse">Đang cập nhật...</span>
                )}
              </div>
            </div>

            {/* Users Data Table */}
            <div className="bg-white rounded-2xl border border-[#E2ECE5] shadow-[0_2px_8px_rgba(0,0,0,0.01)] overflow-hidden">
              
              {/* Desktop Table View */}
              <div className="overflow-x-auto min-w-full hidden lg:block">
                <table className="min-w-full divide-y divide-[#E2ECE5]">
                  <thead className="bg-[#F7F9F8]">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-bold text-secondary-text uppercase tracking-wider">Người dùng</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-secondary-text uppercase tracking-wider">Hạng tài khoản</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-secondary-text uppercase tracking-wider">Vai trò</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-secondary-text uppercase tracking-wider">Tham gia</th>
                      <th className="px-6 py-4 text-right text-xs font-bold text-secondary-text uppercase tracking-wider">Hoạt động</th>
                      <th className="px-6 py-4 text-right text-xs font-bold text-secondary-text uppercase tracking-wider">Giao dịch thu/chi</th>
                      <th className="px-6 py-4 text-center text-xs font-bold text-secondary-text uppercase tracking-wider">Hành động</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2ECE5] bg-white">
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-6 py-12 text-center text-xs text-secondary-text font-medium">
                          Không tìm thấy tài khoản người dùng nào khớp điều kiện lọc.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => {
                        const isSelf = u.id === user.id;
                        return (
                          <tr key={u.id} className="hover:bg-gray-50/50 transition-colors">
                            {/* Profile cell */}
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center gap-3">
                                <Image
                                  src={u.avatar}
                                  alt={u.name}
                                  width={36}
                                  height={36}
                                  unoptimized
                                  className="w-9 h-9 rounded-full border border-gray-100 object-cover shadow-sm bg-white"
                                />
                                <div>
                                  <span className="block text-xs font-bold text-[#26332B] flex items-center gap-1.5">
                                    {u.name}
                                    {isSelf && (
                                      <span className="inline-flex items-center px-1.5 py-0.2 bg-[#F1F3F2] text-gray-500 rounded text-[9px] font-bold">
                                        Bạn
                                      </span>
                                    )}
                                  </span>
                                  <span className="block text-[10px] text-secondary-text/80 font-medium">{u.email}</span>
                                </div>
                              </div>
                            </td>

                            {/* Tier Badge */}
                            <td className="px-6 py-4 whitespace-nowrap">
                              {u.tier === "pro" ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.75 rounded-full bg-amber-50 text-amber-700 text-[10px] font-bold border border-amber-100">
                                  <Crown className="w-3 h-3 fill-amber-500 text-amber-500" />
                                  PRO
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2.5 py-0.75 rounded-full bg-gray-50 text-gray-600 text-[10px] font-medium border border-gray-200">
                                  Thường
                                </span>
                              )}
                            </td>

                            {/* Role Badge */}
                            <td className="px-6 py-4 whitespace-nowrap">
                              {u.role === "admin" ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.75 rounded-full bg-purple-50 text-purple-700 text-[10px] font-bold border border-purple-100">
                                  <Shield className="w-3 h-3 text-purple-500" />
                                  Admin
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2.5 py-0.75 rounded-full bg-blue-50 text-blue-700 text-[10px] font-medium border border-blue-100">
                                  User
                                </span>
                              )}
                            </td>

                            {/* Joined Date */}
                            <td className="px-6 py-4 whitespace-nowrap text-xs text-secondary-text/80 font-semibold">
                              {u.created_at}
                            </td>

                            {/* Aggregated Stats Count */}
                            <td className="px-6 py-4 whitespace-nowrap text-right text-xs">
                              <div>
                                <span className="font-bold text-[#26332B]">{u.transactionCount}</span>
                                <span className="text-[10px] text-secondary-text/80"> gd</span>
                              </div>
                              <div className="text-[10px] text-secondary-text/80 font-medium">
                                {u.budgetCount} ns • {u.debtCount} nợ
                              </div>
                            </td>

                            {/* Financial Summary */}
                            <td className="px-6 py-4 whitespace-nowrap text-right text-xs">
                              <span className="block text-success-custom font-bold">
                                {u.totalIncome > 0 ? `+${formatCurrency(u.totalIncome)}` : "0"}
                              </span>
                              <span className="block text-danger-custom font-bold">
                                {u.totalExpense > 0 ? `-${formatCurrency(u.totalExpense)}` : "0"}
                              </span>
                            </td>

                            {/* Action Buttons */}
                            <td className="px-6 py-4 whitespace-nowrap text-center text-xs">
                              <div className="inline-flex items-center gap-2">
                                
                                {/* Toggle Tier */}
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleUpdateTier(u.id, u.tier)}
                                  className="h-8.5 rounded-lg text-[10px] font-semibold border-[#E2ECE5] flex items-center gap-1.5"
                                  title={u.tier === "pro" ? "Hạ cấp xuống tài khoản Thường" : "Nâng cấp lên tài khoản PRO"}
                                >
                                  {u.tier === "pro" ? (
                                    <>
                                      <Award className="w-3.5 h-3.5 text-gray-500" />
                                      Hạ PRO
                                    </>
                                  ) : (
                                    <>
                                      <Crown className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                                      Lên PRO
                                    </>
                                  )}
                                </Button>

                                {/* Toggle Role */}
                                {!isSelf && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setConfirmRole({
                                      isOpen: true,
                                      userId: u.id,
                                      userName: u.name,
                                      newRole: u.role === "admin" ? "user" : "admin"
                                    })}
                                    className="h-8.5 rounded-lg text-[10px] font-semibold border-[#E2ECE5] flex items-center gap-1.5"
                                  >
                                    <UserCheck className="w-3.5 h-3.5 text-purple-600" />
                                    {u.role === "admin" ? "Gỡ Admin" : "Cấp Admin"}
                                  </Button>
                                )}

                                {/* Delete User */}
                                {!isSelf && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setConfirmDelete({
                                      isOpen: true,
                                      userId: u.id,
                                      userName: u.name
                                    })}
                                    className="h-8.5 w-8.5 rounded-lg text-danger-custom hover:bg-red-50 hover:text-red-600 border-none outline-none shrink-0"
                                    title="Xóa người dùng vĩnh viễn"
                                  >
                                    <Trash2 className="w-3.75 h-3.75" />
                                  </Button>
                                )}

                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card Grid View */}
              <div className="lg:hidden divide-y divide-[#E2ECE5] bg-white">
                {filteredUsers.length === 0 ? (
                  <div className="p-6 text-center text-xs text-secondary-text font-medium">
                    Không tìm thấy tài khoản người dùng nào khớp điều kiện lọc.
                  </div>
                ) : (
                  filteredUsers.map((u) => {
                    const isSelf = u.id === user.id;
                    return (
                      <div key={u.id} className="p-4 space-y-3.5 hover:bg-gray-50/30 transition-colors">
                        
                        {/* Header Details */}
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <Image
                              src={u.avatar}
                              alt={u.name}
                              width={40}
                              height={40}
                              unoptimized
                              className="w-10 h-10 rounded-full border border-gray-100 object-cover shadow-sm bg-white"
                            />
                            <div>
                              <span className="block text-xs font-bold text-[#26332B] flex items-center gap-1.5">
                                {u.name}
                                {isSelf && (
                                  <span className="inline-flex items-center px-1.5 py-0.2 bg-[#F1F3F2] text-gray-500 rounded text-[9px] font-bold">
                                    Bạn
                                  </span>
                                )}
                              </span>
                              <span className="block text-[10px] text-secondary-text/80 font-medium">{u.email}</span>
                            </div>
                          </div>
                          <div className="flex flex-col gap-1 items-end">
                            {u.tier === "pro" ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[9px] font-bold border border-amber-100">
                                <Crown className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                                PRO
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gray-50 text-gray-600 text-[9px] font-medium border border-gray-200">
                                Thường
                              </span>
                            )}
                            {u.role === "admin" ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[9px] font-bold border border-purple-100">
                                <Shield className="w-2.5 h-2.5 text-purple-500" />
                                Admin
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[9px] font-medium border border-blue-100">
                                User
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Middle Stats Grid */}
                        <div className="grid grid-cols-3 gap-2 bg-[#F7F9F8] p-3 rounded-xl text-center text-[10px]">
                          <div>
                            <span className="block text-secondary-text">Đăng ký ngày</span>
                            <span className="block font-bold text-[#26332B] mt-0.5">{u.created_at}</span>
                          </div>
                          <div>
                            <span className="block text-secondary-text">Hoạt động (gd/ns/nợ)</span>
                            <span className="block font-bold text-[#26332B] mt-0.5">
                              {u.transactionCount} / {u.budgetCount} / {u.debtCount}
                            </span>
                          </div>
                          <div>
                            <span className="block text-secondary-text">Tổng tiền thu/chi</span>
                            <span className="block font-bold mt-0.5 text-success-custom">
                              +{formatCurrency(u.totalIncome)}
                            </span>
                            <span className="block font-bold text-danger-custom">
                              -{formatCurrency(u.totalExpense)}
                            </span>
                          </div>
                        </div>

                        {/* Action buttons footer */}
                        <div className="flex gap-2 justify-end">
                          
                          {/* Toggle Tier */}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleUpdateTier(u.id, u.tier)}
                            className="h-8.5 rounded-lg text-[10px] font-semibold border-[#E2ECE5] flex-1 sm:flex-initial"
                          >
                            {u.tier === "pro" ? "Hạ xuống Thường" : "Lên PRO"}
                          </Button>

                          {/* Toggle Role */}
                          {!isSelf && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setConfirmRole({
                                isOpen: true,
                                userId: u.id,
                                userName: u.name,
                                newRole: u.role === "admin" ? "user" : "admin"
                              })}
                              className="h-8.5 rounded-lg text-[10px] font-semibold border-[#E2ECE5] flex-1 sm:flex-initial"
                            >
                              {u.role === "admin" ? "Gỡ Admin" : "Cấp Admin"}
                            </Button>
                          )}

                          {/* Delete User */}
                          {!isSelf && (
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => setConfirmDelete({
                                isOpen: true,
                                userId: u.id,
                                userName: u.name
                              })}
                              className="h-8.5 rounded-lg text-[10px] font-semibold border-none flex-1 sm:flex-initial"
                            >
                              Xóa user
                            </Button>
                          )}

                        </div>

                      </div>
                    );
                  })
                )}
              </div>

            </div>

          </div>
        )}

      </main>

      {/* Confirmation Modals */}
      <ConfirmDialog
        isOpen={confirmDelete.isOpen}
        onClose={() => setConfirmDelete(prev => ({ ...prev, isOpen: false }))}
        onConfirm={handleDeleteUser}
        title="Xóa tài khoản người dùng?"
        description={`Bạn có chắc chắn muốn xóa tài khoản của người dùng "${confirmDelete.userName}" không? Hành động này sẽ xóa vĩnh viễn tài khoản và toàn bộ giao dịch, ngân sách, hồ sơ nợ đi kèm của họ và KHÔNG THỂ khôi phục lại.`}
        confirmText="Xóa vĩnh viễn"
        cancelText="Hủy bỏ"
        variant="danger"
      />

      <ConfirmDialog
        isOpen={confirmRole.isOpen}
        onClose={() => setConfirmRole(prev => ({ ...prev, isOpen: false }))}
        onConfirm={handleUpdateRole}
        title={confirmRole.newRole === "admin" ? "Cấp quyền Admin?" : "Gỡ quyền Admin?"}
        description={`Bạn có chắc chắn muốn ${confirmRole.newRole === "admin" ? "nâng cấp" : "gỡ bỏ"} vai trò Admin đối với người dùng "${confirmRole.userName}" không?`}
        confirmText="Đồng ý thay đổi"
        cancelText="Hủy bỏ"
      />

      {/* Overlay spinner for actions transition */}
      {isPending && (
        <div className="fixed inset-0 z-50 bg-[#F7F9F8]/60 backdrop-blur-[1px] flex items-center justify-center animate-fade-in">
          <div className="bg-white p-5 rounded-2xl border border-[#E2ECE5] shadow-lg flex items-center gap-3">
            <div className="w-5 h-5 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            <span className="text-xs font-semibold text-[#26332B]">Đang xử lý dữ liệu...</span>
          </div>
        </div>
      )}

    </div>
  );
}
