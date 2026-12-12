<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('daily_trip_cancelled_dates')) {
            return;
        }

        Schema::create('daily_trip_cancelled_dates', function (Blueprint $table) {
            $table->string('daily_trip_id', 50);
            $table->date('cancelled_date');
            $table->string('reason', 500)->nullable();
            $table->timestamp('created_at')->nullable();
            $table->primary(['daily_trip_id', 'cancelled_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('daily_trip_cancelled_dates');
    }
};
