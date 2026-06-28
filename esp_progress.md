# ESP32 Hardware Integration — Progress & Documentation

> **This document tracks the complete ESP32 + Fingerprint Sensor integration with the Biometric Smart Lab Management System.**
> It serves as a permanent record of the implementation plan, all code changes, wiring instructions, and setup guide.

---

## Table of Contents

1. [Implementation Plan](#1-implementation-plan)
2. [MongoDB & Fingerprint Data](#2-mongodb--fingerprint-data)
3. [Hardware Requirements](#3-hardware-requirements)
4. [Wiring Diagram](#4-wiring-diagram)
5. [Backend Changes](#5-backend-changes)
6. [Frontend Changes](#6-frontend-changes)
7. [Arduino Firmware](#7-arduino-firmware)
8. [API Endpoints Reference](#8-api-endpoints-reference)
9. [System Flow Diagrams](#9-system-flow-diagrams)
10. [Setup Instructions](#10-setup-instructions)
11. [Testing Guide](#11-testing-guide)

---

## 1. Implementation Plan

### Goal
Connect the existing Node.js + React web application to a real **ESP32-WROOM-32 Dev Module** with an **AS608 Optical Fingerprint Sensor** so students can:
- **Scan their finger** to log into the lab (allocate workstation, record attendance)
- **Enroll new fingerprints** via the web UI + physical sensor
- **Logout** by scanning again

### Design Decisions
- **No LCD/LED display** — the laptop running the web app serves as the primary display
- **ESP32 Dev Module** (WROOM-32) — standard dev board with built-in Wi-Fi
- **AS608 sensor** — stores fingerprint templates in its own onboard flash memory
- **Serial Monitor** — used for debugging/status output from ESP32
- **Polling architecture** — ESP32 polls the backend every 3 seconds to check for pending enrollment sessions (simple, reliable, no WebSocket complexity)

### Architecture Overview

```
   ┌────────────────────────┐
   │   Fingerprint Sensor   │  (AS608 — stores templates locally)
   └───────────┬────────────┘
               │ UART (Serial)
               ▼
   ┌────────────────────────┐
   │ ESP32 Microcontroller  │  (Scan mode + Enrollment mode)
   └───────────┬────────────┘
               │ Wi-Fi / HTTP REST
               ▼
 ┌────────────────────────────────────────────────┐
 │          Node.js + Express Backend             │
 │   /api/esp/scan    — fingerprint auth          │
 │   /api/esp/logout  — fingerprint logout        │
 │   /api/esp/next-id — get next sensor slot      │
 │   /api/esp/enroll/* — enrollment bridge        │
 └───────────────────────┬────────────────────────┘
                         │
              ┌──────────┼──────────┐
              ▼          ▼          ▼
           MongoDB     MySQL     React Web UI
         (Students)  (Attend.)  (Dashboard)
```

---

## 2. MongoDB & Fingerprint Data

**Q: Can MongoDB store fingerprint data?**

**A: Yes, but you don't need to.** Here's why:

The AS608 fingerprint sensor has **onboard flash memory** that stores up to 127–300 fingerprint templates locally on the sensor itself. The sensor does all matching internally — you just ask it *"does this finger match anyone?"* and it returns a **template ID number** (1, 2, 3…).

| Layer | What it stores |
|---|---|
| **AS608 sensor** | The actual fingerprint image/template (in onboard flash) |
| **MongoDB** | The `biometricId` (just a number like `"1"`, `"2"`) linked to a student |

The existing `Student` model already has a `biometricId` field — it just stores the sensor slot number. No changes needed to the data model.

> **Note:** You *could* extract raw fingerprint template bytes from the sensor and store them in MongoDB as a Buffer/Binary field — but there's no practical benefit. The sensor needs templates in its own flash to do matching. Storing raw templates in MongoDB would only be useful as a backup if the sensor ever loses data.

---

## 3. Hardware Requirements

| Component | Purpose | Approx Cost |
|---|---|---|
| **ESP32 Dev Module** (ESP32-WROOM-32) | Wi-Fi microcontroller | ₹400–600 |
| **AS608 / R307 Optical Fingerprint Sensor** | Scan & match fingerprints | ₹500–800 |
| **Jumper wires** (4 female-to-female) | Connections | ₹50 |
| **USB cable** (Micro-USB or USB-C) | Power + programming | ₹100 |

---

## 4. Wiring Diagram

```
   ESP32                    AS608 Sensor
   ─────                    ───────────
   3.3V  ──────────────────  VCC (Red wire)
   GND   ──────────────────  GND (Black wire)
   GPIO16 (RX2) ──────────  TX  (Yellow wire)
   GPIO17 (TX2) ──────────  RX  (White wire)
```

**Important:** The AS608 sensor runs at 3.3V logic. Some modules are 5V tolerant — check your sensor's datasheet. If it's 5V-only, power it from ESP32's VIN (5V USB) pin while keeping data lines at 3.3V.

---

## 5. Backend Changes

### NEW: `server/routes/esp.js`

Created a new route file with **7 ESP32-optimized endpoints**. These use minimal JSON payloads designed for the resource-constrained ESP32.

**Key features:**
- **In-memory enrollment session store** — when the web UI starts enrollment, it creates a pending session. ESP32 polls this to know when to capture.
- **Auto-expiry** — pending enrollments expire after 2 minutes
- **Compact responses** — e.g., `{ "ok":1, "name":"Aarav", "sys":5 }` instead of verbose JSON

### MODIFIED: `server/server.js`

Added two lines:
```javascript
const espRoutes = require('./routes/esp');
// ...
app.use('/api/esp', espRoutes);
```

---

## 6. Frontend Changes

### REWRITTEN: `client/src/components/EnrollmentForm.jsx`

The enrollment form was completely rewritten to support real fingerprint capture. Previously it had a manual "Biometric ID" text input. Now it has a **3-step flow**:

1. **Step 1 — Admin Password**: Same as before
2. **Step 2 — Student Info**: Name, Roll Number, Email (removed the biometricId field)
3. **Step 3 — Fingerprint Capture**: Shows a live status screen that polls the backend every 1.5s:
   - 👆 "Waiting for ESP32... Place finger on sensor"
   - ⏳ "Fingerprint detected! Processing..."
   - ✅ "Registration complete!"
   - ❌ Error states with retry option

### MODIFIED: `client/src/utils/api.js`

Added 3 new API methods:
```javascript
// ESP32 Enrollment Bridge
startEnrollment: (data) => request('/esp/enroll/start', { method: 'POST', body: data }),
pollEnrollStatus: () => request('/esp/enroll/status'),
cancelEnrollment: () => request('/esp/enroll/cancel', { method: 'POST', body: {} }),
```

---

## 7. Arduino Firmware

### NEW: `esp32_firmware/esp32_fingerprint.ino`

Full firmware for the ESP32. Handles two modes:

**Scan Mode (default):**
1. Wait for a finger on the sensor
2. Sensor matches the finger against stored templates → returns template ID
3. ESP32 sends `POST /api/esp/scan` with the template ID
4. Receives student info + workstation number from backend
5. Prints result to Serial Monitor

**Enrollment Mode (automatic):**
1. ESP32 polls `GET /api/esp/enroll/status` every 3 seconds
2. When it detects `active: 1, status: "waiting"`, it switches to enrollment mode
3. Calls `GET /api/esp/next-id` to get the next sensor slot
4. Captures fingerprint (2 scans required by AS608)
5. Stores template in sensor memory
6. Sends `POST /api/esp/enroll/fingerprint` with the slot ID
7. Returns to scan mode

**Required Arduino Libraries:**
| Library | Purpose |
|---|---|
| **Adafruit Fingerprint Sensor Library** | Communicate with AS608/R307 sensor |
| **WiFi** (built-in for ESP32) | Connect to network |
| **HTTPClient** (built-in for ESP32) | Make HTTP requests to backend |
| **ArduinoJson** (v6 or v7) | Parse JSON responses from backend |

**Configuration (3 values to change):**
```cpp
const char* WIFI_SSID     = "YOUR_WIFI_SSID";       // ← Your Wi-Fi name
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";    // ← Your Wi-Fi password
const char* SERVER_HOST   = "192.168.1.100";         // ← Your laptop's IP
```

---

## 8. API Endpoints Reference

| Endpoint | Method | Caller | Body | Response |
|---|---|---|---|---|
| `/api/esp/scan` | POST | ESP32 | `{ "fingerprintId": 3 }` | `{ "ok":1, "name":"Aarav", "roll":"CSE-01", "sys":5 }` |
| `/api/esp/logout` | POST | ESP32 | `{ "fingerprintId": 3 }` | `{ "ok":1, "name":"Aarav" }` |
| `/api/esp/next-id` | GET | ESP32 | — | `{ "ok":1, "nextId":7 }` |
| `/api/esp/enroll/start` | POST | Web UI | `{ "name", "rollNumber", "email", "adminPassword" }` | `{ "ok":1 }` |
| `/api/esp/enroll/status` | GET | Both | — | `{ "ok":1, "active":1, "status":"waiting" }` |
| `/api/esp/enroll/fingerprint` | POST | ESP32 | `{ "fingerprintId": 7 }` | `{ "ok":1, "name":"Aarav", "bioId":"7" }` |
| `/api/esp/enroll/cancel` | POST | Web UI | `{}` | `{ "ok":1 }` |

---

## 9. System Flow Diagrams

### Scan & Authentication Flow

```
Student             ESP32 + Sensor          Backend & DB          Web Dashboard
───────             ──────────────          ────────────          ─────────────
   │                      │                       │                      │
   │ Place finger         │                       │                      │
   ├─────────────────────>│                       │                      │
   │                      │ Sensor matches → ID#3 │                      │
   │                      │                       │                      │
   │                      │ POST /api/esp/scan    │                      │
   │                      │ { fingerprintId: 3 }  │                      │
   │                      ├──────────────────────>│                      │
   │                      │                       │ Find student         │
   │                      │                       │ Allocate workstation │
   │                      │                       │ Log attendance       │
   │                      │<──────────────────────│                      │
   │                      │ { name, roll, sys }   │                      │
   │                      │                       │                      │
   │                      │ Print to Serial       │──────────────────────>│
   │                      │ Monitor               │ Dashboard updates    │
```

### Enrollment Flow

```
Admin              Web UI                Backend               ESP32 + Sensor
─────              ──────                ───────               ──────────────
  │                   │                      │                       │
  │ Click "Add        │                      │                       │
  │ Student"          │                      │                       │
  ├──────────────────>│                      │                       │
  │                   │ Verify admin pwd     │                       │
  │                   ├─────────────────────>│                       │
  │                   │<────────────────────-│                       │
  │                   │                      │                       │
  │ Fill name, roll,  │                      │                       │
  │ email             │                      │                       │
  ├──────────────────>│                      │                       │
  │                   │ POST /enroll/start   │                       │
  │                   ├─────────────────────>│                       │
  │                   │                      │ Create pending session │
  │                   │                      │                       │
  │                   │ Show "Place finger"  │                       │
  │                   │ + poll status        │                       │
  │                   │                      │                       │
  │                   │                      │  ESP32 polls /status  │
  │                   │                      │<──────────────────────│
  │                   │                      │  { active:1 }         │
  │                   │                      │──────────────────────>│
  │                   │                      │                       │
  │                   │                      │   Capture finger x2   │
  │                   │                      │   Store template #7   │
  │                   │                      │                       │
  │                   │                      │ POST /enroll/fingerprint│
  │                   │                      │<──────────────────────│
  │                   │                      │ Create student in DB  │
  │                   │                      │──────────────────────>│
  │                   │                      │                       │
  │                   │ Poll → status:"done" │                       │
  │                   │<────────────────────-│                       │
  │                   │                      │                       │
  │  "Registration    │                      │                       │
  │   complete!"      │                      │                       │
  │<──────────────────│                      │                       │
```

---

## 10. Setup Instructions

### Step 1: Wire the Hardware
Connect ESP32 to AS608 sensor using jumper wires (see [Wiring Diagram](#4-wiring-diagram) above).

### Step 2: Set Up Arduino IDE

1. **Install ESP32 board package:**
   - File → Preferences → Additional Board Manager URLs:
     ```
     https://dl.espressif.com/dl/package_esp32_index.json
     ```
   - Tools → Board → Boards Manager → search "esp32" → Install

2. **Install libraries** (Sketch → Include Library → Manage Libraries):
   - `Adafruit Fingerprint Sensor Library` (by Adafruit)
   - `ArduinoJson` (by Benoit Blanchon)

3. **Select board:**
   - Tools → Board → **ESP32 Dev Module**
   - Tools → Upload Speed → **115200**
   - Tools → Port → **(your COM port)**

### Step 3: Configure the Firmware

Open `esp32_firmware/esp32_fingerprint.ino` and change:
```cpp
const char* WIFI_SSID     = "YOUR_WIFI_SSID";       // Your Wi-Fi name
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";    // Your Wi-Fi password
const char* SERVER_HOST   = "192.168.1.100";         // Your laptop's IP address
```

**To find your laptop IP:** Open CMD → `ipconfig` → look for IPv4 Address under Wi-Fi adapter.

### Step 4: Upload Firmware
1. Connect ESP32 via USB
2. Click Upload (→) in Arduino IDE
3. Open Serial Monitor at 115200 baud
4. Should see: `✅ Fingerprint sensor found!` and `✅ Connected!`

### Step 5: Start Backend
```bash
cd d:\adi\server
node server.js
```

**Both ESP32 and laptop must be on the same Wi-Fi network.**

---

## 11. Testing Guide

### Test 1: Enrollment
1. Open web app → click "Add Student"
2. Enter admin password (default: `admin123`)
3. Fill in student details → click "Next → Scan Fingerprint"
4. Watch Serial Monitor — ESP32 should say "ENROLLMENT MODE ACTIVATED"
5. Place finger on sensor when prompted (2 scans required)
6. Web UI should show "Registration complete! ✅"

### Test 2: Scan Login
1. Place a registered student's finger on the sensor
2. Serial Monitor shows student name + assigned workstation number
3. Check web dashboard — attendance should be logged

### Test 3: Logout
1. Use the existing web UI logout button (sends request via `/api/auth/logout`)
2. OR implement double-scan logic on ESP32 (the `/api/esp/logout` endpoint is ready)

### Common Issues
| Problem | Solution |
|---|---|
| "Fingerprint sensor NOT found" | Check wiring: GPIO16→TX, GPIO17→RX, 3.3V→VCC, GND→GND |
| "WiFi connection failed" | Check SSID/password. Make sure 2.4GHz (ESP32 doesn't support 5GHz) |
| "HTTP Error" on scan | Make sure backend is running. Check SERVER_HOST IP is correct |
| Enrollment not detected | Ensure ESP32 is polling (check Serial Monitor). Backend must be on same network |
| "No match found" | Student hasn't been enrolled yet. Register via web UI first |

---

## Files Summary

| File | Status | Description |
|---|---|---|
| `server/routes/esp.js` | **NEW** | 7 ESP32-optimized API endpoints |
| `server/server.js` | MODIFIED | Added ESP route registration |
| `client/src/components/EnrollmentForm.jsx` | REWRITTEN | 3-step enrollment with live fingerprint capture |
| `client/src/utils/api.js` | MODIFIED | Added 3 ESP enrollment API methods |
| `esp32_firmware/esp32_fingerprint.ino` | **NEW** | Full Arduino firmware (scan + enrollment) |
| `esp_progress.md` | **NEW** | This document |
