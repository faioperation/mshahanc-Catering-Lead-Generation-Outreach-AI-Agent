"use client";

import React, { useState } from "react";
import { X, Loader2, Megaphone, Check } from "lucide-react";
import { useCampaigns, useAssignLeadsToCampaign } from "@/hooks/useCampaigns";
import { useToast } from "@/providers/ToastProvider";

interface AssignCampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedLeadIds: number[];
  onSuccess?: () => void;
}

export function AssignCampaignModal({
  isOpen,
  onClose,
  selectedLeadIds,
  onSuccess,
}: AssignCampaignModalProps) {
  const { data: campaigns, isLoading, isError } = useCampaigns();
  const assignMutation = useAssignLeadsToCampaign();
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>("");
  const { success, error } = useToast();

  const [assignStep, setAssignStep] = useState<"idle" | "assigning" | "generating" | "completed">("idle");
  const [result, setResult] = useState<{ leads_assigned: number; messages_generated: number; messages_skipped: number } | null>(null);

  if (!isOpen) return null;

  const activeCampaigns = campaigns?.filter(c => c.status !== "archived") ?? [];

  const handleClose = () => {
    setAssignStep("idle");
    setResult(null);
    onClose();
  };

  const handleConfirm = () => {
    if (!selectedCampaignId) {
      error("Please select a campaign first.");
      return;
    }

    const campaign = campaigns?.find(c => String(c.id) === selectedCampaignId);
    if (!campaign) return;

    setAssignStep("assigning");

    // Simulate step transition during the long API request (which generates emails)
    const timer = setTimeout(() => {
      setAssignStep(prev => prev === "assigning" ? "generating" : prev);
    }, 800);

    assignMutation.mutate(
      { campaignId: campaign.id, data: { lead_ids: selectedLeadIds } },
      {
        onSuccess: (data: any) => {
          clearTimeout(timer);
          setAssignStep("completed");
          setResult(data);
          success(
            `Successfully processed campaign assignment for ${selectedLeadIds.length} lead${
              selectedLeadIds.length > 1 ? "s" : ""
            }!`
          );
          if (onSuccess) onSuccess();
        },
        onError: (err: any) => {
          clearTimeout(timer);
          setAssignStep("idle");
          error(err?.message || "Failed to assign leads to campaign.");
        }
      }
    );
  };

  const isAssigning = assignMutation.isPending;

  const renderLoadingOrSummary = () => {
    return (
      <div className="space-y-6 py-4">
        {/* Step Indicator */}
        <div className="space-y-4">
          {/* Step 1: Assigning Leads */}
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-6 h-6 rounded-full border border-border">
              {assignStep === "assigning" ? (
                <Loader2 className="w-3.5 h-3.5 text-accent animate-spin" />
              ) : assignStep === "generating" || assignStep === "completed" ? (
                <Check className="w-3.5 h-3.5 text-emerald-500 font-bold" />
              ) : (
                <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />
              )}
            </div>
            <span className={`text-sm ${assignStep === "assigning" ? "font-semibold text-foreground animate-pulse" : "text-muted-foreground font-medium"}`}>
              Assigning Leads...
            </span>
          </div>

          {/* Step 2: Generating Outreach Messages */}
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-6 h-6 rounded-full border border-border">
              {assignStep === "generating" ? (
                <Loader2 className="w-3.5 h-3.5 text-accent animate-spin" />
              ) : assignStep === "completed" ? (
                <Check className="w-3.5 h-3.5 text-emerald-500 font-bold" />
              ) : (
                <div className="w-1.5 h-1.5 rounded-full bg-muted/40" />
              )}
            </div>
            <span className={`text-sm ${assignStep === "generating" ? "font-semibold text-foreground animate-pulse" : "text-muted-foreground font-medium"}`}>
              Generating Outreach Messages...
            </span>
          </div>

          {/* Step 3: Completed */}
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-6 h-6 rounded-full border border-border">
              {assignStep === "completed" ? (
                <Check className="w-3.5 h-3.5 text-emerald-500 font-bold" />
              ) : (
                <div className="w-1.5 h-1.5 rounded-full bg-muted/40" />
              )}
            </div>
            <span className={`text-sm ${assignStep === "completed" ? "font-bold text-emerald-500" : "text-muted-foreground font-medium"}`}>
              Completed
            </span>
          </div>
        </div>

        {/* Success Summary Panel */}
        {assignStep === "completed" && result && (
          <div className="p-4 rounded-xl bg-accent/5 border border-accent/10 space-y-2.5 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
              Success Summary
            </h4>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Leads Assigned</span>
              <span className="font-semibold text-foreground">{result.leads_assigned}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Messages Generated</span>
              <span className="font-semibold text-accent">{result.messages_generated}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Messages Skipped (Already Exists)</span>
              <span className="font-semibold text-muted-foreground">{result.messages_skipped}</span>
            </div>
          </div>
        )}

        {/* Action Button for Completed State */}
        {assignStep === "completed" && (
          <div className="flex justify-end pt-2">
            <button
              onClick={handleClose}
              className="px-5 py-2 bg-accent hover:bg-accent/90 text-white rounded-lg text-xs font-semibold shadow-sm transition-all duration-200 cursor-pointer"
            >
              Done
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm transition-all duration-300">
      {/* Modal Box */}
      <div className="relative w-full max-w-md rounded-xl border border-border/40 bg-card p-6 shadow-lg animate-in fade-in zoom-in duration-200">
        
        {/* Close Button */}
        {assignStep === "idle" && (
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {/* Title */}
        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 bg-accent/10 rounded-lg text-accent">
            <Megaphone className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">Assign Leads to Campaign</h3>
            <p className="text-xs text-muted-foreground">
              Selected: <span className="font-semibold text-foreground">{selectedLeadIds.length} leads</span>
            </p>
          </div>
        </div>

        {/* Content */}
        {assignStep !== "idle" ? (
          renderLoadingOrSummary()
        ) : (
          <>
            <div className="space-y-4 py-2">
              {isLoading ? (
                <div className="flex justify-center py-6">
                  <Loader2 className="w-6 h-6 text-accent animate-spin" />
                </div>
              ) : isError ? (
                <p className="text-xs text-rose-500 text-center py-2">
                  Failed to load campaigns list.
                </p>
              ) : activeCampaigns.length === 0 ? (
                <div className="text-center py-4 space-y-2">
                  <p className="text-sm text-muted-foreground">No active campaigns available.</p>
                  <a
                    href="/campaigns/new"
                    onClick={handleClose}
                    className="text-xs text-accent hover:underline font-semibold"
                  >
                    Create a campaign first →
                  </a>
                </div>
              ) : (
                <div className="space-y-2">
                  <label htmlFor="campaign-select" className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Choose Campaign
                  </label>
                  <select
                    id="campaign-select"
                    value={selectedCampaignId}
                    onChange={e => setSelectedCampaignId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-border/60 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                  >
                    <option value="">Select a campaign...</option>
                    {activeCampaigns.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.status})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-border/20">
              <button
                onClick={handleClose}
                className="px-3.5 py-1.5 rounded-lg border border-border/60 hover:bg-muted text-xs font-semibold text-foreground transition-all duration-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirm}
                disabled={isAssigning || !selectedCampaignId}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-accent hover:bg-accent/90 disabled:bg-accent/70 text-white rounded-lg text-xs font-semibold shadow-sm transition-all duration-200 cursor-pointer"
              >
                {isAssigning ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Check className="w-3 h-3" />
                )}
                Confirm Assignment
              </button>
            </div>
          </>
        )}

      </div>
    </div>
  );
}
