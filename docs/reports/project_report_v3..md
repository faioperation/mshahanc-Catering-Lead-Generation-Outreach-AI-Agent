# 🏗️ AI-Powered Catering Outreach Platform — Full Project Report

> **Updated:** 2026-06-16  
> **Author:** Md. Shahriar Hossain Jihad - Senior Full-Stack Engineer | AI & Automation Expert
> **Scope:** Full-stack analysis — Backend (FastAPI), Frontend (Next.js), Database (PostgreSQL), JWT Security, Testing, Architecture, Patterns, Workflows

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [System Architecture](#2-system-architecture)
3. [Backend: Modules & Sub-Modules](#3-backend-modules--sub-modules)
4. [Frontend: Modules & Sub-Modules](#4-frontend-modules--sub-modules)
5. [Database Design](#5-database-design)
6. [API Contract (All Endpoints)](#6-api-contract-all-endpoints)
7. [Backend Request–Response Lifecycle](#7-backend-requestresponse-lifecycle)
8. [Frontend Request–Response Lifecycle](#8-frontend-requestresponse-lifecycle)
9. [Agent Automated Workflow](#9-agent-automated-workflow)
10. [System's User Workflow](#10-systems-user-workflow)
11. [Software Patterns Used](#11-software-patterns-used)
12. [Design Principles Maintained](#12-design-principles-maintained)
13. [Testing Coverage](#13-testing-coverage)
14. [What Is Done vs. Pending](#14-what-is-done-vs-pending)
15. [Inconsistencies & Mismatches](#15-inconsistencies--mismatches)
16. [Redundancies](#16-redundancies)
17. [Concerns & Observations](#17-concerns--observations)
18. [Suggestions & Recommendations](#18-suggestions--recommendations)

---

## 1. Project Overview

**Platform Name:** Catering Outreach Platform (AI Outreach Command Center)  
**Purpose:** An AI-powered B2B lead generation and outreach automation system for a catering business targeting corporate clients. It discovers local businesses via Apify/Google Maps scraping, qualifies them via scoring, generates personalized cold-outreach emails with OpenAI GPT-4o, and provides a review+approval workflow for human oversight before sending.

**Primary Users:** Catering business administrators (internal ops team)  
**Target Market:** Corporate offices, law firms, schools, insurance offices, production studios in Dhaka, Bangladesh (configurable)

**Planned Delivery Phases:**
| Phase | Description | Status |
|---|---|---|
| Phase 1 | Layout System & Design Foundation | ✅ Done |
| Phase 1.5 | Layout Refinements | ✅ Done |
| Phase 2 | Lead Operations Center | ✅ Done |
| Phase 3 | Campaign Management Center | ✅ Done |
| Phase 4 | Outreach Message Review & Approval | ✅ Done |
| Phase 4.5 | Security Audit & JWT Integration | ✅ Done |
| Phase 5 | Analytics, Pipeline Board, Email Sending | ❌ Pending |

---

## 2. System Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                        USER BROWSER                              │
│           Next.js 16 (App Router, Turbopack)                     │
│           Port: 3000                                             │
└──────────────────────────────┬───────────────────────────────────┘
                               │  /api/v1/* (rewrite proxy)
                               ▼
┌──────────────────────────────────────────────────────────────────┐
│                  FastAPI Backend (Python 3.14)                   │
│           Uvicorn ASGI Server — Port: 8000                       │
│                                                                  │
│  Middleware Stack:                                               │
│  ① RequestLoggingMiddleware (latency auditing)                   │
│  ② CORSMiddleware (allow all origins — dev mode)                 │
│  ③ Exception Handlers (structured error responses)               │
│                                                                  │
│  API Router → /api/v1/{endpoint}                                 │
└──────────────────────────────┬───────────────────────────────────┘
                               │  asyncpg (async driver)
                               ▼
┌──────────────────────────────────────────────────────────────────┐
│             PostgreSQL 16 (Docker or local)                      │
│             Database: catering_outreach                          │
│             Port: 5432                                           │
└──────────────────────────────────────────────────────────────────┘

External Dependencies:
  ┌─────────────────┐    ┌─────────────────┐    ┌───────────────┐
  │  Apify API      │    │  OpenAI API      │    │  SendGrid     │
  │ (Google Maps    │    │ (GPT-4o email   │    │ (Not yet      │
  │  Scraper Actor) │    │  generation)    │    │  integrated)  │
  └─────────────────┘    └─────────────────┘    └───────────────┘
```

**Key Architectural Decision:** Next.js rewrites all `/api/v1/*` requests to `http://localhost:8000/api/v1/*`, which means the frontend never makes direct cross-origin calls — CORS issues are avoided entirely in the browser.

---

## 3. Backend: Modules & Sub-Modules

### 3.1 `app/main.py` — Application Bootstrap
- Initializes FastAPI with `lifespan` context manager for DB pool cleanup
- Mounts 3-layer middleware (logging → CORS → exception handlers)
- Registers the central `api_router`
- Automatically seeds a default admin user on startup if the `user` table is empty
- Exposes `/docs` (Swagger UI) and `/redoc`

### 3.2 `app/core/` — Core Infrastructure
| File | Responsibility |
|---|---|
| `config.py` | Pydantic-settings class; reads all env vars (DB URL, API keys, defaults) |
| `exceptions.py` | Custom exception hierarchy (`EntityNotFoundError`, `CateringAppException`, `ConfigurationError`) |
| `logging.py` | Structured logging setup |
| `security.py` | Native `bcrypt` password hashing, token creation (Access + Refresh), JWT decoding |

### 3.3 `app/models/` — SQLAlchemy ORM Models

| Model | Table | Key Fields |
|---|---|---|
| `Base` | — | `id` (PK), `created_at`, `updated_at` (auto timezone-aware) |
| `User` | `user` | `email` (unique), `hashed_password`, `is_active`, `hashed_refresh_token` |
| `Lead` | `lead` | `google_place_id` (unique), `name`, `status` (DISCOVERED→QUALIFIED→…), `lead_score`, `is_qualified`, `review_status` |
| `Campaign` | `campaign` | `name`, `campaign_type`, `target_business_type`, `offer`, `status` |
| `CampaignSettings` | `campaign_settings` | FK → `campaign.id`, `restaurant_name`, `sender_name`, `reply_email`, `brand_voice` |
| `LeadOutreachMessage` | `lead_outreach_message` | FK → `lead.id` + `campaign.id`, `subject`, `body`, `cta`, `status`, `model_name` |
| `PlatformSettings` | `platform_settings` | Singleton: `restaurant_name`, `sender_name`, `offer`, `call_to_action`, `brand_voice` |

### 3.4 `app/models/enums.py` — Domain Enumerations

| Enum | Values |
|---|---|
| `LeadStatus` | DISCOVERED, QUALIFIED, REVIEW_REQUIRED, CONTACTED, INTERESTED, MEETING_REQUESTED, BOOKED, CLOSED_WON, CLOSED_LOST, REJECTED |
| `CampaignStatus` | draft, active, paused, completed, archived |
| `MessageStatus` | draft, generated, edited, approved, sent, failed, replied |

### 3.5 `app/repositories/` — Data Access Layer (DAL)

| Repository | Extends | Extra Methods |
|---|---|---|
| `BaseRepository` | — | `get`, `get_multi`, `create`, `update`, `remove` |
| `LeadRepository` | `BaseRepository[Lead]` | `get_by_google_place_id`, `get_by_status`, `get_by_business_type`, `get_unprocessed_leads` |
| `CampaignRepository` | `BaseRepository[Campaign]` | `get_by_status`, `get_by_name` |
| `OutreachMessageRepository` | `BaseRepository[LeadOutreachMessage]` | `get_filtered` (status/lead/campaign filters) |
| `PlatformSettingsRepository` | `BaseRepository[PlatformSettings]` | `get_singleton` |

### 3.6 `app/services/` — Business Logic Layer

| Service | Responsibility |
|---|---|
| `LeadService` | Orchestrates Apify/Google search → dedup → email resolution → DB commit pipeline |
| `LeadCleanupService` | Normalizes emails/websites/phones, applies rejection rules (bad names, personal email domains) |
| `LeadQualificationService` | Scores leads (0–100) → routes to QUALIFIED/REVIEW_REQUIRED/REJECTED |
| `ApifyPlacesService` | Wraps Apify REST API actor runs, normalizes response to Google Places shape |
| `GooglePlacesService` | Alternative provider for Google Maps API (pluggable swap) |
| `CampaignService` | Campaign CRUD, status filtering |
| `EmailGenerationService` | Calls OpenAI GPT-4o with structured outputs (`GeneratedEmailContent`), builds prompts from `PlatformSettings` |
| `PlatformSettingsService` | Singleton upsert/get for global restaurant configuration |

### 3.7 `app/schemas/` — Pydantic V2 Schemas (DTOs)
- `lead.py`: `LeadDiscoverRequest`, `LeadResponse`, `LeadUpdate`, `LeadQualifyResponse`
- `campaign.py`: `CampaignCreate`, `CampaignResponse`, `CampaignUpdate`
- `outreach_message.py`: `GenerateEmailRequest`, `GeneratedEmailContent`, `OutreachMessageUpdate`, `OutreachMessageResponse`, `ApproveMessageRequest`, `RejectMessageRequest`
- `platform_settings.py`: `PlatformSettingsCreate`, `PlatformSettingsUpdate`, `PlatformSettingsResponse`
- `auth.py`: `UserLoginRequest`, `TokenResponse`, `TokenRefreshRequest`, `UserResponse`

### 3.8 `app/api/v1/endpoints/` — Route Handlers

| File | Routes | Methods | Protected? |
|---|---|---|---|
| `health.py` | `/health` | GET | No |
| `auth.py` | `/auth/login`, `/auth/refresh` | POST | No |
| `auth.py` | `/auth/logout`, `/auth/me` | POST/GET | Yes |
| `leads.py` | `/leads`, `/leads/discover`, `/leads/discover/{job_id}`, `/leads/qualify`, `/leads/qualified`, `/leads/rejected`, `/leads/review`, `/leads/{id}` | GET, POST, PATCH, DELETE | Yes |
| `campaigns.py` | `/campaigns`, `/campaigns/{id}` | GET, POST, PATCH, DELETE | Yes |
| `campaign_settings.py` | `/campaign-settings` | GET, PATCH | Yes |
| `outreach_messages.py` | `/outreach-messages`, `/outreach-messages/{id}`, `/outreach-messages/{id}/approve`, `/outreach-messages/{id}/regenerate`, `/leads/{id}/generate-email` | GET, POST, PATCH | Yes |
| `stats.py` | `/stats` | GET | Yes |

---

## 4. Frontend: Modules & Sub-Modules

### 4.1 Tech Stack
| Item | Choice |
|---|---|
| Framework | Next.js 16.2.7 (App Router, Turbopack) |
| Language | TypeScript |
| Styling | Vanilla CSS (globals.css, Tailwind CSS v4 @theme configuration) |
| Data Fetching | TanStack Query (React Query) v5 |
| Authentication | Custom `AuthProvider` (persistent LocalStorage + refresh interceptor) |
| HTTP | Custom `fetch` wrapper using standard browser `Headers` (`src/lib/api.ts`) |
| Icons | Lucide React |

### 4.2 Route Map

| Route | Page | Access Level | Status |
|---|---|---|---|
| `/login` | Access Portal login page | Public | ✅ Done |
| `/` | Redirect → `/dashboard` | Protected | ✅ Done |
| `/dashboard` | Command Center overview | Protected | ✅ Done |
| `/leads` | Lead list (all statuses) | Protected | ✅ Done |
| `/leads/qualified` | Qualified leads + bulk assign | Protected | ✅ Done |
| `/leads/review` | Review-required leads | Protected | ✅ Done |
| `/leads/rejected` | Rejected leads | Protected | ✅ Done |
| `/lead-discovery` | Discovery job engine workspace | Protected | ✅ Done |
| `/campaigns` | Campaign list table | Protected | ✅ Done |
| `/campaigns/[id]` | Campaign command center | Protected | ✅ Done |
| `/outreach` | Outreach review & approval | Protected | ✅ Done |

### 4.3 Component Library

**Shared Components** (`src/components/shared/`)
- `AiCommandCenterBackground.tsx` — Reusable dynamic AI background utilizing HTML5 Canvas particle constellations
- `PageHeader.tsx` — Consistent page title + breadcrumb + action slot
- `KpiCard.tsx` — Metric card with trend indicator and icon
- `SectionCard.tsx` — Content container with title/description/actions
- `StatusBadge.tsx` — Generic pill badge (used in dashboard for agent status)
- `EmptyState.tsx` — Illustrated empty state with action button
- `DataTable.tsx` — Generic sortable + paginated table wrapper
- `Toast.tsx` — Custom notification banner system

**Navigation** (`src/components/navigation/`)
- `Sidebar.tsx` — Collapsible navigation with route links and active state indicators

**Layout** (`src/components/layout/`)
- `AppShell.tsx` — Root layout controller. Restricts unauthenticated access, redirects users, and renders the layout shell.

---

## 5. Database Design

### 5.1 Entity Relationship Diagram

```
┌─────────────────┐          ┌──────────────────────────┐
│      user       │          │  lead_outreach_message    │
│─────────────────│          │──────────────────────────│
│ id (PK)         │          │ id (PK)                  │
│ email (unique)  │          │ lead_id (FK → lead.id)   │
│ hashed_password │          │ campaign_id (FK→camp.id) │
│ is_active       │          │ message_type             │
│ hash_ref_token  │          │ subject / body / cta     │
│ created_at/upd  │          │ status / review_notes    │
└─────────────────┘          └──────────────────────────┘
                                          ▲
┌─────────────────┐                       │ N:1
│      lead       │          ┌────────────┴─────────────┐
│─────────────────│    1:N   │         campaign          │
│ id (PK)         │◄─────────│──────────────────────────│
│ google_place_id │          │ id (PK)                  │
│ name            │          │ name / target_business   │
│ status          │          │ offer / status           │
│ lead_score      │          └──────────┬───────────────┘
│ is_qualified    │                     │ 1:1
│ review_status   │          ┌──────────▼───────────────┐
│ cleaned_fields  │          │    campaign_settings      │
│ created_at/upd  │          │──────────────────────────│
└─────────────────┘          │ id (PK)                  │
                             │ campaign_id (FK, UNIQUE) │
                             │ restaurant_name          │
                             │ sender_name / offer      │
                             └──────────────────────────┘
```

---

## 6. Backend Request–Response Lifecycle

```
Browser / Frontend
       │
       │  HTTP Request (e.g. GET /api/v1/leads) with JWT Bearer Token
       ▼
┌──────────────────────────────────────────┐
│  Next.js Rewrite Proxy (port 3000)       │
└──────────────────────┬───────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────┐
│  ① RequestLoggingMiddleware               │
└──────────────────────┬───────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────┐
│  ② CORSMiddleware                        │
└──────────────────────┬───────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────┐
│  ③ Exception Handlers                    │
└──────────────────────┬───────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────┐
│  ④ Dependency: get_current_user          │
│  - Parses 'Authorization: Bearer <token>'│
│  - Decodes claims via security.py        │
│  - Validates user in database            │
└──────────────────────┬───────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────┐
│  ⑤ Service & Repository Layer            │
└──────────────────────┬───────────────────┘
                       │
                       ▼
                  HTTP Response
```

---

## 7. Frontend Token Auto-Refresh Lifecycle

```
API Request Call
       │
       ▼
┌───────────────────────────────────────────┐
│  Fetch Interceptor in api.ts              │
│  - Attaches Bearer Access Token           │
└──────────────────────┬────────────────────┘
                       │
                       ▼
               Backend Router
                       │
                       ▼
┌───────────────────────────────────────────┐
│  Did backend return 401 Unauthorized?     │
├─► [No] ─► Return Data Payload             │
└─► [Yes]                                   │
     │                                      │
     ▼                                      │
┌───────────────────────────────────────────┐
│  Execute Refresh Call (auth/refresh)      │
│  - Body: localStorage.refreshToken        │
├─► [Refresh Fails] ─► Clear storage, login │
└─► [Refresh Succeeds]                      │
     │                                      │
     ▼                                      │
┌───────────────────────────────────────────┐
│  Save New Token Pair                      │
│  - Retry original API request             │
└───────────────────────────────────────────┘
```

---

## 8. Agent Automated Workflow

The system models three conceptual "AI Agents" managed through background task loops:

```
┌──────────────────────────────────────────────────────────────────┐
│                  AGENT 1: Lead Discovery Agent                    │
│  - Triggered asynchronously (returns Job ID immediately)         │
│  - Background task queries Apify Google Places Scraper Actor     │
│  - Commits entries to Lead table with status=DISCOVERED          │
└─────────────────────────────┬────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────────┐
│                AGENT 2: Qualification Agent                       │
│  - Queries unprocessed leads (status=DISCOVERED)                  │
│  - Cleanup: Normalizes emails, phone formats                     │
│  - Scores leads: assigns status QUALIFIED, REJECTED, or REVIEW    │
└─────────────────────────────┬────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────────┐
│                  AGENT 3: Outreach Agent                          │
│  - Assign leads to campaign triggers email draft automatically   │
│  - Calls OpenAI GPT-4o with settings + campaign details          │
│  - Inserts message into outreach review center (status=GENERATED)│
└──────────────────────────────────────────────────────────────────┘
```

---

## 9. Software Patterns Used

* **Repository Pattern**: Centralizes database interactions (`BaseRepository[T]`).
* **Service Facade**: Module singletons like `LeadService` coordinate repositories.
* **Dependency Injection**: FastAPIs `Depends` is used to supply session connections and authenticated users.
* **OAuth2 Bearer Pattern**: Centralizes authorization using JSON Web Tokens.
* **Token Rotation Pattern**: Securely rotates refresh tokens on every refresh request.
* **Fetch Interceptor Pattern**: Seamlessly intercepts 401 statuses to refresh user sessions in the background.

---

## 10. Testing Coverage

* **Auth endpoint tests (`test_auth.py`)**: Asserts password hashing, successful logins, invalid credential handling, token refreshes, and database updates.
* **Campaign assignment tests (`test_campaign_assignment.py`)**: Verifies campaign lead assignments and automatic email draft generation.
* **Lead discovery tests (`test_leads.py`)**: Exercises CRUD actions and asserts background job states.

---

## 11. What Is Done vs. Pending

### ✅ Completed
- Asynchronous Background Discovery Task polling pipeline.
- Production-grade password hashing (`bcrypt`) and JWT authentication.
- Access token expirations (15 mins) and secure refresh token rotation (7 days).
- Centralized endpoint security dependencies (`get_current_user`).
- Persistent Frontend Auth Context (`AuthProvider.tsx`) and layout redirection control.
- Seamless background token refresh interceptor inside the API fetch layer.
- Operational hero layout and redesigned glassmorphism console access login page.

### ❌ Pending
- Direct SendGrid Email delivery integrations.
- Dashboard KPI cards integration with backend stats endpoint.
- Analytics charts dashboard implementation.

---

## 12. Suggestions & Recommendations

> [!WARNING]
> **Production CORS Settings**: Ensure that `CORS_ORIGINS` in `config.py` is restricted to trusted staging/production origins instead of using wildcards (`["*"]`).
