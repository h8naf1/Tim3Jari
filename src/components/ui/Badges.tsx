"use client";

import React from "react";
import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";
import type {
  DecisionType,
  EventCategory,
  LoadBand,
} from "@/lib/engine/types";
import { labelPita } from "@/lib/engine/rules";

export const CATEGORY_STYLES: Record<
  EventCategory,
  { label: string; accent: string }
> = {
  kuliah: { label: "Kuliah", accent: "#2F6DB5" },
  organisasi: { label: "Organisasi", accent: "#C2570C" },
  kerja: { label: "Kerja", accent: "#0F766E" },
  pribadi: { label: "Pribadi", accent: "#6B7A2A" },
  tugas: { label: "Tugas", accent: "#A22D71" },
};

export function LoadBadge({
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
      ? "bg-[#E7F4EC] text-[#14532D]"
      : pita === "padat"
      ? "bg-[#FEF3DC] text-[#713F12]"
      : "bg-[#FDE8E8] text-[#7F1D1D]";

  const Icon =
    pita === "ringan"
      ? CheckCircle2
      : pita === "padat"
      ? AlertTriangle
      : AlertCircle;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-[6px] font-medium font-mono-num ${styles} ${
        compact ? "px-1.5 py-0.5 text-[11px]" : "px-2 py-0.5 text-xs"
      }`}
    >
      <Icon
        className={compact ? "w-3 h-3 shrink-0" : "w-3.5 h-3.5 shrink-0"}
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <span>{skor}</span>
      {!compact && <span className="font-sans">{labelPita(pita)}</span>}
    </span>
  );
}

/** Quiet, honest AI provenance tag — no sparkle icon, no glow */
export function AITag({ text = "Catatan AI" }: { text?: string }) {
  return (
    <span className="inline-flex items-center rounded-[6px] bg-[#F5F2FC] border border-[#5B38C4]/20 text-[#462B99] px-2 py-0.5 text-xs font-medium">
      {text}
    </span>
  );
}

export function DecisionIcon({ keputusan }: { keputusan: DecisionType }) {
  if (keputusan === "aman") {
    return (
      <CheckCircle2
        className="w-5 h-5 text-[#14532D] shrink-0"
        strokeWidth={1.75}
        aria-hidden="true"
      />
    );
  }
  if (keputusan === "bisa_dengan_syarat") {
    return (
      <AlertTriangle
        className="w-5 h-5 text-[#713F12] shrink-0"
        strokeWidth={1.75}
        aria-hidden="true"
      />
    );
  }
  return (
    <AlertCircle
      className="w-5 h-5 text-[#7F1D1D] shrink-0"
      strokeWidth={1.75}
      aria-hidden="true"
    />
  );
}

/** Minimal geometric empty-day mark */
export function EmptyCalendarIllustration() {
  return (
    <svg
      width="88"
      height="68"
      viewBox="0 0 88 68"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="mx-auto"
    >
      <rect
        x="14"
        y="12"
        width="60"
        height="46"
        rx="8"
        fill="#FFFFFF"
        stroke="#C7C4BC"
        strokeWidth="1.5"
      />
      <path d="M14 25H74" stroke="#E6E4DF" strokeWidth="1.5" />
      <path
        d="M28 8V15M60 8V15"
        stroke="#71717A"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M35 41L41 47L53 35"
        stroke="#14532D"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
