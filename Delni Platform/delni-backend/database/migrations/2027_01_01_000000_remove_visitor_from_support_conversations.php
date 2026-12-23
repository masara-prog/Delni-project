<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Support is for signed-in accounts only: a visitor never writes to the administration. The CHECK constraint that ties a
 * support conversation's owner_role to its one owner column no longer accepts 'visitor'. The change is refused if a
 * visitor conversation is still stored (none is: the support routes have required a signed-in account since December).
 */
return new class extends Migration
{
    private function check(bool $withVisitor): string
    {
        $rows = [
            "owner_role = 'tourist' AND tourist_id IS NOT NULL AND guide_license_number IS NULL AND driver_license_number IS NULL AND company_contract_number IS NULL AND organizer_id IS NULL",
            "owner_role = 'guide' AND guide_license_number IS NOT NULL AND tourist_id IS NULL AND driver_license_number IS NULL AND company_contract_number IS NULL AND organizer_id IS NULL",
            "owner_role = 'driver' AND driver_license_number IS NOT NULL AND tourist_id IS NULL AND guide_license_number IS NULL AND company_contract_number IS NULL AND organizer_id IS NULL",
            "owner_role = 'transport' AND company_contract_number IS NOT NULL AND tourist_id IS NULL AND guide_license_number IS NULL AND driver_license_number IS NULL AND organizer_id IS NULL",
            "owner_role = 'advertiser' AND organizer_id IS NOT NULL AND tourist_id IS NULL AND guide_license_number IS NULL AND driver_license_number IS NULL AND company_contract_number IS NULL",
        ];
        if ($withVisitor) {
            array_unshift($rows, "owner_role = 'visitor' AND tourist_id IS NULL AND guide_license_number IS NULL AND driver_license_number IS NULL AND company_contract_number IS NULL AND organizer_id IS NULL");
        }
        return '(' . implode(') OR (', $rows) . ')';
    }

    private function apply(bool $withVisitor): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }
        if (!$withVisitor && DB::table('support_conversations')->where('owner_role', 'visitor')->exists()) {
            throw new RuntimeException('support_conversations still holds visitor conversations; nothing was changed.');
        }
        DB::unprepared("
IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_support_conversations_owner') ALTER TABLE dbo.support_conversations DROP CONSTRAINT CK_support_conversations_owner;
ALTER TABLE dbo.support_conversations ADD CONSTRAINT CK_support_conversations_owner CHECK ({$this->check($withVisitor)});
");
    }

    public function up(): void
    {
        $this->apply(false);
    }

    public function down(): void
    {
        $this->apply(true);
    }
};
