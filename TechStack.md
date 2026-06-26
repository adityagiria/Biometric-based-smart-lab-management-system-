# Technology Stack Reference

This document outlines the software components, development tools, and hardware specifications configured for the Biometric Smart Lab Management System.

## Software Architecture Stack

```text
┌────────────────────────────────────────────────────────┐
│                        FRONTEND                        │
│  React.js (SPAs)  •  Vanilla CSS  •  TailwindCSS (opt) │
└───────────────────────────┬────────────────────────────┘
                            │ REST API / JSON
                            ▼
┌────────────────────────────────────────────────────────┐
│                        BACKEND                         │
│  Node.js (LTS)  •  Express.js Server  •  Nodemailer   │
└───────────────────────────┬────────────────────────────┘
                            │ ORM & Drivers
                            ▼
┌────────────────────────────────────────────────────────┐
│                       DATABASES                        │
│   MongoDB (JSON Biometrics)  •  MySQL (Relations/Logs) │
└────────────────────────────────────────────────────────┘
```

---

## Technical Specifications

### Frontend (User Portals)
*   **React.js**: Single Page Applications (SPAs) used to develop:
    1.  *Admin Dashboard* (Live monitoring, feedback tool, reporting).
    2.  *Student Portal* (Attendance charts, profile update, feedback inbox).
    3.  *General Gate Display* (High-speed UI indicating allocated workstations).
*   **CSS / Styling**: Vanilla CSS containing responsive flexbox/grid layouts and glassmorphism themes.

### Backend Services
*   **Node.js (v18+)** & **Express.js**: Lightweight RESTful web service API.
*   **Nodemailer**: SMTP client used to dispatch automated student feedback and system allocation emails.
*   **bcryptjs**: Used for secure hashing and validation of the Admin password on the entry terminal dashboard.
*   **Mongoose & MySQL2**: Database connector libraries for MongoDB and MySQL respectively.

### Database Configuration
*   **MongoDB**:
    *   *Collections*: `students` (personal info, email), `biometrics` (template IDs and fingerprint signatures).
    *   *Purpose*: Stores semi-structured documents and raw biometric mapping IDs.
*   **MySQL**:
    *   *Tables*: `attendance_logs` (login/logout times), `workstations` (system status, room location), `feedback` (written records, timestamps).
    *   *Purpose*: Structured storage for transactional logs, relational constraints, and audit reports.

### Hardware Stack
*   **ESP32 Development Board**: Wi-Fi enabled microcontroller processing signals from the sensor and sending HTTP requests to the Node.js backend.
*   **AS608 / DY50 Optical Fingerprint Sensor**: Scans, processes, and matches fingerprints locally or transmits biometric signatures.
*   **5V DC Power Supply / USB-C**: Power input for the gate unit.

---

## Network & Communication Protocols

*   **HTTP/HTTPS**: Main protocol for frontend-to-backend REST API requests and ESP32 status updates.
*   **SMTP (Simple Mail Transfer Protocol)**: Protocol used by the Node.js backend to connect to mail services (e.g., Gmail SMTP, SendGrid, Mailgun) for dispatching emails.
*   **Wi-Fi (802.11 b/g/n)**: Wireless connection utilized by ESP32 to hook into the local university/institute intranet.
