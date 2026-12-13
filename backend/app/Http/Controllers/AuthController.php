<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => 'required|string',
            'password' => 'required|string',
        ]);

        $cleanEmail = strtolower(trim($validated['email']));
        $cleanPassword = (string)$validated['password'];

        $user = User::whereRaw('LOWER(TRIM(email)) = ?', [$cleanEmail])->first();

        if (!$user || !Hash::check($cleanPassword, $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid email or password credentials.',
            ], 401);
        }

        // Only reject if explicitly set to inactive (falsy and not null)
        if (isset($user->is_active) && ((int)$user->is_active === 0 || $user->is_active === false)) {
            return response()->json([
                'success' => false,
                'message' => 'Your account has been deactivated. Please contact Total Office Center administration.',
            ], 403);
        }

        // Define abilities based on role
        $abilities = match ($user->role) {
            'super_admin' => ['*'],
            'accounts_officer' => [
                'floors:read',
                'units:read',
                'leases:read',
                'leases:manage',
                'invoices:manage',
                'parking:read',
                'tickets:read',
                'dashboard:read'
            ],
            'tenant' => [
                'units:read',
                'leases:read',
                'invoices:read',
                'tickets:manage',
                'dashboard:read'
            ],
            'parking_operator' => [
                'parking:manage',
                'dashboard:read'
            ],
            default => ['basic:read'],
        };

        // Create Sanctum token
        $token = $user->createToken('toc_erp_auth_token', $abilities)->plainTextToken;

        AuditLogger::log(
            action: 'LOGIN',
            description: "User {$user->name} ({$user->email}) logged in as {$user->role}.",
            actor: $user,
            request: $request
        );

        $redirectPath = match ($user->role) {
            'super_admin', 'accounts_officer' => '/admin',
            'tenant' => '/tenant',
            'parking_operator' => '/parking',
            default => '/admin',
        };

        return response()->json([
            'success' => true,
            'message' => 'Login successful. Welcome to Total Office Center ERP.',
            'token' => $token,
            'token_type' => 'Bearer',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => $user->role,
                'is_active' => $user->is_active,
            ],
            'abilities' => $abilities,
            'redirect_path' => $redirectPath,
        ]);
    }

    /**
     * Get authenticated user profile.
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        // Load active lease if tenant
        if ($user->role === 'tenant') {
            $user->load(['leases.unit.floor', 'maintenanceTickets']);
        }

        return response()->json([
            'success' => true,
            'user' => $user,
        ]);
    }

    /**
     * Logout and revoke current o
     * token.
     */
    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();
        AuditLogger::log(
            action: 'LOGOUT',
            description: "User {$user?->name} ({$user?->email}) logged out.",
            actor: $user,
            request: $request
        );

        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'success' => true,
            'message' => 'Successfully logged out.',
        ]);
    }

    
    public function index(Request $request): JsonResponse
    {
        $query = User::query();

        if ($request->has('role')) {
            $query->where('role', $request->role);
        }

        if ($request->has('search')) {
            $search = $request->search;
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
     * Create a new user account (e.g. staff or tenant account).
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:191',
            'email' => 'required|email|max:191|unique:users,email',
            'phone' => ['nullable', 'string', 'regex:/^(?:\+8801|01)[3-9]\d{8}$/'],
            'role' => 'required|in:super_admin,accounts_officer,tenant,parking_operator',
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
            'user' => $user,
            'credentials' => [
                'email' => $user->email,
                'password' => $validated['password'],
                'role' => $user->role,
            ],
        ], 201);
    }
}
