"use client";

import { Transaction } from "@/types";
import TransactionItem from "./TransactionItem";
import { formatCurrency } from "@/lib/utils";
import EmptyState from "./EmptyState";
import { ListCollapse } from "lucide-react";

interface TransactionListProps {
  transactions: Transaction[];
  onItemClick?: (transaction: Transaction) => void;
}

export default function TransactionList({
  transactions,
  onItemClick,
}: TransactionListProps) {
  if (transactions.length === 0) {
    return (
      <EmptyState
        icon={ListCollapse}
        title="Không tìm thấy giao dịch nào"
        description="Hãy bắt đầu thêm các khoản chi tiêu hoặc thu nhập mới của bạn."
      />
    );
  }

  // Group transactions by month (YYYY-MM)
  const groupedTransactions: Record<string, Transaction[]> = {};
  
  transactions.forEach((tx) => {
    const dateObj = new Date(tx.date);
    if (isNaN(dateObj.getTime())) return;
    
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const groupKey = `${year}-${month}`; // e.g. "2024-05"
    
    if (!groupedTransactions[groupKey]) {
      groupedTransactions[groupKey] = [];
    }
    groupedTransactions[groupKey].push(tx);
  });

  // Sort group keys in descending order (latest month first)
  const sortedGroupKeys = Object.keys(groupedTransactions).sort((a, b) => b.localeCompare(a));

  return (
    <div className="space-y-6">
      {sortedGroupKeys.map((groupKey) => {
        const [year, month] = groupKey.split("-");
        const items = groupedTransactions[groupKey];
        
        // Calculate sum for this group
        const totalIncome = items
          .filter((tx) => tx.type === "income")
          .reduce((sum, tx) => sum + tx.amount, 0);
          
        const totalExpense = items
          .filter((tx) => tx.type === "expense")
          .reduce((sum, tx) => sum + tx.amount, 0);

        const diff = totalIncome - totalExpense;
        const diffSign = diff >= 0 ? "+" : "";

        return (
          <div key={groupKey} className="space-y-2.5 animate-slide-up">
            {/* Group Header */}
            <div className="flex items-center justify-between px-1.5 py-1">
              <h3 className="font-bold text-[13px] text-main-text uppercase tracking-wider">
                Tháng {month}/{year}
              </h3>
              <div className="text-[11px] font-semibold text-secondary-text">
                <span className="text-success-custom">+{formatCurrency(totalIncome)}</span>
                <span className="mx-1.5">|</span>
                <span className="text-danger-custom">-{formatCurrency(totalExpense)}</span>
                <span className="mx-1.5">|</span>
                <span className={diff >= 0 ? "text-success-custom" : "text-danger-custom"}>
                  {diffSign}{formatCurrency(diff)}
                </span>
              </div>
            </div>
            
            {/* Group Items */}
            <div className="space-y-1.5">
              {items.map((tx) => (
                <TransactionItem 
                  key={tx.id} 
                  transaction={tx} 
                  onClick={onItemClick}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
