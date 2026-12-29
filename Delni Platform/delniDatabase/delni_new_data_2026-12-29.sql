-- =====================================================================
-- Delni: only the NEW data added to Mohamed's DelniDB since the earlier files (delni_data_for_khansa_2026-12-21.sql, delni_malls_restaurants_2026-12-22.sql, delni_new_data_2026-12-23.sql, delni_new_data_2026-12-23b.sql, delni_new_data_2026-12-24.sql, delni_new_data_2026-12-26.sql, delni_new_data_2026-12-27.sql), 2026-12-29 19:54
-- For Khansa: git pull, run the upgrade_*.sql files up to upgrade_2027-01-07.sql (or php artisan migrate), then run this file in SSMS on DelniDB.
-- Safe to run more than once: a row is inserted only if its primary key is not there yet. Existing rows are never changed or deleted.
-- A row that clashes (e.g. same email) is skipped and printed in the Messages tab with the reason.
-- Tables: tour_guides 2, daily_trips 1, guide_languages 5, guide_places 18, guide_working_days 14, notifications 11, places_trip_daily 1, trip_highlights 1, daily_trip_cities 3, daily_trip_days 1, daily_trip_photos 5, daily_trip_stations 7.
-- Public copy: passwords, e-mails, phones, birth dates and licence documents of the accounts are not in it.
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
IF COL_LENGTH('restaurant_branches', 'address') IS NOT NULL OR COL_LENGTH('restaurant_branches', 'working_hours') IS NOT NULL OR COL_LENGTH('beaches', 'contract_end_date') IS NULL OR COL_LENGTH('restaurants_cafes', 'working_hours') IS NOT NULL OR COL_LENGTH('malls', 'closed_day') IS NOT NULL OR COL_LENGTH('users', 'remember_token') IS NOT NULL OR COL_LENGTH('handicrafts', 'craft_type') IS NULL OR COL_LENGTH('hotels', 'email') IS NULL OR COL_LENGTH('tour_guides', 'pending_licence_at') IS NULL OR COL_LENGTH('bookings_daily', 'senior_ack_at') IS NULL
BEGIN
  RAISERROR(N'Run the upgrade files up to upgrade_2027-01-07.sql (or php artisan migrate) first.', 16, 1);
  SET NOEXEC ON;
END
DECLARE @added INT = 0, @skipped INT = 0;

-- ---- tour_guides (2 rows)
PRINT N'tour_guides';
IF NOT EXISTS (SELECT 1 FROM dbo.[tour_guides] WHERE [license_number] = 'G-2333')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[tour_guides] ([license_number], [full_name], [phone_number], [years_of_experience], [bio], [verification_status], [password], [email], [gender], [price_per_day], [avatar], [digital_certificate_file], [license_expiry_date], [availability_status], [created_at], [rejected_at], [birth_date], [age_warned_at], [age_suspended_at], [licence_suspended_at], [pending_license_expiry_date], [pending_certificate_file], [pending_licence_at]) VALUES ('G-2333', N'مفتاح البراني', '0900293739', 7, N'مرشد سياحي ليبي متخصص في مسارات الجهة الشرقية، يجمع بين السرد التاريخي الموثّق وإدارة الرحلات الميدانية للوفود المحلية والأجنبية.', N'موثق', '$2y$10$MAeRJQjQE.7qDV4RONQMfuuuJxDT8uJOc1chvhpOTkf1HfqLN31fW', 'hidden-91293739@example.invalid', N'male', 200.00, N'/uploads/guides/guide-G-2333-1798563658626.jpg', NULL, '20281231', N'متاح', '2026-12-29T19:00:58.663', NULL, NULL, '2026-12-29T19:02:46.107', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped tour_guides [G-2333]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[tour_guides] WHERE [license_number] = 'G-6767')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[tour_guides] ([license_number], [full_name], [phone_number], [years_of_experience], [bio], [verification_status], [password], [email], [gender], [price_per_day], [avatar], [digital_certificate_file], [license_expiry_date], [availability_status], [created_at], [rejected_at], [birth_date], [age_warned_at], [age_suspended_at], [licence_suspended_at], [pending_license_expiry_date], [pending_certificate_file], [pending_licence_at]) VALUES ('G-6767', N'علي الفرجاني', '0900697939', 4, N'خبير بعدة مدن ليبيه من ناحية طبيعتها وأماكن السياحة بها كدلك لدي خبره مع السياح الاجانب', N'موثق', '$2y$10$nDICISED3kWEqmwsJzKINuUeA0fWY/bf1ImECqwvkCi5pd6lVBsW6', 'hidden-52697939@example.invalid', N'male', 150.00, N'/uploads/guides/guide-G-6767-1798561036475.jpg', NULL, '20291231', N'متاح', '2026-12-29T18:17:16.543', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped tour_guides [G-6767]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- daily_trips (1 rows)
PRINT N'daily_trips';
IF NOT EXISTS (SELECT 1 FROM dbo.[daily_trips] WHERE [daily_trip_id] = 'DT-261229210803-9102')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[daily_trips] ([daily_trip_id], [trip_title], [price_per_seat], [is_active], [max_capacity], [guide_license_number], [departure_city], [vehicle_plate], [restaurant_id], [guide_approval_status], [guide_requested_at], [guide_reply_expired], [created_at]) VALUES ('DT-261229210803-9102', N'مدينة شحات – الجبل الأخضر', 200.00, 1, 50, 'G-2333', N'بنغازي', '5328', 'res-17', N'وافق المرشد', '2026-12-29T21:08:03.0000000', 0, '2026-12-29T21:08:03.416');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped daily_trips [DT-261229210803-9102]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- guide_languages (5 rows)
PRINT N'guide_languages';
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_languages] WHERE [license_number] = 'G-2333' AND [language_code] = 'en')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_languages] ([license_number], [language_code]) VALUES ('G-2333', 'en');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_languages [G-2333/en]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_languages] WHERE [license_number] = 'G-2333' AND [language_code] = 'fr')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_languages] ([license_number], [language_code]) VALUES ('G-2333', 'fr');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_languages [G-2333/fr]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_languages] WHERE [license_number] = 'G-2333' AND [language_code] = 'it')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_languages] ([license_number], [language_code]) VALUES ('G-2333', 'it');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_languages [G-2333/it]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_languages] WHERE [license_number] = 'G-6767' AND [language_code] = 'en')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_languages] ([license_number], [language_code]) VALUES ('G-6767', 'en');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_languages [G-6767/en]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_languages] WHERE [license_number] = 'G-6767' AND [language_code] = 'fr')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_languages] ([license_number], [language_code]) VALUES ('G-6767', 'fr');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_languages [G-6767/fr]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- guide_places (18 rows)
PRINT N'guide_places';
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_places] WHERE [license_number] = 'G-2333' AND [place_id] = 'BN-7152')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_places] ([license_number], [place_id]) VALUES ('G-2333', 'BN-7152');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_places [G-2333/BN-7152]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_places] WHERE [license_number] = 'G-2333' AND [place_id] = 'DR-8372')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_places] ([license_number], [place_id]) VALUES ('G-2333', 'DR-8372');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_places [G-2333/DR-8372]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_places] WHERE [license_number] = 'G-2333' AND [place_id] = 'SH-534')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_places] ([license_number], [place_id]) VALUES ('G-2333', 'SH-534');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_places [G-2333/SH-534]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_places] WHERE [license_number] = 'G-2333' AND [place_id] = 'ST-765')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_places] ([license_number], [place_id]) VALUES ('G-2333', 'ST-765');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_places [G-2333/ST-765]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_places] WHERE [license_number] = 'G-2333' AND [place_id] = 'TU-62545')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_places] ([license_number], [place_id]) VALUES ('G-2333', 'TU-62545');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_places [G-2333/TU-62545]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_places] WHERE [license_number] = 'G-6767' AND [place_id] = 'BNW-733')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_places] ([license_number], [place_id]) VALUES ('G-6767', 'BNW-733');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_places [G-6767/BNW-733]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_places] WHERE [license_number] = 'G-6767' AND [place_id] = 'GA-92733')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_places] ([license_number], [place_id]) VALUES ('G-6767', 'GA-92733');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_places [G-6767/GA-92733]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_places] WHERE [license_number] = 'G-6767' AND [place_id] = 'GH-8632')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_places] ([license_number], [place_id]) VALUES ('G-6767', 'GH-8632');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_places [G-6767/GH-8632]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_places] WHERE [license_number] = 'G-6767' AND [place_id] = 'GH-8767')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_places] ([license_number], [place_id]) VALUES ('G-6767', 'GH-8767');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_places [G-6767/GH-8767]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_places] WHERE [license_number] = 'G-6767' AND [place_id] = 'kh0-123')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_places] ([license_number], [place_id]) VALUES ('G-6767', 'kh0-123');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_places [G-6767/kh0-123]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_places] WHERE [license_number] = 'G-6767' AND [place_id] = 'MR-7533')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_places] ([license_number], [place_id]) VALUES ('G-6767', 'MR-7533');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_places [G-6767/MR-7533]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_places] WHERE [license_number] = 'G-6767' AND [place_id] = 'MU-463')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_places] ([license_number], [place_id]) VALUES ('G-6767', 'MU-463');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_places [G-6767/MU-463]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_places] WHERE [license_number] = 'G-6767' AND [place_id] = 'NA-73547')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_places] ([license_number], [place_id]) VALUES ('G-6767', 'NA-73547');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_places [G-6767/NA-73547]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_places] WHERE [license_number] = 'G-6767' AND [place_id] = 'OA-624')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_places] ([license_number], [place_id]) VALUES ('G-6767', 'OA-624');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_places [G-6767/OA-624]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_places] WHERE [license_number] = 'G-6767' AND [place_id] = 'SEB-098')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_places] ([license_number], [place_id]) VALUES ('G-6767', 'SEB-098');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_places [G-6767/SEB-098]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_places] WHERE [license_number] = 'G-6767' AND [place_id] = 'TRI-543')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_places] ([license_number], [place_id]) VALUES ('G-6767', 'TRI-543');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_places [G-6767/TRI-543]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_places] WHERE [license_number] = 'G-6767' AND [place_id] = 'YA-73657')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_places] ([license_number], [place_id]) VALUES ('G-6767', 'YA-73657');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_places [G-6767/YA-73657]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_places] WHERE [license_number] = 'G-6767' AND [place_id] = 'ZW-8227')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_places] ([license_number], [place_id]) VALUES ('G-6767', 'ZW-8227');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_places [G-6767/ZW-8227]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- guide_working_days (14 rows)
PRINT N'guide_working_days';
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_working_days] WHERE [license_number] = 'G-2333' AND [day_of_week] = N'الأحد')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_working_days] ([license_number], [day_of_week]) VALUES ('G-2333', N'الأحد');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_working_days [G-2333/الأحد]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_working_days] WHERE [license_number] = 'G-2333' AND [day_of_week] = N'الأربعاء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_working_days] ([license_number], [day_of_week]) VALUES ('G-2333', N'الأربعاء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_working_days [G-2333/الأربعاء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_working_days] WHERE [license_number] = 'G-2333' AND [day_of_week] = N'الاثنين')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_working_days] ([license_number], [day_of_week]) VALUES ('G-2333', N'الاثنين');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_working_days [G-2333/الاثنين]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_working_days] WHERE [license_number] = 'G-2333' AND [day_of_week] = N'الثلاثاء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_working_days] ([license_number], [day_of_week]) VALUES ('G-2333', N'الثلاثاء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_working_days [G-2333/الثلاثاء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_working_days] WHERE [license_number] = 'G-2333' AND [day_of_week] = N'الجمعة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_working_days] ([license_number], [day_of_week]) VALUES ('G-2333', N'الجمعة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_working_days [G-2333/الجمعة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_working_days] WHERE [license_number] = 'G-2333' AND [day_of_week] = N'الخميس')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_working_days] ([license_number], [day_of_week]) VALUES ('G-2333', N'الخميس');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_working_days [G-2333/الخميس]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_working_days] WHERE [license_number] = 'G-2333' AND [day_of_week] = N'السبت')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_working_days] ([license_number], [day_of_week]) VALUES ('G-2333', N'السبت');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_working_days [G-2333/السبت]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_working_days] WHERE [license_number] = 'G-6767' AND [day_of_week] = N'الأحد')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_working_days] ([license_number], [day_of_week]) VALUES ('G-6767', N'الأحد');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_working_days [G-6767/الأحد]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_working_days] WHERE [license_number] = 'G-6767' AND [day_of_week] = N'الأربعاء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_working_days] ([license_number], [day_of_week]) VALUES ('G-6767', N'الأربعاء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_working_days [G-6767/الأربعاء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_working_days] WHERE [license_number] = 'G-6767' AND [day_of_week] = N'الاثنين')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_working_days] ([license_number], [day_of_week]) VALUES ('G-6767', N'الاثنين');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_working_days [G-6767/الاثنين]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_working_days] WHERE [license_number] = 'G-6767' AND [day_of_week] = N'الثلاثاء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_working_days] ([license_number], [day_of_week]) VALUES ('G-6767', N'الثلاثاء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_working_days [G-6767/الثلاثاء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_working_days] WHERE [license_number] = 'G-6767' AND [day_of_week] = N'الجمعة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_working_days] ([license_number], [day_of_week]) VALUES ('G-6767', N'الجمعة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_working_days [G-6767/الجمعة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_working_days] WHERE [license_number] = 'G-6767' AND [day_of_week] = N'الخميس')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_working_days] ([license_number], [day_of_week]) VALUES ('G-6767', N'الخميس');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_working_days [G-6767/الخميس]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[guide_working_days] WHERE [license_number] = 'G-6767' AND [day_of_week] = N'السبت')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[guide_working_days] ([license_number], [day_of_week]) VALUES ('G-6767', N'السبت');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped guide_working_days [G-6767/السبت]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- notifications (11 rows)
PRINT N'notifications';
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1798561036751-8729')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1798561036751-8729', N'system', N'طلب انضمام مرشد جديد', N'علي الفرجاني ينتظر مراجعة رخصته ووثائقه.', N'admin', N'/dashboard/admin?tab=guides&focus=G-6767&review=1', 1, '2026-12-29T18:17:16.750', N'guide_reg_G-6767', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1798561036751-8729]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1798561088942-2305')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1798561088942-2305', N'system', N'تم اعتماد حسابك', N'أهلاً علي الفرجاني، اعتمدت الإدارة رخصتك وأصبح حسابك فعّالاً.', N'guide', N'/dashboard/guide?tab=overview', 1, '2026-12-29T18:18:08.943', N'guide_approved_G-6767_20261229181808', NULL, 'G-6767', NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1798561088942-2305]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1798563658723-1500')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1798563658723-1500', N'system', N'طلب انضمام مرشد جديد', N'مفتاح البراني ينتظر مراجعة رخصته ووثائقه.', N'admin', N'/dashboard/admin?tab=guides&focus=G-2333&review=1', 1, '2026-12-29T19:00:58.723', N'guide_reg_G-2333', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1798563658723-1500]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1798563729171-7688')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1798563729171-7688', N'system', N'تم اعتماد حسابك', N'أهلاً مفتاح البراني، اعتمدت الإدارة رخصتك وأصبح حسابك فعّالاً.', N'guide', N'/dashboard/guide?tab=overview', 0, '2026-12-29T19:02:09.170', N'guide_approved_G-2333_20261229190209', NULL, 'G-2333', NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1798563729171-7688]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1798563766115-5322')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1798563766115-5322', N'system', N'تنبيه: اقتراب تقييد حسابك', N'سيُقيَّد حسابك كمرشد بعد 1 يوماً (في 2026-12-30) لبلوغك 56 سنة، وهو أكبر من العمر المسموح للمرشدين (25–55 سنة). يرجى إنهاء رحلاتك القادمة قبل هذا التاريخ أو التواصل مع الإدارة.', N'guide', N'/dashboard/guide', 1, '2026-12-29T19:02:46.117', N'guide-age-warning-G-2333', NULL, 'G-2333', NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1798563766115-5322]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1798563766138-1398')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1798563766138-1398', N'system', N'مرشد يقترب من العمر المسموح', N'سيُقيَّد حساب المرشد مفتاح البراني (G-2333) تلقائياً في 2026-12-30 لبلوغه 56 سنة.', N'admin', N'/dashboard/admin?tab=guides&focus=G-2333', 1, '2026-12-29T19:02:46.137', N'guide-age-warning-admin-G-2333', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1798563766138-1398]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1798571283482-4136')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1798571283482-4136', N'trip', N'رحلة يومية بانتظار موافقتك', N'مدينة شحات – الجبل الأخضر. لن تُنشر للسياح قبل موافقتك.', N'guide', N'/dashboard/guide?tab=assigned_trips', 0, '2026-12-29T21:08:03.483', N'guide-daily-request-DT-261229210803-9102-G-2333-20261229210803', NULL, 'G-2333', NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1798571283482-4136]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1798571906851-6091')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1798571906851-6091', N'trip', N'وافق المرشد على رحلة', N'مفتاح البراني وافق على مدينة شحات – الجبل الأخضر، وأصبحت متاحة للحجز.', N'admin', N'/dashboard/admin?tab=trips', 1, '2026-12-29T21:18:26.850', N'admin-daily-guide-ok-DT-261229210803-9102-G-2333-202612292108030000000', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1798571906851-6091]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1798571906872-1457')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1798571906872-1457', N'assignment', N'رحلة جديدة لمركبتك', N'مدينة شحات – الجبل الأخضر · المركبة 5328.', N'driver', N'/dashboard/driver?tab=live_trip', 0, '2026-12-29T21:18:26.873', N'driver-assign-DT-261229210803-9102-625278', NULL, NULL, '625278', NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1798571906872-1457]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1798571906882-4780')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1798571906882-4780', N'assignment', N'رحلة جديدة لأسطولكم', N'مدينة شحات – الجبل الأخضر · المركبة 5328.', N'company', N'/dashboard/transport?tab=trips', 0, '2026-12-29T21:18:26.883', N'company-assign-DT-261229210803-9102-5433225', NULL, NULL, NULL, '5433225', NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1798571906882-4780]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1798573416061-7512')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1798573416061-7512', N'contract', N'أُوقف مؤقتاً: Al-Nouran Hotel – فندق النوران (العقد ينتهي بعد 9 أيام)', N'فندق · ينتهي العقد في 2027-01-07، فأُوقف قبل انتهائه بأسبوعين ولم يعد يظهر للسياح. جدّد العقد ليعود للظهور.', N'admin', N'/dashboard/admin?tab=hotels&focus=8736782', 0, '2026-12-29T21:43:36.060', N'contract-restricted-h-8736782-2027-01-07', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1798573416061-7512]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- places_trip_daily (1 rows)
PRINT N'places_trip_daily';
IF NOT EXISTS (SELECT 1 FROM dbo.[places_trip_daily] WHERE [place_id] = 'SH-534' AND [daily_trip_id] = 'DT-261229210803-9102')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[places_trip_daily] ([place_id], [daily_trip_id]) VALUES ('SH-534', 'DT-261229210803-9102');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped places_trip_daily [SH-534/DT-261229210803-9102]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- trip_highlights (1 rows)
PRINT N'trip_highlights';
SET IDENTITY_INSERT dbo.[trip_highlights] ON;
IF NOT EXISTS (SELECT 1 FROM dbo.[trip_highlights] WHERE [highlight_id] = 0)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[trip_highlights] ([highlight_id], [daily_trip_id], [weekly_trip_id], [category], [title], [description], [location_name], [photo_url], [highlight_order], [created_at]) VALUES (0, 'DT-261229210803-9102', NULL, N'تجربة', N'تجربة فريدة والاسمتاع بالمناظر', N'استمتع بتجربة ركوب الخيل وسط طبيعة شحات الخلابة، وعِش لحظات ممتعة بين جمال الطبيعة وروعة المغامرة.', N'ركوب الخيل', N'/uploads/highlights/highlight-DT-261229210803-9102-261229210803-1798571283863.jpg', 1, '2026-12-29T21:08:03.8660000');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped trip_highlights [0]: ' + ERROR_MESSAGE();
 END CATCH
END
SET IDENTITY_INSERT dbo.[trip_highlights] OFF;

-- ---- daily_trip_cities (3 rows)
PRINT N'daily_trip_cities';
IF NOT EXISTS (SELECT 1 FROM dbo.[daily_trip_cities] WHERE [daily_trip_id] = 'DT-261229210803-9102' AND [city_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[daily_trip_cities] ([daily_trip_id], [city_order], [city_name]) VALUES ('DT-261229210803-9102', 1, N'بنغازي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped daily_trip_cities [DT-261229210803-9102/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[daily_trip_cities] WHERE [daily_trip_id] = 'DT-261229210803-9102' AND [city_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[daily_trip_cities] ([daily_trip_id], [city_order], [city_name]) VALUES ('DT-261229210803-9102', 2, N'البيضاء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped daily_trip_cities [DT-261229210803-9102/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[daily_trip_cities] WHERE [daily_trip_id] = 'DT-261229210803-9102' AND [city_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[daily_trip_cities] ([daily_trip_id], [city_order], [city_name]) VALUES ('DT-261229210803-9102', 3, N'شحات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped daily_trip_cities [DT-261229210803-9102/3]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- daily_trip_days (1 rows)
PRINT N'daily_trip_days';
IF NOT EXISTS (SELECT 1 FROM dbo.[daily_trip_days] WHERE [daily_trip_id] = 'DT-261229210803-9102' AND [day_of_week] = N'الأحد')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[daily_trip_days] ([daily_trip_id], [day_of_week]) VALUES ('DT-261229210803-9102', N'الأحد');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped daily_trip_days [DT-261229210803-9102/الأحد]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- daily_trip_photos (5 rows)
PRINT N'daily_trip_photos';
IF NOT EXISTS (SELECT 1 FROM dbo.[daily_trip_photos] WHERE [daily_trip_id] = 'DT-261229210803-9102' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[daily_trip_photos] ([daily_trip_id], [photo_order], [photo_url]) VALUES ('DT-261229210803-9102', 1, N'/uploads/trips/DT-261229210803-9102-img-1-1798571283164.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped daily_trip_photos [DT-261229210803-9102/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[daily_trip_photos] WHERE [daily_trip_id] = 'DT-261229210803-9102' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[daily_trip_photos] ([daily_trip_id], [photo_order], [photo_url]) VALUES ('DT-261229210803-9102', 2, N'/uploads/trips/DT-261229210803-9102-img-2-1798571283189.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped daily_trip_photos [DT-261229210803-9102/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[daily_trip_photos] WHERE [daily_trip_id] = 'DT-261229210803-9102' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[daily_trip_photos] ([daily_trip_id], [photo_order], [photo_url]) VALUES ('DT-261229210803-9102', 3, N'/uploads/trips/DT-261229210803-9102-img-3-1798571283287.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped daily_trip_photos [DT-261229210803-9102/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[daily_trip_photos] WHERE [daily_trip_id] = 'DT-261229210803-9102' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[daily_trip_photos] ([daily_trip_id], [photo_order], [photo_url]) VALUES ('DT-261229210803-9102', 4, N'/uploads/trips/DT-261229210803-9102-img-4-1798571283392.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped daily_trip_photos [DT-261229210803-9102/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[daily_trip_photos] WHERE [daily_trip_id] = 'DT-261229210803-9102' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[daily_trip_photos] ([daily_trip_id], [photo_order], [photo_url]) VALUES ('DT-261229210803-9102', 5, N'/uploads/trips/DT-261229210803-9102-img-5-1798571283422.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped daily_trip_photos [DT-261229210803-9102/5]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- daily_trip_stations (7 rows)
PRINT N'daily_trip_stations';
IF NOT EXISTS (SELECT 1 FROM dbo.[daily_trip_stations] WHERE [station_id] = 'DT-261229210803-9102-ST-1')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[daily_trip_stations] ([station_id], [daily_trip_id], [station_order], [station_title], [station_time], [station_desc]) VALUES ('DT-261229210803-9102-ST-1', 'DT-261229210803-9102', 1, N'زيارة آثار قورينا', N'09:00 ص', N'الانطلاق من موقنا والتوجه الى مدينة شحات كتشاف الحضارة الإغريقية والرومانية من خلال زيارة المعابد والأعمدة الأثرية والساحات التاريخية، والتعرف على تاريخ مدينة شحات العريق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped daily_trip_stations [DT-261229210803-9102-ST-1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[daily_trip_stations] WHERE [station_id] = 'DT-261229210803-9102-ST-2')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[daily_trip_stations] ([station_id], [daily_trip_id], [station_order], [station_title], [station_time], [station_desc]) VALUES ('DT-261229210803-9102-ST-2', 'DT-261229210803-9102', 2, N'جولة بين آثار مدينة قورينا القديمة.', N'11:00 ص', N'اكتشاف الحضارة الإغريقية والرومانية من خلال زيارة المعابد والأعمدة الأثرية والساحات التاريخية، والتعرف على تاريخ مدينة شحات العريق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped daily_trip_stations [DT-261229210803-9102-ST-2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[daily_trip_stations] WHERE [station_id] = 'DT-261229210803-9102-ST-3')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[daily_trip_stations] ([station_id], [daily_trip_id], [station_order], [station_title], [station_time], [station_desc]) VALUES ('DT-261229210803-9102-ST-3', 'DT-261229210803-9102', 3, N'تجربة المذاق الليبي الأصيل.', N'1:00 م', N'استمتاع بوجبة غداء ليبية شعبية في أجواء مريحة، وتجربة الأطباق المحلية التي تشتهر بها المنطقة.');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped daily_trip_stations [DT-261229210803-9102-ST-3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[daily_trip_stations] WHERE [station_id] = 'DT-261229210803-9102-ST-4')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[daily_trip_stations] ([station_id], [daily_trip_id], [station_order], [station_title], [station_time], [station_desc]) VALUES ('DT-261229210803-9102-ST-4', 'DT-261229210803-9102', 4, N'استراحة بين أحضان الطبيعة.', N'2:30 م', N'الاستمتاع بأجواء الجبل الأخضر والطبيعة الخضراء، والتقاط الصور التذكارية وقضاء وقت ممتع وسط الهدوء والمناظر الطبيعية، ثم الاستعداد للعودة.');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped daily_trip_stations [DT-261229210803-9102-ST-4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[daily_trip_stations] WHERE [station_id] = 'DT-261229210803-9102-ST-5')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[daily_trip_stations] ([station_id], [daily_trip_id], [station_order], [station_title], [station_time], [station_desc]) VALUES ('DT-261229210803-9102-ST-5', 'DT-261229210803-9102', 5, N'التنزه بجانب الشواطئ', N'4:00 م', N'الاستمتاع بالشواطى الخلابة واحتساء بعض المشروبات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped daily_trip_stations [DT-261229210803-9102-ST-5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[daily_trip_stations] WHERE [station_id] = 'DT-261229210803-9102-ST-6')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[daily_trip_stations] ([station_id], [daily_trip_id], [station_order], [station_title], [station_time], [station_desc]) VALUES ('DT-261229210803-9102-ST-6', 'DT-261229210803-9102', 6, N'العودة الى بنغازي', N'07:00 م', N'العودة الى مدينة الانطلاق بعد قضاء يوم ممتع في شحات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped daily_trip_stations [DT-261229210803-9102-ST-6]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[daily_trip_stations] WHERE [station_id] = 'DT-261229210803-9102-ST-7')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[daily_trip_stations] ([station_id], [daily_trip_id], [station_order], [station_title], [station_time], [station_desc]) VALUES ('DT-261229210803-9102-ST-7', 'DT-261229210803-9102', 7, N'الوصول الى مقر الانطلاق', N'09:00 ص', N'الوصول الى مقر الشركة ببنغازي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped daily_trip_stations [DT-261229210803-9102-ST-7]: ' + ERROR_MESSAGE();
 END CATCH
END

PRINT N'Done. Added: ' + CAST(@added AS NVARCHAR(10)) + N', skipped (clash): ' + CAST(@skipped AS NVARCHAR(10)) + N', already there: the rest of 69.';
SET NOEXEC OFF;
