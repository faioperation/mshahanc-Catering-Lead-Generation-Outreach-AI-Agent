import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { leadsService } from "@/services/leads";
import { statsService } from "@/services/stats";
import { LeadListParams, DiscoverLeadsRequest, DiscoverLeadsResponse } from "@/types";

// ─── Query Keys ───────────────────────────────────────────────────────────────

export const leadKeys = {
  all: ["leads"] as const,
  lists: () => [...leadKeys.all, "list"] as const,
  list: (params?: LeadListParams) => [...leadKeys.lists(), params] as const,
  qualified: () => [...leadKeys.all, "qualified"] as const,
  review: () => [...leadKeys.all, "review"] as const,
  rejected: () => [...leadKeys.all, "rejected"] as const,
  detail: (id: number) => [...leadKeys.all, "detail", id] as const,
  stats: () => ["stats"] as const,
};

// ─── All Leads ────────────────────────────────────────────────────────────────

export function useLeads(params?: LeadListParams) {
  return useQuery({
    queryKey: leadKeys.list(params),
    queryFn: () => leadsService.fetchLeads(params),
    staleTime: 30_000,
  });
}

// ─── Qualified Leads ──────────────────────────────────────────────────────────

export function useQualifiedLeads() {
  return useQuery({
    queryKey: leadKeys.qualified(),
    queryFn: () => leadsService.fetchQualifiedLeads({ limit: 500 }),
    staleTime: 30_000,
  });
}

// ─── Review Leads ─────────────────────────────────────────────────────────────

export function useReviewLeads() {
  return useQuery({
    queryKey: leadKeys.review(),
    queryFn: () => leadsService.fetchReviewLeads({ limit: 500 }),
    staleTime: 30_000,
  });
}

// ─── Rejected Leads ───────────────────────────────────────────────────────────

export function useRejectedLeads() {
  return useQuery({
    queryKey: leadKeys.rejected(),
    queryFn: () => leadsService.fetchRejectedLeads({ limit: 500 }),
    staleTime: 30_000,
  });
}

// ─── Stats ────────────────────────────────────────────────────────────────────

export function useStats() {
  return useQuery({
    queryKey: leadKeys.stats(),
    queryFn: () => statsService.fetchStats(),
    staleTime: 60_000,
  });
}

// ─── Discovery Pipeline ───────────────────────────────────────────────────────

export function useDiscoverLeads() {
  const queryClient = useQueryClient();

  return useMutation<DiscoverLeadsResponse, Error, DiscoverLeadsRequest | undefined>({
    mutationFn: async (data?: DiscoverLeadsRequest): Promise<DiscoverLeadsResponse> => {
      const jobResponse = await leadsService.discoverLeads(data);
      const jobId = jobResponse.job_id;

      while (true) {
        const jobStatus = await leadsService.getDiscoveryJobStatus(jobId);

        if (jobStatus.status === "completed") {
          if (jobStatus.result) {
            return jobStatus.result;
          }
          throw new Error("Job completed but returned no results.");
        }

        if (jobStatus.status === "failed") {
          throw new Error(jobStatus.error || "Lead discovery job failed on the backend.");
        }

        // Wait 2 seconds before polling again
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: leadKeys.all });
      queryClient.invalidateQueries({ queryKey: leadKeys.stats() });
    },
  });
}

// ─── Qualification Pipeline ───────────────────────────────────────────────────

export function useQualifyLeads() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => leadsService.qualifyLeads(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: leadKeys.all });
      queryClient.invalidateQueries({ queryKey: leadKeys.stats() });
    },
  });
}
