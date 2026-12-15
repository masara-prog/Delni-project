<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// Regular cars (category "سيارة عادية"): vehicles may now have 4 or 7 seats as well as 15, 25 or 50.
return new class extends Migration
{
    public function up(): void
    {
        DB::statement("ALTER TABLE vehicles DROP CONSTRAINT chk_vehicle_seats");
        DB::statement("ALTER TABLE vehicles ADD CONSTRAINT chk_vehicle_seats CHECK (seating_capacity IN (4, 7, 15, 25, 50))");
    }

    public function down(): void
    {
        DB::statement("ALTER TABLE vehicles DROP CONSTRAINT chk_vehicle_seats");
        DB::statement("ALTER TABLE vehicles ADD CONSTRAINT chk_vehicle_seats CHECK (seating_capacity IN (15, 25, 50))");
    }
};
