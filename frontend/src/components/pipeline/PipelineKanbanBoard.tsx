"use client";

import React, { useState, useCallback, useMemo } from "react";
import {
  Search,
  Users,
  Phone,
  MessageSquare,
  CalendarCheck,
  Trophy,
  XCircle,
  GripVertical,
  Mail,
  Globe,
  Star,
  MapPin,
  ChevronRight,
  Loader2,
  RefreshCw,
} from "lucide-react";
import {
  Lead,
  LeadStatusType,
  LEAD_STATUS_LABELS,
} from "@/types";
import { LeadStatusBadge } from "@/components/leads/LeadStatusBadge";
import { useUpdateLead } from "@/hooks/useUpdateLead";
import { useToast } from "@/providers/ToastProvider";

// ─── Pipeline Column Definitions ──────────────────────────────────────────────

interface PipelineColumn {
  id: LeadStatusType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  bgGradient: string;
  headerBg: string;
  countBg: string;
}

const PIPELINE_COLUMNS: PipelineColumn[] = [
  {
    id: "CONTACTED",
    label: "Contacted",
    icon: Phone,
    color: "text-purple-500",
    bgGradient: "from-purple-500/5 to-purple-500/0",
    headerBg: "bg-purple-500/10 border-purple-500/20",
    countBg: "bg-purple-500/15 text-purple-600 dark:text-purple-400",
  },
  {
    id: "INTERESTED",
    label: "Interested",
    icon: MessageSquare,
    color: "text-pink-500",
    bgGradient: "from-pink-500/5 to-pink-500/0",
    headerBg: "bg-pink-500/10 border-pink-500/20",
    countBg: "bg-pink-500/15 text-pink-600 dark:text-pink-400",
  },
  {
    id: "MEETING_REQUESTED",
    label: "Meeting Requested",
    icon: CalendarCheck,
    color: "text-indigo-500",
    bgGradient: "from-indigo-500/5 to-indigo-500/0",
    headerBg: "bg-indigo-500/10 border-indigo-500/20",
    countBg: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400",
  },
  {
    id: "BOOKED",
    label: "Booked",
    icon: Trophy,
    color: "text-teal-500",
    bgGradient: "from-teal-500/5 to-teal-500/0",
    headerBg: "bg-teal-500/10 border-teal-500/20",
    countBg: "bg-teal-500/15 text-teal-600 dark:text-teal-400",
  },
  {
    id: "CLOSED_WON",
    label: "Closed Won",
    icon: Trophy,
    color: "text-green-500",
    bgGradient: "from-green-500/5 to-green-500/0",
    headerBg: "bg-green-500/10 border-green-500/20",
    countBg: "bg-green-500/15 text-green-600 dark:text-green-400",
  },
  {
    id: "CLOSED_LOST",
    label: "Closed Lost",
    icon: XCircle,
    color: "text-rose-500",
    bgGradient: "from-rose-500/5 to-rose-500/0",
    headerBg: "bg-rose-500/10 border-rose-500/20",
    countBg: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
  },
];

// ─── Lead Card ────────────────────────────────────────────────────────────────

interface LeadCardProps {
  lead: Lead;
  onSelect: (lead: Lead) => void;
  onDragStart: (e: React.DragEvent, lead: Lead) => void;
  isDragging: boolean;
}

function LeadCard({ lead, onSelect, onDragStart, isDragging }: LeadCardProps) {
  const emailDisplay = lead.cleaned_email ?? lead.email;
  const score = lead.lead_score;
  const scoreColor =
    score >= 70
      ? "text-emerald-500"
      : score >= 40
      ? "text-amber-500"
      : "text-rose-500";

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, lead)}
      onClick={() => onSelect(lead)}
      className={`group relative rounded-xl border border-border/40 bg-card p-3.5 shadow-sm cursor-grab active:cursor-grabbing transition-all duration-200
        hover:shadow-md hover:border-accent/30 hover:-translate-y-0.5
        ${isDragging ? "opacity-40 scale-95 rotate-1" : "opacity-100"}
      `}
    >
      {/* Drag handle indicator */}
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-50 transition-opacity">
        <GripVertical className="w-3.5 h-3.5 text-muted-foreground" />
      </div>

      {/* Lead name + score */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <h4 className="text-sm font-semibold text-foreground truncate leading-tight flex-1 pr-4">
          {lead.name}
        </h4>
        <span className={`text-xs font-bold ${scoreColor} shrink-0`}>
          {score}
        </span>
      </div>

      {/* Business type */}
      <p className="text-[11px] text-muted-foreground font-medium truncate mb-2.5">
        {lead.business_type}
      </p>

      {/* Contact chips */}
      <div className="flex flex-wrap gap-1.5">
        {emailDisplay && (
          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground bg-muted/50 rounded-md px-1.5 py-0.5 max-w-[140px]">
            <Mail className="w-2.5 h-2.5 shrink-0" />
            <span className="truncate">{emailDisplay}</span>
          </span>
        )}
        {lead.rating && (
          <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 rounded-md px-1.5 py-0.5">
            <Star className="w-2.5 h-2.5" />
            {lead.rating}
          </span>
        )}
        {(lead.cleaned_phone ?? lead.phone_number) && (
          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground bg-muted/50 rounded-md px-1.5 py-0.5">
            <Phone className="w-2.5 h-2.5" />
            <span className="truncate max-w-[90px]">{lead.cleaned_phone ?? lead.phone_number}</span>
          </span>
        )}
      </div>

      {/* Bottom row: location + arrow */}
      {lead.address && (
        <div className="flex items-center gap-1 mt-2 text-[10px] text-muted-foreground/70">
          <MapPin className="w-2.5 h-2.5 shrink-0" />
          <span className="truncate">{lead.address}</span>
        </div>
      )}
    </div>
  );
}

// ─── Kanban Column ────────────────────────────────────────────────────────────

interface KanbanColumnProps {
  column: PipelineColumn;
  leads: Lead[];
  searchQuery: string;
  onSelectLead: (lead: Lead) => void;
  onDragStart: (e: React.DragEvent, lead: Lead) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent, targetStatus: LeadStatusType) => void;
  draggingLeadId: number | null;
  isDragOver: boolean;
  onDragEnter: () => void;
  onDragLeave: () => void;
}

function KanbanColumn({
  column,
  leads,
  searchQuery,
  onSelectLead,
  onDragStart,
  onDragOver,
  onDrop,
  draggingLeadId,
  isDragOver,
  onDragEnter,
  onDragLeave,
}: KanbanColumnProps) {
  const Icon = column.icon;
  const filtered = useMemo(() => {
    if (!searchQuery) return leads;
    const q = searchQuery.toLowerCase();
    return leads.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.business_type?.toLowerCase().includes(q) ||
        l.email?.toLowerCase().includes(q) ||
        l.cleaned_email?.toLowerCase().includes(q)
    );
  }, [leads, searchQuery]);

  return (
    <div
      className={`flex flex-col rounded-xl border transition-all duration-200 min-w-[280px] max-w-[320px] flex-1
        ${isDragOver
          ? "border-accent/50 shadow-lg shadow-accent/10 bg-accent/5"
          : "border-border/30 bg-gradient-to-b " + column.bgGradient
        }
      `}
      onDragOver={onDragOver}
      onDrop={(e) => onDrop(e, column.id)}
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
    >
      {/* Column Header */}
      <div className={`flex items-center gap-2.5 px-4 py-3 border-b rounded-t-xl ${column.headerBg}`}>
        <div className={`p-1.5 rounded-lg ${column.countBg}`}>
          <Icon className="w-3.5 h-3.5" />
        </div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-foreground/80 flex-1">
          {column.label}
        </h3>
        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${column.countBg}`}>
          {filtered.length}
        </span>
      </div>

      {/* Column Body — Scrollable */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2 min-h-[200px] max-h-[calc(100vh-320px)]">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className={`p-3 rounded-full bg-muted/50 mb-3 ${column.color}`}>
              <Icon className="w-5 h-5 opacity-40" />
            </div>
            <p className="text-xs text-muted-foreground/60 font-medium">
              {searchQuery ? "No matches" : "No leads yet"}
            </p>
            <p className="text-[10px] text-muted-foreground/40 mt-1">
              Drag leads here to update status
            </p>
          </div>
        ) : (
          filtered.map((lead) => (
            <LeadCard
              key={lead.id}
              lead={lead}
              onSelect={onSelectLead}
              onDragStart={onDragStart}
              isDragging={draggingLeadId === lead.id}
            />
          ))
        )}
      </div>
    </div>
  );
}

// ─── Lead Detail Drawer (Pipeline-specific) ───────────────────────────────────

interface PipelineLeadDrawerProps {
  lead: Lead | null;
  open: boolean;
  onClose: () => void;
  onStatusChange: (leadId: number, newStatus: string) => void;
  isUpdating: boolean;
}

function PipelineLeadDrawer({ lead, open, onClose, onStatusChange, isUpdating }: PipelineLeadDrawerProps) {
  const emailDisplay = lead?.cleaned_email ?? lead?.email;
  const websiteDisplay = lead?.cleaned_website ?? lead?.website;
  const phoneDisplay = lead?.cleaned_phone ?? lead?.phone_number;

  const pipelineStatuses: LeadStatusType[] = [
    "CONTACTED",
    "INTERESTED",
    "MEETING_REQUESTED",
    "BOOKED",
    "CLOSED_WON",
    "CLOSED_LOST",
  ];

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-primary/20 dark:bg-black/40 backdrop-blur-sm transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Drawer panel */}
      <div
        className={`fixed top-0 right-0 h-full z-50 w-full max-w-md bg-card border-l border-border/40 shadow-2xl flex flex-col transition-transform duration-300 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-border/30 shrink-0">
          <div className="space-y-1 min-w-0 pr-4">
            <h3 className="text-base font-bold text-foreground truncate">
              {lead?.name ?? "Lead Details"}
            </h3>
            <p className="text-xs text-muted-foreground">{lead?.business_type}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0"
          >
            <XCircle className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {lead && (
            <>
              {/* Score + Current Status */}
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-bold border ${
                    lead.lead_score >= 70
                      ? "bg-success/10 text-success border-success/30"
                      : lead.lead_score >= 40
                      ? "bg-warning/10 text-warning border-warning/30"
                      : "bg-rose-500/10 text-rose-500 border-rose-500/30"
                  }`}
                >
                  Score: {lead.lead_score}/100
                </span>
                <LeadStatusBadge status={lead.status} />
              </div>

              {/* Contact Details */}
              <div className="space-y-3">
                <h4 className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground border-b border-border/40 pb-2">
                  Contact Details
                </h4>
                {emailDisplay && (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="w-3.5 h-3.5 text-muted-foreground" />
                    <a href={`mailto:${emailDisplay}`} className="text-accent hover:underline truncate">
                      {emailDisplay}
                    </a>
                  </div>
                )}
                {phoneDisplay && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="w-3.5 h-3.5 text-muted-foreground" />
                    <span className="text-foreground">{phoneDisplay}</span>
                  </div>
                )}
                {websiteDisplay && (
                  <div className="flex items-center gap-2 text-sm">
                    <Globe className="w-3.5 h-3.5 text-muted-foreground" />
                    <a
                      href={websiteDisplay.startsWith("http") ? websiteDisplay : `https://${websiteDisplay}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-accent hover:underline truncate"
                    >
                      {websiteDisplay}
                    </a>
                  </div>
                )}
                {lead.address && (
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                    <span className="text-foreground/80 text-xs">{lead.address}</span>
                  </div>
                )}
                {lead.rating && (
                  <div className="flex items-center gap-2 text-sm">
                    <Star className="w-3.5 h-3.5 text-amber-500" />
                    <span className="text-foreground">
                      {lead.rating} ★ ({lead.user_ratings_total?.toLocaleString() ?? 0} reviews)
                    </span>
                  </div>
                )}
              </div>

              {/* Qualification */}
              {lead.qualification_reason && (
                <div className="space-y-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground border-b border-border/40 pb-2">
                    Qualification Notes
                  </h4>
                  <p className="text-sm text-foreground/90 leading-relaxed bg-muted/30 rounded-lg p-3 border border-border/20">
                    {lead.qualification_reason}
                  </p>
                </div>
              )}

              {/* Pipeline Stage Selector */}
              <div className="space-y-3">
                <h4 className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground border-b border-border/40 pb-2">
                  Move to Stage
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  {pipelineStatuses.map((s) => {
                    const col = PIPELINE_COLUMNS.find((c) => c.id === s);
                    const isActive = lead.status === s;
                    return (
                      <button
                        key={s}
                        onClick={() => !isActive && onStatusChange(lead.id, s)}
                        disabled={isActive || isUpdating}
                        className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all duration-200 border
                          ${isActive
                            ? `${col?.countBg} border-current/20 cursor-default`
                            : "border-border/30 bg-card text-muted-foreground hover:bg-muted hover:text-foreground hover:border-accent/30 active:scale-[0.98]"
                          }
                          ${isUpdating ? "opacity-60 cursor-not-allowed" : ""}
                        `}
                      >
                        {col && <col.icon className="w-3.5 h-3.5" />}
                        {LEAD_STATUS_LABELS[s] ?? s}
                        {isActive && <ChevronRight className="w-3 h-3 ml-auto" />}
                      </button>
                    );
                  })}
                </div>
                {isUpdating && (
                  <p className="text-xs text-muted-foreground animate-pulse flex items-center gap-2">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Updating pipeline stage...
                  </p>
                )}
              </div>

              {/* Timestamps */}
              <div className="space-y-2 pt-2 border-t border-border/20">
                <div className="flex justify-between text-[10px] text-muted-foreground/60">
                  <span>Created</span>
                  <span>{new Date(lead.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                </div>
                <div className="flex justify-between text-[10px] text-muted-foreground/60">
                  <span>Updated</span>
                  <span>{new Date(lead.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}

// ─── Main Kanban Board ────────────────────────────────────────────────────────

interface PipelineKanbanBoardProps {
  leads: Lead[];
  isLoading: boolean;
  onRefresh: () => void;
}

export function PipelineKanbanBoard({ leads, isLoading, onRefresh }: PipelineKanbanBoardProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [draggingLead, setDraggingLead] = useState<Lead | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const { mutate: updateLead, isPending: isUpdating } = useUpdateLead();
  const toast = useToast();

  // Group leads by status for pipeline columns
  const leadsByStatus = useMemo(() => {
    const map: Record<string, Lead[]> = {};
    for (const col of PIPELINE_COLUMNS) {
      map[col.id] = [];
    }
    for (const lead of leads) {
      const status = lead.status as LeadStatusType;
      if (map[status]) {
        map[status].push(lead);
      }
    }
    return map;
  }, [leads]);

  const handleDragStart = useCallback((e: React.DragEvent, lead: Lead) => {
    setDraggingLead(lead);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(lead.id));
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent, targetStatus: LeadStatusType) => {
      e.preventDefault();
      setDragOverColumn(null);

      if (!draggingLead || draggingLead.status === targetStatus) {
        setDraggingLead(null);
        return;
      }

      const targetLabel = LEAD_STATUS_LABELS[targetStatus] ?? targetStatus;
      updateLead(
        { id: draggingLead.id, data: { status: targetStatus } },
        {
          onSuccess: () => {
            toast.success(`Moved "${draggingLead.name}" to ${targetLabel}`);
          },
          onError: (err: unknown) => {
            const msg = (err as { message?: string })?.message ?? "Failed to update status";
            toast.error(msg);
          },
        }
      );

      setDraggingLead(null);
    },
    [draggingLead, updateLead, toast]
  );

  const handleSelectLead = useCallback((lead: Lead) => {
    setSelectedLead(lead);
    setDrawerOpen(true);
  }, []);

  const handleDrawerStatusChange = useCallback(
    (leadId: number, newStatus: string) => {
      const lead = leads.find((l) => l.id === leadId);
      const label = LEAD_STATUS_LABELS[newStatus as LeadStatusType] ?? newStatus;
      updateLead(
        { id: leadId, data: { status: newStatus } },
        {
          onSuccess: () => {
            toast.success(`Moved "${lead?.name}" to ${label}`);
            setSelectedLead((prev) => (prev?.id === leadId ? { ...prev, status: newStatus } : prev));
          },
          onError: (err: unknown) => {
            const msg = (err as { message?: string })?.message ?? "Failed to update";
            toast.error(msg);
          },
        }
      );
    },
    [leads, updateLead, toast]
  );

  // Count total pipeline leads
  const totalPipelineLeads = useMemo(
    () => Object.values(leadsByStatus).reduce((sum, arr) => sum + arr.length, 0),
    [leadsByStatus]
  );

  return (
    <>
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
        {/* Search */}
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search pipeline leads..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-border bg-card text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent/60 transition-all"
          />
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground font-medium">
            <Users className="w-3.5 h-3.5 inline-block mr-1" />
            {totalPipelineLeads} leads in pipeline
          </span>
          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/40 bg-card text-muted-foreground hover:text-foreground hover:border-accent/30 text-xs font-semibold transition-all duration-200 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && totalPipelineLeads === 0 ? (
        <div className="flex items-center justify-center py-20">
          <div className="text-center space-y-3">
            <Loader2 className="w-8 h-8 text-accent animate-spin mx-auto" />
            <p className="text-sm text-muted-foreground">Loading pipeline data...</p>
          </div>
        </div>
      ) : (
        /* Kanban Board — Horizontal scroll */
        <div className="flex gap-3 overflow-x-auto pb-4 -mx-1 px-1">
          {PIPELINE_COLUMNS.map((column) => (
            <KanbanColumn
              key={column.id}
              column={column}
              leads={leadsByStatus[column.id] ?? []}
              searchQuery={searchQuery}
              onSelectLead={handleSelectLead}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              draggingLeadId={draggingLead?.id ?? null}
              isDragOver={dragOverColumn === column.id}
              onDragEnter={() => setDragOverColumn(column.id)}
              onDragLeave={() => setDragOverColumn(null)}
            />
          ))}
        </div>
      )}

      {/* Lead Detail Drawer */}
      <PipelineLeadDrawer
        lead={selectedLead}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onStatusChange={handleDrawerStatusChange}
        isUpdating={isUpdating}
      />
    </>
  );
}
