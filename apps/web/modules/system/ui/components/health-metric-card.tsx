"use client";

import type { ReactNode } from "react";

export interface HealthMetricRow {
  label: string;
  value: ReactNode;
  valueClassName?: string;
}

interface HealthMetricCardProps {
  icon: ReactNode;
  title: string;
  subtitle: string;
  rows: HealthMetricRow[];
}

export function HealthMetricCard({ icon, title, subtitle, rows }: HealthMetricCardProps) {
  return (
    <div className="flex flex-col gap-5 rounded-xl border border-border bg-card p-6 shadow-xs">
      <div className="flex items-center gap-3.5 border-b border-border pb-3.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-accent-soft text-accent-text">
          {icon}
        </div>
        <div>
          <h3 className="text-[0.95rem] font-bold text-foreground">{title}</h3>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-3 text-[0.82rem]">
            <span className="font-medium text-dim">{row.label}</span>
            <span
              className={`text-right font-mono text-[0.78rem] font-semibold ${
                row.valueClassName || "text-foreground"
              }`}
            >
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
