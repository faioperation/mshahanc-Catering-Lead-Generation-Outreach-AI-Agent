"use client";

import React, { useState, useMemo } from "react";
import { Lead } from "@/types";
import { Sparkles, BarChart2, Star, ChevronRight, X } from "lucide-react";

interface LeadScoreDistributionProps {
  leads: Lead[];
}

interface Bucket {
  label: string;
  range: [number, number];
  color: string;
  hoverColor: string;
  glowColor: string;
  leads: Lead[];
}

export function LeadScoreDistribution({ leads }: LeadScoreDistributionProps) {
  const [selectedBucketIndex, setSelectedBucketIndex] = useState<number | null>(null);
  const [hoveredBucketIndex, setHoveredBucketIndex] = useState<number | null>(null);

  // Group leads into 5 score buckets (0-20, 21-40, 41-60, 61-80, 81-100)
  const buckets = useMemo<Bucket[]>(() => {
    const b: Bucket[] = [
      {
        label: "0–20 (Very Low)",
        range: [0, 20],
        color: "bg-slate-500/20 text-slate-500 border-slate-500/30",
        hoverColor: "bg-slate-500/30 border-slate-500/50",
        glowColor: "shadow-slate-500/20",
        leads: [],
      },
      {
        label: "21–40 (Low)",
        range: [21, 40],
        color: "bg-orange-500/20 text-orange-500 border-orange-500/30",
        hoverColor: "bg-orange-500/30 border-orange-500/50",
        glowColor: "shadow-orange-500/20",
        leads: [],
      },
      {
        label: "41–60 (Medium)",
        range: [41, 60],
        color: "bg-amber-500/20 text-amber-500 border-amber-500/30",
        hoverColor: "bg-amber-500/30 border-amber-500/50",
        glowColor: "shadow-amber-500/20",
        leads: [],
      },
      {
        label: "61–80 (High)",
        range: [61, 80],
        color: "bg-teal-500/20 text-teal-500 border-teal-500/30",
        hoverColor: "bg-teal-500/30 border-teal-500/50",
        glowColor: "shadow-teal-500/20",
        leads: [],
      },
      {
        label: "81–100 (Exceptional)",
        range: [81, 100],
        color: "bg-accent/20 text-accent border-accent/30",
        hoverColor: "bg-accent/30 border-accent/50",
        glowColor: "shadow-accent/35",
        leads: [],
      },
    ];

    leads.forEach((l) => {
      const score = l.lead_score ?? 0;
      for (const bucket of b) {
        if (score >= bucket.range[0] && score <= bucket.range[1]) {
          bucket.leads.push(l);
          break;
        }
      }
    });

    return b;
  }, [leads]);

  // Overall Statistics
  const stats = useMemo(() => {
    const scores = leads.map((l) => l.lead_score ?? 0);
    const total = scores.length;
    const avg = total > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / total) : 0;
    const max = total > 0 ? Math.max(...scores) : 0;
    const min = total > 0 ? Math.min(...scores) : 0;
    const highPriority = leads.filter((l) => (l.lead_score ?? 0) >= 80).length;

    return {
      avg,
      max,
      min,
      highPriority,
    };
  }, [leads]);

  // Max bucket count for scaling columns
  const maxBucketCount = useMemo(() => {
    const counts = buckets.map((b) => b.leads.length);
    return Math.max(...counts, 1);
  }, [buckets]);

  const activeBucket = selectedBucketIndex !== null ? buckets[selectedBucketIndex] : null;

  return (
    <div className="rounded-xl border border-border/40 bg-card p-6 shadow-sm flex flex-col xl:flex-row gap-6">
      {/* Chart Panel */}
      <div className="flex-1 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-1.5">
            <BarChart2 className="w-4 h-4 text-accent" />
            Lead Qualification Score Distribution
          </h3>
          <p className="text-xs text-muted-foreground">
            Distribution histogram of qualification scores (0–100) across all discovered leads
          </p>
        </div>

        {leads.length === 0 ? (
          <div className="h-[220px] flex flex-col items-center justify-center text-muted-foreground italic text-xs">
            No score records found.
          </div>
        ) : (
          <div className="h-[240px] flex items-end justify-between gap-3 pt-6 border-b border-border/20 px-2 pb-2">
            {buckets.map((bucket, index) => {
              const count = bucket.leads.length;
              const pct = (count / maxBucketCount) * 100;
              const isHovered = hoveredBucketIndex === index;
              const isSelected = selectedBucketIndex === index;

              return (
                <div
                  key={index}
                  className="flex-1 flex flex-col items-center group cursor-pointer"
                  onClick={() => setSelectedBucketIndex(isSelected ? null : index)}
                  onMouseEnter={() => setHoveredBucketIndex(index)}
                  onMouseLeave={() => setHoveredBucketIndex(null)}
                >
                  {/* Tooltip on hover */}
                  <div
                    className={`mb-2 text-[10px] font-bold px-1.5 py-0.5 rounded transition-all duration-200 border ${
                      isHovered || isSelected
                        ? "opacity-100 translate-y-0 scale-100"
                        : "opacity-0 translate-y-1 scale-95 pointer-events-none"
                    } ${bucket.color}`}
                  >
                    {count} lead(s)
                  </div>

                  {/* Column block */}
                  <div className="w-full relative h-[140px] flex items-end">
                    <div
                      className={`w-full rounded-t-lg border transition-all duration-500 ease-out shadow-sm ${
                        isSelected
                          ? `${bucket.hoverColor} ring-2 ring-accent/40 ${bucket.glowColor} shadow-md`
                          : isHovered
                          ? bucket.hoverColor
                          : "bg-muted/30 border-border/40"
                      }`}
                      style={{ height: `${Math.max(pct, count > 0 ? 5 : 0)}%` }}
                    />
                  </div>

                  {/* Label */}
                  <div className="mt-3 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground leading-tight group-hover:text-foreground">
                      {bucket.range.join("–")}
                    </div>
                    <div className="text-[9px] text-muted-foreground/60 hidden sm:block">
                      {index === 4 ? "Elite" : index === 3 ? "High" : "Low-Mid"}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Details Side Panel */}
      <div className="w-full xl:w-[320px] shrink-0 border-t xl:border-t-0 xl:border-l border-border/30 pt-6 xl:pt-0 xl:pl-6 flex flex-col h-[320px] justify-between">
        {activeBucket ? (
          /* Bucket Leads List View */
          <div className="flex flex-col h-full">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-accent" />
                Score {activeBucket.range.join("–")} leads
              </h4>
              <button
                onClick={() => setSelectedBucketIndex(null)}
                className="p-1 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 space-y-2 max-h-[200px] scrollbar-thin">
              {activeBucket.leads.length === 0 ? (
                <div className="text-[11px] text-muted-foreground italic py-6 text-center">
                  No leads in this score range.
                </div>
              ) : (
                activeBucket.leads.map((lead) => (
                  <div
                    key={lead.id}
                    className="p-2 border border-border/30 rounded-lg bg-muted/10 flex items-center justify-between text-xs gap-3 hover:bg-muted/20 transition-all"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground truncate">{lead.name}</p>
                      <p className="text-[10px] text-muted-foreground truncate">{lead.business_type || "Catering Lead"}</p>
                    </div>
                    <span className="text-[10px] font-bold text-accent px-1.5 py-0.5 rounded bg-accent/15 border border-accent/20">
                      {lead.lead_score}
                    </span>
                  </div>
                ))
              )}
            </div>
            <p className="text-[10px] text-muted-foreground mt-3 italic leading-normal">
              Click another score column to filter, or click the X to close this list.
            </p>
          </div>
        ) : (
          /* General Summary Metrics View */
          <div className="flex flex-col h-full justify-between space-y-4">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                Score Analysis
              </h4>
              <div className="space-y-3">
                {/* Average Score */}
                <div className="flex items-center justify-between p-3 border border-border/30 rounded-xl bg-muted/10">
                  <div className="flex items-center gap-2">
                    <Star className="w-4 h-4 text-accent fill-accent/15" />
                    <span className="text-xs font-medium text-muted-foreground">Average Score</span>
                  </div>
                  <span className="text-sm font-bold text-foreground">{stats.avg} / 100</span>
                </div>

                {/* Highest Score */}
                <div className="flex items-center justify-between p-3 border border-border/30 rounded-xl bg-muted/10">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-medium text-muted-foreground">Highest Scored</span>
                  </div>
                  <span className="text-sm font-bold text-foreground">{stats.max}</span>
                </div>

                {/* High Priority Leads */}
                <div className="flex items-center justify-between p-3 border border-border/30 rounded-xl bg-muted/10">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-yellow-400" />
                    <span className="text-xs font-medium text-muted-foreground">Elite (&ge;80) Leads</span>
                  </div>
                  <span className="text-sm font-bold text-foreground">{stats.highPriority}</span>
                </div>
              </div>
            </div>

            <p className="text-[10px] text-muted-foreground italic leading-normal flex items-start gap-1">
              <ChevronRight className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
              Tip: Click on any score column bar in the chart to inspect matching business contacts directly.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
