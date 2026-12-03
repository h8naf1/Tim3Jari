"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CalendarClock,
  MapPin,
  Pencil,
  Trash2,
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
import { AppButton, CATEGORY_STYLES, CategoryPill, SheetModal } from "@/ui";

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
    <SheetModal
      open={Boolean(event)}
      onClose={onClose}
      titleId="detail-sheet-title"
      closeLabel="Tutup rincian"
      maxWidthClass="sm:max-w-[480px]"
      header={
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#445066]">
            <CategoryPill kategori={event.kategori} />
            {event.sumber && SOURCE_LABELS[event.sumber] && (
              <>
                <span className="text-[#9AA2B1]">·</span>
                <span className="text-[#5B677D]">
                  {SOURCE_LABELS[event.sumber]}
                </span>
              </>
            )}
          </div>
          <h2
            id="detail-sheet-title"
            className="mt-2 text-[20px] font-semibold text-[#131B2A] leading-[1.3]"
          >
            {editing ? "Ubah kegiatan" : event.judul}
          </h2>
        </div>
      }
      footer={
        !editing ? (
          <div className="grid grid-cols-2 gap-2.5">
            <AppButton tone="glass" fullWidth onClick={() => setEditing(true)}>
              <Pencil className="w-4 h-4 text-[#5B677D]" strokeWidth={1.5} />
              Ubah acara
            </AppButton>
            <AppButton
              tone="danger-soft"
              fullWidth
              onClick={() => onDelete(event.id)}
            >
              <Trash2 className="w-4 h-4" strokeWidth={1.5} />
              Hapus
            </AppButton>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            <AppButton tone="primary" fullWidth onClick={handleSaveEdit}>
              Simpan perubahan
            </AppButton>
            <AppButton tone="glass" fullWidth onClick={() => setEditing(false)}>
              Batal
            </AppButton>
          </div>
        )
      }
    >
      {!editing ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3 text-sm text-[#131B2A] tnum">
            <CalendarClock
              className="w-4 h-4 text-[#5B677D] shrink-0"
              strokeWidth={1.5}
            />
            <span>
              {formatTanggalPendek(event.tanggal)} ·{" "}
              {formatJam(event.mulaiMenit)}–{formatJam(event.selesaiMenit)}
            </span>
          </div>

          <div className="flex items-center gap-3 text-sm text-[#131B2A]">
            <MapPin
              className="w-4 h-4 text-[#5B677D] shrink-0"
              strokeWidth={1.5}
            />
            <span>{event.lokasi || "Lokasi belum ditentukan"}</span>
          </div>

          {relatedConflicts.length > 0 && (
            <div className="flex flex-col gap-2 mt-2">
              {relatedConflicts.map((c) => (
                <div
                  key={c.id}
                  className={`rounded-[12px] p-3 text-xs leading-[1.45] flex items-start gap-2 ${
                    c.level === "keras"
                      ? "bg-[#FBE4E1] text-[#7A1812]"
                      : "bg-[#FFF0D1] text-[#5C3700]"
                  }`}
                >
                  {c.level === "keras" ? (
                    <AlertCircle
                      className="w-4 h-4 shrink-0 mt-0.5 text-[#C9342B]"
                      strokeWidth={1.5}
                    />
                  ) : (
                    <AlertTriangle
                      className="w-4 h-4 shrink-0 mt-0.5 text-[#B4690E]"
                      strokeWidth={1.5}
                    />
                  )}
                  <span>{c.pesan}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div>
            <label className="block text-xs text-[#5B677D] mb-1">
              Judul kegiatan
            </label>
            <input
              type="text"
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              className="w-full h-10 rounded-[10px] border border-[rgba(19,27,42,0.14)] bg-white px-3 text-base sm:text-sm text-[#131B2A]"
            />
          </div>

          <div>
            <span className="block text-xs text-[#5B677D] mb-1">Kategori</span>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(CATEGORY_STYLES) as EventCategory[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKategori(k)}
                  className={`h-8 px-3 rounded-full text-xs font-medium border transition-colors ${
                    kategori === k
                      ? "bg-[#DCE7FC] border-[#2457D6] text-[#13317D]"
                      : "bg-white/85 border-[rgba(19,27,42,0.1)] text-[#445066]"
                  }`}
                >
                  {CATEGORY_STYLES[k].label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs text-[#5B677D] mb-1">
              Hari ({formatTanggalPendek(tanggal)})
            </span>
            <div className="grid grid-cols-7 gap-1 glass-track rounded-[12px] p-1">
              {weekDates.map((d, idx) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setTanggal(d)}
                  className={`h-9 rounded-[8px] text-xs font-medium transition-colors ${
                    tanggal === d
                      ? "bg-[#2457D6] text-white"
                      : "text-[#131B2A] hover:bg-white/85"
                  }`}
                >
                  {HARI_SINGKAT[idx]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#5B677D] mb-1">Mulai</label>
              <input
                type="time"
                value={timeToStr(mulaiMenit)}
                onChange={(e) =>
                  setMulaiMenit(strToTime(e.target.value, mulaiMenit))
                }
                className="w-full h-10 rounded-[10px] border border-[rgba(19,27,42,0.14)] bg-white px-3 text-base sm:text-sm tnum"
              />
            </div>
            <div>
              <label className="block text-xs text-[#5B677D] mb-1">
                Selesai
              </label>
              <input
                type="time"
                value={timeToStr(selesaiMenit)}
                onChange={(e) =>
                  setSelesaiMenit(strToTime(e.target.value, selesaiMenit))
                }
                className="w-full h-10 rounded-[10px] border border-[rgba(19,27,42,0.14)] bg-white px-3 text-base sm:text-sm tnum"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#5B677D] mb-1">Lokasi</label>
            <input
              type="text"
              value={lokasi}
              onChange={(e) => setLokasi(e.target.value)}
              className="w-full h-10 rounded-[10px] border border-[rgba(19,27,42,0.14)] bg-white px-3 text-base sm:text-sm text-[#131B2A]"
            />
          </div>
        </div>
      )}
    </SheetModal>
  );
}
