import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number; // 0 to 100
  color?: string;
  className?: string;
  height?: "sm" | "default" | "lg";
  animate?: boolean;
}

export default function ProgressBar({
  value,
  color,
  className,
  height = "default",
  animate = true,
}: ProgressBarProps) {
  const percentage = Math.min(Math.max(value, 0), 100);

  // Dynamic progress colors if not override color prop
  const getProgressColor = () => {
    if (color) return color;
    if (percentage < 60) return "bg-primary"; // Healthy green
    if (percentage <= 85) return "bg-[#F4A340]"; // Warning orange
    return "bg-[#E75A5A]"; // Danger red
  };

  const heightClasses = {
    sm: "h-1",
    default: "h-1.5",
    lg: "h-2.5",
  };

  return (
    <div
      className={cn(
        "w-full bg-[#E2ECE5]/60 rounded-full overflow-hidden",
        heightClasses[height],
        className
      )}
    >
      <div
        className={cn(
          "h-full rounded-full transition-all duration-500 ease-out",
          getProgressColor(),
          { "animate-pulse-slow": animate && percentage >= 95 }
        )}
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
}
