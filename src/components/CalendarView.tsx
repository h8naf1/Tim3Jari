"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  ListChecks,
  MapPin,
  Sparkles,
} from "lucide-react";
import type {
  ConflictItem,
  EventItem,
  TaskItem,
  WeeklyScore,
} from "@/lib/engine/types";
import {
  HARI_SINGKAT,
  formatJam,
  formatTanggalPendek,
  getDayIndexMon0,
  labelPita,
} from "@/lib/engine/rules";
import {
  CATEGORY_STYLES,
  EmptyCalendarIllustration,
  LoadChip,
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
  weeklyScore: WeeklyScore;
  conflicts: ConflictItem[];
  onSelectEvent: (ev: EventItem) => void;
  onOpenAdd: (prefillSentence?: string) => void;
  onNavigateTab: (tab: "kalender" | "beban" | "tugas" | "profil") => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 18) return "Selamat sore";
  return "Selamat malam";
}

export function CalendarView({
  userName,
  weekDates,
  todayDate,
  selectedDate,
  onSelectDate,
  events,
  tasks,
  weeklyScore,
  conflicts,
  onSelectEvent,
  onOpenAdd,
  onNavigateTab,
}: CalendarViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("hari");
  const [filterTab, setFilterTab] = useState<FilterTab>("semua");

  const greeting = useMemo(() => getGreeting(), []);

  const totalJamKosong = useMemo(() => {
    const sum = weeklyScore.harian.reduce((acc, h) => acc + h.jamKosong, 0);
    return Math.round(sum);
  }, [weeklyScore]);

  const timeConflicts = useMemo(
    () => conflicts.filter((c) => c.level === "keras" || c.level === "lunak"),
    [conflicts]
  );

  const urgentDeadlines = useMemo(
    () => tasks.filter((t) => !t.selesai).length,
    [tasks]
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

  const summarySentence = useMemo(() => {
    if (weeklyScore.jumlahOverload > 0) {
      return `Ada ${weeklyScore.jumlahOverload} hari melewati ambang padat minggu ini.`;
    }
    if (timeConflicts.length > 0) {
      return `Ada ${timeConflicts.length} jeda atau bentrok yang perlu dicek.`;
    }
    if (hariPadatCount > 0) {
      return `${hariPadatCount} hari cukup padat, sisa minggu masih longgar.`;
    }
    return "Jadwal minggu ini terasa longgar dan punya banyak jeda.";
  }, [weeklyScore, timeConflicts, hariPadatCount]);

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

  const nowMinutes = 930; // 15.30 WIB for clear visual reference in demo

  return (
    <div className="flex flex-col gap-4 pb-28">
      {/* Greeting & one-sentence summary */}
      <section className="px-4 pt-1">
        <h1 className="font-heading text-[28px] font-extrabold leading-[1.2] tracking-[-0.015em] text-[#14181D]">
          {greeting}, {userName}
        </h1>
        <p className="mt-1 text-sm text-[#586271] leading-[1.45]">
          {summarySentence}
        </p>
      </section>

      {/* Horizontal scrollable Pastel Summary Cards */}
      <section
        aria-label="Ringkasan beban minggu ini"
        className="flex gap-3 overflow-x-auto no-scrollbar px-4 py-0.5"
      >
        <button
          type="button"
          onClick={() => onNavigateTab("beban")}
          className="summary-lavender shrink-0 w-[154px] rounded-[20px] p-4 text-left transition-transform active:scale-[0.98]"
        >
          <div className="w-10 h-10 rounded-full bg-[#6740D0] text-white flex items-center justify-center mb-3">
            <Activity className="w-5 h-5" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-heading text-[32px] font-extrabold leading-[1.1] text-[#14181D] tnum">
              {weeklyScore.skor}
            </span>
            <span className="text-sm text-[#3E4756]">dari 100</span>
          </div>
          <p className="mt-1 text-xs font-semibold text-[#3E4756]">
            Skor minggu · {labelPita(weeklyScore.pita)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("beban")}
          className="summary-mint shrink-0 w-[154px] rounded-[20px] p-4 text-left transition-transform active:scale-[0.98]"
        >
          <div className="w-10 h-10 rounded-full bg-[#1E7A4F] text-white flex items-center justify-center mb-3">
            <Clock className="w-5 h-5" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-heading text-[32px] font-extrabold leading-[1.1] text-[#14181D] tnum">
              {totalJamKosong}
            </span>
            <span className="text-sm text-[#3E4756]">jam</span>
          </div>
          <p className="mt-1 text-xs font-semibold text-[#3E4756]">
            Ruang kosong tersisa
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setFilterTab("padat");
            setViewMode("minggu");
          }}
          className="summary-amber shrink-0 w-[154px] rounded-[20px] p-4 text-left transition-transform active:scale-[0.98]"
        >
          <div className="w-10 h-10 rounded-full bg-[#8A5300] text-white flex items-center justify-center mb-3">
            <Flame className="w-5 h-5" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-heading text-[32px] font-extrabold leading-[1.1] text-[#14181D] tnum">
              {hariPadatCount}
            </span>
            <span className="text-sm text-[#3E4756]">hari</span>
          </div>
          <p className="mt-1 text-xs font-semibold text-[#3E4756]">
            Melewati ambang 50
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setFilterTab("bentrok");
            setViewMode("minggu");
          }}
          className="summary-peach shrink-0 w-[154px] rounded-[20px] p-4 text-left transition-transform active:scale-[0.98]"
        >
          <div className="w-10 h-10 rounded-full bg-[#C2410C] text-white flex items-center justify-center mb-3">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-heading text-[32px] font-extrabold leading-[1.1] text-[#14181D] tnum">
              {timeConflicts.length}
            </span>
            <span className="text-sm text-[#3E4756]">bentrok</span>
          </div>
          <p className="mt-1 text-xs font-semibold text-[#3E4756]">
            {timeConflicts.length > 0 ? "Perlu dibereskan" : "Semua aman"}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("tugas")}
          className="summary-sky shrink-0 w-[154px] rounded-[20px] p-4 text-left transition-transform active:scale-[0.98]"
        >
          <div className="w-10 h-10 rounded-full bg-[#2457D6] text-white flex items-center justify-center mb-3">
            <ListChecks className="w-5 h-5" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-heading text-[32px] font-extrabold leading-[1.1] text-[#14181D] tnum">
              {urgentDeadlines}
            </span>
            <span className="text-sm text-[#3E4756]">deadline</span>
          </div>
          <p className="mt-1 text-xs font-semibold text-[#3E4756]">
            Tugas dalam 7 hari
          </p>
        </button>
      </section>

      {/* Quick AI entry strip */}
      <section className="px-4">
        <button
          type="button"
          onClick={() => onOpenAdd()}
          className="w-full min-h-[48px] flex items-center justify-between gap-3 rounded-[20px] bg-white border border-[#E2E6EC] px-4 py-3 text-left transition-colors active:bg-[#EDF0F4]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#6740D0] text-white px-2.5 py-0.5 text-xs font-semibold shrink-0">
              <Sparkles className="w-3 h-3" />
              Baru
            </span>
            <span className="text-sm text-[#586271] truncate">
              Cek kegiatan baru lewat kalimat biasa...
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-[#586271] shrink-0" />
        </button>
      </section>

      {/* Segmented Control (Hari | Minggu | Bulan) + Filter Tabs */}
      <section className="px-4 flex flex-col gap-3">
        <div
          role="tablist"
          aria-label="Pilihan tampilan kalender"
          className="grid grid-cols-3 rounded-full bg-[#EDF0F4] p-1 h-10"
        >
          {(["hari", "minggu", "bulan"] as ViewMode[]).map((mode) => {
            const active = viewMode === mode;
            const label =
              mode === "hari" ? "Hari" : mode === "minggu" ? "Minggu" : "Bulan";
            return (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setViewMode(mode)}
                className={`rounded-full text-sm font-semibold transition-all duration-200 ${
                  active
                    ? "bg-white text-[#14181D] shadow-xs"
                    : "text-[#586271]"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-5 overflow-x-auto no-scrollbar border-b border-[#E2E6EC]">
          {(
            [
              { id: "semua", label: `Semua (${events.length})` },
              { id: "bentrok", label: `Bentrok (${timeConflicts.length})` },
              { id: "padat", label: `Padat (${hariPadatCount})` },
              { id: "draf", label: `Draf (${draftEvents.length})` },
            ] as Array<{ id: FilterTab; label: string }>
          ).map((tab) => {
            const active = filterTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`pb-2.5 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors tnum ${
                  active
                    ? "border-[#2457D6] text-[#14181D]"
                    : "border-transparent text-[#586271]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* 7-day circle strip (shown in Hari & Minggu views) */}
      {viewMode !== "bulan" && (
        <section className="px-4">
          <div className="flex items-center justify-between mb-2">
            <span className="font-heading text-[18px] font-bold text-[#14181D]">
              {viewMode === "hari"
                ? formatTanggalPendek(selectedDate)
                : "30 Nov – 6 Des 2026"}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => shiftSelectedDay(-1)}
                aria-label="Hari sebelumnya"
                className="w-11 h-11 rounded-full flex items-center justify-center text-[#14181D] hover:bg-[#EDF0F4] active:bg-[#E2E6EC]"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => shiftSelectedDay(1)}
                aria-label="Hari berikutnya"
                className="w-11 h-11 rounded-full flex items-center justify-center text-[#14181D] hover:bg-[#EDF0F4] active:bg-[#E2E6EC]"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 bg-white rounded-[20px] border border-[#E2E6EC] p-2.5">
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
                  className="flex flex-col items-center gap-1.5 py-1 rounded-xl focus-visible:outline-2"
                >
                  <span className="text-xs font-semibold text-[#586271]">
                    {HARI_SINGKAT[idx]}
                  </span>
                  <span
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold tnum transition-colors ${
                      isSelected
                        ? "bg-[#2457D6] text-white"
                        : isToday
                        ? "border-2 border-[#2457D6] text-[#2457D6] bg-[#DEE8FD]/40"
                        : "text-[#14181D]"
                    }`}
                  >
                    {dayNum}
                  </span>
                  {dayLoad && (
                    <LoadChip
                      skor={dayLoad.skor}
                      pita={dayLoad.pita}
                      compact
                    />
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* VIEW: HARI */}
      {viewMode === "hari" && (
        <section className="px-4 flex flex-col gap-3">
          {selectedDayScore && (
            <div className="flex items-center justify-between bg-white rounded-[16px] border border-[#E2E6EC] px-4 py-3">
              <div>
                <p className="text-xs font-semibold text-[#586271]">
                  Beban hari ini
                </p>
                <p className="text-sm text-[#14181D] mt-0.5 tnum">
                  Terisi{" "}
                  <strong>
                    {(
                      selectedDayScore.jamTerikat + selectedDayScore.jamTugas
                    ).toFixed(1).replace(".0", "")}{" "}
                    jam
                  </strong>{" "}
                  · Sisa {selectedDayScore.jamKosong} jam
                </p>
              </div>
              <LoadChip
                skor={selectedDayScore.skor}
                pita={selectedDayScore.pita}
              />
            </div>
          )}

          {dayEvents.length === 0 ? (
            <div className="bg-white rounded-[20px] border border-[#E2E6EC] p-6 text-center">
              <EmptyCalendarIllustration />
              <p className="mt-3 text-sm text-[#586271] leading-[1.45]">
                {filterTab === "semua"
                  ? "Belum ada kegiatan di hari ini. Tambah dari kalimat biasa, misalnya: rapat divisi Rabu jam 7 malam."
                  : `Tidak ada kegiatan dengan filter "${filterTab}" pada hari ini.`}
              </p>
              <button
                type="button"
                onClick={() =>
                  onOpenAdd("Rapat divisi Rabu jam 7 malam, 2 jam")
                }
                className="mt-4 inline-flex items-center justify-center h-11 px-5 rounded-full bg-[#CFE8FF] text-[#0B2E52] text-sm font-semibold"
              >
                Coba contoh kalimat
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {dayEvents.map((ev, index) => {
                const cat = CATEGORY_STYLES[ev.kategori];
                const conflict = getEventConflict(ev.id);
                const prevEnd =
                  index > 0 ? dayEvents[index - 1].selesaiMenit : 0;
                const showNowBefore =
                  selectedDate === todayDate &&
                  nowMinutes >= prevEnd &&
                  nowMinutes < ev.mulaiMenit;

                return (
                  <React.Fragment key={ev.id}>
                    {showNowBefore && (
                      <div className="flex items-center gap-2 my-0.5">
                        <span className="rounded-full bg-[#C2410C] text-white px-2.5 py-0.5 text-xs font-semibold tnum">
                          {formatJam(nowMinutes)}
                        </span>
                        <div className="flex-1 h-[1.5px] bg-[#C2410C]" />
                      </div>
                    )}

                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => onSelectEvent(ev)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectEvent(ev);
                        }
                      }}
                      className={`rounded-[20px] bg-white border p-3.5 text-left transition-transform active:scale-[0.99] cursor-pointer ${
                        ev.status === "draf"
                          ? "border-dashed border-2 border-[#7C8696]"
                          : "border-[#E2E6EC]"
                      }`}
                    >
                      <div
                        className="rounded-[12px] px-3 py-2.5 border-l-4"
                        style={{
                          backgroundColor:
                            ev.status === "draf" ? "#FFFFFF" : cat.bg,
                          borderLeftColor: cat.accent,
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[#14181D] leading-[1.35]">
                            {ev.judul}
                          </h3>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {ev.status === "draf" && (
                              <span className="rounded-full bg-[#EFE9FD] text-[#35208A] px-2 py-0.5 text-[11px] font-semibold">
                                Draf
                              </span>
                            )}
                            <span className="text-xs font-semibold text-[#3E4756]">
                              {cat.label}
                            </span>
                          </div>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#3E4756] tnum">
                          <span className="inline-flex items-center gap-1">
                            <CalendarClock className="w-3.5 h-3.5" />
                            {formatJam(ev.mulaiMenit)}–{formatJam(ev.selesaiMenit)}
                          </span>
                          {ev.lokasi && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5" />
                              {ev.lokasi}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Kaki status (status footer per DESIGN-PWA.md) */}
                      {conflict && (
                        <div
                          className={`mt-2.5 flex items-center justify-between gap-2 rounded-[12px] px-3 py-2.5 text-xs font-semibold ${
                            conflict.level === "keras"
                              ? "bg-[#FBE4E1] text-[#7A1812]"
                              : "bg-[#FFF0D1] text-[#5C3700]"
                          }`}
                        >
                          <span className="flex items-center gap-1.5 min-w-0">
                            {conflict.level === "keras" ? (
                              <AlertCircle className="w-4 h-4 shrink-0 text-[#B3261E]" />
                            ) : (
                              <AlertTriangle className="w-4 h-4 shrink-0 text-[#8A5300]" />
                            )}
                            <span className="truncate">
                              {conflict.level === "keras"
                                ? "1 bentrok keras"
                                : conflict.subtipe === "potong_istirahat"
                                ? "Memotong waktu istirahat"
                                : `Jeda hanya ${conflict.jedaMenit} menit`}
                            </span>
                          </span>
                          <span className="underline shrink-0">
                            Lihat detail
                          </span>
                        </div>
                      )}
                    </div>
                  </React.Fragment>
                );
              })}

              {selectedDate === todayDate &&
                dayEvents.length > 0 &&
                nowMinutes >= dayEvents[dayEvents.length - 1].selesaiMenit && (
                  <div className="flex items-center gap-2 my-0.5">
                    <span className="rounded-full bg-[#C2410C] text-white px-2.5 py-0.5 text-xs font-semibold tnum">
                      {formatJam(nowMinutes)}
                    </span>
                    <div className="flex-1 h-[1.5px] bg-[#C2410C]" />
                  </div>
                )}
            </div>
          )}
        </section>
      )}

      {/* VIEW: MINGGU (Agenda List grouped by day — per DESIGN-PWA.md) */}
      {viewMode === "minggu" && (
        <section className="px-4 flex flex-col gap-3">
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
                className="bg-white rounded-[20px] border border-[#E2E6EC] p-4"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectDate(dateStr);
                      setViewMode("hari");
                    }}
                    className="font-heading text-base font-bold text-[#14181D] text-left"
                  >
                    {formatTanggalPendek(dateStr)}
                    {dateStr === todayDate && (
                      <span className="ml-2 rounded-full bg-[#DEE8FD] text-[#0F2A6B] px-2 py-0.5 text-[11px] font-semibold">
                        Hari ini
                      </span>
                    )}
                  </button>
                  {dayLoad && (
                    <LoadChip skor={dayLoad.skor} pita={dayLoad.pita} />
                  )}
                </div>

                {items.length === 0 ? (
                  <p className="text-xs text-[#586271]">
                    Tidak ada kegiatan terjadwal.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {items.map((ev) => {
                      const cat = CATEGORY_STYLES[ev.kategori];
                      const conflict = getEventConflict(ev.id);
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => onSelectEvent(ev)}
                          className="w-full flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-left border-l-4"
                          style={{
                            backgroundColor:
                              ev.status === "draf" ? "#F6F7F9" : cat.bg,
                            borderLeftColor: cat.accent,
                          }}
                        >
                          <span className="text-xs font-semibold text-[#3E4756] tnum w-12 shrink-0">
                            {formatJam(ev.mulaiMenit)}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-[#14181D] truncate">
                              {ev.judul}
                            </p>
                            <p className="text-xs text-[#586271] truncate">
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
                                <AlertCircle className="w-4 h-4 text-[#B3261E]" />
                              ) : (
                                <AlertTriangle className="w-4 h-4 text-[#8A5300]" />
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
        </section>
      )}

      {/* VIEW: BULAN (Simple month date cells with category dots — per DESIGN-PWA.md) */}
      {viewMode === "bulan" && (
        <section className="px-4">
          <div className="bg-white rounded-[20px] border border-[#E2E6EC] p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-heading text-lg font-bold text-[#14181D]">
                Desember 2026
              </h2>
              <span className="text-xs font-semibold text-[#586271]">
                Pekan dimulai Senin
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-2">
              {HARI_SINGKAT.map((h) => (
                <span key={h} className="text-xs font-semibold text-[#586271]">
                  {h}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {/* Nov 30 (Mon) + Dec 1..31 = 32 cells, pad to 35 */}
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
                    className={`min-h-[48px] rounded-[12px] flex flex-col items-center justify-center gap-1 transition-colors ${
                      isSelected
                        ? "bg-[#2457D6] text-white"
                        : isToday
                        ? "bg-[#DEE8FD] text-[#0F2A6B]"
                        : inDemoWeek
                        ? "bg-[#F6F7F9] text-[#14181D]"
                        : "text-[#7C8696]/60"
                    }`}
                  >
                    <span
                      className={`text-xs font-semibold tnum ${
                        !inDec && !isSelected ? "opacity-60" : ""
                      }`}
                    >
                      {dayNum}
                    </span>
                    <div className="flex items-center gap-0.5 h-1.5">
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

            <p className="mt-3 text-xs text-[#586271]">
              Ketuk tanggal pada pekan berjalan (30 Nov – 6 Des) untuk melihat
              rincian harinya.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
