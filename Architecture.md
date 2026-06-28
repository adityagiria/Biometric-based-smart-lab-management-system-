# System Architecture

The Biometric Based Smart Lab Management System consists of a hardware layer (ESP32 + Fingerprint Sensor) interfacing with a centralized backend service. This backend handles biometric mapping, system allocation, feedback logging, and email notifications, serving three distinct frontend applications/portals.

## System Block Diagram

```text
       ┌────────────────────────┐
       │   Fingerprint Sensor   │
       └───────────┬────────────┘
                   │ Biometric Data
                   ▼
       ┌────────────────────────┐
       │ ESP32 Microcontroller  │
       └───────────┬────────────┘
                   │ Wi-Fi / HTTP REST
                   ▼
 ┌────────────────────────────────────────────────────────┐
 │               Node.js + Express Backend                │
 │  ┌───────────────────────┐  ┌───────────────────────┐  │
 │  │   Allocation Engine   │  │   Email Service       │  │
 │  └───────────────────────┘  │   (SMTP / Nodemailer) │  │
 └─────────────┬───────────────────────────┬──────────────┘
               │                           │
        ┌──────┴──────┐             ┌──────┴──────┐
        ▼             ▼             ▼             ▼
     MongoDB        MySQL        [SMTP]         Gmail/
   (Templates,   (Attendance,   (Outgoing     Outlook
    Profiles)    Allocations)    Feedback)  (Student Email)
        │
        ├───────────────────────────┼──────────────────────────┐
        ▼                           ▼                          ▼
┌───────────────┐           ┌───────────────┐          ┌───────────────┐
│ Admin Portal  │           │ Student Portal│          │ General Entry │
│  (Management, │           │  (Personal    │          │  Portal /     │
│   Feedback,   │           │   Dashboard,  │          │  Gate Display │
│   Analytics)  │           │   Feedback)   │          │  (Roll, Name, │
└───────────────┘           └───────────────┘          │   Alloc. Sys, │
                                                       │   Enrollment) │
                                                       └───────────────┘
```

## Five-Layer Architecture

### 1. Input & Physical Layer
- **Optical/Capacitive Fingerprint Sensor**: Scans student fingerprint patterns and generates unique templates.
- **ESP32 Microcontroller**: Captures data from the sensor, manages local state, handles Wi-Fi connectivity, and issues REST API calls to the backend.
- **Admin Authentication Input**: Password input device (or on-screen keypad) at the Gate Display to unlock student registration.

### 2. Processing & Application Layer
- **Node.js & Express API Gateway**: Orchestrates requests from portals and ESP32.
- **Allocation Engine**: Dynamically matches active students to available computer systems based on current lab occupancy.
- **Notification Service**: Integrates Nodemailer/SMTP to trigger automatic feedback and system allocation emails to students.
- **Security & Authorization Module**: Handles Admin password hashing and route validation for registration.

### 3. Data & Storage Layer
- **MongoDB (NoSQL)**: Stores biometric template mappings, student profiles, and rich text feedback history.
- **MySQL (Relational)**: Stores high-integrity transaction logs, login/logout timestamps, system allocation maps, and attendance metrics.

### 4. Integration & Communication Layer
- **REST APIs**: Secure endpoints for hardware communication, student authentication, and admin updates.
- **SMTP Gateway**: Handles transport of automated emails to student mailboxes.
- **WebSockets / Poll (Optional)**: Real-time update channel for dashboard screens.

### 5. Presentation Layer (Portals)
- **General Entry Portal / Gate Display**: Standalone UI installed at the entry scanner. Shows Name, Roll No, and Assigned System. Features an Admin-password-protected student enrollment screen.
- **Admin Portal**: Desktop dashboard featuring live lab views, attendance reports, student directories, and the Performance Feedback manager.
- **Student Portal**: Responsive web portal for students to review their logs, system status, and feedback history.

---

## Detailed Lab Entry & Allocation Workflow

```text
 Student                    Gate Display                ESP32 & Sensor              Backend & DB
 ────────                   ────────────                ──────────────              ────────────
    │                            │                            │                           │
    │ Scan Fingerprint           │                            │                           │
    ├────────────────────────────┼───────────────────────────>│                           │
    │                            │                            │ Post /api/auth            │
    │                            │                            ├──────────────────────────>│
    │                            │                            │                           │ Find Student, Verify Template
    │                            │                            │                           │ Allocate System, Mark Log
    │                            │                            │ <─────────────────────────┤ Return Status + Allocation
    │                            │ Display Roll, Name, Sys No │                           │
    │                            │<───────────────────────────┤                           │
    │ View Allocated System      │                            │                           │
    │<───────────────────────────┤                            │                           │
```

## Student Registration Workflow

```text
   Admin                   Gate Display                                             Backend & DB
   ─────                   ────────────                                             ────────────
     │                          │                                                         │
     │ Click Add Student        │                                                         │
     ├─────────────────────────>│                                                         │
     │                          │ Prompt: Enter Admin Password                            │
     │                          │<────────────────────────────                            │
     │ Enter Admin Password     │                                                         │
     ├─────────────────────────>│ Verify Password                                         │
     │                          ├────────────────────────────────────────────────────────>│
     │                          │                                                         │ Match? (bcrypt check)
     │                          │ <───────────────────────────────────────────────────────┤ Success / Fail Response
     │                          │                                                         │
     │ Fill Student Info        │                                                         │
     │ (Roll, Name, Email)      │                                                         │
     ├─────────────────────────>│ Capture biometric template via ESP32                    │
     │                          ├────────────────────────────────────────────────────────>│
     │                          │                                                         │ Create user record in DB
     │                          │ <───────────────────────────────────────────────────────┤ Registration Complete
     │ Registration Success     │                                                         │
     │<─────────────────────────┤                                                         │
```
