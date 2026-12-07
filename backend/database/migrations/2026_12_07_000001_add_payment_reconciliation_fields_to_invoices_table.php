<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Add payment reconciliation, proof upload, and role audit columns to invoices.
     */
    public function up(): void
    {
        Schema::table('invoices', function (Blueprint $table) {
            // Convert enum payment_method into flexible string supporting:
            // 'cash', 'cheque', 'online_banking' (and any legacy values)
            $table->string('payment_method', 50)->nullable()->change();

            if (!Schema::hasColumn('invoices', 'transaction_reference')) {
                $table->string('transaction_reference', 191)->nullable()->after('payment_method');
            }
            if (!Schema::hasColumn('invoices', 'payment_proof_path')) {
                $table->string('payment_proof_path', 255)->nullable()->after('transaction_reference');
            }
            if (!Schema::hasColumn('invoices', 'paid_by_role')) {
                $table->string('paid_by_role', 50)->nullable()->after('payment_proof_path');
            }
            if (!Schema::hasColumn('invoices', 'payment_notes')) {
                $table->text('payment_notes')->nullable()->after('paid_by_role');
            }
            if (!Schema::hasColumn('invoices', 'paid_at')) {
                $table->timestamp('paid_at')->nullable()->after('status');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('invoices', function (Blueprint $table) {
            foreach (['payment_proof_path', 'paid_by_role', 'payment_notes'] as $col) {
                if (Schema::hasColumn('invoices', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
