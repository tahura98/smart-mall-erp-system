<?php

namespace Database\Seeders;

use App\Models\AuditLog;
use App\Models\Floor;
use App\Models\Invoice;
use App\Models\Lease;
use App\Models\MaintenanceTicket;
use App\Models\Notification;
use App\Models\ParkingLog;
use App\Models\Unit;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use RuntimeException;
use SimpleXMLElement;
use ZipArchive;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed Total Office Center (TOC) database idempotently from the official Excel master dataset.
     */
    public function run(): void
    {
        $workbookPath = $this->resolveWorkbookPath();
        $sheets = $this->readXlsxSheets($workbookPath);

        DB::transaction(function () use ($sheets) {
            // 0. Ensure primary ERP Super Admin exists for existing login/smoke tests
            User::updateOrCreate(
                ['email' => 'admin@totalofficecenter.com'],
                [
                    'name' => 'TOC Super Admin',
                    'phone' => '+8801700000000',
                    'password' => Hash::make('Admin@1234'),
                    'role' => 'super_admin',
                    'is_active' => true,
                ]
            );

            // 1. Seed Users & Tenants (Tenants_Users)
            $defaultPasswordHash = Hash::make('Password@123');
            $usersByUnit = [];
            $usersByOrg = [];
            $userMetaByUnit = [];
            $userMetaByOrg = [];
            $parkingOperator = null;

            foreach ($this->extractTableRows($sheets['Tenants_Users'] ?? []) as $row) {
                $userIdCode = trim((string) ($row[0] ?? ''));
                $fullName = trim((string) ($row[1] ?? ''));
                $orgName = trim((string) ($row[2] ?? ''));
                $role = trim((string) ($row[3] ?? 'tenant'));
                $assignedUnit = trim((string) ($row[4] ?? ''));
                $email = strtolower(trim((string) ($row[5] ?? '')));
                $mobileRaw = trim((string) ($row[6] ?? ''));
                $tinNo = preg_replace('/\D+/', '', (string) ($row[7] ?? ''));
                $statusRaw = strtolower(trim((string) ($row[8] ?? 'active')));

                if ($userIdCode === '' || $email === '' || !str_starts_with($userIdCode, 'USR-')) {
                    continue;
                }

                $cleanPhone = preg_replace('/[\s-]+/', '', $mobileRaw);
                $user = User::updateOrCreate(
                    ['email' => $email],
                    [
                        'name' => $fullName,
                        'phone' => $cleanPhone ?: null,
                        'password' => $defaultPasswordHash,
                        'role' => in_array($role, ['super_admin', 'accounts_officer', 'tenant', 'parking_operator'], true)
                            ? $role
                            : 'tenant',
                        'is_active' => $statusRaw === 'active',
                    ]
                );

                if ($role === 'parking_operator' && !$parkingOperator) {
                    $parkingOperator = $user;
                }

                $meta = [
                    'user' => $user,
                    'phone' => $cleanPhone,
                    'tin' => $tinNo,
                    'org' => $orgName,
                ];

                if ($assignedUnit !== '') {
                    $usersByUnit[$assignedUnit] = $user;
                    $userMetaByUnit[$assignedUnit] = $meta;
                }
                if ($orgName !== '') {
                    $orgKey = strtolower($orgName);
                    $usersByOrg[$orgKey] = $user;
                    $userMetaByOrg[$orgKey] = $meta;
                }
            }

            // Build quick lookup from Leases_Agreements for unit CAM derivation
            $leaseCamByUnit = [];
            $leaseRows = $this->extractTableRows($sheets['Leases_Agreements'] ?? []);
            foreach ($leaseRows as $row) {
                $leaseNo = trim((string) ($row[0] ?? ''));
                $unitNo = trim((string) ($row[1] ?? ''));
                if ($leaseNo === '' || strtoupper($leaseNo) === 'TOTAL' || $unitNo === '') {
                    continue;
                }
                $leaseCamByUnit[$unitNo] = (float) ($row[7] ?? 0);
            }

            // 2. Seed Floors & Commercial Units (Units_Master)
            $floorsByName = [];
            $unitsByNo = [];
            $floorConfigs = [
                'Ground Floor' => ['zone_type' => 'Shopping Mall & Banking', 'block_code' => 'Block A'],
                '1st Floor' => ['zone_type' => 'Shopping Mall', 'block_code' => 'Block A'],
                '2nd Floor' => ['zone_type' => 'Corporate Office & Healthcare', 'block_code' => 'Block B'],
                '3rd Floor' => ['zone_type' => 'Corporate Office', 'block_code' => 'Block B'],
                '4th Floor' => ['zone_type' => 'EdTech & Executive Suites', 'block_code' => 'Block C'],
            ];

            foreach ($this->extractTableRows($sheets['Units_Master'] ?? []) as $row) {
                $unitNo = trim((string) ($row[0] ?? ''));
                $floorName = trim((string) ($row[1] ?? ''));
                $rawUnitType = trim((string) ($row[2] ?? ''));
                $sizeSqft = (float) ($row[3] ?? 0);
                $rateSqft = (float) ($row[4] ?? 0);
                $excelBaseRent = isset($row[5]) && is_numeric($row[5]) ? (float) $row[5] : null;
                $rawStatus = trim((string) ($row[6] ?? 'Vacant'));

                if ($unitNo === '' || stripos($unitNo, 'TOTAL') === 0 || $sizeSqft <= 0) {
                    continue;
                }

                if (!isset($floorsByName[$floorName])) {
                    $cfg = $floorConfigs[$floorName] ?? [
                        'zone_type' => 'Commercial Complex',
                        'block_code' => 'Main Tower',
                    ];
                    $floorsByName[$floorName] = Floor::updateOrCreate(
                        ['level_name' => $floorName],
                        [
                            'zone_type' => $cfg['zone_type'],
                            'block_code' => $cfg['block_code'],
                            'description' => "Total Office Center (Tangail) — {$floorName}",
                        ]
                    );
                }

                $baseRentBdt = $excelBaseRent !== null ? round($excelBaseRent, 2) : round($sizeSqft * $rateSqft, 2);
                $camRatePerSqft = isset($leaseCamByUnit[$unitNo]) && $sizeSqft > 0
                    ? round($leaseCamByUnit[$unitNo] / $sizeSqft, 2)
                    : 10.00;

                $status = in_array($rawStatus, ['Vacant', 'Occupied', 'Maintenance'], true)
                    ? $rawStatus
                    : 'Vacant';

                $unit = Unit::updateOrCreate(
                    ['unit_no' => $unitNo],
                    [
                        'floor_id' => $floorsByName[$floorName]->id,
                        'unit_type' => $this->mapUnitType($rawUnitType),
                        'size_sqft' => $sizeSqft,
                        'base_rent_bdt' => $baseRentBdt,
                        'cam_rate_per_sqft' => $camRatePerSqft,
                        'status' => $status,
                    ]
                );

                $unitsByNo[$unitNo] = $unit;
            }

            // 3. Seed Commercial Leases (Leases_Agreements)
            $leasesByNo = [];
            $leasesByUnit = [];
            $fallbackCounter = 1;

            foreach ($leaseRows as $row) {
                $leaseNo = trim((string) ($row[0] ?? ''));
                $unitNo = trim((string) ($row[1] ?? ''));
                $tenantOrg = trim((string) ($row[2] ?? ''));
                $startDate = trim((string) ($row[3] ?? ''));
                $endDate = trim((string) ($row[4] ?? ''));
                $securityDeposit = (float) ($row[8] ?? 0);
                $leaseStatus = trim((string) ($row[9] ?? 'Active'));

                if ($leaseNo === '' || strtoupper($leaseNo) === 'TOTAL' || !isset($unitsByNo[$unitNo])) {
                    continue;
                }

                $orgKey = strtolower($tenantOrg);
                $meta = $userMetaByUnit[$unitNo] ?? ($userMetaByOrg[$orgKey] ?? null);
                $matchedUser = $meta['user'] ?? null;

                $proprietorName = $matchedUser?->name ?? "Authorized Representative ({$tenantOrg})";
                $phoneBd = $meta['phone'] ?? ('+8801700000' . str_pad((string) (100 + $fallbackCounter), 3, '0', STR_PAD_LEFT));
                $tinNo = (!empty($meta['tin']) && strlen($meta['tin']) === 12)
                    ? $meta['tin']
                    : ('900000000' . str_pad((string) $fallbackCounter, 3, '0', STR_PAD_LEFT));
                $tradeLicense = 'TRAD/TG/2025/' . str_pad((string) $fallbackCounter, 4, '0', STR_PAD_LEFT);
                $fallbackCounter++;

                $lease = Lease::updateOrCreate(
                    ['agreement_no' => $leaseNo],
                    [
                        'unit_id' => $unitsByNo[$unitNo]->id,
                        'tenant_user_id' => $matchedUser?->id,
                        'company_or_shop_name' => $tenantOrg,
                        'proprietor_name' => $proprietorName,
                        'phone_bd' => $phoneBd,
                        'trade_license_no' => $tradeLicense,
                        'tin_no' => $tinNo,
                        'security_deposit_bdt' => $securityDeposit,
                        'advance_rent_bdt' => 0.00,
                        'start_date' => Carbon::parse($startDate)->toDateString(),
                        'end_date' => Carbon::parse($endDate)->toDateString(),
                        'status' => in_array($leaseStatus, ['Active', 'Terminated', 'Expired', 'Draft'], true)
                            ? $leaseStatus
                            : 'Active',
                    ]
                );

                $leasesByNo[$leaseNo] = $lease;
                $leasesByUnit[$unitNo] = $lease;
            }

            // 4. Seed Billing Invoices (Billing_Invoices)
            foreach ($this->extractTableRows($sheets['Billing_Invoices'] ?? []) as $row) {
                $invoiceNo = trim((string) ($row[0] ?? ''));
                $leaseNo = trim((string) ($row[1] ?? ''));
                $unitNo = trim((string) ($row[2] ?? ''));
                $rawMonth = trim((string) ($row[4] ?? ''));
                $rentAmount = (float) ($row[5] ?? 0);
                $utilityBill = (float) ($row[6] ?? 0);
                $camCharge = (float) ($row[7] ?? 0);
                $excelTotal = isset($row[8]) && is_numeric($row[8]) ? (float) $row[8] : null;
                $rawStatus = trim((string) ($row[9] ?? 'Unpaid'));
                $rawMethod = trim((string) ($row[10] ?? ''));
                $rawRef = trim((string) ($row[11] ?? ''));
                $verifiedNote = trim((string) ($row[12] ?? ''));

                if ($invoiceNo === '' || stripos($invoiceNo, 'TOTAL') === 0 || !isset($unitsByNo[$unitNo])) {
                    continue;
                }

                $billingMonth = $this->normalizeBillingMonth($rawMonth);
                $totalPayable = $excelTotal !== null
                    ? round($excelTotal, 2)
                    : round($rentAmount + $utilityBill + $camCharge, 2);

                $status = in_array($rawStatus, ['Paid', 'Unpaid', 'Overdue'], true) ? $rawStatus : 'Unpaid';
                $paymentMethod = $this->mapPaymentMethod($rawMethod);
                $trxRef = ($rawRef === '' || $rawRef === '-') ? null : $rawRef;

                $paidAt = null;
                $paidByRole = null;
                if ($status === 'Paid') {
                    $paidByRole = stripos($verifiedNote, 'Tenant') !== false ? 'tenant' : 'accounts_officer';
                    if (preg_match('/(\d{4}-\d{2}-\d{2})/', $verifiedNote, $m)) {
                        $paidAt = Carbon::parse($m[1])->setTime(12, 0, 0);
                    } else {
                        $paidAt = Carbon::now();
                    }
                }

                $unitRate = 12.50;
                $currMeterUnit = round($utilityBill / $unitRate, 2);

                Invoice::updateOrCreate(
                    ['invoice_no' => $invoiceNo],
                    [
                        'unit_id' => $unitsByNo[$unitNo]->id,
                        'lease_id' => $leasesByNo[$leaseNo]->id ?? ($leasesByUnit[$unitNo]->id ?? null),
                        'billing_month' => $billingMonth,
                        'rent_amount' => round($rentAmount, 2),
                        'cam_charge' => round($camCharge, 2),
                        'prev_meter_unit' => 0.00,
                        'curr_meter_unit' => $currMeterUnit,
                        'unit_rate' => $unitRate,
                        'electricity_bill' => round($utilityBill, 2),
                        'vat_percentage' => 0.00,
                        'vat_amount' => 0.00,
                        'total_payable_bdt' => $totalPayable,
                        'payment_method' => $paymentMethod,
                        'transaction_reference' => $trxRef,
                        'payment_proof_path' => null,
                        'paid_by_role' => $paidByRole,
                        'payment_notes' => $verifiedNote !== '' ? $verifiedNote : null,
                        'status' => $status,
                        'paid_at' => $paidAt,
                    ]
                );
            }

            // 5. Seed Maintenance Tickets (Maintenance_Tickets)
            foreach ($this->extractTableRows($sheets['Maintenance_Tickets'] ?? []) as $row) {
                $ticketNo = trim((string) ($row[0] ?? ''));
                $unitNo = trim((string) ($row[1] ?? ''));
                $rawCategory = trim((string) ($row[3] ?? ''));
                $issueSummary = trim((string) ($row[4] ?? ''));
                $priority = trim((string) ($row[5] ?? 'Medium'));
                $status = trim((string) ($row[6] ?? 'Open'));
                $reportedDate = trim((string) ($row[7] ?? ''));

                if ($ticketNo === '' || !str_starts_with($ticketNo, 'TKT-')) {
                    continue;
                }

                $unit = $unitsByNo[$unitNo] ?? null;
                $tenantUserId = $usersByUnit[$unitNo]->id ?? ($leasesByUnit[$unitNo]->tenant_user_id ?? null);
                $reportedAt = $reportedDate !== '' ? Carbon::parse($reportedDate)->setTime(10, 0, 0) : Carbon::now();
                $resolvedAt = in_array($status, ['Resolved', 'Closed'], true)
                    ? $reportedAt->copy()->setTime(17, 0, 0)
                    : null;

                $ticket = MaintenanceTicket::updateOrCreate(
                    ['ticket_no' => $ticketNo],
                    [
                        'unit_id' => $unit?->id,
                        'tenant_user_id' => $tenantUserId,
                        'issue_category' => $this->mapTicketCategory($rawCategory),
                        'description' => "[{$rawCategory}] {$issueSummary}",
                        'priority' => in_array($priority, ['Low', 'Medium', 'High', 'Urgent'], true) ? $priority : 'Medium',
                        'status' => in_array($status, ['Open', 'In Progress', 'Resolved', 'Closed'], true) ? $status : 'Open',
                        'resolution_notes' => $resolvedAt ? "Completed & verified on {$reportedDate}." : null,
                        'resolved_at' => $resolvedAt,
                    ]
                );

                $ticket->created_at = $reportedAt;
                $ticket->updated_at = $resolvedAt ?? $reportedAt;
                $ticket->save();
            }

            // 6. Seed Basement Parking Logs (Parking_Logs)
            foreach ($this->extractTableRows($sheets['Parking_Logs'] ?? []) as $row) {
                $tokenNo = trim((string) ($row[0] ?? ''));
                $regNo = trim((string) ($row[1] ?? ''));
                $rawType = trim((string) ($row[2] ?? 'Car'));
                $slot = trim((string) ($row[3] ?? 'B1-01'));
                $entryStr = trim((string) ($row[4] ?? ''));
                $exitStr = trim((string) ($row[5] ?? ''));
                $feeBdt = (float) ($row[6] ?? 0);
                $status = trim((string) ($row[7] ?? 'Parked'));

                if ($tokenNo === '' || stripos($tokenNo, 'TOTAL') === 0 || !str_starts_with($tokenNo, 'PRK-')) {
                    continue;
                }

                $entryTime = $entryStr !== '' ? Carbon::parse($entryStr) : Carbon::now();
                $exitTime = ($exitStr !== '' && $exitStr !== '-') ? Carbon::parse($exitStr) : null;

                ParkingLog::updateOrCreate(
                    ['token_no' => $tokenNo],
                    [
                        'vehicle_reg_no' => $regNo,
                        'vehicle_type' => $this->mapVehicleType($rawType),
                        'basement_zone' => $slot,
                        'entry_time' => $entryTime,
                        'exit_time' => $exitTime,
                        'fee_bdt' => round($feeBdt, 2),
                        'status' => in_array($status, ['Parked', 'Exited', 'Lost Token'], true) ? $status : 'Parked',
                        'operator_user_id' => $parkingOperator?->id,
                    ]
                );
            }

            // 7. Seed Audit History Logs (Audit_History)
            foreach ($this->extractTableRows($sheets['Audit_History'] ?? []) as $row) {
                $logCode = trim((string) ($row[0] ?? ''));
                $timestamp = trim((string) ($row[1] ?? ''));
                $userName = trim((string) ($row[2] ?? 'System'));
                $userRole = trim((string) ($row[3] ?? 'system'));
                $action = strtoupper(trim((string) ($row[4] ?? 'EVENT')));
                $description = trim((string) ($row[5] ?? ''));

                if ($logCode === '' || !str_starts_with($logCode, 'HIS-') || $description === '') {
                    continue;
                }

                $dt = $timestamp !== '' ? Carbon::parse($timestamp) : Carbon::now();

                $log = AuditLog::updateOrCreate(
                    [
                        'action' => $action,
                        'description' => $description,
                    ],
                    [
                        'user_name' => $userName,
                        'user_role' => $userRole,
                    ]
                );

                $log->created_at = $dt;
                $log->updated_at = $dt;
                $log->save();
            }

            // 8. Seed Sample Role-Based In-App Notifications (super_admin, accounts_officer, tenant, parking_operator)
            $primaryAdmin = User::where('email', 'admin@totalofficecenter.com')->first();
            $tocAdmin = User::where('email', 'admin@toc-tangail.com')->first();
            $accountsUser = User::where('email', 'accounts@toc-tangail.com')->first();
            $dbblTenant = User::where('email', 'tangail.mgr@dutchbanglabank.com')->first();
            $lazzTenant = User::where('email', 'tangail@lazzpharma.com')->first();
            $parkingUser = User::where('email', 'parking@toc-tangail.com')->first();

            $sampleNotifications = [
                [
                    'user' => $primaryAdmin,
                    'role' => 'super_admin',
                    'module' => 'Billing',
                    'title' => 'Overdue Commercial Invoice Alert (INV-202612-007)',
                    'message' => 'Time Zone & Optics (Unit TOC-103) Dec-2026 bill (৳53,200.00) has exceeded the grace period.',
                    'action_url' => '/billing',
                    'is_read' => false,
                    'minutes_ago' => 12,
                ],
                [
                    'user' => $primaryAdmin,
                    'role' => 'super_admin',
                    'module' => 'Maintenance',
                    'title' => 'New Tenant Ticket (TKT-2026-047)',
                    'message' => 'Creative IT Institute reported Lab-2 cassette AC water leakage (High Priority) in Unit TOC-401.',
                    'action_url' => '/maintenance',
                    'is_read' => false,
                    'minutes_ago' => 45,
                ],
                [
                    'user' => $primaryAdmin,
                    'role' => 'super_admin',
                    'module' => 'Units',
                    'title' => 'Unit TOC-204 Marked Maintenance',
                    'message' => '2nd Floor Unit TOC-204 occupancy status updated to Maintenance for central AC ducting overhaul.',
                    'action_url' => '/directory',
                    'is_read' => true,
                    'minutes_ago' => 240,
                ],
                [
                    'user' => $tocAdmin,
                    'role' => 'super_admin',
                    'module' => 'Parking',
                    'title' => 'Basement Gate Shift Opened',
                    'message' => 'Parking Operator Md. Shafiqul Islam started Basement Gate-1 shift operations.',
                    'action_url' => '/parking',
                    'is_read' => false,
                    'minutes_ago' => 95,
                ],
                [
                    'user' => $accountsUser,
                    'role' => 'accounts_officer',
                    'module' => 'Billing',
                    'title' => 'Tenant Online Payment (INV-202612-006)',
                    'message' => 'Sailor Flagship Store settled Dec-2026 invoice (৳99,300.00) via NPSB-EBL-5528910.',
                    'action_url' => '/billing',
                    'is_read' => false,
                    'minutes_ago' => 18,
                ],
                [
                    'user' => $accountsUser,
                    'role' => 'accounts_officer',
                    'module' => 'Leases',
                    'title' => 'Active Lease Verification (LSE-2026-016)',
                    'message' => 'UrbanAxis Design Consultants lease for Unit TOC-403 is active with ৳244,800 security deposit.',
                    'action_url' => '/leases',
                    'is_read' => true,
                    'minutes_ago' => 360,
                ],
                [
                    'user' => $dbblTenant,
                    'role' => 'tenant',
                    'module' => 'Billing',
                    'title' => 'Payment Verified (INV-202612-001)',
                    'message' => 'Your Dec-2026 commercial payment of ৳314,100.00 via NPSB-DBBL-8854120 has been reconciled.',
                    'action_url' => '/invoices',
                    'is_read' => false,
                    'minutes_ago' => 35,
                ],
                [
                    'user' => $dbblTenant,
                    'role' => 'tenant',
                    'module' => 'Maintenance',
                    'title' => 'Ticket TKT-2026-041 Resolved',
                    'message' => 'Your Central AC server room cooling request for Unit TOC-G01 has been marked Resolved.',
                    'action_url' => '/tickets',
                    'is_read' => true,
                    'minutes_ago' => 720,
                ],
                [
                    'user' => $lazzTenant,
                    'role' => 'tenant',
                    'module' => 'Leases',
                    'title' => 'Lease Agreement Active (LSE-2025-003)',
                    'message' => 'Lazz Pharma Ltd. commercial tenancy deed for Ground Floor Unit TOC-G03 is active through Mar 2028.',
                    'action_url' => '/unit',
                    'is_read' => false,
                    'minutes_ago' => 110,
                ],
                [
                    'user' => $parkingUser,
                    'role' => 'parking_operator',
                    'module' => 'Parking',
                    'title' => 'Basement B1 Peak Hour Advisory',
                    'message' => '6 vehicles currently parked across Zone B1. Log vehicle exits and shift reports promptly.',
                    'action_url' => '/parking',
                    'is_read' => false,
                    'minutes_ago' => 25,
                ],
            ];

            foreach ($sampleNotifications as $item) {
                if (!$item['user']) {
                    continue;
                }
                $createdAt = Carbon::now()->subMinutes($item['minutes_ago']);
                $notif = Notification::updateOrCreate(
                    [
                        'user_id' => $item['user']->id,
                        'title' => $item['title'],
                    ],
                    [
                        'role' => $item['role'],
                        'module' => $item['module'],
                        'message' => $item['message'],
                        'action_url' => $item['action_url'],
                        'is_read' => $item['is_read'],
                        'read_at' => $item['is_read'] ? $createdAt->copy()->addMinutes(5) : null,
                    ]
                );
                $notif->created_at = $createdAt;
                $notif->updated_at = $createdAt;
                $notif->save();
            }
        });
    }

    private function resolveWorkbookPath(): string
    {
        $candidates = [
            base_path('../Total_Office_Center_TOC_Master_Dataset.xlsx'),
            base_path('Total_Office_Center_TOC_Master_Dataset.xlsx'),
        ];

        foreach ($candidates as $path) {
            if (is_file($path)) {
                return $path;
            }
        }

        throw new RuntimeException('Master dataset workbook Total_Office_Center_TOC_Master_Dataset.xlsx not found.');
    }

    /**
     * Parse all worksheets from an .xlsx archive using built-in PHP ZipArchive & SimpleXML.
     */
    private function readXlsxSheets(string $path): array
    {
        $zip = new ZipArchive();
        if ($zip->open($path) !== true) {
            throw new RuntimeException("Unable to open Excel workbook: {$path}");
        }

        $sharedStrings = [];
        $sharedXmlStr = $zip->getFromName('xl/sharedStrings.xml');
        if ($sharedXmlStr !== false) {
            $sharedXml = new SimpleXMLElement($sharedXmlStr);
            foreach ($sharedXml->si as $si) {
                $text = '';
                if (isset($si->t)) {
                    $text = (string) $si->t;
                } elseif (isset($si->r)) {
                    foreach ($si->r as $run) {
                        $text .= (string) $run->t;
                    }
                }
                $sharedStrings[] = $text;
            }
        }

        $wbXml = new SimpleXMLElement($zip->getFromName('xl/workbook.xml'));
        $relsXml = new SimpleXMLElement($zip->getFromName('xl/_rels/workbook.xml.rels'));

        $ridToTarget = [];
        foreach ($relsXml->Relationship as $rel) {
            $attrs = $rel->attributes();
            $target = ltrim((string) $attrs['Target'], '/');
            if (!str_starts_with($target, 'xl/')) {
                $target = 'xl/' . $target;
            }
            $ridToTarget[(string) $attrs['Id']] = $target;
        }

        $sheets = [];
        foreach ($wbXml->sheets->sheet as $sheet) {
            $attrs = $sheet->attributes();
            $rAttrs = $sheet->attributes('http://schemas.openxmlformats.org/officeDocument/2006/relationships');
            $sheetName = (string) $attrs['name'];
            $rid = (string) $rAttrs['id'];
            $sheetPath = $ridToTarget[$rid] ?? null;
            if (!$sheetPath) {
                continue;
            }

            $sheetXmlStr = $zip->getFromName($sheetPath);
            if ($sheetXmlStr === false) {
                continue;
            }

            $sheetXml = new SimpleXMLElement($sheetXmlStr);
            $rows = [];

            if (isset($sheetXml->sheetData->row)) {
                foreach ($sheetXml->sheetData->row as $rowEl) {
                    $rowMap = [];
                    $maxCol = -1;

                    foreach ($rowEl->c as $cell) {
                        $cAttrs = $cell->attributes();
                        $colIdx = $this->colRefToIndex((string) $cAttrs['r']);
                        $maxCol = max($maxCol, $colIdx);
                        $type = (string) ($cAttrs['t'] ?? '');

                        $val = null;
                        if ($type === 's' && isset($cell->v)) {
                            $val = $sharedStrings[(int) $cell->v] ?? null;
                        } elseif ($type === 'inlineStr' && isset($cell->is->t)) {
                            $val = (string) $cell->is->t;
                        } elseif (isset($cell->v)) {
                            $val = (string) $cell->v;
                        }

                        $rowMap[$colIdx] = $val;
                    }

                    if ($maxCol >= 0) {
                        $rowArr = [];
                        for ($i = 0; $i <= $maxCol; $i++) {
                            $rowArr[] = $rowMap[$i] ?? null;
                        }
                        $rows[] = $rowArr;
                    }
                }
            }

            $sheets[$sheetName] = $rows;
        }

        $zip->close();
        return $sheets;
    }

    /**
     * Skip the 2 title rows + 1 column-header row at the top of each TOC master sheet.
     */
    private function extractTableRows(array $rows): array
    {
        return count($rows) > 3 ? array_slice($rows, 3) : [];
    }

    private function colRefToIndex(string $cellRef): int
    {
        preg_match('/^([A-Z]+)/', $cellRef, $matches);
        $letters = $matches[1] ?? 'A';
        $idx = 0;
        for ($i = 0, $len = strlen($letters); $i < $len; $i++) {
            $idx = ($idx * 26) + (ord($letters[$i]) - ord('A') + 1);
        }
        return $idx - 1;
    }

    private function mapUnitType(string $raw): string
    {
        $lower = strtolower($raw);
        if (str_contains($lower, 'kiosk')) {
            return 'Kiosk';
        }
        foreach (['retail', 'bank', 'pharmacy', 'cafe', 'showroom', 'fashion', 'optical', 'boutique'] as $keyword) {
            if (str_contains($lower, $keyword)) {
                return 'Retail Shop';
            }
        }
        return 'Office Suite';
    }

    private function mapPaymentMethod(string $raw): ?string
    {
        $lower = strtolower(trim($raw));
        if ($lower === '' || $lower === '-') {
            return null;
        }
        if (str_contains($lower, 'online') || str_contains($lower, 'bank') || str_contains($lower, 'mfs')) {
            return 'online_banking';
        }
        if (str_contains($lower, 'cheque')) {
            return 'cheque';
        }
        if (str_contains($lower, 'cash')) {
            return 'cash';
        }
        return null;
    }

    private function mapTicketCategory(string $raw): string
    {
        $lower = strtolower($raw);
        if (str_contains($lower, 'hvac') || str_contains($lower, 'ac') || str_contains($lower, 'civil')) {
            return 'Central AC';
        }
        if (str_contains($lower, 'plumb')) {
            return 'Plumbing';
        }
        if (str_contains($lower, 'elevator') || str_contains($lower, 'lift')) {
            return 'Elevator';
        }
        if (str_contains($lower, 'fire') || str_contains($lower, 'security') || str_contains($lower, 'glass')) {
            return 'Security';
        }
        return 'Electrical';
    }

    private function mapVehicleType(string $raw): string
    {
        $lower = strtolower($raw);
        if (str_contains($lower, 'bike') || str_contains($lower, 'motor')) {
            return 'Bike';
        }
        if (str_contains($lower, 'suv') || str_contains($lower, 'jeep') || str_contains($lower, 'microbus') || str_contains($lower, 'van')) {
            return 'SUV';
        }
        return 'Car';
    }

    private function normalizeBillingMonth(string $raw): string
    {
        try {
            if (preg_match('/^[A-Za-z]{3}-\d{4}$/', $raw)) {
                return Carbon::createFromFormat('M-Y', $raw)->format('F Y');
            }
        } catch (\Throwable $e) {
            // Keep raw value if unexpected format
        }
        return $raw;
    }
}
