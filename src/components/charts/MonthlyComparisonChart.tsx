"use client";

import { useSyncExternalStore } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { TooltipContentProps } from "recharts";
import { formatCurrency } from "@/lib/utils";

interface MonthlyComparisonChartProps {
  data: { month: string; expense: number; income: number }[];
}

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

function useIsClient() {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}

function CustomTooltip({ active, payload }: Partial<TooltipContentProps<number, string>>) {
  if (active && payload && payload.length) {
    const firstPayload = payload[0].payload as { month?: string } | undefined;
    const income = Number(payload[0].value ?? 0);
    const expense = Number(payload[1]?.value ?? 0);

    return (
      <div className="bg-white p-3 border border-border-custom rounded-xl shadow-md space-y-1">
        <p className="text-xs font-semibold text-secondary-text border-b border-border-custom pb-1 mb-1">
          {firstPayload?.month}
        </p>
        <p className="text-xs font-bold text-success-custom">
          Thu nhập: {formatCurrency(income)}
        </p>
        <p className="text-xs font-bold text-danger-custom">
          Chi tiêu: {formatCurrency(expense)}
        </p>
        <p className="text-[11px] font-bold text-secondary-text pt-1 border-t border-border-custom">
          Dòng tiền:{" "}
          <span className={income - expense >= 0 ? "text-success-custom" : "text-danger-custom"}>
            {formatCurrency(income - expense)}
          </span>
        </p>
      </div>
    );
  }
  return null;
}

export default function MonthlyComparisonChart({ data }: MonthlyComparisonChartProps) {
  const mounted = useIsClient();

  if (!mounted) {
    return (
      <div className="h-[280px] w-full flex items-center justify-center bg-background rounded-xl">
        <span className="text-xs text-secondary-text animate-pulse">Đang tải biểu đồ...</span>
      </div>
    );
  }

  const formatYAxis = (value: number) => {
    if (value === 0) return "0";
    if (value >= 1000000) return `${(value / 1000000).toFixed(0)}Mđ`;
    return `${(value / 1000).toFixed(0)}Kđ`;
  };

  return (
    <div className="h-[280px] w-full text-xs font-medium">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
          barGap={4}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2ECE5" />
          <XAxis
            dataKey="month"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "#6B7C70", fontSize: 10 }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tickFormatter={formatYAxis}
            tick={{ fill: "#6B7C70", fontSize: 10 }}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: "#F4FBF6" }} />
          <Legend
            iconSize={8}
            iconType="circle"
            verticalAlign="top"
            height={36}
            wrapperStyle={{ fontSize: "11px", fill: "#6B7C70" }}
          />
          <Bar
            name="Thu nhập"
            dataKey="income"
            fill="#28A66A"
            radius={[4, 4, 0, 0]}
            maxBarSize={14}
          />
          <Bar
            name="Chi tiêu"
            dataKey="expense"
            fill="#E75A5A"
            radius={[4, 4, 0, 0]}
            maxBarSize={14}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
