import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface AmountTextProps {
  amount: number;
  type?: "income" | "expense" | "neutral";
  className?: string;
  showSign?: boolean;
  fit?: boolean;
}

export default function AmountText({
  amount,
  type = "neutral",
  className,
  showSign = false,
  fit = false,
}: AmountTextProps) {
  const isIncome = type === "income";
  const isExpense = type === "expense";
  
  const sign = showSign ? (isIncome ? "+" : isExpense ? "-" : "") : "";
  const displayAmount = Math.abs(amount);
  const formattedAmount = `${sign}${formatCurrency(displayAmount)}`;
  const amountLength = formattedAmount.length;
  const fitSizeClass =
    amountLength >= 27
      ? "text-[7px] min-[390px]:text-[8px] sm:text-[11px] md:text-[12px]"
      : amountLength >= 24
      ? "text-[8px] min-[390px]:text-[9px] sm:text-[12px] md:text-[13px]"
      : amountLength >= 21
        ? "text-[9px] min-[390px]:text-[10px] sm:text-[13px] md:text-[15px]"
        : amountLength >= 18
          ? "text-[10px] min-[390px]:text-[11px] sm:text-[15px] md:text-[17px]"
          : amountLength >= 15
            ? "text-[11px] min-[390px]:text-[12px] sm:text-[17px] md:text-[19px]"
            : null;

  return (
    <span
      className={cn(
        "font-semibold whitespace-nowrap",
        {
          "text-success-custom": isIncome,
          "text-danger-custom": isExpense,
          "text-main-text": type === "neutral",
        },
        className,
        fit && fitSizeClass
      )}
    >
      {formattedAmount}
    </span>
  );
}
