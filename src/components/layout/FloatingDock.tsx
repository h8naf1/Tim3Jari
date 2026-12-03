"use client";

import React from "react";
import { Plus } from "lucide-react";
import { AppButton } from "@/ui";
import type { ActiveTab, NavItemDef } from "./types";

interface FloatingDockProps {
  activeTab: ActiveTab;
  navItems: NavItemDef[];
  onSelectTab: (tab: ActiveTab) => void;
  onQuickAdd: () => void;
}

/** Light Apple Liquid Glass floating bottom dock for mobile & tablet PWA (< 1024px) */
export function FloatingDock({
  activeTab,
  navItems,
  onSelectTab,
  onQuickAdd,
}: FloatingDockProps) {
  return (
    <div
      className="lg:hidden fixed inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-30 flex items-center justify-center gap-2.5 pointer-events-none"
      style={{ bottom: "max(16px, env(safe-area-inset-bottom, 0px))" }}
    >
      <nav
        aria-label="Navigasi utama"
        className="pointer-events-auto glass-dock rounded-full p-1.5 flex items-center gap-1"
      >
        {navItems.map(({ id, label, Icon, count }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-label={label}
              aria-current={active ? "page" : undefined}
              className={`relative h-10 rounded-full inline-flex items-center justify-center gap-1.5 transition-colors active:scale-[0.97] ${
                active
                  ? "bg-[#DCE7FC] text-[#13317D] border border-[#2457D6]/20 px-3.5 font-semibold shadow-subtle"
                  : "w-10 text-[#445066] hover:text-[#131B2A] hover:bg-[#131B2A]/[0.06]"
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  active ? "text-[#2457D6]" : "text-[#445066]"
                }`}
                strokeWidth={active ? 1.9 : 1.6}
              />
              {active && <span className="text-xs leading-none">{label}</span>}
              {!active && count !== undefined && (
                <span
                  className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-[#2457D6]"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </nav>

      <AppButton
        tone="primary"
        size="lg"
        isIconOnly
        aria-label="Tambah kegiatan baru"
        onClick={onQuickAdd}
        className="pointer-events-auto border border-white/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_12px_28px_-6px_rgba(36,87,214,0.45)] shrink-0"
      >
        <Plus className="w-5 h-5" strokeWidth={2} />
      </AppButton>
    </div>
  );
}
