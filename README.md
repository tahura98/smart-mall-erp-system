# Total Office Center — Enterprise Mall & Commercial Complex ERP

A premier, enterprise-grade Commercial Property Management ERP engineered specifically for commercial towers, shopping complexes, and mixed-use commercial centers in Bangladesh. Branded exclusively for **Total Office Center (TOC)** with an executive architectural design system (Deep Slate Navy, Crisp White, Warm Amber accents), full Bangladeshi Taka (**BDT ৳**) financial reporting, sub-meter electricity computation, commercial VAT calculations, Metro vehicle parking operations, and full enterprise Role-Based Access Control (RBAC).

---

## 🏛️ Executive Features & Role-Based Workspaces

The ERP delivers complete, dedicated portals tailored to enterprise roles:

### 1. Executive Management Portal (`super_admin` & `accounts_officer`)
- **Live ERP Dashboard**:
  - Real-time KPI spectrum: Total Floors, Total Units, Occupancy Rate %, Active Leases, Monthly Rent & CAM Collected (৳), Total Receivables/Due (৳), Active Maintenance Tickets, and Basement Parking Revenue (৳).
  - Dynamic **Floor-Wise Space Utilization Bar Chart** mapping occupied vs vacant units across architectural levels.
  - Recent item feeds for fast oversight of billings and urgent repair requests.
- **Space & Floor Directory**:
  - Full management of floors (e.g., Basement Parking, Ground Retail, Fashion Atrium, Corporate Offices, Executive Suites, Rooftop Lounge).
  - Unit inventory management (Retail Shops, Corporate Office Suites, Kiosks, Anchor Stores) with automatic CAM calculation:
    $$\text{CAM Total (BDT)} = \text{Floor Area (Sq. Ft.)} \times \text{CAM Rate per Sq. Ft. (৳)}$$
  - Real-time unit status synchronization (`Vacant`, `Occupied`, `Maintenance`).
- **Staff & User Management (`super_admin` exclusive)**:
  - Add and manage operational staff accounts:
    - **Accounts Officers (`accounts_officer`)**: Billing, utility invoices, and financial reports.
    - **Parking Operators (`parking_operator`)**: Basement check-in terminal and tariff settlement.
  - Filter by role, search, toggle active/disabled status, and instant credential generator with quick sign-out test buttons.
- **Tenant Onboarding & Lease Registry**:
  - Commercial tenancy agreement creation with authentic Bangladeshi compliance fields:
    - **Trade License Number** (e.g., `TRAD/DNCC/019283/2026`)
    - **12-digit e-TIN** (Taxpayer Identification Number)
    - **Emergency Contact & Authorized Signatory**
    - Security Deposit (BDT ৳) and Advance Rent (BDT ৳) records
  - **Automated Tenant Account Creation**:
    - Configure tenant portal login email & password right in the lease form (or auto-generates if omitted).
    - Generates instant credentials confirmation card with one-click copy and "Sign Out to Test Tenant" action.
  - Intelligent vacant unit picker with automatic status change to `Occupied` upon contract activation.
- **Billing & Sub-Meter Utility Engine**:
  - Monthly statement generator calculating:
    - Base Rent (BDT ৳)
    - Common Area Maintenance (CAM)
    - Sub-Meter Electricity Consumption:
      $$\text{Electricity Bill} = (\text{Current Reading} - \text{Previous Reading}) \times \text{Unit Rate (৳/kWh)}$$
    - Commercial VAT (5.00% standard commercial complex VAT)
  - Payment settlement modal supporting Bank Transfer, Cheque, and Cash with instant status update to `Paid`.
- **Branded Official Money Receipt & Tax Invoice**:
  - One-click printable receipt (`window.print()`) formatted to Bangladesh commercial real estate standards.
  - Displays Total Office Center corporate identity, Gulshan Commercial Area address, BIN/VAT registration number, itemized billing summary, and authorized signatory blocks.
- **Maintenance Operations Desk**:
  - Central ticketing triage across facility categories (Central AC, Electrical Distribution, Plumbing, Elevators, Fire & Safety, Glass Facade).
  - Priority dispatch (`Low`, `Medium`, `High`, `Urgent`) and status tracking (`Open`, `In Progress`, `Resolved`).

---

### 2. Tenant & Shop Owner Portal (`tenant`)
- **Leased Space Specifications**:
  - Overview of allocated retail shop / corporate office suite, floor location, square footage, CAM rate, and agreement validity dates.
  - Strict data isolation: Tenants only see their own leased units, invoices, and maintenance tickets.
- **Billing & Ledger Statement**:
  - Complete invoice history showing status (`Paid`, `Unpaid`, `Overdue`), billing cycle month, sub-meter breakdown, and net payable.
  - Instant access to print official Money Receipts and Tax Invoices for corporate accounting and tax filing.
- **Facility Maintenance Desk**:
  - Direct ticket logging with unit assignment, category selection, and urgency flags.
  - Real-time status tracker notifying tenants when facility technicians resolve issues.

---

### 3. Basement Parking Control Terminal (`parking_operator`)
- **Digital Vehicle Check-In / Check-Out**:
  - Streamlined vehicle entry terminal with Bangladeshi registration presets:
    - Metro zones: `Dhaka Metro`, `Chatto Metro`, `Sylhet Metro`, `Rajshahi Metro`, `Khulna Metro`
    - Series designations: `Ga` (Private Car), `Gha` (Jeep/SUV), `Ha` (Motorcycle), `Kha` (Microbus), `Cha` (Commercial)
    - Vehicle number input with instant validation
- **Automated Bangladeshi Hourly Tariff Engine**:
  - **Motorcycle (Bike)**: ৳30 for first 2 hours + ৳10/hour thereafter
  - **Private Car**: ৳100 for first 2 hours + ৳50/hour thereafter
  - **SUV / 4x4 / Jeep**: ৳120 for first 2 hours + ৳60/hour thereafter
  - **Lost Token Penalty**: ৳500 standard security fine
- **Live Basement Zone Capacity Counter**:
  - Real-time occupancy monitoring across Basement Levels (B1, B2) and Zones (A, B, C).
  - One-click thermal-format token slip printing for drivers upon check-in.

---

## 🔑 Official Login Credentials

The system seeds cleanly with **only** the official Super Admin account:

| Portal | Email | Password | Role |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@totalofficecenter.com` | `Admin@1234` | `super_admin` |

> [!TIP]
> **Testing other roles**:
> 1. Sign in as **Super Admin** (`admin@totalofficecenter.com` / `Admin@1234`).
> 2. Go to the **Staff Management** tab to create **Accounts Officers** and **Parking Operators**.
> 3. Go to **Tenants & Leases** to execute a lease and generate instant **Tenant** login credentials.
> 4. Click **"Sign Out to Test"** to test logging in under that role.

---

## 💻 Tech Stack & Architecture

- **Frontend**:
  - React 18 with Vite
  - Tailwind CSS (Deep Slate `#020617`, Architectural Navy `#0f172a`, Warm Amber `#f59e0b`)
  - Lucide React iconography
  - Axios with Bearer token authentication interceptors and 401 automatic redirect
  - Client-side responsive routing (`react-router-dom` v6) with role-guarded routes (`ProtectedRoute.jsx`)
- **Backend**:
  - PHP 8.2+ / Laravel 11 Framework with Sanctum API authentication
  - Direct zero-overhead pure PHP API server (`server.php`) with PDO connection to `smart_mall_db`
  - MySQL database (`smart_mall_db`)
- **Regional & Financial Standards**:
  - Currency: Bangladeshi Taka (`৳` / BDT) with standard thousand-separator notation (`৳ 1,25,000.00`)
  - Sub-metering electricity rate: ৳12.50/kWh
  - Commercial VAT: 5.00%

---

## 🚀 Quick Start & Installation

### Prerequisites
1. **XAMPP** (Ensure Apache and MySQL are running in XAMPP Control Panel)
2. **Node.js** (v18+) & **npm**

---

### Option A: One-Click Launcher (Windows)

Double-click **`start-all.bat`** in the project root:
```cmd
start-all.bat
```
This batch script:
1. Auto-detects your XAMPP installation (`C:\xampp` or `D:\Xampp`).
2. Starts the PHP backend API server on `http://127.0.0.1:8000`.
3. Starts the React + Vite frontend on `http://localhost:5173`.
4. Automatically opens your browser to `http://localhost:5173`.

---

### Option B: Manual Setup

#### 1. Database Initialization
```bash
cd backend
php artisan migrate:fresh --seed
```
*Creates all 8 relational tables and seeds only the TOC Super Admin user.*

#### 2. Start Backend API Server
```bash
cd backend
php -S 127.0.0.1:8000 server.php
```

#### 3. Start Frontend Dev Server
```bash
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser.

---

## 🛡️ License & Copyright

&copy; 2026 **Total Office Center (TOC)** &mdash; Commercial Complex & Shopping Mall Management ERP. All rights reserved.
