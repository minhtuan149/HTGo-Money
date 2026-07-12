import { LucideIcon } from "lucide-react";
import AmountText from "./AmountText";
import { formatPercentage } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface FinancialSummaryCardProps {
  title: string;
  amount: number;
  icon: LucideIcon;
  changePercent: number;
  changePeriodLabel?: string;
  type: "income" | "expense" | "receivable" | "payable";
}

export default function FinancialSummaryCard({
  title,
  amount,
  icon: Icon,
  changePercent,
  changePeriodLabel = "tháng trước",
  type,
}: FinancialSummaryCardProps) {
  // Determine colours and styles based on type
  const isIncome = type === "income";
  const isExpense = type === "expense";
  
  // Set up custom background colors and styles
  const typeStyles = {
    income: {
      bg: "bg-white hover:border-[#4CAF7D]/30",
      iconBg: "bg-[#DDF4E5]",
      iconColor: "text-primary",
      changeColor: "text-success-custom",
      amountType: "neutral" as const,
    },
    expense: {
      bg: "bg-white hover:border-[#E75A5A]/30",
      iconBg: "bg-red-50",
      iconColor: "text-danger-custom",
      changeColor: "text-success-custom", // expense decrease is good, let's keep it green or customize
      amountType: "neutral" as const,
    },
    receivable: {
      bg: "bg-white hover:border-[#5599E8]/30",
      iconBg: "bg-[#E6F0FA]",
      iconColor: "text-[#5599E8]",
      changeColor: "text-[#5599E8]",
      amountType: "neutral" as const,
    },
    payable: {
      bg: "bg-white hover:border-[#F4A340]/30",
      iconBg: "bg-[#FFF4E6]",
      iconColor: "text-[#F4A340]",
      changeColor: "text-danger-custom",
      amountType: "neutral" as const,
    },
  };

  const currentStyle = typeStyles[type];
  
  // For expense, a negative change is good (less spending) - green color. Positive is bad - red.
  // For income/receivables, positive is good.
  const isChangePositive = changePercent >= 0;
  let changeTextColor = currentStyle.changeColor;
  
  if (isExpense) {
    changeTextColor = isChangePositive ? "text-danger-custom" : "text-success-custom";
  } else if (isIncome || type === "receivable") {
    changeTextColor = isChangePositive ? "text-success-custom" : "text-danger-custom";
  }

  return (
    <div 
      className={cn(
        "p-3.5 sm:p-5 rounded-2xl border border-border-custom shadow-[0_2px_8px_rgba(0,0,0,0.02)] transition-all duration-200",
        currentStyle.bg
      )}
    >
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Icon wrapper */}
        <div className={cn("flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-xl shrink-0", currentStyle.iconBg)}>
          <Icon className={cn("w-5 h-5 sm:w-5.5 sm:h-5.5", currentStyle.iconColor)} />
        </div>
        
        {/* Info */}
        <div className="min-w-0 flex-1">
          <span className="block text-[12px] sm:text-[13px] font-medium text-secondary-text mb-1 leading-none">{title}</span>
          <div className="flex items-baseline flex-wrap gap-x-2">
            <AmountText 
              amount={amount} 
              type={currentStyle.amountType} 
              className="text-[17px] sm:text-[20px] md:text-[22px] font-bold text-main-text leading-tight"
            />
          </div>
          
          {/* Trend Indicator */}
          <div className="mt-1.5 text-[11px] leading-normal text-secondary-text">
            <span className={cn("font-semibold mr-1", changeTextColor)}>
              {formatPercentage(changePercent)}
            </span>
            <span>so với {changePeriodLabel}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
