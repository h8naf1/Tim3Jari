"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Sparkles,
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
import {
  formatHariSaja,
  formatJam,
  labelPita,
} from "@/lib/engine/rules";
import { DecisionIcon, LoadChip } from "@/components/ui/Badges";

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
          bg: "bg-[#E3F3EA]",
          fg: "text-[#124D31]",
          title: "Aman",
          subtitle: "Kegiatan ini muat di jadwalmu.",
        }
      : simulation.keputusan === "bisa_dengan_syarat"
      ? {
          bg: "bg-[#FFF0D1]",
          fg: "text-[#5C3700]",
          title: "Bisa dengan syarat",
          subtitle:
            simulation.alasan[0]?.teks ??
            "Bisa diambil dengan satu penyesuaian jadwal.",
        }
      : {
          bg: "bg-[#FBE4E1]",
          fg: "text-[#7A1812]",
          title: "Pertimbangkan ulang",
          subtitle: "Jadwalmu sudah penuh di hari ini. Mau lihat opsi lain?",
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#14181D]/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="decision-sheet-title"
    >
      <div className="w-full max-w-[430px] h-[90dvh] bg-white rounded-t-[28px] elevation-2 flex flex-col animate-sheet overflow-hidden">
        {/* Top Grabber */}
        <div className="pt-3 px-4 pb-2 flex items-center justify-between border-b border-[#E2E6EC]">
          <div>
            <span className="text-xs font-semibold text-[#586271]">
              Simulasi &ldquo;bagaimana kalau&rdquo; · Draf belum disimpan
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kartu keputusan"
            className="w-11 h-11 rounded-full flex items-center justify-center text-[#586271] hover:bg-[#EDF0F4]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-4">
          {/* 1. DECISION CONTAINER (Decision first!) */}
          <div
            className={`rounded-[20px] p-4 ${decisionConfig.bg} ${decisionConfig.fg}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <DecisionIcon keputusan={simulation.keputusan} />
                <h2
                  id="decision-sheet-title"
                  className="font-heading text-[22px] font-bold leading-[1.3] tracking-[-0.01em]"
                >
                  {decisionConfig.title}
                </h2>
              </div>
              <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-semibold text-[#14181D]">
                Perkiraan
              </span>
            </div>
            <p className="mt-2 text-sm leading-[1.45]">
              {decisionConfig.subtitle}
            </p>
          </div>

          {/* 2. BEFORE VS AFTER SCORE COMPARISON */}
          <div className="rounded-[20px] border border-[#E2E6EC] bg-white p-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.02em] text-[#586271] mb-3">
              Perbandingan sebelum &amp; sesudah (Mesin aturan)
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[12px] bg-[#F6F7F9] p-3">
                <span className="text-xs font-semibold text-[#586271]">
                  Sebelum
                </span>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-heading text-[32px] font-extrabold leading-[1.1] text-[#14181D] tnum">
                    {simulation.sebelum.skor}
                  </span>
                  <span className="text-xs text-[#586271]">/100</span>
                </div>
                <div className="mt-1.5">
                  <LoadChip
                    skor={simulation.sebelum.skor}
                    pita={simulation.sebelum.pita}
                  />
                </div>
              </div>

              <div
                className={`rounded-[12px] p-3 border ${
                  simulation.sesudah.pita === "overload"
                    ? "overload-hatch border-[#B3261E]/30"
                    : "bg-[#F6F7F9] border-[#E2E6EC]"
                }`}
              >
                <span className="text-xs font-semibold text-[#586271]">
                  Sesudah draf
                </span>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-heading text-[32px] font-extrabold leading-[1.1] text-[#14181D] tnum">
                    {simulation.sesudah.skor}
                  </span>
                  <span className="text-xs font-semibold text-[#3E4756] tnum">
                    {weeklyDelta > 0
                      ? `+${weeklyDelta}`
                      : weeklyDelta === 0
                      ? "+0"
                      : weeklyDelta}{" "}
                    poin
                  </span>
                </div>
                <div className="mt-1.5">
                  <LoadChip
                    skor={simulation.sesudah.skor}
                    pita={simulation.sesudah.pita}
                  />
                </div>
              </div>
            </div>

            {/* Affected days delta */}
            {simulation.hariTerdampak.length > 0 && (
              <div className="mt-3 pt-3 border-t border-[#E2E6EC] flex flex-col gap-2">
                {simulation.hariTerdampak.map((h) => (
                  <div
                    key={h.tanggal}
                    className={`flex items-center justify-between rounded-[12px] px-3 py-2 text-sm ${
                      h.pitaSesudah === "overload"
                        ? "overload-hatch"
                        : "bg-[#F6F7F9]"
                    }`}
                  >
                    <span className="font-semibold text-[#14181D]">
                      {formatHariSaja(h.tanggal)}
                    </span>
                    <span className="inline-flex items-center gap-2 tnum">
                      <span className="text-[#586271]">
                        {h.skorSebelum} ({labelPita(h.pitaSebelum)})
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#586271]" />
                      <strong className="text-[#14181D]">
                        {h.skorSesudah} ({labelPita(h.pitaSesudah)})
                      </strong>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. STRUCTURED REASONS FROM RULE ENGINE */}
          <div className="rounded-[20px] border border-[#E2E6EC] bg-white p-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.02em] text-[#586271] mb-2.5">
              Alasan berbasis angka
            </h3>
            <ul className="flex flex-col gap-2">
              {simulation.alasan.map((r, i) => (
                <li
                  key={`${r.kode}-${i}`}
                  className="flex items-start gap-2 text-sm text-[#14181D] leading-[1.45]"
                >
                  {r.kode === "BENTROK_KERAS" ||
                  r.kode === "MINGGU_RAWAN" ||
                  r.kode === "HARI_OVERLOAD_BARU" ? (
                    <AlertCircle className="w-4 h-4 text-[#B3261E] shrink-0 mt-0.5" />
                  ) : r.kode === "AMAN_MUAT" ? (
                    <CheckCircle2 className="w-4 h-4 text-[#1E7A4F] shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-[#8A5300] shrink-0 mt-0.5" />
                  )}
                  <span>{r.teks}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 4. SEPARATE PURPLE AI EXPLANATION BLOCK */}
          <div className="rounded-[12px] bg-[#EFE9FD] text-[#35208A] p-3.5">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6740D0]">
                <Sparkles className="w-4 h-4" />
                Penjelasan AI
              </span>
              {aiExplain?.sumber === "templat_cadangan" && (
                <span className="text-[11px] font-semibold text-[#35208A]/80">
                  Teks cadangan lokal
                </span>
              )}
            </div>

            {loadingExplain ? (
              <div className="space-y-2 py-1">
                <p className="text-xs font-semibold text-[#6740D0]">
                  AI sedang menyusun penjelasan...
                </p>
                <div className="h-3 w-5/6 rounded bg-[#6740D0]/15 animate-pulse" />
              </div>
            ) : (
              <div className="text-sm leading-[1.45] space-y-1.5">
                {aiExplain?.sumber === "templat_cadangan" && (
                  <p className="text-xs font-semibold text-[#35208A]/85">
                    Penjelasan otomatis belum tersedia. Ini hasil hitungannya:
                  </p>
                )}
                <p>{aiExplain?.ringkasan ?? simulation.penjelasanCadangan}</p>
                {(aiExplain?.langkahSaran ?? simulation.langkahCadangan).map(
                  (step, idx) => (
                    <p key={idx} className="text-xs font-semibold">
                      Saran: {step}
                    </p>
                  )
                )}
              </div>
            )}
          </div>

          {/* 5. ALTERNATIVE SLOTS CHIPS */}
          {simulation.slotAlternatif.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold text-[#14181D]">
                  Slot alternatif lebih lega
                </h3>
                {selectedAltId && (
                  <button
                    type="button"
                    onClick={() => onSelectAlternative(null)}
                    className="text-xs font-semibold text-[#2457D6]"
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
                      onClick={() =>
                        onSelectAlternative(chosen ? null : alt)
                      }
                      className={`min-h-[48px] w-full rounded-[16px] border px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors ${
                        chosen
                          ? "bg-[#DEE8FD] border-[#2457D6] text-[#0F2A6B]"
                          : "bg-white border-[#E2E6EC] text-[#14181D]"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold flex items-center gap-1.5">
                          {chosen ? (
                            <Check className="w-4 h-4 text-[#2457D6] shrink-0" />
                          ) : (
                            <Clock className="w-4 h-4 text-[#586271] shrink-0" />
                          )}
                          <span className="truncate">{alt.label}</span>
                        </p>
                        <p className="text-xs text-[#586271] mt-0.5 tnum">
                          Skor {formatHariSaja(alt.keTanggal)} jadi{" "}
                          <strong>
                            {alt.skorHariBaru} ({labelPita(alt.pitaHariBaru)})
                          </strong>{" "}
                          · Minggu {alt.skorMingguBaru}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. SCORE CALIBRATION FEEDBACK (PRD F7) */}
          <div className="rounded-[16px] bg-[#F6F7F9] px-3.5 py-3 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#586271]">
              {calibrationGiven
                ? "Terima kasih! Masukan kalibrasi tercatat."
                : "Menurutmu estimasi ini?"}
            </span>
            {!calibrationGiven && (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setCalibrationGiven("terlalu_ketat");
                    onCalibration("terlalu_ketat");
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-white border border-[#E2E6EC] px-2.5 py-1.5 text-xs font-semibold text-[#14181D]"
                >
                  <ThumbsDown className="w-3 h-3" />
                  Terlalu ketat
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCalibrationGiven("terlalu_longgar");
                    onCalibration("terlalu_longgar");
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-white border border-[#E2E6EC] px-2.5 py-1.5 text-xs font-semibold text-[#14181D]"
                >
                  <ThumbsUp className="w-3 h-3" />
                  Terlalu longgar
                </button>
              </div>
            )}
          </div>

          {/* Explicit Hard Conflict Confirmation Notice */}
          {confirmHardOverride && (
            <div className="rounded-[12px] bg-[#FBE4E1] text-[#7A1812] p-3 text-xs font-semibold">
              Ada bentrok jam langsung. Ketuk tombol simpan sekali lagi bila
              kamu benar-benar ingin menjadwalkannya apa adanya.
            </div>
          )}
        </div>

        {/* Sticky Bottom Action Buttons */}
        <div className="p-4 border-t border-[#E2E6EC] bg-white flex flex-col gap-2">
          <button
            type="button"
            onClick={handlePrimarySave}
            className={`w-full h-12 rounded-full text-sm font-semibold transition-transform active:scale-[0.99] ${
              selectedAlt || simulation.keputusan === "aman"
                ? "bg-[#C6F2C2] text-[#12400F]"
                : "bg-[#2457D6] text-white"
            }`}
          >
            {selectedAlt
              ? `Jadwalkan di ${formatHariSaja(selectedAlt.keTanggal)} ${formatJam(
                  selectedAlt.mulaiMenit
                )}`
              : confirmHardOverride
              ? "Ya, tetap simpan meski bentrok"
              : "Jadwalkan ke kalender"}
          </button>

          <div className="grid grid-cols-2 gap-2">
            {selectedAlt && (
              <button
                type="button"
                onClick={() => onConfirmSave(draftEvents, false)}
                className="h-11 rounded-full bg-[#CFE8FF] text-[#0B2E52] text-sm font-semibold"
              >
                Simpan jadwal awal
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className={`h-11 rounded-full bg-white border border-[#7C8696] text-[#14181D] text-sm font-semibold ${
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
