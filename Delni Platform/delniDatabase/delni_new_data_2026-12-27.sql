-- =====================================================================
-- Delni: only the NEW data added to Mohamed's DelniDB since the earlier files (delni_data_for_khansa_2026-12-21.sql, delni_malls_restaurants_2026-12-22.sql, delni_new_data_2026-12-23.sql, delni_new_data_2026-12-23b.sql, delni_new_data_2026-12-24.sql, delni_new_data_2026-12-26.sql), 2026-12-26 23:03
-- For Khansa: git pull, run the upgrade_*.sql files up to upgrade_2027-01-04.sql (or php artisan migrate), then run this file in SSMS on DelniDB.
-- Safe to run more than once: a row is inserted only if its primary key is not there yet. Existing rows are never changed or deleted.
-- A row that clashes (e.g. same email) is skipped and printed in the Messages tab with the reason.
-- Tables: handicrafts 6, tourists 1, favorite_daily_trips 1, handicraft_photos 26, notifications 1, restaurant_branches 5.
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
IF COL_LENGTH('restaurant_branches', 'address') IS NOT NULL OR COL_LENGTH('restaurant_branches', 'working_hours') IS NOT NULL OR COL_LENGTH('beaches', 'contract_end_date') IS NULL OR COL_LENGTH('restaurants_cafes', 'working_hours') IS NOT NULL OR COL_LENGTH('malls', 'closed_day') IS NOT NULL OR COL_LENGTH('users', 'remember_token') IS NOT NULL OR COL_LENGTH('handicrafts', 'craft_type') IS NULL
BEGIN
  RAISERROR(N'Run the upgrade files up to upgrade_2027-01-04.sql (or php artisan migrate) first.', 16, 1);
  SET NOEXEC ON;
END
DECLARE @added INT = 0, @skipped INT = 0;

-- ---- handicrafts (6 rows)
PRINT N'handicrafts';
IF NOT EXISTS (SELECT 1 FROM dbo.[handicrafts] WHERE [craft_id] = N'CRF-261226235428-339')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicrafts] ([craft_id], [craft_name], [description], [google_maps_url], [status], [created_at], [craft_type], [city], [has_courses]) VALUES (N'CRF-261226235428-339', N'صناعة السعف', N'الصناعات السعفية من #اجمل الصناعات التراثية الليبية الجميلة. #تزدان جمالا بإدخال الحداثة والتنسيق المعاصر والمميز #بلمسات تراثية. #لتبقى وتتوارثها الأجيال وهي في غاية الروعة والجمال..', N'https://maps.app.goo.gl/Q7nvHRNCRG1RHjCL9', N'نشط', '2026-12-26T23:54:28.557', N'السعف والخوص', N'غدامس', 0);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicrafts [CRF-261226235428-339]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicrafts] WHERE [craft_id] = N'ex-1')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicrafts] ([craft_id], [craft_name], [description], [google_maps_url], [status], [created_at], [craft_type], [city], [has_courses]) VALUES (N'ex-1', N'نحاسيات', N'من كنوز تراثنا الليبي، نعرض لكم قطعاً نادرة تحكي تاريخاً وهويةً لا تُنسى. تجدها في سوق القزدارة.', N'https://maps.app.goo.gl/dv8bRZiaKhhx2hd29', N'نشط', '2026-12-26T04:27:42.300', N'النحاس والنقش', N'طرابلس', 0);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicrafts [ex-1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicrafts] WHERE [craft_id] = N'ex-2')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicrafts] ([craft_id], [craft_name], [description], [google_maps_url], [status], [created_at], [craft_type], [city], [has_courses]) VALUES (N'ex-2', N'صناعة الفخار', N'عدّ صناعة الفخار والخزف في غريان من أعرق الحرف المرتبطة بهوية الجبل، نظرا توفر الطين المحلي وتوارث المهارات من جيل إلى جيل. ومع انتقالها من الورش التقليدية إلى المصانع المحلية، بقيت القطع المزخرفة — بنقوشها وألوانها المتنوعة — علامة بصرية مألوفة على مداخل المدينة وطرقاتها.', N'https://maps.app.goo.gl/u1pviF9SpVix6x8Z7', N'نشط', '2026-12-26T04:34:10.670', N'فخار وخزف', N'غريان', 0);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicrafts [ex-2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicrafts] WHERE [craft_id] = N'ex-3')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicrafts] ([craft_id], [craft_name], [description], [google_maps_url], [status], [created_at], [craft_type], [city], [has_courses]) VALUES (N'ex-3', N'صناعة المجوهرات', N'مجموعة  من حُلي الفضة التقليدية مستوحاة من نقشات قديمة صنعة جديدة تجدها في المدينة القديمة.', N'https://maps.app.goo.gl/iWNncjRxzdJQ4sqF7', N'نشط', '2026-12-26T04:42:25.507', N'الفضة والحلي', N'طرابلس', 0);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicrafts [ex-3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicrafts] WHERE [craft_id] = N'ex-4')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicrafts] ([craft_id], [craft_name], [description], [google_maps_url], [status], [created_at], [craft_type], [city], [has_courses]) VALUES (N'ex-4', N'حياكة النسيج', N'تجدها في فشلوم.', NULL, N'نشط', '2026-12-26T23:07:02.630', N'نسيج وسجاد', N'طرابلس', 0);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicrafts [ex-4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicrafts] WHERE [craft_id] = N'ex-5')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicrafts] ([craft_id], [craft_name], [description], [google_maps_url], [status], [created_at], [craft_type], [city], [has_courses]) VALUES (N'ex-5', N'صناعة الجلد', N'تشتهر مدينة غات في ليبيا بالصناعات التقليدية التي تعكس تراثها الثقافي. وتُعد صناعة الجلود من الحرف القديمة التي مارسها السكان منذ زمن بعيد. يستخدم الحرفيون جلود الحيوانات لصناعة الأحذية والحقائب والأحزمة. كما يصنعون بعض الأدوات المنزلية والمنتجات التي تُزيَّن بالنقوش التقليدية. وتعتمد هذه الصناعة على المهارة اليدوية والخبرة التي يتوارثها الأجيال. وتتميز المنتجات الجلدية بجودتها وجمالها وطابعها التراثي الأصيل. تجدها في سوق الصناعات التقليدية.', N'https://maps.app.goo.gl/s31x7uQRcrCAoKG1A', N'نشط', '2026-12-26T23:11:13.583', N'الجلود والأحذية', N'غات', 0);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicrafts [ex-5]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- tourists (1 rows)
PRINT N'tourists';
IF NOT EXISTS (SELECT 1 FROM dbo.[tourists] WHERE [tourist_id] = 'A988766')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[tourists] ([tourist_id], [full_name], [email], [phone_number], [password], [account_status], [created_at], [last_login_at], [inactivity_warned_at], [deactivated_at], [birth_date]) VALUES ('A988766', N'fatema ali', 'fatema@gmail.com', '0912224453', '$2y$12$29BqUaWaDpU4HI.X207NRu2BR33S9Ixztm9JAdyoyA.jDB1LQgAo6', N'نشط', '2026-12-25T21:45:11.373', '2026-12-26T00:19:11.000', NULL, NULL, '20021225');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped tourists [A988766]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- favorite_daily_trips (1 rows)
PRINT N'favorite_daily_trips';
IF NOT EXISTS (SELECT 1 FROM dbo.[favorite_daily_trips] WHERE [tourist_id] = 'A988766' AND [daily_trip_id] = 'DT-261103100914-9000')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[favorite_daily_trips] ([tourist_id], [daily_trip_id], [created_at]) VALUES ('A988766', 'DT-261103100914-9000', '2026-12-25T21:45:51.107');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped favorite_daily_trips [A988766/DT-261103100914-9000]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- handicraft_photos (26 rows)
PRINT N'handicraft_photos';
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'CRF-261226235428-339' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'CRF-261226235428-339', 1, N'/uploads/crafts/craft-CRF-261226235428-339-1-1798322068365.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [CRF-261226235428-339/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'CRF-261226235428-339' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'CRF-261226235428-339', 2, N'/uploads/crafts/craft-CRF-261226235428-339-2-1798322068403.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [CRF-261226235428-339/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'CRF-261226235428-339' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'CRF-261226235428-339', 3, N'/uploads/crafts/craft-CRF-261226235428-339-3-1798322068442.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [CRF-261226235428-339/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'CRF-261226235428-339' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'CRF-261226235428-339', 4, N'/uploads/crafts/craft-CRF-261226235428-339-4-1798322068552.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [CRF-261226235428-339/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'ex-1' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'ex-1', 1, N'/uploads/crafts/craft-ex-1-1-1798252061628.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [ex-1/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'ex-1' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'ex-1', 2, N'/uploads/crafts/craft-ex-1-2-1798252061888.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [ex-1/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'ex-1' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'ex-1', 3, N'/uploads/crafts/craft-ex-1-3-1798252062099.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [ex-1/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'ex-1' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'ex-1', 4, N'/uploads/crafts/craft-ex-1-4-1798252062171.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [ex-1/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'ex-1' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'ex-1', 5, N'/uploads/crafts/craft-ex-1-5-1798252062288.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [ex-1/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'ex-2' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'ex-2', 1, N'/uploads/crafts/craft-ex-2-1-1798252450064.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [ex-2/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'ex-2' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'ex-2', 2, N'/uploads/crafts/craft-ex-2-2-1798252450213.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [ex-2/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'ex-2' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'ex-2', 3, N'/uploads/crafts/craft-ex-2-3-1798252450362.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [ex-2/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'ex-2' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'ex-2', 4, N'/uploads/crafts/craft-ex-2-4-1798252450520.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [ex-2/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'ex-2' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'ex-2', 5, N'/uploads/crafts/craft-ex-2-5-1798252450668.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [ex-2/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'ex-3' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'ex-3', 1, N'/uploads/crafts/craft-ex-3-1-1798252944899.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [ex-3/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'ex-3' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'ex-3', 2, N'/uploads/crafts/craft-ex-3-2-1798252945099.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [ex-3/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'ex-3' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'ex-3', 3, N'/uploads/crafts/craft-ex-3-3-1798252945292.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [ex-3/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'ex-3' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'ex-3', 4, N'/uploads/crafts/craft-ex-3-4-1798252945503.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [ex-3/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'ex-4' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'ex-4', 1, N'/uploads/crafts/craft-ex-4-1-1798319222328.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [ex-4/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'ex-4' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'ex-4', 2, N'/uploads/crafts/craft-ex-4-2-1798319222356.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [ex-4/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'ex-4' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'ex-4', 3, N'/uploads/crafts/craft-ex-4-3-1798319222486.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [ex-4/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'ex-4' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'ex-4', 4, N'/uploads/crafts/craft-ex-4-4-1798319222625.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [ex-4/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'ex-5' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'ex-5', 1, N'/uploads/crafts/craft-ex-5-1-1798319473227.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [ex-5/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'ex-5' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'ex-5', 2, N'/uploads/crafts/craft-ex-5-2-1798319473440.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [ex-5/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'ex-5' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'ex-5', 3, N'/uploads/crafts/craft-ex-5-3-1798319473469.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [ex-5/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[handicraft_photos] WHERE [craft_id] = N'ex-5' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[handicraft_photos] ([craft_id], [photo_order], [photo_url]) VALUES (N'ex-5', 4, N'/uploads/crafts/craft-ex-5-4-1798319473581.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped handicraft_photos [ex-5/4]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- notifications (1 rows)
PRINT N'notifications';
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1798246805574-4327')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1798246805574-4327', N'system', N'تنظيف البيانات اليومي', N'حُذف: 1 رمز دخول منتهٍ.', N'admin', N'/dashboard/admin', 0, '2026-12-26T03:00:05.573', N'data-retention-20261226030005', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1798246805574-4327]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- restaurant_branches (5 rows)
PRINT N'restaurant_branches';
SET IDENTITY_INSERT dbo.[restaurant_branches] ON;
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 40)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [google_maps_url], [phone_number], [branch_order]) VALUES (40, 'res-38', N'الانيا قريل مصراته', N'مصراتة', N'https://maps.app.goo.gl/DWRCTpRiqn7cuSjXA', '0913686006', 1);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [40]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 41)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [google_maps_url], [phone_number], [branch_order]) VALUES (41, 'caf-17', N'بيتزا تايم', N'بني وليد', N'https://maps.app.goo.gl/YLoRysqSS3N7zGut5', '0946361011', 3);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [41]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 42)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [google_maps_url], [phone_number], [branch_order]) VALUES (42, 'caf-14', N'فرع سرت', N'سرت', N'https://maps.app.goo.gl/NUchkBJoPG4XWSqEA', '0916526161', 3);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [42]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 43)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [google_maps_url], [phone_number], [branch_order]) VALUES (43, 'caf-9', N'فرع سبها', N'سبها', N'https://maps.app.goo.gl/FRtkgxBGsTfs3V4W9', '0912888666', 3);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [43]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 44)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [google_maps_url], [phone_number], [branch_order]) VALUES (44, 'caf-3', N'كودو درنة', N'درنة', N'https://maps.app.goo.gl/GLMKSwmXAC6mFQ26A', '0920632500', 7);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [44]: ' + ERROR_MESSAGE();
 END CATCH
END
SET IDENTITY_INSERT dbo.[restaurant_branches] OFF;

PRINT N'Done. Added: ' + CAST(@added AS NVARCHAR(10)) + N', skipped (clash): ' + CAST(@skipped AS NVARCHAR(10)) + N', already there: the rest of 40.';
SET NOEXEC OFF;
