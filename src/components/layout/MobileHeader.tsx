"use client";

import Image from "next/image";
import { Bell, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

interface MobileHeaderProps {
  title?: string;
}

export default function MobileHeader({ title }: MobileHeaderProps) {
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
        {/* Notifications */}
        <Button variant="ghost" size="icon" className="relative text-secondary-text hover:text-main-text h-9 w-9 rounded-lg bg-background">
          <Bell className="w-4.5 h-4.5" />
          <span className="absolute top-2 right-2.5 w-1.5 h-1.5 rounded-full bg-danger-custom" />
        </Button>

        {/* Add Transaction Button */}
        <Button 
          onClick={() => window.dispatchEvent(new CustomEvent("open-mobile-add"))}
          variant="ghost" 
          size="icon" 
          className="text-primary hover:bg-[#F4FBF6] h-9 w-9 rounded-lg bg-[#E8F5E9]/50 border border-[#CDEAD5] flex items-center justify-center cursor-pointer active:scale-95 transition-all"
          aria-label="Thêm mới"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
        </Button>
      </div>
    </header>
  );
}
