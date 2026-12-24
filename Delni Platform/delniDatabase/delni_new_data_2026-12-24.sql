-- =====================================================================
-- Delni: only the NEW data added to Mohamed's DelniDB since the earlier files (delni_data_for_khansa_2026-12-21.sql, delni_malls_restaurants_2026-12-22.sql, delni_new_data_2026-12-23.sql, delni_new_data_2026-12-23b.sql), 2026-12-24 02:15
-- For Khansa: git pull, run the upgrade_*.sql files up to upgrade_2027-01-02.sql (or php artisan migrate), then run this file in SSMS on DelniDB.
-- Safe to run more than once: a row is inserted only if its primary key is not there yet. Existing rows are never changed or deleted.
-- A row that clashes (e.g. same email) is skipped and printed in the Messages tab with the reason.
-- Tables: event_organizers 1, events 1, hotels 13, malls 5, restaurants_cafes 13, event_photos 4, hotel_amenities 43, hotel_photos 62, mall_photos 25, mall_services 49, restaurant_branches 1, restaurant_features 31, restaurant_photos 65.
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
IF NOT EXISTS (SELECT 1 FROM dbo.[event_organizers] WHERE [organizer_id] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[event_organizers] ([organizer_id], [organizer_name], [organizer_type], [contact_person], [contact_phone], [contact_email], [license_number], [created_at], [email], [password], [account_status]) VALUES (2, N'اساريا للاستشارات والتدريب والتطوير', N'شركة خاصة', N'محمد الوداني', N'0917655543', N'alialwedany@gmail.com', N'1236654', '2026-12-23T22:37:09.530', NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped event_organizers [2]: ' + ERROR_MESSAGE();
 END CATCH
END
SET IDENTITY_INSERT dbo.[event_organizers] OFF;

-- ---- events (1 rows)
PRINT N'events';
IF NOT EXISTS (SELECT 1 FROM dbo.[events] WHERE [event_id] = N'EV-261223223709-4374')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[events] ([event_id], [title], [event_type], [description], [city], [venue_name], [google_maps_url], [start_date], [end_date], [opening_time], [closing_time], [closed_day], [proposed_discount], [discount_percentage], [sells_tickets], [status], [rejection_reason], [admin_notes], [show_on_home], [checkin_code], [created_at], [reviewed_at], [organizer_id]) VALUES (N'EV-261223223709-4374', N'معرض النهضة  للمشاريع والابتكار', N'فعالية ثقافية', N'هل لديكِ مشروع صغير أو ناشئ وترغبين في عرض منتجاتك أو خدماتك والتعريف بمشروعك؟ ✨
ندعوكِ للمشاركة في معرض نهضة والاستفادة من مساحة مخصصة لعرض مشاريعك والتواصل مع جمهور جديد.', N'درنة', N'فندق لؤلؤة درنة', N'https://maps.app.goo.gl/twQBvyuHGz9kswXQ8', '20270207', '20270212', N'09:00', N'18:00', N'الجمعة', 0, 0, 0, N'منشور', NULL, NULL, 1, N'V7LDBMZBPRAL', '2026-12-23T22:37:09.543', '2026-12-23T22:37:09.543', 2);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped events [EV-261223223709-4374]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- hotels (13 rows)
PRINT N'hotels';
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'fla-10')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('fla-10', N'الإقامة للشقق الفندقية', N'صبراتة', '0915762983', 3, N'نشط', N'apartment', N'https://maps.app.goo.gl/UWDj7xH1reewe3PR8', N'في الإقامة للشقق الفندقية… جهزنا لكم مكان ترتاحوا فيه وكأنكم في داركم', N'استقبال 24 ساعة', 2, '20261224', '20271231', '2026-12-24T01:28:27.937');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [fla-10]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'fla-11')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('fla-11', N'المسافر للشقق الفندقية', N'مصراتة', '0911437209', 1, N'نشط', N'apartment', N'https://maps.app.goo.gl/3EsVmGvDh2DgLjA59', N'المسافر للشقق الفندقية منزلك الثاني', N'استقبال 24 ساعة', 2, '20261224', '20270620', '2026-12-24T01:33:58.494');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [fla-11]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'fla-12')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('fla-12', N'العنوان للشقق الفندقيه - The Address Hotel Apartments', N'طرابلس', '0921999978', 3, N'نشط', N'apartment', N'https://maps.app.goo.gl/RDsSSUuuyMsosQHFA', N'حين تلتقي الفخامة بالراحة… تبدأ إقامتك معنا.', N'استقبال 24 ساعة', 2, '20261224', '20271231', '2026-12-24T01:37:23.255');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [fla-12]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'fla-13')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('fla-13', N'بيوت العاصمة للشقق الفندقية', N'طرابلس', '0911132009', 2, N'نشط', N'apartment', NULL, N'لما تكون الراحة والخصوصية والأمان من أولوياتك، اختيارك لازم يكون في المكان الصح', N'استقبال 24 ساعة', 5, '20261224', '20271231', '2026-12-24T01:42:41.962');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [fla-13]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'fla-4')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('fla-4', N'الحجاز للشقق الفندقية', N'بنغازي', '0936162566', 2, N'نشط', N'apartment', N'https://maps.app.goo.gl/mPwjhiNVGj21ewQB6', N'خيارك الأفضل لشقق الفندقية حيت الراحة والأمان', N'استقبال 24 ساعة', 3, '20261223', '20270630', '2026-12-23T20:35:19.228');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [fla-4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'fla-5')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('fla-5', N'فندق ميرال للشقق الفندقية بنغازي', N'بنغازي', '0927430760', 3, N'نشط', N'apartment', N'https://maps.app.goo.gl/NvJzBgbfPYmMK8Vr7', N'نرحب بكم  ونقدم لكم إقامة مميّزة ونضمن لَكم الراحة و الاسْترخاء والاستمْتاع بِجميع الخدمات الفندقية', N'استقبال 24 ساعة', 5, '20261223', '20271231', '2026-12-23T20:40:36.828');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [fla-5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'fla-6')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('fla-6', N'برج الجوري للشقق الفندقية', N'بنغازي', '0915021818', 2, N'نشط', N'hotel', N'https://maps.app.goo.gl/v9xjT89hAxGejvmP9', N'رفاهية والاستجمام مع برج الجوري وحسن الضيافة', N'استقبال 24 ساعة', 4, '20261223', '20270630', '2026-12-23T20:44:44.252');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [fla-6]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'fla-7')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('fla-7', N'فندق قورينا بلازا', N'بنغازي', '0914873000', 4, N'نشط', N'apartment', N'https://maps.app.goo.gl/JNodRoqMppy2gYne7', N'فندق مُجهز بأحدث الامكانيات 
غرف زوجية و فرية و اجنحة و شقق فندقية
مُعدة تماماً لراحتكم', N'استقبال 24 ساعة', 4, '20261223', '20271231', '2026-12-23T20:47:53.760');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [fla-7]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'fla-8')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('fla-8', N'أجنحة السراي الفندقيه', N'درنة', '0941151153', 4, N'نشط', N'apartment', N'https://maps.app.goo.gl/J1vHaVzRGAMQHHHz7', N'ثقة المؤسسات… واختيار يعكس جودة الضيافة', N'استقبال 24 ساعة', 3, '20261223', '20271231', '2026-12-23T22:03:42.188');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [fla-8]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'fla-9')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('fla-9', N'الفاخر للشقق الفندقية', N'مصراتة', '0911770900', 4, N'نشط', N'apartment', NULL, N'ي فندق الفاخر نهتم بكل ما يجعل إقامتكم مميزة؛ أثاث بجودة عالية، فرش يوفر لكم الراحة، ومستوى نظافة واهتمام يليق بكم وبثقتكم.', N'استقبال 24 ساعة', 5, '20261224', '20271231', '2026-12-24T01:23:22.892');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [fla-9]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-31')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-31', N'قرية البرتقالة - Orange Resort', N'زوارة', '0915051212', 2, N'نشط', N'resort', N'https://maps.app.goo.gl/svoZ4Ng6ivwey2z67', N'احة واسترخاء لكل أفراد العائلة', N'دخول 14:00 · مغادرة 12:00', 12, '20261223', '20271231', '2026-12-23T20:13:01.604');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-31]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-32')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-32', N'PentaPolis Hotel - فندق بنتابوليس', N'البيضاء', '0924640001', 5, N'نشط', N'hotel', N'https://maps.app.goo.gl/HTEz8QLkj35sBd9o7', N'الأفضل للحصول على إقامة رائعة وأفضل الخدمات بالقرب من معرض طرابلس و من شارع عمر المختار والمستشفيات وجميع الخدمات', N'دخول 14:00 · مغادرة 12:00', 4, '20261223', '20271231', '2026-12-23T20:56:50.651');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-32]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-33')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-33', N'فندق لؤلؤة درنة', N'درنة', '0930660664', 5, N'نشط', N'hotel', N'https://maps.app.goo.gl/twQBvyuHGz9kswXQ8', N'كثر من مجرد مكان للإقامة؛ إنه ملاذ ينطق بسحر الطبيعة ودفء الضيافة الليبية.', N'دخول 14:00 · مغادرة 12:00', 3, '20261223', '20271231', '2026-12-23T22:14:30.098');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-33]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- malls (5 rows)
PRINT N'malls';
IF NOT EXISTS (SELECT 1 FROM dbo.[malls] WHERE [mall_id] = N'mall-26')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[malls] ([mall_id], [mall_name], [city], [phone_number], [description], [opening_time], [closing_time], [stores_count], [floors_count], [google_maps_url], [partnership_status], [contract_start_date], [contract_end_date], [created_at]) VALUES (N'mall-26', N'جرابة مول - Jraba Mall', N'طرابلس', N'0914554432', N'جرابة مول يُعدّ وجهتك المثالية للتسوق بكل ما تحلم به', N'09:00', N'23:00', 34, 3, N'https://maps.app.goo.gl/utNbM1pKN9faGHXBA', N'نشط', '20261224', '20271231', '2026-12-24T01:13:15.997');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped malls [mall-26]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[malls] WHERE [mall_id] = N'mall-27')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[malls] ([mall_id], [mall_name], [city], [phone_number], [description], [opening_time], [closing_time], [stores_count], [floors_count], [google_maps_url], [partnership_status], [contract_start_date], [contract_end_date], [created_at]) VALUES (N'mall-27', N'مرحبا مول Marhaba Mall', N'بنغازي', N'0915300066', N'اخترنا لكم مجموعة من المحلات التجارية المتنوعة لتناسب جميع متطلباتك نرحب بكم دائما', N'10:00', N'22:00', 42, 2, N'https://maps.app.goo.gl/H55me3k4uFNnSkkBA', N'نشط', '20261224', '20271231', '2026-12-24T03:10:54.857');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped malls [mall-27]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[malls] WHERE [mall_id] = N'mall-28')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[malls] ([mall_id], [mall_name], [city], [phone_number], [description], [opening_time], [closing_time], [stores_count], [floors_count], [google_maps_url], [partnership_status], [contract_start_date], [contract_end_date], [created_at]) VALUES (N'mall-28', N'أميرة مول - Amira Mall', N'بنغازي', N'0936557643', N'يقدم لكم تجربة تسوق رائعة ومريحة مع العائلة لوجود نخبة من افضل المحلات التجارية', N'09:00', N'23:00', 82, 2, N'https://maps.app.goo.gl/cbo8VHD3qduJu7rG7', N'نشط', '20261224', '20271231', '2026-12-24T03:19:40.417');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped malls [mall-28]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[malls] WHERE [mall_id] = N'mall-29')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[malls] ([mall_id], [mall_name], [city], [phone_number], [description], [opening_time], [closing_time], [stores_count], [floors_count], [google_maps_url], [partnership_status], [contract_start_date], [contract_end_date], [created_at]) VALUES (N'mall-29', N'الحياة مول Al Hayat Mall', N'طرابلس', N'0922140581', N'الحياة مول🛍️عالمك المتكامل للتسوق والترفيه🎡', N'10:00', N'22:00', 56, 3, N'https://maps.app.goo.gl/3Dd1hpGSr8VUEEKX6', N'نشط', '20261224', '20271231', '2026-12-24T04:02:54.283');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped malls [mall-29]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[malls] WHERE [mall_id] = N'mall-30')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[malls] ([mall_id], [mall_name], [city], [phone_number], [description], [opening_time], [closing_time], [stores_count], [floors_count], [google_maps_url], [partnership_status], [contract_start_date], [contract_end_date], [created_at]) VALUES (N'mall-30', N'Elmasa Mall - الماسة مول', N'بنغازي', N'0912626654', N'يومك طويل؟😮‍💨
الماسة معاك من الصبح لعند الليل 💙', N'10:00', N'22:00', NULL, NULL, N'https://maps.app.goo.gl/g9Yh5RRm15diXdRC6', N'نشط', '20261224', NULL, '2026-12-24T04:12:48.413');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped malls [mall-30]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- restaurants_cafes (13 rows)
PRINT N'restaurants_cafes';
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-37')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-37', N'مطعم الصكوح', N'وجبات سريعة', N'زوارة', '0930818344', N'الطعم اللي يعدّل المزاج.. مفيش زيه في زوارة', N'https://maps.app.goo.gl/36egoxzsDgYRzUo17', 2, '20261223', '20271231', N'نشط', '2026-12-23T19:52:51.211');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-37]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-38')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-38', N'La Grande - Caffè & Restaurant', N'وجبات سريعة', N'الزاوية', '0920429007', N'نقدم لكن اشهى الاكلات السريعة بطريقة مميزة', N'https://maps.app.goo.gl/tGdqQhCkb15Njw4R8', 6, '20261223', '20271231', N'نشط', '2026-12-23T20:23:24.281');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-38]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-39')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-39', N'كباب درنه', N'مطاعم عالمية', N'درنة', '0921825163', N'البدايات الحلوة تصنعلك يوم جميل، وكباب درنه أحلى بداية', N'https://maps.app.goo.gl/sNZ5uAAAZdABFVXPA', 4, '20261224', '20271231', N'نشط', '2026-12-24T00:54:28.936');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-39]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-42')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-42', N'مـطعم النجـع المتميز للمأكولات الشعبية', N'مأكولات شعبية وتراثية', N'زوارة', '0942111107', N'أصالة التراث… ولذّة المذاق الأصيل', N'https://maps.app.goo.gl/D37ZVGsa1hM2HGQW8', 2, '20261223', '20271231', N'نشط', '2026-12-23T20:01:27.625');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-42]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-43')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-43', N'PentaPolis Hotel - مطعم  فندق بنتابوليس', N'مطاعم عالمية', N'البيضاء', '0924640001', N'أطباق مميزة تُحضّر بعناية لتمنحكم تجربة طعام راقية في أجواء الفندق المميزة', N'https://maps.app.goo.gl/HTEz8QLkj35sBd9o7', 5, '20261223', '20271231', N'نشط', '2026-12-23T21:03:28.686');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-43]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-44')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-44', N'مطعم ريفيرا المدخن', N'مطاعم عالمية', N'درنة', '0934660660', N'تجربة مذاق استثنائية في مطعم ريفيرا المدخن', N'https://maps.app.goo.gl/twQBvyuHGz9kswXQ8', 4, '20261223', '20271231', N'نشط', '2026-12-23T22:24:38.456');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-44]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-45')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-45', N'مطعم_الشمس_المشرقة', N'مطاعم عالمية', N'درنة', '0930660664', N'استمتعوا بأمسية دافئة وتجربة تذوق استثنائية', N'https://maps.app.goo.gl/twQBvyuHGz9kswXQ8', 10, '20261223', '20271231', N'نشط', '2026-12-23T22:29:22.914');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-45]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-46')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-46', N'الزيتونة للمأكولات الشعبية والمشاوي', N'مأكولات شعبية وتراثية', N'صبراتة', '0922063600', N'لأن اللمة تحلى، والغداء معانا له طعم ومذاق خاص', N'https://maps.app.goo.gl/r65Mzb894GGJPHuJ8', 2, '20261224', '20271231', N'نشط', '2026-12-24T01:03:21.971');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-46]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-47')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-47', N'Chili Restaurant مطعم شيلي', N'مطاعم عالمية', N'بنغازي', '0914244808', N'شيلي يقدم لكم تشكيله من الأطباق المميزه ونوفر لكم اجمل وارقى الجلسات الهادئه التي تليق بحضراتكم.', N'https://maps.app.goo.gl/cbo8VHD3qduJu7rG7', 8, '20261224', '20271231', N'نشط', '2026-12-24T03:26:37.288');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-47]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-48')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-48', N'جاڤا يؤ Java.u', N'مأكولات شعبية وتراثية', N'بنغازي', '0923118181', N'نقدم لكم أشهى الأطباق العالمية  ، حيث المذاق والتذوق', N'https://maps.app.goo.gl/cbo8VHD3qduJu7rG7', 2, '20261224', '20271231', N'نشط', '2026-12-24T03:34:42.055');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-48]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-49')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-49', N'مطعم لافريشكو زوارة', N'مأكولات بحرية وأسماك', N'زوارة', '0912742227', N'نقدم لكم أشهى الأكلات البحرية والعالمية بأفضل النكهات', N'https://maps.app.goo.gl/4rippXvpSWLWizKj8', 4, '20261224', '20270630', N'نشط', '2026-12-24T03:46:09.186');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-49]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-50')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-50', N'مطعم كرم الشام', N'وجبات سريعة', N'الزاوية', '0926069222', N'أهلا وسهلا بكم في كرم الشام تحت إشراف شيفس مهرة.', N'https://maps.app.goo.gl/ahpPjftCWLLwM8iQ7', 6, '20261224', '20271231', N'نشط', '2026-12-24T03:51:45.009');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-50]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-51')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-51', N'مطعم النمبر ون', N'مأكولات شعبية وتراثية', N'الزاوية', '0925061026', N'نقدم لكم أشهى الأكلات الشعبية بأيادي ليبية', NULL, 2, '20261224', '20270630', N'نشط', '2026-12-24T03:56:02.478');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-51]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- event_photos (4 rows)
PRINT N'event_photos';
IF NOT EXISTS (SELECT 1 FROM dbo.[event_photos] WHERE [event_id] = N'EV-261223223709-4374' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[event_photos] ([event_id], [photo_order], [photo_url]) VALUES (N'EV-261223223709-4374', 1, N'/uploads/events/event-EV-261223223709-4374-1-1798058229070.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped event_photos [EV-261223223709-4374/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[event_photos] WHERE [event_id] = N'EV-261223223709-4374' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[event_photos] ([event_id], [photo_order], [photo_url]) VALUES (N'EV-261223223709-4374', 2, N'/uploads/events/event-EV-261223223709-4374-2-1798058229214.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped event_photos [EV-261223223709-4374/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[event_photos] WHERE [event_id] = N'EV-261223223709-4374' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[event_photos] ([event_id], [photo_order], [photo_url]) VALUES (N'EV-261223223709-4374', 3, N'/uploads/events/event-EV-261223223709-4374-3-1798058229362.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped event_photos [EV-261223223709-4374/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[event_photos] WHERE [event_id] = N'EV-261223223709-4374' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[event_photos] ([event_id], [photo_order], [photo_url]) VALUES (N'EV-261223223709-4374', 4, N'/uploads/events/event-EV-261223223709-4374-4-1798058229513.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped event_photos [EV-261223223709-4374/4]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- hotel_amenities (43 rows)
PRINT N'hotel_amenities';
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-10' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-10', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-10/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-10' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-10', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-10/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-12' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-12', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-12/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-12' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-12', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-12/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-13' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-13', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-13/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-13' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-13', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-13/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-4' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-4', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-4/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-4' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-4', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-4/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-5' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-5', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-5/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-5' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-5', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-5/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-5' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-5', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-5/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-6' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-6', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-6/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-6' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-6', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-6/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-6' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-6', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-6/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-7' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-7', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-7/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-7' AND [amenity] = N'مسبح')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-7', N'مسبح');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-7/مسبح]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-7' AND [amenity] = N'مطعم فاخر')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-7', N'مطعم فاخر');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-7/مطعم فاخر]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-7' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-7', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-7/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-7' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-7', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-7/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-8' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-8', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-8/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-8' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-8', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-8/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-8' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-8', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-8/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-9' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-9', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-9/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-9' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-9', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-9/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-9' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-9', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-9/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-31' AND [amenity] = N'إطلالة بحرية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-31', N'إطلالة بحرية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-31/إطلالة بحرية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-31' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-31', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-31/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-31' AND [amenity] = N'شاطئ خاص')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-31', N'شاطئ خاص');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-31/شاطئ خاص]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-31' AND [amenity] = N'مسبح')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-31', N'مسبح');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-31/مسبح]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-31' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-31', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-31/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-31' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-31', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-31/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-32' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-32', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-32/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-32' AND [amenity] = N'صالة رياضية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-32', N'صالة رياضية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-32/صالة رياضية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-32' AND [amenity] = N'مسبح')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-32', N'مسبح');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-32/مسبح]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-32' AND [amenity] = N'مطعم فاخر')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-32', N'مطعم فاخر');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-32/مطعم فاخر]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-32' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-32', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-32/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-32' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-32', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-32/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-33' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-33', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-33/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-33' AND [amenity] = N'صالة رياضية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-33', N'صالة رياضية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-33/صالة رياضية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-33' AND [amenity] = N'مسبح')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-33', N'مسبح');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-33/مسبح]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-33' AND [amenity] = N'مطعم فاخر')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-33', N'مطعم فاخر');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-33/مطعم فاخر]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-33' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-33', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-33/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-33' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-33', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-33/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- hotel_photos (62 rows)
PRINT N'hotel_photos';
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-10' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-10', 1, N'/uploads/hotels/hotel-fla-10-1-1798068507148.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-10/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-10' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-10', 2, N'/uploads/hotels/hotel-fla-10-2-1798068507300.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-10/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-10' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-10', 3, N'/uploads/hotels/hotel-fla-10-3-1798068507448.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-10/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-10' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-10', 4, N'/uploads/hotels/hotel-fla-10-4-1798068507594.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-10/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-10' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-10', 5, N'/uploads/hotels/hotel-fla-10-5-1798068507916.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-10/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-11' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-11', 1, N'/uploads/hotels/hotel-fla-11-1-1798068838131.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-11/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-11' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-11', 2, N'/uploads/hotels/hotel-fla-11-2-1798068838302.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-11/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-11' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-11', 3, N'/uploads/hotels/hotel-fla-11-3-1798068838362.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-11/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-11' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-11', 4, N'/uploads/hotels/hotel-fla-11-4-1798068838418.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-11/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-11' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-11', 5, N'/uploads/hotels/hotel-fla-11-5-1798068838483.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-11/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-12' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-12', 1, N'/uploads/hotels/hotel-fla-12-1-1798069042575.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-12/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-12' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-12', 2, N'/uploads/hotels/hotel-fla-12-2-1798069042750.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-12/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-12' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-12', 3, N'/uploads/hotels/hotel-fla-12-3-1798069042930.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-12/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-12' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-12', 4, N'/uploads/hotels/hotel-fla-12-4-1798069043113.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-12/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-12' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-12', 5, N'/uploads/hotels/hotel-fla-12-5-1798069043241.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-12/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-13' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-13', 1, N'/uploads/hotels/hotel-fla-13-1-1798069361821.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-13/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-13' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-13', 2, N'/uploads/hotels/hotel-fla-13-2-1798069361852.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-13/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-13' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-13', 3, N'/uploads/hotels/hotel-fla-13-3-1798069361885.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-13/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-13' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-13', 4, N'/uploads/hotels/hotel-fla-13-4-1798069361918.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-13/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-13' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-13', 5, N'/uploads/hotels/hotel-fla-13-5-1798069361953.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-13/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-4' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-4', 1, N'/uploads/hotels/hotel-fla-4-1-1798050918738.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-4/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-4' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-4', 2, N'/uploads/hotels/hotel-fla-4-2-1798050918950.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-4/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-4' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-4', 3, N'/uploads/hotels/hotel-fla-4-3-1798050919087.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-4/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-4' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-4', 4, N'/uploads/hotels/hotel-fla-4-4-1798050919225.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-4/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-5' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-5', 1, N'/uploads/hotels/hotel-fla-5-1-1798051236498.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-5/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-5' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-5', 2, N'/uploads/hotels/hotel-fla-5-2-1798051236578.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-5/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-5' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-5', 3, N'/uploads/hotels/hotel-fla-5-3-1798051236659.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-5/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-5' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-5', 4, N'/uploads/hotels/hotel-fla-5-4-1798051236741.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-5/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-5' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-5', 5, N'/uploads/hotels/hotel-fla-5-5-1798051236824.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-5/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-6' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-6', 1, N'/uploads/hotels/hotel-fla-6-1-1798051483985.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-6/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-6' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-6', 2, N'/uploads/hotels/hotel-fla-6-2-1798051484053.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-6/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-6' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-6', 3, N'/uploads/hotels/hotel-fla-6-3-1798051484247.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-6/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-7' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-7', 1, N'/uploads/hotels/hotel-fla-7-1-1798051673153.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-7/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-7' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-7', 2, N'/uploads/hotels/hotel-fla-7-2-1798051673303.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-7/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-7' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-7', 3, N'/uploads/hotels/hotel-fla-7-3-1798051673484.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-7/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-7' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-7', 4, N'/uploads/hotels/hotel-fla-7-4-1798051673636.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-7/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-7' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-7', 5, N'/uploads/hotels/hotel-fla-7-5-1798051673762.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-7/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-8' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-8', 1, N'/uploads/hotels/hotel-fla-8-1-1798056221629.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-8/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-8' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-8', 2, N'/uploads/hotels/hotel-fla-8-2-1798056221752.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-8/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-8' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-8', 3, N'/uploads/hotels/hotel-fla-8-3-1798056221875.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-8/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-8' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-8', 4, N'/uploads/hotels/hotel-fla-8-4-1798056221995.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-8/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-8' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-8', 5, N'/uploads/hotels/hotel-fla-8-5-1798056222176.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-8/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-9' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-9', 1, N'/uploads/hotels/hotel-fla-9-1-1798068202588.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-9/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-9' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-9', 2, N'/uploads/hotels/hotel-fla-9-2-1798068202675.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-9/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-9' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-9', 3, N'/uploads/hotels/hotel-fla-9-3-1798068202759.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-9/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-9' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-9', 4, N'/uploads/hotels/hotel-fla-9-4-1798068202818.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-9/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-9' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-9', 5, N'/uploads/hotels/hotel-fla-9-5-1798068202878.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-9/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-31' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-31', 1, N'/uploads/hotels/hotel-hot-31-1-1798049581050.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-31/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-31' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-31', 2, N'/uploads/hotels/hotel-hot-31-2-1798049581205.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-31/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-31' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-31', 3, N'/uploads/hotels/hotel-hot-31-3-1798049581368.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-31/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-31' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-31', 4, N'/uploads/hotels/hotel-hot-31-4-1798049581448.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-31/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-31' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-31', 5, N'/uploads/hotels/hotel-hot-31-5-1798049581593.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-31/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-32' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-32', 1, N'/uploads/hotels/hotel-hot-32-1-1798052209868.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-32/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-32' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-32', 2, N'/uploads/hotels/hotel-hot-32-2-1798052209985.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-32/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-32' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-32', 3, N'/uploads/hotels/hotel-hot-32-3-1798052210096.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-32/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-32' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-32', 4, N'/uploads/hotels/hotel-hot-32-4-1798052210217.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-32/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-32' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-32', 5, N'/uploads/hotels/hotel-hot-32-5-1798052210637.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-32/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-33' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-33', 1, N'/uploads/hotels/hotel-hot-33-1-1798056869653.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-33/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-33' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-33', 2, N'/uploads/hotels/hotel-hot-33-2-1798056869767.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-33/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-33' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-33', 3, N'/uploads/hotels/hotel-hot-33-3-1798056869879.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-33/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-33' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-33', 4, N'/uploads/hotels/hotel-hot-33-4-1798056869988.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-33/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-33' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-33', 5, N'/uploads/hotels/hotel-hot-33-5-1798056870094.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-33/5]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- mall_photos (25 rows)
PRINT N'mall_photos';
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-26' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-26', 1, N'/uploads/malls/mall-mall-26-1-1798067595551.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-26/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-26' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-26', 2, N'/uploads/malls/mall-mall-26-2-1798067595648.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-26/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-26' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-26', 3, N'/uploads/malls/mall-mall-26-3-1798067595743.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-26/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-26' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-26', 4, N'/uploads/malls/mall-mall-26-4-1798067595858.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-26/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-26' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-26', 5, N'/uploads/malls/mall-mall-26-5-1798067595994.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-26/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-27' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-27', 1, N'/uploads/malls/mall-mall-27-1-1798074654519.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-27/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-27' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-27', 2, N'/uploads/malls/mall-mall-27-2-1798074654597.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-27/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-27' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-27', 3, N'/uploads/malls/mall-mall-27-3-1798074654685.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-27/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-27' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-27', 4, N'/uploads/malls/mall-mall-27-4-1798074654758.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-27/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-27' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-27', 5, N'/uploads/malls/mall-mall-27-5-1798074654853.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-27/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-28' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-28', 1, N'/uploads/malls/mall-mall-28-1-1798075179822.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-28/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-28' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-28', 2, N'/uploads/malls/mall-mall-28-2-1798075180017.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-28/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-28' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-28', 3, N'/uploads/malls/mall-mall-28-3-1798075180075.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-28/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-28' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-28', 4, N'/uploads/malls/mall-mall-28-4-1798075180158.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-28/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-28' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-28', 5, N'/uploads/malls/mall-mall-28-5-1798075180413.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-28/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-29' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-29', 1, N'/uploads/malls/mall-mall-29-1-1798077773588.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-29/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-29' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-29', 2, N'/uploads/malls/mall-mall-29-2-1798077773764.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-29/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-29' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-29', 3, N'/uploads/malls/mall-mall-29-3-1798077773936.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-29/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-29' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-29', 4, N'/uploads/malls/mall-mall-29-4-1798077774104.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-29/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-29' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-29', 5, N'/uploads/malls/mall-mall-29-5-1798077774280.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-29/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-30' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-30', 1, N'/uploads/malls/mall-mall-30-1-1798078367706.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-30/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-30' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-30', 2, N'/uploads/malls/mall-mall-30-2-1798078367906.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-30/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-30' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-30', 3, N'/uploads/malls/mall-mall-30-3-1798078368062.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-30/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-30' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-30', 4, N'/uploads/malls/mall-mall-30-4-1798078368283.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-30/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-30' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-30', 5, N'/uploads/malls/mall-mall-30-5-1798078368411.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-30/5]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- mall_services (49 rows)
PRINT N'mall_services';
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-26' AND [service] = N'ألعاب أطفال')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-26', N'ألعاب أطفال');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-26/ألعاب أطفال]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-26' AND [service] = N'إنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-26', N'إنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-26/إنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-26' AND [service] = N'دورات مياه')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-26', N'دورات مياه');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-26/دورات مياه]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-26' AND [service] = N'سوبرماركت')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-26', N'سوبرماركت');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-26/سوبرماركت]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-26' AND [service] = N'صيدلية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-26', N'صيدلية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-26/صيدلية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-26' AND [service] = N'مجوهرات وعطور')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-26', N'مجوهرات وعطور');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-26/مجوهرات وعطور]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-26' AND [service] = N'محلات أزياء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-26', N'محلات أزياء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-26/محلات أزياء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-26' AND [service] = N'مصاعد وسلالم متحركة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-26', N'مصاعد وسلالم متحركة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-26/مصاعد وسلالم متحركة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-26' AND [service] = N'مصلى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-26', N'مصلى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-26/مصلى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-26' AND [service] = N'مطاعم ومقاهٍ')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-26', N'مطاعم ومقاهٍ');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-26/مطاعم ومقاهٍ]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-26' AND [service] = N'مواقف سيارات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-26', N'مواقف سيارات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-26/مواقف سيارات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-27' AND [service] = N'سوبرماركت')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-27', N'سوبرماركت');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-27/سوبرماركت]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-27' AND [service] = N'صيدلية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-27', N'صيدلية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-27/صيدلية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-27' AND [service] = N'عيادة طبية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-27', N'عيادة طبية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-27/عيادة طبية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-27' AND [service] = N'محلات أزياء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-27', N'محلات أزياء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-27/محلات أزياء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-27' AND [service] = N'مصاعد وسلالم متحركة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-27', N'مصاعد وسلالم متحركة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-27/مصاعد وسلالم متحركة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-27' AND [service] = N'مواقف سيارات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-27', N'مواقف سيارات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-27/مواقف سيارات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-28' AND [service] = N'ألعاب أطفال')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-28', N'ألعاب أطفال');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-28/ألعاب أطفال]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-28' AND [service] = N'إنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-28', N'إنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-28/إنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-28' AND [service] = N'دورات مياه')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-28', N'دورات مياه');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-28/دورات مياه]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-28' AND [service] = N'سوبرماركت')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-28', N'سوبرماركت');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-28/سوبرماركت]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-28' AND [service] = N'مجوهرات وعطور')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-28', N'مجوهرات وعطور');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-28/مجوهرات وعطور]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-28' AND [service] = N'محلات أزياء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-28', N'محلات أزياء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-28/محلات أزياء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-28' AND [service] = N'مصاعد وسلالم متحركة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-28', N'مصاعد وسلالم متحركة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-28/مصاعد وسلالم متحركة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-28' AND [service] = N'مصلى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-28', N'مصلى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-28/مصلى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-28' AND [service] = N'مطاعم ومقاهٍ')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-28', N'مطاعم ومقاهٍ');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-28/مطاعم ومقاهٍ]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-28' AND [service] = N'مواقف سيارات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-28', N'مواقف سيارات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-28/مواقف سيارات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-29' AND [service] = N'ألعاب أطفال')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-29', N'ألعاب أطفال');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-29/ألعاب أطفال]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-29' AND [service] = N'إنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-29', N'إنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-29/إنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-29' AND [service] = N'دورات مياه')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-29', N'دورات مياه');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-29/دورات مياه]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-29' AND [service] = N'سوبرماركت')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-29', N'سوبرماركت');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-29/سوبرماركت]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-29' AND [service] = N'مجوهرات وعطور')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-29', N'مجوهرات وعطور');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-29/مجوهرات وعطور]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-29' AND [service] = N'محلات أزياء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-29', N'محلات أزياء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-29/محلات أزياء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-29' AND [service] = N'مداخل لذوي الإعاقة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-29', N'مداخل لذوي الإعاقة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-29/مداخل لذوي الإعاقة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-29' AND [service] = N'مصاعد وسلالم متحركة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-29', N'مصاعد وسلالم متحركة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-29/مصاعد وسلالم متحركة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-29' AND [service] = N'مصلى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-29', N'مصلى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-29/مصلى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-29' AND [service] = N'مطاعم ومقاهٍ')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-29', N'مطاعم ومقاهٍ');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-29/مطاعم ومقاهٍ]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-29' AND [service] = N'مقهى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-29', N'مقهى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-29/مقهى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-29' AND [service] = N'مواقف سيارات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-29', N'مواقف سيارات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-29/مواقف سيارات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-30' AND [service] = N'ألعاب أطفال')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-30', N'ألعاب أطفال');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-30/ألعاب أطفال]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-30' AND [service] = N'إلكترونيات وهواتف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-30', N'إلكترونيات وهواتف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-30/إلكترونيات وهواتف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-30' AND [service] = N'إنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-30', N'إنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-30/إنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-30' AND [service] = N'دورات مياه')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-30', N'دورات مياه');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-30/دورات مياه]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-30' AND [service] = N'سوبرماركت')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-30', N'سوبرماركت');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-30/سوبرماركت]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-30' AND [service] = N'مجوهرات وعطور')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-30', N'مجوهرات وعطور');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-30/مجوهرات وعطور]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-30' AND [service] = N'محلات أزياء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-30', N'محلات أزياء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-30/محلات أزياء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-30' AND [service] = N'مصاعد وسلالم متحركة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-30', N'مصاعد وسلالم متحركة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-30/مصاعد وسلالم متحركة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-30' AND [service] = N'مطاعم ومقاهٍ')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-30', N'مطاعم ومقاهٍ');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-30/مطاعم ومقاهٍ]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-30' AND [service] = N'مواقف سيارات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-30', N'مواقف سيارات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-30/مواقف سيارات]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- restaurant_branches (1 rows)
PRINT N'restaurant_branches';
SET IDENTITY_INSERT dbo.[restaurant_branches] ON;
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 39)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [google_maps_url], [phone_number], [branch_order]) VALUES (39, 'caf-39', N'فرع السيدة عائشة', N'بنغازي', N'https://maps.app.goo.gl/dQSDRZN1xhRNup3U9', NULL, 1);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [39]: ' + ERROR_MESSAGE();
 END CATCH
END
SET IDENTITY_INSERT dbo.[restaurant_branches] OFF;

-- ---- restaurant_features (31 rows)
PRINT N'restaurant_features';
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-37' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-37', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-37/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-37' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-37', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-37/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-38' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-38', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-38/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-38' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-38', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-38/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-39' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-39', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-39/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-39' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-39', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-39/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-42' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-42', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-42/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-42' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-42', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-42/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-43' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-43', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-43/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-43' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-43', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-43/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-43' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-43', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-43/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-44' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-44', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-44/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-44' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-44', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-44/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-44' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-44', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-44/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-45' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-45', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-45/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-45' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-45', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-45/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-45' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-45', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-45/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-46' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-46', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-46/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-46' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-46', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-46/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-47' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-47', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-47/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-47' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-47', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-47/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-47' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-47', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-47/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-47' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-47', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-47/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-48' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-48', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-48/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-48' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-48', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-48/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-49' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-49', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-49/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-49' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-49', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-49/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-50' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-50', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-50/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-50' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-50', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-50/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-51' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-51', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-51/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-51' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-51', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-51/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- restaurant_photos (65 rows)
PRINT N'restaurant_photos';
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-37' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-37', 1, N'/uploads/restaurants/restaurant-caf-37-1-1798048370692.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-37/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-37' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-37', 2, N'/uploads/restaurants/restaurant-caf-37-2-1798048370782.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-37/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-37' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-37', 3, N'/uploads/restaurants/restaurant-caf-37-3-1798048370857.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-37/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-37' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-37', 4, N'/uploads/restaurants/restaurant-caf-37-4-1798048371030.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-37/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-37' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-37', 5, N'/uploads/restaurants/restaurant-caf-37-5-1798048371160.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-37/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-38' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-38', 1, N'/uploads/restaurants/restaurant-caf-38-1-1798050203963.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-38/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-38' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-38', 2, N'/uploads/restaurants/restaurant-caf-38-2-1798050204007.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-38/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-38' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-38', 3, N'/uploads/restaurants/restaurant-caf-38-3-1798050204171.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-38/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-38' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-38', 4, N'/uploads/restaurants/restaurant-caf-38-4-1798050204218.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-38/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-38' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-38', 5, N'/uploads/restaurants/restaurant-caf-38-5-1798050204276.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-38/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-39' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-39', 1, N'/uploads/restaurants/restaurant-caf-39-1-1798066468077.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-39/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-39' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-39', 2, N'/uploads/restaurants/restaurant-caf-39-2-1798066468187.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-39/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-39' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-39', 3, N'/uploads/restaurants/restaurant-caf-39-3-1798066468296.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-39/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-39' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-39', 4, N'/uploads/restaurants/restaurant-caf-39-4-1798066468366.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-39/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-39' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-39', 5, N'/uploads/restaurants/restaurant-caf-39-5-1798066468892.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-39/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-42' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-42', 1, N'/uploads/restaurants/restaurant-res-42-1-1798048887013.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-42/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-42' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-42', 2, N'/uploads/restaurants/restaurant-res-42-2-1798048887169.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-42/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-42' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-42', 3, N'/uploads/restaurants/restaurant-res-42-3-1798048887327.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-42/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-42' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-42', 4, N'/uploads/restaurants/restaurant-res-42-4-1798048887480.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-42/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-42' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-42', 5, N'/uploads/restaurants/restaurant-res-42-5-1798048887631.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-42/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-43' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-43', 1, N'/uploads/restaurants/restaurant-res-43-1-1798052607978.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-43/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-43' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-43', 2, N'/uploads/restaurants/restaurant-res-43-2-1798052608148.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-43/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-43' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-43', 3, N'/uploads/restaurants/restaurant-res-43-3-1798052608318.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-43/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-43' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-43', 4, N'/uploads/restaurants/restaurant-res-43-4-1798052608489.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-43/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-43' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-43', 5, N'/uploads/restaurants/restaurant-res-43-5-1798052608681.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-43/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-44' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-44', 1, N'/uploads/restaurants/restaurant-res-44-1-1798057477919.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-44/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-44' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-44', 2, N'/uploads/restaurants/restaurant-res-44-2-1798057478078.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-44/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-44' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-44', 3, N'/uploads/restaurants/restaurant-res-44-3-1798057478231.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-44/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-44' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-44', 4, N'/uploads/restaurants/restaurant-res-44-4-1798057478254.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-44/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-44' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-44', 5, N'/uploads/restaurants/restaurant-res-44-5-1798057478448.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-44/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-45' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-45', 1, N'/uploads/restaurants/restaurant-res-45-1-1798057762309.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-45/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-45' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-45', 2, N'/uploads/restaurants/restaurant-res-45-2-1798057762456.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-45/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-45' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-45', 3, N'/uploads/restaurants/restaurant-res-45-3-1798057762608.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-45/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-45' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-45', 4, N'/uploads/restaurants/restaurant-res-45-4-1798057762751.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-45/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-45' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-45', 5, N'/uploads/restaurants/restaurant-res-45-5-1798057762900.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-45/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-46' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-46', 1, N'/uploads/restaurants/restaurant-res-46-1-1798067001259.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-46/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-46' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-46', 2, N'/uploads/restaurants/restaurant-res-46-2-1798067001417.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-46/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-46' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-46', 3, N'/uploads/restaurants/restaurant-res-46-3-1798067001564.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-46/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-46' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-46', 4, N'/uploads/restaurants/restaurant-res-46-4-1798067001750.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-46/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-46' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-46', 5, N'/uploads/restaurants/restaurant-res-46-5-1798067001958.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-46/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-47' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-47', 1, N'/uploads/restaurants/restaurant-res-47-1-1798075596709.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-47/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-47' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-47', 2, N'/uploads/restaurants/restaurant-res-47-2-1798075596867.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-47/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-47' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-47', 3, N'/uploads/restaurants/restaurant-res-47-3-1798075597022.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-47/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-47' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-47', 4, N'/uploads/restaurants/restaurant-res-47-4-1798075597178.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-47/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-47' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-47', 5, N'/uploads/restaurants/restaurant-res-47-5-1798075597272.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-47/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-48' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-48', 1, N'/uploads/restaurants/restaurant-res-48-1-1798076081580.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-48/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-48' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-48', 2, N'/uploads/restaurants/restaurant-res-48-2-1798076081658.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-48/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-48' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-48', 3, N'/uploads/restaurants/restaurant-res-48-3-1798076081723.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-48/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-48' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-48', 4, N'/uploads/restaurants/restaurant-res-48-4-1798076081879.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-48/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-48' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-48', 5, N'/uploads/restaurants/restaurant-res-48-5-1798076082044.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-48/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-49' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-49', 1, N'/uploads/restaurants/restaurant-res-49-1-1798076768616.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-49/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-49' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-49', 2, N'/uploads/restaurants/restaurant-res-49-2-1798076768792.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-49/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-49' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-49', 3, N'/uploads/restaurants/restaurant-res-49-3-1798076768939.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-49/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-49' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-49', 4, N'/uploads/restaurants/restaurant-res-49-4-1798076769042.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-49/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-49' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-49', 5, N'/uploads/restaurants/restaurant-res-49-5-1798076769176.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-49/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-50' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-50', 1, N'/uploads/restaurants/restaurant-res-50-1-1798077104607.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-50/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-50' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-50', 2, N'/uploads/restaurants/restaurant-res-50-2-1798077104703.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-50/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-50' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-50', 3, N'/uploads/restaurants/restaurant-res-50-3-1798077104812.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-50/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-50' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-50', 4, N'/uploads/restaurants/restaurant-res-50-4-1798077104903.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-50/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-50' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-50', 5, N'/uploads/restaurants/restaurant-res-50-5-1798077104998.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-50/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-51' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-51', 1, N'/uploads/restaurants/restaurant-res-51-1-1798077361166.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-51/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-51' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-51', 2, N'/uploads/restaurants/restaurant-res-51-2-1798077361595.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-51/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-51' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-51', 3, N'/uploads/restaurants/restaurant-res-51-3-1798077361780.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-51/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-51' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-51', 4, N'/uploads/restaurants/restaurant-res-51-4-1798077362204.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-51/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-51' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-51', 5, N'/uploads/restaurants/restaurant-res-51-5-1798077362455.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-51/5]: ' + ERROR_MESSAGE();
 END CATCH
END

PRINT N'Done. Added: ' + CAST(@added AS NVARCHAR(10)) + N', skipped (clash): ' + CAST(@skipped AS NVARCHAR(10)) + N', already there: the rest of 313.';
SET NOEXEC OFF;
