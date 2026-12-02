"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import type {
  AIExplainOutput,
  AlternativeSlot,
  EventItem,
  SimulationResult,
} from "@/lib/engine/types";
import { formatHariSaja, formatJam, labelPita } from "@/lib/engine/rules";
import { AITag, DecisionIcon, LoadBadge } from "@/components/ui/Badges";

interface DecisionSheetProps {
  open: boolean;
  onClose: () => void;
  draftEvents: EventItem[];
  simulation: SimulationResult | null;
  selectedAltId: string | null;
  onSelectAlternative: (alt: AlternativeSlot | null) => void;
  isOffline: boolean;
  onConfirmSave: (eventsToSave: EventItem[], usedAlternative: boolean) => void;
  onCalibration: (feedback: "terlalu_ketat" | "terlalu_longgar") => void;
}

export function DecisionSheet({
  open,
  onClose,
  draftEvents,
  simulation,
  selectedAltId,
  onSelectAlternative,
  isOffline,
  onConfirmSave,
  onCalibration,
}: DecisionSheetProps) {
  const [aiExplain, setAiExplain] = useState<AIExplainOutput | null>(null);
  const [loadingExplain, setLoadingExplain] = useState(false);
  const [calibrationGiven, setCalibrationGiven] = useState<string | null>(null);
  const [confirmHardOverride, setConfirmHardOverride] = useState(false);

  useEffect(() => {
    if (!open || !simulation) return;
    setCalibrationGiven(null);
    setConfirmHardOverride(false);

    if (isOffline) {
      setAiExplain({
        ringkasan: simulation.penjelasanCadangan,
        langkahSaran: simulation.langkahCadangan,
        sumber: "templat_cadangan",
      });
      setLoadingExplain(false);
      return;
    }

    let cancelled = false;
    setLoadingExplain(true);

    fetch("/api/explain-result", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ simulation }),
    })
      .then((r) => {
        if (!r.ok) throw new Error("fallback");
        return r.json();
      })
      .then((data: AIExplainOutput) => {
        if (!cancelled) setAiExplain(data);
      })
      .catch(() => {
        if (!cancelled) {
          setAiExplain({
            ringkasan: simulation.penjelasanCadangan,
            langkahSaran: simulation.langkahCadangan,
            sumber: "templat_cadangan",
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingExplain(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, simulation, isOffline]);

  if (!open || !simulation) return null;

  const decisionConfig =
    simulation.keputusan === "aman"
      ? {
          bg: "bg-[#E7F4EC]",
          fg: "text-[#14532D]",
          border: "border-[#16A34A]/20",
          title: "Aman",
          subtitle: "Kegiatan ini muat di jadwalmu",
        }
      : simulation.keputusan === "bisa_dengan_syarat"
      ? {
          bg: "bg-[#FEF3DC]",
          fg: "text-[#713F12]",
          border: "border-[#B45309]/20",
          title: "Bisa dengan syarat",
          subtitle:
            simulation.alasan[0]?.teks ??
            "Bisa diambil dengan satu penyesuaian jadwal",
        }
      : {
          bg: "bg-[#FDE8E8]",
          fg: "text-[#7F1D1D]",
          border: "border-[#DC2626]/20",
          title: "Pertimbangkan ulang",
          subtitle: "Jadwalmu sudah penuh di hari ini. Lihat opsi alternatif",
        };

  const weeklyDelta = simulation.sesudah.skor - simulation.sebelum.skor;
  const hasHardConflict = simulation.konflikBaru.some(
    (c) => c.level === "keras"
  );
  const selectedAlt = simulation.slotAlternatif.find(
    (a) => a.id === selectedAltId
  );

  const handlePrimarySave = () => {
    if (selectedAlt) {
      onConfirmSave(selectedAlt.draftEventsAdjusted, true);
      return;
    }
    if (hasHardConflict && !confirmHardOverride) {
      setConfirmHardOverride(true);
      return;
    }
    onConfirmSave(draftEvents, false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 bg-[#18181B]/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="decision-sheet-title"
    >
      <div className="w-full max-w-[440px] sm:max-w-[580px] h-[90dvh] sm:h-auto sm:max-h-[88dvh] bg-white rounded-t-[20px] sm:rounded-[16px] shadow-float hairline flex flex-col animate-sheet overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 flex items-center justify-between border-b border-[rgba(24,24,27,0.08)]">
          <span className="text-xs text-[#71717A]">
            Simulasi draf · kalender asli belum berubah
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kartu keputusan"
            className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[#52525B] hover:bg-[#F0EEEA] transition-colors"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
          {/* 1. Decision Header (Moment #2) */}
          <div
            className={`rounded-[12px] border p-4 ${decisionConfig.bg} ${decisionConfig.fg} ${decisionConfig.border}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <DecisionIcon keputusan={simulation.keputusan} />
                <h2
                  id="decision-sheet-title"
                  className="text-[20px] font-medium leading-[1.25] tracking-[-0.01em]"
                >
                  {decisionConfig.title}
                </h2>
              </div>
              <span className="rounded-[6px] bg-white/80 px-2 py-0.5 text-xs font-medium text-[#18181B]">
                Perkiraan
              </span>
            </div>
            <p className="mt-2 text-sm leading-[1.45]">
              {decisionConfig.subtitle}
            </p>
          </div>

          {/* 2. Before vs After Numeric Comparison */}
          <div className="rounded-[12px] hairline bg-white p-4">
            <h3 className="text-xs font-medium text-[#71717A] mb-3">
              Perbandingan sebelum dan sesudah (mesin aturan)
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[8px] bg-[#F7F6F3] p-3">
                <span className="text-xs text-[#71717A]">Sebelum</span>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="text-[28px] font-medium leading-none text-[#18181B] font-mono-num">
                    {simulation.sebelum.skor}
                  </span>
                  <span className="text-xs text-[#71717A] font-mono-num">
                    / 100
                  </span>
                </div>
                <div className="mt-2">
                  <LoadBadge
                    skor={simulation.sebelum.skor}
                    pita={simulation.sebelum.pita}
                  />
                </div>
              </div>

              <div
                className={`rounded-[8px] p-3 border ${
                  simulation.sesudah.pita === "overload"
                    ? "overload-hatch border-[#DC2626]/25"
                    : "bg-[#F7F6F3] border-[rgba(24,24,27,0.08)]"
                }`}
              >
                <span className="text-xs text-[#71717A]">Sesudah draf</span>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="text-[28px] font-medium leading-none text-[#18181B] font-mono-num">
                    {simulation.sesudah.skor}
                  </span>
                  <span className="text-xs text-[#52525B] font-mono-num">
                    {weeklyDelta > 0
                      ? `+${weeklyDelta}`
                      : weeklyDelta === 0
                      ? "+0"
                      : weeklyDelta}{" "}
                    poin vs sebelumnya
                  </span>
                </div>
                <div className="mt-2">
                  <LoadBadge
                    skor={simulation.sesudah.skor}
                    pita={simulation.sesudah.pita}
                  />
                </div>
              </div>
            </div>

            {simulation.hariTerdampak.length > 0 && (
              <div className="mt-3 pt-3 border-t border-[rgba(24,24,27,0.08)] flex flex-col gap-1.5">
                {simulation.hariTerdampak.map((h) => (
                  <div
                    key={h.tanggal}
                    className={`flex items-center justify-between rounded-[8px] px-3 py-2 text-xs ${
                      h.pitaSesudah === "overload"
                        ? "overload-hatch"
                        : "bg-[#F7F6F3]"
                    }`}
                  >
                    <span className="font-medium text-[#18181B]">
                      {formatHariSaja(h.tanggal)}
                    </span>
                    <span className="inline-flex items-center gap-2 font-mono-num">
                      <span className="text-[#52525B]">
                        {h.skorSebelum} ({labelPita(h.pitaSebelum)})
                      </span>
                      <ArrowRight
                        className="w-3.5 h-3.5 text-[#71717A]"
                        strokeWidth={1.5}
                      />
                      <span className="font-medium text-[#18181B]">
                        {h.skorSesudah} ({labelPita(h.pitaSesudah)})
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. Numeric Reasons from Rule Engine */}
          <div className="rounded-[12px] hairline bg-white p-4">
            <h3 className="text-xs font-medium text-[#71717A] mb-2.5">
              Alasan berbasis angka
            </h3>
            <ul className="flex flex-col gap-2">
              {simulation.alasan.map((r, i) => (
                <li
                  key={`${r.kode}-${i}`}
                  className="flex items-start gap-2 text-sm text-[#18181B] leading-[1.45]"
                >
                  {r.kode === "BENTROK_KERAS" ||
                  r.kode === "MINGGU_RAWAN" ||
                  r.kode === "HARI_OVERLOAD_BARU" ? (
                    <AlertCircle
                      className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5"
                      strokeWidth={1.5}
                    />
                  ) : r.kode === "AMAN_MUAT" ? (
                    <CheckCircle2
                      className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5"
                      strokeWidth={1.5}
                    />
                  ) : (
                    <AlertTriangle
                      className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5"
                      strokeWidth={1.5}
                    />
                  )}
                  <span>{r.teks}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 4. Quiet Separated AI Explanation Block */}
          <div className="rounded-[10px] bg-[#F5F2FC] border border-[#5B38C4]/20 p-3.5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <AITag text="Penjelasan AI" />
              {aiExplain?.sumber === "templat_cadangan" && (
                <span className="text-xs text-[#462B99]/80">
                  Teks cadangan lokal
                </span>
              )}
            </div>

            {loadingExplain ? (
              <p className="text-xs text-[#462B99]">
                Menyusun penjelasan dari angka mesin aturan...
              </p>
            ) : (
              <div className="text-sm text-[#2E1A6B] leading-[1.5] space-y-1.5">
                {aiExplain?.sumber === "templat_cadangan" && (
                  <p className="text-xs font-medium text-[#462B99]">
                    Penjelasan otomatis belum tersedia. Berikut ringkasan
                    hitungannya:
                  </p>
                )}
                <p>{aiExplain?.ringkasan ?? simulation.penjelasanCadangan}</p>
                {(aiExplain?.langkahSaran ?? simulation.langkahCadangan).map(
                  (step, idx) => (
                    <p key={idx} className="text-xs font-medium text-[#462B99]">
                      Saran: {step}
                    </p>
                  )
                )}
              </div>
            )}
          </div>

          {/* 5. Alternative Slots */}
          {simulation.slotAlternatif.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium text-[#18181B]">
                  Slot alternatif lebih lega
                </h3>
                {selectedAltId && (
                  <button
                    type="button"
                    onClick={() => onSelectAlternative(null)}
                    className="text-xs font-medium text-[#2457D6] hover:underline"
                  >
                    Kembalikan jadwal awal
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-2">
                {simulation.slotAlternatif.map((alt) => {
                  const chosen = selectedAltId === alt.id;
                  return (
                    <button
                      key={alt.id}
                      type="button"
                      onClick={() => onSelectAlternative(chosen ? null : alt)}
                      className={`min-h-[48px] w-full rounded-[10px] border px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors ${
                        chosen
                          ? "bg-[#EDF2FD] border-[#2457D6] text-[#163A91]"
                          : "bg-white border-[rgba(24,24,27,0.1)] text-[#18181B] hover:bg-[#F7F6F3]"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium flex items-center gap-2">
                          {chosen ? (
                            <Check
                              className="w-4 h-4 text-[#2457D6] shrink-0"
                              strokeWidth={1.75}
                            />
                          ) : (
                            <Clock
                              className="w-4 h-4 text-[#71717A] shrink-0"
                              strokeWidth={1.5}
                            />
                          )}
                          <span className="truncate">{alt.label}</span>
                        </p>
                        <p className="text-xs text-[#52525B] mt-0.5 font-mono-num">
                          {formatHariSaja(alt.keTanggal)} menjadi{" "}
                          {alt.skorHariBaru} ({labelPita(alt.pitaHariBaru)}) ·
                          minggu {alt.skorMingguBaru}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. Calibration */}
          <div className="rounded-[10px] bg-[#F7F6F3] px-3.5 py-2.5 flex items-center justify-between gap-2">
            <span className="text-xs text-[#52525B]">
              {calibrationGiven
                ? "Masukan kalibrasi dicatat"
                : "Apakah estimasi ini terasa pas?"}
            </span>
            {!calibrationGiven && (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setCalibrationGiven("terlalu_ketat");
                    onCalibration("terlalu_ketat");
                  }}
                  className="h-8 inline-flex items-center gap-1.5 rounded-[6px] bg-white hairline px-2.5 text-xs font-medium text-[#18181B] hover:bg-[#F0EEEA] transition-colors"
                >
                  <ThumbsDown className="w-3.5 h-3.5 text-[#71717A]" strokeWidth={1.5} />
                  Terlalu ketat
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCalibrationGiven("terlalu_longgar");
                    onCalibration("terlalu_longgar");
                  }}
                  className="h-8 inline-flex items-center gap-1.5 rounded-[6px] bg-white hairline px-2.5 text-xs font-medium text-[#18181B] hover:bg-[#F0EEEA] transition-colors"
                >
                  <ThumbsUp className="w-3.5 h-3.5 text-[#71717A]" strokeWidth={1.5} />
                  Terlalu longgar
                </button>
              </div>
            )}
          </div>

          {confirmHardOverride && (
            <div className="rounded-[8px] bg-[#FDE8E8] text-[#7F1D1D] p-3 text-xs font-medium">
              Terdapat bentrok jam langsung. Tekan tombol simpan sekali lagi
              bila tetap ingin menjadwalkannya apa adanya.
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="p-4 border-t border-[rgba(24,24,27,0.08)] bg-white flex flex-col gap-2">
          <button
            type="button"
            onClick={handlePrimarySave}
            className="w-full h-11 rounded-[8px] bg-[#2457D6] hover:bg-[#1E4BC0] text-white text-sm font-medium transition-colors"
          >
            {selectedAlt
              ? `Jadwalkan di ${formatHariSaja(selectedAlt.keTanggal)} ${formatJam(
                  selectedAlt.mulaiMenit
                )}`
              : confirmHardOverride
              ? "Tetap simpan meski bentrok"
              : "Jadwalkan ke kalender"}
          </button>

          <div className="grid grid-cols-2 gap-2">
            {selectedAlt && (
              <button
                type="button"
                onClick={() => onConfirmSave(draftEvents, false)}
                className="h-10 rounded-[8px] bg-[#F7F6F3] hover:bg-[#F0EEEA] hairline text-[#18181B] text-sm font-medium transition-colors"
              >
                Simpan jadwal awal
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className={`h-10 rounded-[8px] bg-white border border-[#C7C4BC] text-[#18181B] text-sm font-medium hover:bg-[#F7F6F3] transition-colors ${
                selectedAlt ? "" : "col-span-2"
              }`}
            >
              Batal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
