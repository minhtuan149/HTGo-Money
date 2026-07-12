"use client";

import { useSyncExternalStore } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import type { TooltipContentProps } from "recharts";
import { formatCurrency } from "@/lib/utils";

interface CategoryDonutChartProps {
  data: { name: string; value: number; color: string }[];
  totalExpense?: number;
}

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

function useIsClient() {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}

function CategoryTooltip({
  active,
  payload,
  totalExpense,
}: Partial<TooltipContentProps<number, string>> & { totalExpense: number }) {
  if (active && payload && payload.length) {
    const p = payload[0];
    const value = Number(p.value ?? 0);
    const amount = (totalExpense * value) / 100;

    return (
      <div className="bg-white p-2.5 border border-border-custom rounded-xl shadow-md">
        <p className="text-xs font-bold text-main-text mb-0.5">{String(p.name ?? "")}</p>
        <p className="text-xs text-secondary-text font-semibold">
          Tỷ lệ: <span className="text-primary font-bold">{value}%</span>
        </p>
        <p className="text-[11px] text-secondary-text/80">
          Giá trị: <span className="font-semibold">{formatCurrency(amount)}</span>
        </p>
      </div>
    );
  }
  return null;
}

export default function CategoryDonutChart({
  data,
  totalExpense = 15720000,
}: CategoryDonutChartProps) {
  const mounted = useIsClient();

  if (!mounted) {
    return (
      <div className="h-[220px] w-full flex items-center justify-center bg-background rounded-xl">
        <span className="text-xs text-secondary-text animate-pulse">Đang tải biểu đồ...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-6 w-full py-1">
      {/* Chart wrapper */}
      <div className="relative w-[180px] h-[180px] sm:w-[200px] sm:h-[200px] shrink-0 select-none">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={80}
              paddingAngle={3}
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} stroke="#FFFFFF" strokeWidth={2} />
              ))}
            </Pie>
            <Tooltip content={<CategoryTooltip totalExpense={totalExpense} />} />
          </PieChart>
        </ResponsiveContainer>

        {/* Absolute center element inside donut */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-6">
          <span className="text-[10px] text-secondary-text font-medium uppercase tracking-wider mb-0.5">Tổng chi</span>
          <span className="text-[14px] sm:text-[15px] font-bold text-main-text leading-none">
            {formatCurrency(totalExpense)}
          </span>
        </div>
      </div>

      {/* Legend wrapper */}
      <div className="flex-1 w-full space-y-2">
        {data.map((item, index) => (
          <div key={index} className="flex items-center justify-between text-xs py-0.5 px-1 hover:bg-[#F4FBF6] rounded-lg transition-colors">
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <span className="font-medium text-main-text">{item.name}</span>
            </div>
            <span className="font-bold text-secondary-text">{item.value}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
