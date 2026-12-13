<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreUserRequest;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    /**
     * List system users with role and search filtering.
     */
    public function index(Request $request): JsonResponse
    {
        $query = User::query();

        if ($request->filled('role')) {
            $roles = explode(',', (string) $request->role);
            $query->whereIn('role', array_map('trim', $roles));
        }

        if ($request->filled('search')) {
            $search = trim((string) $request->search);
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        $users = $query->latest()->paginate(25);

        return response()->json([
            'success' => true,
            'users' => $users,
        ]);
    }

    /**
     * Create a new staff or system user account.
     */
    public function store(StoreUserRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'role' => $validated['role'],
            'password' => Hash::make($validated['password']),
            'is_active' => $validated['is_active'] ?? true,
        ]);

        AuditLogger::log(
            action: 'USER_CREATED',
            description: "Created staff/user account {$user->name} ({$user->email}) with role {$user->role}.",
            request: $request
        );

        return response()->json([
            'success' => true,
            'message' => "User account for {$user->name} ({$user->role}) created successfully.",
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => $user->role,
                'is_active' => (bool) $user->is_active,
                'created_at' => $user->created_at,
            ],
            'credentials' => [
                'email' => $user->email,
                'password' => $validated['password'],
                'role' => $user->role,
            ],
        ], 201);
    }

    /**
     * Show a specific user with their profile details.
     */
    public function show(int $id): JsonResponse
    {
        $user = User::with(['leases.unit.floor'])->findOrFail($id);

        return response()->json([
            'success' => true,
            'user' => $user,
        ]);
    }

    /**
     * Toggle active status of a user (cannot deactivate the primary super_admin).
     */
    public function toggleStatus(int $id): JsonResponse
    {
        $user = User::findOrFail($id);

        if ($user->email === 'admin@totalofficecenter.com') {
            return response()->json([
                'success' => false,
                'message' => 'Primary Super Admin account cannot be deactivated.',
            ], 403);
        }

        $user->is_active = !$user->is_active;
        $user->save();

        $statusStr = $user->is_active ? 'activated' : 'deactivated';

        AuditLogger::log(
            action: 'USER_STATUS_TOGGLED',
            description: "Account for {$user->name} ({$user->email}) was {$statusStr}."
        );

        return response()->json([
            'success' => true,
            'message' => "User {$user->name} has been {$statusStr}.",
            'user' => $user,
        ]);
    }
}
