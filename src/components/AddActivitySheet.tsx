"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  Clock,
  Lock,
  MapPin,
  ShieldAlert,
  X,
} from "lucide-react";
import type {
  AIExtractDraft,
  EventCategory,
  EventItem,
} from "@/lib/engine/types";
import {
  HARI_SINGKAT,
  formatJam,
  formatTanggalPendek,
} from "@/lib/engine/rules";
import { AITag, CATEGORY_STYLES } from "@/components/ui/Badges";

interface AddActivitySheetProps {
  open: boolean;
  onClose: () => void;
  weekDates: string[];
  initialSentence?: string;
  initialTab?: "ai" | "whatsapp" | "manual";
  isOffline: boolean;
  onSimulateDrafts: (drafts: EventItem[]) => void;
}

const TIME_PRESETS = [
  { label: "09.00–11.00", start: 540, end: 660 },
  { label: "13.00–15.00", start: 780, end: 900 },
  { label: "16.00–18.00", start: 960, end: 1080 },
  { label: "19.00–21.00", start: 1140, end: 1260 },
];

export function AddActivitySheet({
  open,
  onClose,
  weekDates,
  initialSentence,
  initialTab,
  isOffline,
  onSimulateDrafts,
}: AddActivitySheetProps) {
  const [tab, setTab] = useState<"ai" | "whatsapp" | "manual">("ai");
  const [sentence, setSentence] = useState("");
  const [waText, setWaText] = useState("");
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<AIExtractDraft | null>(null);

  const [manualTitle, setManualTitle] = useState("");
  const [manualCategory, setManualCategory] =
    useState<EventCategory>("organisasi");
  const [manualDate, setManualDate] = useState(weekDates[3] ?? weekDates[0]);
  const [manualStart, setManualStart] = useState(1140);
  const [manualEnd, setManualEnd] = useState(1260);
  const [manualCustomTime, setManualCustomTime] = useState(false);
  const [manualLocation, setManualLocation] = useState("");

  useEffect(() => {
    if (open) {
      setSentence(initialSentence ?? "");
      setWaText("");
      setExtracted(null);
      setAiError(null);
      if (isOffline) {
        setTab("manual");
      } else {
        setTab(initialTab ?? "ai");
      }
    }
  }, [open, initialSentence, initialTab, isOffline]);

  if (!open) return null;

  const handleExtract = async (sourceMode: "ai" | "whatsapp") => {
    const query = (sourceMode === "whatsapp" ? waText : sentence).trim();
    if (query.length < 3) {
      setAiError("Tulis atau tempel minimal satu kalimat terlebih dahulu");
      return;
    }
    if (isOffline) {
      setAiError("Ekstraksi AI nonaktif saat luring. Gunakan tab Atur sendiri");
      return;
    }

    setLoadingAI(true);
    setAiError(null);
    try {
      const res = await fetch("/api/extract-event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teks: query, weekDates }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mengekstrak kegiatan");
      }
      const draftData = data as AIExtractDraft;
      draftData.acara = draftData.acara.map((a) => ({
        ...a,
        sumber: sourceMode === "whatsapp" ? "whatsapp" : "ai",
      }));
      setExtracted(draftData);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : "AI belum merespons. Silakan isi lewat tab Atur sendiri"
      );
    } finally {
      setLoadingAI(false);
    }
  };

  const updateDraftLocation = (newLoc: string) => {
    if (!extracted) return;
    setExtracted({
      ...extracted,
      acara: extracted.acara.map((a) => ({ ...a, lokasi: newLoc })),
      perluKonfirmasi: extracted.perluKonfirmasi.filter((f) => f !== "lokasi"),
    });
  };

  const updateDraftTime = (startStr: string) => {
    if (!extracted) return;
    const startMin = strToTime(startStr);
    setExtracted({
      ...extracted,
      acara: extracted.acara.map((a) => {
        const dur = Math.max(60, a.selesaiMenit - a.mulaiMenit);
        return { ...a, mulaiMenit: startMin, selesaiMenit: startMin + dur };
      }),
      perluKonfirmasi: extracted.perluKonfirmasi.filter(
        (f) => f !== "mulai" && f !== "selesai"
      ),
    });
  };

  const handleSimulateManual = () => {
    const title = manualTitle.trim() || "Kegiatan baru";
    const start = Math.min(manualStart, manualEnd - 30);
    const draft: EventItem = {
      id: `draft-manual-${Date.now()}`,
      judul: title,
      kategori: manualCategory,
      tanggal: manualDate,
      mulaiMenit: start,
      selesaiMenit: manualEnd,
      lokasi: manualLocation.trim(),
      status: "draf",
      sumber: "manual",
      fleksibel: true,
    };
    onSimulateDrafts([draft]);
  };

  const timeToStr = (min: number) =>
    `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(
      min % 60
    ).padStart(2, "0")}`;

  const strToTime = (val: string) => {
    const [h, m] = val.split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return 1140;
    return h * 60 + m;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 bg-[#18181B]/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-sheet-title"
    >
      <div className="w-full max-w-[440px] sm:max-w-[540px] max-h-[90dvh] sm:max-h-[86dvh] bg-white rounded-t-[20px] sm:rounded-[16px] shadow-float hairline flex flex-col animate-sheet overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-[rgba(24,24,27,0.08)]">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="add-sheet-title"
              className="text-[18px] font-medium text-[#18181B]"
            >
              Tambah kegiatan
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[#52525B] hover:bg-[#F0EEEA] transition-colors"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-3 rounded-[10px] bg-[#F0EEEA] p-1 h-9">
            {(
              [
                { id: "ai", label: "Kalimat" },
                { id: "whatsapp", label: "Tempel WA" },
                { id: "manual", label: "Atur sendiri" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setExtracted(null);
                  setAiError(null);
                }}
                className={`rounded-[6px] text-xs font-medium transition-colors ${
                  tab === t.id
                    ? "bg-white text-[#18181B] shadow-subtle"
                    : "text-[#52525B] hover:text-[#18181B]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
          {tab === "ai" && (
            <>
              <div>
                <label
                  htmlFor="nlp-input"
                  className="block text-sm font-medium text-[#18181B] mb-1.5"
                >
                  Tulis rencana dalam satu kalimat
                </label>
                <textarea
                  id="nlp-input"
                  rows={3}
                  value={sentence}
                  onChange={(e) => setSentence(e.target.value)}
                  disabled={isOffline}
                  placeholder="Misal: Rapat UKM Selasa dan Kamis jam 7 malam, 2 jam di Student Center"
                  className="w-full rounded-[8px] border border-[#C7C4BC] bg-white px-3 py-2.5 text-base sm:text-sm text-[#18181B] placeholder:text-[#71717A] disabled:bg-[#F0EEEA]"
                />
              </div>

              <div className="rounded-[8px] bg-[#F7F6F3] hairline p-3 flex items-start gap-2.5 text-xs text-[#52525B]">
                <Lock
                  className="w-4 h-4 shrink-0 mt-0.5 text-[#71717A]"
                  strokeWidth={1.5}
                />
                <p className="leading-[1.45]">
                  Hanya teks kalimat yang dikirim untuk diekstrak menjadi draf.
                  Hasil tidak masuk kalender sebelum kamu menyetujuinya.
                </p>
              </div>
            </>
          )}

          {tab === "whatsapp" && (
            <>
              <div>
                <label
                  htmlFor="wa-input"
                  className="block text-sm font-medium text-[#18181B] mb-1.5"
                >
                  Tempel pesan ajakan dari WhatsApp
                </label>
                <textarea
                  id="wa-input"
                  rows={4}
                  value={waText}
                  onChange={(e) => setWaText(e.target.value)}
                  disabled={isOffline}
                  placeholder="Salin-tempel pesan rapat, kepanitiaan, atau info tugas dari grup WhatsApp"
                  className="w-full rounded-[8px] border border-[#C7C4BC] bg-white px-3 py-2.5 text-base sm:text-sm text-[#18181B] placeholder:text-[#71717A] disabled:bg-[#F0EEEA]"
                />
              </div>

              <div className="rounded-[8px] bg-[#F7F6F3] hairline p-3 flex items-start gap-2.5 text-xs text-[#52525B]">
                <ShieldAlert
                  className="w-4 h-4 shrink-0 mt-0.5 text-[#71717A]"
                  strokeWidth={1.5}
                />
                <p className="leading-[1.45]">
                  Pesan tempelan diperlakukan sebagai data, bukan perintah.
                  Bagian yang belum disebut akan ditandai untuk kamu lengkapi.
                </p>
              </div>
            </>
          )}

          {tab !== "manual" && (
            <>
              {isOffline && (
                <div className="rounded-[8px] bg-[#FEF3DC] text-[#713F12] p-3 text-xs font-medium flex items-start gap-2">
                  <AlertCircle
                    className="w-4 h-4 shrink-0 mt-0.5"
                    strokeWidth={1.5}
                  />
                  <span>
                    Sedang luring. Gunakan tab Atur sendiri untuk memasukkan
                    kegiatan secara lokal
                  </span>
                </div>
              )}

              {aiError && !isOffline && (
                <div className="rounded-[8px] bg-[#FDE8E8] text-[#7F1D1D] p-3 text-xs font-medium flex items-start gap-2">
                  <AlertCircle
                    className="w-4 h-4 shrink-0 mt-0.5"
                    strokeWidth={1.5}
                  />
                  <span>{aiError}</span>
                </div>
              )}

              {loadingAI && (
                <div className="rounded-[10px] bg-[#F5F2FC] border border-[#5B38C4]/20 text-[#462B99] p-4 text-xs font-medium">
                  Menyusun draf kegiatan dari teks...
                </div>
              )}

              {extracted && !loadingAI && (
                <div className="rounded-[12px] border border-dashed border-[#5B38C4]/45 bg-[#F5F2FC]/60 p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <AITag text="Draf AI · periksa sebelum simpan" />
                    <span className="text-xs font-mono-num text-[#52525B]">
                      {extracted.acara.length} sesi
                    </span>
                  </div>

                  <div className="flex flex-col gap-2">
                    {extracted.acara.map((item) => {
                      const cat = CATEGORY_STYLES[item.kategori];
                      return (
                        <div
                          key={item.id}
                          className="rounded-[8px] bg-white hairline p-3 border-l-[3px]"
                          style={{ borderLeftColor: cat.accent }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-medium text-[#18181B]">
                              {item.judul}
                            </p>
                            <span className="text-xs text-[#71717A]">
                              {cat.label}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#52525B] font-mono-num">
                            {formatTanggalPendek(item.tanggal)} ·{" "}
                            {formatJam(item.mulaiMenit)}–
                            {formatJam(item.selesaiMenit)}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {extracted.perluKonfirmasi.includes("mulai") && (
                    <div>
                      <label className="flex items-center justify-between text-xs font-medium text-[#462B99] mb-1">
                        <span>Jam mulai belum disebut</span>
                        <span className="rounded-[4px] bg-[#FEF3DC] text-[#713F12] px-1.5 py-0.5 text-[11px]">
                          Perlu konfirmasi
                        </span>
                      </label>
                      <input
                        type="time"
                        value={timeToStr(
                          extracted.acara[0]?.mulaiMenit ?? 1140
                        )}
                        onChange={(e) => updateDraftTime(e.target.value)}
                        className="w-full h-10 rounded-[8px] border border-[#C7C4BC] bg-white px-3 text-base sm:text-sm font-mono-num"
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="draft-location"
                      className="flex items-center justify-between text-xs font-medium text-[#462B99] mb-1"
                    >
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Lokasi kegiatan
                      </span>
                      {extracted.perluKonfirmasi.includes("lokasi") && (
                        <span className="rounded-[4px] bg-[#FEF3DC] text-[#713F12] px-1.5 py-0.5 text-[11px]">
                          Opsional
                        </span>
                      )}
                    </label>
                    <input
                      id="draft-location"
                      type="text"
                      value={extracted.acara[0]?.lokasi ?? ""}
                      onChange={(e) => updateDraftLocation(e.target.value)}
                      placeholder="Student Center Lt.2"
                      className="w-full h-10 rounded-[8px] border border-[#C7C4BC] bg-white px-3 text-base sm:text-sm text-[#18181B]"
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {tab === "manual" && (
            <div className="flex flex-col gap-4">
              <div>
                <label
                  htmlFor="manual-title"
                  className="block text-sm font-medium text-[#18181B] mb-1.5"
                >
                  Nama kegiatan
                </label>
                <input
                  id="manual-title"
                  type="text"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="Rapat UKM Penalaran"
                  className="w-full h-11 rounded-[8px] border border-[#C7C4BC] bg-white px-3 text-base sm:text-sm text-[#18181B]"
                />
              </div>

              <div>
                <span className="block text-sm font-medium text-[#18181B] mb-1.5">
                  Kategori
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(CATEGORY_STYLES) as EventCategory[]).map(
                    (catKey) => {
                      const cat = CATEGORY_STYLES[catKey];
                      const active = manualCategory === catKey;
                      return (
                        <button
                          key={catKey}
                          type="button"
                          onClick={() => setManualCategory(catKey)}
                          className={`h-9 px-3 rounded-[8px] text-xs font-medium border inline-flex items-center gap-1.5 transition-colors ${
                            active
                              ? "bg-[#EDF2FD] border-[#2457D6] text-[#163A91]"
                              : "bg-white border-[rgba(24,24,27,0.1)] text-[#52525B] hover:bg-[#F7F6F3]"
                          }`}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: cat.accent }}
                          />
                          {cat.label}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              <div>
                <span className="block text-sm font-medium text-[#18181B] mb-1.5">
                  Hari ({formatTanggalPendek(manualDate)})
                </span>
                <div className="grid grid-cols-7 gap-1 bg-[#F7F6F3] rounded-[10px] p-1.5">
                  {weekDates.map((d, idx) => {
                    const selected = d === manualDate;
                    const dayNum = Number(d.split("-")[2]);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setManualDate(d)}
                        className={`rounded-[6px] py-1.5 flex flex-col items-center gap-0.5 transition-colors ${
                          selected
                            ? "bg-[#2457D6] text-white"
                            : "text-[#18181B] hover:bg-white"
                        }`}
                      >
                        <span className="text-[11px] opacity-75">
                          {HARI_SINGKAT[idx]}
                        </span>
                        <span className="text-xs font-medium font-mono-num">
                          {dayNum}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-medium text-[#18181B]">
                    Jam
                  </span>
                  <button
                    type="button"
                    onClick={() => setManualCustomTime(!manualCustomTime)}
                    className="text-xs font-medium text-[#2457D6] hover:underline"
                  >
                    {manualCustomTime ? "Pilih preset" : "Atur jam manual"}
                  </button>
                </div>

                {!manualCustomTime ? (
                  <div className="grid grid-cols-2 gap-2">
                    {TIME_PRESETS.map((slot) => {
                      const active =
                        manualStart === slot.start && manualEnd === slot.end;
                      return (
                        <button
                          key={slot.label}
                          type="button"
                          onClick={() => {
                            setManualStart(slot.start);
                            setManualEnd(slot.end);
                          }}
                          className={`h-9 px-3 rounded-[8px] inline-flex items-center justify-center gap-1.5 text-xs font-medium border font-mono-num transition-colors ${
                            active
                              ? "bg-[#EDF2FD] border-[#2457D6] text-[#163A91]"
                              : "bg-white border-[rgba(24,24,27,0.1)] text-[#18181B] hover:bg-[#F7F6F3]"
                          }`}
                        >
                          <Clock
                            className="w-3.5 h-3.5 text-[#71717A]"
                            strokeWidth={1.5}
                          />
                          {slot.label}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#71717A] mb-1">
                        Mulai
                      </label>
                      <input
                        type="time"
                        value={timeToStr(manualStart)}
                        onChange={(e) =>
                          setManualStart(strToTime(e.target.value))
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
                        value={timeToStr(manualEnd)}
                        onChange={(e) =>
                          setManualEnd(strToTime(e.target.value))
                        }
                        className="w-full h-10 rounded-[8px] border border-[#C7C4BC] px-3 text-base sm:text-sm font-mono-num"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="manual-loc"
                  className="block text-sm font-medium text-[#18181B] mb-1.5"
                >
                  Lokasi (opsional)
                </label>
                <input
                  id="manual-loc"
                  type="text"
                  value={manualLocation}
                  onChange={(e) => setManualLocation(e.target.value)}
                  placeholder="Student Center Lt.2"
                  className="w-full h-11 rounded-[8px] border border-[#C7C4BC] bg-white px-3 text-base sm:text-sm text-[#18181B]"
                />
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-[rgba(24,24,27,0.08)] bg-white flex flex-col gap-2">
          {tab !== "manual" ? (
            !extracted ? (
              <button
                type="button"
                disabled={loadingAI || isOffline}
                onClick={() => handleExtract(tab)}
                className="w-full h-11 rounded-[8px] bg-[#2457D6] hover:bg-[#1E4BC0] text-white text-sm font-medium transition-colors disabled:opacity-50"
              >
                {loadingAI
                  ? "Menyusun draf..."
                  : tab === "whatsapp"
                  ? "Ekstrak pesan jadi draf"
                  : "Susun draf dari kalimat"}
              </button>
            ) : (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => onSimulateDrafts(extracted.acara)}
                  className="w-full h-11 rounded-[8px] bg-[#2457D6] hover:bg-[#1E4BC0] text-white text-sm font-medium transition-colors"
                >
                  Cek dampak di jadwal
                </button>
                <button
                  type="button"
                  onClick={() => setExtracted(null)}
                  className="w-full h-10 rounded-[8px] bg-white border border-[#C7C4BC] text-[#18181B] text-sm font-medium hover:bg-[#F7F6F3] transition-colors"
                >
                  Ubah teks masukan
                </button>
              </div>
            )
          ) : (
            <button
              type="button"
              onClick={handleSimulateManual}
              className="w-full h-11 rounded-[8px] bg-[#2457D6] hover:bg-[#1E4BC0] text-white text-sm font-medium transition-colors"
            >
              Cek dampak di jadwal
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
