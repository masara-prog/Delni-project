-- =====================================================================
-- Delni: only the NEW data added to Mohamed's DelniDB since the earlier files (delni_data_for_khansa_2026-12-21.sql, delni_malls_restaurants_2026-12-22.sql, delni_new_data_2026-12-23.sql, delni_new_data_2026-12-23b.sql, delni_new_data_2026-12-24.sql), 2026-12-26 19:32
-- For Khansa: git pull, run the upgrade_*.sql files up to upgrade_2027-01-02.sql (or php artisan migrate), then run this file in SSMS on DelniDB.
-- Safe to run more than once: a row is inserted only if its primary key is not there yet. Existing rows are never changed or deleted.
-- A row that clashes (e.g. same email) is skipped and printed in the Messages tab with the reason.
-- Tables: event_organizers 1, events 1, event_photos 3, favorite_restaurants 1, notifications 6, support_conversations 1, support_messages 1, tourist_experiences 1, trip_highlights 1, tourist_experience_photos 1.
-- The pictures are in public/uploads (git pull brings them).
-- =====================================================================
SET NOCOUNT ON;
SET XACT_ABORT OFF;
SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET ARITHABORT ON;
IF DB_NAME() <> 'DelniDB' PRINT N'تنبيه: قاعدة البيانات الحالية ليست DelniDB';
IF COL_LENGTH('restaurant_branches', 'address') IS NOT NULL OR COL_LENGTH('restaurant_branches', 'working_hours') IS NOT NULL OR COL_LENGTH('beaches', 'contract_end_date') IS NULL OR COL_LENGTH('restaurants_cafes', 'working_hours') IS NOT NULL OR COL_LENGTH('malls', 'closed_day') IS NOT NULL
BEGIN
  RAISERROR(N'Run the upgrade files up to upgrade_2027-01-02.sql (or php artisan migrate) first.', 16, 1);
  SET NOEXEC ON;
END
DECLARE @added INT = 0, @skipped INT = 0;

-- ---- event_organizers (1 rows)
PRINT N'event_organizers';
SET IDENTITY_INSERT dbo.[event_organizers] ON;
IF NOT EXISTS (SELECT 1 FROM dbo.[event_organizers] WHERE [organizer_id] = 13)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[event_organizers] ([organizer_id], [organizer_name], [organizer_type], [contact_person], [contact_phone], [contact_email], [license_number], [created_at], [email], [password], [account_status]) VALUES (13, N'معرض بنغازي للكتاب', N'جهة حكومية', N'محمد سليمان', N'0916485992', N'bzketab@gmail.com', N'9662929', '2026-12-22T12:44:26.670', N'bzketab@gmail.com', '$2y$12$XIbGcqiNE/R36Q9jcag.I.czFc7HgYzxyLD2wDE/i7I.1VRrulKJG', N'نشط');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped event_organizers [13]: ' + ERROR_MESSAGE();
 END CATCH
END
SET IDENTITY_INSERT dbo.[event_organizers] OFF;

-- ---- events (1 rows)
PRINT N'events';
IF NOT EXISTS (SELECT 1 FROM dbo.[events] WHERE [event_id] = N'EV-261222124852-4688')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[events] ([event_id], [title], [event_type], [description], [city], [venue_name], [google_maps_url], [start_date], [end_date], [opening_time], [closing_time], [closed_day], [proposed_discount], [discount_percentage], [sells_tickets], [status], [rejection_reason], [admin_notes], [show_on_home], [checkin_code], [created_at], [reviewed_at], [organizer_id]) VALUES (N'EV-261222124852-4688', N'معرض بنغازي للكتاب', N'معرض', N'ذاكرة المدينة بين رفوف الكتب.. جلسة حوارية تستحضر التاريخ الثقافي لبنغازي', N'بنغازي', N'دار الكتب الوطنية', NULL, '20261222', '20270131', N'10:00', N'22:00', N'الجمعة', 0, 0, 0, N'منشور', NULL, NULL, 1, N'I41NPW0NXSH0', '2026-12-22T12:48:53.230', '2026-12-24T15:46:14.220', 13);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped events [EV-261222124852-4688]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- event_photos (3 rows)
PRINT N'event_photos';
IF NOT EXISTS (SELECT 1 FROM dbo.[event_photos] WHERE [event_id] = N'EV-261222124852-4688' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[event_photos] ([event_id], [photo_order], [photo_url]) VALUES (N'EV-261222124852-4688', 1, N'/uploads/events/event-EV-261222124852-4688-1-1797936532815.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped event_photos [EV-261222124852-4688/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[event_photos] WHERE [event_id] = N'EV-261222124852-4688' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[event_photos] ([event_id], [photo_order], [photo_url]) VALUES (N'EV-261222124852-4688', 2, N'/uploads/events/event-EV-261222124852-4688-2-1797936533016.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped event_photos [EV-261222124852-4688/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[event_photos] WHERE [event_id] = N'EV-261222124852-4688' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[event_photos] ([event_id], [photo_order], [photo_url]) VALUES (N'EV-261222124852-4688', 3, N'/uploads/events/event-EV-261222124852-4688-3-1797936533211.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped event_photos [EV-261222124852-4688/3]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- favorite_restaurants (1 rows)
PRINT N'favorite_restaurants';
IF NOT EXISTS (SELECT 1 FROM dbo.[favorite_restaurants] WHERE [tourist_id] = 'A855Q76' AND [facility_id] = 'caf-4')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[favorite_restaurants] ([tourist_id], [facility_id], [created_at]) VALUES ('A855Q76', 'caf-4', '2026-12-22T12:28:37.697');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped favorite_restaurants [A855Q76/caf-4]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- notifications (6 rows)
PRINT N'notifications';
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1797935953330-1018')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1797935953330-1018', N'chat', N'رسالة دعم جديدة من كمال علي', N'السلام عليكم ورحمة الله وبركاته', N'admin', N'/dashboard/admin?tab=inquiries_chat&chat=driver-456278', 1, '2026-12-22T12:39:13.330', N'support-in-ee6a216c9d028689-24', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1797935953330-1018]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1797935973546-8023')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1797935973546-8023', N'system', N'تنظيف البيانات اليومي', N'حُذف: 4 رمز دخول منتهٍ.', N'admin', N'/dashboard/admin', 1, '2026-12-22T12:39:33.547', N'data-retention-20261222123933', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1797935973546-8023]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1797936266681-1391')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1797936266681-1391', N'system', N'معلن جديد', N'سجّلت الجهة (معرض بنغازي للكتاب) حساب معلن، ويمكنها الآن إرسال إعلانات ترويجية للمراجعة.', N'admin', N'/dashboard/admin?tab=events', 1, '2026-12-22T12:44:26.680', N'advertiser-reg-13', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1797936266681-1391]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1797936533256-3790')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1797936533256-3790', N'system', N'إعلان جديد من شريك إعلاني', N'معرض بنغازي للكتاب: معرض بنغازي للكتاب (معرض) في بنغازي.', N'admin', N'/dashboard/admin?tab=events&event=EV-261222124852-4688', 1, '2026-12-22T12:48:53.257', N'event-request-EV-261222124852-4688', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1797936533256-3790]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1798119164996-6879')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1798119164996-6879', N'system', N'تنظيف البيانات اليومي', N'حُذف: 1 رمز دخول منتهٍ.', N'admin', N'/dashboard/admin', 1, '2026-12-24T15:32:44.997', N'data-retention-20261224153244', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1798119164996-6879]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1798119974339-5005')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1798119974339-5005', N'system', N'نُشر إعلانك للسياح', N'«معرض بنغازي للكتاب» يظهر الآن في المنصة والتطبيق.', N'advertiser', N'/dashboard/advertiser?tab=offers&ad=EV-261222124852-4688', 0, '2026-12-24T15:46:14.340', N'advertiser-approve-EV-261222124852-4688-20261224154614', NULL, NULL, NULL, NULL, 13);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1798119974339-5005]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- support_conversations (1 rows)
PRINT N'support_conversations';
IF NOT EXISTS (SELECT 1 FROM dbo.[support_conversations] WHERE [session_id] = N'driver-456278')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_conversations] ([session_id], [owner_role], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [created_at], [organizer_id]) VALUES (N'driver-456278', N'driver', NULL, NULL, '456278', NULL, '2026-12-22T12:39:13.307', NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_conversations [driver-456278]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- support_messages (1 rows)
PRINT N'support_messages';
SET IDENTITY_INSERT dbo.[support_messages] ON;
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 24)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (24, N'driver-456278', 0, NULL, N'السلام عليكم ورحمة الله وبركاته', 1, '2026-12-22T12:39:13.313');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [24]: ' + ERROR_MESSAGE();
 END CATCH
END
SET IDENTITY_INSERT dbo.[support_messages] OFF;

-- ---- tourist_experiences (1 rows)
PRINT N'tourist_experiences';
IF NOT EXISTS (SELECT 1 FROM dbo.[tourist_experiences] WHERE [experience_id] = N'EXP-261222122636-4567')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[tourist_experiences] ([experience_id], [tourist_id], [comment_text], [status], [created_at], [daily_trip_id], [weekly_trip_id], [hotel_id], [facility_id], [mall_id], [event_id]) VALUES (N'EXP-261222122636-4567', 'A855Q76', N'مهرجان جميل انصح به', N'منشور', '2026-12-22T12:26:37.147', NULL, NULL, NULL, NULL, NULL, N'EV-261216105216-5330');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped tourist_experiences [EXP-261222122636-4567]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- trip_highlights (1 rows)
PRINT N'trip_highlights';
SET IDENTITY_INSERT dbo.[trip_highlights] ON;
IF NOT EXISTS (SELECT 1 FROM dbo.[trip_highlights] WHERE [highlight_id] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[trip_highlights] ([highlight_id], [daily_trip_id], [weekly_trip_id], [category], [title], [description], [location_name], [photo_url], [highlight_order], [created_at]) VALUES (1, 'DT-261103103217-1717', NULL, N'هدية', N'إكسسوارات وملابس تراثية', N'تراثية ولم تعد موجودة كثيرا', N'سوق المدينة القديمة', N'/uploads/highlights/highlight-DT-261103103217-1717-261225162932-1798208972489.webp', 1, '2026-12-25T16:29:32.5200000');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped trip_highlights [1]: ' + ERROR_MESSAGE();
 END CATCH
END
SET IDENTITY_INSERT dbo.[trip_highlights] OFF;

-- ---- tourist_experience_photos (1 rows)
PRINT N'tourist_experience_photos';
IF NOT EXISTS (SELECT 1 FROM dbo.[tourist_experience_photos] WHERE [experience_id] = N'EXP-261222122636-4567' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[tourist_experience_photos] ([experience_id], [photo_order], [photo_url]) VALUES (N'EXP-261222122636-4567', 1, N'/uploads/experiences/exp-EXP-261222122636-4567-1-1797935197076.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped tourist_experience_photos [EXP-261222122636-4567/1]: ' + ERROR_MESSAGE();
 END CATCH
END

PRINT N'Done. Added: ' + CAST(@added AS NVARCHAR(10)) + N', skipped (clash): ' + CAST(@skipped AS NVARCHAR(10)) + N', already there: the rest of 17.';
SET NOEXEC OFF;
