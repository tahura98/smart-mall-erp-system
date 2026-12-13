<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreFloorRequest;
use App\Http\Requests\UpdateFloorRequest;
use App\Models\Floor;
use App\Models\Lease;
use App\Services\AuditLogger;
use Illuminate\Http\JsonResponse;

class FloorController extends Controller
{
    public function index(): JsonResponse
    {
        $floors = Floor::withCount([
            'units',
            'units as occupied_units_count' => function ($query) {
                $query->where('status', 'Occupied');
            },
            'units as vacant_units_count' => function ($query) {
                $query->where('status', 'Vacant');
            },
            'units as maintenance_units_count' => function ($query) {
                $query->where('status', 'Maintenance');
            },
        ])->get();

        return response()->json([
            'success' => true,
            'floors' => $floors,
        ]);
    }

    public function store(StoreFloorRequest $request): JsonResponse
    {
        $floor = Floor::create($request->validated());

        AuditLogger::log(
            action: 'FLOOR_CREATED',
            description: "Created floor '{$floor->level_name}' ({$floor->zone_type}, {$floor->block_code}).",
            request: $request
        );

        return response()->json([
            'success' => true,
            'message' => "Floor '{$floor->level_name}' created successfully.",
            'floor' => $floor,
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $floor = Floor::with(['units.activeLease'])->findOrFail($id);

        return response()->json([
            'success' => true,
            'floor' => $floor,
        ]);
    }

    public function update(UpdateFloorRequest $request, int $id): JsonResponse
    {
        $floor = Floor::findOrFail($id);
        $floor->update($request->validated());

        AuditLogger::log(
            action: 'FLOOR_UPDATED',
            description: "Updated floor '{$floor->level_name}'.",
            request: $request
        );

        return response()->json([
            'success' => true,
            'message' => "Floor '{$floor->level_name}' updated successfully.",
            'floor' => $floor,
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $floor = Floor::withCount('units')->findOrFail($id);

        $hasActiveLeases = Lease::whereHas('unit', function ($q) use ($floor) {
            $q->where('floor_id', $floor->id);
        })->where('status', 'Active')->exists();

        if ($hasActiveLeases) {
            return response()->json([
                'success' => false,
                'message' => "Cannot delete floor '{$floor->level_name}' because one or more units on this floor have active lease agreements.",
            ], 422);
        }

        if ($floor->units_count > 0) {
            return response()->json([
                'success' => false,
                'message' => "Cannot delete floor '{$floor->level_name}' because it contains {$floor->units_count} registered units. Please reassign or delete units first.",
            ], 422);
        }

        $floorName = $floor->level_name;

        $floor->delete();

        AuditLogger::log(
            action: 'FLOOR_DELETED',
            description: "Deleted floor '{$floorName}'."
        );

        return response()->json([
            'success' => true,
            'message' => "Floor '{$floor->level_name}' deleted successfully.",
        ]);
    }
}
