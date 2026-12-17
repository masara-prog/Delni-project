<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Advertiser accounts (event_organizers) receive notifications and talk to the administration in the support chat.
 * notifications and support_conversations get one more owner column, organizer_id, a foreign key to
 * event_organizers like the other four owner columns. On SQL Server the computed recipient_id also reads it.
 */
return new class extends Migration
{
    public function up(): void
    {
        foreach (['notifications', 'support_conversations'] as $table) {
            if (!Schema::hasColumn($table, 'organizer_id')) {
                Schema::table($table, fn (Blueprint $t) => $t->unsignedBigInteger('organizer_id')->nullable());
            }
        }
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }
        DB::unprepared("
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_notifications_organizer')
    ALTER TABLE dbo.notifications ADD CONSTRAINT FK_notifications_organizer FOREIGN KEY (organizer_id) REFERENCES dbo.event_organizers(organizer_id) ON DELETE CASCADE;
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_support_conversations_organizer')
    ALTER TABLE dbo.support_conversations ADD CONSTRAINT FK_support_conversations_organizer FOREIGN KEY (organizer_id) REFERENCES dbo.event_organizers(organizer_id) ON DELETE CASCADE;
");
        // recipient_id = the filled owner column; rebuilt with organizer_id (its index goes and comes back)
        DB::unprepared("
IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_notif_recipient' AND object_id = OBJECT_ID('dbo.notifications'))
    DROP INDEX IX_notif_recipient ON dbo.notifications;
IF EXISTS (SELECT 1 FROM sys.computed_columns WHERE name = 'recipient_id' AND object_id = OBJECT_ID('dbo.notifications'))
    ALTER TABLE dbo.notifications DROP COLUMN recipient_id;
ALTER TABLE dbo.notifications ADD recipient_id AS (CONVERT(varchar(50), COALESCE(tourist_id, guide_license_number, driver_license_number, company_contract_number, CONVERT(varchar(50), organizer_id)))) PERSISTED;
CREATE INDEX IX_notif_recipient ON dbo.notifications (recipient_role, recipient_id, is_read, created_at);
");
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'sqlsrv') {
            DB::unprepared("
IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_notif_recipient' AND object_id = OBJECT_ID('dbo.notifications'))
    DROP INDEX IX_notif_recipient ON dbo.notifications;
ALTER TABLE dbo.notifications DROP COLUMN recipient_id;
ALTER TABLE dbo.notifications ADD recipient_id AS (CONVERT(varchar(50), COALESCE(tourist_id, guide_license_number, driver_license_number, company_contract_number))) PERSISTED;
CREATE INDEX IX_notif_recipient ON dbo.notifications (recipient_role, recipient_id, is_read, created_at);
IF EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_notifications_organizer') ALTER TABLE dbo.notifications DROP CONSTRAINT FK_notifications_organizer;
IF EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_support_conversations_organizer') ALTER TABLE dbo.support_conversations DROP CONSTRAINT FK_support_conversations_organizer;
");
        }
        foreach (['notifications', 'support_conversations'] as $table) {
            if (Schema::hasColumn($table, 'organizer_id')) {
                Schema::table($table, fn (Blueprint $t) => $t->dropColumn('organizer_id'));
            }
        }
    }
};
