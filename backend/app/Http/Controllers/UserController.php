<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    /**
     * List system users with role and search filtering.
     * Accessible by super_admin and accounts_officer.
     */
    public function index(Request $request): JsonResponse
    {
        $query = User::query();

        // Role filtering (support single role or comma-separated roles like "accounts_officer,parking_operator")
        if ($request->filled('role')) {
            $roles = explode(',', $request->role);
            $query->whereIn('role', array_map('trim', $roles));
        }

        // Search by name, email, or phone
        if ($request->filled('search')) {
            $search = trim($request->search);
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
     * Super admin protected.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:191',
            'email' => 'required|email|max:191|unique:users,email',
            'phone' => ['nullable', 'string', 'regex:/^(?:\+8801|01)[3-9]\d{8}$/'],
            'role' => 'required|in:super_admin,accounts_officer,parking_operator,tenant',
            'password' => 'required|string|min:6',
            'is_active' => 'nullable|boolean',
        ], [
            'role.in' => 'Staff role must be either accounts_officer or parking_operator (or super_admin/tenant).',
            'phone.regex' => 'Phone number must be a valid Bangladeshi format (e.g. +88017XXXXXXXX or 017XXXXXXXX).',
        ]);

        $user = User::create([
            'name' => trim($validated['name']),
            'email' => strtolower(trim($validated['email'])),
            'phone' => $validated['phone'] ?? null,
            'role' => $validated['role'],
            'password' => Hash::make($validated['password']),
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return response()->json([
            'success' => true,
            'message' => "User account for {$user->name} ({$user->role}) created successfully.",
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => $user->role,
                'is_active' => (bool)$user->is_active,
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

        return response()->json([
            'success' => true,
            'message' => "User {$user->name} has been {$statusStr}.",
            'user' => $user,
        ]);
    }
}
