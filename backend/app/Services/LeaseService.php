<?php

namespace App\Services;

use App\Models\Lease;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class LeaseService
{
    /**
     * Execute a new lease agreement, link or provision a tenant user account,
     * and synchronize unit occupancy status.
     */
    public function createLease(array $validated): array
    {
        return DB::transaction(function () use ($validated) {
            $status = $validated['status'] ?? 'Active';
            $plainPassword = !empty($validated['tenant_password'])
                ? (string) $validated['tenant_password']
                : 'Tenant@1234';

            $tenantUser = null;

            if (!empty($validated['tenant_user_id'])) {
                $tenantUser = User::find($validated['tenant_user_id']);
            }

            if (!$tenantUser) {
                $targetEmail = strtolower(trim((string) ($validated['tenant_email'] ?? '')));

                if ($targetEmail !== '') {
                    $tenantUser = User::whereRaw('LOWER(TRIM(email)) = ?', [$targetEmail])->first();
                }

                if ($tenantUser) {
                    if (!in_array($tenantUser->role, ['super_admin', 'accounts_officer'], true)) {
                        $tenantUser->role = 'tenant';
                        if (!empty($validated['tenant_password'])) {
                            $tenantUser->password = Hash::make($plainPassword);
                        }
                        $tenantUser->save();
                    }
                } else {
                    if ($targetEmail === '') {
                        $baseSlug = Str::slug($validated['company_or_shop_name']) ?: 'tenant-' . Str::random(4);
                        $targetEmail = $baseSlug . '@tenant.totalofficecenter.com';
                        $counter = 1;
                        while (User::where('email', $targetEmail)->exists()) {
                            $targetEmail = $baseSlug . $counter . '@tenant.totalofficecenter.com';
                            $counter++;
                        }
                    }

                    $tenantUser = User::create([
                        'name' => trim($validated['proprietor_name']) ?: trim($validated['company_or_shop_name']),
                        'email' => $targetEmail,
                        'phone' => $validated['phone_bd'] ?? null,
                        'role' => 'tenant',
                        'password' => Hash::make($plainPassword),
                        'is_active' => true,
                    ]);
                }
            }

            $leaseData = $validated;
            unset($leaseData['tenant_email'], $leaseData['tenant_password']);
            $leaseData['tenant_user_id'] = $tenantUser->id;
            $leaseData['status'] = $status;

            $lease = Lease::create($leaseData);

            if ($status === 'Active') {
                Unit::where('id', $validated['unit_id'])->update(['status' => 'Occupied']);
            }

            $lease->load(['unit.floor', 'tenant']);

            return [
                'lease' => $lease,
                'credentials' => [
                    'email' => $tenantUser->email,
                    'password' => $plainPassword,
                    'name' => $tenantUser->name,
                    'role' => 'tenant',
                    'portal_url' => '/tenant',
                ],
            ];
        });
    }

    /**
     * Update an existing lease agreement and keep unit occupancy synchronized.
     */
    public function updateLease(Lease $lease, array $validated): Lease
    {
        return DB::transaction(function () use ($lease, $validated) {
            $prevUnitId = $lease->unit_id;
            $lease->update($validated);

            if ($validated['status'] === 'Active') {
                Unit::where('id', $validated['unit_id'])->update(['status' => 'Occupied']);
            } elseif (in_array($validated['status'], ['Terminated', 'Expired'], true)) {
                $hasOtherActive = Lease::where('unit_id', $validated['unit_id'])
                    ->where('status', 'Active')
                    ->where('id', '!=', $lease->id)
                    ->exists();

                if (!$hasOtherActive) {
                    Unit::where('id', $validated['unit_id'])->update(['status' => 'Vacant']);
                }
            }

            if ((int) $prevUnitId !== (int) $validated['unit_id']) {
                $hasOtherOnOldUnit = Lease::where('unit_id', $prevUnitId)
                    ->where('status', 'Active')
                    ->exists();

                if (!$hasOtherOnOldUnit) {
                    Unit::where('id', $prevUnitId)->update(['status' => 'Vacant']);
                }
            }

            return $lease->load(['unit.floor', 'tenant']);
        });
    }

    /**
     * Terminate an active lease and revert unit status to Vacant if no other active lease exists.
     */
    public function terminateLease(Lease $lease): Lease
    {
        return DB::transaction(function () use ($lease) {
            $lease->update(['status' => 'Terminated']);

            $hasOtherActive = Lease::where('unit_id', $lease->unit_id)
                ->where('status', 'Active')
                ->exists();

            if (!$hasOtherActive) {
                Unit::where('id', $lease->unit_id)->update(['status' => 'Vacant']);
            }

            return $lease->load(['unit.floor', 'tenant']);
        });
    }
}
