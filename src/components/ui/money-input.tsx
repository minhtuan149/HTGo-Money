import * as React from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MoneyInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "type" | "onChange" | "value" | "defaultValue"
  > {
  value?: string | number;
  defaultValue?: string | number;
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

export function formatNumberWithDots(val: string | number | undefined | null): string {
  if (val === undefined || val === null || val === "") return "";
  const numStr = String(val).replace(/\D/g, "");
  if (!numStr) return "";
  const num = parseInt(numStr, 10);
  if (isNaN(num)) return "";
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

const MoneyInput = React.forwardRef<HTMLInputElement, MoneyInputProps>(
  (
    { className, name, value, defaultValue, onChange, disabled, required, ...props },
    ref
  ) => {
    const isControlled = value !== undefined;
    const [localValue, setLocalValue] = React.useState<string>(() => {
      if (defaultValue !== undefined) {
        return String(defaultValue).replace(/\D/g, "");
      }
      return "";
    });

    const rawValue = isControlled ? String(value).replace(/\D/g, "") : localValue;
    const displayValue = formatNumberWithDots(rawValue);

    const inputRef = React.useRef<HTMLInputElement>(null);

    const combinedRef = (node: HTMLInputElement | null) => {
      (inputRef as React.MutableRefObject<HTMLInputElement | null>).current = node;
      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        (ref as React.MutableRefObject<HTMLInputElement | null>).current = node;
      }
    };

    const handleStep = (direction: "up" | "down") => {
      const currentNum = parseInt(rawValue, 10) || 0;
      let nextNum = currentNum;
      if (direction === "up") {
        nextNum += 1000;
      } else {
        nextNum = Math.max(0, nextNum - 1000);
      }

      const nextRawValue = String(nextNum);

      if (!isControlled) {
        setLocalValue(nextRawValue);
      }

      if (onChange && inputRef.current) {
        // Prepare a simulated change event
        const simulatedEvent = {
          target: {
            ...inputRef.current,
            value: nextRawValue,
            name: name || "",
          },
          currentTarget: {
            ...inputRef.current,
            value: nextRawValue,
            name: name || "",
          },
          type: "change",
          preventDefault: () => {},
          stopPropagation: () => {},
        } as unknown as React.ChangeEvent<HTMLInputElement>;

        onChange(simulatedEvent);
      }

      // Re-focus the input after stepping
      setTimeout(() => {
        inputRef.current?.focus();
      }, 0);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const input = e.target;
      const originalValue = input.value;
      const cursorPosition = input.selectionStart || 0;

      // Count digits before cursor in the original value
      const digitsBeforeCursor = originalValue.slice(0, cursorPosition).replace(/\D/g, "").length;

      const nextRawValue = originalValue.replace(/\D/g, "");

      if (!isControlled) {
        setLocalValue(nextRawValue);
      }

      if (onChange) {
        const simulatedEvent = {
          ...e,
          target: {
            ...input,
            value: nextRawValue,
            name: input.name,
          },
          currentTarget: {
            ...input,
            value: nextRawValue,
            name: input.name,
          },
        } as unknown as React.ChangeEvent<HTMLInputElement>;
        onChange(simulatedEvent);
      }

      // Restore cursor position after the DOM updates with formatted value
      window.requestAnimationFrame(() => {
        if (!input) return;
        const formatted = formatNumberWithDots(nextRawValue);

        let newCursorPosition = 0;
        let digitCount = 0;
        for (let i = 0; i < formatted.length; i++) {
          if (formatted[i] !== ".") {
            digitCount++;
          }
          newCursorPosition = i + 1;
          if (digitCount === digitsBeforeCursor) {
            break;
          }
        }
        input.setSelectionRange(newCursorPosition, newCursorPosition);
      });
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "ArrowUp") {
        e.preventDefault();
        handleStep("up");
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        handleStep("down");
      }
    };

    return (
      <div className="relative w-full">
        <input
          type="text"
          inputMode="numeric"
          ref={combinedRef}
          value={displayValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          className={cn(
            "flex h-10 w-full rounded-xl border border-border-custom bg-white pl-3 pr-10 py-2 text-sm text-main-text shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-secondary-text/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50",
            className
          )}
          {...props}
        />
        {/* Hidden input for native Form submitting (like new FormData) */}
        {name && (
          <input
            type="hidden"
            name={name}
            value={rawValue}
            required={required}
          />
        )}
        {/* Spinner buttons */}
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex flex-col items-center justify-center h-8 w-6 border-l border-border-custom/50 pl-1 select-none">
          <button
            type="button"
            tabIndex={-1}
            onClick={() => handleStep("up")}
            disabled={disabled}
            className="text-secondary-text/70 hover:text-primary active:scale-95 disabled:opacity-30 cursor-pointer p-0.5 transition-all"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={() => handleStep("down")}
            disabled={disabled}
            className="text-secondary-text/70 hover:text-primary active:scale-95 disabled:opacity-30 cursor-pointer p-0.5 transition-all"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }
);
MoneyInput.displayName = "MoneyInput";

export { MoneyInput };
