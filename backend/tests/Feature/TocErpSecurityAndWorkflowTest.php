<?php

namespace Tests\Feature;

use App\Models\Floor;
use App\Models\Invoice;
use App\Models\Lease;
use App\Models\MaintenanceTicket;
use App\Models\ParkingLog;
use App\Models\Unit;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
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

        // Record payment
        $invoiceId = $invRes->json('invoice.id');
        $this->withToken($accToken)->postJson("/api/invoices/{$invoiceId}/payment", [
            'payment_method' => 'bKash Corporate',
            'transaction_reference' => 'TRX998877',
        ])->assertStatus(200)->assertJsonPath('invoice.status', 'Paid');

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
}
