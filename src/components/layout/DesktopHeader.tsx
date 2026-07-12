"use client";

import { Bell, Search, ChevronDown } from "lucide-react";
import Image from "next/image";
import { useState, useEffect } from "react";
import { getUser } from "@/app/actions";
import { User } from "@/types";
import { Button } from "@/components/ui/button";

export default function DesktopHeader() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    getUser()
      .then(setUser)
      .catch((err) => console.error("Error fetching user profile:", err));
  }, []);

  const displayUser = user || {
    name: "Minh Anh",
    email: "minhanh@finanvie.vn",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256&h=256&auto=format&fit=crop",
  };

  return (
    <header className="hidden md:flex items-center justify-between px-8 py-4 bg-white border-b border-[#E2ECE5] h-20 shrink-0">
      {/* Greetings */}
      <div>
        <h2 className="text-xl font-bold text-main-text flex items-center gap-1.5 leading-none mb-1">
          Chào mừng trở lại! <span className="animate-bounce">🍀</span>
        </h2>
        <p className="text-xs text-secondary-text">Tổng quan tài chính của bạn hôm nay</p>
      </div>

      {/* Right side controls */}
      <div className="flex items-center gap-6">
        {/* Search Input */}
        <div className="relative w-64 lg:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-text pointer-events-none" />
          <input
            type="text"
            placeholder="Tìm kiếm giao dịch, danh mục..."
            className="w-full h-10 pl-10 pr-4 rounded-xl border border-border-custom bg-background text-sm text-main-text focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all duration-200"
          />
        </div>

        {/* Notifications */}
        <Button variant="ghost" size="icon" className="relative text-secondary-text hover:text-main-text rounded-xl h-10 w-10 bg-background">
          <Bell className="w-5 h-5" />
          <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-danger-custom ring-2 ring-white" />
        </Button>

        {/* User profile */}
        <div className="flex items-center gap-3 pl-4 border-l border-border-custom cursor-pointer group">
          <Image
            src={displayUser.avatar}
            alt={displayUser.name}
            width={40}
            height={40}
            className="w-10 h-10 rounded-xl object-cover border border-border-custom group-hover:border-primary transition-colors"
          />
          <div className="text-left">
            <h4 className="font-semibold text-sm text-main-text leading-tight group-hover:text-primary transition-colors">
              {displayUser.name}
            </h4>
            <span className="text-[10px] text-secondary-text font-normal">{displayUser.email}</span>
          </div>
          <ChevronDown className="w-4 h-4 text-secondary-text group-hover:text-main-text transition-colors" />
        </div>
      </div>
    </header>
  );
}
