<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Simplify audit_logs table by removing legacy verbose columns if present.
     */
    public function up(): void
    {
        if (!Schema::hasTable('audit_logs')) {
            return;
        }

        if (Schema::hasColumn('audit_logs', 'user_id')) {
            Schema::table('audit_logs', function (Blueprint $table) {
                $table->dropForeign(['user_id']);
            });
        }

        $columnsToDrop = array_values(array_filter(
            ['user_id', 'module', 'record_id', 'old_values', 'new_values', 'ip_address'],
            fn (string $col) => Schema::hasColumn('audit_logs', $col)
        ));

        if (!empty($columnsToDrop)) {
            Schema::table('audit_logs', function (Blueprint $table) use ($columnsToDrop) {
                if (in_array('module', $columnsToDrop, true)) {
                    $table->dropIndex(['module']);
                }
                if (in_array('record_id', $columnsToDrop, true)) {
                    $table->dropIndex(['record_id']);
                }
                $table->dropColumn($columnsToDrop);
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Clean history schema stays minimal.
    }
};
