# NEXVAULT — Warehouse Management & Slot Allocation System

> **Full-Stack Project** · Node.js · Express 5 · MongoDB Atlas · Mongoose · JWT · Nodemailer · Vanilla JavaScript · HTML5 · CSS3

**Live Demo:** [Open NEXVAULT](https://nexvault-warehouse.vercel.app/)

---

## 1. Problem Statement

Companies running multiple warehouses need to place incoming stock efficiently, track occupancy across sites in real time, and make sure different types of users — company admins, warehouse supervisors, and the platform team that runs the whole system — only see and touch what's relevant to their role.

NEXVAULT is an end-to-end warehouse management and slot optimization platform covering four connected areas:

- **Authentication & onboarding** — role-based sign in and company registration with MongoDB persistence and JWT security
- **Warehouse floor** — a live slot map with an automatic allocation engine and real-time MongoDB synchronization, run by supervisors
- **Company ledger** — a company-wide oversight and requisition dashboard for company admins
- **Platform console** — an internal governance tool for the NEXVAULT team to approve, reject, or delete client companies and warehouses

---

## 2. Solution Overview

NEXVAULT pairs a high-performance **Node.js & Express REST API** connected to **MongoDB Atlas** with a responsive frontend built in **HTML, CSS and Vanilla JavaScript**. It features:

- Role-based authentication (`company-admin`, `supervisor`, `platform-admin`) backed by bcrypt password hashing and JWT
- Transactional email dispatch via Nodemailer / SMTP for account approvals, slot assignments, and rejections
- Cloud database persistence with Mongoose models for companies, warehouses, slots, inventory items, and allocation logs
- A first-fit-decreasing slot allocation algorithm driven by item dimensions, weight, fragility, and pick velocity
- An optimizer flagging rack pressure, overfill, waiting stock, and travel-time inefficiencies
- Platform administration console with the ability to approve accounts, auto-provision rack grids, or delete pending/declined records
- Real-time client-to-cloud synchronization keeping warehouse floors updated without manual reloading

---

## 3. Features

### Authentication & Onboarding
- ✅ Role-based Sign In (Company Admin / Supervisor / Platform Admin)
- ✅ Organization email and password validation
- ✅ Invalid credential and pending-approval handling
- ✅ Company registration form with duplicate-email detection
- ✅ Minimum password length and confirm-password checks
- ✅ New companies stored with `pending` status
- ✅ Registration reference generation and animated success screen
- ✅ Client-side session creation and role-based redirection

### Warehouse Floor (Supervisor)
- ✅ Passcode-gated access, one passcode per warehouse
- ✅ Live rack/slot occupancy view with search and filters (all / near-full / has-space)
- ✅ Stock in — automatic slot allocation, no manual slot picking
- ✅ Stock out — removal with automatic reallocation of anything queued
- ✅ Optimizer with four live checks: rack pressure, overfill, waiting units, travel time
- ✅ Zone-level utilization reports and a running activity log
- ✅ 3D view placeholder (not yet built)

### Company Ledger (Company Admin)
- ✅ Read-only, live view of every warehouse the company runs
- ✅ Utilization stats: active sites, pending requests, average utilization, total slots, units waiting
- ✅ Site filtering (all / over 65% full / under 40% full)
- ✅ Warehouse addition requests and removal requests, sent to the platform team
- ✅ Live updates via the browser's `storage` event when a supervisor changes stock in another tab

### Platform Console (Platform Admin)
- ✅ Queue of company sign-ups, with approve/decline actions
- ✅ Queue of warehouse open/removal requests, with approve/decline actions
- ✅ Approving a warehouse request builds a real rack plan, issues a passcode, and adds the site to the live directory
- ✅ Read-only table of every site on the platform, across every client company

### UI / UX
- ✅ Responsive layouts on every page
- ✅ Animated slot-utilization percentages and progress bars
- ✅ Role selection banner on Sign In
- ✅ Form-level and field-level error states
- ✅ Loading / verification states on buttons
- ✅ Reduced-motion support
- ✅ Mobile-friendly layouts throughout

---

