-- =====================================================================
-- Delni: only the NEW data added to Mohamed's DelniDB since the earlier files (delni_data_for_khansa_2026-12-21.sql, delni_malls_restaurants_2026-12-22.sql, delni_new_data_2026-12-23.sql), 2026-12-23 04:21
-- For Khansa: git pull, run the upgrade_*.sql files up to upgrade_2026-12-30.sql (or php artisan migrate), then run this file in SSMS on DelniDB.
-- Safe to run more than once: a row is inserted only if its primary key is not there yet. Existing rows are never changed or deleted.
-- A row that clashes (e.g. same email) is skipped and printed in the Messages tab with the reason.
-- Tables: hotels 13, hotel_amenities 67, hotel_photos 64.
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
IF COL_LENGTH('restaurant_branches', 'working_hours') IS NULL OR COL_LENGTH('restaurants_cafes', 'working_hours') IS NOT NULL OR COL_LENGTH('malls', 'closed_day') IS NOT NULL
BEGIN
  RAISERROR(N'Run the upgrade files up to upgrade_2026-12-30.sql (or php artisan migrate) first.', 16, 1);
  SET NOEXEC ON;
END
DECLARE @added INT = 0, @skipped INT = 0;

-- ---- hotels (13 rows)
PRINT N'hotels';
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'fla-3')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('fla-3', N'فندق الإقامة الفاخرة للشقق الفندقية', N'بنغازي', '0910531166', 3, N'نشط', N'apartment', N'https://maps.app.goo.gl/3tMvff7d8hRswKa5A', N'بعد يوم طويل، تستاهل مكان يريحك', N'استقبال 24 ساعة', 3, '20261223', '20271231', '2026-12-23T04:34:21.632');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [fla-3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-19')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-19', N'فندق ماري قولد طرابلس', N'طرابلس', '0917286666', 4, N'نشط', N'apartment', N'https://maps.app.goo.gl/gxW1FMP74J5EogQp8', N'لو تبي إقامة مريحة وهادية في طرابلس…
ماري قولد هو المكان الصح', N'دخول 14:00 · مغادرة 12:00', 2, '20261223', '20271231', '2026-12-23T03:17:17.815');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-19]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-20')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-20', N'فندق كريستال', N'طرابلس', '0926561212', 2, N'نشط', N'hotel', N'https://maps.app.goo.gl/4T6hR1NpWX6JGPuZ8', N'عند إختياركم لفندق كريستال تأكدو أنكم قد إخترتم الأفضل', N'دخول 14:00 · مغادرة 12:00', 2, '20261223', '20271231', '2026-12-23T03:24:03.031');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-20]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-21')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-21', N'الماسة  Almasa Resort', N'طرابلس', '0916544454', 5, N'نشط', N'resort', N'https://maps.app.goo.gl/X9X4Br6RxfiuqjgF8', N'منتجع يجمع  لك بين الاسترخاء والهدوء و الرفاهية، والتصميم الفريد، والخصوصية العالية لك ولعائلتك', N'دخول 14:00 · مغادرة 12:00', 4, '20261223', '20271231', '2026-12-23T03:35:53.390');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-21]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-22')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-22', N'منتجع اتش تي السياحي', N'طرابلس', '0910353479', 3, N'نشط', N'resort', N'https://maps.app.goo.gl/jpY1ZU1csqRZ8MuS9', N'أول مشروع سياحي سكني متكامل في ليبيا في منطقة القويعة', N'استقبال 24 ساعة', 5, '20261223', '20271231', '2026-12-23T03:41:25.057');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-22]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-23')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-23', N'اتش تي لاند تاجوراء', N'طرابلس', '0912630288', 2, N'نشط', N'hotel', N'https://maps.app.goo.gl/REmHGWa6sgQtpTjE9', N'خلف جمال الطبيعة وإضاءات النخيل الساحرة', N'استقبال 24 ساعة', 3, '20261223', '20271231', '2026-12-23T03:48:39.458');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-23]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-24')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-24', N'منتجع رويال ديار السياحي الفندقي', N'طرابلس', '0912999099', 5, N'نشط', N'resort', N'https://maps.app.goo.gl/DvvyJL9Rq8VwgBPN8', N'منتجع سياحي متكامل تابع لشركة ديار الخير للسفر والسياحة', N'دخول 14:00 · مغادرة 12:00', 4, '20261223', '20271231', '2026-12-23T03:55:05.041');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-24]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-25')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-25', N'مركب تليل السياحي', N'صبراتة', '0916067888', 3, N'نشط', N'hotel', N'https://maps.app.goo.gl/zkwisXcTV2eJj2Hc6', N'مركب سياحي متكامل يحتوي علي فندق رئيسي و شاليهات فندقية', N'دخول 14:00 · مغادرة 12:00', 7, '20261223', '20271231', '2026-12-23T04:06:13.670');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-25]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-26')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-26', N'السلطان للخدمات السياحية والفندقية', N'زليتن', '0922235051', 3, N'نشط', N'hotel', NULL, N'إذا كانت مدينة #زليتن وجهتك القادمة، فاجعل من إقامتك تجربة تجمع بين الراحة وحسن الضيافة', N'دخول 15:00 · مغادرة 11:00', 4, '20261223', '20271231', '2026-12-23T04:28:40.421');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-26]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-27')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-27', N'منتجع فيراندا', N'زليتن', '0944444583', 5, N'نشط', N'resort', N'https://maps.app.goo.gl/oprBnz1MvbvJ7nLx8', N'افصل من دوشة الحياة.. وعيش الاسترخاء التام
أجواء راقية وخدمات متكاملة تليق بيك', N'دخول 14:00 · مغادرة 12:00', 8, '20261223', '20271231', '2026-12-23T04:39:38.306');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-27]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-28')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-28', N'فندق توباكتس', N'طرابلس', '0914886398', 2, N'نشط', N'hotel', N'https://maps.app.goo.gl/PGVBxKngMPQYvzwi6', N'للناس إلّي ادور في شقق  فندقية داخل زليتن', N'استقبال 24 ساعة', 3, '20261223', '20271231', '2026-12-23T04:52:49.191');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-28]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-29')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-29', N'منتجع منازل العز السياحي', N'زليتن', '0916009922', 4, N'نشط', N'resort', N'https://maps.app.goo.gl/vHKZw6ixQWNhiwSh9', N'رفاهية تستحقها أنت فقط>>>', N'دخول 15:00 · مغادرة 11:00', 2, '20261223', '20271231', '2026-12-23T04:57:16.970');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-29]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-30')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-30', N'منتجع منازل العز - Manazel Aleaz Resort', N'زليتن', '0916009922', 3, N'نشط', N'resort', N'https://maps.app.goo.gl/kqkJa2r9KQrA428c9', N'منتجع منازل العز .. الهدوء والرفاهية في مكان يليق بك', N'دخول 14:00 · مغادرة 12:00', 5, '20261223', '20271231', '2026-12-23T05:04:25.980');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-30]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- hotel_amenities (67 rows)
PRINT N'hotel_amenities';
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-3' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-3', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-3/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-3' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-3', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-3/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-3' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-3', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-3/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-19' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-19', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-19/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-19' AND [amenity] = N'مطعم فاخر')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-19', N'مطعم فاخر');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-19/مطعم فاخر]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-19' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-19', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-19/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-19' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-19', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-19/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-20' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-20', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-20/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-20' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-20', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-20/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-21' AND [amenity] = N'إطلالة بحرية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-21', N'إطلالة بحرية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-21/إطلالة بحرية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-21' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-21', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-21/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-21' AND [amenity] = N'شاطئ خاص')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-21', N'شاطئ خاص');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-21/شاطئ خاص]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-21' AND [amenity] = N'مسبح')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-21', N'مسبح');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-21/مسبح]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-21' AND [amenity] = N'مطعم فاخر')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-21', N'مطعم فاخر');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-21/مطعم فاخر]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-21' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-21', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-21/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-21' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-21', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-21/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-22' AND [amenity] = N'إطلالة بحرية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-22', N'إطلالة بحرية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-22/إطلالة بحرية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-22' AND [amenity] = N'شاطئ خاص')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-22', N'شاطئ خاص');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-22/شاطئ خاص]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-22' AND [amenity] = N'صالة رياضية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-22', N'صالة رياضية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-22/صالة رياضية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-22' AND [amenity] = N'مسبح')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-22', N'مسبح');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-22/مسبح]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-22' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-22', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-22/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-22' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-22', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-22/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-23' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-23', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-23/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-23' AND [amenity] = N'مسبح')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-23', N'مسبح');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-23/مسبح]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-23' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-23', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-23/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-24' AND [amenity] = N'إطلالة بحرية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-24', N'إطلالة بحرية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-24/إطلالة بحرية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-24' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-24', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-24/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-24' AND [amenity] = N'شاطئ خاص')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-24', N'شاطئ خاص');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-24/شاطئ خاص]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-24' AND [amenity] = N'صالة رياضية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-24', N'صالة رياضية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-24/صالة رياضية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-24' AND [amenity] = N'مسبح')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-24', N'مسبح');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-24/مسبح]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-24' AND [amenity] = N'مطعم فاخر')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-24', N'مطعم فاخر');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-24/مطعم فاخر]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-24' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-24', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-24/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-24' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-24', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-24/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-25' AND [amenity] = N'إطلالة بحرية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-25', N'إطلالة بحرية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-25/إطلالة بحرية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-25' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-25', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-25/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-25' AND [amenity] = N'شاطئ خاص')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-25', N'شاطئ خاص');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-25/شاطئ خاص]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-25' AND [amenity] = N'مسبح')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-25', N'مسبح');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-25/مسبح]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-25' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-25', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-25/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-25' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-25', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-25/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-26' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-26', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-26/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-26' AND [amenity] = N'مطعم فاخر')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-26', N'مطعم فاخر');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-26/مطعم فاخر]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-26' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-26', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-26/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-26' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-26', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-26/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-27' AND [amenity] = N'إطلالة بحرية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-27', N'إطلالة بحرية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-27/إطلالة بحرية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-27' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-27', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-27/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-27' AND [amenity] = N'شاطئ خاص')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-27', N'شاطئ خاص');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-27/شاطئ خاص]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-27' AND [amenity] = N'صالة رياضية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-27', N'صالة رياضية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-27/صالة رياضية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-27' AND [amenity] = N'مسبح')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-27', N'مسبح');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-27/مسبح]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-27' AND [amenity] = N'مطعم فاخر')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-27', N'مطعم فاخر');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-27/مطعم فاخر]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-27' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-27', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-27/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-27' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-27', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-27/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-28' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-28', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-28/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-28' AND [amenity] = N'مطعم فاخر')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-28', N'مطعم فاخر');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-28/مطعم فاخر]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-28' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-28', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-28/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-28' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-28', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-28/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-29' AND [amenity] = N'إطلالة بحرية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-29', N'إطلالة بحرية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-29/إطلالة بحرية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-29' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-29', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-29/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-29' AND [amenity] = N'شاطئ خاص')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-29', N'شاطئ خاص');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-29/شاطئ خاص]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-29' AND [amenity] = N'مسبح')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-29', N'مسبح');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-29/مسبح]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-29' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-29', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-29/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-29' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-29', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-29/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-30' AND [amenity] = N'إطلالة بحرية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-30', N'إطلالة بحرية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-30/إطلالة بحرية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-30' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-30', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-30/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-30' AND [amenity] = N'شاطئ خاص')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-30', N'شاطئ خاص');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-30/شاطئ خاص]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-30' AND [amenity] = N'مسبح')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-30', N'مسبح');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-30/مسبح]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-30' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-30', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-30/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-30' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-30', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-30/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- hotel_photos (64 rows)
PRINT N'hotel_photos';
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-3' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-3', 1, N'/uploads/hotels/hotel-fla-3-1-1797993261286.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-3/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-3' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-3', 2, N'/uploads/hotels/hotel-fla-3-2-1797993261408.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-3/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-3' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-3', 3, N'/uploads/hotels/hotel-fla-3-3-1797993261510.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-3/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-3' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-3', 4, N'/uploads/hotels/hotel-fla-3-4-1797993261614.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-3/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-19' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-19', 1, N'/uploads/hotels/hotel-hot-19-1-1797988637176.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-19/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-19' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-19', 2, N'/uploads/hotels/hotel-hot-19-2-1797988637266.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-19/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-19' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-19', 3, N'/uploads/hotels/hotel-hot-19-3-1797988637453.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-19/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-19' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-19', 4, N'/uploads/hotels/hotel-hot-19-4-1797988637588.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-19/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-19' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-19', 5, N'/uploads/hotels/hotel-hot-19-5-1797988637704.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-19/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-20' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-20', 1, N'/uploads/hotels/hotel-hot-20-1-1797989041889.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-20/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-20' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-20', 2, N'/uploads/hotels/hotel-hot-20-2-1797989042234.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-20/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-20' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-20', 3, N'/uploads/hotels/hotel-hot-20-3-1797989042362.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-20/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-20' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-20', 4, N'/uploads/hotels/hotel-hot-20-4-1797989042788.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-20/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-20' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-20', 5, N'/uploads/hotels/hotel-hot-20-5-1797989043011.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-20/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-21' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-21', 1, N'/uploads/hotels/hotel-hot-21-1-1797989752339.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-21/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-21' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-21', 2, N'/uploads/hotels/hotel-hot-21-2-1797989752601.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-21/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-21' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-21', 3, N'/uploads/hotels/hotel-hot-21-3-1797989752878.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-21/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-21' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-21', 4, N'/uploads/hotels/hotel-hot-21-4-1797989753128.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-21/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-21' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-21', 5, N'/uploads/hotels/hotel-hot-21-5-1797989753369.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-21/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-22' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-22', 1, N'/uploads/hotels/hotel-hot-22-1-1797990084088.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-22/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-22' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-22', 2, N'/uploads/hotels/hotel-hot-22-2-1797990084281.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-22/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-22' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-22', 3, N'/uploads/hotels/hotel-hot-22-3-1797990084458.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-22/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-22' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-22', 4, N'/uploads/hotels/hotel-hot-22-4-1797990084900.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-22/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-22' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-22', 5, N'/uploads/hotels/hotel-hot-22-5-1797990085049.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-22/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-23' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-23', 1, N'/uploads/hotels/hotel-hot-23-1-1797990518886.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-23/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-23' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-23', 2, N'/uploads/hotels/hotel-hot-23-2-1797990519023.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-23/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-23' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-23', 3, N'/uploads/hotels/hotel-hot-23-3-1797990519150.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-23/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-23' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-23', 4, N'/uploads/hotels/hotel-hot-23-4-1797990519295.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-23/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-23' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-23', 5, N'/uploads/hotels/hotel-hot-23-5-1797990519437.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-23/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-24' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-24', 1, N'/uploads/hotels/hotel-hot-24-1-1797990904138.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-24/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-24' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-24', 2, N'/uploads/hotels/hotel-hot-24-2-1797990904366.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-24/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-24' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-24', 3, N'/uploads/hotels/hotel-hot-24-3-1797990904580.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-24/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-24' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-24', 4, N'/uploads/hotels/hotel-hot-24-4-1797990904804.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-24/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-24' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-24', 5, N'/uploads/hotels/hotel-hot-24-5-1797990905035.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-24/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-25' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-25', 1, N'/uploads/hotels/hotel-hot-25-1-1797991573099.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-25/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-25' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-25', 2, N'/uploads/hotels/hotel-hot-25-2-1797991573278.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-25/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-25' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-25', 3, N'/uploads/hotels/hotel-hot-25-3-1797991573427.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-25/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-25' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-25', 4, N'/uploads/hotels/hotel-hot-25-4-1797991573607.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-25/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-25' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-25', 5, N'/uploads/hotels/hotel-hot-25-5-1797991573663.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-25/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-26' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-26', 1, N'/uploads/hotels/hotel-hot-26-1-1797992919546.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-26/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-26' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-26', 2, N'/uploads/hotels/hotel-hot-26-2-1797992919841.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-26/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-26' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-26', 3, N'/uploads/hotels/hotel-hot-26-3-1797992920117.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-26/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-26' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-26', 4, N'/uploads/hotels/hotel-hot-26-4-1797992920163.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-26/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-26' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-26', 5, N'/uploads/hotels/hotel-hot-26-5-1797992920405.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-26/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-27' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-27', 1, N'/uploads/hotels/hotel-hot-27-1-1797993577265.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-27/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-27' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-27', 2, N'/uploads/hotels/hotel-hot-27-2-1797993577579.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-27/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-27' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-27', 3, N'/uploads/hotels/hotel-hot-27-3-1797993577891.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-27/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-27' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-27', 4, N'/uploads/hotels/hotel-hot-27-4-1797993577985.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-27/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-27' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-27', 5, N'/uploads/hotels/hotel-hot-27-5-1797993578309.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-27/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-28' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-28', 1, N'/uploads/hotels/hotel-hot-28-1-1797994368492.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-28/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-28' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-28', 2, N'/uploads/hotels/hotel-hot-28-2-1797994368659.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-28/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-28' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-28', 3, N'/uploads/hotels/hotel-hot-28-3-1797994368847.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-28/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-28' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-28', 4, N'/uploads/hotels/hotel-hot-28-4-1797994369011.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-28/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-28' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-28', 5, N'/uploads/hotels/hotel-hot-28-5-1797994369179.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-28/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-29' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-29', 1, N'/uploads/hotels/hotel-hot-29-1-1797994636782.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-29/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-29' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-29', 2, N'/uploads/hotels/hotel-hot-29-2-1797994636827.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-29/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-29' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-29', 3, N'/uploads/hotels/hotel-hot-29-3-1797994636871.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-29/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-29' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-29', 4, N'/uploads/hotels/hotel-hot-29-4-1797994636921.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-29/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-29' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-29', 5, N'/uploads/hotels/hotel-hot-29-5-1797994636961.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-29/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-30' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-30', 1, N'/uploads/hotels/hotel-hot-30-1-1797995065341.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-30/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-30' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-30', 2, N'/uploads/hotels/hotel-hot-30-2-1797995065432.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-30/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-30' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-30', 3, N'/uploads/hotels/hotel-hot-30-3-1797995065695.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-30/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-30' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-30', 4, N'/uploads/hotels/hotel-hot-30-4-1797995065874.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-30/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-30' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-30', 5, N'/uploads/hotels/hotel-hot-30-5-1797995065966.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-30/5]: ' + ERROR_MESSAGE();
 END CATCH
END

PRINT N'Done. Added: ' + CAST(@added AS NVARCHAR(10)) + N', skipped (clash): ' + CAST(@skipped AS NVARCHAR(10)) + N', already there: the rest of 144.';
SET NOEXEC OFF;
