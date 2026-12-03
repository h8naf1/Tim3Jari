"use client";

import React from "react";
import { Chip } from "@heroui/react";
import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";
import type {
  DecisionType,
  EventCategory,
  LoadBand,
} from "@/lib/engine/types";
import { labelPita } from "@/lib/engine/rules";

export const CATEGORY_STYLES: Record<
  EventCategory,
  { label: string; accent: string; bg: string; ink: string }
> = {
  kuliah: {
    label: "Kuliah",
    accent: "#2F6DB5",
    bg: "#E3EDF9",
    ink: "#1B4982",
  },
  organisasi: {
    label: "Organisasi",
    accent: "#C2570C",
    bg: "#FBE9DC",
    ink: "#8E3D05",
  },
  kerja: {
    label: "Kerja",
    accent: "#0F766E",
    bg: "#DDF1EE",
    ink: "#0B5650",
  },
  pribadi: {
    label: "Pribadi",
    accent: "#6B7A2A",
    bg: "#EEF1DC",
    ink: "#4D591B",
  },
  tugas: {
    label: "Tugas",
    accent: "#B83280",
    bg: "#F8E3EE",
    ink: "#8A205E",
  },
};

/** HeroUI <Chip> category pill with 6px status dot */
export function CategoryPill({ kategori }: { kategori: EventCategory }) {
  const cat = CATEGORY_STYLES[kategori];
  return (
    <Chip
      size="sm"
      variant="soft"
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium shrink-0 border-0"
      style={{ backgroundColor: cat.bg, color: cat.ink }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: cat.accent }}
        aria-hidden="true"
      />
      <Chip.Label>{cat.label}</Chip.Label>
    </Chip>
  );
}

/** HeroUI <Chip> semantic workload badge (always paired with icon + text) */
export function LoadBadge({
  skor,
  pita,
  compact = false,
}: {
  skor: number;
  pita: LoadBand;
  compact?: boolean;
}) {
  const color =
    pita === "ringan" ? "success" : pita === "padat" ? "warning" : "danger";

  const styles =
    pita === "ringan"
      ? "bg-[#E3F3EA]/90 text-[#124D31] border-[#1E7A4F]/20"
      : pita === "padat"
      ? "bg-[#FFF0D1]/90 text-[#5C3700] border-[#9A5B00]/22"
      : "bg-[#FBE4E1]/90 text-[#7A1812] border-[#B3261E]/22";

  const Icon =
    pita === "ringan"
      ? CheckCircle2
      : pita === "padat"
      ? AlertTriangle
      : AlertCircle;

  return (
    <Chip
      size="sm"
      color={color}
      variant="soft"
      className={`inline-flex items-center gap-1 rounded-full border font-medium text-xs tnum ${styles} ${
        compact ? "px-2 py-0.5" : "px-2.5 py-1"
      }`}
    >
      <Icon
        className="w-3.5 h-3.5 shrink-0"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <Chip.Label className="inline-flex items-center gap-1">
        <span>{skor}</span>
        {!compact && <span>{labelPita(pita)}</span>}
      </Chip.Label>
    </Chip>
  );
}

/** Seamless, unbroken hatched capacity/load progress bar (primary blue default for normal load) */
export function HatchedProgressBar({
  percent,
  tone = "accent",
  height = "md",
  thresholds,
  label,
}: {
  percent: number;
  tone?: "safe" | "caution" | "alert" | "accent";
  height?: "sm" | "md" | "lg";
  thresholds?: number[];
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const fillColor =
    tone === "safe"
      ? "bg-[#1E7A4F]"
      : tone === "caution"
      ? "bg-[#B4690E]"
      : tone === "alert"
      ? "bg-[#C9342B]"
      : "bg-[#2457D6]";

  const heightCls =
    height === "sm" ? "h-2" : height === "lg" ? "h-3" : "h-2.5";

  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={`relative w-full ${heightCls} rounded-full overflow-hidden hatch-track border border-[rgba(19,27,42,0.08)]`}
    >
      {clamped > 0 && (
        <div
          className={`h-full rounded-full ${fillColor} transition-[width] duration-300`}
          style={{ width: `${clamped}%` }}
        />
      )}
      {thresholds?.map((mark) => (
        <span
          key={mark}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 w-px bg-[#131B2A]/20"
          style={{ left: `${mark}%` }}
        />
      ))}
    </div>
  );
}

/** Quiet, honest AI provenance tag via HeroUI <Chip> — purple reserved exclusively for AI */
export function AITag({ text = "Catatan AI" }: { text?: string }) {
  return (
    <Chip
      size="sm"
      variant="soft"
      className="inline-flex items-center rounded-full bg-[#EFE9FD]/90 border border-[#6740D0]/20 text-[#35208A] px-2.5 py-0.5 text-xs font-medium"
    >
      <Chip.Label>{text}</Chip.Label>
    </Chip>
  );
}

export function DecisionIcon({ keputusan }: { keputusan: DecisionType }) {
  if (keputusan === "aman") {
    return (
      <CheckCircle2
        className="w-5 h-5 text-[#124D31] shrink-0"
        strokeWidth={1.75}
        aria-hidden="true"
      />
    );
  }
  if (keputusan === "bisa_dengan_syarat") {
    return (
      <AlertTriangle
        className="w-5 h-5 text-[#5C3700] shrink-0"
        strokeWidth={1.75}
        aria-hidden="true"
      />
    );
  }
  return (
    <AlertCircle
      className="w-5 h-5 text-[#7A1812] shrink-0"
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
        rx="12"
        fill="#FFFFFF"
        fillOpacity="0.82"
        stroke="#B8C5D6"
        strokeWidth="1.5"
      />
      <path d="M14 25H74" stroke="#DCE5F0" strokeWidth="1.5" />
      <path
        d="M28 8V15M60 8V15"
        stroke="#5B677D"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M35 41L41 47L53 35"
        stroke="#1E7A4F"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
