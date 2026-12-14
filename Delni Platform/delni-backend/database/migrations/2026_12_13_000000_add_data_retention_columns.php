<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Columns the data retention cleanup needs (config/retention.php):
 * - tourists: when they last signed in, when they were warned of inactivity, when the account was deactivated
 * - tour_guides: when the application was rejected (the licence file is deleted some time after)
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tourists', function (Blueprint $table) {
            if (!Schema::hasColumn('tourists', 'last_login_at')) {
                $table->dateTime('last_login_at')->nullable();
            }
            if (!Schema::hasColumn('tourists', 'inactivity_warned_at')) {
                $table->dateTime('inactivity_warned_at')->nullable();
            }
            if (!Schema::hasColumn('tourists', 'deactivated_at')) {
                $table->dateTime('deactivated_at')->nullable();
            }
        });
        Schema::table('tour_guides', function (Blueprint $table) {
            if (!Schema::hasColumn('tour_guides', 'rejected_at')) {
                $table->dateTime('rejected_at')->nullable();
            }
        });

        // Existing tourists: last sign-in = their newest token's use, else the account's creation, else now
        $now = now('Africa/Tripoli')->format('Y-m-d H:i:s');
        foreach (DB::table('tourists')->whereNull('last_login_at')->get(['tourist_id', 'created_at']) as $t) {
            $id = (string) $t->tourist_id; // ids like 2199078654 are text in the database
            $used = DB::table('personal_access_tokens')->where('tourist_id', $id)->max('last_used_at');
            DB::table('tourists')->where('tourist_id', $id)->update(['last_login_at' => $used ?? $t->created_at ?? $now]);
        }
        // Guides already rejected: their 90 days start now
        DB::table('tour_guides')->where('verification_status', 'مرفوض')->whereNull('rejected_at')->update(['rejected_at' => $now]);
    }

    public function down(): void
    {
        Schema::table('tourists', function (Blueprint $table) {
            $table->dropColumn(['last_login_at', 'inactivity_warned_at', 'deactivated_at']);
        });
        Schema::table('tour_guides', function (Blueprint $table) {
            $table->dropColumn('rejected_at');
        });
    }
};
