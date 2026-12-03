"use client";

import React from "react";
import { Bell } from "lucide-react";
import type { TaskItem } from "@/lib/engine/types";
import { formatTanggalPendek } from "@/lib/engine/rules";
import { AppButton } from "@/ui";

interface ProactiveDeadlineBannerProps {
  task: TaskItem;
  variant?: "calendar" | "tasks";
  onSchedule: (task: TaskItem) => void;
  onAction: (taskId: string, action: "ditunda" | "diabaikan") => void;
}

/** Shared proactive <48h deadline alert banner (used in CalendarPage and TasksPage) */
export function ProactiveDeadlineBanner({
  task,
  variant = "calendar",
  onSchedule,
  onAction,
}: ProactiveDeadlineBannerProps) {
  return (
    <div className="rounded-[18px] bg-[#FFF0D1]/88 backdrop-blur-md border border-[#9A5B00]/20 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-subtle">
      <div className="flex items-start sm:items-center gap-2.5 text-sm text-[#5C3700]">
        <Bell
          className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-[#9A5B00]"
          strokeWidth={1.6}
          aria-hidden="true"
        />
        <p className="leading-[1.45]">
          <span className="font-semibold">{task.judul}</span>{" "}
          {variant === "tasks"
            ? `jatuh tempo dalam 48 jam (${formatTanggalPendek(
                task.deadlineTanggal
              )}) tanpa slot kerja`
            : `jatuh tempo ${formatTanggalPendek(
                task.deadlineTanggal
              )} dan belum memiliki slot kerja`}
        </p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <AppButton tone="primary" size="sm" onClick={() => onSchedule(task)}>
          Jadwalkan slot
        </AppButton>
        <button
          type="button"
          onClick={() => onAction(task.id, "ditunda")}
          className="h-8 px-3 rounded-full bg-white/85 border border-[#9A5B00]/25 text-[#5C3700] text-xs font-medium hover:bg-white transition-colors"
        >
          Tunda
        </button>
        <button
          type="button"
          onClick={() => onAction(task.id, "diabaikan")}
          className="h-8 px-2 text-xs text-[#5C3700] hover:underline"
        >
          Abaikan
        </button>
      </div>
    </div>
  );
}
