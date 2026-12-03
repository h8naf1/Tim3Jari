"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Activity, Calendar, ListChecks, User } from "lucide-react";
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
import { DesktopSidebar } from "@/components/layout/DesktopSidebar";
import { FloatingDock } from "@/components/layout/FloatingDock";
import { MobileHeader } from "@/components/layout/MobileHeader";
import { ToastBanner } from "@/components/layout/ToastBanner";
import type { ActiveTab, NavItemDef } from "@/components/layout/types";
import { AddActivitySheet } from "@/components/modals/AddActivitySheet";
import { DecisionSheet } from "@/components/modals/DecisionSheet";
import { EventDetailSheet } from "@/components/modals/EventDetailSheet";
import { ImportScheduleSheet } from "@/components/modals/ImportScheduleSheet";
import { CalendarPage } from "@/views/CalendarPage";
import { ProfilePage } from "@/views/ProfilePage";
import { TasksPage } from "@/views/TasksPage";
import { WorkloadPage } from "@/views/WorkloadPage";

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

  // PWA Install Banner & Toast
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

  const navItems: NavItemDef[] = [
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

  const showInstallBanner = completedFlows >= 1 && !installDismissed;

  return (
    <div className="min-h-dvh lg:flex">
      <DesktopSidebar
        userName={INITIAL_USER.nama}
        kapasitasJamPerHari={profile.kapasitasJamPerHari}
        activeTab={activeTab}
        navItems={navItems}
        onSelectTab={setActiveTab}
        onOpenAdd={(tab) => handleOpenAdd(undefined, tab)}
        onOpenImport={() => setImportSheetOpen(true)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <MobileHeader
          kapasitasJamPerHari={profile.kapasitasJamPerHari}
          isOffline={isOffline}
          showInstallBanner={showInstallBanner}
          onDismissInstall={() => setInstallDismissed(true)}
        />

        <main className="flex-1 w-full max-w-[740px] lg:max-w-[1240px] mx-auto pt-5 lg:pt-7">
          {activeTab === "kalender" && (
            <CalendarPage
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
            <WorkloadPage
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
            <TasksPage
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
            <ProfilePage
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

      <ToastBanner message={toast} onDismiss={() => setToast(null)} />

      <FloatingDock
        activeTab={activeTab}
        navItems={navItems}
        onSelectTab={setActiveTab}
        onQuickAdd={() => handleOpenAdd(undefined, "ai")}
      />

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
