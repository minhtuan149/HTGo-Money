"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "@/lib/constants";
import { Lightbulb, X, ChevronDown, Shield } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTab } from "@/components/providers/TabProvider";

interface AppSidebarProps {
  onClose?: () => void;
}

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

interface SidebarNavItem {
  label: string;
  href?: string;
  icon: LucideIcon;
  children?: SidebarNavChild[];
}

interface SidebarNavChild {
  label: string;
  href: string;
  icon: LucideIcon;
}

function SidebarItem({ 
  item, 
  onClose,
  isOpen,
  onToggle,
  onNavigate,
}: { 
  item: SidebarNavItem; 
  onClose?: () => void;
  isOpen: boolean;
  onToggle: () => void;
  onNavigate: () => void;
}) {
  const { activeTab, setActiveTab } = useTab();
  
  const Icon = item.icon;
  const hasChildren = !!item.children;
  const itemTab = getTabFromHref(item.href || "");
  const hasActiveChild = hasChildren && item.children?.some((child) => activeTab === getTabFromHref(child.href));
  const isActive = activeTab === itemTab || hasActiveChild;

  const handleLinkClick = (e: React.MouseEvent, href: string) => {
    if (href === "/admin") {
      onNavigate();
      if (onClose) onClose();
      return;
    }
    e.preventDefault();
    const tab = getTabFromHref(href);
    setActiveTab(tab);
    onNavigate();
    if (onClose) onClose();
  };

  if (hasChildren) {
    return (
      <div className="w-full">
        <button
          onClick={onToggle}
          className={cn(
            "w-full flex items-center justify-between px-4 py-3 rounded-xl text-[15px] font-medium transition-all duration-200 cursor-pointer select-none border-none outline-none bg-transparent text-left",
            isActive
              ? "bg-[#F4FBF6] text-primary"
              : "text-secondary-text hover:bg-[#F4FBF6] hover:text-main-text"
          )}
        >
          <div className="flex items-center gap-3.5">
            <Icon className="w-5 h-5 shrink-0" />
            <span>{item.label}</span>
          </div>
          <ChevronDown 
            className={cn(
              "w-4 h-4 text-secondary-text transition-transform duration-200", 
              isOpen && "rotate-180 text-primary"
            )} 
          />
        </button>
        
        {isOpen && (
          <div className="mt-1 ml-6 pl-4 border-l border-[#E2ECE5] flex flex-col gap-1.5 animate-slide-up">
            {item.children?.map((child) => {
              const ChildIcon = child.icon;
              const isChildActive = activeTab === getTabFromHref(child.href);
              return (
                <Link
                  key={child.href}
                  href={child.href}
                  onClick={(e) => handleLinkClick(e, child.href)}
                  className={cn(
                    "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] font-medium transition-all duration-200",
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
      href={item.href || "#"}
      onClick={(e) => handleLinkClick(e, item.href || "#")}
      className={cn(
        "flex items-center gap-3.5 px-4 py-3 rounded-xl text-[15px] font-medium transition-all duration-200",
        isActive
          ? "bg-primary text-white shadow-sm shadow-primary/20"
          : "text-secondary-text hover:bg-[#F4FBF6] hover:text-main-text"
      )}
    >
      <Icon className="w-5 h-5 shrink-0" />
      <span>{item.label}</span>
    </Link>
  );
}

export default function AppSidebar({ onClose }: AppSidebarProps) {
  const { activeTab, setActiveTab, user } = useTab();
  const [manualOpenItemLabel, setManualOpenItemLabel] = useState<string | null>(null);

  const activeParentLabel = useMemo(() => {
    const activeParent = NAV_ITEMS.find((item) =>
      item.children?.some((child) => getTabFromHref(child.href) === activeTab)
    );

    return activeParent?.label ?? null;
  }, [activeTab]);

  const openItemLabel = manualOpenItemLabel ?? activeParentLabel;

  return (
    <aside className="flex flex-col h-full bg-[#FFFFFF] border-r border-[#E2ECE5] w-full animate-fade-in">
      {/* Sidebar Header */}
      <div className="flex h-20 shrink-0 items-center justify-between px-6 border-b border-[#E2ECE5]">
        <Link href="/" onClick={(e) => { e.preventDefault(); setActiveTab("dashboard"); if (onClose) onClose(); }} className="flex items-center gap-2">
          <Image
            src="/logo.svg"
            alt="HTGo Money"
            width={36}
            height={36}
            className="w-9 h-9 rounded-xl object-contain shrink-0"
          />
          <div>
            <h1 className="font-bold text-lg text-[#26332B] tracking-tight leading-none flex items-center gap-1.5">
              HTGo Money
              {user.tier === "pro" && (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-gradient-to-r from-amber-500 to-yellow-500 text-[8px] font-extrabold text-white uppercase tracking-wider shadow-sm leading-none">
                  PRO
                </span>
              )}
            </h1>
            <span className="text-[10px] text-secondary-text">Quản lý tài chính cá nhân</span>
          </div>
        </Link>
        {onClose && (
          <Button 
            variant="ghost" 
            size="icon" 
            className="md:hidden text-secondary-text hover:text-main-text" 
            onClick={onClose}
          >
            <X className="w-5 h-5" />
          </Button>
        )}
      </div>

      {/* Navigation Items */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => (
          <SidebarItem 
            key={item.label} 
            item={item} 
            onClose={onClose}
            isOpen={openItemLabel === item.label}
            onToggle={() => setManualOpenItemLabel((current) => {
              const visibleItemLabel = current ?? activeParentLabel;
              return visibleItemLabel === item.label ? null : item.label;
            })}
            onNavigate={() => setManualOpenItemLabel(null)}
          />
        ))}
        {user?.role === "admin" && (
          <SidebarItem
            key="Admin"
            item={{
              label: "Admin Dashboard",
              href: "/admin",
              icon: Shield,
            }}
            onClose={onClose}
            isOpen={false}
            onToggle={() => {}}
            onNavigate={() => setManualOpenItemLabel(null)}
          />
        )}
      </nav>

      {/* Savings Tip Banner */}
      <div className="p-4 border-t border-[#E2ECE5] mt-auto">
        <div className="relative overflow-hidden p-5 rounded-2xl bg-gradient-to-br from-[#E8F5E9] to-[#BFE3C7] border border-[#CDEAD5]">
          <div className="absolute -right-3 -bottom-3 w-16 h-16 rounded-full bg-[#FFFFFF]/10 blur-md pointer-events-none" />
          <div className="flex gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#FFFFFF] shrink-0">
              <Lightbulb className="w-4.5 h-4.5 text-primary" />
            </div>
            <div>
              <h4 className="font-semibold text-xs text-[#26332B] mb-0.5">Tiết kiệm hôm nay</h4>
              <p className="text-[11px] leading-relaxed text-[#26332B]/80 font-normal">
                Vững vàng tương lai. Quản lý chi tiêu thông minh, tự do tài chính bền vững.
              </p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
