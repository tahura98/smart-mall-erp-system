<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuditLogController extends Controller
{
    /**
     * Return recent system activity history ordered newest-first (super_admin only).
     */
    public function index(Request $request): JsonResponse
    {
        $limit = (int) $request->input('limit', 50);
        $limit = max(1, min($limit, 200));

        $logs = AuditLog::latest('id')->paginate($limit);

        return response()->json([
            'success' => true,
            'audit_logs' => $logs,
        ]);
    }
}
