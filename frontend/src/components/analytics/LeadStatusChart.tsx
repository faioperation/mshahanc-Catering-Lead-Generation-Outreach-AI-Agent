"use client";

import React, { useState, useMemo } from "react";
import { Lead } from "@/types";
import { Info } from "lucide-react";

interface LeadStatusChartProps {
  leads: Lead[];
}

interface StatusConfig {
  label: string;
  color: string; // Tailwind stroke/fill class
  colorHex: string;
  textColor: string;
  bgColor: string;
  desc: string;
}

const STATUS_CONFIGS: Record<string, StatusConfig> = {
  DISCOVERED: {
    label: "Discovered",
    color: "stroke-slate-400 dark:stroke-slate-500",
    colorHex: "#94a3b8",
    textColor: "text-slate-600 dark:text-slate-400",
    bgColor: "bg-slate-500/10",
    desc: "Newly scraped raw contacts waiting for qualification.",
  },
  QUALIFIED: {
    label: "Qualified",
    color: "stroke-teal-400 dark:stroke-teal-500",
    colorHex: "#2dd4bf",
    textColor: "text-teal-600 dark:text-teal-400",
    bgColor: "bg-teal-500/10",
    desc: "Businesses that fit targeting criteria and are ready for campaigns.",
  },
  REVIEW_REQUIRED: {
    label: "Needs Review",
    color: "stroke-amber-400 dark:stroke-amber-500",
    colorHex: "#fbbf24",
    textColor: "text-amber-600 dark:text-amber-400",
    bgColor: "bg-amber-500/10",
    desc: "Leads with qualification scores close to threshold requiring admin review.",
  },
  REJECTED: {
    label: "Rejected",
    color: "stroke-rose-400 dark:stroke-rose-500",
    colorHex: "#f43f5e",
    textColor: "text-rose-600 dark:text-rose-400",
    bgColor: "bg-rose-500/10",
    desc: "Leads checked and filtered out as irrelevant to catering service.",
  },
  CONTACTED: {
    label: "Contacted",
    color: "stroke-purple-400 dark:stroke-purple-500",
    colorHex: "#c084fc",
    textColor: "text-purple-600 dark:text-purple-400",
    bgColor: "bg-purple-500/10",
    desc: "Initial outreach message sent. Awaiting response.",
  },
  INTERESTED: {
    label: "Interested",
    color: "stroke-pink-400 dark:stroke-pink-500",
    colorHex: "#f472b6",
    textColor: "text-pink-600 dark:text-pink-400",
    bgColor: "bg-pink-500/10",
    desc: "Lead replied positively to outreach and requested info/pricing.",
  },
  MEETING_REQUESTED: {
    label: "Meeting Set",
    color: "stroke-indigo-400 dark:stroke-indigo-500",
    colorHex: "#818cf8",
    textColor: "text-indigo-600 dark:text-indigo-400",
    bgColor: "bg-indigo-500/10",
    desc: "Catering consult or taste-test meeting scheduled.",
  },
  BOOKED: {
    label: "Booked",
    color: "stroke-emerald-400 dark:stroke-emerald-500",
    colorHex: "#34d399",
    textColor: "text-emerald-600 dark:text-emerald-400",
    bgColor: "bg-emerald-500/10",
    desc: "Deposit paid and event catering booking confirmed.",
  },
  CLOSED_WON: {
    label: "Won",
    color: "stroke-green-400 dark:stroke-green-500",
    colorHex: "#4ade80",
    textColor: "text-green-600 dark:text-green-400",
    bgColor: "bg-green-500/10",
    desc: "Catering contract signed, fully paid, and completed.",
  },
  CLOSED_LOST: {
    label: "Lost",
    color: "stroke-orange-400 dark:stroke-orange-500",
    colorHex: "#fb923c",
    textColor: "text-orange-600 dark:text-orange-400",
    bgColor: "bg-orange-500/10",
    desc: "Lead rejected proposal, booked alternative option, or went cold.",
  },
};

export function LeadStatusChart({ leads }: LeadStatusChartProps) {
  const [hoveredStatus, setHoveredStatus] = useState<string | null>(null);

  // Compute status counts
  const data = useMemo(() => {
    const counts: Record<string, number> = {};
    Object.keys(STATUS_CONFIGS).forEach((k) => {
      counts[k] = 0;
    });

    leads.forEach((l) => {
      if (counts[l.status] !== undefined) {
        counts[l.status]++;
      }
    });

    const total = leads.length;

    // Filter out statuses with 0 counts to avoid empty segments in donut
    return Object.entries(counts)
      .map(([status, value]) => {
        const pct = total > 0 ? (value / total) * 100 : 0;
        return {
          status,
          value,
          percentage: pct,
          config: STATUS_CONFIGS[status],
        };
      })
      .filter((item) => item.value > 0);
  }, [leads]);

  const totalLeads = leads.length;

  // Donut geometry constants
  const size = 200;
  const radius = 70;
  const strokeWidth = 16;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  // Accumulate percentages to calculate stroke offsets
  const segments = useMemo(() => {
    let accumulatedPct = 0;
    return data.map((item) => {
      const strokeLength = (item.percentage / 100) * circumference;
      const strokeOffset = circumference - strokeLength + (accumulatedPct / 100) * circumference;
      accumulatedPct += item.percentage;

      return {
        ...item,
        strokeLength,
        strokeOffset,
      };
    });
  }, [data, circumference]);

  // Status to focus on (either hovered or the largest if nothing hovered)
  const activeItem = useMemo(() => {
    if (hoveredStatus) {
      return segments.find((s) => s.status === hoveredStatus) || null;
    }
    // Default to the first one with values
    return segments.length > 0 ? segments[0] : null;
  }, [hoveredStatus, segments]);

  return (
    <div className="rounded-xl border border-border/40 bg-card p-6 shadow-sm flex flex-col md:flex-row gap-6 items-center">
      {/* Chart Section */}
      <div className="relative w-[200px] h-[200px] shrink-0">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Background Ring */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="transparent"
            stroke="var(--border)"
            strokeWidth={strokeWidth - 4}
            className="opacity-20"
          />

          {/* Foreground Segments */}
          {segments.map((seg) => {
            const isActive = activeItem?.status === seg.status;
            return (
              <circle
                key={seg.status}
                cx={center}
                cy={center}
                r={radius}
                fill="transparent"
                strokeDasharray={`${seg.strokeLength} ${circumference - seg.strokeLength}`}
                strokeDashoffset={-((circumference - seg.strokeOffset) % circumference)}
                strokeWidth={isActive ? strokeWidth + 4 : strokeWidth}
                className={`transition-all duration-300 ease-in-out cursor-pointer ${seg.config.color}`}
                transform={`rotate(-90 ${center} ${center})`}
                onMouseEnter={() => setHoveredStatus(seg.status)}
                onMouseLeave={() => setHoveredStatus(null)}
              />
            );
          })}
        </svg>

        {/* Center Text Panel */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4 pointer-events-none">
          {totalLeads === 0 ? (
            <>
              <span className="text-2xl font-bold text-foreground">0</span>
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Leads</span>
            </>
          ) : activeItem ? (
            <>
              <span className="text-2xl font-bold tracking-tight text-foreground transition-all duration-200">
                {activeItem.value}
              </span>
              <span className={`text-[10px] uppercase font-bold tracking-wider ${activeItem.config.textColor}`}>
                {activeItem.config.label}
              </span>
              <span className="text-[10px] text-muted-foreground font-semibold mt-0.5">
                {Math.round(activeItem.percentage)}% of total
              </span>
            </>
          ) : (
            <>
              <span className="text-3xl font-extrabold text-foreground">{totalLeads}</span>
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Total Leads</span>
            </>
          )}
        </div>
      </div>

      {/* Legend & Details */}
      <div className="flex-1 w-full space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-1.5">
            Status Distribution
          </h3>
          <p className="text-xs text-muted-foreground">
            Breakdown of {totalLeads} lead(s) current pipeline status
          </p>
        </div>

        {totalLeads === 0 ? (
          <div className="text-xs text-muted-foreground italic py-4">No leads found in database.</div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2">
              {segments.map((seg) => {
                const isActive = activeItem?.status === seg.status;
                return (
                  <button
                    key={seg.status}
                    className={`flex items-center gap-2 p-1.5 rounded-lg border text-left transition-all duration-200 ${
                      isActive
                        ? "bg-muted border-border/80 text-foreground"
                        : "bg-transparent border-transparent text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                    }`}
                    onMouseEnter={() => setHoveredStatus(seg.status)}
                    onMouseLeave={() => setHoveredStatus(null)}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: seg.config.colorHex }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 text-[11px] font-semibold leading-none">
                        <span className="truncate">{seg.config.label}</span>
                        <span>{seg.value}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected item description card */}
            {activeItem && (
              <div className="p-3 rounded-lg border border-border/30 bg-muted/20 dark:bg-muted/5 flex gap-2 items-start transition-all duration-300">
                <Info className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
                <p className="text-[11px] font-medium leading-normal text-muted-foreground">
                  {activeItem.config.desc}
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
