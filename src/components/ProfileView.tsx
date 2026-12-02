"use client";

import React, { useState } from "react";
import {
  CalendarSync,
  FileUp,
  Minus,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import type { CapacityProfile } from "@/lib/engine/types";

interface ProfileViewProps {
  profile: CapacityProfile;
  onUpdateProfile: (next: CapacityProfile) => void;
  isOffline: boolean;
  googleConnected: boolean;
  googleAutoExport: boolean;
  onConnectGoogle: () => void;
  onDisconnectGoogle: () => void;
  onToggleGoogleExport: () => void;
  onOpenImportSheet: () => void;
  onClearAllData: () => void;
}

export function ProfileView({
  profile,
  onUpdateProfile,
  isOffline,
  googleConnected,
  googleAutoExport,
  onConnectGoogle,
  onDisconnectGoogle,
  onToggleGoogleExport,
  onOpenImportSheet,
  onClearAllData,
}: ProfileViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  const adjust = (
    field: "kapasitasJamPerHari" | "jedaMinMenit" | "tidurMinJam",
    delta: number,
    min: number,
    max: number
  ) => {
    const nextVal = Math.max(min, Math.min(max, profile[field] + delta));
    onUpdateProfile({ ...profile, [field]: nextVal });
  };

  return (
    <div className="flex flex-col gap-6 px-4 sm:px-6 lg:px-8 pb-28 lg:pb-12">
      <header>
        <h1 className="text-[24px] lg:text-[28px] font-medium leading-[1.2] tracking-[-0.02em] text-[#18181B]">
          Profil kapasitas
        </h1>
        <p className="mt-1 text-sm text-[#52525B]">
          Mengubah batas harian langsung memperbarui skor beban di seluruh layar
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left Column: Capacity */}
        <section className="bg-white rounded-[12px] hairline shadow-subtle p-5 flex flex-col divide-y divide-[rgba(24,24,27,0.08)]">
          <div className="pb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#18181B]">
                Jam aktif per hari
              </p>
              <p className="text-xs text-[#71717A] mt-0.5">
                Nilai baku 8 jam berdasarkan survei mahasiswa
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                aria-label="Kurangi jam aktif"
                onClick={() => adjust("kapasitasJamPerHari", -1, 4, 14)}
                className="w-9 h-9 rounded-[8px] bg-[#F7F6F3] hover:bg-[#F0EEEA] hairline text-[#18181B] flex items-center justify-center transition-colors"
              >
                <Minus className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <span className="w-12 text-center text-sm font-medium font-mono-num text-[#18181B]">
                {profile.kapasitasJamPerHari} jam
              </span>
              <button
                type="button"
                aria-label="Tambah jam aktif"
                onClick={() => adjust("kapasitasJamPerHari", 1, 4, 14)}
                className="w-9 h-9 rounded-[8px] bg-[#F7F6F3] hover:bg-[#F0EEEA] hairline text-[#18181B] flex items-center justify-center transition-colors"
              >
                <Plus className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <div className="py-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#18181B]">
                Jeda minimum antar-kegiatan
              </p>
              <p className="text-xs text-[#71717A] mt-0.5">
                Nilai baku 30 menit, ditambah 30 menit bila beda lokasi
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                aria-label="Kurangi jeda minimum"
                onClick={() => adjust("jedaMinMenit", -10, 10, 60)}
                className="w-9 h-9 rounded-[8px] bg-[#F7F6F3] hover:bg-[#F0EEEA] hairline text-[#18181B] flex items-center justify-center transition-colors"
              >
                <Minus className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <span className="w-12 text-center text-sm font-medium font-mono-num text-[#18181B]">
                {profile.jedaMinMenit} mnt
              </span>
              <button
                type="button"
                aria-label="Tambah jeda minimum"
                onClick={() => adjust("jedaMinMenit", 10, 10, 60)}
                className="w-9 h-9 rounded-[8px] bg-[#F7F6F3] hover:bg-[#F0EEEA] hairline text-[#18181B] flex items-center justify-center transition-colors"
              >
                <Plus className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#18181B]">
                Jam tidur minimum
              </p>
              <p className="text-xs text-[#71717A] mt-0.5">
                Dipakai mendeteksi acara malam yang memotong istirahat
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                aria-label="Kurangi tidur minimum"
                onClick={() => adjust("tidurMinJam", -1, 5, 10)}
                className="w-9 h-9 rounded-[8px] bg-[#F7F6F3] hover:bg-[#F0EEEA] hairline text-[#18181B] flex items-center justify-center transition-colors"
              >
                <Minus className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <span className="w-12 text-center text-sm font-medium font-mono-num text-[#18181B]">
                {profile.tidurMinJam} jam
              </span>
              <button
                type="button"
                aria-label="Tambah tidur minimum"
                onClick={() => adjust("tidurMinJam", 1, 5, 10)}
                className="w-9 h-9 rounded-[8px] bg-[#F7F6F3] hover:bg-[#F0EEEA] hairline text-[#18181B] flex items-center justify-center transition-colors"
              >
                <Plus className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <div className="pt-4 mt-4 flex items-center justify-between text-xs text-[#71717A]">
            <span>Zona waktu</span>
            <span className="font-mono-num text-[#18181B] font-medium">
              WIB ({profile.zonaWaktu})
            </span>
          </div>
        </section>

        {/* Right Column: Google Calendar, Import & Privacy */}
        <div className="flex flex-col gap-4">
          <section className="bg-white rounded-[12px] hairline shadow-subtle p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarSync
                  className="w-4 h-4 text-[#71717A]"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <h2 className="text-[15px] font-medium text-[#18181B]">
                  Sinkron dan impor jadwal
                </h2>
              </div>
              {googleConnected && (
                <span className="rounded-[6px] bg-[#E7F4EC] text-[#14532D] px-2 py-0.5 text-xs font-medium">
                  Terhubung
                </span>
              )}
            </div>

            {!googleConnected ? (
              <div className="rounded-[10px] bg-[#F7F6F3] hairline p-3.5 flex flex-col gap-3">
                <p className="text-xs text-[#52525B] leading-[1.5]">
                  Hubungkan Google Calendar untuk mengimpor acara secara
                  terstruktur tanpa AI, lalu hitung ulang bentrok dan skor
                  beban.
                </p>
                <button
                  type="button"
                  disabled={isOffline}
                  onClick={onConnectGoogle}
                  className="h-10 rounded-[8px] bg-[#2457D6] text-white text-sm font-medium disabled:opacity-50 hover:bg-[#1E4BC0] transition-colors"
                >
                  Hubungkan Google Calendar
                </button>
              </div>
            ) : (
              <div className="rounded-[10px] bg-[#E7F4EC]/70 border border-[#16A34A]/20 p-3.5 flex flex-col gap-2.5">
                <p className="text-xs font-medium text-[#14532D]">
                  Akun Google Calendar tersambung
                </p>
                <label className="flex items-center justify-between gap-2 text-xs font-medium text-[#18181B] bg-white rounded-[8px] px-3 py-2.5 cursor-pointer hairline">
                  <span>Ekspor acara terkonfirmasi ke Google Calendar</span>
                  <input
                    type="checkbox"
                    checked={googleAutoExport}
                    onChange={onToggleGoogleExport}
                    className="w-4 h-4 accent-[#2457D6]"
                  />
                </label>
                <button
                  type="button"
                  onClick={onDisconnectGoogle}
                  className="text-xs font-medium text-[#7F1D1D] self-start hover:underline"
                >
                  Putuskan koneksi
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onOpenImportSheet}
              className="h-10 rounded-[8px] bg-[#F7F6F3] hover:bg-[#F0EEEA] hairline text-[#18181B] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              <FileUp
                className="w-4 h-4 text-[#71717A]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              Impor screenshot KRS atau berkas .ics
            </button>
          </section>

          <section className="bg-white rounded-[12px] hairline shadow-subtle p-5 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck
                className="w-4 h-4 text-[#71717A]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <h2 className="text-[15px] font-medium text-[#18181B]">
                Privasi data
              </h2>
            </div>
            <p className="text-xs text-[#52525B] leading-[1.5]">
              Jadwalmu bersifat pribadi. Perhitungan bentrok dan skor berjalan
              lokal di browser. Kamu memegang kendali penuh untuk menghapus
              seluruh data kapan saja.
            </p>

            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="h-10 rounded-[8px] bg-[#FDE8E8] text-[#7F1D1D] text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#FAD4D4] transition-colors"
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                Hapus semua data jadwal saya
              </button>
            ) : (
              <div className="rounded-[10px] bg-[#FDE8E8] p-3.5 flex flex-col gap-2.5">
                <p className="text-xs font-medium text-[#7F1D1D]">
                  Kosongkan semua acara dan tugas di sesi ini?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllData();
                      setConfirmClear(false);
                    }}
                    className="h-9 rounded-[8px] bg-[#DC2626] text-white text-xs font-medium"
                  >
                    Ya, hapus semua
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="h-9 rounded-[8px] bg-white text-[#18181B] text-xs font-medium"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
