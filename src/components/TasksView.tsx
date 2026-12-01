"use client";

import React from "react";
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  Circle,
  Clock,
} from "lucide-react";
import type { TaskItem } from "@/lib/engine/types";
import { diffDays, formatTanggalPendek } from "@/lib/engine/rules";

interface TasksViewProps {
  tasks: TaskItem[];
  todayDate: string;
  onToggleTaskDone: (id: string) => void;
  onScheduleTaskSlot: (task: TaskItem) => void;
}

export function TasksView({
  tasks,
  todayDate,
  onToggleTaskDone,
  onScheduleTaskSlot,
}: TasksViewProps) {
  const pendingCount = tasks.filter((t) => !t.selesai).length;
  const unscheduledUrgent = tasks.filter(
    (t) => !t.selesai && !t.punyaSlotKerja && diffDays(todayDate, t.deadlineTanggal) <= 3
  ).length;

  return (
    <div className="flex flex-col gap-4 px-4 pb-28">
      <header className="pt-1">
        <h1 className="font-heading text-[28px] font-extrabold leading-[1.2] tracking-[-0.015em] text-[#14181D]">
          Tugas &amp; deadline
        </h1>
        <p className="mt-1 text-sm text-[#586271]">
          Tugas ber-deadline dalam 48 jam tanpa slot kerja ikut menaikkan faktor
          tekanan (Q) pada skor harian.
        </p>
      </header>

      <section className="summary-sky rounded-[20px] p-4 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-[#3E4756]">
            Tugas belum selesai
          </p>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-heading text-[32px] font-extrabold text-[#14181D] tnum">
              {pendingCount}
            </span>
            <span className="text-sm text-[#3E4756]">deadline</span>
          </div>
        </div>
        {unscheduledUrgent > 0 ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF0D1] text-[#5C3700] px-3 py-1.5 text-xs font-semibold">
            <AlertTriangle className="w-3.5 h-3.5 text-[#8A5300]" />
            {unscheduledUrgent} belum ada slot kerja
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E3F3EA] text-[#124D31] px-3 py-1.5 text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#1E7A4F]" />
            Semua punya slot
          </span>
        )}
      </section>

      <section className="flex flex-col gap-3">
        {tasks.map((task) => {
          const daysLeft = diffDays(todayDate, task.deadlineTanggal);
          const needsSlot = !task.selesai && !task.punyaSlotKerja;

          return (
            <div
              key={task.id}
              className="bg-white rounded-[20px] border border-[#E2E6EC] p-4 flex flex-col gap-3"
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => onToggleTaskDone(task.id)}
                  aria-label={
                    task.selesai ? "Tandai belum selesai" : "Tandai selesai"
                  }
                  className="w-11 h-11 -ml-2 -mt-2 rounded-full flex items-center justify-center text-[#2457D6] shrink-0"
                >
                  {task.selesai ? (
                    <CheckCircle2 className="w-6 h-6 text-[#1E7A4F]" />
                  ) : (
                    <Circle className="w-6 h-6 text-[#7C8696]" />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#F8E3EE] text-[#14181D] px-2.5 py-0.5 text-xs font-semibold">
                      {task.mataKuliah}
                    </span>
                    <span className="text-xs font-semibold text-[#586271] tnum">
                      {task.estimasiJamMin}–{task.estimasiJamMaks} jam
                    </span>
                  </div>

                  <h2
                    className={`mt-1.5 text-base font-semibold ${
                      task.selesai
                        ? "line-through text-[#586271]"
                        : "text-[#14181D]"
                    }`}
                  >
                    {task.judul}
                  </h2>

                  <p className="mt-1 text-xs text-[#586271] inline-flex items-center gap-1 tnum">
                    <Clock className="w-3.5 h-3.5" />
                    Deadline: {formatTanggalPendek(task.deadlineTanggal)} pukul{" "}
                    {task.deadlineJam}
                    {daysLeft >= 0 && !task.selesai && (
                      <strong className="ml-1 text-[#14181D]">
                        ({daysLeft === 0 ? "Hari ini" : `${daysLeft} hari lagi`})
                      </strong>
                    )}
                  </p>
                </div>
              </div>

              {needsSlot && (
                <div className="rounded-[12px] bg-[#FFF0D1] text-[#5C3700] px-3 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-[#8A5300] shrink-0" />
                    Belum ada slot kerja (menambah faktor Q)
                  </span>
                  <button
                    type="button"
                    onClick={() => onScheduleTaskSlot(task)}
                    className="inline-flex items-center gap-1 rounded-full bg-white text-[#14181D] px-3 py-1.5 text-xs font-semibold shrink-0"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    Jadwalkan
                  </button>
                </div>
              )}

              {!task.selesai && task.punyaSlotKerja && (
                <div className="rounded-[12px] bg-[#E3F3EA] text-[#124D31] px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#1E7A4F]" />
                  Sudah punya slot kerja di kalender
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
