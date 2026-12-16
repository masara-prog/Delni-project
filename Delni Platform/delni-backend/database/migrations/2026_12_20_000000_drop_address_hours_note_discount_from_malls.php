<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * The mall form no longer asks for an address, a note on the opening hours or a Delni discount:
 * the city and the Google Maps link say where the mall is, the hours and the weekly closing day say when it opens,
 * and malls no longer carry a discount.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() === 'sqlsrv') {
            // The discount column has a default constraint that must go before the column
            DB::unprepared("DECLARE @df sysname = (SELECT d.name FROM sys.default_constraints d JOIN sys.columns c ON c.object_id = d.parent_object_id AND c.column_id = d.parent_column_id WHERE d.parent_object_id = OBJECT_ID('dbo.malls') AND c.name = 'discount_percentage');
IF @df IS NOT NULL EXEC('ALTER TABLE dbo.malls DROP CONSTRAINT [' + @df + ']');");
        }
        foreach (['address', 'hours_note', 'discount_percentage'] as $column) {
            if (Schema::hasColumn('malls', $column)) {
                Schema::table('malls', fn (Blueprint $table) => $table->dropColumn($column));
            }
        }
    }

    public function down(): void
    {
        Schema::table('malls', function (Blueprint $table) {
            if (! Schema::hasColumn('malls', 'address')) {
                $table->string('address', 300)->nullable();
            }
            if (! Schema::hasColumn('malls', 'hours_note')) {
                $table->string('hours_note', 200)->nullable();
            }
            if (! Schema::hasColumn('malls', 'discount_percentage')) {
                $table->integer('discount_percentage')->default(0);
            }
        });
    }
};
