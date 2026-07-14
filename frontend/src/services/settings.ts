import { apiGet, apiPatch, apiPost } from "@/lib/api";
import {
  PlatformSettings,
  PlatformSettingsUpdate,
  EmailSettingsResponse,
  EmailSettingsUpdate,
  TestConnectionResponse,
} from "@/types";

export const settingsService = {
  /** Fetch the global platform campaign settings singleton */
  fetchPlatformSettings: async (): Promise<PlatformSettings | null> => {
    try {
      return await apiGet<PlatformSettings>("/campaign-settings");
    } catch (err: any) {
      // If backend returns 404 (not configured yet), return null gracefully
      if (err?.status === 404) {
        return null;
      }
      throw err;
    }
  },

  /** Upsert the platform campaign settings singleton */
  updatePlatformSettings: (data: PlatformSettingsUpdate): Promise<PlatformSettings> =>
    apiPatch<PlatformSettings>("/campaign-settings", data),

  /** Fetch the global email delivery settings singleton */
  fetchEmailSettings: async (): Promise<EmailSettingsResponse | null> => {
    try {
      return await apiGet<EmailSettingsResponse>("/settings/email");
    } catch (err: any) {
      if (err?.status === 404) {
        return null;
      }
      throw err;
    }
  },

  /** Update the global email delivery settings singleton */
  updateEmailSettings: (data: EmailSettingsUpdate): Promise<EmailSettingsResponse> =>
    apiPatch<EmailSettingsResponse>("/settings/email", data),

  /** Test the connection to the SMTP server */
  testSmtpConnection: (): Promise<TestConnectionResponse> =>
    apiPost<TestConnectionResponse>("/settings/email/test-connection", {}),
};

