<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Malls and shopping centres: the place itself (malls) and the services it offers (mall_services).
 * Like hotels and restaurants, a mall is never deleted; partnership_status «موقوف» hides it from tourists.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('malls')) {
            Schema::create('malls', function (Blueprint $table) {
                $table->string('mall_id', 50)->primary();
                $table->string('mall_name', 200);
                $table->string('city', 100);
                $table->string('address', 300)->nullable();
                $table->string('phone_number', 20)->nullable();
                $table->text('description')->nullable();
                // Daily opening hours as HH:MM (closing may pass midnight, e.g. 10:00 - 01:00)
                $table->string('opening_time', 5);
                $table->string('closing_time', 5);
                $table->string('closed_day', 20)->nullable();
                $table->string('hours_note', 200)->nullable();
                $table->integer('stores_count')->nullable();
                $table->integer('floors_count')->nullable();
                $table->string('google_maps_url', 500)->nullable();
                $table->integer('discount_percentage')->default(0);
                $table->string('partnership_status', 50)->default('نشط');
                $table->date('contract_start_date')->nullable();
                $table->date('contract_end_date')->nullable();
                $table->string('mall_image_1', 500)->nullable();
                $table->string('mall_image_2', 500)->nullable();
                $table->string('mall_image_3', 500)->nullable();
                $table->string('mall_image_4', 500)->nullable();
                $table->string('mall_image_5', 500)->nullable();
                $table->timestamp('created_at')->nullable();
            });
        }

        if (!Schema::hasTable('mall_services')) {
            Schema::create('mall_services', function (Blueprint $table) {
                $table->string('mall_id', 50);
                $table->string('service', 100);
                $table->primary(['mall_id', 'service']);
                $table->foreign('mall_id')->references('mall_id')->on('malls');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('mall_services');
        Schema::dropIfExists('malls');
    }
};
