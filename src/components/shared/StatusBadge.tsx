import { DEBT_STATUS } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: "normal" | "near-due" | "overdue" | "completed";
  className?: string;
}

export default function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = DEBT_STATUS[status] || {
    label: status,
    bgClass: "bg-gray-100 text-gray-800 border-gray-200",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold border transition-colors select-none whitespace-nowrap",
        config.bgClass,
        className
      )}
    >
      {config.label}
    </span>
  );
}
