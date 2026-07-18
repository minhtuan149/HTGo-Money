"use client";

import Image from "next/image";
import { Bell, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTab } from "@/components/providers/TabProvider";
import { cn } from "@/lib/utils";

interface MobileHeaderProps {
  title?: string;
}

export default function MobileHeader({ title }: MobileHeaderProps) {
  const { activeTab, user } = useTab();
  const canOpenMobileAdd = ["dashboard", "transactions", "budget", "debts", "debt-contracts"].includes(activeTab);

  const handleOpenMobileAdd = () => {
    if (!canOpenMobileAdd) return;
    window.dispatchEvent(new CustomEvent("open-mobile-add", { detail: { tab: activeTab } }));
  };

  return (
    <header className="md:hidden flex items-center justify-between px-5 h-14 bg-white border-b border-border-custom fixed top-0 left-0 right-0 z-40 pt-safe shrink-0">
      <div className="flex items-center gap-2">
        <Image
          src="/logo.svg"
          alt="HTGo Money"
          width={32}
          height={32}
          className="w-8 h-8 rounded-lg object-contain shrink-0"
        />
        <span className="font-bold text-base text-main-text tracking-tight">
          {title || "HTGo Money"}
        </span>
      </div>

      <div className="flex items-center gap-3">
        {/* Account Level Badge */}
        {user && (
          <span className={cn(
            "inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider leading-none shadow-sm border",
            user.tier === "pro"
              ? "bg-gradient-to-r from-amber-500 to-yellow-500 text-white border-amber-300"
              : "bg-gray-100 text-secondary-text border-gray-200"
          )}>
            {user.tier === "pro" ? "PRO" : "Thường"}
          </span>
        )}

        {/* Notifications */}
        <Button variant="ghost" size="icon" className="relative text-secondary-text hover:text-main-text h-9 w-9 rounded-lg bg-background">
          <Bell className="w-4.5 h-4.5" />
          <span className="absolute top-2 right-2.5 w-1.5 h-1.5 rounded-full bg-danger-custom" />
        </Button>

        {/* Add Transaction Button */}
        <Button 
          onClick={handleOpenMobileAdd}
          disabled={!canOpenMobileAdd}
          variant="ghost" 
          size="icon" 
          className={cn(
            "h-9 w-9 rounded-lg border flex items-center justify-center transition-all",
            canOpenMobileAdd
              ? "text-primary hover:bg-[#F4FBF6] bg-[#E8F5E9]/50 border-[#CDEAD5] cursor-pointer active:scale-95"
              : "text-gray-400 bg-gray-100 border-gray-200 cursor-not-allowed opacity-100"
          )}
          aria-label="Thêm mới"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
        </Button>
      </div>
    </header>
  );
}
