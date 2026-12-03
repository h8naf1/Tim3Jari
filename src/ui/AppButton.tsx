"use client";

import React from "react";
import { Button } from "@heroui/react";

export type AppButtonTone =
  | "primary"
  | "glass"
  | "ai"
  | "danger"
  | "danger-soft"
  | "ghost";

export interface AppButtonProps {
  children: React.ReactNode;
  tone?: AppButtonTone;
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
  isIconOnly?: boolean;
  isDisabled?: boolean;
  type?: "button" | "submit" | "reset";
  className?: string;
  "aria-label"?: string;
  "aria-expanded"?: boolean;
  onClick?: () => void;
}

/**
 * HeroUI v3 <Button> wrapper harmonized with our Serene Sky-Glass tokens.
 * Eliminates repetitive button styling across all pages and sheets while keeping
 * React Aria keyboard/focus/press accessibility built in.
 */
export function AppButton({
  children,
  tone = "primary",
  size = "md",
  fullWidth = false,
  isIconOnly = false,
  isDisabled = false,
  type = "button",
  className = "",
  onClick,
  ...aria
}: AppButtonProps) {
  const heroVariant =
    tone === "primary"
      ? "primary"
      : tone === "danger"
      ? "danger"
      : tone === "danger-soft"
      ? "danger-soft"
      : tone === "ghost"
      ? "ghost"
      : "secondary";

  const toneCls =
    tone === "primary"
      ? "bg-[#2457D6] hover:bg-[#1C48B8] text-white shadow-subtle"
      : tone === "glass"
      ? "glass-pill hover:bg-white/95 text-[#131B2A] hover:border-[#2457D6]/28"
      : tone === "ai"
      ? "bg-[#EFE9FD]/90 hover:bg-[#E5DCFC] border border-[#6740D0]/22 text-[#35208A]"
      : tone === "danger"
      ? "bg-[#C9342B] hover:bg-[#AD261F] text-white"
      : tone === "danger-soft"
      ? "bg-[#FBE4E1] hover:bg-[#F7D3CE] text-[#7A1812]"
      : "bg-transparent hover:bg-[#131B2A]/[0.06] text-[#445066] hover:text-[#131B2A]";

  const sizeCls = isIconOnly
    ? size === "sm"
      ? "w-8 h-8 min-w-8 p-0"
      : size === "lg"
      ? "w-12 h-12 min-w-12 p-0"
      : "w-9 h-9 min-w-9 p-0"
    : size === "sm"
    ? "h-8 px-3 text-xs"
    : size === "lg"
    ? "h-11 px-5 text-sm"
    : "h-10 px-4 text-sm";

  return (
    <Button
      type={type}
      variant={heroVariant}
      size={size}
      fullWidth={fullWidth}
      isIconOnly={isIconOnly}
      isDisabled={isDisabled}
      onPress={onClick}
      aria-label={aria["aria-label"]}
      aria-expanded={aria["aria-expanded"]}
      className={`rounded-full font-medium inline-flex items-center justify-center gap-1.5 transition-[background-color,border-color,color,box-shadow,transform] duration-150 active:scale-[0.98] disabled:opacity-45 ${toneCls} ${sizeCls} ${
        fullWidth ? "w-full" : ""
      } ${className}`.trim()}
    >
      {children}
    </Button>
  );
}
