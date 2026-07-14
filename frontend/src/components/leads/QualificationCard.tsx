"use client";

import React from "react";
import {
  Play,
  Loader2,
  CheckCircle,
  AlertCircle,
  XCircle,
  Gauge,
} from "lucide-react";
import { QualifyLeadsResponse } from "@/types";

interface QualificationCardProps {
  onRun: () => void;
  isRunning: boolean;
  result: QualifyLeadsResponse | null;
  error: string | null;
}

export function QualificationCard({ onRun, isRunning, result, error }: QualificationCardProps) {
  return (
    <div className="rounded-xl border border-border/40 bg-card p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-accent/10 text-accent">
            <Gauge className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground">Qualification Engine</h3>
            <p className="text-[10px] text-muted-foreground">
              Score and classify DISCOVERED leads using the 100-point rubric
            </p>
          </div>
        </div>
        <button
          onClick={onRun}
          disabled={isRunning}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-white text-xs font-semibold shadow-sm hover:bg-accent/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
        >
          {isRunning ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Qualifying...
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" />
              Run Qualification
            </>
          )}
        </button>
      </div>

      {/* Error State */}
      {error && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Results Grid */}
      {result && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-lg bg-muted/30 border border-border/20 text-center">
            <p className="text-lg font-bold text-foreground">{result.processed}</p>
            <p className="text-[10px] text-muted-foreground font-medium mt-0.5">Processed</p>
          </div>
          <div className="p-3 rounded-lg bg-success/10 border border-success/20 text-center">
            <div className="flex items-center justify-center gap-1">
              <CheckCircle className="w-3.5 h-3.5 text-success" />
              <p className="text-lg font-bold text-success">{result.qualified}</p>
            </div>
            <p className="text-[10px] text-muted-foreground font-medium mt-0.5">Qualified</p>
          </div>
          <div className="p-3 rounded-lg bg-warning/10 border border-warning/20 text-center">
            <div className="flex items-center justify-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 text-warning" />
              <p className="text-lg font-bold text-warning">{result.review_required}</p>
            </div>
            <p className="text-[10px] text-muted-foreground font-medium mt-0.5">Review</p>
          </div>
          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-center">
            <div className="flex items-center justify-center gap-1">
              <XCircle className="w-3.5 h-3.5 text-destructive" />
              <p className="text-lg font-bold text-destructive">{result.rejected}</p>
            </div>
            <p className="text-[10px] text-muted-foreground font-medium mt-0.5">Rejected</p>
          </div>
        </div>
      )}

      {/* Empty state */}
      {!result && !error && !isRunning && (
        <div className="text-center py-4 text-xs text-muted-foreground">
          <p>No qualification runs yet. Click <strong>Run Qualification</strong> to score all unprocessed leads.</p>
        </div>
      )}
    </div>
  );
}
