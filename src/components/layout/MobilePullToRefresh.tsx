"use client";

import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import AppLoadingScreen from "@/components/shared/AppLoadingScreen";

interface MobilePullToRefreshProps {
  children: React.ReactNode;
  className?: string;
  resetKey?: string;
}

const PULL_THRESHOLD = 74;
const MAX_PULL = 104;

function isMobileViewport() {
  return window.matchMedia("(max-width: 767px)").matches;
}

function isFormControl(target: EventTarget | null) {
  return target instanceof Element
    ? Boolean(target.closest("input, textarea, select, [contenteditable='true']"))
    : false;
}

export default function MobilePullToRefresh({
  children,
  className,
  resetKey,
}: MobilePullToRefreshProps) {
  const scrollRef = useRef<HTMLElement>(null);
  const startYRef = useRef(0);
  const pullingRef = useRef(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    pullingRef.current = false;
    scrollRef.current?.scrollTo({ top: 0, left: 0 });
    const frame = window.requestAnimationFrame(() => setPullDistance(0));

    return () => window.cancelAnimationFrame(frame);
  }, [resetKey]);

  useEffect(() => {
    const preventZoom = (event: Event) => event.preventDefault();
    const preventPinchZoom = (event: TouchEvent) => {
      if (event.touches.length > 1) {
        event.preventDefault();
      }
    };

    document.addEventListener("gesturestart", preventZoom);
    document.addEventListener("gesturechange", preventZoom);
    document.addEventListener("gestureend", preventZoom);
    document.addEventListener("touchmove", preventPinchZoom, { passive: false });
    document.addEventListener("dblclick", preventZoom, { passive: false });

    return () => {
      document.removeEventListener("gesturestart", preventZoom);
      document.removeEventListener("gesturechange", preventZoom);
      document.removeEventListener("gestureend", preventZoom);
      document.removeEventListener("touchmove", preventPinchZoom);
      document.removeEventListener("dblclick", preventZoom);
    };
  }, []);

  const handleTouchStart = (event: React.TouchEvent<HTMLElement>) => {
    if (!isMobileViewport() || isRefreshing || isFormControl(event.target)) {
      return;
    }

    const scrollElement = scrollRef.current;
    if (scrollElement && scrollElement.scrollTop <= 0) {
      startYRef.current = event.touches[0].clientY;
      pullingRef.current = true;
    }
  };

  const handleTouchMove = (event: React.TouchEvent<HTMLElement>) => {
    if (!pullingRef.current || isRefreshing) {
      return;
    }

    const scrollElement = scrollRef.current;
    const distance = event.touches[0].clientY - startYRef.current;

    if (!scrollElement || scrollElement.scrollTop > 0 || distance <= 0) {
      pullingRef.current = false;
      setPullDistance(0);
      return;
    }

    const easedDistance = Math.min(MAX_PULL, distance * 0.52);
    if (easedDistance > 8) {
      event.preventDefault();
    }
    setPullDistance(easedDistance);
  };

  const handleTouchEnd = () => {
    if (!pullingRef.current || isRefreshing) {
      return;
    }

    pullingRef.current = false;

    if (pullDistance >= PULL_THRESHOLD) {
      setIsRefreshing(true);
      setPullDistance(PULL_THRESHOLD);
      window.requestAnimationFrame(() => {
        window.location.reload();
      });
      return;
    }

    setPullDistance(0);
  };

  const progress = Math.min(1, pullDistance / PULL_THRESHOLD);
  const indicatorVisible = pullDistance > 0 || isRefreshing;

  return (
    <main
      ref={scrollRef}
      className={cn("relative", className)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      {isRefreshing && <AppLoadingScreen fixed />}

      <div
        aria-hidden="true"
        className={cn(
          "md:hidden fixed left-0 right-0 top-[calc(env(safe-area-inset-top,0px)+0.75rem)] z-50 mx-auto flex h-10 w-10 origin-center items-center justify-center rounded-full border border-border-custom bg-white text-primary shadow-lg transition-opacity duration-150",
          indicatorVisible ? "opacity-100" : "opacity-0"
        )}
        style={{
          transform: `translateY(${Math.max(-4, pullDistance - 46)}px) scale(${0.82 + progress * 0.18})`,
        }}
      >
        <RefreshCw
          className={cn("h-5 w-5", isRefreshing && "animate-spin")}
          style={{ transform: isRefreshing ? undefined : `rotate(${progress * 220}deg)` }}
        />
      </div>

      <div
        className="min-h-full transition-transform duration-150 ease-out"
        style={{
          transform: pullDistance > 0 ? `translateY(${Math.min(34, pullDistance * 0.36)}px)` : undefined,
        }}
      >
        {children}
      </div>
    </main>
  );
}
