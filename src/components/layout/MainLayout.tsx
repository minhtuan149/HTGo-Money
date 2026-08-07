"use client";

import React from "react";
import AppSidebar from "./AppSidebar";
import DesktopHeader from "./DesktopHeader";
import MobileHeader from "./MobileHeader";
import BottomNavigation from "./BottomNavigation";
import MobilePullToRefresh from "./MobilePullToRefresh";
import { NAV_ITEMS } from "@/lib/constants";
import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { Shield } from "lucide-react";

import { TabProvider, useTab } from "@/components/providers/TabProvider";
import { User, Transaction, Budget, Debt, Partner } from "@/types";


// Page imports
import DashboardPage from "@/components/pages/dashboard/DashboardPage";
import TransactionsPage from "@/components/pages/transactions/TransactionsPage";
import BudgetPage from "@/components/pages/budget/BudgetPage";
import DebtsPage from "@/components/pages/debts/DebtsPage";
import DebtContractsPage from "@/components/pages/debts/DebtContractsPage";
import ReportsPage from "@/components/pages/reports/ReportsPage";
import SettingsPage from "@/components/pages/settings/SettingsPage";
import PartnersPage from "@/components/pages/debts/PartnersPage";


interface MainLayoutProps {
  children: React.ReactNode;
  initialUser: User;
  initialTransactions: Transaction[];
  initialBudgets: Budget[];
  initialDebts: Debt[];
  initialPartners?: Partner[];
}

function getTabFromHref(href: string): string {
  if (href === "/") return "dashboard";
  if (href === "/giao-dich") return "transactions";
  if (href === "/ngan-sach") return "budget";
  if (href === "/ho-so-no") return "debts";
  if (href === "/hop-dong-no") return "debt-contracts";
  if (href === "/doi-tac") return "partners";
  if (href === "/bao-cao") return "reports";
  if (href === "/cai-dat") return "settings";
  return "";
}

function MainLayoutContent({ children }: { children: React.ReactNode }) {
  const {
    activeTab,
    setActiveTab,
    user,
    transactions,
    budgets,
    debts,
  } = useTab();

  // Find current menu label for mobile header title
  const findActiveItemLabel = () => {
    for (const item of NAV_ITEMS) {
      if (getTabFromHref(item.href || "") === activeTab) return item.label;
      if (item.children) {
        const child = item.children.find((c) => getTabFromHref(c.href) === activeTab);
        if (child) return child.label;
      }
    }
    return "HTGo Money";
  };
  const pageTitle = findActiveItemLabel();

  const handleTabLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (href === "/admin") {
      return; // Allow standard navigation for Admin Panel
    }
    e.preventDefault();
    const tab = getTabFromHref(href);
    setActiveTab(tab);
  };

  // Derive dashboard data reactively
  const getDashboardData = () => {
    const now = new Date();
    const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonthStr = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, "0")}`;

    const currMonthTxs = transactions.filter((t) => t.date.startsWith(currentMonthStr));
    const prevMonthTxs = transactions.filter((t) => t.date.startsWith(prevMonthStr));

    const income = currMonthTxs.filter((t) => t.type === "income").reduce((sum, t) => sum + t.amount, 0);
    const expense = currMonthTxs.filter((t) => t.type === "expense").reduce((sum, t) => sum + t.amount, 0);
    const prevIncome = prevMonthTxs.filter((t) => t.type === "income").reduce((sum, t) => sum + t.amount, 0);
    const prevExpense = prevMonthTxs.filter((t) => t.type === "expense").reduce((sum, t) => sum + t.amount, 0);

    const activeDebts = debts.filter((d) => d.status !== "completed");
    const receivable = activeDebts.filter((d) => d.type === "receivable").reduce((sum, d) => sum + (d.totalAmount - d.paidAmount), 0);
    const payable = activeDebts.filter((d) => d.type === "payable").reduce((sum, d) => sum + (d.totalAmount - d.paidAmount), 0);

    const prevReceivables = debts.filter((d) => d.type === "receivable" && d.dueDate?.startsWith(prevMonthStr)).reduce((sum, d) => sum + (d.totalAmount - d.paidAmount), 0);
    const prevPayables = debts.filter((d) => d.type === "payable" && d.dueDate?.startsWith(prevMonthStr)).reduce((sum, d) => sum + (d.totalAmount - d.paidAmount), 0);


    const incomeChange = prevIncome > 0 ? ((income - prevIncome) / prevIncome) * 100 : 0;
    const expenseChange = prevExpense > 0 ? ((expense - prevExpense) / prevExpense) * 100 : 0;
    const receivableChange = prevReceivables > 0 ? ((receivable - prevReceivables) / prevReceivables) * 100 : 0;
    const payableChange = prevPayables > 0 ? ((payable - prevPayables) / prevPayables) * 100 : 0;

    const trendData = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = `Th${d.getMonth() + 1}`;

      const mInc = transactions.filter((t) => t.type === "income" && t.date.startsWith(mStr)).reduce((sum, t) => sum + t.amount, 0);
      const mExp = transactions.filter((t) => t.type === "expense" && t.date.startsWith(mStr)).reduce((sum, t) => sum + t.amount, 0);

      trendData.push({ month: label, income: mInc, expense: mExp });
    }

    const CATEGORY_COLORS: Record<string, string> = {
      "Ăn uống": "#4CAF7D",
      "Nhà ở": "#5599E8",
      "Đi lại": "#F4A340",
      "Giải trí": "#8B5CF6",
      "Mua sắm": "#EC4899",
      "Khác": "#6B7C70",
      "Lương": "#10B981",
      "Thưởng": "#FBBF24",
    };

    const categoryExpenses: Record<string, number> = {};
    currMonthTxs.filter((t) => t.type === "expense").forEach((t) => {
      categoryExpenses[t.category] = (categoryExpenses[t.category] || 0) + t.amount;
    });

    const totalCategoryExpense = Object.values(categoryExpenses).reduce((sum, v) => sum + v, 0);
    const categoryDistribution = Object.entries(categoryExpenses).map(([name, val]) => {
      const percent = totalCategoryExpense > 0 ? Math.round((val / totalCategoryExpense) * 100) : 0;
      return {
        name,
        value: percent,
        color: CATEGORY_COLORS[name] || "#6B7C70",
      };
    }).sort((a, b) => b.value - a.value);

    const recentTransactions = transactions.slice(0, 5);

    const currentMonthBudgets = budgets
      .filter((b) => b.month === currentMonthStr)
      .map((b) => {
        const spent = transactions
          .filter((t) => t.category === b.category && t.type === "expense" && t.date.startsWith(currentMonthStr))
          .reduce((sum, t) => sum + t.amount, 0);
        return { ...b, spent };
      });

    return {
      user,
      summary: {
        income,
        expense,
        receivable,
        payable,
        incomeChange,
        expenseChange,
        receivableChange,
        payableChange,
      },
      trendData,
      categoryDistribution,
      recentTransactions,
      currentMonthBudgets,
    };
  };

  // Derive reports data reactively
  const getReportsData = (period: string) => {
    const now = new Date();
    let startDate = "";
    let endDate = "";

    const format = (d: Date) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    };

    if (period === "week") {
      const day = now.getDay();
      const diff = now.getDate() - day + (day === 0 ? -6 : 1);
      const monday = new Date(now.setDate(diff));
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      startDate = format(monday);
      endDate = format(sunday);
    } else if (period === "month") {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      startDate = format(firstDay);
      endDate = format(lastDay);
    } else if (period === "quarter") {
      const quarter = Math.floor(now.getMonth() / 3);
      const firstDay = new Date(now.getFullYear(), quarter * 3, 1);
      const lastDay = new Date(now.getFullYear(), (quarter + 1) * 3, 0);
      startDate = format(firstDay);
      endDate = format(lastDay);
    } else if (period === "year") {
      const firstDay = new Date(now.getFullYear(), 0, 1);
      const lastDay = new Date(now.getFullYear(), 12, 0);
      startDate = format(firstDay);
      endDate = format(lastDay);
    }

    const filteredTxs = transactions.filter((t) => t.date >= startDate && t.date <= endDate);

    const income = filteredTxs.filter((t) => t.type === "income").reduce((sum, t) => sum + t.amount, 0);
    const expense = filteredTxs.filter((t) => t.type === "expense").reduce((sum, t) => sum + t.amount, 0);

    const CATEGORY_COLORS: Record<string, string> = {
      "Ăn uống": "#4CAF7D",
      "Nhà ở": "#5599E8",
      "Đi lại": "#F4A340",
      "Giải trí": "#8B5CF6",
      "Mua sắm": "#EC4899",
      "Khác": "#6B7C70",
      "Lương": "#10B981",
      "Thưởng": "#FBBF24",
    };

    const categoryExpenses: Record<string, number> = {};
    filteredTxs.filter((t) => t.type === "expense").forEach((t) => {
      categoryExpenses[t.category] = (categoryExpenses[t.category] || 0) + t.amount;
    });

    const totalExpense = Object.values(categoryExpenses).reduce((sum, v) => sum + v, 0);
    const categoryDistribution = Object.entries(categoryExpenses).map(([name, val]) => {
      const percent = totalExpense > 0 ? Math.round((val / totalExpense) * 100) : 0;
      return {
        name,
        value: percent,
        color: CATEGORY_COLORS[name] || "#6B7C70",
      };
    }).sort((a, b) => b.value - a.value);

    const trendData = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = `Th${d.getMonth() + 1}`;

      const mInc = transactions.filter((t) => t.type === "income" && t.date.startsWith(mStr)).reduce((sum, t) => sum + t.amount, 0);
      const mExp = transactions.filter((t) => t.type === "expense" && t.date.startsWith(mStr)).reduce((sum, t) => sum + t.amount, 0);

      trendData.push({ month: label, income: mInc, expense: mExp });
    }

    return { income, expense, categoryDistribution, trendData };
  };

  const getReportsDataAll = () => {
    return {
      week: getReportsData("week"),
      month: getReportsData("month"),
      quarter: getReportsData("quarter"),
      year: getReportsData("year"),
    };
  };

  return (
    <div className="relative flex h-screen w-full overflow-hidden bg-background bg-[url('/background-mobi.png')] bg-cover bg-center bg-no-repeat md:bg-[url('/background-main.png')]">
      <div className="pointer-events-none absolute inset-0 bg-white/45 backdrop-blur-[2px]" />

      {/* 1. Sidebar for Desktop and Tablet */}
      <div className="relative hidden xl:block w-[250px] h-full shrink-0">
        <AppSidebar />
      </div>

      {/* Tablet: 72px compact sidebar */}
      <div className="relative hidden md:block xl:hidden w-[72px] h-full shrink-0 border-r border-[#E2ECE5] bg-white">
        <div className="flex flex-col items-center h-full py-5">
          <Link href="/" onClick={(e) => handleTabLinkClick(e, "/")} className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#E8F5E9] to-[#BFE3C7] mb-8 select-none">
            <Image src="/logo.svg" alt="HTGo Money" width={24} height={24} className="h-6 w-6 object-contain" priority />
          </Link>
          
          <nav className="flex-1 w-full px-2 space-y-3">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const hasChildren = !!item.children;
              const itemTab = getTabFromHref(item.href || "");
              const hasActiveChild = hasChildren && item.children.some((child) => getTabFromHref(child.href) === activeTab);
              const isActive = activeTab === itemTab || hasActiveChild;
              const linkHref = item.href || item.children?.[0]?.href || "#";
              return (
                <Link
                  key={linkHref}
                  href={linkHref}
                  onClick={(e) => handleTabLinkClick(e, linkHref)}
                  className={cn(
                    "flex items-center justify-center w-12 h-12 mx-auto rounded-xl transition-all duration-200 relative group",
                    isActive 
                      ? "bg-primary text-white shadow-sm shadow-primary/20" 
                      : "text-secondary-text hover:bg-[#F4FBF6] hover:text-main-text"
                  )}
                >
                  <Icon className="w-5.5 h-5.5" />
                  <span className="absolute left-16 px-2.5 py-1 rounded bg-[#26332B] text-white text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none whitespace-nowrap shadow-md z-50">
                    {item.label}
                  </span>
                </Link>
              );
            })}
            {user?.role === "admin" && (
              <Link
                href="/admin"
                onClick={(e) => handleTabLinkClick(e, "/admin")}
                className="flex items-center justify-center w-12 h-12 mx-auto rounded-xl transition-all duration-200 relative group text-secondary-text hover:bg-[#F4FBF6] hover:text-main-text"
              >
                <Shield className="w-5.5 h-5.5" />
                <span className="absolute left-16 px-2.5 py-1 rounded bg-[#26332B] text-white text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none whitespace-nowrap shadow-md z-50">
                  Admin Dashboard
                </span>
              </Link>
            )}
          </nav>
        </div>
      </div>

      {/* 2. Main Content Wrapper */}
      <div className="relative flex flex-col flex-1 h-full min-w-0 overflow-hidden">
        <DesktopHeader />
        <MobileHeader title={pageTitle} />

        <MobilePullToRefresh resetKey={activeTab} className="flex-1 overflow-y-auto px-4 md:px-8 pt-16 md:pt-6 pb-footer-clearance md:pb-8">
          <div className="max-w-[1800px] mx-auto w-full min-h-full animate-fade-in relative">
            
            {/* Hidden container to keep NextJS router components alive without blocking CSS views */}
            <div className="hidden">{children}</div>

            {/* SPA Screens kept alive in memory */}
            <div className={activeTab === "dashboard" ? "block" : "hidden"}>
              <DashboardPage initialData={getDashboardData()} />
            </div>
            
            <div className={activeTab === "transactions" ? "block" : "hidden"}>
              <TransactionsPage />
            </div>

            <div className={activeTab === "budget" ? "block" : "hidden"}>
              <BudgetPage />
            </div>

            <div className={activeTab === "debts" ? "block" : "hidden"}>
              <DebtsPage />
            </div>

            <div className={activeTab === "debt-contracts" ? "block" : "hidden"}>
              <DebtContractsPage />
            </div>

            <div className={activeTab === "partners" ? "block" : "hidden"}>
              <PartnersPage />
            </div>

            <div className={activeTab === "reports" ? "block" : "hidden"}>
              <ReportsPage initialReportData={getReportsDataAll()} />
            </div>

            <div className={activeTab === "settings" ? "block" : "hidden"}>
              <SettingsPage />
            </div>

          </div>
        </MobilePullToRefresh>

        <BottomNavigation />
      </div>
    </div>
  );
}

export default function MainLayout({
  children,
  initialUser,
  initialTransactions,
  initialBudgets,
  initialDebts,
  initialPartners,
}: MainLayoutProps) {
  return (
    <TabProvider
      initialUser={initialUser}
      initialTransactions={initialTransactions}
      initialBudgets={initialBudgets}
      initialDebts={initialDebts}
      initialPartners={initialPartners}
    >
      <MainLayoutContent>{children}</MainLayoutContent>
    </TabProvider>
  );
}
