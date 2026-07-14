"use client";

import React, { useState, useCallback } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { SectionCard } from "@/components/shared/SectionCard";
import { DiscoveryForm } from "@/components/leads/DiscoveryForm";
import { QualificationCard } from "@/components/leads/QualificationCard";
import { PipelineSummary } from "@/components/leads/PipelineSummary";
import { RecentRunsPanel, PipelineRun } from "@/components/leads/RecentRunsPanel";
import { useDiscoverLeads, useQualifyLeads } from "@/hooks/useLeads";
import { useToast } from "@/providers/ToastProvider";
import {
  DiscoverLeadsRequest,
  DiscoverLeadsResponse,
  QualifyLeadsResponse,
} from "@/types";
import {
  Radar,
  Sparkles,
  ArrowRight,
  Zap,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";

export default function LeadDiscoveryPage() {
  const { success, error: toastError } = useToast();

  // Mutations
  const discoverMutation = useDiscoverLeads();
  const qualifyMutation = useQualifyLeads();

  // Pipeline state
  const [pipelinePhase, setPipelinePhase] = useState<string>("");
  const isPipelineRunning = discoverMutation.isPending || qualifyMutation.isPending;

  // Results
  const [lastDiscovery, setLastDiscovery] = useState<DiscoverLeadsResponse | null>(null);
  const [lastQualification, setLastQualification] = useState<QualifyLeadsResponse | null>(null);
  const [qualifyError, setQualifyError] = useState<string | null>(null);

  // Recent runs history (local state — future: backend persisted)
  const [recentRuns, setRecentRuns] = useState<PipelineRun[]>([]);

  const addRun = useCallback((run: Omit<PipelineRun, "id">) => {
    setRecentRuns((prev) => [
      { ...run, id: `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
      ...prev,
    ]);
  }, []);

  // ─── Discovery + Optional Auto-Qualify Pipeline ──────────────────────────────

  const handleDiscovery = useCallback(
    async (request: DiscoverLeadsRequest, autoQualify: boolean) => {
      // Reset previous results
      setLastDiscovery(null);
      setLastQualification(null);
      setQualifyError(null);

      // Phase 1: Discovery
      setPipelinePhase(autoQualify ? "Discovering Leads (Step 1/2)..." : "Discovering Leads...");

      try {
        const discoveryResult = await discoverMutation.mutateAsync(request);
        setLastDiscovery(discoveryResult);

        addRun({
          type: autoQualify ? "pipeline" : "discovery",
          status: "success",
          timestamp: new Date(),
          summary: `Found ${discoveryResult.new_leads_ingested} new leads, skipped ${discoveryResult.duplicates_skipped} duplicates`,
          details: {
            scanned: discoveryResult.total_scanned,
            ingested: discoveryResult.new_leads_ingested,
            duplicates: discoveryResult.duplicates_skipped,
          },
        });

        if (discoveryResult.new_leads_ingested === 0 && autoQualify) {
          success("Discovery complete. No new leads found — skipping qualification.");
          setPipelinePhase("");
          return;
        }

        // Phase 2: Auto-Qualify (if enabled)
        if (autoQualify) {
          setPipelinePhase("Qualifying Leads (Step 2/2)...");

          try {
            const qualifyResult = await qualifyMutation.mutateAsync();
            setLastQualification(qualifyResult);

            addRun({
              type: "pipeline",
              status: "success",
              timestamp: new Date(),
              summary: `Qualified ${qualifyResult.qualified}, review ${qualifyResult.review_required}, rejected ${qualifyResult.rejected}`,
              details: {
                processed: qualifyResult.processed,
                qualified: qualifyResult.qualified,
                review: qualifyResult.review_required,
                rejected: qualifyResult.rejected,
              },
            });

            success(
              `Pipeline complete! ${discoveryResult.new_leads_ingested} leads discovered, ` +
              `${qualifyResult.qualified} qualified, ${qualifyResult.review_required} need review.`
            );
          } catch (err: any) {
            const msg = err?.message || "Qualification failed";
            setQualifyError(msg);
            toastError(`Discovery succeeded but qualification failed: ${msg}`);
            addRun({
              type: "pipeline",
              status: "error",
              timestamp: new Date(),
              summary: `Qualification failed: ${msg}`,
            });
          }
        } else {
          success(
            `Discovery complete! ${discoveryResult.new_leads_ingested} new leads ingested, ` +
            `${discoveryResult.duplicates_skipped} duplicates skipped.`
          );
        }
      } catch (err: any) {
        const msg = err?.message || "Discovery failed";
        toastError(msg);
        addRun({
          type: autoQualify ? "pipeline" : "discovery",
          status: "error",
          timestamp: new Date(),
          summary: msg,
        });
      }

      setPipelinePhase("");
    },
    [discoverMutation, qualifyMutation, addRun, success, toastError]
  );

  // ─── Standalone Qualification ────────────────────────────────────────────────

  const handleStandaloneQualify = useCallback(async () => {
    setQualifyError(null);
    setLastQualification(null);

    try {
      const result = await qualifyMutation.mutateAsync();
      setLastQualification(result);

      addRun({
        type: "qualification",
        status: "success",
        timestamp: new Date(),
        summary: `Qualified ${result.qualified}, review ${result.review_required}, rejected ${result.rejected}`,
        details: {
          processed: result.processed,
          qualified: result.qualified,
          review: result.review_required,
          rejected: result.rejected,
        },
      });

      if (result.processed === 0) {
        success("No unprocessed leads to qualify. Run discovery first.");
      } else {
        success(
          `Qualification complete! ${result.qualified} qualified, ${result.review_required} need review, ${result.rejected} rejected.`
        );
      }
    } catch (err: any) {
      const msg = err?.message || "Qualification failed";
      setQualifyError(msg);
      toastError(msg);
      addRun({
        type: "qualification",
        status: "error",
        timestamp: new Date(),
        summary: msg,
      });
    }
  }, [qualifyMutation, addRun, success, toastError]);

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Page Header */}
      <PageHeader
        title="Lead Discovery & Qualification"
        description="Discover new business leads, score them automatically, and prepare them for campaign assignment — all from one operational center."
      >
        <Link
          href="/leads/qualified"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground transition-all duration-200"
        >
          View Qualified Leads
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </PageHeader>

      {/* Pipeline Status Banner */}
      {isPipelineRunning && (
        <div className="flex items-center gap-3 p-4 rounded-xl border border-accent/30 bg-accent/5 animate-pulse">
          <div className="p-2 rounded-lg bg-accent/10">
            <Zap className="w-5 h-5 text-accent animate-pulse" />
          </div>
          <div>
            <p className="text-sm font-bold text-foreground">{pipelinePhase || "Processing..."}</p>
            <p className="text-[10px] text-muted-foreground">
              The AI pipeline is executing. Please wait for completion.
            </p>
          </div>
        </div>
      )}

      {/* Main Layout: Discovery + Recent Runs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Discovery Form (2 columns) */}
        <div className="lg:col-span-2 space-y-6">
          <SectionCard
            title="Lead Discovery Engine"
            description="Configure search parameters and scan for new business leads using the Apify scraper pipeline."
            actions={
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-accent bg-accent/10 px-2 py-0.5 rounded-full">
                <Radar className="w-3 h-3" />
                Apify Powered
              </span>
            }
          >
            <DiscoveryForm
              onSubmit={handleDiscovery}
              isRunning={isPipelineRunning}
              pipelinePhase={pipelinePhase}
            />
          </SectionCard>

          {/* Qualification Card */}
          <QualificationCard
            onRun={handleStandaloneQualify}
            isRunning={qualifyMutation.isPending && !discoverMutation.isPending}
            result={lastQualification}
            error={qualifyError}
          />
        </div>

        {/* Right: Recent Runs Panel */}
        <div className="space-y-6">
          <RecentRunsPanel runs={recentRuns} />

          {/* Quick Navigation */}
          <div className="rounded-xl border border-border/40 bg-card p-4 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Quick Navigation
            </h3>
            <div className="space-y-2">
              {[
                { label: "Qualified Leads", href: "/leads/qualified", desc: "Assign to campaigns" },
                { label: "Review Queue", href: "/leads/review", desc: "Manually review leads" },
                { label: "Rejected Leads", href: "/leads/rejected", desc: "View filtered leads" },
                { label: "All Leads", href: "/leads", desc: "Complete lead database" },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/10 border border-border/10 hover:bg-muted/20 hover:border-accent/20 transition-all duration-200 group"
                >
                  <div>
                    <p className="text-xs font-semibold text-foreground group-hover:text-accent transition-colors">
                      {item.label}
                    </p>
                    <p className="text-[10px] text-muted-foreground">{item.desc}</p>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-accent transition-colors" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Pipeline Results Summary */}
      {(lastDiscovery || lastQualification) && (
        <PipelineSummary
          discovery={lastDiscovery}
          qualification={lastQualification}
        />
      )}

      {/* Workflow Visualization */}
      <div className="rounded-xl border border-border/40 bg-card p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-4 h-4 text-accent" />
          <h3 className="text-sm font-bold text-foreground">Lead Acquisition Pipeline</h3>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-0">
          {[
            { step: "1", label: "Discover", desc: "Scan locations for businesses", active: discoverMutation.isPending },
            { step: "2", label: "Qualify", desc: "Score & categorize leads", active: qualifyMutation.isPending },
            { step: "3", label: "Review", desc: "Manual review of borderline leads", active: false },
            { step: "4", label: "Assign", desc: "Assign to campaigns", active: false },
            { step: "5", label: "Outreach", desc: "Generate & send emails", active: false },
          ].map((item, i) => (
            <React.Fragment key={item.step}>
              <div
                className={`flex items-center gap-3 p-3 rounded-xl flex-1 transition-all duration-300 ${
                  item.active
                    ? "bg-accent/10 border border-accent/30 ring-1 ring-accent/20"
                    : "bg-muted/10 border border-border/10"
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                    item.active
                      ? "bg-accent text-white animate-pulse"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {item.step}
                </div>
                <div className="min-w-0">
                  <p className={`text-xs font-bold ${item.active ? "text-accent" : "text-foreground"}`}>
                    {item.label}
                  </p>
                  <p className="text-[9px] text-muted-foreground truncate">{item.desc}</p>
                </div>
              </div>
              {i < 4 && (
                <div className="hidden sm:flex items-center justify-center w-6 text-muted-foreground/40">
                  <ArrowRight className="w-4 h-4" />
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
