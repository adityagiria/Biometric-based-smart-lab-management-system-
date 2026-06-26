# Biometric Based Smart Lab Management System

## Overview
The **Biometric Based Smart Lab Management System** automates laboratory attendance and computer allocation using fingerprint authentication. Students authenticate through a fingerprint sensor connected to an ESP32, after which the system records attendance, assigns an available computer, and updates a live faculty dashboard.

## Problem
Traditional labs rely on manual attendance and system allocation, leading to proxy attendance, inefficient resource utilization, and increased administrative workload.

## Solution
- Fingerprint-based authentication
- Automatic attendance logging
- Automatic computer allocation
- Real-time dashboard
- Login/logout tracking
- Secure access control

## Features
- Biometric authentication
- Attendance management
- Computer allocation
- **Admin Portal** (see below)
- **Student Portal** (see below)
- **General Entry Portal / Gate Display** (see below)
- Attendance reports
- Usage analytics
- Activity logs

---

## Admin Portal

The Admin Portal provides administrators and faculty with a centralized dashboard for monitoring and managing all lab activities.

### Capabilities
- **Login / Logout Tracking** – View real-time and historical login and logout timestamps for every student.
- **Roll Number Directory** – Search and filter students by roll number; view their complete lab activity history.
- **System Allocation Overview** – See which computer/workstation has been allocated to each student, along with current availability status.
- **Attendance / Presence Status** – At-a-glance view of which students are currently present in the lab, marked as ✅ Present or ❌ Absent.
- **Performance Feedback** – Admins can write and submit performance feedback for individual students directly from the portal.
- **Automated Email Notifications** – When feedback is submitted, the system automatically sends an email to the student's registered email address containing the feedback details, reviewer name, and timestamp.
- **Bulk Actions** – Export attendance reports, filter by date range, and generate summary sheets for administrative records.

### Admin Dashboard Sections
| Section | Description |
|---|---|
| **Live Lab View** | Real-time occupancy and system allocation map |
| **Attendance Log** | Filterable table of login/logout times with roll numbers |
| **Student Directory** | Complete student list with contact details and attendance history |
| **Feedback Manager** | Write, review, and track feedback sent to students |
| **Reports & Analytics** | Exportable attendance and usage reports |

---

## Student Portal

The Student Portal gives each student a personalized view of their lab activity and communications from administrators.

### Capabilities
- **Personal Dashboard** – View own login/logout history, total lab hours, and attendance percentage.
- **Allocated System Info** – See which computer/workstation is currently or was previously assigned.
- **Attendance Status** – Check attendance records across sessions with present/absent indicators.
- **Feedback Inbox** – Receive and view performance feedback submitted by admins, delivered both in-portal and via automated email.
- **Email Notifications** – Automatic email alerts for:
  - New performance feedback from admin/faculty
  - Attendance warnings (e.g., low attendance percentage)
  - System allocation confirmations
- **Profile Management** – Update registered email and personal details.

---

## General Entry Portal (Gate Display)

The General Entry Portal is a public, standalone terminal dashboard installed at the lab entrance (integrated with the ESP32 physical fingerprint scanner). It is separate from both the Admin and Student portals.

### Capabilities
- **Real-Time Authentication Display**: As soon as a student scans their fingerprint upon entering the lab, the terminal screen dynamically displays:
  - **Allocated Lab System Number** (e.g., *System-14*)
  - **Student Roll Number**
  - **Student Name**
- **Student Registration / Onboarding**:
  - Contains a built-in interface for registering/adding new students to the biometric database.
  - **Admin Password Protection**: To prevent unauthorized access, accessing the registration interface and enrolling new students/biometrics requires entering the admin password.

---

## Applications
- Engineering labs
- Computer laboratories
- Research centers
- Examination halls
- Training institutes

## Future Enhancements
- Face recognition
- AI analytics
- ERP integration
- Mobile application
- Cloud deployment
