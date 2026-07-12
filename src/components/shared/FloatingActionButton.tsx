"use client";

import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface FloatingActionButtonProps {
  onClick: () => void;
  className?: string;
  ariaLabel?: string;
}

export default function FloatingActionButton({
  onClick,
  className,
  ariaLabel = "Thêm mới",
}: FloatingActionButtonProps) {
  return (
    <button
      onClick={onClick}
      aria-label={ariaLabel}
      className={cn(
        "md:hidden fixed bottom-20 right-5 z-40 w-14 h-14 rounded-full bg-primary text-white flex items-center justify-center shadow-lg hover:bg-primary-dark transition-all duration-200 active:scale-90 hover:scale-105 cursor-pointer",
        "shadow-primary/30",
        className
      )}
    >
      <Plus className="w-7 h-7 stroke-[2.5]" />
    </button>
  );
}
