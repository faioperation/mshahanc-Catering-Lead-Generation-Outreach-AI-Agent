"use client";

import React, { useMemo } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { KpiCard } from "@/components/shared/KpiCard";
import { useStats } from "@/hooks/useStats";
import { useLeads } from "@/hooks/useLeads";
import { useCampaigns } from "@/hooks/useCampaigns";
import { useOutreachMessages } from "@/hooks/useOutreach";

import { LeadStatusChart } from "@/components/analytics/LeadStatusChart";
import { LeadTimelineChart } from "@/components/analytics/LeadTimelineChart";
import { LeadScoreDistribution } from "@/components/analytics/LeadScoreDistribution";
import { CampaignPerformance } from "@/components/analytics/CampaignPerformance";

import {
  Users,
  Target,
  MailCheck,
  Award,
  Download,
  Loader2,
  AlertCircle,
  FileSpreadsheet
} from "lucide-react";

export default function AnalyticsPage() {
  // 1. Fetch live data using TanStack Query hooks
  const { data: stats, isLoading: statsLoading, isError: statsError } = useStats();
  const { data: allLeads = [], isLoading: leadsLoading } = useLeads({ limit: 1000 });
  const { data: campaigns = [], isLoading: campaignsLoading } = useCampaigns();
  const { data: messages = [], isLoading: messagesLoading } = useOutreachMessages({ limit: 1000 });

  const isLoading = statsLoading || leadsLoading || campaignsLoading || messagesLoading;
  const isError = statsError;

  // 2. Compute live analytical metrics client-side
  const metrics = useMemo(() => {
    const totalLeads = allLeads.length;

    // Evaluated leads = qualified + rejected + review_required + contacted + interested + meeting + booked + won + lost
    const evaluatedLeads = allLeads.filter(
      (l) => l.status !== "DISCOVERED"
    );
    const totalEvaluated = evaluatedLeads.length;

    // Qualified leads = total evaluated - rejected - review_required
    const qualifiedLeads = evaluatedLeads.filter(
      (l) => l.status !== "REJECTED" && l.status !== "REVIEW_REQUIRED"
    );
    const qualificationRate =
      totalEvaluated > 0 ? Math.round((qualifiedLeads.length / totalEvaluated) * 100) : 0;

    // Email stats
    const sentMessages = messages.filter(
      (m) => m.status === "sent" || m.status === "replied"
    );
    const repliedMessages = messages.filter((m) => m.status === "replied");
    const responseRate =
      sentMessages.length > 0 ? Math.round((repliedMessages.length / sentMessages.length) * 100) : 0;

    // Pipeline / bookings conversion rate (Booked + Won out of total contacted leads)
    const pipelineLeads = allLeads.filter((l) =>
      ["CONTACTED", "INTERESTED", "MEETING_REQUESTED", "BOOKED", "CLOSED_WON", "CLOSED_LOST"].includes(l.status)
    );
    const bookedLeads = allLeads.filter((l) =>
      ["BOOKED", "CLOSED_WON"].includes(l.status)
    );
    const bookingRate =
      pipelineLeads.length > 0 ? Math.round((bookedLeads.length / pipelineLeads.length) * 100) : 0;

    return {
      totalLeads,
      qualificationRate,
      responseRate,
      bookingRate,
    };
  }, [allLeads, messages]);

  // 3. Client-side CSV download exporter
  const handleExport = () => {
    if (allLeads.length === 0) return;

    const headers = [
      "Lead ID",
      "Business Name",
      "Business Type",
      "Email",
      "Phone",
      "Status",
      "Score",
      "Created At"
    ];

    const rows = allLeads.map((lead) => [
      lead.id,
      `"${lead.name.replace(/"/g, '""')}"`,
      `"${(lead.business_type || "Catering Lead").replace(/"/g, '""')}"`,
      lead.email || "",
      lead.phone_number || "",
      lead.status,
      lead.lead_score ?? "",
      lead.created_at
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `catering_outreach_report_${new Date().toISOString().split("T")[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Outreach Analytics"
          description="Review performance metrics, email response statistics, and event conversions."
        />
        <div className="py-24 flex flex-col items-center justify-center text-muted-foreground gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-accent" />
          <p className="text-sm font-semibold">Compiling real-time aggregates...</p>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Outreach Analytics"
          description="Review performance metrics, email response statistics, and event conversions."
        />
        <div className="py-24 flex flex-col items-center justify-center text-destructive gap-3">
          <AlertCircle className="w-10 h-10" />
          <p className="text-sm font-semibold">Failed to fetch platform metrics</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Outreach Analytics"
        description="Review performance metrics, email response statistics, and event conversions."
      >
        <button
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent text-white hover:bg-accent/90 text-xs font-semibold shadow-sm transition-all duration-200 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export System Report
        </button>
      </PageHeader>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Leads"
          value={metrics.totalLeads}
          icon={Users}
          description="Aggregate contacts discovered"
        />
        <KpiCard
          title="Qualification Rate"
          value={`${metrics.qualificationRate}%`}
          icon={Target}
          description="Qualified / Evaluated contacts"
          trend={
            metrics.qualificationRate > 50
              ? { value: `${metrics.qualificationRate}%`, type: "up" }
              : undefined
          }
        />
        <KpiCard
          title="Response Rate"
          value={`${metrics.responseRate}%`}
          icon={MailCheck}
          description="Replies out of emails sent"
          trend={
            metrics.responseRate > 15
              ? { value: `${metrics.responseRate}%`, type: "up" }
              : undefined
          }
        />
        <KpiCard
          title="Booking/Win Rate"
          value={`${metrics.bookingRate}%`}
          icon={Award}
          description="Confirmed deals from pipeline"
          trend={
            metrics.bookingRate > 10
              ? { value: `${metrics.bookingRate}%`, type: "up" }
              : undefined
          }
        />
      </div>

      {/* Grid: Donut + Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <LeadStatusChart leads={allLeads} />
        <LeadTimelineChart leads={allLeads} />
      </div>

      {/* Grid: Lead Score Distribution */}
      <LeadScoreDistribution leads={allLeads} />

      {/* Campaign Performance Summary */}
      <CampaignPerformance
        campaigns={campaigns}
        messages={messages}
        leads={allLeads}
      />
    </div>
  );
}
