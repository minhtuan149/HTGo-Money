"use client";

import * as React from "react";
import { CalendarIcon, X } from "lucide-react";
import { format } from "date-fns";
import { vi } from "date-fns/locale/vi";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface DatePickerProps {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  name?: string;
  required?: boolean;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

function parseDate(value?: string) {
  if (!value) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return undefined;
  return new Date(year, month - 1, day);
}

function formatDateValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function DatePicker({
  value,
  defaultValue,
  onChange,
  name,
  required,
  placeholder = "Chọn ngày (để trống nếu không có hạn)",
  className,
  disabled,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [internalValue, setInternalValue] = React.useState(defaultValue ?? "");
  const currentValue = value ?? internalValue;
  const selectedDate = parseDate(currentValue);

  const setValue = (date?: Date) => {
    if (!date) return;
    const nextValue = formatDateValue(date);
    if (value === undefined) {
      setInternalValue(nextValue);
    }
    onChange?.(nextValue);
    setOpen(false);
  };

  const clearValue = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (value === undefined) {
      setInternalValue("");
    }
    onChange?.("");
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      {name && <input type="hidden" name={name} value={currentValue} required={required} />}
      <div className="relative w-full">
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            className={cn(
              "h-10 w-full justify-start rounded-xl px-3 text-left text-sm font-medium pr-8",
              !selectedDate && "text-secondary-text/70",
              className
            )}
          >
            <CalendarIcon className="h-4 w-4 text-secondary-text shrink-0" />
            <span className="truncate">
              {selectedDate ? format(selectedDate, "dd/MM/yyyy", { locale: vi }) : placeholder}
            </span>
          </Button>
        </PopoverTrigger>
        {selectedDate && !required && (
          <button
            type="button"
            onClick={clearValue}
            title="Xóa ngày (Không thời hạn)"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-secondary-text/60 hover:text-danger-custom p-1 rounded-md transition-colors cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <PopoverContent className="w-auto p-3">
        <Calendar
          mode="single"
          selected={selectedDate}
          defaultMonth={selectedDate}
          onSelect={setValue}
          required={required}
        />
        {!required && selectedDate && (
          <div className="pt-2 border-t border-border-custom flex justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearValue}
              className="text-xs text-secondary-text hover:text-danger-custom h-7 px-2"
            >
              Bỏ chọn ngày (Không thời hạn)
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

