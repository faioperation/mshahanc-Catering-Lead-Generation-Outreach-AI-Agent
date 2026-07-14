"use client";

import React from "react";
import {
  Phone,
  MessageSquare,
  CalendarCheck,
  Trophy,
  Users,
  TrendingUp,
} from "lucide-react";
import { Lead } from "@/types";
import { KpiCard } from "@/components/shared/KpiCard";

interface PipelineMetricsProps {
  leads: Lead[];
  isLoading: boolean;
}

export function PipelineMetrics({ leads, isLoading }: PipelineMetricsProps) {
  const counts = React.useMemo(() => {
    const c = {
      contacted: 0,
      interested: 0,
      meeting_requested: 0,
      booked: 0,
      closed_won: 0,
      closed_lost: 0,
      total: 0,
    };
    for (const lead of leads) {
      const s = lead.status;
      if (s === "CONTACTED") c.contacted++;
      else if (s === "INTERESTED") c.interested++;
      else if (s === "MEETING_REQUESTED") c.meeting_requested++;
      else if (s === "BOOKED") c.booked++;
      else if (s === "CLOSED_WON") c.closed_won++;
      else if (s === "CLOSED_LOST") c.closed_lost++;
    }
    c.total = c.contacted + c.interested + c.meeting_requested + c.booked + c.closed_won + c.closed_lost;
    return c;
  }, [leads]);

  // Conversion rate: booked + closed_won out of total pipeline leads
  const conversionRate =
    counts.total > 0
      ? Math.round(((counts.booked + counts.closed_won) / counts.total) * 100)
      : 0;

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-border/40 bg-card p-5 animate-pulse">
            <div className="h-3 w-16 bg-muted rounded mb-3" />
            <div className="h-7 w-10 bg-muted rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
      <KpiCard
        title="In Pipeline"
        value={counts.total}
        icon={Users}
        description="Active leads in sales funnel"
      />
      <KpiCard
        title="Contacted"
        value={counts.contacted}
        icon={Phone}
        description="Awaiting response"
      />
      <KpiCard
        title="Interested"
        value={counts.interested}
        icon={MessageSquare}
        description="Expressed interest"
      />
      <KpiCard
        title="Meetings"
        value={counts.meeting_requested}
        icon={CalendarCheck}
        description="Meetings scheduled"
      />
      <KpiCard
        title="Booked"
        value={counts.booked + counts.closed_won}
        icon={Trophy}
        description="Confirmed bookings"
      />
      <KpiCard
        title="Conversion"
        value={`${conversionRate}%`}
        icon={TrendingUp}
        description="Pipeline → Booking rate"
        trend={
          conversionRate > 0
            ? { value: `${conversionRate}%`, type: "up" as const }
            : undefined
        }
      />
    </div>
  );
}
