"use client";

import React from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import type {
  DecisionType,
  EventCategory,
  LoadBand,
} from "@/lib/engine/types";
import { labelPita } from "@/lib/engine/rules";

export const CATEGORY_STYLES: Record<
  EventCategory,
  { label: string; accent: string; bg: string }
> = {
  kuliah: { label: "Kuliah", accent: "#2F6DB5", bg: "#E3EDF9" },
  organisasi: { label: "Organisasi", accent: "#C2570C", bg: "#FBE9DC" },
  kerja: { label: "Kerja", accent: "#0F766E", bg: "#DDF1EE" },
  pribadi: { label: "Pribadi", accent: "#6B7A2A", bg: "#EEF1DC" },
  tugas: { label: "Tugas", accent: "#B83280", bg: "#F8E3EE" },
};

export function LoadChip({
  skor,
  pita,
  compact = false,
}: {
  skor: number;
  pita: LoadBand;
  compact?: boolean;
}) {
  const styles =
    pita === "ringan"
      ? "bg-[#E3F3EA] text-[#124D31]"
      : pita === "padat"
      ? "bg-[#FFF0D1] text-[#5C3700]"
      : "bg-[#FBE4E1] text-[#7A1812]";

  const Icon =
    pita === "ringan"
      ? CheckCircle2
      : pita === "padat"
      ? AlertTriangle
      : AlertCircle;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-semibold tnum ${styles} ${
        compact ? "px-1.5 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
      }`}
    >
      <Icon className={compact ? "w-3 h-3 shrink-0" : "w-3.5 h-3.5 shrink-0"} />
      <span>{skor}</span>
      {!compact && <span>{labelPita(pita)}</span>}
    </span>
  );
}

export function AIBadge({ text = "AI" }: { text?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#6740D0] text-white px-2.5 py-0.5 text-xs font-semibold tracking-[0.02em]">
      <Sparkles className="w-3 h-3" />
      <span>{text}</span>
    </span>
  );
}

export function DecisionIcon({ keputusan }: { keputusan: DecisionType }) {
  if (keputusan === "aman") {
    return <CheckCircle2 className="w-6 h-6 text-[#1E7A4F] shrink-0" />;
  }
  if (keputusan === "bisa_dengan_syarat") {
    return <AlertTriangle className="w-6 h-6 text-[#8A5300] shrink-0" />;
  }
  return <AlertCircle className="w-6 h-6 text-[#B3261E] shrink-0" />;
}

/** Original minimal line-art SVG for empty state (per DESIGN-PWA.md: custom open SVG) */
export function EmptyCalendarIllustration() {
  return (
    <svg
      width="120"
      height="96"
      viewBox="0 0 120 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="mx-auto"
    >
      <rect
        x="20"
        y="18"
        width="80"
        height="64"
        rx="14"
        fill="#FFFFFF"
        stroke="#14181D"
        strokeWidth="2"
      />
      <path
        d="M20 36H100"
        stroke="#14181D"
        strokeWidth="2"
      />
      <rect x="34" y="11" width="6" height="14" rx="3" fill="#2457D6" />
      <rect x="80" y="11" width="6" height="14" rx="3" fill="#2457D6" />
      <circle cx="48" cy="56" r="10" fill="#C6F2C2" />
      <path
        d="M44 56L47 59L53 53"
        stroke="#12400F"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M66 53H84M66 61H78"
        stroke="#7C8696"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
