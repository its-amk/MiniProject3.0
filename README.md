# Heritage Skills — Local Traditional Skill Development, Tourism & Employment Portal

Full-stack CSE project focused on three places — **Mysuru (Karnataka), Salem (Tamil Nadu) and Dhanbad (Jharkhand)** — with their traditional crafts, heritage destinations, official district products (ODOP), training and employment.
React + Vite frontend · Python Flask REST API · MySQL (SQLite fallback for quick demos) · optional Gemini RAG assistant.

## Quick start (5 minutes)

```bash
# 1. Backend
cd backend
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                   # edit DATABASE_URL for MySQL (or delete the line to use SQLite)
python run.py reset                                    # create tables + seed data
python run.py                                          # API on http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev                                            # http://localhost:5173 (proxies /api to Flask)
```

**Single-server mode:** `npm run build` in `frontend/`, then `python run.py` — Flask serves the built site at http://localhost:5000.

### MySQL setup
```sql
CREATE DATABASE heritage_portal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'heritage_user'@'localhost' IDENTIFIED BY 'change_me';
GRANT ALL ON heritage_portal.* TO 'heritage_user'@'localhost';
```
Set `DATABASE_URL=mysql+pymysql://heritage_user:change_me@localhost:3306/heritage_portal?charset=utf8mb4` in `backend/.env`, then `python run.py reset`.
`backend/database/schema.sql` contains the equivalent hand-runnable DDL (27 tables). Regenerate it with `python scripts/make_schema.py`.

### Demo accounts (seeded)
| Role | Email | Password |
|---|---|---|
| Learner | learner@demo.local | Learner@1234 |
| Artisan | artisan@demo.local | Artisan@1234 |
| Employer | employer@demo.local | Employer@1234 |
| Admin | admin@portal.local | Admin@1234 |

Admins cannot self-register; change these passwords before any real deployment.

### Optional AI assistant
Put a key in `GEMINI_API_KEY` in `.env`. Without it (or if the API fails) the assistant answers deterministically from retrieved database records — the site never depends on AI.

### Tests
```bash
cd backend && python -m pytest -q        # 10 end-to-end API tests (auth, RBAC, applications, moderation, privacy, assistant, states/districts)
```

### Offline preview build
`npm run build:demo` produces `frontend/dist-demo/index.html`, a single file that runs the UI against an in-browser mock built from a snapshot of the real API (`python backend/scripts/make_demo_snapshot.py frontend/src/demo/snapshot.json`). Use it for presentations without a server.

## Features → where they live
| Requirement | Implementation |
|---|---|
| 4 roles + RBAC | `backend/app/security.py` (`@login_required('admin')`), role-aware nav & dashboards |
| Auth | JWT (HS256), scrypt password hashing, password rules, login rate limiting |
| Skill catalogue | `/api/skills` search + place/category/status filters, detail with training/jobs/places |
| Artisans / trainers | private accounts that publish training & apprenticeships; no public directory, profile pages or enquiries |
| Training & apprenticeships | apply → Submitted → Under Review → Accepted/Rejected → Completed / Withdrawn; seat limits enforced |
| Employment | craft + tourism categories, moderated, never auto-generated |
| Tourism | destinations linked to crafts, services and nearby tourism jobs (separate tables) |
| Verification | every listing: verified / pending / demo / inactive; source + last-verified; admin needs a source to verify catalogue items |
| Matching | `backend/app/matching.py` — transparent rules, each recommendation lists its reasons |
| Admin | stats, moderation queue, users, catalogue CRUD, applications, reports, audit log |
| Saved items, notifications, portfolio, reports | `routes/learner.py`, `routes/public.py` |
| AI (RAG) | `routes/assistant.py` — retrieve public records → grounded prompt → phone-number scrub → links |

## The three places
- `regions` table = the three places (Mysuru, Salem, Dhanbad); `states` table = Karnataka, Tamil Nadu, Jharkhand (theme, language, quote).
  `seed_states_and_districts()` keeps only the states and districts of the three places; district names are checked against IGOD.
- Home page: three themed "place doors", a map of India where the three states light up with pins and a plane journey, an
  auto-cycling **place spotlight**, and "What each place makes" (ODOP products).
- `/places` lists the three places; `/regions/<slug>` is the **cinematic place page** (`frontend/src/pages/District.jsx`):
  pinned zooming hero, letter-by-letter title, chapter navigation (Overview · Livelihood · Crafts · Places · Work · Journey),
  a fact file with locator map, the state's quote, ODOP livelihood chapter, a postcard and links to the other two places.
- Removed on request: public artisan directory and profiles, enquiries, heritage passport, contact page, state pages.

## Themes, quotes, map & languages
- **Per-place themes** (`frontend/src/themes.js`): each state has a named theme and textile-inspired pattern; each place derives
  its own variation (hue, pattern, scene).
- **Quotes**: Basavanna (Kannada), Purananuru 192 (Tamil), Birsa Munda (Mundari) — public domain, with English meaning.
- **India map**: geographic SVG pre-projected from open TopoJSON (github.com/udit-001/india-maps-data) by
  `frontend/scripts/build-map.mjs`; `IndiaMap` takes `labels` (pins) and `tip` props.
- **22 languages**: picker with the 22 Eighth-Schedule languages + English (`frontend/src/i18n.jsx`); drafts for review,
  partial languages fall back to English, RTL for Urdu/Kashmiri/Sindhi.

## Touristic features
- **Rotating landmark hero**: Mysuru Palace, Sankagiri Fort, Maithon Dam, Chamundi Hills, Yercaud, Bhatinda Falls,
  Jaganmohan Palace, Shevaroy Temple and Topchanchi Lake cross-fade and tilt with the pointer.
- **Plane journey** between the three places (auto-tour or tap a pin).
- **Postcards**: 3D flip postcard on every place page with the state's quote on the back and a copy-message button.

## Motion
Intro loader, curtain page transitions, Lenis smooth scrolling, custom cursor, magnetic buttons, button ripples,
word-by-word heading reveals, pointer-parallax hero, scroll parallax on detail pages, animated India map,
drag rails, floating gold dust and a spinning gradient border. All of it switches off for users who
set "reduce motion" in their OS; pointer effects only run with a mouse.

## Content accuracy
Craft and destination records were checked against the GI Registry (search.ipindia.gov.in) and district sites (mysore.nic.in, salem.nic.in, dhanbad.nic.in). Notes:
- Salem silver anklets: GI application filed, not yet registered (as of 2025 reports) — stated as such.
- Thammampatti wood carving: GI application No. 410; registry status should be re-checked.
- Mysore sandalwood carving and all three Dhanbad crafts are **pending verification** (Dhanbad items are candidates from the wider Jharkhand tradition).
- All artisans, employers, trainings, apprenticeships, jobs and services are **demonstration data** and are labelled "Sample" everywhere. Fees are left "Not provided".
Re-verify before submission and replace samples with field-verified data through the artisan/employer/admin dashboards.

## Future enhancements (not implemented)
Image upload storage, email/SMS notifications, two-factor auth, maps API embed, multilingual UI (Kannada/Tamil/Hindi), password reset by email.

## Official district products (ODOP)
Each place shows its products from the **ODOP Product List v32 (DPIIT, 19 Aug 2025)** —
https://static.investindia.gov.in/s3fs-public/2025-08/20250819_v32_odop_product_list.pdf

| Place | Products |
|---|---|
| Mysuru | Rosewood inlay art (craft), ESDM — Electronics (industry) |
| Salem | Silver Jewellery (craft), Salem Silk (craft) |
| Dhanbad | Coal (industry) |

Raw list: `backend/app/data/odop_raw.txt`; loader: `backend/app/odop.py`; model: `DistrictProduct`; API: `GET /api/products?region=`.
"Livelihoods it supports" shows general kinds of work per sector — labelled as guidance, never as job listings.
