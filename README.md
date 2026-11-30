# CivicVoice

**Speak Your Problem. Shape Your City.**

CivicVoice is a multilingual, voice-first civic services web application built for Indian public infrastructure and municipal services. Citizens can report issues, look up verified civic schedules and routes, and track complaints by speaking in **Telugu (`te-IN`)**, **Hindi (`hi-IN`)**, or **English (`en-IN`)**, with full accessible manual and keyboard alternatives.

---

## Key Capabilities

1. **Voice-First Multilingual Workflow (`te-IN`, `hi-IN`, `en-IN`)**
   - Explicit microphone consent notice before recording (raw audio is never saved).
   - Browser Web Speech API support where available, configurable Google Cloud STT/TTS backend boundary (`/api/voice/transcribe`, `/api/voice/speak`), and full typed/keyboard fallback when browser speech is unavailable.
   - Structured workflow: *Capture speech -> Transcribe -> Server-side Intent Extraction -> Clarify missing info -> Pin location / attach photo -> Read back summary -> Explicit Citizen Confirmation -> Submit & speak tracking ID*.
   - Low-confidence speech gate prompts the citizen to repeat or edit before proceeding.

2. **Six Civic Service Modules**
   - **Road Infrastructure:** Potholes, damaged roads, open manholes, photo upload, location picker, nearby road reports map.
   - **Water Services:** Verified municipal water supply schedules by ward/area, water leakage & shortage reports, tanker assistance requests.
   - **Sanitation:** Uncollected garbage, overflowing bins, dirty public areas, nearby sanitation reports.
   - **Streetlights:** Non-working streetlights and dark public zones.
   - **Public Transport:** Voice and form origin/destination, route number, and stop discovery using verified datasets (never fabricates unverified bus timings).
   - **Public Facilities:** Locate verified public toilets, parks, and water kiosks with accessibility details and report damaged or unhygienic facilities.

3. **Citizen Dashboard & Complaint Lifecycle**
   - Unique yearly tracking IDs (`CV-2026-00001`), status history timeline, notifications on status updates, potential nearby duplicate flagging (never silently merged), and citizen reopen workflow with configurable rules (`MAX_REOPEN_COUNT`, `REOPEN_WINDOW_DAYS`).

4. **Protected Admin Operations Portal (`/admin`)**
   - Role-based access (`staff`, `dept_admin`, `super_admin`) with analytics by category & status, real vs demo record isolation toggle, search/date/department filters, interactive complaint map, department & staff assignment, valid status transition enforcement, rejection reasons, resolution evidence, immutable `AuditLog`, and verified dataset management.

---

## Project Structure

```text
CivicVoice/
├── client/                     # React + Vite + JavaScript + Tailwind CSS + Leaflet
│   ├── e2e/                    # Playwright end-to-end test suite
│   ├── src/
│   │   ├── components/         # Layout, AdminLayout, VoiceAssistant, CivicMap, ComplaintForm
│   │   ├── context/            # AuthContext, LanguageContext, NotificationContext
│   │   ├── hooks/              # useVoiceAssistant
│   │   ├── modules/            # Road, Water, Sanitation, Streetlight, Transport, Facilities
│   │   ├── pages/              # Landing, Auth, CitizenDashboard, ComplaintDetail, Privacy, Admin
│   │   ├── services/           # API client (CSRF + cookies), domain services, SpeechProvider
│   │   ├── tests/              # Vitest + React Testing Library specs
│   │   └── utils/              # Multilingual i18n & civic constants
├── server/                     # Node.js + Express + Mongoose REST API
│   ├── src/
│   │   ├── config/             # Environment config, DB connector, logger
│   │   ├── controllers/        # Auth, Voice, Complaints, Admin, Services, Uploads
│   │   ├── middleware/         # JWT cookies, RBAC, CSRF double-submit, rate limits, Multer, Zod
│   │   ├── models/             # User, Complaint, Department, Staff, Facility, TransportRoute, WaterSchedule, Notification, AuditLog, Counter
│   │   ├── routes/             # Express routers mounted at /api/*
│   │   ├── seed/               # Clearly labelled demo data seed script
│   │   ├── services/           # Gemini AI + rule fallback, Cloud Speech, Cloudinary/Local upload, workflows
│   │   ├── tests/              # Vitest + Supertest integration & unit tests
│   │   └── validators/         # Zod request & AI output schemas
├── docker-compose.yml
└── README.md
```

---

## Prerequisites & Local Setup

- **Node.js** v20+ (verified on Node `v22.19.0`)
- **MongoDB** 7.x local daemon, Docker MongoDB, or MongoDB Atlas URI
  - *No local MongoDB installed?* For local development/evaluation only, set `USE_MEMORY_DB=true` and `AUTO_SEED_MEMORY_DB=true` in `server/.env` to start an ephemeral `mongodb-memory-server` instance (do **not** use in production).

### 1. Install Dependencies

```bash
npm --prefix server install
npm --prefix client install
```

### 2. Configure Environment Variables

Copy `.env.example` files and fill in your credentials:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

### 3. Seed Clearly Labelled Demo Data (When using external MongoDB)

```bash
npm run seed
```

### 4. Run Both Servers

In terminal 1 (Backend on `http://localhost:5000`):
```bash
npm run dev:server
```

In terminal 2 (Frontend on `http://localhost:5173`):
```bash
npm run dev:client
```

---

## Demo Accounts (Local Development Only)

All seeded accounts and sample records carry `isDemo: true` and are visually badged as **Demo Data** so they are never confused with real citizen records.

| Role | Email | Password |
| :--- | :--- | :--- |
| Citizen (Demo) | `citizen.demo@civicvoice.local` | `CitizenDemo@2026` |
| Super Admin (Demo) | `admin.demo@civicvoice.local` | `AdminDemo@2026` |
| Roads Dept Admin (Demo) | `roads.admin@civicvoice.local` | `DeptDemo@2026` |
| Field Staff Officer (Demo) | `staff.demo@civicvoice.local` | `StaffDemo@2026` |

---

## External Integrations Requiring User API Keys

CivicVoice operates cleanly out-of-the-box with honest fallbacks, and supports production integrations when you supply keys in `server/.env`:

1. **Gemini API (Server-Side AI Intent Extraction)**
   - Set `GEMINI_API_KEY=<your-google-ai-studio-key>` and `GEMINI_MODEL=gemini-2.5-flash`.
   - *Without key:* Uses deterministic local rule-based classification (`provider: "rule-fallback"`) and clearly surfaces this status in `/api/health` and the UI.

2. **Cloud Speech-to-Text & Text-to-Speech (`te-IN`, `hi-IN`, `en-IN`)**
   - Set `SPEECH_PROVIDER=google` and `GOOGLE_SPEECH_API_KEY=<your-google-cloud-speech-key>`.
   - *Without key:* `/api/voice/transcribe` and `/api/voice/speak` return HTTP `501` unconfigured status; the UI uses browser Web Speech API where supported and provides typed input fallback everywhere.

3. **Cloudinary Image Upload Storage**
   - Set `UPLOAD_PROVIDER=cloudinary`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`.
   - *Without keys:* Uses validated local disk uploads in `server/uploads/` (`UPLOAD_PROVIDER=local`) with image magic-byte verification.

4. **MongoDB Atlas / Production Database**
   - Set `MONGODB_URI=<your-mongodb-connection-string>` and `USE_MEMORY_DB=false`.

5. **Map Tiles (`client/.env`)**
   - Defaults to OpenStreetMap (`VITE_MAP_TILE_URL`); override to point at any production tile provider.

---

## Running Automated Tests

- **Backend Integration & Unit Tests (Vitest + Supertest + real MongoDB via `mongodb-memory-server`):**
  ```bash
  npm run test:server
  ```
- **Frontend Unit & Component Tests (Vitest + React Testing Library):**
  ```bash
  npm run test:client
  ```
- **End-to-End Browser Tests (Playwright + Chrome):**
  ```bash
  npm --prefix client run test:e2e
  ```
- **Lint & Production Build:**
  ```bash
  npm run lint:server
  npm run lint:client
  npm run build:client
  ```

---

## Docker Deployment

1. Optionally copy `.env.example` to `.env` if you want to provide custom `JWT_SECRET` or API keys (not required to run locally).
2. Build and launch MongoDB, Backend API (`http://localhost:5000`), and Nginx-served Frontend (`http://localhost:3000`):
   ```bash
   docker compose up --build -d
   ```
3. Visit `http://localhost:3000` (and backend health at `http://localhost:5000/health`). Demo data is seeded automatically when the database is empty (`AUTO_SEED_DEMO=true`).
