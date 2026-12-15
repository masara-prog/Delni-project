<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The event request form no longer asks for an address: the venue name, the city and the Google Maps link
 * already say where the event is. The column was empty when it was removed.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('events', 'address')) {
            Schema::table('events', fn (Blueprint $table) => $table->dropColumn('address'));
        }
    }

    public function down(): void
    {
        if (! Schema::hasColumn('events', 'address')) {
            Schema::table('events', fn (Blueprint $table) => $table->string('address', 300)->nullable()->after('venue_name'));
        }
    }
};
