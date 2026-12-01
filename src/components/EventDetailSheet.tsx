"use client";

import React from "react";
import {
  AlertCircle,
  AlertTriangle,
  CalendarClock,
  MapPin,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import type { ConflictItem, EventItem } from "@/lib/engine/types";
import { formatJam, formatTanggalPendek } from "@/lib/engine/rules";
import { CATEGORY_STYLES } from "@/components/ui/Badges";

interface EventDetailSheetProps {
  event: EventItem | null;
  conflicts: ConflictItem[];
  onClose: () => void;
  onDelete: (id: string) => void;
}

export function EventDetailSheet({
  event,
  conflicts,
  onClose,
  onDelete,
}: EventDetailSheetProps) {
  if (!event) return null;

  const cat = CATEGORY_STYLES[event.kategori];
  const relatedConflicts = conflicts.filter(
    (c) =>
      (c.level === "keras" || c.level === "lunak") &&
      c.eventIds.includes(event.id)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#14181D]/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-sheet-title"
    >
      <div className="w-full max-w-[430px] bg-white rounded-t-[28px] elevation-2 flex flex-col animate-sheet overflow-hidden">
        <div className="pt-3 px-4 pb-3 border-b border-[#E2E6EC]">
          <div className="w-9 h-1 rounded-full bg-[#E2E6EC] mx-auto mb-3" />
          <div className="flex items-start justify-between gap-2">
            <div>
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                style={{ backgroundColor: cat.bg, color: "#14181D" }}
              >
                <Tag className="w-3 h-3" style={{ color: cat.accent }} />
                {cat.label}
              </span>
              <h2
                id="detail-sheet-title"
                className="mt-2 font-heading text-[22px] font-bold text-[#14181D] leading-[1.3]"
              >
                {event.judul}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup rincian"
              className="w-11 h-11 rounded-full flex items-center justify-center text-[#586271] hover:bg-[#EDF0F4]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 flex flex-col gap-3">
          <div className="flex items-center gap-3 text-sm text-[#14181D] tnum">
            <CalendarClock className="w-5 h-5 text-[#586271] shrink-0" />
            <span>
              {formatTanggalPendek(event.tanggal)} ·{" "}
              <strong>
                {formatJam(event.mulaiMenit)}–{formatJam(event.selesaiMenit)}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-3 text-sm text-[#14181D]">
            <MapPin className="w-5 h-5 text-[#586271] shrink-0" />
            <span>{event.lokasi || "Lokasi belum ditentukan"}</span>
          </div>

          {relatedConflicts.length > 0 && (
            <div className="flex flex-col gap-2 mt-1">
              {relatedConflicts.map((c) => (
                <div
                  key={c.id}
                  className={`rounded-[12px] p-3 text-sm flex items-start gap-2.5 ${
                    c.level === "keras"
                      ? "bg-[#FBE4E1] text-[#7A1812]"
                      : "bg-[#FFF0D1] text-[#5C3700]"
                  }`}
                >
                  {c.level === "keras" ? (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#B3261E]" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#8A5300]" />
                  )}
                  <span className="leading-[1.45]">{c.pesan}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-[#E2E6EC] grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onDelete(event.id)}
            className="h-12 rounded-full bg-[#FBE4E1] text-[#7A1812] text-sm font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
            Hapus acara
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-12 rounded-full bg-[#CFE8FF] text-[#0B2E52] text-sm font-semibold"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
