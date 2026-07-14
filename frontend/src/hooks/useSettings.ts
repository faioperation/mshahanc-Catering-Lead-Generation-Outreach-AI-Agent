import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { settingsService } from "@/services/settings";
import { PlatformSettingsUpdate, EmailSettingsUpdate } from "@/types";

export const settingsKeys = {
  all: ["platform-settings"] as const,
  email: ["email-settings"] as const,
};

/** Hook to fetch the global platform settings singleton */
export function usePlatformSettings() {
  return useQuery({
    queryKey: settingsKeys.all,
    queryFn: () => settingsService.fetchPlatformSettings(),
    staleTime: 60_000,
  });
}

/** Hook to update the global platform settings singleton */
export function useUpdatePlatformSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: PlatformSettingsUpdate) => settingsService.updatePlatformSettings(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.all });
    },
  });
}

/** Hook to fetch the global email delivery settings singleton */
export function useEmailSettings() {
  return useQuery({
    queryKey: settingsKeys.email,
    queryFn: () => settingsService.fetchEmailSettings(),
    staleTime: 60_000,
  });
}

/** Hook to update the global email settings singleton */
export function useUpdateEmailSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: EmailSettingsUpdate) => settingsService.updateEmailSettings(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.email });
    },
  });
}

/** Hook to test the SMTP connection settings */
export function useTestSmtpConnection() {
  return useMutation({
    mutationFn: () => settingsService.testSmtpConnection(),
  });
}

