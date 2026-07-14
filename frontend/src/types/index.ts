// ─── Lead Status Enum ────────────────────────────────────────────────────────

export const LeadStatus = {
  DISCOVERED: "DISCOVERED",
  QUALIFIED: "QUALIFIED",
  REVIEW_REQUIRED: "REVIEW_REQUIRED",
  CONTACTED: "CONTACTED",
  INTERESTED: "INTERESTED",
  MEETING_REQUESTED: "MEETING_REQUESTED",
  BOOKED: "BOOKED",
  CLOSED_WON: "CLOSED_WON",
  CLOSED_LOST: "CLOSED_LOST",
  REJECTED: "REJECTED",
} as const;

export type LeadStatusType = (typeof LeadStatus)[keyof typeof LeadStatus];

export const LEAD_STATUS_LABELS: Record<LeadStatusType, string> = {
  DISCOVERED: "Discovered",
  QUALIFIED: "Qualified",
  REVIEW_REQUIRED: "Review Required",
  CONTACTED: "Contacted",
  INTERESTED: "Interested",
  MEETING_REQUESTED: "Meeting Requested",
  BOOKED: "Booked",
  CLOSED_WON: "Closed Won",
  CLOSED_LOST: "Closed Lost",
  REJECTED: "Rejected",
};

export const ALL_LEAD_STATUSES = Object.values(LeadStatus) as LeadStatusType[];

// ─── Lead DTO (matches backend LeadResponse schema) ──────────────────────────

export interface Lead {
  id: number;
  google_place_id: string;
  name: string;
  business_type: string;
  address: string | null;
  phone_number: string | null;
  website: string | null;
  email: string | null;
  rating: number | null;
  user_ratings_total: number | null;
  latitude: number | null;
  longitude: number | null;
  status: string;
  notes: string | null;
  lead_score: number;
  is_qualified: boolean;
  qualification_reason: string | null;
  cleaned_email: string | null;
  cleaned_website: string | null;
  cleaned_phone: string | null;
  review_status: string | null;
  created_at: string;
  updated_at: string;
}

// ─── Lead Update DTO (matches backend LeadUpdate schema) ─────────────────────

export interface LeadUpdate {
  name?: string;
  business_type?: string;
  address?: string;
  phone_number?: string;
  website?: string;
  email?: string;
  status?: string;
  notes?: string;
  lead_score?: number;
  qualification_reason?: string;
}

// ─── Stats DTO (matches backend /api/v1/stats response) ──────────────────────

export interface StatsResponse {
  leads: {
    total: number;
    discovered: number;
    qualified: number;
    review_required: number;
    contacted: number;
    rejected: number;
  };
  campaigns: {
    total: number;
  };
  outreach_messages: {
    total: number;
    approved: number;
    sent: number;
    replied: number;
  };
}

// ─── API Error ────────────────────────────────────────────────────────────────

export interface ApiError {
  message: string;
  status: number;
  detail?: string;
}

// ─── Lead List Query Params ───────────────────────────────────────────────────

export interface LeadListParams {
  status?: string;
  business_type?: string;
  skip?: number;
  limit?: number;
}

// ─── Campaign Status & Types ──────────────────────────────────────────────────

export const CampaignStatus = {
  DRAFT: "draft",
  ACTIVE: "active",
  PAUSED: "paused",
  COMPLETED: "completed",
  ARCHIVED: "archived",
} as const;

export type CampaignStatusType = (typeof CampaignStatus)[keyof typeof CampaignStatus];

export const CAMPAIGN_STATUS_LABELS: Record<CampaignStatusType, string> = {
  draft: "Draft",
  active: "Active",
  paused: "Paused",
  completed: "Completed",
  archived: "Archived",
};

export interface Campaign {
  id: number;
  name: string;
  campaign_type: string;
  target_business_type: string;
  offer: string;
  status: CampaignStatusType;
  created_at: string;
  updated_at: string;
}

export interface CampaignCreate {
  name: string;
  campaign_type: string;
  target_business_type: string;
  offer: string;
  status?: CampaignStatusType;
}

export interface CampaignUpdate {
  name?: string;
  campaign_type?: string;
  target_business_type?: string;
  offer?: string;
  status?: CampaignStatusType;
}

export interface CampaignAssignmentCreate {
  lead_ids: number[];
}

export interface CampaignAssignmentResultResponse {
  leads_assigned: number;
  messages_generated: number;
  messages_skipped: number;
}

// ─── Platform Settings ────────────────────────────────────────────────────────

export interface PlatformSettings {
  id: number;
  restaurant_name: string;
  restaurant_location: string;
  sender_name: string;
  reply_email: string;
  offer: string;
  call_to_action: string;
  brand_voice: string | null;
  created_at: string;
  updated_at: string;
}

export interface PlatformSettingsUpdate {
  restaurant_name?: string;
  restaurant_location?: string;
  sender_name?: string;
  reply_email?: string;
  offer?: string;
  call_to_action?: string;
  brand_voice?: string | null;
}

// ─── Outreach Messages ────────────────────────────────────────────────────────

export type MessageType = "cold_outreach" | "followup_1" | "followup_2" | "final_followup";

export const MESSAGE_TYPE_LABELS: Record<MessageType, string> = {
  cold_outreach: "Cold Outreach",
  followup_1: "Follow-up 1",
  followup_2: "Follow-up 2",
  final_followup: "Final Follow-up",
};

export type MessageStatusType = "draft" | "generated" | "edited" | "approved" | "sent" | "failed" | "replied";

export const MESSAGE_STATUS_LABELS: Record<MessageStatusType, string> = {
  draft: "Draft",
  generated: "Generated",
  edited: "Edited",
  approved: "Approved",
  sent: "Sent",
  failed: "Failed",
  replied: "Replied",
};

export interface OutreachMessage {
  id: number;
  lead_id: number;
  campaign_id: number;
  message_type: string;
  subject: string;
  body: string;
  cta: string;
  generated_by: string;
  model_name: string;
  status: MessageStatusType;
  review_notes: string | null;
  sent_at?: string | null;
  delivery_provider?: string | null;
  delivery_reference?: string | null;
  failure_reason?: string | null;
  created_at: string;
  updated_at: string;
  lead?: Lead; // Joined for display helper
}

export interface OutreachMessageUpdate {
  subject?: string;
  body?: string;
  cta?: string;
  review_notes?: string | null;
}

export interface GenerateEmailRequest {
  campaign_id: number;
  message_type: MessageType;
}

// ─── Email Settings & Connections ──────────────────────────────────────────

export interface EmailSettingsResponse {
  id: number;
  provider: string;
  smtp_host: string;
  smtp_port: number;
  smtp_username: string;
  from_name: string;
  from_email: string;
  reply_to_email: string | null;
  is_active: boolean;
  smtp_password_configured: boolean;
}

export interface EmailSettingsUpdate {
  provider?: string;
  smtp_host?: string;
  smtp_port?: number;
  smtp_username?: string;
  smtp_password?: string;
  from_name?: string;
  from_email?: string;
  reply_to_email?: string | null;
  is_active?: boolean;
}

export interface TestConnectionResponse {
  success: boolean;
  message: string;
}

export interface BulkSendRequest {
  message_ids: number[];
}

export interface BulkSendFailure {
  message_id: number;
  error: string;
}

export interface BulkSendResponse {
  success_count: number;
  failure_count: number;
  failures: BulkSendFailure[];
}


// ─── Lead Discovery & Qualification ──────────────────────────────────────────

export interface DiscoverLeadsRequest {
  location?: string;
  radius_miles?: number;
  category?: string;
}

export interface DiscoverLeadsResponse {
  search_center: string;
  radius_miles: number;
  categories_searched: string[];
  total_scanned: number;
  new_leads_ingested: number;
  duplicates_skipped: number;
  leads: { id: number; name: string; email: string | null; business_type: string }[];
}

export interface DiscoverLeadsJobResponse {
  job_id: string;
  status: string;
}

export interface DiscoveryJobStatusResponse {
  job_id: string;
  status: "processing" | "completed" | "failed";
  result: DiscoverLeadsResponse | null;
  error: string | null;
}

export interface QualifyLeadsResponse {
  processed: number;
  qualified: number;
  rejected: number;
  review_required: number;
}

export interface UserResponse {
  id: number;
  email: string;
  is_active: boolean;
}

export interface UserLoginRequest {
  email: string;
  password: string;
}
