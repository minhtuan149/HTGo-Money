"use client";

import { useEffect } from "react";
import { ServerCrash, RefreshCw, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("System Error caught by boundary:", error);
  }, [error]);

  const isDbError =
    error.message?.includes("connect") ||
    error.message?.includes("database") ||
    error.message?.includes("pg") ||
    error.message?.includes("ECONNREFUSED") ||
    error.message?.includes("Pool");

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 text-center bg-[#F9FBF9] text-main-text animate-fade-in">
      {/* Icon with animated radar wave */}
      <div className="relative mb-8 flex items-center justify-center">
        <div className="absolute w-24 h-24 bg-primary/10 rounded-full blur-xl animate-pulse" />
        <div className="relative flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-red-50 to-orange-100 text-danger-custom shadow-md border border-red-100">
          <ServerCrash className="w-10 h-10 stroke-[2] animate-bounce" />
        </div>
      </div>

      {/* Title */}
      <h1 className="text-2xl md:text-3xl font-extrabold text-main-text tracking-tight mb-3">
        {isDbError ? "Hệ thống đang bảo trì kết nối" : "Đã xảy ra sự cố"}
      </h1>
      
      {/* Description */}
      <p className="text-sm md:text-base text-secondary-text max-w-md leading-relaxed mb-6 font-medium">
        {isDbError 
          ? "Ứng dụng tạm thời không thể kết nối tới cơ sở dữ liệu PostgreSQL. Vui lòng kiểm tra lại cấu hình DATABASE_URL trong file .env.local và khởi động máy chủ."
          : "Có lỗi xảy ra trong quá trình xử lý dữ liệu. Vui lòng tải lại trang hoặc thử lại sau."}
      </p>

      {/* Developer Instruction Card */}
      {isDbError && (
        <div className="w-full max-w-md p-5 rounded-2xl bg-amber-50/70 border border-amber-100 text-left text-xs mb-8 space-y-3 text-[#854d0e] font-semibold shadow-sm">
          <div className="flex items-center gap-1.5 font-bold">
            <AlertCircle className="w-4.5 h-4.5 text-amber-600 shrink-0" />
            <span className="text-sm">Hướng dẫn cấu hình Database:</span>
          </div>
          <ol className="list-decimal pl-4 space-y-1.5 font-medium leading-relaxed">
            <li>Đảm bảo PostgreSQL đang chạy (mặc định cổng 5432).</li>
            <li>Tạo file <code className="bg-amber-100/80 px-1.5 py-0.5 rounded text-amber-800 font-mono">.env.local</code> ở thư mục gốc của dự án.</li>
            <li>Thêm cấu hình chính xác:
              <pre className="mt-1 bg-amber-100/50 p-2 rounded text-amber-900 font-mono overflow-x-auto text-[10px]">
                DATABASE_URL=postgresql://postgres:postgres@localhost:5432/htgo_money
              </pre>
            </li>
          </ol>
        </div>
      )}

      {/* Try Again / Reload buttons */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <Button 
          onClick={() => reset()}
          className="flex items-center gap-2 h-11 px-6 rounded-xl font-bold text-xs"
        >
          <RefreshCw className="w-4 h-4 stroke-[2.5]" />
          Thử kết nối lại
        </Button>
        
        <Button 
          variant="outline"
          onClick={() => window.location.reload()}
          className="h-11 px-6 rounded-xl font-bold text-xs border border-border-custom bg-white hover:bg-background"
        >
          Tải lại trang
        </Button>
      </div>
    </div>
  );
}
