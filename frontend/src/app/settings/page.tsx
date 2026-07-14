"use client";

import React, { useState } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { PlatformSettingsForm } from "@/components/settings/PlatformSettingsForm";
import { EmailSettingsForm } from "@/components/settings/EmailSettingsForm";
import { Settings, FileText, Mail } from "lucide-react";

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<"profile" | "email">("profile");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & System Configuration"
        description="Configure default sender identities, brand voice criteria, and SMTP email delivery integrations."
      />

      {/* Premium Glass-inspired Tab Bar */}
      <div className="flex border-b border-border/30 gap-6">
        <button
          onClick={() => setActiveTab("profile")}
          className={`flex items-center gap-2 pb-3 text-sm font-semibold tracking-wide transition-all relative cursor-pointer ${
            activeTab === "profile"
              ? "text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <FileText className="w-4 h-4" />
          Campaign & Brand Voice
          {activeTab === "profile" && (
            <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-accent rounded-full animate-fade-in" />
          )}
        </button>

        <button
          onClick={() => setActiveTab("email")}
          className={`flex items-center gap-2 pb-3 text-sm font-semibold tracking-wide transition-all relative cursor-pointer ${
            activeTab === "email"
              ? "text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Mail className="w-4 h-4" />
          Email SMTP Settings
          {activeTab === "email" && (
            <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-accent rounded-full animate-fade-in" />
          )}
        </button>
      </div>

      <div className="py-2 transition-all duration-200">
        {activeTab === "profile" ? <PlatformSettingsForm /> : <EmailSettingsForm />}
      </div>
    </div>
  );
}
