"use client";

import { useEffect, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { formatCurrency } from "@/lib/utils";

interface SpendingLineChartProps {
  data: { month: string; expense: number; income: number }[];
}

export default function SpendingLineChart({ data }: SpendingLineChartProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="h-[260px] w-full flex items-center justify-center bg-background rounded-xl">
        <span className="text-xs text-secondary-text animate-pulse">Đang tải biểu đồ...</span>
      </div>
    );
  }

  // Format currency for Y axis (e.g., 10M, 20M, 30M)
  const formatYAxis = (value: number) => {
    if (value === 0) return "0";
    if (value >= 1000000) return `${(value / 1000000).toFixed(0)}Mđ`;
    if (value >= 1000) return `${(value / 1000).toFixed(0)}Kđ`;
    return `${value}đ`;
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-border-custom rounded-xl shadow-md">
          <p className="text-xs font-semibold text-secondary-text mb-1">{payload[0].payload.month}</p>
          <div className="space-y-1">
            <p className="text-xs font-bold text-success-custom">
              Thu: {formatCurrency(payload[0].payload.income)}
            </p>
            <p className="text-xs font-bold text-danger-custom">
              Chi: {formatCurrency(payload[0].payload.expense)}
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="h-[260px] w-full text-xs font-medium">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
        >
          <defs>
            <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#4CAF7D" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#4CAF7D" stopOpacity={0.0} />
            </linearGradient>
          </defs>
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
          <Tooltip content={<CustomTooltip />} cursor={{ stroke: "#CDEAD5", strokeWidth: 1 }} />
          <Area
            type="monotone"
            dataKey="expense"
            stroke="#4CAF7D"
            strokeWidth={2.5}
            fillOpacity={1}
            fill="url(#colorExpense)"
            activeDot={{ r: 6, fill: "#4CAF7D", stroke: "#FFFFFF", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
