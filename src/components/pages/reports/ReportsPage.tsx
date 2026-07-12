"use client";

import { useState } from "react";
import { TrendingUp, TrendingDown, Wallet, Calendar } from "lucide-react";
import FilterChips from "@/components/shared/FilterChips";
import MonthlyComparisonChart from "@/components/charts/MonthlyComparisonChart";
import CategoryDonutChart from "@/components/charts/CategoryDonutChart";
import { ReportPeriodData } from "@/app/actions";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface ReportsPageProps {
  initialReportData: {
    week: ReportPeriodData;
    month: ReportPeriodData;
    quarter: ReportPeriodData;
    year: ReportPeriodData;
  };
}

export default function ReportsPage({ initialReportData }: ReportsPageProps) {
  const [filterPeriod, setFilterPeriod] = useState("month");

  const periodOptions = [
    { value: "week", label: "Tuần này" },
    { value: "month", label: "Tháng này" },
    { value: "quarter", label: "Quý này" },
    { value: "year", label: "Năm nay" },
  ];

  const activeData = initialReportData[filterPeriod as "week" | "month" | "quarter" | "year"];
  const incomeVal = activeData.income;
  const expenseVal = activeData.expense;
  const netFlow = incomeVal - expenseVal;

  return (
    <div className="space-y-6 md:space-y-8 animate-fade-in pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-main-text">Báo cáo & Phân tích</h2>
          <p className="text-xs text-secondary-text">Thống kê chi tiết dòng tiền và chi tiêu</p>
        </div>
        
        {/* Filter Period */}
        <FilterChips
          options={periodOptions}
          selected={filterPeriod}
          onChange={setFilterPeriod}
          className="shrink-0 pt-0 pb-0"
        />
      </div>

      {/* Net cashflow quick summary boxes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
        {/* Income */}
        <div className="p-5 rounded-2xl border border-border-custom bg-white flex items-center gap-4 shadow-[0_2px_4px_rgba(0,0,0,0.01)]">
          <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#E8F8F0] text-success-custom shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-[11px] text-secondary-text font-medium mb-0.5">Tổng thu nhập</span>
            <span className="text-lg font-bold text-main-text">{formatCurrency(incomeVal)}</span>
          </div>
        </div>

        {/* Expense */}
        <div className="p-5 rounded-2xl border border-border-custom bg-white flex items-center gap-4 shadow-[0_2px_4px_rgba(0,0,0,0.01)]">
          <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-red-50 text-danger-custom shrink-0">
            <TrendingDown className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-[11px] text-secondary-text font-medium mb-0.5">Tổng chi tiêu</span>
            <span className="text-lg font-bold text-main-text">{formatCurrency(expenseVal)}</span>
          </div>
        </div>

        {/* Net Flow */}
        <div className="p-5 rounded-2xl border border-border-custom bg-white flex items-center gap-4 shadow-[0_2px_4px_rgba(0,0,0,0.01)]">
          <div className={cn(
            "flex items-center justify-center w-11 h-11 rounded-xl shrink-0",
            netFlow >= 0 ? "bg-[#E6F0FA] text-[#5599E8]" : "bg-[#FFF4E6] text-[#F4A340]"
          )}>
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-[11px] text-secondary-text font-medium mb-0.5">Dòng tiền ròng</span>
            <span className={cn(
              "text-lg font-bold",
              netFlow >= 0 ? "text-[#5599E8]" : "text-[#F4A340]"
            )}>
              {netFlow >= 0 ? "+" : ""}{formatCurrency(netFlow)}
            </span>
          </div>
        </div>
      </div>

      {/* Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Income vs Expense comparison bar chart */}
        <div className="lg:col-span-7 p-5 md:p-6 rounded-2xl border border-border-custom bg-white shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
          <div className="mb-6">
            <h3 className="font-bold text-sm md:text-base text-main-text">So sánh thu chi</h3>
            <p className="text-[11px] text-secondary-text">Tương quan thu nhập và chi tiêu qua các tháng</p>
          </div>
          <MonthlyComparisonChart data={activeData.trendData} />
        </div>

        {/* Categories structure donut chart */}
        <div className="lg:col-span-5 p-5 md:p-6 rounded-2xl border border-border-custom bg-white shadow-[0_2px_8px_rgba(0,0,0,0.01)] flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-sm md:text-base text-main-text">Phân bổ chi tiêu</h3>
            <p className="text-[11px] text-secondary-text font-medium">Chi tiết chi phí theo danh mục sản phẩm</p>
          </div>
          <div className="flex-1 flex items-center justify-center min-h-[220px]">
            <CategoryDonutChart data={activeData.categoryDistribution} totalExpense={expenseVal} />
          </div>
        </div>
      </div>

      {/* Top Categories breakdown list */}
      <div className="p-5 md:p-6 rounded-2xl border border-border-custom bg-white shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
        <div className="mb-5">
          <h3 className="font-bold text-sm md:text-base text-main-text">Chi phí danh mục cao nhất</h3>
          <p className="text-[11px] text-secondary-text font-medium">Xếp hạng chi tiêu giảm dần trong kỳ báo cáo</p>
        </div>

        <div className="space-y-4">
          {activeData.categoryDistribution.map((item, idx) => {
            const amount = (expenseVal * item.value) / 100;
            return (
              <div key={idx} className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <div className="flex items-center gap-2">
                    <span 
                      className="w-2.5 h-2.5 rounded-full shrink-0" 
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="font-bold text-main-text">{item.name}</span>
                    <span className="text-[10px] text-secondary-text bg-[#F4FBF6] border border-border-custom px-1.5 py-0.5 rounded-md font-semibold">
                      {item.value}%
                    </span>
                  </div>
                  <span className="font-bold text-main-text">{formatCurrency(amount)}</span>
                </div>
                {/* Visual indicator bar */}
                <div className="w-full h-1.5 bg-[#E2ECE5]/40 rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-500" 
                    style={{ 
                      width: `${item.value}%`, 
                      backgroundColor: item.color 
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}
