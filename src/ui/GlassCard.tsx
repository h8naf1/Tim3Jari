"use client";

import React from "react";

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "card" | "hero" | "subtle";
  padding?: "none" | "sm" | "md" | "lg";
}

/** Unified frosted-glass surface primitive (Serene Sky-Glass palette) */
export function GlassCard({
  variant = "card",
  padding = "md",
  className = "",
  children,
  ...rest
}: GlassCardProps) {
  const surfaceCls =
    variant === "hero"
      ? "glass-card rounded-[24px]"
      : variant === "subtle"
      ? "glass-subtle rounded-[16px]"
      : "glass-card rounded-[20px]";

  const padCls =
    padding === "none"
      ? ""
      : padding === "sm"
      ? "p-3.5 sm:p-4"
      : padding === "lg"
      ? "p-5 sm:p-6"
      : "p-4 sm:p-5";

  return (
    <div className={`${surfaceCls} ${padCls} ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}
