"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckSquare,
  FileUp,
  Image as ImageIcon,
  Lock,
  Square,
  X,
} from "lucide-react";
import type { EventItem, KrsExtractedRow } from "@/lib/engine/types";
import { parseIcsText } from "@/lib/engine/ics-and-scheduler";
import { formatJam, formatTanggalPendek } from "@/lib/engine/rules";
import { AITag } from "@/components/ui/Badges";

interface ImportScheduleSheetProps {
  open: boolean;
  onClose: () => void;
  weekDates: string[];
  isOffline: boolean;
  onConfirmImport: (events: EventItem[], sourceLabel: string) => void;
}

export function ImportScheduleSheet({
  open,
  onClose,
  weekDates,
  isOffline,
  onConfirmImport,
}: ImportScheduleSheetProps) {
  const [mode, setMode] = useState<"krs" | "ics">("krs");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<KrsExtractedRow[]>([]);
  const [fileName, setFileName] = useState<string>("");
  const [consentChecked, setConsentChecked] = useState(true);

  if (!open) return null;

  const resetResults = () => {
    setRows([]);
    setError(null);
    setFileName("");
  };

  const handleReadKrs = async (chosenName: string) => {
    if (!consentChecked) {
      setError("Centang persetujuan impor terlebih dahulu");
      return;
    }
    if (isOffline) {
      setError(
        "Pembacaan screenshot KRS memerlukan koneksi internet. Gunakan impor berkas .ics saat luring"
      );
      return;
    }

    setLoading(true);
    setError(null);
    setFileName(chosenName);
    try {
      const res = await fetch("/api/read-krs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ namaBerkas: chosenName, weekDates }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal membaca KRS");
      setRows(data.baris as KrsExtractedRow[]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal membaca screenshot KRS"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleKrsFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    handleReadKrs(file.name);
  };

  const handleIcsFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setError(null);
      setFileName(file.name);
      const parsed = parseIcsText(String(reader.result || ""), weekDates);
      if (parsed.length === 0) {
        setError("Tidak ditemukan acara pada berkas .ics tersebut");
        return;
      }
      setRows(parsed);
    };
    reader.readAsText(file);
  };

  const toggleRow = (id: string) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, dipilih: !r.dipilih } : r))
    );
  };

  const selectedRows = rows.filter((r) => r.dipilih);

  const handleConfirm = () => {
    if (selectedRows.length === 0) return;
    const imported: EventItem[] = selectedRows.map((r) => ({
      id: r.id,
      judul: r.judul,
      kategori: "kuliah",
      tanggal: r.tanggal,
      mulaiMenit: r.mulaiMenit,
      selesaiMenit: r.selesaiMenit,
      lokasi: r.lokasi,
      status: "aktif",
      sumber: mode === "krs" ? "krs" : "ics",
      sumberAI: mode === "krs",
    }));
    onConfirmImport(
      imported,
      mode === "krs" ? "Screenshot KRS" : "Berkas .ics"
    );
    resetResults();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 bg-[#18181B]/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-sheet-title"
    >
      <div className="w-full max-w-[440px] sm:max-w-[540px] max-h-[90dvh] sm:max-h-[85dvh] bg-white rounded-t-[20px] sm:rounded-[16px] shadow-float hairline flex flex-col animate-sheet overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-[rgba(24,24,27,0.08)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2
                id="import-sheet-title"
                className="text-[18px] font-medium text-[#18181B]"
              >
                Impor jadwal
              </h2>
              {mode === "krs" && <AITag text="Pembacaan AI" />}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup impor jadwal"
              className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[#52525B] hover:bg-[#F0EEEA] transition-colors"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 rounded-[10px] bg-[#F0EEEA] p-1 h-9">
            <button
              type="button"
              onClick={() => {
                setMode("krs");
                resetResults();
              }}
              className={`rounded-[6px] text-xs font-medium transition-colors ${
                mode === "krs"
                  ? "bg-white text-[#18181B] shadow-subtle"
                  : "text-[#52525B] hover:text-[#18181B]"
              }`}
            >
              Screenshot KRS
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("ics");
                resetResults();
              }}
              className={`rounded-[6px] text-xs font-medium transition-colors ${
                mode === "ics"
                  ? "bg-white text-[#18181B] shadow-subtle"
                  : "text-[#52525B] hover:text-[#18181B]"
              }`}
            >
              Berkas .ics
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
          {mode === "krs" ? (
            <>
              <div className="rounded-[12px] border border-dashed border-[#C7C4BC] bg-[#F7F6F3] p-5 text-center flex flex-col items-center gap-2.5">
                <ImageIcon
                  className="w-6 h-6 text-[#71717A]"
                  strokeWidth={1.5}
                />
                <p className="text-sm font-medium text-[#18181B]">
                  Unggah tangkapan layar KRS kuliah
                </p>
                <p className="text-xs text-[#71717A] max-w-[340px]">
                  AI mengekstrak mata kuliah, hari, jam, dan ruang. Periksa
                  seluruh baris sebelum disimpan.
                </p>
                <label className="mt-1 h-9 px-4 rounded-[8px] bg-[#18181B] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#27272A] transition-colors">
                  <FileUp className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Pilih gambar KRS
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleKrsFileChange}
                    className="hidden"
                  />
                </label>
              </div>

              <label className="flex items-start gap-2.5 rounded-[8px] bg-[#F7F6F3] hairline p-3 text-xs text-[#52525B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-0.5 accent-[#2457D6]"
                />
                <span>
                  <Lock
                    className="w-3.5 h-3.5 inline mr-1 text-[#71717A]"
                    strokeWidth={1.5}
                  />
                  Saya menyetujui gambar KRS dikirim ke layanan AI hanya untuk
                  ekstraksi jadwal dan tidak disimpan di log server.
                </span>
              </label>
            </>
          ) : (
            <div className="rounded-[12px] border border-dashed border-[#C7C4BC] bg-[#F7F6F3] p-5 text-center flex flex-col items-center gap-2.5">
              <CalendarDays
                className="w-6 h-6 text-[#71717A]"
                strokeWidth={1.5}
              />
              <p className="text-sm font-medium text-[#18181B]">
                Impor berkas kalender (.ics)
              </p>
              <p className="text-xs text-[#71717A] max-w-[340px]">
                Diurai langsung di browser tanpa AI sehingga tetap berfungsi
                saat luring.
              </p>
              <label className="mt-1 h-9 px-4 rounded-[8px] bg-[#18181B] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#27272A] transition-colors">
                <FileUp className="w-3.5 h-3.5" strokeWidth={1.5} />
                Pilih berkas .ics
                <input
                  type="file"
                  accept=".ics,text/calendar"
                  onChange={handleIcsFileChange}
                  className="hidden"
                />
              </label>
            </div>
          )}

          {error && (
            <div className="rounded-[8px] bg-[#FDE8E8] text-[#7F1D1D] p-3 text-xs font-medium flex items-start gap-2">
              <AlertCircle
                className="w-4 h-4 shrink-0 mt-0.5"
                strokeWidth={1.5}
              />
              <span>{error}</span>
            </div>
          )}

          {loading && (
            <div className="rounded-[10px] bg-[#F5F2FC] border border-[#5B38C4]/20 text-[#462B99] p-4 text-xs font-medium">
              Membaca jadwal mata kuliah dari {fileName}...
            </div>
          )}

          {rows.length > 0 && !loading && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#18181B]">
                  {fileName} ({selectedRows.length}/{rows.length} dipilih)
                </span>
                <span className="text-[#71717A]">
                  Hapus centang jika ada yang keliru
                </span>
              </div>

              {rows.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => toggleRow(r.id)}
                  className={`rounded-[10px] border p-3 text-left flex items-start gap-3 transition-colors ${
                    r.dipilih
                      ? "bg-[#EDF2FD]/60 border-[#2457D6]/40"
                      : "bg-white border-[rgba(24,24,27,0.08)] opacity-60"
                  }`}
                >
                  {r.dipilih ? (
                    <CheckSquare
                      className="w-4 h-4 text-[#2457D6] shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                  ) : (
                    <Square
                      className="w-4 h-4 text-[#71717A] shrink-0 mt-0.5"
                      strokeWidth={1.5}
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-[#18181B] truncate">
                        {r.judul}
                      </p>
                      {mode === "krs" && (
                        <span className="text-[11px] font-mono-num text-[#462B99] shrink-0">
                          {Math.round(r.keyakinan * 100)}%
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#52525B] mt-0.5 font-mono-num">
                      {formatTanggalPendek(r.tanggal)} ·{" "}
                      {formatJam(r.mulaiMenit)}–{formatJam(r.selesaiMenit)}
                      {r.lokasi ? ` · ${r.lokasi}` : ""}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-[rgba(24,24,27,0.08)] bg-white flex flex-col gap-2">
          <button
            type="button"
            disabled={selectedRows.length === 0}
            onClick={handleConfirm}
            className="w-full h-11 rounded-[8px] bg-[#2457D6] hover:bg-[#1E4BC0] text-white text-sm font-medium disabled:opacity-40 transition-colors"
          >
            Simpan {selectedRows.length} acara dan hitung ulang
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full h-10 rounded-[8px] bg-white border border-[#C7C4BC] text-[#18181B] text-sm font-medium hover:bg-[#F7F6F3] transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
