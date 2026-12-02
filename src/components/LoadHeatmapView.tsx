"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Building2,
  CalendarRange,
  CheckCircle2,
  CheckSquare,
  ChevronRight,
  ClipboardCheck,
  History,
  Square,
} from "lucide-react";
import type {
  CapacityProfile,
  EventItem,
  OrgTemplate,
  SimulationHistoryItem,
  WeeklyScore,
} from "@/lib/engine/types";
import {
  HARI_SINGKAT,
  formatJam,
  formatTanggalPendek,
  labelPita,
} from "@/lib/engine/rules";
import {
  buildSemesterMap,
  evaluateWeeklyReview,
} from "@/lib/engine/ics-and-scheduler";
import { AITag, LoadBadge } from "@/components/ui/Badges";

type LoadSubTab = "minggu" | "semester" | "review";

interface LoadHeatmapViewProps {
  weekDates: string[];
  events: EventItem[];
  weeklyScore: WeeklyScore;
  profile: CapacityProfile;
  orgTemplates: OrgTemplate[];
  simulationHistory: SimulationHistoryItem[];
  isOffline: boolean;
  onJumpToDay: (dateStr: string) => void;
  onCheckOrgTemplate: (drafts: EventItem[], org: OrgTemplate) => void;
  onAddEstimatedOrg: (org: OrgTemplate) => void;
  onReopenCheck: (drafts: EventItem[]) => void;
  onToggleEventRealized: (eventId: string) => void;
  onApplyReviewCalibration: (nextK: number) => void;
}

export function LoadHeatmapView({
  weekDates,
  events,
  weeklyScore,
  profile,
  orgTemplates,
  simulationHistory,
  isOffline,
  onJumpToDay,
  onCheckOrgTemplate,
  onAddEstimatedOrg,
  onReopenCheck,
  onToggleEventRealized,
  onApplyReviewCalibration,
}: LoadHeatmapViewProps) {
  const [subTab, setSubTab] = useState<LoadSubTab>("minggu");
  const [selectedDay, setSelectedDay] = useState<string>(() => {
    const heaviest = [...weeklyScore.harian].sort((a, b) => b.skor - a.skor)[0];
    return heaviest?.tanggal ?? weekDates[0];
  });

  const [showOrgAI, setShowOrgAI] = useState(false);
  const [orgText, setOrgText] = useState("");
  const [estimatingOrg, setEstimatingOrg] = useState(false);
  const [orgError, setOrgError] = useState<string | null>(null);

  const semesterWeeks = useMemo(
    () => buildSemesterMap(weeklyScore, false),
    [weeklyScore]
  );
  const [selectedSemesterWeek, setSelectedSemesterWeek] = useState(11);

  const [reviewDismissed, setReviewDismissed] = useState(false);
  const reviewData = useMemo(
    () => evaluateWeeklyReview(events, profile),
    [events, profile]
  );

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
      sumber: "organisasi",
      fleksibel: true,
    }));
    onCheckOrgTemplate(drafts, org);
  };

  const handleEstimateOrgAI = async () => {
    if (isOffline) {
      setOrgError("Estimasi dari teks memerlukan koneksi internet");
      return;
    }
    if (orgText.trim().length < 8) {
      setOrgError("Tempel deskripsi organisasi atau poster terlebih dahulu");
      return;
    }
    setEstimatingOrg(true);
    setOrgError(null);
    try {
      const res = await fetch("/api/estimate-org", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teks: orgText }),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "Gagal memperkirakan beban organisasi");
      onAddEstimatedOrg(data.organisasi as OrgTemplate);
      setOrgText("");
      setShowOrgAI(false);
    } catch (err) {
      setOrgError(
        err instanceof Error ? err.message : "Gagal memperkirakan komitmen"
      );
    } finally {
      setEstimatingOrg(false);
    }
  };

  const activeSemWeek =
    semesterWeeks.find((w) => w.mingguKe === selectedSemesterWeek) ??
    semesterWeeks[10];

  return (
    <div className="flex flex-col gap-6 px-4 sm:px-6 lg:px-8 pb-28 lg:pb-12">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-[24px] lg:text-[28px] font-medium leading-[1.2] tracking-[-0.02em] text-[#18181B]">
            Analisis beban
          </h1>
          <p className="mt-1 text-sm text-[#52525B]">
            Estimasi kapasitas harian ({profile.kapasitasJamPerHari} jam/hari),
            peta semester, dan review realisasi
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Bagian analisis beban"
          className="grid grid-cols-3 rounded-[10px] bg-[#F0EEEA] p-1 h-10 sm:w-[300px] shrink-0"
        >
          {(
            [
              { id: "minggu", label: "Minggu ini" },
              { id: "semester", label: "Semester" },
              { id: "review", label: "Review" },
            ] as Array<{ id: LoadSubTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={subTab === t.id}
              onClick={() => setSubTab(t.id)}
              className={`rounded-[6px] text-xs font-medium transition-colors ${
                subTab === t.id
                  ? "bg-white text-[#18181B] shadow-subtle"
                  : "text-[#52525B] hover:text-[#18181B]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {/* ==================== SUB-TAB 1: MINGGU INI ==================== */}
      {subTab === "minggu" && (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] gap-6 items-start">
          <div className="flex flex-col gap-4">
            <section className="bg-white rounded-[12px] hairline shadow-subtle p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-[#71717A]">Skor beban mingguan</p>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-[36px] font-medium leading-none text-[#18181B] font-mono-num">
                      {weeklyScore.skor}
                    </span>
                    <span className="text-sm text-[#71717A] font-mono-num">
                      / 100
                    </span>
                  </div>
                </div>
                <LoadBadge skor={weeklyScore.skor} pita={weeklyScore.pita} />
              </div>

              <div className="mt-4 pt-3 border-t border-[rgba(24,24,27,0.08)] flex items-center gap-2 text-xs text-[#52525B]">
                {weeklyScore.isRawan ? (
                  <>
                    <AlertCircle
                      className="w-4 h-4 text-[#DC2626] shrink-0"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <span>
                      Minggu berstatus rawan ({weeklyScore.jumlahOverload} hari
                      Overload, {weeklyScore.hariBerturutPadat} hari padat
                      beruntun)
                    </span>
                  </>
                ) : (
                  <>
                    <CheckCircle2
                      className="w-4 h-4 text-[#16A34A] shrink-0"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <span>
                      Rata-rata harian{" "}
                      <span className="font-mono-num">
                        {weeklyScore.rataRata}
                      </span>{" "}
                      · puncak{" "}
                      <span className="font-mono-num">
                        {weeklyScore.maksimum}
                      </span>{" "}
                      · minggu belum rawan
                    </span>
                  </>
                )}
              </div>
            </section>

            {/* 7-Day Heatmap */}
            <section className="bg-white rounded-[12px] hairline shadow-subtle p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[15px] font-medium text-[#18181B]">
                  Peta beban 7 hari
                </h2>
                <span className="text-xs text-[#71717A]">
                  Pilih hari untuk melihat rincian
                </span>
              </div>

              <div className="grid grid-cols-7 gap-2">
                {weeklyScore.harian.map((h, idx) => {
                  const isSelected = h.tanggal === activeDay?.tanggal;
                  const cellClass =
                    h.pita === "ringan"
                      ? "bg-[#E7F4EC] text-[#14532D]"
                      : h.pita === "padat"
                      ? "bg-[#FEF3DC] text-[#713F12]"
                      : "overload-hatch text-[#7F1D1D]";

                  return (
                    <button
                      key={h.tanggal}
                      type="button"
                      onClick={() => setSelectedDay(h.tanggal)}
                      className={`min-h-[84px] rounded-[10px] py-2.5 px-1 flex flex-col items-center justify-between transition-colors ${cellClass} ${
                        isSelected
                          ? "ring-2 ring-[#2457D6] ring-offset-2"
                          : "border border-black/5"
                      }`}
                    >
                      <span className="text-xs">{HARI_SINGKAT[idx]}</span>
                      <span className="text-lg font-medium font-mono-num">
                        {h.skor}
                      </span>
                      <span className="text-[10px] font-medium leading-none">
                        {labelPita(h.pita)}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-xs text-[#71717A]">
                Ambang: di bawah 50 Ringan · 50–74 Padat · 75 ke atas Overload
                (pola arsir)
              </p>
            </section>

            {/* R, J, M, Q Breakdown */}
            {activeDay && (
              <section className="bg-white rounded-[12px] hairline shadow-subtle p-5 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[15px] font-medium text-[#18181B]">
                      Rincian {formatTanggalPendek(activeDay.tanggal)}
                    </h2>
                    <p className="text-xs text-[#71717A] mt-0.5 font-mono-num">
                      Terikat {activeDay.jamTerikat} jam · tugas{" "}
                      {activeDay.jamTugas} jam · transit {activeDay.jamTransit}{" "}
                      jam
                    </p>
                  </div>
                  <LoadBadge skor={activeDay.skor} pita={activeDay.pita} />
                </div>

                <div className="flex flex-col gap-3.5">
                  {[
                    {
                      kode: "R",
                      nama: "Rasio jam aktif terhadap kapasitas harian",
                      poin: activeDay.rincian.poinR,
                      maks: 70,
                      ket: `${activeDay.rincian.R}x dari kapasitas ${profile.kapasitasJamPerHari} jam`,
                    },
                    {
                      kode: "J",
                      nama: "Kerapatan jeda antar-kegiatan",
                      poin: activeDay.rincian.poinJ,
                      maks: 10,
                      ket:
                        activeDay.rincian.J > 0
                          ? `Terdapat jeda di bawah ${profile.jedaMinMenit} menit`
                          : "Semua jeda memenuhi batas minimum",
                    },
                    {
                      kode: "M",
                      nama: "Pemotongan waktu istirahat malam",
                      poin: activeDay.rincian.poinM,
                      maks: 10,
                      ket:
                        activeDay.rincian.M > 0
                          ? `Jarak ke acara besok di bawah ${profile.tidurMinJam + 1} jam`
                          : "Waktu tidur terjaga",
                    },
                    {
                      kode: "Q",
                      nama: "Tekanan deadline tugas dalam 48 jam",
                      poin: activeDay.rincian.poinQ,
                      maks: 10,
                      ket:
                        activeDay.rincian.Q > 0
                          ? "Ada tugas dekat yang belum memiliki slot kerja"
                          : "Tidak ada deadline mendesak tanpa slot",
                    },
                  ].map((item) => {
                    const pct = Math.min(
                      100,
                      Math.round((item.poin / item.maks) * 100)
                    );
                    return (
                      <div key={item.kode} className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#18181B] font-medium">
                            <span className="inline-flex items-center justify-center w-5 h-5 rounded-[4px] bg-[#F0EEEA] text-[#52525B] font-mono-num mr-2">
                              {item.kode}
                            </span>
                            {item.nama}
                          </span>
                          <span className="font-mono-num text-[#18181B] font-medium shrink-0 ml-2">
                            {item.poin}/{item.maks}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-[4px] bg-[#F0EEEA] overflow-hidden">
                          <div
                            className="h-full rounded-[4px] bg-[#2457D6]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs text-[#71717A]">
                          {item.ket}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => onJumpToDay(activeDay.tanggal)}
                  className="h-10 w-full rounded-[8px] bg-[#F7F6F3] hover:bg-[#F0EEEA] hairline text-[#18181B] text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  Buka jadwal {formatTanggalPendek(activeDay.tanggal)}
                  <ChevronRight
                    className="w-4 h-4 text-[#71717A]"
                    strokeWidth={1.5}
                  />
                </button>
              </section>
            )}
          </div>

          {/* Right Column */}
          <div className="flex flex-col gap-4">
            {attentionDays.length > 0 && (
              <section className="bg-white rounded-[12px] hairline shadow-subtle p-5">
                <h2 className="text-[15px] font-medium text-[#18181B] mb-3">
                  Hari perlu perhatian
                </h2>
                <div className="flex flex-col gap-2">
                  {attentionDays.map((d) => (
                    <button
                      key={d.tanggal}
                      type="button"
                      onClick={() => onJumpToDay(d.tanggal)}
                      className="w-full h-11 rounded-[8px] bg-[#F7F6F3] hover:bg-[#F0EEEA] px-3 flex items-center justify-between text-left transition-colors"
                    >
                      <span className="text-sm font-medium text-[#18181B]">
                        {formatTanggalPendek(d.tanggal)}
                      </span>
                      <LoadBadge skor={d.skor} pita={d.pita} />
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Organization Commitment Profiles */}
            <section className="bg-white rounded-[12px] hairline shadow-subtle p-5">
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2">
                  <Building2
                    className="w-4 h-4 text-[#71717A]"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <h2 className="text-[15px] font-medium text-[#18181B]">
                    Profil komitmen organisasi
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowOrgAI((v) => !v)}
                  className="h-7 px-2.5 rounded-[6px] bg-[#F5F2FC] border border-[#5B38C4]/20 text-[#462B99] text-xs font-medium"
                >
                  {showOrgAI ? "Tutup" : "Dari teks"}
                </button>
              </div>
              <p className="text-xs text-[#71717A] mb-4">
                Rentang jam bersifat perkiraan untuk menimbang UKM atau
                kepanitiaan baru
              </p>

              {showOrgAI && (
                <div className="mb-4 rounded-[10px] bg-[#F5F2FC] border border-[#5B38C4]/20 p-3.5 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <AITag text="Estimasi teks organisasi" />
                    <span className="text-xs text-[#462B99]">
                      Hasil berlabel perkiraan
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={orgText}
                    onChange={(e) => setOrgText(e.target.value)}
                    disabled={isOffline}
                    placeholder="Tempel teks poster oprec, chat tawaran panitia, atau deskripsi proker"
                    className="w-full rounded-[8px] border border-[#C7C4BC] bg-white p-2.5 text-base sm:text-sm text-[#18181B] placeholder:text-[#71717A]"
                  />
                  {orgError && (
                    <p className="text-xs font-medium text-[#7F1D1D]">
                      {orgError}
                    </p>
                  )}
                  <button
                    type="button"
                    disabled={estimatingOrg || isOffline}
                    onClick={handleEstimateOrgAI}
                    className="h-9 rounded-[8px] bg-[#18181B] text-white text-xs font-medium disabled:opacity-50"
                  >
                    {estimatingOrg
                      ? "Menyusun perkiraan komitmen..."
                      : "Perkirakan pola komitmen"}
                  </button>
                </div>
              )}

              <div className="flex flex-col gap-2.5">
                {orgTemplates.map((org) => (
                  <div
                    key={org.id}
                    className="rounded-[10px] hairline bg-[#F7F6F3] p-3.5 flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-medium text-[#18181B]">
                            {org.nama}
                          </h3>
                          {org.sumber === "teks_ai" && (
                            <AITag
                              text={`Perkiraan ${Math.round(
                                (org.tingkatKeyakinan ?? 0.8) * 100
                              )}%`}
                            />
                          )}
                        </div>
                        <p className="text-xs text-[#71717A] mt-0.5">
                          {org.peranContoh} · {org.masaKepengurusan}
                        </p>
                      </div>
                      <span className="text-xs font-mono-num text-[#18181B] font-medium shrink-0">
                        {org.jamPerMingguMin}–{org.jamPerMingguMaks} jam/mgg
                      </span>
                    </div>
                    <p className="text-xs text-[#52525B]">
                      Fase puncak: {org.fasePuncak}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleTryOrg(org)}
                      className="h-8 rounded-[8px] bg-white border border-[#C7C4BC] text-[#18181B] text-xs font-medium px-3 self-start hover:bg-[#F0EEEA] transition-colors"
                    >
                      Cek dampaknya di jadwalku
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {simulationHistory.length > 0 && (
              <section className="bg-white rounded-[12px] hairline shadow-subtle p-5">
                <div className="flex items-center gap-2 mb-3">
                  <History
                    className="w-4 h-4 text-[#71717A]"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <h2 className="text-[15px] font-medium text-[#18181B]">
                    Riwayat pengecekan
                  </h2>
                </div>
                <div className="flex flex-col gap-2">
                  {simulationHistory.slice(0, 4).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onReopenCheck(item.draftEvents)}
                      className="rounded-[8px] bg-[#F7F6F3] hover:bg-[#F0EEEA] px-3 py-2.5 text-left flex items-center justify-between gap-2 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#18181B] truncate">
                          {item.judulRingkas}
                        </p>
                        <p className="text-xs text-[#71717A] font-mono-num">
                          Skor {item.skorSebelum} &rarr; {item.skorSesudah} ·{" "}
                          {item.tindakan === "pakai_alternatif"
                            ? "Pakai alternatif"
                            : item.tindakan === "disimpan"
                            ? "Disimpan"
                            : "Dibatalkan"}
                        </p>
                      </div>
                      <span className="text-xs font-medium text-[#2457D6] shrink-0">
                        Buka lagi
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      )}

      {/* ==================== SUB-TAB 2: PETA SEMESTER ==================== */}
      {subTab === "semester" && (
        <div className="flex flex-col gap-4">
          <section className="bg-white rounded-[12px] hairline shadow-subtle p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <CalendarRange
                className="w-4 h-4 text-[#71717A]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <h2 className="text-[15px] font-medium text-[#18181B]">
                Peta beban 16 minggu
              </h2>
            </div>
            <p className="text-xs text-[#71717A]">
              Menggabungkan kalender akademik (UTS dan UAS) dengan fase puncak
              organisasi
            </p>

            <div className="grid grid-cols-4 lg:grid-cols-8 gap-2">
              {semesterWeeks.map((w) => {
                const isSelected = w.mingguKe === activeSemWeek.mingguKe;
                const cls =
                  w.pita === "ringan"
                    ? "bg-[#E7F4EC] text-[#14532D]"
                    : w.pita === "padat"
                    ? "bg-[#FEF3DC] text-[#713F12]"
                    : "overload-hatch text-[#7F1D1D]";

                return (
                  <button
                    key={w.mingguKe}
                    type="button"
                    onClick={() => setSelectedSemesterWeek(w.mingguKe)}
                    className={`rounded-[8px] p-2.5 text-left flex flex-col gap-0.5 transition-colors ${cls} ${
                      isSelected
                        ? "ring-2 ring-[#2457D6] ring-offset-1"
                        : "border border-black/5"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono-num">
                        M{w.mingguKe}
                      </span>
                      {w.mingguKe === 11 && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-[#2457D6]"
                          aria-label="Minggu berjalan"
                        />
                      )}
                    </div>
                    <span className="text-base font-medium font-mono-num leading-tight">
                      {w.skor}
                    </span>
                    <span className="text-[10px] truncate">
                      {w.agendaAkademik
                        ? w.mingguKe === 8
                          ? "UTS"
                          : w.mingguKe === 16
                          ? "UAS"
                          : w.mingguKe === 11
                          ? "Kini"
                          : labelPita(w.pita)
                        : labelPita(w.pita)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="bg-white rounded-[12px] hairline shadow-subtle p-5 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-medium text-[#18181B]">
                Minggu ke-{activeSemWeek.mingguKe} (
                {activeSemWeek.rentangTanggal})
              </h3>
              <LoadBadge skor={activeSemWeek.skor} pita={activeSemWeek.pita} />
            </div>

            {activeSemWeek.agendaAkademik && (
              <p className="text-xs font-medium text-[#2457D6]">
                Akademik: {activeSemWeek.agendaAkademik}
              </p>
            )}
            {activeSemWeek.faseOrganisasi && (
              <p className="text-xs font-medium text-[#C2570C]">
                Organisasi: {activeSemWeek.faseOrganisasi}
              </p>
            )}
            <p className="text-sm text-[#52525B] leading-[1.5]">
              {activeSemWeek.catatan}
            </p>
          </section>
        </div>
      )}

      {/* ==================== SUB-TAB 3: REVIEW MINGGUAN ==================== */}
      {subTab === "review" && (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-6 items-start">
          <div className="flex flex-col gap-4">
            <section className="bg-white rounded-[12px] hairline shadow-subtle p-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-[#71717A]">Realisasi pekan ini</p>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="text-[36px] font-medium text-[#18181B] font-mono-num leading-none">
                    {reviewData.persentaseRealisasi}%
                  </span>
                  <span className="text-xs text-[#71717A] font-mono-num">
                    {reviewData.totalTerlaksana} / {reviewData.totalRencana}{" "}
                    acara
                  </span>
                </div>
                <p className="mt-2 text-xs text-[#52525B] font-mono-num">
                  Terlaksana {reviewData.jamTerlaksana} jam dari{" "}
                  {reviewData.jamRencana} jam rencana
                </p>
              </div>
              <ClipboardCheck
                className="w-6 h-6 text-[#71717A] shrink-0"
                strokeWidth={1.5}
                aria-hidden="true"
              />
            </section>

            <section className="rounded-[12px] bg-[#F5F2FC] border border-[#5B38C4]/20 text-[#462B99] p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <AITag text="Ringkasan AI" />
                {isOffline && (
                  <span className="text-xs text-[#462B99]/80">
                    Teks cadangan lokal
                  </span>
                )}
              </div>
              <p className="text-sm leading-[1.5] text-[#2E1A6B]">
                {reviewData.ringkasanAI}
              </p>

              {reviewData.usulanKapasitas !== null && !reviewDismissed && (
                <div className="rounded-[8px] bg-white border border-[rgba(24,24,27,0.08)] p-3.5 text-[#18181B] flex flex-col gap-2">
                  <p className="text-xs font-medium">
                    Usulan kalibrasi kapasitas: ubah batas harian menjadi{" "}
                    <span className="font-mono-num">
                      {reviewData.usulanKapasitas} jam/hari
                    </span>
                  </p>
                  <p className="text-xs text-[#52525B]">
                    {reviewData.alasanKalibrasi}
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onApplyReviewCalibration(reviewData.usulanKapasitas!);
                        setReviewDismissed(true);
                      }}
                      className="h-9 rounded-[8px] bg-[#18181B] text-white text-xs font-medium"
                    >
                      Terima kalibrasi
                    </button>
                    <button
                      type="button"
                      onClick={() => setReviewDismissed(true)}
                      className="h-9 rounded-[8px] bg-white border border-[#C7C4BC] text-[#18181B] text-xs font-medium"
                    >
                      Tolak
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>

          <section className="bg-white rounded-[12px] hairline shadow-subtle p-5 flex flex-col gap-3">
            <div>
              <h2 className="text-[15px] font-medium text-[#18181B]">
                Daftar kegiatan pekan ini
              </h2>
              <p className="mt-1 text-xs text-[#71717A]">
                Hapus centang pada kegiatan yang batal untuk melihat usulan
                kalibrasi kapasitas
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              {events
                .filter((e) => e.status === "aktif")
                .map((ev) => {
                  const done = ev.terlaksana !== false;
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => {
                        setReviewDismissed(false);
                        onToggleEventRealized(ev.id);
                      }}
                      className={`rounded-[8px] border px-3 py-2.5 text-left flex items-center gap-3 transition-colors ${
                        done
                          ? "bg-[#F7F6F3] border-[rgba(24,24,27,0.08)]"
                          : "bg-[#FDE8E8]/50 border-[#DC2626]/25"
                      }`}
                    >
                      {done ? (
                        <CheckSquare
                          className="w-4 h-4 text-[#16A34A] shrink-0"
                          strokeWidth={1.75}
                        />
                      ) : (
                        <Square
                          className="w-4 h-4 text-[#DC2626] shrink-0"
                          strokeWidth={1.75}
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <p
                          className={`text-sm font-medium truncate ${
                            done
                              ? "text-[#18181B]"
                              : "line-through text-[#7F1D1D]"
                          }`}
                        >
                          {ev.judul}
                        </p>
                        <p className="text-xs text-[#71717A] font-mono-num">
                          {formatTanggalPendek(ev.tanggal)} ·{" "}
                          {formatJam(ev.mulaiMenit)}–
                          {formatJam(ev.selesaiMenit)}
                        </p>
                      </div>
                      <span className="text-xs text-[#71717A] shrink-0">
                        {done ? "Jadi" : "Batal"}
                      </span>
                    </button>
                  );
                })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
