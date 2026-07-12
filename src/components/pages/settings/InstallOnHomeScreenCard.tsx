"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Download, Share, Smartphone, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type BeforeInstallPromptChoice = {
  outcome: "accepted" | "dismissed";
  platform: string;
};

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<BeforeInstallPromptChoice>;
};

function isIosDevice() {
  if (typeof window === "undefined") return false;

  const userAgent = window.navigator.userAgent.toLowerCase();
  const platform = window.navigator.platform.toLowerCase();
  const touchMac = platform === "macintel" && window.navigator.maxTouchPoints > 1;

  return /iphone|ipad|ipod/.test(userAgent) || touchMac;
}

function isMobileViewport() {
  if (typeof window === "undefined") return false;

  return window.matchMedia("(max-width: 767px), (pointer: coarse)").matches;
}

function isRunningStandalone() {
  if (typeof window === "undefined") return false;

  const navigatorWithStandalone = window.navigator as Navigator & {
    standalone?: boolean;
  };

  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    navigatorWithStandalone.standalone === true
  );
}

function getServerSnapshot() {
  return false;
}

function subscribeNoop() {
  return () => {};
}

function subscribeMobileViewport(onStoreChange: () => void) {
  const media = window.matchMedia("(max-width: 767px), (pointer: coarse)");
  media.addEventListener("change", onStoreChange);

  return () => media.removeEventListener("change", onStoreChange);
}

function subscribeStandalone(onStoreChange: () => void) {
  const media = window.matchMedia("(display-mode: standalone)");
  media.addEventListener("change", onStoreChange);
  window.addEventListener("appinstalled", onStoreChange);

  return () => {
    media.removeEventListener("change", onStoreChange);
    window.removeEventListener("appinstalled", onStoreChange);
  };
}

export default function InstallOnHomeScreenCard() {
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalling, setIsInstalling] = useState(false);
  const [statusText, setStatusText] = useState("");
  const isIos = useSyncExternalStore(
    subscribeNoop,
    isIosDevice,
    getServerSnapshot
  );
  const isMobile = useSyncExternalStore(
    subscribeMobileViewport,
    isMobileViewport,
    getServerSnapshot
  );
  const isStandalone = useSyncExternalStore(
    subscribeStandalone,
    isRunningStandalone,
    getServerSnapshot
  );

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
      setStatusText("");
    };

    const handleAppInstalled = () => {
      setInstallPrompt(null);
      setStatusText("Ứng dụng đã được thêm vào màn hình chính.");
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const helperText = useMemo(() => {
    if (isStandalone) return "Bạn đang mở HTGo Money như một ứng dụng.";
    if (installPrompt) return "Cài HTGo Money để mở nhanh như app trên điện thoại.";
    if (isIos) return "Trên iPhone/iPad, dùng nút Chia sẻ của Safari để thêm app.";
    return "Nếu trình duyệt hỗ trợ, tùy chọn cài đặt sẽ hiện sau khi tải trang.";
  }, [installPrompt, isIos, isStandalone]);

  const handleInstall = async () => {
    if (!installPrompt) return;

    setIsInstalling(true);
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;

    setInstallPrompt(null);
    setIsInstalling(false);
    setStatusText(
      choice.outcome === "accepted"
        ? "Đang hoàn tất cài đặt HTGo Money."
        : "Bạn có thể cài lại bất cứ lúc nào từ mục này."
    );
  };

  if (!isMobile) return null;

  return (
    <div className="p-5 md:p-6 rounded-2xl border border-border-custom bg-white shadow-[0_2px_8px_rgba(0,0,0,0.01)] space-y-4 md:hidden">
      <h3 className="font-bold text-sm md:text-base text-main-text flex items-center gap-2">
        <Smartphone className="w-5 h-5 text-primary" />
        Thêm vào màn hình chính
      </h3>

      <div className="space-y-3">
        <p className="text-xs leading-relaxed text-secondary-text">
          {helperText}
        </p>

        {isStandalone ? (
          <div className="flex items-center gap-2 rounded-xl bg-primary-light px-3 py-2 text-xs font-bold text-primary-dark">
            <CheckCircle2 className="w-4 h-4" />
            Đã cài trên thiết bị
          </div>
        ) : installPrompt ? (
          <Button
            type="button"
            className="w-full text-xs h-10 font-semibold"
            onClick={handleInstall}
            disabled={isInstalling}
          >
            <Download className="w-4 h-4" />
            {isInstalling ? "Đang mở cài đặt..." : "Thêm vào màn hình chính"}
          </Button>
        ) : isIos ? (
          <div className="rounded-xl border border-border-custom bg-background/70 px-3 py-3 text-xs text-main-text">
            <div className="flex items-center gap-2 font-bold">
              <Share className="w-4 h-4 text-primary" />
              Safari
            </div>
            <p className="mt-2 leading-relaxed text-secondary-text">
              Chạm Chia sẻ, sau đó chọn Thêm vào Màn hình chính.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-border-custom bg-background/70 px-3 py-3 text-xs leading-relaxed text-secondary-text">
            Mở menu trình duyệt và chọn Cài đặt ứng dụng hoặc Thêm vào màn hình
            chính.
          </div>
        )}

        {statusText ? (
          <p className="text-[10px] font-semibold text-primary">{statusText}</p>
        ) : null}
      </div>
    </div>
  );
}
