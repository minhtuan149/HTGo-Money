import Image from "next/image";
import { cn } from "@/lib/utils";

interface AppLoadingScreenProps {
  className?: string;
  fixed?: boolean;
}

export default function AppLoadingScreen({
  className,
  fixed = false,
}: AppLoadingScreenProps) {
  return (
    <div
      className={cn(
        "z-[100] flex min-h-dvh w-full flex-col items-center justify-center bg-background text-main-text animate-fade-in",
        fixed && "fixed inset-0",
        className
      )}
      role="status"
      aria-live="polite"
    >
      <div className="relative mb-6 flex h-32 w-32 items-center justify-center">
        <div className="absolute h-32 w-32 rounded-full bg-primary/10 animate-ping" />
        <div className="absolute h-24 w-24 rounded-full border-4 border-primary/15 border-t-primary animate-spin" />
        <div className="relative flex h-20 w-20 items-center justify-center">
          <Image src="/logo_nobg.png" alt="HTGo Money" width={72} height={72} className="h-[4.5rem] w-[4.5rem] object-contain" priority />
        </div>
      </div>

      <p className="text-sm font-bold text-main-text">HTGo Money</p>
      <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-secondary-text/80">
        Đang tải dữ liệu
      </p>
    </div>
  );
}
