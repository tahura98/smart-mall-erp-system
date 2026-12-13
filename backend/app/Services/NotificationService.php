<?php

namespace App\Services;

use App\Models\Notification;
use App\Models\User;
use Illuminate\Support\Facades\Log;

class NotificationService
{
    /**
     * Dispatch an in-app notification to a specific user.
     */
    public static function notifyUser(
        int $userId,
        string $module,
        string $title,
        string $message,
        ?string $actionUrl = null,
        ?string $role = null
    ): ?Notification {
        try {
            if ($role === null) {
                $role = User::where('id', $userId)->value('role');
            }

            return Notification::create([
                'user_id' => $userId,
                'role' => $role,
                'module' => trim($module),
                'title' => trim($title),
                'message' => trim($message),
                'action_url' => $actionUrl,
                'is_read' => false,
                'read_at' => null,
            ]);
        } catch (\Throwable $e) {
            Log::warning('NotificationService::notifyUser failed: ' . $e->getMessage(), [
                'user_id' => $userId,
                'module' => $module,
            ]);
            return null;
        }
    }

    /**
     * Dispatch an in-app notification to all active users having the given role.
     */
    public static function notifyRole(
        string $role,
        string $module,
        string $title,
        string $message,
        ?string $actionUrl = null
    ): int {
        return self::notifyRoles([$role], $module, $title, $message, $actionUrl);
    }

    /**
     * Dispatch an in-app notification to all active users across multiple roles (deduplicated by user ID).
     */
    public static function notifyRoles(
        array $roles,
        string $module,
        string $title,
        string $message,
        ?string $actionUrl = null
    ): int {
        try {
            $users = User::whereIn('role', $roles)
                ->where('is_active', true)
                ->get(['id', 'role']);

            $count = 0;
            $now = now();
            $records = [];

            foreach ($users as $u) {
                $records[] = [
                    'user_id' => $u->id,
                    'role' => $u->role,
                    'module' => trim($module),
                    'title' => trim($title),
                    'message' => trim($message),
                    'action_url' => $actionUrl,
                    'is_read' => false,
                    'read_at' => null,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
                $count++;
            }

            if (!empty($records)) {
                Notification::insert($records);
            }

            return $count;
        } catch (\Throwable $e) {
            Log::warning('NotificationService::notifyRoles failed: ' . $e->getMessage(), [
                'roles' => $roles,
                'module' => $module,
            ]);
            return 0;
        }
    }
}
