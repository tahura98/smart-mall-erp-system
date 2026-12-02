<?php

namespace Tests\Unit;

use App\Models\ParkingLog;
use App\Models\Unit;
use Carbon\Carbon;
use Tests\TestCase;

class BillingAndParkingCalculationTest extends TestCase
{
    public function test_unit_cam_and_monthly_total_calculation(): void
    {
        $unit = new Unit([
            'size_sqft' => 1200,
            'base_rent_bdt' => 95000,
            'cam_rate_per_sqft' => 15.00,
        ]);

        $this->assertEquals(18000.00, $unit->calculateCamCharge());
        $this->assertEquals(113000.00, $unit->calculateMonthlyTotalBdt());
    }

    public function test_parking_tariff_calculation_for_car_bike_and_suv(): void
    {
        $entry = Carbon::parse('2026-01-10 10:00:00');
        $after3Hours = Carbon::parse('2026-01-10 13:00:00');

        // Base 2h + 1 extra hour
        $this->assertEquals(150.00, ParkingLog::calculateEstimatedFee('Car', $entry, $after3Hours));
        $this->assertEquals(40.00, ParkingLog::calculateEstimatedFee('Bike', $entry, $after3Hours));
        $this->assertEquals(180.00, ParkingLog::calculateEstimatedFee('SUV', $entry, $after3Hours));
    }
}
