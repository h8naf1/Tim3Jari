import type React from "react";

export type ActiveTab = "kalender" | "beban" | "tugas" | "profil";

export interface NavItemDef {
  id: ActiveTab;
  label: string;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  count?: number;
}
