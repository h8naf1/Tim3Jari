"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Calendar,
  Download,
  FileUp,
  ListChecks,
  MessageSquare,
  Plus,
  User,
  WifiOff,
  X,
} from "lucide-react";
import {
  DEMO_PERSONAS,
  DEMO_WEEK_DATES,
  ORG_TEMPLATES,
  TODAY_DATE,
} from "@/lib/demo/personas";
import { calculateWeeklyScore, simulateDraft } from "@/lib/engine/rules";
import type {
  AlternativeSlot,
  CapacityProfile,
  EventItem,
  OrgTemplate,
  SimulationHistoryItem,
  SubTaskItem,
  TaskItem,
} from "@/lib/engine/types";
import { CalendarView } from "@/components/CalendarView";
import { LoadHeatmapView } from "@/components/LoadHeatmapView";
import { TasksView } from "@/components/TasksView";
import { ProfileView } from "@/components/ProfileView";
import { AddActivitySheet } from "@/components/AddActivitySheet";
import { DecisionSheet } from "@/components/DecisionSheet";
import { EventDetailSheet } from "@/components/EventDetailSheet";
import { ImportScheduleSheet } from "@/components/ImportScheduleSheet";

type ActiveTab = "kalender" | "beban" | "tugas" | "profil";

const INITIAL_USER = DEMO_PERSONAS[0];

export function PlannerApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("kalender");

  const [events, setEvents] = useState<EventItem[]>(() =>
    structuredClone(INITIAL_USER.acara)
  );
  const [tasks, setTasks] = useState<TaskItem[]>(() =>
    structuredClone(INITIAL_USER.tugas)
  );
  const [profile, setProfile] = useState<CapacityProfile>(() =>
    structuredClone(INITIAL_USER.profil)
  );
  const [orgTemplates, setOrgTemplates] = useState<OrgTemplate[]>(() =>
    structuredClone(ORG_TEMPLATES)
  );
  const [simulationHistory, setSimulationHistory] = useState<
    SimulationHistoryItem[]
  >([]);

  const [selectedDate, setSelectedDate] = useState<string>(TODAY_DATE);
  const [isOffline, setIsOffline] = useState<boolean>(false);

  const [googleConnected, setGoogleConnected] = useState<boolean>(false);
  const [googleAutoExport, setGoogleAutoExport] = useState<boolean>(true);

  // Sheets & Modals
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [prefillSentence, setPrefillSentence] = useState<string | undefined>(
    undefined
  );
  const [addInitialTab, setAddInitialTab] = useState<
    "ai" | "whatsapp" | "manual"
  >("ai");
  const [importSheetOpen, setImportSheetOpen] = useState(false);
  const [detailEvent, setDetailEvent] = useState<EventItem | null>(null);

  // Draft & Decision Card state
  const [draftEvents, setDraftEvents] = useState<EventItem[]>([]);
  const [pendingTaskSlotId, setPendingTaskSlotId] = useState<string | null>(
    null
  );
  const [selectedAltId, setSelectedAltId] = useState<string | null>(null);
  const [decisionOpen, setDecisionOpen] = useState(false);

  // PWA Install Banner
  const [completedFlows, setCompletedFlows] = useState(0);
  const [installDismissed, setInstallDismissed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => setToast(msg);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(t);
  }, [toast]);

  // Listen to real browser network status
  useEffect(() => {
    const syncNetwork = () => setIsOffline(!navigator.onLine);
    syncNetwork();
    window.addEventListener("offline", syncNetwork);
    window.addEventListener("online", syncNetwork);
    return () => {
      window.removeEventListener("offline", syncNetwork);
      window.removeEventListener("online", syncNetwork);
    };
  }, []);

  const { weekly: weeklyScore, conflicts } = useMemo(
    () => calculateWeeklyScore(DEMO_WEEK_DATES, events, tasks, profile),
    [events, tasks, profile]
  );

  const pendingTaskCount = useMemo(
    () => tasks.filter((t) => !t.selesai).length,
    [tasks]
  );

  const conflictCount = useMemo(
    () =>
      conflicts.filter((c) => c.level === "keras" || c.level === "lunak")
        .length,
    [conflicts]
  );

  const baseSimulation = useMemo(() => {
    if (draftEvents.length === 0) return null;
    return simulateDraft(events, draftEvents, tasks, profile, DEMO_WEEK_DATES);
  }, [events, draftEvents, tasks, profile]);

  const displaySimulation = useMemo(() => {
    if (!baseSimulation) return null;
    if (!selectedAltId) return baseSimulation;
    const chosenAlt = baseSimulation.slotAlternatif.find(
      (a) => a.id === selectedAltId
    );
    if (!chosenAlt) return baseSimulation;
    const altSim = simulateDraft(
      events,
      chosenAlt.draftEventsAdjusted,
      tasks,
      profile,
      DEMO_WEEK_DATES
    );
    return {
      ...altSim,
      slotAlternatif: baseSimulation.slotAlternatif,
    };
  }, [baseSimulation, selectedAltId, events, tasks, profile]);

  const handleOpenAdd = (
    sentence?: string,
    tab: "ai" | "whatsapp" | "manual" = "ai"
  ) => {
    setPrefillSentence(sentence);
    setAddInitialTab(tab);
    setAddSheetOpen(true);
  };

  const handleStartEvaluation = (drafts: EventItem[], taskId?: string) => {
    setDraftEvents(drafts);
    setPendingTaskSlotId(taskId ?? null);
    setSelectedAltId(null);
    setAddSheetOpen(false);
    setDecisionOpen(true);
  };

  const recordHistory = (
    tindakan: "disimpan" | "pakai_alternatif" | "dibatalkan",
    evList: EventItem[]
  ) => {
    if (!displaySimulation || evList.length === 0) return;
    const entry: SimulationHistoryItem = {
      id: `hist-${Date.now()}`,
      judulRingkas:
        evList.length > 1
          ? `${evList[0].judul} (+${evList.length - 1} sesi)`
          : evList[0].judul,
      waktuSimulasi: "Baru saja",
      keputusan: displaySimulation.keputusan,
      skorSebelum: displaySimulation.sebelum.skor,
      skorSesudah: displaySimulation.sesudah.skor,
      tindakan,
      draftEvents: evList,
    };
    setSimulationHistory((prev) => [entry, ...prev].slice(0, 8));
  };

  const handleConfirmSave = (
    eventsToSave: EventItem[],
    usedAlternative: boolean
  ) => {
    const activated = eventsToSave.map((e) => ({
      ...e,
      status: "aktif" as const,
      terlaksana: true,
    }));
    setEvents((prev) => [...prev, ...activated]);
    if (pendingTaskSlotId) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === pendingTaskSlotId ? { ...t, punyaSlotKerja: true } : t
        )
      );
      setPendingTaskSlotId(null);
    }
    recordHistory(
      usedAlternative ? "pakai_alternatif" : "disimpan",
      eventsToSave
    );
    setDraftEvents([]);
    setSelectedAltId(null);
    setDecisionOpen(false);
    setCompletedFlows((c) => c + 1);
    if (activated[0]?.tanggal) {
      setSelectedDate(activated[0].tanggal);
    }
    setActiveTab("kalender");
    const exportNote =
      googleConnected && googleAutoExport
        ? " dan diekspor ke Google Calendar"
        : "";
    showToast(
      usedAlternative
        ? `Dijadwalkan di slot alternatif${exportNote}`
        : `Kegiatan ditambahkan ke kalender${exportNote}`
    );
  };

  const handleCancelDecision = () => {
    recordHistory("dibatalkan", draftEvents);
    setDecisionOpen(false);
    setDraftEvents([]);
    setPendingTaskSlotId(null);
    setSelectedAltId(null);
  };

  const handleUpdateEvent = (updated: EventItem) => {
    setEvents((prev) =>
      prev.map((e) => (e.id === updated.id ? updated : e))
    );
    setDetailEvent(updated);
    showToast("Perubahan acara disimpan dan skor dihitung ulang");
  };

  const handleDeleteEvent = (id: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
    setDetailEvent(null);
    showToast("Acara dihapus dan skor beban diperbarui");
  };

  const handleConfirmImport = (imported: EventItem[], sourceLabel: string) => {
    setEvents((prev) => [...prev, ...imported]);
    setActiveTab("kalender");
    if (imported[0]?.tanggal) setSelectedDate(imported[0].tanggal);
    showToast(`${imported.length} acara dari ${sourceLabel} masuk ke kalender`);
  };

  const handleConnectGoogle = () => {
    const gcalEvents: EventItem[] = [
      {
        id: `gcal-${Date.now()}-1`,
        judul: "Mentoring Beasiswa Kampus",
        kategori: "pribadi",
        tanggal: DEMO_WEEK_DATES[2],
        mulaiMenit: 840,
        selesaiMenit: 930,
        lokasi: "Google Meet",
        status: "aktif",
        sumber: "google_calendar",
        terlaksana: true,
      },
      {
        id: `gcal-${Date.now()}-2`,
        judul: "Rapat Evaluasi Semester",
        kategori: "organisasi",
        tanggal: DEMO_WEEK_DATES[4],
        mulaiMenit: 1020,
        selesaiMenit: 1110,
        lokasi: "Google Meet",
        status: "aktif",
        sumber: "google_calendar",
        terlaksana: true,
      },
    ];
    setEvents((prev) => [...prev, ...gcalEvents]);
    setGoogleConnected(true);
    showToast("Google Calendar terhubung dan 2 acara diimpor");
  };

  const handleDisconnectGoogle = () => {
    setEvents((prev) => prev.filter((e) => e.sumber !== "google_calendar"));
    setGoogleConnected(false);
    showToast("Koneksi Google Calendar diputus");
  };

  const handleCheckOrg = (drafts: EventItem[], org: OrgTemplate) => {
    handleStartEvaluation(drafts);
    showToast(`Memeriksa dampak komitmen ${org.nama}`);
  };

  const handleAddEstimatedOrg = (org: OrgTemplate) => {
    setOrgTemplates((prev) => [org, ...prev]);
    showToast(`Perkiraan komitmen ${org.nama} ditambahkan`);
  };

  const handleScheduleTaskSlot = (task: TaskItem) => {
    const slotDraft: EventItem = {
      id: `task-slot-${task.id}-${Date.now()}`,
      judul: `Kerjakan: ${task.judul}`,
      kategori: "tugas",
      tanggal: "2026-12-02",
      mulaiMenit: 960,
      selesaiMenit: 960 + task.estimasiJamMin * 60,
      lokasi: "Perpustakaan",
      status: "draf",
      sumber: "tugas",
      fleksibel: true,
    };
    handleStartEvaluation([slotDraft], task.id);
  };

  const handleCheckSubtaskSlots = (
    task: TaskItem,
    placedDrafts: EventItem[]
  ) => {
    handleStartEvaluation(placedDrafts, task.id);
    showToast(`${placedDrafts.length} slot sub-tugas disiapkan di ruang kosong`);
  };

  const handleTaskReminderAction = (
    taskId: string,
    action: "ditunda" | "diabaikan"
  ) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, pengingatStatus: action } : t
      )
    );
    showToast(
      action === "ditunda"
        ? "Pengingat tugas ditunda"
        : "Pengingat tugas diabaikan"
    );
  };

  const handleCalibration = (feedback: "terlalu_ketat" | "terlalu_longgar") => {
    if (feedback === "terlalu_ketat") {
      setProfile((p) => ({
        ...p,
        kapasitasJamPerHari: Math.min(14, p.kapasitasJamPerHari + 1),
      }));
      showToast("Kapasitas harian dinaikkan +1 jam");
    } else {
      setProfile((p) => ({
        ...p,
        kapasitasJamPerHari: Math.max(4, p.kapasitasJamPerHari - 1),
      }));
      showToast("Kapasitas harian diturunkan 1 jam");
    }
  };

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    count?: number;
  }> = [
    {
      id: "kalender",
      label: "Kalender",
      Icon: Calendar,
      count: conflictCount > 0 ? conflictCount : undefined,
    },
    { id: "beban", label: "Beban", Icon: Activity },
    {
      id: "tugas",
      label: "Tugas",
      Icon: ListChecks,
      count: pendingTaskCount > 0 ? pendingTaskCount : undefined,
    },
    { id: "profil", label: "Profil", Icon: User },
  ];

  return (
    <div className="min-h-dvh bg-[#F7F6F3] lg:flex">
      {/* ==================== DESKTOP SIDEBAR (260px) ==================== */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[260px] lg:shrink-0 lg:sticky lg:top-0 lg:h-dvh bg-white border-r border-[rgba(24,24,27,0.08)] p-4 overflow-y-auto">
        <div className="flex items-center gap-2.5 px-2 py-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icon.svg"
            alt="Penjadwal Cerdas"
            className="w-7 h-7 rounded-[6px] shrink-0"
          />
          <span className="text-[15px] font-semibold text-[#18181B] tracking-[-0.01em]">
            Penjadwal Cerdas
          </span>
        </div>

        {/* Primary Action */}
        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => handleOpenAdd(undefined, "ai")}
            className="h-10 w-full rounded-[8px] bg-[#18181B] text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#27272A] transition-colors"
          >
            <Plus className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
            Tambah kegiatan
          </button>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => handleOpenAdd(undefined, "whatsapp")}
              className="h-8 rounded-[8px] bg-[#F7F6F3] hover:bg-[#F0EEEA] hairline text-xs font-medium text-[#52525B] inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <MessageSquare
                className="w-3.5 h-3.5 text-[#71717A]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              WhatsApp
            </button>
            <button
              type="button"
              onClick={() => setImportSheetOpen(true)}
              className="h-8 rounded-[8px] bg-[#F7F6F3] hover:bg-[#F0EEEA] hairline text-xs font-medium text-[#52525B] inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <FileUp
                className="w-3.5 h-3.5 text-[#71717A]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              KRS / .ics
            </button>
          </div>
        </div>

        {/* Navigation */}
        <p className="mt-6 mb-2 px-2 text-xs text-[#71717A]">Ruang kerja</p>
        <nav aria-label="Navigasi desktop" className="flex flex-col gap-1">
          {navItems.map(({ id, label, Icon, count }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`h-9 px-2.5 rounded-[8px] flex items-center justify-between text-sm transition-colors ${
                  active
                    ? "bg-[#F0EEEA] text-[#18181B] font-medium"
                    : "text-[#52525B] hover:bg-[#F7F6F3] hover:text-[#18181B]"
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? "text-[#18181B]" : "text-[#71717A]"
                    }`}
                    strokeWidth={1.5}
                  />
                  <span>{label}</span>
                </span>
                {count !== undefined && (
                  <span className="text-xs font-mono-num text-[#71717A]">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Quiet Account Footer */}
        <div className="mt-auto pt-4 border-t border-[rgba(24,24,27,0.08)] px-2">
          <p className="text-sm font-medium text-[#18181B]">
            {INITIAL_USER.nama}
          </p>
          <p className="text-xs text-[#71717A] font-mono-num mt-0.5">
            Kapasitas {profile.kapasitasJamPerHari} jam/hari · WIB
          </p>
        </div>
      </aside>

      {/* ==================== MAIN CONTENT COLUMN ==================== */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile & Tablet Clean Header (< 1024px) */}
        <div className="lg:hidden sticky top-0 z-30 bg-[#F7F6F3]/95 px-4 sm:px-6 py-3 border-b border-[rgba(24,24,27,0.08)]">
          <div className="max-w-[720px] mx-auto flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/icon.svg"
                  alt="Penjadwal Cerdas"
                  className="w-6 h-6 rounded-[6px] shrink-0"
                />
                <span className="text-sm font-semibold text-[#18181B]">
                  Penjadwal Cerdas
                </span>
              </div>
              <span className="text-xs text-[#71717A] font-mono-num">
                {profile.kapasitasJamPerHari} jam/hari · WIB
              </span>
            </div>

            {isOffline && (
              <div className="rounded-[8px] bg-[#FEF3DC] text-[#713F12] px-3 py-2 flex items-center gap-2 text-xs font-medium">
                <WifiOff className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                <span>
                  Sedang luring · kalender dan hitungan beban tetap aktif
                </span>
              </div>
            )}

            {completedFlows >= 1 && !installDismissed && !isOffline && (
              <div className="rounded-[8px] bg-[#EDF2FD] text-[#163A91] px-3 py-2 flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-2 font-medium">
                  <Download className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  Pasang di layar utama untuk akses cepat saat luring
                </span>
                <button
                  type="button"
                  aria-label="Tutup banner pasang"
                  onClick={() => setInstallDismissed(true)}
                  className="w-7 h-7 rounded-[6px] flex items-center justify-center shrink-0"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Desktop Status Banners */}
        {(isOffline || (completedFlows >= 1 && !installDismissed)) && (
          <div className="hidden lg:block w-full max-w-[1200px] mx-auto px-8 pt-6">
            {isOffline && (
              <div className="rounded-[10px] bg-[#FEF3DC] border border-[#B45309]/20 text-[#713F12] px-4 py-2.5 flex items-center gap-2 text-xs font-medium">
                <WifiOff className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                <span>
                  Sedang luring · kalender dan perhitungan beban tetap berjalan
                  lokal
                </span>
              </div>
            )}
            {completedFlows >= 1 && !installDismissed && !isOffline && (
              <div className="rounded-[10px] bg-[#EDF2FD] border border-[#2457D6]/20 text-[#163A91] px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-2 font-medium">
                  <Download className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  Aplikasi ini mendukung PWA dan dapat dipasang di layar utama
                </span>
                <button
                  type="button"
                  aria-label="Tutup banner pasang"
                  onClick={() => setInstallDismissed(true)}
                  className="w-7 h-7 rounded-[6px] flex items-center justify-center shrink-0"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Active Screen */}
        <main className="flex-1 w-full max-w-[720px] lg:max-w-[1200px] mx-auto pt-4 lg:pt-6">
          {activeTab === "kalender" && (
            <CalendarView
              userName={INITIAL_USER.nama}
              weekDates={DEMO_WEEK_DATES}
              todayDate={TODAY_DATE}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              events={events}
              tasks={tasks}
              profile={profile}
              weeklyScore={weeklyScore}
              conflicts={conflicts}
              onSelectEvent={setDetailEvent}
              onOpenAdd={handleOpenAdd}
              onOpenImport={() => setImportSheetOpen(true)}
              onScheduleTaskSlot={handleScheduleTaskSlot}
              onTaskReminderAction={handleTaskReminderAction}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === "beban" && (
            <LoadHeatmapView
              weekDates={DEMO_WEEK_DATES}
              events={events}
              weeklyScore={weeklyScore}
              profile={profile}
              orgTemplates={orgTemplates}
              simulationHistory={simulationHistory}
              isOffline={isOffline}
              onJumpToDay={(dateStr) => {
                setSelectedDate(dateStr);
                setActiveTab("kalender");
              }}
              onCheckOrgTemplate={handleCheckOrg}
              onAddEstimatedOrg={handleAddEstimatedOrg}
              onReopenCheck={(drafts) => handleStartEvaluation(drafts)}
              onToggleEventRealized={(eventId) =>
                setEvents((prev) =>
                  prev.map((e) =>
                    e.id === eventId
                      ? {
                          ...e,
                          terlaksana: e.terlaksana === false ? true : false,
                        }
                      : e
                  )
                )
              }
              onApplyReviewCalibration={(nextK) => {
                setProfile((p) => ({ ...p, kapasitasJamPerHari: nextK }));
                showToast(`Kapasitas harian diubah menjadi ${nextK} jam/hari`);
              }}
            />
          )}

          {activeTab === "tugas" && (
            <TasksView
              tasks={tasks}
              events={events}
              profile={profile}
              weekDates={DEMO_WEEK_DATES}
              todayDate={TODAY_DATE}
              isOffline={isOffline}
              onAddTask={(newTask) => {
                setTasks((prev) => [newTask, ...prev]);
                showToast(`Tugas ${newTask.judul} ditambahkan`);
              }}
              onToggleTaskDone={(id) =>
                setTasks((prev) =>
                  prev.map((t) =>
                    t.id === id ? { ...t, selesai: !t.selesai } : t
                  )
                )
              }
              onUpdateTaskSubtasks={(
                taskId: string,
                subtugas: SubTaskItem[]
              ) =>
                setTasks((prev) =>
                  prev.map((t) => (t.id === taskId ? { ...t, subtugas } : t))
                )
              }
              onTaskReminderAction={handleTaskReminderAction}
              onScheduleTaskSlot={handleScheduleTaskSlot}
              onSimulateSubtaskSlots={handleCheckSubtaskSlots}
            />
          )}

          {activeTab === "profil" && (
            <ProfileView
              profile={profile}
              onUpdateProfile={setProfile}
              isOffline={isOffline}
              googleConnected={googleConnected}
              googleAutoExport={googleAutoExport}
              onConnectGoogle={handleConnectGoogle}
              onDisconnectGoogle={handleDisconnectGoogle}
              onToggleGoogleExport={() => setGoogleAutoExport((v) => !v)}
              onOpenImportSheet={() => setImportSheetOpen(true)}
              onClearAllData={() => {
                setEvents([]);
                setTasks([]);
                setSimulationHistory([]);
                showToast("Semua data jadwal telah dihapus");
              }}
            />
          )}
        </main>
      </div>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-[136px] lg:bottom-6 left-1/2 lg:left-auto lg:right-6 -translate-x-1/2 lg:translate-x-0 z-40 w-[calc(100%-32px)] max-w-[380px] rounded-[10px] bg-[#18181B] text-white px-4 py-3 text-sm font-medium shadow-float flex items-center justify-between gap-2"
        >
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Tutup notifikasi"
            className="text-white/70 hover:text-white"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      )}

      {/* Mobile/Tablet Floating Action Button (< 1024px) */}
      <button
        type="button"
        onClick={() => handleOpenAdd(undefined, "ai")}
        aria-label="Tambah kegiatan baru"
        className="lg:hidden fixed bottom-[80px] right-4 sm:right-[max(24px,calc(50%-336px))] z-30 w-14 h-14 rounded-[14px] bg-[#18181B] text-white shadow-float flex items-center justify-center active:scale-[0.97] transition-transform"
      >
        <Plus className="w-5 h-5" strokeWidth={1.75} />
      </button>

      {/* Mobile/Tablet Bottom Navigation (< 1024px) */}
      <nav
        aria-label="Navigasi utama"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white border-t border-[rgba(24,24,27,0.08)] flex justify-center"
      >
        <div className="w-full max-w-[720px] grid grid-cols-4 items-center px-2">
          {navItems.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className="h-12 flex flex-col items-center justify-center gap-1"
              >
                <span
                  className={`inline-flex items-center justify-center rounded-[8px] px-3 py-1 transition-colors ${
                    active
                      ? "bg-[#EDF2FD] text-[#2457D6]"
                      : "text-[#71717A]"
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={1.5} />
                </span>
                <span
                  className={`text-[11px] font-medium ${
                    active ? "text-[#18181B]" : "text-[#71717A]"
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Sheets / Modals */}
      <AddActivitySheet
        open={addSheetOpen}
        onClose={() => setAddSheetOpen(false)}
        weekDates={DEMO_WEEK_DATES}
        initialSentence={prefillSentence}
        initialTab={addInitialTab}
        isOffline={isOffline}
        onSimulateDrafts={(drafts) => handleStartEvaluation(drafts)}
      />

      <ImportScheduleSheet
        open={importSheetOpen}
        onClose={() => setImportSheetOpen(false)}
        weekDates={DEMO_WEEK_DATES}
        isOffline={isOffline}
        onConfirmImport={handleConfirmImport}
      />

      <DecisionSheet
        open={decisionOpen}
        onClose={handleCancelDecision}
        draftEvents={draftEvents}
        simulation={displaySimulation}
        selectedAltId={selectedAltId}
        onSelectAlternative={(alt: AlternativeSlot | null) =>
          setSelectedAltId(alt?.id ?? null)
        }
        isOffline={isOffline}
        onConfirmSave={handleConfirmSave}
        onCalibration={handleCalibration}
      />

      <EventDetailSheet
        event={detailEvent}
        weekDates={DEMO_WEEK_DATES}
        conflicts={conflicts}
        onClose={() => setDetailEvent(null)}
        onUpdate={handleUpdateEvent}
        onDelete={handleDeleteEvent}
      />
    </div>
  );
}
