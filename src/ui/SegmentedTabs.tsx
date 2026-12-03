"use client";

import React from "react";
import { Tabs } from "@heroui/react";

export interface SegmentedTabItem<T extends string> {
  id: T;
  label: string;
}

export interface SegmentedTabsProps<T extends string> {
  ariaLabel: string;
  items: ReadonlyArray<SegmentedTabItem<T>>;
  value: T;
  onChange: (next: T) => void;
  size?: "sm" | "md";
  className?: string;
}

/**
 * HeroUI v3 <Tabs> wrapper styled as an iOS frosted-glass segmented pill control.
 * Replaces 4 separate hand-coded tab bars with unified React Aria keyboard navigation.
 */
export function SegmentedTabs<T extends string>({
  ariaLabel,
  items,
  value,
  onChange,
  size = "md",
  className = "",
}: SegmentedTabsProps<T>) {
  const heightCls = size === "sm" ? "h-9 text-xs" : "h-10 text-sm";

  return (
    <Tabs
      selectedKey={value}
      onSelectionChange={(key) => onChange(String(key) as T)}
      className={`w-full ${className}`.trim()}
    >
      <Tabs.ListContainer>
        <Tabs.List
          aria-label={ariaLabel}
          className={`w-full grid rounded-full glass-track p-1 ${heightCls}`}
          style={{
            gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`,
          }}
        >
          {items.map((item) => (
            <Tabs.Tab
              key={item.id}
              id={item.id}
              className="relative z-10 h-full rounded-full font-medium text-[#445066] hover:text-[#131B2A] data-[selected=true]:text-[#131B2A] data-[selected=true]:font-semibold flex items-center justify-center transition-colors outline-none"
            >
              <Tabs.Indicator className="absolute inset-0 -z-10 rounded-full bg-white/95 shadow-subtle" />
              <span className="relative z-10 truncate px-2">{item.label}</span>
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </Tabs.ListContainer>
    </Tabs>
  );
}
