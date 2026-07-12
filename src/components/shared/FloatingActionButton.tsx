"use client";

import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface FloatingActionButtonProps {
  onClick: () => void;
  className?: string;
  ariaLabel?: string;
  disabled?: boolean;
}

export default function FloatingActionButton({
  onClick,
  className,
  ariaLabel = "Thêm mới",
  disabled = false,
}: FloatingActionButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn(
        "md:hidden fixed bottom-20 right-5 z-40 w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all duration-200",
        disabled
          ? "bg-gray-200 text-gray-400 shadow-gray-200/40 cursor-not-allowed"
          : "bg-primary text-white hover:bg-primary-dark active:scale-90 hover:scale-105 cursor-pointer shadow-primary/30",
        className
      )}
    >
      <Plus className="w-7 h-7 stroke-[2.5]" />
    </button>
  );
}
