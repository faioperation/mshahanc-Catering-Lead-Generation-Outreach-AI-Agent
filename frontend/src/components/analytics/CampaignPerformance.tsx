"use client";

import React, { useState, useMemo } from "react";
import { Campaign, OutreachMessage, Lead } from "@/types";
import { Megaphone, Mail, Send, Reply, Trophy, ChevronRight, CornerDownRight, BarChart3 } from "lucide-react";

interface CampaignPerformanceProps {
  campaigns: Campaign[];
  messages: OutreachMessage[];
  leads: Lead[];
}

interface CampaignStats {
  campaign: Campaign;
  totalLeads: number;
  sentCount: number;
  repliedCount: number;
  replyRate: number;
  bookedCount: number;
  conversionRate: number;
  messagesList: OutreachMessage[];
}

export function CampaignPerformance({ campaigns, messages, leads }: CampaignPerformanceProps) {
  const [selectedCampaignId, setSelectedCampaignId] = useState<number | null>(null);

  // Compute metrics per campaign
  const campaignStats = useMemo<CampaignStats[]>(() => {
    // Index leads for fast lookup
    const leadMap = new Map<number, Lead>();
    leads.forEach((l) => leadMap.set(l.id, l));

    // Group messages by campaign_id
    const campaignMessagesMap = new Map<number, OutreachMessage[]>();
    messages.forEach((msg) => {
      const list = campaignMessagesMap.get(msg.campaign_id) || [];
      list.push(msg);
      campaignMessagesMap.set(msg.campaign_id, list);
    });

    return campaigns.map((campaign) => {
      const campaignMsgs = campaignMessagesMap.get(campaign.id) || [];

      // Calculate unique leads assigned
      const uniqueLeadIds = new Set<number>();
      campaignMsgs.forEach((msg) => uniqueLeadIds.add(msg.lead_id));
      const totalLeads = uniqueLeadIds.size;

      // Sent counts (sent + replied)
      const sentCount = campaignMsgs.filter(
        (m) => m.status === "sent" || m.status === "replied"
      ).length;

      // Replied counts
      const repliedCount = campaignMsgs.filter((m) => m.status === "replied").length;
      const replyRate = sentCount > 0 ? Math.round((repliedCount / sentCount) * 100) : 0;

      // Booked counts (leads with status BOOKED or CLOSED_WON)
      let bookedCount = 0;
      uniqueLeadIds.forEach((leadId) => {
        const lead = leadMap.get(leadId);
        if (lead && (lead.status === "BOOKED" || lead.status === "CLOSED_WON")) {
          bookedCount++;
        }
      });

      const conversionRate = totalLeads > 0 ? Math.round((bookedCount / totalLeads) * 100) : 0;

      return {
        campaign,
        totalLeads,
        sentCount,
        repliedCount,
        replyRate,
        bookedCount,
        conversionRate,
        messagesList: campaignMsgs.slice(0, 5), // Keep latest 5 messages for preview
      };
    });
  }, [campaigns, messages, leads]);

  // Find the selected campaign stats
  const activeStats = useMemo(() => {
    if (selectedCampaignId === null) return null;
    return campaignStats.find((s) => s.campaign.id === selectedCampaignId) || null;
  }, [selectedCampaignId, campaignStats]);

  return (
    <div className="space-y-6">
      {/* Grid: Left - Campaign List; Right - Details Drilldown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Table List of Campaigns */}
        <div className="lg:col-span-2 rounded-xl border border-border/40 bg-card p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-1.5">
              <Megaphone className="w-4 h-4 text-accent" />
              Campaign Performance Metrics
            </h3>
            <p className="text-xs text-muted-foreground">
              Compare lead conversions, outreach emails sent, and client reply rates by campaign
            </p>
          </div>

          {campaigns.length === 0 ? (
            <div className="text-xs text-muted-foreground italic py-12 text-center border-t border-border/20">
              No campaigns registered. Go to Campaign Hub to create one.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-border/30 text-muted-foreground font-semibold">
                    <th className="py-2.5 px-3">Campaign</th>
                    <th className="py-2.5 px-2">Assigned Leads</th>
                    <th className="py-2.5 px-2">Sent</th>
                    <th className="py-2.5 px-2">Reply Rate</th>
                    <th className="py-2.5 px-2">Booked Rate</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/20">
                  {campaignStats.map((stats) => {
                    const isSelected = selectedCampaignId === stats.campaign.id;
                    return (
                      <tr
                        key={stats.campaign.id}
                        className={`hover:bg-muted/30 transition-colors ${
                          isSelected ? "bg-muted/40" : ""
                        }`}
                      >
                        <td className="py-3 px-3 min-w-[150px]">
                          <div className="font-semibold text-foreground">{stats.campaign.name}</div>
                          <div className="text-[10px] text-muted-foreground">
                            {stats.campaign.target_business_type} • {stats.campaign.campaign_type}
                          </div>
                        </td>
                        <td className="py-3 px-2 font-mono font-medium text-foreground">
                          {stats.totalLeads}
                        </td>
                        <td className="py-3 px-2 font-mono text-muted-foreground">
                          {stats.sentCount}
                        </td>
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-foreground">
                              {stats.replyRate}%
                            </span>
                            <div className="w-12 h-1.5 rounded-full bg-border/40 overflow-hidden hidden sm:block">
                              <div
                                className="h-full bg-purple-500 rounded-full"
                                style={{ width: `${stats.replyRate}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-foreground">
                              {stats.conversionRate}%
                            </span>
                            <div className="w-12 h-1.5 rounded-full bg-border/40 overflow-hidden hidden sm:block">
                              <div
                                className="h-full bg-accent rounded-full"
                                style={{ width: `${stats.conversionRate}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            onClick={() =>
                              setSelectedCampaignId(
                                isSelected ? null : stats.campaign.id
                              )
                            }
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-semibold border transition-all ${
                              isSelected
                                ? "bg-accent/15 border-accent/30 text-accent"
                                : "bg-card border-border hover:bg-muted text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            Details
                            <ChevronRight className={`w-3 h-3 transition-transform ${isSelected ? "rotate-95" : ""}`} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Campaign Drilldown Panel */}
        <div className="rounded-xl border border-border/40 bg-card p-5 shadow-sm flex flex-col justify-between min-h-[300px]">
          {activeStats ? (
            <div className="space-y-4 flex-1">
              <div>
                <span className="text-[9px] bg-accent/10 border border-accent/20 text-accent font-bold px-2 py-0.5 rounded-md uppercase tracking-wider">
                  {activeStats.campaign.status}
                </span>
                <h4 className="text-sm font-bold text-foreground mt-2">
                  {activeStats.campaign.name}
                </h4>
                <p className="text-[11px] text-muted-foreground">
                  Offer: &ldquo;{activeStats.campaign.offer}&rdquo;
                </p>
              </div>

              {/* Detailed mini metrics grid */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-2 border border-border/30 bg-muted/10 rounded-lg text-center">
                  <Mail className="w-3.5 h-3.5 mx-auto mb-1 text-purple-400" />
                  <div className="text-[10px] text-muted-foreground font-semibold">Assigned Leads</div>
                  <div className="text-sm font-bold text-foreground mt-0.5">
                    {activeStats.totalLeads}
                  </div>
                </div>
                <div className="p-2 border border-border/30 bg-muted/10 rounded-lg text-center">
                  <Send className="w-3.5 h-3.5 mx-auto mb-1 text-blue-400" />
                  <div className="text-[10px] text-muted-foreground font-semibold">Emails Sent</div>
                  <div className="text-sm font-bold text-foreground mt-0.5">
                    {activeStats.sentCount}
                  </div>
                </div>
                <div className="p-2 border border-border/30 bg-muted/10 rounded-lg text-center">
                  <Reply className="w-3.5 h-3.5 mx-auto mb-1 text-pink-400" />
                  <div className="text-[10px] text-muted-foreground font-semibold">Replied Messages</div>
                  <div className="text-sm font-bold text-foreground mt-0.5">
                    {activeStats.repliedCount}
                  </div>
                </div>
                <div className="p-2 border border-border/30 bg-muted/10 rounded-lg text-center">
                  <Trophy className="w-3.5 h-3.5 mx-auto mb-1 text-emerald-400" />
                  <div className="text-[10px] text-muted-foreground font-semibold">Bookings/Won</div>
                  <div className="text-sm font-bold text-foreground mt-0.5">
                    {activeStats.bookedCount}
                  </div>
                </div>
              </div>

              {/* Message flow preview */}
              <div className="pt-2 border-t border-border/20">
                <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1">
                  <CornerDownRight className="w-3.5 h-3.5 text-accent" />
                  Latest Outreach Flow
                </div>
                <div className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1 scrollbar-thin">
                  {activeStats.messagesList.length === 0 ? (
                    <div className="text-[10px] text-muted-foreground italic py-2">
                      No outreach messages generated yet.
                    </div>
                  ) : (
                    activeStats.messagesList.map((msg) => (
                      <div
                        key={msg.id}
                        className="p-1.5 rounded bg-muted/20 border border-border/20 text-[10px] flex items-center justify-between"
                      >
                        <span className="font-semibold text-foreground/80 truncate max-w-[130px]">
                          {msg.lead?.name || `Lead #${msg.lead_id}`}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded-full font-bold text-[9px] uppercase ${
                            msg.status === "replied"
                              ? "bg-pink-500/10 text-pink-500"
                              : msg.status === "sent"
                              ? "bg-success/10 text-success"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {msg.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-muted-foreground">
              <BarChart3 className="w-8 h-8 text-accent opacity-30 mb-2" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground mb-1">
                Campaign Drilldown
              </h4>
              <p className="text-[11px] leading-relaxed">
                Click the &ldquo;Details&rdquo; button next to a campaign in the comparison table to inspect
                its configuration, outreach stats, and event booking streams.
              </p>
            </div>
          )}

          {activeStats && (
            <div className="mt-4 pt-3 border-t border-border/20">
              <button
                onClick={() => setSelectedCampaignId(null)}
                className="w-full text-center py-1.5 border border-border/60 hover:bg-muted text-[10px] font-semibold rounded-lg text-foreground hover:text-accent transition-all duration-200"
              >
                Clear Selection
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
