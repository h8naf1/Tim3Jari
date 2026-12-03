"use client";

import React from "react";
import { FileUp, MessageSquare, Plus } from "lucide-react";
import { AppButton } from "@/ui";
import type { ActiveTab, NavItemDef } from "./types";

interface DesktopSidebarProps {
  userName: string;
  kapasitasJamPerHari: number;
  activeTab: ActiveTab;
  navItems: NavItemDef[];
  onSelectTab: (tab: ActiveTab) => void;
  onOpenAdd: (tab: "ai" | "whatsapp") => void;
  onOpenImport: () => void;
}

export function DesktopSidebar({
  userName,
  kapasitasJamPerHari,
  activeTab,
  navItems,
  onSelectTab,
  onOpenAdd,
  onOpenImport,
}: DesktopSidebarProps) {
  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-[264px] lg:shrink-0 lg:sticky lg:top-0 lg:h-dvh glass-bar border-r p-4 overflow-y-auto">
      <div className="flex items-center gap-2.5 px-2 py-1.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/icon.svg"
          alt="Penjadwal Cerdas"
          className="w-7 h-7 rounded-[8px] shrink-0 shadow-subtle"
        />
        <span className="text-[15px] font-semibold text-[#131B2A] tracking-[-0.015em]">
          Penjadwal Cerdas
        </span>
      </div>

      <div className="mt-5 flex flex-col gap-2">
        <AppButton tone="primary" fullWidth onClick={() => onOpenAdd("ai")}>
          <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          Tambah kegiatan
        </AppButton>

        <div className="grid grid-cols-2 gap-2">
          <AppButton
            tone="glass"
            size="sm"
            className="h-9"
            onClick={() => onOpenAdd("whatsapp")}
          >
            <MessageSquare
              className="w-3.5 h-3.5 text-[#5B677D]"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            WhatsApp
          </AppButton>
          <AppButton
            tone="glass"
            size="sm"
            className="h-9"
            onClick={onOpenImport}
          >
            <FileUp
              className="w-3.5 h-3.5 text-[#5B677D]"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            KRS / .ics
          </AppButton>
        </div>
      </div>

      <p className="mt-6 mb-2 px-2.5 text-xs font-medium text-[#5B677D]">
        Ruang kerja
      </p>
      <nav aria-label="Navigasi desktop" className="flex flex-col gap-1">
        {navItems.map(({ id, label, Icon, count }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`h-10 px-3 rounded-[12px] flex items-center justify-between text-sm transition-colors ${
                active
                  ? "bg-[#DCE7FC]/90 text-[#13317D] font-semibold border border-[#2457D6]/20 shadow-subtle"
                  : "text-[#445066] hover:bg-white/60 hover:text-[#131B2A]"
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? "text-[#2457D6]" : "text-[#5B677D]"
                  }`}
                  strokeWidth={active ? 1.8 : 1.6}
                />
                <span>{label}</span>
              </span>
              {count !== undefined && (
                <span
                  className={`text-xs tnum px-2 py-0.5 rounded-full ${
                    active
                      ? "bg-[#2457D6]/15 text-[#13317D]"
                      : "bg-[#131B2A]/[0.06] text-[#5B677D]"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto pt-4">
        <div className="rounded-[16px] glass-subtle p-3.5">
          <p className="text-sm font-semibold text-[#131B2A]">{userName}</p>
          <p className="text-xs text-[#5B677D] tnum mt-0.5">
            Kapasitas {kapasitasJamPerHari} jam/hari · WIB
          </p>
        </div>
      </div>
    </aside>
  );
}
