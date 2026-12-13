<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Floor;
use App\Models\Invoice;
use App\Models\Lease;
use App\Models\MaintenanceTicket;
use App\Models\ParkingLog;
use App\Models\Unit;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class TocErpSecurityAndWorkflowTest extends TestCase
{
    use RefreshDatabase;

    protected User $superAdmin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
        $this->superAdmin = User::where('email', 'admin@totalofficecenter.com')->firstOrFail();
    }

    protected function asBearer(string $token): static
    {
        $this->app['auth']->forgetGuards();
        return $this->withToken($token);
    }

    public function test_database_seeder_keeps_only_super_admin_with_zero_dummy_data(): void
    {
        $this->assertSame(1, User::count());
        $this->assertSame('admin@totalofficecenter.com', $this->superAdmin->email);
        $this->assertSame('super_admin', $this->superAdmin->role);
        $this->assertSame(0, Floor::count());
        $this->assertSame(0, Unit::count());
        $this->assertSame(0, Lease::count());
        $this->assertSame(0, Invoice::count());
        $this->assertSame(0, ParkingLog::count());
        $this->assertSame(0, MaintenanceTicket::count());
        $this->assertSame(0, AuditLog::count());
    }

    public function test_login_succeeds_for_all_four_roles_and_normalizes_email(): void
    {
        // 1) Super Admin with spaces & mixed case
        $saRes = $this->postJson('/api/login', [
            'email' => '  ADMIN@TotalOfficeCenter.COM  ',
            'password' => 'Admin@1234',
        ]);
        $saRes->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('user.role', 'super_admin')
            ->assertJsonStructure(['token', 'user' => ['id', 'name', 'email', 'role']]);

        $saToken = $saRes->json('token');

        // 2) Create Accounts Officer & Parking Operator via Super Admin API
        $this->withToken($saToken)->postJson('/api/users', [
            'name' => 'Farhan Accounts',
            'email' => 'farhan.accounts@totalofficecenter.com',
            'phone' => '01711223344',
            'role' => 'accounts_officer',
            'password' => 'Staff@1234',
        ])->assertStatus(201);

        $this->withToken($saToken)->postJson('/api/users', [
            'name' => 'Sohail Parking',
            'email' => 'sohail.parking@totalofficecenter.com',
            'phone' => '+8801811223344',
            'role' => 'parking_operator',
            'password' => 'Park@1234',
        ])->assertStatus(201);

        // 3) Create Floor + Unit + Lease to auto-provision Tenant
        $floor = $this->withToken($saToken)->postJson('/api/floors', [
            'level_name' => 'Level 1',
            'zone_type' => 'Shopping Mall',
            'block_code' => 'Block-A',
        ])->assertStatus(201)->json('floor');

        $unit = $this->withToken($saToken)->postJson('/api/units', [
            'unit_no' => 'L1-101',
            'floor_id' => $floor['id'],
            'unit_type' => 'Retail Shop',
            'size_sqft' => 1000,
            'base_rent_bdt' => 80000,
            'cam_rate_per_sqft' => 15,
        ])->assertStatus(201)->json('unit');

        $this->withToken($saToken)->postJson('/api/leases', [
            'unit_id' => $unit['id'],
            'company_or_shop_name' => 'Apex Flagship Store',
            'proprietor_name' => 'Syed Manzur',
            'phone_bd' => '+8801712345678',
            'trade_license_no' => 'TRAD/DNCC/001122/2026',
            'tin_no' => '123456789012',
            'security_deposit_bdt' => 200000,
            'advance_rent_bdt' => 80000,
            'start_date' => '2026-01-01',
            'end_date' => '2026-12-31',
            'tenant_email' => 'apex.tenant@totalofficecenter.com',
            'tenant_password' => 'Tenant@1234',
        ])->assertStatus(201);

        // Verify login for Accounts Officer, Parking Operator, Tenant
        $this->postJson('/api/login', [
            'email' => 'farhan.accounts@totalofficecenter.com',
            'password' => 'Staff@1234',
        ])->assertStatus(200)->assertJsonPath('user.role', 'accounts_officer');

        $this->postJson('/api/login', [
            'email' => 'sohail.parking@totalofficecenter.com',
            'password' => 'Park@1234',
        ])->assertStatus(200)->assertJsonPath('user.role', 'parking_operator');

        $this->postJson('/api/login', [
            'email' => 'APEX.TENANT@totalofficecenter.com',
            'password' => 'Tenant@1234',
        ])->assertStatus(200)->assertJsonPath('user.role', 'tenant');

        // Invalid password returns 401
        $this->postJson('/api/login', [
            'email' => 'admin@totalofficecenter.com',
            'password' => 'WrongPassword!',
        ])->assertStatus(401);
    }

    public function test_exact_12_digit_etin_and_bd_phone_validation_on_lease(): void
    {
        $token = $this->superAdmin->createToken('test')->plainTextToken;

        $floor = Floor::create([
            'level_name' => 'Ground Floor',
            'zone_type' => 'Shopping Mall',
            'block_code' => 'Main',
        ]);

        $unit = Unit::create([
            'unit_no' => 'G-101',
            'floor_id' => $floor->id,
            'unit_type' => 'Retail Shop',
            'size_sqft' => 500,
            'base_rent_bdt' => 50000,
            'cam_rate_per_sqft' => 15,
            'status' => 'Vacant',
        ]);

        $basePayload = [
            'unit_id' => $unit->id,
            'company_or_shop_name' => 'Dhaka Retail Co.',
            'proprietor_name' => 'Karim Uddin',
            'phone_bd' => '01712345678',
            'trade_license_no' => 'TRAD/DNCC/998877/2026',
            'security_deposit_bdt' => 100000,
            'advance_rent_bdt' => 50000,
            'start_date' => '2026-01-01',
            'end_date' => '2026-12-31',
        ];

        // Reject 11-digit e-TIN
        $this->withToken($token)->postJson('/api/leases', array_merge($basePayload, [
            'tin_no' => '12345678901',
        ]))->assertStatus(422)->assertJsonValidationErrors(['tin_no']);

        // Reject 13-digit e-TIN
        $this->withToken($token)->postJson('/api/leases', array_merge($basePayload, [
            'tin_no' => '1234567890123',
        ]))->assertStatus(422)->assertJsonValidationErrors(['tin_no']);

        // Reject non-numeric 12-char e-TIN
        $this->withToken($token)->postJson('/api/leases', array_merge($basePayload, [
            'tin_no' => '12345678901A',
        ]))->assertStatus(422)->assertJsonValidationErrors(['tin_no']);

        // Reject invalid BD phone & negative deposit & inverted date range
        $this->withToken($token)->postJson('/api/leases', array_merge($basePayload, [
            'tin_no' => '123456789012',
            'phone_bd' => '01200000000',
            'security_deposit_bdt' => -500,
            'end_date' => '2025-12-31',
        ]))->assertStatus(422)->assertJsonValidationErrors(['phone_bd', 'security_deposit_bdt', 'end_date']);

        // Accept valid 12-digit e-TIN
        $this->withToken($token)->postJson('/api/leases', array_merge($basePayload, [
            'tin_no' => '123456789012',
        ]))->assertStatus(201)->assertJsonPath('lease.tin_no', '123456789012');
    }

    public function test_billing_calculation_validation_and_management_reports(): void
    {
        $accounts = User::create([
            'name' => 'Accounts Officer',
            'email' => 'accounts@totalofficecenter.com',
            'role' => 'accounts_officer',
            'password' => Hash::make('Staff@1234'),
            'is_active' => true,
        ]);
        $accToken = $accounts->createToken('test')->plainTextToken;

        $floor = Floor::create([
            'level_name' => 'Level 3',
            'zone_type' => 'Corporate Office',
            'block_code' => 'Block-B',
        ]);
        $unit = Unit::create([
            'unit_no' => 'Suite-301',
            'floor_id' => $floor->id,
            'unit_type' => 'Office Suite',
            'size_sqft' => 1000,
            'base_rent_bdt' => 100000,
            'cam_rate_per_sqft' => 15,
            'status' => 'Vacant',
        ]);

        // Reject current meter < previous meter
        $this->withToken($accToken)->postJson('/api/invoices', [
            'unit_id' => $unit->id,
            'billing_month' => 'January 2026',
            'prev_meter_unit' => 500,
            'curr_meter_unit' => 450,
            'unit_rate' => 12.50,
            'vat_percentage' => 5.00,
        ])->assertStatus(422)->assertJsonValidationErrors(['curr_meter_unit']);

        // Create valid invoice:
        // Rent = 100,000; CAM = 1000 * 15 = 15,000; Elec = (300 - 100) * 12.5 = 2,500
        // Subtotal = 117,500; VAT 5% = 5,875; Total = 123,375.00
        $invRes = $this->withToken($accToken)->postJson('/api/invoices', [
            'unit_id' => $unit->id,
            'billing_month' => 'January 2026',
            'prev_meter_unit' => 100,
            'curr_meter_unit' => 300,
            'unit_rate' => 12.50,
            'vat_percentage' => 5.00,
        ]);

        $invRes->assertStatus(201);
        $this->assertEquals(15000.00, (float) $invRes->json('invoice.cam_charge'));
        $this->assertEquals(2500.00, (float) $invRes->json('invoice.electricity_bill'));
        $this->assertEquals(5875.00, (float) $invRes->json('invoice.vat_amount'));
        $this->assertEquals(123375.00, (float) $invRes->json('invoice.total_payable_bdt'));

        // Record payment via new reconciled /pay endpoint
        $invoiceId = $invRes->json('invoice.id');
        $this->asBearer($accToken)->postJson("/api/invoices/{$invoiceId}/pay", [
            'payment_method' => 'online_banking',
            'transaction_reference' => 'TRX998877',
        ])->assertStatus(200)
            ->assertJsonPath('invoice.status', 'Paid')
            ->assertJsonPath('invoice.payment_method', 'online_banking')
            ->assertJsonPath('invoice.paid_by_role', 'accounts_officer');

        // Verify Management Reports summary endpoint for accounts_officer (unfiltered & month-filtered)
        $reportRes = $this->asBearer($accToken)->getJson('/api/reports/summary');
        $reportRes->assertStatus(200)
            ->assertJsonPath('report.financial_summary.totals.total_billed_bdt', 123375)
            ->assertJsonPath('report.financial_summary.totals.total_collected_bdt', 123375)
            ->assertJsonPath('report.financial_summary.totals.total_vat_bdt', 5875)
            ->assertJsonPath('report.occupancy_registry.totals.total_units', 1);

        $this->asBearer($accToken)->getJson('/api/reports/summary?month=2026-01')
            ->assertStatus(200)
            ->assertJsonPath('report.financial_summary.totals.invoice_count', 1);

        $this->asBearer($accToken)->getJson('/api/reports/summary?month=2026-12')
            ->assertStatus(200)
            ->assertJsonPath('report.financial_summary.totals.invoice_count', 0);

        // Accounts officer is restricted from Staff Management and Unit deletion -> 403
        $this->asBearer($accToken)->getJson('/api/users')->assertStatus(403);
        $this->asBearer($accToken)->deleteJson("/api/units/{$unit->id}")->assertStatus(403);
    }

    public function test_rbac_403_idor_isolation_and_active_lease_delete_guards(): void
    {
        $saToken = $this->superAdmin->createToken('sa')->plainTextToken;

        $floor = Floor::create([
            'level_name' => 'Level 2',
            'zone_type' => 'Shopping Mall',
            'block_code' => 'Main',
        ]);
        $unitA = Unit::create([
            'unit_no' => 'L2-201',
            'floor_id' => $floor->id,
            'unit_type' => 'Retail Shop',
            'size_sqft' => 600,
            'base_rent_bdt' => 60000,
            'cam_rate_per_sqft' => 15,
            'status' => 'Occupied',
        ]);
        $unitB = Unit::create([
            'unit_no' => 'L2-202',
            'floor_id' => $floor->id,
            'unit_type' => 'Retail Shop',
            'size_sqft' => 600,
            'base_rent_bdt' => 60000,
            'cam_rate_per_sqft' => 15,
            'status' => 'Occupied',
        ]);

        $tenantA = User::create([
            'name' => 'Tenant Alpha',
            'email' => 'alpha@tenant.com',
            'role' => 'tenant',
            'password' => Hash::make('Tenant@1234'),
            'is_active' => true,
        ]);
        $tenantB = User::create([
            'name' => 'Tenant Beta',
            'email' => 'beta@tenant.com',
            'role' => 'tenant',
            'password' => Hash::make('Tenant@1234'),
            'is_active' => true,
        ]);
        $parkingOp = User::create([
            'name' => 'Gate Operator',
            'email' => 'gate@totalofficecenter.com',
            'role' => 'parking_operator',
            'password' => Hash::make('Park@1234'),
            'is_active' => true,
        ]);

        $leaseA = Lease::create([
            'agreement_no' => 'TOC-LSE-2026-A01',
            'unit_id' => $unitA->id,
            'tenant_user_id' => $tenantA->id,
            'company_or_shop_name' => 'Alpha Fashion',
            'proprietor_name' => 'Alpha Owner',
            'phone_bd' => '01711111111',
            'trade_license_no' => 'TRAD/DNCC/1111',
            'tin_no' => '111111111111',
            'security_deposit_bdt' => 120000,
            'advance_rent_bdt' => 60000,
            'start_date' => '2026-01-01',
            'end_date' => '2026-12-31',
            'status' => 'Active',
        ]);

        $leaseB = Lease::create([
            'agreement_no' => 'TOC-LSE-2026-B01',
            'unit_id' => $unitB->id,
            'tenant_user_id' => $tenantB->id,
            'company_or_shop_name' => 'Beta Electronics',
            'proprietor_name' => 'Beta Owner',
            'phone_bd' => '01822222222',
            'trade_license_no' => 'TRAD/DNCC/2222',
            'tin_no' => '222222222222',
            'security_deposit_bdt' => 120000,
            'advance_rent_bdt' => 60000,
            'start_date' => '2026-01-01',
            'end_date' => '2026-12-31',
            'status' => 'Active',
        ]);

        $invA = Invoice::create([
            'invoice_no' => 'TOC-INV-202601-A1',
            'unit_id' => $unitA->id,
            'lease_id' => $leaseA->id,
            'billing_month' => 'January 2026',
            'rent_amount' => 60000,
            'cam_charge' => 9000,
            'prev_meter_unit' => 0,
            'curr_meter_unit' => 100,
            'unit_rate' => 12.50,
            'electricity_bill' => 1250,
            'vat_percentage' => 5,
            'vat_amount' => 3512.50,
            'total_payable_bdt' => 73762.50,
            'status' => 'Unpaid',
        ]);

        $tktA = MaintenanceTicket::create([
            'ticket_no' => 'TOC-TKT-202601-A1',
            'unit_id' => $unitA->id,
            'tenant_user_id' => $tenantA->id,
            'issue_category' => 'Central AC',
            'description' => 'AC cooling low in Alpha Fashion',
            'priority' => 'High',
            'status' => 'Open',
        ]);

        $tokenA = $tenantA->createToken('tA')->plainTextToken;
        $tokenB = $tenantB->createToken('tB')->plainTextToken;
        $parkToken = $parkingOp->createToken('p')->plainTextToken;

        // 1) Unauthenticated -> 401 JSON
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/leases')->assertStatus(401);
        $this->getJson('/api/reports/summary')->assertStatus(401);

        // 2) Tenant A reads own lease agreement & invoice -> 200
        $this->asBearer($tokenA)->getJson("/api/leases/{$leaseA->id}")->assertStatus(200);
        $this->asBearer($tokenA)->getJson("/api/invoices/{$invA->id}")->assertStatus(200);
        $this->asBearer($tokenA)->getJson("/api/maintenance/tickets/{$tktA->id}")->assertStatus(200);

        // 3) Tenant B IDOR attempts on Tenant A records -> 403
        $this->asBearer($tokenB)->getJson("/api/leases/{$leaseA->id}")->assertStatus(403);
        $this->asBearer($tokenB)->getJson("/api/invoices/{$invA->id}")->assertStatus(403);
        $this->asBearer($tokenB)->getJson("/api/maintenance/tickets/{$tktA->id}")->assertStatus(403);
        $this->asBearer($tokenB)->postJson('/api/maintenance/tickets', [
            'unit_id' => $unitA->id,
            'issue_category' => 'Electrical',
            'description' => 'Trying to log on another tenant unit',
        ])->assertStatus(403);

        // 4) Tenant & Parking Operator blocked from admin/staff/units/floors/reports -> 403
        $this->asBearer($tokenA)->getJson('/api/users')->assertStatus(403);
        $this->asBearer($tokenA)->getJson('/api/units')->assertStatus(403);
        $this->asBearer($tokenA)->getJson('/api/floors')->assertStatus(403);
        $this->asBearer($tokenA)->getJson('/api/reports/summary')->assertStatus(403);
        $this->asBearer($parkToken)->getJson('/api/leases')->assertStatus(403);
        $this->asBearer($parkToken)->getJson('/api/invoices')->assertStatus(403);
        $this->asBearer($parkToken)->getJson('/api/reports/summary')->assertStatus(403);

        // 5) Prevent deletion of Unit or Floor with Active Lease -> 422
        $this->asBearer($saToken)->deleteJson("/api/units/{$unitA->id}")->assertStatus(422);
        $this->asBearer($saToken)->deleteJson("/api/floors/{$floor->id}")->assertStatus(422);

        // 6) Admin can read any lease agreement
        $this->asBearer($saToken)->getJson("/api/leases/{$leaseB->id}")->assertStatus(200);
    }

    public function test_accounts_proof_upload_and_tenant_online_payment_auto_sync(): void
    {
        Storage::fake('public');

        $accounts = User::create([
            'name' => 'Accounts Officer',
            'email' => 'accounts.reconcile@totalofficecenter.com',
            'role' => 'accounts_officer',
            'password' => Hash::make('Staff@1234'),
            'is_active' => true,
        ]);

        $tenantA = User::create([
            'name' => 'Tenant Alpha',
            'email' => 'alpha.pay@tenant.com',
            'role' => 'tenant',
            'password' => Hash::make('Tenant@1234'),
            'is_active' => true,
        ]);

        $tenantB = User::create([
            'name' => 'Tenant Beta',
            'email' => 'beta.pay@tenant.com',
            'role' => 'tenant',
            'password' => Hash::make('Tenant@1234'),
            'is_active' => true,
        ]);

        $floor = Floor::create([
            'level_name' => 'Level 4',
            'zone_type' => 'Corporate Office',
            'block_code' => 'Main',
        ]);

        $unitA = Unit::create([
            'unit_no' => 'Suite-401',
            'floor_id' => $floor->id,
            'unit_type' => 'Office Suite',
            'size_sqft' => 800,
            'base_rent_bdt' => 80000,
            'cam_rate_per_sqft' => 15,
            'status' => 'Occupied',
        ]);

        $leaseA = Lease::create([
            'agreement_no' => 'TOC-LSE-2026-P01',
            'unit_id' => $unitA->id,
            'tenant_user_id' => $tenantA->id,
            'company_or_shop_name' => 'Alpha Tech Ltd.',
            'proprietor_name' => 'Alpha MD',
            'phone_bd' => '01711223344',
            'trade_license_no' => 'TRAD/DNCC/5555',
            'tin_no' => '555555555555',
            'security_deposit_bdt' => 160000,
            'advance_rent_bdt' => 80000,
            'start_date' => '2026-01-01',
            'end_date' => '2026-12-31',
            'status' => 'Active',
        ]);

        $inv1 = Invoice::create([
            'invoice_no' => 'TOC-INV-202612-001',
            'unit_id' => $unitA->id,
            'lease_id' => $leaseA->id,
            'billing_month' => 'December 2026',
            'rent_amount' => 80000,
            'cam_charge' => 12000,
            'prev_meter_unit' => 0,
            'curr_meter_unit' => 100,
            'unit_rate' => 12.50,
            'electricity_bill' => 1250,
            'vat_percentage' => 5,
            'vat_amount' => 4662.50,
            'total_payable_bdt' => 97912.50,
            'status' => 'Unpaid',
        ]);

        $inv2 = Invoice::create([
            'invoice_no' => 'TOC-INV-202612-002',
            'unit_id' => $unitA->id,
            'lease_id' => $leaseA->id,
            'billing_month' => 'January 2027',
            'rent_amount' => 80000,
            'cam_charge' => 12000,
            'prev_meter_unit' => 100,
            'curr_meter_unit' => 200,
            'unit_rate' => 12.50,
            'electricity_bill' => 1250,
            'vat_percentage' => 5,
            'vat_amount' => 4662.50,
            'total_payable_bdt' => 97912.50,
            'status' => 'Overdue',
        ]);

        $accToken = $accounts->createToken('acc')->plainTextToken;
        $tokenA = $tenantA->createToken('tA')->plainTextToken;
        $tokenB = $tenantB->createToken('tB')->plainTextToken;

        // 1) Accounts validation: cheque requires transaction_reference & valid file mime
        $this->asBearer($accToken)->postJson("/api/invoices/{$inv1->id}/pay", [
            'payment_method' => 'cheque',
        ])->assertStatus(422)->assertJsonValidationErrors(['transaction_reference']);

        $badFile = UploadedFile::fake()->create('script.txt', 10, 'text/plain');
        $this->asBearer($accToken)->post("/api/invoices/{$inv1->id}/pay", [
            'payment_method' => 'cheque',
            'transaction_reference' => 'CHQ-100293 - Prime Bank',
            'payment_proof' => $badFile,
        ], ['Accept' => 'application/json'])->assertStatus(422)->assertJsonValidationErrors(['payment_proof']);

        // 2) Accounts Officer records cheque payment WITH uploaded proof image
        $chequePhoto = UploadedFile::fake()->create('cheque_leaf.jpg', 120, 'image/jpeg');
        $accPayRes = $this->asBearer($accToken)->post("/api/invoices/{$inv1->id}/pay", [
            'payment_method' => 'cheque',
            'transaction_reference' => 'CHQ-100293 - Prime Bank',
            'payment_notes' => 'Deposited at Gulshan branch',
            'payment_proof' => $chequePhoto,
        ], ['Accept' => 'application/json']);

        $accPayRes->assertStatus(200)
            ->assertJsonPath('invoice.status', 'Paid')
            ->assertJsonPath('invoice.payment_method', 'cheque')
            ->assertJsonPath('invoice.paid_by_role', 'accounts_officer');

        $storedProof1 = $accPayRes->json('invoice.payment_proof_path');
        $this->assertNotEmpty($storedProof1);
        Storage::disk('public')->assertExists($storedProof1);
        $this->assertStringStartsWith('/storage/', $accPayRes->json('invoice.payment_proof_url'));

        // 3) Tenant B cannot pay Tenant A's invoice (IDOR 403), and Tenant cannot call admin /pay (RBAC 403)
        $this->asBearer($tokenB)->postJson("/api/tenant/invoices/{$inv2->id}/pay", [
            'provider_name' => 'bKash',
            'transaction_reference' => 'BK99911122',
        ])->assertStatus(403);

        $this->asBearer($tokenA)->postJson("/api/invoices/{$inv2->id}/pay", [
            'payment_method' => 'cash',
        ])->assertStatus(403);

        // 4) Tenant A pays overdue invoice online with optional screenshot -> instant auto-paid sync
        $screenshot = UploadedFile::fake()->create('bkash_trx.png', 90, 'image/png');
        $tenantPayRes = $this->asBearer($tokenA)->post("/api/tenant/invoices/{$inv2->id}/pay", [
            'provider_name' => 'bKash',
            'transaction_reference' => 'BL88374920X',
            'payment_notes' => 'Paid from company merchant wallet',
            'payment_proof' => $screenshot,
        ], ['Accept' => 'application/json']);

        $tenantPayRes->assertStatus(200)
            ->assertJsonPath('invoice.status', 'Paid')
            ->assertJsonPath('invoice.payment_method', 'online_banking')
            ->assertJsonPath('invoice.paid_by_role', 'tenant')
            ->assertJsonPath('invoice.transaction_reference', 'bKash - BL88374920X');

        $storedProof2 = $tenantPayRes->json('invoice.payment_proof_path');
        $this->assertNotEmpty($storedProof2);
        Storage::disk('public')->assertExists($storedProof2);

        // Duplicate payment blocked with 422
        $this->asBearer($tokenA)->postJson("/api/tenant/invoices/{$inv2->id}/pay", [
            'provider_name' => 'bKash',
            'transaction_reference' => 'BL88374920X',
        ])->assertStatus(422);

        // 5) Accounts Officer sees Tenant self-paid invoice immediately in /api/invoices & summary KPIs
        $syncListRes = $this->asBearer($accToken)->getJson('/api/invoices');
        $syncListRes->assertStatus(200)
            ->assertJsonPath('summary.paid_online_count', 1)
            ->assertJsonPath('summary.paid_cheque_cash_count', 1)
            ->assertJsonPath('summary.total_pending_bdt', 0);
    }

    public function test_audit_log_creation_on_invoice_payment_and_rbac_restriction(): void
    {
        Storage::fake('public');

        $saToken = $this->superAdmin->createToken('sa')->plainTextToken;

        // Unauthenticated requests to /api/audit-logs must be rejected with 401
        $this->getJson('/api/audit-logs')->assertStatus(401);

        $accounts = User::create([
            'name' => 'Audit Accounts Officer',
            'email' => 'audit.accounts@totalofficecenter.com',
            'role' => 'accounts_officer',
            'password' => Hash::make('Staff@1234'),
            'is_active' => true,
        ]);

        $tenant = User::create([
            'name' => 'Audit Tenant',
            'email' => 'audit.tenant@totalofficecenter.com',
            'role' => 'tenant',
            'password' => Hash::make('Tenant@1234'),
            'is_active' => true,
        ]);

        $parkingOp = User::create([
            'name' => 'Audit Parking Op',
            'email' => 'audit.parking@totalofficecenter.com',
            'role' => 'parking_operator',
            'password' => Hash::make('Park@1234'),
            'is_active' => true,
        ]);

        $accToken = $accounts->createToken('acc')->plainTextToken;
        $tenantToken = $tenant->createToken('ten')->plainTextToken;
        $parkToken = $parkingOp->createToken('prk')->plainTextToken;

        $floor = Floor::create([
            'level_name' => 'Level 5',
            'zone_type' => 'Corporate Office',
            'block_code' => 'Main',
        ]);

        $unit = Unit::create([
            'unit_no' => 'Suite-501',
            'floor_id' => $floor->id,
            'unit_type' => 'Office Suite',
            'size_sqft' => 900,
            'base_rent_bdt' => 90000,
            'cam_rate_per_sqft' => 15,
            'status' => 'Occupied',
        ]);

        $lease = Lease::create([
            'agreement_no' => 'TOC-LSE-2026-AUD1',
            'unit_id' => $unit->id,
            'tenant_user_id' => $tenant->id,
            'company_or_shop_name' => 'Audit Enterprise Ltd.',
            'proprietor_name' => 'Tariq Hasan',
            'phone_bd' => '01799887766',
            'trade_license_no' => 'TRAD/DNCC/7788',
            'tin_no' => '987654321098',
            'security_deposit_bdt' => 180000,
            'advance_rent_bdt' => 90000,
            'start_date' => '2026-01-01',
            'end_date' => '2026-12-31',
            'status' => 'Active',
        ]);

        // 1) Invoice creation creates INVOICE_CREATED audit log
        $invRes = $this->asBearer($accToken)->postJson('/api/invoices', [
            'unit_id' => $unit->id,
            'lease_id' => $lease->id,
            'billing_month' => 'March 2026',
            'prev_meter_unit' => 100,
            'curr_meter_unit' => 200,
            'unit_rate' => 12.50,
            'vat_percentage' => 5.00,
        ])->assertStatus(201);

        $invoiceId = $invRes->json('invoice.id');

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'INVOICE_CREATED',
            'module' => 'Billing',
            'record_id' => (string) $invoiceId,
            'user_id' => $accounts->id,
            'user_role' => 'accounts_officer',
        ]);

        // 2) Accounts Officer pays invoice with cheque proof -> creates INVOICE_PAID & PAYMENT_PROOF_UPLOADED logs
        $chequeProof = UploadedFile::fake()->create('cheque.jpg', 80, 'image/jpeg');
        $this->asBearer($accToken)->post("/api/invoices/{$invoiceId}/pay", [
            'payment_method' => 'cheque',
            'transaction_reference' => 'CHQ-554433',
            'payment_proof' => $chequeProof,
        ], ['Accept' => 'application/json'])->assertStatus(200);

        $paidLog = AuditLog::where('action', 'INVOICE_PAID')
            ->where('record_id', (string) $invoiceId)
            ->first();

        $this->assertNotNull($paidLog);
        $this->assertSame('Billing', $paidLog->module);
        $this->assertSame('accounts_officer', $paidLog->user_role);
        $this->assertSame('Unpaid', $paidLog->old_values['status'] ?? null);
        $this->assertSame('Paid', $paidLog->new_values['status'] ?? null);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'PAYMENT_PROOF_UPLOADED',
            'module' => 'Billing',
            'record_id' => (string) $invoiceId,
        ]);

        // 3) RBAC enforcement on GET /api/audit-logs (only super_admin allowed)
        $this->asBearer($accToken)->getJson('/api/audit-logs')->assertStatus(403);
        $this->asBearer($tenantToken)->getJson('/api/audit-logs')->assertStatus(403);
        $this->asBearer($parkToken)->getJson('/api/audit-logs')->assertStatus(403);

        // 4) Super Admin queries & filters GET /api/audit-logs cleanly
        $auditRes = $this->asBearer($saToken)->getJson('/api/audit-logs?module=Billing&action=INVOICE_PAID');
        $auditRes->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('audit_logs.data.0.action', 'INVOICE_PAID')
            ->assertJsonPath('audit_logs.data.0.module', 'Billing');
    }
}
