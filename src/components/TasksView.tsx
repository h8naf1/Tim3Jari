"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Bell,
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
import { diffDays, formatTanggalPendek } from "@/lib/engine/rules";
import { autoPlaceSubTasks } from "@/lib/engine/ics-and-scheduler";
import { AITag } from "@/components/ui/Badges";

interface TasksViewProps {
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

export function TasksView({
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
}: TasksViewProps) {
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
    <div className="flex flex-col gap-6 px-4 sm:px-6 lg:px-8 pb-28 lg:pb-12">
      <header className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] lg:text-[28px] font-medium leading-[1.2] tracking-[-0.02em] text-[#18181B]">
            Tugas dan deadline
          </h1>
          <p className="mt-1 text-sm text-[#52525B]">
            <span className="font-mono-num">{pendingCount}</span> tugas aktif ·{" "}
            <span className="font-mono-num">{unscheduledCount}</span> belum
            memiliki slot kerja
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewForm((v) => !v)}
          className="h-10 px-4 rounded-[8px] bg-[#18181B] text-white text-sm font-medium inline-flex items-center gap-1.5 hover:bg-[#27272A] transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
          Tambah tugas
        </button>
      </header>

      {/* Proactive Alert */}
      {proactiveAlerts.length > 0 && (
        <section className="rounded-[12px] bg-[#FEF3DC] border border-[#B45309]/20 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 text-sm text-[#713F12]">
            <Bell
              className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5 sm:mt-0"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <p>
              <span className="font-medium">{proactiveAlerts[0].judul}</span>{" "}
              jatuh tempo dalam 48 jam (
              {formatTanggalPendek(proactiveAlerts[0].deadlineTanggal)}) tanpa
              slot kerja
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onScheduleTaskSlot(proactiveAlerts[0])}
              className="h-8 px-3 rounded-[8px] bg-[#18181B] text-white text-xs font-medium"
            >
              Jadwalkan slot
            </button>
            <button
              type="button"
              onClick={() =>
                onTaskReminderAction(proactiveAlerts[0].id, "ditunda")
              }
              className="h-8 px-3 rounded-[8px] bg-white border border-[#B45309]/25 text-[#713F12] text-xs font-medium"
            >
              Tunda
            </button>
            <button
              type="button"
              onClick={() =>
                onTaskReminderAction(proactiveAlerts[0].id, "diabaikan")
              }
              className="h-8 px-2 text-xs text-[#713F12] hover:underline"
            >
              Abaikan
            </button>
          </div>
        </section>
      )}

      {/* New Task Form */}
      {showNewForm && (
        <section className="bg-white rounded-[12px] border border-[#2457D6]/40 shadow-subtle p-5 flex flex-col gap-3 max-w-[600px]">
          <h2 className="text-[15px] font-medium text-[#18181B]">
            Tugas baru
          </h2>
          <input
            type="text"
            value={newJudul}
            onChange={(e) => setNewJudul(e.target.value)}
            placeholder="Judul tugas, misal: Makalah Analisis Sistem"
            className="w-full h-11 rounded-[8px] border border-[#C7C4BC] px-3 text-base sm:text-sm text-[#18181B]"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              value={newMatkul}
              onChange={(e) => setNewMatkul(e.target.value)}
              placeholder="Mata kuliah"
              className="h-11 rounded-[8px] border border-[#C7C4BC] px-3 text-base sm:text-sm text-[#18181B]"
            />
            <select
              value={newDeadline}
              onChange={(e) => setNewDeadline(e.target.value)}
              className="h-11 rounded-[8px] border border-[#C7C4BC] px-3 text-sm bg-white text-[#18181B]"
            >
              {weekDates.map((d) => (
                <option key={d} value={d}>
                  {formatTanggalPendek(d)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between text-xs text-[#52525B]">
            <span className="font-mono-num">
              Estimasi {newEstMax - 1}–{newEstMax} jam
            </span>
            <div className="flex gap-1.5">
              {[2, 4, 6].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setNewEstMax(h)}
                  className={`h-8 px-3 rounded-[6px] border font-mono-num ${
                    newEstMax === h
                      ? "bg-[#EDF2FD] border-[#2457D6] text-[#163A91] font-medium"
                      : "bg-white border-[rgba(24,24,27,0.1)] text-[#52525B]"
                  }`}
                >
                  {h} jam
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleCreateTask}
              className="h-10 px-4 rounded-[8px] bg-[#2457D6] text-white text-sm font-medium"
            >
              Simpan tugas
            </button>
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="h-10 px-4 rounded-[8px] bg-white border border-[#C7C4BC] text-[#18181B] text-sm font-medium"
            >
              Batal
            </button>
          </div>
        </section>
      )}

      {breakError && (
        <div className="rounded-[10px] bg-[#FDE8E8] text-[#7F1D1D] px-4 py-3 text-xs font-medium">
          {breakError}
        </div>
      )}

      {/* Task Cards Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {tasks.map((task) => {
          const daysLeft = diffDays(todayDate, task.deadlineTanggal);
          const needsSlot = !task.selesai && !task.punyaSlotKerja;
          const isBreaking = breakingTaskId === task.id;

          return (
            <div
              key={task.id}
              className="bg-white rounded-[12px] hairline shadow-subtle p-5 flex flex-col gap-3.5"
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => onToggleTaskDone(task.id)}
                  aria-label={
                    task.selesai ? "Tandai belum selesai" : "Tandai selesai"
                  }
                  className="w-8 h-8 -ml-1 -mt-1 rounded-[8px] flex items-center justify-center shrink-0 hover:bg-[#F7F6F3] transition-colors"
                >
                  {task.selesai ? (
                    <CheckCircle2
                      className="w-5 h-5 text-[#16A34A]"
                      strokeWidth={1.75}
                    />
                  ) : (
                    <Circle
                      className="w-5 h-5 text-[#A1A1AA]"
                      strokeWidth={1.5}
                    />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#52525B]">
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-[#A22D71]"
                        aria-hidden="true"
                      />
                      {task.mataKuliah}
                    </span>
                    <span className="text-xs font-mono-num text-[#71717A]">
                      {task.estimasiJamMin}–{task.estimasiJamMaks} jam
                    </span>
                  </div>

                  <h2
                    className={`mt-1 text-[15px] font-medium ${
                      task.selesai
                        ? "line-through text-[#71717A]"
                        : "text-[#18181B]"
                    }`}
                  >
                    {task.judul}
                  </h2>

                  <p className="mt-1.5 text-xs text-[#71717A] inline-flex items-center gap-1.5 font-mono-num">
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
                      <span className="text-[#18181B] font-medium">
                        · {daysLeft === 0 ? "hari ini" : `${daysLeft} hari lagi`}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {/* Sub-tasks AI Breakdown */}
              {!task.selesai && task.subtugas && task.subtugas.length > 0 && (
                <div className="rounded-[10px] bg-[#F5F2FC] border border-[#5B38C4]/20 p-3.5 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <AITag text="Sub-tugas perkiraan" />
                    <span className="text-xs text-[#462B99]/80">
                      Dapat dihapus sebelum dijadwalkan
                    </span>
                  </div>

                  {task.subtugas.map((st) => (
                    <div
                      key={st.id}
                      className="rounded-[8px] bg-white hairline px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#18181B] truncate">
                          {st.judul}
                        </p>
                        <p className="text-[#71717A] font-mono-num">
                          {st.estimasiJamMin}–{st.estimasiJamMaks} jam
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
                        className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[#71717A] hover:text-[#7F1D1D] hover:bg-[#FDE8E8] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => handlePlaceSubtasks(task)}
                    className="mt-1 h-9 rounded-[8px] bg-[#2457D6] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5"
                  >
                    <CalendarPlus className="w-4 h-4" strokeWidth={1.5} />
                    Tempatkan ke slot kosong otomatis
                  </button>
                </div>
              )}

              {needsSlot && (
                <div className="flex flex-col gap-2">
                  <div className="rounded-[8px] bg-[#FEF3DC] text-[#713F12] px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium flex items-center gap-1.5">
                      <AlertTriangle
                        className="w-3.5 h-3.5 text-[#B45309] shrink-0"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      Belum ada slot kerja
                    </span>
                    <button
                      type="button"
                      onClick={() => onScheduleTaskSlot(task)}
                      className="h-7 px-2.5 rounded-[6px] bg-white border border-[#B45309]/25 text-[#18181B] text-xs font-medium shrink-0"
                    >
                      Jadwalkan 1 slot
                    </button>
                  </div>

                  {(!task.subtugas || task.subtugas.length === 0) && (
                    <button
                      type="button"
                      disabled={isBreaking || isOffline}
                      onClick={() => handleBreakdownAI(task)}
                      className="h-9 rounded-[8px] bg-[#F5F2FC] border border-[#5B38C4]/20 text-[#462B99] text-xs font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <span>
                        {isBreaking
                          ? "Menyusun sub-tugas..."
                          : "Pecah jadi sub-tugas dengan AI"}
                      </span>
                    </button>
                  )}
                </div>
              )}

              {!task.selesai && task.punyaSlotKerja && (
                <div className="rounded-[8px] bg-[#E7F4EC] text-[#14532D] px-3 py-2 text-xs font-medium inline-flex items-center gap-1.5">
                  <CheckCircle2
                    className="w-3.5 h-3.5 text-[#16A34A]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  Sudah memiliki slot kerja di kalender
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
