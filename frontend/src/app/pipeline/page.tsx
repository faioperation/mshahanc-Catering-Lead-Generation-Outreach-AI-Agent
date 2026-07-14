"use client";

import React, { useMemo } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { PipelineKanbanBoard } from "@/components/pipeline/PipelineKanbanBoard";
import { PipelineMetrics } from "@/components/pipeline/PipelineMetrics";
import { PipelineFunnel } from "@/components/pipeline/PipelineFunnel";
import { useLeads } from "@/hooks/useLeads";
import { useQueryClient } from "@tanstack/react-query";
import { leadKeys } from "@/hooks/useLeads";
import { Workflow } from "lucide-react";

export default function PipelinePage() {
  const queryClient = useQueryClient();

  // Fetch ALL leads — the board filters by pipeline-relevant statuses client-side
  const { data: allLeads = [], isLoading, isFetching } = useLeads({ limit: 1000 });

  // Filter to only pipeline-relevant statuses for the board
  const pipelineStatuses = new Set([
    "CONTACTED",
    "INTERESTED",
    "MEETING_REQUESTED",
    "BOOKED",
    "CLOSED_WON",
    "CLOSED_LOST",
  ]);

  const pipelineLeads = useMemo(
    () => allLeads.filter((l) => pipelineStatuses.has(l.status)),
    [allLeads]
  );

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: leadKeys.all });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales Pipeline"
        description="Track leads through the sales funnel — from first contact to closed deals. Drag cards between stages to update status."
      >
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent/10 text-accent text-xs font-semibold">
          <Workflow className="w-3.5 h-3.5" />
          {pipelineLeads.length} Active
        </div>
      </PageHeader>

      {/* KPI Summary */}
      <PipelineMetrics leads={pipelineLeads} isLoading={isLoading} />

      {/* Board + Funnel Layout */}
      <div className="flex flex-col xl:flex-row gap-4">
        {/* Kanban Board — takes most width */}
        <div className="flex-1 min-w-0">
          <PipelineKanbanBoard
            leads={pipelineLeads}
            isLoading={isLoading}
            onRefresh={handleRefresh}
          />
        </div>

        {/* Funnel — sidebar on xl screens */}
        <div className="xl:w-[260px] shrink-0">
          <PipelineFunnel leads={pipelineLeads} />
        </div>
      </div>
    </div>
  );
}
