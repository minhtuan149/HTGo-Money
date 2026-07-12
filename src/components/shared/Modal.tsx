"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export default function Modal({ isOpen, onClose, title, children }: ModalProps) {
  React.useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
      {/* Backdrop overlay */}
      <div 
        className="absolute inset-0 bg-[#26332B]/40 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />

      {/* Modal/BottomSheet container */}
      <div 
        className={cn(
          "relative bg-white w-full z-10 flex flex-col border border-border-custom shadow-xl transition-all duration-300",
          // Mobile: slide up from bottom, rounded top corners, safe area bottom padding
          "h-[80dvh] max-h-[80dvh] rounded-t-[24px] pb-safe animate-bottom-sheet-up md:animate-slide-up",
          // Desktop: centered panel, rounded all corners, max-width
          "md:h-auto md:max-h-[85vh] md:max-w-md md:rounded-2xl md:mx-4 md:mb-0"
        )}
      >
        {/* Drag handle/Indicator for mobile */}
        <div className="md:hidden flex justify-center py-2.5 shrink-0">
          <div className="w-12 h-1 bg-[#E2ECE5] rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 md:pt-5 shrink-0 border-b border-border-custom">
          <h3 className="font-bold text-[16px] text-main-text">{title}</h3>
          <Button 
            variant="ghost" 
            size="icon" 
            className="w-8 h-8 rounded-lg text-secondary-text hover:text-main-text" 
            onClick={onClose}
          >
            <X className="w-4.5 h-4.5" />
          </Button>
        </div>

        {/* Content body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {children}
        </div>
      </div>
    </div>
  );
}
