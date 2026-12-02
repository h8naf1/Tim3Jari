"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CalendarClock,
  MapPin,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import type {
  ConflictItem,
  EventCategory,
  EventItem,
} from "@/lib/engine/types";
import {
  HARI_SINGKAT,
  formatJam,
  formatTanggalPendek,
} from "@/lib/engine/rules";
import { CATEGORY_STYLES } from "@/components/ui/Badges";

interface EventDetailSheetProps {
  event: EventItem | null;
  weekDates: string[];
  conflicts: ConflictItem[];
  onClose: () => void;
  onUpdate: (updated: EventItem) => void;
  onDelete: (id: string) => void;
}

const SOURCE_LABELS: Record<string, string> = {
  ai: "Kalimat AI",
  whatsapp: "Pesan WhatsApp",
  krs: "Impor KRS",
  ics: "Impor .ics",
  google_calendar: "Google Calendar",
  organisasi: "Profil organisasi",
  tugas: "Slot tugas",
  manual: "Input manual",
};

export function EventDetailSheet({
  event,
  weekDates,
  conflicts,
  onClose,
  onUpdate,
  onDelete,
}: EventDetailSheetProps) {
  const [editing, setEditing] = useState(false);
  const [judul, setJudul] = useState("");
  const [kategori, setKategori] = useState<EventCategory>("kuliah");
  const [tanggal, setTanggal] = useState("");
  const [mulaiMenit, setMulaiMenit] = useState(540);
  const [selesaiMenit, setSelesaiMenit] = useState(660);
  const [lokasi, setLokasi] = useState("");

  useEffect(() => {
    if (event) {
      setEditing(false);
      setJudul(event.judul);
      setKategori(event.kategori);
      setTanggal(event.tanggal);
      setMulaiMenit(event.mulaiMenit);
      setSelesaiMenit(event.selesaiMenit);
      setLokasi(event.lokasi);
    }
  }, [event]);

  if (!event) return null;

  const cat = CATEGORY_STYLES[event.kategori];
  const relatedConflicts = conflicts.filter(
    (c) =>
      (c.level === "keras" || c.level === "lunak") &&
      c.eventIds.includes(event.id)
  );

  const timeToStr = (min: number) =>
    `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(
      min % 60
    ).padStart(2, "0")}`;

  const strToTime = (val: string, fallback: number) => {
    const [h, m] = val.split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return fallback;
    return h * 60 + m;
  };

  const handleSaveEdit = () => {
    onUpdate({
      ...event,
      judul: judul.trim() || event.judul,
      kategori,
      tanggal,
      mulaiMenit,
      selesaiMenit: Math.max(mulaiMenit + 30, selesaiMenit),
      lokasi: lokasi.trim(),
    });
    setEditing(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 bg-[#18181B]/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-sheet-title"
    >
      <div className="w-full max-w-[440px] sm:max-w-[480px] max-h-[90dvh] sm:max-h-[85dvh] bg-white rounded-t-[20px] sm:rounded-[16px] shadow-float hairline flex flex-col animate-sheet overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-[rgba(24,24,27,0.08)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#52525B]">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: cat.accent }}
                  />
                  {cat.label}
                </span>
                {event.sumber && SOURCE_LABELS[event.sumber] && (
                  <>
                    <span className="text-[#A1A1AA]">·</span>
                    <span className="text-[#71717A]">
                      {SOURCE_LABELS[event.sumber]}
                    </span>
                  </>
                )}
              </div>
              <h2
                id="detail-sheet-title"
                className="mt-1.5 text-[20px] font-medium text-[#18181B] leading-[1.3]"
              >
                {editing ? "Ubah kegiatan" : event.judul}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup rincian"
              className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[#52525B] hover:bg-[#F0EEEA] transition-colors"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-3">
          {!editing ? (
            <>
              <div className="flex items-center gap-3 text-sm text-[#18181B] font-mono-num">
                <CalendarClock
                  className="w-4 h-4 text-[#71717A] shrink-0"
                  strokeWidth={1.5}
                />
                <span>
                  {formatTanggalPendek(event.tanggal)} ·{" "}
                  {formatJam(event.mulaiMenit)}–{formatJam(event.selesaiMenit)}
                </span>
              </div>

              <div className="flex items-center gap-3 text-sm text-[#18181B]">
                <MapPin
                  className="w-4 h-4 text-[#71717A] shrink-0"
                  strokeWidth={1.5}
                />
                <span>{event.lokasi || "Lokasi belum ditentukan"}</span>
              </div>

              {relatedConflicts.length > 0 && (
                <div className="flex flex-col gap-2 mt-2">
                  {relatedConflicts.map((c) => (
                    <div
                      key={c.id}
                      className={`rounded-[8px] p-3 text-xs leading-[1.45] flex items-start gap-2 ${
                        c.level === "keras"
                          ? "bg-[#FDE8E8] text-[#7F1D1D]"
                          : "bg-[#FEF3DC] text-[#713F12]"
                      }`}
                    >
                      {c.level === "keras" ? (
                        <AlertCircle
                          className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]"
                          strokeWidth={1.5}
                        />
                      ) : (
                        <AlertTriangle
                          className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]"
                          strokeWidth={1.5}
                        />
                      )}
                      <span>{c.pesan}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col gap-3">
              <div>
                <label className="block text-xs text-[#71717A] mb-1">
                  Judul kegiatan
                </label>
                <input
                  type="text"
                  value={judul}
                  onChange={(e) => setJudul(e.target.value)}
                  className="w-full h-10 rounded-[8px] border border-[#C7C4BC] px-3 text-base sm:text-sm text-[#18181B]"
                />
              </div>

              <div>
                <span className="block text-xs text-[#71717A] mb-1">
                  Kategori
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(CATEGORY_STYLES) as EventCategory[]).map(
                    (k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setKategori(k)}
                        className={`h-8 px-2.5 rounded-[6px] text-xs font-medium border transition-colors ${
                          kategori === k
                            ? "bg-[#EDF2FD] border-[#2457D6] text-[#163A91]"
                            : "bg-white border-[rgba(24,24,27,0.1)] text-[#52525B]"
                        }`}
                      >
                        {CATEGORY_STYLES[k].label}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <span className="block text-xs text-[#71717A] mb-1">
                  Hari ({formatTanggalPendek(tanggal)})
                </span>
                <div className="grid grid-cols-7 gap-1 bg-[#F7F6F3] rounded-[8px] p-1">
                  {weekDates.map((d, idx) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setTanggal(d)}
                      className={`h-9 rounded-[6px] text-xs font-medium transition-colors ${
                        tanggal === d
                          ? "bg-[#2457D6] text-white"
                          : "text-[#18181B] hover:bg-white"
                      }`}
                    >
                      {HARI_SINGKAT[idx]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#71717A] mb-1">
                    Mulai
                  </label>
                  <input
                    type="time"
                    value={timeToStr(mulaiMenit)}
                    onChange={(e) =>
                      setMulaiMenit(strToTime(e.target.value, mulaiMenit))
                    }
                    className="w-full h-10 rounded-[8px] border border-[#C7C4BC] px-3 text-base sm:text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#71717A] mb-1">
                    Selesai
                  </label>
                  <input
                    type="time"
                    value={timeToStr(selesaiMenit)}
                    onChange={(e) =>
                      setSelesaiMenit(strToTime(e.target.value, selesaiMenit))
                    }
                    className="w-full h-10 rounded-[8px] border border-[#C7C4BC] px-3 text-base sm:text-sm font-mono-num"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#71717A] mb-1">
                  Lokasi
                </label>
                <input
                  type="text"
                  value={lokasi}
                  onChange={(e) => setLokasi(e.target.value)}
                  className="w-full h-10 rounded-[8px] border border-[#C7C4BC] px-3 text-base sm:text-sm text-[#18181B]"
                />
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-[rgba(24,24,27,0.08)]">
          {!editing ? (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="h-10 rounded-[8px] bg-[#F7F6F3] hover:bg-[#F0EEEA] hairline text-[#18181B] text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Pencil className="w-4 h-4 text-[#71717A]" strokeWidth={1.5} />
                Ubah acara
              </button>
              <button
                type="button"
                onClick={() => onDelete(event.id)}
                className="h-10 rounded-[8px] bg-[#FDE8E8] hover:bg-[#FAD4D4] text-[#7F1D1D] text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                Hapus
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleSaveEdit}
                className="h-10 rounded-[8px] bg-[#2457D6] text-white text-sm font-medium"
              >
                Simpan perubahan
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="h-10 rounded-[8px] bg-white border border-[#C7C4BC] text-[#18181B] text-sm font-medium"
              >
                Batal
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
