import { 
  Utensils, 
  Home, 
  Car, 
  Gamepad2, 
  ShoppingBag, 
  Briefcase, 
  Award, 
  HelpCircle,
  LucideIcon
} from "lucide-react";
import { Transaction } from "@/types";
import { CATEGORIES } from "@/lib/constants";
import AmountText from "./AmountText";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

// Map string icon names to Lucide icon components
const iconMap: Record<string, LucideIcon> = {
  Utensils,
  Home,
  Car,
  Gamepad2,
  ShoppingBag,
  Briefcase,
  Award,
  HelpCircle
};

interface TransactionItemProps {
  transaction: Transaction;
  onClick?: (transaction: Transaction) => void;
}

export default function TransactionItem({ transaction, onClick }: TransactionItemProps) {
  const categoryConfig = CATEGORIES[transaction.category] || CATEGORIES["Khác"];
  const IconComponent = iconMap[categoryConfig.icon] || HelpCircle;

  return (
    <div 
      onClick={() => onClick && onClick(transaction)}
      className={cn(
        "flex items-center justify-between p-4 rounded-xl border border-transparent bg-white hover:bg-background hover:border-border-custom transition-all duration-200 cursor-pointer group active:scale-[0.99]"
      )}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        {/* Category Icon */}
        <div className={cn("flex items-center justify-center w-10.5 h-10.5 rounded-xl shrink-0 transition-transform group-hover:scale-105", categoryConfig.bgClass)}>
          <IconComponent className={cn("w-5 h-5", categoryConfig.textClass)} />
        </div>
        
        {/* Transaction Text details */}
        <div className="min-w-0">
          <h4 className="font-semibold text-[14px] text-main-text leading-tight truncate mb-0.5 group-hover:text-primary transition-colors">
            {transaction.name}
          </h4>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-secondary-text font-medium">{transaction.category}</span>
            <span className="text-[10px] text-secondary-text/50">•</span>
            <span className="text-[11px] text-secondary-text/80">{formatDate(transaction.date)}</span>
          </div>
        </div>
      </div>

      {/* Amount Display */}
      <div className="text-right">
        <AmountText
          amount={transaction.amount}
          type={transaction.type}
          showSign={true}
          className="text-[15px] font-bold"
        />
        {transaction.note && (
          <span className="block text-[10px] text-secondary-text/70 mt-0.5 max-w-32 truncate">
            {transaction.note}
          </span>
        )}
      </div>
    </div>
  );
}
