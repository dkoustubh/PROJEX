# Projex: Enterprise Project Management Suite
## Technical Overview & Documentation

This document provides a comprehensive breakdown of the technology stack, system architecture, and operational workflows integrated into the Projex platform.

---

## 🏗️ Technology Stack

| Technology | Role | Why We Used It |
| :--- | :--- | :--- |
| **Next.js 15 (App Router)** | Framework | Provides the fastest React performance with Server Components, optimized routing, and built-in API handling. |
| **TypeScript** | Language | Ensures industrial-grade stability by catching errors during development and Providing clear data contracts across the app. |
| **Prisma ORM** | Database Layer | Offers a type-safe interface for database queries, making complex relations (User ↔ Task ↔ Project) easy to manage. |
| **SQLite** | Database | A lightweight, file-based database that requires zero configuration while providing full SQL power for local enterprise use. |
| **NextAuth.js** | Authentication | Implemented for secure, session-based login with role-level security (Admin, HOD, User). |
| **Redis** | Caching & Real-time | Used for high-speed caching of project lists and live diagnostics to minimize database load. |
| **Framer Motion** | Animations | Delivers the "Premium" feel with smooth page transitions, modal scale-ins, and dynamic glassmorphism effects. |
| **WebRTC & Prisma** | Audio Calling | Enables peer-to-peer audio communication with persistent signaling for connection stability. |
| **Lucide React** | Iconography | Provides a vast library of clean, professional vectors that remain consistent across the entire UI. |

---

## 📂 File Structure Architecture

The project follows a modular, standardized Next.js structure designed for scalability:

```text
/
├── prisma/                # Database schema and migration logs
│   └── schema.prisma      # The "Heart" of the DB structure
├── public/                # Static assets (Logos, SVGs, notification sounds)
├── scripts/               # Maintenance, Seeding and Mock Data generators
├── services/              # External integrations (NAS sync, network tools)
├── src/
│   ├── app/               # Main application routing
│   │   ├── (app)/         # Protected application routes (Dashboard, Chat, Users)
│   │   ├── api/           # Backend REST API endpoints
│   │   └── login/         # Authentication entry points
│   ├── components/        # Reusable UI Blocks (Kanban, Modals, Call UI)
│   └── lib/               # Shared utilities (Prisma Client, Redis config, Auth options)
├── storage/               # Local persistence for file uploads
└── .env                   # Critical environment variables and secrets
```

---

## 🔄 Core Workflows

### 1. User Onboarding & Security
- **Registration**: Users sign up with their Employee ID and Department.
- **Approval Logic**: Accounts enter a `PENDING` state. HODs or Admins must approve them in the **User Management** panel before they can log in.
- **Session Control**: NextAuth manages the JWT tokens, ensuring that a user can only see data belonging to their specific department.

### 2. Project Lifecycle
- **Creation**: Admins/HODs create "Workspaces" for specific projects.
- **Task Assignment**: Tasks are created within these workspaces, assigned to a **Lead** and **Team Members**.
- **Real-time Updates**: Status changes (Todo → In Progress → Done) are reflected instantly across the board for all members.

### 3. Daily Tracker & Analytics
- **Submission**: Each employee logs their daily hours and accomplishments.
- **HOD Oversight**: HODs view a consolidated **Team Dashboard** to monitor attendance, productivity, and download weekly reports.
- **Admin Diagnostics**: A special panel provides live pulses on database health, server CPU, and Redis cache performance.

### 4. Communication & Connectivity
- **Departmental Chat**: Each department has its own private channel.
- **Direct Messaging**: One-on-one encrypted chat between any team members.
- **Pings & Status**: The system automatically checks peer connectivity, displaying live IP/Link status with visual animations.

---

## 🚀 Deployment & Networking
The project is built to run on a local server (e.g., a dedicated MacBook or PC on the office network).
- **Hosting**: Accessible via direct IP addressing (e.g., `http://192.168.x.x:3000`).
- **Storage**: Integrates with NAS (Network Attached Storage) for heavy document sharing.
