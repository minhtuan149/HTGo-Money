"use client";

import { cn } from "@/lib/utils";

interface FilterOption {
  value: string;
  label: string;
}

interface FilterChipsProps {
  options: FilterOption[];
  selected: string;
  onChange: (value: string) => void;
  className?: string;
}

export default function FilterChips({
  options,
  selected,
  onChange,
  className,
}: FilterChipsProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 overflow-x-auto pb-1.5 pt-0.5 scrollbar-none -mx-4 px-4 md:mx-0 md:px-0 scroll-smooth",
        className
      )}
    >
      {options.map((opt) => {
        const isActive = selected === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer border active:scale-95",
              isActive
                ? "bg-primary text-white border-primary shadow-sm shadow-primary/10"
                : "bg-white text-secondary-text border-border-custom hover:bg-background hover:text-main-text"
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
