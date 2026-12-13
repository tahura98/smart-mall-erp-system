<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class AuditLogger
{
    /**
     * Append a clean, lightweight activity history entry without slowing down requests.
     */
    public static function log(
        string $action,
        string $description,
        ?User $actor = null,
        ?Request $request = null
    ): ?AuditLog {
        try {
            $req = $request ?? (app()->bound('request') ? app('request') : null);
            $user = $actor ?? ($req ? $req->user() : null);

            return AuditLog::create([
                'user_name' => $user?->name ?? 'System',
                'user_role' => $user?->role ?? 'system',
                'action' => strtoupper(trim($action)),
                'description' => $description,
            ]);
        } catch (\Throwable $e) {
            Log::warning('AuditLogger failed to persist log entry: ' . $e->getMessage(), [
                'action' => $action,
            ]);

            return null;
        }
    }
}
