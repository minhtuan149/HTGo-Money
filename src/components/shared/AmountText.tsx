import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface AmountTextProps {
  amount: number;
  type?: "income" | "expense" | "neutral";
  className?: string;
  showSign?: boolean;
}

export default function AmountText({
  amount,
  type = "neutral",
  className,
  showSign = false,
}: AmountTextProps) {
  const isIncome = type === "income";
  const isExpense = type === "expense";
  
  const sign = showSign ? (isIncome ? "+" : isExpense ? "-" : "") : "";
  const displayAmount = Math.abs(amount);

  return (
    <span
      className={cn(
        "font-semibold whitespace-nowrap",
        {
          "text-success-custom": isIncome,
          "text-danger-custom": isExpense,
          "text-main-text": type === "neutral",
        },
        className
      )}
    >
      {sign}
      {formatCurrency(displayAmount)}
    </span>
  );
}
