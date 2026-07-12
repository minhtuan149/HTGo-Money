"use client";

import * as React from "react";
import { DayPicker } from "react-day-picker";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { vi } from "date-fns/locale/vi";
import { cn } from "@/lib/utils";

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

function Calendar({ className, classNames, showOutsideDays = true, ...props }: CalendarProps) {
  return (
    <DayPicker
      locale={vi}
      showOutsideDays={showOutsideDays}
      className={cn("p-3", className)}
      classNames={{
        root: "w-fit",
        months: "relative flex flex-col",
        month: "space-y-4",
        month_caption: "flex h-9 items-center justify-center px-8",
        caption_label: "text-sm font-semibold text-main-text",
        nav: "absolute inset-x-0 top-0 flex items-center justify-between",
        button_previous:
          "inline-flex h-9 w-9 items-center justify-center rounded-lg text-secondary-text transition-colors hover:bg-background hover:text-main-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-40",
        button_next:
          "inline-flex h-9 w-9 items-center justify-center rounded-lg text-secondary-text transition-colors hover:bg-background hover:text-main-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-40",
        chevron: "size-4",
        month_grid: "w-full border-collapse space-y-1",
        weekdays: "flex",
        weekday: "w-9 rounded-md text-[11px] font-semibold text-secondary-text",
        week: "mt-1 flex w-full",
        day: "relative h-9 w-9 p-0 text-center text-sm",
        day_button: "h-9 w-9 rounded-lg p-0 text-sm font-medium text-main-text transition-colors hover:bg-primary-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        selected: "[&_button]:bg-primary [&_button]:text-white [&_button]:hover:bg-primary-dark [&_button]:focus:bg-primary-dark",
        today: "[&_button]:border [&_button]:border-primary/40",
        outside: "[&_button]:text-secondary-text/40",
        disabled: "[&_button]:pointer-events-none [&_button]:opacity-40",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className }) =>
          orientation === "left" ? (
            <ChevronLeft className={className} />
          ) : (
            <ChevronRight className={className} />
          ),
      }}
      {...props}
    />
  );
}
Calendar.displayName = "Calendar";

export { Calendar };
