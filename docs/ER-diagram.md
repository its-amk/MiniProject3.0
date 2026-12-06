# ER diagram (core relationships)

```mermaid
erDiagram
  USERS ||--o| LEARNER_PROFILES : has
  USERS ||--o| ARTISAN_PROFILES : has
  USERS ||--o| EMPLOYER_PROFILES : has
  STATES ||--o{ REGIONS : "contains (Mysuru, Salem, Dhanbad)"
  REGIONS ||--o{ DISTRICT_PRODUCTS : "ODOP products"
  REGIONS ||--o{ USERS : "home region"
  REGIONS ||--o{ TRADITIONAL_SKILLS : contains
  SKILL_CATEGORIES ||--o{ TRADITIONAL_SKILLS : groups
  ARTISAN_PROFILES }o--o{ TRADITIONAL_SKILLS : "ARTISAN_SKILLS"
  ARTISAN_PROFILES ||--o{ ARTISAN_PORTFOLIOS : shows
  ARTISAN_PROFILES ||--o{ TRAINING_PROGRAMS : offers
  ARTISAN_PROFILES ||--o{ APPRENTICESHIPS : offers
  EMPLOYER_PROFILES ||--o{ APPRENTICESHIPS : offers
  EMPLOYER_PROFILES ||--o{ JOB_LISTINGS : posts
  EMPLOYER_PROFILES ||--o{ TOURISM_SERVICES : runs
  TRADITIONAL_SKILLS ||--o{ TRAINING_PROGRAMS : taught_in
  TRADITIONAL_SKILLS ||--o{ APPRENTICESHIPS : taught_in
  TRADITIONAL_SKILLS ||--o{ JOB_LISTINGS : requires
  REGIONS ||--o{ TOURISM_DESTINATIONS : has
  TOURISM_DESTINATIONS }o--o{ TRADITIONAL_SKILLS : "DESTINATION_SKILLS"
  TOURISM_DESTINATIONS ||--o{ TOURISM_SERVICES : near
  TRAINING_PROGRAMS ||--o{ TRAINING_APPLICATIONS : receives
  APPRENTICESHIPS ||--o{ APPRENTICESHIP_APPLICATIONS : receives
  JOB_LISTINGS ||--o{ JOB_APPLICATIONS : receives
  USERS ||--o{ TRAINING_APPLICATIONS : submits
  USERS ||--o{ APPRENTICESHIP_APPLICATIONS : submits
  USERS ||--o{ JOB_APPLICATIONS : submits
  USERS ||--o{ SAVED_LISTINGS : saves
  USERS ||--o{ NOTIFICATIONS : receives
  USERS ||--o{ REVIEWS : writes
  USERS ||--o{ REPORTS : files
  USERS ||--o{ ADMIN_VERIFICATIONS : "admin decides"
  USERS ||--o{ AUDIT_LOGS : generates
```

All listing tables share: `verification_status ENUM(verified,pending,demo,inactive)`, `source_name`, `source_url`,
`last_verified`, `created_at`, `updated_at`, and (where appropriate) `deleted_at` for soft deletion.
Indexes on region_id, skill_id, category, status and name/title columns support search and filters.
Full DDL: `backend/database/schema.sql`.

# Architecture

```
React SPA (Vite, framer-motion) ──REST/JSON + Bearer JWT──▶ Flask blueprints
  auth · public · learner · artisan · employer · admin · assistant
        │                                     │
        ▼                                     ▼
  SQLAlchemy models ───────────────▶ MySQL 8 (26 tables)
                                      │
  Assistant: question → permission check → retrieve public records → grounded prompt
             → Gemini (optional) → scrub/validate → answer + links  (fallback: records only)
```
