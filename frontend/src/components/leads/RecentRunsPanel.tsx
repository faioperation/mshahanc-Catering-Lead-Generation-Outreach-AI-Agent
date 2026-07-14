"use client";

import React from "react";
import { Clock, Search, Gauge, Workflow, CheckCircle, XCircle, AlertCircle } from "lucide-react";

export type RunType = "discovery" | "qualification" | "pipeline";
export type RunStatus = "success" | "error" | "running";

export interface PipelineRun {
  id: string;
  type: RunType;
  status: RunStatus;
  timestamp: Date;
  summary: string;
  details?: Record<string, number>;
}

interface RecentRunsPanelProps {
  runs: PipelineRun[];
}

const TYPE_ICONS: Record<RunType, React.ElementType> = {
  discovery: Search,
  qualification: Gauge,
  pipeline: Workflow,
};

const TYPE_LABELS: Record<RunType, string> = {
  discovery: "Discovery",
  qualification: "Qualification",
  pipeline: "Full Pipeline",
};

const STATUS_CONFIG: Record<RunStatus, { icon: React.ElementType; color: string; bg: string }> = {
  success: { icon: CheckCircle, color: "text-success", bg: "bg-success/10" },
  error: { icon: XCircle, color: "text-destructive", bg: "bg-destructive/10" },
  running: { icon: AlertCircle, color: "text-accent", bg: "bg-accent/10" },
};

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return date.toLocaleDateString();
}

export function RecentRunsPanel({ runs }: RecentRunsPanelProps) {
  return (
    <div className="rounded-xl border border-border/40 bg-card p-6 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-accent" />
          <h3 className="text-sm font-bold text-foreground">Recent Runs</h3>
        </div>
        <span className="text-[10px] text-muted-foreground font-medium">
          {runs.length} total
        </span>
      </div>

      {runs.length === 0 ? (
        <div className="text-center py-6 text-xs text-muted-foreground">
          <Clock className="w-8 h-8 mx-auto mb-2 opacity-30" />
          <p>No pipeline runs recorded yet.</p>
          <p className="text-[10px] mt-1">Run a discovery or qualification to see activity here.</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1 scrollbar-thin">
          {runs.map((run) => {
            const TypeIcon = TYPE_ICONS[run.type];
            const statusCfg = STATUS_CONFIG[run.status];
            const StatusIcon = statusCfg.icon;

            return (
              <div
                key={run.id}
                className="flex items-start gap-3 p-3 rounded-lg bg-muted/10 border border-border/10 hover:bg-muted/20 transition-colors duration-150"
              >
                {/* Type Badge */}
                <div className={`p-2 rounded-lg ${statusCfg.bg} ${statusCfg.color} shrink-0`}>
                  <TypeIcon className="w-4 h-4" />
                </div>

                {/* Content */}
                <div className="flex-grow min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-foreground">
                        {TYPE_LABELS[run.type]}
                      </span>
                      <span className={`inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded ${statusCfg.bg} ${statusCfg.color}`}>
                        <StatusIcon className="w-2.5 h-2.5" />
                        {run.status.toUpperCase()}
                      </span>
                    </div>
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                      {formatTimeAgo(run.timestamp)}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground truncate">{run.summary}</p>
                  {run.details && (
                    <div className="flex flex-wrap gap-2 mt-1">
                      {Object.entries(run.details).map(([key, val]) => (
                        <span
                          key={key}
                          className="text-[9px] font-mono bg-muted/40 text-muted-foreground px-1.5 py-0.5 rounded"
                        >
                          {key}: {val}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
