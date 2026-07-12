import { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionText?: string;
  onAction?: () => void;
}

export default function EmptyState({
  icon: Icon,
  title,
  description,
  actionText,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center p-8 md:p-12 rounded-2xl border border-dashed border-border-custom bg-white/50 backdrop-blur-sm animate-fade-in my-4">
      <div className="flex items-center justify-center w-14 h-14 rounded-full bg-background text-secondary-text mb-4">
        <Icon className="w-6 h-6 stroke-[1.5]" />
      </div>
      <h3 className="text-base font-bold text-main-text mb-1">{title}</h3>
      <p className="text-xs text-secondary-text max-w-sm leading-relaxed mb-5">
        {description}
      </p>
      {actionText && onAction && (
        <Button onClick={onAction} className="h-9 text-xs rounded-lg px-4">
          {actionText}
        </Button>
      )}
    </div>
  );
}
