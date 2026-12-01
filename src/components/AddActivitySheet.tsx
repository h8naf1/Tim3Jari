"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  Clock,
  Lock,
  MapPin,
  Sparkles,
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
import { AIBadge, CATEGORY_STYLES } from "@/components/ui/Badges";

interface AddActivitySheetProps {
  open: boolean;
  onClose: () => void;
  weekDates: string[];
  defaultSentence: string;
  initialSentence?: string;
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
  defaultSentence,
  initialSentence,
  isOffline,
  onSimulateDrafts,
}: AddActivitySheetProps) {
  const [tab, setTab] = useState<"ai" | "manual">("ai");
  const [sentence, setSentence] = useState(defaultSentence);
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<AIExtractDraft | null>(null);
  const [consentSeen, setConsentSeen] = useState(true);

  // Manual form state
  const [manualTitle, setManualTitle] = useState("");
  const [manualCategory, setManualCategory] =
    useState<EventCategory>("organisasi");
  const [manualDate, setManualDate] = useState(weekDates[3] ?? weekDates[0]);
  const [manualStart, setManualStart] = useState(1140); // 19.00
  const [manualEnd, setManualEnd] = useState(1260); // 21.00
  const [manualCustomTime, setManualCustomTime] = useState(false);
  const [manualLocation, setManualLocation] = useState("");

  useEffect(() => {
    if (open) {
      setSentence(initialSentence || defaultSentence);
      setExtracted(null);
      setAiError(null);
      setTab(isOffline ? "manual" : "ai");
    }
  }, [open, initialSentence, defaultSentence, isOffline]);

  if (!open) return null;

  const handleExtract = async (customText?: string) => {
    const query = (customText ?? sentence).trim();
    if (query.length < 3) {
      setAiError("Tulis minimal satu kalimat kegiatan terlebih dahulu.");
      return;
    }
    if (isOffline) {
      setAiError(
        "Kamu sedang luring sehingga ekstraksi AI nonaktif. Gunakan tab Atur sendiri."
      );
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
        throw new Error(data.error || "Gagal mengekstrak kegiatan.");
      }
      setExtracted(data as AIExtractDraft);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : "AI belum merespons. Silakan lanjut lewat Atur sendiri."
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
      fleksibel: true,
    };
    onSimulateDrafts([draft]);
  };

  const timeToStr = (min: number) => {
    const h = String(Math.floor(min / 60)).padStart(2, "0");
    const m = String(min % 60).padStart(2, "0");
    return `${h}:${m}`;
  };

  const strToTime = (val: string) => {
    const [h, m] = val.split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return 1140;
    return h * 60 + m;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#14181D]/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-sheet-title"
    >
      <div className="w-full max-w-[430px] max-h-[90dvh] bg-white rounded-t-[28px] elevation-2 flex flex-col animate-sheet overflow-hidden">
        {/* Grabber & Header */}
        <div className="pt-3 px-4 pb-2 border-b border-[#E2E6EC]">
          <div className="w-9 h-1 rounded-full bg-[#E2E6EC] mx-auto mb-3" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2
                id="add-sheet-title"
                className="font-heading text-[18px] font-bold text-[#14181D]"
              >
                Cek kegiatan baru
              </h2>
              <AIBadge text="Baru" />
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="w-11 h-11 rounded-full flex items-center justify-center text-[#586271] hover:bg-[#EDF0F4]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Mode Toggle: Kalimat AI vs Atur sendiri */}
          <div className="mt-2 grid grid-cols-2 rounded-full bg-[#EDF0F4] p-1 h-10">
            <button
              type="button"
              onClick={() => setTab("ai")}
              className={`rounded-full text-sm font-semibold transition-colors ${
                tab === "ai"
                  ? "bg-white text-[#14181D] shadow-xs"
                  : "text-[#586271]"
              }`}
            >
              Lewat kalimat (AI)
            </button>
            <button
              type="button"
              onClick={() => setTab("manual")}
              className={`rounded-full text-sm font-semibold transition-colors ${
                tab === "manual"
                  ? "bg-white text-[#14181D] shadow-xs"
                  : "text-[#586271]"
              }`}
            >
              Atur sendiri
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-4">
          {tab === "ai" ? (
            <>
              <div>
                <label
                  htmlFor="nlp-input"
                  className="block text-sm font-semibold text-[#14181D] mb-1.5"
                >
                  Tulis ajakan atau rencana dalam satu kalimat
                </label>
                <textarea
                  id="nlp-input"
                  rows={3}
                  value={sentence}
                  onChange={(e) => setSentence(e.target.value)}
                  disabled={isOffline}
                  placeholder="Contoh: Rapat UKM Selasa dan Kamis jam 7 malam, 2 jam"
                  className="w-full rounded-[12px] border border-[#7C8696] bg-white px-3 py-2.5 text-base text-[#14181D] placeholder:text-[#586271] disabled:bg-[#EDF0F4] disabled:text-[#586271]"
                />

                {/* Example Chips */}
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {[
                    defaultSentence,
                    "Rapat divisi Rabu jam 7 malam, 2 jam di Student Center",
                    "Kerja lepas desain Jumat jam 4 sore, 2 jam",
                  ].map((chipText) => (
                    <button
                      key={chipText}
                      type="button"
                      disabled={isOffline}
                      onClick={() => {
                        setSentence(chipText);
                        handleExtract(chipText);
                      }}
                      className="rounded-full border border-[#E2E6EC] bg-[#F6F7F9] px-3 py-1.5 text-xs font-semibold text-[#14181D] text-left hover:bg-[#EDF0F4] disabled:opacity-50"
                    >
                      {chipText}
                    </button>
                  ))}
                </div>
              </div>

              {/* Privacy Transparency Notice */}
              {consentSeen && (
                <div className="rounded-[12px] bg-[#F6F7F9] border border-[#E2E6EC] p-3 flex items-start gap-2.5 text-xs text-[#586271]">
                  <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#2457D6]" />
                  <p className="leading-[1.45]">
                    Hanya kalimat di atas yang dikirim untuk diekstrak menjadi
                    draf. Isi teks tidak disimpan di log, dan draf tidak masuk
                    kalender sebelum kamu setujui.
                  </p>
                </div>
              )}

              {/* Offline or Error Notice */}
              {isOffline && (
                <div className="rounded-[12px] bg-[#FFF0D1] text-[#5C3700] p-3 text-sm flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Kamu sedang luring, jadi ekstraksi AI dinonaktifkan. Kamu
                    tetap bisa lanjut lewat tab <strong>Atur sendiri</strong>.
                  </span>
                </div>
              )}

              {aiError && !isOffline && (
                <div className="rounded-[12px] bg-[#FBE4E1] text-[#7A1812] p-3 text-sm flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{aiError}</span>
                </div>
              )}

              {/* Loading Skeleton State */}
              {loadingAI && (
                <div className="rounded-[16px] bg-[#EFE9FD] text-[#35208A] p-4 flex flex-col gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Sparkles className="w-4 h-4 animate-pulse text-[#6740D0]" />
                    <span>AI sedang menyusun draf kegiatan...</span>
                  </div>
                  <div className="h-3 w-3/4 rounded bg-[#6740D0]/15 animate-pulse" />
                  <div className="h-3 w-1/2 rounded bg-[#6740D0]/15 animate-pulse" />
                </div>
              )}

              {/* Extracted Draft Preview Card */}
              {extracted && !loadingAI && (
                <div className="rounded-[20px] border-2 border-dashed border-[#6740D0] bg-[#EFE9FD]/45 p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#35208A]">
                      <Sparkles className="w-3.5 h-3.5 text-[#6740D0]" />
                      Draf dari AI. Periksa dulu sebelum disimpan.
                    </span>
                    <span className="text-xs font-semibold text-[#586271] tnum">
                      {extracted.acara.length} sesi
                    </span>
                  </div>

                  <div className="flex flex-col gap-2">
                    {extracted.acara.map((item) => {
                      const cat = CATEGORY_STYLES[item.kategori];
                      return (
                        <div
                          key={item.id}
                          className="rounded-[12px] bg-white border border-[#E2E6EC] p-3 border-l-4"
                          style={{ borderLeftColor: cat.accent }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-[#14181D]">
                              {item.judul}
                            </p>
                            <span className="text-xs font-semibold text-[#586271]">
                              {cat.label}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#3E4756] tnum">
                            {formatTanggalPendek(item.tanggal)} ·{" "}
                            {formatJam(item.mulaiMenit)}–
                            {formatJam(item.selesaiMenit)}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Highlight fields needing confirmation (LLM never guesses!) */}
                  <div>
                    <label
                      htmlFor="draft-location"
                      className="flex items-center justify-between text-xs font-semibold text-[#35208A] mb-1"
                    >
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        Lokasi kegiatan
                      </span>
                      {extracted.perluKonfirmasi.includes("lokasi") && (
                        <span className="rounded-full bg-[#FFF0D1] text-[#5C3700] px-2 py-0.5 text-[11px]">
                          Belum disebut · opsional
                        </span>
                      )}
                    </label>
                    <input
                      id="draft-location"
                      type="text"
                      value={extracted.acara[0]?.lokasi ?? ""}
                      onChange={(e) => updateDraftLocation(e.target.value)}
                      placeholder="Misal: Student Center Lt.2 (untuk hitung transit)"
                      className="w-full h-12 rounded-[12px] border border-[#7C8696] bg-white px-3 text-base text-[#14181D]"
                    />
                  </div>
                </div>
              )}
            </>
          ) : (
            /* MANUAL FORM TAB */
            <div className="flex flex-col gap-4">
              <div>
                <label
                  htmlFor="manual-title"
                  className="block text-sm font-semibold text-[#14181D] mb-1.5"
                >
                  Nama kegiatan
                </label>
                <input
                  id="manual-title"
                  type="text"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="Misal: Rapat UKM Penalaran"
                  className="w-full h-12 rounded-[12px] border border-[#7C8696] bg-white px-3 text-base text-[#14181D]"
                />
              </div>

              {/* Category Chips */}
              <div>
                <span className="block text-sm font-semibold text-[#14181D] mb-1.5">
                  Kategori
                </span>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(CATEGORY_STYLES) as EventCategory[]).map(
                    (catKey) => {
                      const cat = CATEGORY_STYLES[catKey];
                      const active = manualCategory === catKey;
                      return (
                        <button
                          key={catKey}
                          type="button"
                          onClick={() => setManualCategory(catKey)}
                          className={`h-10 px-4 rounded-full text-sm font-semibold border transition-colors ${
                            active
                              ? "bg-[#DEE8FD] border-[#2457D6] text-[#0F2A6B]"
                              : "bg-white border-[#E2E6EC] text-[#14181D]"
                          }`}
                        >
                          {cat.label}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Circle Date Picker */}
              <div>
                <span className="block text-sm font-semibold text-[#14181D] mb-1.5">
                  Pilih hari ({formatTanggalPendek(manualDate)})
                </span>
                <div className="grid grid-cols-7 gap-1 bg-[#F6F7F9] rounded-[16px] p-2">
                  {weekDates.map((d, idx) => {
                    const selected = d === manualDate;
                    const dayNum = Number(d.split("-")[2]);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setManualDate(d)}
                        className="flex flex-col items-center gap-1 py-1"
                      >
                        <span className="text-xs font-semibold text-[#586271]">
                          {HARI_SINGKAT[idx]}
                        </span>
                        <span
                          className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold tnum ${
                            selected
                              ? "bg-[#2457D6] text-white"
                              : "bg-white text-[#14181D] border border-[#E2E6EC]"
                          }`}
                        >
                          {dayNum}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Time Chips + Atur sendiri */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-semibold text-[#14181D]">
                    Pilih jam
                  </span>
                  <button
                    type="button"
                    onClick={() => setManualCustomTime(!manualCustomTime)}
                    className="text-sm font-semibold text-[#2457D6]"
                  >
                    {manualCustomTime ? "Pakai chip jam" : "Atur sendiri"}
                  </button>
                </div>

                {!manualCustomTime ? (
                  <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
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
                          className={`h-10 px-4 rounded-full shrink-0 inline-flex items-center gap-1.5 text-sm font-semibold border tnum ${
                            active
                              ? "bg-[#DEE8FD] border-[#2457D6] text-[#0F2A6B]"
                              : "bg-white border-[#E2E6EC] text-[#14181D]"
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5" />
                          {slot.label}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#586271] mb-1">
                        Mulai
                      </label>
                      <input
                        type="time"
                        value={timeToStr(manualStart)}
                        onChange={(e) =>
                          setManualStart(strToTime(e.target.value))
                        }
                        className="w-full h-12 rounded-[12px] border border-[#7C8696] px-3 text-base tnum"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#586271] mb-1">
                        Selesai
                      </label>
                      <input
                        type="time"
                        value={timeToStr(manualEnd)}
                        onChange={(e) =>
                          setManualEnd(strToTime(e.target.value))
                        }
                        className="w-full h-12 rounded-[12px] border border-[#7C8696] px-3 text-base tnum"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="manual-loc"
                  className="block text-sm font-semibold text-[#14181D] mb-1.5"
                >
                  Lokasi (opsional)
                </label>
                <input
                  id="manual-loc"
                  type="text"
                  value={manualLocation}
                  onChange={(e) => setManualLocation(e.target.value)}
                  placeholder="Misal: Student Center Lt.2"
                  className="w-full h-12 rounded-[12px] border border-[#7C8696] bg-white px-3 text-base text-[#14181D]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Sticky Bottom Action Bar (Thumb Zone) */}
        <div className="p-4 border-t border-[#E2E6EC] bg-white flex flex-col gap-2">
          {tab === "ai" ? (
            !extracted ? (
              <button
                type="button"
                disabled={loadingAI || isOffline}
                onClick={() => handleExtract()}
                className="w-full h-12 rounded-full bg-[#2457D6] text-white text-sm font-semibold transition-opacity disabled:opacity-50"
              >
                {loadingAI ? "AI sedang menyusun..." : "Susun draf dari kalimat"}
              </button>
            ) : (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => onSimulateDrafts(extracted.acara)}
                  className="w-full h-12 rounded-full bg-[#2457D6] text-white text-sm font-semibold"
                >
                  Hitung dampaknya
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExtracted(null);
                    setConsentSeen(false);
                  }}
                  className="w-full h-11 rounded-full bg-white border border-[#7C8696] text-[#14181D] text-sm font-semibold"
                >
                  Ubah kalimat
                </button>
              </div>
            )
          ) : (
            <button
              type="button"
              onClick={handleSimulateManual}
              className="w-full h-12 rounded-full bg-[#2457D6] text-white text-sm font-semibold"
            >
              Hitung dampaknya
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
