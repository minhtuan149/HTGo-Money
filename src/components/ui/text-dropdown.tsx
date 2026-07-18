"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type TextDropdownOption =
  | string
  | {
      value: string;
      label: string;
    };

export interface TextDropdownProps {
  options: TextDropdownOption[];
  value?: string;
  defaultValue?: string;
  name?: string;
  disabled?: boolean;
  placeholder?: string;
  wrapperClassName?: string;
  className?: string;
  menuClassName?: string;
  optionClassName?: string;
  icon?: React.ReactNode;
  onChange?: (value: string) => void;
}

const normalizeOption = (option: TextDropdownOption) =>
  typeof option === "string" ? { value: option, label: option } : option;

const TextDropdown = React.forwardRef<HTMLButtonElement, TextDropdownProps>(
  (
    {
      options,
      value,
      defaultValue,
      name,
      disabled,
      placeholder = "Chọn",
      wrapperClassName,
      className,
      menuClassName,
      optionClassName,
      icon,
      onChange,
    },
    ref
  ) => {
    const normalizedOptions = React.useMemo(() => options.map(normalizeOption), [options]);
    const [isOpen, setIsOpen] = React.useState(false);
    const [internalValue, setInternalValue] = React.useState(
      defaultValue ?? normalizedOptions[0]?.value ?? ""
    );
    const dropdownRef = React.useRef<HTMLDivElement>(null);
    const selectedValue = value ?? internalValue;
    const selectedOption = normalizedOptions.find((option) => option.value === selectedValue);

    React.useEffect(() => {
      const handlePointerDown = (event: PointerEvent) => {
        if (!dropdownRef.current?.contains(event.target as Node)) {
          setIsOpen(false);
        }
      };

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          setIsOpen(false);
        }
      };

      document.addEventListener("pointerdown", handlePointerDown);
      document.addEventListener("keydown", handleKeyDown);

      return () => {
        document.removeEventListener("pointerdown", handlePointerDown);
        document.removeEventListener("keydown", handleKeyDown);
      };
    }, []);

    const handleSelect = (nextValue: string) => {
      if (value === undefined) {
        setInternalValue(nextValue);
      }

      onChange?.(nextValue);
      setIsOpen(false);
    };

    return (
      <div ref={dropdownRef} className={cn("relative", wrapperClassName)}>
        {name && <input type="hidden" name={name} value={selectedValue} />}
        <button
          ref={ref}
          type="button"
          aria-haspopup="menu"
          aria-expanded={isOpen}
          disabled={disabled}
          onClick={() => setIsOpen((open) => !open)}
          className={cn(
            "inline-flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-border-custom bg-white px-3 py-2 text-sm font-medium text-main-text shadow-sm outline-none transition-colors cursor-pointer select-none hover:border-primary/50 hover:bg-[#F4FBF6] focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-50",
            className
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            {icon}
            <span className="truncate">{selectedOption?.label ?? placeholder}</span>
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-secondary-text" />
        </button>

        {isOpen && (
          <div
            role="menu"
            className={cn(
              "absolute right-0 z-30 mt-2 max-h-[6.5rem] min-w-full overflow-y-auto rounded-lg border border-border-custom bg-white py-1 shadow-lg outline-none overscroll-contain",
              menuClassName
            )}
          >
            {normalizedOptions.map((option) => {
              const isSelected = selectedValue === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  role="menuitem"
                  onClick={() => handleSelect(option.value)}
                  className={cn(
                    "flex h-8 items-center w-full px-3 text-left text-xs font-semibold outline-none transition-colors hover:bg-[#F4FBF6] active:bg-primary-light focus:bg-[#F4FBF6] focus:text-main-text",
                    isSelected ? "bg-primary-light text-main-text" : "text-secondary-text",
                    optionClassName
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }
);

TextDropdown.displayName = "TextDropdown";

export { TextDropdown };
