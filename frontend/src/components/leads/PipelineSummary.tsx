"use client";

import React from "react";
import {
  Search,
  Users,
  SkipForward,
  CheckCircle,
  AlertCircle,
  XCircle,
  MapPin,
} from "lucide-react";
import { DiscoverLeadsResponse, QualifyLeadsResponse } from "@/types";

interface PipelineSummaryProps {
  discovery: DiscoverLeadsResponse | null;
  qualification: QualifyLeadsResponse | null;
}

export function PipelineSummary({ discovery, qualification }: PipelineSummaryProps) {
  if (!discovery && !qualification) return null;

  const cards = [];

  if (discovery) {
    cards.push(
      { title: "Scanned", value: discovery.total_scanned, icon: Search, color: "text-blue-500", bg: "bg-blue-500/10", border: "border-blue-500/20" },
      { title: "Ingested", value: discovery.new_leads_ingested, icon: Users, color: "text-accent", bg: "bg-accent/10", border: "border-accent/20" },
      { title: "Duplicates Skipped", value: discovery.duplicates_skipped, icon: SkipForward, color: "text-muted-foreground", bg: "bg-muted/30", border: "border-border/20" },
    );
  }

  if (qualification) {
    cards.push(
      { title: "Qualified", value: qualification.qualified, icon: CheckCircle, color: "text-success", bg: "bg-success/10", border: "border-success/20" },
      { title: "Review Required", value: qualification.review_required, icon: AlertCircle, color: "text-warning", bg: "bg-warning/10", border: "border-warning/20" },
      { title: "Rejected", value: qualification.rejected, icon: XCircle, color: "text-destructive", bg: "bg-destructive/10", border: "border-destructive/20" },
    );
  }

  return (
    <div className="rounded-xl border border-border/40 bg-card p-6 shadow-sm space-y-4">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-bold text-foreground">Pipeline Results Summary</h3>
        {discovery && (
          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
            <MapPin className="w-3 h-3" />
            {discovery.search_center}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {cards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div
              key={i}
              className={`p-4 rounded-xl ${card.bg} border ${card.border} text-center space-y-1 transition-all duration-200 hover:scale-[1.02]`}
            >
              <div className={`flex items-center justify-center gap-1 ${card.color}`}>
                <Icon className="w-4 h-4" />
                <span className="text-xl font-bold">{card.value}</span>
              </div>
              <p className="text-[10px] text-muted-foreground font-medium">{card.title}</p>
            </div>
          );
        })}
      </div>

      {/* Ingested Leads Preview */}
      {discovery && discovery.leads.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-muted-foreground">
            Recently Ingested ({discovery.leads.length})
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[200px] overflow-y-auto pr-1 scrollbar-thin">
            {discovery.leads.slice(0, 10).map((lead) => (
              <div
                key={lead.id}
                className="flex items-center gap-3 p-2.5 rounded-lg bg-muted/20 border border-border/10 text-xs"
              >
                <div className="w-8 h-8 rounded-lg bg-accent/10 text-accent flex items-center justify-center font-bold text-[10px] shrink-0">
                  #{lead.id}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-foreground truncate">{lead.name}</p>
                  <p className="text-[10px] text-muted-foreground truncate">
                    {lead.business_type} • {lead.email || "No email"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
