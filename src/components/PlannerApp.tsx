"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Calendar,
  Download,
  ListChecks,
  Plus,
  User,
  WifiOff,
  X,
} from "lucide-react";
import {
  DEMO_PERSONAS,
  DEMO_WEEK_DATES,
  TODAY_DATE,
} from "@/lib/demo/personas";
import {
  calculateWeeklyScore,
  simulateDraft,
} from "@/lib/engine/rules";
import type {
  AlternativeSlot,
  CapacityProfile,
  EventItem,
  OrgTemplate,
  TaskItem,
} from "@/lib/engine/types";
import { CalendarView } from "@/components/CalendarView";
import { LoadHeatmapView } from "@/components/LoadHeatmapView";
import { TasksView } from "@/components/TasksView";
import { ProfileView } from "@/components/ProfileView";
import { AddActivitySheet } from "@/components/AddActivitySheet";
import { DecisionSheet } from "@/components/DecisionSheet";
import { EventDetailSheet } from "@/components/EventDetailSheet";

type ActiveTab = "kalender" | "beban" | "tugas" | "profil";

export function PlannerApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("kalender");
  const [personaId, setPersonaId] = useState<string>(DEMO_PERSONAS[0].id);

  const currentPersona = useMemo(
    () =>
      DEMO_PERSONAS.find((p) => p.id === personaId) ?? DEMO_PERSONAS[0],
    [personaId]
  );

  const [events, setEvents] = useState<EventItem[]>(() =>
    structuredClone(DEMO_PERSONAS[0].acara)
  );
  const [tasks, setTasks] = useState<TaskItem[]>(() =>
    structuredClone(DEMO_PERSONAS[0].tugas)
  );
  const [profile, setProfile] = useState<CapacityProfile>(() =>
    structuredClone(DEMO_PERSONAS[0].profil)
  );

  const [selectedDate, setSelectedDate] = useState<string>(TODAY_DATE);
  const [isOffline, setIsOffline] = useState<boolean>(false);

  // Sheets & Modals
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [prefillSentence, setPrefillSentence] = useState<string | undefined>(
    undefined
  );
  const [detailEvent, setDetailEvent] = useState<EventItem | null>(null);

  // Simulation / Decision state
  const [draftEvents, setDraftEvents] = useState<EventItem[]>([]);
  const [selectedAltId, setSelectedAltId] = useState<string | null>(null);
  const [decisionOpen, setDecisionOpen] = useState(false);

  // PWA Install Banner (appears after completing 1 flow, per DESIGN-PWA.md)
  const [completedFlows, setCompletedFlows] = useState(0);
  const [installDismissed, setInstallDismissed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Listen to real browser offline/online state as well
  useEffect(() => {
    const goOffline = () => setIsOffline(true);
    const goOnline = () => setIsOffline(false);
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  const handleSwitchPersona = (id: string) => {
    const target = DEMO_PERSONAS.find((p) => p.id === id);
    if (!target) return;
    setPersonaId(target.id);
    setEvents(structuredClone(target.acara));
    setTasks(structuredClone(target.tugas));
    setProfile(structuredClone(target.profil));
    setSelectedDate(TODAY_DATE);
    setDraftEvents([]);
    setDecisionOpen(false);
    showToast(`Mode demo beralih ke ${target.nama} (${target.peran}).`);
  };

  // Live deterministic score & conflict evaluation
  const { weekly: weeklyScore, conflicts } = useMemo(
    () => calculateWeeklyScore(DEMO_WEEK_DATES, events, tasks, profile),
    [events, tasks, profile]
  );

  // Live simulation against active events
  const baseSimulation = useMemo(() => {
    if (draftEvents.length === 0) return null;
    return simulateDraft(events, draftEvents, tasks, profile, DEMO_WEEK_DATES);
  }, [events, draftEvents, tasks, profile]);

  // If user clicked an alternative slot chip, compute live adjusted preview while keeping alternative list selectable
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

  const handleOpenAdd = (sentence?: string) => {
    setPrefillSentence(sentence);
    setAddSheetOpen(true);
  };

  const handleStartSimulation = (drafts: EventItem[]) => {
    setDraftEvents(drafts);
    setSelectedAltId(null);
    setAddSheetOpen(false);
    setDecisionOpen(true);
  };

  const handleConfirmSave = (
    eventsToSave: EventItem[],
    usedAlternative: boolean
  ) => {
    const activated = eventsToSave.map((e) => ({
      ...e,
      status: "aktif" as const,
    }));
    setEvents((prev) => [...prev, ...activated]);
    setDraftEvents([]);
    setSelectedAltId(null);
    setDecisionOpen(false);
    setCompletedFlows((c) => c + 1);
    if (activated[0]?.tanggal) {
      setSelectedDate(activated[0].tanggal);
    }
    setActiveTab("kalender");
    showToast(
      usedAlternative
        ? "Kegiatan dijadwalkan di slot alternatif. Beban tetap terkendali."
        : "Kegiatan berhasil ditambahkan ke kalender."
    );
  };

  const handleDeleteEvent = (id: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
    setDetailEvent(null);
    showToast("Acara dihapus dan skor beban diperbarui.");
  };

  const handleSimulateOrg = (drafts: EventItem[], org: OrgTemplate) => {
    setDraftEvents(drafts);
    setSelectedAltId(null);
    setDecisionOpen(true);
    showToast(`Menjalankan simulasi komitmen ${org.nama}.`);
  };

  const handleScheduleTaskSlot = (task: TaskItem) => {
    const slotDraft: EventItem = {
      id: `task-slot-${task.id}-${Date.now()}`,
      judul: `Kerjakan: ${task.judul}`,
      kategori: "tugas",
      tanggal: "2026-12-02", // Rabu sore yang longgar
      mulaiMenit: 900, // 15.00
      selesaiMenit: 900 + task.estimasiJamMin * 60,
      lokasi: "Perpustakaan",
      status: "draf",
      fleksibel: true,
    };
    setTasks((prev) =>
      prev.map((t) =>
        t.id === task.id ? { ...t, punyaSlotKerja: true } : t
      )
    );
    handleStartSimulation([slotDraft]);
  };

  const handleCalibration = (feedback: "terlalu_ketat" | "terlalu_longgar") => {
    if (feedback === "terlalu_ketat") {
      setProfile((p) => ({
        ...p,
        kapasitasJamPerHari: Math.min(14, p.kapasitasJamPerHari + 1),
      }));
      showToast("Kapasitas harian dinaikkan +1 jam sebagai kalibrasi.");
    } else {
      setProfile((p) => ({
        ...p,
        kapasitasJamPerHari: Math.max(4, p.kapasitasJamPerHari - 1),
      }));
      showToast("Kapasitas harian diturunkan -1 jam sebagai kalibrasi.");
    }
  };

  return (
    <div className="min-h-dvh bg-[#F6F7F9] flex justify-center">
      {/* Mobile-first PWA Shell (360–430px centered cleanly on desktop, edge-to-edge on phone) */}
      <div className="w-full max-w-[430px] min-h-dvh bg-[#F6F7F9] relative flex flex-col sm:border-x sm:border-[#E2E6EC]">
        {/* Persistent Mode Demo Header Strip */}
        <div className="sticky top-0 z-30 bg-[#F6F7F9]/95 px-4 pt-3 pb-2 border-b border-[#E2E6EC]/70">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DEE8FD] text-[#0F2A6B] px-2.5 py-1 text-xs font-semibold">
              Mode demo
            </span>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {DEMO_PERSONAS.map((p) => {
                const active = p.id === personaId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSwitchPersona(p.id)}
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? "bg-[#14181D] text-white"
                        : "bg-white border border-[#E2E6EC] text-[#586271]"
                    }`}
                  >
                    {p.nama}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Offline Banner (banner-offline) */}
          {isOffline && (
            <div className="mt-2 rounded-[20px] bg-[#FFF0D1] text-[#5C3700] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold">
              <span className="flex items-center gap-2">
                <WifiOff className="w-4 h-4 text-[#8A5300] shrink-0" />
                Kamu sedang luring. Kalender &amp; simulasi tetap bisa dilihat.
              </span>
              <button
                type="button"
                onClick={() => setIsOffline(false)}
                className="underline shrink-0"
              >
                Aktifkan
              </button>
            </div>
          )}

          {/* PWA Install Banner (appears after completing 1 flow per DESIGN-PWA.md) */}
          {completedFlows >= 1 && !installDismissed && !isOffline && (
            <div className="mt-2 rounded-[20px] bg-[#DEE8FD] text-[#0F2A6B] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-2 font-semibold">
                <Download className="w-4 h-4 text-[#2457D6] shrink-0" />
                Pasang di layar utama agar jadwal bisa dibuka cepat saat luring.
              </span>
              <button
                type="button"
                aria-label="Tutup banner pasang"
                onClick={() => setInstallDismissed(true)}
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Main Screen Content */}
        <main className="flex-1 pt-2">
          {activeTab === "kalender" && (
            <CalendarView
              userName={currentPersona.nama}
              weekDates={DEMO_WEEK_DATES}
              todayDate={TODAY_DATE}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              events={events}
              tasks={tasks}
              weeklyScore={weeklyScore}
              conflicts={conflicts}
              onSelectEvent={setDetailEvent}
              onOpenAdd={handleOpenAdd}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === "beban" && (
            <LoadHeatmapView
              weekDates={DEMO_WEEK_DATES}
              weeklyScore={weeklyScore}
              profile={profile}
              onJumpToDay={(dateStr) => {
                setSelectedDate(dateStr);
                setActiveTab("kalender");
              }}
              onSimulateOrgTemplate={handleSimulateOrg}
            />
          )}

          {activeTab === "tugas" && (
            <TasksView
              tasks={tasks}
              todayDate={TODAY_DATE}
              onToggleTaskDone={(id) =>
                setTasks((prev) =>
                  prev.map((t) =>
                    t.id === id ? { ...t, selesai: !t.selesai } : t
                  )
                )
              }
              onScheduleTaskSlot={handleScheduleTaskSlot}
            />
          )}

          {activeTab === "profil" && (
            <ProfileView
              profile={profile}
              onUpdateProfile={setProfile}
              personas={DEMO_PERSONAS}
              activePersonaId={personaId}
              onSwitchPersona={handleSwitchPersona}
              isOffline={isOffline}
              onToggleOffline={() => setIsOffline((v) => !v)}
              onResetDemo={() => handleSwitchPersona(personaId)}
              onClearAllData={() => {
                setEvents([]);
                setTasks([]);
                showToast("Semua data jadwal di sesi ini telah dihapus.");
              }}
            />
          )}
        </main>

        {/* Toast feedback */}
        {toast && (
          <div
            role="status"
            className="fixed bottom-[136px] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-32px)] max-w-[398px] rounded-[16px] bg-[#14181D] text-white px-4 py-3 text-sm font-semibold elevation-2 flex items-center justify-between gap-2"
          >
            <span>{toast}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Tutup notifikasi"
              className="text-white/70 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Floating Action Button (56px ink circle above bottom nav) */}
        <button
          type="button"
          onClick={() => handleOpenAdd()}
          aria-label="Tambah atau cek kegiatan baru"
          className="fixed bottom-[80px] right-[max(16px,calc(50%-199px))] z-30 w-14 h-14 rounded-full bg-[#14181D] text-white elevation-2 flex items-center justify-center transition-transform active:scale-95"
        >
          <Plus className="w-6 h-6" />
        </button>

        {/* Bottom Navigation (64px, 4 destinations, pill active indicator) */}
        <nav
          aria-label="Navigasi utama"
          className="fixed bottom-0 left-1/2 -translate-x-1/2 z-30 w-full max-w-[430px] h-16 bg-white border-t border-[#E2E6EC] elevation-nav grid grid-cols-4 items-center px-2"
        >
          {(
            [
              { id: "kalender", label: "Kalender", Icon: Calendar },
              { id: "beban", label: "Beban", Icon: Activity },
              { id: "tugas", label: "Tugas", Icon: ListChecks },
              { id: "profil", label: "Profil", Icon: User },
            ] as Array<{
              id: ActiveTab;
              label: string;
              Icon: React.ComponentType<{ className?: string }>;
            }>
          ).map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className="h-12 flex flex-col items-center justify-center gap-0.5"
              >
                <span
                  className={`inline-flex items-center justify-center rounded-full px-4 py-1 transition-colors ${
                    active
                      ? "bg-[#DEE8FD] text-[#0F2A6B]"
                      : "text-[#586271]"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <span
                  className={`text-[11px] font-semibold ${
                    active ? "text-[#0F2A6B]" : "text-[#586271]"
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Sheets */}
        <AddActivitySheet
          open={addSheetOpen}
          onClose={() => setAddSheetOpen(false)}
          weekDates={DEMO_WEEK_DATES}
          defaultSentence={currentPersona.contohKalimat}
          initialSentence={prefillSentence}
          isOffline={isOffline}
          onSimulateDrafts={handleStartSimulation}
        />

        <DecisionSheet
          open={decisionOpen}
          onClose={() => {
            setDecisionOpen(false);
            setDraftEvents([]);
            setSelectedAltId(null);
          }}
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
          conflicts={conflicts}
          onClose={() => setDetailEvent(null)}
          onDelete={handleDeleteEvent}
        />
      </div>
    </div>
  );
}
