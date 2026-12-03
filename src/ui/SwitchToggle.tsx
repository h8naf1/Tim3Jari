"use client";

import React from "react";
import { Switch } from "@heroui/react";

export interface SwitchToggleProps {
  label: string;
  isSelected: boolean;
  onChange: (selected: boolean) => void;
  className?: string;
}

/** HeroUI v3 <Switch> wrapper for settings toggles */
export function SwitchToggle({
  label,
  isSelected,
  onChange,
  className = "",
}: SwitchToggleProps) {
  return (
    <Switch
      isSelected={isSelected}
      onChange={onChange}
      size="sm"
      className={`w-full flex items-center justify-between gap-3 rounded-[12px] bg-white/95 px-3.5 py-2.5 hairline cursor-pointer ${className}`.trim()}
    >
      <Switch.Content className="text-xs font-medium text-[#131B2A]">
        {label}
      </Switch.Content>
      <Switch.Control className="shrink-0">
        <Switch.Thumb />
      </Switch.Control>
    </Switch>
  );
}
