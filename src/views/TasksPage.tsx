"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  Circle,
  Clock,
  Plus,
  Trash2,
} from "lucide-react";
import type {
  CapacityProfile,
  EventItem,
  SubTaskItem,
  TaskItem,
} from "@/lib/engine/types";
import {
  diffDays,
  formatAngka,
  formatTanggalPendek,
} from "@/lib/engine/rules";
import { autoPlaceSubTasks } from "@/lib/engine/ics-and-scheduler";
import { AITag, AppButton, GlassCard } from "@/ui";
import { ProactiveDeadlineBanner } from "@/components/calendar/ProactiveDeadlineBanner";

interface TasksPageProps {
  tasks: TaskItem[];
  events: EventItem[];
  profile: CapacityProfile;
  weekDates: string[];
  todayDate: string;
  isOffline: boolean;
  onAddTask: (task: TaskItem) => void;
  onToggleTaskDone: (id: string) => void;
  onUpdateTaskSubtasks: (taskId: string, subtugas: SubTaskItem[]) => void;
  onTaskReminderAction: (
    taskId: string,
    action: "ditunda" | "diabaikan"
  ) => void;
  onScheduleTaskSlot: (task: TaskItem) => void;
  onSimulateSubtaskSlots: (task: TaskItem, placedDrafts: EventItem[]) => void;
}

export function TasksPage({
  tasks,
  events,
  profile,
  weekDates,
  todayDate,
  isOffline,
  onAddTask,
  onToggleTaskDone,
  onUpdateTaskSubtasks,
  onTaskReminderAction,
  onScheduleTaskSlot,
  onSimulateSubtaskSlots,
}: TasksPageProps) {
  const [showNewForm, setShowNewForm] = useState(false);
  const [newJudul, setNewJudul] = useState("");
  const [newMatkul, setNewMatkul] = useState("Proyek Akhir");
  const [newDeadline, setNewDeadline] = useState(weekDates[4] ?? weekDates[3]);
  const [newEstMax, setNewEstMax] = useState(4);
  const [breakingTaskId, setBreakingTaskId] = useState<string | null>(null);
  const [breakError, setBreakError] = useState<string | null>(null);

  const pendingCount = tasks.filter((t) => !t.selesai).length;
  const unscheduledCount = tasks.filter(
    (t) => !t.selesai && !t.punyaSlotKerja
  ).length;

  const proactiveAlerts = tasks.filter(
    (t) =>
      !t.selesai &&
      !t.punyaSlotKerja &&
      t.pengingatStatus !== "ditunda" &&
      t.pengingatStatus !== "diabaikan" &&
      diffDays(todayDate, t.deadlineTanggal) <= 2 &&
      diffDays(todayDate, t.deadlineTanggal) >= 0
  );

  const handleCreateTask = () => {
    if (newJudul.trim().length < 2) return;
    const created: TaskItem = {
      id: `task-custom-${Date.now()}`,
      judul: newJudul.trim(),
      mataKuliah: newMatkul.trim() || "Kuliah",
      deadlineTanggal: newDeadline,
      deadlineJam: "23.59",
      estimasiJamMin: Math.max(1, newEstMax - 1),
      estimasiJamMaks: newEstMax,
      punyaSlotKerja: false,
      selesai: false,
      pengingatStatus: "aktif",
    };
    onAddTask(created);
    setNewJudul("");
    setShowNewForm(false);
  };

  const handleBreakdownAI = async (task: TaskItem) => {
    if (isOffline) {
      setBreakError(
        "Pemecahan tugas memerlukan koneksi internet. Gunakan tombol jadwalkan manual"
      );
      return;
    }
    setBreakingTaskId(task.id);
    setBreakError(null);
    try {
      const res = await fetch("/api/breakdown-task", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          judul: task.judul,
          mataKuliah: task.mataKuliah,
          estimasiJamMaks: task.estimasiJamMaks,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memecah tugas");
      onUpdateTaskSubtasks(task.id, data.subtugas as SubTaskItem[]);
    } catch (err) {
      setBreakError(
        err instanceof Error ? err.message : "Gagal memecah tugas"
      );
    } finally {
      setBreakingTaskId(null);
    }
  };

  const handlePlaceSubtasks = (task: TaskItem) => {
    if (!task.subtugas || task.subtugas.length === 0) return;
    const placed = autoPlaceSubTasks(
      task,
      task.subtugas,
      events.filter((e) => e.status === "aktif"),
      profile,
      weekDates
    );
    onSimulateSubtaskSlots(task, placed);
  };

  return (
    <div className="flex flex-col gap-5 px-4 sm:px-6 lg:px-8 pb-pwa-dock lg:pb-12">
      <header className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] lg:text-[28px] font-semibold leading-[1.2] tracking-[-0.025em] text-[#131B2A]">
            Tugas dan deadline
          </h1>
          <p className="mt-1 text-sm text-[#445066] leading-[1.5]">
            <span className="tnum font-semibold text-[#131B2A]">
              {pendingCount}
            </span>{" "}
            tugas aktif ·{" "}
            <span className="tnum font-semibold text-[#131B2A]">
              {unscheduledCount}
            </span>{" "}
            belum memiliki slot kerja
          </p>
        </div>
        <AppButton
          tone="primary"
          onClick={() => setShowNewForm((v) => !v)}
          className="shrink-0"
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          Tambah tugas
        </AppButton>
      </header>

      {proactiveAlerts.length > 0 && (
        <ProactiveDeadlineBanner
          task={proactiveAlerts[0]}
          variant="tasks"
          onSchedule={onScheduleTaskSlot}
          onAction={onTaskReminderAction}
        />
      )}

      {showNewForm && (
        <GlassCard className="flex flex-col gap-3 max-w-[600px]">
          <h2 className="text-[15px] font-semibold text-[#131B2A]">
            Tugas baru
          </h2>
          <input
            type="text"
            value={newJudul}
            onChange={(e) => setNewJudul(e.target.value)}
            placeholder="Judul tugas, misal: Makalah Analisis Sistem"
            className="w-full h-11 rounded-[12px] border border-[rgba(19,27,42,0.14)] bg-white/90 px-3 text-base sm:text-sm text-[#131B2A]"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              value={newMatkul}
              onChange={(e) => setNewMatkul(e.target.value)}
              placeholder="Mata kuliah"
              className="h-11 rounded-[12px] border border-[rgba(19,27,42,0.14)] bg-white/90 px-3 text-base sm:text-sm text-[#131B2A]"
            />
            <select
              value={newDeadline}
              onChange={(e) => setNewDeadline(e.target.value)}
              className="h-11 rounded-[12px] border border-[rgba(19,27,42,0.14)] px-3 text-sm bg-white/90 text-[#131B2A]"
            >
              {weekDates.map((d) => (
                <option key={d} value={d}>
                  {formatTanggalPendek(d)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between text-xs text-[#445066]">
            <span className="tnum">
              Estimasi {newEstMax - 1}–{newEstMax} jam
            </span>
            <div className="flex gap-1.5">
              {[2, 4, 6].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setNewEstMax(h)}
                  className={`h-8 px-3 rounded-full border tnum transition-colors ${
                    newEstMax === h
                      ? "bg-[#DCE7FC] border-[#2457D6] text-[#13317D] font-semibold"
                      : "bg-white/80 border-[rgba(19,27,42,0.1)] text-[#445066]"
                  }`}
                >
                  {h} jam
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <AppButton tone="primary" onClick={handleCreateTask}>
              Simpan tugas
            </AppButton>
            <AppButton tone="glass" onClick={() => setShowNewForm(false)}>
              Batal
            </AppButton>
          </div>
        </GlassCard>
      )}

      {breakError && (
        <div className="rounded-[14px] bg-[#FBE4E1] text-[#7A1812] px-4 py-3 text-xs font-medium">
          {breakError}
        </div>
      )}

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {tasks.map((task) => {
          const daysLeft = diffDays(todayDate, task.deadlineTanggal);
          const needsSlot = !task.selesai && !task.punyaSlotKerja;
          const isBreaking = breakingTaskId === task.id;

          return (
            <GlassCard
              key={task.id}
              className="flex flex-col gap-3.5 transition-[border-color,box-shadow] duration-200 hover:border-[#2457D6]/25 hover:shadow-float"
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => onToggleTaskDone(task.id)}
                  aria-label={
                    task.selesai ? "Tandai belum selesai" : "Tandai selesai"
                  }
                  className="w-8 h-8 -ml-1 -mt-1 rounded-full flex items-center justify-center shrink-0 hover:bg-black/[0.04] transition-colors"
                >
                  {task.selesai ? (
                    <CheckCircle2
                      className="w-5 h-5 text-[#1E7A4F]"
                      strokeWidth={1.75}
                    />
                  ) : (
                    <Circle
                      className="w-5 h-5 text-[#9AA2B1]"
                      strokeWidth={1.5}
                    />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#445066]">
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-[#B83280]"
                        aria-hidden="true"
                      />
                      {task.mataKuliah}
                    </span>
                    <span className="text-xs tnum text-[#5B677D]">
                      {formatAngka(task.estimasiJamMin)}–
                      {formatAngka(task.estimasiJamMaks)} jam
                    </span>
                  </div>

                  <h2
                    className={`mt-1 text-[15px] font-semibold ${
                      task.selesai
                        ? "line-through text-[#5B677D]"
                        : "text-[#131B2A]"
                    }`}
                  >
                    {task.judul}
                  </h2>

                  <p className="mt-1.5 text-xs text-[#5B677D] inline-flex items-center gap-1.5 tnum">
                    <Clock
                      className="w-3.5 h-3.5 shrink-0"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <span>
                      {formatTanggalPendek(task.deadlineTanggal)}{" "}
                      {task.deadlineJam}
                    </span>
                    {daysLeft >= 0 && !task.selesai && (
                      <span className="text-[#131B2A] font-medium">
                        · {daysLeft === 0 ? "hari ini" : `${daysLeft} hari lagi`}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {!task.selesai && task.subtugas && task.subtugas.length > 0 && (
                <div className="rounded-[16px] bg-[#EFE9FD]/90 border border-[#6740D0]/20 p-3.5 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <AITag text="Sub-tugas perkiraan" />
                    <span className="text-xs text-[#35208A]/80">
                      Dapat dihapus sebelum dijadwalkan
                    </span>
                  </div>

                  {task.subtugas.map((st) => (
                    <div
                      key={st.id}
                      className="rounded-[12px] bg-white/95 hairline px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#131B2A] truncate">
                          {st.judul}
                        </p>
                        <p className="text-[#5B677D] tnum">
                          {formatAngka(st.estimasiJamMin)}–
                          {formatAngka(st.estimasiJamMaks)} jam
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label="Hapus sub-tugas"
                        onClick={() =>
                          onUpdateTaskSubtasks(
                            task.id,
                            (task.subtugas ?? []).filter((x) => x.id !== st.id)
                          )
                        }
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[#5B677D] hover:text-[#7A1812] hover:bg-[#FBE4E1] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  ))}

                  <AppButton
                    tone="primary"
                    size="sm"
                    fullWidth
                    className="mt-1 h-9"
                    onClick={() => handlePlaceSubtasks(task)}
                  >
                    <CalendarPlus className="w-4 h-4" strokeWidth={1.5} />
                    Tempatkan ke slot kosong otomatis
                  </AppButton>
                </div>
              )}

              {needsSlot && (
                <div className="flex flex-col gap-2">
                  <div className="rounded-[12px] bg-[#FFF0D1] text-[#5C3700] px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium flex items-center gap-1.5">
                      <AlertTriangle
                        className="w-3.5 h-3.5 text-[#B4690E] shrink-0"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      Belum ada slot kerja
                    </span>
                    <button
                      type="button"
                      onClick={() => onScheduleTaskSlot(task)}
                      className="h-7 px-3 rounded-full bg-white border border-[#9A5B00]/25 text-[#131B2A] text-xs font-medium shrink-0 hover:bg-white/80 transition-colors"
                    >
                      Jadwalkan 1 slot
                    </button>
                  </div>

                  {(!task.subtugas || task.subtugas.length === 0) && (
                    <AppButton
                      tone="ai"
                      size="sm"
                      fullWidth
                      className="h-9"
                      isDisabled={isBreaking || isOffline}
                      onClick={() => handleBreakdownAI(task)}
                    >
                      {isBreaking
                        ? "Menyusun sub-tugas..."
                        : "Pecah jadi sub-tugas dengan AI"}
                    </AppButton>
                  )}
                </div>
              )}

              {!task.selesai && task.punyaSlotKerja && (
                <div className="rounded-[12px] bg-[#E3F3EA] text-[#124D31] px-3 py-2 text-xs font-medium inline-flex items-center gap-1.5">
                  <CheckCircle2
                    className="w-3.5 h-3.5 text-[#1E7A4F]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  Sudah memiliki slot kerja di kalender
                </div>
              )}
            </GlassCard>
          );
        })}
      </section>
    </div>
  );
}
