"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "@/lib/constants";
import { useTab } from "@/components/providers/TabProvider";

function getTabFromHref(href: string): string {
  if (href === "/") return "dashboard";
  if (href === "/giao-dich") return "transactions";
  if (href === "/ngan-sach") return "budget";
  if (href === "/ho-so-no") return "debts";
  if (href === "/hop-dong-no") return "debt-contracts";
  if (href === "/doi-tac") return "partners";
  if (href === "/bao-cao") return "reports";
  if (href === "/cai-dat") return "settings";
  return "";
}

export default function BottomNavigation() {
  const { activeTab, setActiveTab } = useTab();
  const [openPopupLabel, setOpenPopupLabel] = useState<string | null>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const isPopupOpen = openPopupLabel !== null;

  // Close popup when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent | TouchEvent) {
      if (popupRef.current && !popupRef.current.contains(event.target as Node)) {
        setOpenPopupLabel(null);
      }
    }

    if (isPopupOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isPopupOpen]);

  const handleLinkClick = (e: React.MouseEvent, href: string) => {
    e.preventDefault();
    const tab = getTabFromHref(href);
    setActiveTab(tab);
    setOpenPopupLabel(null);
  };

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-border-custom z-40 pb-safe shadow-[0_-4px_16px_rgba(0,0,0,0.03)]">
      <div className="flex justify-around items-center h-16 px-2 relative" ref={popupRef}>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const hasChildren = !!item.children;
          const itemTab = getTabFromHref(item.href || "");
          const hasActiveChild = hasChildren && item.children.some((child) => getTabFromHref(child.href) === activeTab);
          const isActive = activeTab === itemTab || hasActiveChild;

          if (hasChildren) {
            return (
              <div key={item.label} className="flex-1 h-full relative">
                <button
                  onClick={() => setOpenPopupLabel((current) => (current === item.label ? null : item.label))}
                  className="w-full h-full flex flex-col items-center justify-center py-2 transition-all duration-150 relative active:scale-95 cursor-pointer border-none bg-transparent outline-none"
                >
                  <div
                    className={cn(
                      "flex items-center justify-center p-1 rounded-xl transition-all duration-200",
                      isActive ? "text-primary scale-110" : "text-secondary-text"
                    )}
                  >
                    <Icon className="w-5.5 h-5.5" />
                  </div>
                  <span
                    className={cn(
                      "text-[10px] font-semibold mt-0.5 transition-all duration-200 tracking-tight",
                      isActive ? "text-primary font-bold" : "text-secondary-text/80"
                    )}
                  >
                    {item.label}
                  </span>

                  {isActive && (
                    <span className="absolute bottom-1.5 w-1 h-1 rounded-full bg-primary" />
                  )}
                </button>

                {/* Popover Menu above the item */}
                {openPopupLabel === item.label && (
                  <div className="absolute bottom-18 left-1/2 -translate-x-1/2 w-36 bg-white rounded-2xl shadow-xl border border-border-custom flex flex-col p-1.5 z-50 animate-slide-up">
                    {/* Small triangle arrow */}
                    <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-r border-b border-border-custom rotate-45" />

                    {item.children?.map((child) => {
                      const ChildIcon = child.icon;
                      const isChildActive = activeTab === getTabFromHref(child.href);
                      return (
                        <Link
                          key={child.href}
                          href={child.href}
                          onClick={(e) => handleLinkClick(e, child.href)}
                          className={cn(
                            "flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 relative z-10",
                            isChildActive
                              ? "bg-primary text-white shadow-sm shadow-primary/20"
                              : "text-secondary-text hover:bg-[#F4FBF6] hover:text-main-text"
                          )}
                        >
                          <ChildIcon className="w-4.5 h-4.5 shrink-0" />
                          <span>{child.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href || "#"}
              onClick={(e) => handleLinkClick(e, item.href || "#")}
              className="flex flex-col items-center justify-center flex-1 h-full py-2 transition-all duration-150 relative active:scale-95 cursor-pointer"
            >
              <div
                className={cn(
                  "flex items-center justify-center p-1 rounded-xl transition-all duration-200",
                  isActive ? "text-primary scale-110" : "text-secondary-text"
                )}
              >
                <Icon className="w-5.5 h-5.5" />
              </div>
              <span
                className={cn(
                  "text-[10px] font-semibold mt-0.5 transition-all duration-200 tracking-tight",
                  isActive ? "text-primary font-bold" : "text-secondary-text/80"
                )}
              >
                {item.label}
              </span>

              {isActive && (
                <span className="absolute bottom-1.5 w-1 h-1 rounded-full bg-primary" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
