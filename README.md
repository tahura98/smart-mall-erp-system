# Total Office Center — Enterprise Mall & Commercial Complex ERP

A premier, enterprise-grade Commercial Property Management ERP engineered specifically for commercial towers, shopping complexes, and mixed-use commercial centers in Bangladesh. Branded exclusively for **Total Office Center (TOC)** with an executive architectural design system (Deep Slate Navy, Crisp White, Warm Amber accents), full Bangladeshi Taka (**BDT ৳**) financial reporting, sub-meter electricity computation, commercial VAT calculations, and Metro vehicle parking operations.

---

## 🏛️ Executive Features & Role-Based Workspaces

The ERP delivers three complete, dedicated portals tailored to enterprise roles:

### 1. Executive Management Portal (`super_admin` & `accounts_officer`)
- **Live ERP Dashboard**:
  - Real-time KPI spectrum: Total Floors, Total Units, Occupancy Rate %, Active Leases, Monthly Rent & CAM Collected (৳), Total Receivables/Due (৳), Active Maintenance Tickets, and Basement Parking Revenue (৳).
  - Dynamic **Floor-Wise Space Utilization Bar Chart** mapping occupied vs vacant units across architectural levels.
  - Recent item feeds for fast oversight of billings and urgent repair requests.
  - Role-adaptive interface for Super Admins and Accounts Officers.
- **Space & Floor Directory**:
  - Full management of floors (e.g., Basement Parking, Ground Retail, Fashion Atrium, Corporate Offices, Executive Suites, Rooftop Lounge).
  - Unit inventory management (Retail Shops, Corporate Office Suites, Kiosks, Anchor Stores) with automatic CAM calculation:
    $$\text{CAM Total (BDT)} = \text{Floor Area (Sq. Ft.)} \times \text{CAM Rate per Sq. Ft. (৳)}$$
  - Real-time unit status synchronization (`Vacant`, `Occupied`, `Maintenance`).
- **Tenant Onboarding & Lease Registry**:
  - Commercial tenancy agreement creation with authentic Bangladeshi compliance fields:
    - **Trade License Number** (e.g., `TRAD/DNCC/019283/2026`)
    - **12-digit e-TIN** (Taxpayer Identification Number)
    - **Emergency Contact & Authorized Signatory**
    - Security Deposit (BDT ৳) and Advance Rent (BDT ৳) records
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

The system seeds with a single, secure Super Admin account:

| Portal | Email | Password | Role |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@totalofficecenter.com` | `Admin@1234` | `super_admin` |

> [!TIP]
> From the Super Admin portal, you can register Accounts Officers, onboard Tenants with automated user accounts, and assign Parking Operators. The login screen features a convenient **"Auto-fill"** pill to load Super Admin credentials with a single click.

---

## 💻 Tech Stack & Architecture

- **Frontend**:
  - React 18 with Vite
  - Tailwind CSS (Deep Slate `#020617`, Architectural Navy `#0f172a`, Warm Amber `#f59e0b`)
  - Lucide React iconography
  - Axios with Bearer token authentication interceptors and 401 automatic redirect
  - Client-side responsive routing (`react-router-dom` v6) with role-guarded routes (`ProtectedRoute.jsx`)
- **Backend**:
  - PHP 8.2+ / Laravel 11 Framework
  - Laravel Sanctum Bearer token API authentication
  - Direct zero-overhead PHP PDO API server (`server.php`) for fast local development
  - MySQL database (`smart_mall_db`) with UTF-8 / InnoDB foreign-key schema
- **Financial & Regional Formatting**:
  - Currency: Bangladeshi Taka (`৳` / BDT) with standard thousand-separator notation (`৳ 1,25,000.00`)
  - Date & Time: Bangladesh Standard Time (BST, UTC+6)

---

## 🚀 Quick Start & Installation

### Prerequisites
1. **XAMPP** (or standalone PHP 8.2+ and MySQL 8.0+)
   - Ensure **Apache** and **MySQL** are running in the XAMPP Control Panel.
2. **Node.js** (v18 or higher) & **npm**

---

### Option A: One-Click Launcher (Recommended for Windows)

Double-click **`start-all.bat`** in the project root:
```cmd
start-all.bat
```
This automated batch script:
1. Detects your XAMPP installation (`C:\xampp` or `D:\Xampp`).
2. Checks and installs frontend dependencies if needed.
3. Launches the PHP backend API server on `http://127.0.0.1:8000`.
4. Launches the React + Vite frontend on `http://localhost:5173`.
5. Automatically opens your default web browser to the Total Office Center login portal.

---

### Option B: Manual Setup

#### 1. Database Initialization
Start MySQL in XAMPP, open a terminal in `/backend`, and run:
```bash
php artisan migrate:fresh --seed
```
*This drops existing tables, creates all 8 relational tables cleanly, and seeds only the TOC Super Admin user.*

#### 2. Start Backend API Server
In `/backend`, start the PHP server on port 8000:
```bash
php artisan serve --port=8000
# OR run the zero-overhead server:
php -S 127.0.0.1:8000 server.php
```

#### 3. Start Frontend Development Server
In `/frontend`, install packages and run Vite:
```bash
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser.

---

## 🗄️ Database Schema & Relational Structure

The database `smart_mall_db` consists of 8 core tables:

```mermaid
erDiagram
    USERS ||--o{ LEASES : "signs agreement as tenant"
    USERS ||--o{ MAINTENANCE_TICKETS : "reports issue"
    FLOORS ||--o{ UNITS : "contains"
    UNITS ||--o{ LEASES : "leased to"
    UNITS ||--o{ INVOICES : "billed for"
    UNITS ||--o{ MAINTENANCE_TICKETS : "service location"
    LEASES ||--o{ INVOICES : "generates monthly bill"
    PARKING_LOGS }|--|| USERS : "processed by operator"

    USERS {
        bigint id PK
        string name
        string email UK
        string password
        string role "super_admin|accounts_officer|tenant|parking_operator"
        string phone
        boolean is_active
    }
    FLOORS {
        bigint id PK
        string floor_number
        string floor_name
        string zone_type
        decimal total_area_sqft
    }
    UNITS {
        bigint id PK
        bigint floor_id FK
        string unit_no UK
        string unit_type
        decimal area_sqft
        decimal cam_rate_per_sqft
        string status "Vacant|Occupied|Maintenance"
    }
    LEASES {
        bigint id PK
        bigint tenant_id FK
        bigint unit_id FK
        string trade_license_no
        string tin_no
        decimal monthly_rent_bdt
        decimal cam_charge_bdt
        decimal security_deposit_bdt
        string status "Active|Terminated|Expired"
    }
    INVOICES {
        bigint id PK
        string invoice_no UK
        bigint lease_id FK
        bigint unit_id FK
        string billing_month
        decimal base_rent_bdt
        decimal cam_charge_bdt
        decimal electricity_bill_bdt
        decimal vat_amount_bdt
        decimal total_payable_bdt
        string status "Unpaid|Paid|Overdue"
    }
    PARKING_LOGS {
        bigint id PK
        string token_no UK
        string vehicle_reg_no
        string vehicle_type "Bike|Car|SUV"
        string basement_zone
        datetime entry_time
        datetime exit_time
        decimal fee_bdt
        string status "Parked|Exited|Lost Token"
    }
    MAINTENANCE_TICKETS {
        bigint id PK
        string ticket_no UK
        bigint unit_id FK
        bigint reported_by FK
        string issue_category
        string priority "Low|Medium|High|Urgent"
        string status "Open|In Progress|Resolved"
    }
```

---

## 📡 API Endpoint Reference

| Method | Endpoint | Access / Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/ping` | Public | System status and database health check |
| `POST` | `/api/login` | Public | Authenticates user; returns Bearer token and role redirect |
| `POST` | `/api/logout` | Authenticated | Revokes current Sanctum Bearer token |
| `GET` | `/api/me` | Authenticated | Returns current authenticated user record |
| `GET` | `/api/dashboard/stats` | Authenticated | Role-adaptive statistics, KPIs, and charts |
| `GET` | `/api/floors` | Authenticated | Lists all commercial floors with unit counts |
| `POST` | `/api/floors` | `super_admin` | Adds a new floor level |
| `GET` | `/api/units` | Authenticated | Lists all units with CAM and occupancy status |
| `POST` | `/api/units` | `super_admin`, `accounts_officer` | Creates a new commercial space/unit |
| `GET` | `/api/leases` | `super_admin`, `accounts_officer`, `tenant` | Lists active tenancy agreements |
| `POST` | `/api/leases` | `super_admin`, `accounts_officer` | Registers new lease (auto-marks unit `Occupied`) |
| `GET` | `/api/invoices` | `super_admin`, `accounts_officer`, `tenant` | Lists commercial monthly invoices |
| `POST` | `/api/invoices` | `super_admin`, `accounts_officer` | Generates new invoice with sub-meter electricity |
| `POST` | `/api/invoices/{id}/payment` | `super_admin`, `accounts_officer` | Records payment settlement (Cash/Bank/Cheque) |
| `GET` | `/api/parking/live` | `super_admin`, `accounts_officer`, `parking_operator` | Live basement parking counter and zone status |
| `GET` | `/api/parking/logs` | `super_admin`, `accounts_officer`, `parking_operator` | Parking entry/exit logs with filter and search |
| `POST` | `/api/parking/entry` | `super_admin`, `parking_operator` | Issues digital parking token for vehicle check-in |
| `GET` | `/api/parking/calculate/{id}` | `super_admin`, `parking_operator` | Calculates dynamic hourly tariff in BDT |
| `POST` | `/api/parking/checkout/{id}` | `super_admin`, `parking_operator` | Settles parking fee and marks vehicle as exited |
| `POST` | `/api/parking/lost-token/{id}`| `super_admin`, `parking_operator` | Applies standard ৳500 lost token penalty |
| `GET` | `/api/maintenance/tickets` | Authenticated | Lists maintenance tickets (filtered for tenants) |
| `POST` | `/api/maintenance/tickets` | Authenticated | Submits new facility repair ticket |
| `PATCH` | `/api/maintenance/tickets/{id}/status` | `super_admin`, `accounts_officer` | Updates status (`In Progress`, `Resolved`) |

---

## 🛡️ License & Copyright

&copy; 2026 **Total Office Center (TOC)** — Commercial Complex & Shopping Mall Management ERP. All rights reserved. Engineered for Bangladesh Commercial Real Estate & Facility Operations.
