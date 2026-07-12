"use client";

import { useEffect, useState } from "react";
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
import { formatCurrency } from "@/lib/utils";

interface MonthlyComparisonChartProps {
  data: { month: string; expense: number; income: number }[];
}

export default function MonthlyComparisonChart({ data }: MonthlyComparisonChartProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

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

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-border-custom rounded-xl shadow-md space-y-1">
          <p className="text-xs font-semibold text-secondary-text border-b border-border-custom pb-1 mb-1">
            {payload[0].payload.month}
          </p>
          <p className="text-xs font-bold text-success-custom">
            Thu nhập: {formatCurrency(payload[0].value)}
          </p>
          <p className="text-xs font-bold text-danger-custom">
            Chi tiêu: {formatCurrency(payload[1].value)}
          </p>
          <p className="text-[11px] font-bold text-secondary-text pt-1 border-t border-border-custom">
            Dòng tiền:{" "}
            <span className={payload[0].value - payload[1].value >= 0 ? "text-success-custom" : "text-danger-custom"}>
              {formatCurrency(payload[0].value - payload[1].value)}
            </span>
          </p>
        </div>
      );
    }
    return null;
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
