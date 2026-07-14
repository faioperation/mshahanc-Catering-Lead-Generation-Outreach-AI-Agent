"use client";

import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useEmailSettings, useUpdateEmailSettings, useTestSmtpConnection } from "@/hooks/useSettings";
import { useToast } from "@/providers/ToastProvider";
import { Loader2, Send, CheckCircle2, XCircle, Info, ShieldAlert } from "lucide-react";

const emailSettingsSchema = z.object({
  provider: z.string().min(1, "Provider is required"),
  smtp_host: z.string().min(1, "SMTP host is required"),
  smtp_port: z.number().int().positive("Port must be a positive integer"),
  smtp_username: z.string().min(1, "SMTP username is required"),
  smtp_password: z.string().optional(),
  from_name: z.string().min(1, "From Name is required"),
  from_email: z.string().email("Invalid sender email address"),
  reply_to_email: z.string().email("Invalid reply-to email address").optional().or(z.literal("")),
  is_active: z.boolean(),
});

type EmailSettingsFormValues = z.infer<typeof emailSettingsSchema>;

export function EmailSettingsForm() {
  const { data: settings, isLoading, isError, error, refetch } = useEmailSettings();
  const updateMutation = useUpdateEmailSettings();
  const testConnectionMutation = useTestSmtpConnection();
  const { success: toastSuccess, error: toastError } = useToast();

  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<EmailSettingsFormValues>({
    resolver: zodResolver(emailSettingsSchema),
    defaultValues: {
      provider: "gmail",
      smtp_host: "smtp.gmail.com",
      smtp_port: 587,
      smtp_username: "",
      smtp_password: "",
      from_name: "",
      from_email: "",
      reply_to_email: "",
      is_active: true,
    },
  });

  const selectedProvider = watch("provider");

  // Sync settings when fetched
  useEffect(() => {
    if (settings) {
      reset({
        provider: settings.provider ?? "gmail",
        smtp_host: settings.smtp_host ?? "",
        smtp_port: settings.smtp_port ?? 587,
        smtp_username: settings.smtp_username ?? "",
        smtp_password: settings.smtp_password_configured ? "********" : "",
        from_name: settings.from_name ?? "",
        from_email: settings.from_email ?? "",
        reply_to_email: settings.reply_to_email ?? "",
        is_active: settings.is_active ?? true,
      });
    }
  }, [settings, reset]);

  // Automatically update hosts/ports when switching preset providers
  const handleProviderPresetChange = (prov: string) => {
    setValue("provider", prov);
    if (prov === "gmail") {
      setValue("smtp_host", "smtp.gmail.com");
      setValue("smtp_port", 587);
    } else if (prov === "sendgrid") {
      setValue("smtp_host", "smtp.sendgrid.net");
      setValue("smtp_port", 587);
    } else if (prov === "resend") {
      setValue("smtp_host", "smtp.resend.com");
      setValue("smtp_port", 587);
    }
  };

  const onSubmit = (data: EmailSettingsFormValues) => {
    // Replace empty reply-to with null
    const payload = {
      ...data,
      reply_to_email: data.reply_to_email || null,
    };

    updateMutation.mutate(payload, {
      onSuccess: () => {
        toastSuccess("Email delivery configuration saved!");
        refetch();
        setTestResult(null); // Clear old test badges
      },
      onError: (err: any) => {
        toastError(err?.message ?? "Failed to save email settings.");
      },
    });
  };

  const handleTestConnection = async () => {
    setTestResult(null);
    testConnectionMutation.mutate(undefined, {
      onSuccess: (res) => {
        setTestResult({
          success: res.success,
          message: res.message,
        });
        if (res.success) {
          toastSuccess("SMTP Credentials validated successfully!");
        } else {
          toastError("SMTP connection test failed.");
        }
      },
      onError: (err: any) => {
        setTestResult({
          success: false,
          message: err?.message ?? "Connection timeout or API error.",
        });
        toastError("SMTP connection test encountered an error.");
      },
    });
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <Loader2 className="w-8 h-8 text-accent animate-spin" />
        <p className="text-xs text-muted-foreground">Loading email settings...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-6 border border-rose-500/20 bg-rose-500/5 rounded-xl text-center">
        <p className="text-sm font-semibold text-rose-500">Failed to load email configuration</p>
        <p className="text-xs text-muted-foreground mt-1">{(error as any)?.message}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 bg-card border border-border/40 p-6 rounded-xl shadow-sm max-w-3xl">
      <div>
        <h2 className="text-lg font-bold text-foreground">Email Delivery Settings</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Configure outgoing SMTP settings to dispatch outreach emails to approved leads.
        </p>
      </div>

      {/* Gmail Note */}
      {selectedProvider === "gmail" && (
        <div className="p-4 border border-blue-500/20 bg-blue-500/5 rounded-lg flex gap-3 text-xs leading-relaxed text-blue-200/90">
          <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-blue-300">Gmail App Passwords Required:</span> To deliver email using a personal or corporate Gmail/Google Workspace account, you must generate a 16-character App Password from your Google Account security settings. Regular login passwords will be rejected by Google's SMTP servers.
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Provider Selector */}
          <div className="space-y-1.5">
            <label htmlFor="provider" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Delivery Provider
            </label>
            <select
              id="provider"
              value={selectedProvider}
              onChange={(e) => handleProviderPresetChange(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-border/60 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
            >
              <option value="gmail">Gmail SMTP (Active)</option>
              <option value="sendgrid">SendGrid SMTP (Preset)</option>
              <option value="resend">Resend SMTP (Preset)</option>
              <option value="custom">Custom SMTP Server</option>
            </select>
          </div>

          {/* Active status toggle */}
          <div className="space-y-1.5 flex flex-col justify-end">
            <div className="flex items-center gap-3 py-2">
              <input
                id="is_active"
                type="checkbox"
                {...register("is_active")}
                className="w-4 h-4 rounded border-border text-accent focus:ring-accent bg-background"
              />
              <label htmlFor="is_active" className="text-sm font-semibold text-foreground select-none">
                Enable Outgoing Email Delivery
              </label>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* SMTP Host */}
          <div className="space-y-1.5 md:col-span-2">
            <label htmlFor="smtp_host" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              SMTP Host Address
            </label>
            <input
              id="smtp_host"
              type="text"
              placeholder="e.g. smtp.gmail.com"
              {...register("smtp_host")}
              className={`w-full px-3 py-2 text-sm rounded-lg border bg-background text-foreground transition-all duration-200 focus:outline-none focus:ring-2 ${
                errors.smtp_host ? "border-rose-500 focus:ring-rose-500/20" : "border-border/60 focus:ring-accent/20"
              }`}
            />
            {errors.smtp_host && <p className="text-xs text-rose-500">{errors.smtp_host.message}</p>}
          </div>

          {/* SMTP Port */}
          <div className="space-y-1.5">
            <label htmlFor="smtp_port" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              SMTP Port
            </label>
            <input
              id="smtp_port"
              type="number"
              placeholder="587"
              {...register("smtp_port", { valueAsNumber: true })}
              className={`w-full px-3 py-2 text-sm rounded-lg border bg-background text-foreground transition-all duration-200 focus:outline-none focus:ring-2 ${
                errors.smtp_port ? "border-rose-500 focus:ring-rose-500/20" : "border-border/60 focus:ring-accent/20"
              }`}
            />
            {errors.smtp_port && <p className="text-xs text-rose-500">{errors.smtp_port.message}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* SMTP Username */}
          <div className="space-y-1.5">
            <label htmlFor="smtp_username" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              SMTP Username / Email
            </label>
            <input
              id="smtp_username"
              type="text"
              placeholder="e.g. admin@cateringoutreach.com"
              {...register("smtp_username")}
              className={`w-full px-3 py-2 text-sm rounded-lg border bg-background text-foreground transition-all duration-200 focus:outline-none focus:ring-2 ${
                errors.smtp_username ? "border-rose-500 focus:ring-rose-500/20" : "border-border/60 focus:ring-accent/20"
              }`}
            />
            {errors.smtp_username && <p className="text-xs text-rose-500">{errors.smtp_username.message}</p>}
          </div>

          {/* SMTP Password */}
          <div className="space-y-1.5">
            <label htmlFor="smtp_password" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              SMTP App Password
            </label>
            <input
              id="smtp_password"
              type="password"
              autoComplete="new-password"
              placeholder={settings?.smtp_password_configured ? "********" : "Enter SMTP Password"}
              {...register("smtp_password")}
              className={`w-full px-3 py-2 text-sm rounded-lg border bg-background text-foreground transition-all duration-200 focus:outline-none focus:ring-2 ${
                errors.smtp_password ? "border-rose-500 focus:ring-rose-500/20" : "border-border/60 focus:ring-accent/20"
              }`}
            />
            {errors.smtp_password && <p className="text-xs text-rose-500">{errors.smtp_password.message}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* From Name */}
          <div className="space-y-1.5">
            <label htmlFor="from_name" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              From Name (Display Name)
            </label>
            <input
              id="from_name"
              type="text"
              placeholder="e.g. Sarah Jenkins"
              {...register("from_name")}
              className={`w-full px-3 py-2 text-sm rounded-lg border bg-background text-foreground transition-all duration-200 focus:outline-none focus:ring-2 ${
                errors.from_name ? "border-rose-500 focus:ring-rose-500/20" : "border-border/60 focus:ring-accent/20"
              }`}
            />
            {errors.from_name && <p className="text-xs text-rose-500">{errors.from_name.message}</p>}
          </div>

          {/* From Email */}
          <div className="space-y-1.5">
            <label htmlFor="from_email" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              From Email Address (Sender Profile)
            </label>
            <input
              id="from_email"
              type="email"
              placeholder="e.g. hello@myrestaurant.com"
              {...register("from_email")}
              className={`w-full px-3 py-2 text-sm rounded-lg border bg-background text-foreground transition-all duration-200 focus:outline-none focus:ring-2 ${
                errors.from_email ? "border-rose-500 focus:ring-rose-500/20" : "border-border/60 focus:ring-accent/20"
              }`}
            />
            {errors.from_email && <p className="text-xs text-rose-500">{errors.from_email.message}</p>}
          </div>
        </div>

        {/* Reply To Email */}
        <div className="space-y-1.5">
          <label htmlFor="reply_to_email" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Reply-To Email Address (Optional)
          </label>
          <input
            id="reply_to_email"
            type="email"
            placeholder="e.g. direct@myrestaurant.com (Leave blank to use From Email)"
            {...register("reply_to_email")}
            className={`w-full px-3 py-2 text-sm rounded-lg border bg-background text-foreground transition-all duration-200 focus:outline-none focus:ring-2 ${
              errors.reply_to_email ? "border-rose-500 focus:ring-rose-500/20" : "border-border/60 focus:ring-accent/20"
            }`}
          />
          {errors.reply_to_email && <p className="text-xs text-rose-500">{errors.reply_to_email.message}</p>}
        </div>

        {/* Test Connection Result Display */}
        {testResult && (
          <div
            className={`p-4 rounded-lg flex items-start gap-3 text-xs leading-normal border ${
              testResult.success
                ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-200"
                : "bg-rose-500/5 border-rose-500/20 text-rose-200"
            }`}
          >
            {testResult.success ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-semibold">{testResult.success ? "Connection Test Succeeded" : "Connection Test Failed"}</p>
              <p className="opacity-80 mt-0.5">{testResult.message}</p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-4 border-t border-border/20 flex flex-col sm:flex-row justify-between gap-3">
          {/* Test connection button */}
          <button
            type="button"
            disabled={testConnectionMutation.isPending || !settings}
            onClick={handleTestConnection}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-border/80 hover:bg-muted/40 disabled:opacity-50 text-foreground rounded-lg text-sm font-semibold transition-all duration-200 cursor-pointer"
          >
            {testConnectionMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
            ) : (
              <Send className="w-4 h-4 text-muted-foreground" />
            )}
            Test Connection
          </button>

          {/* Save Settings */}
          <button
            type="submit"
            disabled={updateMutation.isPending}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-accent hover:bg-accent/90 disabled:bg-accent/70 text-white rounded-lg text-sm font-semibold shadow-sm transition-all duration-200 cursor-pointer"
          >
            {updateMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Delivery Configuration
          </button>
        </div>
      </form>
    </div>
  );
}
