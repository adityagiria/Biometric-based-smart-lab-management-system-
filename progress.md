# Progress Tracker

> **Last Updated:** 2026-06-28 12:05 IST  
> **Reference:** [Implementation Plan](file:///C:/Users/piyus/.gemini/antigravity-ide/brain/56cd692f-63ad-46b6-bc1c-1cbb2a3eeda8/implementation_plan.md)

---

## Legend
- ✅ Completed
- 🔄 In Progress
- ⬜ Not Started

---

## 1. Documentation (Pre-Development)

| Item | Status | Notes |
|---|---|---|
| README — Overview, Problem, Solution | ✅ | Already existed |
| README — Admin Portal section | ✅ | Added: login/logout tracking, roll number directory, system allocation, presence status, performance feedback, automated email, bulk actions |
| README — Student Portal section | ✅ | Added: personal dashboard, allocated system info, attendance status, feedback inbox, email notifications, profile management |
| README — General Entry Portal section | ✅ | Added: real-time authentication display (name, roll, system), student registration with admin password protection |
| Architecture.md | ✅ | Rewritten: system block diagram, five-layer architecture, lab entry workflow, student registration workflow |
| Insights.md | ✅ | Rewritten: core rationale, data flow diagram, key strengths, technical challenges & mitigation table, future roadmap |
| TechStack.md | ✅ | Rewritten: stack diagram, frontend/backend/DB specs, hardware stack, network protocols |

---

## 2. Backend — Node.js + Express (`d:\adi\server\`)

### 2.1 Project Setup

| Item | Status | File(s) | Notes |
|---|---|---|---|
| package.json | ✅ | [package.json](file:///d:/adi/server/package.json) | express, mongoose, mysql2, nodemailer, bcryptjs, cors, dotenv, body-parser |
| .env.example | ✅ | [.env.example](file:///d:/adi/server/.env.example) | Template with all env vars |
| .env | ✅ | [.env](file:///d:/adi/server/.env) | Working dev config (SMTP blank → console fallback) |
| npm install | ✅ | node_modules/ | 105 packages installed |

### 2.2 Configuration

| Item | Status | File(s) | Notes |
|---|---|---|---|
| MongoDB connection (Mongoose) | ✅ | [config/db.js](file:///d:/adi/server/config/db.js) | `connectMongo()` with graceful error logging |
| MySQL connection pool (mysql2) | ✅ | [config/db.js](file:///d:/adi/server/config/db.js) | `mysqlPool` with connection limit 10 |
| MySQL table auto-creation | ✅ | [config/db.js](file:///d:/adi/server/config/db.js) | `initMysqlTables()` — creates attendance_logs, workstations, feedback, admin_config |
| Nodemailer transporter | ✅ | [config/mail.js](file:///d:/adi/server/config/mail.js) | SMTP transporter with verify check; null fallback if no creds |

### 2.3 Models

| Item | Status | File(s) | Notes |
|---|---|---|---|
| Student (Mongoose/MongoDB) | ✅ | [models/Student.js](file:///d:/adi/server/models/Student.js) | Schema: name, rollNumber (unique), email, biometricId (unique), registeredAt |
| attendance_logs (MySQL) | ✅ | [models/mysql/attendanceLogs.js](file:///d:/adi/server/models/mysql/attendanceLogs.js) | logIn, logOut, getAll (filterable), getByStudent, getCurrentlyPresent |
| workstations (MySQL) | ✅ | [models/mysql/workstations.js](file:///d:/adi/server/models/mysql/workstations.js) | getAll, getAvailable, allocate, release, getByStudentId, seed |
| feedback (MySQL) | ✅ | [models/mysql/feedback.js](file:///d:/adi/server/models/mysql/feedback.js) | create, markEmailSent, getAll, getByStudent |

### 2.4 Services

| Item | Status | File(s) | Notes |
|---|---|---|---|
| Allocation Engine | ✅ | [services/allocationEngine.js](file:///d:/adi/server/services/allocationEngine.js) | Checks existing allocation → finds first available → marks occupied |
| Email Service | ✅ | [services/emailService.js](file:///d:/adi/server/services/emailService.js) | sendFeedbackEmail (styled HTML), sendAllocationEmail; console fallback |

### 2.5 Middleware

| Item | Status | File(s) | Notes |
|---|---|---|---|
| Admin auth (bcrypt) | ✅ | [middleware/adminAuth.js](file:///d:/adi/server/middleware/adminAuth.js) | Reads hash from admin_config table, bcrypt.compare |

### 2.6 Routes (API Endpoints)

| Route | Method | Status | File | Purpose |
|---|---|---|---|---|
| `/api/auth/scan` | POST | ✅ | [routes/auth.js](file:///d:/adi/server/routes/auth.js) | Biometric scan → find student → allocate workstation → log attendance |
| `/api/auth/logout` | POST | ✅ | [routes/auth.js](file:///d:/adi/server/routes/auth.js) | Free workstation → record logout time |
| `/api/admin/verify-password` | POST | ✅ | [routes/admin.js](file:///d:/adi/server/routes/admin.js) | bcrypt verify admin password |
| `/api/students` | GET | ✅ | [routes/students.js](file:///d:/adi/server/routes/students.js) | List all (with search) |
| `/api/students` | POST | ✅ | [routes/students.js](file:///d:/adi/server/routes/students.js) | Register new student (admin-protected) |
| `/api/students/:id` | GET | ✅ | [routes/students.js](file:///d:/adi/server/routes/students.js) | Get single student |
| `/api/students/:id` | PUT | ✅ | [routes/students.js](file:///d:/adi/server/routes/students.js) | Update profile |
| `/api/attendance` | GET | ✅ | [routes/attendance.js](file:///d:/adi/server/routes/attendance.js) | Filterable (rollNumber, dateFrom, dateTo, limit) |
| `/api/attendance/present` | GET | ✅ | [routes/attendance.js](file:///d:/adi/server/routes/attendance.js) | Currently present students |
| `/api/attendance/student/:id` | GET | ✅ | [routes/attendance.js](file:///d:/adi/server/routes/attendance.js) | Per-student history |
| `/api/workstations` | GET | ✅ | [routes/workstations.js](file:///d:/adi/server/routes/workstations.js) | All workstations with status |
| `/api/feedback` | POST | ✅ | [routes/feedback.js](file:///d:/adi/server/routes/feedback.js) | Submit feedback → auto-email |
| `/api/feedback` | GET | ✅ | [routes/feedback.js](file:///d:/adi/server/routes/feedback.js) | All feedback (admin view) |
| `/api/feedback/:studentId` | GET | ✅ | [routes/feedback.js](file:///d:/adi/server/routes/feedback.js) | Per-student feedback |
| `/api/health` | GET | ✅ | [server.js](file:///d:/adi/server/server.js) | Health check endpoint |

### 2.7 Server Entry Point

| Item | Status | File(s) | Notes |
|---|---|---|---|
| server.js | ✅ | [server.js](file:///d:/adi/server/server.js) | Connects DBs → init tables → seed workstations (30) → seed admin password (admin123) → init SMTP → start on port 5000 |

---

## 3. Frontend — React + Vite (`d:\adi\client\`)

### 3.1 Project Setup

| Item | Status | File(s) | Notes |
|---|---|---|---|
| package.json | ✅ | [package.json](file:///d:/adi/client/package.json) | react, react-dom, react-router-dom |
| vite.config.js | ✅ | [vite.config.js](file:///d:/adi/client/vite.config.js) | Proxies `/api` → `http://localhost:5000` |
| index.html | ✅ | [index.html](file:///d:/adi/client/index.html) | SEO meta, Inter font, favicon |
| favicon.svg | ✅ | [public/favicon.svg](file:///d:/adi/client/public/favicon.svg) | Gradient SVG with biometric icon |
| npm install | ✅ | node_modules/ | 70 packages installed |

### 3.2 Design System

| Item | Status | File(s) | Notes |
|---|---|---|---|
| index.css | ✅ | [src/index.css](file:///d:/adi/client/src/index.css) | CSS custom properties, dark mode (#0a0a1a), glassmorphism, gradients, micro-animations, responsive breakpoints, Inter font |

### 3.3 Utilities

| Item | Status | File(s) | Notes |
|---|---|---|---|
| API wrapper | ✅ | [src/utils/api.js](file:///d:/adi/client/src/utils/api.js) | Centralized fetch wrapper for all 15 API endpoints |

### 3.4 Components

| Component | Status | File | Purpose |
|---|---|---|---|
| Navbar | ✅ | [Navbar.jsx](file:///d:/adi/client/src/components/Navbar.jsx) | Top bar with title + back-to-home link |
| ScanSimulator | ✅ | [ScanSimulator.jsx](file:///d:/adi/client/src/components/ScanSimulator.jsx) | Pulsing fingerprint button + biometric ID selector/input |
| StudentCard | ✅ | [StudentCard.jsx](file:///d:/adi/client/src/components/StudentCard.jsx) | Glassmorphism card: name, roll, system number |
| StatsCard | ✅ | [StatsCard.jsx](file:///d:/adi/client/src/components/StatsCard.jsx) | Animated stat display (icon, label, value) |
| AttendanceTable | ✅ | [AttendanceTable.jsx](file:///d:/adi/client/src/components/AttendanceTable.jsx) | Sortable table with date/time formatting, status badges |
| FeedbackForm | ✅ | [FeedbackForm.jsx](file:///d:/adi/client/src/components/FeedbackForm.jsx) | Student selector + reviewer name + textarea + auto-email |
| FeedbackInbox | ✅ | [FeedbackInbox.jsx](file:///d:/adi/client/src/components/FeedbackInbox.jsx) | Feedback cards with admin name, timestamp, email status |
| WorkstationMap | ✅ | [WorkstationMap.jsx](file:///d:/adi/client/src/components/WorkstationMap.jsx) | CSS grid of tiles (green=available, red=occupied) |
| StudentDirectory | ✅ | [StudentDirectory.jsx](file:///d:/adi/client/src/components/StudentDirectory.jsx) | Debounced searchable student table |
| EnrollmentForm | ✅ | [EnrollmentForm.jsx](file:///d:/adi/client/src/components/EnrollmentForm.jsx) | 2-step: admin password → registration form |

### 3.5 Pages

| Page | Status | File | Route | Features |
|---|---|---|---|---|
| Landing | ✅ | [App.jsx](file:///d:/adi/client/src/App.jsx) | `/` | 3 portal cards with gradient top borders |
| Gate Display | ✅ | [GateDisplay.jsx](file:///d:/adi/client/src/pages/GateDisplay.jsx) | `/gate` | Scan simulator, result card (auto-reset 10s), enrollment modal |
| Admin Portal | ✅ | [AdminPortal.jsx](file:///d:/adi/client/src/pages/AdminPortal.jsx) | `/admin` | Sidebar + 5 tabs: Live Lab, Attendance, Students, Feedback, Reports |
| Student Portal | ✅ | [StudentPortal.jsx](file:///d:/adi/client/src/pages/StudentPortal.jsx) | `/student` | Roll-number login + 4 tabs: Dashboard, Attendance, Feedback, Profile |

### 3.6 Router

| Item | Status | File(s) | Notes |
|---|---|---|---|
| App.jsx | ✅ | [App.jsx](file:///d:/adi/client/src/App.jsx) | React Router: `/`, `/gate`, `/admin`, `/student` |
| main.jsx | ✅ | [main.jsx](file:///d:/adi/client/src/main.jsx) | BrowserRouter wrapping App |

---

## 4. Verification

| Check | Status | Result |
|---|---|---|
| Frontend build (`vite build`) | ✅ | 115 modules, 0 errors, built in 2.01s |
| Frontend dev server | ✅ | Running on `http://localhost:5173` |
| Landing page renders | ✅ | All 3 portal cards visible |
| Backend server | ✅ | Running on port 5000 (in-memory DB fallback active) |
| End-to-end flow test | ✅ | All ESP32 + core API endpoints verified |
| ESP32 scan endpoint | ✅ | `POST /api/esp/scan` → returns student info + workstation |
| ESP32 logout endpoint | ✅ | `POST /api/esp/logout` → frees workstation + logs time |
| ESP32 next-id endpoint | ✅ | `GET /api/esp/next-id` → returns next available slot |
| ESP32 enrollment flow | ✅ | start → status → fingerprint → student created |

---

## 5. Configuration Defaults

| Setting | Value |
|---|---|
| Backend port | 5000 |
| Frontend port | 5173 |
| MongoDB URI | `mongodb://localhost:27017/biometric_lab` |
| MySQL | `localhost:3306`, user `root`, no password, database `biometric_lab` |
| Admin password | `admin123` (bcrypt hashed on first boot) |
| Total workstations | 30 (seeded as System-1 through System-30) |
| SMTP | Not configured (emails logged to console) |

---

## 6. Change Log

### 6.1 — Landing Page Redesign (2026-06-26 09:04 IST)

**What changed:**
- Replaced the old 3-portal-card landing page with a unified landing page
- New landing page layout:
  - Left panel: **General Entry Portal** (fingerprint scan simulator, result card, add-student button) — embedded directly instead of separate `/gate` route
  - Right panel: **Login card** with toggle tabs (Admin / Student)
    - Admin tab: password field → navigates to `/admin`
    - Student tab: roll number field → navigates to `/student`
- Removed separate `/gate` route; gate display now lives on `/`
- `StudentPortal.jsx` updated to accept pre-authenticated state via `useLocation()` so login from landing page carries through without re-entering roll number
- `AdminPortal.jsx` updated to accept admin auth state from navigation
- New CSS added to `index.css` for the split landing layout and login toggle tabs

**Files modified:**
- [App.jsx](file:///d:/adi/client/src/App.jsx) — Rewrote Landing component + removed `/gate` route
- [StudentPortal.jsx](file:///d:/adi/client/src/pages/StudentPortal.jsx) — Accept location state for pre-login
- [AdminPortal.jsx](file:///d:/adi/client/src/pages/AdminPortal.jsx) — Accept location state for admin auth
- [index.css](file:///d:/adi/client/src/index.css) — New landing split layout + login toggle styles

### 6.2 — Portal Redirection, Back to Home, and Logout Redirect (2026-06-26 09:12 IST)

**What will change:**
- `StudentPortal.jsx`:
  - Add "Back to Home" button to Student Portal login screen.
  - Update logout click handler to clear credentials and redirect to `/` (home page).
- `AdminPortal.jsx`:
  - Add check for `state.authenticated` so direct navigation to `/admin` redirects to `/` (home page).
  - Add a "Logout" button to the sidebar navigation that redirects back to `/`.

**Files to modify:**
- [StudentPortal.jsx](file:///d:/adi/client/src/pages/StudentPortal.jsx) (Done)
- [AdminPortal.jsx](file:///d:/adi/client/src/pages/AdminPortal.jsx) (Done)

### 6.3 — Database Mock Fallback Engine (2026-06-26 09:14 IST)

**What will change:**
- `db.js`:
  - If MongoDB or MySQL fails to connect, enable a global in-memory database mock fallback.
  - Monkeypatch mongoose `Student` model's static methods (`find`, `findById`, `findOne`, `create`, `findByIdAndUpdate`) to support in-memory CRUD.
  - Monkeypatch `mysqlPool.query` to intercept, parse, and execute queries on in-memory arrays representing MySQL tables (`workstations`, `attendance_logs`, `feedback`, `admin_config`).
  - Automatically seed one default student (`CSE-2024-042`) so that student portal can be tested out-of-the-box.

**Files to modify:**
- [db.js](file:///d:/adi/server/config/db.js) (Done)

### 6.4 — Dedicated Login Portal Page (2026-06-26 09:22 IST)

**What will change:**
- `App.jsx`:
  - Extract the Admin/Student login card and forms into a new page component/route `/login`.
  - Landing page (`/`) will become a clean, focused general entry kiosk display (left panel from before).
  - Add a "🔐 Portal Login" navigation button on the top-right of the landing page that redirects the user to `/login`.
  - Add a "🏠 Back to Entry Portal" button at the bottom of the login card on `/login`.
- `StudentPortal.jsx` & `AdminPortal.jsx`:
  - If a user tries to access `/student` or `/admin` directly without being authenticated, automatically redirect them to `/login`.
- `index.css`:
  - Style the dedicated `/login` page layout (centered glassmorphism login card).
  - Adjust landing layout for single-panel kiosk mode.

**Files to modify:**
- [App.jsx](file:///d:/adi/client/src/App.jsx) (Done)
- [StudentPortal.jsx](file:///d:/adi/client/src/pages/StudentPortal.jsx) (Done)
- [AdminPortal.jsx](file:///d:/adi/client/src/pages/AdminPortal.jsx) (Done)
- [index.css](file:///d:/adi/client/src/index.css) (Done)

### 6.5 — Lightfall Shader Background (2026-06-26 09:30 IST)

**What will change:**
- `Lightfall.jsx` [NEW]:
    - Create a new component at `client/src/components/Lightfall.jsx` containing the OGL WebGL shader code provided by the user.
- `Lightfall.css` [NEW]:
    - Create a basic styling sheet to allow absolute full-screen coverage.
- `App.jsx`:
    - Import and render `Lightfall` on both the general entry landing page (`/`) and the dedicated portal login page (`/login`) as a premium background animation.
    - Set relative positioning on containers to allow the shader canvas to render underneath cards properly.

**Files to modify:**
- [Lightfall.jsx](file:///d:/adi/client/src/components/Lightfall.jsx) [NEW] (Done)
- [Lightfall.css](file:///d:/adi/client/src/components/Lightfall.css) [NEW] (Done)
- [App.jsx](file:///d:/adi/client/src/App.jsx) (Done)

### 6.6 — High-Fidelity Biometric Fingerprint Graphic (2026-06-26 09:34 IST)

**What will change:**
- `ScanSimulator.jsx`:
  - Replace the waving hand emoji (`🖐️`) with a high-fidelity glowing fingerprint asset (`/fingerprint.png`).
- `index.css`:
  - Add styles for `.fingerprint-scan-img` supporting screen mix-blend-mode (removing the black background from the generated image), drop-shadow glows, and hover transition scales.

**Files to modify:**
- [ScanSimulator.jsx](file:///d:/adi/client/src/components/ScanSimulator.jsx) (Done)
- [index.css](file:///d:/adi/client/src/index.css) (Done)

### 6.7 — ShapeGrid Background Animation (2026-06-26 09:37 IST)

**What will change:**
- `ShapeGrid.jsx` [NEW]:
    - Create a new component at `client/src/components/ShapeGrid.jsx` containing the dynamic interactive shape matrix shader code provided by the user.
- `ShapeGrid.css` [NEW]:
    - Create a basic styling sheet to position the canvas component absolutely.
- `App.jsx`:
    - Import and render `ShapeGrid` on the main entry landing page (`/`) and the portal login page (`/login`) as the primary interactive background animation instead of `Lightfall`.

**Files to modify:**
- [ShapeGrid.jsx](file:///d:/adi/client/src/components/ShapeGrid.jsx) [NEW] (Done)
- [ShapeGrid.css](file:///d:/adi/client/src/components/ShapeGrid.css) [NEW] (Done)
- [App.jsx](file:///d:/adi/client/src/App.jsx) (Done)

### 6.8 — Galaxy Shader Background Animation (2026-06-26 09:44 IST)

**What will change:**
- `Galaxy.jsx` [NEW]:
    - Create a new component at `client/src/components/Galaxy.jsx` containing the dynamic interactive cosmic star shader code provided by the user.
- `Galaxy.css` [NEW]:
    - Create a basic styling sheet to position the canvas component absolutely.
- `App.jsx`:
    - Replace `ShapeGrid` with `Galaxy` on the main entry landing page (`/`) as the primary interactive background animation.

**Files to modify:**
- [Galaxy.jsx](file:///d:/adi/client/src/components/Galaxy.jsx) [NEW] (Done)
- [Galaxy.css](file:///d:/adi/client/src/components/Galaxy.css) [NEW] (Done)
- [App.jsx](file:///d:/adi/client/src/App.jsx) (Done)

### 6.9 — Galaxy Star Colors and Cursor Interaction Fix (2026-06-26 09:50 IST)

**What will change:**
- `Galaxy.jsx`:
  - Change the `mousemove` and `mouseleave` listeners to attach to the `window` and `document` instead of the local container element `ctn` (since `ctn` has `pointer-events: none` to avoid breaking clicks on overlay elements, which prevents direct element-level mouse event triggers).
- `App.jsx`:
  - Set `saturation` prop to `1.0` or higher to enable star colors.
  - Set `hueShift` prop to `200` to shift star colors to a premium cosmic palette (blues, cyans, and purples) matching the actual React Bits theme, replacing the default yellow stars.

**Files to modify:**
- [Galaxy.jsx](file:///d:/adi/client/src/components/Galaxy.jsx) (Done)
- [App.jsx](file:///d:/adi/client/src/App.jsx) (Done)

### 6.10 — Black and Glassy Theme Integration (2026-06-26 10:00 IST)

**What changed:**
- `index.css`:
  - Set `--bg-primary` to `#000000` (pure black) and `--bg-secondary` to `#050505` (very dark charcoal).
  - Modified `--bg-card` and `--bg-card-hover` to translucent white glass variables (`rgba(255,255,255,0.03)` and `rgba(255,255,255,0.06)`).
  - Adjusted `--border-color` and `--border-color-accent` to be lighter and more translucent white glass borders.
  - Upgraded `.sidebar` styling to make it a transparent, glassy blur sidebar (`backdrop-filter: blur(20px)`).
  - Replaced non-black radial backgrounds in `.landing`, `.login-page`, and `.gate-screen` with pure black (`#000000`).
  - Added subtle moving neon glow elements inside the main content container (`.admin-layout::before`) for a glassy backdrop.
  - Styled modals (`.modal-content`) to have frosted glassmorphism overlays.
- `Navbar.jsx`:
  - Confirmed the top bar background features a translucent glassy background (`rgba(0, 0, 0, 0.4)` with `backdrop-filter: blur(16px)`).
- `App.jsx`:
  - Changed the `backgroundColor` prop on the `<Lightfall>` component from `#0A29FF` (blue) to `#000000` (black) so the dedicated login page renders light streaks over a deep black background.
- `db.js`:
  - Fixed `Student.find` in-memory database mock fallback to support chainable `sort()` method, avoiding TypeError during student list API requests.

**Files modified:**
- [index.css](file:///d:/adi/client/src/index.css) (Done)
- [App.jsx](file:///d:/adi/client/src/App.jsx) (Done)
- [db.js](file:///d:/adi/server/config/db.js) (Done)
- [walkthrough.md](file:///C:/Users/piyus/.gemini/antigravity-ide/brain/56cd692f-63ad-46b6-bc1c-1cbb2a3eeda8/walkthrough.md) (Done)

### 6.11 — PrismaticBurst Shader Background for Login Page (2026-06-26 10:45 IST)

**What changed:**
- `PrismaticBurst.jsx` [NEW]:
  - Created a new component at `client/src/components/PrismaticBurst.jsx` containing the 3D rotating colored light ray burst shader.
- `PrismaticBurst.css` [NEW]:
  - Created absolute positioning styles for the canvas wrapper.
- `App.jsx`:
  - Replaced the `<Lightfall>` background component on `/login` with the `<PrismaticBurst>` component.

**Files modified:**
- [PrismaticBurst.jsx](file:///d:/adi/client/src/components/PrismaticBurst.jsx) [NEW] (Done)
- [PrismaticBurst.css](file:///d:/adi/client/src/components/PrismaticBurst.css) [NEW] (Done)
- [App.jsx](file:///d:/adi/client/src/App.jsx) (Done)

### 6.12 — Minimalist Cyber Theme: Emoji Removal, Typography, and Transparent Island (2026-06-26 10:50 IST)

**What changed:**
- **Emoji Removal**: Stripped all icons and emojis from navigation bars, card lists, buttons, tabs, page headers, directories, search forms, and registration modal views across all React pages.
- **Font & Typography Upgrade**:
  - Replaced the default font with `Outfit` and `Space Grotesk` imported from Google Fonts inside `index.html`.
  - Configured headings to utilize `Space Grotesk` and general components/body texts to use `Outfit` for a premium tech-forward cyber aesthetic.
  - Adjusted primary text variables (`--text-primary` to `#ffffff`, `--text-secondary` to `#cccccc`, and `--text-muted` to `#888888`) for high contrast silver/white contrast on deep black layouts.
- **Transparent Login Island**: Styled the dedicated login page card (`.login-card`) to be completely transparent glass (`background: rgba(255,255,255,0.01)` and a thin translucent border) on top of the moving background.
- **White Background Shader Rays**: Configured the `<PrismaticBurst>` component color props to use pure white (`#ffffff`), producing white rays reflecting over the black viewport container.

**Files modified:**
- [index.html](file:///d:/adi/client/index.html) (Done)
- [index.css](file:///d:/adi/client/src/index.css) (Done)
- [App.jsx](file:///d:/adi/client/src/App.jsx) (Done)
- [Navbar.jsx](file:///d:/adi/client/src/components/Navbar.jsx) (Done)
- [AdminPortal.jsx](file:///d:/adi/client/src/pages/AdminPortal.jsx) (Done)
- [StudentPortal.jsx](file:///d:/adi/client/src/pages/StudentPortal.jsx) (Done)
- [GateDisplay.jsx](file:///d:/adi/client/src/pages/GateDisplay.jsx) (Done)
- [EnrollmentForm.jsx](file:///d:/adi/client/src/components/EnrollmentForm.jsx) (Done)
- [StudentCard.jsx](file:///d:/adi/client/src/components/StudentCard.jsx) (Done)
- [FeedbackForm.jsx](file:///d:/adi/client/src/components/FeedbackForm.jsx) (Done)
- [StudentDirectory.jsx](file:///d:/adi/client/src/components/StudentDirectory.jsx) (Done)
- [FeedbackInbox.jsx](file:///d:/adi/client/src/components/FeedbackInbox.jsx) (Done)
- [AttendanceTable.jsx](file:///d:/adi/client/src/components/AttendanceTable.jsx) (Done)

### 6.13 — Monochromatic White Stars on Landing Page (2026-06-26 12:00 IST)

**What changed:**
- `App.jsx`:
  - Updated the `<Galaxy>` component prop `saturation` from `1.0` to `0.0`, rendering all stars in monochromatic white to match the monochromatic theme of the background.

**Files modified:**
- [App.jsx](file:///d:/adi/client/src/App.jsx) (Done)

### 6.14 — Maroon and White Layout Theme (2026-06-26 12:05 IST)

**What changed:**
- `index.css`:
  - Updated theme accent color variables to maroon (`#800000`) and white (`#ffffff`).
  - Switched main scrollbar thumb colors to semi-transparent maroon.
  - Re-styled active sidebar navigation links with maroon backgrounds and thick borders.
  - Re-mapped the main dashboard background glow animation (`.admin-layout::before`) to pulse with deep maroon hues.
- `App.jsx`:
  - Configured `<PrismaticBurst>` component colors prop to cycle between maroon (`#800000`) and white (`#ffffff`) ray bursts.

**Files modified:**
- [index.css](file:///d:/adi/client/src/index.css) (Done)
- [App.jsx](file:///d:/adi/client/src/App.jsx) (Done)

### 6.15 — ESP32 Pin Conflict, Wi-Fi Configuration, & Local Network Setup (2026-06-28 12:05 IST)

**What changed:**
- `esp32_fingerprint.ino`:
  - Moved fingerprint sensor TX/RX pins from GPIO 2/4 to GPIO 13/14 to bypass ESP32 bootloader strapping pin conflicts (which caused the chip to freeze on boot).
  - Updated Wi-Fi configuration with actual SSID (`NARZO 70X 5G`) and password (`9279269383`).
  - Added connection error and HTTP status logging inside the polling loop to help diagnose network/firewall issues.
- `server.js` (Backend):
  - Updated `app.listen()` to listen explicitly on network interface `0.0.0.0` (all IPv4 network interfaces) instead of default interface. This enables both the local web frontend (over loopback) and the remote ESP32 (over the local Wi-Fi IP address) to communicate with the server.
- `vite.config.js` (Frontend Proxy):
  - Changed API proxy target address to use explicit IPv4 `127.0.0.1:5000` rather than `localhost:5000` to prevent IPv6 routing failures on Linux.
- `api.js` (Frontend API Wrapper):
  - Refactored `request` fetch wrapper to check response headers for `application/json` before executing `res.json()`, resolving parsing crashes on empty or HTML-based HTTP errors.

**Files modified:**
- [esp32_fingerprint.ino](file:///home/piyush/Downloads/Biometric-based-smart-lab-management-system--basic-frontend/esp32_firmware/esp32_fingerprint.ino) (Done)
- [server.js](file:///home/piyush/Downloads/Biometric-based-smart-lab-management-system--basic-frontend/server/server.js) (Done)
- [vite.config.js](file:///home/piyush/Downloads/Biometric-based-smart-lab-management-system--basic-frontend/client/vite.config.js) (Done)
- [api.js](file:///home/piyush/Downloads/Biometric-based-smart-lab-management-system--basic-frontend/client/src/utils/api.js) (Done)











