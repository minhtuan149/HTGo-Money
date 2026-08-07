import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  // Format as: 15.720.000 đ or similar. Vietnamese format uses dots as thousand separators.
  const formatter = new Intl.NumberFormat("vi-VN");
  const formatted = formatter.format(amount);
  return `${formatted} đ`;
}

export function formatDate(dateString?: string | Date | null): string {
  if (!dateString) return "Không thời hạn";
  const date = typeof dateString === "string" ? new Date(dateString) : dateString;
  if (isNaN(date.getTime())) return "Không thời hạn";
  
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  
  return `${day}/${month}/${year}`;
}

export function formatPercentage(value: number): string {
  const sign = value >= 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}%`;
}
