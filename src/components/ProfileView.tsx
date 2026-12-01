"use client";

import React, { useState } from "react";
import {
  Check,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  UserCheck,
  Wifi,
  WifiOff,
} from "lucide-react";
import type { CapacityProfile, DemoPersona } from "@/lib/engine/types";

interface ProfileViewProps {
  profile: CapacityProfile;
  onUpdateProfile: (next: CapacityProfile) => void;
  personas: DemoPersona[];
  activePersonaId: string;
  onSwitchPersona: (id: string) => void;
  isOffline: boolean;
  onToggleOffline: () => void;
  onResetDemo: () => void;
  onClearAllData: () => void;
}

export function ProfileView({
  profile,
  onUpdateProfile,
  personas,
  activePersonaId,
  onSwitchPersona,
  isOffline,
  onToggleOffline,
  onResetDemo,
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
    <div className="flex flex-col gap-4 px-4 pb-28">
      <header className="pt-1">
        <h1 className="font-heading text-[28px] font-extrabold leading-[1.2] tracking-[-0.015em] text-[#14181D]">
          Profil kapasitas
        </h1>
        <p className="mt-1 text-sm text-[#586271]">
          Mengubah nilai di bawah langsung memperbarui skor semua hari di
          Kalender dan Heatmap.
        </p>
      </header>

      {/* Capacity Settings Card (F8) */}
      <section className="bg-white rounded-[20px] border border-[#E2E6EC] p-4 flex flex-col divide-y divide-[#E2E6EC]">
        {/* Jam aktif K */}
        <div className="pb-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#14181D]">
              Jam aktif per hari (K)
            </p>
            <p className="text-xs text-[#586271] mt-0.5">
              Nilai baku: 8 jam (berdasarkan survei mahasiswa)
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label="Kurangi jam aktif"
              onClick={() => adjust("kapasitasJamPerHari", -1, 4, 14)}
              className="w-11 h-11 rounded-full bg-[#EDF0F4] text-[#14181D] flex items-center justify-center active:bg-[#E2E6EC]"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-14 text-center font-heading text-lg font-extrabold text-[#14181D] tnum">
              {profile.kapasitasJamPerHari} j
            </span>
            <button
              type="button"
              aria-label="Tambah jam aktif"
              onClick={() => adjust("kapasitasJamPerHari", 1, 4, 14)}
              className="w-11 h-11 rounded-full bg-[#EDF0F4] text-[#14181D] flex items-center justify-center active:bg-[#E2E6EC]"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Jeda minimum */}
        <div className="py-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#14181D]">
              Jeda minimum antar-kegiatan
            </p>
            <p className="text-xs text-[#586271] mt-0.5">
              Nilai baku: 30 menit (+30 mnt bila beda lokasi)
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label="Kurangi jeda minimum"
              onClick={() => adjust("jedaMinMenit", -10, 10, 60)}
              className="w-11 h-11 rounded-full bg-[#EDF0F4] text-[#14181D] flex items-center justify-center active:bg-[#E2E6EC]"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-14 text-center font-heading text-lg font-extrabold text-[#14181D] tnum">
              {profile.jedaMinMenit}m
            </span>
            <button
              type="button"
              aria-label="Tambah jeda minimum"
              onClick={() => adjust("jedaMinMenit", 10, 10, 60)}
              className="w-11 h-11 rounded-full bg-[#EDF0F4] text-[#14181D] flex items-center justify-center active:bg-[#E2E6EC]"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tidur minimum */}
        <div className="pt-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#14181D]">
              Jam tidur minimum
            </p>
            <p className="text-xs text-[#586271] mt-0.5">
              Dipakai mendeteksi acara malam yang memotong istirahat
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label="Kurangi tidur minimum"
              onClick={() => adjust("tidurMinJam", -1, 5, 10)}
              className="w-11 h-11 rounded-full bg-[#EDF0F4] text-[#14181D] flex items-center justify-center active:bg-[#E2E6EC]"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-14 text-center font-heading text-lg font-extrabold text-[#14181D] tnum">
              {profile.tidurMinJam} j
            </span>
            <button
              type="button"
              aria-label="Tambah tidur minimum"
              onClick={() => adjust("tidurMinJam", 1, 5, 10)}
              className="w-11 h-11 rounded-full bg-[#EDF0F4] text-[#14181D] flex items-center justify-center active:bg-[#E2E6EC]"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="pt-3 mt-3 flex items-center justify-between text-xs text-[#586271]">
          <span>Zona waktu aplikasi</span>
          <strong className="text-[#14181D]">WIB ({profile.zonaWaktu})</strong>
        </div>
      </section>

      {/* Demo Mode Persona Switcher */}
      <section className="bg-white rounded-[20px] border border-[#E2E6EC] p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-[#2457D6]" />
            <h2 className="font-heading text-[18px] font-bold text-[#14181D]">
              Mode demo (3 persona)
            </h2>
          </div>
          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2457D6]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {personas.map((p) => {
            const active = p.id === activePersonaId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSwitchPersona(p.id)}
                className={`rounded-[16px] border p-3.5 text-left transition-colors ${
                  active
                    ? "bg-[#DEE8FD] border-[#2457D6] text-[#0F2A6B]"
                    : "bg-[#F6F7F9] border-[#E2E6EC] text-[#14181D]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">
                    {p.nama} · {p.peran}
                  </span>
                  {active && <Check className="w-4 h-4 text-[#2457D6]" />}
                </div>
                <p className="text-xs opacity-80 mt-0.5">{p.ringkasan}</p>
              </button>
            );
          })}
        </div>

        {/* Offline Demo Simulation Toggle */}
        <button
          type="button"
          onClick={onToggleOffline}
          className={`h-12 rounded-full px-4 flex items-center justify-between text-sm font-semibold border ${
            isOffline
              ? "bg-[#FFF0D1] border-[#8A5300]/30 text-[#5C3700]"
              : "bg-white border-[#7C8696] text-[#14181D]"
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {isOffline ? (
              <WifiOff className="w-4 h-4 text-[#8A5300]" />
            ) : (
              <Wifi className="w-4 h-4 text-[#1E7A4F]" />
            )}
            Simulasi mode luring (offline)
          </span>
          <span>{isOffline ? "Aktif" : "Mati"}</span>
        </button>
      </section>

      {/* Privacy & Data Control */}
      <section className="bg-white rounded-[20px] border border-[#E2E6EC] p-4 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#1E7A4F]" />
          <h2 className="font-heading text-[18px] font-bold text-[#14181D]">
            Privasi data
          </h2>
        </div>
        <p className="text-xs text-[#586271] leading-[1.5]">
          Jadwalmu bersifat pribadi. Perhitungan bentrok dan skor berjalan lokal
          di browser. Pada mode demo, tidak ada data yang dikirim atau disimpan
          ke server eksternal.
        </p>

        {!confirmClear ? (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="h-11 rounded-full bg-[#FBE4E1] text-[#7A1812] text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            Hapus semua data jadwal saya
          </button>
        ) : (
          <div className="rounded-[12px] bg-[#FBE4E1] p-3 flex flex-col gap-2">
            <p className="text-xs font-semibold text-[#7A1812]">
              Yakin ingin mengosongkan semua acara dan tugas di layar ini?
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmClear(false);
                }}
                className="h-10 rounded-full bg-[#B3261E] text-white text-xs font-semibold"
              >
                Ya, hapus semua
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="h-10 rounded-full bg-white text-[#14181D] text-xs font-semibold"
              >
                Batal
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
