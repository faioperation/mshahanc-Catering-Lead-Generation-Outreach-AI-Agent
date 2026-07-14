"use client";

import React, { useMemo } from "react";
import { Lead } from "@/types";
import {
  Phone,
  MessageSquare,
  CalendarCheck,
  Trophy,
  XCircle,
  ChevronRight,
} from "lucide-react";

interface PipelineFunnelProps {
  leads: Lead[];
}

interface FunnelStage {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  barColor: string;
  textColor: string;
}

const FUNNEL_STAGES: FunnelStage[] = [
  {
    id: "CONTACTED",
    label: "Contacted",
    icon: Phone,
    color: "bg-purple-500",
    barColor: "bg-purple-500/20",
    textColor: "text-purple-600 dark:text-purple-400",
  },
  {
    id: "INTERESTED",
    label: "Interested",
    icon: MessageSquare,
    color: "bg-pink-500",
    barColor: "bg-pink-500/20",
    textColor: "text-pink-600 dark:text-pink-400",
  },
  {
    id: "MEETING_REQUESTED",
    label: "Meetings",
    icon: CalendarCheck,
    color: "bg-indigo-500",
    barColor: "bg-indigo-500/20",
    textColor: "text-indigo-600 dark:text-indigo-400",
  },
  {
    id: "BOOKED",
    label: "Booked",
    icon: Trophy,
    color: "bg-teal-500",
    barColor: "bg-teal-500/20",
    textColor: "text-teal-600 dark:text-teal-400",
  },
  {
    id: "CLOSED_WON",
    label: "Won",
    icon: Trophy,
    color: "bg-green-500",
    barColor: "bg-green-500/20",
    textColor: "text-green-600 dark:text-green-400",
  },
  {
    id: "CLOSED_LOST",
    label: "Lost",
    icon: XCircle,
    color: "bg-rose-500",
    barColor: "bg-rose-500/20",
    textColor: "text-rose-600 dark:text-rose-400",
  },
];

export function PipelineFunnel({ leads }: PipelineFunnelProps) {
  const stageCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const stage of FUNNEL_STAGES) {
      counts[stage.id] = 0;
    }
    for (const lead of leads) {
      if (counts[lead.status] !== undefined) {
        counts[lead.status]++;
      }
    }
    return counts;
  }, [leads]);

  const maxCount = useMemo(
    () => Math.max(...Object.values(stageCounts), 1),
    [stageCounts]
  );

  return (
    <div className="rounded-xl border border-border/40 bg-card p-5 shadow-sm">
      <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-4">
        Pipeline Funnel
      </h3>
      <div className="space-y-3">
        {FUNNEL_STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          const count = stageCounts[stage.id] ?? 0;
          const percentage = maxCount > 0 ? (count / maxCount) * 100 : 0;

          return (
            <div key={stage.id} className="group">
              <div className="flex items-center gap-3">
                {/* Icon */}
                <div className={`p-1.5 rounded-lg ${stage.barColor} shrink-0`}>
                  <Icon className={`w-3.5 h-3.5 ${stage.textColor}`} />
                </div>

                {/* Label + bar */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-foreground/80">
                      {stage.label}
                    </span>
                    <span className={`text-xs font-bold ${stage.textColor}`}>
                      {count}
                    </span>
                  </div>
                  <div className={`h-2 rounded-full ${stage.barColor} overflow-hidden`}>
                    <div
                      className={`h-full rounded-full ${stage.color} transition-all duration-700 ease-out`}
                      style={{ width: `${Math.max(percentage, count > 0 ? 4 : 0)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Connector */}
              {idx < FUNNEL_STAGES.length - 1 && (
                <div className="flex justify-center py-0.5">
                  <ChevronRight className="w-3 h-3 text-muted-foreground/20 rotate-90" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
