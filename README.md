<div align="center">

# Heritage Skills Portal

### Local Traditional Skill Development, Tourism & Employment Information Portal

A full-stack web platform that connects **Mysuru**, **Salem** and **Dhanbad** to their traditional crafts, heritage tourism and livelihoods. Every record shows where its information comes from.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-3-000000?logo=flask&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white)
![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2-D71F00)
![Tests](https://img.shields.io/badge/tests-10%20passing-2ea44f)
![License](https://img.shields.io/badge/license-MIT-blue)

<img src="docs/screenshots/home.jpg" alt="Heritage Skills Portal home page" width="900">

</div>

---

## Table of contents

- [About](#about)
- [Key features](#key-features)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Demo accounts](#demo-accounts)
- [Project structure](#project-structure)
- [API overview](#api-overview)
- [Data sources & integrity](#data-sources--integrity)
- [Testing](#testing)
- [Roadmap](#roadmap)
- [Acknowledgements](#acknowledgements)
- [License](#license)

---

## About

India's traditional crafts are tied to place: silk and rosewood inlay in Mysuru, handloom and silver in Salem, terracotta and bamboo around Dhanbad. The information a learner, a craft trainer, an employer or a traveller needs about these places is spread across government registries, district websites and tourism portals.

**Heritage Skills Portal** brings that information into one place and lets people act on it:

| Who | What they can do |
|---|---|
| 🎓 **Learners** | Discover crafts, apply for training, apprenticeships and jobs, and track every application |
| 🧵 **Artisans / trainers** | Publish training programmes and apprenticeships, and review applicants |
| 🏢 **Employers** | Post craft and tourism jobs and tourism services, and manage applicants |
| 🛡️ **Administrators** | Review everything before it goes live, manage users and the catalogue, and see a full audit trail |
| 🧭 **Visitors** | Explore the three places, their heritage sites and crafts. No account needed |

> Built as a final-year **B.E. Computer Science & Engineering** project at CMR Institute of Technology, Bengaluru (VTU).

---

## Key features

**Places & content**
- 🏛️ **Three places in depth.** Each has crafts, heritage destinations, official products, training and jobs.
- 🏷️ **Official district products.** Each place shows its products from the Government of India's *One District One Product* (ODOP) list.
- ✅ **Verification on every record:** `verified` · `pending` · `demo` · `inactive`, with the source name, link and last-verified date.

**Workflows**
- 🔐 **JWT authentication** with role-based access control for 4 roles.
- 📝 **Application tracking:** Submitted → Under review → Accepted / Rejected → Completed / Withdrawn, with a notification at each step.
- 🧑‍⚖️ **Moderation queue.** Nothing a user submits is public until an admin approves it, and catalogue entries can't be marked verified without a source.
- 🎯 **Recommendations** that explain why each one was suggested.
- 🤖 **Assistant** that answers only from the portal's own records. It can use Gemini, and gives a fixed, record-based answer when no API key is set.

**Experience**
- 🎨 **A visual theme for each place**, plus a quotation in the regional language with an English translation.
- 🗺️ **Map of India**: the three places light up with pins and a plane flies between them.
- 🎬 **Cinematic place pages**: a full-screen opening scene that zooms as you scroll, a title that appears letter by letter, and chapter navigation.
- 🌐 **23 interface languages**: all 22 languages of the Eighth Schedule, plus English.
- ✨ **Smooth motion**: smooth scrolling, page transitions and 3D cards. Animations switch off when the device is set to reduce motion.
- 📱 **Responsive** from small phones up to 4K screens.

---

## Screenshots

<table>
<tr>
<td width="50%"><img src="docs/screenshots/doors.jpg" alt="The three places"><br><sub><b>The three places</b>: themed entry cards</sub></td>
<td width="50%"><img src="docs/screenshots/map.jpg" alt="Map journey"><br><sub><b>Map journey</b>: Karnataka, Tamil Nadu and Jharkhand light up</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/district.jpg" alt="Place page"><br><sub><b>Cinematic place page</b>: Mysuru</sub></td>
<td><img src="docs/screenshots/livelihood.jpg" alt="Livelihood chapter"><br><sub><b>Livelihood</b>: official ODOP product</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/spot.jpg" alt="Place spotlight"><br><sub><b>Place spotlight</b> with a regional-language quote</sub></td>
<td><img src="docs/screenshots/skill.jpg" alt="Skill detail"><br><sub><b>GI-verified craft</b> with its source</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/admin.jpg" alt="Admin console"><br><sub><b>Admin console</b>: listings by verification status</sub></td>
<td align="center"><img src="docs/screenshots/mobile.jpg" alt="Mobile view" width="45%"><br><sub><b>Mobile</b>: Salem</sub></td>
</tr>
</table>

---

## Tech stack

| Layer | Technology |
|---|---|
| Front end | React 18, Vite 5, React Router 6 |
| Motion & maps | Framer Motion, Lenis, d3-geo, topojson |
| Back end | Python 3.10+, Flask 3 (app factory + blueprints) |
| Database | MySQL 8 via SQLAlchemy 2 (SQLite for development and tests) |
| Auth & security | PyJWT (HS256), scrypt password hashing, rate limiting, audit logs |
| Assistant | Searches the portal's own records; can phrase answers with the Gemini API (optional) |
| Testing | pytest, Flask test client, Playwright (browser checks) |

---

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    A[React SPA<br/>pages · UI kit · map · i18n]
  end
  subgraph Server["Flask REST API  /api"]
    S[Security layer<br/>JWT · RBAC · rate limit · audit]
    B[Blueprints<br/>auth · public · learner · artisan<br/>employer · admin · assistant]
    M[SQLAlchemy models<br/>+ serializers]
  end
  D[(MySQL 8<br/>26 tables)]
  X[[Official sources<br/>GI Registry · ODOP · district sites]]
  G[[Gemini API<br/>optional]]

  A -- HTTPS / JSON --> S --> B --> M --> D
  X -. seed pipeline .-> M
  B -. assistant only .-> G
```

- **26 relational tables** in five groups: identity, places, catalogue, opportunities, governance. See [`docs/ER-diagram.md`](docs/ER-diagram.md) and [`backend/database/schema.sql`](backend/database/schema.sql).
- **53 REST endpoints** across 7 blueprints.

---

## Getting started

### Prerequisites
- Python **3.10+**
- Node.js **18+**
- MySQL **8**. Optional: SQLite is used automatically if you don't set a database URL.

### 1. Back end

```bash
cd backend
python -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                 # set DATABASE_URL and SECRET_KEY
python run.py reset                  # create tables and seed data
python run.py                        # http://localhost:5000
```

### 2. Front end

```bash
cd frontend
npm install
npm run dev                          # http://localhost:5173 (proxies /api to Flask)
```

**Single-server mode:** run `npm run build` in `frontend/`, then `python run.py`. Flask then serves the built site at http://localhost:5000.

### MySQL setup

```sql
CREATE DATABASE heritage_portal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'heritage_user'@'localhost' IDENTIFIED BY 'change_me';
GRANT ALL ON heritage_portal.* TO 'heritage_user'@'localhost';
```

Then set this in `backend/.env` and run `python run.py reset`:

```env
DATABASE_URL=mysql+pymysql://heritage_user:change_me@localhost:3306/heritage_portal?charset=utf8mb4
```

### Environment variables

| Variable | Purpose | Default |
|---|---|---|
| `DATABASE_URL` | SQLAlchemy connection string | SQLite file |
| `SECRET_KEY` | Signs login tokens. **Set a long random value** | development value |
| `JWT_EXPIRES_HOURS` | How long a login lasts, in hours | `72` |
| `CORS_ORIGINS` | Allowed front-end origin | `http://localhost:5173` |
| `GEMINI_API_KEY` | Enables AI-phrased assistant answers | empty (record-based answers) |
| `GEMINI_MODEL` | Gemini model name | `gemini-2.0-flash` |

### Offline preview

```bash
python backend/scripts/make_demo_snapshot.py frontend/src/demo/snapshot.json
cd frontend && npm run build:demo    # → dist-demo/index.html
```

This builds a **single self-contained HTML file** that runs the whole interface against a mock API inside the browser. It's handy for presentations without a server.

---

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@portal.local` | `Admin@1234` |
| Learner | `learner@demo.local` | `Learner@1234` |
| Artisan / trainer | `artisan@demo.local` | `Artisan@1234` |
| Employer | `employer@demo.local` | `Employer@1234` |

> ⚠️ These accounts are seeded for demonstration only. Change them before any real deployment. Administrators cannot self-register.

---

## Project structure

```
heritage-portal/
├── backend/
│   ├── app/
│   │   ├── __init__.py          # app factory, blueprints, serves the built front end
│   │   ├── models.py            # 26 SQLAlchemy models (Verifiable & SoftDelete mixins)
│   │   ├── security.py          # JWT, @login_required(*roles), rate limiting, audit
│   │   ├── serializers.py       # privacy-aware JSON output
│   │   ├── matching.py          # recommendations that explain their reasons
│   │   ├── odop.py              # ODOP product loader
│   │   ├── seed.py, seed_india.py
│   │   ├── data/odop_raw.txt    # ODOP Product List v32 (DPIIT)
│   │   └── routes/              # auth · public · learner · artisan · employer · admin · assistant
│   ├── database/schema.sql      # MySQL DDL
│   ├── scripts/                 # demo snapshot, schema generator
│   ├── tests/test_api.py        # 10 end-to-end API tests
│   └── run.py                   # run | reset
├── frontend/
│   ├── scripts/build-map.mjs    # projects India TopoJSON into SVG paths
│   └── src/
│       ├── pages/               # Home · Places · District · Catalogue · Details · Dashboards · Admin · Account
│       ├── ui/                  # kit · motion · cards · IndiaMap · Journey · Art · products · tourism
│       ├── demo/                # in-browser mock API for the offline preview
│       ├── i18n.jsx             # 22 official languages + English
│       └── themes.js            # visual theme for each place
└── docs/                        # ER diagram, screenshots
```

---

## API overview

| Area | Endpoints (prefix `/api`) |
|---|---|
| Auth | `POST /auth/register` · `POST /auth/login` · `GET /auth/me` · profile · change password |
| Places | `GET /regions?counts=1` · `GET /regions/<slug>` · `GET /states` |
| Catalogue | `GET /skills` · `/destinations` · `/products?region=` · `/trainings` · `/apprenticeships` · `/jobs` · `/services` · `/search?q=` |
| Learner | `POST /trainings/<id>/apply` (and apprenticeships/jobs) · `GET /me/applications` · saved · recommendations · notifications |
| Artisan / employer | overview · listing CRUD · `PUT …/applications/<type>/<id>` (review applicants) |
| Admin | stats · moderation queue · `POST /admin/verify/<type>/<id>` · users · catalogue · reports · audit log |
| Assistant | `POST /assistant/chat`: answers from portal records and lists its sources |

Protected routes need an `Authorization: Bearer <token>` header. Errors come back as JSON in the form `{ "error": "…" }` with the matching HTTP status code.

---

## Data sources & integrity

The portal follows one rule: **never invent data**. It contains no made-up artisan names, phone numbers, fees, statistics or vacancies. Demonstration records carry a visible *sample data* label.

| Content | Source |
|---|---|
| Traditional crafts | Geographical Indications Registry ([search.ipindia.gov.in](https://search.ipindia.gov.in/GIRPublicSearch/)) and official district sites |
| Heritage destinations | Official district websites ([mysore.nic.in](https://mysore.nic.in/), [salem.nic.in](https://salem.nic.in/), [dhanbad.nic.in](https://dhanbad.nic.in/)) and Incredible India |
| District products | [ODOP Product List v32, DPIIT (19 Aug 2025)](https://static.investindia.gov.in/s3fs-public/2025-08/20250819_v32_odop_product_list.pdf) |
| District names | Integrated Government Online Directory ([igod.gov.in](https://igod.gov.in/sg/district/states)) |
| Map boundaries | [udit-001/india-maps-data](https://github.com/udit-001/india-maps-data) |

| Place | Crafts | Heritage places | ODOP products |
|---|---|---|---|
| **Mysuru** | Mysore Silk, Rosewood Inlay, Ganjifa, Mysore Painting, Sandalwood Carving* | Mysuru Palace, Jaganmohan Palace, Chamundi Hills, Mysuru Zoo | Rosewood inlay art, ESDM |
| **Salem** | Venpattu Silk, Salem Handloom, Silver Anklets, Thammampatti Wood Carving | Yercaud, Sankagiri Fort, Shevaroy Temple | Silver Jewellery, Salem Silk |
| **Dhanbad** | Terracotta*, Bamboo & Cane*, Metal Craft* | Maithon Dam, Panchet Dam, Topchanchi Lake, Bhatinda Falls | Coal |

<sub>* marked <i>pending</i> until an official source confirms them.</sub>

Interface translations are drafts and should be reviewed by native speakers.

---

## Testing

```bash
cd backend
python -m pytest -q
```

| # | Test | Checks |
|---|---|---|
| 1 | `test_public_catalogue` | Places, filters and a 404 for an unknown item |
| 2 | `test_registration_validation` | Weak passwords, admin self-registration and duplicate emails are rejected |
| 3 | `test_rbac` | 401 when logged out, 403 for the wrong role |
| 4 | `test_training_application_flow` | Apply → accept → status shown to learner, plus a notification |
| 5 | `test_listing_moderation` | New listings stay hidden until approved |
| 6 | `test_catalogue_verify_requires_source` | Records can't be marked verified without a source |
| 7 | `test_saved_and_recommendations` | Saving listings; recommendations explain their reasons |
| 8 | `test_removed_features_are_gone` | No public artisan directory, enquiries or contact endpoint |
| 9 | `test_assistant_fallback` | Assistant answers with sources when no API key is set |
| 10 | `test_three_places_only` | Exactly Mysuru, Salem and Dhanbad, each with complete content |

---

## Roadmap

- [ ] Extend the same depth to more districts, each properly sourced
- [ ] Onboard verified trainers in partnership with handicraft development offices
- [ ] Native-speaker review of all 22 translations, including catalogue content
- [ ] Marketplace and paid workshops with secure payments
- [ ] Progressive web app with offline place guides
- [ ] Scheduled sync with official data sources
- [ ] Formal WCAG 2.2 AA accessibility audit

---

## Acknowledgements

- **Visvesvaraya Technological University** and the **Department of CSE, CMR Institute of Technology, Bengaluru**
- Government of India public data: **GI Registry**, **DPIIT ODOP**, **IGOD**, **Incredible India** and the **NIC district portals**
- Open-source projects: React, Vite, Flask, SQLAlchemy, Framer Motion, Lenis, d3 and topojson

---

## License

Released under the [MIT License](LICENSE) © 2026 Abdul Malik.

<div align="center">
<sub>Made with care for the crafts of Mysuru, Salem and Dhanbad.</sub>
</div>
