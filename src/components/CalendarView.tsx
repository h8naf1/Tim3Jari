"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  ChevronLeft,
  ChevronRight,
  FileUp,
  MapPin,
  MessageSquare,
  Plus,
} from "lucide-react";
import type {
  CapacityProfile,
  ConflictItem,
  EventItem,
  TaskItem,
  WeeklyScore,
} from "@/lib/engine/types";
import {
  HARI_SINGKAT,
  diffDays,
  formatJam,
  formatTanggalPendek,
  labelPita,
} from "@/lib/engine/rules";
import {
  CATEGORY_STYLES,
  EmptyCalendarIllustration,
  LoadBadge,
} from "@/components/ui/Badges";

type ViewMode = "hari" | "minggu" | "bulan";
type FilterTab = "semua" | "bentrok" | "padat" | "draf";

interface CalendarViewProps {
  userName: string;
  weekDates: string[];
  todayDate: string;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  events: EventItem[];
  tasks: TaskItem[];
  profile: CapacityProfile;
  weeklyScore: WeeklyScore;
  conflicts: ConflictItem[];
  onSelectEvent: (ev: EventItem) => void;
  onOpenAdd: (
    prefillSentence?: string,
    initialTab?: "ai" | "whatsapp" | "manual"
  ) => void;
  onOpenImport: () => void;
  onScheduleTaskSlot: (task: TaskItem) => void;
  onTaskReminderAction: (
    taskId: string,
    action: "ditunda" | "diabaikan"
  ) => void;
  onNavigateTab: (tab: "kalender" | "beban" | "tugas" | "profil") => void;
}

function formatDurasiMenit(menit: number): string {
  if (menit <= 0) return "0 mnt";
  const jam = Math.floor(menit / 60);
  const sisa = menit % 60;
  if (jam === 0) return `${sisa} mnt`;
  if (sisa === 0) return `${jam} jam`;
  return `${jam} jam ${sisa} mnt`;
}

export function CalendarView({
  userName,
  weekDates,
  todayDate,
  selectedDate,
  onSelectDate,
  events,
  tasks,
  profile,
  weeklyScore,
  conflicts,
  onSelectEvent,
  onOpenAdd,
  onOpenImport,
  onScheduleTaskSlot,
  onTaskReminderAction,
  onNavigateTab,
}: CalendarViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("hari");
  const [filterTab, setFilterTab] = useState<FilterTab>("semua");
  const [quickSentence, setQuickSentence] = useState("");

  const totalKapasitasMinggu = profile.kapasitasJamPerHari * 7;

  const totalJamKosong = useMemo(() => {
    const sum = weeklyScore.harian.reduce((acc, h) => acc + h.jamKosong, 0);
    return Math.round(sum);
  }, [weeklyScore]);

  const timeConflicts = useMemo(
    () => conflicts.filter((c) => c.level === "keras" || c.level === "lunak"),
    [conflicts]
  );

  const proactiveTask = useMemo(
    () =>
      tasks.find(
        (t) =>
          !t.selesai &&
          !t.punyaSlotKerja &&
          t.pengingatStatus !== "ditunda" &&
          t.pengingatStatus !== "diabaikan" &&
          diffDays(todayDate, t.deadlineTanggal) <= 2 &&
          diffDays(todayDate, t.deadlineTanggal) >= 0
      ),
    [tasks, todayDate]
  );

  const hariPadatCount = weeklyScore.jumlahPadat + weeklyScore.jumlahOverload;

  const draftEvents = useMemo(
    () => events.filter((e) => e.status === "draf"),
    [events]
  );

  const conflictedEventIds = useMemo(() => {
    const set = new Set<string>();
    for (const c of timeConflicts) {
      for (const id of c.eventIds) set.add(id);
    }
    return set;
  }, [timeConflicts]);

  const heavyDates = useMemo(() => {
    return new Set(
      weeklyScore.harian
        .filter((h) => h.pita === "padat" || h.pita === "overload")
        .map((h) => h.tanggal)
    );
  }, [weeklyScore]);

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      if (filterTab === "bentrok") return conflictedEventIds.has(ev.id);
      if (filterTab === "padat") return heavyDates.has(ev.tanggal);
      if (filterTab === "draf") return ev.status === "draf";
      return true;
    });
  }, [events, filterTab, conflictedEventIds, heavyDates]);

  const dayEvents = useMemo(() => {
    return filteredEvents
      .filter((e) => e.tanggal === selectedDate)
      .sort((a, b) => a.mulaiMenit - b.mulaiMenit);
  }, [filteredEvents, selectedDate]);

  const selectedDayScore = useMemo(
    () =>
      weeklyScore.harian.find((h) => h.tanggal === selectedDate) ??
      weeklyScore.harian[0],
    [weeklyScore, selectedDate]
  );

  const shiftSelectedDay = (delta: number) => {
    const idx = weekDates.indexOf(selectedDate);
    if (idx === -1) return;
    const nextIdx = Math.max(0, Math.min(weekDates.length - 1, idx + delta));
    onSelectDate(weekDates[nextIdx]);
  };

  const getEventConflict = (evId: string): ConflictItem | undefined => {
    const keras = timeConflicts.find(
      (c) => c.level === "keras" && c.eventIds.includes(evId)
    );
    if (keras) return keras;
    return timeConflicts.find(
      (c) => c.level === "lunak" && c.eventIds.includes(evId)
    );
  };

  const nowMinutes = 930; // 15.30 WIB

  return (
    <div className="flex flex-col gap-6 pb-28 lg:pb-12">
      {/* Contextual Header */}
      <header className="px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h1 className="text-[24px] lg:text-[28px] font-medium leading-[1.2] tracking-[-0.02em] text-[#18181B]">
            30 Nov – 6 Des 2026
          </h1>
          <p className="mt-1 text-sm text-[#52525B]">
            Jadwal {userName} ·{" "}
            <span className="font-mono-num">{events.length}</span> kegiatan
            pekan ini
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs text-[#71717A] font-mono-num">
          <span>Kapasitas {profile.kapasitasJamPerHari} jam/hari</span>
          <span>·</span>
          <span>Jeda min {profile.jedaMinMenit} mnt</span>
          <span>·</span>
          <span>WIB</span>
        </div>
      </header>

      {/* Proactive Deadline Alert */}
      {proactiveTask && (
        <section className="px-4 sm:px-6 lg:px-8">
          <div className="rounded-[12px] bg-[#FEF3DC] border border-[#B45309]/20 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start sm:items-center gap-2.5 text-sm text-[#713F12]">
              <Bell
                className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-[#B45309]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <p>
                <span className="font-medium">{proactiveTask.judul}</span> jatuh
                tempo {formatTanggalPendek(proactiveTask.deadlineTanggal)} dan
                belum memiliki slot kerja
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onScheduleTaskSlot(proactiveTask)}
                className="h-8 px-3 rounded-[8px] bg-[#18181B] text-white text-xs font-medium hover:bg-[#27272A] transition-colors"
              >
                Jadwalkan slot
              </button>
              <button
                type="button"
                onClick={() =>
                  onTaskReminderAction(proactiveTask.id, "ditunda")
                }
                className="h-8 px-3 rounded-[8px] bg-white border border-[#B45309]/25 text-[#713F12] text-xs font-medium hover:bg-[#FFF9ED] transition-colors"
              >
                Tunda
              </button>
              <button
                type="button"
                onClick={() =>
                  onTaskReminderAction(proactiveTask.id, "diabaikan")
                }
                className="h-8 px-2 text-xs text-[#713F12] hover:underline"
              >
                Abaikan
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 4-Stat Metric Row */}
      <section
        aria-label="Ringkasan beban pekan ini"
        className="px-4 sm:px-6 lg:px-8 grid grid-cols-2 lg:grid-cols-4 gap-3"
      >
        <button
          type="button"
          onClick={() => onNavigateTab("beban")}
          className="rounded-[12px] bg-white hairline shadow-subtle p-4 text-left hover:bg-[#FCFBF9] transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#71717A]">Skor minggu</span>
            <LoadBadge skor={weeklyScore.skor} pita={weeklyScore.pita} compact />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-[28px] font-medium leading-none text-[#18181B] font-mono-num">
              {weeklyScore.skor}
            </span>
            <span className="text-xs text-[#71717A] font-mono-num">/ 100</span>
          </div>
          <p className="mt-2 text-xs text-[#52525B]">
            {labelPita(weeklyScore.pita)} · puncak {weeklyScore.maksimum}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("beban")}
          className="rounded-[12px] bg-white hairline shadow-subtle p-4 text-left hover:bg-[#FCFBF9] transition-colors"
        >
          <span className="text-xs text-[#71717A]">Ruang kosong</span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-[28px] font-medium leading-none text-[#18181B] font-mono-num">
              {totalJamKosong}
            </span>
            <span className="text-xs text-[#71717A]">jam</span>
          </div>
          <p className="mt-2 text-xs text-[#52525B] font-mono-num">
            dari {totalKapasitasMinggu} jam kapasitas
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setFilterTab("padat");
            setViewMode("minggu");
          }}
          className="rounded-[12px] bg-white hairline shadow-subtle p-4 text-left hover:bg-[#FCFBF9] transition-colors"
        >
          <span className="text-xs text-[#71717A]">Hari padat</span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-[28px] font-medium leading-none text-[#18181B] font-mono-num">
              {hariPadatCount}
            </span>
            <span className="text-xs text-[#71717A]">dari 7 hari</span>
          </div>
          <p className="mt-2 text-xs text-[#52525B]">
            {weeklyScore.jumlahOverload > 0
              ? `${weeklyScore.jumlahOverload} hari melewati 75`
              : "Melewati ambang 50"}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setFilterTab("bentrok");
            setViewMode("minggu");
          }}
          className="rounded-[12px] bg-white hairline shadow-subtle p-4 text-left hover:bg-[#FCFBF9] transition-colors"
        >
          <span className="text-xs text-[#71717A]">Bentrok waktu</span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span
              className={`text-[28px] font-medium leading-none font-mono-num ${
                timeConflicts.length > 0 ? "text-[#7F1D1D]" : "text-[#18181B]"
              }`}
            >
              {timeConflicts.length}
            </span>
            <span className="text-xs text-[#71717A]">kasus</span>
          </div>
          <p className="mt-2 text-xs text-[#52525B]">
            {timeConflicts.length > 0 ? "Perlu penyesuaian jeda" : "Semua jeda aman"}
          </p>
        </button>
      </section>

      {/* Mobile/Tablet Quick Channels */}
      <section className="px-4 sm:px-6 flex gap-2 overflow-x-auto no-scrollbar lg:hidden">
        <button
          type="button"
          onClick={() => onOpenAdd(undefined, "ai")}
          className="shrink-0 h-10 rounded-[8px] bg-[#18181B] text-white px-3.5 inline-flex items-center gap-2 text-xs font-medium"
        >
          <Plus className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
          Tambah kegiatan
        </button>
        <button
          type="button"
          onClick={() => onOpenAdd(undefined, "whatsapp")}
          className="shrink-0 h-10 rounded-[8px] bg-white hairline px-3.5 inline-flex items-center gap-2 text-xs font-medium text-[#18181B]"
        >
          <MessageSquare
            className="w-4 h-4 text-[#71717A]"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          Tempel WhatsApp
        </button>
        <button
          type="button"
          onClick={onOpenImport}
          className="shrink-0 h-10 rounded-[8px] bg-white hairline px-3.5 inline-flex items-center gap-2 text-xs font-medium text-[#18181B]"
        >
          <FileUp
            className="w-4 h-4 text-[#71717A]"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          Impor KRS / .ics
        </button>
      </section>

      {/* Main Content Split */}
      <div className="px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_328px] gap-6 items-start">
        {/* LEFT COLUMN */}
        <div className="flex flex-col gap-4 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div
              role="tablist"
              aria-label="Pilihan tampilan kalender"
              className="grid grid-cols-3 rounded-[10px] bg-[#F0EEEA] p-1 h-10 sm:w-[256px] shrink-0"
            >
              {(["hari", "minggu", "bulan"] as ViewMode[]).map((mode) => {
                const active = viewMode === mode;
                const label =
                  mode === "hari"
                    ? "Hari"
                    : mode === "minggu"
                    ? "Minggu"
                    : "Bulan";
                return (
                  <button
                    key={mode}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setViewMode(mode)}
                    className={`rounded-[6px] text-sm font-medium transition-colors ${
                      active
                        ? "bg-white text-[#18181B] shadow-subtle"
                        : "text-[#52525B] hover:text-[#18181B]"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-4 overflow-x-auto no-scrollbar border-b border-[rgba(24,24,27,0.08)] sm:border-b-0">
              {(
                [
                  { id: "semua", label: "Semua", count: events.length },
                  { id: "bentrok", label: "Bentrok", count: timeConflicts.length },
                  { id: "padat", label: "Padat", count: hariPadatCount },
                  { id: "draf", label: "Draf", count: draftEvents.length },
                ] as Array<{ id: FilterTab; label: string; count: number }>
              ).map((tab) => {
                const active = filterTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterTab(tab.id)}
                    className={`pb-2 sm:pb-1 text-sm whitespace-nowrap border-b-2 inline-flex items-center gap-1.5 transition-colors ${
                      active
                        ? "border-[#2457D6] text-[#18181B] font-medium"
                        : "border-transparent text-[#71717A] hover:text-[#18181B]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="text-xs font-mono-num text-[#71717A]">
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 7-Day Selector Strip */}
          {viewMode !== "bulan" && (
            <div className="rounded-[12px] bg-white hairline shadow-subtle p-3">
              <div className="flex items-center justify-between mb-3 px-1">
                <h2 className="text-[15px] font-medium text-[#18181B]">
                  {viewMode === "hari"
                    ? formatTanggalPendek(selectedDate)
                    : "Agenda pekan 30 Nov – 6 Des"}
                </h2>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => shiftSelectedDay(-1)}
                    aria-label="Hari sebelumnya"
                    className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[#52525B] hover:bg-[#F0EEEA] transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => shiftSelectedDay(1)}
                    aria-label="Hari berikutnya"
                    className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[#52525B] hover:bg-[#F0EEEA] transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1">
                {weekDates.map((dateStr, idx) => {
                  const dayNum = Number(dateStr.split("-")[2]);
                  const isSelected = dateStr === selectedDate;
                  const isToday = dateStr === todayDate;
                  const dayLoad = weeklyScore.harian.find(
                    (h) => h.tanggal === dateStr
                  );

                  return (
                    <button
                      key={dateStr}
                      type="button"
                      onClick={() => {
                        onSelectDate(dateStr);
                        if (viewMode === "minggu") setViewMode("hari");
                      }}
                      className={`rounded-[8px] py-2 px-1 flex flex-col items-center gap-1.5 transition-colors ${
                        isSelected
                          ? "bg-[#EDF2FD] border border-[#2457D6]/30"
                          : "hover:bg-[#F7F6F3] border border-transparent"
                      }`}
                    >
                      <span className="text-xs text-[#71717A]">
                        {HARI_SINGKAT[idx]}
                      </span>
                      <span
                        className={`w-8 h-8 rounded-[8px] flex items-center justify-center text-sm font-medium font-mono-num ${
                          isSelected
                            ? "bg-[#2457D6] text-white"
                            : isToday
                            ? "border border-[#2457D6] text-[#2457D6]"
                            : "text-[#18181B]"
                        }`}
                      >
                        {dayNum}
                      </span>
                      {dayLoad && (
                        <span
                          className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded-[4px] ${
                            dayLoad.pita === "overload"
                              ? "overload-hatch text-[#7F1D1D] font-medium"
                              : dayLoad.pita === "padat"
                              ? "bg-[#FEF3DC] text-[#713F12]"
                              : "text-[#71717A]"
                          }`}
                        >
                          {dayLoad.skor}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* VIEW: HARI — Schedule Rail + Gap Ruler */}
          {viewMode === "hari" && (
            <div className="rounded-[12px] bg-white hairline shadow-subtle p-4 sm:p-5 flex flex-col gap-4">
              {selectedDayScore && (
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[rgba(24,24,27,0.08)]">
                  <div className="text-sm text-[#52525B] font-mono-num">
                    Terisi{" "}
                    <span className="text-[#18181B] font-medium">
                      {(
                        selectedDayScore.jamTerikat + selectedDayScore.jamTugas
                      )
                        .toFixed(1)
                        .replace(".0", "")}{" "}
                      jam
                    </span>{" "}
                    · sisa {selectedDayScore.jamKosong} jam dari{" "}
                    {profile.kapasitasJamPerHari} jam
                  </div>
                  <LoadBadge
                    skor={selectedDayScore.skor}
                    pita={selectedDayScore.pita}
                  />
                </div>
              )}

              {dayEvents.length === 0 ? (
                <div className="py-10 text-center flex flex-col items-center">
                  <EmptyCalendarIllustration />
                  <p className="mt-4 text-sm text-[#52525B] max-w-[320px]">
                    {filterTab === "semua"
                      ? "Belum ada kegiatan terjadwal hari ini"
                      : `Tidak ada kegiatan dengan filter ${filterTab} pada hari ini`}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenAdd(undefined, "ai")}
                    className="mt-4 h-10 px-4 rounded-[8px] bg-[#18181B] text-white text-sm font-medium hover:bg-[#27272A] transition-colors"
                  >
                    Tambah kegiatan
                  </button>
                </div>
              ) : (
                <div className="flex flex-col">
                  {dayEvents.map((ev, index) => {
                    const cat = CATEGORY_STYLES[ev.kategori];
                    const conflict = getEventConflict(ev.id);
                    const prevEv = index > 0 ? dayEvents[index - 1] : null;
                    const prevEnd = prevEv ? prevEv.selesaiMenit : 0;
                    const showNowBefore =
                      selectedDate === todayDate &&
                      nowMinutes >= prevEnd &&
                      nowMinutes < ev.mulaiMenit;

                    let gapEl: React.ReactNode = null;
                    if (prevEv) {
                      const gapMenit = ev.mulaiMenit - prevEv.selesaiMenit;
                      const bedaLokasi =
                        prevEv.lokasi.trim() !== "" &&
                        ev.lokasi.trim() !== "" &&
                        prevEv.lokasi.trim().toLowerCase() !==
                          ev.lokasi.trim().toLowerCase();
                      const batasJeda =
                        profile.jedaMinMenit +
                        (bedaLokasi ? profile.transitMenit : 0);

                      const isOverlap = gapMenit < 0;
                      const isTight = !isOverlap && gapMenit < batasJeda;

                      gapEl = (
                        <div className="grid grid-cols-[56px_1fr] gap-3 py-2 items-center">
                          <div className="flex justify-end pr-2">
                            <div
                              className={`w-[1.5px] h-5 ${
                                isOverlap
                                  ? "bg-[#DC2626]"
                                  : isTight
                                  ? "bg-[#B45309]"
                                  : "border-l border-dashed border-[#C7C4BC]"
                              }`}
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-[6px] px-2 py-0.5 text-xs font-mono-num ${
                                isOverlap
                                  ? "bg-[#FDE8E8] text-[#7F1D1D] font-medium"
                                  : isTight
                                  ? "bg-[#FEF3DC] text-[#713F12] font-medium"
                                  : "text-[#71717A]"
                              }`}
                            >
                              {isOverlap ? (
                                <>
                                  <AlertCircle
                                    className="w-3.5 h-3.5"
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                  />
                                  <span>
                                    Irisan waktu {Math.abs(gapMenit)} mnt
                                  </span>
                                </>
                              ) : isTight ? (
                                <>
                                  <AlertTriangle
                                    className="w-3.5 h-3.5"
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                  />
                                  <span>
                                    Jeda {formatDurasiMenit(gapMenit)} · batas{" "}
                                    {batasJeda} mnt
                                    {bedaLokasi ? " (termasuk transit)" : ""}
                                  </span>
                                </>
                              ) : (
                                <span>
                                  Jeda {formatDurasiMenit(gapMenit)} · cukup
                                </span>
                              )}
                            </span>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <React.Fragment key={ev.id}>
                        {gapEl}

                        {showNowBefore && (
                          <div className="grid grid-cols-[56px_1fr] gap-3 py-2 items-center">
                            <span className="text-right text-xs font-medium font-mono-num text-[#C2410C]">
                              {formatJam(nowMinutes)}
                            </span>
                            <div className="h-[1.5px] bg-[#C2410C]" />
                          </div>
                        )}

                        <div className="grid grid-cols-[56px_1fr] gap-3 items-stretch">
                          <div className="pt-2.5 text-right flex flex-col justify-between">
                            <span className="text-xs font-medium font-mono-num text-[#18181B]">
                              {formatJam(ev.mulaiMenit)}
                            </span>
                            <span className="text-[11px] font-mono-num text-[#71717A] pb-2">
                              {formatJam(ev.selesaiMenit)}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => onSelectEvent(ev)}
                            className={`w-full rounded-[10px] p-3 text-left transition-colors active:scale-[0.99] border-l-[3px] ${
                              ev.status === "draf"
                                ? "bg-[#F5F2FC]/60 border border-dashed border-[#5B38C4]/40"
                                : "bg-[#F7F6F3] hover:bg-[#F0EEEA] border border-[rgba(24,24,27,0.08)]"
                            }`}
                            style={{ borderLeftColor: cat.accent }}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-sm font-medium text-[#18181B] leading-[1.35]">
                                {ev.judul}
                              </h3>
                              <div className="flex items-center gap-2 shrink-0">
                                {ev.sumber === "google_calendar" && (
                                  <span className="text-[11px] font-mono-num text-[#52525B]">
                                    Google
                                  </span>
                                )}
                                {ev.status === "draf" && (
                                  <span className="rounded-[4px] bg-[#F5F2FC] text-[#462B99] px-1.5 py-0.5 text-[11px] font-medium">
                                    Draf
                                  </span>
                                )}
                                <span className="inline-flex items-center gap-1.5 text-xs text-[#52525B]">
                                  <span
                                    className="w-1.5 h-1.5 rounded-full"
                                    style={{ backgroundColor: cat.accent }}
                                    aria-hidden="true"
                                  />
                                  {cat.label}
                                </span>
                              </div>
                            </div>

                            {ev.lokasi && (
                              <p className="mt-1.5 text-xs text-[#71717A] inline-flex items-center gap-1.5">
                                <MapPin
                                  className="w-3.5 h-3.5 shrink-0"
                                  strokeWidth={1.5}
                                  aria-hidden="true"
                                />
                                <span>{ev.lokasi}</span>
                              </p>
                            )}

                            {conflict && (
                              <div
                                className={`mt-2.5 flex items-center justify-between gap-2 rounded-[6px] px-2.5 py-1.5 text-xs font-medium ${
                                  conflict.level === "keras"
                                    ? "bg-[#FDE8E8] text-[#7F1D1D]"
                                    : "bg-[#FEF3DC] text-[#713F12]"
                                }`}
                              >
                                <span className="flex items-center gap-1.5 min-w-0">
                                  {conflict.level === "keras" ? (
                                    <AlertCircle
                                      className="w-3.5 h-3.5 shrink-0"
                                      strokeWidth={1.75}
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <AlertTriangle
                                      className="w-3.5 h-3.5 shrink-0"
                                      strokeWidth={1.75}
                                      aria-hidden="true"
                                    />
                                  )}
                                  <span className="truncate">
                                    {conflict.level === "keras"
                                      ? "Bentrok keras"
                                      : conflict.subtipe === "potong_istirahat"
                                      ? "Memotong waktu istirahat"
                                      : `Jeda ${conflict.jedaMenit} mnt`}
                                  </span>
                                </span>
                                <span className="underline shrink-0">
                                  Rincian
                                </span>
                              </div>
                            )}
                          </button>
                        </div>
                      </React.Fragment>
                    );
                  })}

                  {selectedDate === todayDate &&
                    dayEvents.length > 0 &&
                    nowMinutes >=
                      dayEvents[dayEvents.length - 1].selesaiMenit && (
                      <div className="grid grid-cols-[56px_1fr] gap-3 pt-3 items-center">
                        <span className="text-right text-xs font-medium font-mono-num text-[#C2410C]">
                          {formatJam(nowMinutes)}
                        </span>
                        <div className="h-[1.5px] bg-[#C2410C]" />
                      </div>
                    )}
                </div>
              )}
            </div>
          )}

          {/* VIEW: MINGGU */}
          {viewMode === "minggu" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">
              {weekDates.map((dateStr) => {
                const items = filteredEvents
                  .filter((e) => e.tanggal === dateStr)
                  .sort((a, b) => a.mulaiMenit - b.mulaiMenit);
                const dayLoad = weeklyScore.harian.find(
                  (h) => h.tanggal === dateStr
                );

                if (filterTab !== "semua" && items.length === 0) return null;

                return (
                  <div
                    key={dateStr}
                    className="bg-white rounded-[12px] hairline shadow-subtle p-4"
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectDate(dateStr);
                          setViewMode("hari");
                        }}
                        className="text-sm font-medium text-[#18181B] hover:text-[#2457D6] transition-colors text-left"
                      >
                        {formatTanggalPendek(dateStr)}
                        {dateStr === todayDate && (
                          <span className="ml-2 text-xs text-[#2457D6]">
                            Hari ini
                          </span>
                        )}
                      </button>
                      {dayLoad && (
                        <LoadBadge skor={dayLoad.skor} pita={dayLoad.pita} />
                      )}
                    </div>

                    {items.length === 0 ? (
                      <p className="text-xs text-[#71717A]">
                        Tidak ada kegiatan terjadwal
                      </p>
                    ) : (
                      <div className="flex flex-col gap-1.5">
                        {items.map((ev) => {
                          const cat = CATEGORY_STYLES[ev.kategori];
                          const conflict = getEventConflict(ev.id);
                          return (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={() => onSelectEvent(ev)}
                              className="w-full flex items-center gap-3 rounded-[8px] bg-[#F7F6F3] hover:bg-[#F0EEEA] px-3 py-2 text-left border-l-[3px] transition-colors"
                              style={{ borderLeftColor: cat.accent }}
                            >
                              <span className="text-xs font-mono-num text-[#52525B] w-11 shrink-0">
                                {formatJam(ev.mulaiMenit)}
                              </span>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-[#18181B] truncate">
                                  {ev.judul}
                                </p>
                                <p className="text-xs text-[#71717A] truncate">
                                  {cat.label}
                                  {ev.lokasi ? ` · ${ev.lokasi}` : ""}
                                </p>
                              </div>
                              {conflict && (
                                <span
                                  aria-label="Ada bentrok"
                                  className="shrink-0"
                                >
                                  {conflict.level === "keras" ? (
                                    <AlertCircle
                                      className="w-4 h-4 text-[#DC2626]"
                                      strokeWidth={1.75}
                                    />
                                  ) : (
                                    <AlertTriangle
                                      className="w-4 h-4 text-[#B45309]"
                                      strokeWidth={1.75}
                                    />
                                  )}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* VIEW: BULAN */}
          {viewMode === "bulan" && (
            <div className="bg-white rounded-[12px] hairline shadow-subtle p-4 sm:p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[15px] font-medium text-[#18181B]">
                  Desember 2026
                </h2>
                <span className="text-xs text-[#71717A]">
                  Pekan dimulai Senin
                </span>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center mb-2">
                {HARI_SINGKAT.map((h) => (
                  <span key={h} className="text-xs text-[#71717A]">
                    {h}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {[
                  "2026-11-30",
                  ...Array.from({ length: 31 }, (_, i) => {
                    const day = String(i + 1).padStart(2, "0");
                    return `2026-12-${day}`;
                  }),
                  "2027-01-01",
                  "2027-01-02",
                  "2027-01-03",
                ].map((dateStr) => {
                  const dayNum = Number(dateStr.split("-")[2]);
                  const inDec = dateStr.startsWith("2026-12");
                  const isSelected = dateStr === selectedDate;
                  const isToday = dateStr === todayDate;
                  const inDemoWeek = weekDates.includes(dateStr);
                  const dayEvs = events.filter((e) => e.tanggal === dateStr);

                  return (
                    <button
                      key={dateStr}
                      type="button"
                      disabled={!inDemoWeek}
                      onClick={() => {
                        if (!inDemoWeek) return;
                        onSelectDate(dateStr);
                        setViewMode("hari");
                      }}
                      className={`min-h-[52px] lg:min-h-[64px] rounded-[8px] flex flex-col items-center justify-center gap-1.5 transition-colors ${
                        isSelected
                          ? "bg-[#2457D6] text-white"
                          : isToday
                          ? "bg-[#EDF2FD] text-[#163A91] border border-[#2457D6]/30"
                          : inDemoWeek
                          ? "bg-[#F7F6F3] hover:bg-[#F0EEEA] text-[#18181B]"
                          : "text-[#A1A1AA]"
                      }`}
                    >
                      <span
                        className={`text-xs font-medium font-mono-num ${
                          !inDec && !isSelected ? "opacity-60" : ""
                        }`}
                      >
                        {dayNum}
                      </span>
                      <div className="flex items-center gap-1 h-1.5">
                        {dayEvs.slice(0, 3).map((ev) => (
                          <span
                            key={ev.id}
                            className="w-1.5 h-1.5 rounded-full"
                            style={{
                              backgroundColor: isSelected
                                ? "#FFFFFF"
                                : CATEGORY_STYLES[ev.kategori].accent,
                            }}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT STICKY COLUMN (Desktop >= 1024px) */}
        <aside className="hidden lg:flex flex-col gap-4 sticky top-6">
          <div className="bg-white rounded-[12px] hairline shadow-subtle p-4 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-[#18181B]">
                Peta beban 7 hari
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab("beban")}
                className="text-xs font-medium text-[#2457D6] hover:underline"
              >
                Analisis lengkap
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1">
              {weeklyScore.harian.map((h, idx) => {
                const selected = h.tanggal === selectedDate;
                const cls =
                  h.pita === "ringan"
                    ? "bg-[#E7F4EC] text-[#14532D]"
                    : h.pita === "padat"
                    ? "bg-[#FEF3DC] text-[#713F12]"
                    : "overload-hatch text-[#7F1D1D]";

                return (
                  <button
                    key={h.tanggal}
                    type="button"
                    onClick={() => {
                      onSelectDate(h.tanggal);
                      setViewMode("hari");
                    }}
                    className={`rounded-[8px] py-2 px-0.5 flex flex-col items-center gap-1 transition-colors ${cls} ${
                      selected
                        ? "ring-2 ring-[#2457D6] ring-offset-1"
                        : "border border-black/5"
                    }`}
                  >
                    <span className="text-[10px]">{HARI_SINGKAT[idx]}</span>
                    <span className="text-xs font-medium font-mono-num">
                      {h.skor}
                    </span>
                  </button>
                );
              })}
            </div>

            {selectedDayScore && (
              <div className="pt-3 border-t border-[rgba(24,24,27,0.08)] flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#52525B]">
                    Rincian {formatTanggalPendek(selectedDayScore.tanggal)}
                  </span>
                  <span className="font-mono-num text-[#18181B] font-medium">
                    {selectedDayScore.skor} / 100
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  {[
                    {
                      k: "R",
                      label: "Jam aktif",
                      v: selectedDayScore.rincian.poinR,
                      m: 70,
                    },
                    {
                      k: "J",
                      label: "Jeda rapat",
                      v: selectedDayScore.rincian.poinJ,
                      m: 10,
                    },
                    {
                      k: "M",
                      label: "Istirahat",
                      v: selectedDayScore.rincian.poinM,
                      m: 10,
                    },
                    {
                      k: "Q",
                      label: "Deadline",
                      v: selectedDayScore.rincian.poinQ,
                      m: 10,
                    },
                  ].map((f) => {
                    const pct = Math.min(100, Math.round((f.v / f.m) * 100));
                    return (
                      <div
                        key={f.k}
                        className="grid grid-cols-[18px_64px_1fr_36px] items-center gap-2 text-xs"
                      >
                        <span className="font-mono-num text-[#71717A]">
                          {f.k}
                        </span>
                        <span className="text-[#52525B] truncate">
                          {f.label}
                        </span>
                        <div className="h-1.5 rounded-[4px] bg-[#F0EEEA] overflow-hidden">
                          <div
                            className="h-full rounded-[4px] bg-[#18181B]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-right font-mono-num text-[#52525B]">
                          {f.v}/{f.m}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Clean Quick Activity Input (empty by default, natural placeholder) */}
          <div className="bg-white rounded-[12px] hairline shadow-subtle p-4 flex flex-col gap-3">
            <div>
              <h2 className="text-sm font-medium text-[#18181B]">
                Tambah kegiatan cepat
              </h2>
              <p className="mt-1 text-xs text-[#71717A]">
                Ketik satu kalimat untuk mengecek bentrok sebelum disimpan
              </p>
            </div>
            <textarea
              rows={2}
              value={quickSentence}
              onChange={(e) => setQuickSentence(e.target.value)}
              placeholder="Misal: Rapat UKM Kamis jam 7 malam, 2 jam"
              className="w-full rounded-[8px] border border-[#C7C4BC] bg-[#F7F6F3] px-3 py-2 text-sm text-[#18181B] placeholder:text-[#71717A]"
            />
            <button
              type="button"
              onClick={() => {
                onOpenAdd(quickSentence.trim() || undefined, "ai");
                setQuickSentence("");
              }}
              className="h-10 w-full rounded-[8px] bg-[#2457D6] text-white text-sm font-medium hover:bg-[#1E4BC0] transition-colors"
            >
              Cek di jadwal
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
