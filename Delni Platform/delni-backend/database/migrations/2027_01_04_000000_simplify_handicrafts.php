<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// Handicrafts are simpler: no contract with Delni, so only name, type (one of six), city, Google Maps link, description,
// training courses (yes / no) and photos. Runs delniDatabase/upgrade_2027-01-04.sql batch by batch (same file Khansa runs).
return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }
        $sql = file_get_contents(base_path('../delniDatabase/upgrade_2027-01-04.sql'));
        foreach (preg_split('/^\s*GO\s*$/mi', $sql) as $batch) {
            // USE and comments only would change nothing; the connection already points at the right database
            $batch = trim(preg_replace('/^\s*USE\s+\w+;\s*$/mi', '', $batch));
            if ($batch !== '' && preg_match('/^(?!\s*--)\S/m', $batch)) {
                DB::unprepared($batch);
            }
        }
    }

    public function down(): void
    {
        // The dropped contract dates and materials are not brought back; restore from a backup if needed
    }
};
