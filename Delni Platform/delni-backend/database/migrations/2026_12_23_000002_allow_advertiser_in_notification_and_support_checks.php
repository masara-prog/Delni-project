<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * The CHECK constraints that tie a notification's recipient_role (and a support conversation's owner_role) to its one
 * owner column learn the advertiser: role 'advertiser' with organizer_id filled and the other owner columns empty.
 * Every other row must keep organizer_id empty.
 */
return new class extends Migration
{
    private function notificationsCheck(bool $withAdvertiser): string
    {
        $roles = "'company','driver','guide','tourist','admin','all'" . ($withAdvertiser ? ",'advertiser'" : '');
        $org = $withAdvertiser ? ' AND organizer_id IS NULL' : '';
        $rows = [
            "tourist_id IS NULL AND guide_license_number IS NULL AND driver_license_number IS NULL AND company_contract_number IS NULL{$org}",
            "recipient_role = 'tourist' AND tourist_id IS NOT NULL AND guide_license_number IS NULL AND driver_license_number IS NULL AND company_contract_number IS NULL{$org}",
            "recipient_role = 'guide' AND guide_license_number IS NOT NULL AND tourist_id IS NULL AND driver_license_number IS NULL AND company_contract_number IS NULL{$org}",
            "recipient_role = 'driver' AND driver_license_number IS NOT NULL AND tourist_id IS NULL AND guide_license_number IS NULL AND company_contract_number IS NULL{$org}",
            "recipient_role = 'company' AND company_contract_number IS NOT NULL AND tourist_id IS NULL AND guide_license_number IS NULL AND driver_license_number IS NULL{$org}",
        ];
        if ($withAdvertiser) {
            $rows[] = "recipient_role = 'advertiser' AND organizer_id IS NOT NULL AND tourist_id IS NULL AND guide_license_number IS NULL AND driver_license_number IS NULL AND company_contract_number IS NULL";
        }
        return "recipient_role IN ({$roles}) AND ((" . implode(') OR (', $rows) . '))';
    }

    private function conversationsCheck(bool $withAdvertiser): string
    {
        $org = $withAdvertiser ? ' AND organizer_id IS NULL' : '';
        $rows = [
            "owner_role = 'visitor' AND tourist_id IS NULL AND guide_license_number IS NULL AND driver_license_number IS NULL AND company_contract_number IS NULL{$org}",
            "owner_role = 'tourist' AND tourist_id IS NOT NULL AND guide_license_number IS NULL AND driver_license_number IS NULL AND company_contract_number IS NULL{$org}",
            "owner_role = 'guide' AND guide_license_number IS NOT NULL AND tourist_id IS NULL AND driver_license_number IS NULL AND company_contract_number IS NULL{$org}",
            "owner_role = 'driver' AND driver_license_number IS NOT NULL AND tourist_id IS NULL AND guide_license_number IS NULL AND company_contract_number IS NULL{$org}",
            "owner_role = 'transport' AND company_contract_number IS NOT NULL AND tourist_id IS NULL AND guide_license_number IS NULL AND driver_license_number IS NULL{$org}",
        ];
        if ($withAdvertiser) {
            $rows[] = "owner_role = 'advertiser' AND organizer_id IS NOT NULL AND tourist_id IS NULL AND guide_license_number IS NULL AND driver_license_number IS NULL AND company_contract_number IS NULL";
        }
        return '(' . implode(') OR (', $rows) . ')';
    }

    private function apply(bool $withAdvertiser): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }
        DB::unprepared("
IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_notifications_recipient') ALTER TABLE dbo.notifications DROP CONSTRAINT CK_notifications_recipient;
ALTER TABLE dbo.notifications ADD CONSTRAINT CK_notifications_recipient CHECK ({$this->notificationsCheck($withAdvertiser)});
IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_support_conversations_owner') ALTER TABLE dbo.support_conversations DROP CONSTRAINT CK_support_conversations_owner;
ALTER TABLE dbo.support_conversations ADD CONSTRAINT CK_support_conversations_owner CHECK ({$this->conversationsCheck($withAdvertiser)});
");
    }

    public function up(): void
    {
        $this->apply(true);
    }

    public function down(): void
    {
        $this->apply(false);
    }
};
