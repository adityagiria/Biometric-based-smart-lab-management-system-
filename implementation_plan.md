# Biometric Smart Lab Management System — Implementation Plan

Build the full-stack application described in the project's README, Architecture, Insights, and TechStack documents.

## User Review Required

> [!IMPORTANT]
> **Database Credentials**: The plan uses default local development credentials. You will need MongoDB running locally (default port 27017) and MySQL running locally (default port 3306, user `root`). Please confirm or provide your credentials.

> [!IMPORTANT]
> **Email SMTP**: The email service requires SMTP credentials (e.g. a Gmail App Password). The code will read from environment variables (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`). You'll need to configure a `.env` file before testing email dispatch.

> [!IMPORTANT]
> **ESP32 Hardware Simulation**: Since we cannot connect a physical fingerprint sensor during development, the General Entry Portal will include a **simulated fingerprint scan** button (sends a mock biometric ID to the backend). The API is designed so the real ESP32 can call the same endpoint (`POST /api/auth/scan`) when hardware is connected.

## Open Questions

> [!NOTE]
> 1. Do you have MongoDB and MySQL already installed locally, or should the app fall back to mock/in-memory data for initial development?
> 2. How many lab workstations should be seeded by default (e.g. 30 systems)?
> 3. For the admin password, should there be a default seeded admin account (e.g. `admin` / `admin123`)?

---

## Proposed Changes

### Project Structure

```
d:\adi\
├── server/                        # Node.js + Express backend
│   ├── package.json
│   ├── .env.example
│   ├── server.js                  # Entry point
│   ├── config/
│   │   ├── db.js                  # MongoDB + MySQL connections
│   │   └── mail.js                # Nodemailer transporter
│   ├── models/
│   │   ├── Student.js             # Mongoose model (MongoDB)
│   │   └── mysql/
│   │       ├── attendanceLogs.js  # MySQL table helpers
│   │       ├── workstations.js    # MySQL table helpers
│   │       └── feedback.js        # MySQL table helpers
│   ├── routes/
│   │   ├── auth.js                # POST /api/auth/scan, POST /api/auth/admin-login
│   │   ├── students.js            # CRUD /api/students
│   │   ├── attendance.js          # GET /api/attendance
│   │   ├── workstations.js        # GET /api/workstations
│   │   ├── feedback.js            # POST/GET /api/feedback
│   │   └── admin.js               # POST /api/admin/verify-password
│   ├── services/
│   │   ├── allocationEngine.js    # Picks next available workstation
│   │   └── emailService.js        # Sends emails via Nodemailer
│   └── middleware/
│       └── adminAuth.js           # bcrypt password check middleware
│
├── client/                        # React (Vite) frontend
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx                # Router: 3 portal routes
│   │   ├── index.css              # Global design system
│   │   ├── pages/
│   │   │   ├── GateDisplay.jsx    # General Entry Portal
│   │   │   ├── AdminPortal.jsx    # Admin Dashboard (tabs)
│   │   │   └── StudentPortal.jsx  # Student Dashboard
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── ScanSimulator.jsx  # Mock fingerprint scanner
│   │   │   ├── StudentCard.jsx    # Displays name/roll/system
│   │   │   ├── AttendanceTable.jsx
│   │   │   ├── FeedbackForm.jsx
│   │   │   ├── FeedbackInbox.jsx
│   │   │   ├── WorkstationMap.jsx # Visual grid of systems
│   │   │   ├── StudentDirectory.jsx
│   │   │   ├── EnrollmentForm.jsx # Admin-password-protected
│   │   │   └── StatsCard.jsx
│   │   └── utils/
│   │       └── api.js             # Axios/fetch wrapper
│   └── public/
│       └── favicon.svg
│
├── README(1).md
├── Architecture.md
├── Insights.md
└── TechStack.md
```

---

### Backend — Node.js + Express

#### [NEW] [package.json](file:///d:/adi/server/package.json)
Dependencies: `express`, `mongoose`, `mysql2`, `nodemailer`, `bcryptjs`, `cors`, `dotenv`, `body-parser`.

#### [NEW] [.env.example](file:///d:/adi/server/.env.example)
Template environment variables for MongoDB URI, MySQL credentials, SMTP config, admin password hash, and server port.

#### [NEW] [server.js](file:///d:/adi/server/server.js)
- Initializes Express app on port 5000
- Connects to MongoDB via Mongoose
- Connects to MySQL via mysql2 pool
- Creates MySQL tables if they don't exist (`attendance_logs`, `workstations`, `feedback`)
- Seeds 30 workstations on first run
- Seeds a default admin password hash
- Mounts all route modules under `/api`
- CORS enabled for the Vite dev server (port 5173)

#### [NEW] [config/db.js](file:///d:/adi/server/config/db.js)
- `connectMongo()` — Mongoose connection
- `mysqlPool` — mysql2 connection pool

#### [NEW] [config/mail.js](file:///d:/adi/server/config/mail.js)
- Creates a Nodemailer transporter from env vars

#### [NEW] [models/Student.js](file:///d:/adi/server/models/Student.js)
Mongoose schema:
```js
{
  name: String,
  rollNumber: String (unique),
  email: String,
  biometricId: String (unique),  // fingerprint template ID
  registeredAt: Date
}
```

#### [NEW] MySQL table helpers
- **attendanceLogs.js**: `id`, `student_id` (MongoDB _id ref), `roll_number`, `login_time`, `logout_time`, `workstation_id`, `date`
- **workstations.js**: `id`, `system_number`, `status` (available/occupied), `current_student_id`
- **feedback.js**: `id`, `student_id`, `roll_number`, `admin_name`, `feedback_text`, `created_at`, `email_sent`

#### [NEW] Routes

| Route | Method | Purpose |
|---|---|---|
| `/api/auth/scan` | POST | Receives biometric ID from ESP32/simulator → finds student → allocates workstation → logs attendance → returns student info + system number |
| `/api/auth/logout` | POST | Logs out student → frees workstation → records logout time |
| `/api/admin/verify-password` | POST | Validates admin password (bcrypt compare) |
| `/api/students` | GET | List all students |
| `/api/students` | POST | Register new student (admin-protected) |
| `/api/students/:id` | GET/PUT | Get or update student profile |
| `/api/attendance` | GET | Get attendance logs (filterable by date, roll number) |
| `/api/workstations` | GET | Get all workstations with current status |
| `/api/feedback` | POST | Submit feedback for a student → auto-send email |
| `/api/feedback/:studentId` | GET | Get feedback for a specific student |
| `/api/feedback` | GET | Get all feedback (admin view) |

#### [NEW] Services
- **allocationEngine.js**: Queries MySQL `workstations` for `status = 'available'`, picks first available, marks it `occupied`, returns system number.
- **emailService.js**: Takes student email, subject, and body → sends via Nodemailer transporter → returns success/fail.

---

### Frontend — React (Vite)

#### [NEW] [vite.config.js](file:///d:/adi/client/vite.config.js)
- Proxy `/api` to `http://localhost:5000`

#### [NEW] [index.css](file:///d:/adi/client/src/index.css)
Premium design system:
- Dark mode base (`#0a0a1a` background, `#e2e8f0` text)
- Accent gradient palette (purple-blue-cyan)
- Glassmorphism card styles (`backdrop-filter: blur`)
- CSS variables for spacing, border-radius, shadows
- Smooth transitions and micro-animations
- Google Font: **Inter**
- Responsive breakpoints

#### [NEW] [App.jsx](file:///d:/adi/client/src/App.jsx)
React Router with three main routes:
- `/` → Landing page with portal selection
- `/gate` → General Entry Portal (Gate Display)
- `/admin` → Admin Portal
- `/student` → Student Portal (login by roll number)

#### Pages

##### [NEW] [GateDisplay.jsx](file:///d:/adi/client/src/pages/GateDisplay.jsx)
- Full-screen dark UI optimized for a kiosk/terminal
- **ScanSimulator** component: button that sends a mock biometric ID to `POST /api/auth/scan`
- On successful scan: animated card displaying **Student Name**, **Roll Number**, **Allocated System Number**
- **"Add New Student"** button → prompts for admin password → on success shows **EnrollmentForm**
- Auto-resets to scan screen after 10 seconds

##### [NEW] [AdminPortal.jsx](file:///d:/adi/client/src/pages/AdminPortal.jsx)
Tab-based dashboard with sidebar navigation:
1. **Live Lab View** — `WorkstationMap` grid showing occupied/available systems
2. **Attendance Log** — `AttendanceTable` with date filters and roll number search
3. **Student Directory** — `StudentDirectory` list with search
4. **Feedback Manager** — `FeedbackForm` + sent feedback history
5. **Reports** — Summary statistics and export

##### [NEW] [StudentPortal.jsx](file:///d:/adi/client/src/pages/StudentPortal.jsx)
- Login screen: enter roll number to access personal dashboard
- **Dashboard**: attendance percentage, total hours, current/past allocated systems
- **Attendance History**: personal log with present/absent indicators
- **Feedback Inbox**: list of received feedback with timestamps
- **Profile**: view/update email and personal info

#### Components
- **Navbar.jsx**: Top bar with portal title + navigation
- **ScanSimulator.jsx**: Fingerprint icon animation + dropdown to pick a biometric ID for testing
- **StudentCard.jsx**: Glassmorphism card showing name, roll, system
- **AttendanceTable.jsx**: Sortable/filterable data table
- **FeedbackForm.jsx**: Textarea + student selector + submit
- **FeedbackInbox.jsx**: List of feedback cards for student view
- **WorkstationMap.jsx**: CSS grid of workstation tiles (green=available, red=occupied, shows student name)
- **StudentDirectory.jsx**: Searchable list of all students
- **EnrollmentForm.jsx**: Form fields (name, roll, email, biometric ID) for adding new students
- **StatsCard.jsx**: Animated stat display (total students, present today, etc.)

---

## Verification Plan

### Automated Tests
```bash
# Start backend
cd d:\adi\server && npm start

# Start frontend
cd d:\adi\client && npm run dev
```

### Manual Verification
1. **Gate Display Flow**: Open `/gate` → click scan simulator → verify student card appears with name, roll number, and allocated system number → verify workstation status updates
2. **Add Student Flow**: Click "Add Student" → enter wrong password → verify rejection → enter correct password → fill form → submit → verify new student in directory
3. **Admin Portal**: Open `/admin` → check Live Lab View updates after scans → search attendance by roll number → submit feedback → verify email sent (check SMTP logs)
4. **Student Portal**: Open `/student` → login with roll number → verify attendance history matches → check feedback inbox shows admin's feedback
5. **Logout Flow**: Trigger logout → verify workstation freed → verify logout timestamp recorded
