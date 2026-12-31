<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/** «حقيبتي»: the tourist's bag. Runs delniDatabase/upgrade_2027-01-08.sql, so the two never differ. */
return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }
        $sql = file_get_contents(base_path('../delniDatabase/upgrade_2027-01-08.sql'));
        foreach (preg_split('/^\s*GO\s*$/mi', $sql) as $batch) {
            $batch = trim(preg_replace('/^\s*(--.*|USE\s+\S+;)\s*$/mi', '', $batch));
            if ($batch !== '') {
                DB::unprepared($batch);
            }
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'sqlsrv') {
            DB::statement("IF OBJECT_ID('dbo.tourist_bag_items', 'U') IS NOT NULL DROP TABLE dbo.tourist_bag_items");
        }
    }
};
