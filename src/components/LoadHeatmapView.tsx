"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronRight,
  Info,
} from "lucide-react";
import type {
  CapacityProfile,
  EventItem,
  OrgTemplate,
  WeeklyScore,
} from "@/lib/engine/types";
import {
  HARI_SINGKAT,
  formatTanggalPendek,
  labelPita,
} from "@/lib/engine/rules";
import { ORG_TEMPLATES } from "@/lib/demo/personas";
import { LoadChip } from "@/components/ui/Badges";

interface LoadHeatmapViewProps {
  weekDates: string[];
  weeklyScore: WeeklyScore;
  profile: CapacityProfile;
  onJumpToDay: (dateStr: string) => void;
  onSimulateOrgTemplate: (drafts: EventItem[], org: OrgTemplate) => void;
}

export function LoadHeatmapView({
  weekDates,
  weeklyScore,
  profile,
  onJumpToDay,
  onSimulateOrgTemplate,
}: LoadHeatmapViewProps) {
  const [selectedDay, setSelectedDay] = useState<string>(() => {
    const heaviest = [...weeklyScore.harian].sort((a, b) => b.skor - a.skor)[0];
    return heaviest?.tanggal ?? weekDates[0];
  });

  const activeDay =
    weeklyScore.harian.find((h) => h.tanggal === selectedDay) ??
    weeklyScore.harian[0];

  const attentionDays = weeklyScore.harian.filter(
    (h) => h.pita === "padat" || h.pita === "overload"
  );

  const handleTryOrg = (org: OrgTemplate) => {
    const nowTs = Date.now();
    const drafts: EventItem[] = org.rapatRutin.map((r, i) => ({
      id: `org-draft-${org.id}-${nowTs}-${i}`,
      judul: r.judul,
      kategori: "organisasi",
      tanggal: weekDates[r.offsetHari] ?? weekDates[3],
      mulaiMenit: r.mulaiMenit,
      selesaiMenit: r.selesaiMenit,
      lokasi: r.lokasi,
      status: "draf",
      fleksibel: true,
    }));
    onSimulateOrgTemplate(drafts, org);
  };

  return (
    <div className="flex flex-col gap-4 px-4 pb-28">
      <header className="pt-1">
        <h1 className="font-heading text-[28px] font-extrabold leading-[1.2] tracking-[-0.015em] text-[#14181D]">
          Beban minggu
        </h1>
        <p className="mt-1 text-sm text-[#586271]">
          Estimasi beban dari rumus kapasitas harian ({profile.kapasitasJamPerHari}{" "}
          jam/hari).
        </p>
      </header>

      {/* Weekly Score Card (Pastel Lavender) */}
      <section className="summary-lavender rounded-[20px] p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[#3E4756]">
              Skor beban mingguan (W)
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-heading text-[40px] font-extrabold leading-[1.1] text-[#14181D] tnum">
                {weeklyScore.skor}
              </span>
              <span className="text-sm text-[#3E4756]">dari 100</span>
            </div>
          </div>
          <LoadChip skor={weeklyScore.skor} pita={weeklyScore.pita} />
        </div>

        <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-[#3E4756]">
          {weeklyScore.isRawan ? (
            <>
              <AlertCircle className="w-4 h-4 text-[#B3261E] shrink-0" />
              <span>
                Minggu berstatus rawan ({weeklyScore.jumlahOverload} hari
                Overload, {weeklyScore.hariBerturutPadat} hari padat beruntun).
              </span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4 text-[#1E7A4F] shrink-0" />
              <span>
                Rata-rata harian {weeklyScore.rataRata} · Puncak{" "}
                {weeklyScore.maksimum}. Minggu belum berstatus rawan.
              </span>
            </>
          )}
        </div>
      </section>

      {/* 7-Day Heatmap Strip */}
      <section className="bg-white rounded-[20px] border border-[#E2E6EC] p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-heading text-[18px] font-bold text-[#14181D]">
            Peta beban 7 hari
          </h2>
          <span className="text-xs text-[#586271]">Ketuk sel</span>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {weeklyScore.harian.map((h, idx) => {
            const isSelected = h.tanggal === activeDay?.tanggal;
            const cellClass =
              h.pita === "ringan"
                ? "bg-[#E3F3EA] text-[#124D31]"
                : h.pita === "padat"
                ? "bg-[#FFF0D1] text-[#5C3700]"
                : "overload-hatch text-[#7A1812]";

            return (
              <button
                key={h.tanggal}
                type="button"
                onClick={() => setSelectedDay(h.tanggal)}
                className={`min-h-[76px] rounded-[12px] py-2 px-1 flex flex-col items-center justify-between transition-all ${cellClass} ${
                  isSelected
                    ? "ring-2 ring-[#2457D6] ring-offset-2"
                    : "border border-black/5"
                }`}
              >
                <span className="text-[11px] font-semibold">
                  {HARI_SINGKAT[idx]}
                </span>
                <span className="font-heading text-base font-extrabold tnum">
                  {h.skor}
                </span>
                <span className="text-[10px] font-semibold leading-none">
                  {h.pita === "overload" ? "Over!" : labelPita(h.pita)}
                </span>
              </button>
            );
          })}
        </div>

        <p className="mt-3 text-xs text-[#586271]">
          Ambang: &lt;50 Ringan · 50–74 Padat · &ge;75 Overload (berpola arsir).
        </p>
      </section>

      {/* Selected Day Factor Breakdown (R, J, M, Q) */}
      {activeDay && (
        <section className="bg-white rounded-[20px] border border-[#E2E6EC] p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-[18px] font-bold text-[#14181D]">
                {formatTanggalPendek(activeDay.tanggal)}
              </h2>
              <p className="text-xs text-[#586271] mt-0.5 tnum">
                Terikat {activeDay.jamTerikat} jam · Tugas {activeDay.jamTugas}{" "}
                jam · Transit {activeDay.jamTransit} jam
              </p>
            </div>
            <LoadChip skor={activeDay.skor} pita={activeDay.pita} />
          </div>

          <div className="flex flex-col gap-3 pt-1">
            {[
              {
                kode: "R",
                nama: "Rasio jam aktif terhadap kapasitas K",
                poin: activeDay.rincian.poinR,
                maks: 70,
                ket: `${activeDay.rincian.R}x dari ${profile.kapasitasJamPerHari} jam`,
              },
              {
                kode: "J",
                nama: "Kerapatan jeda antar-kegiatan",
                poin: activeDay.rincian.poinJ,
                maks: 10,
                ket:
                  activeDay.rincian.J > 0
                    ? `Ada jeda < ${profile.jedaMinMenit} menit`
                    : "Semua jeda cukup",
              },
              {
                kode: "M",
                nama: "Pemotongan waktu istirahat malam",
                poin: activeDay.rincian.poinM,
                maks: 10,
                ket:
                  activeDay.rincian.M > 0
                    ? `Istirahat < ${profile.tidurMinJam + 1} jam`
                    : "Waktu tidur terjaga",
              },
              {
                kode: "Q",
                nama: "Tekanan deadline tugas (<48 jam)",
                poin: activeDay.rincian.poinQ,
                maks: 10,
                ket:
                  activeDay.rincian.Q > 0
                    ? "Ada tugas dekat tanpa slot kerja"
                    : "Tidak ada deadline mendesak",
              },
            ].map((item) => {
              const pct = Math.min(100, Math.round((item.poin / item.maks) * 100));
              return (
                <div key={item.kode} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#14181D]">
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-[#EDF0F4] text-[#14181D] font-bold mr-1.5">
                        {item.kode}
                      </span>
                      {item.nama}
                    </span>
                    <span className="font-semibold text-[#14181D] tnum shrink-0 ml-2">
                      {item.poin}/{item.maks}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EDF0F4] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#2457D6] transition-all duration-200"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-[#586271]">{item.ket}</span>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onJumpToDay(activeDay.tanggal)}
            className="mt-1 h-11 w-full rounded-full bg-[#CFE8FF] text-[#0B2E52] text-sm font-semibold inline-flex items-center justify-center gap-1"
          >
            Lihat jadwal {formatTanggalPendek(activeDay.tanggal)}
            <ChevronRight className="w-4 h-4" />
          </button>
        </section>
      )}

      {/* Days Needing Attention */}
      {attentionDays.length > 0 && (
        <section className="bg-white rounded-[20px] border border-[#E2E6EC] p-4">
          <h2 className="font-heading text-[18px] font-bold text-[#14181D] mb-2.5">
            Hari perlu perhatian
          </h2>
          <div className="flex flex-col gap-2">
            {attentionDays.map((d) => (
              <button
                key={d.tanggal}
                type="button"
                onClick={() => onJumpToDay(d.tanggal)}
                className="w-full min-h-[48px] rounded-[12px] bg-[#F6F7F9] px-3.5 py-2.5 flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-2">
                  {d.pita === "overload" ? (
                    <AlertCircle className="w-4 h-4 text-[#B3261E] shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-[#8A5300] shrink-0" />
                  )}
                  <span className="text-sm font-semibold text-[#14181D]">
                    {formatTanggalPendek(d.tanggal)}
                  </span>
                </div>
                <LoadChip skor={d.skor} pita={d.pita} />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* F9 Organization Commitment Templates (Tahap 1) */}
      <section className="bg-white rounded-[20px] border border-[#E2E6EC] p-4">
        <div className="flex items-center gap-2 mb-1">
          <Building2 className="w-5 h-5 text-[#2457D6]" />
          <h2 className="font-heading text-[18px] font-bold text-[#14181D]">
            Simulasi templat organisasi
          </h2>
        </div>
        <p className="text-xs text-[#586271] mb-3 flex items-start gap-1.5">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>
            Estimasi komitmen berupa rentang (perkiraan) untuk menimbang tawaran
            UKM atau kepanitiaan baru.
          </span>
        </p>

        <div className="flex flex-col gap-2.5">
          {ORG_TEMPLATES.map((org) => (
            <div
              key={org.id}
              className="rounded-[16px] border border-[#E2E6EC] bg-[#F6F7F9] p-3.5 flex flex-col gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[#14181D]">
                    {org.nama}
                  </h3>
                  <p className="text-xs text-[#586271]">
                    {org.peranContoh} · {org.masaKepengurusan}
                  </p>
                </div>
                <span className="rounded-full bg-[#DEE8FD] text-[#0F2A6B] px-2.5 py-0.5 text-xs font-semibold shrink-0 tnum">
                  {org.jamPerMingguMin}–{org.jamPerMingguMaks} jam/mgg
                </span>
              </div>
              <p className="text-xs text-[#586271]">
                Fase puncak: {org.fasePuncak} (perkiraan)
              </p>
              <button
                type="button"
                onClick={() => handleTryOrg(org)}
                className="h-10 rounded-full bg-white border border-[#7C8696] text-[#14181D] text-xs font-semibold px-4 self-start"
              >
                Simulasikan di jadwalku
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
