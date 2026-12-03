"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";

export interface SheetModalProps {
  open: boolean;
  onClose: () => void;
  titleId: string;
  closeLabel?: string;
  maxWidthClass?: string;
  fullHeightMobile?: boolean;
  header: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Reusable accessible iOS frosted-glass bottom sheet / centered modal.
 * Consolidates Escape-key handling, backdrop click dismissal, mobile grabber bar,
 * and PWA safe-area sticky footer across all sheets in the app.
 */
export function SheetModal({
  open,
  onClose,
  titleId,
  closeLabel = "Tutup",
  maxWidthClass = "sm:max-w-[540px]",
  fullHeightMobile = false,
  header,
  footer,
  children,
}: SheetModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 bg-[#131B2A]/35 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className={`w-full max-w-[440px] ${maxWidthClass} ${
          fullHeightMobile
            ? "h-[90dvh] sm:h-auto sm:max-h-[88dvh]"
            : "max-h-[90dvh] sm:max-h-[86dvh]"
        } glass-sheet rounded-t-[28px] sm:rounded-[24px] flex flex-col animate-sheet overflow-hidden`}
      >
        <div className="sm:hidden flex justify-center pt-2.5">
          <span
            className="w-10 h-1 rounded-full bg-[#131B2A]/15"
            aria-hidden="true"
          />
        </div>

        <div className="px-5 pt-3.5 sm:pt-4 pb-3 border-b border-[rgba(19,27,42,0.08)]">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">{header}</div>
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="w-8 h-8 rounded-full glass-subtle hover:bg-white flex items-center justify-center text-[#445066] hover:text-[#131B2A] transition-colors shrink-0"
            >
              <X className="w-4 h-4" strokeWidth={1.6} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
          {children}
        </div>

        {footer && (
          <div
            className="px-4 pt-3.5 border-t border-[rgba(19,27,42,0.08)] bg-white/80 backdrop-blur-md flex flex-col gap-2"
            style={{
              paddingBottom: "max(16px, env(safe-area-inset-bottom, 0px))",
            }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
